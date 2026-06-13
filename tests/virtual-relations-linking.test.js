/**
 * Tests for per-segment "create new" vs "use existing" linking when adding a row
 * to a VIRTUAL (editable join) relation — client/src/core/virtual-relations.js.
 *
 * A virtual relation joins two source relations (Customer ⋈ Order on
 * Customer.name == Order.customer). Adding a composite row resolves EACH source
 * segment independently: it can create a brand-new record, or link to an
 * already-existing one via `segmentChoices[segmentId] = { mode:'existing', recordId }`.
 *
 * The branches locked down here:
 *   - both-new (legacy): a fresh record is created in every segment and the join
 *     column is propagated from the base onto the new segment record;
 *   - new-base + existing-right: the existing right record is NOT mutated; the FK
 *     (join column) is written onto the NEW base record so it matches;
 *   - existing-base + new-right: the existing base record is NOT mutated; the FK
 *     is written onto the NEW right record;
 *   - both-existing: neither source record is mutated and no new rows are added;
 *   - missing/invalid recordId: returns { ok:false, reason:'record_missing' }
 *     with no side effects;
 *   - getVirtualSegmentChoices returns an { id, label } per source record.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  setVirtualRelationsDeps,
  buildVirtualRelationFromPipeline,
  createVirtualRecord,
  getVirtualSegmentChoices,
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
 * Creates a fresh Customer ⋈ Order virtual relation (with its own source data)
 * and wires the module deps to those entities. Returns { rel, entities }.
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

test('getVirtualSegmentChoices returns id + label per source record', () => {
  const { rel } = makeWorld();
  const choices = getVirtualSegmentChoices(rel);

  assert.equal(choices.length, 2);

  const customerSeg = choices.find((c) => c.relationName === 'Customer');
  assert.deepEqual(customerSeg.records, [
    { id: 1, label: 'Alice' },
    { id: 2, label: 'Bob' },
  ]);

  // Order's label column is its first string-ish non-id column (customer).
  const orderSeg = choices.find((c) => c.relationName === 'Order');
  assert.deepEqual(orderSeg.records, [
    { id: 10, label: 'Alice' },
    { id: 20, label: 'Bob' },
  ]);
});

test('both-new: creates a record in every segment and propagates the join key', () => {
  const { rel, entities } = makeWorld();
  const beforeCustomers = entities.Customer.items.length;
  const beforeOrders = entities.Order.items.length;

  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Carol',
    [colIndex(rel, 1, 'customer')]: 'IGNORED', // overwritten by join propagation
    [colIndex(rel, 1, 'total')]: 300,
  });

  const res = createVirtualRecord(rel, row); // no segmentChoices = legacy both-new

  assert.equal(res.ok, true);
  assert.equal(res.newCount, 2);
  assert.equal(res.existingCount, 0);
  assert.equal(res.matchedCount, 0);

  // One new row added to each source relation.
  assert.equal(entities.Customer.items.length, beforeCustomers + 1);
  assert.equal(entities.Order.items.length, beforeOrders + 1);

  const newCustomer = entities.Customer.items[entities.Customer.items.length - 1];
  const newOrder = entities.Order.items[entities.Order.items.length - 1];
  assert.equal(newCustomer[1], 'Carol');
  // Join column on the new Order is set from the new Customer's name.
  assert.equal(newOrder[1], 'Carol');
  assert.equal(newOrder[2], 300);

  // Composite row appended to the virtual view.
  assert.equal(rel.items.length, 3);
});

test('new-base + existing-right: existing record untouched, FK set on new base', () => {
  const { rel, entities } = makeWorld();
  const beforeOrders = entities.Order.items.length;
  const existingOrderBefore = entities.Order.items.find((r) => r[0] === 10).slice();

  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'ShouldBeOverwritten',
  });
  const res = createVirtualRecord(rel, row, { 1: { mode: 'existing', recordId: 10 } });

  assert.equal(res.ok, true);
  assert.equal(res.newCount, 1);
  assert.equal(res.existingCount, 1);

  // No new Order created; the existing Order row is byte-for-byte unchanged.
  assert.equal(entities.Order.items.length, beforeOrders);
  assert.deepEqual(entities.Order.items.find((r) => r[0] === 10), existingOrderBefore);

  // The new Customer's join column was set from the existing Order, not the form.
  const newCustomer = entities.Customer.items[entities.Customer.items.length - 1];
  assert.equal(newCustomer[1], 'Alice');
});

test('existing-base + new-right: existing base untouched, FK set on new right', () => {
  const { rel, entities } = makeWorld();
  const beforeCustomers = entities.Customer.items.length;
  const existingCustomerBefore = entities.Customer.items.find((r) => r[0] === 1).slice();

  const row = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'IGNORED', // overwritten by join propagation
    [colIndex(rel, 1, 'total')]: 555,
  });
  const res = createVirtualRecord(rel, row, { 0: { mode: 'existing', recordId: 1 } });

  assert.equal(res.ok, true);
  assert.equal(res.newCount, 1);
  assert.equal(res.existingCount, 1);

  // No new Customer created; the existing Customer row is unchanged.
  assert.equal(entities.Customer.items.length, beforeCustomers);
  assert.deepEqual(entities.Customer.items.find((r) => r[0] === 1), existingCustomerBefore);

  // The new Order's join column came from the existing base Customer.
  const newOrder = entities.Order.items[entities.Order.items.length - 1];
  assert.equal(newOrder[1], 'Alice');
  assert.equal(newOrder[2], 555);
});

test('both-existing: neither source record is mutated and no rows are added', () => {
  const { rel, entities } = makeWorld();
  const customersBefore = entities.Customer.items.map((r) => r.slice());
  const ordersBefore = entities.Order.items.map((r) => r.slice());

  const res = createVirtualRecord(rel, makeRow(rel, {}), {
    0: { mode: 'existing', recordId: 1 },
    1: { mode: 'existing', recordId: 10 },
  });

  assert.equal(res.ok, true);
  assert.equal(res.newCount, 0);
  assert.equal(res.existingCount, 2);

  // Source relations are completely untouched.
  assert.deepEqual(entities.Customer.items, customersBefore);
  assert.deepEqual(entities.Order.items, ordersBefore);

  // The composite row still references the chosen existing records.
  assert.equal(rel.items.length, 3);
});

test('missing/invalid recordId returns { ok:false, reason:record_missing } with no side effects', () => {
  const { rel, entities } = makeWorld();
  const customersBefore = entities.Customer.items.length;
  const ordersBefore = entities.Order.items.length;
  const virtualRowsBefore = rel.items.length;

  // Choice on the base segment fails before any record is created.
  const res = createVirtualRecord(rel, makeRow(rel, {}), {
    0: { mode: 'existing', recordId: 999 },
  });

  assert.equal(res.ok, false);
  assert.equal(res.reason, 'record_missing');

  // Nothing was created in any source relation or the virtual view.
  assert.equal(entities.Customer.items.length, customersBefore);
  assert.equal(entities.Order.items.length, ordersBefore);
  assert.equal(rel.items.length, virtualRowsBefore);
});
