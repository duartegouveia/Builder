/**
 * Unit tests for findReparentConflicts in client/src/views/structure.js.
 *
 * IS-A inheritance is single-parent. With the two-way sync, checking an entity in
 * a parent's "Possible Children (Can Be)" list overwrites that child's existing
 * "Parent Entity (Is A)" if it already belonged to a different parent — silently
 * re-parenting it. findReparentConflicts surfaces those cases so the apply
 * handler can warn before committing.
 *
 * The helper reads each child's rel_options via the entity registry, so it only
 * needs a fake `all_entities` map injected through setStructureDeps — no DOM.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { setStructureDeps, findReparentConflicts, findIsAParentReparentConflict } from '../client/src/views/structure.js';

/** Registers a fake entity registry where each entity carries the given rel_options. */
function withEntities(map) {
  const all = {};
  for (const [name, relOptions] of Object.entries(map)) {
    all[name] = { rel_options: { ...relOptions } };
  }
  setStructureDeps({ all_entities: all });
}

test('flags a newly added child that already has a different parent', () => {
  withEntities({
    Animal: {},
    Vehicle: {},
    Dog: { is_a_parent: 'Vehicle' },
  });
  const conflicts = findReparentConflicts('Animal', [], ['Dog']);
  assert.deepEqual(conflicts, [{ child: 'Dog', oldParent: 'Vehicle' }]);
});

test('does not flag a newly added child that has no parent yet', () => {
  withEntities({ Animal: {}, Dog: {} });
  assert.deepEqual(findReparentConflicts('Animal', [], ['Dog']), []);
});

test('does not flag a child that already points at the current entity', () => {
  withEntities({ Animal: {}, Dog: { is_a_parent: 'Animal' } });
  assert.deepEqual(findReparentConflicts('Animal', [], ['Dog']), []);
});

test('only considers children that were newly added, not pre-existing ones', () => {
  withEntities({
    Animal: {},
    Vehicle: {},
    Dog: { is_a_parent: 'Vehicle' },
  });
  // Dog was already in the list → not an "added" child → no conflict.
  assert.deepEqual(findReparentConflicts('Animal', ['Dog'], ['Dog']), []);
});

test('reports multiple conflicts at once', () => {
  withEntities({
    Animal: {},
    Vehicle: {},
    Plant: {},
    Dog: { is_a_parent: 'Vehicle' },
    Cat: { is_a_parent: 'Plant' },
    Fish: {},
  });
  const conflicts = findReparentConflicts('Animal', [], ['Dog', 'Cat', 'Fish']);
  assert.deepEqual(conflicts, [
    { child: 'Dog', oldParent: 'Vehicle' },
    { child: 'Cat', oldParent: 'Plant' },
  ]);
});

test('ignores the entity itself if present in its own children list', () => {
  withEntities({ Animal: { is_a_parent: 'Vehicle' }, Vehicle: {} });
  assert.deepEqual(findReparentConflicts('Animal', [], ['Animal']), []);
});

test('tolerates a non-array previous list (treated as empty)', () => {
  withEntities({ Animal: {}, Vehicle: {}, Dog: { is_a_parent: 'Vehicle' } });
  assert.deepEqual(findReparentConflicts('Animal', undefined, ['Dog']), [
    { child: 'Dog', oldParent: 'Vehicle' },
  ]);
});

// --- findIsAParentReparentConflict: the mirror case (editing the entity's own
// "Parent Entity (Is A)" dropdown from one parent to a different one). ---

test('flags changing an entity\'s own parent from one to another', () => {
  assert.deepEqual(
    findIsAParentReparentConflict('Dog', 'Vehicle', 'Animal'),
    { child: 'Dog', oldParent: 'Vehicle', newParent: 'Animal' }
  );
});

test('does not flag setting a parent when there was none before', () => {
  assert.equal(findIsAParentReparentConflict('Dog', null, 'Animal'), null);
  assert.equal(findIsAParentReparentConflict('Dog', '', 'Animal'), null);
});

test('does not flag clearing the parent (no new parent)', () => {
  assert.equal(findIsAParentReparentConflict('Dog', 'Vehicle', null), null);
  assert.equal(findIsAParentReparentConflict('Dog', 'Vehicle', ''), null);
});

test('does not flag when the parent is unchanged', () => {
  assert.equal(findIsAParentReparentConflict('Dog', 'Animal', 'Animal'), null);
});

test('does not flag a self-referential parent value', () => {
  assert.equal(findIsAParentReparentConflict('Dog', 'Vehicle', 'Dog'), null);
  assert.equal(findIsAParentReparentConflict('Dog', 'Dog', 'Animal'), null);
});

test('returns null when no entity name is given', () => {
  assert.equal(findIsAParentReparentConflict('', 'Vehicle', 'Animal'), null);
});
