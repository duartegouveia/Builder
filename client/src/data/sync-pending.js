/**
 * @file sync-pending.js — Persisted client-side pending-op queue for the
 *                        Sincronizar (sync) feature.
 *
 * Tracks every record-level mutation (create / update / delete) and DataPot
 * op (set, belief, justified, accept, reject, refute, confirm) that has not
 * yet been acknowledged by the server. The queue is the source of truth for
 * "what is pending"; a per-relation `baseline` is used only to detect new
 * mutations that should be enqueued.
 *
 * Storage layout (localStorage key `relbuilder_sync_v1`):
 *   {
 *     [relName]: {
 *       baseline: {
 *         items: [...],         // last-acknowledged records (deep clone)
 *         established: true,    // false only before the first observation
 *         establishedAt: ISO
 *       },
 *       queue: [
 *         {
 *           localOpId: number,  // stable client-assigned id
 *           kind: 'create'|'update'|'delete',
 *           recordId: number|string|null, // server id (when known)
 *           localId:  number|string|null, // negative/local id for creates
 *           record:   object|null,        // payload for create/update
 *           atime:    ISO string
 *         }
 *       ],
 *       ackedDpOpIds: [number...], // DataPot op ids already synced
 *       error: string|null,
 *       updatedAt: ISO string
 *     }
 *   }
 *
 * Design notes:
 *  - The queue is **append-only** during normal operation; entries are only
 *    removed when the server acknowledges them. This satisfies the
 *    "persisted per-operation queue with stable local id/kind/payload/
 *    timestamp" requirement.
 *  - First observation of a relation establishes a baseline equal to the
 *    current items, so pre-existing untouched records are NOT falsely
 *    flagged as created on first sync.
 *  - On a successful create-ack the server returns a `serverId`; the panel
 *    calls `applyAcks()` which remaps the row's id column from the negative
 *    `localId` to the assigned `serverId`, removes the op from the queue,
 *    and advances the baseline. Created rows therefore truly disappear
 *    from the pending list after a successful sync.
 *  - DataPot ops already carry stable ids/timestamps from
 *    `client/src/data/datapot.js` (OP_TYPES); the queue model only needs
 *    to remember which ones have been acked.
 */

import { relationsRegistry } from '../core/state.js';
import { remapManualOrderIds } from '../core/manual-order.js';
import { getRowId } from '../core/utils.js';
import { getDatapotRegistry } from '../ui/datapot-panel.js';
import { getRelationLog } from './datapot.js';

const STORAGE_KEY = 'relbuilder_sync_v1';
const SESSION_KEY = 'relbuilder_sync_session_v1';

function getSessionId() {
  try {
    let sid = localStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid = 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      localStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch (e) {
    return 's_' + Math.random().toString(36).slice(2, 10);
  }
}

const SESSION_ID = getSessionId();

/** Stable, cross-session client op id used as the server dedupe key. */
export function buildClientOpId(relName, localOpId) {
  return SESSION_ID + ':' + relName + ':' + localOpId;
}

const subscribers = new Set();
let _localOpSeq = 1;
let _localIdSeq = 1;
let _notifying = false;
const _lastSummaryByRel = new Map();
// Stable identity for rows that have no id at all: assign a deterministic
// per-row marker the first time we see the row instance.
const _rowLocalIds = new WeakMap();

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    Object.values(parsed).forEach(entry => {
      if (entry && Array.isArray(entry.queue)) {
        entry.queue.forEach(op => {
          if (typeof op.localOpId === 'number' && op.localOpId >= _localOpSeq) {
            _localOpSeq = op.localOpId + 1;
          }
        });
      }
    });
    return parsed;
  } catch (e) {
    return {};
  }
}

function writeStore(store) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch (e) {}
}

function notify() {
  if (_notifying) return;
  _notifying = true;
  try {
    subscribers.forEach(fn => { try { fn(); } catch (e) {} });
  } finally {
    _notifying = false;
  }
}

function nextLocalOpId() { return _localOpSeq++; }

export function subscribePending(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

export function getRelationKey(st) {
  if (!st || !st.relation) return null;
  return st.relation.name || ('uid:' + (st.uid || ''));
}

function defaultEntry() {
  return {
    baseline: { items: [], established: false, establishedAt: null },
    queue: [],
    ackedDpOpIds: [],
    lastSyncedAt: null,
    error: null,
    updatedAt: null
  };
}

function getEntry(store, relName) {
  if (!store[relName]) store[relName] = defaultEntry();
  return store[relName];
}

function getIdColumnName(st) {
  const idColIdx = (st && Array.isArray(st.columnTypes))
    ? st.columnTypes.findIndex(t => t === 'id')
    : -1;
  if (idColIdx >= 0 && st && Array.isArray(st.columnNames) && st.columnNames[idColIdx]) {
    return st.columnNames[idColIdx];
  }
  return 'id';
}

function getRecordId(st, rec) {
  if (!rec || typeof rec !== 'object') return null;
  const idColName = getIdColumnName(st);
  if (idColName && Object.prototype.hasOwnProperty.call(rec, idColName)) {
    return rec[idColName];
  }
  return rec.id != null ? rec.id : null;
}

function rowToRecord(st, row) {
  const rec = {};
  (st.columnNames || []).forEach((name, i) => { rec[name] = row[i]; });
  return rec;
}

function deepEqual(a, b) {
  if (a === b) return true;
  try { return JSON.stringify(a) === JSON.stringify(b); } catch (e) { return false; }
}

function isLocalId(id) {
  return id == null || (typeof id === 'number' && id < 0);
}

function isValidServerId(serverId) {
  if (serverId == null) return false;
  if (typeof serverId === 'number') {
    return Number.isFinite(serverId) && serverId > 0;
  }
  if (typeof serverId === 'string') {
    const trimmed = serverId.trim();
    if (!trimmed) return false;
    const num = Number(trimmed);
    if (Number.isFinite(num) && String(num) === trimmed) {
      return num > 0;
    }
    return true;
  }
  return false;
}

function cloneValue(val) {
  if (val == null || typeof val !== 'object') return val;
  try {
    return JSON.parse(JSON.stringify(val));
  } catch (e) {
    return val;
  }
}

/**
 * Recomputes pending ops for a single relation: diffs current items against
 * the baseline and appends any newly-detected mutations to the persisted
 * queue (latest-wins for repeated edits to the same record). Returns the
 * full pending picture for this relation.
 */
export function recomputeRelation(st) {
  if (!st || !st.relation) {
    return { queue: [], datapotOps: [], total: 0, error: null };
  }
  // Virtual (editable join) relations store no own data — their edits write back
  // to the source relations, which are synced on their own. Skip diffing them so
  // they never produce spurious pending ops.
  if (st.relation._virtual) {
    return { queue: [], datapotOps: [], total: 0, error: null, virtual: true };
  }
  const relName = getRelationKey(st);
  const store = readStore();
  const entry = getEntry(store, relName);
  const items = st.relation._baseItems || st.relation.items || [];

  // First observation: install baseline = current items, so pre-existing
  // untouched data is NOT flagged as created.
  if (!entry.baseline.established) {
    entry.baseline.items = items
      .map(row => rowToRecord(st, row))
      .filter(r => !isLocalId(getRecordId(st, r)));
    entry.baseline.established = true;
    entry.baseline.establishedAt = new Date().toISOString();

    // Also baseline existing DataPot ops as already-acked, so historical
    // ops aren't surfaced as "pending" on first observation.
    const registry = getDatapotRegistry();
    const relKey = (st.uid || (st.relation && st.relation.name)) || 'default';
    const log = getRelationLog(registry, relKey);
    if (log && Array.isArray(log.ops)) {
      const acked = new Set(entry.ackedDpOpIds.map(String));
      log.ops.forEach(op => acked.add(String(op.id)));
      entry.ackedDpOpIds = Array.from(acked).map(s => {
        const n = Number(s); return Number.isFinite(n) && String(n) === s ? n : s;
      });
    }
  }

  const baseById = new Map();
  (entry.baseline.items || []).forEach(rec => {
    const recId = getRecordId(st, rec);
    if (rec && recId != null) baseById.set(String(recId), rec);
  });

  // Index queued ops by (kind+key) so we can update-in-place.
  const queueByKey = new Map();
  for (const op of entry.queue) {
    const key = op.kind + '::' + (op.recordId != null ? 'id:' + op.recordId : 'lid:' + op.localId);
    queueByKey.set(key, op);
  }

  const seenIds = new Set();
  const seenLocalIds = new Set();

  for (const row of items) {
    const id = getRowId(st, row);
    const rec = rowToRecord(st, row);

    if (isLocalId(id)) {
      // Local create — stable localId is the negative id itself, or a
      // per-row deterministic marker for rows that have no id at all
      // (assigned once via WeakMap so it survives recomputations).
      let localId = id;
      if (id == null) {
        localId = _rowLocalIds.get(row);
        if (localId == null) {
          localId = '__local_' + (_localIdSeq++);
          _rowLocalIds.set(row, localId);
        }
      }
      seenLocalIds.add(String(localId));
      const key = 'create::lid:' + localId;
      const existing = queueByKey.get(key);
      if (existing) {
        if (!deepEqual(existing.record, rec)) {
          existing.record = rec;
          existing.atime = new Date().toISOString();
        }
      } else {
        const op = {
          localOpId: nextLocalOpId(),
          kind: 'create',
          recordId: null,
          localId,
          record: rec,
          atime: new Date().toISOString()
        };
        entry.queue.push(op);
        queueByKey.set(key, op);
      }
      continue;
    }

    seenIds.add(String(id));
    const prev = baseById.get(String(id));
    if (!prev) {
      // Positive id not in baseline — could be a row freshly loaded from
      // the server. Treat as baseline rather than as a create to avoid
      // duplicating server data.
      baseById.set(String(id), rec);
      entry.baseline.items.push(rec);
      continue;
    }
    if (!deepEqual(prev, rec)) {
      const key = 'update::id:' + id;
      const existing = queueByKey.get(key);
      if (existing) {
        if (!deepEqual(existing.record, rec)) {
          existing.record = rec;
          existing.atime = new Date().toISOString();
        }
      } else {
        const op = {
          localOpId: nextLocalOpId(),
          kind: 'update',
          recordId: id,
          localId: null,
          record: rec,
          atime: new Date().toISOString()
        };
        entry.queue.push(op);
        queueByKey.set(key, op);
      }
    }
  }

  // Prune queued ops whose subject row is gone:
  //  - a queued `create` for a local row that was removed before sync
  //    must be cancelled (otherwise a deleted unsynced row would still
  //    be POSTed as a create and create a server-side ghost record).
  //  - a queued `update` for a positive-id row that no longer exists
  //    is superseded by the delete op generated below.
  entry.queue = entry.queue.filter(op => {
    if (op.kind === 'create') return seenLocalIds.has(String(op.localId));
    if (op.kind === 'update') return seenIds.has(String(op.recordId));
    return true;
  });
  queueByKey.clear();
  for (const op of entry.queue) {
    const k = op.kind + '::' + (op.recordId != null ? 'id:' + op.recordId : 'lid:' + op.localId);
    queueByKey.set(k, op);
  }

  // Detect deletions (in baseline but no longer in items).
  baseById.forEach((rec, idStr) => {
    if (seenIds.has(idStr)) return;
    const recId = getRecordId(st, rec);
    const key = 'delete::id:' + recId;
    if (queueByKey.has(key)) return;
    const op = {
      localOpId: nextLocalOpId(),
      kind: 'delete',
      recordId: recId,
      localId: null,
      record: rec,
      atime: new Date().toISOString()
    };
    entry.queue.push(op);
    queueByKey.set(key, op);
  });

  // DataPot ops not yet acked.
  const registry = getDatapotRegistry();
  const relKey = (st.uid || (st.relation && st.relation.name)) || 'default';
  const log = getRelationLog(registry, relKey);
  const acked = new Set((entry.ackedDpOpIds || []).map(String));
  const datapotOps = (log && log.ops ? log.ops : []).filter(op => !acked.has(String(op.id)));

  entry.updatedAt = new Date().toISOString();
  writeStore(store);

  const total = entry.queue.length + datapotOps.length;
  const status = total > 0 ? 'pending' : (entry.lastSyncedAt && !entry.error ? 'synced' : 'unsynced');
  const prevSummary = _lastSummaryByRel.get(relName);
  const nextSummary = `${status}|${total}|${entry.lastSyncedAt || ''}|${entry.error || ''}`;
  if (prevSummary !== nextSummary) {
    _lastSummaryByRel.set(relName, nextSummary);
    notify();
  }
  return { queue: entry.queue.slice(), datapotOps, total, error: entry.error };
}

/**
 * Returns a strict read-only sync status for a relation (by state object or name):
 *   - 'pending': confirmed pending ops exist in the local queue or DataPot log.
 *   - 'synced': server acknowledgements were received (`applyAcks`) and no pending ops or error remain.
 *   - 'unsynced': never confirmed by the server (e.g. bundled catalog or local-only IDB writes).
 */
export function getRelationSyncStatus(target) {
  const isStateObj = !!(target && typeof target === 'object' && target.relation);
  if (isStateObj && target.relation._virtual) {
    return {
      relName: getRelationKey(target),
      status: 'unsynced',
      pendingCount: 0,
      lastSyncedAt: null,
      error: null,
      virtual: true,
    };
  }
  const relName = isStateObj ? getRelationKey(target) : (typeof target === 'string' ? target : null);
  if (!relName) {
    return { relName: null, status: 'unsynced', pendingCount: 0, lastSyncedAt: null, error: null };
  }
  const store = readStore();
  const entry = store[relName] || null;
  const queueCount = entry && Array.isArray(entry.queue) ? entry.queue.length : 0;

  const st = isStateObj
    ? target
    : relationsRegistry.find(s => s && s.relation && getRelationKey(s) === relName) || null;
  let dpCount = 0;
  if (st) {
    const registry = getDatapotRegistry();
    const relKey = (st.uid || (st.relation && st.relation.name)) || 'default';
    const log = getRelationLog(registry, relKey);
    const acked = new Set(((entry && entry.ackedDpOpIds) || []).map(String));
    dpCount = (log && Array.isArray(log.ops) ? log.ops : []).filter(op => !acked.has(String(op.id))).length;
  }

  const pendingCount = queueCount + dpCount;
  const lastSyncedAt = (entry && entry.lastSyncedAt) || null;
  const error = (entry && entry.error) || null;
  const status = pendingCount > 0
    ? 'pending'
    : (lastSyncedAt && !error ? 'synced' : 'unsynced');

  return { relName, status, pendingCount, lastSyncedAt, error };
}

/**
 * Returns aggregated pending state for every currently registered relation.
 */
export function computeAllPending() {
  const out = [];
  for (const st of relationsRegistry) {
    if (!st || !st.relation) continue;
    const relName = getRelationKey(st);
    const r = recomputeRelation(st);
    out.push({ relName, st, queue: r.queue, datapotOps: r.datapotOps, total: r.total, error: r.error });
  }
  return out;
}

export function getTotalPendingCount() {
  return computeAllPending().reduce((sum, e) => sum + e.total, 0);
}

/**
 * Records a sync error for a relation without changing the queue.
 */
export function setSyncError(relName, error) {
  const store = readStore();
  const entry = getEntry(store, relName);
  entry.error = error || null;
  writeStore(store);
  notify();
}

/**
 * Remaps the foreign key of a single association/pointer cell in place when it
 * references the given entity by an old (negative) local id that now has a
 * server-assigned id. Recurses into bundle-like plain objects so nested
 * associations are repaired too. Tolerant of malformed cells (graceful no-op).
 *
 * @param {*} cell - A candidate cell value (relation-shaped or bundle object).
 * @param {string} entityName - Source entity whose back-links must be repaired.
 * @param {Map<string, *>} remapByOld - old localId (string) -> new serverId.
 * @param {WeakSet<object>} [visited]
 */
function remapAssociationCellFk(cell, entityName, remapByOld, visited = new WeakSet()) {
  if (!cell || typeof cell !== 'object') return;
  if (visited.has(cell)) return;
  visited.add(cell);
  if (cell.pot === 'relation' && cell.columns && Array.isArray(cell.items)) {
    const colNames = Object.keys(cell.columns);
    const entIdx = colNames.indexOf('entity');
    const fkIdx = colNames.indexOf('foreign_key');
    if (entIdx < 0 || fkIdx < 0) return;
    for (const item of cell.items) {
      if (!Array.isArray(item)) continue;
      if (String(item[entIdx]) !== String(entityName)) continue;
      const newId = remapByOld.get(String(item[fkIdx]));
      if (newId != null) item[fkIdx] = String(newId);
    }
    return;
  }
  if (!Array.isArray(cell)) {
    for (const value of Object.values(cell)) {
      if (value && typeof value === 'object') {
        remapAssociationCellFk(value, entityName, remapByOld, visited);
      }
    }
  }
}

/**
 * Scans every registered relation's rows (both base and visible storage) for
 * reciprocal back-links that still reference `entityName` by an old negative
 * local id and remaps those foreign keys to the assigned server id. This keeps
 * two-way (reciprocal) associations intact after the source row is saved and
 * its local id is reassigned.
 *
 * @param {string} entityName - Source entity whose rows were just acked.
 * @param {Map<string, *>} remapByOld - old localId (string) -> new serverId.
 */
function remapReciprocalForeignKeys(entityName, remapByOld) {
  for (const targetSt of relationsRegistry) {
    if (!targetSt || !targetSt.relation) continue;
    const seenRows = new Set();
    const rowLists = [targetSt.relation._baseItems, targetSt.relation.items];
    for (const list of rowLists) {
      if (!Array.isArray(list)) continue;
      for (const row of list) {
        if (!Array.isArray(row) || seenRows.has(row)) continue;
        seenRows.add(row);
        for (const cell of row) {
          remapAssociationCellFk(cell, entityName, remapByOld);
        }
      }
    }
  }
}

const ID_SELECTION_COLLECTION_KEYS = [
  'selectedRowIds',
  'selectedRecordIds',
  'selectedIds',
  'selected_row_ids',
  'selected_record_ids',
  'selected_ids',
];

const ID_SELECTION_SINGLE_KEYS = [
  'highlightedRowId',
  'selectedRowId',
  'selectedRecordId',
];

function remapIdCollection(col, remapByOld) {
  if (col instanceof Set) {
    let changed = false;
    const next = [];
    for (const value of col) {
      const key = value == null ? null : String(value);
      if (key !== null && remapByOld.has(key)) {
        changed = true;
        next.push(remapByOld.get(key));
      } else {
        next.push(value);
      }
    }
    if (changed) {
      col.clear();
      for (const value of next) col.add(value);
    }
    return;
  }
  if (Array.isArray(col)) {
    for (let i = 0; i < col.length; i++) {
      const value = col[i];
      const key = value == null ? null : String(value);
      if (key !== null && remapByOld.has(key)) {
        col[i] = remapByOld.get(key);
      }
    }
  }
}

/**
 * Remaps any record-ID-based selection collections/fields on `st` without
 * touching index-based selections such as `uiState.selectedRows` or
 * `uiState.highlightedRow`.
 *
 * @param {Object} st
 * @param {Map<string, *>} remapByOld
 */
function remapIdBasedSelections(st, remapByOld) {
  if (!st || !remapByOld || remapByOld.size === 0) return;
  const containers = [
    st,
    st.rel_options,
    st.rel_options && st.rel_options.uiState,
    st.relation && st.relation.rel_options,
    st.relation && st.relation.rel_options && st.relation.rel_options.uiState,
  ];
  const seen = new Set();
  for (const container of containers) {
    if (!container || typeof container !== 'object' || seen.has(container)) continue;
    seen.add(container);
    for (const key of ID_SELECTION_COLLECTION_KEYS) {
      if (container[key]) remapIdCollection(container[key], remapByOld);
    }
    for (const key of ID_SELECTION_SINGLE_KEYS) {
      const val = container[key];
      if (val != null && remapByOld.has(String(val))) {
        container[key] = remapByOld.get(String(val));
      }
    }
  }
}

function remapRowIdInRelation(st, idColIdx, localId, serverId) {
  if (!st || !st.relation || idColIdx < 0) return false;
  const target = String(localId);
  let remapped = false;
  const lists = [st.relation._baseItems, st.relation.items];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const row of list) {
      if (!Array.isArray(row)) continue;
      if (String(row[idColIdx]) === target) {
        row[idColIdx] = serverId;
        remapped = true;
      }
    }
  }
  return remapped;
}

function findRecordById(st, idColIdx, id) {
  if (!st || !st.relation || idColIdx < 0 || id == null) return null;
  const target = String(id);
  const lists = [st.relation._baseItems, st.relation.items];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const row of list) {
      if (!Array.isArray(row)) continue;
      if (String(row[idColIdx]) === target) {
        return rowToRecord(st, row);
      }
    }
  }
  return null;
}

function normalizeSentOps(relName, sentOps) {
  if (sentOps == null) return null;
  if (Array.isArray(sentOps)) {
    const out = { created: [], updated: [], deleted: [] };
    for (const op of sentOps) {
      if (!op || typeof op !== 'object') continue;
      const clientOpId = op.clientOpId || (op.localOpId != null ? buildClientOpId(relName, op.localOpId) : null);
      if (op.kind === 'create') {
        out.created.push({ clientOpId, localId: op.localId, record: cloneValue(op.record) });
      } else if (op.kind === 'update') {
        out.updated.push({ clientOpId, id: op.recordId != null ? op.recordId : op.id, record: cloneValue(op.record) });
      } else if (op.kind === 'delete') {
        out.deleted.push({ clientOpId, id: op.recordId != null ? op.recordId : op.id });
      }
    }
    return out;
  }
  const src = (sentOps.records && typeof sentOps.records === 'object') ? sentOps.records : sentOps;
  return {
    created: Array.isArray(src.created) ? src.created : [],
    updated: Array.isArray(src.updated) ? src.updated : [],
    deleted: Array.isArray(src.deleted) ? src.deleted : [],
  };
}

function findMatchingSentCreate(sentCreated, ack) {
  if (!Array.isArray(sentCreated)) return null;
  if (ack.clientOpId != null) {
    const targetClientOpId = String(ack.clientOpId);
    return sentCreated.find(op =>
      op && op.clientOpId != null && String(op.clientOpId) === targetClientOpId &&
      (ack.localId == null || String(op.localId) === String(ack.localId))
    ) || null;
  }
  if (ack.localId != null) {
    const targetLocalId = String(ack.localId);
    return sentCreated.find(op => op && op.localId != null && String(op.localId) === targetLocalId) || null;
  }
  return null;
}

function findMatchingQueueCreate(relName, queue, ack) {
  if (ack.clientOpId != null) {
    const targetClientOpId = String(ack.clientOpId);
    return queue.find(op =>
      op && op.kind === 'create' &&
      buildClientOpId(relName, op.localOpId) === targetClientOpId &&
      (ack.localId == null || String(op.localId) === String(ack.localId))
    ) || null;
  }
  if (ack.localId != null) {
    const targetLocalId = String(ack.localId);
    return queue.find(op => op && op.kind === 'create' && String(op.localId) === targetLocalId) || null;
  }
  return null;
}

function findMatchingSentById(sentList, ack) {
  if (!Array.isArray(sentList)) return null;
  if (ack.clientOpId != null) {
    const targetClientOpId = String(ack.clientOpId);
    return sentList.find(op =>
      op && op.clientOpId != null && String(op.clientOpId) === targetClientOpId &&
      (ack.id == null || String(op.id) === String(ack.id))
    ) || null;
  }
  if (ack.id != null) {
    const targetId = String(ack.id);
    return sentList.find(op => op && op.id != null && String(op.id) === targetId) || null;
  }
  return null;
}

function findMatchingQueueById(relName, queue, kind, ack) {
  if (ack.clientOpId != null) {
    const targetClientOpId = String(ack.clientOpId);
    return queue.find(op =>
      op && op.kind === kind &&
      buildClientOpId(relName, op.localOpId) === targetClientOpId &&
      (ack.id == null || String(op.recordId) === String(ack.id))
    ) || null;
  }
  if (ack.id != null) {
    const targetId = String(ack.id);
    return queue.find(op => op && op.kind === kind && String(op.recordId) === targetId) || null;
  }
  return null;
}

/**
 * Apply server acks: validate status & serverId, remap created localIds →
 * serverIds in both `_baseItems` and `items` (for both `ok` and `duplicate`),
 * repair reciprocal back-links, manual order, and ID-based selections, remove
 * only recognized ops from the queue, preserve errored/conflicted ops with
 * row-identifying error messages, and advance the baseline only for actually
 * confirmed records so subsequent local edits stay detected as pending.
 *
 * @param {string} relName
 * @param {Object} st
 * @param {{ created: [], updated: [], deleted: [] }} recordAcks
 * @param {Array} datapotAcks
 * @param {Array<number>} sentDpOpIds  client-side ids of dp ops we sent
 * @param {Object|Array} [sentOps]     snapshot of record ops sent in this request
 */
export function applyAcks(relName, st, recordAcks, datapotAcks, sentDpOpIds, sentOps) {
  const store = readStore();
  const entry = getEntry(store, relName);

  const idColIdx = (st && Array.isArray(st.columnTypes))
    ? st.columnTypes.findIndex(t => t === 'id')
    : -1;
  const idColName = (idColIdx >= 0 && st && Array.isArray(st.columnNames))
    ? st.columnNames[idColIdx]
    : 'id';

  const normalizedSent = normalizeSentOps(relName, sentOps);
  const hasExplicitSentOps = normalizedSent !== null;

  const errors = [];
  let acceptedCount = 0;

  // Remap created records: localId -> serverId in live state + queue cleanup.
  const ackedCreateOpIds = new Set();
  const ackedCreateLocalIds = new Set();
  // Map of old negative localId -> assigned serverId, used to repair reciprocal
  // back-links on OTHER records, manual order, and ID-based selections.
  const createIdRemap = new Map();
  const confirmedCreates = [];

  for (const a of (recordAcks && recordAcks.created) || []) {
    if (!a || typeof a !== 'object') continue;
    const sentMatch = hasExplicitSentOps ? findMatchingSentCreate(normalizedSent.created, a) : null;
    const queueMatch = findMatchingQueueCreate(relName, entry.queue, a);

    if (hasExplicitSentOps && !sentMatch) continue;
    if (!hasExplicitSentOps && a.clientOpId != null && !queueMatch) continue;

    const rowLabel = a.localId != null ? a.localId : (sentMatch && sentMatch.localId != null ? sentMatch.localId : (a.clientOpId || '?'));
    const statusOk = a.status === 'ok' || a.status === 'duplicate';
    if (!statusOk) {
      const reason = a.error || a.message || a.status || 'error';
      errors.push(`create row ${rowLabel}: ${reason}`);
      continue;
    }
    if (!isValidServerId(a.serverId)) {
      errors.push(`create row ${rowLabel}: invalid serverId (${String(a.serverId)})`);
      continue;
    }

    const effectiveLocalId =
      (sentMatch && sentMatch.localId != null) ? sentMatch.localId :
      (queueMatch && queueMatch.localId != null) ? queueMatch.localId :
      a.localId;

    const remapped = effectiveLocalId != null
      ? remapRowIdInRelation(st, idColIdx, effectiveLocalId, a.serverId)
      : false;

    if (effectiveLocalId != null && String(a.serverId) !== String(effectiveLocalId)) {
      createIdRemap.set(String(effectiveLocalId), a.serverId);
    }

    if (queueMatch) {
      ackedCreateOpIds.add(queueMatch.localOpId);
    } else if (effectiveLocalId != null && !hasExplicitSentOps && a.clientOpId == null) {
      ackedCreateLocalIds.add(String(effectiveLocalId));
    }

    // Only advance baseline & mark accepted when this ack actually settled a
    // queued op or remapped a live row — making re-application of an already
    // processed ack completely innocuous.
    if (queueMatch || remapped) {
      const sourceRec = (sentMatch && sentMatch.record)
        ? cloneValue(sentMatch.record)
        : (queueMatch && queueMatch.record)
          ? cloneValue(queueMatch.record)
          : findRecordById(st, idColIdx, a.serverId);
      if (sourceRec) {
        sourceRec[idColName] = a.serverId;
        confirmedCreates.push({ serverId: a.serverId, record: sourceRec });
      }
      acceptedCount++;
    }
  }

  // Repair two-way links, manual order, and ID-based selections for both `ok`
  // and `duplicate` create acks.
  if (createIdRemap.size > 0) {
    const entityName = (st && st.relation && st.relation.name) || relName;
    remapReciprocalForeignKeys(entityName, createIdRemap);
    remapManualOrderIds(st, createIdRemap);
    remapIdBasedSelections(st, createIdRemap);
  }

  const ackedUpdateOpIds = new Set();
  const confirmedUpdates = [];
  for (const a of (recordAcks && recordAcks.updated) || []) {
    if (!a || typeof a !== 'object') continue;
    const sentMatch = hasExplicitSentOps ? findMatchingSentById(normalizedSent.updated, a) : null;
    const queueMatch = findMatchingQueueById(relName, entry.queue, 'update', a);

    if (hasExplicitSentOps && !sentMatch) continue;
    if (!hasExplicitSentOps && a.clientOpId != null && !queueMatch) continue;

    const rowLabel = a.id != null ? a.id : (sentMatch && sentMatch.id != null ? sentMatch.id : (a.clientOpId || '?'));
    const statusOk = a.status === 'ok' || a.status === 'ok_inserted' || a.status === 'duplicate';
    if (!statusOk) {
      const reason = a.error || a.message || a.status || 'error';
      errors.push(`update row ${rowLabel}: ${reason}`);
      continue;
    }

    if (queueMatch) {
      ackedUpdateOpIds.add(queueMatch.localOpId);
      const effectiveId = a.id != null ? a.id : queueMatch.recordId;
      const sourceRec = (sentMatch && sentMatch.record)
        ? cloneValue(sentMatch.record)
        : (queueMatch.record ? cloneValue(queueMatch.record) : findRecordById(st, idColIdx, effectiveId));
      if (sourceRec && effectiveId != null) {
        sourceRec[idColName] = effectiveId;
        confirmedUpdates.push({ id: effectiveId, record: sourceRec });
      }
      acceptedCount++;
    }
  }

  const ackedDeleteOpIds = new Set();
  const confirmedDeletes = [];
  for (const a of (recordAcks && recordAcks.deleted) || []) {
    if (!a || typeof a !== 'object') continue;
    const sentMatch = hasExplicitSentOps ? findMatchingSentById(normalizedSent.deleted, a) : null;
    const queueMatch = findMatchingQueueById(relName, entry.queue, 'delete', a);

    if (hasExplicitSentOps && !sentMatch) continue;
    if (!hasExplicitSentOps && a.clientOpId != null && !queueMatch) continue;

    const rowLabel = a.id != null ? a.id : (sentMatch && sentMatch.id != null ? sentMatch.id : (a.clientOpId || '?'));
    const statusOk = a.status === 'ok' || a.status === 'duplicate';
    if (!statusOk) {
      const reason = a.error || a.message || a.status || 'error';
      errors.push(`delete row ${rowLabel}: ${reason}`);
      continue;
    }

    if (queueMatch) {
      ackedDeleteOpIds.add(queueMatch.localOpId);
      const effectiveId = a.id != null ? a.id : queueMatch.recordId;
      if (effectiveId != null) confirmedDeletes.push(String(effectiveId));
      acceptedCount++;
    }
  }

  entry.queue = entry.queue.filter(op => {
    if (op.kind === 'create') {
      if (ackedCreateOpIds.has(op.localOpId)) return false;
      if (ackedCreateLocalIds.has(String(op.localId))) return false;
      return true;
    }
    if (op.kind === 'update') {
      if (ackedUpdateOpIds.has(op.localOpId)) return false;
      return true;
    }
    if (op.kind === 'delete') {
      if (ackedDeleteOpIds.has(op.localOpId)) return false;
      return true;
    }
    return true;
  });

  // Mark DataPot ops we sent (and either got ack ok or duplicate) as acked.
  const acked = new Set((entry.ackedDpOpIds || []).map(String));
  const ackOk = new Set();
  for (const a of datapotAcks || []) {
    if (!a || typeof a !== 'object') continue;
    if ((a.status === 'ok' || a.status === 'duplicate') && a.clientId != null) {
      ackOk.add(String(a.clientId));
    } else if (a.status && a.status !== 'ok' && a.status !== 'duplicate') {
      const reason = a.error || a.message || a.status;
      errors.push(`datapot op ${a.clientId != null ? a.clientId : '?'}: ${reason}`);
    }
  }
  for (const id of sentDpOpIds || []) {
    if (ackOk.has(String(id))) acked.add(String(id));
  }
  entry.ackedDpOpIds = Array.from(acked).map(s => {
    const n = Number(s); return Number.isFinite(n) && String(n) === s ? n : s;
  });

  // Advance baseline incrementally for ONLY the records confirmed by this ack
  // batch, so any local edits made after sending the request remain detected
  // as pending changes.
  const baseById = new Map();
  for (const rec of (entry.baseline.items || [])) {
    const recId = getRecordId(st, rec);
    if (rec && recId != null && !isLocalId(recId)) {
      baseById.set(String(recId), rec);
    }
  }
  for (const c of confirmedCreates) {
    if (c.record && !isLocalId(c.serverId)) {
      baseById.set(String(c.serverId), c.record);
    }
  }
  for (const u of confirmedUpdates) {
    if (u.record && u.id != null && !isLocalId(u.id)) {
      baseById.set(String(u.id), u.record);
    }
  }
  for (const delId of confirmedDeletes) {
    baseById.delete(String(delId));
  }
  entry.baseline.items = Array.from(baseById.values());
  entry.baseline.established = true;
  entry.error = errors.length > 0 ? errors.join('; ') : null;

  const hasServerAck = acceptedCount > 0 || ackOk.size > 0;
  if (hasServerAck) {
    entry.lastSyncedAt = new Date().toISOString();
  }
  entry.updatedAt = new Date().toISOString();

  writeStore(store);
  _lastSummaryByRel.delete(relName);
  if (st && st.relation && !st.relation._virtual) {
    recomputeRelation(st);
  } else {
    notify();
  }
}

function rowToRecordExternal(st, row) { return rowToRecord(st, row); }
export { rowToRecordExternal as rowToRecord };

/**
 * Test/debug only: forget every persisted snapshot/queue for every relation.
 */
export function clearAllSyncState() {
  _lastSummaryByRel.clear();
  writeStore({});
  notify();
}
