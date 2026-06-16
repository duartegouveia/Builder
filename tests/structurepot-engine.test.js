/**
 * Unit tests for the structurepot engine
 * (client/src/data/structurepot.js, task-767).
 *
 * Cover: set creation/keys/resolution (relation + options), dimension
 * construction (from/to sets, symmetry, min/max cardinality, never-both-empty,
 * forced-zero side), structurepot container + global registry with negative
 * ids, repository binding (single-association optimisation gate), endpoint
 * extraction via association tuple accessors (3 & 4 columns) / plain arrays /
 * bare ids, edge reading, symmetry insertion, SEVERITY-tagged constraint
 * validation, and temporal reconstruction / timeline.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { SEVERITY } from '../client/src/core/field-validation.js';
import {
  SET_KINDS,
  EDGE_SIDES,
  STRUCTUREPOT_ISSUE_CODES,
  setStructurepotDeps,
  createSet,
  setKey,
  resolveSetElements,
  setContainsElement,
  createDimension,
  bindDimensionRepository,
  createStructurepot,
  registerSet,
  getSet,
  registerDimension,
  getDimension,
  createStructurepotRegistry,
  registerStructurepot,
  getStructurepot,
  extractEndpoints,
  readEdges,
  applySymmetry,
  validateEdge,
  validateDimensionEdges,
  isEdgePresent,
  reconstructStructureAsOf,
  collectStructureTimeline,
  describeEndpointAttribute,
} from '../client/src/data/structurepot.js';

const ENTITIES = {
  Person: {
    columns: { id: 'id', name: 'string' },
    items: [[1, 'Alice'], [2, 'Bob'], [3, 'Carol']],
  },
  Company: {
    columns: { id: 'id', name: 'string' },
    items: [[10, 'Acme'], [11, 'Globex']],
  },
};

function withDeps() {
  setStructurepotDeps({ all_entities: ENTITIES });
}

/** Builds an association-shaped cell value (4-column tuple) for endpoints. */
function assoc4(endpoints) {
  return {
    columns: { id: 'id', entity: 'string', counterpart_attribute: 'string', foreign_key: 'string' },
    items: endpoints.map((e, i) => [-(i + 1), e.entity, null, e.id]),
  };
}

/** Builds a 3-column association-shaped value (no entity column). */
function assoc3(ids) {
  return {
    columns: { id: 'id', counterpart_attribute: 'string', foreign_key: 'string' },
    items: ids.map((id, i) => [-(i + 1), null, id]),
  };
}

/* ───────────────────────── Sets ───────────────────────── */

test('createSet: relation set requires an entity, options set requires source/inline', () => {
  assert.throws(() => createSet({ kind: 'relation' }), /requires an entity/);
  assert.throws(() => createSet({ kind: 'options' }), /requires a source/);
  assert.throws(() => createSet({ kind: 'nope' }), /unknown set kind/);
  const rel = createSet({ kind: SET_KINDS.RELATION, entity: 'Person' });
  assert.equal(rel.entity, 'Person');
  assert.equal(rel.label, 'Person');
});

test('setKey is stable and distinguishes relation vs options sets', () => {
  const a = createSet({ kind: 'relation', entity: 'Person' });
  const b = createSet({ kind: 'options', source: { entity: 'Lists', name: 'colors' } });
  assert.equal(setKey(a), 'relation\u0000Person');
  assert.equal(setKey(b), 'options\u0000Lists\u0000colors');
  assert.notEqual(setKey(a), setKey(b));
});

test('resolveSetElements: relation set resolves records via id + label column', () => {
  withDeps();
  const set = createSet({ kind: 'relation', entity: 'Person' });
  const els = resolveSetElements(set);
  assert.deepEqual(els, [
    { id: 1, label: 'Alice' },
    { id: 2, label: 'Bob' },
    { id: 3, label: 'Carol' },
  ]);
  assert.ok(setContainsElement(set, 2));
  assert.ok(!setContainsElement(set, 99));
});

test('resolveSetElements: inline options set resolves keys to labels', () => {
  setStructurepotDeps({}); // no options deps → inline fallback.
  const set = createSet({ kind: 'options', name: 'colors', options: { red: 'Red', green: 'Green' } });
  const els = resolveSetElements(set);
  assert.deepEqual(els.map((e) => e.id).sort(), ['green', 'red']);
  assert.ok(setContainsElement(set, 'red'));
});

/* ───────────────────────── Dimensions ───────────────────────── */

test('createDimension: never both sides empty', () => {
  assert.throws(() => createDimension({ name: 'X' }), /from.*or.*to|never both empty/);
});

test('createDimension: defaults min 0 / max null; no-from-set forces 0/0', () => {
  const sFrom = setKey(createSet({ kind: 'relation', entity: 'Person' }));
  const sTo = setKey(createSet({ kind: 'relation', entity: 'Company' }));
  const dim = createDimension({ name: 'worksAt', fromSets: [sFrom], toSets: [sTo] });
  assert.deepEqual(dim.fromCard, { min: 0, max: null });
  assert.deepEqual(dim.toCard, { min: 0, max: null });

  const onlyTo = createDimension({ name: 'incoming', toSets: [sTo] });
  assert.deepEqual(onlyTo.fromCard, { min: 0, max: 0 });
  assert.equal(onlyTo.fromSets.length, 0);
});

test('createDimension: max must be >= min', () => {
  const s = setKey(createSet({ kind: 'relation', entity: 'Person' }));
  assert.throws(
    () => createDimension({ name: 'bad', fromSets: [s], fromCard: { min: 3, max: 1 } }),
    /max must be >= min/
  );
});

/* ───────────────────────── Container + registry ───────────────────────── */

test('registerSet de-dups by key and assigns negative ids', () => {
  const sp = createStructurepot({ name: 'demo' });
  const s1 = registerSet(sp, { kind: 'relation', entity: 'Person' });
  const s2 = registerSet(sp, { kind: 'relation', entity: 'Person' });
  assert.equal(s1, s2);
  assert.equal(sp.sets.length, 1);
  assert.ok(s1.id < 0);
  const s3 = registerSet(sp, { kind: 'relation', entity: 'Company' });
  assert.ok(s3.id < s1.id); // allocator decremented.
  assert.equal(getSet(sp, setKey(s3)), s3);
});

test('registerDimension validates set refs and assigns negative ids', () => {
  const sp = createStructurepot({ name: 'demo' });
  const person = registerSet(sp, { kind: 'relation', entity: 'Person' });
  const company = registerSet(sp, { kind: 'relation', entity: 'Company' });
  assert.throws(
    () => registerDimension(sp, { name: 'orphan', fromSets: ['relation\u0000Ghost'] }),
    /unregistered set/
  );
  const dim = registerDimension(sp, {
    name: 'worksAt',
    fromSets: [setKey(person)],
    toSets: [setKey(company)],
  });
  assert.ok(dim.id < 0);
  assert.equal(getDimension(sp, dim.id), dim);
});

test('global registry assigns negative ids to structurepots', () => {
  const reg = createStructurepotRegistry();
  const sp = registerStructurepot(reg, { name: 'demo' });
  assert.ok(sp.id < 0);
  assert.equal(getStructurepot(reg, sp.id), sp);
  assert.throws(() => registerStructurepot(reg, sp), /already has an id/);
});

/* ───────────────────────── Repository binding ───────────────────────── */

test('bindDimensionRepository: optimisation gated on max card === 1', () => {
  const sp = createStructurepot({ name: 'demo' });
  const person = registerSet(sp, { kind: 'relation', entity: 'Person' });
  const company = registerSet(sp, { kind: 'relation', entity: 'Company' });
  const dim = registerDimension(sp, {
    name: 'worksAt',
    fromSets: [setKey(person)],
    toSets: [setKey(company)],
    toCard: { min: 0, max: 1 },
  });
  assert.throws(
    () => bindDimensionRepository(dim, { repository: 'Job', fromAttr: 'from', toAttr: 'to', fromOptimized: true }),
    /fromOptimized requires fromCard.max === 1/
  );
  const binding = bindDimensionRepository(dim, { repository: 'Job', fromAttr: 'from', toAttr: 'to', toOptimized: true });
  assert.equal(binding.toOptimized, true);
  assert.equal(binding.fromAttr, 'from');
});

test('describeEndpointAttribute: association/pointer recognised, optimisation by max card', () => {
  assert.deepEqual(
    describeEndpointAttribute({ attribute_kind: ['association'], association: { cardinality_max: 1 } }),
    { ok: true, optimized: true, kind: 'association' }
  );
  assert.deepEqual(
    describeEndpointAttribute({ attribute_kind: ['association'], association: { cardinality_max: null } }),
    { ok: true, optimized: false, kind: 'association' }
  );
  assert.equal(describeEndpointAttribute({ attribute_kind: ['string'] }).ok, false);
});

/* ───────────────────────── Endpoint extraction ───────────────────────── */

test('extractEndpoints: 4-column association tuples carry entity + foreign_key', () => {
  const eps = extractEndpoints(assoc4([{ entity: 'Person', id: 1 }, { entity: 'Person', id: 2 }]));
  assert.deepEqual(eps, [{ entity: 'Person', id: 1 }, { entity: 'Person', id: 2 }]);
});

test('extractEndpoints: 3-column tuples fall back to default set entity', () => {
  const eps = extractEndpoints(assoc3([10, 11]), 'Company');
  assert.deepEqual(eps, [{ entity: 'Company', id: 10 }, { entity: 'Company', id: 11 }]);
});

test('extractEndpoints: plain arrays and bare ids', () => {
  assert.deepEqual(extractEndpoints([{ entity: 'Person', id: 1 }, 2], 'Person'), [
    { entity: 'Person', id: 1 },
    { entity: 'Person', id: 2 },
  ]);
  assert.deepEqual(extractEndpoints(5, 'Person'), [{ entity: 'Person', id: 5 }]);
  assert.deepEqual(extractEndpoints(null), []);
});

/* ───────────────────────── readEdges + symmetry ───────────────────────── */

function buildWorksAt() {
  withDeps();
  const sp = createStructurepot({ name: 'org' });
  const person = registerSet(sp, { kind: 'relation', entity: 'Person' });
  const company = registerSet(sp, { kind: 'relation', entity: 'Company' });
  const dim = registerDimension(sp, {
    name: 'worksAt',
    fromSets: [setKey(person)],
    toSets: [setKey(company)],
  });
  bindDimensionRepository(dim, { repository: 'Job', fromAttr: 'from', toAttr: 'to' });
  return { sp, person, company, dim };
}

test('readEdges: reads endpoints + temporal metadata from the repository', () => {
  const { dim } = buildWorksAt();
  const repo = {
    columns: { id: 'id', from: 'association', to: 'association', created_atime: 'string', deleted_atime: 'string', btime: 'json' },
    items: [
      [100, assoc4([{ entity: 'Person', id: 1 }]), assoc4([{ entity: 'Company', id: 10 }]), '2026-01-01T00:00:00Z', null, null],
      [101, assoc4([{ entity: 'Person', id: 2 }]), assoc4([{ entity: 'Company', id: 11 }]), '2026-02-01T00:00:00Z', '2026-03-01T00:00:00Z', null],
    ],
  };
  const edges = readEdges(dim, repo);
  assert.equal(edges.length, 2);
  assert.deepEqual(edges[0].from, [{ entity: 'Person', id: 1 }]);
  assert.deepEqual(edges[0].to, [{ entity: 'Company', id: 10 }]);
  assert.equal(edges[0].created_atime, '2026-01-01T00:00:00Z');
  assert.equal(edges[1].deleted_atime, '2026-03-01T00:00:00Z');
});

test('applySymmetry: symmetric dimension inserts the reverse edge when legal', () => {
  withDeps();
  const sp = createStructurepot({ name: 'friends' });
  const person = registerSet(sp, { kind: 'relation', entity: 'Person' });
  const dim = registerDimension(sp, {
    name: 'knows',
    fromSets: [setKey(person)],
    toSets: [setKey(person)],
    symmetric: true,
  });
  const edge = { from: [{ entity: 'Person', id: 1 }], to: [{ entity: 'Person', id: 2 }] };
  const out = applySymmetry(sp, dim, edge);
  assert.equal(out.length, 2);
  assert.deepEqual(out[1], { from: [{ entity: 'Person', id: 2 }], to: [{ entity: 'Person', id: 1 }] });

  // Non-symmetric → only original.
  const dim2 = registerDimension(sp, { name: 'admires', fromSets: [setKey(person)], toSets: [setKey(person)] });
  assert.equal(applySymmetry(sp, dim2, edge).length, 1);
});

/* ───────────────────────── Validation ───────────────────────── */

test('validateEdge: membership violations are ERROR-tagged', () => {
  const { sp, dim } = buildWorksAt();
  // Bob (Person 2) ok as from; but a Company id as from is not in Person.
  const bad = { rowId: 1, from: [{ entity: 'Company', id: 10 }], to: [{ entity: 'Company', id: 10 }] };
  const issues = validateEdge(sp, dim, bad);
  const codes = issues.map((i) => i.code);
  assert.ok(codes.includes(STRUCTUREPOT_ISSUE_CODES.FROM_NOT_IN_SET));
  assert.ok(issues.every((i) => i.severity === SEVERITY.ERROR));
});

test('validateEdge: cardinality min/max enforced per side', () => {
  withDeps();
  const sp = createStructurepot({ name: 'card' });
  const person = registerSet(sp, { kind: 'relation', entity: 'Person' });
  const company = registerSet(sp, { kind: 'relation', entity: 'Company' });
  const dim = registerDimension(sp, {
    name: 'team',
    fromSets: [setKey(person)],
    toSets: [setKey(company)],
    fromCard: { min: 2, max: 3 },
    toCard: { min: 0, max: 1 },
  });
  const tooFew = validateEdge(sp, dim, { from: [{ entity: 'Person', id: 1 }], to: [{ entity: 'Company', id: 10 }] });
  assert.ok(tooFew.some((i) => i.code === STRUCTUREPOT_ISSUE_CODES.FROM_CARD_MIN));

  const tooMany = validateEdge(sp, dim, {
    from: [{ entity: 'Person', id: 1 }, { entity: 'Person', id: 2 }],
    to: [{ entity: 'Company', id: 10 }, { entity: 'Company', id: 11 }],
  });
  assert.ok(tooMany.some((i) => i.code === STRUCTUREPOT_ISSUE_CODES.TO_CARD_MAX));
});

test('validateEdge: a side with no sets must stay empty', () => {
  withDeps();
  const sp = createStructurepot({ name: 'onlyto' });
  const company = registerSet(sp, { kind: 'relation', entity: 'Company' });
  const dim = registerDimension(sp, { name: 'rootedAt', toSets: [setKey(company)] });
  const issues = validateEdge(sp, dim, { from: [{ entity: 'Person', id: 1 }], to: [{ entity: 'Company', id: 10 }] });
  assert.ok(issues.some((i) => i.code === STRUCTUREPOT_ISSUE_CODES.FROM_MUST_BE_EMPTY && i.side === EDGE_SIDES.FROM));
});

test('validateDimensionEdges aggregates per-edge issues with dimId', () => {
  const { sp, dim } = buildWorksAt();
  const edges = [
    { rowId: 1, from: [{ entity: 'Person', id: 1 }], to: [{ entity: 'Company', id: 10 }] }, // valid
    { rowId: 2, from: [{ entity: 'Company', id: 10 }], to: [{ entity: 'Company', id: 10 }] }, // invalid from
  ];
  const issues = validateDimensionEdges(sp, dim, edges);
  assert.ok(issues.length >= 1);
  assert.ok(issues.every((i) => i.dimId === dim.id));
});

/* ───────────────────────── Temporal ───────────────────────── */

test('isEdgePresent: respects created/deleted atime and btime', () => {
  const edge = { created_atime: '2026-01-01T00:00:00Z', deleted_atime: '2026-03-01T00:00:00Z', btime: null };
  assert.ok(!isEdgePresent(edge, { asOf: '2025-12-31T00:00:00Z' })); // before creation
  assert.ok(isEdgePresent(edge, { asOf: '2026-02-01T00:00:00Z' })); // alive
  assert.ok(!isEdgePresent(edge, { asOf: '2026-04-01T00:00:00Z' })); // deleted

  const withBtime = { created_atime: null, deleted_atime: null, btime: { since: '2026-01-01T00:00:00Z', until: '2026-02-01T00:00:00Z' } };
  assert.ok(isEdgePresent(withBtime, { instant: '2026-01-15T00:00:00Z' }));
  assert.ok(!isEdgePresent(withBtime, { instant: '2026-03-15T00:00:00Z' }));
});

test('reconstructStructureAsOf + collectStructureTimeline', () => {
  const edges = [
    { rowId: 1, dimId: -1, from: [{ entity: 'Person', id: 1 }], to: [{ entity: 'Company', id: 10 }], created_atime: '2026-01-01T00:00:00Z', deleted_atime: null, btime: null },
    { rowId: 2, dimId: -1, from: [{ entity: 'Person', id: 2 }], to: [{ entity: 'Company', id: 11 }], created_atime: '2026-02-01T00:00:00Z', deleted_atime: '2026-03-01T00:00:00Z', btime: null },
  ];
  const tl = collectStructureTimeline(edges);
  assert.deepEqual(tl, ['2026-01-01T00:00:00Z', '2026-02-01T00:00:00Z', '2026-03-01T00:00:00Z']);

  const early = reconstructStructureAsOf(edges, { asOf: '2026-01-15T00:00:00Z' });
  assert.equal(early.edges.length, 1);
  const mid = reconstructStructureAsOf(edges, { asOf: '2026-02-15T00:00:00Z' });
  assert.equal(mid.edges.length, 2);
  const late = reconstructStructureAsOf(edges, { asOf: '2026-03-15T00:00:00Z' });
  assert.equal(late.edges.length, 1);
});
