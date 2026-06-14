/**
 * jsdom tests for the join-key edit CONFIRMATION dialog wired into the ROW EDIT
 * DIALOG save path in client/src/ui/row-operations.js (`showRowEditDialog`).
 *
 * The inline cell-edit path (`updateRelationFromInput`) is covered by
 * virtual-relations-joinkey-confirm.test.js. The edit-dialog save path has extra
 * logic the inline path does not:
 *
 *   - It collects ALL changed cells of the form, so several changed join-key
 *     columns are consolidated into ONE prompt via `combineJoinKeyInfos`
 *     (the inline path only ever edits a single cell).
 *   - On cancel it must restore `originalRow` (every changed cell, not only the
 *     join key) and any `lookupRestores`, then re-render — whereas the inline
 *     path simply re-renders.
 *
 * These tests open the REAL edit dialog on a virtual (editable join) relation,
 * change one (and separately two) join-key cells through the rendered inputs,
 * click Save, and assert the consolidated dialog appears exactly once and that
 * cascade / break / cancel produce the right source-record outcomes.
 *
 * Driving the real dialog needs the rendering pipeline; this harness injects a
 * minimal `createEditInputHtml` (scalar columns only) plus no-op deps, mirroring
 * the dependency-injection pattern used by the other row-operations tests.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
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
const { setRowOpsDeps, showRowEditDialog } = await import('../client/src/ui/row-operations.js');

/** Minimal createEditInputHtml: a plain text/checkbox input carrying data-col. */
function createEditInputHtml(type, value, colIdx) {
  if (type === 'boolean') {
    return `<input type="checkbox" data-col="${colIdx}" ${value ? 'checked' : ''}>`;
  }
  const v = value == null ? '' : String(value);
  return `<input type="text" class="row-edit-input" data-col="${colIdx}" value="${v.replace(/"/g, '&quot;')}">`;
}

setRowOpsDeps({
  getAtt: (st, colIdx) => (st.columnAtts ? st.columnAtts[colIdx] : null),
  getAttFullName: (st, colIdx) => st.columnNames[colIdx],
  getAttDisplayName: (st, colIdx) => st.columnNames[colIdx],
  getI18nText: (v) => (typeof v === 'string' ? v : ''),
  createEditInputHtml,
  renderTable: () => {},
  outputRelationState: () => {},
  showToast: () => {},
  closeAllMenus: () => {},
  el: () => null,
});
// Re-assert this file's module singletons before every test so another file's
// top-level setRowOpsDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setRowOpsDeps({
    getAtt: (st, colIdx) => (st.columnAtts ? st.columnAtts[colIdx] : null),
    getAttFullName: (st, colIdx) => st.columnNames[colIdx],
    getAttDisplayName: (st, colIdx) => st.columnNames[colIdx],
    getI18nText: (v) => (typeof v === 'string' ? v : ''),
    createEditInputHtml,
    renderTable: () => {},
    outputRelationState: () => {},
    showToast: () => {},
    closeAllMenus: () => {},
    el: () => null,
  });
});

/** Column def is a kind string or an att object. */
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
 * Customer ⋈ Order on Customer.name == Order.customer (both editable, both
 * therefore join keys). Alice owns two orders. `label` is a plain non-join-key
 * string column used to prove non-join-key edits are restored on cancel too.
 */
function makeValueJoinWorld() {
  const Customer = {
    pot: 'relation', name: 'Customer', columns: { id: 'id', name: 'string' },
    items: [[1, 'Alice'], [2, 'Bob']], log: [],
  };
  const Order = {
    pot: 'relation', name: 'Order', columns: { id: 'id', customer: 'string', label: 'string' },
    items: [[10, 'Alice', 'o10'], [11, 'Alice', 'o11'], [20, 'Bob', 'o20']], log: [],
  };
  const entities = { Customer, Order };
  setVirtualRelationsDeps({ getAllEntities: () => entities, resolveAttColumns });
  const pipeline = [{ type: 'join', joinType: 'inner', withRelation: 'Order', onColumns: [{ left: 1, right: 1 }] }];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Customer), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

/** The virtual relation's column types/names come from its colProv. */
function rebuildCols(rel) {
  const cols = {};
  rel._virtual.colProv.forEach((cp, i) => { cols['c' + i] = cp.type || 'string'; });
  return cols;
}

function stFor(rel) {
  const r = resolveAttColumns(rebuildCols(rel));
  return {
    relation: rel,
    columnTypes: r.types,
    columnNames: r.names,
    columnAtts: r.atts,
    rel_options: { single_item_mode: 'dialog' },
  };
}

function colIndex(rel, segmentId, sourceColName) {
  return rel._virtual.colProv.findIndex((cp) => cp.segmentId === segmentId && cp.sourceColName === sourceColName);
}
function rowForCustomer(rel, customerId) {
  return rel._virtual.rowProv.findIndex((rp) => rp[0] && String(rp[0].recordId) === String(customerId));
}

function delay(ms) { return new Promise((r) => setTimeout(r, ms)); }
function overlays() {
  return document.querySelectorAll('[data-testid="joinkey-confirm-overlay"]');
}
function clearDom() {
  document.body.innerHTML = '';
}

/**
 * Opens the edit dialog, waits for its (setTimeout-deferred) save handler to be
 * wired, applies `edits` ({colIdx: newValue}) to the rendered inputs, then
 * clicks Save. Returns once the click handler has run synchronously.
 */
async function openEditAndSave(st, rowIdx, edits) {
  showRowEditDialog(st, rowIdx);
  await delay(20); // let the setTimeout(0) that attaches the save handler fire
  Object.entries(edits).forEach(([colIdx, value]) => {
    const input = document.querySelector(`[data-col="${colIdx}"]`);
    assert.ok(input, `input for col ${colIdx} should be rendered`);
    input.value = String(value);
  });
  const saveBtn = document.querySelector('.save-record');
  assert.ok(saveBtn, 'save button should exist');
  saveBtn.click();
}

test('edit dialog: changing ONE join-key cell opens the dialog once and writes nothing yet', async () => {
  clearDom();
  const { rel, entities } = makeValueJoinWorld();
  const st = stFor(rel);
  const nameCol = colIndex(rel, 0, 'name');
  const aliceRow = rowForCustomer(rel, 1);

  await openEditAndSave(st, aliceRow, { [nameCol]: 'Alicia' });

  assert.equal(overlays().length, 1, 'exactly one consolidated confirmation dialog');
  // Nothing written to the source records yet.
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alice');
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 'Alice');
  // Cascadable edit: all three choices present.
  const ov = overlays()[0];
  assert.ok(ov.querySelector('[data-testid="button-joinkey-cascade"]'));
  assert.ok(ov.querySelector('[data-testid="button-joinkey-break"]'));
  assert.ok(ov.querySelector('[data-testid="button-joinkey-cancel"]'));
});

test('edit dialog: confirming cascade updates the edited customer AND all linked orders', async () => {
  clearDom();
  const { rel, entities } = makeValueJoinWorld();
  const st = stFor(rel);
  const nameCol = colIndex(rel, 0, 'name');
  const aliceRow = rowForCustomer(rel, 1);

  await openEditAndSave(st, aliceRow, { [nameCol]: 'Alicia' });
  overlays()[0].querySelector('[data-testid="button-joinkey-cascade"]').click();

  assert.equal(overlays().length, 0, 'dialog closed after choosing cascade');
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alicia');
  // Both of Alice's orders cascaded to keep the join consistent.
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 'Alicia');
  assert.equal(entities.Order.items.find((r) => r[0] === 11)[1], 'Alicia');
  // Bob untouched.
  assert.equal(entities.Order.items.find((r) => r[0] === 20)[1], 'Bob');
});

test('edit dialog: breaking writes only the edited customer (orders go stale)', async () => {
  clearDom();
  const { rel, entities } = makeValueJoinWorld();
  const st = stFor(rel);
  const nameCol = colIndex(rel, 0, 'name');
  const aliceRow = rowForCustomer(rel, 1);

  await openEditAndSave(st, aliceRow, { [nameCol]: 'Alicia' });
  overlays()[0].querySelector('[data-testid="button-joinkey-break"]').click();

  assert.equal(overlays().length, 0, 'dialog closed after choosing break');
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alicia');
  // Linked orders deliberately left stale.
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 'Alice');
  assert.equal(entities.Order.items.find((r) => r[0] === 11)[1], 'Alice');
});

test('edit dialog: TWO changed join-key cells consolidate into a single dialog', async () => {
  clearDom();
  const { rel, entities } = makeValueJoinWorld();
  const st = stFor(rel);
  const nameCol = colIndex(rel, 0, 'name');      // Customer.name (join key)
  const customerCol = colIndex(rel, 1, 'customer'); // Order.customer (join key)
  const aliceRow = rowForCustomer(rel, 1);

  await openEditAndSave(st, aliceRow, { [nameCol]: 'Alicia', [customerCol]: 'Alicia' });

  // The two join-key edits are merged into ONE prompt, not two.
  assert.equal(overlays().length, 1, 'two join-key edits -> a single consolidated dialog');
  // Still nothing written before the user chooses.
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alice');
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 'Alice');

  // Cascading from the consolidated prompt makes every side consistent.
  overlays()[0].querySelector('[data-testid="button-joinkey-cascade"]').click();
  assert.equal(overlays().length, 0);
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alicia');
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 'Alicia');
  assert.equal(entities.Order.items.find((r) => r[0] === 11)[1], 'Alicia');
});

test('edit dialog: cancel restores EVERY changed cell and writes nothing to the sources', async () => {
  clearDom();
  const { rel, entities } = makeValueJoinWorld();
  const st = stFor(rel);
  const nameCol = colIndex(rel, 0, 'name');          // join key
  const customerCol = colIndex(rel, 1, 'customer');  // join key
  const labelCol = colIndex(rel, 1, 'label');        // non-join-key
  const aliceRow = rowForCustomer(rel, 1);

  // Snapshot the projection row that the dialog mutates in place before prompting.
  const before = rel.items[aliceRow].slice();

  await openEditAndSave(st, aliceRow, {
    [nameCol]: 'Alicia',
    [customerCol]: 'Alicia',
    [labelCol]: 'changed-label',
  });

  assert.equal(overlays().length, 1, 'one consolidated dialog for the join-key edits');
  overlays()[0].querySelector('[data-testid="button-joinkey-cancel"]').click();
  assert.equal(overlays().length, 0, 'dialog closed after cancel');

  // The projection row was restored cell-by-cell from originalRow (join keys AND
  // the non-join-key label).
  assert.deepEqual(rel.items[aliceRow], before, 'every changed projection cell restored');
  assert.equal(rel.items[aliceRow][nameCol], 'Alice');
  assert.equal(rel.items[aliceRow][customerCol], 'Alice');
  assert.equal(rel.items[aliceRow][labelCol], 'o10');

  // And nothing leaked into the source records.
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alice');
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 'Alice');
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[2], 'o10');
});
