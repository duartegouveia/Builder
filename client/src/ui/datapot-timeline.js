// ─── DataPot UI — Timeline per attribute (slice 11) ───────────────────────
// Horizontal, breakable timeline (NOT a Gantt chart) visualising how a single
// attribute's value held over `(-∞, +∞)` for one record. Built on top of the
// slice-3 `getTimeBlocks` engine and the slice-4 perspective machinery.
//
// What this module owns:
//   * `buildTimelineModel(log, record, attribute, options)` — pure function
//     turning the engine's time_blocks into a render-ready model: an
//     `objective` layer plus one layer per relevant `actor_believing`, each
//     with positioned (left%/width%) breakable segments, plus the numeric
//     view domain and the atime span used by the time-travel slider. No DOM.
//   * `renderDatapotTimeline(container, ctx)` — paints the model into `container`
//     and wires every interaction: hover/click a segment to reveal the `set`
//     ops behind it, zoom in/out + pan over arbitrary ranges, per-layer
//     visibility toggles, and a "time travel" slider over `as_of_atime` that
//     recomputes the timeline as it was seen at that instant.
//   * `mountDatapotTimeline(host, ctx)` — convenience wrapper that builds the
//     collapsible section element and renders into it.
//
// What this module does NOT own:
//   * Recording ops (slices 2/4/6/7 — see `data/datapot.js`).
//   * The new/edit shared panel + carets (slice 8 — see `datapot-panel.js`).
//   * Pending-acts inbox (slice 10).

import {
  getTimeBlocks,
  opsForDatapot,
  opById,
  computeOpValidity,
  OP_TYPES
} from '../data/datapot.js';

/** Translation shortcut — delegates to global `window.t` with a fallback. */
function t(k, fallback) {
  if (typeof window !== 'undefined' && typeof window.t === 'function') {
    const v = window.t(k);
    if (v && v !== k) return v;
  }
  return fallback != null ? fallback : k;
}

function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/**
 * localStorage key under which every timeline's last view state is kept, keyed
 * by `relation\u0000record\u0000attribute`. Persists the zoom window, the
 * hidden-layer set and the time-travel instant so reopening a record's view
 * dialog returns to exactly where the user left the timeline.
 */
const TL_VIEW_STORAGE_KEY = 'relbuilder_tl_view_v1';

/**
 * Builds the per-datapot storage key. `null` when there is no usable record /
 * attribute (in which case persistence is skipped).
 *
 * @param {Object} ctx  Timeline ctx (`relation`, `record`, `attribute`).
 * @returns {string|null}
 */
function viewStateKey(ctx) {
  if (!ctx || ctx.record == null || ctx.attribute == null) return null;
  const rel = ctx.relation != null ? String(ctx.relation) : 'relation';
  return rel + '\u0000' + String(ctx.record) + '\u0000' + String(ctx.attribute);
}

/**
 * Reads the persisted view state for one datapot, or `null` when none is
 * stored / storage is unavailable. Returns a plain object whose
 * `hiddenLayers` is a `Set`.
 *
 * @param {string|null} key
 * @returns {{viewRange:?{sinceN:number,untilN:number},hiddenLayers:Set,asOf:?number}|null}
 */
function loadViewState(key) {
  if (!key || typeof localStorage === 'undefined') return null;
  let store;
  try {
    const raw = localStorage.getItem(TL_VIEW_STORAGE_KEY);
    if (!raw) return null;
    store = JSON.parse(raw);
  } catch (_) { return null; }
  const saved = store && store[key];
  if (!saved || typeof saved !== 'object') return null;
  let viewRange = null;
  if (saved.viewRange &&
      Number.isFinite(saved.viewRange.sinceN) &&
      Number.isFinite(saved.viewRange.untilN) &&
      saved.viewRange.untilN > saved.viewRange.sinceN) {
    viewRange = { sinceN: saved.viewRange.sinceN, untilN: saved.viewRange.untilN };
  }
  const hiddenLayers = new Set(Array.isArray(saved.hiddenLayers) ? saved.hiddenLayers : []);
  const asOf = Number.isFinite(saved.asOf) ? saved.asOf : null;
  return { viewRange, hiddenLayers, asOf };
}

/**
 * Persists the current view state for one datapot. The transient `selected`
 * field is never stored. Silently no-ops when storage is unavailable.
 *
 * @param {string|null} key
 * @param {{viewRange:?Object,hiddenLayers:Set,asOf:?number}} view
 */
function saveViewState(key, view) {
  if (!key || typeof localStorage === 'undefined') return;
  let store = {};
  try {
    const raw = localStorage.getItem(TL_VIEW_STORAGE_KEY);
    if (raw) store = JSON.parse(raw) || {};
  } catch (_) { store = {}; }
  store[key] = {
    viewRange: view.viewRange
      ? { sinceN: view.viewRange.sinceN, untilN: view.viewRange.untilN }
      : null,
    hiddenLayers: Array.from(view.hiddenLayers || []),
    asOf: view.asOf != null ? view.asOf : null
  };
  try { localStorage.setItem(TL_VIEW_STORAGE_KEY, JSON.stringify(store)); } catch (_) { /* ignore */ }
}

/** One day in milliseconds — the default half-window when no finite bounds. */
const DAY_MS = 24 * 60 * 60 * 1000;
const MIN_MS = 60 * 1000;
const HOUR_MS = 60 * MIN_MS;
const WEEK_MS = 7 * DAY_MS;
const MONTH_MS = 30 * DAY_MS;
const YEAR_MS = 365 * DAY_MS;

/**
 * The selectable units for the "zoom to span" control. `key` doubles as the
 * translation suffix (`relation.datapot.timeline.span_unit_<key>`).
 */
const SPAN_UNITS = [
  { key: 'min', ms: MIN_MS },
  { key: 'hours', ms: HOUR_MS },
  { key: 'days', ms: DAY_MS },
  { key: 'weeks', ms: WEEK_MS },
  { key: 'months', ms: MONTH_MS },
  { key: 'years', ms: YEAR_MS }
];

/**
 * One-click quick-range presets shown next to the span/range pickers. `key`
 * doubles as the translation suffix (`relation.datapot.timeline.preset_<key>`).
 * A `spanMs` preset zooms to the most recent N milliseconds (reusing the
 * span path); the `thisYear` preset zooms to the current calendar year (UTC).
 */
const QUICK_PRESETS = [
  { key: '7d', spanMs: 7 * DAY_MS },
  { key: '30d', spanMs: 30 * DAY_MS },
  { key: '90d', spanMs: 90 * DAY_MS },
  { key: 'this_year', thisYear: true }
];

/**
 * Formats a numeric instant as a `datetime-local` input value (`YYYY-MM-DDTHH:MM`)
 * in UTC, matching the axis labels (which also render in UTC).
 *
 * @param {number} n
 * @returns {string}
 */
function toDatetimeLocalValue(n) {
  if (!Number.isFinite(n)) return '';
  return new Date(n).toISOString().slice(0, 16);
}

/**
 * Parses a `datetime-local` input value as a UTC instant so it round-trips with
 * {@link toDatetimeLocalValue} and lines up with the UTC axis ticks.
 *
 * @param {string} v
 * @returns {number} ms instant, or `NaN` when blank/unparseable.
 */
function parseDatetimeLocalValue(v) {
  if (!v) return NaN;
  const iso = v.length === 16 ? v + ':00Z' : v + 'Z';
  return Date.parse(iso);
}

/**
 * Parses a btime endpoint into a numeric instant. `null`/`undefined` map to
 * `-Infinity` (for `since`) or `+Infinity` (for `until`).
 *
 * @param {(string|null)} t
 * @param {boolean} isSince
 * @returns {number}
 */
function endpointNum(t, isSince) {
  if (t == null) return isSince ? -Infinity : Infinity;
  return Date.parse(t);
}

/**
 * Renders a numeric instant as a compact `YYYY-MM-DD HH:MM` label, or the
 * infinity glyphs for the unbounded sentinels.
 *
 * @param {number} n
 * @returns {string}
 */
export function formatInstant(n) {
  if (n === -Infinity) return '-∞';
  if (n === Infinity) return '+∞';
  if (!Number.isFinite(n)) return '';
  return new Date(n).toISOString().slice(0, 16).replace('T', ' ');
}

/**
 * Renders a span of milliseconds as a compact, human-readable duration using
 * a single sensible unit (minutes / hours / days / months / years). Sub-minute
 * spans fall back to seconds so very tight selections still read sensibly.
 *
 * @param {number} ms
 * @returns {string}
 */
export function formatDuration(ms) {
  if (!Number.isFinite(ms)) return '';
  const m = Math.abs(ms);
  const SEC = 1000;
  const MIN = 60 * SEC;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;
  const MONTH = 30 * DAY;
  const YEAR = 365 * DAY;
  const approx = t('relation.datapot.timeline.approx', '≈');
  const round1 = (n) => {
    const r = Math.round(n * 10) / 10;
    return Number.isInteger(r) ? String(r) : r.toFixed(1);
  };
  let value;
  let unit;
  if (m < MIN) {
    value = Math.round(m / SEC);
    unit = t('relation.datapot.timeline.unit_s', 's');
  } else if (m < HOUR) {
    value = round1(m / MIN);
    unit = t('relation.datapot.timeline.unit_min', 'min');
  } else if (m < DAY) {
    value = round1(m / HOUR);
    unit = t('relation.datapot.timeline.unit_h', 'h');
  } else if (m < MONTH) {
    value = round1(m / DAY);
    unit = t('relation.datapot.timeline.unit_d', 'd');
  } else if (m < YEAR) {
    value = round1(m / MONTH);
    unit = t('relation.datapot.timeline.unit_mo', 'mo');
  } else {
    value = round1(m / YEAR);
    unit = t('relation.datapot.timeline.unit_y', 'y');
  }
  return approx + ' ' + value + ' ' + unit;
}

/**
 * Stringifies a value for compact display inside a segment / details row.
 *
 * @param {*} v
 * @returns {string}
 */
function formatValue(v) {
  if (v === undefined) return t('relation.datapot.timeline.no_value', '(sem valor)');
  if (v === null) return 'null';
  if (typeof v === 'object') {
    try { return JSON.stringify(v); } catch (_) { return String(v); }
  }
  return String(v);
}

/**
 * Collects the finite btime endpoints occurring across a list of layers'
 * blocks. Used to derive the auto-fit numeric domain when no zoom window is
 * supplied.
 *
 * @param {Array<{blocks:Array}>} rawLayers
 * @returns {{min:number, max:number}|null}
 */
function finiteSpan(rawLayers) {
  let min = Infinity, max = -Infinity, seen = false;
  for (const layer of rawLayers) {
    for (const b of layer.blocks) {
      const s = endpointNum(b.since, true);
      const u = endpointNum(b.until, false);
      if (Number.isFinite(s)) { seen = true; if (s < min) min = s; if (s > max) max = s; }
      if (Number.isFinite(u)) { seen = true; if (u < min) min = u; if (u > max) max = u; }
    }
  }
  return seen ? { min, max } : null;
}

/**
 * Positions one engine block within the numeric domain `[sinceN, untilN)`.
 * Returns `null` when the block does not intersect the domain.
 *
 * @param {{since:(string|null),until:(string|null),value:*,source_set_ids:number[]}} block
 * @param {number} sinceN
 * @param {number} untilN
 * @returns {Object|null}
 */
function positionBlock(block, sinceN, untilN) {
  const span = untilN - sinceN;
  if (!(span > 0)) return null;
  const bS = endpointNum(block.since, true);
  const bU = endpointNum(block.until, false);
  const visS = Math.max(bS, sinceN);
  const visU = Math.min(bU, untilN);
  if (visU <= visS) return null;
  const leftPct = ((visS - sinceN) / span) * 100;
  const widthPct = ((visU - visS) / span) * 100;
  return {
    leftPct,
    widthPct,
    openLeft: bS < sinceN,
    openRight: bU > untilN,
    infiniteLeft: bS === -Infinity,
    infiniteRight: bU === Infinity,
    value: block.value,
    defined: block.value !== undefined,
    since: block.since,
    until: block.until,
    sinceLabel: bS === -Infinity ? '-∞' : formatInstant(bS),
    untilLabel: bU === Infinity ? '+∞' : formatInstant(bU),
    source_set_ids: Array.isArray(block.source_set_ids) ? block.source_set_ids.slice() : []
  };
}

/**
 * Builds the render-ready timeline model for a `(record, attribute)` datapot.
 *
 * The engine's `getTimeBlocks(..., { perspective: 'by_actor_believing' })`
 * gives `{ objective, layers }`; this turns that into an ordered list of
 * layers (objective first, then one per `actor_believing`), each carrying
 * positioned segments, plus the numeric view domain and atime span.
 *
 * @param {Object} log               Per-relation op log.
 * @param {string|number} record
 * @param {string} attribute
 * @param {Object} [options]
 * @param {string} [options.as_of_atime]   Time-travel instant (ISO). Ops with
 *                                          a later `atime` are discarded.
 * @param {{sinceN:number,untilN:number}} [options.viewRange]  Zoom window
 *                                          (finite numeric instants). When
 *                                          omitted the domain auto-fits.
 * @returns {{
 *   domain:{sinceN:number,untilN:number},
 *   layers:Array<{key:string,label:string,isObjective:boolean,
 *                 hasData:boolean,segments:Array}>,
 *   atimeMin:(number|null), atimeMax:(number|null),
 *   hasAnyData:boolean
 * }}
 */
export function buildTimelineModel(log, record, attribute, options) {
  const opts = options || {};
  const tbOpts = { perspective: 'by_actor_believing' };
  if (opts.as_of_atime != null) tbOpts.as_of_atime = opts.as_of_atime;
  const tb = getTimeBlocks(log, record, attribute, tbOpts);
  const objective = (tb && tb.objective) || [];
  const actorLayers = (tb && tb.layers) || {};

  const rawLayers = [
    { key: '__objective__', label: t('relation.datapot.timeline.objective', 'objective'), isObjective: true, blocks: objective }
  ];
  for (const actor of Object.keys(actorLayers).sort()) {
    rawLayers.push({ key: 'actor:' + actor, label: String(actor), isObjective: false, blocks: actorLayers[actor] });
  }

  // ── numeric domain ──────────────────────────────────────────────────────
  let sinceN, untilN;
  if (opts.viewRange &&
      Number.isFinite(opts.viewRange.sinceN) &&
      Number.isFinite(opts.viewRange.untilN) &&
      opts.viewRange.untilN > opts.viewRange.sinceN) {
    sinceN = opts.viewRange.sinceN;
    untilN = opts.viewRange.untilN;
  } else {
    const span = finiteSpan(rawLayers);
    if (!span) {
      const now = Date.now();
      sinceN = now - DAY_MS;
      untilN = now + DAY_MS;
    } else if (span.min === span.max) {
      sinceN = span.min - DAY_MS;
      untilN = span.max + DAY_MS;
    } else {
      const pad = Math.max((span.max - span.min) * 0.1, 60 * 1000);
      sinceN = span.min - pad;
      untilN = span.max + pad;
    }
  }

  // ── positioned layers ───────────────────────────────────────────────────
  const layers = [];
  let hasAnyData = false;
  for (const raw of rawLayers) {
    const segments = [];
    let hasData = false;
    for (const block of raw.blocks) {
      const seg = positionBlock(block, sinceN, untilN);
      if (!seg) continue;
      if (seg.defined) { hasData = true; hasAnyData = true; }
      segments.push(seg);
    }
    layers.push({
      key: raw.key,
      label: raw.label,
      isObjective: raw.isObjective,
      hasData,
      segments
    });
  }

  // ── atime span for the time-travel slider ───────────────────────────────
  let atimeMin = null, atimeMax = null;
  const allOps = opsForDatapot(log, record, attribute);
  for (const op of allOps) {
    const a = Date.parse(op.atime);
    if (!Number.isFinite(a)) continue;
    if (atimeMin == null || a < atimeMin) atimeMin = a;
    if (atimeMax == null || a > atimeMax) atimeMax = a;
  }

  return { domain: { sinceN, untilN }, layers, atimeMin, atimeMax, hasAnyData };
}

/**
 * Looks up and summarises the `set` ops behind a segment for the details
 * panel. Returns one descriptor per source id (skipping ids that no longer
 * resolve, which should not happen in practice).
 *
 * @param {Object} log
 * @param {number[]} sourceIds
 * @param {(string|null)} as_of_atime
 * @returns {Array<Object>}
 */
function describeSources(log, sourceIds, as_of_atime) {
  const out = [];
  for (const id of sourceIds) {
    const op = opById(log, id);
    if (!op || op.op_type !== OP_TYPES.SET) continue;
    out.push({
      id: op.id,
      value: op.value,
      btime: op.btime || null,
      actor: op.actor != null ? op.actor : null,
      actors_saying: Array.isArray(op.actors_saying) ? op.actors_saying.slice() : [],
      actors_believing: Array.isArray(op.actors_believing) ? op.actors_believing.slice() : [],
      atime: op.atime,
      validity: computeOpValidity(log, op, as_of_atime)
    });
  }
  return out;
}

// ─── DOM rendering ─────────────────────────────────────────────────────────

/**
 * Renders the interactive timeline into `container`. Holds its own view
 * state (zoom window, hidden layers, time-travel instant) and re-renders in
 * place on every interaction.
 *
 * @param {HTMLElement} container  Element to render into (cleared on render).
 * @param {Object} ctx
 * @param {Object} ctx.log         Per-relation op log.
 * @param {string|number} ctx.record
 * @param {string} ctx.attribute
 * @param {string} [ctx.displayName]
 */
export function renderDatapotTimeline(container, ctx) {
  if (!container || !ctx || !ctx.log) return;
  const { log, record, attribute } = ctx;

  const storageKey = viewStateKey(ctx);
  const restored = loadViewState(storageKey);
  const view = {
    viewRange: restored ? restored.viewRange : null,   // null = auto-fit; else { sinceN, untilN }
    hiddenLayers: restored ? restored.hiddenLayers : new Set(),
    asOf: restored ? restored.asOf : null,             // null = live; else numeric instant (ms)
    selected: null          // { layerKey, segIdx } currently expanded — never persisted
  };

  /** Persists the current zoom / hidden-layer / time-travel state. */
  function persistView() {
    saveViewState(storageKey, view);
  }

  function currentModel() {
    return buildTimelineModel(log, record, attribute, {
      as_of_atime: view.asOf != null ? new Date(view.asOf).toISOString() : undefined,
      viewRange: view.viewRange || undefined
    });
  }

  function zoom(factor) {
    const m = currentModel();
    const { sinceN, untilN } = m.domain;
    const center = (sinceN + untilN) / 2;
    const half = ((untilN - sinceN) * factor) / 2;
    view.viewRange = { sinceN: center - half, untilN: center + half };
    render();
  }

  function pan(fraction) {
    const m = currentModel();
    const { sinceN, untilN } = m.domain;
    const delta = (untilN - sinceN) * fraction;
    view.viewRange = { sinceN: sinceN + delta, untilN: untilN + delta };
    render();
  }

  /**
   * Zooms to a window of exactly `ms` milliseconds ending at the right edge of
   * the current view (so "30 days" shows the most recent 30 days of the
   * timeline). Mirrors the drag-to-zoom outcome of writing `view.viewRange`.
   *
   * @param {number} ms  Positive span in milliseconds.
   */
  function applySpanMs(ms) {
    if (!(ms > 0)) return;
    const m = currentModel();
    const untilN = m.domain.untilN;
    view.viewRange = { sinceN: untilN - ms, untilN };
    view.selected = null;
    render();
  }

  /**
   * Zooms to an explicit `[sinceN, untilN)` window. No-ops on a non-finite or
   * inverted range. Mirrors the drag-to-zoom outcome of writing `view.viewRange`.
   *
   * @param {number} sinceN
   * @param {number} untilN
   */
  function applyRange(sinceN, untilN) {
    if (!Number.isFinite(sinceN) || !Number.isFinite(untilN) || !(untilN > sinceN)) return;
    view.viewRange = { sinceN, untilN };
    view.selected = null;
    render();
  }

  /**
   * Zooms to the current calendar year in UTC (`[Jan 1 00:00, next Jan 1 00:00)`).
   * Routes through {@link applyRange} so it shares the `view.viewRange` path.
   */
  function applyThisYear() {
    const year = new Date().getUTCFullYear();
    applyRange(Date.UTC(year, 0, 1), Date.UTC(year + 1, 0, 1));
  }

  /**
   * Wires click-and-drag "brush" zoom onto a timeline bar. Dragging across the
   * bar paints a selection overlay; on release the current domain is zoomed to
   * the dragged span. A drag shorter than `MIN_DRAG_PX` is treated as a plain
   * click so segment selection still works.
   *
   * @param {HTMLElement} bar    The `.datapot-tl-bar` element.
   * @param {{domain:{sinceN:number,untilN:number}}} model  Model for this render.
   */
  function attachBrush(bar, model) {
    const MIN_DRAG_PX = 4;
    bar.addEventListener('pointerdown', (e) => {
      if (e.button != null && e.button !== 0) return;
      const rect = bar.getBoundingClientRect();
      if (!(rect.width > 0)) return;
      const startX = e.clientX;
      let moved = false;
      let overlay = null;
      let label = null;
      const { sinceN: domSince, untilN: domUntil } = model.domain;
      const domSpan = domUntil - domSince;
      const clampX = (x) => Math.max(rect.left, Math.min(rect.right, x)) - rect.left;
      const paint = (curClientX) => {
        const a = clampX(startX);
        const b = clampX(curClientX);
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        overlay.style.left = lo + 'px';
        overlay.style.width = (hi - lo) + 'px';
        if (label && domSpan > 0) {
          const tLo = domSince + (lo / rect.width) * domSpan;
          const tHi = domSince + (hi / rect.width) * domSpan;
          label.textContent = '';
          const rangeLine = document.createElement('div');
          rangeLine.className = 'datapot-tl-brush-label-range';
          rangeLine.textContent = formatInstant(tLo) + ' → ' + formatInstant(tHi);
          const durLine = document.createElement('div');
          durLine.className = 'datapot-tl-brush-label-duration';
          durLine.setAttribute('data-testid', 'text-tl-brush-duration');
          durLine.textContent = formatDuration(tHi - tLo);
          label.appendChild(rangeLine);
          label.appendChild(durLine);
          const mid = (lo + hi) / 2;
          let lx = mid - label.offsetWidth / 2;
          lx = Math.max(0, Math.min(rect.width - label.offsetWidth, lx));
          label.style.left = lx + 'px';
        }
      };
      const onMove = (ev) => {
        if (!moved && Math.abs(ev.clientX - startX) > MIN_DRAG_PX) {
          moved = true;
          overlay = document.createElement('div');
          overlay.className = 'datapot-tl-brush';
          bar.appendChild(overlay);
          label = document.createElement('div');
          label.className = 'datapot-tl-brush-label';
          label.setAttribute('data-testid', 'text-tl-brush-range');
          bar.appendChild(label);
        }
        if (moved) { paint(ev.clientX); ev.preventDefault(); }
      };
      const onUp = (ev) => {
        bar.removeEventListener('pointermove', onMove);
        bar.removeEventListener('pointerup', onUp);
        bar.removeEventListener('pointercancel', onUp);
        try { bar.releasePointerCapture(e.pointerId); } catch (_) { /* noop */ }
        if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
        if (label && label.parentNode) label.parentNode.removeChild(label);
        if (!moved) return; // plain click → let segment handlers act
        const x0 = clampX(startX);
        const x1 = clampX(ev.clientX);
        const lo = Math.min(x0, x1);
        const hi = Math.max(x0, x1);
        if (hi - lo < MIN_DRAG_PX) return;
        const { sinceN, untilN } = model.domain;
        const span = untilN - sinceN;
        if (!(span > 0)) return;
        const newSince = sinceN + (lo / rect.width) * span;
        const newUntil = sinceN + (hi / rect.width) * span;
        if (newUntil > newSince) {
          view.viewRange = { sinceN: newSince, untilN: newUntil };
          view.selected = null;
          render();
        }
      };
      try { bar.setPointerCapture(e.pointerId); } catch (_) { /* noop */ }
      bar.addEventListener('pointermove', onMove);
      bar.addEventListener('pointerup', onUp);
      bar.addEventListener('pointercancel', onUp);
    });
  }

  function render() {
    const model = currentModel();
    container.innerHTML = '';
    container.className = 'datapot-timeline';

    // ── controls row ──────────────────────────────────────────────────────
    const controls = document.createElement('div');
    controls.className = 'datapot-tl-controls';
    controls.innerHTML =
      `<div class="datapot-tl-zoom" role="group" aria-label="${escapeHtml(t('relation.datapot.timeline.zoom', 'Zoom'))}">` +
      `<button type="button" class="datapot-tl-btn" data-tl="pan-left" title="${escapeHtml(t('relation.datapot.timeline.pan_left', 'Recuar'))}" data-testid="button-tl-pan-left">◀</button>` +
      `<button type="button" class="datapot-tl-btn" data-tl="zoom-in" title="${escapeHtml(t('relation.datapot.timeline.zoom_in', 'Ampliar'))}" data-testid="button-tl-zoom-in">＋</button>` +
      `<button type="button" class="datapot-tl-btn" data-tl="zoom-out" title="${escapeHtml(t('relation.datapot.timeline.zoom_out', 'Reduzir'))}" data-testid="button-tl-zoom-out">－</button>` +
      `<button type="button" class="datapot-tl-btn" data-tl="reset" title="${escapeHtml(t('relation.datapot.timeline.fit', 'Ajustar'))}" data-testid="button-tl-fit">⤢</button>` +
      `<button type="button" class="datapot-tl-btn" data-tl="pan-right" title="${escapeHtml(t('relation.datapot.timeline.pan_right', 'Avançar'))}" data-testid="button-tl-pan-right">▶</button>` +
      '</div>';

    // ── zoom-to span / range picker ───────────────────────────────────────
    const picker = document.createElement('div');
    picker.className = 'datapot-tl-rangepick';

    // Quick-range presets: one-click zoom to the most common windows.
    const presetGroup = document.createElement('div');
    presetGroup.className = 'datapot-tl-presets';
    presetGroup.setAttribute('role', 'group');
    presetGroup.setAttribute('aria-label', t('relation.datapot.timeline.preset_label', 'Atalhos'));
    for (const preset of QUICK_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'datapot-tl-btn datapot-tl-preset';
      btn.textContent = t('relation.datapot.timeline.preset_' + preset.key, preset.key);
      btn.setAttribute('data-testid', 'button-tl-preset-' + preset.key.replace(/[^a-z0-9]+/gi, '-'));
      btn.addEventListener('click', () => {
        if (preset.thisYear) applyThisYear();
        else applySpanMs(preset.spanMs);
      });
      presetGroup.appendChild(btn);
    }
    picker.appendChild(presetGroup);

    // Span quick-pick: a number + unit → zoom to the most recent N units.
    const spanGroup = document.createElement('div');
    spanGroup.className = 'datapot-tl-span';
    const spanLabel = t('relation.datapot.timeline.span_label', 'Período');
    spanGroup.setAttribute('role', 'group');
    spanGroup.setAttribute('aria-label', spanLabel);

    const spanAmount = document.createElement('input');
    spanAmount.type = 'number';
    spanAmount.min = '0';
    spanAmount.step = 'any';
    spanAmount.value = '30';
    spanAmount.className = 'datapot-tl-span-amount';
    spanAmount.setAttribute('aria-label', spanLabel);
    spanAmount.setAttribute('title', spanLabel);
    spanAmount.setAttribute('data-testid', 'input-tl-span-amount');

    const spanUnit = document.createElement('select');
    spanUnit.className = 'datapot-tl-span-unit';
    spanUnit.setAttribute('aria-label', spanLabel);
    spanUnit.setAttribute('data-testid', 'select-tl-span-unit');
    for (const u of SPAN_UNITS) {
      const opt = document.createElement('option');
      opt.value = u.key;
      opt.textContent = t('relation.datapot.timeline.span_unit_' + u.key, u.key);
      if (u.key === 'days') opt.selected = true;
      spanUnit.appendChild(opt);
    }

    const spanApply = document.createElement('button');
    spanApply.type = 'button';
    spanApply.className = 'datapot-tl-btn';
    spanApply.textContent = t('relation.datapot.timeline.span_apply', 'Ir');
    spanApply.setAttribute('title', t('relation.datapot.timeline.span_apply_title', 'Ampliar para o período'));
    spanApply.setAttribute('data-testid', 'button-tl-span-apply');
    const doSpan = () => {
      const amount = parseFloat(spanAmount.value);
      const unit = SPAN_UNITS.find(u => u.key === spanUnit.value) || SPAN_UNITS[2];
      if (Number.isFinite(amount) && amount > 0) applySpanMs(amount * unit.ms);
    };
    spanApply.addEventListener('click', doSpan);
    spanAmount.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); doSpan(); }
    });

    spanGroup.appendChild(spanAmount);
    spanGroup.appendChild(spanUnit);
    spanGroup.appendChild(spanApply);

    // Exact range: from / to instants → zoom to that exact window.
    const rangeGroup = document.createElement('div');
    rangeGroup.className = 'datapot-tl-range';
    rangeGroup.setAttribute('role', 'group');
    rangeGroup.setAttribute('aria-label', t('relation.datapot.timeline.range_label', 'Intervalo'));

    const fromInput = document.createElement('input');
    fromInput.type = 'datetime-local';
    fromInput.className = 'datapot-tl-range-input';
    fromInput.value = toDatetimeLocalValue(model.domain.sinceN);
    fromInput.setAttribute('aria-label', t('relation.datapot.timeline.range_from', 'De'));
    fromInput.setAttribute('title', t('relation.datapot.timeline.range_from', 'De'));
    fromInput.setAttribute('data-testid', 'input-tl-range-from');

    const toInput = document.createElement('input');
    toInput.type = 'datetime-local';
    toInput.className = 'datapot-tl-range-input';
    toInput.value = toDatetimeLocalValue(model.domain.untilN);
    toInput.setAttribute('aria-label', t('relation.datapot.timeline.range_to', 'Até'));
    toInput.setAttribute('title', t('relation.datapot.timeline.range_to', 'Até'));
    toInput.setAttribute('data-testid', 'input-tl-range-to');

    const rangeApply = document.createElement('button');
    rangeApply.type = 'button';
    rangeApply.className = 'datapot-tl-btn';
    rangeApply.textContent = t('relation.datapot.timeline.range_apply', 'Aplicar');
    rangeApply.setAttribute('title', t('relation.datapot.timeline.range_apply_title', 'Ampliar para o intervalo'));
    rangeApply.setAttribute('data-testid', 'button-tl-range-apply');
    const doRange = () => {
      applyRange(parseDatetimeLocalValue(fromInput.value), parseDatetimeLocalValue(toInput.value));
    };
    rangeApply.addEventListener('click', doRange);

    rangeGroup.appendChild(fromInput);
    rangeGroup.appendChild(toInput);
    rangeGroup.appendChild(rangeApply);

    picker.appendChild(spanGroup);
    picker.appendChild(rangeGroup);
    controls.appendChild(picker);

    container.appendChild(controls);

    // ── layer visibility toggles ──────────────────────────────────────────
    if (model.layers.length > 1) {
      const toggles = document.createElement('div');
      toggles.className = 'datapot-tl-layer-toggles';
      for (const layer of model.layers) {
        const id = 'tl-layer-' + layer.key.replace(/[^a-z0-9]+/gi, '_');
        const label = document.createElement('label');
        label.className = 'datapot-tl-layer-toggle';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = !view.hiddenLayers.has(layer.key);
        cb.id = id;
        cb.dataset.layerKey = layer.key;
        cb.setAttribute('data-testid', 'check-tl-layer-' + layer.key.replace(/[^a-z0-9]+/gi, '-'));
        cb.addEventListener('change', () => {
          if (cb.checked) view.hiddenLayers.delete(layer.key);
          else view.hiddenLayers.add(layer.key);
          render();
        });
        label.appendChild(cb);
        label.appendChild(document.createTextNode(' ' +
          (layer.isObjective ? layer.label : (t('relation.datapot.timeline.believes', 'crê') + ': ' + layer.label))));
        toggles.appendChild(label);
      }
      container.appendChild(toggles);
    }

    // ── timeline rows (one per visible layer) ─────────────────────────────
    const rows = document.createElement('div');
    rows.className = 'datapot-tl-rows';
    let anyRow = false;
    for (const layer of model.layers) {
      if (view.hiddenLayers.has(layer.key)) continue;
      anyRow = true;
      const row = document.createElement('div');
      row.className = 'datapot-tl-row' + (layer.isObjective ? ' datapot-tl-row-objective' : '');

      const lbl = document.createElement('div');
      lbl.className = 'datapot-tl-row-label';
      lbl.textContent = layer.isObjective ? layer.label : layer.label;
      lbl.title = layer.isObjective
        ? t('relation.datapot.timeline.objective', 'objective')
        : t('relation.datapot.timeline.believes', 'crê') + ': ' + layer.label;
      row.appendChild(lbl);

      const bar = document.createElement('div');
      bar.className = 'datapot-tl-bar';
      bar.setAttribute('data-testid', 'tl-bar-' + layer.key.replace(/[^a-z0-9]+/gi, '-'));

      layer.segments.forEach((seg, segIdx) => {
        const el = document.createElement('div');
        el.className = 'datapot-tl-seg' +
          (seg.defined ? '' : ' datapot-tl-seg-empty') +
          (seg.infiniteLeft ? ' datapot-tl-open-left' : '') +
          (seg.infiniteRight ? ' datapot-tl-open-right' : '');
        el.style.left = seg.leftPct + '%';
        el.style.width = Math.max(seg.widthPct, 0.4) + '%';
        const valText = formatValue(seg.value);
        el.title = valText + '  [' + seg.sinceLabel + ' → ' + seg.untilLabel + ')';
        if (seg.defined) {
          const span = document.createElement('span');
          span.className = 'datapot-tl-seg-label';
          span.textContent = valText;
          el.appendChild(span);
        }
        if (seg.source_set_ids.length > 0) {
          el.classList.add('datapot-tl-seg-clickable');
          el.tabIndex = 0;
          el.setAttribute('role', 'button');
          const select = () => {
            view.selected = { layerKey: layer.key, segIdx, sources: seg.source_set_ids.slice(),
              sinceLabel: seg.sinceLabel, untilLabel: seg.untilLabel };
            render();
          };
          el.addEventListener('click', select);
          el.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(); }
          });
        }
        if (view.selected && view.selected.layerKey === layer.key && view.selected.segIdx === segIdx) {
          el.classList.add('datapot-tl-seg-selected');
        }
        bar.appendChild(el);
      });

      attachBrush(bar, model);
      row.appendChild(bar);
      rows.appendChild(row);
    }
    if (!anyRow) {
      const none = document.createElement('div');
      none.className = 'datapot-tl-empty-note';
      none.textContent = t('relation.datapot.timeline.all_hidden', 'Todas as camadas estão ocultas.');
      rows.appendChild(none);
    }
    container.appendChild(rows);

    // ── axis with edge (-∞ / +∞) markers ─────────────────────────────────
    const axis = document.createElement('div');
    axis.className = 'datapot-tl-axis';
    axis.innerHTML =
      `<span class="datapot-tl-axis-edge datapot-tl-axis-left">-∞</span>` +
      `<span class="datapot-tl-axis-tick">${escapeHtml(formatInstant(model.domain.sinceN))}</span>` +
      `<span class="datapot-tl-axis-tick datapot-tl-axis-mid">${escapeHtml(formatInstant((model.domain.sinceN + model.domain.untilN) / 2))}</span>` +
      `<span class="datapot-tl-axis-tick">${escapeHtml(formatInstant(model.domain.untilN))}</span>` +
      `<span class="datapot-tl-axis-edge datapot-tl-axis-right">+∞</span>`;
    container.appendChild(axis);

    // ── time-travel slider ────────────────────────────────────────────────
    if (model.atimeMin != null && model.atimeMax != null && model.atimeMax > model.atimeMin) {
      const tt = document.createElement('div');
      tt.className = 'datapot-tl-timetravel';
      const cur = view.asOf != null ? view.asOf : model.atimeMax;
      tt.innerHTML =
        `<label class="datapot-tl-tt-label">${escapeHtml(t('relation.datapot.timeline.time_travel', 'Viajar no tempo (atime)'))}</label>` +
        `<input type="range" class="datapot-tl-tt-slider" min="${model.atimeMin}" max="${model.atimeMax}" step="1000" value="${cur}" data-testid="slider-tl-time-travel">` +
        `<span class="datapot-tl-tt-value" data-testid="text-tl-as-of">${escapeHtml(view.asOf != null ? formatInstant(view.asOf) : t('relation.datapot.timeline.live', 'ao vivo'))}</span>` +
        `<button type="button" class="datapot-tl-btn datapot-tl-tt-live" data-tl="live" data-testid="button-tl-live">${escapeHtml(t('relation.datapot.timeline.live', 'ao vivo'))}</button>`;
      container.appendChild(tt);
      const slider = tt.querySelector('.datapot-tl-tt-slider');
      if (slider) {
        slider.addEventListener('input', () => {
          view.asOf = Number(slider.value);
          const valEl = tt.querySelector('.datapot-tl-tt-value');
          if (valEl) valEl.textContent = formatInstant(view.asOf);
        });
        slider.addEventListener('change', () => {
          view.asOf = Number(slider.value);
          render();
        });
      }
    }

    // ── details panel for the selected segment ────────────────────────────
    if (view.selected && view.selected.sources && view.selected.sources.length > 0) {
      const details = document.createElement('div');
      details.className = 'datapot-tl-details';
      details.setAttribute('data-testid', 'tl-details');
      const sources = describeSources(
        log, view.selected.sources,
        view.asOf != null ? new Date(view.asOf).toISOString() : null
      );
      let html = `<div class="datapot-tl-details-head">` +
        escapeHtml(t('relation.datapot.timeline.contributing_ops', 'Operações `set` neste segmento')) +
        ` <span class="datapot-tl-details-range">[${escapeHtml(view.selected.sinceLabel)} → ${escapeHtml(view.selected.untilLabel)})</span>` +
        `<button type="button" class="datapot-tl-details-close" data-tl="close-details" title="${escapeHtml(t('relation.common.close', 'Fechar'))}" data-testid="button-tl-close-details">✕</button>` +
        `</div>`;
      html += '<ul class="datapot-tl-details-list">';
      for (const s of sources) {
        const bt = s.btime
          ? '[' + (s.btime.since == null ? '-∞' : formatInstant(Date.parse(s.btime.since))) + ' → ' +
            (s.btime.until == null ? '+∞' : formatInstant(Date.parse(s.btime.until))) + ')'
          : t('relation.datapot.timeline.no_btime', '(sem btime)');
        const who = s.actors_saying.length > 0
          ? escapeHtml(s.actors_saying.join(', '))
          : t('relation.datapot.timeline.objective', 'objective');
        html += '<li class="datapot-tl-details-item">' +
          `<span class="datapot-tl-di-value">${escapeHtml(formatValue(s.value))}</span>` +
          `<span class="datapot-tl-di-btime">${escapeHtml(bt)}</span>` +
          `<span class="datapot-tl-di-actor">${who}</span>` +
          `<span class="datapot-tl-di-validity datapot-tl-validity-${escapeHtml(s.validity)}">${escapeHtml(s.validity)}</span>` +
          `<span class="datapot-tl-di-atime" title="atime">${escapeHtml(formatInstant(Date.parse(s.atime)))}</span>` +
          '</li>';
      }
      html += '</ul>';
      details.innerHTML = html;
      container.appendChild(details);
    }

    // ── wire control buttons ──────────────────────────────────────────────
    container.querySelectorAll('[data-tl]').forEach(btn => {
      const act = btn.getAttribute('data-tl');
      if (act === 'zoom-in') btn.addEventListener('click', () => zoom(0.5));
      else if (act === 'zoom-out') btn.addEventListener('click', () => zoom(2));
      else if (act === 'reset') btn.addEventListener('click', () => { view.viewRange = null; render(); });
      else if (act === 'pan-left') btn.addEventListener('click', () => pan(-0.25));
      else if (act === 'pan-right') btn.addEventListener('click', () => pan(0.25));
      else if (act === 'live') btn.addEventListener('click', () => { view.asOf = null; render(); });
      else if (act === 'close-details') btn.addEventListener('click', () => { view.selected = null; render(); });
    });

    // Persist the zoom / hidden-layer / time-travel window so reopening this
    // record+attribute restores exactly where the user left off.
    persistView();
  }

  render();
}

/**
 * Builds a collapsible "Timeline" section (caret + body) for one attribute
 * and renders the timeline lazily on first expand. Returns the section
 * element so the caller can attach it next to the field in the view dialog.
 *
 * @param {Object} ctx  Same shape as `renderDatapotTimeline`'s `ctx`.
 * @returns {HTMLElement}
 */
export function mountDatapotTimeline(ctx) {
  const section = document.createElement('div');
  section.className = 'datapot-tl-section';
  section.setAttribute('data-testid', 'datapot-tl-section-' + String(ctx.attribute));

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'datapot-tl-toggle';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('data-testid', 'button-datapot-tl-toggle-' + String(ctx.attribute));
  toggle.innerHTML = '<span class="datapot-caret">▸</span> ' +
    escapeHtml(t('relation.datapot.timeline.title', 'Timeline'));
  section.appendChild(toggle);

  const body = document.createElement('div');
  body.className = 'datapot-tl-body';
  body.setAttribute('hidden', '');
  section.appendChild(body);

  let rendered = false;
  toggle.addEventListener('click', () => {
    const open = !body.hasAttribute('hidden');
    if (open) {
      body.setAttribute('hidden', '');
      toggle.setAttribute('aria-expanded', 'false');
      const c = toggle.querySelector('.datapot-caret');
      if (c) c.textContent = '▸';
    } else {
      body.removeAttribute('hidden');
      toggle.setAttribute('aria-expanded', 'true');
      const c = toggle.querySelector('.datapot-caret');
      if (c) c.textContent = '▾';
      if (!rendered) { renderDatapotTimeline(body, ctx); rendered = true; }
    }
  });

  return section;
}

/**
 * Returns true when the given (record, attribute) datapot has at least one
 * `set` op recorded — i.e. there is a timeline worth showing.
 *
 * @param {Object} log
 * @param {string|number} record
 * @param {string} attribute
 * @returns {boolean}
 */
export function hasTimelineData(log, record, attribute) {
  const ops = opsForDatapot(log, record, attribute);
  for (const op of ops) {
    if (op.op_type === OP_TYPES.SET) return true;
  }
  return false;
}
