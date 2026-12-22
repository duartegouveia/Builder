import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.CustomEvent = dom.window.CustomEvent;
globalThis.requestAnimationFrame = () => 0;
window.t = (key) => key;
window.tf = (key) => key;
globalThis.t = window.t;
globalThis.tf = window.tf;
window.decimalSeparator = ',';
window.thousandsSeparator = '.';

const { setTableDeps, renderTable } = await import('../client/src/views/table.js');
const { setSpreadsheetDeps, renderSpreadsheet } = await import('../client/src/views/spreadsheet.js');
const { setFilteringDeps } = await import('../client/src/core/filtering.js');
const { setSortingDeps } = await import('../client/src/core/sorting.js');
const { setCellEditorDeps, createInputForType } = await import('../client/src/ui/cell-editors.js');
const { setRowOpsDeps, createSpreadsheetCellEditor } = await import('../client/src/ui/row-operations.js');
const { evaluateRow } = await import('../client/src/core/field-validation.js');
const { isAuditAtt, setAuditDeps } = await import('../client/src/core/audit.js');
const { isAssociationAtt } = await import('../client/src/core/associations.js');
const { setSpreadsheetEngineDeps, evaluateSpreadsheet } = await import('../client/src/core/spreadsheet-engine.js');
const {
  getSortedIndices,
  setCurrentView,
  setFilters,
  setQuickSearchText,
  setSortCriteria,
  setSortedIndices
} = await import('../client/src/core/state.js');

const noop = () => {};
let activeAtts = [];
let activeOptions = {};
let cacheClears = 0;
let toastMessages = [];
let rowDialogCalls = [];

function installDependencies() {
  setCellEditorDeps({
    getAtt: (_st, colIdx) => activeAtts[colIdx] || null,
    getColumnOptions: (_st, name) => activeOptions[name] || {},
    resolveOptionsForDisplay: (opts) => opts,
    buildCalendarDateInput: (value, _cfg, _editable, onChange) => {
      const input = document.createElement('input');
      input.type = 'text';
      input.value = value == null ? '' : String(value);
      input.addEventListener('change', () => onChange({ numeric: Number(input.value), calendar: 'gregorian', components: {} }));
      return input;
    },
    buildAssociationCell: (_value, _rowIdx, colIdx, _editable, _st, rowRef) => {
      const wrapper = document.createElement('div');
      wrapper.className = 'assoc-cell';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'assoc-select-btn';
      button.textContent = 'Select relation';
      button.addEventListener('click', () => {
        rowRef[colIdx] = { pot: 'relation', columns: { id: 'id', entity: 'string', foreign_key: 'string' }, items: [[1, 'Target', '7']] };
        wrapper.dispatchEvent(new CustomEvent('assoc-changed', { bubbles: true }));
      });
      wrapper.appendChild(button);
      return wrapper;
    },
    applyAttInputProps: noop,
    wrapWithAttProps: (wrapper) => wrapper
  });
  setRowOpsDeps({
    getAtt: (_st, colIdx) => activeAtts[colIdx] || null,
    getAttDisplayName: (st, colIdx) => st.columnNames[colIdx],
    createInputForType,
    isAttDateColumn: () => false
  });
  setAuditDeps({
    getAtt: (_st, colIdx) => activeAtts[colIdx] || null,
    t: (key) => key
  });
  setTableDeps({
    appendDerivedCellInput: (cell, st, rowIdx, colIdx) => {
      if (!activeAtts[colIdx]?.derived) return false;
      const raw = st.relation.items[rowIdx][st.columnNames.indexOf('price')];
      const numeric = raw && typeof raw === 'object' ? raw.value : raw;
      cell.textContent = String(numeric * 2);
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
}

function makeState(columns, rowOrRows) {
  document.body.innerHTML = `
    <div class="relation-root">
      <div class="view-spreadsheet">
        <div class="spreadsheet-toolbar"></div>
        <div class="spreadsheet-table-container"></div>
      </div>
    </div>
  `;
  activeAtts = columns.map((column) => column.att || null);
  activeOptions = Object.fromEntries(columns.map((column) => [column.name, column.options || {}]));
  const root = document.querySelector('.view-spreadsheet');
  const relationRoot = document.querySelector('.relation-root');
  const rows = Array.isArray(rowOrRows[0]) ? rowOrRows : [rowOrRows];
  const st = {
    container: relationRoot,
    columnNames: columns.map((column) => column.name),
    columnTypes: columns.map((column) => column.type),
    columnAtts: activeAtts,
    relation: {
      name: 'Inline Test',
      columns: Object.fromEntries(columns.map((column) => [column.name, column.att || { attribute_kind: [column.type] }])),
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
    _visibleColumns: columns.map((_, index) => index),
    schemaErrorsByColumn: {}
  };
  setCurrentView(st, 'spreadsheet');
  setFilters(st, {});
  setQuickSearchText(st, '');
  setSortCriteria(st, []);
  setSortedIndices(st, rows.map((_, index) => index));
  setSpreadsheetDeps({
    getVisibleColumnIndices: (state) => state._visibleColumns,
    getAtt: (_state, colIdx) => activeAtts[colIdx] || null,
    getAttDisplayName: (state, colIdx) => state.columnNames[colIdx],
    resolveDerivedCell: (state, rowIdx, colIdx) => {
      if (!activeAtts[colIdx]?.derived) return null;
      const raw = state.relation.items[rowIdx][state.columnNames.indexOf('price')];
      const numeric = raw && typeof raw === 'object' ? raw.value : raw;
      return { value: numeric * 2 };
    },
    isDerivedColumn: (_state, colIdx) => !!activeAtts[colIdx]?.derived,
    isAssociationAtt,
    isAuditAtt,
    evaluateRow,
    createSpreadsheetCellEditor,
    clearDerivedCache: () => { cacheClears++; },
    stampAuditFields: noop,
    syncAssociationDraftChanges: noop,
    showToast: (message, type) => toastMessages.push({ message, type }),
    showRowEditDialog: (state, rowIdx, mode) => rowDialogCalls.push({ state, rowIdx, mode })
  });
  setSpreadsheetEngineDeps({
    getSortedIndices: (state) => getSortedIndices(state),
    getVisibleColumnIndices: (state) => state._visibleColumns,
    getGroupByColumns: () => [],
    resolveDerivedCell: () => null,
    getAllEntities: () => ({})
  });
  installDependencies();
  return { st, root };
}

function render(st) {
  installDependencies();
  renderSpreadsheet(st);
}

function cell(root, colIdx, rowIdx = 0) {
  const result = root.querySelector(`tbody tr[data-row-idx="${rowIdx}"] td[data-col="${colIdx}"]`);
  assert.ok(result, `cell for row ${rowIdx}, column ${colIdx} rendered`);
  return result;
}

function selectCell(td) {
  td.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true }));
  return td;
}

function dblclick(target) {
  target.dispatchEvent(new window.MouseEvent('dblclick', { bubbles: true }));
}

function key(target, value, extra = {}) {
  target.dispatchEvent(new window.KeyboardEvent('keydown', { key: value, bubbles: true, ...extra }));
}

beforeEach(() => {
  cacheClears = 0;
  toastMessages = [];
  rowDialogCalls = [];
  window.decimalSeparator = ',';
  window.thousandsSeparator = '.';
  installDependencies();
});

test('text preserves leading zeroes and double-click does not bubble to open the row dialog', () => {
  const { st, root } = makeState([
    { name: 'id', type: 'id' },
    { name: 'code', type: 'string' }
  ], [1, '0012']);
  render(st);
  const td = cell(root, 1);
  let rowDblClickFired = false;
  td.closest('tr').addEventListener('dblclick', () => { rowDblClickFired = true; });
  dblclick(td);
  assert.equal(rowDblClickFired, false, 'double-click on a cell must not bubble to the row listener');
  assert.equal(rowDialogCalls.length, 0, 'inline edit must not open the row dialog');
  const input = td.querySelector('input');
  assert.ok(input);
  input.value = '0013';
  key(input, 'Enter');
  assert.equal(st.relation.items[0][1], '0013');
  assert.equal(st.relation.log.filter((entry) => entry.op === 'inline_edit').length, 1);
});

test('typing a printable key opens the editor with that character', () => {
  const { st, root } = makeState([
    { name: 'id', type: 'id' },
    { name: 'code', type: 'string' }
  ], [1, '0012']);
  render(st);
  const td = selectCell(cell(root, 1));
  key(td, '0');
  const input = td.querySelector('.ss-inline-editor input');
  assert.ok(input, 'typing opens the inline editor');
  assert.equal(input.value, '0');
  input.value = '0099';
  key(input, 'Enter');
  assert.equal(st.relation.items[0][1], '0099');
});

test('localized decimal input stores a typed number and recalculates real spreadsheet formulas once', () => {
  const { st, root } = makeState([
    { name: 'id', type: 'id' },
    { name: 'price', type: 'number', att: { attribute_kind: ['number'] } },
    { name: 'total', type: 'number', att: { attribute_kind: ['number'], derived: { mode: 'spreadsheet', formula: '=B1*2' } } }
  ], [1, 10, null]);
  render(st);
  const td = selectCell(cell(root, 1));
  key(td, 'F2');
  const input = td.querySelector('.number-input');
  assert.ok(input, 'the number form editor is mounted inside the cell');
  assert.ok(td.querySelector('.ss-inline-editor'));
  input.value = '12,50';
  key(input, 'Enter');

  assert.deepEqual(st.relation.items[0][1], { input: '12,50', value: 12.5, error: null });
  assert.equal(evaluateSpreadsheet(st, 0, 2, { formula: '=B1*2' }).value, 25, 'formula engine reads the typed number object');
  assert.equal(cell(root, 2).textContent, '25');
  assert.equal(cacheClears, 1);
  assert.equal(st.relation.log.filter((entry) => entry.op === 'inline_edit').length, 1);
  input.dispatchEvent(new window.Event('blur'));
  assert.equal(st.relation.log.filter((entry) => entry.op === 'inline_edit').length, 1, 'Enter followed by blur is saved once');
});

test('integer rejects 2,5 without mutating the model and keeps focus in the editor', () => {
  const { st, root } = makeState([
    { name: 'id', type: 'id' },
    { name: 'qty', type: 'int' },
    { name: 'discrete', type: 'number', att: { attribute_kind: ['number'], number: { group: 'Z' } } },
    { name: 'rate', type: 'float' }
  ], [1, 4, 7, 1.5]);
  render(st);

  const intTd = cell(root, 1);
  dblclick(intTd);
  const intInput = intTd.querySelector('input');
  intInput.value = '2,5';
  key(intInput, 'Enter');
  assert.equal(st.relation.items[0][1], 4, 'int cell remains unchanged');
  assert.equal(document.activeElement, intInput, 'focus stays in the invalid int editor');
  assert.equal(intInput.getAttribute('aria-invalid'), 'true');
  assert.equal(st.relation.log.length, 0);

  key(intInput, 'Escape');
  const zTd = cell(root, 2);
  dblclick(zTd);
  const zInput = zTd.querySelector('.number-input');
  zInput.value = '2,5';
  key(zInput, 'Enter');
  assert.equal(st.relation.items[0][2], 7, 'integer number group Z rejects 2,5');
  assert.equal(document.activeElement, zInput);
  assert.equal(st.relation.log.length, 0);

  key(zInput, 'Escape');
  const floatTd = cell(root, 3);
  dblclick(floatTd);
  const floatInput = floatTd.querySelector('input');
  floatInput.value = '12,50';
  key(floatInput, 'Enter');
  assert.equal(st.relation.items[0][3], 12.5, 'float accepts localized Portuguese decimal 12,50 as 12.5');
});

test('valid dates and times are accepted while invalid dates are rejected', () => {
  const { st, root } = makeState([
    { name: 'id', type: 'id' },
    { name: 'due', type: 'date' },
    { name: 'at', type: 'time' }
  ], [1, '2026-01-10', '09:00']);
  render(st);

  const dateTd = cell(root, 1);
  dblclick(dateTd);
  const dateInput = dateTd.querySelector('input');
  // Native <input type="date"> reports invalid user entry via validity.badInput
  // (browsers clear .value while setting badInput: true).
  Object.defineProperty(dateInput, 'validity', { value: { badInput: true }, configurable: true });
  key(dateInput, 'Enter');
  assert.equal(st.relation.items[0][1], '2026-01-10', 'invalid native date entry is rejected');
  assert.equal(dateInput.getAttribute('aria-invalid'), 'true');
  assert.equal(document.activeElement, dateInput);

  // Also test impossible calendar string (2026-02-30) directly against the parser.
  Object.defineProperty(dateInput, 'validity', { value: { badInput: false }, configurable: true });
  Object.defineProperty(dateInput, 'value', { value: '2026-02-30', configurable: true, writable: true });
  key(dateInput, 'Enter');
  assert.equal(st.relation.items[0][1], '2026-01-10', 'impossible calendar date 2026-02-30 is rejected');
  assert.equal(dateInput.getAttribute('aria-invalid'), 'true');

  dateInput.value = '2026-02-28';
  key(dateInput, 'Enter');
  assert.equal(st.relation.items[0][1], '2026-02-28', 'valid ISO date is accepted');

  const timeTd = cell(root, 2);
  dblclick(timeTd);
  const timeInput = timeTd.querySelector('input');
  timeInput.value = '14:30';
  key(timeInput, 'Enter');
  assert.equal(st.relation.items[0][2], '14:30', 'valid time is accepted');
});

test('ID, audit, and derived fields stay read-only and explain why; unsupported types open the row dialog', () => {
  const { st, root } = makeState([
    { name: 'id', type: 'id' },
    { name: 'created_by', type: 'string', att: { attribute_kind: ['created_by'] } },
    { name: 'total', type: 'number', att: { attribute_kind: ['number'], derived: { mode: 'spreadsheet', formula: '=A1' } } },
    { name: 'meta', type: 'object', att: { attribute_kind: ['object'] } }
  ], [1, 'alice', null, { k: 'v' }]);
  st.rel_options.show_audit = true;
  render(st);

  const idTd = cell(root, 0);
  dblclick(idTd);
  assert.equal(idTd.querySelector('.ss-inline-editor'), null);
  assert.equal(idTd.dataset.readonlyReason, 'ID fields are read-only');
  assert.equal(rowDialogCalls.length, 0);

  const auditTd = root.querySelector('td.relation-td-audit');
  assert.ok(auditTd, 'audit cell is rendered when show_audit is enabled');
  dblclick(auditTd);
  assert.equal(auditTd.dataset.readonlyReason, 'Audit fields are read-only');
  assert.equal(rowDialogCalls.length, 0);

  const derivedTd = cell(root, 2);
  dblclick(derivedTd);
  assert.equal(derivedTd.querySelector('.ss-inline-editor'), null);
  assert.equal(derivedTd.dataset.readonlyReason, 'Calculated fields are read-only');
  assert.equal(rowDialogCalls.length, 0);

  const objectTd = cell(root, 3);
  dblclick(objectTd);
  assert.equal(rowDialogCalls.length, 1, 'unsupported complex types explicitly fall back to the row edit dialog');
  assert.equal(rowDialogCalls[0].rowIdx, 0);
});

test('Tab and Shift+Tab step across editable cells and Enter confirms and moves down', () => {
  const { st, root } = makeState([
    { name: 'id', type: 'id' },
    { name: 'first', type: 'string' },
    { name: 'calc', type: 'number', att: { attribute_kind: ['number'], derived: { mode: 'spreadsheet' } } },
    { name: 'second', type: 'string' }
  ], [
    [1, 'r1a', null, 'r1b'],
    [2, 'r2a', null, 'r2b']
  ]);
  render(st);

  const firstTd = selectCell(cell(root, 1, 0));
  dblclick(firstTd);
  const firstInput = firstTd.querySelector('input');
  firstInput.value = 'updated1';
  key(firstInput, 'Tab');
  assert.equal(st.relation.items[0][1], 'updated1');
  assert.equal(st._ssActive.colIdx, 3, 'Tab skips the derived column and lands on the next editable cell');

  const secondTd = cell(root, 3, 0);
  key(secondTd, 'Tab', { shiftKey: true });
  assert.equal(st._ssActive.colIdx, 1, 'Shift+Tab skips back over the derived column');

  const row0First = cell(root, 1, 0);
  dblclick(row0First);
  const input2 = row0First.querySelector('input');
  input2.value = 'updated2';
  key(input2, 'Enter');
  assert.equal(st.relation.items[0][1], 'updated2');
  assert.equal(st._ssActive.rowIdx, 1, 'Enter confirms and moves down to the next row');
  assert.equal(st._ssActive.colIdx, 1);
});

test('IME composition and open dialogs do not trigger spreadsheet shortcuts', () => {
  const { st, root } = makeState([
    { name: 'id', type: 'id' },
    { name: 'name', type: 'string' }
  ], [1, 'hello']);
  render(st);

  const td = selectCell(cell(root, 1));
  key(td, 'a', { isComposing: true });
  assert.equal(td.querySelector('.ss-inline-editor'), null, 'IME composing key must not start editing');

  const dialog = document.createElement('div');
  dialog.setAttribute('role', 'dialog');
  document.body.appendChild(dialog);
  key(td, 'F2');
  assert.equal(td.querySelector('.ss-inline-editor'), null, 'open dialog blocks grid shortcuts');
  dialog.remove();
});

test('invalid edits keep the original model and focus in the editor', () => {
  const { st, root } = makeState([
    { name: 'id', type: 'id' },
    { name: 'code', type: 'string', att: { validations: [{ type: 'regex', pattern: '^[A-Z]+$' }] } }
  ], [1, 'GOOD']);
  render(st);
  const td = cell(root, 1);
  dblclick(td);
  const input = td.querySelector('input');
  input.value = 'bad';
  key(input, 'Enter');
  assert.equal(st.relation.items[0][1], 'GOOD');
  assert.ok(td.querySelector('.ss-inline-editor'));
  assert.equal(document.activeElement, input);
  assert.equal(input.getAttribute('aria-invalid'), 'true');
  assert.equal(st.relation.log.length, 0);
  assert.equal(cacheClears, 0);
});

test('Escape cancels a draft without mutating the row or logging an operation', () => {
  const { st, root } = makeState([
    { name: 'id', type: 'id' },
    { name: 'name', type: 'string' }
  ], [1, 'before']);
  render(st);
  const td = cell(root, 1);
  dblclick(td);
  const input = td.querySelector('input');
  input.value = 'after';
  key(input, 'Escape');
  assert.equal(st.relation.items[0][1], 'before');
  assert.equal(st.relation.log.length, 0);
});

test('boolean, select, textarea and association controls save typed values', () => {
  const { st, root } = makeState([
    { name: 'id', type: 'id' },
    { name: 'enabled', type: 'boolean' },
    { name: 'status', type: 'select', options: { open: 'Open', closed: 'Closed' } },
    { name: 'notes', type: 'textarea' },
    { name: 'link', type: 'relation', att: { attribute_kind: ['association'], association: { cardinality_max: 1, counterparts: [] } } }
  ], [1, false, 'open', 'old', { pot: 'relation', items: [] }]);
  render(st);

  const checkboxCell = cell(root, 1);
  dblclick(checkboxCell);
  checkboxCell.querySelector('input[type="checkbox"]').checked = true;
  key(checkboxCell.querySelector('input'), 'Enter');
  assert.equal(st.relation.items[0][1], true);

  const selectCell = cell(root, 2);
  dblclick(selectCell);
  selectCell.querySelector('select').value = 'closed';
  key(selectCell.querySelector('select'), 'Enter');
  assert.equal(st.relation.items[0][2], 'closed');

  const textareaCell = cell(root, 3);
  dblclick(textareaCell);
  textareaCell.querySelector('textarea').value = 'line one\nline two';
  key(textareaCell.querySelector('textarea'), 'Enter');
  assert.equal(st.relation.items[0][3], 'line one\nline two');

  const associationCell = cell(root, 4);
  dblclick(associationCell);
  associationCell.querySelector('.assoc-select-btn').click();
  assert.deepEqual(st.relation.items[0][4].items, [[1, 'Target', '7']]);
});

