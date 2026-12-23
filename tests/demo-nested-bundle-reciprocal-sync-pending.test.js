import { createDemoDraft, prepareDemo } from '../client/src/core/demo-preview.js';
/**
 * End-to-end test: two-way (reciprocal) demo association links must survive when
 * the association is buried TWO levels deep — inside a sub-member (a bundle whose
 * member is itself a bundle/group that contains the association) — and still
 * surface in the Sincronizar (sync) pending-ops diff AND persist on the server.
 *
 * Background: `generateDemoDataForEntity` (client/src/core/demo.js) threads the
 * owning row identity (`myEntityName`/`myRowId`) down into `generateBundleValue`,
 * which recurses into nested bundles via `bundleMemberSubMembers` while carrying
 * that identity unchanged. So an association nested inside a sub-bundle still
 * mirrors its reciprocal link back onto each target record — exactly like a
 * top-level association column or a single-level bundle member does (via
 * `generateReferenceCellValue` → `mirrorReciprocalAssociation`). The member name
 * of the association is used for `counterpart_attribute` disambiguation.
 *
 * The companion tests cover the top-level association column
 * (tests/demo-reciprocal-sync-pending.test.js) and the single-level bundle
 * member (tests/demo-bundle-reciprocal-sync-pending.test.js). This test locks in
 * the DEEPER recursion path so it does not silently regress:
 *  - after generation the forward link exists INSIDE the nested sub-bundle on the
 *    generated source row, and the reciprocal link exists on the target record,
 *  - the pre-existing target record surfaces as a pending UPDATE carrying the
 *    mirrored reciprocal link (the two-way link is visible in saved/synced data),
 *  - the server ingests the target update and persists it consistently (and
 *    idempotently on retry).
 *
 * Note: demo rows are assigned positive ids, so the freshly generated source row
 * is treated by the diff as already-server data rather than a local create — the
 * task scope is specifically the EXISTING target record picking up the mirrored
 * reciprocal link from a deeply-nested (sub-member) association.
 */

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

/**
 * A bundle (structured) attribute whose member is ITSELF a bundle/group, and
 * that inner bundle contains the association member. This is the bundle-within-
 * bundle (sub-member) shape exercised by `generateBundleValue`'s recursion via
 * `bundleMemberSubMembers`.
 */
function nestedBundleWithAssocSubMember(outerMemberName, innerMemberName, counterpartEntity, counterpartAtt) {
  return {
    attribute_kind: ['bundle'],
    bundle: {
      members: [
        {
          name: outerMemberName,
          attribute_kind: ['bundle'],
          // Nested bundle: its own member is the association. `bundleMemberSubMembers`
          // reads `members` directly off the outer member descriptor.
          members: [
            {
              name: innerMemberName,
              attribute_kind: ['association'],
              association: {
                cardinality_min: 1,
                cardinality_max: 1,
                counterparts: [
                  { counterpart_entity: counterpartEntity, counterpart_association_att: counterpartAtt },
                ],
              },
            },
          ],
        },
      ],
    },
  };
}

/** A plain top-level association attribute (used for the Project back-link). */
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

/** Person source relation state with a bundle column holding the nested assoc. */
function makePersonState(bundleAtt) {
  const relation = { name: 'Person', columns: { id: 'id', profile: bundleAtt }, items: [] };
  return {
    uid: 'person-uid',
    relation,
    columnNames: ['id', 'profile'],
    columnTypes: ['id', 'bundle'],
    columnAtts: [null, bundleAtt],
  };
}

/** Project target relation state with pre-existing rows + a top-level back-link. */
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

test('deeply-nested (sub-member) reciprocal demo link surfaces as a pending UPDATE on the target', () => {
  resetWorld();

  // profile (bundle) → details (bundle) → liaison (association → Project.members)
  const personBundle = nestedBundleWithAssocSubMember('details', 'liaison', 'Project', 'members');
  const projectBackAtt = assocAtt('Person', 'profile');

  const personState = makePersonState(personBundle);
  const projectState = makeProjectState(projectBackAtt, [1]);
  // The demo engine reads the live target via `all_entities`; it MUST be the
  // exact same instance the sync diff inspects via the registry.
  entities = { Project: projectState.relation };
  relationsRegistry.push(personState, projectState);

  // Establish baselines BEFORE generating demo data (mirrors the runtime registry
  // hook that baselines a relation as it is opened). The target record has no
  // reciprocal link yet, so nothing is pending.
  recomputeRelation(personState);
  recomputeRelation(projectState);
  assert.equal(recomputeRelation(projectState).total, 0,
    'no pending ops before demo generation');

  // Generate one Person row whose sub-bundle member links to existing Project #1.
  const preview = prepareDemo(personState, createDemoDraft(personState), 1, {}, {all_entities:entities, generateDemoDataForEntity});
  assert.equal(recomputeRelation(personState).total, 0);
  assert.equal(recomputeRelation(projectState).total, 0);
  assert.equal(projectState.relation.items[0][1], null);
  preview.commit();
  const rows = preview.rows;
  const personRowId = String(rows[0][0]);

  // The forward link lives TWO levels deep on the generated source row, proving
  // the sub-member association was actually generated (not skipped) and that the
  // owning-row identity threaded all the way down.
  const profile = rows[0][1];
  assert.ok(profile && typeof profile === 'object', 'outer bundle cell is an object');
  const details = profile.details;
  assert.ok(details && typeof details === 'object', 'nested sub-bundle is an object');
  const fwd = details.liaison;
  assert.ok(fwd && fwd.pot === 'relation', 'sub-bundle member carries the forward link');
  const fIdx = getAssociationColumnIndices(fwd);
  assert.equal(fwd.items.length, 1, 'one forward link inside the sub-bundle member');
  assert.equal(fwd.items[0][fIdx.entity], 'Project', 'forward link points at Project');
  assert.equal(String(fwd.items[0][fIdx.foreignKey]), '1',
    'forward link targets the existing Project #1');

  // The reciprocal link was mirrored onto the live Project #1 row in place.
  const back = projectState.relation.items[0][1];
  assert.ok(back && back.pot === 'relation', 'reciprocal cell exists on target');

  // Sync diff: the Project target now shows a pending UPDATE carrying the mirrored
  // reciprocal link — the two-way link from the deep bundle path is visible in
  // synced data.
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
});

test('syncing the deeply-nested reciprocal link persists it on the server module', async () => {
  resetWorld();

  const personBundle = nestedBundleWithAssocSubMember('details', 'liaison', 'Project', 'members');
  const projectBackAtt = assocAtt('Person', 'profile');

  const personState = makePersonState(personBundle);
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
  assert.ok(projectEntry, 'target relation has pending ops after nested bundle generation');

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

  // Target side persisted: Project #1 updated with the reciprocal link against the
  // already-persisted server record.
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
