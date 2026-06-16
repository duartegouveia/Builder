/**
 * Unit + DOM tests for the structurepot 2D visualisation
 * (client/src/views/structurepot-view.js, task-767).
 *
 * Pure-layout coverage (no DOM): buildGraphModel, computeFixedLayout (positions
 * within bounds, one per node), computeForceLayout (determinism by seed +
 * bounds), and renderStructurepotDiagram guarding a missing 2D context.
 * DOM coverage (jsdom): mountStructurepotView builds the toolbar (mode select,
 * time slider, play button, counts), canvas + legend, and the mode toggle
 * re-renders; destroy() clears the play timer so the test process exits.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

import {
  setStructurepotDeps,
  createStructurepot,
  registerSet,
  registerDimension,
  setKey,
} from '../client/src/data/structurepot.js';

import {
  buildGraphModel,
  computeFixedLayout,
  computeForceLayout,
  computeLayout,
  renderStructurepotDiagram,
  mountStructurepotView,
} from '../client/src/views/structurepot-view.js';

const ENTITIES = {
  Person: { columns: { id: 'id', name: 'string' }, items: [[1, 'Alice'], [2, 'Bob'], [3, 'Carol']] },
  Company: { columns: { id: 'id', name: 'string' }, items: [[10, 'Acme'], [11, 'Globex']] },
};

function buildModel() {
  setStructurepotDeps({ all_entities: ENTITIES });
  const sp = createStructurepot({ name: 'org' });
  const person = registerSet(sp, { kind: 'relation', entity: 'Person' });
  const company = registerSet(sp, { kind: 'relation', entity: 'Company' });
  registerDimension(sp, { name: 'worksAt', fromSets: [setKey(person)], toSets: [setKey(company)] });
  const edges = [
    { rowId: 1, dimId: -1, from: [{ entity: 'Person', id: 1 }], to: [{ entity: 'Company', id: 10 }], created_atime: '2026-01-01T00:00:00Z', deleted_atime: null, btime: null },
    { rowId: 2, dimId: -1, from: [{ entity: 'Person', id: 2 }], to: [{ entity: 'Company', id: 11 }], created_atime: '2026-02-01T00:00:00Z', deleted_atime: null, btime: null },
  ];
  return { sp, edges };
}

/* ───────────────────── Graph model ───────────────────── */

test('buildGraphModel: one node per resolved set element, one graph edge per pair', () => {
  const { sp, edges } = buildModel();
  const graph = buildGraphModel(sp, edges);
  assert.equal(graph.nodes.length, 5); // 3 persons + 2 companies
  assert.equal(graph.edges.length, 2);
  const aliceToAcme = graph.edges.find((e) => e.from === 'Person:1' && e.to === 'Company:10');
  assert.ok(aliceToAcme);
  // Each set has its own colour.
  const personColor = graph.nodes.find((n) => n.key === 'Person:1').color;
  const companyColor = graph.nodes.find((n) => n.key === 'Company:10').color;
  assert.notEqual(personColor, companyColor);
});

/* ───────────────────── Fixed layout ───────────────────── */

test('computeFixedLayout: one position per node, all within bounds', () => {
  const { sp, edges } = buildModel();
  const graph = buildGraphModel(sp, edges);
  const pos = computeFixedLayout(graph, { width: 800, height: 600 });
  assert.equal(Object.keys(pos).length, graph.nodes.length);
  for (const node of graph.nodes) {
    const p = pos[node.key];
    assert.ok(p, 'node ' + node.key + ' has a position');
    assert.ok(p.x >= -1 && p.x <= 801, 'x within bounds');
    assert.ok(p.y >= -1 && p.y <= 601, 'y within bounds');
  }
});

/* ───────────────────── Force layout ───────────────────── */

test('computeForceLayout: deterministic for a fixed seed, within bounds', () => {
  const { sp, edges } = buildModel();
  const graph = buildGraphModel(sp, edges);
  const a = computeForceLayout(graph, { width: 800, height: 600, iterations: 50, seed: 7 });
  const b = computeForceLayout(graph, { width: 800, height: 600, iterations: 50, seed: 7 });
  assert.deepEqual(a, b);
  const c = computeForceLayout(graph, { width: 800, height: 600, iterations: 50, seed: 99 });
  assert.notDeepEqual(a, c);
  for (const node of graph.nodes) {
    const p = a[node.key];
    assert.ok(p.x >= 0 && p.x <= 800);
    assert.ok(p.y >= 0 && p.y <= 600);
  }
});

test('computeLayout dispatches by mode; empty graph yields empty positions', () => {
  const empty = { nodes: [], edges: [] };
  assert.deepEqual(computeLayout('fixed', empty), {});
  assert.deepEqual(computeLayout('force', empty), {});
});

/* ───────────────────── Render guard ───────────────────── */

test('renderStructurepotDiagram returns false without a 2D context', () => {
  const { sp, edges } = buildModel();
  const graph = buildGraphModel(sp, edges);
  const pos = computeFixedLayout(graph);
  assert.equal(renderStructurepotDiagram({}, graph, pos), false);
  assert.equal(renderStructurepotDiagram(null, graph, pos), false);
});

/* ───────────────────── DOM mount ───────────────────── */

test('mountStructurepotView: builds toolbar, canvas, legend; mode toggle re-renders; destroy clears timer', () => {
  const dom = new JSDOM('<!DOCTYPE html><body><div id="host"></div></body>');
  const { window } = dom;
  const prevWindow = global.window;
  const prevDocument = global.document;
  global.window = window;
  global.document = window.document;
  try {
    const { sp, edges } = buildModel();
    const host = window.document.getElementById('host');
    const ctrl = mountStructurepotView(host, sp, edges, { width: 400, height: 300 });

    assert.ok(host.querySelector('[data-testid="structurepot-view"]'));
    const modeSelect = host.querySelector('[data-testid="select-structurepot-mode"]');
    const slider = host.querySelector('[data-testid="slider-structurepot-time"]');
    const playBtn = host.querySelector('[data-testid="button-structurepot-play"]');
    const canvas = host.querySelector('[data-testid="canvas-structurepot"]');
    const legend = host.querySelector('[data-testid="legend-structurepot"]');
    assert.ok(modeSelect && slider && playBtn && canvas && legend);

    // Timeline has 2 distinct creation instants → slider max = 2.
    assert.equal(slider.max, '2');
    // Legend lists both sets.
    assert.equal(legend.querySelectorAll('.structurepot-legend-item').length, 2);

    // Toggle to force mode re-renders without throwing.
    modeSelect.value = 'force';
    modeSelect.dispatchEvent(new window.Event('change'));
    assert.equal(ctrl.graph.nodes.length, 5);

    ctrl.destroy();
    assert.equal(host.innerHTML, '');
  } finally {
    global.window = prevWindow;
    global.document = prevDocument;
  }
});
