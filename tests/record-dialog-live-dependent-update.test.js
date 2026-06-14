/**
 * @file record-dialog-live-dependent-update.test.js
 *
 * End-to-end (jsdom) guard proving that, inside a REAL record dialog mounted via
 * the exported `showRowEditDialog`, editing an association live-updates BOTH
 * dependent surfaces from a SINGLE producer event, WITHOUT a save:
 *
 *   (a) a dependent, non-editable LOOKUP column's displayed value, and
 *   (b) a dependent field's inline cross-field VALIDATION message.
 *
 * Existing tests cover the two halves separately:
 *   - tests/assoc-multi-value-change-event.test.js  → the producer
 *     (`rebuildAssociations` dispatches a bubbling `assoc-changed` event), and
 *   - tests/live-dependent-field-validation.test.js → one consumer
 *     (`attachLiveFieldValidation`).
 * This test wires the REAL dialog (which installs the lookup-refresh listener and
 * the live field-validation listener together) and fires the REAL producer, so
 * both consumers react to the same event end-to-end.
 *
 * Reconciliation with "multi-value association": a lookup can only resolve through
 * a first-segment association whose `cardinality_max === 1` (see core/lookups.js
 * `resolveLookupPath`). So a lookup CANNOT ride a true card>1 association. To keep
 * BOTH dependent surfaces driven by ONE association edit, this test uses a
 * cardinality-1 association but drives it with the very same multi-value editing
 * producer, `rebuildAssociations` (the function exercised by
 * assoc-multi-value-change-event.test.js). Mounting a true card>1 association in
 * the dialog spins up a full nested relation instance (heavy + timers) which is
 * out of scope for this wiring guard.
 *
 * Note on validation directionality: the field-validation engine's `isEmpty`
 * treats an association cell object `{items:[]}` as non-empty, so a
 * `required_if ... not_empty` rule fires on add but does not auto-clear when the
 * association's items are emptied. We therefore assert the validation message
 * APPEARS on add (the cross-field reaction), and assert the LOOKUP display toggles
 * in BOTH directions (add → value, change → new value, remove → empty).
 */

import { test, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./helpers/css-stub-loader.mjs', import.meta.url);

let ro, cr, getAssociationConfig, DEFAULT_ATT, resolveColumnKind, isAttObject;

const SUPPLIER = {
  name: 'Supplier',
  columns: { id: 'id', city: 'string' },
  rel_options: {},
  items: [['10', 'Lisbon'], ['20', 'Porto']],
};
const ALL_ENTITIES = { Supplier: SUPPLIER };

before(async () => {
  // jsdom must exist before relation-builder.js (which touches document at import).
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<!DOCTYPE html><body></body>', { url: 'http://localhost/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  for (const k of ['navigator', 'HTMLElement', 'FileReader', 'localStorage',
                   'CustomEvent', 'Node', 'Event', 'getComputedStyle']) {
    globalThis[k] = dom.window[k];
  }
  globalThis.fetch = () => Promise.reject(new Error('no network in tests'));
  localStorage.clear();

  // showRowEditDialog → injectDatapotUi starts the datapot inbox badge poll
  // (setInterval). Neutralize it so the test process doesn't hang on exit.
  const noopInterval = () => 0;
  globalThis.setInterval = noopInterval;
  dom.window.setInterval = noopInterval;

  // Importing the real entry wires every engine via its dependency-injection
  // bootstrap (incl. the private lookup-refresh listener used by the dialog).
  await import('../client/src/relation-builder.js');

  const consts = await import('../client/src/core/constants.js');
  const assoc = await import('../client/src/core/associations.js');
  const intro = await import('../client/src/core/column-introspection.js');
  const lookups = await import('../client/src/core/lookups.js');
  const derived = await import('../client/src/core/derived.js');
  ro = await import('../client/src/ui/row-operations.js');
  cr = await import('../client/src/ui/cell-renderers.js');

  DEFAULT_ATT = consts.DEFAULT_ATT;
  getAssociationConfig = assoc.getAssociationConfig;
  resolveColumnKind = intro.resolveColumnKind;
  isAttObject = intro.isAttObject;

  // Re-point the lookup/derived registries at our fixture so "supplier.city"
  // resolves to the Supplier counterpart above. (Mirrors lookup-sort-filter-stats.)
  lookups.setLookupDeps({
    all_entities: ALL_ENTITIES,
    isAssociationAtt: assoc.isAssociationAtt,
    getAssociationConfig: assoc.getAssociationConfig,
    resolveColumnKind: intro.resolveColumnKind,
    isAttObject: intro.isAttObject,
  });
  derived.setDerivedDeps({
    all_entities: ALL_ENTITIES,
    getAtt: intro.getAtt,
    isLookupAtt: lookups.isLookupAtt,
    getLookupConfig: lookups.getLookupConfig,
    resolveLookupPath: lookups.resolveLookupPath,
  });
});

beforeEach(() => {
  document.querySelectorAll('[id^="content-dialog-"]').forEach((el) => el.remove());
  document.body.innerHTML = '';
});

/** Mirror of relation-builder.js#resolveAttColumns (module-private). */
function resolveCols(columns) {
  const names = [], types = [], atts = [];
  for (const key of Object.keys(columns)) {
    const val = columns[key];
    names.push(key);
    if (isAttObject(val)) { types.push(resolveColumnKind(val)); atts.push({ ...DEFAULT_ATT, ...val }); }
    else { types.push(val); atts.push(val); }
  }
  return { names, types, atts };
}

function emptyAssocCell() {
  return {
    pot: 'relation',
    columns: { id: 'id', entity: 'string', foreign_key: 'string' },
    rel_options: {},
    items: [],
  };
}

/**
 * Builds a fresh "Order" relation + state with:
 *   col 0: id
 *   col 1: supplier        — association, cardinality_max 1 → Supplier
 *   col 2: supplier_city   — lookup, path "supplier.city", non-editable
 *   col 3: detail          — text, required_if supplier not_empty (cross-field)
 * mounts the REAL edit dialog, and returns handles to drive + observe it.
 */
function mountScene() {
  const order = {
    name: 'Order',
    columns: {
      id: 'id',
      supplier: {
        attribute_kind: ['association'], name: 'Supplier',
        association: { cardinality_max: 1, counterparts: [{ counterpart_entity: 'Supplier' }] },
      },
      supplier_city: {
        attribute_kind: ['lookup'], name: 'City',
        lookup: { path: 'supplier.city', editable: false },
      },
      detail: {
        attribute_kind: ['text'], name: 'Detail',
        validations: [{ type: 'required_if', field: 'supplier', op: 'not_empty' }],
      },
    },
    rel_options: { single_item_mode: 'dialog' },
    options: {},
    items: [],
  };
  const row = [1, emptyAssocCell(), null, ''];
  order.items.push(row);

  const rc = resolveCols(order.columns);
  const st = {
    relation: order,
    columnNames: rc.names,
    columnTypes: rc.types,
    columnAtts: rc.atts,
    rel_options: order.rel_options,
    // The bootstrap (buildColumnDependencies) computes this before a dialog opens:
    // editing `supplier` (col 1) refreshes the dependent lookup at col 2.
    columnDependencies: { supplier: [2] },
  };

  ro.showRowEditDialog(st, 0);
  const body = document.querySelector('.popup-content-body');
  assert.ok(body, 'edit dialog popup body must be mounted');

  // Hand-build the producer's nested state, anchored inside the supplier field
  // so its `assoc-changed` event bubbles to the dialog's listeners (producer-test style).
  const supplierField = body.querySelector('[data-field-col="1"]');
  assert.ok(supplierField, 'supplier field wrapper must exist');
  const nestedContainer = document.createElement('div');
  supplierField.appendChild(nestedContainer);
  const pa = { parentSt: st, parentRowIdx: 0, parentColIdx: 1, config: getAssociationConfig(st.columnAtts[1]) };
  const nestedSt = { container: nestedContainer, relation: emptyAssocCell(), _parentAssociation: pa };

  const setLink = (ids) => cr.rebuildAssociations(nestedSt, pa, 'Supplier', null, ids);
  const lookupText = () => {
    const el = body.querySelector('[data-lookup-col="2"] .row-field-value');
    return el ? el.textContent : '\u0000NONE';
  };
  const detailMsgCount = () => {
    const f = body.querySelector('[data-field-col="3"]');
    return f ? f.querySelectorAll('.row-field-validation-message').length : -1;
  };
  return { st, row, body, setLink, lookupText, detailMsgCount };
}

/* --------------------------------- sanity --------------------------------- */

test('fixture: dialog mounts with a lookup column and an empty initial state', () => {
  const s = mountScene();
  assert.ok(s.body.querySelector('[data-lookup-col="2"]'), 'lookup column must render');
  assert.equal(s.lookupText(), '', 'lookup starts empty (no supplier linked)');
  assert.equal(s.detailMsgCount(), 0, 'no validation messages before any edit');
});

/* ---------------------- the end-to-end integration ------------------------ */

test('adding a linked record live-updates BOTH the dependent lookup display and the dependent validation message (no save)', () => {
  const s = mountScene();

  // ONE real producer event from editing the association...
  s.setLink(['10']);

  // ...proves the real producer mutated the row in place (no save).
  assert.deepEqual(s.row[1].items, [['-1', 'Supplier', '10']], 'producer mutates the association cell');

  // (a) dependent non-editable lookup display refreshed to the related value.
  assert.equal(s.lookupText(), 'Lisbon', 'lookup display reflects the newly linked supplier');

  // (b) dependent cross-field validation message appeared (detail required_if supplier not_empty).
  assert.equal(s.detailMsgCount(), 1, 'dependent field shows an inline validation message');
});

test('changing the linked record live-updates the dependent lookup to the new related value (no save)', () => {
  const s = mountScene();
  s.setLink(['10']);
  assert.equal(s.lookupText(), 'Lisbon', 'precondition: first link resolves');

  s.setLink(['20']);
  assert.deepEqual(s.row[1].items, [['-1', 'Supplier', '20']], 'producer swapped the linked record');
  assert.equal(s.lookupText(), 'Porto', 'lookup display follows the changed link');
});

test('removing the linked record live-clears the dependent lookup display (no save)', () => {
  const s = mountScene();
  s.setLink(['10']);
  assert.equal(s.lookupText(), 'Lisbon', 'precondition: link resolves before removal');

  s.setLink([]);
  assert.deepEqual(s.row[1].items, [], 'producer cleared the association cell');
  assert.equal(s.lookupText(), '', 'lookup display clears when the link is removed');
});
