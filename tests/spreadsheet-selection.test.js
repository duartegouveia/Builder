import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
global.requestAnimationFrame = () => 0;
globalThis.t = (key) => key;
globalThis.tf = (key) => key;

const { setTableDeps, renderTable } = await import('../client/src/views/table.js');
const { setSpreadsheetDeps, renderSpreadsheet } = await import('../client/src/views/spreadsheet.js');
const { setFilteringDeps } = await import('../client/src/core/filtering.js');
const { setSortingDeps } = await import('../client/src/core/sorting.js');
const {
  getSortedIndices,
  setCurrentView,
  setFilters,
  setQuickSearchText,
  setSortCriteria,
  setSortedIndices
} = await import('../client/src/core/state.js');

const noop = () => {};

function installRenderDeps() {
  setTableDeps({
    appendDerivedCellInput: () => false,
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
    filterByQuickSearch: (st, indices) => st._searchText
      ? indices.filter((i) => String(st.relation.items[i][1]).toLowerCase().includes(st._searchText.toLowerCase()))
      : indices,
    resolveDerivedCell: () => null
  });
}

function makeState({ ids = true, items, visibleColumns } = {}) {
  document.body.innerHTML = '';
  const relationRoot = document.createElement('div');
  relationRoot.innerHTML = `
    <div class="view-spreadsheet">
      <div class="spreadsheet-toolbar"></div>
      <div class="spreadsheet-table-container"></div>
    </div>
  `;
  document.body.appendChild(relationRoot);

  const columnNames = ids ? ['id', 'name', 'amount'] : ['name', 'amount'];
  const columnTypes = ids ? ['id', 'string', 'number'] : ['string', 'number'];
  const rows = items || (ids
    ? [[1, 'Cat Food', 60], [2, 'Dry Dog Food', 12.5], [3, 'Dog Snacks', 5]]
    : [['Cat Food', 60], ['Dry Dog Food', 12.5], ['Dog Snacks', 5]]);
  const st = {
    container: relationRoot,
    columnNames,
    columnTypes,
    columnAtts: columnNames.map((name, index) => ({
      attribute_kind: [columnTypes[index] === 'number' ? 'number' : 'string']
    })),
    relation: {
      name: 'Products',
      columns: Object.fromEntries(columnNames.map((name, index) => [name, {
        attribute_kind: [columnTypes[index] === 'number' ? 'number' : 'string']
      }])),
      items: rows
    },
    options: {},
    schemaErrorsByColumn: {},
    _visibleColumns: visibleColumns || columnNames.map((_, i) => i),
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
    }
  };
  setCurrentView(st, 'spreadsheet');
  setFilters(st, {});
  setQuickSearchText(st, '');
  setSortCriteria(st, []);
  setSortedIndices(st, rows.map((_, i) => i));
  setSpreadsheetDeps({
    getVisibleColumnIndices: (state) => state._visibleColumns,
    getAtt: (state, colIdx) => state.columnAtts[colIdx],
    resolveDerivedCell: () => null,
    isDerivedColumn: () => false,
    createSpreadsheetCellEditor: (_state, _rowIdx, colIdx, draftRow) => {
      const wrapper = document.createElement('div');
      wrapper.className = 'ss-inline-editor';
      const input = document.createElement('input');
      input.className = 'ss-inline-input';
      input.value = String(draftRow[colIdx] ?? '');
      wrapper.appendChild(input);
      return { element: wrapper, read: () => ({ value: Number(input.value) }) };
    }
  });
  return { st, root: relationRoot.querySelector('.view-spreadsheet') };
}

function render(st) {
  installRenderDeps();
  renderSpreadsheet(st);
}

function selectCell(root, rowIdx, colIdx) {
  const td = root.querySelector(`tbody tr[data-row-idx="${rowIdx}"] td[data-col="${colIdx}"]`);
  assert.ok(td, `cell ${rowIdx}:${colIdx} should be rendered`);
  td.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true }));
  return td;
}

function activeCell(root) {
  return root.querySelector('td.ss-active');
}

function formulaBar(root) {
  return root.querySelector('.ss-formula-input');
}

beforeEach(() => {
  installRenderDeps();
});

test('selection follows the same identified record and column after sorting', () => {
  const { st, root } = makeState();
  render(st);
  selectCell(root, 1, 2); // Dry Dog Food, amount
  setSortCriteria(st, [{ column: 1, direction: 'asc' }]);
  render(st);

  assert.equal(activeCell(root).closest('tr').dataset.rowIdx, '1');
  assert.equal(activeCell(root).dataset.ssRow, '3');
  assert.equal(root.querySelector('.ss-cell-ref').textContent, 'C3');
  assert.equal(formulaBar(root).value, '12.5');
  assert.equal(document.activeElement, activeCell(root), 'focus follows the active cell after redraw');

  selectCell(root, 0, 2);
  assert.equal(root.querySelector('.ss-cell-ref').textContent, 'C1');
  assert.equal(formulaBar(root).value, '60');
});

test('descending sort keeps the selected record at G6 and reports G1 correctly', () => {
  const columns = ['id', 'a', 'b', 'c', 'd', 'e', 'amount'];
  const rows = [
    [1, 'a', '', '', '', '', 10],
    [2, 'b', '', '', '', '', 12.5],
    [3, 'c', '', '', '', '', 20],
    [4, 'd', '', '', '', '', 30],
    [5, 'e', '', '', '', '', 40],
    [6, 'f', '', '', '', '', 50],
    [7, 'g', '', '', '', '', 60]
  ];
  const { st, root } = makeState({ items: rows });
  st.columnNames = columns;
  st.columnTypes = ['id', 'string', 'string', 'string', 'string', 'string', 'number'];
  st.columnAtts = st.columnTypes.map((type) => ({
    attribute_kind: [type === 'number' ? 'number' : 'string']
  }));
  st._visibleColumns = columns.map((_, i) => i);
  st.relation.columns = Object.fromEntries(columns.map((name, i) => [name, {
    attribute_kind: [st.columnTypes[i] === 'number' ? 'number' : 'string']
  }]));
  render(st);
  selectCell(root, 1, 6);
  setSortCriteria(st, [{ column: 6, direction: 'desc' }]);
  render(st);

  assert.equal(root.querySelector('.ss-cell-ref').textContent, 'G6');
  assert.equal(formulaBar(root).value, '12.5');
  selectCell(root, 6, 6);
  assert.equal(root.querySelector('.ss-cell-ref').textContent, 'G1');
  assert.equal(formulaBar(root).value, '60');
});

test('ID-less rows keep their session identity through sorting', () => {
  const { st, root } = makeState({ ids: false });
  render(st);
  selectCell(root, 1, 1); // Dry Dog Food, amount
  setSortCriteria(st, [{ column: 0, direction: 'asc' }]);
  render(st);

  assert.equal(activeCell(root).closest('tr').dataset.rowIdx, '1');
  assert.equal(formulaBar(root).value, '12.5');
  assert.equal(root.querySelector('.ss-cell-ref').textContent, 'B3');
});

test('clearing quick search relocates the selected matching record', () => {
  const { st, root } = makeState();
  st._searchText = 'dog';
  setSortCriteria(st, [{ column: 1, direction: 'asc' }]);
  render(st);
  selectCell(root, 1, 2); // second match, Dry Dog Food
  assert.equal(root.querySelector('.ss-cell-ref').textContent, 'C2');

  st._searchText = '';
  render(st);
  assert.equal(activeCell(root).closest('tr').dataset.rowIdx, '1');
  assert.equal(root.querySelector('.ss-cell-ref').textContent, 'C3');
  assert.equal(formulaBar(root).value, '12.5');
});

test('filtering out, hiding, or removing the active target clears selection and bar', () => {
  const { st, root } = makeState();
  render(st);
  selectCell(root, 1, 2);

  st._searchText = 'cat';
  render(st);
  assert.equal(st._ssActive, null);
  assert.equal(root.querySelector('.ss-cell-ref').textContent, '—');
  assert.equal(formulaBar(root).value, '');
  assert.equal(formulaBar(root).disabled, true);

  st._searchText = '';
  render(st);
  selectCell(root, 1, 2);
  st._visibleColumns = [0, 1];
  render(st);
  assert.equal(st._ssActive, null, 'hiding the active column clears the selection');

  st._visibleColumns = [0, 1, 2];
  render(st);
  selectCell(root, 1, 2);
  st.relation.items.splice(1, 1);
  render(st);
  assert.equal(st._ssActive, null, 'removing the active record clears the selection');
});

test('leaving the current page clears the active cell and formula bar', () => {
  const { st, root } = makeState();
  render(st);
  selectCell(root, 1, 2);

  st._pageIndices = [0, 2];
  render(st);
  assert.equal(st._ssActive, null);
  assert.equal(root.querySelector('.ss-cell-ref').textContent, '—');
  assert.equal(formulaBar(root).value, '');
});

test('a pending inline edit writes only to the record where editing began', () => {
  const { st, root } = makeState();
  render(st);
  const td = selectCell(root, 1, 2);
  td.dispatchEvent(new window.MouseEvent('dblclick', { bubbles: true }));
  const input = td.querySelector('.ss-inline-input');
  assert.ok(input);
  input.value = '99';

  st.relation.items.reverse();
  input.dispatchEvent(new window.Event('blur'));

  assert.equal(st.relation.items.find((row) => row[0] === 2)[2], 99);
  assert.equal(st.relation.items.find((row) => row[0] === 1)[2], 60);
});
