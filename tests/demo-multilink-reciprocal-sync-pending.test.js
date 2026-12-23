import { createDemoDraft, prepareDemo } from '../client/src/core/demo-preview.js';
/**
 * End-to-end test: the HIGHER-CARDINALITY (one-to-many) reciprocal demo path.
 *
 * The sibling test (tests/demo-reciprocal-sync-pending.test.js) only covers a
 * single forward link (cardinality_max: 1) → a single mirrored back-link. This
 * test locks in the multi-link case: one generated source row links to SEVERAL
 * pre-existing target records at once, and each target must INDEPENDENTLY pick up
 * its own mirrored reciprocal link.
 *
 * Background: `generateReferenceCellValue` (client/src/core/demo.js) samples
 * `count` distinct target candidates governed by the association's cardinality
 * bounds, then calls `mirrorReciprocalAssociation` once per pick — mutating each
 * live target relation row in place. Because every target relation is a
 * registered, already-baselined relation, each mirrored link is detected by
 * `recomputeRelation` (client/src/data/sync-pending.js) as a pending UPDATE on
 * that specific target record.
 *
 * What this locks in:
 *  - one generated source row carries forward links to ALL the targets,
 *  - EACH pre-existing target record surfaces as its own pending UPDATE carrying
 *    the mirrored reciprocal link back to the generated row (no target is left
 *    without its back-link),
 *  - the server sync module ingests and persists every target update
 *    consistently (and idempotently on replay).
 *
 * A regression where the multi-link path mirrors only some (e.g. the first)
 * target would leave the remaining targets without their reciprocal link while
 * looking fine for the single-link case — this test catches exactly that.
 */

import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { pool } from '../server/db.js';
import { flushSyncWrites } from '../server/sync/storage.js';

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

/**
 * A one-to-many association att: `cardinality_min === cardinality_max === n`
 * forces `pickReferenceCount` to deterministically link to ALL n candidates
 * (lo === hi === n), so the test reliably exercises the multi-link path.
 */
function multiAssocAtt(counterpartEntity, counterpartAtt, n) {
  return {
    attribute_kind: ['association'],
    association: {
      cardinality_min: n,
      cardinality_max: n,
      counterparts: [
        { counterpart_entity: counterpartEntity, counterpart_association_att: counterpartAtt },
      ],
    },
  };
}

/** Single back-link association att on the target side. */
function backAssocAtt(counterpartEntity, counterpartAtt) {
  return {
    attribute_kind: ['association'],
    association: {
      cardinality_min: 0,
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

const TARGET_IDS = [1, 2, 3];

test('one generated row links to several targets; EACH target surfaces its own reciprocal pending UPDATE', () => {
  resetWorld();

  const personAtt = multiAssocAtt('Project', 'members', TARGET_IDS.length);
  const projectBackAtt = backAssocAtt('Person', 'projects');

  const personState = makePersonState(personAtt);
  const projectState = makeProjectState(projectBackAtt, TARGET_IDS);
  // The demo engine reads the live target via `all_entities`; it MUST be the
  // exact same instance the sync diff inspects via the registry.
  entities = { Project: projectState.relation };
  relationsRegistry.push(personState, projectState);

  // Baseline BEFORE generation: no target carries a reciprocal link yet.
  recomputeRelation(personState);
  assert.equal(recomputeRelation(projectState).total, 0,
    'no pending ops before demo generation');

  // Generate ONE Person row linking to ALL existing Projects.
  const preview = prepareDemo(personState, createDemoDraft(personState), 1, {}, {all_entities:entities, generateDemoDataForEntity});
  assert.equal(recomputeRelation(personState).total, 0);
  assert.equal(recomputeRelation(projectState).total, 0);
  assert.equal(projectState.relation.items[0][1], null);
  preview.commit();
  const rows = preview.rows;
  const personRowId = String(rows[0][0]);

  // Forward side: the single generated row carries a link to EVERY target.
  const fwd = rows[0][1];
  assert.ok(fwd && fwd.pot === 'relation', 'generated source row carries forward links');
  const fIdx = getAssociationColumnIndices(fwd);
  assert.equal(fwd.items.length, TARGET_IDS.length,
    'forward cell links to every target record');
  const fwdTargets = fwd.items.map((it) => String(it[fIdx.foreignKey])).sort();
  assert.deepEqual(fwdTargets, TARGET_IDS.map(String).sort(),
    'forward links cover exactly the pre-existing target ids');
  for (const it of fwd.items) {
    assert.equal(it[fIdx.entity], 'Project', 'each forward link points at Project');
  }

  // Reciprocal side: EACH target row independently picked up its back-link.
  for (let i = 0; i < TARGET_IDS.length; i++) {
    const back = projectState.relation.items[i][1];
    assert.ok(back && back.pot === 'relation',
      `reciprocal cell exists on target #${TARGET_IDS[i]}`);
    const bIdx = getAssociationColumnIndices(back);
    assert.equal(back.items.length, 1,
      `exactly one reciprocal link on target #${TARGET_IDS[i]}`);
    assert.equal(back.items[0][bIdx.entity], 'Person',
      `reciprocal link on target #${TARGET_IDS[i]} points back at Person`);
    assert.equal(String(back.items[0][bIdx.foreignKey]), personRowId,
      `reciprocal FK on target #${TARGET_IDS[i]} is the generated Person row id`);
  }

  // Sync diff: the target relation shows ONE pending UPDATE per target record,
  // each carrying its mirrored reciprocal link.
  const projPending = recomputeRelation(projectState);
  const updates = projPending.queue.filter((op) => op.kind === 'update');
  assert.equal(updates.length, TARGET_IDS.length,
    'one pending update per target record (no target left without its back-link)');

  const updatedIds = updates.map((u) => String(u.recordId)).sort();
  assert.deepEqual(updatedIds, TARGET_IDS.map(String).sort(),
    'every pre-existing target surfaces as a pending update');

  for (const upd of updates) {
    const members = upd.record.members;
    assert.ok(members && members.pot === 'relation',
      `update for target #${upd.recordId} carries the members association`);
    const mIdx = getAssociationColumnIndices(members);
    assert.equal(members.items.length, 1,
      `one reciprocal link in the update for target #${upd.recordId}`);
    assert.equal(members.items[0][mIdx.entity], 'Person',
      `update for target #${upd.recordId} points back at Person`);
    assert.equal(String(members.items[0][mIdx.foreignKey]), personRowId,
      `update for target #${upd.recordId} carries the generated Person row id`);
  }
});

test('the server module persists every target reciprocal update consistently and idempotently', () => {
  resetWorld();

  const personAtt = multiAssocAtt('Project', 'members', TARGET_IDS.length);
  const projectBackAtt = backAssocAtt('Person', 'projects');

  const personState = makePersonState(personAtt);
  const projectState = makeProjectState(projectBackAtt, TARGET_IDS);
  entities = { Project: projectState.relation };
  relationsRegistry.push(personState, projectState);

  recomputeRelation(personState);
  recomputeRelation(projectState);

  // Pre-seed the server with every Project so the mirrored changes are true
  // updates against already-persisted records (the realistic saved scenario).
  ingestBatch('Project', {
    records: {
      created: TARGET_IDS.map((id) => ({
        clientOpId: `seed:project:${id}`, localId: id, record: { id, members: null },
      })),
      updated: [],
      deleted: [],
    },
    datapot: { all: [] },
  });

  const preview = prepareDemo(personState, createDemoDraft(personState), 1, {}, {all_entities:entities, generateDemoDataForEntity});
  assert.equal(recomputeRelation(personState).total, 0);
  assert.equal(recomputeRelation(projectState).total, 0);
  assert.equal(projectState.relation.items[0][1], null);
  preview.commit();
  const rows = preview.rows;
  const personRowId = String(rows[0][0]);

  // The target relation shows the mirrored reciprocal links as pending updates.
  const projectEntry = computeAllPending().find((e) => e.relName === 'Project' && e.total > 0);
  assert.ok(projectEntry, 'target relation has pending ops after generation');

  // Build the per-relation payload exactly as the sync panel does.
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
  assert.equal(payload.records.updated.length, TARGET_IDS.length,
    'one update per target in the outgoing payload');

  // Every outgoing update carries the reciprocal link to the generated row.
  for (const u of payload.records.updated) {
    const members = u.record.members;
    const mIdx = getAssociationColumnIndices(members);
    assert.equal(String(members.items[0][mIdx.foreignKey]), personRowId,
      `payload update for target #${u.id} carries the reciprocal link`);
  }

  const projectAck = ingestBatch('Project', payload);

  // Target side persisted: every Project updated with its reciprocal link.
  assert.equal(projectAck.recordAcks.updated.length, TARGET_IDS.length,
    'all target updates acknowledged');
  const ackedIds = projectAck.recordAcks.updated.map((a) => String(a.id)).sort();
  assert.deepEqual(ackedIds, TARGET_IDS.map(String).sort(),
    'every target id acknowledged');
  for (const a of projectAck.recordAcks.updated) {
    assert.equal(a.status, 'ok',
      `update for target #${a.id} applied against the pre-seeded server record`);
  }

  // Re-ingesting the same updates is idempotent (deduped by clientOpId), proving
  // a consistent, retry-safe persisted state across all targets.
  const replay = ingestBatch('Project', payload);
  assert.equal(replay.recordAcks.updated.length, TARGET_IDS.length,
    'replay acknowledges every target update');
  for (const a of replay.recordAcks.updated) {
    assert.equal(a.status, 'duplicate',
      `replayed update for target #${a.id} is deduped, not double-applied`);
  }
});
