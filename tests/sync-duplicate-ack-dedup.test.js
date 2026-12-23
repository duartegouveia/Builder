/**
 * End-to-end integration tests for duplicate-ack deduplication (GOV-02, OFF-04).
 *
 * Covers:
 *  1. Lost response on create (-1) -> retry with same clientOpId -> server
 *     returns `duplicate` with original serverId -> client remaps base &
 *     visible rows, manual_order, and ID-based selections (leaving index-based
 *     selections untouched), clears only that op, and 3rd sync keeps
 *     recordCount === 1.
 *  2. Partial ack (-1 confirmed while -2 stays pending) -> -2 stays negative
 *     with a single pending create and the exact same clientOpId.
 *  3. Reciprocal (inverse) relation back-link FK remapped on `duplicate` ack.
 *  4. Idempotent re-application of an already-processed ack is a no-op.
 *  5. Error, conflict, and invalid/missing serverId acks preserve queued ops
 *     and identify the affected row in `error`.
 *  6. Local edits made after sending a sync request (while in flight) are
 *     preserved and resurface as pending changes after applying the acks.
 *
 * Runs against the disposable test database and drains queued sync writes
 * (`flushSyncWrites`) before closing the pool (`pool.end`).
 */

import test, { after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../server/db.js';
import {
  ingestBatch,
  getStateSummary,
  resetSyncStorage,
  flushSyncWrites,
} from '../server/sync/storage.js';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

after(async () => {
  try {
    await flushSyncWrites();
  } finally {
    await pool.end();
  }
});

const _lsStore = new Map();
registerGlobalsTeardown();
globalThis.localStorage = {
  getItem: (k) => (_lsStore.has(k) ? _lsStore.get(k) : null),
  setItem: (k, v) => { _lsStore.set(k, String(v)); },
  removeItem: (k) => { _lsStore.delete(k); },
  clear: () => { _lsStore.clear(); },
};

const { relationsRegistry } = await import('../client/src/core/state.js');
const { getManualOrder } = await import('../client/src/core/manual-order.js');
const {
  recomputeRelation,
  buildClientOpId,
  applyAcks,
  getRelationSyncStatus,
  clearAllSyncState,
} = await import('../client/src/data/sync-pending.js');

function buildSyncPayload(relName, queue, datapotOps = []) {
  const records = { created: [], updated: [], deleted: [] };
  for (const op of queue) {
    const clientOpId = buildClientOpId(relName, op.localOpId);
    if (op.kind === 'create') {
      records.created.push({ clientOpId, localId: op.localId, record: JSON.parse(JSON.stringify(op.record)) });
    } else if (op.kind === 'update') {
      records.updated.push({ clientOpId, id: op.recordId, record: JSON.parse(JSON.stringify(op.record)) });
    } else if (op.kind === 'delete') {
      records.deleted.push({ clientOpId, id: op.recordId });
    }
  }
  return { records, datapot: { all: datapotOps } };
}

function makeSimpleRelationState(name, initialRows = [], { separateBaseAndVisible = false } = {}) {
  const baseItems = initialRows.map((r) => [...r]);
  const visibleItems = separateBaseAndVisible ? initialRows.map((r) => [...r]) : baseItems;
  const relOptions = {
    manual_order: [],
    uiState: {
      selectedRows: new Set(),
      highlightedRow: null,
    },
  };
  const relation = {
    pot: 'relation',
    name,
    columns: { id: 'id', name: 'string' },
    rel_options: relOptions,
    items: visibleItems,
    ...(separateBaseAndVisible ? { _baseItems: baseItems } : {}),
  };
  return {
    uid: 'uid_' + name,
    relation,
    columnNames: ['id', 'name'],
    columnTypes: ['id', 'string'],
    rel_options: relOptions,
  };
}

function makeAssociationCell(targetEntity, targetFk) {
  return {
    pot: 'relation',
    columns: { id: 'id', entity: 'string', foreign_key: 'string' },
    items: [['1', targetEntity, String(targetFk)]],
  };
}

beforeEach(() => {
  relationsRegistry.length = 0;
  _lsStore.clear();
  clearAllSyncState();
  resetSyncStorage();
});

test('lost response on create (-1) -> retry duplicate ack remaps base/visible rows, manual_order, ID selections and avoids server duplicates', () => {
  const st = makeSimpleRelationState('Items', [], { separateBaseAndVisible: true });
  relationsRegistry.push(st);
  recomputeRelation(st);

  // Add a new local row (-1) to both base and visible storage (distinct copies)
  st.relation._baseItems.push([-1, 'Alpha']);
  st.relation.items.push([-1, 'Alpha']);
  st.rel_options.manual_order = [-1];
  st.relation.rel_options.manual_order = [-1];
  st.rel_options.uiState.selectedRows = new Set([0]); // index-based: must NOT change
  st.rel_options.uiState.highlightedRow = 0;          // index-based: must NOT change
  st.rel_options.uiState.selectedRowIds = new Set([-1]);
  st.rel_options.selectedRecordIds = [-1];
  st.rel_options.uiState.highlightedRowId = -1;

  // 1st sync: server persists the record, but the HTTP response is LOST
  const pending1 = recomputeRelation(st);
  assert.equal(pending1.queue.length, 1);
  assert.equal(pending1.queue[0].kind, 'create');
  assert.equal(pending1.queue[0].localId, -1);

  const payload1 = buildSyncPayload('Items', pending1.queue);
  const firstClientOpId = payload1.records.created[0].clientOpId;
  const serverResp1 = ingestBatch('Items', payload1);
  assert.equal(serverResp1.recordAcks.created[0].status, 'ok');
  const assignedServerId = serverResp1.recordAcks.created[0].serverId;
  assert.ok(assignedServerId > 0);
  assert.equal(serverResp1.stateSummary.recordCount, 1);
  // Response lost -> applyAcks is NOT called.

  // Recompute before retry: row is still -1 and keeps the EXACT same clientOpId
  const pending2 = recomputeRelation(st);
  assert.equal(pending2.queue.length, 1);
  const payload2 = buildSyncPayload('Items', pending2.queue);
  assert.equal(payload2.records.created[0].clientOpId, firstClientOpId);

  // 2nd sync (retry): server deduplicates and responds `duplicate` with original serverId
  const serverResp2 = ingestBatch('Items', payload2);
  assert.equal(serverResp2.recordAcks.created[0].status, 'duplicate');
  assert.equal(serverResp2.recordAcks.created[0].serverId, assignedServerId);
  assert.equal(serverResp2.stateSummary.recordCount, 1);

  // Apply the `duplicate` ack on the client
  applyAcks('Items', st, serverResp2.recordAcks, serverResp2.datapotAcks, [], payload2.records);

  // Base AND visible rows are remapped to the positive serverId
  assert.equal(st.relation._baseItems[0][0], assignedServerId);
  assert.equal(st.relation.items[0][0], assignedServerId);

  // Manual order and ID-based selections are updated; index-based selections untouched
  assert.deepEqual(getManualOrder(st), [assignedServerId]);
  assert.deepEqual(Array.from(st.rel_options.uiState.selectedRowIds), [assignedServerId]);
  assert.deepEqual(st.rel_options.selectedRecordIds, [assignedServerId]);
  assert.equal(st.rel_options.uiState.highlightedRowId, assignedServerId);
  assert.deepEqual(Array.from(st.rel_options.uiState.selectedRows), [0]);
  assert.equal(st.rel_options.uiState.highlightedRow, 0);

  // Queue is clean and status is synced
  const pending3 = recomputeRelation(st);
  assert.equal(pending3.total, 0);
  assert.equal(pending3.queue.length, 0);
  assert.equal(getRelationSyncStatus(st).status, 'synced');

  // 3rd sync: empty batch keeps server recordCount === 1 (zero duplicates)
  const payload3 = buildSyncPayload('Items', pending3.queue);
  const serverResp3 = ingestBatch('Items', payload3);
  assert.equal(serverResp3.stateSummary.recordCount, 1);
  assert.equal(getStateSummary('Items').recordCount, 1);
});

test('partial ack confirms -1 (duplicate) while keeping -2 negative with one pending create and same clientOpId', () => {
  const st = makeSimpleRelationState('Orders', []);
  relationsRegistry.push(st);
  recomputeRelation(st);

  st.relation.items.push([-1, 'Order 1'], [-2, 'Order 2']);
  const pending1 = recomputeRelation(st);
  assert.equal(pending1.queue.length, 2);

  const payload1 = buildSyncPayload('Orders', pending1.queue);
  const op1 = payload1.records.created.find((c) => c.localId === -1);
  const op2 = payload1.records.created.find((c) => c.localId === -2);
  assert.ok(op1 && op2);

  // First attempt only reached the server for -1 (response lost)
  const firstServerResp = ingestBatch('Orders', {
    records: { created: [op1], updated: [], deleted: [] },
    datapot: { all: [] },
  });
  const serverId1 = firstServerResp.recordAcks.created[0].serverId;

  // Partial ack arrives confirming only -1 via `duplicate`, omitting -2
  const partialAck = ingestBatch('Orders', {
    records: { created: [op1], updated: [], deleted: [] },
    datapot: { all: [] },
  });
  assert.equal(partialAck.recordAcks.created[0].status, 'duplicate');

  applyAcks('Orders', st, partialAck.recordAcks, [], [], payload1.records);

  // -1 is remapped; -2 stays negative
  assert.equal(st.relation.items[0][0], serverId1);
  assert.equal(st.relation.items[1][0], -2);

  // Exactly one pending create remains for -2 with the EXACT same clientOpId
  const pendingAfter = recomputeRelation(st);
  assert.equal(pendingAfter.queue.length, 1);
  assert.equal(pendingAfter.queue[0].kind, 'create');
  assert.equal(pendingAfter.queue[0].localId, -2);
  assert.equal(buildClientOpId('Orders', pendingAfter.queue[0].localOpId), op2.clientOpId);
  assert.equal(getRelationSyncStatus(st).status, 'pending');
});

test('reciprocal relation back-link FK is remapped on duplicate create ack and produces server-id update', () => {
  const personRel = {
    pot: 'relation',
    name: 'Person',
    columns: { id: 'id', name: 'string', projects: 'association' },
    rel_options: { manual_order: [] },
    items: [],
  };
  const personState = {
    uid: 'uid_person',
    relation: personRel,
    columnNames: ['id', 'name', 'projects'],
    columnTypes: ['id', 'string', 'association'],
    rel_options: personRel.rel_options,
  };

  const projectRel = {
    pot: 'relation',
    name: 'Project',
    columns: { id: 'id', title: 'string', members: 'association' },
    rel_options: {},
    items: [[1, 'Proj A', null]],
  };
  const projectState = {
    uid: 'uid_project',
    relation: projectRel,
    columnNames: ['id', 'title', 'members'],
    columnTypes: ['id', 'string', 'association'],
    rel_options: projectRel.rel_options,
  };

  relationsRegistry.push(personState, projectState);
  recomputeRelation(personState);
  recomputeRelation(projectState);

  // Add Person -1 linked to Project 1 and mirror reciprocal back-link on Project 1
  personRel.items.push([-1, 'Alice', makeAssociationCell('Project', 1)]);
  projectRel.items[0][2] = makeAssociationCell('Person', -1);

  const personPending = recomputeRelation(personState);
  const payload = buildSyncPayload('Person', personPending.queue);

  // 1st send succeeds on server, response lost
  const resp1 = ingestBatch('Person', payload);
  const serverId = resp1.recordAcks.created[0].serverId;
  assert.equal(resp1.recordAcks.created[0].status, 'ok');

  // 2nd send returns `duplicate`
  const resp2 = ingestBatch('Person', payload);
  assert.equal(resp2.recordAcks.created[0].status, 'duplicate');
  assert.equal(resp2.recordAcks.created[0].serverId, serverId);

  // Apply duplicate ack on Person
  applyAcks('Person', personState, resp2.recordAcks, [], [], payload.records);

  // Person row remapped and synced; no duplicate on server
  assert.equal(personRel.items[0][0], serverId);
  assert.equal(recomputeRelation(personState).total, 0);
  assert.equal(getStateSummary('Person').recordCount, 1);

  // Reciprocal back-link on Project #1 is remapped from '-1' to String(serverId)
  assert.equal(projectRel.items[0][2].items[0][2], String(serverId));

  // Project surfaces a pending update carrying the remapped serverId FK
  const projPending = recomputeRelation(projectState);
  const updateOp = projPending.queue.find((op) => op.kind === 'update' && String(op.recordId) === '1');
  assert.ok(updateOp);
  assert.equal(updateOp.record.members.items[0][2], String(serverId));
});

test('re-applying an already-processed ack is idempotent and does not corrupt state or create pending ops', () => {
  const st = makeSimpleRelationState('Notes', []);
  relationsRegistry.push(st);
  recomputeRelation(st);

  st.relation.items.push([-1, 'Note 1']);
  const pending1 = recomputeRelation(st);
  const payload = buildSyncPayload('Notes', pending1.queue);

  const resp1 = ingestBatch('Notes', payload);
  const serverId = resp1.recordAcks.created[0].serverId;
  applyAcks('Notes', st, resp1.recordAcks, [], [], payload.records);

  assert.equal(st.relation.items[0][0], serverId);
  assert.equal(recomputeRelation(st).total, 0);
  assert.equal(getRelationSyncStatus(st).status, 'synced');

  // Re-apply both the original `ok` ack and a `duplicate` ack (with and without sentOps)
  const respDup = ingestBatch('Notes', payload);
  assert.equal(respDup.recordAcks.created[0].status, 'duplicate');

  applyAcks('Notes', st, resp1.recordAcks, [], [], payload.records);
  applyAcks('Notes', st, respDup.recordAcks, [], [], payload.records);
  applyAcks('Notes', st, respDup.recordAcks, [], []);

  assert.equal(st.relation.items.length, 1);
  assert.equal(st.relation.items[0][0], serverId);
  assert.equal(st.relation.items[0][1], 'Note 1');
  assert.equal(recomputeRelation(st).total, 0);
  assert.equal(getRelationSyncStatus(st).status, 'synced');
  assert.equal(getRelationSyncStatus(st).error, null);
  assert.equal(getStateSummary('Notes').recordCount, 1);
});

test('error, conflict, and invalid serverId acks keep ops queued and identify the affected row in error state', () => {
  const st = makeSimpleRelationState('Tasks', [[10, 'Existing']]);
  relationsRegistry.push(st);
  recomputeRelation(st);

  st.relation.items.push([-1, 'New Task']);
  st.relation.items[0][1] = 'Existing Edited';
  const pending1 = recomputeRelation(st);
  assert.equal(pending1.queue.length, 2);

  const payload = buildSyncPayload('Tasks', pending1.queue);
  const createOp = payload.records.created[0];
  const updateOp = payload.records.updated[0];

  // Conflict on create + error on update
  applyAcks(
    'Tasks',
    st,
    {
      created: [{ localId: -1, clientOpId: createOp.clientOpId, status: 'conflict', error: 'unique constraint' }],
      updated: [{ id: 10, clientOpId: updateOp.clientOpId, status: 'error', message: 'version mismatch' }],
      deleted: [],
    },
    [],
    [],
    payload.records
  );

  let status = getRelationSyncStatus(st);
  assert.equal(status.status, 'pending');
  assert.equal(status.pendingCount, 2);
  assert.equal(status.lastSyncedAt, null);
  assert.ok(status.error && status.error.includes('-1'), 'error identifies affected created row -1');
  assert.ok(status.error && status.error.includes('10'), 'error identifies affected updated row 10');
  assert.equal(st.relation.items[1][0], -1, 'local row id stays negative on conflict');

  // Recompute preserves the exact same clientOpId for retries
  const afterConflict = recomputeRelation(st);
  assert.equal(afterConflict.queue.length, 2);
  const retryCreate = afterConflict.queue.find((op) => op.kind === 'create');
  assert.equal(buildClientOpId('Tasks', retryCreate.localOpId), createOp.clientOpId);

  // Invalid serverId on `ok` or `duplicate` (null, -5, 0, '') must also be rejected and keep op queued
  for (const badServerId of [null, undefined, -5, 0, '']) {
    applyAcks(
      'Tasks',
      st,
      {
        created: [{ localId: -1, serverId: badServerId, clientOpId: createOp.clientOpId, status: 'duplicate' }],
        updated: [],
        deleted: [],
      },
      [],
      [],
      payload.records
    );
    status = getRelationSyncStatus(st);
    assert.equal(status.status, 'pending');
    assert.equal(st.relation.items[1][0], -1);
    assert.ok(status.error && status.error.includes('-1'), `error identifies row -1 for serverId=${String(badServerId)}`);
  }

  // Unassociated clientOpId must be ignored and never clear the queued op
  applyAcks(
    'Tasks',
    st,
    {
      created: [{ localId: -1, serverId: 999, clientOpId: 'wrong:clientOpId', status: 'ok' }],
      updated: [],
      deleted: [],
    },
    [],
    [],
    payload.records
  );
  assert.equal(st.relation.items[1][0], -1);
  assert.equal(recomputeRelation(st).queue.length, 2);
});

test('local edits made after sending a request are preserved and resurface as pending changes after applying acks', () => {
  const st = makeSimpleRelationState('Docs', [[10, 'Doc v1']]);
  relationsRegistry.push(st);
  recomputeRelation(st);

  // Create -1 ('Draft v1') and build outgoing request snapshot
  st.relation.items.push([-1, 'Draft v1']);
  const pendingBeforeSend = recomputeRelation(st);
  const sentPayload = buildSyncPayload('Docs', pendingBeforeSend.queue);

  // Server processes the request (1st response lost, 2nd returns duplicate)
  ingestBatch('Docs', sentPayload);
  const dupResp = ingestBatch('Docs', sentPayload);
  const serverId = dupResp.recordAcks.created[0].serverId;
  assert.equal(dupResp.recordAcks.created[0].status, 'duplicate');

  // WHILE THE REQUEST IS IN FLIGHT, user edits both row -1 AND existing row 10
  st.relation.items[1][1] = 'Draft v2 (edited in flight)';
  st.relation.items[0][1] = 'Doc v2 (edited in flight)';
  // Simulate background recompute running during the in-flight window
  recomputeRelation(st);

  // Apply the duplicate ack using the sent snapshot
  applyAcks('Docs', st, dupResp.recordAcks, dupResp.datapotAcks, [], sentPayload.records);

  // Local edits are preserved in live state AND row -1 is remapped to serverId
  assert.equal(st.relation.items[1][0], serverId);
  assert.equal(st.relation.items[1][1], 'Draft v2 (edited in flight)');
  assert.equal(st.relation.items[0][1], 'Doc v2 (edited in flight)');

  // Both in-flight edits resurface as pending updates against the confirmed baseline
  const pendingAfterAck = recomputeRelation(st);
  const updates = pendingAfterAck.queue.filter((op) => op.kind === 'update');
  assert.equal(updates.length, 2);

  const updNew = updates.find((op) => String(op.recordId) === String(serverId));
  const updExisting = updates.find((op) => String(op.recordId) === '10');
  assert.ok(updNew, 'in-flight edit on newly created row surfaces as pending update');
  assert.equal(updNew.record.name, 'Draft v2 (edited in flight)');
  assert.ok(updExisting, 'in-flight edit on existing row surfaces as pending update');
  assert.equal(updExisting.record.name, 'Doc v2 (edited in flight)');
  assert.equal(getRelationSyncStatus(st).status, 'pending');
});
