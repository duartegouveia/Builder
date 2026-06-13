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

/* ===================================================================== *
 * Cards / Agenda / Structure render functions
 *
 * relation-instance.js hard-imports renderCardsView, renderAgendaView and
 * renderStructure, so importing the instance module above already loaded all
 * three. Each takes its host helpers through its own setXDeps; below we wire
 * the minimum stubs that produce real DOM, then (a) exercise every render
 * function directly against a hand-built container, and (b) prove
 * switchViewForInstance dispatches into each of them by mounting an instance
 * configured with every view and asserting the matching container fills in.
 * ===================================================================== */

const { setCardsDeps, renderCardsView } = await import('../client/src/views/cards.js');
const { setAgendaDeps, renderAgendaView, extractAgendaDates } =
  await import('../client/src/views/agenda.js');
const { setStructureDeps, renderStructure } =
  await import('../client/src/views/structure.js');
const { DEFAULT_REL_OPTIONS } = await import('../client/src/core/constants.js');

/** Minimal HTML escape good enough for the markup these views emit. */
function escapeHtmlStub(s) {
  return String(s ?? '').replace(/[&<>"]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

setCardsDeps({
  t: (k) => k,
  el: (sel) => document.querySelector(sel),
  escapeHtml: escapeHtmlStub,
  getAtt: (st, i) => (st.columnAtts && st.columnAtts[i]) || att(st.columnTypes[i]),
  getAttDisplayName: (st, i) => st.columnNames[i],
  formatCellValue: (v) => String(v ?? ''),
  getColumnOptions: () => ({}),
  buildMultiOptionsMenuHtml: () => '',
  handleMultiAction: noop,
  shouldShowHierarchy: () => false,
  showNestedRelationDialog: noop,
  closeAllMenus: noop,
  showGenericDialog: noop,
  renderQrToCanvas: noop,
  applyFilters: noop,
  applySorting: noop,
  handleRowOperation: noop,
});

setAgendaDeps({
  elMain: (sel) => document.querySelector(sel),
  numericToGregorianDisplay: (n) => String(n),
});

setStructureDeps({
  el: (sel, st) => (st && st.container ? st.container.querySelector(sel) : document.querySelector(sel)),
  elMain: (sel) => document.querySelector(sel),
  getAtt: (st, i) => (st.columnAtts && st.columnAtts[i]) || att(st.columnTypes[i]),
  isAttObject: (v) => !!(v && typeof v === 'object'),
  getAttDisplayName: (st, i) => st.columnNames[i],
  translateKind: (k) => k,
  resolveAttColumns,
  buildColumnDependencies: noop,
  updateJsonOutput: noop,
  renderTable: noop,
  showToast: noop,
  showConfirmDialog: (_msg, onConfirm) => onConfirm && onConfirm(),
  buildObjectEditor: () => document.createElement('div'),
  all_entities: {},
  isAssociationAtt: () => false,
  getAssociationConfig: () => null,
  getColumnOptions: () => ({}),
  isLookupAtt: () => false,
});

/* ------------------------------- cards ----------------------------------- */

/** Hand-builds the container + state the cards renderer expects. */
function buildCardsState() {
  document.body.innerHTML = '';
  const container = document.createElement('div');
  container.innerHTML =
    '<div class="cards-view-wrapper"><div class="cards-content"></div>' +
    '<div class="cards-navigation"></div></div>';
  document.body.appendChild(container);
  const st = {
    container,
    relation: { name: 'People', items: [['Alice', 30], ['Bob', 25]] },
    columnNames: ['name', 'age'],
    columnTypes: ['string', 'number'],
    columnAtts: [att('string'), att('number')],
    rel_options: { ...DEFAULT_REL_OPTIONS },
  };
  return { st, container };
}

test('renderCardsView: builds one data-card per row inside the grid', () => {
  const { st, container } = buildCardsState();
  renderCardsView(st);
  const cards = container.querySelectorAll('.cards-content .data-card');
  assert.equal(cards.length, 2, 'one card per item');
  assert.ok(container.querySelector('.cards-grid'), 'a cards grid wrapper exists');
});

test('renderCardsView: renders each visible field as a card value', () => {
  const { st, container } = buildCardsState();
  renderCardsView(st);
  const firstCard = container.querySelector('.data-card');
  const values = Array.from(firstCard.querySelectorAll('.data-card-value')).map((e) => e.textContent);
  assert.ok(values.includes('Alice'), 'string field rendered');
  assert.ok(values.includes('30'), 'number field rendered');
});

test('renderCardsView: builds the pagination/navigation bar', () => {
  const { st, container } = buildCardsState();
  renderCardsView(st);
  assert.ok(container.querySelector('.cards-navigation .cards-page-size'),
    'page-size selector present');
  assert.ok(container.querySelector('.cards-navigation .cards-pagination'),
    'pagination buttons present');
});

test('renderCardsView: shows an empty-state message when there are no items', () => {
  const { st, container } = buildCardsState();
  st.relation.items = [];
  renderCardsView(st);
  assert.equal(container.querySelectorAll('.data-card').length, 0, 'no cards');
  assert.ok(container.querySelector('.cards-content p'), 'empty-state message shown');
});

/* ------------------------------- agenda ---------------------------------- */

/** Hand-builds the container + state the agenda renderer expects. */
function buildAgendaState() {
  document.body.innerHTML = '';
  const container = document.createElement('div');
  container.innerHTML = '<div class="view-agenda"></div>';
  document.body.appendChild(container);
  const st = {
    container,
    relation: {
      name: 'Events',
      items: [['Launch', '2026-01-15'], ['Review', '2026-02-20']],
    },
    columnNames: ['title', 'when'],
    columnTypes: ['string', 'date'],
    columnAtts: [att('string'), att('date')],
    rel_options: { ...DEFAULT_REL_OPTIONS },
  };
  return { st, container };
}

test('extractAgendaDates: collects one date-set per date column', () => {
  const { st } = buildAgendaState();
  const sets = extractAgendaDates(st);
  assert.equal(sets.length, 1, 'only the date column yields a set');
  assert.equal(sets[0].colIdx, 1, 'set points at the date column');
  assert.equal(sets[0].dates.length, 2, 'both row dates extracted');
  assert.equal(sets[0].dates[0].date, '2026-01-15');
});

test('renderAgendaView: mounts the calendar/legend/drill scaffold', () => {
  const { st, container } = buildAgendaState();
  const prevCreate = window.createAgendaView;
  const prevLegend = window.renderAgendaLegend;
  let receivedDateSets = null;
  window.createAgendaView = (el, cfg) => { receivedDateSets = cfg.dateSets; return {}; };
  window.renderAgendaLegend = noop;
  try {
    renderAgendaView(st);
    const view = container.querySelector('.view-agenda');
    assert.ok(view.querySelector('.rel-agenda-calendar-wrap'), 'calendar wrap mounted');
    assert.ok(view.querySelector('.rel-agenda-legend-wrap'), 'legend wrap mounted');
    assert.ok(view.querySelector('.rel-agenda-drill-area'), 'drill area mounted');
    assert.ok(Array.isArray(receivedDateSets) && receivedDateSets.length === 1,
      'extracted date-sets were forwarded to the calendar widget');
  } finally {
    window.createAgendaView = prevCreate;
    window.renderAgendaLegend = prevLegend;
  }
});

test('renderAgendaView: falls back to a message when the calendar widget is absent', () => {
  const { st, container } = buildAgendaState();
  const prevCreate = window.createAgendaView;
  delete window.createAgendaView;
  try {
    renderAgendaView(st);
    const view = container.querySelector('.view-agenda');
    assert.ok(/not loaded/i.test(view.textContent), 'absent-widget fallback shown');
  } finally {
    window.createAgendaView = prevCreate;
  }
});

/* ----------------------------- structure --------------------------------- */

/** Hand-builds the container + state the structure renderer expects. */
function buildStructureState() {
  document.body.innerHTML = '';
  const container = document.createElement('div');
  container.innerHTML = '<div class="structure-panel"></div>';
  document.body.appendChild(container);
  const columns = { name: 'string', age: 'number' };
  const { names, types, atts } = resolveAttColumns(columns);
  const st = {
    container,
    relation: { name: 'People', columns, items: [{ name: 'Alice', age: 30 }] },
    columnNames: names,
    columnTypes: types,
    columnAtts: atts,
    rel_options: { ...DEFAULT_REL_OPTIONS },
  };
  return { st, container };
}

test('renderStructure: builds a columns table with one row per column', () => {
  const { st, container } = buildStructureState();
  renderStructure(st);
  const rows = container.querySelectorAll('.structure-panel .structure-columns-table tbody tr');
  assert.equal(rows.length, 2, 'one structure row per column');
});

test('renderStructure: renders the toolbar with the new-column button', () => {
  const { st, container } = buildStructureState();
  renderStructure(st);
  assert.ok(container.querySelector('.structure-panel .structure-toolbar'),
    'toolbar present');
  assert.ok(container.querySelector('.structure-panel .structure-btn-new'),
    'new-column button present');
});

test('renderStructure: shows a placeholder when no relation is loaded', () => {
  const { st, container } = buildStructureState();
  st.relation = null;
  renderStructure(st);
  const panel = container.querySelector('.structure-panel');
  assert.equal(panel.querySelectorAll('.structure-columns-table').length, 0,
    'no columns table without a relation');
  assert.ok(panel.querySelector('p'), 'placeholder message shown');
});

/* ----------------------- dispatch through switchView --------------------- */

/**
 * Mounts an instance configured with every built-in view so switchViewForInstance
 * has a real container to dispatch into for each one.
 */
function mountFullInstance() {
  document.body.innerHTML = '';
  rendered.length = 0;
  const container = document.createElement('div');
  document.body.appendChild(container);
  const relationData = {
    name: 'Events',
    columns: { title: att('string'), when: att('date') },
    items: [['Launch', '2026-01-15'], ['Review', '2026-02-20']],
    rel_options: {
      editable: false,
      general_view_options: ['Table', 'Cards', 'Agenda', 'Structure', 'Pivot'],
      general_always_visible_options: [],
      general_superadmin_options: [],
      show_stats: true,
    },
  };
  const st = initRelationInstance(container, relationData);
  return { st, container };
}

test('switchViewForInstance: dispatches into the cards renderer', () => {
  const { st, container } = mountFullInstance();
  switchViewForInstance(st, 'cards');
  const cardsView = container.querySelector('.view-cards');
  assert.equal(cardsView.style.display, 'block', 'cards container shown');
  assert.equal(cardsView.querySelectorAll('.data-card').length, 2,
    'cards renderer produced a card per row');
});

test('switchViewForInstance: dispatches into the agenda renderer', () => {
  const prevCreate = window.createAgendaView;
  const prevLegend = window.renderAgendaLegend;
  window.createAgendaView = () => ({});
  window.renderAgendaLegend = noop;
  try {
    const { st, container } = mountFullInstance();
    switchViewForInstance(st, 'agenda');
    const agendaView = container.querySelector('.view-agenda');
    assert.equal(agendaView.style.display, 'block', 'agenda container shown');
    assert.ok(agendaView.querySelector('.rel-agenda-calendar-wrap'),
      'agenda renderer mounted its calendar scaffold');
  } finally {
    window.createAgendaView = prevCreate;
    window.renderAgendaLegend = prevLegend;
  }
});

test('switchViewForInstance: dispatches into the structure renderer', () => {
  const { st, container } = mountFullInstance();
  switchViewForInstance(st, 'structure');
  const structureView = container.querySelector('.view-structure');
  assert.equal(structureView.style.display, 'block', 'structure container shown');
  assert.ok(structureView.querySelector('.structure-columns-table'),
    'structure renderer built its columns table');
});
