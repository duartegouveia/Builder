/**
 * @file views/row-selection.js — Row selection and bulk-removal helpers for the Relation Builder.
 *
 * Extracted from the Relation Builder entry module. Pure/importable helpers are
 * imported directly; host-owned helpers that live in relation-builder.js
 * (DOM lookup, current-page indices, JSON output sync) are supplied via
 * setRowSelectionDeps.
 */

import { state, getSortedIndices, getSelectedRows, setCurrentPage } from '../core/state.js';
import { logOperation, buildRowRecord, getRowId } from '../core/utils.js';
import { showToast } from '../ui/dialogs.js';
import { renderTable } from './table.js';

let _deps = {};
export function setRowSelectionDeps(deps) { _deps = deps || {}; }
function el(...a) { return _deps.el(...a); }
function getCurrentPageIndices(...a) { return _deps.getCurrentPageIndices(...a); }
function updateJsonOutput(...a) { return _deps.updateJsonOutput(...a); }

function t(key) { return (typeof window.t === 'function') ? window.t(key) : key; }
function tf(key, vars) { return (typeof window.tf === 'function') ? window.tf(key, vars) : t(key); }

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
  
  const allIndices = getSortedIndices(st);
  const selectedCount = allIndices.filter(i => getSelectedRows(st).has(i)).length;
  
  if (selectedCount === 0) {
    headerCheckbox.checked = false;
    headerCheckbox.indeterminate = false;
  } else if (selectedCount === allIndices.length) {
    headerCheckbox.checked = true;
    headerCheckbox.indeterminate = false;
  } else {
    headerCheckbox.checked = false;
    headerCheckbox.indeterminate = true;
  }
}

/**
 * Toggles selection of all sorted rows. If all are selected, deselects all; otherwise selects all.
 * Triggers a full table re-render after toggling.
 * @param {object} [st=state] - Relation state
 */
export function toggleSelectAll(st = state) {
  const allIndices = getSortedIndices(st);
  const allSelected = allIndices.every(i => getSelectedRows(st).has(i));
  
  if (allSelected) {
    allIndices.forEach(i => getSelectedRows(st).delete(i));
  } else {
    allIndices.forEach(i => getSelectedRows(st).add(i));
  }
  
  renderTable(st);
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
  
  renderTable(st);
}

/**
 * Removes all selected rows from the relation data. Logs the operation with removed IDs and records.
 * Removes in descending index order to preserve indices during splice operations.
 * @param {object} [st=state] - Relation state
 * @param {boolean} [skipConfirm=false] - If true, skips the confirmation dialog
 */
export function removeSelectedRows(st = state, skipConfirm = false) {
  if (getSelectedRows(st).size === 0) return;
  
  if (!skipConfirm && !confirm(tf('relation.confirm.remove_selected', {count: getSelectedRows(st).size}))) return;
  
  // Get sorted indices to remove (descending to preserve indices)
  const indicesToRemove = [...getSelectedRows(st)].sort((a, b) => b - a);
  
  const removedCount = indicesToRemove.length;
  const removedIds = indicesToRemove.map(idx => getRowId(st, st.relation.items[idx]));
  const removedRecords = indicesToRemove.map(idx => buildRowRecord(st, st.relation.items[idx]));
  // Capture removed rows with their original index (ascending) so an "Undo"
  // can splice each one back into its original position.
  const removedRows = [...indicesToRemove]
    .sort((a, b) => a - b)
    .map(idx => ({ idx, row: st.relation.items[idx] }));
  indicesToRemove.forEach(idx => {
    st.relation.items.splice(idx, 1);
  });
  
  getSelectedRows(st).clear();
  logOperation(st, { op: 'remove_selected', count: removedCount, ids: removedIds, records: removedRecords });
  setCurrentPage(st, 1);
  renderTable(st);
  updateJsonOutput(st);
  showToast(tf('relation.toast.records_deleted', {count: removedCount}), 'success', 8000, {
    actionLabel: t('relation.toast.undo'),
    onAction: () => restoreRemovedRows(st, removedRows)
  });
}

/**
 * Restores rows captured before a bulk deletion, re-inserting each at its
 * original index, then re-renders. Used by the "Undo" action on deletion toasts.
 * @param {object} st - Relation state
 * @param {Array<{idx:number, row:*}>} removedRows - Rows in ascending original-index order
 */
export function restoreRemovedRows(st, removedRows) {
  if (!removedRows || removedRows.length === 0) return;
  removedRows.forEach(({ idx, row }) => {
    const pos = Math.min(idx, st.relation.items.length);
    st.relation.items.splice(pos, 0, row);
  });
  logOperation(st, { op: 'restore_removed', count: removedRows.length });
  renderTable(st);
  updateJsonOutput(st);
  showToast(tf('relation.toast.records_restored', {count: removedRows.length}), 'success');
}

/**
 * Removes all unselected rows, keeping only selected ones. Inverse of removeSelectedRows.
 * Logs the operation and resets pagination.
 * @param {object} [st=state] - Relation state
 */
export function removeUnselectedRows(st = state) {
  if (getSelectedRows(st).size === 0) return;
  
  const unselectedCount = getSortedIndices(st).length - getSelectedRows(st).size;
  if (!confirm(tf('relation.confirm.remove_unselected', {unselected: unselectedCount, selected: getSelectedRows(st).size}))) return;
  
  const selectedIndices = [...getSelectedRows(st)].sort((a, b) => a - b);
  const allIndices = new Set(selectedIndices);
  const removedIds = st.relation.items
    .map((row, i) => allIndices.has(i) ? null : getRowId(st, row))
    .filter(id => id !== null);
  // Snapshot the full ordering before wiping so an "Undo" can restore every row.
  const previousItems = st.relation.items.slice();
  st.relation.items = selectedIndices.map(idx => st.relation.items[idx]);
  
  getSelectedRows(st).clear();
  logOperation(st, { op: 'remove_unselected', removed: unselectedCount, removed_ids: removedIds });
  setCurrentPage(st, 1);
  renderTable(st);
  updateJsonOutput(st);
  showToast(tf('relation.toast.records_deleted', {count: unselectedCount}), 'success', 8000, {
    actionLabel: t('relation.toast.undo'),
    onAction: () => restoreItemsSnapshot(st, previousItems, unselectedCount)
  });
}

/**
 * Restores a full pre-deletion ordering of rows captured before a
 * "remove unselected" wipe, then re-renders. Used by the "Undo" toast action.
 * @param {object} st - Relation state
 * @param {Array} previousItems - The full items array as it was before deletion
 * @param {number} restoredCount - Number of rows that were removed (for the toast)
 */
export function restoreItemsSnapshot(st, previousItems, restoredCount) {
  if (!previousItems) return;
  st.relation.items = previousItems;
  logOperation(st, { op: 'restore_removed', count: restoredCount });
  setCurrentPage(st, 1);
  renderTable(st);
  updateJsonOutput(st);
  showToast(tf('relation.toast.records_restored', {count: restoredCount}), 'success');
}
