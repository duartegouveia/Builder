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
      .filter(r => !isLocalId(r.id));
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
    if (rec && rec.id != null) baseById.set(String(rec.id), rec);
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
    const key = 'delete::id:' + rec.id;
    if (queueByKey.has(key)) return;
    const op = {
      localOpId: nextLocalOpId(),
      kind: 'delete',
      recordId: rec.id,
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
 * server-assigned id. Tolerant of malformed cells (graceful no-op).
 *
 * @param {*} cell - A candidate cell value (only relation-shaped cells act).
 * @param {string} entityName - Source entity whose back-links must be repaired.
 * @param {Map<string, *>} remapByOld - old localId (string) -> new serverId.
 */
function remapAssociationCellFk(cell, entityName, remapByOld) {
  if (!cell || cell.pot !== 'relation' || !cell.columns || !Array.isArray(cell.items)) return;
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
}

/**
 * Scans every registered relation's rows for reciprocal back-links that still
 * reference `entityName` by an old negative local id and remaps those foreign
 * keys to the assigned server id. This keeps two-way (reciprocal) associations
 * intact after the source row is saved and its local id is reassigned.
 *
 * @param {string} entityName - Source entity whose rows were just acked.
 * @param {Map<string, *>} remapByOld - old localId (string) -> new serverId.
 */
function remapReciprocalForeignKeys(entityName, remapByOld) {
  for (const targetSt of relationsRegistry) {
    if (!targetSt || !targetSt.relation || !Array.isArray(targetSt.relation.items)) continue;
    for (const row of (targetSt.relation._baseItems || targetSt.relation.items)) {
      if (!Array.isArray(row)) continue;
      for (const cell of row) {
        remapAssociationCellFk(cell, entityName, remapByOld);
      }
    }
  }
}

/**
 * Apply server acks: remap created localIds → serverIds in `state.relation.items`,
 * remove acked ops from the queue, mark acked DataPot ops, and advance the
 * baseline to reflect the now-synced state.
 *
 * @param {string} relName
 * @param {Object} st
 * @param {{ created: [], updated: [], deleted: [] }} recordAcks
 * @param {Array} datapotAcks
 * @param {Array<number>} sentDpOpIds  client-side ids of dp ops we sent
 */
export function applyAcks(relName, st, recordAcks, datapotAcks, sentDpOpIds) {
  const store = readStore();
  const entry = getEntry(store, relName);

  const idColIdx = (st.columnTypes || []).findIndex(t => t === 'id');

  // Remap created records: localId -> serverId in live state + queue cleanup.
  const ackedCreateLocalIds = new Set();
  // Map of old negative localId -> assigned serverId, used to repair reciprocal
  // back-links on OTHER records that referenced the source row's old local id.
  const createIdRemap = new Map();
  for (const a of (recordAcks && recordAcks.created) || []) {
    if (!a) continue;
    // Both `ok` and `duplicate` mean "the server has accepted this create";
    // either way the queued op should be removed so retries can converge.
    ackedCreateLocalIds.add(String(a.localId));
    if (a.status !== 'duplicate' && idColIdx >= 0 && a.serverId != null && a.serverId !== a.localId) {
      for (const row of (st.relation._baseItems || st.relation.items || [])) {
        if (String(row[idColIdx]) === String(a.localId)) {
          row[idColIdx] = a.serverId;
          break;
        }
      }
    }
    if (a.serverId != null && a.localId != null && String(a.serverId) !== String(a.localId)) {
      createIdRemap.set(String(a.localId), a.serverId);
    }
  }

  // Repair two-way links: any reciprocal back-link whose foreign key still
  // points at this row's old negative localId must now point at the assigned
  // serverId, otherwise the mirrored link on the target record is broken after
  // the source row is saved. Scan every open relation (and the source itself,
  // for self-references) for association/pointer cells that reference this
  // entity by the stale local id and remap them in place.
  if (createIdRemap.size > 0) {
    const entityName = (st.relation && st.relation.name) || relName;
    remapReciprocalForeignKeys(entityName, createIdRemap);
    remapManualOrderIds(st, createIdRemap);
  }

  const ackedUpdateIds = new Set();
  for (const a of (recordAcks && recordAcks.updated) || []) {
    if (a) ackedUpdateIds.add(String(a.id));
  }
  const ackedDeleteIds = new Set();
  for (const a of (recordAcks && recordAcks.deleted) || []) {
    if (a) ackedDeleteIds.add(String(a.id));
  }

  entry.queue = entry.queue.filter(op => {
    if (op.kind === 'create' && ackedCreateLocalIds.has(String(op.localId))) return false;
    if (op.kind === 'update' && ackedUpdateIds.has(String(op.recordId))) return false;
    if (op.kind === 'delete' && ackedDeleteIds.has(String(op.recordId))) return false;
    return true;
  });

  // Mark DataPot ops we sent (and either got ack ok or duplicate) as acked.
  const acked = new Set((entry.ackedDpOpIds || []).map(String));
  const ackOk = new Set();
  for (const a of datapotAcks || []) {
    if (a && (a.status === 'ok' || a.status === 'duplicate') && a.clientId != null) {
      ackOk.add(String(a.clientId));
    }
  }
  for (const id of sentDpOpIds || []) {
    if (ackOk.has(String(id))) acked.add(String(id));
  }
  entry.ackedDpOpIds = Array.from(acked).map(s => {
    const n = Number(s); return Number.isFinite(n) && String(n) === s ? n : s;
  });

  // Advance baseline to current state (using remapped ids).
  entry.baseline.items = (st.relation._baseItems || st.relation.items || [])
    .map(row => rowToRecord(st, row))
    .filter(r => !isLocalId(r.id));
  entry.baseline.established = true;
  entry.error = null;
  const hasServerAck =
    ((recordAcks && Array.isArray(recordAcks.created) && recordAcks.created.length > 0) ||
     (recordAcks && Array.isArray(recordAcks.updated) && recordAcks.updated.length > 0) ||
     (recordAcks && Array.isArray(recordAcks.deleted) && recordAcks.deleted.length > 0) ||
     ackOk.size > 0);
  if (hasServerAck) {
    entry.lastSyncedAt = new Date().toISOString();
  }
  entry.updatedAt = new Date().toISOString();

  writeStore(store);
  _lastSummaryByRel.delete(relName);
  notify();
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
