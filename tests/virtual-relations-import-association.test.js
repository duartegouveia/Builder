/**
 * Tests that importing into a VIRTUAL (join) relation resolves association
 * columns into first-class association objects — mirroring the regular import
 * path (see import-association-resolution.test.js) but for the join/virtual
 * write-back through createVirtualRecord (client/src/core/virtual-relations.js).
 *
 * Association columns are not inline-editable in a virtual view (they resolve to
 * the read-only `relation` kind), but a picked/typed counterpart id supplied at
 * import time IS importable: createVirtualRecord converts it into a proper
 * association object [localId, counterpartEntity, foreignKey] on the source
 * record, and (when a sync hook is injected) links the counterpart side back.
 *
 * Covered:
 *   - new-record branch: an imported product id on the Order segment becomes an
 *     association object on the newly-created Order record + the composite row;
 *   - bidirectional sync: the injected syncCounterpartAssociation hook is called
 *     once with the counterpart entity, fk, owning relation, new row id and att;
 *   - upsert (match + update) branch: an imported product id overwrites a matched
 *     Order record's association column with a proper association object;
 *   - an empty/null imported value writes no link (no association object).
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

/** A single-counterpart association att: Order.product -> Product (att 'orders'). */
function productAssocAtt() {
  return {
    attribute_kind: ['association'],
    association: {
      cardinality_min: 0,
      cardinality_max: null,
      counterparts: [{ counterpart_entity: 'Product', counterpart_association_att: 'orders' }],
      filters: {},
    },
  };
}

/**
 * Creates a fresh Customer ⋈ Order virtual relation whose Order segment carries
 * an association column (product -> Product). Optionally injects a sync hook that
 * records every counterpart-sync call. Returns { rel, entities, syncCalls }.
 */
function makeWorld(withSync) {
  const Customer = {
    pot: 'relation', name: 'Customer',
    columns: { id: 'id', name: 'string' },
    items: [[1, 'Alice'], [2, 'Bob']],
    log: [],
  };
  const Order = {
    pot: 'relation', name: 'Order',
    columns: { id: 'id', customer: 'string', total: 'number', product: productAssocAtt() },
    items: [[10, 'Alice', 100, ''], [20, 'Bob', 200, '']],
    log: [],
  };
  const Product = {
    pot: 'relation', name: 'Product',
    columns: { id: 'id', name: 'string' },
    items: [['p1', 'Widget'], ['p2', 'Gadget']],
    log: [],
  };
  const entities = { Customer, Order, Product };

  const syncCalls = [];
  const deps = {
    getAllEntities: () => entities,
    resolveAttColumns,
  };
  if (withSync) {
    deps.syncCounterpartAssociation = (...args) => { syncCalls.push(args); };
  }
  setVirtualRelationsDeps(deps);

  const pipeline = [
    { type: 'join', joinType: 'inner', withRelation: 'Order', onColumns: [{ left: 1, right: 1 }] },
  ];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Customer), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities, syncCalls };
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

test('the Order segment association column is flagged importable (not editable)', () => {
  const { rel } = makeWorld(false);
  const ci = colIndex(rel, 1, 'product');
  assert.ok(ci >= 0, 'product column should exist on the virtual relation');
  const cp = rel._virtual.colProv[ci];
  assert.equal(cp.editable, false, 'association column is not inline-editable');
  assert.equal(cp.importable, true, 'association column is importable');
});

test('new-record import: a picked product id becomes a first-class association object', () => {
  const { rel, entities } = makeWorld(false);
  const nameC = colIndex(rel, 0, 'name');
  const productC = colIndex(rel, 1, 'product');
  const totalC = colIndex(rel, 1, 'total');

  const row = makeRow(rel, { [nameC]: 'Carol', [totalC]: 300, [productC]: 'p1' });
  const res = createVirtualRecord(rel, row, {});
  assert.ok(res.ok, 'import should succeed');

  // A new Order record was appended; its product cell is an association object.
  const newOrder = entities.Order.items[entities.Order.items.length - 1];
  const productCell = newOrder[3];
  assert.equal(typeof productCell, 'object', 'product cell must be an association object, not a raw id');
  assert.equal(productCell.pot, 'relation');
  assert.equal(productCell.items.length, 1);
  // Shape: [localId, counterpartEntity, foreignKey]
  assert.equal(productCell.items[0][1], 'Product');
  assert.equal(productCell.items[0][2], 'p1');

  // The composite virtual row carries the same resolved association object.
  const compositeRow = rel.items[rel.items.length - 1];
  assert.equal(compositeRow[productC], productCell);
});

test('new-record import: the counterpart side is bidirectionally synced', () => {
  const { rel, entities, syncCalls } = makeWorld(true);
  const nameC = colIndex(rel, 0, 'name');
  const productC = colIndex(rel, 1, 'product');

  const row = makeRow(rel, { [nameC]: 'Carol', [productC]: 'p2' });
  const res = createVirtualRecord(rel, row, {});
  assert.ok(res.ok);

  const newOrder = entities.Order.items[entities.Order.items.length - 1];
  const newOrderId = String(newOrder[0]);

  assert.equal(syncCalls.length, 1, 'exactly one counterpart sync call');
  const [counterpartName, foreignKey, owningRelation, rowId, action, counterpartAtt] = syncCalls[0];
  assert.equal(counterpartName, 'Product');
  assert.equal(foreignKey, 'p2');
  assert.equal(owningRelation, 'Order');
  assert.equal(rowId, newOrderId);
  assert.equal(action, 'add');
  assert.equal(counterpartAtt, 'orders');
});

test('upsert import: a matched Order record gets its association column resolved', () => {
  const { rel, entities, syncCalls } = makeWorld(true);
  const customerC = colIndex(rel, 1, 'customer'); // Order.customer is the match key
  const productC = colIndex(rel, 1, 'product');
  const matchColIdx = rel._virtual.colProv[customerC].sourceColIdx;

  // Match the existing Alice order (customer == 'Alice') and update its product.
  const row = makeRow(rel, { [customerC]: 'Alice', [productC]: 'p1' });
  const res = createVirtualRecord(rel, row, { 1: { mode: 'match', matchColIdx, update: true } });
  assert.ok(res.ok);

  const aliceOrder = entities.Order.items.find((r) => r[0] === 10);
  const productCell = aliceOrder[3];
  assert.equal(typeof productCell, 'object', 'matched order product must be an association object');
  assert.equal(productCell.items[0][1], 'Product');
  assert.equal(productCell.items[0][2], 'p1');

  // Counterpart sync fires for the matched record too.
  assert.ok(syncCalls.some((c) => c[0] === 'Product' && c[1] === 'p1' && c[2] === 'Order'),
    'counterpart sync should fire for the upserted association');
});

test('an empty imported value writes no association link', () => {
  const { rel, entities, syncCalls } = makeWorld(true);
  const nameC = colIndex(rel, 0, 'name');
  const productC = colIndex(rel, 1, 'product');

  const row = makeRow(rel, { [nameC]: 'Carol', [productC]: '' });
  const res = createVirtualRecord(rel, row, {});
  assert.ok(res.ok);

  const newOrder = entities.Order.items[entities.Order.items.length - 1];
  const productCell = newOrder[3];
  assert.notEqual(typeof productCell, 'object', 'empty value must not become an association object');
  assert.equal(syncCalls.length, 0, 'no counterpart sync for an empty value');
});
