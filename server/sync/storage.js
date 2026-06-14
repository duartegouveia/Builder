/**
 * @file server/sync/storage.js — Durable store for relation sync ops.
 *
 * Mirrors the op-log shape from `client/src/data/datapot.js`. The in-memory
 * `_state` remains the authoritative working copy (so reads and `ingestBatch`
 * stay synchronous — several tests and the router rely on that contract), but
 * every mutation now write-throughs to Postgres and the state is rehydrated from
 * Postgres on server startup. The op-log therefore survives a server
 * restart/redeploy instead of being lost from memory.
 *
 * Per-relation bucket:
 *   - records: Map<id, lastKnownRecord>
 *   - ops:     append-only list of every received op (record + datapot)
 *   - acked*:  dedupe Sets/Map so retries are idempotent
 *   - lastSyncAt: ISO string | null
 *
 * Persistence (server/sync, one row per relation in `sync_relations`):
 *   - Maps are serialized to objects, Sets to arrays (jsonb can't hold them).
 *   - Server-assigned op/record id sequences are restored on startup from the
 *     max persisted id so new ids stay monotonic and never collide after a
 *     restart.
 *   - Writes are fire-and-forget (errors logged): per replit.md the client
 *     recomputes pending-sync state by diffing against its localStorage
 *     snapshot, so this op-log is a recomputable mirror, not authoritative user
 *     data — a lost write is recoverable on the next client sync.
 */

import { eq } from "drizzle-orm";
import { db } from "../db.js";
import { syncRelations } from "../../shared/schema.js";

let _state = null;

function getState() {
  if (!_state) _state = { relations: new Map() };
  return _state;
}

function newBucket() {
  return {
    records: new Map(),
    ops: [],
    ackedClientOpIds: new Set(),       // dp client op ids
    ackedClientCreateOpIds: new Map(), // clientOpId -> serverId (records)
    ackedClientUpdateOpIds: new Set(), // clientOpId for updates
    ackedClientDeleteOpIds: new Set(), // clientOpId for deletes
    lastSyncAt: null
  };
}

function getRelBucket(relName) {
  const s = getState();
  let b = s.relations.get(relName);
  if (!b) {
    b = newBucket();
    s.relations.set(relName, b);
  }
  return b;
}

let _serverOpSeq = 1;
function nextServerOpId() {
  return _serverOpSeq++;
}

let _serverRecordSeq = 1;
function nextServerRecordId() {
  return _serverRecordSeq++;
}

/* ---------------------------------------------------------------------------
 * Persistence (serialize Maps→objects / Sets→arrays for jsonb)
 * ------------------------------------------------------------------------- */

function serializeBucket(b) {
  return {
    records: Object.fromEntries(b.records),
    ops: b.ops,
    ackedClientOpIds: Array.from(b.ackedClientOpIds),
    ackedClientCreateOpIds: Object.fromEntries(b.ackedClientCreateOpIds),
    ackedClientUpdateOpIds: Array.from(b.ackedClientUpdateOpIds),
    ackedClientDeleteOpIds: Array.from(b.ackedClientDeleteOpIds),
    lastSyncAt: b.lastSyncAt || null
  };
}

function deserializeBucket(data) {
  const src = (data && typeof data === 'object') ? data : {};
  const b = newBucket();
  if (src.records && typeof src.records === 'object') {
    for (const [k, v] of Object.entries(src.records)) b.records.set(String(k), v);
  }
  b.ops = Array.isArray(src.ops) ? src.ops : [];
  for (const id of (Array.isArray(src.ackedClientOpIds) ? src.ackedClientOpIds : [])) {
    b.ackedClientOpIds.add(String(id));
  }
  if (src.ackedClientCreateOpIds && typeof src.ackedClientCreateOpIds === 'object') {
    for (const [k, v] of Object.entries(src.ackedClientCreateOpIds)) b.ackedClientCreateOpIds.set(String(k), v);
  }
  for (const id of (Array.isArray(src.ackedClientUpdateOpIds) ? src.ackedClientUpdateOpIds : [])) {
    b.ackedClientUpdateOpIds.add(String(id));
  }
  for (const id of (Array.isArray(src.ackedClientDeleteOpIds) ? src.ackedClientDeleteOpIds : [])) {
    b.ackedClientDeleteOpIds.add(String(id));
  }
  b.lastSyncAt = (typeof src.lastSyncAt === 'string') ? src.lastSyncAt : null;
  return b;
}

// All persistence runs through a single serialized promise chain so writes land
// in submission order. Without this, a later upsert (or the reset delete) could
// resolve before an earlier one and clobber newer state, since the Postgres ops
// are otherwise unordered. Work is enqueued synchronously in call order, so the
// chain executes them in that exact order.
let _writeChain = Promise.resolve();

function enqueueWrite(label, fn) {
  _writeChain = _writeChain
    .then(() => fn())
    .catch((err) => {
      console.error('[sync] persist error', label, err && err.message);
    });
  return _writeChain;
}

/** Serialized write-through upsert of one relation's bucket. */
function persistBucket(relName, bucket) {
  // Snapshot the bucket NOW (synchronously); it keeps mutating after this call.
  const data = serializeBucket(bucket);
  const now = Date.now();
  enqueueWrite('upsert ' + relName, () =>
    db
      .insert(syncRelations)
      .values({ relation: relName, data, updatedAt: now })
      .onConflictDoUpdate({
        target: syncRelations.relation,
        set: { data, updatedAt: now },
      })
  );
}

/**
 * Resolves once every queued persistence write has flushed. Useful for graceful
 * shutdown and tests; never throws (chain errors are already logged).
 * @returns {Promise<void>}
 */
export function flushSyncWrites() {
  return _writeChain.then(() => {}, () => {});
}

/**
 * Loads every persisted bucket into memory and restores the id sequences from
 * the max persisted id. Call once at server startup, before serving requests,
 * so a restart resumes with the durable op-log and non-colliding ids.
 * @returns {Promise<void>}
 */
export async function hydrateSyncStorage() {
  const rows = await db.select().from(syncRelations);
  const s = getState();
  s.relations.clear();
  let maxOp = 0;
  let maxRecord = 0;
  for (const row of rows) {
    const bucket = deserializeBucket(row.data);
    s.relations.set(row.relation, bucket);
    for (const op of bucket.ops) {
      const opId = Number(op && op.id);
      if (Number.isFinite(opId)) maxOp = Math.max(maxOp, opId);
      const serverOpId = Number(op && op.server_id);
      if (Number.isFinite(serverOpId)) maxOp = Math.max(maxOp, serverOpId);
    }
    for (const id of bucket.records.keys()) {
      const n = Number(id);
      if (Number.isFinite(n)) maxRecord = Math.max(maxRecord, n);
    }
  }
  _serverOpSeq = maxOp + 1;
  _serverRecordSeq = maxRecord + 1;
}

/**
 * Receives a batched sync payload for a relation and returns the per-op
 * acknowledgements (server id assigned, status). Pure: never throws on
 * individual op errors — errors are reported per-op. Synchronous; the resulting
 * bucket is write-through persisted to Postgres in the background.
 *
 * @param {string} relName
 * @param {{ records: { created: [], updated: [], deleted: [] }, datapot: { all: [] } }} payload
 * @returns {{ recordAcks: { created: [], updated: [], deleted: [] }, datapotAcks: [], stateSummary: object }}
 */
export function ingestBatch(relName, payload) {
  if (!relName) {
    return { error: 'relation name required' };
  }
  const bucket = getRelBucket(relName);
  const recordAcks = { created: [], updated: [], deleted: [] };
  const datapotAcks = [];
  const records = (payload && payload.records) || { created: [], updated: [], deleted: [] };
  const datapot = (payload && payload.datapot) || { all: [] };

  for (const c of records.created || []) {
    const localId = c && c.localId;
    // Dedupe by stable client op id (sessionId + localOpId) so retries
    // are idempotent across reloads/sessions where localId may collide.
    const clientOpId = c && c.clientOpId ? String(c.clientOpId) : null;
    if (clientOpId && bucket.ackedClientCreateOpIds.has(clientOpId)) {
      const serverId = bucket.ackedClientCreateOpIds.get(clientOpId);
      recordAcks.created.push({ localId, serverId, clientOpId, status: 'duplicate' });
      continue;
    }
    const serverId = (typeof localId === 'number' && localId > 0) ? localId : nextServerRecordId();
    const rec = { ...(c.record || {}), id: serverId };
    bucket.records.set(String(serverId), rec);
    if (clientOpId) bucket.ackedClientCreateOpIds.set(clientOpId, serverId);
    bucket.ops.push({
      id: nextServerOpId(),
      kind: 'record_create',
      relation: relName,
      record: rec,
      atime: new Date().toISOString()
    });
    recordAcks.created.push({ localId, serverId, clientOpId, status: 'ok' });
  }

  for (const u of records.updated || []) {
    const id = u && u.id;
    const clientOpId = u && u.clientOpId ? String(u.clientOpId) : null;
    if (clientOpId && bucket.ackedClientUpdateOpIds.has(clientOpId)) {
      recordAcks.updated.push({ id, clientOpId, status: 'duplicate' });
      continue;
    }
    if (id == null || !bucket.records.has(String(id))) {
      const rec = { ...(u && u.record), id };
      if (id != null) bucket.records.set(String(id), rec);
      bucket.ops.push({ id: nextServerOpId(), kind: 'record_update', relation: relName, record: rec, atime: new Date().toISOString() });
      if (clientOpId) bucket.ackedClientUpdateOpIds.add(clientOpId);
      recordAcks.updated.push({ id, clientOpId, status: 'ok_inserted' });
      continue;
    }
    bucket.records.set(String(id), { ...(u.record || {}), id });
    bucket.ops.push({ id: nextServerOpId(), kind: 'record_update', relation: relName, record: bucket.records.get(String(id)), atime: new Date().toISOString() });
    if (clientOpId) bucket.ackedClientUpdateOpIds.add(clientOpId);
    recordAcks.updated.push({ id, clientOpId, status: 'ok' });
  }

  for (const d of records.deleted || []) {
    const id = d && d.id;
    const clientOpId = d && d.clientOpId ? String(d.clientOpId) : null;
    if (clientOpId && bucket.ackedClientDeleteOpIds.has(clientOpId)) {
      recordAcks.deleted.push({ id, clientOpId, status: 'duplicate' });
      continue;
    }
    if (id != null) bucket.records.delete(String(id));
    bucket.ops.push({ id: nextServerOpId(), kind: 'record_delete', relation: relName, recordId: id, atime: new Date().toISOString() });
    if (clientOpId) bucket.ackedClientDeleteOpIds.add(clientOpId);
    recordAcks.deleted.push({ id, clientOpId, status: 'ok' });
  }

  for (const op of datapot.all || []) {
    const clientId = op && op.id;
    const dedupeKey = clientId == null ? null : String(clientId);
    if (dedupeKey && bucket.ackedClientOpIds.has(dedupeKey)) {
      datapotAcks.push({ clientId, status: 'duplicate' });
      continue;
    }
    const serverOpId = nextServerOpId();
    const stored = { ...op, server_id: serverOpId, kind: 'datapot_' + (op.op_type || 'unknown'), relation: relName, received_at: new Date().toISOString() };
    bucket.ops.push(stored);
    if (dedupeKey) bucket.ackedClientOpIds.add(dedupeKey);
    datapotAcks.push({ clientId, serverOpId, status: 'ok' });
  }

  bucket.lastSyncAt = new Date().toISOString();

  // Write-through to Postgres so the op-log survives a restart.
  persistBucket(relName, bucket);

  return {
    recordAcks,
    datapotAcks,
    stateSummary: {
      relation: relName,
      recordCount: bucket.records.size,
      opCount: bucket.ops.length,
      lastSyncAt: bucket.lastSyncAt
    }
  };
}

/**
 * Returns a server-side state summary for a relation (counts + last sync ts).
 */
export function getStateSummary(relName) {
  const bucket = getRelBucket(relName);
  return {
    relation: relName,
    recordCount: bucket.records.size,
    opCount: bucket.ops.length,
    lastSyncAt: bucket.lastSyncAt
  };
}

/**
 * Returns a snapshot of every relation known to the sync server.
 */
export function listRelations() {
  const s = getState();
  const out = [];
  s.relations.forEach((bucket, relName) => {
    out.push({
      relation: relName,
      recordCount: bucket.records.size,
      opCount: bucket.ops.length,
      lastSyncAt: bucket.lastSyncAt
    });
  });
  return out;
}

/**
 * Test/debug helper: wipes all sync state (in memory and, outside production,
 * the persisted rows too).
 */
export function resetSyncStorage() {
  _state = null;
  _serverOpSeq = 1;
  _serverRecordSeq = 1;
  if (process.env.NODE_ENV === 'production') return;
  // Enqueue the wipe on the same serialized chain so it can't race ahead of (or
  // behind) earlier/later write-throughs.
  enqueueWrite('reset', () => db.delete(syncRelations));
}
