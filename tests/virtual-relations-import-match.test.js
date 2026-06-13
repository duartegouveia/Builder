/**
 * Tests for the file-import match/upsert branch of createVirtualRecord — the
 * `{ mode:'match', matchColIdx }` per-segment choice (a bare number is also
 * normalized to this mode). See client/src/core/virtual-relations.js (Task #144).
 *
 * The branches locked down here:
 *   - match HIT: the imported value finds an existing source record → that record
 *     is LINKED (existing:true, matched:true), no new row is added, and the
 *     matched record is never mutated;
 *   - match MISS: the imported value matches nothing → a new record is created
 *     (existing:false, matched:false) and the source relation grows by one;
 *   - empty match value: an empty/blank imported value never matches → falls back
 *     to creating a new record;
 *   - join-key linking with a matched right segment: the existing matched record
 *     is the source of truth, so the FK is written onto the NEW base (base ←
 *     matched value), leaving the matched record untouched;
 *   - join-key linking with a new right segment: the base is the source of truth,
 *     so the FK is written onto the NEW right (right ← base value).
 *
 * Every test asserts the returned created[] matched/existing flags, the
 * matchedCount/newCount/existingCount tallies, and the source relation item
 * counts.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  setVirtualRelationsDeps,
  buildVirtualRelationFromPipeline,
  createVirtualRecord,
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

/** Builds the base relation state for buildVirtualRelationFromPipeline. */
function makeBaseState(rel) {
  const r = resolveAttColumns(rel.columns);
  return {
    relation: rel,
    columnNames: r.names,
    columnTypes: r.types,
    columnAtts: r.atts,
  };
}

/**
 * Creates a fresh Customer ⋈ Order virtual relation (Customer.name ==
 * Order.customer) with its own source data and wires the module deps to those
 * entities. Returns { rel, entities }.
 */
function makeWorld() {
  const Customer = {
    pot: 'relation',
    name: 'Customer',
    columns: { id: 'id', name: 'string' },
    items: [
      [1, 'Alice'],
      [2, 'Bob'],
    ],
    log: [],
  };
  const Order = {
    pot: 'relation',
    name: 'Order',
    columns: { id: 'id', customer: 'string', total: 'number' },
    items: [
      [10, 'Alice', 100],
      [20, 'Bob', 200],
    ],
    log: [],
  };
  const entities = { Customer, Order };

  setVirtualRelationsDeps({
    getAllEntities: () => entities,
    resolveAttColumns,
  });

  const pipeline = [
    {
      type: 'join',
      joinType: 'inner',
      withRelation: 'Order',
      onColumns: [{ left: 1, right: 1 }], // Customer.name <-> Order.customer
    },
  ];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Customer), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

/** Finds the virtual column index for a (segmentId, sourceColName) pair. */
function colIndex(rel, segmentId, sourceColName) {
  return rel._virtual.colProv.findIndex(
    (cp) => cp.segmentId === segmentId && cp.sourceColName === sourceColName
  );
}

/** Builds an all-null virtual row, then applies { [colIdx]: value } overrides. */
function makeRow(rel, overrides) {
  const row = rel._virtual.colProv.map(() => null);
  for (const [k, v] of Object.entries(overrides || {})) row[Number(k)] = v;
  return row;
}

test('match HIT: links to the existing record, adds no row, leaves it untouched', () => {
  const { rel, entities } = makeWorld();
  const customersBefore = entities.Customer.items.length;
  const aliceBefore = entities.Customer.items.find((r) => r[0] === 1).slice();
  const orderBefore = entities.Order.items.find((r) => r[0] === 10).slice();

  // Import a row whose Customer.name ('Alice', source col 1) matches an existing
  // Customer, and pin the Order side to an existing record so the only new-vs-
  // existing variable under test is the matched Customer segment.
  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Alice',
  });
  const res = createVirtualRecord(rel, row, {
    0: { mode: 'match', matchColIdx: 1 }, // match Customer by name
    1: { mode: 'existing', recordId: 10 }, // keep Order fixed
  });

  assert.equal(res.ok, true);

  // The matched Customer segment links to id 1; nothing new is created there.
  assert.equal(entities.Customer.items.length, customersBefore);
  assert.deepEqual(entities.Customer.items.find((r) => r[0] === 1), aliceBefore);
  assert.deepEqual(entities.Order.items.find((r) => r[0] === 10), orderBefore);

  // created[] flags: Customer matched+existing, Order existing (not matched).
  assert.equal(res.created.length, 2);
  assert.equal(res.created[0].recordId, 1);
  assert.equal(res.created[0].existing, true);
  assert.equal(res.created[0].matched, true);
  assert.equal(res.created[1].existing, true);
  assert.equal(res.created[1].matched, false);

  assert.equal(res.matchedCount, 1);
  assert.equal(res.existingCount, 2);
  assert.equal(res.newCount, 0);
});

test('match MISS: an unknown value creates a brand-new record', () => {
  const { rel, entities } = makeWorld();
  const beforeCustomers = entities.Customer.items.length;
  const beforeOrders = entities.Order.items.length;

  // 'Zoe' matches no Customer and 'Zoe' matches no Order → both segments miss
  // and create new records.
  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Zoe',
    [colIndex(rel, 1, 'customer')]: 'Zoe',
    [colIndex(rel, 1, 'total')]: 300,
  });
  const res = createVirtualRecord(rel, row, {
    0: { mode: 'match', matchColIdx: 1 }, // match Customer by name (miss)
    1: { mode: 'match', matchColIdx: 1 }, // match Order by customer (miss)
  });

  assert.equal(res.ok, true);

  // One new row per source relation.
  assert.equal(entities.Customer.items.length, beforeCustomers + 1);
  assert.equal(entities.Order.items.length, beforeOrders + 1);

  const newCustomer = entities.Customer.items[entities.Customer.items.length - 1];
  const newOrder = entities.Order.items[entities.Order.items.length - 1];
  assert.equal(newCustomer[1], 'Zoe');
  assert.equal(newOrder[1], 'Zoe'); // join propagated from the new base
  assert.equal(newOrder[2], 300);

  // created[] flags: both new, neither matched.
  assert.equal(res.created[0].existing, false);
  assert.equal(res.created[0].matched, false);
  assert.equal(res.created[1].existing, false);
  assert.equal(res.created[1].matched, false);

  assert.equal(res.matchedCount, 0);
  assert.equal(res.newCount, 2);
  assert.equal(res.existingCount, 0);
});

test('empty match value falls back to creating a new record', () => {
  const { rel, entities } = makeWorld();
  const beforeCustomers = entities.Customer.items.length;
  const beforeOrders = entities.Order.items.length;

  // An empty Customer.name never matches even though 'Alice'/'Bob' exist; the
  // segment must fall through to create. Order also misses (empty) → both new,
  // so the empty base name is not overwritten by a join from an existing record.
  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: '',
    [colIndex(rel, 1, 'customer')]: '',
    [colIndex(rel, 1, 'total')]: 42,
  });
  const res = createVirtualRecord(rel, row, {
    0: { mode: 'match', matchColIdx: 1 },
    1: { mode: 'match', matchColIdx: 1 },
  });

  assert.equal(res.ok, true);

  // No existing Alice/Bob was matched; a new (empty-name) Customer was created.
  assert.equal(entities.Customer.items.length, beforeCustomers + 1);
  assert.equal(entities.Order.items.length, beforeOrders + 1);

  const newCustomer = entities.Customer.items[entities.Customer.items.length - 1];
  assert.equal(newCustomer[1], '');

  assert.equal(res.created[0].existing, false);
  assert.equal(res.created[0].matched, false);
  assert.equal(res.matchedCount, 0);
  assert.equal(res.newCount, 2);
});

test('join-key link with a MATCHED right: FK written on new base (base ← matched)', () => {
  const { rel, entities } = makeWorld();
  const beforeCustomers = entities.Customer.items.length;
  const beforeOrders = entities.Order.items.length;
  const order10Before = entities.Order.items.find((r) => r[0] === 10).slice();

  // Base Customer is new; the Order segment matches the existing Order 10
  // (customer 'Alice'). The matched record is the source of truth, so the join
  // key must be copied onto the NEW base Customer, overwriting its form value.
  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Whatever', // overwritten by join propagation
    [colIndex(rel, 1, 'customer')]: 'Alice', // match value for Order
  });
  const res = createVirtualRecord(rel, row, {
    // segment 0 has no choice → new Customer.
    1: { mode: 'match', matchColIdx: 1 }, // match Order by customer → hit on 10
  });

  assert.equal(res.ok, true);

  // Only the base Customer is created; the matched Order is untouched.
  assert.equal(entities.Customer.items.length, beforeCustomers + 1);
  assert.equal(entities.Order.items.length, beforeOrders);
  assert.deepEqual(entities.Order.items.find((r) => r[0] === 10), order10Before);

  // New base Customer got its join key from the matched Order, not the form.
  const newCustomer = entities.Customer.items[entities.Customer.items.length - 1];
  assert.equal(newCustomer[1], 'Alice');

  assert.equal(res.created[0].existing, false); // new base
  assert.equal(res.created[0].matched, false);
  assert.equal(res.created[1].existing, true); // matched right
  assert.equal(res.created[1].matched, true);
  assert.equal(res.created[1].recordId, 10);

  assert.equal(res.matchedCount, 1);
  assert.equal(res.newCount, 1);
  assert.equal(res.existingCount, 1);
});

test('join-key link with a NEW right: FK written on new right (right ← base)', () => {
  const { rel, entities } = makeWorld();
  const beforeOrders = entities.Order.items.length;
  const aliceBefore = entities.Customer.items.find((r) => r[0] === 1).slice();

  // Base is an existing Customer (Alice, id 1). The Order segment matches
  // nothing → a new Order is created and the base is the source of truth, so the
  // join key must be copied onto the NEW Order.
  const row = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'no-such-customer', // miss → new Order
    [colIndex(rel, 1, 'total')]: 777,
  });
  const res = createVirtualRecord(rel, row, {
    0: { mode: 'existing', recordId: 1 }, // existing base Customer
    1: { mode: 'match', matchColIdx: 1 }, // match Order by customer → miss
  });

  assert.equal(res.ok, true);

  // Existing base Customer untouched; one new Order created.
  assert.deepEqual(entities.Customer.items.find((r) => r[0] === 1), aliceBefore);
  assert.equal(entities.Order.items.length, beforeOrders + 1);

  // New Order's join key came from the existing base Customer.
  const newOrder = entities.Order.items[entities.Order.items.length - 1];
  assert.equal(newOrder[1], 'Alice');
  assert.equal(newOrder[2], 777);

  assert.equal(res.created[0].existing, true); // existing base
  assert.equal(res.created[0].matched, false);
  assert.equal(res.created[1].existing, false); // new right
  assert.equal(res.created[1].matched, false);

  assert.equal(res.matchedCount, 0);
  assert.equal(res.newCount, 1);
  assert.equal(res.existingCount, 1);
});
