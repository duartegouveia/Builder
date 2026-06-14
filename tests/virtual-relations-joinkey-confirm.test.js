/**
 * jsdom tests for the join-key edit CONFIRMATION dialog wiring in
 * client/src/ui/row-operations.js (`updateRelationFromInput` inline path).
 *
 * The pure inspector (`describeVirtualJoinKeyEdit`) and the cascade/break
 * write-back (`writeBackVirtualCell` + `cascadeJoinKeys`) are unit-tested in
 * virtual-relations-joinkey.test.js. This harness instead drives the REAL inline
 * cell edit through a jsdom DOM to lock down the new behavior:
 *
 *   - Editing a NON join-key cell writes straight through (no dialog).
 *   - Editing a join-key cell opens a confirmation overlay listing the linked
 *     records (data-testid "joinkey-confirm-overlay") instead of writing.
 *   - "Update linked records" (cascade) keeps the join consistent.
 *   - "Proceed without updating" (break) writes the edited side only, leaving
 *     the linked record stale.
 *   - "Cancel" writes nothing.
 *   - A non-cascadable (breaking) join key offers only break/cancel.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><body></body>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Event = dom.window.Event;
globalThis.Node = dom.window.Node;

const t = (k) => k;
const tf = (k, p) => (p ? `${k} ${JSON.stringify(p)}` : k);
globalThis.t = t;
globalThis.tf = tf;
window.t = t;
window.tf = tf;

const {
  setVirtualRelationsDeps,
  buildVirtualRelationFromPipeline,
} = await import('../client/src/core/virtual-relations.js');
const { setRowOpsDeps, updateRelationFromInput } = await import('../client/src/ui/row-operations.js');

setRowOpsDeps({
  renderTable: () => {},
  showToast: () => {},
  el: () => null,
});
// Re-assert this file's module singletons before every test so another file's
// top-level setRowOpsDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setRowOpsDeps({
    renderTable: () => {},
    showToast: () => {},
    el: () => null,
  });
});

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

/** Customer ⋈ Order on Customer.name == Order.customer (both editable). Alice owns 2 orders. */
function makeValueJoinWorld() {
  const Customer = {
    pot: 'relation', name: 'Customer', columns: { id: 'id', name: 'string' },
    items: [[1, 'Alice'], [2, 'Bob']], log: [],
  };
  const Order = {
    pot: 'relation', name: 'Order', columns: { id: 'id', customer: 'string', total: 'number' },
    items: [[10, 'Alice', 100], [11, 'Alice', 150], [20, 'Bob', 200]], log: [],
  };
  const entities = { Customer, Order };
  setVirtualRelationsDeps({ getAllEntities: () => entities, resolveAttColumns });
  const pipeline = [{ type: 'join', joinType: 'inner', withRelation: 'Order', onColumns: [{ left: 1, right: 1 }] }];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Customer), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

/** Customer ⋈ Order on Customer.id == Order.customer_id (left side is read-only id). */
function makeIdJoinWorld() {
  const Customer = {
    pot: 'relation', name: 'Customer', columns: { id: 'id', name: 'string' },
    items: [[1, 'Alice'], [2, 'Bob']], log: [],
  };
  const Order = {
    pot: 'relation', name: 'Order', columns: { id: 'id', customer_id: 'int', total: 'number' },
    items: [[10, 1, 100], [20, 2, 200]], log: [],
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
function rowForCustomer(rel, customerId) {
  return rel._virtual.rowProv.findIndex((rp) => rp[0] && String(rp[0].recordId) === String(customerId));
}

/** Builds the <input> the inline editor reads (dataset.row/col + value). */
function makeInput(rel, rowIdx, colIdx, newValue) {
  const input = document.createElement('input');
  input.dataset.row = String(rowIdx);
  input.dataset.col = String(colIdx);
  input.value = String(newValue);
  return { input };
}

function stFor(rel) {
  const r = resolveAttColumns(rebuildCols(rel));
  return { relation: rel, columnTypes: r.types, columnNames: r.names };
}

/** The virtual relation's column types/names come from its colProv. */
function rebuildCols(rel) {
  const cols = {};
  rel._virtual.colProv.forEach((cp, i) => {
    cols['c' + i] = cp.type || 'string';
  });
  return cols;
}

function overlay() {
  return document.querySelector('[data-testid="joinkey-confirm-overlay"]');
}
function clearOverlays() {
  document.querySelectorAll('.confirm-dialog-overlay').forEach((o) => o.remove());
}

test('editing a NON join-key cell writes through without a dialog', () => {
  clearOverlays();
  const { rel, entities } = makeValueJoinWorld();
  const st = stFor(rel);
  const totalCol = colIndex(rel, 1, 'total');
  const orderRow = rel._virtual.rowProv.findIndex((rp) => rp[1] && String(rp[1].recordId) === '10');
  const { input } = makeInput(rel, orderRow, totalCol, 999);
  // total is a number column.
  st.columnTypes[totalCol] = 'number';

  updateRelationFromInput(input, st);

  assert.equal(overlay(), null, 'no confirmation dialog for a normal column');
  // number cells round-trip through a typed-cell representation; unwrap it.
  const stored = entities.Order.items.find((r) => r[0] === 10)[2];
  const storedVal = stored && typeof stored === 'object' ? stored.value : stored;
  assert.equal(storedVal, 999);
});

test('editing a join-key cell opens the confirmation dialog and writes nothing yet', () => {
  clearOverlays();
  const { rel, entities } = makeValueJoinWorld();
  const st = stFor(rel);
  const nameCol = colIndex(rel, 0, 'name');
  st.columnTypes[nameCol] = 'string';
  const aliceRow = rowForCustomer(rel, 1);
  const { input } = makeInput(rel, aliceRow, nameCol, 'Alicia');

  updateRelationFromInput(input, st);

  const ov = overlay();
  assert.ok(ov, 'confirmation dialog opened');
  // Nothing written yet.
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alice');
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 'Alice');
  // Cascade + break + cancel buttons are present for a cascadable edit.
  assert.ok(ov.querySelector('[data-testid="button-joinkey-cascade"]'));
  assert.ok(ov.querySelector('[data-testid="button-joinkey-break"]'));
  assert.ok(ov.querySelector('[data-testid="button-joinkey-cancel"]'));
});

test('confirming cascade updates the edited side AND the linked records', () => {
  clearOverlays();
  const { rel, entities } = makeValueJoinWorld();
  const st = stFor(rel);
  const nameCol = colIndex(rel, 0, 'name');
  st.columnTypes[nameCol] = 'string';
  const aliceRow = rowForCustomer(rel, 1);
  const { input } = makeInput(rel, aliceRow, nameCol, 'Alicia');

  updateRelationFromInput(input, st);
  overlay().querySelector('[data-testid="button-joinkey-cascade"]').click();

  assert.equal(overlay(), null, 'dialog closed after choice');
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alicia');
  // Both of Alice's orders cascaded.
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 'Alicia');
  assert.equal(entities.Order.items.find((r) => r[0] === 11)[1], 'Alicia');
});

test('proceeding without cascading writes only the edited side (link goes stale)', () => {
  clearOverlays();
  const { rel, entities } = makeValueJoinWorld();
  const st = stFor(rel);
  const nameCol = colIndex(rel, 0, 'name');
  st.columnTypes[nameCol] = 'string';
  const aliceRow = rowForCustomer(rel, 1);
  const { input } = makeInput(rel, aliceRow, nameCol, 'Alicia');

  updateRelationFromInput(input, st);
  overlay().querySelector('[data-testid="button-joinkey-break"]').click();

  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alicia');
  // Linked orders deliberately left stale.
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 'Alice');
  assert.equal(entities.Order.items.find((r) => r[0] === 11)[1], 'Alice');
});

test('cancelling writes nothing at all', () => {
  clearOverlays();
  const { rel, entities } = makeValueJoinWorld();
  const st = stFor(rel);
  const nameCol = colIndex(rel, 0, 'name');
  st.columnTypes[nameCol] = 'string';
  const aliceRow = rowForCustomer(rel, 1);
  const { input } = makeInput(rel, aliceRow, nameCol, 'Alicia');

  updateRelationFromInput(input, st);
  overlay().querySelector('[data-testid="button-joinkey-cancel"]').click();

  assert.equal(overlay(), null);
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alice');
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 'Alice');
});

test('a non-cascadable (breaking) join key offers only break + cancel', () => {
  clearOverlays();
  const { rel, entities } = makeIdJoinWorld();
  const st = stFor(rel);
  const fkCol = colIndex(rel, 1, 'customer_id');
  st.columnTypes[fkCol] = 'int';
  const orderRow = rel._virtual.rowProv.findIndex((rp) => rp[1] && String(rp[1].recordId) === '10');
  const { input } = makeInput(rel, orderRow, fkCol, 99);

  updateRelationFromInput(input, st);
  const ov = overlay();
  assert.ok(ov, 'dialog opened for the breaking edit');
  // No cascade option when nothing can be updated.
  assert.equal(ov.querySelector('[data-testid="button-joinkey-cascade"]'), null);
  assert.ok(ov.querySelector('[data-testid="button-joinkey-break"]'));
  assert.ok(ov.querySelector('[data-testid="button-joinkey-cancel"]'));

  // Proceeding writes the FK but cannot touch the read-only id.
  ov.querySelector('[data-testid="button-joinkey-break"]').click();
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 99);
  assert.ok(entities.Customer.items.some((r) => r[0] === 1));
});
