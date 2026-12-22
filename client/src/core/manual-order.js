/**
 * @module core/manual-order
 * @description Stable ID-based manual row ordering for the Relation Builder.
 *
 * Keeps row display position independent of record IDs and transient array
 * indices:
 *   - When the relation has a configured order column (`rel_options.order.Coluna_Order`,
 *     default `'order'`), manual order lives in that column as odd integers (1, 3, 5, …),
 *     matching drag-and-drop reordering and integrity checks.
 *   - Otherwise, manual order is stored as a stable sequence of record IDs in
 *     `rel_options.manual_order` (mirrored on `st.relation.rel_options.manual_order`),
 *     supporting positive server IDs, string IDs, and negative temporary local IDs.
 *
 * Both storage modes use deterministic tie-breaking so rows without explicit order
 * values or newly appended rows always sort reproducibly.
 */

import { getRowId } from './utils.js';

/**
 * Normalizes a record ID to a canonical string key for map/equality lookups.
 * Returns `null` when the ID is missing (`null` or `undefined`).
 * @param {*} id
 * @returns {string|null}
 */
export function rowIdKey(id) {
  if (id === null || id === undefined) return null;
  return String(id);
}

/**
 * Returns the index of the configured manual-order column, or `-1` if the
 * relation does not define that column.
 * @param {Object} st - Relation state.
 * @returns {number}
 */
export function getOrderColumnIndex(st) {
  if (!st || !Array.isArray(st.columnNames)) return -1;
  const orderCfg = (st.rel_options && st.rel_options.order) || {};
  const orderColName = orderCfg.Coluna_Order || 'order';
  return st.columnNames.indexOf(orderColName);
}

/**
 * Parses a numeric order value from a cell. Returns `null` when missing or non-numeric.
 * @param {*} val
 * @returns {number|null}
 */
function parseOrderNumber(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'object' && 'value' in val) {
    val = val.value;
  }
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

/**
 * Reads the persisted `manual_order` ID sequence from `rel_options`.
 * @param {Object} st - Relation state.
 * @returns {Array<*>} Array of IDs (never null).
 */
export function getManualOrder(st) {
  if (!st) return [];
  if (st.rel_options && Array.isArray(st.rel_options.manual_order) && st.rel_options.manual_order.length > 0) {
    return st.rel_options.manual_order;
  }
  if (st.relation && st.relation.rel_options && Array.isArray(st.relation.rel_options.manual_order)) {
    return st.relation.rel_options.manual_order;
  }
  return (st.rel_options && Array.isArray(st.rel_options.manual_order)) ? st.rel_options.manual_order : [];
}

/**
 * Persists a new `manual_order` ID sequence on both `st.rel_options` and
 * `st.relation.rel_options` so serialization/export stays in sync.
 * @param {Object} st - Relation state.
 * @param {Array<*>} ids - Ordered array of record IDs.
 */
export function setManualOrder(st, ids) {
  if (!st) return;
  const next = Array.isArray(ids) ? [...ids] : [];
  if (!st.rel_options) st.rel_options = {};
  st.rel_options.manual_order = next;
  if (st.relation) {
    if (!st.relation.rel_options) st.relation.rel_options = {};
    st.relation.rel_options.manual_order = [...next];
  }
}

/**
 * Finds the current index in `st.relation.items` of the row matching `anchorId`
 * (resolved by canonical ID, never by a stale array index). Falls back to
 * `anchorRow` object identity only when the relation has no `id` column.
 *
 * @param {Object} st - Relation state.
 * @param {*} anchorId - Record ID to locate.
 * @param {Array} [anchorRow] - Optional fallback row reference for ID-less relations.
 * @returns {number} Row index in `st.relation.items`, or `-1` if not found.
 */
export function findRowIndexById(st, anchorId, anchorRow = null) {
  const items = st && st.relation && Array.isArray(st.relation.items) ? st.relation.items : [];
  const key = rowIdKey(anchorId);
  if (key !== null) {
    for (let i = 0; i < items.length; i++) {
      const row = items[i];
      if (!row) continue;
      if (rowIdKey(getRowId(st, row)) === key) return i;
    }
    return -1;
  }
  if (anchorRow) {
    return items.indexOf(anchorRow);
  }
  return -1;
}

/**
 * Returns a comparator function `(idxA, idxB) => number` for manual ordering
 * of indices into `st.relation.items`, with deterministic tie-breaking.
 *
 * @param {Object} st - Relation state.
 * @returns {Function} Comparator accepting two item indices.
 */
export function buildManualOrderComparator(st) {
  const items = (st && st.relation && Array.isArray(st.relation.items)) ? st.relation.items : [];
  const orderColIdx = getOrderColumnIndex(st);
  const manualOrder = getManualOrder(st);
  const rankMap = new Map();
  if (Array.isArray(manualOrder) && manualOrder.length > 0) {
    for (let i = 0; i < manualOrder.length; i++) {
      const k = rowIdKey(manualOrder[i]);
      if (k !== null && !rankMap.has(k)) rankMap.set(k, i);
    }
  }

  return (a, b) => {
    const rowA = items[a];
    const rowB = items[b];
    if (!rowA && !rowB) return a - b;
    if (!rowA) return 1;
    if (!rowB) return -1;

    if (orderColIdx >= 0) {
      const numA = parseOrderNumber(rowA[orderColIdx]);
      const numB = parseOrderNumber(rowB[orderColIdx]);
      if (numA !== null && numB !== null && numA !== numB) return numA - numB;
      if (numA !== null && numB === null) return -1;
      if (numA === null && numB !== null) return 1;
    }

    if (rankMap.size > 0) {
      const rA = rankMap.has(rowIdKey(getRowId(st, rowA))) ? rankMap.get(rowIdKey(getRowId(st, rowA))) : Infinity;
      const rB = rankMap.has(rowIdKey(getRowId(st, rowB))) ? rankMap.get(rowIdKey(getRowId(st, rowB))) : Infinity;
      if (rA !== rB) return rA - rB;
    }

    return a - b;
  };
}

/**
 * Sorts an array of row indices in-place according to the relation's manual order.
 * No-op (preserves original order) when neither a configured order column nor a
 * non-empty `manual_order` sequence is present.
 *
 * @param {Object} st - Relation state.
 * @param {number[]} indices - Row indices into `st.relation.items`.
 * @returns {number[]} The sorted indices array.
 */
export function sortIndicesByManualOrder(st, indices) {
  if (!st || !Array.isArray(indices) || indices.length <= 1) return indices;
  const orderColIdx = getOrderColumnIndex(st);
  const manualOrder = getManualOrder(st);
  if (orderColIdx < 0 && (!Array.isArray(manualOrder) || manualOrder.length === 0)) {
    return indices;
  }
  const cmp = buildManualOrderComparator(st);
  indices.sort(cmp);
  return indices;
}

/**
 * Captures a snapshot of the relation's current manual order before a mutation
 * so that an undo operation can restore the exact previous order.
 *
 * @param {Object} st - Relation state.
 * @returns {Object} Opaque snapshot object consumed by `restoreManualOrderSnapshot`.
 */
export function captureManualOrderSnapshot(st) {
  const orderColIdx = getOrderColumnIndex(st);
  const items = (st && st.relation && Array.isArray(st.relation.items)) ? st.relation.items : [];
  if (orderColIdx >= 0) {
    const values = items.map((row) => ({
      row,
      idKey: rowIdKey(getRowId(st, row)),
      value: row ? row[orderColIdx] : null
    }));
    return { mode: 'column', orderColIdx, values };
  }
  return {
    mode: 'options',
    manualOrder: [...getManualOrder(st)]
  };
}

/**
 * Restores a previously captured manual-order snapshot.
 * Only restores order for rows still present; never re-adds deleted rows or
 * touches unrelated rows' non-order fields.
 *
 * @param {Object} st - Relation state.
 * @param {Object} snapshot - Snapshot returned by `captureManualOrderSnapshot`.
 */
export function restoreManualOrderSnapshot(st, snapshot) {
  if (!st || !snapshot) return;
  if (snapshot.mode === 'column') {
    const orderColIdx = getOrderColumnIndex(st);
    if (orderColIdx < 0) return;
    const byId = new Map();
    const byRef = new WeakMap();
    for (const entry of snapshot.values || []) {
      if (entry.idKey !== null) byId.set(entry.idKey, entry.value);
      if (entry.row && typeof entry.row === 'object') byRef.set(entry.row, entry.value);
    }
    const items = (st.relation && Array.isArray(st.relation.items)) ? st.relation.items : [];
    for (const row of items) {
      if (!row) continue;
      const k = rowIdKey(getRowId(st, row));
      if (k !== null && byId.has(k)) {
        row[orderColIdx] = byId.get(k);
      } else if (byRef.has(row)) {
        row[orderColIdx] = byRef.get(row);
      }
    }
    return;
  }
  if (snapshot.mode === 'options') {
    setManualOrder(st, snapshot.manualOrder || []);
  }
}

/**
 * Places a newly created row (already present in `st.relation.items` at `newRowIdx`)
 * into the relation's manual order at the requested position:
 *   - Relative to an anchor row (`anchorId` + `side: 'above' | 'below'`), OR
 *   - At an explicit extreme (`position: 'start' | 'end'`).
 *
 * Uses the configured order column when present (renumbering to odd integers
 * `1, 3, 5, …`); otherwise updates `rel_options.manual_order` by ID.
 * For ID-less relations without an order column, splices the row in `items`
 * directly relative to `anchorRow` as a safe fallback.
 *
 * @param {Object} st - Relation state.
 * @param {number} newRowIdx - Index of the newly appended row in `st.relation.items`.
 * @param {Object} placement
 * @param {*}      [placement.anchorId] - Canonical ID of the anchor row.
 * @param {Array}  [placement.anchorRow] - Fallback row ref for ID-less relations.
 * @param {'above'|'below'} [placement.side='below'] - Side relative to anchor.
 * @param {'start'|'end'|null} [placement.position=null] - Explicit fallback position.
 * @returns {{ ok: boolean, reason?: string }}
 */
export function placeRowInManualOrder(st, newRowIdx, placement = {}) {
  const items = (st && st.relation && Array.isArray(st.relation.items)) ? st.relation.items : [];
  const newRow = items[newRowIdx];
  if (!newRow) return { ok: false, reason: 'missing_new_row' };

  const { anchorId = null, anchorRow = null, side = 'below', position = null } = placement;
  const orderColIdx = getOrderColumnIndex(st);
  const existingIndices = [];
  for (let i = 0; i < items.length; i++) {
    if (i !== newRowIdx) existingIndices.push(i);
  }
  sortIndicesByManualOrder(st, existingIndices);

  let insertPos;
  if (position === 'start') {
    insertPos = 0;
  } else if (position === 'end') {
    insertPos = existingIndices.length;
  } else {
    const resolvedAnchorIdx = findRowIndexById(st, anchorId, anchorRow);
    if (resolvedAnchorIdx === -1) {
      return { ok: false, reason: 'anchor_missing' };
    }
    const anchorPosInOrder = existingIndices.indexOf(resolvedAnchorIdx);
    if (anchorPosInOrder === -1) {
      return { ok: false, reason: 'anchor_missing' };
    }
    insertPos = side === 'above' ? anchorPosInOrder : anchorPosInOrder + 1;
  }

  const orderedIndices = [...existingIndices];
  orderedIndices.splice(insertPos, 0, newRowIdx);

  if (orderColIdx >= 0) {
    for (let i = 0; i < orderedIndices.length; i++) {
      const row = items[orderedIndices[i]];
      if (row) row[orderColIdx] = (i + 1) * 2 - 1;
    }
    return { ok: true, mode: 'column' };
  }

  const newRowId = getRowId(st, newRow);
  const hasIds = newRowId !== null && newRowId !== undefined;
  if (hasIds) {
    const nextOrder = [];
    for (const idx of orderedIndices) {
      const id = getRowId(st, items[idx]);
      if (id !== null && id !== undefined) nextOrder.push(id);
    }
    setManualOrder(st, nextOrder);
    return { ok: true, mode: 'options' };
  }

  // Fallback for relations with neither an `id` column nor a configured order column:
  // reposition in `items` directly.
  const [spliced] = items.splice(newRowIdx, 1);
  const targetIdx = Math.max(0, Math.min(insertPos, items.length));
  items.splice(targetIdx, 0, spliced);
  return { ok: true, mode: 'items_fallback' };
}

/**
 * Remaps temporary local IDs to assigned server IDs inside `rel_options.manual_order`
 * (and `st.relation.rel_options.manual_order`) when sync acknowledgments arrive.
 *
 * @param {Object} st - Relation state.
 * @param {Map<string, *>} remapByOld - Map of `String(oldLocalId) -> newServerId`.
 */
export function remapManualOrderIds(st, remapByOld) {
  if (!st || !remapByOld || remapByOld.size === 0) return;
  const current = getManualOrder(st);
  if (!Array.isArray(current) || current.length === 0) return;
  let changed = false;
  const next = current.map((id) => {
    const k = rowIdKey(id);
    if (k !== null && remapByOld.has(k)) {
      changed = true;
      return remapByOld.get(k);
    }
    return id;
  });
  if (changed) {
    setManualOrder(st, next);
  }
}

/**
 * Builds a concise human-readable label for an anchor row (first non-ID scalar
 * display value, falling back to `#<id>`).
 *
 * @param {Object} st - Relation state.
 * @param {Array} row - Anchor row array.
 * @returns {string}
 */
export function describeAnchorRow(st, row) {
  if (!st || !Array.isArray(row)) return '';
  for (let i = 0; i < (st.columnTypes || []).length; i++) {
    const t = st.columnTypes[i];
    if (t === 'id' || t === 'relation' || t === 'file' || t === 'object' || t === 'bundle') continue;
    const v = row[i];
    if (v !== null && v !== undefined && v !== '') {
      if (typeof v === 'object') {
        if ('value' in v && v.value !== null && v.value !== undefined) return String(v.value);
        continue;
      }
      return String(v);
    }
  }
  const id = getRowId(st, row);
  return id !== null && id !== undefined ? '#' + String(id) : '';
}
