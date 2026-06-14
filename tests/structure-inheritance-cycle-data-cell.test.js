/**
 * Tests for the SAVE-TIME guard that blocks circular is_a inheritance loops
 * introduced through the *data-cell* / column-editor path in the structure view —
 * client/src/views/structure.js.
 *
 * tests/structure-inheritance-cycle-apply.test.js already covers the loop guard
 * wired into the relation-settings panel ("Parent Entity (Is A)" dropdown and the
 * "Possible Children" checklist). But a parent can also be assigned WITHOUT that
 * panel: by editing the is_a column's `default_value` (the parent entity name) in
 * the column/att editor. getIsAChain resolves the parent from that default_value
 * as a fallback, so a loop set this way would otherwise only be silently
 * truncated mid-walk at runtime.
 *
 * The guard lives in the same save-gate helpers the editor routes every column
 * save through:
 *   - getIsACycleSaveErrorsFor(st, structureRows, changes, rowIdx): the detector.
 *   - applyValidatedRowChanges / applyValidatedAllChanges: refuse the write when a
 *     cycle would close and return { applied:false, errors:[...] }, writing
 *     NOTHING.
 *
 * The cycle detector reads its own entity registry (core/inheritance.js, via
 * setInheritanceDeps); the proposed parent's existing ancestor chain is walked
 * there, so it must be pointed at a fake all_entities map describing the
 * hierarchy.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  getIsACycleSaveErrorsFor,
  applyValidatedRowChanges,
  applyValidatedAllChanges,
  setStructureDeps,
} from '../client/src/views/structure.js';
import { setInheritanceDeps } from '../client/src/core/inheritance.js';
import { isAttObject } from '../client/src/core/column-introspection.js';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

// structure.js reads window.t / window.tf (key-passthrough fallback) to localize
// messages. Provide a window whose t/tf echo the key — enough to prove a message
// was produced without standing up the i18n table.
registerGlobalsTeardown();
globalThis.window = { t: (k) => k, tf: (k) => k };

// The write path (applyAllStructureChanges) only runs after a successful gate;
// its results aren't asserted, so these stubs just satisfy the closure.
setStructureDeps({
  isAttObject,
  resolveAttColumns: (columns) => ({ names: Object.keys(columns), types: [], atts: [] }),
  buildColumnDependencies: () => {},
});
// Re-assert this file's module singletons before every test so another file's
// top-level setStructureDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setStructureDeps({
    isAttObject,
    resolveAttColumns: (columns) => ({ names: Object.keys(columns), types: [], atts: [] }),
    buildColumnDependencies: () => {},
  });
});

/**
 * Points the cycle detector at a fake all_entities map.
 * @param {Object} entities - name -> { rel_options, relation: { columns } }.
 */
function wireDetector(entities) {
  setInheritanceDeps({ all_entities: entities });
}

/**
 * Builds the live state for the entity being edited.
 * @param {string} name - Entity name (the child gaining a parent).
 * @param {Object} ro - rel_options for the entity.
 * @param {Object} isAAtt - The current is_a column att object.
 */
function stateFor(name, ro, isAAtt) {
  return {
    relation: {
      name,
      columns: { id: 'id', is_a: isAAtt },
      items: [],
      rel_options: ro,
    },
  };
}

/** Structure rows the editor passes for the columns above (id at 0, is_a at 1). */
function rowsFor(isAAtt) {
  return [
    { name: 'id', originalKind: 'id' },
    { name: 'is_a', att: isAAtt, originalKind: 'string' },
  ];
}

/* ================================================================== *
 * getIsACycleSaveErrorsFor — the detector surface
 * ================================================================== */

test('detector: a default_value that closes a loop reports an error', () => {
  // B already inherits from A via its is_a column default_value. Setting A's
  // is_a default_value to B closes A -> B -> A.
  wireDetector({
    A: { rel_options: { show_is_a: true }, relation: { columns: { is_a: {} } } },
    B: { rel_options: { show_is_a: true }, relation: { columns: { is_a: { default_value: 'A' } } } },
  });
  const isAAtt = { attribute_kind: ['string'] };
  const st = stateFor('A', { show_is_a: true }, isAAtt);
  const errs = getIsACycleSaveErrorsFor(
    st,
    rowsFor(isAAtt),
    { att: { default_value: 'B' } },
    1
  );
  assert.equal(errs.length, 1);
});

test('detector: a clean parent reports no error', () => {
  wireDetector({
    Animal: { rel_options: { show_is_a: true }, relation: { columns: { is_a: {} } } },
    Dog: { rel_options: { show_is_a: true }, relation: { columns: { is_a: {} } } },
  });
  const isAAtt = { attribute_kind: ['string'] };
  const st = stateFor('Dog', { show_is_a: true }, isAAtt);
  const errs = getIsACycleSaveErrorsFor(
    st,
    rowsFor(isAAtt),
    { att: { default_value: 'Animal' } },
    1
  );
  assert.deepEqual(errs, []);
});

test('detector: self-reference (default_value === entity) is a cycle', () => {
  wireDetector({
    A: { rel_options: { show_is_a: true }, relation: { columns: { is_a: {} } } },
  });
  const isAAtt = { attribute_kind: ['string'] };
  const st = stateFor('A', { show_is_a: true }, isAAtt);
  const errs = getIsACycleSaveErrorsFor(st, rowsFor(isAAtt), { att: { default_value: 'A' } }, 1);
  assert.equal(errs.length, 1);
});

test('detector: skipped when show_is_a is off', () => {
  wireDetector({
    A: { rel_options: {}, relation: { columns: { is_a: {} } } },
    B: { rel_options: { show_is_a: true }, relation: { columns: { is_a: { default_value: 'A' } } } },
  });
  const isAAtt = { attribute_kind: ['string'] };
  const st = stateFor('A', {}, isAAtt);
  const errs = getIsACycleSaveErrorsFor(st, rowsFor(isAAtt), { att: { default_value: 'B' } }, 1);
  assert.deepEqual(errs, []);
});

test('detector: skipped when an explicit is_a_parent override is set (default_value is dead)', () => {
  // getIsAChain ignores the column default_value whenever rel_options.is_a_parent
  // is present, so a default_value loop never actually resolves — don't false-block.
  wireDetector({
    A: { rel_options: { show_is_a: true, is_a_parent: 'B' }, relation: { columns: { is_a: {} } } },
    B: { rel_options: { show_is_a: true }, relation: { columns: { is_a: { default_value: 'A' } } } },
  });
  const isAAtt = { attribute_kind: ['string'] };
  const st = stateFor('A', { show_is_a: true, is_a_parent: 'B' }, isAAtt);
  const errs = getIsACycleSaveErrorsFor(st, rowsFor(isAAtt), { att: { default_value: 'B' } }, 1);
  assert.deepEqual(errs, []);
});

test('detector: ignores changes that do not target the is_a column', () => {
  wireDetector({
    A: { rel_options: { show_is_a: true }, relation: { columns: { is_a: {} } } },
    B: { rel_options: { show_is_a: true }, relation: { columns: { is_a: { default_value: 'A' } } } },
  });
  const isAAtt = { attribute_kind: ['string'] };
  const st = stateFor('A', { show_is_a: true }, isAAtt);
  const rows = [
    { name: 'id', originalKind: 'id' },
    { name: 'note', att: { attribute_kind: ['string'] }, originalKind: 'string' },
    { name: 'is_a', att: isAAtt, originalKind: 'string' },
  ];
  // The change targets `note` (rowIdx 1), not the is_a column — even with a
  // default_value that names a looping parent, it is not the inheritance link.
  const errs = getIsACycleSaveErrorsFor(st, rows, { att: { default_value: 'B' } }, 1);
  assert.deepEqual(errs, []);
});

test('detector: honours a custom is_a_column name', () => {
  wireDetector({
    A: { rel_options: { show_is_a: true, is_a_column: 'parent' }, relation: { columns: { parent: {} } } },
    B: { rel_options: { show_is_a: true, is_a_column: 'parent' }, relation: { columns: { parent: { default_value: 'A' } } } },
  });
  const parentAtt = { attribute_kind: ['string'] };
  const st = {
    relation: {
      name: 'A',
      columns: { id: 'id', parent: parentAtt },
      items: [],
      rel_options: { show_is_a: true, is_a_column: 'parent' },
    },
  };
  const rows = [
    { name: 'id', originalKind: 'id' },
    { name: 'parent', att: parentAtt, originalKind: 'string' },
  ];
  const errs = getIsACycleSaveErrorsFor(st, rows, { att: { default_value: 'B' } }, 1);
  assert.equal(errs.length, 1);
});

/* ================================================================== *
 * applyValidatedRowChanges — the gate + write
 * ================================================================== */

test('row save is REFUSED when the is_a default_value would close a loop, and NOTHING is written', () => {
  wireDetector({
    A: { rel_options: { show_is_a: true }, relation: { columns: { is_a: {} } } },
    B: { rel_options: { show_is_a: true }, relation: { columns: { is_a: { default_value: 'A' } } } },
  });
  const isAAtt = { attribute_kind: ['string'] };
  const st = stateFor('A', { show_is_a: true }, isAAtt);
  const result = applyValidatedRowChanges(
    st,
    rowsFor(isAAtt),
    1,
    { att: { attribute_kind: ['string'], default_value: 'B' } }
  );
  assert.equal(result.applied, false);
  assert.ok(result.errors.length > 0);
  // The is_a column's default_value never landed.
  assert.equal(st.relation.columns.is_a.default_value ?? null, null);
});

test('row save APPLIES a clean parent through the same path', () => {
  wireDetector({
    Animal: { rel_options: { show_is_a: true }, relation: { columns: { is_a: {} } } },
    Dog: { rel_options: { show_is_a: true }, relation: { columns: { is_a: {} } } },
  });
  const isAAtt = { attribute_kind: ['string'] };
  const st = stateFor('Dog', { show_is_a: true }, isAAtt);
  const result = applyValidatedRowChanges(
    st,
    rowsFor(isAAtt),
    1,
    { att: { attribute_kind: ['string'], default_value: 'Animal' } }
  );
  assert.equal(result.applied, true);
  assert.deepEqual(result.errors, []);
  assert.equal(st.relation.columns.is_a.default_value, 'Animal');
});

/* ================================================================== *
 * applyValidatedAllChanges — the bulk "Apply all" gate
 * ================================================================== */

test('bulk apply is REFUSED when one change closes an is_a loop, blocking the whole batch', () => {
  wireDetector({
    A: { rel_options: { show_is_a: true }, relation: { columns: { is_a: {} } } },
    B: { rel_options: { show_is_a: true }, relation: { columns: { is_a: { default_value: 'A' } } } },
  });
  const isAAtt = { attribute_kind: ['string'] };
  const st = stateFor('A', { show_is_a: true }, isAAtt);
  // Add an unrelated, valid column change alongside the looping one.
  st.relation.columns.note = { attribute_kind: ['string'] };
  const rows = [
    { name: 'id', originalKind: 'id' },
    { name: 'is_a', att: isAAtt, originalKind: 'string' },
    { name: 'note', att: st.relation.columns.note, originalKind: 'string' },
  ];
  const pendingChanges = {
    1: { att: { attribute_kind: ['string'], default_value: 'B' } },
    2: { att: { attribute_kind: ['string'], name: 'Renamed' } },
  };
  const result = applyValidatedAllChanges(st, rows, pendingChanges);
  assert.equal(result.applied, false);
  assert.ok(result.errors.length > 0);
  // Neither change landed.
  assert.equal(st.relation.columns.is_a.default_value ?? null, null);
  assert.equal(st.relation.columns.note.name ?? null, null);
});
