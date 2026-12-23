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

const { showRowOperationsMenu, handleRowOperation, setRowOpsDeps } = await import('../client/src/ui/row-operations.js');
const { showRowMenuForInstance, setTableInstanceDeps } = await import('../client/src/views/table-instance.js');
const { openSelectOneDialog, openSelectManyDialog, openChooseManyDialog, setSelectionDeps } = await import('../client/src/ui/selection-dialogs.js');
const { setTableDeps, renderTable } = await import('../client/src/views/table.js');
const { setClusteringDeps, reinitRelationFromStructure } = await import('../client/src/views/clustering.js');
const { getEffectiveAlwaysVisibleOptions } = await import('../client/src/views/view-render.js');
const { setRelationInstanceDeps, initRelationInstance, switchViewForInstance } =
  await import('../client/src/views/relation-instance.js');
const { createRelationState, relationInstances, unregisterRelation } = await import('../client/src/core/state.js');
const { hasNewFastEligibleAttributes, isAttObject, resolveColumnKind, getAtt } = await import('../client/src/core/column-introspection.js');
const { rbacEnforceRelationActions, _setRbacDeps, invalidateRbacCache } = await import('../client/src/core/rbac.js');
const { applyValidatedRowChanges, applyValidatedAllChanges, setStructureDeps } = await import('../client/src/views/structure.js');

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

function mountInstance(alwaysVisibleOptions, extraRelOptions = {}, columns = { name: { attribute_kind: ['string'], mandatory: true } }) {
  document.body.innerHTML = '';
  setRelationInstanceDeps({
    buildColumnDependencies: noop,
    getEffectiveAlwaysVisibleOptions,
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
    VIEW_DISPLAY_NAMES: { table: 'Table', pivot: 'Pivot', structure: 'Structure' },
    VIEW_TAB_ICONS: { table: '📋', pivot: '📊', structure: '🏗️' },
    all_entities: {},
  });
  const container = document.createElement('div');
  document.body.appendChild(container);
  const relationData = {
    name: 'People',
    columns,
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
  st.relation = {
    items: [['Alice']],
    columns: { name: { attribute_kind: ['string'], mandatory: true } },
    rel_options: {},
  };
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
  st.relation = {
    name: 'People',
    columns: { id: 'id', name: { attribute_kind: ['string'], recommended: true } },
    items: [],
  };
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
  function renderEmptyWith(alwaysVisibleOptions, nameCol = { attribute_kind: ['string'], mandatory: true }) {
    document.body.innerHTML = '';
    const container = document.createElement('div');
    container.innerHTML = '<div class="relation-table-container"></div>';
    document.body.appendChild(container);
    const st = createRelationState();
    st.container = container;
    st.columnNames = ['name'];
    st.columnTypes = ['string'];
    st.columnAtts = [typeof nameCol === 'object' ? nameCol : null];
    st.relation = { name: 'People', columns: { name: nameCol }, items: [], colored_items: {} };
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

/* -------- REG-01: New Fast in A1 & A2 without mandatory/recommended --------- */

function withDeniedCreate(entityName, fn) {
  const prevUser = window.currentUser;
  window.currentUser = 'restricted_user';
  _setRbacDeps({
    allEntities: {
      roles: { name: 'roles', columns: { id: 'id', name: 'string' }, items: [['r1', 'viewer']] },
      actors: { name: 'actors', columns: { id: 'id', usernames: 'string', roles: 'string' }, items: [['a1', 'restricted_user', 'viewer']] },
      permissions: {
        name: 'permissions',
        columns: { id: 'id', role: 'string', resource_type: 'string', resource_id: 'string', action: 'string', effect: 'string' },
        items: [['p1', 'viewer', 'relation', entityName, 'create', 'deny']],
      },
    },
  });
  invalidateRbacCache();
  try {
    return fn();
  } finally {
    window.currentUser = prevUser;
    _setRbacDeps({ allEntities: {} });
    invalidateRbacCache();
  }
}

test('hasNewFastEligibleAttributes checks mandatory, recommended, legacy recomended, and excludes non-eligible kinds/flags', () => {
  assert.equal(hasNewFastEligibleAttributes(null), false);
  assert.equal(hasNewFastEligibleAttributes({ columns: { id: 'id', name: 'string' } }), false);
  assert.equal(hasNewFastEligibleAttributes({ columns: { name: { attribute_kind: ['string'] } } }), false);

  // Eligible flags
  assert.equal(hasNewFastEligibleAttributes({ columns: { name: { attribute_kind: ['string'], mandatory: true } } }), true);
  assert.equal(hasNewFastEligibleAttributes({ columns: { name: { attribute_kind: ['string'], recommended: true } } }), true);
  assert.equal(hasNewFastEligibleAttributes({ columns: { name: { attribute_kind: ['string'], recomended: true } } }), true);

  // Excluded kinds & flags even when marked mandatory/recommended
  assert.equal(hasNewFastEligibleAttributes({
    columns: {
      id: { attribute_kind: ['id'], mandatory: true },
      ro: { attribute_kind: ['string'], mandatory: true, readonly: true },
      hidden: { attribute_kind: ['string'], mandatory: true, visible: false },
      hiddenNew: { attribute_kind: ['string'], recommended: true, visible_in_new: false },
      rbacHidden: { attribute_kind: ['string'], mandatory: true, _rbac_hidden: true },
      audit: { attribute_kind: ['created_by'], mandatory: true },
      auditWhen: { attribute_kind: ['last_modified_when'], recommended: true },
      grp: { attribute_kind: ['group'], mandatory: true },
      tab: { attribute_kind: ['tabsheet'], mandatory: true },
      acc: { attribute_kind: ['accordion'], mandatory: true },
      btn: { attribute_kind: ['button'], mandatory: true },
      calc: { attribute_kind: ['derived'], mandatory: true },
      lkReadonly: { attribute_kind: ['lookup'], mandatory: true, lookup: { path: 'a.b', editable: false } },
    },
  }), false);

  // Editable lookup marked mandatory IS eligible
  assert.equal(hasNewFastEligibleAttributes({
    columns: {
      lkEditable: { attribute_kind: ['lookup'], mandatory: true, lookup: { path: 'a.b', editable: true } },
    },
  }), true);
});

test('toolbar and always-visible menu show New Fast without mandatory/recommended when configured and permitted, and hide it when RBAC denies create', () => {
  // Unmarked: New and New Fast both stay available in toolbar AND actions dropdown
  const unmarked = mountInstance(
    ['New', 'New Fast', 'Import from File'],
    {},
    { id: 'id', string1: { attribute_kind: ['string'] }, string2: { attribute_kind: ['string'] } },
  );
  assert.ok(unmarked.container.querySelector('[data-testid="button-new-quick"]'), 'New toolbar button stays');
  assert.ok(unmarked.container.querySelector('[data-testid="button-new-fast-quick"]'), 'New Fast toolbar button shown without marked fields');
  assert.ok(unmarked.container.querySelector('.always-visible-menu [data-action="new-row"]'), 'New dropdown action stays');
  assert.ok(unmarked.container.querySelector('.always-visible-menu [data-action="new-fast-row"]'), 'New Fast dropdown action shown without marked fields');

  // Marked flags keep both toolbar button and dropdown item visible
  for (const flag of ['mandatory', 'recommended', 'recomended']) {
    const marked = mountInstance(
      ['New', 'New Fast', 'Import from File'],
      {},
      { id: 'id', name: { attribute_kind: ['string'], [flag]: true } },
    );
    assert.ok(marked.container.querySelector('[data-testid="button-new-fast-quick"]'), `toolbar shows New Fast for ${flag}`);
    assert.ok(marked.container.querySelector('.always-visible-menu [data-action="new-fast-row"]'), `dropdown shows New Fast for ${flag}`);
  }

  // RBAC denies create: New Fast is hidden from toolbar and dropdown
  withDeniedCreate('People', () => {
    const denied = mountInstance(
      ['New', 'New Fast', 'Import from File'],
      {},
      { id: 'id', string1: { attribute_kind: ['string'] } },
    );
    assert.equal(denied.container.querySelector('[data-testid="button-new-fast-quick"]'), null, 'toolbar hides New Fast when create is denied');
    assert.equal(denied.container.querySelector('.always-visible-menu [data-action="new-fast-row"]'), null, 'dropdown hides New Fast when create is denied');
  });
});

test('empty state shows New Fast without mandatory/recommended when configured and permitted, and hides it when RBAC denies create', () => {
  function renderEmptyCols(columns) {
    document.body.innerHTML = '';
    const container = document.createElement('div');
    container.innerHTML = '<div class="relation-table-container"></div>';
    document.body.appendChild(container);
    const resolved = resolveAttColumns(columns);
    const st = createRelationState();
    st.container = container;
    st.columnNames = resolved.names;
    st.columnTypes = resolved.types;
    st.columnAtts = resolved.atts;
    st.relation = { name: 'People', columns, items: [], colored_items: {} };
    st.rel_options.general_always_visible_options = ['New', 'New Fast', 'Import from File'];
    renderTable(st);
    return [...container.querySelectorAll('.empty-state-action')].map((b) => b.dataset.emptyAction);
  }

  assert.deepEqual(renderEmptyCols({ id: 'id', string1: 'string', string2: 'string' }), ['new-row', 'new-fast-row', 'import']);
  for (const flag of ['mandatory', 'recommended', 'recomended']) {
    assert.deepEqual(
      renderEmptyCols({ id: 'id', name: { attribute_kind: ['string'], [flag]: true } }),
      ['new-row', 'new-fast-row', 'import'],
      `empty state shows New Fast for ${flag}`,
    );
  }

  withDeniedCreate('People', () => {
    assert.deepEqual(
      renderEmptyCols({ id: 'id', string1: 'string' }),
      ['new-row', 'import'],
      'empty state hides New Fast when create is denied by RBAC',
    );
  });
});

test('both row context menus show New Fast without mandatory/recommended when permitted and hide it when RBAC denies create', async () => {
  setRowOpsDeps({ isCardinalityMaxReached: () => false, closeAllMenus: noop });
  setTableInstanceDeps({ isCardinalityMaxReached: () => false, closeAllMenus: noop });

  function checkMenus(columns, expectFast, label) {
    const resolved = resolveAttColumns(columns);
    const st = createRelationState();
    st.columnNames = resolved.names;
    st.columnTypes = resolved.types;
    st.columnAtts = resolved.atts;
    st.relation = { name: 'People', items: [['Alice']], columns, rel_options: {} };
    st.rel_options.general_line_options = ['New', 'New Fast'];

    document.body.innerHTML = '';
    showRowOperationsMenu(0, 10, 10, st);
    assert.ok(document.querySelector('.row-ops-menu [data-action="new-row"]'), `${label}: row-ops keeps New`);
    assert.equal(Boolean(document.querySelector('.row-ops-menu [data-action="new-fast-row"]')), expectFast, `${label}: row-ops New Fast`);

    document.body.innerHTML = '';
    showRowMenuForInstance(st, 0, 10, 10);
    assert.ok(document.querySelector('.row-ops-menu [data-action="new-row"]'), `${label}: table-instance keeps New`);
    assert.equal(Boolean(document.querySelector('.row-ops-menu [data-action="new-fast-row"]')), expectFast, `${label}: table-instance New Fast`);
  }

  checkMenus({ string1: 'string', string2: 'string' }, true, 'unmarked');
  checkMenus({ name: { attribute_kind: ['string'], mandatory: true } }, true, 'mandatory');
  checkMenus({ name: { attribute_kind: ['string'], recommended: true } }, true, 'recommended');
  checkMenus({ name: { attribute_kind: ['string'], recomended: true } }, true, 'recomended');

  withDeniedCreate('People', () => {
    checkMenus({ string1: 'string', string2: 'string' }, false, 'rbac-denied unmarked');
    checkMenus({ name: { attribute_kind: ['string'], mandatory: true } }, false, 'rbac-denied mandatory');
  });

  await new Promise((r) => setTimeout(r, 15));
});

test('all three selection dialogs hide New Fast when relation has no mandatory/recommended attributes and show it when marked', () => {
  const dialogs = [
    ['Select One', (st) => openSelectOneDialog(st, { relationData: st.relation, title: 'S1', allow_new: true, allow_new_fast: true })],
    ['Select Many', (st) => openSelectManyDialog(st, { title: 'SM', allow_new: true, allow_new_fast: true })],
    ['Choose Many', (st) => openChooseManyDialog(st, { title: 'CM', allow_new: true, allow_new_fast: true })],
  ];

  for (const [label, openFn] of dialogs) {
    const stubInitInstance = (_, rel) => {
      const s = createRelationState();
      s.relation = rel || { columns: {}, items: [] };
      return s;
    };
    // Unmarked: New appears, New Fast does not
    document.body.innerHTML = '';
    const stUnmarked = createRelationState();
    stUnmarked.relation = { name: 'People', columns: { id: 'id', name: 'string' }, items: [] };
    setSelectionDeps({
      initRelationInstance: stubInitInstance,
      showRowNewDialog: noop,
      getAllEntities: () => ({}),
      getState: () => stUnmarked,
      logOperation: noop,
    });
    openFn(stUnmarked);
    assert.ok(document.querySelector('[data-testid="button-selection-new"]'), `${label} unmarked keeps New`);
    assert.equal(document.querySelector('[data-testid="button-selection-new-fast"]'), null, `${label} unmarked hides New Fast`);

    // Marked (recommended / legacy recomended): both appear
    for (const flag of ['mandatory', 'recommended', 'recomended']) {
      document.body.innerHTML = '';
      const stMarked = createRelationState();
      stMarked.relation = {
        name: 'People',
        columns: { id: 'id', name: { attribute_kind: ['string'], [flag]: true } },
        items: [],
      };
      setSelectionDeps({
        initRelationInstance: stubInitInstance,
        showRowNewDialog: noop,
        getAllEntities: () => ({}),
        getState: () => stMarked,
        logOperation: noop,
      });
      openFn(stMarked);
      assert.ok(document.querySelector('[data-testid="button-selection-new-fast"]'), `${label} shows New Fast for ${flag}`);
    }
  }
});

test('direct new-fast-row opens new-fast for unmarked scalars, falls back to normal new when no candidates exist, and blocks when RBAC denies create', () => {
  const setupDirectState = (columns) => {
    const resolved = resolveAttColumns(columns);
    const st = createRelationState();
    st.columnNames = resolved.names;
    st.columnTypes = resolved.types;
    st.columnAtts = resolved.atts;
    st.relation = { name: 'People', columns, items: [] };
    st.rel_options.single_item_mode = 'dialog';
    return st;
  };

  setRowOpsDeps({
    isCardinalityMaxReached: () => false,
    closeAllMenus: noop,
    showToast: noop,
    renderTable: noop,
    updateJsonOutput: noop,
    getAtt,
    getAttDisplayName: (s, i) => s.columnNames[i],
    getAttFullName: (s, i) => s.columnNames[i],
    getDefaultValueForType: () => '',
    getNextId: () => 1,
    resolveAttColumns,
  });

  // 1) Unmarked with editable scalars -> opens new-fast with up to 2 scalars (string1, string2) and hides extra
  document.body.innerHTML = '';
  const stScalars = setupDirectState({
    id: 'id',
    string1: { attribute_kind: ['string'] },
    string2: { attribute_kind: ['string'] },
    extra: { attribute_kind: ['string'] },
  });
  handleRowOperation(stScalars, -1, 'new-fast-row');
  assert.ok(document.querySelector('.toggle-new-fast-fields'), 'unmarked relation with scalar candidates opens New Fast form');
  assert.equal(document.querySelector('[data-field-col="1"]')?.classList.contains('new-fast-field-hidden'), false, 'string1 is visible');
  assert.equal(document.querySelector('[data-field-col="2"]')?.classList.contains('new-fast-field-hidden'), false, 'string2 is visible');
  assert.equal(document.querySelector('[data-field-col="3"]')?.classList.contains('new-fast-field-hidden'), true, 'extra is hidden in quick mode');
  document.body.innerHTML = '';

  // 2) Marked mandatory -> opens new-fast focused on the marked field
  stScalars.columnAtts[2].mandatory = true;
  handleRowOperation(stScalars, -1, 'new-fast-row');
  assert.ok(document.querySelector('.toggle-new-fast-fields'), 'marked relation opens New Fast form');
  assert.equal(document.querySelector('[data-field-col="1"]')?.classList.contains('new-fast-field-hidden'), true, 'unmarked string1 hidden when mandatory field exists');
  assert.equal(document.querySelector('[data-field-col="2"]')?.classList.contains('new-fast-field-hidden'), false, 'mandatory string2 visible');
  document.body.innerHTML = '';

  // 3) Zero quick-entry candidates -> falls back directly to full New form
  const stNoCandidates = setupDirectState({
    id: 'id',
    calc: { attribute_kind: ['derived'] },
    locked: { attribute_kind: ['string'], readonly: true },
    attachments: { attribute_kind: ['file'] },
  });
  handleRowOperation(stNoCandidates, -1, 'new-fast-row');
  assert.equal(document.querySelector('.toggle-new-fast-fields'), null, 'zero candidates opens normal New form without New Fast toggle');
  assert.equal(document.querySelectorAll('.new-fast-field-hidden').length, 0, 'all fields visible in fallback New form');
  document.body.innerHTML = '';

  // 4) RBAC denies create -> blocks direct new-fast-row dispatch
  withDeniedCreate('People', () => {
    handleRowOperation(stScalars, -1, 'new-fast-row');
    assert.equal(document.querySelector('[id^="content-dialog-"]'), null, 'RBAC deny blocks direct new-fast-row dialog');
  });
  document.body.innerHTML = '';
});

test('toggling mandatory/recommended in Structure updates hasNewFastEligibleAttributes while keeping A1 New Fast available when permitted', () => {
  setClusteringDeps({
    resolveColumnKind: (v) => (v && typeof v === 'object' && v.attribute_kind ? v.attribute_kind[0] : (v || 'string')),
    relationInstances,
    unregisterRelation,
    initRelationInstance,
    switchViewForInstance,
  });
  setStructureDeps({
    resolveAttColumns,
    isAttObject,
    resolveColumnKind,
    getAtt,
    buildColumnDependencies: noop,
    getAllEntities: () => ({}),
    renderTable: noop,
    updateJsonOutput: noop,
    showToast: noop,
  });

  const { st, container } = mountInstance(
    ['New', 'New Fast', 'Import from File'],
    { general_view_options: ['Table', 'Structure'] },
    { id: 'id', name: { attribute_kind: ['string'] } },
  );
  assert.equal(hasNewFastEligibleAttributes(st), false, 'initially has no mandatory/recommended attributes');
  assert.ok(container.querySelector('[data-testid="button-new-fast-quick"]'), 'A1 New Fast button is available even without marked fields');

  // Mark `name` as mandatory via Structure single-row apply + reinit
  const rows = [
    { name: 'id', originalKind: 'id', att: { attribute_kind: ['id'] } },
    { name: 'name', originalKind: 'string', att: { attribute_kind: ['string'] } },
  ];
  const resOn = applyValidatedRowChanges(st, rows, 1, { att: { attribute_kind: ['string'], mandatory: true } });
  assert.equal(resOn.applied, true);
  reinitRelationFromStructure(st);
  const liveAfterOn = [...relationInstances.values()].find((s) => s.container === container);
  assert.equal(hasNewFastEligibleAttributes(liveAfterOn), true, 'hasNewFastEligibleAttributes becomes true after marking mandatory');
  assert.ok(container.querySelector('[data-testid="button-new-fast-quick"]'), 'New Fast button remains available after marking mandatory');
  assert.ok(container.querySelector('.always-visible-menu [data-action="new-fast-row"]'), 'dropdown item remains available after marking mandatory');

  // Unmark `name` via Structure bulk apply + reinit
  const rowsAfter = [
    { name: 'id', originalKind: 'id', att: { attribute_kind: ['id'] } },
    { name: 'name', originalKind: 'string', att: { attribute_kind: ['string'], mandatory: true } },
  ];
  const resOff = applyValidatedAllChanges(liveAfterOn, rowsAfter, { 1: { att: { attribute_kind: ['string'], mandatory: false, recommended: false } } });
  assert.equal(resOff.applied, true);
  reinitRelationFromStructure(liveAfterOn);
  const liveAfterOff = [...relationInstances.values()].find((s) => s.container === container);
  assert.equal(hasNewFastEligibleAttributes(liveAfterOff), false, 'hasNewFastEligibleAttributes returns to false after unmarking');
  assert.ok(container.querySelector('[data-testid="button-new-fast-quick"]'), 'A1 New Fast button stays available after unmarking');
  assert.ok(container.querySelector('.always-visible-menu [data-action="new-fast-row"]'), 'A1 dropdown item stays available after unmarking');
});

restoreGlobalsAfter(__globalsSnapshot);
