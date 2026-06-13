/**
 * @fileoverview Group-by engine for the Relation Builder table/cards views.
 *
 * Grouping must bucket rows by the *computed* value of a column, not by the raw
 * cell stored in `relation.items`. Derived/lookup (calculated) columns store no
 * raw value (their cell is empty), so every grouping read routes through
 * `resolveDerivedCell` first — a missing resolution would silently bucket every
 * calculated row under `null`, producing blank groups and zero item counts.
 *
 * Pure logic only (no DOM): consumed by relation-builder.js, which imports these
 * back under identical names so existing call sites stay untouched.
 */

import { state, getFilteredIndices, getGroupByColumns, setGroupedData } from './state.js';
import { resolveDerivedCell } from './derived.js';

/**
 * Resolves a single cell's grouping value, transparently handling derived/lookup
 * (calculated) columns. A calculated column's raw row cell is empty, so it is
 * computed via `resolveDerivedCell`; plain columns read the raw cell.
 * @param {object} st - Relation state.
 * @param {number} rowIdx - Row index in st.relation.items.
 * @param {number} colIdx - Column index.
 * @returns {*} The resolved value (null when a derived evaluation errors).
 */
export function resolveGroupValue(st, rowIdx, colIdx) {
  const r = resolveDerivedCell(st, rowIdx, colIdx);
  if (r) return r.error ? null : r.value;
  return st.relation.items[rowIdx][colIdx];
}

/**
 * Applies group-by logic to filtered indices, producing a Map of group keys to
 * {keyValues, indices}. Clears grouped data if no group-by columns are configured.
 * @param {object} [st=state] - Relation state
 * @pattern Uses JSON.stringify for composite key generation from multi-column grouping
 */
export function applyGroupBy(st = state) {
  const groupCols = getGroupByColumns(st);
  if (groupCols.length === 0) {
    setGroupedData(st, null);
    return;
  }

  const groups = new Map();

  getFilteredIndices(st).forEach(idx => {
    const keyValues = groupCols.map(colIdx => resolveGroupValue(st, idx, colIdx));
    const key = keyValues.map(v => JSON.stringify(v)).join('|');

    if (!groups.has(key)) {
      groups.set(key, {
        keyValues: keyValues,
        indices: []
      });
    }
    groups.get(key).indices.push(idx);
  });

  setGroupedData(st, groups);
}

/**
 * Counts how many rows have a given computed value in a group-by column. Used by
 * the group-by panel to show per-value item counts (`#N`). Reads via
 * `resolveGroupValue`, so calculated columns are counted by their computed value.
 * @param {object} st - Relation state.
 * @param {number} colIdx - Column index.
 * @param {*} value - The value to count (null matches null/undefined cells).
 * @returns {number} Number of matching rows across all items.
 */
export function getGroupItemCount(st, colIdx, value) {
  if (!st.relation.items) return 0;
  let count = 0;
  for (let i = 0; i < st.relation.items.length; i++) {
    const itemValue = resolveGroupValue(st, i, colIdx);
    if (value === null) {
      if (itemValue === null || itemValue === undefined) count++;
    } else if (String(itemValue) === String(value)) {
      count++;
    }
  }
  return count;
}
