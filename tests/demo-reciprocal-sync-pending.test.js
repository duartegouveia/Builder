/**
 * End-to-end test: two-way (reciprocal) demo association links must surface in
 * the Sincronizar (sync) pending-ops diff AND persist consistently on both
 * sides when synced to the server module.
 *
 * Background: `generateDemoDataForEntity` (client/src/core/demo.js) mirrors each
 * generated association link onto the target record's counterpart column —
 * mutating the live target relation instance in place (the same object held by
 * `all_entities[name]`, `relationsRegistry`, and the open relation's
 * `st.relation`). This test proves the consequence: because the target relation
 * is a registered, already-baselined relation, the mirrored link is detected by
 * `recomputeRelation` (client/src/data/sync-pending.js) as a pending UPDATE on
 * the existing target record — not just a forward CREATE on the generated row —
 * and that the resulting payload, when ingested by the server sync module
 * (server/sync/storage.js), persists the reciprocal link on the target side.
 *
 * What this locks in:
 *  - after generation the link exists on BOTH sides in memory (forward link on
 *    the generated source row, reciprocal link on the target record),
 *  - the pre-existing target record surfaces as a pending UPDATE carrying the
 *    mirrored reciprocal link (the two-way link is visible in saved/synced data,
 *    not only in memory during generation),
 *  - the server ingests the target update and acknowledges it, persisting the
 *    reciprocal link consistently (and idempotently on retry).
 *
 * Note: demo rows are assigned NEGATIVE (local/unsaved) ids — the same
 * convention as manually added rows — so the freshly generated source row is
 * surfaced by the diff as a pending CREATE (with its forward link) and is pushed
 * to the server module on sync, while the EXISTING target records still pick up
 * the mirrored reciprocal link as a pending UPDATE. Both sides are asserted here.
 */

import { createDemoDraft, prepareDemo } from '../client/src/core/demo-preview.js';
import test, { after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../server/db.js';
import { flushSyncWrites } from '../server/sync/storage.js';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

// This test drives ingestBatch/resetSyncStorage, which write through to Postgres
// via the shared neon pool. Drain queued writes and close the pool on teardown
// so the idle socket + keepalive timer don't keep this child process alive and
// hang `node --test tests/`.
after(async () => {
  try {
    await flushSyncWrites();
  } finally {
    await pool.end();
  }
});

// In-memory localStorage stub — installed before importing sync-pending, which
// reads/writes the persisted queue + baseline through localStorage at runtime.
const _lsStore = new Map();
registerGlobalsTeardown();
globalThis.localStorage = {
  getItem: (k) => (_lsStore.has(k) ? _lsStore.get(k) : null),
  setItem: (k, v) => { _lsStore.set(k, String(v)); },
  removeItem: (k) => { _lsStore.delete(k); },
  clear: () => { _lsStore.clear(); },
};

const {
  setDemoDeps,
  generateDemoDataForEntity,
} = await import('../client/src/core/demo.js');

const {
  resolveColumnKind,
  isAttObject,
  getAtt,
  isMultiType,
  getMultiBaseType,
} = await import('../client/src/core/column-introspection.js');

const {
  isAssociationAtt,
  getAssociationConfig,
  createEmptyAssociationRelation,
  configureAssociationRelation,
  getAssociationColumnIndices,
  getNextAssociationId,
} = await import('../client/src/core/associations.js');

const { relationsRegistry } = await import('../client/src/core/state.js');
const {
  recomputeRelation,
  computeAllPending,
  buildClientOpId,
  clearAllSyncState,
  applyAcks,
} = await import('../client/src/data/sync-pending.js');

const { ingestBatch, resetSyncStorage } = await import('../server/sync/storage.js');

/** Shared registry mutated per-test; demo reads it as the live `all_entities`. */
let entities = {};

setDemoDeps({
  resolveColumnKind,
  isAttObject,
  getAtt,
  isMultiType,
  getMultiBaseType,
  isAuditAtt: () => false,
  getAuditKind: () => null,
  getColumnOptions: () => ({}),
  all_entities: new Proxy({}, { get: (_t, key) => entities[key] }),
  getAssociationConfig,
  createEmptyAssociationRelation,
  configureAssociationRelation,
  getAssociationColumnIndices,
  isAssociationAtt,
  getNextAssociationId,
});
// Re-assert this file's module singletons before every test so another file's
// top-level setDemoDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setDemoDeps({
    resolveColumnKind,
    isAttObject,
    getAtt,
    isMultiType,
    getMultiBaseType,
    isAuditAtt: () => false,
    getAuditKind: () => null,
    getColumnOptions: () => ({}),
    all_entities: new Proxy({}, { get: (_t, key) => entities[key] }),
    getAssociationConfig,
    createEmptyAssociationRelation,
    configureAssociationRelation,
    getAssociationColumnIndices,
    isAssociationAtt,
    getNextAssociationId,
  });
});

function assocAtt(counterpartEntity, counterpartAtt) {
  return {
    attribute_kind: ['association'],
    association: {
      cardinality_min: 1,
      cardinality_max: 1,
      counterparts: [
        { counterpart_entity: counterpartEntity, counterpart_association_att: counterpartAtt },
      ],
    },
  };
}

/** Person source relation state (one association column → Project). */
function makePersonState(att) {
  const relation = { name: 'Person', columns: { id: 'id', projects: att }, items: [] };
  return {
    uid: 'person-uid',
    relation,
    columnNames: ['id', 'projects'],
    columnTypes: ['id', 'association'],
    columnAtts: [null, att],
  };
}

/** Project target relation state with pre-existing rows + a back-link column. */
function makeProjectState(backAtt, ids) {
  const relation = {
    name: 'Project',
    columns: { id: 'id', members: backAtt },
    items: ids.map((id) => [String(id), null]),
  };
  return {
    uid: 'project-uid',
    relation,
    columnNames: ['id', 'members'],
    columnTypes: ['id', 'association'],
    columnAtts: [null, backAtt],
  };
}

function resetWorld() {
  relationsRegistry.length = 0;
  clearAllSyncState();
  resetSyncStorage();
  entities = {};
}

test('mirrored reciprocal demo link surfaces as a pending UPDATE on the target', () => {
  resetWorld();

  const personAtt = assocAtt('Project', 'members');
  const projectBackAtt = assocAtt('Person', 'projects');

  const personState = makePersonState(personAtt);
  const projectState = makeProjectState(projectBackAtt, [1]);
  // The demo engine reads the live target via `all_entities`; it MUST be the
  // exact same instance the sync diff inspects via the registry.
  entities = { Project: projectState.relation };
  relationsRegistry.push(personState, projectState);

  // Establish baselines BEFORE generating demo data (mirrors the runtime
  // registry hook that baselines a relation as it is opened). At this point the
  // target record has no reciprocal link, so nothing is pending.
  recomputeRelation(personState);
  recomputeRelation(projectState);
  assert.equal(recomputeRelation(projectState).total, 0,
    'no pending ops before demo generation');

  // Generate one Person row linking to the existing Project #1.
  const preview = prepareDemo(personState, createDemoDraft(personState), 1, {}, {all_entities:entities, generateDemoDataForEntity});
  assert.equal(recomputeRelation(personState).total, 0);
  assert.equal(recomputeRelation(projectState).total, 0);
  assert.equal(projectState.relation.items[0][1], null);
  preview.commit();
  const rows = preview.rows;
  const personRowId = String(rows[0][0]);

  // The reciprocal link was mirrored onto the live Project #1 row in place.
  const back = projectState.relation.items[0][1];
  assert.ok(back && back.pot === 'relation', 'reciprocal cell exists on target');

  // Sync diff: the Project target now shows a pending UPDATE carrying the
  // mirrored reciprocal link — the two-way link is visible in synced data.
  const projPending = recomputeRelation(projectState);
  const updates = projPending.queue.filter((op) => op.kind === 'update');
  assert.equal(updates.length, 1, 'one pending update on the target relation');
  assert.equal(String(updates[0].recordId), '1', 'update targets Project #1');

  const updatedMembers = updates[0].record.members;
  assert.ok(updatedMembers && updatedMembers.pot === 'relation',
    'updated record carries the members association');
  const mIdx = getAssociationColumnIndices(updatedMembers);
  assert.equal(updatedMembers.items.length, 1, 'one reciprocal link in the update');
  assert.equal(updatedMembers.items[0][mIdx.entity], 'Person',
    'reciprocal link points back at Person');
  assert.equal(String(updatedMembers.items[0][mIdx.foreignKey]), personRowId,
    'reciprocal foreign key is the generated Person row id');

  // The forward link is also present on the generated source row in memory, so
  // the link is genuinely two-way after generation.
  const fwd = rows[0][1];
  assert.ok(fwd && fwd.pot === 'relation', 'generated source row carries forward link');
  const fIdx = getAssociationColumnIndices(fwd);
  assert.equal(fwd.items[0][fIdx.entity], 'Project', 'forward link points at Project');
  assert.equal(String(fwd.items[0][fIdx.foreignKey]), '1',
    'forward link targets the existing Project #1');

  // Source side: the generated Person row is a local/unsaved record (negative
  // id) and surfaces as a pending CREATE carrying its forward link.
  assert.ok(Number(personRowId) < 0, 'generated source row has a negative local id');
  const personPending = recomputeRelation(personState);
  const creates = personPending.queue.filter((op) => op.kind === 'create');
  assert.equal(creates.length, 1, 'one pending create on the source relation');
  assert.equal(String(creates[0].localId), personRowId,
    'create localId is the generated row id');
  const createFwd = creates[0].record.projects;
  assert.ok(createFwd && createFwd.pot === 'relation',
    'create payload carries the forward association');
  const cIdx = getAssociationColumnIndices(createFwd);
  assert.equal(createFwd.items[0][cIdx.entity], 'Project',
    'create forward link points at Project');
  assert.equal(String(createFwd.items[0][cIdx.foreignKey]), '1',
    'create forward link targets the existing Project #1');
});

test('syncing the source relation pushes the generated row as a CREATE', async () => {
  resetWorld();

  const personAtt = assocAtt('Project', 'members');
  const projectBackAtt = assocAtt('Person', 'projects');

  const personState = makePersonState(personAtt);
  const projectState = makeProjectState(projectBackAtt, [1]);
  entities = { Project: projectState.relation };
  relationsRegistry.push(personState, projectState);

  recomputeRelation(personState);
  recomputeRelation(projectState);

  const preview = prepareDemo(personState, createDemoDraft(personState), 1, {}, {all_entities:entities, generateDemoDataForEntity});
  assert.equal(recomputeRelation(personState).total, 0);
  assert.equal(recomputeRelation(projectState).total, 0);
  assert.equal(projectState.relation.items[0][1], null);
  preview.commit();
  const rows = preview.rows;
  const personRowId = String(rows[0][0]);

  // The source relation shows the generated row as a pending create.
  const personEntry = computeAllPending().find((e) => e.relName === 'Person' && e.total > 0);
  assert.ok(personEntry, 'source relation has pending ops after generation');

  function payloadFor(entry) {
    const records = { created: [], updated: [], deleted: [] };
    for (const op of entry.queue) {
      const clientOpId = buildClientOpId(entry.relName, op.localOpId);
      if (op.kind === 'create') records.created.push({ clientOpId, localId: op.localId, record: op.record });
      else if (op.kind === 'update') records.updated.push({ clientOpId, id: op.recordId, record: op.record });
      else if (op.kind === 'delete') records.deleted.push({ clientOpId, id: op.recordId });
    }
    return { records, datapot: { all: entry.datapotOps } };
  }

  const payload = payloadFor(personEntry);
  assert.equal(payload.records.created.length, 1, 'one create in the source payload');
  assert.equal(String(payload.records.created[0].localId), personRowId,
    'create localId is the generated row id');

  const personAck = ingestBatch('Person', payload);
  assert.equal(personAck.recordAcks.created.length, 1, 'Person create acknowledged');
  assert.equal(String(personAck.recordAcks.created[0].localId), personRowId,
    'ack echoes the generated row local id');
  assert.equal(personAck.recordAcks.created[0].status, 'ok',
    'generated row persisted as a new server record');

  // Re-ingesting the same create is idempotent (deduped by clientOpId).
  const replay = ingestBatch('Person', payload);
  assert.equal(replay.recordAcks.created[0].status, 'duplicate',
    'replayed create is deduped, not double-applied');
});

test('syncing both sides persists the reciprocal link on the server module', async () => {
  resetWorld();

  const personAtt = assocAtt('Project', 'members');
  const projectBackAtt = assocAtt('Person', 'projects');

  const personState = makePersonState(personAtt);
  const projectState = makeProjectState(projectBackAtt, [1]);
  entities = { Project: projectState.relation };
  relationsRegistry.push(personState, projectState);

  recomputeRelation(personState);
  recomputeRelation(projectState);

  // Pre-seed the server with Project #1 so the mirrored change is a true update
  // against an already-persisted record (the realistic saved-data scenario).
  ingestBatch('Project', {
    records: { created: [{ clientOpId: 'seed:project:1', localId: 1, record: { id: 1, members: null } }] },
    datapot: { all: [] },
  });

  const preview = prepareDemo(personState, createDemoDraft(personState), 1, {}, {all_entities:entities, generateDemoDataForEntity});
  assert.equal(recomputeRelation(personState).total, 0);
  assert.equal(recomputeRelation(projectState).total, 0);
  assert.equal(projectState.relation.items[0][1], null);
  preview.commit();
  const rows = preview.rows;
  const personRowId = String(rows[0][0]);

  // The target relation shows the mirrored reciprocal link as a pending update.
  const projectEntry = computeAllPending().find((e) => e.relName === 'Project' && e.total > 0);
  assert.ok(projectEntry, 'target relation has pending ops after generation');

  // Build the per-relation payload exactly as the sync panel does and ingest it.
  function payloadFor(entry) {
    const records = { created: [], updated: [], deleted: [] };
    for (const op of entry.queue) {
      const clientOpId = buildClientOpId(entry.relName, op.localOpId);
      if (op.kind === 'create') records.created.push({ clientOpId, localId: op.localId, record: op.record });
      else if (op.kind === 'update') records.updated.push({ clientOpId, id: op.recordId, record: op.record });
      else if (op.kind === 'delete') records.deleted.push({ clientOpId, id: op.recordId });
    }
    return { records, datapot: { all: entry.datapotOps } };
  }

  const payload = payloadFor(projectEntry);

  // The outgoing payload carries the reciprocal link to the generated Person row.
  const sentMembers = payload.records.updated[0].record.members;
  const mIdx = getAssociationColumnIndices(sentMembers);
  assert.equal(String(sentMembers.items[0][mIdx.foreignKey]), personRowId,
    'synced payload carries the reciprocal link to the generated row');

  const projectAck = ingestBatch('Project', payload);

  // Target side persisted: Project #1 updated with the reciprocal link against
  // the already-persisted server record.
  assert.equal(projectAck.recordAcks.updated.length, 1, 'Project update acknowledged');
  assert.equal(String(projectAck.recordAcks.updated[0].id), '1');
  assert.equal(projectAck.recordAcks.updated[0].status, 'ok',
    'update applied against the pre-seeded server record');

  // Re-ingesting the same Project update is idempotent (deduped by clientOpId),
  // proving a consistent, retry-safe persisted state on the target side.
  const replay = ingestBatch('Project', payload);
  assert.equal(replay.recordAcks.updated[0].status, 'duplicate',
    'replayed reciprocal update is deduped, not double-applied');
});

test('create ack remaps the reciprocal back-link FK so the two-way link survives saving', async () => {
  resetWorld();

  const personAtt = assocAtt('Project', 'members');
  const projectBackAtt = assocAtt('Person', 'projects');

  const personState = makePersonState(personAtt);
  const projectState = makeProjectState(projectBackAtt, [1]);
  entities = { Project: projectState.relation };
  relationsRegistry.push(personState, projectState);

  recomputeRelation(personState);
  recomputeRelation(projectState);

  // Generate one Person row linking the existing Project #1; the reciprocal
  // back-link is mirrored onto Project #1 carrying the Person row's NEGATIVE
  // local id as its foreign key.
  const preview = prepareDemo(personState, createDemoDraft(personState), 1, {}, {all_entities:entities, generateDemoDataForEntity});
  assert.equal(recomputeRelation(personState).total, 0);
  assert.equal(recomputeRelation(projectState).total, 0);
  assert.equal(projectState.relation.items[0][1], null);
  preview.commit();
  const rows = preview.rows;
  const personRowId = String(rows[0][0]);
  assert.ok(Number(personRowId) < 0, 'generated source row has a negative local id');

  const back = projectState.relation.items[0][1];
  const bIdx = getAssociationColumnIndices(back);
  assert.equal(String(back.items[0][bIdx.foreignKey]), personRowId,
    'reciprocal back-link initially points at the negative local id');

  // Sync the Person create to the server, which assigns a positive server id.
  const personPending = recomputeRelation(personState);
  const createOp = personPending.queue.find((op) => op.kind === 'create');
  const personPayload = {
    records: {
      created: [{
        clientOpId: buildClientOpId('Person', createOp.localOpId),
        localId: createOp.localId,
        record: createOp.record,
      }],
      updated: [],
      deleted: [],
    },
    datapot: { all: [] },
  };
  const personAck = ingestBatch('Person', personPayload);
  const serverId = personAck.recordAcks.created[0].serverId;
  assert.ok(serverId != null && Number(serverId) > 0, 'server assigned a positive id');
  assert.notEqual(String(serverId), personRowId, 'server id differs from local id');

  // Apply the ack: the source row id is remapped AND the reciprocal back-link
  // foreign key on Project #1 is repaired to the assigned server id.
  applyAcks('Person', personState, personAck.recordAcks, [], []);

  // Source side: the generated row now carries its server id.
  assert.equal(String(personState.relation.items[0][0]), String(serverId),
    'source row id remapped to server id');

  // Target side: the reciprocal back-link foreign key now points at the server
  // id, not the stale negative local id — the two-way link is intact.
  const repaired = projectState.relation.items[0][1];
  const rIdx = getAssociationColumnIndices(repaired);
  assert.equal(String(repaired.items[0][rIdx.foreignKey]), String(serverId),
    'reciprocal back-link FK remapped from local id to server id');
  assert.equal(String(repaired.items[0][rIdx.entity]), 'Person',
    'reciprocal back-link still points at Person');

  // The repaired back-link now surfaces as a pending UPDATE so the corrected
  // foreign key propagates to the server on the next sync.
  const projPending = recomputeRelation(projectState);
  const update = projPending.queue.find((op) => op.kind === 'update' && String(op.recordId) === '1');
  assert.ok(update, 'repaired target surfaces as a pending update');
  const sentMembers = update.record.members;
  const sIdx = getAssociationColumnIndices(sentMembers);
  assert.equal(String(sentMembers.items[0][sIdx.foreignKey]), String(serverId),
    'pending update carries the corrected (server-id) reciprocal link');

  // Syncing that update persists the consistent link on the server side.
  ingestBatch('Project', {
    records: { created: [{ clientOpId: 'seed:project:1', localId: 1, record: { id: 1, members: null } }], updated: [], deleted: [] },
    datapot: { all: [] },
  });
  const projAck = ingestBatch('Project', {
    records: {
      created: [],
      updated: [{ clientOpId: buildClientOpId('Project', update.localOpId), id: 1, record: update.record }],
      deleted: [],
    },
    datapot: { all: [] },
  });
  assert.equal(projAck.recordAcks.updated[0].status, 'ok',
    'reciprocal update applied against the server record');
});
