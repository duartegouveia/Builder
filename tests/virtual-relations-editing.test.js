/**
 * Tests for editing a shared record from a VIRTUAL (editable join) relation —
 * client/src/core/virtual-relations.js (writeBackVirtualCell,
 * countVirtualSharedImpact, getVirtualCellProvenance).
 *
 * A virtual relation joins Customer ⋈ Order on Customer.name == Order.customer.
 * When one Customer (Alice) has several Orders, the Alice Customer record is
 * SHARED across several composite rows. Editing a Customer cell must:
 *   - write the value back to the single source Customer record;
 *   - mirror that value into every composite row that shares the record
 *     (affectedRows == number of shared rows);
 *   - leave other source records / other source columns untouched;
 *   - be a no-op (affectedRows 0, no write) when the value is unchanged;
 *   - refuse id / derived / read-only columns with the right reason.
 *
 * countVirtualSharedImpact reports, before an edit, how many composite rows a
 * given cell's record touches.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  setVirtualRelationsDeps,
  buildVirtualRelationFromPipeline,
  writeBackVirtualCell,
  countVirtualSharedImpact,
  getVirtualCellProvenance,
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
 * Creates a fresh Customer ⋈ Order virtual relation where Alice owns TWO orders
 * (so the Alice Customer record is shared across two composite rows). Customer
 * carries a derived `tier` column and Order a read-only `note` column so the
 * editability guards can be exercised. Returns { rel, entities }.
 */
function makeWorld() {
  const Customer = {
    pot: 'relation',
    name: 'Customer',
    columns: {
      id: 'id',
      name: 'string',
      tier: { attribute_kind: ['string'], derived: true },
    },
    items: [
      [1, 'Alice', 'gold'],
      [2, 'Bob', 'silver'],
    ],
    log: [],
  };
  const Order = {
    pot: 'relation',
    name: 'Order',
    columns: {
      id: 'id',
      customer: 'string',
      total: 'number',
      note: { attribute_kind: ['string'], readonly: true },
    },
    items: [
      [10, 'Alice', 100, 'first'],
      [11, 'Alice', 150, 'second'],
      [20, 'Bob', 200, 'third'],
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

/** Finds the first composite row index whose segment-0 (Customer) record == id. */
function rowForCustomer(rel, customerId) {
  return rel._virtual.rowProv.findIndex(
    (rp) => rp[0] && String(rp[0].recordId) === String(customerId)
  );
}

test('writeBackVirtualCell writes the value back to the correct source record', () => {
  const { rel, entities } = makeWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const aliceRow = rowForCustomer(rel, 1);

  const res = writeBackVirtualCell(rel, aliceRow, nameCol, 'Alicia');

  assert.equal(res.ok, true);
  assert.equal(res.relationName, 'Customer');

  // The single Alice Customer record was updated; Bob is untouched.
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alicia');
  assert.equal(entities.Customer.items.find((r) => r[0] === 2)[1], 'Bob');

  // A writeback op was logged on the source relation.
  const logged = entities.Customer.log.find((o) => o.op === 'virtual_writeback');
  assert.ok(logged);
  assert.equal(logged.old, 'Alice');
  assert.equal(logged.new, 'Alicia');
});

test('the new value is mirrored into every virtual row sharing the record', () => {
  const { rel } = makeWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const aliceRow = rowForCustomer(rel, 1);

  const res = writeBackVirtualCell(rel, aliceRow, nameCol, 'Alicia');

  // Alice owns two orders => two composite rows share the Customer record.
  assert.equal(res.affectedRows, 2);

  // Both Alice composite rows now show the new name in the Customer name column.
  const aliceRows = rel._virtual.rowProv
    .map((rp, i) => (rp[0] && String(rp[0].recordId) === '1' ? i : -1))
    .filter((i) => i >= 0);
  assert.equal(aliceRows.length, 2);
  for (const i of aliceRows) assert.equal(rel.items[i][nameCol], 'Alicia');

  // Bob's row is untouched.
  const bobRow = rowForCustomer(rel, 2);
  assert.equal(rel.items[bobRow][nameCol], 'Bob');
});

test('editing an Order cell only affects that single composite row', () => {
  const { rel, entities } = makeWorld();
  const totalCol = colIndex(rel, 1, 'total');
  // The Order #10 row (Alice's first order).
  const orderRow = rel._virtual.rowProv.findIndex(
    (rp) => rp[1] && String(rp[1].recordId) === '10'
  );

  const res = writeBackVirtualCell(rel, orderRow, totalCol, 999);

  assert.equal(res.ok, true);
  assert.equal(res.relationName, 'Order');
  assert.equal(res.affectedRows, 1);

  // Only Order #10 changed; #11 and #20 keep their totals.
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[2], 999);
  assert.equal(entities.Order.items.find((r) => r[0] === 11)[2], 150);
  assert.equal(entities.Order.items.find((r) => r[0] === 20)[2], 200);
});

test('an unchanged value is a no-op (affectedRows 0, source not rewritten)', () => {
  const { rel, entities } = makeWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const aliceRow = rowForCustomer(rel, 1);

  const res = writeBackVirtualCell(rel, aliceRow, nameCol, 'Alice');

  assert.equal(res.ok, true);
  assert.equal(res.affectedRows, 0);
  // No writeback op logged because nothing changed.
  assert.equal(entities.Customer.log.filter((o) => o.op === 'virtual_writeback').length, 0);
});

test('id columns are rejected with reason "id"', () => {
  const { rel, entities } = makeWorld();
  const idCol = colIndex(rel, 0, 'id');
  const aliceRow = rowForCustomer(rel, 1);

  const res = writeBackVirtualCell(rel, aliceRow, idCol, 42);

  assert.equal(res.ok, false);
  assert.equal(res.reason, 'id');
  // The source id is unchanged.
  assert.ok(entities.Customer.items.some((r) => r[0] === 1));
});

test('derived columns are rejected with reason "derived"', () => {
  const { rel, entities } = makeWorld();
  const tierCol = colIndex(rel, 0, 'tier');
  const aliceRow = rowForCustomer(rel, 1);

  const res = writeBackVirtualCell(rel, aliceRow, tierCol, 'platinum');

  assert.equal(res.ok, false);
  assert.equal(res.reason, 'derived');
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[2], 'gold');
});

test('read-only source columns are rejected with reason "source_readonly"', () => {
  const { rel, entities } = makeWorld();
  const noteCol = colIndex(rel, 1, 'note');
  const orderRow = rel._virtual.rowProv.findIndex(
    (rp) => rp[1] && String(rp[1].recordId) === '10'
  );

  const res = writeBackVirtualCell(rel, orderRow, noteCol, 'edited');

  assert.equal(res.ok, false);
  assert.equal(res.reason, 'source_readonly');
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[3], 'first');
});

test('countVirtualSharedImpact reports composite rows touched by an edit', () => {
  const { rel } = makeWorld();
  const nameCol = colIndex(rel, 0, 'name');

  // Alice's Customer record is shared by two composite rows.
  assert.equal(countVirtualSharedImpact(rel, rowForCustomer(rel, 1), nameCol), 2);
  // Bob's Customer record is used by a single composite row.
  assert.equal(countVirtualSharedImpact(rel, rowForCustomer(rel, 2), nameCol), 1);

  // An Order cell maps to exactly one composite row (each order is unique).
  const totalCol = colIndex(rel, 1, 'total');
  const orderRow = rel._virtual.rowProv.findIndex(
    (rp) => rp[1] && String(rp[1].recordId) === '10'
  );
  assert.equal(countVirtualSharedImpact(rel, orderRow, totalCol), 1);
});

test('countVirtualSharedImpact returns 0 for a non-editable cell', () => {
  const { rel } = makeWorld();
  const idCol = colIndex(rel, 0, 'id');
  assert.equal(countVirtualSharedImpact(rel, rowForCustomer(rel, 1), idCol), 0);
});

test('getVirtualCellProvenance resolves source record + reason for shared cells', () => {
  const { rel } = makeWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const aliceRow = rowForCustomer(rel, 1);

  const prov = getVirtualCellProvenance(rel, aliceRow, nameCol);
  assert.equal(prov.editable, true);
  assert.equal(prov.relationName, 'Customer');
  assert.equal(String(prov.recordId), '1');
  assert.equal(prov.sourceColName, 'name');

  // Derived column reports its reason and no record link.
  const tierProv = getVirtualCellProvenance(rel, aliceRow, colIndex(rel, 0, 'tier'));
  assert.equal(tierProv.editable, false);
  assert.equal(tierProv.reason, 'derived');
});
