import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

registerGlobalsTeardown();

const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.requestAnimationFrame = (callback) => callback();

const { createRelationState, getFilters, getFormatting, setFilters, setFormatting } = await import('../client/src/core/state.js');
const { setColumnMenuDeps, showColumnMenu, adjustMenuPosition, closeAllMenus } = await import('../client/src/ui/column-menu.js');
const { setTableEventsDeps, attachTableEventListeners } = await import('../client/src/views/table-events.js');
const { setAdvancedSearchDeps } = await import('../client/src/ui/advanced-search.js');

const translation = (key) => ({
  'relation.colmenu.sort': 'Sort',
  'relation.colmenu.filter': 'Filter',
  'relation.colmenu.group_by': 'Group by',
  'relation.colmenu.binning_header': 'Binning',
  'relation.colmenu.column_section': 'Column',
  'relation.colmenu.formatting': 'Conditional formatting',
  'relation.colmenu.options_for': 'Options for {column}',
  'relation.colmenu.clear_formatting': 'Clear formatting',
  'relation.filter.clear_all': 'Clear filters',
  'relation.rowops.new': 'New',
  'relation.rowops.new_fast': 'Quick create',
  'relation.rowops.import_file': 'Import',
}[key] || key);
const translateWithVars = (key, vars = {}) => translation(key).replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? '');
globalThis.t = window.t = translation;
globalThis.tf = window.tf = translateWithVars;

function makeHarness() {
  document.body.innerHTML = '';
  const st = createRelationState();
  st.columnNames = ['NetUnitPrice'];
  st.columnTypes = ['string'];
  st.relation = { items: [['12.50']], columns: { NetUnitPrice: 'string' }, colored_items: {} };
  st.rel_options.show_groupby = true;
  st.rel_options.show_formatting = true;

  const container = document.createElement('div');
  container.className = 'relation-table-container';
  container.innerHTML = `
    <table><thead><tr>
      <th class="relation-th-sortable" data-col="0">
        <button type="button" class="column-menu-trigger" data-col="0" aria-expanded="false">⋮</button>
      </th>
    </tr></thead><tbody></tbody></table>
  `;
  document.body.appendChild(container);

  let sortCalls = 0;
  let rowAction = null;
  let importCalls = 0;
  setColumnMenuDeps({
    t: translation,
    tf: translateWithVars,
    renderTable: () => {},
    showToast: () => {},
    calculateStatistics: () => ({}),
    getAtt: () => null,
    getAttI18nTitle: (_state, index) => _state.columnNames[index],
    getI18nText: (value) => value,
    getColumnOptions: () => ({}),
    translateKind: (kind) => kind,
    isColumnVisible: () => true,
    getColumnWidth: () => 0,
    insertColumnAfterInVisible: () => {},
    shouldShowHierarchy: () => false,
    showSortPanelDialog: () => {},
    getMultiBaseType: (type) => type,
    isLongPressJustTriggered: () => false,
  });
  setAdvancedSearchDeps({
    t: translation,
    tf: translateWithVars,
    isCardinalityMaxReached: () => false,
    handleRowOperation: (_state, rowIdx, action) => { rowAction = { rowIdx, action }; },
    showImportDialog: () => { importCalls++; },
  });
  setTableEventsDeps({
    el: () => container,
    handleSort: () => { sortCalls++; },
    getTotalPages: () => 1,
    isCardinalityMinUnmet: () => false,
    isCardinalityMaxReached: () => false,
    updateHeaderCheckbox: () => {},
    toggleSelectAll: () => {},
    guardHierarchyCycle: () => true,
    showRowMenuForInstance: () => {},
    shouldShowHierarchy: () => false,
  });
  attachTableEventListeners(st, container);

  return {
    st,
    container,
    trigger: container.querySelector('.column-menu-trigger'),
    header: container.querySelector('.relation-th-sortable'),
    sortCalls: () => sortCalls,
    rowAction: () => rowAction,
    importCalls: () => importCalls,
  };
}

afterEach(() => {
  closeAllMenus();
  document.body.innerHTML = '';
});

function keydown(target, key, shiftKey = false) {
  const event = new window.KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

test('the visible header button opens the column menu without sorting', () => {
  const ctx = makeHarness();
  ctx.trigger.click();

  assert.equal(ctx.sortCalls(), 0, 'opening options must not sort the table');
  assert.equal(ctx.trigger.getAttribute('aria-expanded'), 'true');
  assert.ok(document.querySelector('.column-menu'));
});

test('right-click and Shift+F10 open the same column menu', () => {
  const ctx = makeHarness();
  ctx.header.dispatchEvent(new window.MouseEvent('contextmenu', {
    bubbles: true, cancelable: true, clientX: 30, clientY: 40,
  }));
  assert.ok(document.querySelector('.column-menu'));
  assert.equal(ctx.trigger.getAttribute('aria-expanded'), 'true');

  closeAllMenus();
  keydown(ctx.trigger, 'F10', true);
  assert.ok(document.querySelector('.column-menu'));
  assert.equal(ctx.sortCalls(), 0);
});

test('Escape closes the menu and returns focus to its trigger', () => {
  const ctx = makeHarness();
  ctx.trigger.click();
  const menu = document.querySelector('.column-menu');
  keydown(menu, 'Escape');

  assert.equal(document.querySelector('.column-menu'), null);
  assert.equal(ctx.trigger.getAttribute('aria-expanded'), 'false');
  assert.equal(document.activeElement, ctx.trigger);
});

test('arrow keys move through open controls and Enter expands a section', () => {
  const ctx = makeHarness();
  ctx.trigger.click();
  const menu = document.querySelector('.column-menu');
  const initial = menu.querySelector('.accordion-header');
  keydown(initial, 'ArrowDown');
  const next = document.activeElement;
  assert.equal(next.textContent.trim().replace(/\s+/g, ' '), 'Filter ▶');
  keydown(next, 'Enter');
  assert.equal(next.getAttribute('aria-expanded'), 'true');
  assert.ok(next.parentElement.classList.contains('open'));
});

test('Column → Conditional formatting → Clear removes that column format', () => {
  const ctx = makeHarness();
  setFormatting(ctx.st, { 0: { color: 'red' } });
  ctx.trigger.click();
  const menu = document.querySelector('.column-menu');
  menu.querySelector('[data-section="column"] .accordion-header').click();
  menu.querySelector('[data-section="formatting"] .accordion-header').click();
  menu.querySelector('[data-action="format-clear"]').click();

  assert.equal(getFormatting(ctx.st)[0], undefined);
  assert.equal(document.querySelector('.column-menu'), null);
  assert.equal(ctx.trigger.getAttribute('aria-expanded'), 'false');
});

test('menu positioning clamps wide and tall menus inside mobile and desktop viewports', () => {
  const menu = document.createElement('div');
  menu.style.left = '350px';
  menu.style.top = '790px';
  Object.defineProperty(menu, 'getBoundingClientRect', {
    value: () => ({ left: 350, top: 790, right: 850, bottom: 1690, width: 500, height: 900 }),
  });

  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 360 });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
  adjustMenuPosition(menu);
  assert.equal(menu.style.left, '8px');
  assert.equal(menu.style.top, '8px');
  assert.equal(menu.style.maxWidth, '344px');
  assert.equal(menu.style.maxHeight, '784px');
  assert.equal(menu.style.overflowY, 'auto');

  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1180 });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 757 });
  menu.style.left = '1175px';
  menu.style.top = '750px';
  adjustMenuPosition(menu);
  assert.ok(parseFloat(menu.style.left) + 500 <= window.innerWidth - 8);
  assert.ok(parseFloat(menu.style.top) + 741 <= window.innerHeight - 8);
});

test('empty-state buttons preserve the configured create, import, and clear-filter actions', async () => {
  const { renderTable, setTableDeps } = await import('../client/src/views/table.js');
  const st = createRelationState();
  st.columnNames = ['Name'];
  st.columnTypes = ['string'];
  st.relation = { items: [], columns: { Name: 'string' }, colored_items: {} };
  st.rel_options.general_always_visible_options = ['New', 'Import from File'];
  setFilters(st, { 0: { type: 'values', values: ['missing'] } });
  const tableHost = document.createElement('div');
  tableHost.innerHTML = '<div class="relation-table-container"></div>';
  document.body.appendChild(tableHost);
  let createAction = null;
  let importCount = 0;
  setAdvancedSearchDeps({
    t: translation,
    tf: translateWithVars,
    isCardinalityMaxReached: () => false,
    handleRowOperation: (_state, rowIdx, action) => { createAction = { rowIdx, action }; },
    showImportDialog: () => { importCount++; },
  });
  setTableEventsDeps({
    el: (selector) => tableHost.querySelector(selector),
    handleSort: () => {},
    getTotalPages: () => 1,
    isCardinalityMinUnmet: () => false,
    isCardinalityMaxReached: () => false,
    updateHeaderCheckbox: () => {},
    toggleSelectAll: () => {},
    guardHierarchyCycle: () => true,
    showRowMenuForInstance: () => {},
    shouldShowHierarchy: () => false,
  });
  setTableDeps({
    el: (selector) => tableHost.querySelector(selector),
    getVisibleColumnIndices: () => [0],
    getCurrentPageIndices: () => [0],
    getColumnWidth: () => 0,
    getSortIndicator: () => '',
    renderGroupByPanel: () => {},
    renderPagination: () => {},
    attachTableEventListeners,
    shouldShowHierarchy: () => false,
    updateHeaderCheckbox: () => {},
    syncFooterColumnWidths: () => {},
    setupResizeHandle: () => {},
    reorderRowByDragDrop: () => {},
    appendDerivedCellInput: () => false,
    applyConditionalFormatting: () => {},
  });

  globalThis.t = window.t = translation;
  globalThis.tf = window.tf = translateWithVars;
  renderTable(st);
  const columnTrigger = tableHost.querySelector('.column-menu-trigger');
  assert.equal(columnTrigger.getAttribute('aria-label'), 'Options for Name');
  const actions = [...tableHost.querySelectorAll('.empty-state-action')];
  assert.deepEqual(actions.map((button) => button.dataset.emptyAction), ['new-row', 'import', 'clear-filters']);
  assert.deepEqual(actions.map((button) => button.textContent), ['＋ New', '📥 Import', 'Clear filters']);
  actions[0].click();
  actions[1].click();
  actions[2].click();
  assert.deepEqual(createAction, { rowIdx: -1, action: 'new-row' });
  assert.equal(importCount, 1);
  assert.deepEqual(Object.keys(getFilters(st)), []);
});

const view = await import('../client/src/core/state.js');
const { applyBinning, showBinIntervalsPopup } = await import('../client/src/ui/column-menu.js');

function prices(values) {
  const { st } = makeHarness();
  st.columnNames = ['id', 'price', 'currency'];
  st.columnTypes = ['id', 'float', 'string'];
  st.relation = {
    columns: { id: 'id', price: 'float', currency: { kind: 'string', width: 80 } },
    items: values.map((v, i) => [101 + i, v, i % 2 ? 'EUR' : 'USD']),
  };
  st.rel_options.show_binning = true;
  view.setSortCriteria(st, [{ column: 2, direction: 'desc' }]);
  setFilters(st, { 2: { type: 'not-null' } });
  setFormatting(st, { 2: { color: 'red' } });
  view.setGroupByColumns(st, [2]);
  view.setGroupBySelectedValues(st, { 2: ['EUR'] });
  view.setSelectedColumns(st, new Set([2]));
  view.setBinningConfig(st, 2, { sourceColumn: 'other' });
  return st;
}

for (const method of ['scott', 'sturges', 'equal_width', 'equal_freq']) {
  test(`${method}: menu and intervals agree after insertion and two reapplications`, () => {
    for (const values of [Array(6).fill(5), [5], [10,20,30,40,50,60], [10,null,20,null,30],
      [null,5,NaN,Infinity,-Infinity,undefined,'5'], [0,0.0001,0.0002], [null,null], [NaN,Infinity,-Infinity]]) {
      const st = prices(values);
      const original = structuredClone(st.relation);
      const rows = [...st.relation.items];
      const finite = values.filter(Number.isFinite);
      for (let pass = 0; pass < 3; pass++) {
        showColumnMenu(1, 10, 10, st);
        document.querySelector('[data-section="binning"] .accordion-header').click();
        document.querySelector('.binning-method-select').value = method;
        document.querySelector('.binning-count-input').value = '3';
        document.querySelector('[data-action="apply-binning"]').click();
        if (!finite.length) {
          assert.deepEqual(st.relation, original);
          assert.equal(view.getBinningConfig(st, 2).sourceColumn, 'other');
          continue;
        }
        const config = view.getBinningConfig(st, 2);
        const { edges, bins } = config;
        assert.equal(config.method, method);
        assert.equal(bins, Math.min(...finite) === Math.max(...finite) ? 1 :
          method === 'scott' ? 2 : method === 'sturges' ? Math.ceil(Math.log2(finite.length)+1) : 3);
        assert.equal(edges.length, bins + 1);
        assert.ok(edges.every(Number.isFinite));
        assert.equal(edges[0], Math.min(...finite));
        assert.equal(edges.at(-1), Math.max(...finite));
        showBinIntervalsPopup(2, 0, 0, st);
        assert.equal(document.querySelector('.bin-popup-info div:last-child strong').textContent, String(bins));
        assert.deepEqual([...document.querySelectorAll('.bin-interval-item')].map(el => el.textContent),
          edges.slice(1).map((end,i) => `Bin ${i+1}: [${edges[i]}, ${end}${i+1 === bins ? ']' : ')'}`));
        document.querySelector('.btn-close-popup').click();
        assert.deepEqual(st.columnNames, ['id','price','price_bin','currency']);
        assert.deepEqual(st.columnTypes, ['id','float','int','string']);
        assert.deepEqual(st.relation.columns, { ...original.columns, price_bin: 'int' });
        st.relation.items.forEach((row,i) => {
          const [id, v, currency] = original.items[i];
          const bin = Number.isFinite(v) ? edges.slice(1,-1).filter(edge => v >= edge).length + 1 : null;
          assert.equal(row, rows[i]);
          assert.deepEqual(row, [id,v,bin,currency]);
        });
        assert.deepEqual(view.getSortCriteria(st), [{ column: 3, direction: 'desc' }]);
        assert.deepEqual(getFilters(st), { 3: { type: 'not-null' } });
        assert.deepEqual(getFormatting(st), { 3: { color: 'red' } });
        assert.deepEqual(view.getGroupByColumns(st), [3]);
        assert.deepEqual(view.getGroupBySelectedValues(st), { 3: ['EUR'] });
        assert.deepEqual(view.getSelectedColumns(st), new Set([3]));
        assert.equal(view.getBinningConfig(st, 3).sourceColumn, 'other');
      }
    }
  });
}

test('invalid counts, overflowing widths and Scott underflow leave existing bins untouched', () => {
  const st = prices([10,20,30]);
  applyBinning(1, 2, 'equal_width', st);
  for (const [method, count, max] of [['equal_width', NaN, 30], ['equal_freq', 2.5, 30],
    ['equal_width', 3, Number.MAX_VALUE], ['scott', 3, Number.MIN_VALUE]]) {
    st.relation.items.forEach((r,i) => { r[1] = [-max,0,max][i]; });
    const before = structuredClone([st.relation, view.getBinning(st)]);
    applyBinning(1, count, method, st);
    assert.deepEqual([st.relation, view.getBinning(st)], before);
  }
});

test('changing method and sample replaces the configuration in place', () => {
  const st = prices([10,20,30,40,50,60]);
  applyBinning(1, 3, 'equal_freq', st);
  assert.deepEqual(view.getBinningConfig(st, 2).edges, [10,30,50,60]);
  view.setColumnsVisible(st, { id: 40, price: 90, price_bin: 65, currency: 80 });
  st.relation.items.forEach(row => { row[1] = 5; });
  applyBinning(1, 3, 'scott', st);
  assert.deepEqual(view.getBinningConfig(st, 2), {
    bins: 1, edges: [5,5], labels: ['Bin 1: [5, 5]'], method: 'scott', sourceColumn: 'price',
  });
  assert.ok(st.relation.items.every(row => row[2] === 1));
  assert.deepEqual(view.getColumnsVisible(st), { id: 40, price: 90, price_bin: 65, currency: 80 });
});
