/**
 * Node harness for the IS-A cycle guard in client/src/core/inheritance.js.
 *
 * The IS-A engine relies on a visited-set guard so a circular parent/child
 * configuration (A is_a B, B is_a A) doesn't loop forever, but until now the
 * create/edit settings UI let users save such a configuration silently — the
 * chain just terminated mid-walk. `wouldCreateIsACycle(childName, parentName)`
 * lets the settings UI detect and block (with a clear warning) the assignment
 * before it is written, covering both the `is_a_parent` dropdown and the
 * `can_be_children` checklist (which writes back each child's is_a_parent).
 *
 * These tests lock in that detection. The function takes all collaborators via
 * `setInheritanceDeps`, so no DOM or jsdom is needed — a fake `all_entities`
 * map is enough.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  setInheritanceDeps,
  wouldCreateIsACycle,
} from '../client/src/core/inheritance.js';

/** Builds an entity entry of the `{ relation: {...} }` shape the engine expects. */
function entity(name, columns, items = [], relOptions = {}) {
  return { relation: { name, columns, items, rel_options: relOptions } };
}

/** A column-definition helper. */
function col(extra = {}) { return { attribute_kind: ['string'], ...extra }; }

test('wouldCreateIsACycle: a self-parent is a cycle', () => {
  const entities = {
    Dog: entity('Dog', { id: col() }, [], {}),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.equal(wouldCreateIsACycle('Dog', 'Dog'), true);
});

test('wouldCreateIsACycle: a fresh parent assignment is allowed', () => {
  const entities = {
    Animal: entity('Animal', { id: col() }, [], {}),
    Dog: entity('Dog', { id: col() }, [], {}),
  };
  setInheritanceDeps({ all_entities: entities });
  // Dog → Animal: Animal has no ancestors, so no loop.
  assert.equal(wouldCreateIsACycle('Dog', 'Animal'), false);
});

test('wouldCreateIsACycle: direct A→B→A loop is detected', () => {
  // B already inherits from A. Setting A's parent to B would close the loop.
  const entities = {
    A: entity('A', { id: col() }, [], {}),
    B: entity('B', { id: col() }, [], { show_is_a: true, is_a_parent: 'A' }),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.equal(wouldCreateIsACycle('A', 'B'), true);
});

test('wouldCreateIsACycle: indirect (multi-level) loop is detected', () => {
  // Chain: C is_a B is_a A. Setting A's parent to C would loop A→C→B→A.
  const entities = {
    A: entity('A', { id: col() }, [], {}),
    B: entity('B', { id: col() }, [], { show_is_a: true, is_a_parent: 'A' }),
    C: entity('C', { id: col() }, [], { show_is_a: true, is_a_parent: 'B' }),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.equal(wouldCreateIsACycle('A', 'C'), true);
  // The reverse (C's parent already B) and a sibling assignment are fine.
  assert.equal(wouldCreateIsACycle('C', 'A'), false);
});

test('wouldCreateIsACycle: resolves through the is_a column default_value chain', () => {
  // B inherits from A via the is_a column (no is_a_parent setting).
  const entities = {
    A: entity('A', { id: col() }, [], {}),
    B: entity('B', {
      id: col(),
      is_a: { attribute_kind: ['string'], default_value: 'A' },
    }, [], { show_is_a: true, is_a_column: 'is_a' }),
  };
  setInheritanceDeps({ all_entities: entities });
  // Setting A's parent to B closes the loop discovered via default_value.
  assert.equal(wouldCreateIsACycle('A', 'B'), true);
});

test('wouldCreateIsACycle: a parallel branch (no ancestor relationship) is allowed', () => {
  // Dog and Cat both inherit from Animal but are unrelated to each other.
  const entities = {
    Animal: entity('Animal', { id: col() }, [], {}),
    Dog: entity('Dog', { id: col() }, [], { show_is_a: true, is_a_parent: 'Animal' }),
    Cat: entity('Cat', { id: col() }, [], { show_is_a: true, is_a_parent: 'Animal' }),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.equal(wouldCreateIsACycle('Dog', 'Cat'), false);
});

test('wouldCreateIsACycle: empty / missing names never report a cycle', () => {
  setInheritanceDeps({ all_entities: {} });
  assert.equal(wouldCreateIsACycle('', 'Animal'), false);
  assert.equal(wouldCreateIsACycle('Dog', ''), false);
  assert.equal(wouldCreateIsACycle(null, null), false);
});
