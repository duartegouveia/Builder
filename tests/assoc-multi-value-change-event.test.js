/**
 * jsdom tests for the multi-value (many-cardinality) association change signal in
 * client/src/ui/cell-renderers.js.
 *
 * Background: single-cardinality association cells dispatch a bubbling
 * `assoc-changed` event from `rebuildCell()` so live field validation and
 * dependent-lookup refresh react to pick/clear. Multi-value editing happens
 * inside a nested relation instance whose add/remove paths (`rebuildAssociations`,
 * `performAssocAdd`) never rebuild the parent cell, so they must emit the same
 * signal themselves. These tests assert that `rebuildAssociations` dispatches a
 * bubbling `assoc-changed` carrying the PARENT association column index from the
 * nested relation's container, for both additions and removals.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><body></body>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
globalThis.CustomEvent = dom.window.CustomEvent;
window.t = (k) => k;
window.tf = (k) => k;

const { setCellRendererDeps, rebuildAssociations } = await import(
  '../client/src/ui/cell-renderers.js'
);

setCellRendererDeps({
  renderTable: () => {},
  updateJsonOutput: () => {},
  syncAssociationDisplay: () => {},
  syncCounterpartAssociation: () => {},
  logOperation: () => {},
  showToast: () => {},
  all_entities: {},
});
// Re-assert this file's module singletons before every test so another file's
// top-level setCellRendererDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setCellRendererDeps({
    renderTable: () => {},
    updateJsonOutput: () => {},
    syncAssociationDisplay: () => {},
    syncCounterpartAssociation: () => {},
    logOperation: () => {},
    showToast: () => {},
    all_entities: {},
  });
});

/** Builds a parent record dialog form with the association column's nested
 *  container nested inside, returning the form (listener host) + nested
 *  container (dispatch source) + a recorder of bubbled assoc-changed events. */
function buildScene(parentColIdx) {
  document.body.innerHTML = '';
  const form = document.createElement('div');
  const field = document.createElement('div');
  field.setAttribute('data-field-col', String(parentColIdx));
  const nestedContainer = document.createElement('div');
  field.appendChild(nestedContainer);
  form.appendChild(field);
  document.body.appendChild(form);

  const events = [];
  form.addEventListener('assoc-changed', (e) => events.push(e.detail));
  return { form, nestedContainer, events };
}

function makeAssocRelation(items = []) {
  return {
    pot: 'relation',
    columns: { id: 'id', entity: 'string', foreign_key: 'string' },
    items,
  };
}

test('adding a multi-value item dispatches a bubbling assoc-changed with the parent column index', () => {
  const parentColIdx = 2;
  const { nestedContainer, events } = buildScene(parentColIdx);

  const parentRow = [10, 'foo', makeAssocRelation([])];
  const parentSt = {
    columnNames: ['ID', 'name', 'suppliers'],
    relation: { name: 'Order', items: [parentRow] },
  };
  const pa = { parentSt, parentRowIdx: 0, parentColIdx };
  const nestedSt = { container: nestedContainer, relation: makeAssocRelation([]), _parentAssociation: pa };

  rebuildAssociations(nestedSt, pa, 'Supplier', null, ['5']);

  assert.equal(events.length, 1, 'one assoc-changed event bubbled to the form');
  assert.equal(events[0].colIdx, parentColIdx, 'detail.colIdx is the parent association column');
  assert.equal(parentRow[parentColIdx].items.length, 1, 'the association now holds the added item');
});

test('removing a multi-value item dispatches a bubbling assoc-changed with the parent column index', () => {
  const parentColIdx = 2;
  const { nestedContainer, events } = buildScene(parentColIdx);

  const parentRow = [10, 'foo', makeAssocRelation([[-1, 'Supplier', '5']])];
  const parentSt = {
    columnNames: ['ID', 'name', 'suppliers'],
    relation: { name: 'Order', items: [parentRow] },
  };
  const pa = { parentSt, parentRowIdx: 0, parentColIdx };
  const nestedSt = { container: nestedContainer, relation: makeAssocRelation([]), _parentAssociation: pa };

  // New selection set is empty → the existing item is removed.
  rebuildAssociations(nestedSt, pa, 'Supplier', null, []);

  assert.equal(events.length, 1, 'one assoc-changed event bubbled to the form');
  assert.equal(events[0].colIdx, parentColIdx, 'detail.colIdx is the parent association column');
  assert.equal(parentRow[parentColIdx].items.length, 0, 'the association item was removed');
});

test('a no-op rebuild (no add and no remove) emits no assoc-changed event', () => {
  const parentColIdx = 2;
  const { nestedContainer, events } = buildScene(parentColIdx);

  const parentRow = [10, 'foo', makeAssocRelation([[-1, 'Supplier', '5']])];
  const parentSt = {
    columnNames: ['ID', 'name', 'suppliers'],
    relation: { name: 'Order', items: [parentRow] },
  };
  const pa = { parentSt, parentRowIdx: 0, parentColIdx };
  const nestedSt = { container: nestedContainer, relation: makeAssocRelation([]), _parentAssociation: pa };

  // Same selection as current → nothing changes.
  rebuildAssociations(nestedSt, pa, 'Supplier', null, ['5']);

  assert.equal(events.length, 0, 'no event when the association did not change');
});

test('adding during NEW-record creation (row not in items, parentRowIdx -1) still dispatches assoc-changed', () => {
  const parentColIdx = 2;
  const { nestedContainer, events } = buildScene(parentColIdx);

  // Brand-new record: the row is NOT in parentSt.relation.items yet, so the
  // index is -1 and the live row reference is carried via pa.parentRow.
  const parentRow = [null, 'foo', makeAssocRelation([])];
  const parentSt = {
    columnNames: ['ID', 'name', 'suppliers'],
    relation: { name: 'Order', items: [] },
  };
  const pa = { parentSt, parentRowIdx: -1, parentColIdx, parentRow };
  const nestedSt = { container: nestedContainer, relation: makeAssocRelation([]), _parentAssociation: pa };

  rebuildAssociations(nestedSt, pa, 'Supplier', null, ['5']);

  assert.equal(events.length, 1, 'assoc-changed bubbles even during new-record creation');
  assert.equal(events[0].colIdx, parentColIdx, 'detail.colIdx is the parent association column');
  assert.equal(parentRow[parentColIdx].items.length, 1, 'the new record now holds the added item');
});

test('removing during NEW-record creation (row not in items) dispatches assoc-changed', () => {
  const parentColIdx = 2;
  const { nestedContainer, events } = buildScene(parentColIdx);

  const parentRow = [null, 'foo', makeAssocRelation([[-1, 'Supplier', '5']])];
  const parentSt = {
    columnNames: ['ID', 'name', 'suppliers'],
    relation: { name: 'Order', items: [] },
  };
  const pa = { parentSt, parentRowIdx: -1, parentColIdx, parentRow };
  const nestedSt = { container: nestedContainer, relation: makeAssocRelation([]), _parentAssociation: pa };

  rebuildAssociations(nestedSt, pa, 'Supplier', null, []);

  assert.equal(events.length, 1, 'assoc-changed bubbles for removal during creation');
  assert.equal(events[0].colIdx, parentColIdx, 'detail.colIdx is the parent association column');
  assert.equal(parentRow[parentColIdx].items.length, 0, 'the association item was removed');
});
