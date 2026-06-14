/*
 * End-to-end wiring test for the is_a (inheritance) cyclic-parent guard at the
 * *picker* level.
 *
 * The settings panel (structure.js apply) and the column-editor / data-cell path
 * (getIsACycleSaveErrorsFor) already block an is_a loop. What was missing is the
 * association picker dialog: when the is_a column is an association attribute, a
 * user could pick a parent entity that already inherits from the current entity,
 * closing a circular inheritance chain that getIsAChain then silently truncates
 * at runtime.
 *
 * This file exercises the three real commit callbacks in cell-renderers.js:
 *   1. openAssociationSelect  — the top-level association picker.
 *   2. performAssocAdd        — the nested parent-relation picker ('one' mode).
 *   3. rebuildAssociations    — the bulk select-many commit point ('many' mode).
 *
 * In each case the dialog itself is stubbed (via the injected openSelectOneDialog
 * dep) so the real onSelect handed to it is captured and invoked directly,
 * asserting:
 *   - cyclic counterpart -> rejected: no data write, one error toast.
 *   - valid  counterpart -> committed: the parent association is written, no error.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis.window || {};
window.t = (k) => k;
window.tf = (k) => k;

const { wouldCreateIsACycle, setInheritanceDeps } =
  await import('../client/src/core/inheritance.js');
const {
  setCellRendererDeps,
  openAssociationSelect,
  performAssocAdd,
  rebuildAssociations,
} = await import('../client/src/ui/cell-renderers.js');

/* ------------------------------------------------------------------ *
 * Inheritance graph (entity-level is_a):
 *
 *   Animal           (root, the relation being edited)
 *   Dog   is_a Animal
 *   Plant            (unrelated)
 *
 * In Animal's table the is_a column is an association. Picking Dog as Animal's
 * parent closes a loop (Animal -> Dog -> Animal), so the guard must reject it.
 * Picking Plant is a separate branch and is therefore a valid parent.
 * ------------------------------------------------------------------ */
const ID_COL = 0;
const IS_A_COL = 2;

function isAAtt(counterpart) {
  return {
    attribute_kind: ['association'],
    association: {
      cardinality_min: 0,
      cardinality_max: 1,
      counterparts: [{ counterpart_entity: counterpart, counterpart_association_att: 'is_a' }],
      filters: {},
      allow_new: false,
      allow_new_fast: false,
    },
  };
}

/* Shared entity registry used by BOTH inheritance.js (rel_options/is_a_parent)
 * and cell-renderers.js (columns/items for the picker counterpart). */
const ENTITIES = {
  Animal: {
    pot: 'relation', name: 'Animal',
    rel_options: { show_is_a: true, is_a_column: 'is_a' },
    columns: { ID: 'id', name: 'string', is_a: isAAtt('Dog') },
    items: [['1', 'Rex', '']],
  },
  Dog: {
    pot: 'relation', name: 'Dog',
    rel_options: { show_is_a: true, is_a_column: 'is_a', is_a_parent: 'Animal' },
    columns: { ID: 'id', name: 'string' },
    items: [['10', 'Fido', '']],
  },
  Plant: {
    pot: 'relation', name: 'Plant',
    rel_options: { show_is_a: true, is_a_column: 'is_a' },
    columns: { ID: 'id', name: 'string' },
    items: [['20', 'Fern', '']],
  },
};

function makeState(counterpart) {
  const att = isAAtt(counterpart);
  return {
    columnNames: ['ID', 'name', 'is_a'],
    rel_options: { show_is_a: true, is_a_column: 'is_a' },
    relation: {
      name: 'Animal',
      columns: { ID: 'id', name: 'string', is_a: att },
      items: [['1', 'Rex', '']],
    },
    _att: att,
  };
}

const rowFor = (st) => st.relation.items[0];

function installDeps(captured, st) {
  const toasts = [];
  setInheritanceDeps({ all_entities: ENTITIES });
  setCellRendererDeps({
    getAtt: () => st._att,
    showToast: (msg, type) => toasts.push({ msg, type }),
    openSelectOneDialog: (s, opts) => { captured.opts = opts; },
    wouldCreateIsACycle,
    wouldCreateHierarchyCycle: () => false,
    getAllDescendantValues: () => new Set(),
    all_entities: ENTITIES,
    logOperation: () => {},
    renderTable: () => {},
    updateJsonOutput: () => {},
    syncAssociationDisplay: () => {},
  });
  return toasts;
}

/* A parent value is "written" once it has been turned into an association
 * relation object pointing at the chosen counterpart. */
function parentFkOf(row) {
  const val = row[IS_A_COL];
  if (val && typeof val === 'object' && Array.isArray(val.items) && val.items.length) {
    return String(val.items[0][2]);
  }
  return null;
}

/* ===================================================================== *
 * 1. Top-level picker: openAssociationSelect onSelect callback.
 * ===================================================================== */

test('openAssociationSelect: cyclic is_a parent is rejected (no write, error toast)', () => {
  const st = makeState('Dog');
  const captured = {};
  const toasts = installDeps(captured, st);
  const row = rowFor(st);

  openAssociationSelect(0, IS_A_COL, st, row, () => {});
  assert.ok(captured.opts && typeof captured.opts.onSelect === 'function',
    'picker must have been opened with an onSelect callback');

  // Dog already inherits from Animal -> picking it as Animal's parent loops.
  captured.opts.onSelect('10');

  assert.equal(parentFkOf(row), null, 'cyclic choice must not write the parent');
  assert.equal(row[IS_A_COL], '', 'original is_a value must be untouched');
  assert.equal(toasts.length, 1);
  assert.equal(toasts[0].msg, 'relation.structure.is_a_cycle_parent');
  assert.equal(toasts[0].type, 'error');
});

test('openAssociationSelect: valid is_a parent commits (writes association, no error)', () => {
  const st = makeState('Plant');
  const captured = {};
  const toasts = installDeps(captured, st);
  const row = rowFor(st);

  openAssociationSelect(0, IS_A_COL, st, row, () => {});
  assert.ok(captured.opts && typeof captured.opts.onSelect === 'function');

  // Plant is on a separate branch -> no cycle.
  captured.opts.onSelect('20');

  assert.equal(parentFkOf(row), '20', 'valid choice must write the new parent association');
  assert.equal(toasts.filter((x) => x.type === 'error').length, 0,
    'no error toast on a valid choice');
});

/* ===================================================================== *
 * 2. Nested parent-relation picker: performAssocAdd ('one') onSelect callback.
 * ===================================================================== */

function makeNestedSt() {
  return {
    relation: {
      pot: 'relation',
      columns: { id: 'id', entity: 'string', foreign_key: 'string' },
      items: [],
    },
  };
}

function makePa(st) {
  return {
    parentSt: st,
    parentRowIdx: 0,
    parentColIdx: IS_A_COL,
    config: st._att.association,
  };
}

test('performAssocAdd: cyclic is_a parent is rejected (no write, error toast)', () => {
  const st = makeState('Dog');
  const captured = {};
  const toasts = installDeps(captured, st);
  const nestedSt = makeNestedSt();
  const pa = makePa(st);
  const row = rowFor(st);

  performAssocAdd(nestedSt, pa, st._att.association.counterparts[0], 'one');
  assert.ok(captured.opts && typeof captured.opts.onSelect === 'function',
    'nested picker must have been opened with an onSelect callback');

  captured.opts.onSelect('10');

  assert.equal(parentFkOf(row), null, 'cyclic choice must not write the parent');
  assert.equal(row[IS_A_COL], '', 'original is_a value must be untouched');
  assert.equal(toasts.length, 1);
  assert.equal(toasts[0].msg, 'relation.structure.is_a_cycle_parent');
  assert.equal(toasts[0].type, 'error');
});

test('performAssocAdd: valid is_a parent commits (writes association, no error)', () => {
  const st = makeState('Plant');
  const captured = {};
  const toasts = installDeps(captured, st);
  const nestedSt = makeNestedSt();
  const pa = makePa(st);
  const row = rowFor(st);

  performAssocAdd(nestedSt, pa, st._att.association.counterparts[0], 'one');
  assert.ok(captured.opts && typeof captured.opts.onSelect === 'function');

  captured.opts.onSelect('20');

  assert.equal(parentFkOf(row), '20', 'valid choice must write the new parent association');
  assert.equal(toasts.filter((x) => x.type === 'error').length, 0,
    'no error toast on a valid choice');
});

/* ===================================================================== *
 * 3. Bulk (select-many) commit path: rebuildAssociations.
 * ===================================================================== */

function parentFksOf(row) {
  const val = row[IS_A_COL];
  if (val && typeof val === 'object' && Array.isArray(val.items)) {
    return val.items.map((it) => String(it[2]));
  }
  return [];
}

test('rebuildAssociations: cyclic is_a counterpart drops the whole batch (error toast)', () => {
  const st = makeState('Dog');
  const captured = {};
  const toasts = installDeps(captured, st);
  const nestedSt = makeNestedSt();
  const pa = makePa(st);
  const row = rowFor(st);

  rebuildAssociations(nestedSt, pa, 'Dog', 'is_a', ['10']);

  assert.deepEqual(parentFksOf(row), [], 'cyclic counterpart must write nothing');
  const errors = toasts.filter((x) => x.type === 'error');
  assert.equal(errors.length, 1);
  assert.equal(errors[0].msg, 'relation.structure.is_a_cycle_parent');
});

test('rebuildAssociations: valid is_a counterpart commits (no error)', () => {
  const st = makeState('Plant');
  const captured = {};
  const toasts = installDeps(captured, st);
  const nestedSt = makeNestedSt();
  const pa = makePa(st);
  const row = rowFor(st);

  rebuildAssociations(nestedSt, pa, 'Plant', 'is_a', ['20']);

  assert.deepEqual(parentFksOf(row), ['20'], 'valid counterpart must be written');
  assert.equal(toasts.filter((x) => x.type === 'error').length, 0,
    'no error toast on a valid choice');
});
