// ─── Structurepot — 2D temporal visualisation ──────────────────────────────
// Node-edge diagram for a structurepot
// (.local/tasks/task-767.md, docs/structurepot-engine-master-plan.md).
//
// Two layout modes on the same view:
//   - fixed: deterministic positions (sets arranged on a ring, nodes of each set
//     in a sub-ring), good for stable, reproducible diagrams;
//   - force: a Gephi-style force-directed layout (repulsion between all nodes +
//     attraction along edges), iterated to a stable arrangement.
// Plus time travel ("film"): an "as-of" slider and a play button step through the
// structural timeline (edge creation/deletion + btime), reconstructing the
// structure at each instant via the engine.
//
// The layout maths is PURE and unit-testable; the canvas drawing is guarded so
// the module loads in environments without a 2D context. Visible text goes
// through injected t()/tf() with a graceful pt/en fallback.

import {
  resolveSetElements,
  setKey,
  reconstructStructureAsOf,
  collectStructureTimeline,
} from '../data/structurepot.js';

// ─── i18n helpers (injected, with fallback) ────────────────────────────────

const FALLBACK = {
  'relation.structurepot.title': { pt: 'Estrutura', en: 'Structure' },
  'relation.structurepot.mode_fixed': { pt: 'Posições fixas', en: 'Fixed positions' },
  'relation.structurepot.mode_force': { pt: 'Automático (forças)', en: 'Automatic (forces)' },
  'relation.structurepot.layout_mode': { pt: 'Disposição', en: 'Layout' },
  'relation.structurepot.play': { pt: 'Reproduzir', en: 'Play' },
  'relation.structurepot.pause': { pt: 'Pausar', en: 'Pause' },
  'relation.structurepot.as_of': { pt: 'Instante', en: 'As of' },
  'relation.structurepot.all_time': { pt: 'Todo o tempo', en: 'All time' },
  'relation.structurepot.legend': { pt: 'Legenda', en: 'Legend' },
  'relation.structurepot.no_canvas': { pt: 'Visualização indisponível neste ambiente.', en: 'Visualisation unavailable in this environment.' },
  'relation.structurepot.nodes_count': { pt: 'Nós', en: 'Nodes' },
  'relation.structurepot.edges_count': { pt: 'Arestas', en: 'Edges' },
};

function lang() {
  return (typeof window !== 'undefined' && window.currentLang) || 'pt';
}

/** Translation lookup: injected window.t first, then local fallback, then key. */
function tr(key) {
  if (typeof window !== 'undefined' && typeof window.t === 'function') {
    const v = window.t(key);
    if (v && v !== key) return v;
  }
  const fb = FALLBACK[key];
  if (fb) return fb[lang()] || fb.en || fb.pt || key;
  return key;
}

// ─── Palette ───────────────────────────────────────────────────────────────

const SET_PALETTE = [
  '#8839ef', '#1e66f5', '#179299', '#40a02b', '#df8e1d',
  '#fe640b', '#d20f39', '#ea76cb', '#7287fd', '#04a5e5',
];

/** Deterministic colour for a set, by its index within the structurepot. */
function setColor(index) {
  return SET_PALETTE[((index % SET_PALETTE.length) + SET_PALETTE.length) % SET_PALETTE.length];
}

// ─── Graph model ───────────────────────────────────────────────────────────

/**
 * Builds a renderable graph model from a structurepot and its edges: one node
 * per resolved element of each registered set, plus one graph edge per directed
 * (from,to) endpoint pair of every concrete edge. Node ids use the engine's
 * `entity:id` convention so they match the keys produced during temporal
 * reconstruction.
 *
 * @param {Object} sp      A structurepot (with registered sets).
 * @param {Object[]} edges Concrete edges (from `readEdges`, across dimensions).
 * @returns {{nodes:Object[], edges:Object[], nodeIndex:Map<string,Object>}}
 */
export function buildGraphModel(sp, edges) {
  const nodes = [];
  const nodeIndex = new Map();
  const sets = (sp && Array.isArray(sp.sets)) ? sp.sets : [];

  sets.forEach((set, si) => {
    const color = setColor(si);
    const elements = resolveSetElements(set);
    const entity = set.kind === 'relation' ? set.entity : '';
    elements.forEach((el) => {
      const key = nodeKey(entity, el.id);
      if (nodeIndex.has(key)) return;
      const node = {
        key,
        id: el.id,
        label: el.label,
        setKey: setKey(set),
        setIndex: si,
        setLabel: set.label,
        color,
      };
      nodes.push(node);
      nodeIndex.set(key, node);
    });
  });

  const graphEdges = [];
  for (const edge of edges || []) {
    const froms = edge.from && edge.from.length ? edge.from : [null];
    const tos = edge.to && edge.to.length ? edge.to : [null];
    for (const f of froms) {
      for (const t of tos) {
        if (!f || !t) continue;
        const fKey = nodeKey(f.entity, f.id);
        const tKey = nodeKey(t.entity, t.id);
        graphEdges.push({ from: fKey, to: tKey, dimId: edge.dimId, rowId: edge.rowId });
      }
    }
  }
  return { nodes, edges: graphEdges, nodeIndex };
}

/** Node key matching the engine's `entity:id` convention. */
function nodeKey(entity, id) {
  return String(entity == null ? '' : entity) + ':' + String(id);
}

// ─── Fixed layout ──────────────────────────────────────────────────────────

/**
 * Deterministic ("fixed") layout: sets are placed evenly around a large ring,
 * and the nodes of each set are arranged on a small circle around their set's
 * anchor. Pure — returns a `{ key → {x,y} }` map; no DOM/canvas needed.
 *
 * @param {Object} graph   From `buildGraphModel`.
 * @param {Object} [opts]
 * @param {number} [opts.width=800]
 * @param {number} [opts.height=600]
 * @param {number} [opts.padding=60]
 * @returns {Object<string,{x:number,y:number}>}
 */
export function computeFixedLayout(graph, opts) {
  const o = opts || {};
  const width = o.width || 800;
  const height = o.height || 600;
  const padding = o.padding == null ? 60 : o.padding;
  const cx = width / 2;
  const cy = height / 2;
  const positions = {};
  const nodes = (graph && graph.nodes) || [];
  if (nodes.length === 0) return positions;

  // Group nodes by set index.
  const bySet = new Map();
  for (const n of nodes) {
    if (!bySet.has(n.setIndex)) bySet.set(n.setIndex, []);
    bySet.get(n.setIndex).push(n);
  }
  const setIndices = [...bySet.keys()].sort((a, b) => a - b);
  const ringR = Math.max(40, Math.min(width, height) / 2 - padding);
  const setCount = setIndices.length;

  setIndices.forEach((si, i) => {
    const members = bySet.get(si);
    // Anchor for this set on the big ring (single set → centre).
    const anchorAngle = setCount > 1 ? (2 * Math.PI * i) / setCount - Math.PI / 2 : 0;
    const ax = setCount > 1 ? cx + ringR * Math.cos(anchorAngle) : cx;
    const ay = setCount > 1 ? cy + ringR * Math.sin(anchorAngle) : cy;
    const subR = Math.min(
      ringR * 0.6,
      Math.max(20, 14 * Math.sqrt(members.length))
    );
    members.forEach((n, j) => {
      if (members.length === 1) {
        positions[n.key] = { x: ax, y: ay };
        return;
      }
      const a = (2 * Math.PI * j) / members.length - Math.PI / 2;
      positions[n.key] = { x: ax + subR * Math.cos(a), y: ay + subR * Math.sin(a) };
    });
  });
  return positions;
}

// ─── Force-directed layout (Gephi-style) ───────────────────────────────────

/** Tiny deterministic PRNG (mulberry32) for reproducible initial positions. */
function makeRng(seed) {
  let s = seed >>> 0;
  return function () {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Gephi-style force-directed layout (Fruchterman–Reingold): every pair of nodes
 * repels, every edge attracts, and displacement is capped by a cooling
 * "temperature". Deterministic: the same `seed` always yields the same result,
 * so it is unit-testable. Pure — returns a `{ key → {x,y} }` map.
 *
 * @param {Object} graph   From `buildGraphModel`.
 * @param {Object} [opts]
 * @param {number} [opts.width=800]
 * @param {number} [opts.height=600]
 * @param {number} [opts.iterations=300]
 * @param {number} [opts.seed=1]
 * @param {Object<string,{x:number,y:number}>} [opts.initial] Seed positions.
 * @returns {Object<string,{x:number,y:number}>}
 */
export function computeForceLayout(graph, opts) {
  const o = opts || {};
  const width = o.width || 800;
  const height = o.height || 600;
  const iterations = o.iterations || 300;
  const nodes = (graph && graph.nodes) || [];
  const edges = (graph && graph.edges) || [];
  const n = nodes.length;
  const positions = {};
  if (n === 0) return positions;

  const area = width * height;
  const k = Math.sqrt(area / n); // ideal edge length.
  const rng = makeRng(o.seed == null ? 1 : o.seed);

  // Initialise positions (seeded or random within bounds).
  const pos = nodes.map((node) => {
    const seedPos = o.initial && o.initial[node.key];
    if (seedPos) return { x: seedPos.x, y: seedPos.y };
    return { x: rng() * width, y: rng() * height };
  });
  const idxByKey = new Map();
  nodes.forEach((node, i) => idxByKey.set(node.key, i));

  let temperature = Math.min(width, height) / 10;
  const cooling = temperature / (iterations + 1);

  for (let it = 0; it < iterations; it++) {
    const disp = pos.map(() => ({ x: 0, y: 0 }));

    // Repulsive forces (all pairs).
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let dx = pos[i].x - pos[j].x;
        let dy = pos[i].y - pos[j].y;
        let dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 0.01) {
          dx = (rng() - 0.5) * 0.1;
          dy = (rng() - 0.5) * 0.1;
          dist = Math.sqrt(dx * dx + dy * dy) || 0.01;
        }
        const force = (k * k) / dist;
        const ux = (dx / dist) * force;
        const uy = (dy / dist) * force;
        disp[i].x += ux;
        disp[i].y += uy;
        disp[j].x -= ux;
        disp[j].y -= uy;
      }
    }

    // Attractive forces (edges).
    for (const e of edges) {
      const a = idxByKey.get(e.from);
      const b = idxByKey.get(e.to);
      if (a == null || b == null || a === b) continue;
      let dx = pos[a].x - pos[b].x;
      let dy = pos[a].y - pos[b].y;
      let dist = Math.sqrt(dx * dx + dy * dy) || 0.01;
      const force = (dist * dist) / k;
      const ux = (dx / dist) * force;
      const uy = (dy / dist) * force;
      disp[a].x -= ux;
      disp[a].y -= uy;
      disp[b].x += ux;
      disp[b].y += uy;
    }

    // Apply displacement capped by temperature; keep within bounds.
    for (let i = 0; i < n; i++) {
      const d = disp[i];
      const len = Math.sqrt(d.x * d.x + d.y * d.y) || 0.01;
      pos[i].x += (d.x / len) * Math.min(len, temperature);
      pos[i].y += (d.y / len) * Math.min(len, temperature);
      pos[i].x = Math.max(0, Math.min(width, pos[i].x));
      pos[i].y = Math.max(0, Math.min(height, pos[i].y));
    }
    temperature = Math.max(0, temperature - cooling);
  }

  nodes.forEach((node, i) => {
    positions[node.key] = { x: pos[i].x, y: pos[i].y };
  });
  return positions;
}

/**
 * Computes positions for the requested layout mode.
 *
 * @param {('fixed'|'force')} mode
 * @param {Object} graph
 * @param {Object} [opts]
 * @returns {Object<string,{x:number,y:number}>}
 */
export function computeLayout(mode, graph, opts) {
  return mode === 'force' ? computeForceLayout(graph, opts) : computeFixedLayout(graph, opts);
}

// ─── Canvas rendering ──────────────────────────────────────────────────────

/**
 * Draws the graph onto a canvas: edges first (lines with arrowheads for
 * directed dimensions), then nodes (filled circles coloured by set) and labels.
 * Guards against a missing 2D context so the module is safe under node tests.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {Object} graph   `{ nodes, edges }`.
 * @param {Object<string,{x:number,y:number}>} positions
 * @param {Object} [opts]
 * @param {Set<string>} [opts.visibleNodeKeys]  When set, only these are drawn solid.
 * @param {Object[]} [opts.visibleEdges]         When set, only these edges are drawn.
 * @returns {boolean} True when something was drawn.
 */
export function renderStructurepotDiagram(canvas, graph, positions, opts) {
  if (!canvas || typeof canvas.getContext !== 'function') return false;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const o = opts || {};
  const width = canvas.width || 800;
  const height = canvas.height || 600;
  ctx.clearRect(0, 0, width, height);

  const edges = o.visibleEdges || graph.edges || [];
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(120,120,140,0.55)';
  for (const e of edges) {
    const a = positions[e.from];
    const b = positions[e.to];
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    drawArrowhead(ctx, a, b);
  }

  const radius = 7;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const node of graph.nodes || []) {
    const p = positions[node.key];
    if (!p) continue;
    const visible = !o.visibleNodeKeys || o.visibleNodeKeys.has(node.key);
    ctx.globalAlpha = visible ? 1 : 0.18;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = node.color || '#1e66f5';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.stroke();
    if (node.label) {
      ctx.fillStyle = 'rgba(40,40,50,0.9)';
      ctx.fillText(String(node.label).slice(0, 24), p.x, p.y + radius + 2);
    }
  }
  ctx.globalAlpha = 1;
  return true;
}

/** Draws a small arrowhead near the destination of a directed edge. */
function drawArrowhead(ctx, a, b) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const len = 7;
  const tipX = b.x - 9 * Math.cos(angle);
  const tipY = b.y - 9 * Math.sin(angle);
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX - len * Math.cos(angle - Math.PI / 6), tipY - len * Math.sin(angle - Math.PI / 6));
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX - len * Math.cos(angle + Math.PI / 6), tipY - len * Math.sin(angle + Math.PI / 6));
  ctx.stroke();
}

// ─── DOM mount (controls + canvas + time travel) ───────────────────────────

/**
 * Mounts the full structurepot view into a container: a toolbar (layout-mode
 * toggle, time-travel slider, play/pause, counters), a canvas diagram and a
 * legend. Time travel reconstructs the structure at each timeline instant via
 * the engine and re-renders. Returns a small controller with `destroy()` so
 * callers can tear down the play timer.
 *
 * @param {HTMLElement} container
 * @param {Object} sp        A structurepot.
 * @param {Object[]} edges   Concrete edges across the structurepot's dimensions.
 * @param {Object} [opts]
 * @param {number} [opts.width=800]
 * @param {number} [opts.height=600]
 * @param {('fixed'|'force')} [opts.mode='fixed']
 * @returns {{destroy:Function, setMode:Function, render:Function, graph:Object}}
 */
export function mountStructurepotView(container, sp, edges, opts) {
  if (!container) throw new Error('mountStructurepotView: container required');
  const o = opts || {};
  const width = o.width || 800;
  const height = o.height || 600;
  const doc = container.ownerDocument || (typeof document !== 'undefined' ? document : null);
  if (!doc) throw new Error('mountStructurepotView: no document available');

  const graph = buildGraphModel(sp, edges);
  const timeline = collectStructureTimeline(edges);
  let mode = o.mode === 'force' ? 'force' : 'fixed';
  let frame = timeline.length; // length = "all time" (no as-of filter).
  let playTimer = null;
  let positions = computeLayout(mode, graph, { width, height });

  container.innerHTML = '';
  const root = doc.createElement('div');
  root.className = 'structurepot-view';
  root.setAttribute('data-testid', 'structurepot-view');

  // Toolbar.
  const toolbar = doc.createElement('div');
  toolbar.className = 'structurepot-toolbar';

  const modeWrap = doc.createElement('label');
  modeWrap.className = 'structurepot-mode';
  const modeLabel = doc.createElement('span');
  modeLabel.textContent = tr('relation.structurepot.layout_mode') + ': ';
  const modeSelect = doc.createElement('select');
  modeSelect.setAttribute('data-testid', 'select-structurepot-mode');
  for (const m of ['fixed', 'force']) {
    const opt = doc.createElement('option');
    opt.value = m;
    opt.textContent = tr(m === 'fixed' ? 'relation.structurepot.mode_fixed' : 'relation.structurepot.mode_force');
    if (m === mode) opt.selected = true;
    modeSelect.appendChild(opt);
  }
  modeWrap.appendChild(modeLabel);
  modeWrap.appendChild(modeSelect);

  // Time-travel slider.
  const timeWrap = doc.createElement('label');
  timeWrap.className = 'structurepot-time';
  const timeLabel = doc.createElement('span');
  timeLabel.textContent = tr('relation.structurepot.as_of') + ': ';
  const slider = doc.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = String(timeline.length);
  slider.value = String(frame);
  slider.step = '1';
  slider.setAttribute('data-testid', 'slider-structurepot-time');
  const asOfText = doc.createElement('span');
  asOfText.className = 'structurepot-asof-text';
  asOfText.setAttribute('data-testid', 'text-structurepot-asof');
  timeWrap.appendChild(timeLabel);
  timeWrap.appendChild(slider);
  timeWrap.appendChild(asOfText);

  const playBtn = doc.createElement('button');
  playBtn.type = 'button';
  playBtn.setAttribute('data-testid', 'button-structurepot-play');
  playBtn.textContent = tr('relation.structurepot.play');
  if (timeline.length === 0) playBtn.disabled = true;

  const counts = doc.createElement('span');
  counts.className = 'structurepot-counts';
  counts.setAttribute('data-testid', 'text-structurepot-counts');

  toolbar.appendChild(modeWrap);
  toolbar.appendChild(timeWrap);
  toolbar.appendChild(playBtn);
  toolbar.appendChild(counts);
  root.appendChild(toolbar);

  // Canvas (or fallback note).
  const canvas = doc.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.className = 'structurepot-canvas';
  canvas.setAttribute('data-testid', 'canvas-structurepot');
  root.appendChild(canvas);

  const fallbackNote = doc.createElement('div');
  fallbackNote.className = 'structurepot-fallback';
  fallbackNote.setAttribute('data-testid', 'text-structurepot-fallback');
  fallbackNote.textContent = tr('relation.structurepot.no_canvas');
  fallbackNote.style.display = 'none';
  root.appendChild(fallbackNote);

  // Legend.
  const legend = doc.createElement('div');
  legend.className = 'structurepot-legend';
  legend.setAttribute('data-testid', 'legend-structurepot');
  const legendTitle = doc.createElement('div');
  legendTitle.className = 'structurepot-legend-title';
  legendTitle.textContent = tr('relation.structurepot.legend');
  legend.appendChild(legendTitle);
  (sp && sp.sets ? sp.sets : []).forEach((set, si) => {
    const item = doc.createElement('div');
    item.className = 'structurepot-legend-item';
    const swatch = doc.createElement('span');
    swatch.className = 'structurepot-legend-swatch';
    swatch.style.background = setColor(si);
    const name = doc.createElement('span');
    name.textContent = set.label || setKey(set);
    item.appendChild(swatch);
    item.appendChild(name);
    legend.appendChild(item);
  });
  root.appendChild(legend);

  container.appendChild(root);

  // ── Rendering / reconstruction ──
  function currentPoint() {
    if (frame >= timeline.length) return null; // all time.
    return { asOf: timeline[frame], instant: timeline[frame] };
  }

  function render() {
    const point = currentPoint();
    let view = { edges: graph.edges, nodeKeys: null };
    if (point) {
      const recon = reconstructStructureAsOf(edges, point);
      const visibleRowIds = new Set(recon.edges.map((e) => String(e.rowId)));
      const visEdges = graph.edges.filter((ge) => visibleRowIds.has(String(ge.rowId)));
      view = { edges: visEdges, nodeKeys: recon.nodeKeys };
    }
    const ok = renderStructurepotDiagram(canvas, graph, positions, {
      visibleEdges: view.edges,
      visibleNodeKeys: view.nodeKeys,
    });
    fallbackNote.style.display = ok ? 'none' : '';
    canvas.style.display = ok ? '' : 'none';
    asOfText.textContent = point ? formatInstant(point.asOf) : tr('relation.structurepot.all_time');
    counts.textContent =
      tr('relation.structurepot.nodes_count') + ': ' + (graph.nodes.length) + '  ·  ' +
      tr('relation.structurepot.edges_count') + ': ' + (view.edges.length);
  }

  function recomputeAndRender() {
    positions = computeLayout(mode, graph, { width, height });
    render();
  }

  function setMode(next) {
    mode = next === 'force' ? 'force' : 'fixed';
    modeSelect.value = mode;
    recomputeAndRender();
  }

  function stopPlay() {
    if (playTimer != null) {
      clearInterval(playTimer);
      playTimer = null;
      playBtn.textContent = tr('relation.structurepot.play');
    }
  }

  function startPlay() {
    if (timeline.length === 0) return;
    frame = 0;
    slider.value = '0';
    render();
    playBtn.textContent = tr('relation.structurepot.pause');
    playTimer = setInterval(() => {
      frame += 1;
      if (frame > timeline.length) {
        stopPlay();
        frame = timeline.length;
        slider.value = String(frame);
        render();
        return;
      }
      slider.value = String(frame);
      render();
    }, 900);
  }

  modeSelect.addEventListener('change', () => setMode(modeSelect.value));
  slider.addEventListener('input', () => {
    stopPlay();
    frame = Number(slider.value);
    render();
  });
  playBtn.addEventListener('click', () => {
    if (playTimer != null) stopPlay();
    else startPlay();
  });

  render();

  return {
    graph,
    render,
    setMode,
    destroy() {
      stopPlay();
      container.innerHTML = '';
    },
  };
}

/** Formats an ISO instant for the as-of label (date when possible). */
function formatInstant(value) {
  if (value == null) return '';
  const t = Date.parse(value);
  if (Number.isNaN(t)) return String(value);
  try {
    return new Date(t).toISOString().slice(0, 16).replace('T', ' ');
  } catch (e) {
    return String(value);
  }
}
