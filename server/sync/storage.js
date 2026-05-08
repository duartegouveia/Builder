/**
 * @file server/sync/storage.js — In-memory store for relation sync ops.
 *
 * Mirrors the op-log shape from `client/src/data/datapot.js` so a future
 * Drizzle/Postgres swap is trivial. Holds per-relation buckets of:
 *   - records: Map<id, lastKnownRecord>
 *   - ops:     append-only list of every received op (record + datapot)
 *   - opIds:   Set<string> for dedupe (server assigns final ids; client
 *              local ids may collide across sessions)
 */

let _state = null;

function getState() {
  if (!_state) _state = { relations: new Map() };
  return _state;
}

function getRelBucket(relName) {
  const s = getState();
  let b = s.relations.get(relName);
  if (!b) {
    b = {
      records: new Map(),
      ops: [],
      ackedClientOpIds: new Set(),     // dp client op ids
      ackedClientCreateOpIds: new Map(), // clientOpId -> serverId (records)
      ackedClientUpdateOpIds: new Set(), // clientOpId for updates
      ackedClientDeleteOpIds: new Set(), // clientOpId for deletes
      lastSyncAt: null
    };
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

/**
 * Receives a batched sync payload for a relation and returns the per-op
 * acknowledgements (server id assigned, status). Pure: never throws on
 * individual op errors — errors are reported per-op.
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
 * Test/debug helper: wipes all sync state.
 */
export function resetSyncStorage() {
  _state = null;
  _serverOpSeq = 1;
  _serverRecordSeq = 1;
}
