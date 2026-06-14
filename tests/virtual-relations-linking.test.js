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
  deleteVirtualRecord,
  previewVirtualUpdate,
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

/* ---------------------------------------------------------------------------
 * createVirtualRecord — { mode:'match' } / upsert branch (file import)
 *
 * A segment can be resolved to an existing source record by matching the
 * imported value of one of its columns: `{ mode:'match', matchColIdx, update? }`.
 *   - a match HIT links the existing record (and, with update:true, overwrites
 *     its other mapped editable columns);
 *   - a match MISS, or an empty/blank match value, falls back to creating a new
 *     record;
 *   - a bare number choice is shorthand for `{ mode:'match', matchColIdx:n }`.
 * ------------------------------------------------------------------------- */

test('match hit links the existing record without mutating it (update:false)', () => {
  const { rel, entities } = makeWorld();
  const beforeOrders = entities.Order.items.length;
  const existingOrderBefore = entities.Order.items.find((r) => r[0] === 10).slice();

  // Match the Order segment by its `customer` column value 'Alice' (=> Order 10),
  // and supply a different total that must NOT be written because update is off.
  const row = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'Alice',
    [colIndex(rel, 1, 'total')]: 999,
  });
  const res = createVirtualRecord(rel, row, {
    1: { mode: 'match', matchColIdx: 1 },
  });

  assert.equal(res.ok, true);
  // Order matched (existing), Customer created new.
  assert.equal(res.matchedCount, 1);
  assert.equal(res.existingCount, 1);
  assert.equal(res.newCount, 1);
  assert.equal(res.updatedCount, 0);
  assert.equal(res.created.find((c) => c.relationName === 'Order').matched, true);
  assert.equal(res.created.find((c) => c.relationName === 'Order').updated, false);

  // No new Order created; the matched Order row is byte-for-byte unchanged.
  assert.equal(entities.Order.items.length, beforeOrders);
  assert.deepEqual(entities.Order.items.find((r) => r[0] === 10), existingOrderBefore);

  // The new Customer's join column was set from the matched Order ('Alice').
  const newCustomer = entities.Customer.items[entities.Customer.items.length - 1];
  assert.equal(newCustomer[1], 'Alice');
});

test('match hit with update:true overwrites only the mapped editable columns', () => {
  const { rel, entities } = makeWorld();
  const beforeOrders = entities.Order.items.length;

  // Match Order 10 by `customer` and upsert a new total.
  const row = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'Alice',
    [colIndex(rel, 1, 'total')]: 999,
  });
  const res = createVirtualRecord(rel, row, {
    1: { mode: 'match', matchColIdx: 1, update: true },
  });

  assert.equal(res.ok, true);
  assert.equal(res.matchedCount, 1);
  assert.equal(res.updatedCount, 1);
  assert.equal(res.created.find((c) => c.relationName === 'Order').updated, true);

  // Still no new Order; the matched record was updated in place.
  assert.equal(entities.Order.items.length, beforeOrders);
  const order10 = entities.Order.items.find((r) => r[0] === 10);
  // Only the mapped editable column changed: id and the match key are untouched.
  assert.deepEqual(order10, [10, 'Alice', 999]);
});

test('match hit with update:true leaves unmapped (null) columns intact', () => {
  const { rel, entities } = makeWorld();
  const order10Before = entities.Order.items.find((r) => r[0] === 10).slice();

  // Match Order 10 but DON'T map `total` (left null) — nothing should change.
  const row = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'Alice',
  });
  const res = createVirtualRecord(rel, row, {
    1: { mode: 'match', matchColIdx: 1, update: true },
  });

  assert.equal(res.ok, true);
  assert.equal(res.matchedCount, 1);
  assert.equal(res.updatedCount, 0);
  assert.deepEqual(entities.Order.items.find((r) => r[0] === 10), order10Before);
});

test('match miss falls back to creating a new record', () => {
  const { rel, entities } = makeWorld();
  const beforeCustomers = entities.Customer.items.length;

  // Match the Customer segment by `name` 'Zoe' — no such customer exists.
  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Zoe',
    [colIndex(rel, 1, 'total')]: 300,
  });
  const res = createVirtualRecord(rel, row, {
    0: { mode: 'match', matchColIdx: 1 },
  });

  assert.equal(res.ok, true);
  // Nothing matched: a new Customer (and a new Order) were created.
  assert.equal(res.matchedCount, 0);
  assert.equal(res.existingCount, 0);
  assert.equal(res.newCount, 2);

  assert.equal(entities.Customer.items.length, beforeCustomers + 1);
  const newCustomer = entities.Customer.items[entities.Customer.items.length - 1];
  assert.equal(newCustomer[1], 'Zoe');
  // Join key propagated onto the new Order.
  const newOrder = entities.Order.items[entities.Order.items.length - 1];
  assert.equal(newOrder[1], 'Zoe');
});

test('empty match value falls back to creating a new record', () => {
  const { rel, entities } = makeWorld();
  const beforeCustomers = entities.Customer.items.length;

  // A blank match value is treated as a miss → create new.
  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: '',
    [colIndex(rel, 1, 'total')]: 300,
  });
  const res = createVirtualRecord(rel, row, {
    0: { mode: 'match', matchColIdx: 1 },
  });

  assert.equal(res.ok, true);
  assert.equal(res.matchedCount, 0);
  assert.equal(res.newCount, 2);
  assert.equal(entities.Customer.items.length, beforeCustomers + 1);
});

test('bare-number choice is treated as a match column index (backward compat)', () => {
  const { rel, entities } = makeWorld();
  const beforeCustomers = entities.Customer.items.length;
  const existingCustomerBefore = entities.Customer.items.find((r) => r[0] === 2).slice();

  // `{ 0: 1 }` == `{ 0: { mode:'match', matchColIdx:1 } }`: match Customer by name.
  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Bob',
    [colIndex(rel, 1, 'total')]: 400,
  });
  const res = createVirtualRecord(rel, row, { 0: 1 });

  assert.equal(res.ok, true);
  assert.equal(res.matchedCount, 1);
  assert.equal(res.existingCount, 1);
  assert.equal(res.newCount, 1);

  // Customer 2 ('Bob') was matched, not mutated, and no new Customer was added.
  assert.equal(entities.Customer.items.length, beforeCustomers);
  assert.deepEqual(entities.Customer.items.find((r) => r[0] === 2), existingCustomerBefore);
  // The new Order's join column came from the matched Customer.
  const newOrder = entities.Order.items[entities.Order.items.length - 1];
  assert.equal(newOrder[1], 'Bob');
  assert.equal(newOrder[2], 400);
});

/* ---------------------------------------------------------------------------
 * createVirtualRecord — overwriteAllow allowlist (overwrite-confirm dialog)
 *
 * The import overwrite-confirmation dialog lets the user untick specific
 * (record, field) pairs they don't want changed. That choice is enforced by the
 * `overwriteAllow` Set argument of createVirtualRecord: when supplied, a matched
 * record's column is overwritten ONLY if its overwriteKey is present in the set.
 * The allowlist gates in-place overwrites ONLY — it never blocks new-record
 * creation or join linking. Keys are always rebuilt via `overwriteKey` (never
 * read back from NUL-separated DOM attributes).
 * ------------------------------------------------------------------------- */

test('overwriteAllow containing the column key DOES update the matched record', () => {
  const { rel, entities } = makeWorld();
  const beforeOrders = entities.Order.items.length;

  // Match Order 10 by `customer` and upsert a new total — with the column's key
  // present in the allowlist, the overwrite is permitted.
  const row = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'Alice',
    [colIndex(rel, 1, 'total')]: 999,
  });
  const allow = new Set([overwriteKey('Order', 10, 'total')]);
  const res = createVirtualRecord(
    rel,
    row,
    { 1: { mode: 'match', matchColIdx: 1, update: true } },
    allow
  );

  assert.equal(res.ok, true);
  assert.equal(res.matchedCount, 1);
  assert.equal(res.updatedCount, 1);
  assert.equal(res.created.find((c) => c.relationName === 'Order').updated, true);

  // No new Order; the matched record was updated in place to the allowed value.
  assert.equal(entities.Order.items.length, beforeOrders);
  assert.deepEqual(entities.Order.items.find((r) => r[0] === 10), [10, 'Alice', 999]);
});

test('empty overwriteAllow SKIPS the deselected column and leaves the record unmutated', () => {
  const { rel, entities } = makeWorld();
  const beforeOrders = entities.Order.items.length;
  const order10Before = entities.Order.items.find((r) => r[0] === 10).slice();

  // Same upsert, but the user deselected the field: an empty allowlist means the
  // changed column is skipped and the record stays byte-for-byte unchanged.
  const row = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'Alice',
    [colIndex(rel, 1, 'total')]: 999,
  });
  const res = createVirtualRecord(
    rel,
    row,
    { 1: { mode: 'match', matchColIdx: 1, update: true } },
    new Set()
  );

  assert.equal(res.ok, true);
  // Still matched/linked, but nothing was overwritten.
  assert.equal(res.matchedCount, 1);
  assert.equal(res.updatedCount, 0);
  assert.equal(res.created.find((c) => c.relationName === 'Order').updated, false);

  assert.equal(entities.Order.items.length, beforeOrders);
  assert.deepEqual(entities.Order.items.find((r) => r[0] === 10), order10Before);
});

test('overwriteAllow gates overwrites only — new-record creation and linking still happen', () => {
  const { rel, entities } = makeWorld();
  const beforeCustomers = entities.Customer.items.length;
  const order10Before = entities.Order.items.find((r) => r[0] === 10).slice();

  // Customer segment: match by `name` 'Zoe' → miss → create a NEW Customer.
  // Order segment: match by `customer` 'Alice' → hit Order 10, upsert total, but
  // with an EMPTY allowlist (the user deselected the field).
  const row = makeRow(rel, {
    [colIndex(rel, 0, 'name')]: 'Zoe',
    [colIndex(rel, 1, 'customer')]: 'Alice',
    [colIndex(rel, 1, 'total')]: 999,
  });
  const res = createVirtualRecord(
    rel,
    row,
    {
      0: { mode: 'match', matchColIdx: 1 }, // Customer by name → miss → new
      1: { mode: 'match', matchColIdx: 1, update: true }, // Order by customer → hit
    },
    new Set() // empty allowlist must NOT block creation/linking
  );

  assert.equal(res.ok, true);

  // The new Customer was created despite the empty allowlist...
  assert.equal(res.newCount, 1);
  assert.equal(entities.Customer.items.length, beforeCustomers + 1);
  const newCustomer = entities.Customer.items[entities.Customer.items.length - 1];
  // ...and linking still propagated the join key from the matched Order onto it.
  assert.equal(newCustomer[1], 'Alice');

  // The matched Order was linked but its deselected column was NOT overwritten.
  assert.equal(res.matchedCount, 1);
  assert.equal(res.updatedCount, 0);
  assert.deepEqual(entities.Order.items.find((r) => r[0] === 10), order10Before);
});

/* ---------------------------------------------------------------------------
 * overwriteAllow — PER-COLUMN granularity on the SAME record
 *
 * The single-editable-column makeWorld harness can only prove the allowlist
 * fully allows or fully blocks one column. To prove the allowlist is keyed by
 * (record, COLUMN) — and not just by record — a segment needs two or more
 * overwritable, non-key columns. makeMultiColWorld gives Order a second editable
 * column (`status`) so a single matched record can have field A allowed while
 * field B is denied. A regression that dropped the column part of overwriteKey
 * (overwriting every field once any one is allowed) would fail these.
 * ------------------------------------------------------------------------- */

/**
 * Customer ⋈ Order where Order has TWO overwritable non-key columns (`total`
 * and `status`) beyond its match key (`customer`). Lets a single matched Order
 * record allow one field while denying the other.
 */
function makeMultiColWorld() {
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
    columns: { id: 'id', customer: 'string', total: 'number', status: 'string' },
    items: [
      [10, 'Alice', 100, 'open'],
      [20, 'Bob', 200, 'open'],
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

test('overwriteAllow with only ONE column key overwrites that field and leaves the sibling field untouched', () => {
  const { rel, entities } = makeMultiColWorld();
  const beforeOrders = entities.Order.items.length;

  // Match Order 10 by `customer` ('Alice') and upsert BOTH editable columns:
  // total 100 -> 999 and status 'open' -> 'closed'.
  const row = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'Alice',
    [colIndex(rel, 1, 'total')]: 999,
    [colIndex(rel, 1, 'status')]: 'closed',
  });

  // The user allowed ONLY `total` for Order 10 (status was deselected). Keys are
  // rebuilt via overwriteKey(relation, recordId, column) — never read from DOM.
  const allow = new Set([overwriteKey('Order', 10, 'total')]);
  const res = createVirtualRecord(
    rel,
    row,
    { 1: { mode: 'match', matchColIdx: 1, update: true } },
    allow
  );

  assert.equal(res.ok, true);
  assert.equal(res.matchedCount, 1);
  assert.equal(res.updatedCount, 1);
  assert.equal(res.created.find((c) => c.relationName === 'Order').updated, true);

  // No new Order; only the allowed column changed. `status` is left as it was —
  // this is what fails if overwriteKey's column part is ignored.
  assert.equal(entities.Order.items.length, beforeOrders);
  assert.deepEqual(entities.Order.items.find((r) => r[0] === 10), [10, 'Alice', 999, 'open']);
});

test('overwriteAllow with the OTHER column key flips which field is overwritten', () => {
  const { rel, entities } = makeMultiColWorld();

  // Same dual-column upsert, but this time only `status` is allowed (total denied).
  const row = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'Alice',
    [colIndex(rel, 1, 'total')]: 999,
    [colIndex(rel, 1, 'status')]: 'closed',
  });
  const allow = new Set([overwriteKey('Order', 10, 'status')]);
  const res = createVirtualRecord(
    rel,
    row,
    { 1: { mode: 'match', matchColIdx: 1, update: true } },
    allow
  );

  assert.equal(res.ok, true);
  assert.equal(res.matchedCount, 1);
  assert.equal(res.updatedCount, 1);

  // Only `status` changed; `total` is left at its original value.
  assert.deepEqual(entities.Order.items.find((r) => r[0] === 10), [10, 'Alice', 100, 'closed']);
});

test('overwriteAllow with BOTH column keys overwrites both fields on the same record', () => {
  const { rel, entities } = makeMultiColWorld();

  const row = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'Alice',
    [colIndex(rel, 1, 'total')]: 999,
    [colIndex(rel, 1, 'status')]: 'closed',
  });
  const allow = new Set([
    overwriteKey('Order', 10, 'total'),
    overwriteKey('Order', 10, 'status'),
  ]);
  const res = createVirtualRecord(
    rel,
    row,
    { 1: { mode: 'match', matchColIdx: 1, update: true } },
    allow
  );

  assert.equal(res.ok, true);
  assert.equal(res.updatedCount, 1);
  // Both allowed columns were written.
  assert.deepEqual(entities.Order.items.find((r) => r[0] === 10), [10, 'Alice', 999, 'closed']);
});

/* ---------------------------------------------------------------------------
 * deleteVirtualRecord
 *
 * Built around a Order ⋈ Customer join (base = Order, related = Customer) on
 * Order.customer == Customer.name. Two orders (10, 11) share the customer
 * 'Alice' so the Customer 'Alice' record is referenced by TWO composite rows,
 * while Customer 'Bob' is referenced by a single row. This lets us exercise:
 *   - the base (segment 0) record is always deleted;
 *   - a related record shared by another virtual row is NOT deleted;
 *   - a related record referenced by no other row IS deleted.
 * ------------------------------------------------------------------------- */

/**
 * Creates a fresh Order ⋈ Customer virtual relation where two orders share one
 * customer, and wires the module deps to those entities. Returns { rel, entities }.
 *
 * Virtual rows (in order):
 *   row 0: Order 10 (Alice) ⋈ Customer 1 (Alice)   <- shares Customer 1 with row 1
 *   row 1: Order 11 (Alice) ⋈ Customer 1 (Alice)   <- shares Customer 1 with row 0
 *   row 2: Order 20 (Bob)   ⋈ Customer 2 (Bob)     <- Customer 2 referenced once
 */
function makeSharedWorld() {
  const Order = {
    pot: 'relation',
    name: 'Order',
    columns: { id: 'id', customer: 'string', total: 'number' },
    items: [
      [10, 'Alice', 100],
      [11, 'Alice', 150],
      [20, 'Bob', 200],
    ],
    log: [],
  };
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
  const entities = { Order, Customer };

  setVirtualRelationsDeps({
    getAllEntities: () => entities,
    resolveAttColumns,
  });

  const pipeline = [
    {
      type: 'join',
      joinType: 'inner',
      withRelation: 'Customer',
      onColumns: [{ left: 1, right: 1 }], // Order.customer <-> Customer.name
    },
  ];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Order), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

test('deleteVirtualRecord: base segment record is always deleted', () => {
  const { rel, entities } = makeSharedWorld();

  const res = deleteVirtualRecord(rel, 0); // row 0 = Order 10 ⋈ Customer 1

  assert.equal(res.ok, true);
  // The base Order record is among the deleted records.
  assert.ok(res.deleted.some((d) => d.relationName === 'Order' && d.recordId === 10));
  // Order 10 is gone from the source relation.
  assert.equal(entities.Order.items.some((r) => r[0] === 10), false);
  assert.equal(entities.Order.items.length, 2);
});

test('deleteVirtualRecord: a related record shared by another virtual row is NOT deleted', () => {
  const { rel, entities } = makeSharedWorld();

  // row 0 and row 1 both reference Customer 1; deleting row 0 must keep it.
  const res = deleteVirtualRecord(rel, 0);

  assert.equal(res.ok, true);
  // Customer 1 is NOT in the deleted list and remains in the source relation.
  assert.equal(res.deleted.some((d) => d.relationName === 'Customer'), false);
  assert.equal(entities.Customer.items.some((r) => r[0] === 1), true);
  assert.equal(entities.Customer.items.length, 2);
});

test('deleteVirtualRecord: a related record referenced by no other row IS deleted', () => {
  const { rel, entities } = makeSharedWorld();

  // row 2 = Order 20 ⋈ Customer 2; Customer 2 is referenced by no other row.
  const res = deleteVirtualRecord(rel, 2);

  assert.equal(res.ok, true);
  // Both the base Order and the now-orphaned Customer are deleted.
  assert.ok(res.deleted.some((d) => d.relationName === 'Order' && d.recordId === 20));
  assert.ok(res.deleted.some((d) => d.relationName === 'Customer' && d.recordId === 2));
  assert.equal(entities.Order.items.some((r) => r[0] === 20), false);
  assert.equal(entities.Customer.items.some((r) => r[0] === 2), false);
  assert.equal(entities.Customer.items.length, 1);
});

test('deleteVirtualRecord: composite row + provenance are removed from the virtual view', () => {
  const { rel } = makeSharedWorld();
  const rowsBefore = rel.items.length;
  const provBefore = rel._virtual.rowProv.length;

  const res = deleteVirtualRecord(rel, 0);

  assert.equal(res.ok, true);
  // The composite row and its provenance entry are both dropped.
  assert.equal(rel.items.length, rowsBefore - 1);
  assert.equal(rel._virtual.rowProv.length, provBefore - 1);
  // The remaining rows are the ones we did not delete (Order 11 and Order 20).
  const remainingOrderIds = rel._virtual.rowProv.map((p) => p[0].recordId);
  assert.deepEqual(remainingOrderIds, [11, 20]);
});

test('deleteVirtualRecord: invalid rowIdx returns { ok:false, reason:no_row }', () => {
  const { rel, entities } = makeSharedWorld();
  const ordersBefore = entities.Order.items.length;
  const customersBefore = entities.Customer.items.length;
  const rowsBefore = rel.items.length;

  const res = deleteVirtualRecord(rel, 99);

  assert.equal(res.ok, false);
  assert.equal(res.reason, 'no_row');
  // Nothing was deleted anywhere.
  assert.equal(entities.Order.items.length, ordersBefore);
  assert.equal(entities.Customer.items.length, customersBefore);
  assert.equal(rel.items.length, rowsBefore);
});

/* ---------------------------------------------------------------------------
 * deleteVirtualRecord — unmatched (empty) sides from LEFT / RIGHT joins
 *
 * Inner joins only ever produce composite rows with a record on BOTH sides.
 * Outer joins can produce a row where one segment's provenance is null:
 *   - LEFT join: a base/left record with no matching right → right prov is null.
 *   - RIGHT join: a right record with no matching base/left → segment 0 (base)
 *     prov is null.
 * deleteVirtualRecord skips segments whose provenance/recordId is null. These
 * two builders + tests lock down that branch so an empty-side row deletes the
 * present side cleanly and never errors on the null segment.
 * ------------------------------------------------------------------------- */

/**
 * LEFT join Customer ⋈ Order on Customer.name == Order.customer where one
 * customer (Carol) has no order. Virtual rows (in order):
 *   row 0: Customer 1 (Alice) ⋈ Order 10 (Alice)   <- both sides present
 *   row 1: Customer 3 (Carol) ⋈ <unmatched>        <- right (segment 1) is null
 */
function makeLeftJoinWorld() {
  const Customer = {
    pot: 'relation',
    name: 'Customer',
    columns: { id: 'id', name: 'string' },
    items: [
      [1, 'Alice'],
      [3, 'Carol'],
    ],
    log: [],
  };
  const Order = {
    pot: 'relation',
    name: 'Order',
    columns: { id: 'id', customer: 'string', total: 'number' },
    items: [
      [10, 'Alice', 100],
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
      joinType: 'left',
      withRelation: 'Order',
      onColumns: [{ left: 1, right: 1 }], // Customer.name <-> Order.customer
    },
  ];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Customer), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

/**
 * RIGHT join Customer ⋈ Order on Customer.name == Order.customer where one
 * order (Zoe's) has no customer. Virtual rows (in order):
 *   row 0: Customer 1 (Alice) ⋈ Order 10 (Alice)   <- both sides present
 *   row 1: <unmatched> ⋈ Order 30 (Zoe)            <- base (segment 0) is null
 */
function makeRightJoinWorld() {
  const Customer = {
    pot: 'relation',
    name: 'Customer',
    columns: { id: 'id', name: 'string' },
    items: [
      [1, 'Alice'],
    ],
    log: [],
  };
  const Order = {
    pot: 'relation',
    name: 'Order',
    columns: { id: 'id', customer: 'string', total: 'number' },
    items: [
      [10, 'Alice', 100],
      [30, 'Zoe', 300],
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
      joinType: 'right',
      withRelation: 'Order',
      onColumns: [{ left: 1, right: 1 }], // Customer.name <-> Order.customer
    },
  ];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Customer), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

test('deleteVirtualRecord: LEFT join row with unmatched right side deletes only the base record', () => {
  const { rel, entities } = makeLeftJoinWorld();

  // Sanity: row 1 is the unmatched Carol row whose right provenance is null.
  assert.equal(rel._virtual.rowProv[1][0].recordId, 3);
  assert.equal(rel._virtual.rowProv[1][1], null);

  const ordersBefore = entities.Order.items.length;
  const res = deleteVirtualRecord(rel, 1);

  assert.equal(res.ok, true);
  // Only the base Customer record is deleted; the null right segment is skipped.
  assert.deepEqual(res.deleted, [{ relationName: 'Customer', recordId: 3 }]);
  assert.equal(entities.Customer.items.some((r) => r[0] === 3), false);
  // No Order was touched (there was no right record to delete).
  assert.equal(entities.Order.items.length, ordersBefore);

  // The composite row + provenance are removed; only the Alice row remains.
  assert.equal(rel.items.length, 1);
  assert.equal(rel._virtual.rowProv.length, 1);
  assert.equal(rel._virtual.rowProv[0][0].recordId, 1);
});

test('deleteVirtualRecord: RIGHT join row with null base side skips it and deletes the related record', () => {
  const { rel, entities } = makeRightJoinWorld();

  // Sanity: row 1 is the unmatched Zoe order whose base (segment 0) prov is null.
  assert.equal(rel._virtual.rowProv[1][0], null);
  assert.equal(rel._virtual.rowProv[1][1].recordId, 30);

  const customersBefore = entities.Customer.items.length;
  const res = deleteVirtualRecord(rel, 1);

  assert.equal(res.ok, true);
  // The empty base segment is skipped; the unshared related Order IS deleted.
  assert.deepEqual(res.deleted, [{ relationName: 'Order', recordId: 30 }]);
  assert.equal(entities.Order.items.some((r) => r[0] === 30), false);
  // No Customer was touched (the base segment was empty).
  assert.equal(entities.Customer.items.length, customersBefore);

  // The composite row + provenance are removed; only the Alice row remains.
  assert.equal(rel.items.length, 1);
  assert.equal(rel._virtual.rowProv.length, 1);
  assert.equal(rel._virtual.rowProv[0][1].recordId, 10);
});

/* ---------------------------------------------------------------------------
 * deleteVirtualRecord — OUTER join row sharing a present related record
 *
 * Task #371 covered deleting the *present* side of an outer-join row whose
 * other side is empty (null provenance). The complementary case is an OUTER
 * (LEFT/RIGHT) join where a row's present related record is ALSO referenced by
 * another, matched virtual row. deleteVirtualRecord must DISASSOCIATE (keep)
 * that shared related record rather than delete it — even though the same join
 * also produced an unmatched/empty-side row. A regression here would silently
 * delete a record still in use by another row.
 * ------------------------------------------------------------------------- */

/**
 * LEFT join Order ⋈ Customer on Order.customer == Customer.name where two orders
 * share a single customer AND one order has no matching customer.
 * Virtual rows (in order):
 *   row 0: Order 10 (Alice)  ⋈ Customer 1 (Alice)   <- shares Customer 1 with row 1
 *   row 1: Order 11 (Alice)  ⋈ Customer 1 (Alice)   <- shares Customer 1 with row 0
 *   row 2: Order 99 (Nobody) ⋈ <unmatched>          <- right (segment 1) is null
 */
function makeLeftJoinSharedWorld() {
  const Order = {
    pot: 'relation',
    name: 'Order',
    columns: { id: 'id', customer: 'string', total: 'number' },
    items: [
      [10, 'Alice', 100],
      [11, 'Alice', 150],
      [99, 'Nobody', 999],
    ],
    log: [],
  };
  const Customer = {
    pot: 'relation',
    name: 'Customer',
    columns: { id: 'id', name: 'string' },
    items: [
      [1, 'Alice'],
    ],
    log: [],
  };
  const entities = { Order, Customer };

  setVirtualRelationsDeps({
    getAllEntities: () => entities,
    resolveAttColumns,
  });

  const pipeline = [
    {
      type: 'join',
      joinType: 'left',
      withRelation: 'Customer',
      onColumns: [{ left: 1, right: 1 }], // Order.customer <-> Customer.name
    },
  ];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Order), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

test('deleteVirtualRecord: LEFT join row sharing a related record keeps that record for the other row', () => {
  const { rel, entities } = makeLeftJoinSharedWorld();

  // Sanity: rows 0 and 1 both reference Customer 1; row 2 has a null right side.
  assert.equal(rel._virtual.rowProv[0][1].recordId, 1);
  assert.equal(rel._virtual.rowProv[1][1].recordId, 1);
  assert.equal(rel._virtual.rowProv[2][1], null);

  // Delete one of the two sharing rows (row 0).
  const res = deleteVirtualRecord(rel, 0);

  assert.equal(res.ok, true);
  // Only the base Order segment is deleted; the shared Customer is disassociated.
  assert.deepEqual(res.deleted, [{ relationName: 'Order', recordId: 10 }]);
  assert.equal(res.deleted.some((d) => d.relationName === 'Customer'), false);

  // The shared Customer record remains in the source relation, intact.
  assert.equal(entities.Customer.items.some((r) => r[0] === 1), true);
  assert.equal(entities.Customer.items.length, 1);
  // The deleted base Order is gone; the other two orders remain.
  assert.equal(entities.Order.items.some((r) => r[0] === 10), false);
  assert.deepEqual(entities.Order.items.map((r) => r[0]), [11, 99]);

  // The composite row + provenance for the deleted row are removed.
  assert.equal(rel.items.length, 2);
  assert.equal(rel._virtual.rowProv.length, 2);
  // The still-sharing row (Order 11 ⋈ Customer 1) and the unmatched row remain.
  assert.deepEqual(rel._virtual.rowProv.map((p) => p[0].recordId), [11, 99]);
  assert.equal(rel._virtual.rowProv[0][1].recordId, 1);
  assert.equal(rel._virtual.rowProv[1][1], null);
});

/* ---------------------------------------------------------------------------
 * deleteVirtualRecord — RIGHT join row sharing a present BASE (segment 0) record
 *
 * The shared-record protection above (LEFT join) keeps a shared RELATED record
 * (segment 1) alive for the other rows that still reference it. The symmetric
 * RIGHT-join case puts the SHARED record on the BASE (segment 0) side instead:
 * two right records match the same base record, so two composite rows reference
 * it, and a third right record matches no base (empty-base row).
 *
 * A shared BASE record is now protected exactly like a shared related record:
 * deleting one sharing row DISASSOCIATES (keeps) the base record because another
 * row still references it, so the surviving row is never left pointing at a
 * deleted record. Only the now-orphaned related record (referenced by no other
 * row) is removed. This test locks that intended behavior.
 * ------------------------------------------------------------------------- */

/**
 * RIGHT join Customer ⋈ Order on Customer.name == Order.customer where two orders
 * share a single customer AND one order has no matching customer.
 * Virtual rows (in order):
 *   row 0: Customer 1 (Alice) ⋈ Order 10 (Alice)   <- shares base Customer 1 with row 1
 *   row 1: Customer 1 (Alice) ⋈ Order 11 (Alice)   <- shares base Customer 1 with row 0
 *   row 2: <unmatched>        ⋈ Order 30 (Zoe)     <- base (segment 0) is null
 */
function makeRightJoinSharedWorld() {
  const Customer = {
    pot: 'relation',
    name: 'Customer',
    columns: { id: 'id', name: 'string' },
    items: [
      [1, 'Alice'],
    ],
    log: [],
  };
  const Order = {
    pot: 'relation',
    name: 'Order',
    columns: { id: 'id', customer: 'string', total: 'number' },
    items: [
      [10, 'Alice', 100],
      [11, 'Alice', 150],
      [30, 'Zoe', 300],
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
      joinType: 'right',
      withRelation: 'Order',
      onColumns: [{ left: 1, right: 1 }], // Customer.name <-> Order.customer
    },
  ];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Customer), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

test('deleteVirtualRecord: RIGHT join row keeps the shared BASE record for the other row', () => {
  const { rel, entities } = makeRightJoinSharedWorld();

  // Sanity: rows 0 and 1 both reference base Customer 1; row 2 has a null base.
  assert.equal(rel._virtual.rowProv[0][0].recordId, 1);
  assert.equal(rel._virtual.rowProv[1][0].recordId, 1);
  assert.equal(rel._virtual.rowProv[2][0], null);

  // Delete one of the two sharing rows (row 0).
  const res = deleteVirtualRecord(rel, 0);

  assert.equal(res.ok, true);
  // The shared BASE Customer is DISASSOCIATED (kept) because row 1 still
  // references it; only the now-orphaned Order 10 (referenced by no other row)
  // is deleted.
  assert.deepEqual(res.deleted, [{ relationName: 'Order', recordId: 10 }]);
  assert.equal(res.deleted.some((d) => d.relationName === 'Customer'), false);

  // The shared base Customer remains in the source relation, intact.
  assert.equal(entities.Customer.items.some((r) => r[0] === 1), true);
  assert.equal(entities.Customer.items.length, 1);
  // The orphaned Order 10 is gone; the other two orders remain.
  assert.equal(entities.Order.items.some((r) => r[0] === 10), false);
  assert.deepEqual(entities.Order.items.map((r) => r[0]), [11, 30]);

  // The composite row + provenance for the deleted row are removed.
  assert.equal(rel.items.length, 2);
  assert.equal(rel._virtual.rowProv.length, 2);
  // The remaining rows are the other sharing row (Order 11) and the empty-base row.
  assert.deepEqual(rel._virtual.rowProv.map((p) => p[1].recordId), [11, 30]);
  // The surviving sharing row STILL points at the live Customer 1 — no dangling
  // provenance — and the empty-base row keeps its null base.
  assert.equal(rel._virtual.rowProv[0][0].recordId, 1);
  assert.equal(entities.Customer.items.some((r) => r[0] === rel._virtual.rowProv[0][0].recordId), true);
  assert.equal(rel._virtual.rowProv[1][0], null);
});

/* ---------------------------------------------------------------------------
 * previewVirtualUpdate — dry-run of the upsert (match + update) branch
 *
 * Reuses the Customer ⋈ Order makeWorld harness. previewVirtualUpdate reports,
 * per source record, which fields a file import WOULD overwrite (old/new) WITHOUT
 * mutating anything. It must stay in lockstep with createVirtualRecord's upsert
 * rules: only { mode:'match', update:true } segments are considered; the id and
 * the match key are never reported; unmapped (null) and no-op (equal) columns
 * produce no change; a miss / empty value yields no entry.
 *
 * Order columns are id(0), customer(1), total(2); the join matches Order.customer
 * (idx 1) so we match the Order segment by idx 1 and preview changes to `total`.
 * ------------------------------------------------------------------------- */

/** Snapshot every source row so a test can assert nothing was mutated. */
function snapshotEntities(entities) {
  const snap = {};
  for (const [name, ent] of Object.entries(entities)) {
    snap[name] = ent.items.map((r) => r.slice());
  }
  return snap;
}

/** Asserts the live source rows match a previously taken snapshot exactly. */
function assertUnmutated(entities, snap) {
  for (const [name, rows] of Object.entries(snap)) {
    assert.deepEqual(entities[name].items, rows, `${name} was mutated`);
  }
}

test('previewVirtualUpdate: match hit with changed columns returns one {column, old, new} entry', () => {
  const { rel, entities } = makeWorld();
  const before = snapshotEntities(entities);

  // Match Order 10 by `customer` ('Alice') and change its total 100 -> 999.
  const row = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'Alice',
    [colIndex(rel, 1, 'total')]: 999,
  });
  const updates = previewVirtualUpdate(rel, row, { 1: { mode: 'match', matchColIdx: 1, update: true } });

  assert.equal(updates.length, 1);
  assert.equal(updates[0].relationName, 'Order');
  assert.equal(updates[0].recordId, 10);
  assert.deepEqual(updates[0].changes, [{ column: 'total', old: 100, new: 999 }]);

  // Pure dry-run: no source record was touched.
  assertUnmutated(entities, before);
});

test('previewVirtualUpdate: only { mode:match, update:true } segments are considered', () => {
  const { rel, entities } = makeWorld();
  const before = snapshotEntities(entities);

  const row = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'Alice',
    [colIndex(rel, 1, 'total')]: 999,
  });

  // update:false (link-only) -> no preview entry.
  assert.deepEqual(
    previewVirtualUpdate(rel, row, { 1: { mode: 'match', matchColIdx: 1, update: false } }),
    []
  );
  // update omitted -> no preview entry.
  assert.deepEqual(
    previewVirtualUpdate(rel, row, { 1: { mode: 'match', matchColIdx: 1 } }),
    []
  );
  // 'existing' mode is not an upsert -> no preview entry.
  assert.deepEqual(
    previewVirtualUpdate(rel, row, { 1: { mode: 'existing', recordId: 10 } }),
    []
  );
  // A bare-number choice is shorthand for match WITHOUT update -> no preview entry.
  assert.deepEqual(previewVirtualUpdate(rel, row, { 1: 1 }), []);

  assertUnmutated(entities, before);
});

test('previewVirtualUpdate: never reports the id or the match-key column', () => {
  const { rel, entities } = makeWorld();
  const before = snapshotEntities(entities);

  // Map the match key (customer) to the SAME value (no-op) and change total.
  // The match key, even if it differed, is excluded; here it is equal anyway.
  const row = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'Alice',
    [colIndex(rel, 1, 'total')]: 777,
  });
  const updates = previewVirtualUpdate(rel, row, { 1: { mode: 'match', matchColIdx: 1, update: true } });

  assert.equal(updates.length, 1);
  // Only `total` is reported — never `id`, never `customer` (the match key).
  const cols = updates[0].changes.map((c) => c.column);
  assert.deepEqual(cols, ['total']);
  assert.ok(!cols.includes('id'));
  assert.ok(!cols.includes('customer'));

  assertUnmutated(entities, before);
});

test('previewVirtualUpdate: unmapped (null) and no-op (equal) columns produce no changes', () => {
  const { rel, entities } = makeWorld();
  const before = snapshotEntities(entities);

  // total left null (unmapped) — Order 10 already has total 100, so nothing
  // would change. Only the match key is supplied.
  const unmappedRow = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'Alice',
  });
  assert.deepEqual(
    previewVirtualUpdate(rel, unmappedRow, { 1: { mode: 'match', matchColIdx: 1, update: true } }),
    []
  );

  // total mapped to its existing value (100) — a no-op, so no change reported.
  const noopRow = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'Alice',
    [colIndex(rel, 1, 'total')]: 100,
  });
  assert.deepEqual(
    previewVirtualUpdate(rel, noopRow, { 1: { mode: 'match', matchColIdx: 1, update: true } }),
    []
  );

  assertUnmutated(entities, before);
});

test('previewVirtualUpdate: a match miss or empty match value returns no entry', () => {
  const { rel, entities } = makeWorld();
  const before = snapshotEntities(entities);

  // Miss: no Order has customer 'Zoe'.
  const missRow = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'Zoe',
    [colIndex(rel, 1, 'total')]: 999,
  });
  assert.deepEqual(
    previewVirtualUpdate(rel, missRow, { 1: { mode: 'match', matchColIdx: 1, update: true } }),
    []
  );

  // Empty match value is treated as a miss.
  const emptyRow = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: '',
    [colIndex(rel, 1, 'total')]: 999,
  });
  assert.deepEqual(
    previewVirtualUpdate(rel, emptyRow, { 1: { mode: 'match', matchColIdx: 1, update: true } }),
    []
  );

  assertUnmutated(entities, before);
});

test('previewVirtualUpdate: the preview leaves the source records completely unmutated', () => {
  const { rel, entities } = makeWorld();
  const before = snapshotEntities(entities);
  const virtualRowsBefore = rel.items.length;

  // A would-change preview against Order 10.
  const row = makeRow(rel, {
    [colIndex(rel, 1, 'customer')]: 'Alice',
    [colIndex(rel, 1, 'total')]: 12345,
  });
  const updates = previewVirtualUpdate(rel, row, { 1: { mode: 'match', matchColIdx: 1, update: true } });

  // It DID find a would-be change...
  assert.equal(updates.length, 1);
  // ...but committed nothing: source rows AND the virtual view are untouched.
  assertUnmutated(entities, before);
  assert.equal(rel.items.length, virtualRowsBefore);
});
