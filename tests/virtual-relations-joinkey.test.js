/**
 * Tests for keeping a VIRTUAL (editable join) relation consistent when the cell
 * the join is BUILT ON (a join key) is edited —
 * client/src/core/virtual-relations.js (writeBackVirtualCell join-key cascade,
 * getVirtualJoinKeyLinks, describeVirtualJoinKeyEdit).
 *
 * Bug being fixed: editing a join-key cell (e.g. Customer.name when joined to
 * Order.customer) used to update only the source Customer record; the linked
 * Order's foreign-key column was left untouched, so the two records silently
 * stopped matching and the join went stale.
 *
 * Now the new value is cascaded into the paired join column on every linked
 * source record so the join stays consistent. When the paired column cannot be
 * rewritten safely (id / derived / read-only) the cascade is skipped and the
 * result reports `joinKeyBroke` so the UI can warn.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  setVirtualRelationsDeps,
  buildVirtualRelationFromPipeline,
  writeBackVirtualCell,
  getVirtualJoinKeyLinks,
  describeVirtualJoinKeyEdit,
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
 * Customer ⋈ Order joined on Customer.name == Order.customer (a VALUE join, both
 * sides editable). Alice owns two orders so her Customer record is shared by two
 * composite rows. Returns { rel, entities }.
 */
function makeValueJoinWorld() {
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
      [11, 'Alice', 150],
      [20, 'Bob', 200],
    ],
    log: [],
  };
  const entities = { Customer, Order };
  setVirtualRelationsDeps({ getAllEntities: () => entities, resolveAttColumns });

  const pipeline = [
    { type: 'join', joinType: 'inner', withRelation: 'Order', onColumns: [{ left: 1, right: 1 }] },
  ];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Customer), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

/**
 * Customer ⋈ Order joined on Customer.id == Order.customer_id (a KEY join where
 * the left side is the read-only id column). Used to exercise the "cannot
 * cascade, link will break" path. Returns { rel, entities }.
 */
function makeIdJoinWorld() {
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
    columns: { id: 'id', customer_id: 'int', total: 'number' },
    items: [
      [10, 1, 100],
      [20, 2, 200],
    ],
    log: [],
  };
  const entities = { Customer, Order };
  setVirtualRelationsDeps({ getAllEntities: () => entities, resolveAttColumns });

  const pipeline = [
    { type: 'join', joinType: 'inner', withRelation: 'Order', onColumns: [{ left: 0, right: 1 }] },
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

test('getVirtualJoinKeyLinks pairs the two sides of a value join', () => {
  const { rel } = makeValueJoinWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const customerCol = colIndex(rel, 1, 'customer');
  const totalCol = colIndex(rel, 1, 'total');

  // Editing the left (Customer.name) points at the right (Order.customer).
  assert.deepEqual(getVirtualJoinKeyLinks(rel, nameCol), [{ pairedColIdx: customerCol }]);
  // Editing the right (Order.customer) points back at the left (Customer.name).
  assert.deepEqual(getVirtualJoinKeyLinks(rel, customerCol), [{ pairedColIdx: nameCol }]);
  // A non-join column has no links.
  assert.deepEqual(getVirtualJoinKeyLinks(rel, totalCol), []);
});

test('editing a join key cascades into the linked records so the join stays consistent', () => {
  const { rel, entities } = makeValueJoinWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const aliceRow = rowForCustomer(rel, 1);

  const res = writeBackVirtualCell(rel, aliceRow, nameCol, 'Alicia');

  assert.equal(res.ok, true);
  assert.equal(res.joinKey, true);
  // Both of Alice's orders had their foreign-key column updated.
  assert.equal(res.joinKeyCascaded, 2);
  assert.deepEqual(res.joinKeyRelations, ['Order']);
  assert.equal(res.joinKeyBroke, false);

  // Source side updated.
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alicia');
  // Linked orders' FK column kept in sync (Bob's order untouched).
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 'Alicia');
  assert.equal(entities.Order.items.find((r) => r[0] === 11)[1], 'Alicia');
  assert.equal(entities.Order.items.find((r) => r[0] === 20)[1], 'Bob');

  // The join still matches: every composite row has equal name/customer cells.
  const customerCol = colIndex(rel, 1, 'customer');
  for (let r = 0; r < rel.items.length; r++) {
    assert.equal(String(rel.items[r][nameCol]), String(rel.items[r][customerCol]));
  }

  // A cascade write-back was logged on the linked relation.
  const cascadeLog = entities.Order.log.filter((o) => o.op === 'virtual_writeback' && o.joinKeyCascade);
  assert.equal(cascadeLog.length, 2);
});

test('the cascade also mirrors into the virtual view cells', () => {
  const { rel } = makeValueJoinWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const customerCol = colIndex(rel, 1, 'customer');
  const aliceRow = rowForCustomer(rel, 1);

  writeBackVirtualCell(rel, aliceRow, nameCol, 'Alicia');

  const aliceRows = rel._virtual.rowProv
    .map((rp, i) => (rp[0] && String(rp[0].recordId) === '1' ? i : -1))
    .filter((i) => i >= 0);
  assert.equal(aliceRows.length, 2);
  for (const i of aliceRows) {
    assert.equal(rel.items[i][nameCol], 'Alicia');
    assert.equal(rel.items[i][customerCol], 'Alicia');
  }
});

test('editing the foreign-key side cascades back to the linked record', () => {
  const { rel, entities } = makeValueJoinWorld();
  const customerCol = colIndex(rel, 1, 'customer');
  // Bob's single order row.
  const bobOrderRow = rel._virtual.rowProv.findIndex(
    (rp) => rp[1] && String(rp[1].recordId) === '20'
  );

  const res = writeBackVirtualCell(rel, bobOrderRow, customerCol, 'Robert');

  assert.equal(res.ok, true);
  assert.equal(res.joinKey, true);
  assert.equal(res.joinKeyCascaded, 1);
  assert.deepEqual(res.joinKeyRelations, ['Customer']);
  // FK changed on the order, and the linked Customer name kept consistent.
  assert.equal(entities.Order.items.find((r) => r[0] === 20)[1], 'Robert');
  assert.equal(entities.Customer.items.find((r) => r[0] === 2)[1], 'Robert');
});

test('a join key whose counterpart is read-only (id) reports a broken link, no cascade', () => {
  const { rel, entities } = makeIdJoinWorld();
  const fkCol = colIndex(rel, 1, 'customer_id');
  const orderRow = rel._virtual.rowProv.findIndex(
    (rp) => rp[1] && String(rp[1].recordId) === '10'
  );

  const res = writeBackVirtualCell(rel, orderRow, fkCol, 99);

  assert.equal(res.ok, true);
  assert.equal(res.joinKey, true);
  assert.equal(res.joinKeyCascaded, 0);
  assert.equal(res.joinKeyBroke, true);
  // The FK was written, but the Customer id was NOT (it is read-only).
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 99);
  assert.ok(entities.Customer.items.some((r) => r[0] === 1));
});

test('cascadeJoinKeys:false suppresses the cascade and flags the break', () => {
  const { rel, entities } = makeValueJoinWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const aliceRow = rowForCustomer(rel, 1);

  const res = writeBackVirtualCell(rel, aliceRow, nameCol, 'Alicia', { cascadeJoinKeys: false });

  assert.equal(res.ok, true);
  assert.equal(res.joinKey, true);
  assert.equal(res.joinKeyCascaded, 0);
  assert.equal(res.joinKeyBroke, true);
  // Source side changed; the linked FK columns were intentionally left stale.
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alicia');
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 'Alice');
});

test('describeVirtualJoinKeyEdit reports cascadable links before a write', () => {
  const { rel } = makeValueJoinWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const aliceRow = rowForCustomer(rel, 1);

  const info = describeVirtualJoinKeyEdit(rel, aliceRow, nameCol);
  assert.equal(info.isJoinKey, true);
  assert.equal(info.cascadable, true);
  assert.equal(info.breaks, false);
  assert.equal(info.pairs.length, 1);
  assert.equal(info.pairs[0].relationName, 'Order');
  assert.equal(info.pairs[0].sourceColName, 'customer');
  assert.equal(info.pairs[0].recordCount, 2);
  assert.equal(info.pairs[0].editable, true);
});

test('describeVirtualJoinKeyEdit flags a non-cascadable (breaking) link', () => {
  const { rel } = makeIdJoinWorld();
  const fkCol = colIndex(rel, 1, 'customer_id');
  const orderRow = rel._virtual.rowProv.findIndex(
    (rp) => rp[1] && String(rp[1].recordId) === '10'
  );

  const info = describeVirtualJoinKeyEdit(rel, orderRow, fkCol);
  assert.equal(info.isJoinKey, true);
  assert.equal(info.cascadable, false);
  assert.equal(info.breaks, true);
  assert.equal(info.pairs[0].relationName, 'Customer');
  assert.equal(info.pairs[0].editable, false);
});

test('describeVirtualJoinKeyEdit returns isJoinKey:false for a normal column', () => {
  const { rel } = makeValueJoinWorld();
  const totalCol = colIndex(rel, 1, 'total');
  const aliceRow = rowForCustomer(rel, 1);
  const info = describeVirtualJoinKeyEdit(rel, aliceRow, totalCol);
  assert.equal(info.isJoinKey, false);
  assert.equal(info.pairs.length, 0);
});
