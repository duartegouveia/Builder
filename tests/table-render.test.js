/**
 * Safety-net tests for `renderTable` (client/src/views/table.js).
 *
 * renderTable paints the main table view: header row (one <th> per visible
 * column), the data <tbody>, an optional stats <tfoot>, and the pagination
 * mount. The module imports its pure helpers directly but receives all
 * host-owned helpers (DOM lookup, pagination, event wiring, page-index math,
 * etc.) through setTableDeps — so this harness injects small stubs for those
 * and asserts the structural output for a tiny relation.
 *
 * A single jsdom window is the ambient DOM. requestAnimationFrame is stubbed to
 * a no-op so the post-insert height calculation (which needs layout) is skipped;
 * it never affects the structural output under test. `t`/`tf` are runtime
 * globals the header/footer markup reaches for.
 */

import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
global.requestAnimationFrame = () => 0;
globalThis.t = (k) => k;
globalThis.tf = (k) => k;

const { setTableDeps, renderTable } = await import('../client/src/views/table.js');
const { setFilteringDeps } = await import('../client/src/core/filtering.js');
const { setQuickSearchText } = await import('../client/src/core/state.js');

const noop = () => {};

/**
 * Installs deps that make renderTable produce its full structure without the
 * real Relation Builder host: every column is visible, every row is on the
 * current page, hierarchy is off, and the wiring/persistence hooks are no-ops.
 */
setTableDeps({
  appendDerivedCellInput: () => false,
  applyConditionalFormatting: noop,
  attachTableEventListeners: noop,
  el: (sel) => document.querySelector(sel),
  getColumnWidth: () => 0,
  getCurrentPageIndices: (st) => st.relation.items.map((_, i) => i),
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
// Re-assert this file's module singletons before every test so another file's
// top-level setTableDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setTableDeps({
    appendDerivedCellInput: () => false,
    applyConditionalFormatting: noop,
    attachTableEventListeners: noop,
    el: (sel) => document.querySelector(sel),
    getColumnWidth: () => 0,
    getCurrentPageIndices: (st) => st.relation.items.map((_, i) => i),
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
});

/** Minimal att descriptor of a single kind. */
function att(kind) { return { attribute_kind: [kind] }; }

/**
 * Builds a fresh instance-style state plus an attached `.relation-table-container`
 * to render into, so each test starts clean. `rel_options` carries only the flags
 * renderTable reads structurally.
 */
function makeState(relOverrides = {}) {
  // Reset the shared DOM so duplicate ids (e.g. #relation-pagination) from a
  // prior test can't shadow a scoped lookup in this one.
  document.body.innerHTML = '';
  const container = document.createElement('div');
  container.className = 'relation-table-container';
  // st.container is queried for `.relation-table-container`, so wrap it.
  const wrapper = document.createElement('div');
  wrapper.appendChild(container);
  document.body.appendChild(wrapper);

  const st = {
    container: wrapper,
    columnNames: ['name', 'age'],
    columnTypes: ['string', 'number'],
    columnAtts: [att('string'), att('number')],
    relation: {
      name: 'People',
      columns: { name: att('string'), age: att('number') },
      items: [['Alice', 30], ['Bob', 25], ['Carol', 41]],
    },
    options: {},
    schemaErrorsByColumn: {},
    rel_options: Object.assign({
      editable: false,
      show_multicheck: true,
      show_natural_order: true,
      show_id: false,
      show_column_kind: true,
      show_stats: true,
      general_line_options: [],
      order: {},
    }, relOverrides),
  };
  return { st, container };
}

/* -------------------------------- header --------------------------------- */

test('renderTable: emits one sortable header per data column with its name', () => {
  const { st, container } = makeState();
  renderTable(st);

  const names = Array.from(
    container.querySelectorAll('thead .relation-th-sortable .relation-col-name'))
    .map((s) => s.textContent.trim());
  assert.deepEqual(names, ['name', 'age']);
});

test('renderTable: shows the column kind label when show_column_kind is on, hides it when off', () => {
  const on = makeState();
  renderTable(on.st);
  assert.equal(on.container.querySelectorAll('.relation-col-type').length, 2);

  const off = makeState({ show_column_kind: false });
  renderTable(off.st);
  assert.equal(off.container.querySelectorAll('.relation-col-type').length, 0);
});

/* --------------------------------- body ---------------------------------- */

test('renderTable: renders one <tbody> row per item, tagged with its row index', () => {
  const { st, container } = makeState();
  renderTable(st);

  const rows = container.querySelectorAll('tbody tr');
  assert.equal(rows.length, 3);
  assert.deepEqual(
    Array.from(rows).map((r) => r.dataset.rowIdx),
    ['0', '1', '2']);
});

test('renderTable: the natural-order index column is shown/hidden by show_natural_order', () => {
  const shown = makeState({ show_natural_order: true });
  renderTable(shown.st);
  const firstIdxTd = shown.container.querySelector('tbody tr .relation-td-index');
  assert.ok(firstIdxTd, 'index cell exists');
  assert.ok(!firstIdxTd.classList.contains('hidden'), 'visible when flag on');
  assert.equal(firstIdxTd.textContent, '1', 'shows 1-based position');

  const hidden = makeState({ show_natural_order: false });
  renderTable(hidden.st);
  const hiddenIdxTd = hidden.container.querySelector('tbody tr .relation-td-index');
  assert.ok(hiddenIdxTd.classList.contains('hidden'), 'hidden when flag off');
});

/* -------------------------------- footer --------------------------------- */

test('renderTable: a stats footer with one Σ button per column appears only when show_stats is on', () => {
  const on = makeState({ show_stats: true });
  renderTable(on.st);
  assert.ok(on.container.querySelector('tfoot'), 'footer present');
  assert.equal(on.container.querySelectorAll('.btn-stats').length, 2,
    'one stats button per data column');

  const off = makeState({ show_stats: false });
  renderTable(off.st);
  assert.equal(off.container.querySelector('tfoot'), null, 'no footer when stats off');
  assert.equal(off.container.querySelectorAll('.btn-stats').length, 0);
});

test('renderTable: an empty relation renders its empty state without a stats footer', () => {
  const { st, container } = makeState({ show_stats: true });
  st.relation.items = [];
  st.columnAtts[0] = { attribute_kind: ['string'], mandatory: true };
  st.relation.columns.name = st.columnAtts[0];
  renderTable(st);
  assert.equal(container.querySelectorAll('tbody tr:not(.relation-empty-state)').length, 0);
  assert.ok(container.querySelector('.relation-empty-state'), 'empty state actions are rendered');
  const noResults = container.querySelector('[data-testid="table-no-results"]');
  assert.ok(noResults, 'no-results message is rendered');
  assert.ok(noResults.closest('tbody tr.relation-empty-state'), 'no-results message lives inside the results area (tbody), not above the table');
  const createBtn = container.querySelector('[data-empty-action="new-row"]');
  const createFastBtn = container.querySelector('[data-empty-action="new-fast-row"]');
  const importBtn = container.querySelector('[data-empty-action="import"]');
  assert.ok(createBtn && createBtn.classList.contains('empty-state-action-primary'), 'empty-state New button uses the primary style');
  assert.ok(createFastBtn && createFastBtn.classList.contains('empty-state-action-fast'), 'empty-state New Fast button uses the orange fast style');
  assert.equal(createBtn.nextElementSibling, createFastBtn, 'empty-state New Fast button sits immediately to the right of New');
  assert.ok(createFastBtn.textContent.startsWith('＋⚡'), 'empty-state New Fast button combines + and ⚡');
  assert.ok(importBtn && !importBtn.classList.contains('empty-state-action-primary'), 'empty-state Import button stays secondary');
  assert.equal(container.querySelector('tfoot'), null,
    'stats footer is suppressed when there are no rows');
});

/* ------------------------------ pagination -------------------------------- */

test('renderTable: always mounts the pagination container', () => {
  const { st, container } = makeState();
  renderTable(st);
  const pag = container.querySelector('#relation-pagination');
  assert.ok(pag, 'pagination mount exists');
  assert.ok(pag.classList.contains('relation-pagination'));
});

/* --------------------------- defensive guards ----------------------------- */

test('renderTable: a relation missing its data shows the "no data" message', () => {
  const { st, container } = makeState();
  st.relation = { name: 'Empty' }; // no columns / items
  renderTable(st);
  assert.ok(container.textContent.includes('No data to display'));
  assert.equal(container.querySelector('tbody'), null);
});

test('renderTable: an empty quick search offers a clear action and shows no results', () => {
  const { st, container } = makeState();
  st.relation.items = [];
  setQuickSearchText(st, 'missing');
  renderTable(st);

  assert.ok(container.querySelector('[data-testid="table-no-results"]'));
  assert.ok(container.querySelector('[data-testid="table-clear-search"]'));
});

/* -------------------------- hierarchy indicator --------------------------- */

test('renderTable: hierarchy indicator renders the decorative pyramid SVG instead of tree emoji', () => {
  setFilteringDeps({
    t: (k) => k,
    getVisibleColumnIndices: (st) => st.columnNames.map((_, i) => i),
    shouldShowHierarchy: () => true,
  });
  setTableDeps({
    appendDerivedCellInput: () => false,
    applyConditionalFormatting: noop,
    attachTableEventListeners: noop,
    el: (sel) => document.querySelector(sel),
    getColumnWidth: () => 0,
    getCurrentPageIndices: (st) => st.relation.items.map((_, i) => i),
    getSortIndicator: () => '',
    getVisibleColumnIndices: (st) => st.columnNames.map((_, i) => i),
    renderGroupByPanel: noop,
    renderPagination: noop,
    reorderRowByDragDrop: noop,
    setupResizeHandle: noop,
    shouldShowHierarchy: () => true,
    syncFooterColumnWidths: noop,
    updateHeaderCheckbox: noop,
  });

  const { st, container } = makeState({
    show_hierarchy: true,
    hierarchy_column: 'parent',
    hierarchy_root_value: '',
  });
  st.columnNames = ['id', 'name', 'parent'];
  st.columnTypes = ['id', 'string', 'string'];
  st.columnAtts = [att('id'), att('string'), att('string')];
  st.relation = {
    name: 'Categories',
    columns: { id: att('id'), name: att('string'), parent: att('string') },
    items: [['1', 'Root', ''], ['2', 'Child', '1']],
  };

  renderTable(st);

  const indicator = container.querySelector('[data-testid="hierarchy-breadcrumb"] .hierarchy-indicator');
  assert.ok(indicator, 'hierarchy indicator is rendered');
  assert.ok(!indicator.textContent.includes('🌳'), 'tree emoji is removed');
  assert.equal(indicator.textContent.trim(), 'relation.hierarchy.indicator_label');

  const svg = indicator.querySelector('svg.hierarchy-indicator-icon');
  assert.ok(svg, 'pyramid SVG icon is rendered inside hierarchy indicator');
  assert.equal(svg.getAttribute('aria-hidden'), 'true');
  assert.equal(svg.getAttribute('stroke'), 'currentColor');
  assert.ok(svg.querySelectorAll('path').length >= 2, 'pyramid SVG draws outline and front edge');
});

test('renderTable: hierarchy info badge opens help dialog on click and keyboard activation', () => {
  setTableDeps({
    appendDerivedCellInput: () => false,
    applyConditionalFormatting: noop,
    attachTableEventListeners: noop,
    el: (sel) => document.querySelector(sel),
    getColumnWidth: () => 0,
    getCurrentPageIndices: (st) => st.relation.items.map((_, i) => i),
    getSortIndicator: () => '',
    getVisibleColumnIndices: (st) => st.columnNames.map((_, i) => i),
    renderGroupByPanel: noop,
    renderPagination: noop,
    reorderRowByDragDrop: noop,
    setupResizeHandle: noop,
    shouldShowHierarchy: () => true,
    syncFooterColumnWidths: noop,
    updateHeaderCheckbox: noop,
  });

  const { st, container } = makeState({
    show_hierarchy: true,
    hierarchy_column: 'parent',
    hierarchy_root_value: '',
  });
  st.columnNames = ['id', 'name', 'parent'];
  st.columnTypes = ['id', 'string', 'string'];
  st.columnAtts = [att('id'), att('string'), att('string')];
  st.relation = {
    name: 'Categories',
    columns: { id: att('id'), name: att('string'), parent: att('string') },
    items: [['1', 'Root', ''], ['2', 'Child', '1']],
  };

  renderTable(st);

  const badge = container.querySelector('[data-testid="hierarchy-info-badge"]');
  assert.ok(badge, 'hierarchy info badge is rendered');
  assert.ok(badge.classList.contains('info-badge'), 'inherits .info-badge base styling');
  assert.ok(badge.classList.contains('hierarchy-info-badge'), 'has .hierarchy-info-badge modifier');
  assert.equal(badge.getAttribute('role'), 'button');
  assert.equal(badge.getAttribute('tabindex'), '0');

  badge.click();
  let overlay = document.querySelector('.hierarchy-help-overlay');
  assert.ok(overlay, 'clicking hierarchy info badge opens help dialog');
  overlay.querySelector('[data-testid="hierarchy-help-close"]').click();
  assert.equal(document.querySelector('.hierarchy-help-overlay'), null, 'close button dismisses help dialog');

  badge.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  overlay = document.querySelector('.hierarchy-help-overlay');
  assert.ok(overlay, 'pressing Enter on hierarchy info badge opens help dialog');
  overlay.remove();

  badge.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: ' ', bubbles: true }));
  overlay = document.querySelector('.hierarchy-help-overlay');
  assert.ok(overlay, 'pressing Space on hierarchy info badge opens help dialog');
  overlay.remove();
});

test('CSS: .hierarchy-info-badge uses legible >=22px dimensions and centered typography in both stylesheets', () => {
  const cssFiles = [
    new URL('../client/src/css/relation-help.css', import.meta.url),
    new URL('../client/src/styles_relation.css', import.meta.url),
  ];

  for (const fileUrl of cssFiles) {
    const css = readFileSync(fileUrl, 'utf8');
    const match = css.match(/\.hierarchy-info-badge\s*\{([^}]*)\}/);
    assert.ok(match, `.hierarchy-info-badge rule exists in ${fileUrl.pathname}`);
    const body = match[1];

    const widthMatch = body.match(/width:\s*(\d+)px/);
    const heightMatch = body.match(/height:\s*(\d+)px/);
    assert.ok(widthMatch && Number(widthMatch[1]) >= 22, `width >= 22px in ${fileUrl.pathname}`);
    assert.ok(heightMatch && Number(heightMatch[1]) >= 22, `height >= 22px in ${fileUrl.pathname}`);
    assert.doesNotMatch(body, /font-size:\s*0\.6rem/, `font-size is no longer shrunk to 0.6rem in ${fileUrl.pathname}`);
    assert.match(body, /font-size:\s*var\(--text-base\)/, `font-size uses var(--text-base) in ${fileUrl.pathname}`);
    assert.match(body, /line-height:\s*1\b/, `line-height: 1 keeps glyph centered in ${fileUrl.pathname}`);
  }
});
