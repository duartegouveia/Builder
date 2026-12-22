import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { PRODUCT_CATEGORY_JSON } from '../client/src/entities_as_json.js';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';
import {
  createRelationState,
  getCardsCurrentPage,
  getCurrentPage,
  getQuickSearchText,
  getSelectedRows,
  getSortedIndices,
  setCardsCurrentPage,
  setCardsPageSize,
  setFilters,
  setCurrentHierarchyValue,
  setCurrentPage,
  setPageSize,
  setSelectedRows,
  setShowAllDescendants,
} from '../client/src/core/state.js';
import { paginateIndices, countHiddenSelections } from '../client/src/core/pagination.js';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
global.ResizeObserver = class { observe() {} disconnect() {} };
global.requestAnimationFrame = () => 0;
window.t = key => ({
  'relation.pagination.no_results': 'Sem resultados',
  'relation.pagination.of': 'de',
  'relation.pagination.page': 'Página',
}[key] || key);
window.tf = (key, vars = {}) => key.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? '');

const [{ setFilteringDeps, applyFilters, applyQuickSearch }, { setSortingDeps, applySorting }, { setCardsDeps, renderCardsView }] = await Promise.all([
  import('../client/src/core/filtering.js'),
  import('../client/src/core/sorting.js'),
  import('../client/src/views/cards.js'),
]);

setFilteringDeps({
  getVisibleColumnIndices: st => st.columnNames.map((_, index) => index),
  shouldShowHierarchy: st => Boolean(st.rel_options.show_hierarchy),
});
setSortingDeps({ filterByQuickSearch: (st, indices) => {
  const text = getQuickSearchText(st).toLowerCase();
  if (!text) return indices;
  return indices.filter(index => st.relation.items[index].some(value =>
    value !== null && value !== undefined && String(value).toLowerCase().includes(text)
  ));
} });
setCardsDeps({
  t: key => ({
    'relation.pagination.no_results': 'Sem resultados',
    'relation.pagination.of': 'de',
    'relation.pagination.page': 'Página',
  }[key] || key),
  tf: (key, vars = {}) => key === 'relation.pagination.selected_hidden'
    ? `${vars.count} selected hidden`
    : key.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? ''),
  escapeHtml: value => String(value ?? ''),
  getAtt: (st, index) => st.columnAtts[index] || null,
  getAttDisplayName: (st, index) => st.columnNames[index],
  formatCellValue: value => String(value ?? ''),
  applyFilters,
  applySorting,
  shouldShowHierarchy: () => false,
});

function cloneProductCategory() {
  const relation = JSON.parse(JSON.stringify(PRODUCT_CATEGORY_JSON));
  const st = createRelationState();
  st.relation = relation;
  st.columnNames = Object.keys(relation.columns);
  st.columnTypes = st.columnNames.map(name => {
    const column = relation.columns[name];
    if (typeof column === 'string') return column;
    return column.attribute_kind?.[0] === 'association' ? 'relation' : 'string';
  });
  st.columnAtts = st.columnNames.map(name => relation.columns[name]);
  st.rel_options = {
    ...st.rel_options,
    ...relation.rel_options,
    show_hierarchy: true,
    hierarchy_column: 'parent',
    hierarchy_root_value: '1',
    show_id: true,
    uiState: st.rel_options.uiState,
  };
  return st;
}

function setCardsDom(st) {
  const container = document.createElement('div');
  container.innerHTML = '<div class="cards-view-wrapper"><div class="cards-content"></div><div class="cards-navigation"></div></div>';
  document.body.replaceChildren(container);
  st.container = container;
}

test('Product Category descendants reset page 2 and dog search returns IDs 3, 15, 16', () => {
  const st = cloneProductCategory();
  setCurrentHierarchyValue(st, '');
  setShowAllDescendants(st, true);
  setPageSize(st, 2);
  setCurrentPage(st, 2);
  setCardsPageSize(st, 2);
  setCardsCurrentPage(st, 2);

  applyFilters(st);
  applySorting(st);
  assert.deepEqual(
    paginateIndices(getSortedIndices(st), 10, getCurrentPage(st)).pageIndices.map(index => st.relation.items[index][0]),
    ['11', '12', '13', '14', '15', '16'],
    'the unsearched descendants begin on page 2'
  );

  assert.equal(applyQuickSearch(st, ' dog '), true);
  applyFilters(st);
  applySorting(st);
  const resultPage = paginateIndices(getSortedIndices(st), 10, getCurrentPage(st));
  assert.equal(getCurrentPage(st), 1);
  assert.equal(getCardsCurrentPage(st), 1);
  assert.equal(resultPage.totalPages, 1);
  assert.deepEqual(resultPage.pageIndices.map(index => st.relation.items[index][0]), ['3', '15', '16']);
});

test('pagination handles no matches, "all", stale pages, and a deletion at the page end', () => {
  assert.deepEqual(paginateIndices([], 10, 8), {
    totalItems: 0, totalPages: 0, currentPage: 0, pageIndices: [],
  });
  assert.deepEqual(paginateIndices([0, 1, 2], 'all', 9), {
    totalItems: 3, totalPages: 1, currentPage: 1, pageIndices: [0, 1, 2],
  });

  const beforeDelete = paginateIndices(Array.from({ length: 11 }, (_, i) => i), 5, 3);
  assert.equal(beforeDelete.currentPage, 3);
  const afterDelete = paginateIndices(Array.from({ length: 10 }, (_, i) => i), 5, 3);
  assert.equal(afterDelete.currentPage, 2);
  assert.deepEqual(afterDelete.pageIndices, [5, 6, 7, 8, 9]);
});

test('search compares normalized terms, preserves selected identities, and counts hidden selections', () => {
  const st = createRelationState();
  st.relation = { columns: { id: 'id', name: 'string' }, items: [['record-a', 'Alpha'], ['record-b', 'Beta'], ['record-c', 'Gamma']] };
  st.columnNames = ['id', 'name'];
  st.columnTypes = ['id', 'string'];
  st.rel_options.show_hierarchy = false;
  setCurrentPage(st, 4);
  setCardsCurrentPage(st, 3);
  const selected = new Set([1]);
  setSelectedRows(st, selected);

  assert.equal(applyQuickSearch(st, ' alpha '), true);
  assert.equal(getCurrentPage(st), 1);
  assert.equal(getCardsCurrentPage(st), 1);
  assert.equal(applyQuickSearch(st, 'ALPHA'), false);
  assert.deepEqual([...getSelectedRows(st)], [1]);
  assert.equal(st.relation.items[[...getSelectedRows(st)][0]][0], 'record-b');
  assert.equal(countHiddenSelections(getSelectedRows(st), [0]), 1);

  applyQuickSearch(st, '');
  assert.equal(getQuickSearchText(st), '');
  assert.deepEqual([...getSelectedRows(st)], [1]);
  assert.equal(countHiddenSelections(getSelectedRows(st), [0, 1, 2]), 0);
});

test('column and hierarchy filter changes reset both grid page states', () => {
  const st = createRelationState();
  setCurrentPage(st, 7);
  setCardsCurrentPage(st, 4);
  setFilters(st, { 0: { type: 'values', values: ['x'] } });
  assert.equal(getCurrentPage(st), 1);
  assert.equal(getCardsCurrentPage(st), 1);

  setCurrentPage(st, 5);
  setCardsCurrentPage(st, 3);
  setCurrentHierarchyValue(st, 'parent');
  assert.equal(getCurrentPage(st), 1);
  assert.equal(getCardsCurrentPage(st), 1);
});

test('cards render a localized empty-search state with a clear action', () => {
  const st = createRelationState();
  st.relation = { columns: { name: 'string' }, items: [['Alpha'], ['Beta']] };
  st.columnNames = ['name'];
  st.columnTypes = ['string'];
  st.columnAtts = ['string'];
  st.rel_options.show_hierarchy = false;
  st.rel_options.show_multicheck = true;
  setCardsDom(st);
  setPageSize(st, 10);
  setCardsPageSize(st, 12);
  setSelectedRows(st, new Set([1]));
  applyQuickSearch(st, 'missing');

  renderCardsView(st);

  assert.equal(st.container.querySelector('[data-testid="cards-no-results"]')?.textContent.includes('Sem resultados'), true, st.container.innerHTML);
  assert.match(st.container.querySelector('[data-testid="cards-page-indicator"]').textContent, /0 de 0/);
  assert.match(st.container.querySelector('[data-testid="cards-selected-hidden"]').textContent, /1/);
  st.container.querySelector('[data-testid="cards-clear-search"]').click();
  assert.equal(getQuickSearchText(st), '');
  assert.equal(st.container.querySelectorAll('.data-card').length, 2);

  st.relation.items = Array.from({ length: 7 }, (_, index) => [`record-${index + 1}`]);
  st.columnNames = ['name'];
  st.columnTypes = ['string'];
  setCardsPageSize(st, 6);
  setCardsCurrentPage(st, 2);
  renderCardsView(st);
  assert.equal(st.container.querySelectorAll('.data-card').length, 1);
  assert.match(st.container.querySelector('[data-testid="cards-page-indicator"]').textContent, /2 de 2/);
  st.relation.items.pop();
  renderCardsView(st);
  assert.equal(getCardsCurrentPage(st), 1);
  assert.equal(st.container.querySelectorAll('.data-card').length, 6);
  assert.match(st.container.querySelector('[data-testid="cards-page-indicator"]').textContent, /1 de 1/);
});
