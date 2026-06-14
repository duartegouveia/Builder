/*
 * End-to-end wiring test for the cyclic-parent guard at the *picker* level.
 *
 * tests/hierarchy-parent-cycle-guard.test.js already proves guardAssocHierarchyCycle
 * rejects a cyclic choice in isolation. What it does NOT prove is that the guard is
 * actually invoked when a user confirms a parent in the real picker callbacks. A
 * refactor could drop one of those wire-ups and the isolated unit tests would still
 * pass while a cyclic parent silently slipped through in the UI.
 *
 * This file exercises the two real onSelect callbacks in cell-renderers.js:
 *   1. openAssociationSelect  — the top-level association picker (first
 *      guardAssocHierarchyCycle call site).
 *   2. performAssocAdd        — the nested parent-relation picker (second
 *      guardAssocHierarchyCycle call site).
 *
 * In both cases the dialog itself is stubbed (via the injected openSelectOneDialog
 * dep) so we can capture the real onSelect handed to it and call it directly with a
 * cyclic vs. a valid id, asserting:
 *   - cyclic choice  -> rejected: no data write, one error toast.
 *   - valid choice   -> committed: the parent association is written, no error toast.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

registerGlobalsTeardown();
globalThis.window = { t: (k) => k, tf: (k) => k };

const { wouldCreateHierarchyCycle, getAllDescendantValues } =
  await import('../client/src/core/hierarchy.js');
const {
  setCellRendererDeps,
  openAssociationSelect,
  performAssocAdd,
  rebuildAssociations,
} = await import('../client/src/ui/cell-renderers.js');

/* ------------------------------------------------------------------ *
 * A self-referential hierarchy keyed by the `parent` association column.
 *
 *   ID  name         parent
 *   1   Root         (root)
 *   2   Child        1
 *   3   Grandchild   2
 *   4   Other        (root, unrelated branch)
 *   5   OtherChild   4
 *
 * Descendants of node 2 (inclusive) = {2, 3}. Picking either as 2's parent
 * loops back, so the guard must reject them. Node 4 is on a separate branch
 * and is therefore a valid parent for node 2.
 * ------------------------------------------------------------------ */
const ID_COL = 0;
const NAME_COL = 1;
const PARENT_COL = 2;

const PARENT_ATT = {
  attribute_kind: ['association'],
  association: {
    cardinality_min: 0,
    cardinality_max: 1,
    counterparts: [{ counterpart_entity: 'Nodes', counterpart_association_att: 'parent' }],
    filters: {},
    allow_new: false,
    allow_new_fast: false,
  },
};

function makeItems() {
  return [
    ['1', 'Root', ''],
    ['2', 'Child', '1'],
    ['3', 'Grandchild', '2'],
    ['4', 'Other', ''],
    ['5', 'OtherChild', '4'],
  ];
}

function makeState() {
  return {
    columnNames: ['ID', 'name', 'parent'],
    rel_options: { hierarchy_column: 'parent' },
    relation: {
      name: 'Nodes',
      columns: { ID: { type: 'id' }, name: { type: 'string' }, parent: PARENT_ATT },
      items: makeItems(),
    },
  };
}

/* The counterpart entity the picker lists is the same self-referential Nodes
 * entity. findIdColIdx needs an 'id'-kind column, so use shorthand types. */
function makeCounterpartJson() {
  return {
    pot: 'relation',
    name: 'Nodes',
    columns: { ID: 'id', name: 'string', parent: PARENT_ATT },
    items: makeItems(),
  };
}

const rowFor = (st, id) => st.relation.items.find((r) => r[ID_COL] === id);

/*
 * Installs the cell-renderer deps. openSelectOneDialog is stubbed to capture the
 * opts (including the real onSelect) instead of rendering a dialog. The remaining
 * deps are the real cycle helpers plus inert stubs for the commit side-effects.
 */
function installDeps(captured) {
  const toasts = [];
  setCellRendererDeps({
    getAtt: () => PARENT_ATT,
    showToast: (msg, type) => toasts.push({ msg, type }),
    openSelectOneDialog: (st, opts) => { captured.opts = opts; },
    getAllDescendantValues,
    wouldCreateHierarchyCycle,
    all_entities: { Nodes: makeCounterpartJson() },
    logOperation: () => {},
    renderTable: () => {},
    updateJsonOutput: () => {},
    syncAssociationDisplay: () => {},
  });
  return toasts;
}

/* A parent value is "written" once it has been turned into an association
 * relation object pointing at the chosen counterpart. Before any write it is
 * still the original string ('1' for node 2). */
function parentFkOf(row) {
  const val = row[PARENT_COL];
  if (val && typeof val === 'object' && Array.isArray(val.items) && val.items.length) {
    return String(val.items[0][2]);
  }
  return null;
}

/* ===================================================================== *
 * 1. Top-level picker: openAssociationSelect onSelect callback.
 * ===================================================================== */

test('openAssociationSelect: cyclic parent choice is rejected (no write, error toast)', () => {
  const st = makeState();
  const captured = {};
  const toasts = installDeps(captured);
  const row = rowFor(st, '2');

  openAssociationSelect(1, PARENT_COL, st, row, () => {});
  assert.ok(captured.opts && typeof captured.opts.onSelect === 'function',
    'picker must have been opened with an onSelect callback');

  // Pick node 3 — a descendant of node 2 → would create a cycle.
  captured.opts.onSelect('3');

  assert.equal(parentFkOf(row), null, 'cyclic choice must not write the parent');
  assert.equal(row[PARENT_COL], '1', 'original parent value must be untouched');
  assert.equal(toasts.length, 1);
  assert.equal(toasts[0].msg, 'relation.hierarchy.cycle_error');
  assert.equal(toasts[0].type, 'error');
});

test('openAssociationSelect: valid parent choice commits (writes association, no error)', () => {
  const st = makeState();
  const captured = {};
  const toasts = installDeps(captured);
  const row = rowFor(st, '2');

  openAssociationSelect(1, PARENT_COL, st, row, () => {});
  assert.ok(captured.opts && typeof captured.opts.onSelect === 'function');

  // Pick node 4 — a separate branch → no cycle.
  captured.opts.onSelect('4');

  assert.equal(parentFkOf(row), '4', 'valid choice must write the new parent association');
  assert.equal(toasts.filter((x) => x.type === 'error').length, 0,
    'no error toast on a valid choice');
});

/* ===================================================================== *
 * 2. Nested parent-relation picker: performAssocAdd onSelect callback.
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
    parentRowIdx: st.relation.items.findIndex((r) => r[ID_COL] === '2'),
    parentColIdx: PARENT_COL,
    config: PARENT_ATT.association,
  };
}

test('performAssocAdd: cyclic parent choice is rejected (no write, error toast)', () => {
  const st = makeState();
  const captured = {};
  const toasts = installDeps(captured);
  const nestedSt = makeNestedSt();
  const pa = makePa(st);
  const row = rowFor(st, '2');

  performAssocAdd(nestedSt, pa, PARENT_ATT.association.counterparts[0], 'one');
  assert.ok(captured.opts && typeof captured.opts.onSelect === 'function',
    'nested picker must have been opened with an onSelect callback');

  // Pick node 3 — a descendant of node 2 → would create a cycle.
  captured.opts.onSelect('3');

  assert.equal(parentFkOf(row), null, 'cyclic choice must not write the parent');
  assert.equal(row[PARENT_COL], '1', 'original parent value must be untouched');
  assert.equal(toasts.length, 1);
  assert.equal(toasts[0].msg, 'relation.hierarchy.cycle_error');
  assert.equal(toasts[0].type, 'error');
});

test('performAssocAdd: valid parent choice commits (writes association, no error)', () => {
  const st = makeState();
  const captured = {};
  const toasts = installDeps(captured);
  const nestedSt = makeNestedSt();
  const pa = makePa(st);
  const row = rowFor(st, '2');

  performAssocAdd(nestedSt, pa, PARENT_ATT.association.counterparts[0], 'one');
  assert.ok(captured.opts && typeof captured.opts.onSelect === 'function');

  // Pick node 4 — a separate branch → no cycle.
  captured.opts.onSelect('4');

  assert.equal(parentFkOf(row), '4', 'valid choice must write the new parent association');
  assert.equal(toasts.filter((x) => x.type === 'error').length, 0,
    'no error toast on a valid choice');
});

/* ===================================================================== *
 * 3. Bulk (select-many) commit path: rebuildAssociations.
 *
 * performAssocAdd's mode='many' branch routes through
 * openAssocSelectManyDialog -> rebuildAssociations, which is the single write
 * point for a multi-select hierarchy parent. The guard must filter out any
 * chosen id that would create a cycle while still committing the valid ones.
 * ===================================================================== */

/* Reads every counterpart foreign key written onto the parent row's
 * association cell as an array of strings (empty before any write). */
function parentFksOf(row) {
  const val = row[PARENT_COL];
  if (val && typeof val === 'object' && Array.isArray(val.items)) {
    return val.items.map((it) => String(it[2]));
  }
  return [];
}

/* Builds a real association-relation cell pointing at the given foreign keys,
 * mirroring how a saved hierarchy parent is actually stored on a row. */
function makeAssocCell(...fks) {
  return {
    pot: 'relation',
    columns: { id: 'id', entity: 'string', foreign_key: 'string' },
    items: fks.map((fk, i) => [i + 1, 'Nodes', String(fk)]),
  };
}

test('rebuildAssociations: existing valid parent kept, cyclic addition rejected (error toast)', () => {
  const st = makeState();
  const captured = {};
  const toasts = installDeps(captured);
  const nestedSt = makeNestedSt();
  const pa = makePa(st);
  const row = rowFor(st, '2');
  // Node 2 already has the valid parent node 1 stored as an association.
  row[PARENT_COL] = makeAssocCell('1');

  // Select-many keeps the pre-selected '1' and adds node 3 — a descendant of
  // node 2, so picking it as 2's parent loops back and must be dropped.
  rebuildAssociations(nestedSt, pa, 'Nodes', 'parent', ['1', '3']);

  assert.deepEqual(parentFksOf(row), ['1'],
    'cyclic addition is dropped; the existing valid parent is preserved');
  const errors = toasts.filter((x) => x.type === 'error');
  assert.equal(errors.length, 1);
  assert.equal(errors[0].msg, 'relation.hierarchy.cycle_error');
});

test('rebuildAssociations: valid choice in a mixed batch commits, cyclic one is dropped', () => {
  const st = makeState();
  const captured = {};
  const toasts = installDeps(captured);
  const nestedSt = makeNestedSt();
  const pa = makePa(st);
  const row = rowFor(st, '2');

  // Mixed batch: node 3 (descendant → cyclic) plus node 4 (separate branch → valid).
  rebuildAssociations(nestedSt, pa, 'Nodes', 'parent', ['3', '4']);

  assert.deepEqual(parentFksOf(row), ['4'],
    'only the valid parent must be written; the cyclic one is filtered out');
  const errors = toasts.filter((x) => x.type === 'error');
  assert.equal(errors.length, 1, 'one error toast for the rejected cyclic id');
  assert.equal(errors[0].msg, 'relation.hierarchy.cycle_error');
});
