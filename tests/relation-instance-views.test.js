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

import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { snapshotGlobals, restoreGlobalsAfter } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
  pretendToBeVisual: true,
  url: 'http://localhost/',
});
// Snapshot pristine globals NOW (before any mutation below). This file defines
// tests both before and after several top-level `await import(...)`, so the
// restore must be registered at the very END of the module (see bottom) — a
// root after() registered here would otherwise run between the pre-await and
// post-await tests and delete the globals the later tests need.
const __globalsSnapshot = snapshotGlobals();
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
  const titleText = firstCard.querySelector('.data-card-title')?.textContent || '';
  const values = Array.from(firstCard.querySelectorAll('.data-card-value')).map((e) => e.textContent);
  assert.ok(titleText === 'Alice' || values.includes('Alice'), 'string field rendered');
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
  st.rel_options.editable = true;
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

/* ===================================================================== *
 * Analysis view sub-tabs: matrix / clustering / multivariate
 *
 * The Analysis view ships four sub-tabs. The pairwise sub-tab (correlation.js)
 * is covered elsewhere; the other three renderers live in matrix.js
 * (initMatrixView/calculateMatrix + initMultivariateView/updateMultivariateUI)
 * and clustering.js/structure.js (renderDiagram/initDiagramView). All of them
 * read their scaffold out of the analysis panel that initRelationInstance bakes
 * into every instance container, so the tests below mount a real instance with
 * numeric columns and drive each renderer directly against that live scaffold.
 *
 * Each renderer takes its host helpers through its own setXDeps. We reuse the
 * real state getters (getUiState/getSortedIndices/getDiagramNodes/…) so the
 * renderers read/write the instance's live uiState exactly as in production.
 * The clustering renderer paints onto a <canvas>; jsdom has no 2D context, so
 * the canvas's getContext is stubbed and the tests assert the scaffold and the
 * per-node draw calls rather than pixels.
 * ===================================================================== */

const {
  getUiState, getSortedIndices, getFilteredIndices, setFilteredIndices,
  setSortedIndices, getDiagramNodes, setDiagramNodes, getColumnsVisible,
  setColumnsVisible,
} = await import('../client/src/core/state.js');

const {
  setMatrixDeps, initMatrixView, calculateMatrix, initMultivariateView,
  updateMultivariateUI,
} = await import('../client/src/views/matrix.js');

const { renderDiagram } = await import('../client/src/views/clustering.js');
const { initDiagramView } = await import('../client/src/views/structure.js');

setMatrixDeps({
  getAtt: (st, i) => (st.columnAtts && st.columnAtts[i]) || att(st.columnTypes[i]),
  escapeHtml: escapeHtmlStub,
  getSortedIndices,
  getUiState,
  runMultivariate: () => rendered.push('multivariate'),
});

// Re-register clustering with the full dependency set (the earlier call only
// wired resolveColumnKind for stripBase64FromFileColumns); resolveColumnKind is
// preserved so the mount path keeps working.
setClusteringDeps({
  el: (sel, st) => (st && st.container ? st.container.querySelector(sel) : document.querySelector(sel)),
  showToast: noop,
  logOperation: noop,
  resolveColumnKind: resolveKind,
  getSortedIndices,
  getFilteredIndices,
  setFilteredIndices,
  setSortedIndices,
  getDiagramNodes,
  setDiagramNodes,
  getColumnsVisible,
  setColumnsVisible,
});

// Re-assert this file's module singletons before every test so another file's
// top-level setXxxDeps cannot bleed in when isolation is off.
beforeEach(() => {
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
  setClusteringDeps({ resolveColumnKind: resolveKind });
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
  setMatrixDeps({
    getAtt: (st, i) => (st.columnAtts && st.columnAtts[i]) || att(st.columnTypes[i]),
    escapeHtml: escapeHtmlStub,
    getSortedIndices,
    getUiState,
    runMultivariate: () => rendered.push('multivariate'),
  });
  setClusteringDeps({
    el: (sel, st) => (st && st.container ? st.container.querySelector(sel) : document.querySelector(sel)),
    showToast: noop,
    logOperation: noop,
    resolveColumnKind: resolveKind,
    getSortedIndices,
    getFilteredIndices,
    setFilteredIndices,
    setSortedIndices,
    getDiagramNodes,
    setDiagramNodes,
    getColumnsVisible,
    setColumnsVisible,
  });
});

/**
 * Mounts a fresh instance whose columns/items are tuned for analysis. Defaults
 * to three numeric (int) columns plus one categorical (string) column so the
 * matrix/multivariate renderers have ≥2 numeric series to work with.
 */
function mountAnalysisInstance(columns, items) {
  document.body.innerHTML = '';
  rendered.length = 0;
  const container = document.createElement('div');
  document.body.appendChild(container);
  const relationData = {
    name: 'Measures',
    columns: columns || { x: att('int'), y: att('int'), z: att('int'), label: att('string') },
    items: items || [[1, 2, 3, 'a'], [4, 5, 6, 'b'], [7, 8, 9, 'c'], [2, 1, 4, 'd']],
    rel_options: {
      editable: false,
      general_view_options: ['Table', 'Analysis'],
      general_always_visible_options: [],
      general_superadmin_options: [],
      show_stats: true,
    },
  };
  const st = initRelationInstance(container, relationData);
  return { st, container };
}

/** A no-op 2D context good enough for renderDiagram under jsdom. */
function makeRecordingCtx() {
  const calls = { clearRect: 0, fillRect: 0, arc: 0, fill: 0, stroke: 0, fillText: 0 };
  const ctx = {
    clearRect: () => { calls.clearRect++; },
    fillRect: () => { calls.fillRect++; },
    beginPath: noop,
    arc: () => { calls.arc++; },
    fill: () => { calls.fill++; },
    stroke: () => { calls.stroke++; },
    fillText: () => { calls.fillText++; },
  };
  return { ctx, calls };
}

/* -------------------------------- matrix --------------------------------- */

test('analysis scaffold: exposes the matrix config controls', () => {
  const { container } = mountAnalysisInstance();
  const matrix = container.querySelector('.view-analysis .analysis-matrix');
  assert.ok(matrix, 'matrix sub-tab scaffold present');
  assert.ok(matrix.querySelector('.matrix-type-select'), 'type select present');
  assert.ok(matrix.querySelector('.matrix-method-select'), 'method select present');
  assert.ok(matrix.querySelector('.btn-calculate-matrix'), 'calculate button present');
  assert.ok(matrix.querySelector('.matrix-result'), 'result container present');
});

test('initMatrixView: seeds the placeholder and keeps the Calculate button', () => {
  const { st, container } = mountAnalysisInstance();
  initMatrixView(st);
  const result = container.querySelector('.analysis-matrix .matrix-result');
  assert.match(result.textContent, /select_calc_msg/, 'placeholder prompt shown');
  assert.ok(container.querySelector('.analysis-matrix .btn-calculate-matrix'),
    'calculate button still present after (re)binding');
});

test('calculateMatrix: renders a heatmap table over the numeric columns', () => {
  const { st, container } = mountAnalysisInstance();
  calculateMatrix(st);
  const table = container.querySelector('.analysis-matrix .matrix-result table.matrix-heatmap');
  assert.ok(table, 'a heatmap table was rendered');
  // Three numeric columns → a 3×3 body of cells (label/string is excluded).
  const bodyRows = table.querySelectorAll('tbody tr');
  assert.equal(bodyRows.length, 3, 'one row per numeric column');
  assert.equal(bodyRows[0].querySelectorAll('td').length, 3, 'one cell per numeric column');
  const result = getUiState(st).analysisResult;
  assert.equal(result.type, 'matrix', 'matrix result stashed on uiState');
  assert.deepEqual(result.columns, ['x', 'y', 'z'], 'numeric columns recorded');
});

test('calculateMatrix: warns when fewer than two numeric columns exist', () => {
  const { st, container } = mountAnalysisInstance(
    { x: att('int'), label: att('string') },
    [[1, 'a'], [2, 'b']],
  );
  calculateMatrix(st);
  const result = container.querySelector('.analysis-matrix .matrix-result');
  assert.match(result.textContent, /need_2_matrix/, 'insufficient-columns message shown');
  assert.equal(result.querySelectorAll('table').length, 0, 'no heatmap table built');
});

/* ------------------------------ clustering ------------------------------- */

test('analysis scaffold: exposes the clustering config and canvas', () => {
  const { container } = mountAnalysisInstance();
  const clustering = container.querySelector('.view-analysis .analysis-clustering');
  assert.ok(clustering, 'clustering sub-tab scaffold present');
  assert.ok(clustering.querySelector('.tsne-clusters'), 'cluster-count input present');
  assert.ok(clustering.querySelector('.tsne-perplexity'), 'perplexity input present');
  assert.ok(clustering.querySelector('.tsne-iterations'), 'iterations input present');
  assert.ok(clustering.querySelector('.btn-run-clustering'), 'run button present');
  assert.ok(clustering.querySelector('.diagram-canvas'), 'diagram canvas present');
});

test('renderDiagram: draws one arc per node onto the stubbed context', () => {
  const { st, container } = mountAnalysisInstance();
  const canvas = container.querySelector('.diagram-canvas');
  const { ctx, calls } = makeRecordingCtx();
  canvas.getContext = () => ctx;
  setDiagramNodes(st, [
    { idx: 0, x: 20, y: 20, radius: 6, color: '#e41a1c', cluster: 0 },
    { idx: 1, x: 60, y: 60, radius: 6, color: '#377eb8', cluster: 1 },
  ]);
  renderDiagram(st);
  assert.equal(calls.clearRect, 1, 'canvas cleared once');
  assert.ok(calls.arc >= 2, 'at least one arc drawn per node');
});

test('initDiagramView: renders the diagram and wires the canvas click handler', () => {
  const { st, container } = mountAnalysisInstance();
  const canvas = container.querySelector('.diagram-canvas');
  const { ctx } = makeRecordingCtx();
  canvas.getContext = () => ctx;
  setDiagramNodes(st, []);
  initDiagramView(st);
  assert.equal(typeof canvas._diagramClickHandler, 'function',
    'click handler attached to the canvas');
  assert.ok(container.querySelector('.analysis-clustering .btn-run-clustering'),
    'run-clustering button still present after rebinding');
});

/* ----------------------------- multivariate ------------------------------ */

test('analysis scaffold: exposes the multivariate method and column selectors', () => {
  const { container } = mountAnalysisInstance();
  const mv = container.querySelector('.view-analysis .analysis-multivariate');
  assert.ok(mv, 'multivariate sub-tab scaffold present');
  assert.ok(mv.querySelector('.multivariate-method-select'), 'method select present');
  assert.ok(mv.querySelector('.mv-col-checkboxes'), 'column checkbox host present');
  assert.ok(mv.querySelector('.btn-run-multivariate'), 'run button present');
  assert.ok(mv.querySelector('.multivariate-result'), 'result container present');
});

test('initMultivariateView: seeds the intro and builds a checkbox per numeric column', () => {
  const { st, container } = mountAnalysisInstance();
  initMultivariateView(st);
  const mv = container.querySelector('.analysis-multivariate');
  assert.match(mv.querySelector('.multivariate-result').textContent, /multivariate_intro/,
    'intro placeholder shown');
  const checkboxes = mv.querySelectorAll('.mv-col-checkboxes .mv-col-cb');
  assert.equal(checkboxes.length, 3, 'one checkbox per numeric column (label excluded)');
});

test('updateMultivariateUI: canonical method reveals the X/Y dual selectors', () => {
  const { st, container } = mountAnalysisInstance();
  const mv = container.querySelector('.analysis-multivariate');
  mv.querySelector('.multivariate-method-select').value = 'canonical';
  updateMultivariateUI(st);
  const dyn = mv.querySelector('.canonical-config-dynamic');
  assert.ok(dyn, 'canonical config block injected');
  assert.ok(dyn.querySelector('.canonical-x-select'), 'X predictor selector present');
  assert.ok(dyn.querySelector('.canonical-y-select'), 'Y outcome selector present');
  assert.equal(mv.querySelector('.pca-components-row').style.display, 'none',
    'component-count row hidden for canonical');
});

test('updateMultivariateUI: manova method reveals the grouping selector', () => {
  const { st, container } = mountAnalysisInstance();
  const mv = container.querySelector('.analysis-multivariate');
  mv.querySelector('.multivariate-method-select').value = 'manova';
  updateMultivariateUI(st);
  const dyn = mv.querySelector('.manova-config-dynamic');
  assert.ok(dyn, 'manova config block injected');
  const groupSelect = dyn.querySelector('.manova-group-select');
  assert.ok(groupSelect, 'grouping selector present');
  // The lone categorical column ("label") is offered as a grouping option.
  const opts = Array.from(groupSelect.querySelectorAll('option')).map((o) => o.textContent);
  assert.ok(opts.includes('label'), 'categorical column offered for grouping');
});

test('updateMultivariateUI: pca method shows the component-count row', () => {
  const { st, container } = mountAnalysisInstance();
  const mv = container.querySelector('.analysis-multivariate');
  mv.querySelector('.multivariate-method-select').value = 'pca';
  updateMultivariateUI(st);
  assert.equal(mv.querySelector('.pca-components-row').style.display, 'flex',
    'component-count row visible for pca');
  assert.equal(mv.querySelectorAll('.canonical-config-dynamic, .manova-config-dynamic').length, 0,
    'no method-specific config blocks for pca');
});

// Register the globals restore LAST — after every test above (including the ones
// defined after the top-level `await import(...)` calls) is registered — so the
// root after() hook runs once, after the whole file's tests, and only then
// restores the pristine snapshot captured at the top.
restoreGlobalsAfter(__globalsSnapshot);
