import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.CustomEvent = dom.window.CustomEvent;
globalThis.Event = dom.window.Event;
globalThis.requestAnimationFrame = () => 0;
window.t = (key) => key;
window.tf = (key) => key;
globalThis.t = window.t;
globalThis.tf = window.tf;
window.decimalSeparator = ',';
window.thousandsSeparator = '.';

const { setTableDeps } = await import('../client/src/views/table.js');
const {
  setSpreadsheetDeps,
  renderSpreadsheet,
  unmountSpreadsheet,
  undoLastSpreadsheetPaste
} = await import('../client/src/views/spreadsheet.js');
const { setFilteringDeps } = await import('../client/src/core/filtering.js');
const { setSortingDeps } = await import('../client/src/core/sorting.js');
const { setCellEditorDeps, createInputForType } = await import('../client/src/ui/cell-editors.js');
const {
  setRowOpsDeps,
  parseSpreadsheetCellValue,
  createSpreadsheetCellEditor
} = await import('../client/src/ui/row-operations.js');
const { evaluateRow } = await import('../client/src/core/field-validation.js');
const { isAuditAtt, setAuditDeps } = await import('../client/src/core/audit.js');
const { isAssociationAtt } = await import('../client/src/core/associations.js');
const {
  getSortedIndices,
  setCurrentView,
  setFilters,
  setQuickSearchText,
  setSortCriteria,
  setSortedIndices
} = await import('../client/src/core/state.js');

const noop = () => {};
let entitiesMap = {};
let cacheClears = 0;
let toasts = [];
let assocSyncCalls = [];

function installDeps() {
  setCellEditorDeps({
    getAtt: (st, colIdx) => st.columnAtts?.[colIdx] || null,
    getColumnOptions: (st, name) => st._columnOptions?.[name] || {},
    resolveOptionsForDisplay: (opts) => opts,
    applyAttInputProps: noop,
    wrapWithAttProps: (wrapper) => wrapper
  });
  setRowOpsDeps({
    getAtt: (st, colIdx) => st.columnAtts?.[colIdx] || null,
    getAttDisplayName: (st, colIdx) => st.columnNames[colIdx],
    getColumnOptions: (st, name) => st._columnOptions?.[name] || {},
    getAllEntities: () => entitiesMap,
    createInputForType,
    isAttDateColumn: () => false
  });
  setAuditDeps({
    getAtt: (st, colIdx) => st.columnAtts?.[colIdx] || null,
    t: (key) => key
  });
  setTableDeps({
    appendDerivedCellInput: (cell, st, rowIdx, colIdx) => {
      const att = st.columnAtts?.[colIdx];
      if (!att?.derived) return false;
      cell.textContent = 'CALC';
      cell.classList.add('derived-cell');
      return true;
    },
    applyConditionalFormatting: noop,
    attachTableEventListeners: noop,
    el: (selector) => document.querySelector(selector),
    getColumnWidth: () => 0,
    getCurrentPageIndices: (st) => st._pageIndices || getSortedIndices(st),
    getSortIndicator: () => '',
    getVisibleColumnIndices: (st) => st._visibleColumns || st.columnNames.map((_, i) => i),
    renderGroupByPanel: noop,
    renderPagination: noop,
    reorderRowByDragDrop: noop,
    setupResizeHandle: noop,
    shouldShowHierarchy: () => false,
    syncFooterColumnWidths: noop,
    updateHeaderCheckbox: noop
  });
  setFilteringDeps({ shouldShowHierarchy: () => false });
  setSortingDeps({
    filterByQuickSearch: (_st, indices) => indices,
    resolveDerivedCell: noop
  });
  setSpreadsheetDeps({
    getVisibleColumnIndices: (st) => st._visibleColumns || st.columnNames.map((_, i) => i),
    getAtt: (st, colIdx) => st.columnAtts?.[colIdx] || null,
    getAttDisplayName: (st, colIdx) => st.columnNames[colIdx],
    resolveDerivedCell: () => ({ value: 0 }),
    isDerivedColumn: (st, colIdx) => !!st.columnAtts?.[colIdx]?.derived,
    isAssociationAtt,
    isAuditAtt,
    evaluateRow,
    parseSpreadsheetCellValue,
    createSpreadsheetCellEditor,
    getAllEntities: () => entitiesMap,
    clearDerivedCache: () => { cacheClears++; },
    stampAuditFields: noop,
    syncAssociationDraftChanges: (...args) => { assocSyncCalls.push(args); },
    showToast: (message, type, duration, options) => {
      toasts.push({ message, type, duration, options });
    },
    showRowEditDialog: noop
  });
}

function createSpreadsheetInstance(columns, rows, { mountParent = document.body, visibleColumns = null, name = 'Sheet' } = {}) {
  const container = document.createElement('div');
  container.className = 'relation-container';
  container.innerHTML = `
    <div class="quick-search-wrapper">
      <input type="text" class="quick-search-input" />
    </div>
    <div class="view-spreadsheet view-content">
      <div class="spreadsheet-toolbar"></div>
      <div class="spreadsheet-table-container"></div>
    </div>
  `;
  mountParent.appendChild(container);

  const columnAtts = columns.map((c) => c.att || { attribute_kind: [c.type] });
  const columnOptions = Object.fromEntries(columns.map((c) => [c.name, c.options || {}]));
  const st = {
    container,
    columnNames: columns.map((c) => c.name),
    columnTypes: columns.map((c) => c.type),
    columnAtts,
    _columnOptions: columnOptions,
    _visibleColumns: visibleColumns || columns.map((_, i) => i),
    relation: {
      name,
      columns: Object.fromEntries(columns.map((c, i) => [c.name, columnAtts[i]])),
      items: rows,
      log: []
    },
    rel_options: {
      editable: true,
      show_multicheck: false,
      show_natural_order: true,
      show_id: true,
      show_column_kind: false,
      show_stats: false,
      show_hierarchy: false,
      general_line_options: [],
      order: {}
    },
    schemaErrorsByColumn: {}
  };
  setCurrentView(st, 'spreadsheet');
  setFilters(st, {});
  setQuickSearchText(st, '');
  setSortCriteria(st, []);
  setSortedIndices(st, rows.map((_, i) => i));
  renderSpreadsheet(st);
  return { st, container, root: container.querySelector('.view-spreadsheet') };
}

function cellAt(root, rowIdx, colIdx) {
  const td = root.querySelector(`tbody tr[data-row-idx="${rowIdx}"] td[data-col="${colIdx}"]`);
  assert.ok(td, `expected cell at row ${rowIdx}, col ${colIdx}`);
  return td;
}

function selectCell(td) {
  td.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true }));
  return td;
}

function dispatchPaste(target, text) {
  const evt = new window.Event('paste', { bubbles: true, cancelable: true });
  evt.clipboardData = {
    getData: (mime) => (mime === 'text/plain' ? text : '')
  };
  target.dispatchEvent(evt);
  return evt;
}

function dispatchCopy(target) {
  let written = null;
  const evt = new window.Event('copy', { bubbles: true, cancelable: true });
  evt.clipboardData = {
    setData: (mime, val) => { if (mime === 'text/plain') written = val; }
  };
  target.dispatchEvent(evt);
  return { evt, text: written };
}

beforeEach(() => {
  document.body.innerHTML = '';
  entitiesMap = {};
  cacheClears = 0;
  toasts = [];
  assocSyncCalls = [];
  window.decimalSeparator = ',';
  window.thousandsSeparator = '.';
  installDeps();
});

test('clipboard is scoped to the focused grid; formula bar, quick search, and form inputs keep native paste', () => {
  const { st, container, root } = createSpreadsheetInstance([
    { name: 'id', type: 'id' },
    { name: 'name', type: 'string' },
    { name: 'price', type: 'number', att: { attribute_kind: ['number'] } },
    { name: 'total', type: 'number', att: { attribute_kind: ['number'], derived: { mode: 'spreadsheet', formula: '=C1*2' } } }
  ], [
    [1, 'Alpha', { input: '10', value: 10, error: null }, null]
  ]);

  // Select formula column cell so formula bar is enabled in formula mode
  selectCell(cellAt(root, 0, 3));
  const formulaInput = root.querySelector('.ss-formula-input');
  formulaInput.focus();
  formulaInput.value = '';
  const formulaPaste = dispatchPaste(formulaInput, '=C1*3');
  assert.equal(formulaPaste.defaultPrevented, false, 'formula bar paste must not be intercepted by grid');
  // Simulate native insertion into the input; formula must stay as text until Enter
  formulaInput.value = '=C1*3';
  assert.equal(st.columnAtts[3].derived.formula, '=C1*2', 'pasting =C1*3 in formula bar does not commit until Enter');
  formulaInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  assert.equal(st.columnAtts[3].derived.formula, '=price*3', 'pressing Enter commits the formula bar text lowered to stable attribute key');

  // Quick search input keeps native paste
  selectCell(cellAt(root, 0, 1));
  const searchInput = container.querySelector('.quick-search-input');
  searchInput.focus();
  const searchPaste = dispatchPaste(searchInput, 'Beta');
  assert.equal(searchPaste.defaultPrevented, false, 'quick search paste must not be intercepted by grid');
  assert.equal(st.relation.items[0][1], 'Alpha', 'grid cell remains unchanged when pasting into quick search');

  // Form / dialog input keeps native paste (12,5 alters only that form)
  const form = document.createElement('form');
  form.innerHTML = '<input type="text" class="form-price-input" value="" />';
  document.body.appendChild(form);
  const formInput = form.querySelector('.form-price-input');
  formInput.focus();
  const formPaste = dispatchPaste(formInput, '12,5');
  assert.equal(formPaste.defaultPrevented, false, 'form paste must not be intercepted by grid');
  formInput.value = '12,5';
  assert.equal(formInput.value, '12,5');
  assert.equal(st.relation.items[0][1], 'Alpha');
  assert.equal(st.relation.items[0][2].value, 10);

  // Open modal dialog blocks grid clipboard even if event targets the grid
  const td = selectCell(cellAt(root, 0, 1));
  const dialog = document.createElement('div');
  dialog.setAttribute('role', 'dialog');
  document.body.appendChild(dialog);
  const dialogBlockedPaste = dispatchPaste(td, 'Blocked');
  assert.equal(dialogBlockedPaste.defaultPrevented, false, 'open dialog blocks grid paste');
  assert.equal(st.relation.items[0][1], 'Alpha');
  dialog.remove();
});

test('nested relation keeps its own clipboard handling and parent grid does not intercept it', () => {
  const parent = createSpreadsheetInstance([
    { name: 'id', type: 'id' },
    { name: 'title', type: 'string' }
  ], [
    [1, 'ParentRow']
  ], { name: 'Parent' });

  const nestedHost = document.createElement('div');
  nestedHost.className = 'nested-relation-host';
  parent.container.appendChild(nestedHost);

  const child = createSpreadsheetInstance([
    { name: 'id', type: 'id' },
    { name: 'label', type: 'string' }
  ], [
    [10, 'ChildRow']
  ], { mountParent: nestedHost, name: 'Child' });

  // Both have active selections; focus is on child's grid
  selectCell(cellAt(parent.root, 0, 1));
  const childTd = selectCell(cellAt(child.root, 0, 1));
  assert.equal(document.activeElement, childTd);

  const evt = dispatchPaste(childTd, 'UpdatedChild');
  assert.equal(evt.defaultPrevented, true, 'focused nested spreadsheet handles its own paste');
  assert.equal(child.st.relation.items[0][1], 'UpdatedChild');
  assert.equal(parent.st.relation.items[0][1], 'ParentRow', 'parent spreadsheet is untouched');

  // Native input inside nested relation is not intercepted by either spreadsheet
  const nestedInput = child.container.querySelector('.quick-search-input');
  nestedInput.focus();
  const inputEvt = dispatchPaste(nestedInput, 'NestedSearch');
  assert.equal(inputEvt.defaultPrevented, false);
  assert.equal(child.st.relation.items[0][1], 'UpdatedChild');
  assert.equal(parent.st.relation.items[0][1], 'ParentRow');
});

test('2x2 paste touching a protected ID rejects the entire block, reports invalid coordinates, and mutates nothing', () => {
  const { st, root } = createSpreadsheetInstance([
    { name: 'id', type: 'id' },
    { name: 'name', type: 'string' }
  ], [
    [1, 'First'],
    [2, 'Second']
  ]);

  const anchor = selectCell(cellAt(root, 0, 0)); // A1 = protected ID
  const evt = dispatchPaste(anchor, '99\tRenamed1\n100\tRenamed2');
  assert.equal(evt.defaultPrevented, true);

  assert.deepEqual(st.relation.items, [
    [1, 'First'],
    [2, 'Second']
  ], 'no cell in the 2x2 block may be modified');
  assert.equal(st.relation.log.length, 0, 'rejected paste logs no operation');
  assert.equal(cacheClears, 0);

  const errToast = toasts.find((t) => t.type === 'error');
  assert.ok(errToast, 'an error toast is shown');
  assert.match(errToast.message, /A1/, 'error message includes invalid coordinate A1');
  assert.match(errToast.message, /A2/, 'error message includes invalid coordinate A2');
  assert.ok(cellAt(root, 0, 0).classList.contains('ss-paste-error'));
  assert.ok(cellAt(root, 1, 0).classList.contains('ss-paste-error'));
});

test('paste rejects derived, readonly, unresolved association, out-of-bounds, and invalid typed/validation values atomically', () => {
  entitiesMap = {
    Category: {
      columns: { id: 'id', title: 'string' },
      items: [[7, 'Books'], [8, 'Music']]
    }
  };

  const { st, root } = createSpreadsheetInstance([
    { name: 'id', type: 'id' },
    { name: 'qty', type: 'int' },
    { name: 'code', type: 'string', att: { attribute_kind: ['string'], validations: [{ type: 'regex', pattern: '^[A-Z]+$' }] } },
    { name: 'cat', type: 'relation', att: { attribute_kind: ['association'], association: { cardinality_max: 1, counterparts: [{ counterpart_entity: 'Category', counterpart_display_atts: ['title'] }] } } },
    { name: 'calc', type: 'number', att: { attribute_kind: ['number'], derived: { mode: 'spreadsheet', formula: '=B1*2' } } },
    { name: 'ro', type: 'string', att: { attribute_kind: ['string'], readonly: true } }
  ], [
    [1, 5, 'OK', { pot: 'relation', items: [] }, null, 'locked'],
    [2, 6, 'YES', { pot: 'relation', items: [] }, null, 'locked2']
  ]);

  // 1) Invalid int (2,5) in 2x2 block -> whole block rejected
  toasts = [];
  dispatchPaste(selectCell(cellAt(root, 0, 1)), '10\tGOOD\n2,5\tFINE');
  assert.equal(st.relation.items[0][1], 5);
  assert.equal(st.relation.items[0][2], 'OK');
  assert.match(toasts[0].message, /B2/);

  // 2) Field validation error (regex) on row 2 -> whole block rejected
  toasts = [];
  dispatchPaste(selectCell(cellAt(root, 0, 1)), '10\tGOOD\n11\tbad');
  assert.equal(st.relation.items[0][1], 5);
  assert.equal(st.relation.items[1][2], 'YES');
  assert.match(toasts[0].message, /C2/);

  // 3) Unresolved association -> rejected with coordinate D1
  toasts = [];
  dispatchPaste(selectCell(cellAt(root, 0, 2)), 'GOOD\tNonExistentCategory');
  assert.equal(st.relation.items[0][2], 'OK');
  assert.equal(st.relation.items[0][3].items.length, 0);
  assert.match(toasts[0].message, /D1/);

  // 4) Derived column -> rejected with coordinate E1
  toasts = [];
  dispatchPaste(selectCell(cellAt(root, 0, 3)), '7\t999');
  assert.equal(st.relation.items[0][3].items.length, 0);
  assert.match(toasts[0].message, /E1/);

  // 5) Readonly column -> rejected with coordinate F1
  toasts = [];
  dispatchPaste(selectCell(cellAt(root, 0, 5)), 'hack');
  assert.equal(st.relation.items[0][5], 'locked');
  assert.match(toasts[0].message, /F1/);

  // 6) Out-of-bounds paste (3 rows into a 2-row grid) -> whole block rejected with coordinate B3
  toasts = [];
  dispatchPaste(selectCell(cellAt(root, 0, 1)), '10\n20\n30');
  assert.equal(st.relation.items[0][1], 5);
  assert.equal(st.relation.items[1][1], 6);
  assert.match(toasts[0].message, /B3/);

  // 7) L#C# notation reports coordinates in L#C# format
  st._ssNotation = 'lc';
  toasts = [];
  dispatchPaste(selectCell(cellAt(root, 0, 1)), '10\n20\n30');
  assert.match(toasts[0].message, /L3C2/);
});

test('valid typed 2x2 paste applies atomically, resolves visible columns & associations, and undoes completely via toast and Ctrl+Z', () => {
  entitiesMap = {
    Category: {
      columns: { id: 'id', title: 'string' },
      items: [[7, 'Books'], [8, 'Music']]
    }
  };

  // Reordered visible columns: hide id(0), show price(2), code(1), enabled(3), cat(4)
  const { st, root } = createSpreadsheetInstance([
    { name: 'id', type: 'id' },
    { name: 'code', type: 'string' },
    { name: 'price', type: 'number', att: { attribute_kind: ['number'] } },
    { name: 'enabled', type: 'boolean' },
    { name: 'cat', type: 'relation', att: { attribute_kind: ['association'], association: { cardinality_max: 1, counterparts: [{ counterpart_entity: 'Category', counterpart_display_atts: ['title'] }] } } }
  ], [
    [1, '0001', { input: '1,00', value: 1, error: null }, false, { pot: 'relation', items: [] }],
    [2, '0002', { input: '2,00', value: 2, error: null }, true, { pot: 'relation', items: [] }]
  ], { visibleColumns: [2, 1, 3, 4] });

  // Anchor at first visible cell: A1 = price (colIdx 2), B1 = code (colIdx 1), C1 = enabled (colIdx 3), D1 = cat (colIdx 4)
  const anchor = selectCell(cellAt(root, 0, 2));
  dispatchPaste(anchor, '12,50\t0099\tsim\tBooks\n25,00\t0100\tnão\t8');

  // Verify typed values written to the right columns (id untouched)
  assert.equal(st.relation.items[0][0], 1);
  assert.equal(st.relation.items[1][0], 2);
  assert.deepEqual(st.relation.items[0][2], { input: '12,50', value: 12.5, error: null });
  assert.equal(st.relation.items[0][1], '0099', 'leading zeroes preserved');
  assert.equal(st.relation.items[0][3], true);
  assert.deepEqual(st.relation.items[0][4].items, [['-1', 'Category', '7']]);
  assert.deepEqual(st.relation.items[1][2], { input: '25,00', value: 25, error: null });
  assert.equal(st.relation.items[1][1], '0100');
  assert.equal(st.relation.items[1][3], false);
  assert.deepEqual(st.relation.items[1][4].items, [['-1', 'Category', '8']]);

  // Copying an association cell emits its foreign key so it round-trips
  const assocTd = selectCell(cellAt(root, 0, 4));
  const copiedAssoc = dispatchCopy(assocTd);
  assert.equal(copiedAssoc.text, '7');

  // Single operation logged + toast with Undo action
  const pasteOps = st.relation.log.filter((e) => e.op === 'spreadsheet_paste');
  assert.equal(pasteOps.length, 1);
  assert.equal(pasteOps[0].count, 8);
  const successToast = toasts.find((t) => t.type === 'success');
  assert.ok(successToast && successToast.options && typeof successToast.options.onAction === 'function');

  // Reverse row order before Undo to confirm identity-based restoration
  st.relation.items.reverse();
  successToast.options.onAction();

  const row1 = st.relation.items.find((r) => r[0] === 1);
  const row2 = st.relation.items.find((r) => r[0] === 2);
  assert.equal(row1[1], '0001');
  assert.equal(row1[2].value, 1);
  assert.equal(row1[3], false);
  assert.deepEqual(row1[4].items, []);
  assert.equal(row2[1], '0002');
  assert.equal(row2[2].value, 2);
  assert.equal(row2[3], true);
  assert.deepEqual(row2[4].items, []);
  assert.equal(st.relation.log.filter((e) => e.op === 'spreadsheet_paste_undo').length, 1);

  // Also test Ctrl+Z undo on the focused grid
  const td2 = selectCell(cellAt(root, 0, 1));
  dispatchPaste(td2, '7777');
  assert.equal(st.relation.items[0][1], '7777');
  const activeTd = cellAt(root, 0, 1);
  activeTd.focus();
  activeTd.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }));
  assert.equal(st.relation.items[0][1], '0002');
  assert.equal(undoLastSpreadsheetPaste(st), false, 'undo stack is now empty');
});

test('opening Spreadsheet five times does not duplicate handlers and unmountSpreadsheet removes listeners', () => {
  const { st, root } = createSpreadsheetInstance([
    { name: 'id', type: 'id' },
    { name: 'name', type: 'string' }
  ], [
    [1, 'Initial']
  ]);

  const gridContainer = root.querySelector('.spreadsheet-table-container');
  assert.equal(gridContainer.tabIndex, 0, 'grid container remains focusable');

  // Re-open / re-render Spreadsheet 5 times (including full unmount/mount cycles)
  for (let i = 0; i < 5; i++) {
    unmountSpreadsheet(st);
    setCurrentView(st, 'table');
    setCurrentView(st, 'spreadsheet');
    renderSpreadsheet(st);
    renderSpreadsheet(st);
  }

  const td = selectCell(cellAt(root, 0, 1));
  dispatchPaste(td, 'Once');
  assert.equal(st.relation.items[0][1], 'Once');
  assert.equal(st.relation.log.filter((e) => e.op === 'spreadsheet_paste').length, 1, 'paste ran exactly once after 5 opens');

  // Copy works while mounted and focused
  const copied = dispatchCopy(cellAt(root, 0, 1));
  assert.equal(copied.evt.defaultPrevented, true);
  assert.equal(copied.text, 'Once');

  // Unmount removes clipboard listeners completely
  unmountSpreadsheet(st);
  const afterUnmountPaste = dispatchPaste(cellAt(root, 0, 1), 'ShouldNotApply');
  assert.equal(afterUnmountPaste.defaultPrevented, false, 'paste listener is removed after unmount');
  assert.equal(st.relation.items[0][1], 'Once');
});
