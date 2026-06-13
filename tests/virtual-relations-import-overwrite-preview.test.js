/**
 * Tests for previewVirtualUpdate — the pure, non-mutating dry-run that backs the
 * "Warn before overwriting existing records during import" confirmation (Task #295).
 * See client/src/core/virtual-relations.js.
 *
 * It mirrors the conditions under which createVirtualRecord's `{ mode:'match',
 * update:true }` branch would overwrite an existing record, returning the affected
 * records and their per-field diffs WITHOUT touching any source data. The branches
 * locked down here:
 *   - update HIT with changes: a matched record whose mapped columns differ is
 *     reported with an old→new diff, and the source relation is left untouched;
 *   - update HIT with no changes: a matched record whose values already equal the
 *     imported ones is NOT reported (nothing to overwrite);
 *   - link-only (update:false): never reported, even on a value difference;
 *   - match MISS / empty value: never reported (a new record would be created);
 *   - the id and the match key columns are never part of the diff.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  setVirtualRelationsDeps,
  buildVirtualRelationFromPipeline,
  previewVirtualUpdate,
} from '../client/src/core/virtual-relations.js';

/** Minimal resolveAttColumns: column def is either a kind string or an att obj. */
function resolveAttColumns(cols) {
  const names = Object.keys(cols || {});
  const types = names.map((n) => {
    const def = cols[n];
    if (typeof def === 'string') return def;
    if (def && def.attribute_kind) return def.attribute_kind[0];
    return 'string';
  });
  const atts = names.map((n) => (cols[n] && typeof cols[n] === 'object' ? cols[n] : null));
  return { names, types, atts };
}

function makeBaseState(rel) {
  const r = resolveAttColumns(rel.columns);
  return { relation: rel, columnNames: r.names, columnTypes: r.types, columnAtts: r.atts };
}

/** Customer ⋈ Order virtual relation (Customer.name == Order.customer). */
function makeWorld() {
  const Customer = {
    pot: 'relation', name: 'Customer',
    columns: { id: 'id', name: 'string', city: 'string' },
    items: [[1, 'Alice', 'Lisbon'], [2, 'Bob', 'Porto']],
    log: [],
  };
  const Order = {
    pot: 'relation', name: 'Order',
    columns: { id: 'id', customer: 'string', total: 'number' },
    items: [[10, 'Alice', 100], [20, 'Bob', 200]],
    log: [],
  };
  const entities = { Customer, Order };
  setVirtualRelationsDeps({ getAllEntities: () => entities, resolveAttColumns });

  const pipeline = [{ type: 'join', joinType: 'inner', withRelation: 'Order', onColumns: [{ left: 1, right: 1 }] }];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Customer), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

function colIndex(rel, segmentId, sourceColName) {
  return rel._virtual.colProv.findIndex((cp) => cp.segmentId === segmentId && cp.sourceColName === sourceColName);
}

function makeRow(rel, overrides) {
  const row = rel._virtual.colProv.map(() => null);
  for (const [k, v] of Object.entries(overrides || {})) row[Number(k)] = v;
  return row;
}

test('update HIT with a changed column is reported and nothing is mutated', () => {
  const { rel, entities } = makeWorld();
  const aliceBefore = entities.Customer.items.find((r) => r[0] === 1).slice();

  // Match Customer 'Alice' (col 1) and update its city to a new value.
  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Alice',
    [colIndex(rel, 0, 'city')]: 'Coimbra',
  });
  const updates = previewVirtualUpdate(rel, row, { 0: { mode: 'match', matchColIdx: 1, update: true } });

  assert.equal(updates.length, 1);
  assert.equal(updates[0].relationName, 'Customer');
  assert.equal(updates[0].recordId, 1);
  assert.deepEqual(updates[0].changes, [{ column: 'city', old: 'Lisbon', new: 'Coimbra' }]);

  // Dry-run only: the source record is untouched.
  assert.deepEqual(entities.Customer.items.find((r) => r[0] === 1), aliceBefore);
});

test('update HIT with no value difference reports nothing', () => {
  const { rel } = makeWorld();
  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Alice',
    [colIndex(rel, 0, 'city')]: 'Lisbon', // same as existing
  });
  const updates = previewVirtualUpdate(rel, row, { 0: { mode: 'match', matchColIdx: 1, update: true } });
  assert.deepEqual(updates, []);
});

test('link-only (update:false) never reports an overwrite', () => {
  const { rel } = makeWorld();
  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Alice',
    [colIndex(rel, 0, 'city')]: 'Coimbra',
  });
  const updates = previewVirtualUpdate(rel, row, { 0: { mode: 'match', matchColIdx: 1, update: false } });
  assert.deepEqual(updates, []);
});

test('match MISS reports nothing (a new record would be created)', () => {
  const { rel } = makeWorld();
  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Zoe',
    [colIndex(rel, 0, 'city')]: 'Faro',
  });
  const updates = previewVirtualUpdate(rel, row, { 0: { mode: 'match', matchColIdx: 1, update: true } });
  assert.deepEqual(updates, []);
});

test('empty match value reports nothing', () => {
  const { rel } = makeWorld();
  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: '',
    [colIndex(rel, 0, 'city')]: 'Faro',
  });
  const updates = previewVirtualUpdate(rel, row, { 0: { mode: 'match', matchColIdx: 1, update: true } });
  assert.deepEqual(updates, []);
});

test('the id and match-key columns are never part of the diff', () => {
  const { rel } = makeWorld();
  // Provide the match column (name) explicitly; only `city` should ever diff.
  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Bob',
    [colIndex(rel, 0, 'city')]: 'Braga',
  });
  const updates = previewVirtualUpdate(rel, row, { 0: { mode: 'match', matchColIdx: 1, update: true } });
  assert.equal(updates.length, 1);
  assert.deepEqual(updates[0].changes.map((c) => c.column), ['city']);
});

test('updates across two segments are reported independently', () => {
  const { rel } = makeWorld();
  // Match Customer 'Alice' (update city) AND match Order by customer (update total).
  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Alice',
    [colIndex(rel, 0, 'city')]: 'Coimbra',
    [colIndex(rel, 1, 'customer')]: 'Alice',
    [colIndex(rel, 1, 'total')]: 999,
  });
  const updates = previewVirtualUpdate(rel, row, {
    0: { mode: 'match', matchColIdx: 1, update: true }, // Customer by name
    1: { mode: 'match', matchColIdx: 1, update: true }, // Order by customer
  });

  assert.equal(updates.length, 2);
  const byRel = Object.fromEntries(updates.map((u) => [u.relationName, u]));
  assert.deepEqual(byRel.Customer.changes, [{ column: 'city', old: 'Lisbon', new: 'Coimbra' }]);
  assert.deepEqual(byRel.Order.changes, [{ column: 'total', old: 100, new: 999 }]);
});
