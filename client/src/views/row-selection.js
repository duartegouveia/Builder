/**
 * @file views/row-selection.js — Row selection and bulk-removal helpers for the Relation Builder.
 *
 * Extracted from the Relation Builder entry module. Pure/importable helpers are
 * imported directly; host-owned helpers that live in relation-builder.js
 * (DOM lookup, current-page indices, JSON output sync) are supplied via
 * setRowSelectionDeps.
 */

import {
  state, getSortedIndices, getSelectedRows, setSelectedRows, setCurrentPage,
  setFilteredIndices, setSortedIndices,
  getCurrentView, getCardsCurrentPage, setCardsCurrentPage, getCardsPageSize,
  getPageSize, getCurrentPage,
} from '../core/state.js';
import { removeRowsAt, restoreRowsAt } from '../core/row-batch.js';
import { isTemplateMode, persistTemplates } from '../core/templates.js';
import { logOperation, buildRowRecord, getRowId } from '../core/utils.js';
import { showToast, showConfirmDialog } from '../ui/dialogs.js';
import { renderTable } from './table.js';
import { resolveSelectionScopes } from './selection-scope.js';

let _deps = {};
export function setRowSelectionDeps(deps) { _deps = deps || {}; }
function el(...a) { return _deps.el(...a); }
function getCurrentPageIndices(...a) { return _deps.getCurrentPageIndices(...a); }
function updateJsonOutput(...a) { return _deps.updateJsonOutput(...a); }

function t(key) { return (typeof window !== 'undefined' && typeof window.t === 'function') ? window.t(key) : key; }
function tf(key, vars) { return (typeof window !== 'undefined' && typeof window.tf === 'function') ? window.tf(key, vars) : t(key); }
function notify(...args) { return (_deps.showToast || showToast)(...args); }

function resolveDeps(override) {
  if (!override) return _deps;
  const merged = { ..._deps };
  for (const [key, value] of Object.entries(override)) {
    if (value !== undefined) merged[key] = value;
  }
  return merged;
}

function collectIsAInstanceIds(st, indices) {
  if (!st || !st.rel_options || !st.rel_options.show_is_a) return [];
  const cols = st.relation && st.relation.columns;
  if (!cols) return [];
  const iiIdx = Object.keys(cols).indexOf('_instance_id');
  if (iiIdx === -1) return [];
  const ids = new Set();
  indices.forEach((i) => {
    const row = st.relation.items[i];
    if (Array.isArray(row)) {
      const iid = row[iiIdx];
      if (iid !== null && iid !== undefined && iid !== '') ids.add(iid);
    }
  });
  return [...ids];
}

function notifyAfterMutation(st, deps) {
  if (typeof deps.notifyRelationMutated === 'function') {
    return deps.notifyRelationMutated(st);
  }
  if (typeof deps.clearDerivedCache === 'function') deps.clearDerivedCache(st);
  (deps.renderTable || renderTable)(st);
  if (isTemplateMode(st)) {
    persistTemplates(st);
  } else if (typeof deps.updateJsonOutput === 'function') {
    deps.updateJsonOutput(st);
  } else if (typeof deps.outputRelationState === 'function') {
    deps.outputRelationState(st);
  }
}

/**
 * Resolves unselected targets only within the supplied pre-pagination scope.
 * Invalid and duplicate indices are ignored so stale view indices cannot remove
 * rows outside the scope or address a different item.
 */
export function resolveUnselectedTargets(items, matchingIndices, selected) {
  const selectedSet = selected instanceof Set ? selected : new Set(selected || []);
  const scope = [...new Set(matchingIndices || [])]
    .filter(index => Number.isInteger(index) && index >= 0 && index < items.length);
  const selectedInScope = scope.filter(index => selectedSet.has(index));
  const targets = selectedInScope.length > 0
    ? scope.filter(index => !selectedSet.has(index))
    : [];
  const remove = new Set(targets);
  return {
    scope,
    selectedInScope,
    targets,
    nextItems: items.filter((_, index) => !remove.has(index)),
  };
}

function rowIdentity(st, row) {
  const id = getRowId(st, row);
  return id === null || id === undefined ? row : `id:${typeof id}:${String(id)}`;
}

function identitySequence(st, items, indices) {
  return indices.map(index => rowIdentity(st, items[index]));
}

function sameIdentitySequence(a, b) {
  return a.length === b.length && a.every((value, index) => Object.is(value, b[index]));
}

function remapSelectedRows(st, selectedRowsOrIdentities) {
  const wanted = new Set(selectedRowsOrIdentities);
  const next = new Set();
  st.relation.items.forEach((row, index) => {
    if (wanted.has(row) || wanted.has(rowIdentity(st, row))) next.add(index);
  });
  setSelectedRows(st, next);
}

function captureSelectedIdentities(st) {
  const items = st.relation.items;
  return [...getSelectedRows(st)]
    .filter(index => Number.isInteger(index) && index >= 0 && index < items.length)
    .map(index => rowIdentity(st, items[index]));
}

function buildRemoveUnselectedConfirmMessage(count, outsideCount) {
  if (outsideCount <= 0) {
    const key = count === 1
      ? 'relation.confirm.remove_unselected_only_one'
      : 'relation.confirm.remove_unselected_only_many';
    return tf(key, { count });
  }
  if (outsideCount === 1) {
    const key = count === 1
      ? 'relation.confirm.remove_unselected_scope_one_out_one'
      : 'relation.confirm.remove_unselected_scope_many_out_one';
    return tf(key, { count, outside: outsideCount });
  }
  const key = count === 1
    ? 'relation.confirm.remove_unselected_scope_one'
    : 'relation.confirm.remove_unselected_scope_many';
  return tf(key, { count, outside: outsideCount });
}

function updateCurrentPageAfterMutation(st, matchingCount) {
  const view = getCurrentView(st);
  if (view === 'cards') {
    const size = getCardsPageSize(st);
    if (size === 'all') return;
    const pages = Math.max(1, Math.ceil(matchingCount / Math.max(1, Number(size) || 1)));
    setCardsCurrentPage(st, Math.min(getCardsCurrentPage(st), pages));
    return;
  }
  const size = getPageSize(st);
  if (size === 'all') return;
  const pages = Math.max(1, Math.ceil(matchingCount / Math.max(1, Number(size) || 1)));
  setCurrentPage(st, Math.min(getCurrentPage(st), pages));
}

/**
 * Syncs the header "select all" checkbox state (checked/unchecked/indeterminate)
 * based on how many rows are currently selected.
 * @param {object} [st=state] - Relation state
 * @param {HTMLElement|null} [container=null] - Override container for element lookup
 */
export function updateHeaderCheckbox(st = state, container = null) {
  const headerCheckbox = container 
    ? container.querySelector('.select-all-checkbox')
    : el('.select-all-checkbox');
  if (!headerCheckbox) return;
  
  const scopes = resolveSelectionScopes(
    st.relation?.items || [],
    getSortedIndices(st),
    getCurrentPageIndices(st),
    getSelectedRows(st),
  );
  const selectedCount = scopes.selectedPage.length;
  
  if (selectedCount === 0) {
    headerCheckbox.checked = false;
    headerCheckbox.indeterminate = false;
  } else if (selectedCount === scopes.page.length) {
    headerCheckbox.checked = true;
    headerCheckbox.indeterminate = false;
  } else {
    headerCheckbox.checked = false;
    headerCheckbox.indeterminate = true;
  }
}

/**
 * Toggles selection of the current page. Other-page marks remain unchanged.
 * Triggers a full table re-render after toggling.
 * @param {object} [st=state] - Relation state
 */
export function toggleSelectAll(st = state) {
  const pageIndices = getCurrentPageIndices(st);
  const allSelected = pageIndices.length > 0 && pageIndices.every(i => getSelectedRows(st).has(i));
  
  if (allSelected) {
    pageIndices.forEach(i => getSelectedRows(st).delete(i));
  } else {
    pageIndices.forEach(i => getSelectedRows(st).add(i));
  }
  
  (_deps.renderTable || renderTable)(st);
}

/**
 * Inverts the current row selection (selected↔unselected).
 * Can operate on current page only or all sorted indices.
 * @param {boolean} [pageOnly=false] - If true, only inverts selection on the current page
 * @param {object} [st=state] - Relation state
 */
export function invertSelection(pageOnly = false, st = state) {
  const indices = pageOnly ? getCurrentPageIndices(st) : getSortedIndices(st);
  
  indices.forEach(i => {
    if (getSelectedRows(st).has(i)) {
      getSelectedRows(st).delete(i);
    } else {
      getSelectedRows(st).add(i);
    }
  });
  
  (_deps.renderTable || renderTable)(st);
}

/**
 * Removes all selected rows from the relation data. Logs the operation with removed IDs and records.
 * Removes in descending index order to preserve indices during splice operations, cascades IS-A
 * ancestor cleanups when enabled, refreshes indices/pagination/active view/JSON output, and offers
 * an "Undo" toast action.
 * @param {object} [st=state] - Relation state
 * @param {boolean} [skipConfirm=false] - If true, skips the confirmation dialog
 * @param {object|null} [depsOverride=null] - Optional per-call dependency overrides
 * @returns {boolean} True when rows were removed, false when cancelled or empty
 */
export function removeSelectedRows(st = state, skipConfirm = false, depsOverride = null) {
  const selectedIndices = [...getSelectedRows(st)]
    .filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < st.relation.items.length);
  if (selectedIndices.length === 0) return false;

  const codes = selectedIndices
    .map((idx) => getRowId(st, st.relation.items[idx]))
    .filter((id) => id !== null && id !== undefined)
    .map(String)
    .join(', ');
  if (!skipConfirm && !confirm(tf('relation.confirm.remove_selected_codes', {
    count: selectedIndices.length,
    codes: codes || '—',
  }))) return false;

  const deps = resolveDeps(depsOverride);
  // Get sorted indices to remove (descending for logging & IS-A collection)
  const indicesToRemove = [...selectedIndices].sort((a, b) => b - a);

  const removedCount = indicesToRemove.length;
  const removedIds = indicesToRemove.map(idx => getRowId(st, st.relation.items[idx]));
  const removedRecords = indicesToRemove.map(idx => buildRowRecord(st, st.relation.items[idx]));
  const isaInstanceIds = collectIsAInstanceIds(st, indicesToRemove);
  const removedRows = removeRowsAt(st.relation.items, indicesToRemove);

  getSelectedRows(st).clear();

  let cascadeDeleted = 0;
  const cascadeRestoreData = [];
  if (!isTemplateMode(st) && isaInstanceIds.length && typeof deps.cascadeDelete === 'function') {
    isaInstanceIds.forEach((iid) => {
      const res = deps.cascadeDelete(st, iid, st.relation.name, 'delete');
      if (res && res.deleted > 0) cascadeDeleted += res.deleted;
      if (res && Array.isArray(res.restore)) cascadeRestoreData.push(...res.restore);
    });
  }

  const allIndices = [...Array(st.relation.items.length).keys()];
  setFilteredIndices(st, allIndices);
  setSortedIndices(st, [...allIndices]);
  logOperation(st, { op: 'remove_selected', count: removedCount, ids: removedIds, records: removedRecords });
  const nextMatching = typeof deps.getMatchingIndices === 'function'
    ? deps.getMatchingIndices(st)
    : allIndices;
  updateCurrentPageAfterMutation(st, nextMatching.length);
  notifyAfterMutation(st, deps);

  const toastFn = deps.showToast || showToast;
  toastFn(tf('relation.toast.records_deleted', { count: removedCount }), 'success', 8000, {
    actionLabel: t('relation.toast.undo'),
    onAction: () => restoreRemovedRows(st, removedRows, cascadeRestoreData, depsOverride)
  });
  if (cascadeDeleted > 0) {
    toastFn(tf('relation.is_a.cascade_deleted', { count: cascadeDeleted }), 'info');
  }
  return true;
}

/**
 * Restores rows captured before a bulk deletion, re-inserting each at its
 * original index (plus any IS-A cascaded rows), then re-renders and syncs JSON.
 * Used by the "Undo" action on deletion toasts.
 * @param {object} st - Relation state
 * @param {Array<{idx:number, row:*}>} removedRows - Rows in ascending original-index order
 * @param {Array<object>} [cascadeRestoreData=[]] - Optional IS-A cascade restore payload
 * @param {object|null} [depsOverride=null] - Optional per-call dependency overrides
 */
export function restoreRemovedRows(st, removedRows, cascadeRestoreData = [], depsOverride = null) {
  const hasCascade = Array.isArray(cascadeRestoreData) && cascadeRestoreData.length > 0;
  if ((!removedRows || removedRows.length === 0) && !hasCascade) return;

  const deps = resolveDeps(depsOverride);
  if (removedRows && removedRows.length > 0) {
    restoreRowsAt(st.relation.items, removedRows);
  }
  if (hasCascade && typeof deps.cascadeRestore === 'function') {
    deps.cascadeRestore(cascadeRestoreData);
  }

  const allIndices = [...Array(st.relation.items.length).keys()];
  setFilteredIndices(st, allIndices);
  setSortedIndices(st, [...allIndices]);
  const restoredCount = removedRows ? removedRows.length : 0;
  logOperation(st, { op: 'restore_removed', count: restoredCount });
  const nextMatching = typeof deps.getMatchingIndices === 'function'
    ? deps.getMatchingIndices(st)
    : allIndices;
  updateCurrentPageAfterMutation(st, nextMatching.length);
  notifyAfterMutation(st, deps);

  const toastFn = deps.showToast || showToast;
  toastFn(tf('relation.toast.records_restored', { count: restoredCount }), 'success');
}

function cloneRowSnapshot(row) {
  if (typeof structuredClone === 'function') {
    try { return structuredClone(row); } catch (_) { /* fall through */ }
  }
  try { return JSON.parse(JSON.stringify(row)); } catch (_) { return row; }
}

function captureRemovedRowsSnapshot(st, items, targets) {
  const removed = new Set(targets);
  return [...targets]
    .sort((a, b) => a - b)
    .map(idx => {
      let before = idx - 1;
      while (before >= 0 && removed.has(before)) before--;
      let after = idx + 1;
      while (after < items.length && removed.has(after)) after++;
      return {
        idx,
        row: cloneRowSnapshot(items[idx]),
        id: getRowId(st, items[idx]),
        beforeRow: before >= 0 ? items[before] : null,
        afterRow: after < items.length ? items[after] : null,
      };
    });
}

/**
 * Removes all unselected rows, keeping only selected ones. Inverse of removeSelectedRows.
 * Logs the operation and resets pagination.
 * @param {object} [st=state] - Relation state
 */
export function removeUnselectedRows(st = state, matchingIndices = undefined, renderFn = null) {
  const initialItems = st.relation.items;
  const selected = getSelectedRows(st);
  const initialScope = matchingIndices !== undefined && matchingIndices !== null
    ? matchingIndices
    : (_deps.getMatchingIndices ? _deps.getMatchingIndices(st) : getSortedIndices(st));
  const initial = resolveUnselectedTargets(initialItems, initialScope, selected);
  if (initial.selectedInScope.length === 0 || initial.targets.length === 0) return false;

  const targetIdentities = identitySequence(st, initialItems, initial.targets);
  const scopeIdentities = identitySequence(st, initialItems, initial.scope);
  const selectedInScopeIdentities = identitySequence(st, initialItems, initial.selectedInScope);
  const outsideCount = initialItems.length - initial.scope.length;
  const count = initial.targets.length;
  const confirmText = buildRemoveUnselectedConfirmMessage(count, outsideCount);
  const confirm = _deps.showConfirmDialog || showConfirmDialog;

  confirm(confirmText, () => {
    const currentItems = st.relation.items;
    const currentScope = _deps.getMatchingIndices
      ? _deps.getMatchingIndices(st)
      : getSortedIndices(st);
    const current = resolveUnselectedTargets(currentItems, currentScope, getSelectedRows(st));
    const currentTargetIdentities = identitySequence(st, currentItems, current.targets);
    const currentScopeIdentities = identitySequence(st, currentItems, current.scope);
    const currentSelectedInScopeIdentities = identitySequence(st, currentItems, current.selectedInScope);
    if (
      !sameIdentitySequence(scopeIdentities, currentScopeIdentities) ||
      !sameIdentitySequence(selectedInScopeIdentities, currentSelectedInScopeIdentities) ||
      !sameIdentitySequence(targetIdentities, currentTargetIdentities)
    ) {
      notify(t('relation.toast.remove_unselected_scope_changed'), 'warning');
      if (current.selectedInScope.length > 0 && current.targets.length > 0) {
        removeUnselectedRows(st, currentScope, renderFn);
      }
      return;
    }
    if (current.selectedInScope.length === 0 || current.targets.length === 0) {
      return;
    }

    const removedRows = captureRemovedRowsSnapshot(st, currentItems, current.targets);
    const selectedBeforeIds = captureSelectedIdentities(st);
    const removedIds = current.targets
      .map(index => getRowId(st, currentItems[index]))
      .filter(id => id !== null && id !== undefined);
    const removedRecords = current.targets.map(index => buildRowRecord(st, currentItems[index]));
    const removedCount = current.targets.length;
    st.relation.items = current.nextItems;
    remapSelectedRows(st, selectedBeforeIds);

    logOperation(st, {
      op: 'remove_unselected',
      removed: removedCount,
      removed_ids: removedIds,
      records: removedRecords,
    });
    const nextMatching = _deps.getMatchingIndices
      ? _deps.getMatchingIndices(st)
      : getSortedIndices(st);
    updateCurrentPageAfterMutation(st, nextMatching.length);
    const render = renderFn || (() => renderTable(st));
    render();
    updateJsonOutput(st);
    notify(tf('relation.toast.records_deleted', {count: removedCount}), 'success', 8000, {
      actionLabel: t('relation.toast.undo'),
      onAction: () => restoreItemsSnapshot(st, { removedRows }, removedCount, renderFn),
    });
  });
  return true;
}

/**
 * Restores a full pre-deletion ordering of rows captured before a
 * "remove unselected" wipe, then re-renders. Used by the "Undo" toast action.
 * @param {object} st - Relation state
 * @param {Array} previousItems - The full items array as it was before deletion
 * @param {number} restoredCount - Number of rows that were removed (for the toast)
 */
export function restoreItemsSnapshot(st, snapshotOrItems, restoredCount, renderFn = null) {
  if (!snapshotOrItems) return;
  const removedRows = Array.isArray(snapshotOrItems)
    ? snapshotOrItems
      .map((row, idx) => ({ row, idx }))
      .filter(entry => !st.relation.items.includes(entry.row))
    : (snapshotOrItems.removedRows || []);
  if (removedRows.length === 0) return;

  const selectedBeforeIds = captureSelectedIdentities(st);
  const items = st.relation.items;
  const inserted = [];
  let lastBeforeAnchor = null;
  let lastBeforeInsertAt = -1;
  for (const entry of [...removedRows].sort((a, b) => a.idx - b.idx)) {
    const { row, id } = entry;
    const alreadyPresent = id !== null && id !== undefined
      ? items.some(item => Object.is(getRowId(st, item), id))
      : items.includes(row);
    if (alreadyPresent) continue;
    const afterIndex = entry.afterRow ? items.indexOf(entry.afterRow) : -1;
    const beforeIndex = entry.beforeRow ? items.indexOf(entry.beforeRow) : -1;
    let at;
    if (afterIndex >= 0) {
      at = afterIndex;
      lastBeforeAnchor = null;
      lastBeforeInsertAt = -1;
    } else if (beforeIndex >= 0) {
      at = entry.beforeRow === lastBeforeAnchor && lastBeforeInsertAt >= 0
        ? lastBeforeInsertAt + 1
        : beforeIndex + 1;
      lastBeforeAnchor = entry.beforeRow;
      lastBeforeInsertAt = at;
    } else {
      at = Math.min(entry.idx, items.length);
      lastBeforeAnchor = null;
      lastBeforeInsertAt = -1;
    }
    items.splice(at, 0, row);
    inserted.push(row);
  }
  if (inserted.length === 0) return;
  remapSelectedRows(st, selectedBeforeIds);
  logOperation(st, { op: 'restore_removed', count: inserted.length });
  const matching = _deps.getMatchingIndices
    ? _deps.getMatchingIndices(st)
    : getSortedIndices(st);
  updateCurrentPageAfterMutation(st, matching.length);
  (renderFn || (() => renderTable(st)))();
  updateJsonOutput(st);
  notify(tf('relation.toast.records_restored', {count: inserted.length}), 'success');
}
