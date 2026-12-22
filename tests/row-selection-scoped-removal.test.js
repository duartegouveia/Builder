import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import {
  createRelationState,
  getSelectedRows,
  setFilteredIndices,
  setSortedIndices,
  setQuickSearchText,
} from '../client/src/core/state.js';
import {
  resolveUnselectedTargets,
  removeUnselectedRows,
  setRowSelectionDeps,
} from '../client/src/views/row-selection.js';
import {
  getMultiOperationsList,
  buildMultiOptionsMenuHtml,
  handleMultiAction,
  setMultiOpsDeps,
} from '../client/src/ui/multi-operations.js';
import { setCardsDeps, renderCardsView } from '../client/src/views/cards.js';
import { setTableEventsDeps, renderPagination } from '../client/src/views/table-events.js';
import { showConfirmDialog } from '../client/src/ui/dialogs.js';

function makeState(rows, selected = [], view = 'cards') {
  const st = createRelationState();
  st.relation = {
    name: 'Example',
    columns: { id: { attribute_kind: ['id'] }, name: { attribute_kind: ['string'] } },
    items: rows,
    log: [],
  };
  st.columnNames = ['id', 'name'];
  st.columnTypes = ['id', 'string'];
  st.rel_options.uiState.selectedRows = new Set(selected);
  st.rel_options.uiState.currentView = view;
  st.rel_options.uiState.cardsPageSize = 1;
  st.rel_options.uiState.cardsCurrentPage = 2;
  st.rel_options.uiState.pageSize = 1;
  st.rel_options.uiState.currentPage = 2;
  return st;
}

function installRowSelectionHarness(getMatchingIndices) {
  const calls = { dialogs: [], toasts: [], renders: 0, outputs: 0 };
  setRowSelectionDeps({
    getMatchingIndices,
    showConfirmDialog(message, onConfirm) {
      calls.dialogs.push({ message, onConfirm });
    },
    showToast(message, type, duration, options) {
      calls.toasts.push({ message, type, duration, options });
    },
    updateJsonOutput() { calls.outputs++; },
  });
  return calls;
}

function withPtWindow(fn) {
  const previousWindow = globalThis.window;
  const dict = {
    'relation.confirm.remove_unselected_only_one': 'Eliminar 1 resultado não marcado.',
    'relation.confirm.remove_unselected_only_many': 'Eliminar {count} resultados não marcados.',
    'relation.confirm.remove_unselected_scope_one_out_one': 'Eliminar 1 resultado não marcado. O 1 registo fora do filtro será mantido.',
    'relation.confirm.remove_unselected_scope_many_out_one': 'Eliminar {count} resultados não marcados. O 1 registo fora do filtro será mantido.',
    'relation.confirm.remove_unselected_scope_one': 'Eliminar 1 resultado não marcado. Os {outside} registos fora do filtro serão mantidos.',
    'relation.confirm.remove_unselected_scope_many': 'Eliminar {count} resultados não marcados. Os {outside} registos fora do filtro serão mantidos.',
    'relation.toast.remove_unselected_scope_changed': 'A seleção ou o filtro mudou.',
    'relation.toast.records_deleted': '{count} registos eliminados',
    'relation.toast.records_restored': '{count} registos restaurados',
    'relation.toast.undo': 'Anular',
  };
  globalThis.window = {
    t: key => dict[key] || key,
    tf: (key, vars = {}) => Object.entries(vars).reduce(
      (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
      dict[key] || key
    ),
  };
  try {
    return fn();
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
}

test('resolver removes only unique, valid, unselected indices within scope', () => {
  const items = [[1, 'A'], [2, 'B'], [3, 'C'], [4, 'D'], [5, 'E'], [6, 'F']];
  const result = resolveUnselectedTargets(items, [2, 3, 3, -1, 99, 1.5], new Set([2]));
  assert.deepEqual(result.scope, [2, 3]);
  assert.deepEqual(result.targets, [3]);
  assert.deepEqual(result.nextItems, [items[0], items[1], items[2], items[4], items[5]]);
});

test('scoped removal with hidden selection in A targets only D, logs ID 4, and undo preserves later edits without duplicates', () => {
  withPtWindow(() => {
    const rows = [[1, 'A'], [2, 'B'], [3, 'C'], [4, 'D'], [5, 'E'], [6, 'F']];
    const st = makeState(rows, [0, 2]);
    const matching = () => st.relation.items
      .map((row, index) => [3, 4].includes(row[0]) ? index : -1)
      .filter(index => index >= 0);
    const calls = installRowSelectionHarness(matching);
    const render = () => { calls.renders++; };

    // Menu count must be 1 (D), NOT filteredCount(2) - globalSelected(2) = 0.
    setMultiOpsDeps({
      t: globalThis.window.t,
      tf: (k, v) => k === 'relation.multiops.remove_unchecked' ? `Remover Não Marcados (${v.count})` : globalThis.window.tf(k, v),
      isCardinalityMaxReached: () => false,
      getSelectedRows: () => getSelectedRows(st),
      getSortedIndices: matching,
    });
    const menu = getMultiOperationsList(st, getSelectedRows(st).size, matching().length, matching());
    const removeUnchecked = menu.find(op => op.value === 'remove-unselected');
    assert.equal(removeUnchecked.label, 'Remover Não Marcados (1)');
    assert.equal(removeUnchecked.disabled, false);

    assert.equal(removeUnselectedRows(st, matching(), render), true);
    assert.deepEqual(st.relation.items, rows, 'dialog does not mutate data before confirmation');
    assert.equal(
      calls.dialogs[0].message,
      'Eliminar 1 resultado não marcado. Os 4 registos fora do filtro serão mantidos.'
    );
    calls.dialogs[0].onConfirm();

    assert.deepEqual(st.relation.items.map(row => row[1]), ['A', 'B', 'C', 'E', 'F']);
    assert.deepEqual(st.relation.log.at(-1).removed_ids, [4]);
    assert.equal(st.relation.log.at(-1).records.length, 1);
    assert.deepEqual([...getSelectedRows(st)].sort(), [0, 2], 'marks remain attached to A and C');
    assert.equal(st.rel_options.uiState.cardsCurrentPage, 1, 'cards pagination clamps to the last valid page');

    // Edit C and append G after delete, then click Undo.
    rows[2][1] = 'C edited after delete';
    const laterRow = [7, 'G'];
    st.relation.items.push(laterRow);
    calls.toasts.at(-1).options.onAction();

    assert.deepEqual(st.relation.items.map(row => row[1]), [
      'A', 'B', 'C edited after delete', 'D', 'E', 'F', 'G',
    ]);
    assert.equal(st.relation.items.filter(row => row[0] === 4).length, 1);
    // Calling undo a second time must not duplicate ID 4.
    calls.toasts.at(-2).options.onAction();
    assert.equal(st.relation.items.filter(row => row[0] === 4).length, 1);
    assert.deepEqual([...getSelectedRows(st)].sort(), [0, 2]);
  });
});

test('undo remaps selected row indices by ID when reinserted rows shift positions', () => {
  withPtWindow(() => {
    const rows = [[1, 'A'], [2, 'B'], [3, 'C'], [4, 'D']];
    // Filter matches C (2) and D (3); D (3) is checked, C (2) is unchecked target.
    const st = makeState(rows, [3], 'table');
    const matching = () => st.relation.items
      .map((row, index) => [3, 4].includes(row[0]) ? index : -1)
      .filter(index => index >= 0);
    const calls = installRowSelectionHarness(matching);
    const render = () => { calls.renders++; };

    removeUnselectedRows(st, matching(), render);
    calls.dialogs[0].onConfirm();

    // After removing C, D moved from index 3 to index 2 and stayed selected.
    assert.deepEqual(st.relation.items.map(r => r[1]), ['A', 'B', 'D']);
    assert.deepEqual([...getSelectedRows(st)], [2]);

    // After Undo, C returns at index 2 and D's selection remaps back to index 3.
    calls.toasts.at(-1).options.onAction();
    assert.deepEqual(st.relation.items.map(r => r[1]), ['A', 'B', 'C', 'D']);
    assert.deepEqual([...getSelectedRows(st)], [3]);
  });
});

test('cancel leaves items and logs untouched', () => {
  const rows = [[1, 'A'], [2, 'B'], [3, 'C']];
  const st = makeState(rows, [0]);
  const calls = installRowSelectionHarness(() => [0, 1, 2]);
  removeUnselectedRows(st, [0, 1, 2], () => { calls.renders++; });
  assert.deepEqual(st.relation.items, rows);
  assert.equal(st.relation.log.length, 0);
  assert.equal(calls.renders, 0);
  assert.equal(calls.outputs, 0);
});

test('changed filtered scope aborts the stale confirmation and requests a fresh confirmation', () => {
  const rows = [[1, 'A'], [2, 'B'], [3, 'C'], [4, 'D']];
  const st = makeState(rows, [2]);
  let scope = [2, 3];
  const calls = installRowSelectionHarness(() => scope);
  removeUnselectedRows(st, scope, () => { calls.renders++; });
  scope = [1, 2, 3];
  calls.dialogs[0].onConfirm();
  assert.deepEqual(st.relation.items, rows, 'stale confirmation must not delete rows');
  assert.equal(st.relation.log.length, 0);
  assert.equal(calls.renders, 0);
  assert.equal(calls.toasts.at(-1).type, 'warning');
  assert.equal(calls.dialogs.length, 2, 'fresh confirmation dialog opened for updated scope');
});

test('zero results and all-checked scope disable remove-unselected and no-op', () => {
  const rows = [[1, 'A'], [2, 'B'], [3, 'C'], [4, 'D'], [5, 'E'], [6, 'F']];
  const st = makeState(rows, [2]);
  const calls = installRowSelectionHarness(() => []);

  setMultiOpsDeps({
    t: k => k,
    tf: (k, v = {}) => `${k}:${v.count ?? ''}`,
    isCardinalityMaxReached: () => false,
    getSelectedRows: () => getSelectedRows(st),
    getSortedIndices: () => [],
  });
  const zeroMenu = getMultiOperationsList(st, 1, 0, []);
  const zeroAction = zeroMenu.find(op => op.value === 'remove-unselected');
  assert.equal(zeroAction.disabled, true);
  assert.equal(removeUnselectedRows(st, [], () => { calls.renders++; }), false);
  assert.equal(calls.dialogs.length, 0);

  // All matching rows already checked -> targets empty -> disabled & no-op.
  const allCheckedMenu = getMultiOperationsList(st, 1, 1, [2]);
  assert.equal(allCheckedMenu.find(op => op.value === 'remove-unselected').disabled, true);
  assert.equal(removeUnselectedRows(st, [2], () => { calls.renders++; }), false);
});

test('multi-page selection in Cards forwards all filtered indices, not only current-page indices', () => {
  const rows = [[1, 'A'], [2, 'B'], [3, 'C'], [4, 'D'], [5, 'E'], [6, 'F']];
  // Page 1: [0, 1, 2], Page 2: [3, 4, 5]; selections on both pages: B (1) and E (4).
  const st = makeState(rows, [1, 4], 'cards');
  const allIndices = [0, 1, 2, 3, 4, 5];
  const pageIndices = [3, 4, 5];
  const resolved = resolveUnselectedTargets(rows, allIndices, getSelectedRows(st));
  assert.deepEqual(resolved.targets, [0, 2, 3, 5]);

  const called = [];
  const renderFn = () => {};
  setMultiOpsDeps({
    getPageSize: () => 3,
    getCurrentPage: () => 2,
    getSortedIndices: () => allIndices,
    getSelectedRows: () => getSelectedRows(st),
    removeUnselectedRows: (...args) => called.push(args),
    removeSelectedRows() {},
    renderTable() { assert.fail('remove-unselected must own its post-confirm render'); },
  });
  handleMultiAction(st, 'remove-unselected', { pageIndices, allIndices, renderFn });
  assert.equal(called.length, 1);
  assert.equal(called[0][1], allIndices);
  assert.equal(called[0][2], renderFn);
});

test('DOM flow in Cards and Table pagination: filter USD, check C, cancel, confirm, clear search, undo', () => {
  const dom = new JSDOM(`<!doctype html><html><body>
    <div class="relation-main-instance">
      <div class="relation-pagination"></div>
      <div class="cards-view-wrapper">
        <div class="cards-content"></div>
        <div class="cards-navigation"></div>
      </div>
    </div>
  </body></html>`);
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const prevResizeObserver = globalThis.ResizeObserver;
  const prevT = globalThis.t;
  const prevTf = globalThis.tf;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.ResizeObserver = class { observe() {} disconnect() {} };

  const dict = {
    'relation.multiops.remove_unchecked': 'Remover Não Marcados ({count})',
    'relation.pagination.checked_actions': 'Ações de Marcados',
    'relation.pagination.total': 'total',
    'relation.pagination.filtered': 'filtrados',
    'relation.pagination.checked': 'marcados',
    'relation.pagination.per_page': 'por página',
    'relation.pagination.per_card': 'por página',
    'relation.pagination.all': 'Todos',
    'relation.pagination.page': 'Página',
    'relation.pagination.of': 'de',
    'relation.confirm.remove_unselected_scope_one': 'Eliminar 1 resultado não marcado. Os {outside} registos fora do filtro serão mantidos.',
    'relation.toast.records_deleted': '{count} registos eliminados',
    'relation.toast.records_restored': '{count} registos restaurados',
    'relation.toast.undo': 'Anular',
  };
  dom.window.t = key => dict[key] || key;
  dom.window.tf = (key, vars = {}) => Object.entries(vars).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    dict[key] || key
  );
  globalThis.t = dom.window.t;
  globalThis.tf = dom.window.tf;

  try {
    const rows = [
      [1, 'A', 'EUR'],
      [2, 'B', 'EUR'],
      [3, 'C', 'USD'],
      [4, 'D', 'USD'],
      [5, 'E', 'EUR'],
      [6, 'F', 'EUR'],
    ];
    const st = createRelationState();
    st.container = dom.window.document.querySelector('.relation-main-instance');
    st.relation = {
      name: 'ScopedUiTest',
      columns: { ID: 'id', Name: 'string', Currency: 'string' },
      items: rows,
      log: [],
    };
    st.columnNames = ['ID', 'Name', 'Currency'];
    st.columnTypes = ['id', 'string', 'string'];
    st.columnAtts = [{}, {}, {}];
    st.rel_options.show_multicheck = true;
    st.rel_options.general_multi_options = ['Remove Unchecked'];

    const computeMatching = (s) => {
      const q = (s.rel_options.uiState.quickSearchText || '').toLowerCase();
      const idxs = [];
      s.relation.items.forEach((row, i) => {
        if (!q || row.some(cell => String(cell).toLowerCase().includes(q))) idxs.push(i);
      });
      setFilteredIndices(s, idxs);
      setSortedIndices(s, idxs);
      return idxs;
    };

    const toasts = [];
    setRowSelectionDeps({
      getMatchingIndices: computeMatching,
      showConfirmDialog,
      showToast: (msg, type, duration, options) => toasts.push({ msg, type, duration, options }),
      updateJsonOutput() {},
    });
    setMultiOpsDeps({
      t: dom.window.t,
      tf: dom.window.tf,
      isCardinalityMaxReached: () => false,
      getPageSize: () => 10,
      getCurrentPage: () => 1,
      getSortedIndices: () => st.rel_options.uiState.sortedIndices,
      getSelectedRows: () => getSelectedRows(st),
      removeSelectedRows() {},
      removeUnselectedRows,
      renderTable: () => renderPagination(st),
    });
    setTableEventsDeps({
      el: sel => st.container.querySelector(sel),
      getTotalPages: () => 1,
      isCardinalityMinUnmet: () => false,
      isCardinalityMaxReached: () => false,
      updateHeaderCheckbox() {},
      handleSort() {},
      toggleSelectAll() {},
      guardHierarchyCycle() {},
      showRowMenuForInstance() {},
      shouldShowHierarchy: () => false,
    });
    setCardsDeps({
      t: dom.window.t,
      tf: dom.window.tf,
      el: sel => st.container.querySelector(sel),
      escapeHtml: s => String(s),
      getAtt: () => null,
      formatCellValue: v => String(v),
      applyFilters: computeMatching,
      applySorting() {},
      buildMultiOptionsMenuHtml,
      handleMultiAction,
      closeAllMenus() {},
      shouldShowHierarchy: () => false,
      renderQrToCanvas() {},
    });

    // Filter to USD (C and D) and render Cards view.
    st.rel_options.uiState.currentView = 'cards';
    setQuickSearchText(st, 'USD');
    renderCardsView(st);

    const cards = st.container.querySelectorAll('.data-card');
    assert.equal(cards.length, 2, 'only C and D cards render for USD');

    // Check card C (rowIdx 2) -> Cards re-renders and updates the checked-actions menu.
    const cbC = st.container.querySelector('.data-card-checkbox[data-row-idx="2"]');
    cbC.checked = true;
    cbC.dispatchEvent(new dom.window.Event('change', { bubbles: true }));

    const cardsBtn = st.container.querySelector('.cards-navigation [data-action="remove-unselected"]');
    assert.equal(cardsBtn.disabled, false);
    assert.match(cardsBtn.textContent, /Remover Não Marcados \(1\)/);

    // Click Remove Unchecked -> verify dialog message -> Cancel keeps all 6 rows.
    cardsBtn.click();
    const cancelDialog = dom.window.document.querySelector('.confirm-dialog');
    assert.ok(cancelDialog);
    assert.equal(
      cancelDialog.querySelector('.confirm-dialog-message').textContent,
      'Eliminar 1 resultado não marcado. Os 4 registos fora do filtro serão mantidos.'
    );
    cancelDialog.querySelector('.btn-outline').click();
    assert.equal(st.relation.items.length, 6);
    assert.equal(st.relation.log.length, 0);

    // Also verify Table pagination menu shows the same count (1) with hidden selection in A.
    getSelectedRows(st).add(0);
    renderPagination(st);
    const tableBtn = st.container.querySelector('.relation-pagination [data-action="remove-unselected"]');
    assert.equal(tableBtn.disabled, false);
    assert.match(tableBtn.textContent, /Remover Não Marcados \(1\)/);

    // Click Remove Unchecked in Cards and Confirm -> only D (ID 4) removed.
    st.container.querySelector('.cards-navigation [data-action="remove-unselected"]').click();
    dom.window.document.querySelector('.confirm-dialog .btn-danger').click();
    assert.deepEqual(st.relation.items.map(r => r[1]), ['A', 'B', 'C', 'E', 'F']);
    assert.deepEqual(st.relation.log.at(-1).removed_ids, [4]);

    // Clear search -> 5 cards (A, B, C, E, F) render.
    setQuickSearchText(st, '');
    renderCardsView(st);
    assert.equal(st.container.querySelectorAll('.data-card').length, 5);

    // Undo via toast callback -> all 6 cards restored.
    toasts.at(-1).options.onAction();
    assert.deepEqual(st.relation.items.map(r => r[1]), ['A', 'B', 'C', 'D', 'E', 'F']);
    assert.equal(st.container.querySelectorAll('.data-card').length, 6);
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
    globalThis.ResizeObserver = prevResizeObserver;
    if (prevT === undefined) delete globalThis.t; else globalThis.t = prevT;
    if (prevTf === undefined) delete globalThis.tf; else globalThis.tf = prevTf;
  }
});

test('hidden selection disables only remove-unselected and refuses direct execution', () => {
  withPtWindow(() => {
    const rows = [[1, 'RBTEST 1'], [2, 'RBTEST 2']];
    const st = makeState(rows, [0], 'table');
    st.rel_options.general_multi_options = [
      'Invert Page', 'Invert All', 'Remove Checked', 'Remove Unchecked',
      'Multi View', 'Multi Edit', 'Group Edit', 'Merge', 'Clear Outside Page',
    ];
    const matching = () => [1]; // Only RBTEST 2 visible; checked RBTEST 1 is hidden.

    const resolved = resolveUnselectedTargets(rows, matching(), getSelectedRows(st));
    assert.deepEqual(resolved.scope, [1]);
    assert.deepEqual(resolved.selectedInScope, []);
    assert.deepEqual(resolved.targets, []);
    assert.deepEqual(resolved.nextItems, rows);

    setMultiOpsDeps({
      t: globalThis.window.t,
      tf: (k, v = {}) => `${k}:${v.count ?? ''}`,
      isCardinalityMaxReached: () => false,
      getSelectedRows: () => getSelectedRows(st),
      getSortedIndices: matching,
      getCurrentPageIndices: matching,
    });
    const list = getMultiOperationsList(st, 1, 1, matching(), matching());
    const byValue = Object.fromEntries(list.map(op => [op.value, op]));

    assert.equal(byValue['remove-unselected'].disabled, true, 'remove-unselected must be disabled when all marks are hidden');
    assert.equal(byValue['remove-selected'].disabled, false, 'remove-selected rule stays unchanged');
    assert.equal(byValue['multi-view'].disabled, false, 'multi-view rule stays unchanged');
    assert.equal(byValue['multi-edit'].disabled, false, 'multi-edit rule stays unchanged');
    assert.equal(byValue['group-edit'].disabled, false, 'group-edit rule stays unchanged');
    assert.equal(byValue['clear-outside-page'].disabled, false, 'clear-outside-page rule stays unchanged');
    assert.equal(byValue['merge'].disabled, true, 'merge still requires >= 2 selections');
    assert.equal(byValue['invert-page'].disabled, false, 'invert-page rule stays unchanged');
    assert.equal(byValue['invert-all'].disabled, false, 'invert-all rule stays unchanged');

    const calls = installRowSelectionHarness(matching);
    assert.equal(removeUnselectedRows(st, matching(), () => { calls.renders++; }), false);
    assert.equal(calls.dialogs.length, 0);
    assert.deepEqual(st.relation.items, rows);
    assert.equal(st.relation.log.length, 0);
    assert.equal(calls.renders, 0);
  });
});

test('filter or selection change before confirmation aborts without reopening when no mark remains in filter', () => {
  withPtWindow(() => {
    const rows = [[1, 'RBTEST 1'], [2, 'RBTEST 2'], [3, 'RBTEST 3']];
    const st = makeState(rows, [0], 'table');
    let scope = [0, 1];
    const calls = installRowSelectionHarness(() => scope);

    assert.equal(removeUnselectedRows(st, scope, () => { calls.renders++; }), true);
    assert.equal(calls.dialogs.length, 1);

    // Filter changes before confirm so RBTEST 1 is hidden and only RBTEST 2 is visible.
    scope = [1];
    calls.dialogs[0].onConfirm();

    assert.deepEqual(st.relation.items, rows, 'must not delete rows when all marks become hidden');
    assert.equal(st.relation.log.length, 0);
    assert.equal(calls.renders, 0);
    assert.equal(calls.toasts.at(-1).type, 'warning');
    assert.equal(calls.dialogs.length, 1, 'must not reopen confirmation when no mark is in the filter');

    // Also test unchecking the only in-scope mark before confirmation.
    scope = [0, 1];
    assert.equal(removeUnselectedRows(st, scope, () => { calls.renders++; }), true);
    assert.equal(calls.dialogs.length, 2);
    getSelectedRows(st).clear();
    calls.dialogs[1].onConfirm();

    assert.deepEqual(st.relation.items, rows, 'must not delete rows after selection is cleared');
    assert.equal(st.relation.log.length, 0);
    assert.equal(calls.toasts.at(-1).type, 'warning');
    assert.equal(calls.dialogs.length, 2, 'must not reopen confirmation when selection is cleared');
  });
});

test('DOM flow: hidden mark in RBTEST 2 disables remove-unselected in Table & Cards, clearing search removes only RBTEST 2, and Undo restores position and child sub-relations', () => {
  const dom = new JSDOM(`<!doctype html><html><body>
    <div class="relation-main-instance">
      <div class="relation-pagination"></div>
      <div class="cards-view-wrapper">
        <div class="cards-content"></div>
        <div class="cards-navigation"></div>
      </div>
    </div>
  </body></html>`);
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const prevResizeObserver = globalThis.ResizeObserver;
  const prevT = globalThis.t;
  const prevTf = globalThis.tf;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.ResizeObserver = class { observe() {} disconnect() {} };

  const dict = {
    'relation.multiops.remove_checked': 'Remover Marcados ({count})',
    'relation.multiops.remove_unchecked': 'Remover Não Marcados ({count})',
    'relation.multiops.multi_edit_label': 'Edição Múltipla ({count})',
    'relation.multiops.group_edit_label': 'Edição em Grupo ({count})',
    'relation.multiops.merge_label': 'Mesclar ({count})',
    'relation.multiops.clear_outside_page': 'Limpar Fora da Página ({count})',
    'relation.pagination.checked_actions': 'Ações de Marcados',
    'relation.pagination.total': 'total',
    'relation.pagination.filtered': 'filtrados',
    'relation.pagination.checked': 'marcados',
    'relation.pagination.selected_hidden': '{count} registo(s) selecionado(s) oculto(s) pelos resultados',
    'relation.pagination.checked_outside_page': '{count} marcados fora da página',
    'relation.pagination.per_page': 'por página',
    'relation.pagination.per_card': 'por página',
    'relation.pagination.all': 'Todos',
    'relation.pagination.page': 'Página',
    'relation.pagination.of': 'de',
    'relation.cards.showing_of_total': 'A mostrar {visible} de {total}',
    'relation.confirm.remove_unselected_only_one': 'Eliminar 1 resultado não marcado.',
    'relation.toast.records_deleted': '{count} registos eliminados',
    'relation.toast.records_restored': '{count} registos restaurados',
    'relation.toast.undo': 'Anular',
  };
  dom.window.t = key => dict[key] || key;
  dom.window.tf = (key, vars = {}) => Object.entries(vars).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    dict[key] || key
  );
  globalThis.t = dom.window.t;
  globalThis.tf = dom.window.tf;

  try {
    const childSubRelation = {
      columns: { id: 'id', label: 'string' },
      items: [[101, 'Filho A'], [102, 'Filho B']],
    };
    const rows = [
      [1, 'RBTEST 1', { columns: { id: 'id', label: 'string' }, items: [[100, 'Filho 1']] }],
      [2, 'RBTEST 2', childSubRelation],
    ];
    const st = createRelationState();
    st.container = dom.window.document.querySelector('.relation-main-instance');
    st.relation = {
      name: 'RbTestRelation',
      columns: { ID: 'id', Name: 'string', Children: 'relation' },
      items: rows,
      log: [],
    };
    st.columnNames = ['ID', 'Name', 'Children'];
    st.columnTypes = ['id', 'string', 'relation'];
    st.columnAtts = [{}, {}, {}];
    st.rel_options.show_multicheck = true;
    st.rel_options.general_multi_options = [
      'Remove Checked', 'Remove Unchecked', 'Multi Edit', 'Group Edit', 'Merge', 'Clear Outside Page',
    ];

    const computeMatching = (s) => {
      const q = (s.rel_options.uiState.quickSearchText || '').toLowerCase();
      const idxs = [];
      s.relation.items.forEach((row, i) => {
        if (!q || String(row[1]).toLowerCase().includes(q)) idxs.push(i);
      });
      setFilteredIndices(s, idxs);
      setSortedIndices(s, idxs);
      return idxs;
    };

    const toasts = [];
    setRowSelectionDeps({
      getMatchingIndices: computeMatching,
      showConfirmDialog,
      showToast: (msg, type, duration, options) => toasts.push({ msg, type, duration, options }),
      updateJsonOutput() {},
    });
    setMultiOpsDeps({
      t: dom.window.t,
      tf: dom.window.tf,
      isCardinalityMaxReached: () => false,
      getPageSize: () => 10,
      getCurrentPage: () => 1,
      getSortedIndices: () => st.rel_options.uiState.sortedIndices,
      getSelectedRows: () => getSelectedRows(st),
      removeSelectedRows() {},
      removeUnselectedRows,
      renderTable: () => renderPagination(st),
    });
    setTableEventsDeps({
      el: sel => st.container.querySelector(sel),
      getTotalPages: () => 1,
      isCardinalityMinUnmet: () => false,
      isCardinalityMaxReached: () => false,
      updateHeaderCheckbox() {},
      handleSort() {},
      toggleSelectAll() {},
      guardHierarchyCycle() {},
      showRowMenuForInstance() {},
      shouldShowHierarchy: () => false,
    });
    setCardsDeps({
      t: dom.window.t,
      tf: dom.window.tf,
      el: sel => st.container.querySelector(sel),
      escapeHtml: s => String(s),
      getAtt: () => null,
      formatCellValue: v => typeof v === 'object' && v ? `${v.items.length} filhos` : String(v),
      applyFilters: computeMatching,
      applySorting() {},
      buildMultiOptionsMenuHtml,
      handleMultiAction,
      closeAllMenus() {},
      shouldShowHierarchy: () => false,
      renderQrToCanvas() {},
    });

    // Mark record 1 (RBTEST 1) and filter to RBTEST 2.
    getSelectedRows(st).add(0);
    setQuickSearchText(st, 'RBTEST 2');
    computeMatching(st);
    renderPagination(st);
    renderCardsView(st);

    // Both Table and Cards show 1 hidden selection and disable Remove Unchecked only.
    assert.match(
      st.container.querySelector('[data-testid="table-selected-hidden"]').textContent,
      /1 registo\(s\) selecionado\(s\) oculto\(s\)/
    );
    assert.match(
      st.container.querySelector('[data-testid="cards-selected-hidden"]').textContent,
      /1 registo\(s\) selecionado\(s\) oculto\(s\)/
    );
    const tableRemoveUnchecked = st.container.querySelector('.relation-pagination [data-action="remove-unselected"]');
    const cardsRemoveUnchecked = st.container.querySelector('.cards-navigation [data-action="remove-unselected"]');
    assert.equal(tableRemoveUnchecked.disabled, true);
    assert.equal(cardsRemoveUnchecked.disabled, true);
    assert.equal(st.container.querySelector('.relation-pagination [data-action="remove-selected"]').disabled, false);
    assert.equal(st.container.querySelector('.cards-navigation [data-action="remove-selected"]').disabled, false);

    // Clear search keeping record 1 marked -> Remove Unchecked becomes active in both views.
    setQuickSearchText(st, '');
    computeMatching(st);
    renderPagination(st);
    renderCardsView(st);

    const enabledTableBtn = st.container.querySelector('.relation-pagination [data-action="remove-unselected"]');
    const enabledCardsBtn = st.container.querySelector('.cards-navigation [data-action="remove-unselected"]');
    assert.equal(enabledTableBtn.disabled, false);
    assert.equal(enabledCardsBtn.disabled, false);
    assert.match(enabledCardsBtn.textContent, /Remover Não Marcados \(1\)/);

    // Confirm removal -> only RBTEST 2 (ID 2) is removed, RBTEST 1 stays marked.
    enabledCardsBtn.click();
    const confirmDialog = dom.window.document.querySelector('.confirm-dialog');
    assert.ok(confirmDialog);
    confirmDialog.querySelector('.btn-danger').click();

    assert.deepEqual(st.relation.items.map(r => r[0]), [1]);
    assert.deepEqual(st.relation.log.at(-1).removed_ids, [2]);
    assert.deepEqual([...getSelectedRows(st)], [0]);

    // Click Undo -> RBTEST 2 is restored at index 1 with all its child sub-relation items, and RBTEST 1 remains marked.
    toasts.at(-1).options.onAction();
    assert.deepEqual(st.relation.items.map(r => r[0]), [1, 2]);
    assert.deepEqual(st.relation.items[1][2], childSubRelation);
    assert.deepEqual([...getSelectedRows(st)], [0]);
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
    globalThis.ResizeObserver = prevResizeObserver;
    if (prevT === undefined) delete globalThis.t; else globalThis.t = prevT;
    if (prevTf === undefined) delete globalThis.tf; else globalThis.tf = prevTf;
  }
});

test('undo preserves relative order for consecutive removed trailing rows with child sub-relations', () => {
  withPtWindow(() => {
    const childB = { columns: { id: 'id' }, items: [[21]] };
    const childC = { columns: { id: 'id' }, items: [[31], [32]] };
    const rows = [
      [1, 'A', { columns: { id: 'id' }, items: [] }],
      [2, 'B', childB],
      [3, 'C', childC],
    ];
    const st = makeState(rows, [0], 'table');
    st.columnNames = ['id', 'name', 'children'];
    st.columnTypes = ['id', 'string', 'relation'];
    const matching = () => st.relation.items.map((_, i) => i);
    const calls = installRowSelectionHarness(matching);

    assert.equal(removeUnselectedRows(st, matching(), () => { calls.renders++; }), true);
    calls.dialogs[0].onConfirm();

    assert.deepEqual(st.relation.items.map(r => r[1]), ['A']);
    assert.deepEqual(st.relation.log.at(-1).removed_ids, [2, 3]);
    assert.deepEqual([...getSelectedRows(st)], [0]);

    // Undo restores B then C in exact original order with their child sub-relations intact.
    calls.toasts.at(-1).options.onAction();
    assert.deepEqual(st.relation.items.map(r => r[1]), ['A', 'B', 'C']);
    assert.deepEqual(st.relation.items[1][2], childB);
    assert.deepEqual(st.relation.items[2][2], childC);
    assert.deepEqual([...getSelectedRows(st)], [0]);
  });
});
