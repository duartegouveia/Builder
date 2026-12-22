import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
global.requestAnimationFrame = () => 0;
window.t = (k) => k;
window.tf = (k, p) => {
  if (!p) return k;
  return k + ':' + JSON.stringify(p);
};
globalThis.t = window.t;
globalThis.tf = window.tf;

const { setTableDeps, renderTable } = await import('../client/src/views/table.js');
const { setSpreadsheetDeps, renderSpreadsheet, undoLastSpreadsheetPaste } = await import('../client/src/views/spreadsheet.js');
const { setTableInstanceDeps, showRowMenuForInstance } = await import('../client/src/views/table-instance.js');
const { setFilteringDeps, applyFilters } = await import('../client/src/core/filtering.js');
const { setSortingDeps, applySorting } = await import('../client/src/core/sorting.js');
const { setDerivedDeps, resolveDerivedCell, clearDerivedCache, isDerivedColumn } = await import('../client/src/core/derived.js');
const { setRowOpsDeps, showRowOperationsMenu, handleRowOperation, startAnchoredInsert, showRowNewDialog, closeRowOperationPanel } = await import('../client/src/ui/row-operations.js');
const { showToast } = await import('../client/src/ui/dialogs.js');
const {
  getSortedIndices,
  getSortCriteria,
  setSortCriteria,
  getFilters,
  setFilters,
  setCurrentView,
  getCurrentView
} = await import('../client/src/core/state.js');
const {
  getManualOrder,
  remapManualOrderIds,
  findRowIndexById
} = await import('../client/src/core/manual-order.js');

const noop = () => {};
const flush = () => new Promise((r) => setTimeout(r, 10));

let toasts = [];

function createEditInputHtml(type, value, colIdx, st) {
  if (type === 'id') return `<span class="readonly-id">${value ?? ''}</span>`;
  if (type === 'derived') return `<span class="readonly-derived">—</span>`;
  const valStr = value === null || value === undefined ? '' : (typeof value === 'object' && 'value' in value ? String(value.value) : String(value));
  return `<input type="text" data-col="${colIdx}" value="${valStr}" />`;
}

function installDeps() {
  toasts = [];
  const trackToast = (msg, type, duration, options) => {
    toasts.push({ msg, type, duration, options });
    showToast(msg, type, duration || 3000, options);
  };

  setDerivedDeps({
    getAtt: (st, c) => st.columnAtts[c],
    resolveLookupPath: () => ({ value: null, targetType: 'string' }),
    evaluateSpreadsheet: () => null
  });

  setFilteringDeps({
    shouldShowHierarchy: (st) => !!(st.rel_options && st.rel_options.show_hierarchy),
    resolveDerivedCell
  });

  setSortingDeps({
    t: window.t,
    filterByQuickSearch: (st, indices) => indices,
    resolveDerivedCell
  });

  setTableDeps({
    appendDerivedCellInput: (td, st, rowIdx, colIdx) => {
      if (!isDerivedColumn(st, colIdx)) return false;
      const r = resolveDerivedCell(st, rowIdx, colIdx);
      td.textContent = r && !r.error && r.value != null ? String(r.value) : '';
      return true;
    },
    applyConditionalFormatting: noop,
    attachTableEventListeners: noop,
    el: (sel, st) => (st && st.container ? st.container.querySelector(sel) : document.querySelector(sel)),
    getColumnWidth: () => 0,
    getCurrentPageIndices: (st) => getSortedIndices(st),
    getSortIndicator: () => '',
    getVisibleColumnIndices: (st) => st.columnNames.map((_, i) => i),
    renderGroupByPanel: noop,
    renderPagination: noop,
    reorderRowByDragDrop: noop,
    setupResizeHandle: noop,
    shouldShowHierarchy: (st) => !!(st.rel_options && st.rel_options.show_hierarchy),
    syncFooterColumnWidths: noop,
    updateHeaderCheckbox: noop
  });

  setTableInstanceDeps({
    el: (sel, st) => (st && st.container ? st.container.querySelector(sel) : document.querySelector(sel)),
    getCurrentPageIndices: (st) => getSortedIndices(st),
    isCardinalityMaxReached: (st) => {
      const max = st.rel_options && st.rel_options.cardinality_max;
      return max != null && st.relation.items.length >= max;
    },
    shouldShowHierarchy: (st) => !!(st.rel_options && st.rel_options.show_hierarchy),
    showStatisticsPanelForInstance: noop
  });

  setRowOpsDeps({
    el: (sel, st) => (st && st.container ? st.container.querySelector(sel) : document.querySelector(sel)),
    getAtt: (st, c) => st.columnAtts[c],
    getAttFullName: (st, c) => st.columnNames[c],
    getAttDisplayName: (st, c) => st.columnNames[c],
    getI18nText: (v) => (typeof v === 'string' ? v : ''),
    renderTable,
    renderSpreadsheet,
    getCurrentView,
    clearDerivedCache,
    showToast: trackToast,
    closeAllMenus: () => {
      document.querySelectorAll('.row-ops-menu').forEach((m) => m.remove());
    },
    closeChildDialogs: noop,
    createEditInputHtml,
    createInputForType: createEditInputHtml,
    getColumnOptions: () => ({}),
    getMultiBaseType: () => null,
    isCardinalityMaxReached: (st) => {
      const max = st.rel_options && st.rel_options.cardinality_max;
      return max != null && st.relation.items.length >= max;
    },
    isMultiBehavior: () => false,
    isAttDateColumn: () => false,
    initLookupDependencyListeners: noop,
    outputRelationState: noop,
    updateJsonOutput: noop,
    updateDetailPanelState: noop,
    updateSelectSupplementaryOnSave: noop,
    getDetailPanel: () => null,
    resolveOptionsForDisplay: (o) => o,
    syncCounterpartAssociation: noop
  });

  setSpreadsheetDeps({
    getVisibleColumnIndices: (st) => st.columnNames.map((_, i) => i),
    getAtt: (st, c) => st.columnAtts[c],
    getAttDisplayName: (st, c) => st.columnNames[c],
    resolveDerivedCell,
    isDerivedColumn,
    clearDerivedCache,
    showToast: trackToast,
    startAnchoredInsert,
    showRowMenuForInstance,
    isCardinalityMaxReached: (st) => {
      const max = st.rel_options && st.rel_options.cardinality_max;
      return max != null && st.relation.items.length >= max;
    }
  });
}

function makeState({
  withOrderCol = false,
  withDerived = false,
  withHierarchy = false,
  withValidation = false,
  view = 'table',
  items = null
} = {}) {
  document.body.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'relation-container';
  root.innerHTML = `
    <div class="relation-table-container"></div>
    <div class="view-spreadsheet">
      <div class="spreadsheet-toolbar"></div>
      <div class="spreadsheet-table-container"></div>
    </div>
  `;
  document.body.appendChild(root);

  const columnNames = ['id', 'name', 'price'];
  const columnTypes = ['id', 'string', 'float'];
  const columnAtts = [
    { attribute_kind: ['id'] },
    {
      attribute_kind: ['text'],
      default_value: 'DefaultName',
      ...(withValidation ? { validations: [{ type: 'not_empty', severity: 'error' }] } : {})
    },
    { attribute_kind: ['float'], default_value: 0 }
  ];

  if (withDerived) {
    columnNames.push('double');
    columnTypes.push('derived');
    columnAtts.push({
      attribute_kind: ['derived'],
      derived: { mode: 'expression', expression: 'price * 2', type: 'float' },
      editable: false
    });
  }
  if (withOrderCol) {
    columnNames.push('order');
    columnTypes.push('int');
    columnAtts.push({ attribute_kind: ['int'] });
  }
  if (withHierarchy) {
    columnNames.push('parent');
    columnTypes.push('string');
    columnAtts.push({ attribute_kind: ['text'] });
  }

  const defaultItems = items || [
    [1, 'A', 10],
    [2, 'B', 20],
    [3, 'C', 30]
  ].map((base, i) => {
    const r = [...base];
    if (withDerived) r.push(null);
    if (withOrderCol) r.push((i + 1) * 2 - 1);
    if (withHierarchy) r.push('P1');
    return r;
  });

  const relOptions = {
    editable: true,
    show_multicheck: false,
    show_natural_order: true,
    show_id: true,
    show_column_kind: false,
    show_stats: false,
    show_hierarchy: withHierarchy,
    hierarchy_column: 'parent',
    hierarchy_root_value: '',
    single_item_mode: 'dialog',
    general_line_options: ['View', 'Edit', 'Copy', 'New', 'Delete'],
    manual_order: [],
    order: { DragDrop_Order: true, Coluna_Order: 'order' }
  };

  const st = {
    uid: 'test-rel',
    container: root,
    columnNames,
    columnTypes,
    columnAtts,
    relation: {
      name: 'Products',
      columns: Object.fromEntries(columnNames.map((n, i) => [n, columnAtts[i]])),
      rel_options: relOptions,
      items: defaultItems,
      log: []
    },
    options: {},
    schemaErrorsByColumn: {},
    rel_options: relOptions
  };

  setCurrentView(st, view);
  if (view === 'spreadsheet') renderSpreadsheet(st);
  else renderTable(st);
  return st;
}

function visibleNames(st) {
  applyFilters(st);
  applySorting(st);
  return getSortedIndices(st).map((idx) => st.relation.items[idx][1]);
}

function setFormValue(colIdx, val) {
  const input = document.querySelector(`.nested-relation-dialog [data-col="${colIdx}"]`);
  assert.ok(input, `expected input for col ${colIdx}`);
  input.value = String(val);
}

beforeEach(() => {
  installDeps();
});

test('row menu (both showRowOperationsMenu and showRowMenuForInstance) offers Insert Above and Insert Below', () => {
  const st = makeState();
  showRowOperationsMenu(1, 10, 10, st);
  assert.ok(document.querySelector('[data-testid="button-row-insert-above"]'));
  assert.ok(document.querySelector('[data-testid="button-row-insert-below"]'));
  document.querySelector('.row-ops-menu').remove();

  showRowMenuForInstance(st, 1, 10, 10);
  assert.ok(document.querySelector('[data-testid="button-row-insert-above"]'));
  assert.ok(document.querySelector('[data-testid="button-row-insert-below"]'));
});

test('A,B,C -> A,B,X,C via Insert Below on B (options manual_order), creates own negative ID and never copies anchor', async () => {
  const st = makeState();
  handleRowOperation(st, 1, 'insert-below'); // anchor = B (id 2)
  await flush();

  // Default values come from New flow, NOT from anchor B ('B', 20)
  const nameInput = document.querySelector('.nested-relation-dialog [data-col="1"]');
  const priceInput = document.querySelector('.nested-relation-dialog [data-col="2"]');
  assert.equal(nameInput.value, 'DefaultName');
  assert.equal(priceInput.value, '0');

  setFormValue(1, 'X');
  setFormValue(2, '15');
  document.querySelector('.nested-relation-dialog .save-record').click();
  await flush();

  assert.deepEqual(visibleNames(st), ['A', 'B', 'X', 'C']);
  const created = st.relation.items.find((r) => r[1] === 'X');
  assert.ok(created, 'X must exist in model items');
  assert.equal(created[0], -1, 'new record must get its own temporary negative ID');
  assert.notEqual(created[0], 2, 'must never copy anchor ID');
  assert.deepEqual(getManualOrder(st), [1, 2, -1, 3]);

  // Sync ack remap of temporary ID -1 -> server ID 42 preserves manual order
  remapManualOrderIds(st, new Map([['-1', 42]]));
  created[0] = 42;
  assert.deepEqual(getManualOrder(st), [1, 2, 42, 3]);
  assert.deepEqual(visibleNames(st), ['A', 'B', 'X', 'C']);
});

test('configured order column: A,B,C -> A,B,X,C reuses Coluna_Order with odd integers and undo restores exact order', async () => {
  const st = makeState({ withOrderCol: true });
  handleRowOperation(st, 1, 'insert-below');
  await flush();

  setFormValue(1, 'X');
  setFormValue(2, '15');
  document.querySelector('.nested-relation-dialog .save-record').click();
  await flush();

  assert.deepEqual(visibleNames(st), ['A', 'B', 'X', 'C']);
  const orderColIdx = st.columnNames.indexOf('order');
  const orderedPairs = getSortedIndices(st).map((i) => [st.relation.items[i][1], st.relation.items[i][orderColIdx]]);
  assert.deepEqual(orderedPairs, [['A', 1], ['B', 3], ['X', 5], ['C', 7]]);

  // Undo removes ONLY X (by ID) and restores A=1, B=3, C=5
  const undoToast = toasts.find((t) => t.options && typeof t.options.onAction === 'function');
  assert.ok(undoToast, 'save toast should expose Undo action');
  undoToast.options.onAction();
  assert.deepEqual(visibleNames(st), ['A', 'B', 'C']);
  assert.equal(st.relation.items.length, 3);
  const restoredPairs = getSortedIndices(st).map((i) => [st.relation.items[i][1], st.relation.items[i][orderColIdx]]);
  assert.deepEqual(restoredPairs, [['A', 1], ['B', 3], ['C', 5]]);
});

test('extremes: insert above first row (A) and below last row (C)', async () => {
  const st = makeState();
  handleRowOperation(st, 0, 'insert-above'); // above A
  await flush();
  setFormValue(1, 'First');
  setFormValue(2, '5');
  document.querySelector('.nested-relation-dialog .save-record').click();
  await flush();
  assert.deepEqual(visibleNames(st), ['First', 'A', 'B', 'C']);

  const idxC = findRowIndexById(st, 3);
  handleRowOperation(st, idxC, 'insert-below'); // below C
  await flush();
  setFormValue(1, 'Last');
  setFormValue(2, '99');
  document.querySelector('.nested-relation-dialog .save-record').click();
  await flush();
  assert.deepEqual(visibleNames(st), ['First', 'A', 'B', 'C', 'Last']);
});

test('dependent calculated field: price 15 -> double 30 updates immediately after anchored insert in Spreadsheet', async () => {
  const st = makeState({ withDerived: true, view: 'spreadsheet' });

  // Click cell in row B (ss-row 2) to activate row B in Spreadsheet
  const cellB = st.container.querySelector('td.ss-cell[data-ss-row="2"][data-ss-col="2"]');
  assert.ok(cellB, 'row B cell must render in spreadsheet');
  cellB.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true }));

  const insertBelowBtn = st.container.querySelector('[data-testid="button-ss-insert-below"]');
  assert.ok(insertBelowBtn && !insertBelowBtn.disabled, 'Spreadsheet Insert Below button must be enabled');
  insertBelowBtn.click();
  await flush();

  setFormValue(1, 'X');
  setFormValue(2, '15');
  document.querySelector('.nested-relation-dialog .save-record').click();
  await flush();

  assert.deepEqual(visibleNames(st), ['A', 'B', 'X', 'C']);
  const xIdx = st.relation.items.findIndex((r) => r[1] === 'X');
  const doubleColIdx = st.columnNames.indexOf('double');
  const derived = resolveDerivedCell(st, xIdx, doubleColIdx);
  assert.equal(derived.value, 30, 'derived double column must evaluate to 30 for price 15');

  // Also verify the rendered spreadsheet cell displays 30
  const xRowEl = st.container.querySelector(`.spreadsheet-table tbody tr[data-row-idx="${xIdx}"]`);
  assert.ok(xRowEl, 'X row must be rendered in spreadsheet');
  const doubleTd = xRowEl.querySelector(`td[data-col="${doubleColIdx}"]`);
  assert.equal(doubleTd.textContent.trim(), '30');

  // Ctrl+Z / undoLastSpreadsheetPaste undoes the anchored insert cleanly
  assert.equal(undoLastSpreadsheetPaste(st), true);
  assert.deepEqual(visibleNames(st), ['A', 'B', 'C']);
});

test('active value sort: explicit choice to keep sort preserves sort and returning to manual order restores A,B,X,C', async () => {
  const st = makeState();
  setSortCriteria(st, [{ column: 2, direction: 'desc', options: {} }]); // C(30), B(20), A(10)
  renderTable(st);
  assert.deepEqual(visibleNames(st), ['C', 'B', 'A']);

  const idxB = findRowIndexById(st, 2);
  handleRowOperation(st, idxB, 'insert-below');
  await flush();

  const choiceDialog = document.querySelector('[data-testid="anchor-sort-choice-dialog"]');
  assert.ok(choiceDialog, 'must prompt explicitly when value sort is active');
  assert.equal(getSortCriteria(st).length, 1, 'must NOT clear sort silently');

  choiceDialog.querySelector('[data-testid="button-anchor-keep-sort"]').click();
  await flush();

  setFormValue(1, 'X');
  setFormValue(2, '25'); // between C(30) and B(20) in desc sort
  document.querySelector('.nested-relation-dialog .save-record').click();
  await flush();

  // Active value sort is preserved: C(30), X(25), B(20), A(10)
  assert.equal(getSortCriteria(st).length, 1);
  assert.deepEqual(visibleNames(st), ['C', 'X', 'B', 'A']);

  // Returning to manual order restores A, B, X, C!
  setSortCriteria(st, []);
  assert.deepEqual(visibleNames(st), ['A', 'B', 'X', 'C']);
});

test('active value sort: choosing switch to manual order clears sort on save, but cancelling leaves sort untouched', async () => {
  const st = makeState();
  setSortCriteria(st, [{ column: 2, direction: 'desc', options: {} }]);
  renderTable(st);

  // First try: switch-manual then CANCEL the New dialog -> sortCriteria must remain intact
  handleRowOperation(st, 1, 'insert-below');
  await flush();
  document.querySelector('[data-testid="button-anchor-switch-manual"]').click();
  await flush();
  closeRowOperationPanel(st);
  assert.equal(getSortCriteria(st).length, 1, 'cancelling must not alter active sort');
  assert.equal(st.relation.items.length, 3, 'cancelling must not add a row');

  // Second try: switch-manual and SAVE -> switches to manual order and places X below B
  handleRowOperation(st, 1, 'insert-below');
  await flush();
  document.querySelector('[data-testid="button-anchor-switch-manual"]').click();
  await flush();
  setFormValue(1, 'X');
  setFormValue(2, '15');
  document.querySelector('.nested-relation-dialog .save-record').click();
  await flush();

  assert.equal(getSortCriteria(st).length, 0, 'saving with switch-manual clears active sort');
  assert.deepEqual(visibleNames(st), ['A', 'B', 'X', 'C']);
});

test('anchor removed before save: keeps draft intact and prompts for a new position', async () => {
  const st = makeState();
  handleRowOperation(st, 1, 'insert-below'); // anchor = B (id 2)
  await flush();

  setFormValue(1, 'DraftX');
  setFormValue(2, '15');

  // Simulate anchor B being removed while the user was editing the draft
  const bIdx = findRowIndexById(st, 2);
  st.relation.items.splice(bIdx, 1);

  document.querySelector('.nested-relation-dialog .save-record').click();
  await flush();

  // Prompt appears, New dialog stays open, and user draft is preserved!
  const missingPrompt = document.querySelector('[data-testid="anchor-missing-prompt"]');
  assert.ok(missingPrompt, 'must ask for a new position when anchor disappeared');
  assert.equal(document.querySelector('.nested-relation-dialog [data-col="1"]').value, 'DraftX');
  assert.equal(document.querySelector('.nested-relation-dialog [data-col="2"]').value, '15');
  assert.equal(st.relation.items.length, 2, 'must not save before user picks a new position');

  // User chooses "Start of list" -> saves preserved draft at the beginning
  missingPrompt.querySelector('[data-testid="button-anchor-pos-start"]').click();
  await flush();

  assert.deepEqual(visibleNames(st), ['DraftX', 'A', 'C']);
  const created = st.relation.items.find((r) => r[1] === 'DraftX');
  assert.equal(created[2], 15);
});

test('hierarchy context: pre-fills parent from anchor context without copying other anchor fields', async () => {
  const st = makeState({ withHierarchy: true });
  // Row B has parent 'P1', name 'B', price 20
  handleRowOperation(st, 1, 'insert-below');
  await flush();

  const parentColIdx = st.columnNames.indexOf('parent');
  const parentInput = document.querySelector(`.nested-relation-dialog [data-col="${parentColIdx}"]`);
  assert.equal(parentInput.value, 'P1', 'parent column must come from hierarchy context');
  assert.equal(document.querySelector('.nested-relation-dialog [data-col="1"]').value, 'DefaultName');

  setFormValue(1, 'ChildX');
  setFormValue(2, '15');
  document.querySelector('.nested-relation-dialog .save-record').click();
  await flush();

  const created = st.relation.items.find((r) => r[1] === 'ChildX');
  assert.equal(created[parentColIdx], 'P1');
});

test('active filter hiding new row: explains and offers Show row without clearing filters silently', async () => {
  const st = makeState();
  // Filter to show only rows with name 'A' or 'B'
  setFilters(st, { 1: { type: 'values', values: ['A', 'B'] } });
  renderTable(st);
  assert.deepEqual(visibleNames(st), ['A', 'B']);

  handleRowOperation(st, 1, 'insert-below'); // below B
  await flush();
  setFormValue(1, 'HiddenX');
  setFormValue(2, '15');
  document.querySelector('.nested-relation-dialog .save-record').click();
  await flush();

  // Filters must NOT be cleared silently
  assert.equal(Object.keys(getFilters(st)).length, 1);
  assert.deepEqual(visibleNames(st), ['A', 'B']);

  // A warning toast explains it is hidden and offers "Show row"
  const hiddenToast = toasts.find((t) => t.msg === 'relation.rowops.hidden_by_filter');
  assert.ok(hiddenToast, 'must explain that the new row is hidden by active filters');
  assert.equal(hiddenToast.options.actionLabel, 'relation.rowops.show_hidden_row');

  // Clicking "Show row" explicitly clears filters and reveals HiddenX in its anchored manual position
  hiddenToast.options.onAction();
  assert.equal(Object.keys(getFilters(st)).length, 0);
  assert.deepEqual(visibleNames(st), ['A', 'B', 'HiddenX', 'C']);
});

test('undo removes ONLY the created ID even if another row was added afterwards', async () => {
  const st = makeState();
  handleRowOperation(st, 1, 'insert-below');
  await flush();
  setFormValue(1, 'X');
  setFormValue(2, '15');
  document.querySelector('.nested-relation-dialog .save-record').click();
  await flush();

  // Another unrelated row is added afterwards
  st.relation.items.push([99, 'Later', 50]);

  const undoToast = toasts.find((t) => t.options && t.options.actionLabel === 'relation.toast.undo');
  assert.ok(undoToast);
  undoToast.options.onAction();

  assert.equal(st.relation.items.some((r) => r[1] === 'X'), false, 'X must be removed');
  assert.equal(st.relation.items.some((r) => r[0] === 99 && r[1] === 'Later'), true, 'unrelated Later row must remain');
  assert.deepEqual(visibleNames(st), ['A', 'B', 'C', 'Later']);
});

test('validation blocks invalid anchored save without mutating model or manual order', async () => {
  const st = makeState({ withValidation: true });
  handleRowOperation(st, 1, 'insert-below');
  await flush();

  setFormValue(1, ''); // violates not_empty
  document.querySelector('.nested-relation-dialog .save-record').click();
  await flush();

  assert.equal(st.relation.items.length, 3);
  assert.deepEqual(getManualOrder(st), []);
  assert.ok(document.querySelector('.nested-relation-dialog'), 'dialog stays open on validation error');
});
