/**
 * Tests for Task #939: New Fast icon (➕⚡ / ＋⚡) and dedicated orange New Fast
 * button in both the quick-options toolbar and the table empty state.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { snapshotGlobals, restoreGlobalsAfter } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
  pretendToBeVisual: true,
  url: 'http://localhost/',
});
const __globalsSnapshot = snapshotGlobals();

global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;
global.MutationObserver = dom.window.MutationObserver;
global.localStorage = dom.window.localStorage;
global.requestAnimationFrame = () => 0;

const labels = {
  'relation.rowops.new': 'Novo',
  'relation.rowops.new_fast': 'Novo Rápido',
  'relation.rowops.import_file': 'Importar',
  'relation.lineops.new': 'Novo',
  'relation.lineops.new_fast': 'Novo Rápido',
  'relation.selection.new_record': 'Novo Registo',
  'relation.selection.new_fast_record': 'Novo Registo Rápido',
  'relation.common.search': 'Pesquisar',
  'relation.common.clear_search': 'Limpar',
  'relation.common.no_results': 'Sem resultados',
  'relation.common.actions': 'Opções',
  'relation.toast.max_records': 'Máximo {max}',
};
const tFn = (k) => labels[k] || k;
const tfFn = (k, vars) => (labels[k] || k).replace(/\{(\w+)\}/g, (_, m) => vars?.[m] ?? '');
globalThis.t = dom.window.t = tFn;
globalThis.tf = dom.window.tf = tfFn;

const noop = () => {};

const { getOperationsMap, setAdvancedSearchDeps } = await import('../client/src/ui/advanced-search.js');
setAdvancedSearchDeps({ t: tFn, tf: tfFn });

const { showRowOperationsMenu, setRowOpsDeps } = await import('../client/src/ui/row-operations.js');
const { showRowMenuForInstance, setTableInstanceDeps } = await import('../client/src/views/table-instance.js');
const { openSelectOneDialog, setSelectionDeps } = await import('../client/src/ui/selection-dialogs.js');
const { setTableDeps, renderTable } = await import('../client/src/views/table.js');
const { setClusteringDeps } = await import('../client/src/views/clustering.js');
const { setRelationInstanceDeps, initRelationInstance, switchViewForInstance } =
  await import('../client/src/views/relation-instance.js');
const { createRelationState } = await import('../client/src/core/state.js');
const { rbacEnforceRelationActions, _setRbacDeps, invalidateRbacCache } = await import('../client/src/core/rbac.js');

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

setClusteringDeps({
  resolveColumnKind: (v) => (v && typeof v === 'object' && v.attribute_kind ? v.attribute_kind[0] : (v || 'string')),
});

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

function mountInstance(alwaysVisibleOptions, extraRelOptions = {}) {
  document.body.innerHTML = '';
  setRelationInstanceDeps({
    buildColumnDependencies: noop,
    getEffectiveAlwaysVisibleOptions: (ro) => ro.general_always_visible_options || [],
    getNavigationBreadcrumbs: () => [],
    hideKeyboardHelpTooltip: noop,
    isInsideNestedRelation: () => false,
    renderAI: noop,
    renderAnalysis: noop,
    renderPivot: noop,
    renderSaved: noop,
    resolveAttColumns,
    showKeyboardHelpTooltip: noop,
    switchView: noop,
    updateDetailPanelState: noop,
    VIEW_DISPLAY_NAMES: { table: 'Table', pivot: 'Pivot' },
    VIEW_TAB_ICONS: { table: '📋', pivot: '📊' },
    all_entities: {},
  });
  const container = document.createElement('div');
  document.body.appendChild(container);
  const relationData = {
    name: 'People',
    columns: { name: { attribute_kind: ['string'] } },
    items: [['Alice']],
    rel_options: {
      editable: false,
      general_view_options: ['Table', 'Pivot'],
      general_always_visible_options: alwaysVisibleOptions,
      general_superadmin_options: [],
      ...extraRelOptions,
    },
  };
  const st = initRelationInstance(container, relationData);
  return { st, container };
}

/* ------------------------------ icon checks ------------------------------ */

test('New Fast icon combines + and ⚡ in always-visible operations map', () => {
  const ops = getOperationsMap();
  assert.equal(ops['New'].icon, '➕');
  assert.equal(ops['New Fast'].icon, '➕⚡');
});

test('New Fast icon combines + and ⚡ in both row context menus', async () => {
  document.body.innerHTML = '';
  const st = createRelationState();
  st.relation = { items: [['Alice']], columns: { name: 'string' }, rel_options: {} };
  st.rel_options.general_line_options = ['New', 'New Fast'];

  setRowOpsDeps({ isCardinalityMaxReached: () => false, closeAllMenus: noop });
  showRowOperationsMenu(0, 10, 10, st);
  const mainNewFastItem = document.querySelector('.row-ops-menu [data-action="new-fast-row"]');
  assert.ok(mainNewFastItem, 'row-operations menu includes new-fast-row');
  assert.ok(mainNewFastItem.textContent.includes('➕⚡'), 'row-operations menu uses ➕⚡ icon');

  document.body.innerHTML = '';
  setTableInstanceDeps({ isCardinalityMaxReached: () => false, closeAllMenus: noop });
  showRowMenuForInstance(st, 0, 10, 10);
  const instNewFastItem = document.querySelector('.row-ops-menu [data-action="new-fast-row"]');
  assert.ok(instNewFastItem, 'table-instance menu includes new-fast-row');
  assert.ok(instNewFastItem.textContent.includes('➕⚡'), 'table-instance menu uses ➕⚡ icon');

  // Flush the 0ms outside-click listener timers before test teardown.
  await new Promise((r) => setTimeout(r, 15));
});

test('New Fast button in selection dialogs combines + and ⚡', () => {
  document.body.innerHTML = '';
  const st = createRelationState();
  st.relation = { name: 'People', columns: { id: 'id', name: 'string' }, items: [] };
  setSelectionDeps({
    initRelationInstance: () => createRelationState(),
    showRowNewDialog: noop,
    getAllEntities: () => ({}),
    getState: () => st,
    logOperation: noop,
  });
  openSelectOneDialog(st, {
    relationData: st.relation,
    title: 'Select',
    allow_new: true,
    allow_new_fast: true,
  });

  const fastBtn = document.querySelector('[data-testid="button-selection-new-fast"]');
  assert.ok(fastBtn, 'selection dialog renders new-fast button');
  assert.ok(fastBtn.textContent.includes('➕⚡'), 'selection dialog new-fast button uses ➕⚡ icon');
});

/* ------------------------- toolbar button checks ------------------------- */

test('toolbar renders New and New Fast independently and places New Fast to the right of New', () => {
  // Both enabled
  const both = mountInstance(['New', 'New Fast', 'Import from File']);
  const newBtn = both.container.querySelector('[data-testid="button-new-quick"]');
  const fastBtn = both.container.querySelector('[data-testid="button-new-fast-quick"]');
  assert.ok(newBtn, 'New button rendered when New is configured');
  assert.ok(fastBtn, 'New Fast button rendered when New Fast is configured');
  assert.equal(newBtn.nextElementSibling, fastBtn, 'New Fast sits immediately to the right of New');
  assert.ok(fastBtn.textContent.includes('＋⚡'), 'toolbar New Fast button displays ＋⚡');
  assert.ok(fastBtn.classList.contains('btn-new-fast-quick'), 'toolbar New Fast button uses orange class');

  // Only New enabled
  const onlyNew = mountInstance(['New', 'Import from File']);
  assert.ok(onlyNew.container.querySelector('[data-testid="button-new-quick"]'));
  assert.equal(onlyNew.container.querySelector('[data-testid="button-new-fast-quick"]'), null);

  // Only New Fast enabled
  const onlyFast = mountInstance(['New Fast', 'Import from File']);
  assert.equal(onlyFast.container.querySelector('[data-testid="button-new-quick"]'), null);
  assert.ok(onlyFast.container.querySelector('[data-testid="button-new-fast-quick"]'));

  // Neither enabled
  const neither = mountInstance(['Import from File']);
  assert.equal(neither.container.querySelector('[data-testid="button-new-quick"]'), null);
  assert.equal(neither.container.querySelector('[data-testid="button-new-fast-quick"]'), null);
});

test('toolbar New Fast button toggles on view switch, respects cardinality_max, and obeys RBAC', () => {
  const { st, container } = mountInstance(['New', 'New Fast'], { cardinality_max: 1 });
  const fastBtn = container.querySelector('[data-testid="button-new-fast-quick"]');
  assert.ok(fastBtn);
  assert.equal(fastBtn.style.display, '', 'visible on Table view');

  // View switch hides on Pivot, shows on Table
  switchViewForInstance(st, 'pivot');
  assert.equal(fastBtn.style.display, 'none', 'hidden on Pivot view');
  switchViewForInstance(st, 'table');
  assert.equal(fastBtn.style.display, '', 'restored on Table view');

  // Cardinality max blocks opening the dialog with a warning toast
  const toasts = [];
  setRowOpsDeps({
    showToast: (msg, type) => toasts.push({ msg, type }),
    isCardinalityMaxReached: (s) => s.rel_options.cardinality_max != null && s.relation.items.length >= s.rel_options.cardinality_max,
  });
  fastBtn.click();
  assert.equal(toasts.length, 1, 'cardinality limit blocks New Fast click');
  assert.equal(toasts[0].type, 'warning');

  // RBAC denies create: hides and disables both New and New Fast, and stays hidden across view switches
  const prevUser = window.currentUser;
  window.currentUser = 'restricted_user';
  _setRbacDeps({
    allEntities: {
      roles: { name: 'roles', columns: { id: 'id', name: 'string' }, items: [['r1', 'viewer']] },
      actors: { name: 'actors', columns: { id: 'id', usernames: 'string', roles: 'string' }, items: [['a1', 'restricted_user', 'viewer']] },
      permissions: { name: 'permissions', columns: { id: 'id', role: 'string', resource_type: 'string', resource_id: 'string', action: 'string', effect: 'string' }, items: [['p1', 'viewer', 'relation', 'People', 'create', 'deny']] },
    },
  });
  invalidateRbacCache();
  rbacEnforceRelationActions(st);
  assert.equal(fastBtn.style.display, 'none', 'RBAC hides New Fast button');
  assert.equal(fastBtn.disabled, true, 'RBAC disables New Fast button');

  switchViewForInstance(st, 'pivot');
  switchViewForInstance(st, 'table');
  assert.equal(fastBtn.style.display, 'none', 'RBAC-disabled New Fast button remains hidden after view switch');
  window.currentUser = prevUser;
});

/* -------------------------- empty-state checks --------------------------- */

test('empty state renders New and New Fast independently and places New Fast to the right of New', () => {
  function renderEmptyWith(alwaysVisibleOptions) {
    document.body.innerHTML = '';
    const container = document.createElement('div');
    container.innerHTML = '<div class="relation-table-container"></div>';
    document.body.appendChild(container);
    const st = createRelationState();
    st.container = container;
    st.columnNames = ['name'];
    st.columnTypes = ['string'];
    st.relation = { name: 'People', columns: { name: 'string' }, items: [], colored_items: {} };
    st.rel_options.general_always_visible_options = alwaysVisibleOptions;
    renderTable(st);
    return container;
  }

  // Both
  const both = renderEmptyWith(['New', 'New Fast', 'Import from File']);
  const bothActions = [...both.querySelectorAll('.empty-state-action')];
  assert.deepEqual(bothActions.map(b => b.dataset.emptyAction), ['new-row', 'new-fast-row', 'import']);
  assert.equal(bothActions[0].nextElementSibling, bothActions[1]);
  assert.ok(bothActions[1].classList.contains('empty-state-action-fast'));
  assert.equal(bothActions[1].textContent, '＋⚡ Novo Rápido');

  // Only New
  const onlyNew = renderEmptyWith(['New', 'Import from File']);
  assert.deepEqual([...onlyNew.querySelectorAll('.empty-state-action')].map(b => b.dataset.emptyAction), ['new-row', 'import']);

  // Only New Fast
  const onlyFast = renderEmptyWith(['New Fast', 'Import from File']);
  const fastActions = [...onlyFast.querySelectorAll('.empty-state-action')];
  assert.deepEqual(fastActions.map(b => b.dataset.emptyAction), ['new-fast-row', 'import']);
  assert.ok(fastActions[0].classList.contains('empty-state-action-fast'));
  assert.equal(fastActions[0].textContent, '＋⚡ Novo Rápido');

  // Neither
  const neither = renderEmptyWith(['Import from File']);
  assert.deepEqual([...neither.querySelectorAll('.empty-state-action')].map(b => b.dataset.emptyAction), ['import']);
});

restoreGlobalsAfter(__globalsSnapshot);
