/**
 * Tests that records WITHOUT an id column are tracked individually in the import
 * overwrite confirmation (Task #488). The per-record/per-field selection added in
 * Task #387 keys each overwritable record by its identity; without an id column
 * every such record used to collapse to the same identity (`recordId = null`), so
 * deselecting one ID-less record would have spared every other ID-less record of
 * the same relation. The fix falls back to the record's source-row index, so:
 *   - previewVirtualUpdate reports a DISTINCT recordId per ID-less record;
 *   - createVirtualRecord's upsert allowlist honours that same per-record identity,
 *     so deselecting one ID-less record updates only the others.
 * See client/src/core/virtual-relations.js (recordOverwriteId).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  setVirtualRelationsDeps,
  buildVirtualRelationFromPipeline,
  previewVirtualUpdate,
  createVirtualRecord,
  overwriteKey,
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

/**
 * Customer (NO id column) ⋈ Order, joined on Customer.name == Order.customer.
 * Customer carries two ID-less records (Alice, Bob).
 */
function makeWorld() {
  const Customer = {
    pot: 'relation', name: 'Customer',
    columns: { name: 'string', city: 'string' },
    items: [['Alice', 'Lisbon'], ['Bob', 'Porto']],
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

  const pipeline = [{ type: 'join', joinType: 'inner', withRelation: 'Order', onColumns: [{ left: 0, right: 1 }] }];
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

test('previewVirtualUpdate gives ID-less records distinct identities', () => {
  const { rel } = makeWorld();

  const aliceRow = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Alice',
    [colIndex(rel, 0, 'city')]: 'Coimbra',
  });
  const bobRow = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Bob',
    [colIndex(rel, 0, 'city')]: 'Braga',
  });

  const aliceUp = previewVirtualUpdate(rel, aliceRow, { 0: { mode: 'match', matchColIdx: 0, update: true } });
  const bobUp = previewVirtualUpdate(rel, bobRow, { 0: { mode: 'match', matchColIdx: 0, update: true } });

  assert.equal(aliceUp.length, 1);
  assert.equal(bobUp.length, 1);
  // Both are ID-less, but their identities must differ (row index fallback).
  assert.notEqual(aliceUp[0].recordId, bobUp[0].recordId);
  assert.equal(aliceUp[0].recordId, '@idx:0');
  assert.equal(bobUp[0].recordId, '@idx:1');
  // ID-less records also carry a friendly label for display (matched value first,
  // then the next non-empty field values) — the synthetic recordId stays for the
  // overwrite allowlist, only the label is human-recognizable.
  assert.equal(aliceUp[0].displayId, 'Alice · Lisbon');
  assert.equal(bobUp[0].displayId, 'Bob · Porto');
  assert.deepEqual(aliceUp[0].changes, [{ column: 'city', old: 'Lisbon', new: 'Coimbra' }]);
  assert.deepEqual(bobUp[0].changes, [{ column: 'city', old: 'Porto', new: 'Braga' }]);
});

test('deselecting one ID-less record spares only that record', () => {
  const { rel, entities } = makeWorld();

  // The user keeps Bob's overwrite but deselects Alice's: the allowlist holds
  // only Bob's (record, column) key.
  const allow = new Set([overwriteKey('Customer', '@idx:1', 'city')]);

  const aliceRow = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Alice',
    [colIndex(rel, 0, 'city')]: 'Coimbra',
  });
  const bobRow = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Bob',
    [colIndex(rel, 0, 'city')]: 'Braga',
  });

  // Pin the Order side to existing records so only the Customer upsert is exercised.
  const aliceRes = createVirtualRecord(rel, aliceRow, {
    0: { mode: 'match', matchColIdx: 0, update: true },
    1: { mode: 'existing', recordId: 10 },
  }, allow);
  const bobRes = createVirtualRecord(rel, bobRow, {
    0: { mode: 'match', matchColIdx: 0, update: true },
    1: { mode: 'existing', recordId: 20 },
  }, allow);

  assert.equal(aliceRes.ok, true);
  assert.equal(bobRes.ok, true);

  // Alice was deselected → untouched; Bob was allowed → updated.
  assert.deepEqual(entities.Customer.items[0], ['Alice', 'Lisbon']);
  assert.deepEqual(entities.Customer.items[1], ['Bob', 'Braga']);
});

test('an empty allowlist spares every ID-less record', () => {
  const { rel, entities } = makeWorld();
  const allow = new Set(); // user deselected everything

  const aliceRow = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Alice',
    [colIndex(rel, 0, 'city')]: 'Coimbra',
  });
  createVirtualRecord(rel, aliceRow, {
    0: { mode: 'match', matchColIdx: 0, update: true },
    1: { mode: 'existing', recordId: 10 },
  }, allow);

  assert.deepEqual(entities.Customer.items[0], ['Alice', 'Lisbon']);
});
