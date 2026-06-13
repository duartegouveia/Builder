/**
 * Safety-net tests for the per-instance view lifecycle in
 * client/src/views/relation-instance.js — `initRelationInstance` and
 * `switchViewForInstance`.
 *
 * initRelationInstance builds an independent relation instance inside a DOM
 * container: it derives instanceState, fills in rel_options defaults, paints the
 * view-tabs + one container per configured view, wires listeners, and renders
 * the first view. switchViewForInstance hides every sibling view container,
 * shows the chosen one, and dispatches to that view's renderer. These tests pin
 * the structural contract — which containers exist, which one is visible, and
 * that switching toggles visibility — so a refactor of the God-object extraction
 * can't silently break embedded/nested relation rendering.
 *
 * The module imports its pure helpers directly but takes host helpers through
 * setRelationInstanceDeps; renderTable (called for the table view) takes its own
 * via setTableDeps, and stripBase64FromFileColumns (clustering.js) needs one
 * clustering dep. All are stubbed to the minimum that produces real structure.
 * The configured views are Table + Pivot specifically because Pivot's renderer
 * is an injected dep (stubbable to a no-op), while Cards/Structure/Agenda
 * renderers are hard imports that would pull in unrelated wiring.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
  pretendToBeVisual: true,
  url: 'http://localhost/',
});
global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;
global.MutationObserver = dom.window.MutationObserver;
global.localStorage = dom.window.localStorage;
global.requestAnimationFrame = () => 0;
globalThis.t = (k) => k;
globalThis.tf = (k) => k;
dom.window.t = (k) => k;
dom.window.tf = (k) => k;

const noop = () => {};

/** Resolves an att descriptor (or raw kind string) to its kind token. */
const resolveKind = (v) =>
  (v && typeof v === 'object' && v.attribute_kind ? v.attribute_kind[0] : (v || 'string'));

/** Builds the {names,types,atts} triple the instance expects from a columns map. */
function resolveAttColumns(columns) {
  const names = Object.keys(columns || {});
  const types = [];
  const atts = [];
  for (const n of names) {
    const a = columns[n];
    if (a && typeof a === 'object') {
      atts.push(a);
      types.push((a.attribute_kind && a.attribute_kind[0]) || 'string');
    } else {
      atts.push({ attribute_kind: [a || 'string'] });
      types.push(a || 'string');
    }
  }
  return { names, types, atts };
}

const { setTableDeps, renderTable } = await import('../client/src/views/table.js');
setTableDeps({
  appendDerivedCellInput: () => false,
  applyConditionalFormatting: noop,
  attachTableEventListeners: noop,
  el: (sel) => document.querySelector(sel),
  getColumnWidth: () => 0,
  getCurrentPageIndices: (st) => (st.relation.items || []).map((_, i) => i),
  getSortIndicator: () => '',
  getVisibleColumnIndices: (st) => st.columnNames.map((_, i) => i),
  renderGroupByPanel: noop,
  renderPagination: noop,
  reorderRowByDragDrop: noop,
  setupResizeHandle: noop,
  shouldShowHierarchy: () => false,
  syncFooterColumnWidths: noop,
  updateHeaderCheckbox: noop,
});

const { setClusteringDeps } = await import('../client/src/views/clustering.js');
setClusteringDeps({ resolveColumnKind: resolveKind });

const { setRelationInstanceDeps, initRelationInstance, switchViewForInstance } =
  await import('../client/src/views/relation-instance.js');

// Records which injected view renderers fired, so we can assert dispatch.
const rendered = [];
setRelationInstanceDeps({
  buildColumnDependencies: noop,
  getEffectiveAlwaysVisibleOptions: () => [],
  getNavigationBreadcrumbs: () => [],
  hideKeyboardHelpTooltip: noop,
  isInsideNestedRelation: () => false,
  renderAI: () => rendered.push('ai'),
  renderAnalysis: () => rendered.push('analysis'),
  renderPivot: () => rendered.push('pivot'),
  renderSaved: () => rendered.push('saved'),
  resolveAttColumns,
  showKeyboardHelpTooltip: noop,
  switchView: noop,
  updateDetailPanelState: noop,
  VIEW_DISPLAY_NAMES: { table: 'Table', pivot: 'Pivot' },
  VIEW_TAB_ICONS: { table: '📋', pivot: '📊' },
  all_entities: {},
});

/** Minimal att descriptor of a single kind. */
function att(kind) { return { attribute_kind: [kind] }; }

/**
 * Fresh container + relation, mounted in a clean DOM. Configures Table + Pivot
 * views so we exercise both a hard-imported renderer (table) and an injected one
 * (pivot) without dragging in the other view modules.
 */
function mountInstance(relOverrides = {}) {
  document.body.innerHTML = '';
  rendered.length = 0;
  const container = document.createElement('div');
  document.body.appendChild(container);
  const relationData = {
    name: 'People',
    columns: { name: att('string'), age: att('number') },
    items: [['Alice', 30], ['Bob', 25]],
    rel_options: Object.assign({
      editable: false,
      general_view_options: ['Table', 'Pivot'],
      general_always_visible_options: [],
      general_superadmin_options: [],
      show_stats: true,
    }, relOverrides),
  };
  const st = initRelationInstance(container, relationData);
  return { st, container };
}

/* ------------------------------ instance init ---------------------------- */

test('initRelationInstance: returns a registered instance and tags the container', () => {
  const { st, container } = mountInstance();
  assert.ok(st, 'an instance state is returned');
  assert.ok(st.uid, 'the instance has a uid');
  assert.ok(container.classList.contains('relation-instance'));
  assert.ok(container.classList.contains('relation_' + st.uid),
    'container is tagged with its instance class');
});

test('initRelationInstance: renders one view tab per configured view', () => {
  const { container } = mountInstance();
  const tabs = Array.from(container.querySelectorAll('.view-tab')).map((b) => b.dataset.view);
  assert.deepEqual(tabs, ['table', 'pivot']);
  // The first tab starts active.
  assert.ok(container.querySelector('.view-tab').classList.contains('active'));
});

test('initRelationInstance: creates a view-content container for every view', () => {
  const { container } = mountInstance();
  assert.ok(container.querySelector('.view-table'), 'table container exists');
  assert.ok(container.querySelector('.view-pivot'), 'pivot container exists');
});

test('initRelationInstance: shows the first view and renders its table rows', () => {
  const { container } = mountInstance();
  const tableView = container.querySelector('.view-table');
  const pivotView = container.querySelector('.view-pivot');
  assert.equal(tableView.style.display, 'block', 'initial table view visible');
  assert.equal(pivotView.style.display, 'none', 'other views hidden');
  assert.equal(container.querySelectorAll('.view-table tbody tr').length, 2,
    'the table view rendered one row per item');
});

/* ------------------------------- switching ------------------------------- */

test('switchViewForInstance: toggles which view container is visible', () => {
  const { st, container } = mountInstance();
  const tableView = container.querySelector('.view-table');
  const pivotView = container.querySelector('.view-pivot');

  switchViewForInstance(st, 'pivot');
  assert.equal(tableView.style.display, 'none', 'table hidden after switch');
  assert.equal(pivotView.style.display, 'block', 'pivot shown after switch');

  switchViewForInstance(st, 'table');
  assert.equal(tableView.style.display, 'block', 'table shown again');
  assert.equal(pivotView.style.display, 'none', 'pivot hidden again');
});

test('switchViewForInstance: dispatches to the matching view renderer', () => {
  const { st } = mountInstance();
  rendered.length = 0;
  switchViewForInstance(st, 'pivot');
  assert.ok(rendered.includes('pivot'), 'the pivot renderer was invoked');
});

test('switchViewForInstance: search/actions toolbar is only visible for table/cards views', () => {
  const { st, container } = mountInstance({
    // give the toolbar something to render so the wrapper exists
    general_always_visible_options: [],
  });
  // The quick-search wrapper exists for table/cards-capable instances.
  const searchWrapper = container.querySelector('.quick-search-wrapper');
  assert.ok(searchWrapper, 'search wrapper present');

  switchViewForInstance(st, 'pivot');
  assert.equal(searchWrapper.style.display, 'none', 'search hidden on pivot view');

  switchViewForInstance(st, 'table');
  assert.equal(searchWrapper.style.display, '', 'search shown on table view');
});
