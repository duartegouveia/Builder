/**
 * Unit tests for the reciprocal (two-way) association linking added to the demo
 * data generator in client/src/core/demo.js.
 *
 * When `generateDemoDataForEntity` creates an association link from a freshly
 * generated row to an existing target record, it now mirrors the reciprocal link
 * back into the target record's counterpart association column — replicating the
 * bidirectional sync that normal editing performs via `addAssociationBidirectional`.
 *
 * These tests lock in:
 * - the reciprocal item appears on the target record pointing back to the
 *   generated row (entity name + foreign key),
 * - `counterpart_attribute` disambiguation is honored when the target column has
 *   that disambiguation column,
 * - duplicate reciprocal links are not created,
 * - generation falls back gracefully (no throw, no reciprocal) when the
 *   counterpart attribute can't be resolved.
 *
 * The real association + introspection helpers are wired via `setDemoDeps` so the
 * test exercises the same dependency path the Relation Builder uses at runtime.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  setDemoDeps,
  generateDemoDataForEntity,
  getColumnGenerationInfo
} from '../client/src/core/demo.js';

import {
  resolveColumnKind,
  isAttObject,
  getAtt,
  isMultiType,
  getMultiBaseType
} from '../client/src/core/column-introspection.js';

import {
  isAssociationAtt,
  getAssociationConfig,
  createEmptyAssociationRelation,
  configureAssociationRelation,
  getAssociationColumnIndices,
  getNextAssociationId
} from '../client/src/core/associations.js';

/** Shared registry mutated per-test; demo reads it as the live `all_entities`. */
let registry = {};

setDemoDeps({
  resolveColumnKind,
  isAttObject,
  getAtt,
  isMultiType,
  getMultiBaseType,
  isAuditAtt: () => false,
  getAuditKind: () => null,
  getColumnOptions: () => ({}),
  all_entities: new Proxy({}, { get: (_t, key) => registry[key] }),
  getAssociationConfig,
  createEmptyAssociationRelation,
  configureAssociationRelation,
  getAssociationColumnIndices,
  isAssociationAtt,
  getNextAssociationId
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
    all_entities: new Proxy({}, { get: (_t, key) => registry[key] }),
    getAssociationConfig,
    createEmptyAssociationRelation,
    configureAssociationRelation,
    getAssociationColumnIndices,
    isAssociationAtt,
    getNextAssociationId
  });
});

/** Builds an association attribute pointing at a single counterpart. */
function assocAtt(counterpartEntity, counterpartAtt) {
  return {
    attribute_kind: ['association'],
    association: {
      cardinality_min: 1,
      cardinality_max: 1,
      counterparts: [
        { counterpart_entity: counterpartEntity, counterpart_association_att: counterpartAtt }
      ]
    }
  };
}

/**
 * Builds a multi-link association attribute with explicit cardinality bounds.
 * `cardMax === null` means unbounded (the demo generator caps the draw itself).
 */
function multiAssocAtt(counterpartEntity, counterpartAtt, cardMin, cardMax) {
  return {
    attribute_kind: ['association'],
    association: {
      cardinality_min: cardMin,
      cardinality_max: cardMax,
      counterparts: [
        { counterpart_entity: counterpartEntity, counterpart_association_att: counterpartAtt }
      ]
    }
  };
}

/** Builds a state for the source entity "Person" with one association column. */
function makePersonState(att) {
  const relation = {
    name: 'Person',
    columns: { id: 'id', projects: att },
    items: []
  };
  return { relation, columnAtts: [null, att] };
}

/** Builds the target "Project" entity JSON with existing rows and a back-link column. */
function makeProjectEntity(backAtt, ids) {
  const columns = { id: 'id', members: backAtt };
  return {
    name: 'Project',
    columns,
    items: ids.map(id => [String(id), null])
  };
}

test('reciprocal link is mirrored onto the target record', () => {
  const personAtt = assocAtt('Project', 'members');
  const projectBackAtt = assocAtt('Person', 'projects');
  const project = makeProjectEntity(projectBackAtt, [1]);
  registry = { Project: project };

  const st = makePersonState(personAtt);
  const rows = generateDemoDataForEntity(st, 1, {}, registry);

  // Forward link created on the generated Person row.
  const personRowId = rows[0][0];
  const fwd = rows[0][1];
  assert.ok(fwd && fwd.pot === 'relation', 'forward association cell is a relation');
  assert.equal(fwd.items.length, 1, 'one forward link');
  const fwdIdx = getAssociationColumnIndices(fwd);
  assert.equal(fwd.items[0][fwdIdx.entity], 'Project');
  assert.equal(String(fwd.items[0][fwdIdx.foreignKey]), '1');

  // Reciprocal link mirrored onto Project #1's members column.
  const back = project.items[0][1];
  assert.ok(back && back.pot === 'relation', 'reciprocal association cell created');
  assert.equal(back.items.length, 1, 'one reciprocal link');
  const backIdx = getAssociationColumnIndices(back);
  assert.equal(back.items[0][backIdx.entity], 'Person', 'reciprocal points to Person');
  assert.equal(String(back.items[0][backIdx.foreignKey]), String(personRowId),
    'reciprocal foreign key is the generated Person row id');
});

test('reciprocal link is not duplicated when it already exists', () => {
  const personAtt = assocAtt('Project', 'members');
  const projectBackAtt = assocAtt('Person', 'projects');
  const project = makeProjectEntity(projectBackAtt, [1]);
  registry = { Project: project };

  const st = makePersonState(personAtt);
  // Generate twice; both Person rows target the single Project candidate (#1).
  const rows = generateDemoDataForEntity(st, 2, {}, registry);

  const back = project.items[0][1];
  const backIdx = getAssociationColumnIndices(back);
  const personIds = rows.map(r => String(r[0]));

  // Exactly one reciprocal link per distinct generated Person row, no duplicates.
  const seen = new Set();
  for (const item of back.items) {
    assert.equal(item[backIdx.entity], 'Person');
    const fk = String(item[backIdx.foreignKey]);
    assert.ok(personIds.includes(fk), 'reciprocal fk matches a generated row');
    assert.ok(!seen.has(fk), 'no duplicate reciprocal link for the same row');
    seen.add(fk);
  }
});

test('counterpart_attribute disambiguation is honored on the reciprocal side', () => {
  // Project has TWO association columns back to Person, forcing a
  // counterpart_attribute disambiguation column on the reciprocal relation.
  const personAtt = assocAtt('Project', 'leads');
  const projectColumns = {
    id: 'id',
    leads: assocAtt('Person', 'projects'),
    members: assocAtt('Person', 'projects')
  };
  // Make the back attribute's config carry duplicate entity counterparts so
  // configureAssociationRelation adds the counterpart_attribute column.
  const dupBackAtt = {
    attribute_kind: ['association'],
    association: {
      cardinality_min: 0, cardinality_max: null,
      counterparts: [
        { counterpart_entity: 'Person', counterpart_association_att: 'projects' },
        { counterpart_entity: 'Person', counterpart_association_att: 'other' }
      ]
    }
  };
  projectColumns.leads = dupBackAtt;
  const project = { name: 'Project', columns: projectColumns, items: [['1', null, null]] };
  registry = { Project: project };

  const st = makePersonState(personAtt);
  const rows = generateDemoDataForEntity(st, 1, {}, registry);
  const personRowId = String(rows[0][0]);

  const back = project.items[0][1]; // leads column (index 1)
  assert.ok(back && back.pot === 'relation', 'reciprocal created in leads column');
  const backIdx = getAssociationColumnIndices(back);
  assert.ok(backIdx.counterpartAttribute >= 0,
    'reciprocal relation has a counterpart_attribute column');
  assert.equal(back.items[0][backIdx.entity], 'Person');
  assert.equal(String(back.items[0][backIdx.foreignKey]), personRowId);
  assert.equal(back.items[0][backIdx.counterpartAttribute], 'projects',
    'reciprocal counterpart_attribute is the originating Person attribute name');
});

test('falls back gracefully when the target record does not exist', () => {
  const personAtt = assocAtt('Project', 'members');
  const projectBackAtt = assocAtt('Person', 'projects');
  // Empty Project entity (no rows) → no resolvable candidates at all.
  const project = makeProjectEntity(projectBackAtt, []);
  registry = { Project: project };

  const st = makePersonState(personAtt);
  const rows = generateDemoDataForEntity(st, 1, {}, registry);

  // No candidates → forward cell empty, no reciprocal, no throw.
  assert.equal(rows[0][1], null, 'no forward link when no candidates');
  assert.equal(project.items.length, 0, 'target entity untouched');
});

test('falls back gracefully when the counterpart column is absent', () => {
  const personAtt = assocAtt('Project', 'members');
  // Project entity has NO association column back to Person.
  const project = { name: 'Project', columns: { id: 'id', title: 'string' }, items: [['1', 'Demo']] };
  registry = { Project: project };

  const st = makePersonState(personAtt);
  const rows = generateDemoDataForEntity(st, 1, {}, registry);

  // Forward link still created; reciprocal silently skipped (target row unchanged).
  const fwd = rows[0][1];
  assert.ok(fwd && fwd.items.length === 1, 'forward link still created');
  assert.equal(project.items[0].length, 2, 'target row not mutated with a new cell');
});

test('getColumnGenerationInfo classifies a loaded association column as a generatable reference', () => {
  const personAtt = assocAtt('Project', 'members');
  const projectBackAtt = assocAtt('Person', 'projects');
  // Target entity has rows → the association has resolvable candidates.
  const project = makeProjectEntity(projectBackAtt, [1, 2, 3]);
  registry = { Project: project };

  const st = makePersonState(personAtt);
  const info = getColumnGenerationInfo(st);

  // The association att resolves to kind 'relation' (not 'association'); the
  // reference-detection path must still classify it under "generate".
  const projectsEntry = info.generate.find(e => e.name === 'projects');
  assert.ok(projectsEntry, 'association column appears under generate, not skip');
  assert.equal(projectsEntry.reference, true, 'flagged as a reference column');
  assert.equal(projectsEntry.kind, 'relation',
    'association att resolves to the internal "relation" kind token');
  assert.ok(!info.skip.some(e => e.name === 'projects'),
    'association column is not in the skip list when targets are loaded');
});

test('getColumnGenerationInfo skips an association column when no targets are loaded', () => {
  const personAtt = assocAtt('Project', 'members');
  const projectBackAtt = assocAtt('Person', 'projects');
  // Empty target entity → no resolvable candidates.
  const project = makeProjectEntity(projectBackAtt, []);
  registry = { Project: project };

  const st = makePersonState(personAtt);
  const info = getColumnGenerationInfo(st);

  assert.ok(!info.generate.some(e => e.name === 'projects'),
    'association column is not generatable without loaded targets');
  const skipped = info.skip.find(e => e.name === 'projects');
  assert.ok(skipped, 'association column appears under skip');
  assert.equal(skipped.reason, 'reference', 'skip reason is "reference"');
});

test('generateDemoDataForEntity populates the forward association cell with valid foreign keys', () => {
  const personAtt = assocAtt('Project', 'members');
  const projectBackAtt = assocAtt('Person', 'projects');
  // Three real Project rows to draw foreign keys from.
  const project = makeProjectEntity(projectBackAtt, [10, 20, 30]);
  registry = { Project: project };
  const validIds = new Set(['10', '20', '30']);

  const st = makePersonState(personAtt);
  const rows = generateDemoDataForEntity(st, 5);

  for (const row of rows) {
    const fwd = row[1];
    assert.ok(fwd && fwd.pot === 'relation', 'forward association cell is a relation');
    assert.ok(Array.isArray(fwd.items) && fwd.items.length >= 1,
      'forward cell has at least one link');
    const idx = getAssociationColumnIndices(fwd);
    for (const item of fwd.items) {
      assert.equal(item[idx.entity], 'Project', 'link points at the Project entity');
      assert.ok(validIds.has(String(item[idx.foreignKey])),
        'foreign key references a real loaded Project record');
    }
  }
});

test('generateDemoDataForEntity draws distinct, in-bounds links for a multi-counterpart association', () => {
  // Counterpart entity with plenty of candidates so the fixed cardinality, not
  // the supply, bounds the draw — mirrors the multi-target pointer coverage.
  const projectBackAtt = assocAtt('Person', 'projects');
  const project = makeProjectEntity(projectBackAtt, [10, 20, 30, 40, 50, 60]);
  registry = { Project: project };
  const validIds = new Set(['10', '20', '30', '40', '50', '60']);

  // cardinality_min === cardinality_max === 3 → each cell links exactly three records.
  const personAtt = multiAssocAtt('Project', 'members', 3, 3);
  const st = makePersonState(personAtt);
  const rows = generateDemoDataForEntity(st, 25);

  for (const row of rows) {
    const fwd = row[1];
    assert.ok(fwd && fwd.pot === 'relation', 'forward association cell is a relation');
    assert.ok(Array.isArray(fwd.items), 'forward cell carries an items array');
    assert.equal(fwd.items.length, 3,
      'multi-counterpart association honors the fixed cardinality (3 links)');

    const idx = getAssociationColumnIndices(fwd);
    const fks = fwd.items.map(item => String(item[idx.foreignKey]));

    for (const item of fwd.items) {
      assert.equal(item[idx.entity], 'Project', 'every link points at the Project entity');
    }
    for (const fk of fks) {
      assert.ok(validIds.has(fk), 'every foreign key references a real loaded Project record');
    }
    assert.equal(new Set(fks).size, fks.length,
      'no duplicate references within a single association cell');
  }
});

test('generateDemoDataForEntity caps an unbounded association at the available candidates without duplicates', () => {
  // cardinality_max null (unbounded) with many candidates: the generator caps the
  // draw itself; links must still be distinct and reference real loaded records.
  const projectBackAtt = assocAtt('Person', 'projects');
  const project = makeProjectEntity(projectBackAtt, [1, 2, 3, 4, 5, 6, 7, 8]);
  registry = { Project: project };
  const validIds = new Set(['1', '2', '3', '4', '5', '6', '7', '8']);

  const personAtt = multiAssocAtt('Project', 'members', 0, null);
  const st = makePersonState(personAtt);
  const rows = generateDemoDataForEntity(st, 40);

  for (const row of rows) {
    const fwd = row[1];
    assert.ok(fwd && fwd.pot === 'relation', 'forward association cell is a relation');
    assert.ok(fwd.items.length >= 1, 'at least one link generated when candidates exist');
    assert.ok(fwd.items.length <= validIds.size,
      'never links more records than exist as candidates');

    const idx = getAssociationColumnIndices(fwd);
    const fks = fwd.items.map(item => String(item[idx.foreignKey]));
    for (const fk of fks) {
      assert.ok(validIds.has(fk), 'every foreign key references a real loaded Project record');
    }
    assert.equal(new Set(fks).size, fks.length,
      'no duplicate references within an unbounded association cell');
  }
});

test('generateDemoDataForEntity respects cardinality_min for a multi-counterpart association', () => {
  // Enough candidates that the minimum is always satisfiable.
  const projectBackAtt = assocAtt('Person', 'projects');
  const project = makeProjectEntity(projectBackAtt, [1, 2, 3, 4, 5, 6, 7, 8]);
  registry = { Project: project };
  const validIds = new Set(['1', '2', '3', '4', '5', '6', '7', '8']);

  // cardinality_min 2, cardinality_max 5 → counts vary, but never below 2 / above 5.
  const personAtt = multiAssocAtt('Project', 'members', 2, 5);
  const st = makePersonState(personAtt);
  const rows = generateDemoDataForEntity(st, 40);

  for (const row of rows) {
    const fwd = row[1];
    assert.ok(fwd && fwd.pot === 'relation', 'forward association cell is a relation');
    assert.ok(fwd.items.length >= 2,
      'at least cardinality_min links are generated when enough candidates exist');
    assert.ok(fwd.items.length <= 5, 'never exceeds cardinality_max');

    const idx = getAssociationColumnIndices(fwd);
    const fks = fwd.items.map(item => String(item[idx.foreignKey]));
    for (const fk of fks) {
      assert.ok(validIds.has(fk), 'every foreign key references a real loaded Project record');
    }
    assert.equal(new Set(fks).size, fks.length,
      'no duplicate references within a single association cell');
  }
});

test('default generation never mutates a loaded reciprocal target', () => {
  const project = makeProjectEntity(assocAtt('Person','projects'), [1]);
  registry = {Project:project};
  const st = makePersonState(assocAtt('Project','members'));
  const rows = generateDemoDataForEntity(st, 1);
  assert.equal(rows[0][1].items.length, 1);
  assert.equal(project.items[0][1], null);
});

test('staged insertion refuses denied, stale or over-limit changes without partial writes', async () => {
  const {createDemoDraft,prepareDemo} = await import('../client/src/core/demo-preview.js');
  for (const reason of ['create','update','limit','stale','target-limit','read-only']) {
    const project = makeProjectEntity(assocAtt('Person','projects'),[1]);
    registry = {Project:project};
    const st = makePersonState(assocAtt('Project','members'));
    const deps = {all_entities:registry,generateDemoDataForEntity,checkPermission:(_,name,action)=>reason!==action};
    const preview=prepareDemo(st,createDemoDraft(st),reason==='target-limit'?2:1,{},deps);
    assert.equal(project.items[0][1],null);
    assert.equal(preview.edits.length,1);
    if (reason==='stale') project.items[0][0]='2';
    if (reason==='limit') st.rel_options={cardinality_max:0};
    if (reason==='read-only') st.rel_options={editable:false};
    const before=structuredClone({st,project});
    assert.throws(preview.commit);
    assert.deepEqual({st,project},before);
  }
});
