/**
 * Node harness for the user-configurable IS-A inheritance resolution in
 * client/src/core/inheritance.js.
 *
 * Task #156 let users pick the inheritance parent and the allowed children from
 * the relation settings UI, persisted on `rel_options.is_a_parent` and
 * `rel_options.can_be_children`. The IS-A engine now reads those settings:
 *   - `getIsAChain` resolves the parent from `is_a_parent` first, falling back
 *     to the is_a column's `default_value` when no explicit parent is set.
 *   - `getCanBeChildren` returns the union of the explicit `can_be_children`
 *     list and the children discovered by scanning every entity's is_a config,
 *     de-duplicated and filtered to entities that actually exist.
 *
 * These tests lock in that resolution. The data-layer functions take all
 * collaborators via `setInheritanceDeps`, so no DOM or jsdom is needed — a fake
 * `all_entities` map is enough.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  setInheritanceDeps,
  getIsAChain,
  getCanBeChildren,
} from '../client/src/core/inheritance.js';

/** Builds an entity entry of the `{ relation: {...} }` shape the engine expects. */
function entity(name, columns, items = [], relOptions = {}) {
  return { relation: { name, columns, items, rel_options: relOptions } };
}

/** A column-definition helper. */
function col(extra = {}) { return { attribute_kind: ['string'], ...extra }; }

/* =============================== getIsAChain ============================== */

test('getIsAChain: resolves the parent from is_a_parent (settings) first', () => {
  const entities = {
    Animal: entity('Animal', { id: col(), name: col() }, [], {}),
    Dog: entity('Dog', { id: col(), name: col() }, [], {
      show_is_a: true,
      is_a_parent: 'Animal',
    }),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.deepEqual(getIsAChain('Dog'), ['Animal']);
});

test('getIsAChain: is_a_parent wins over the is_a column default_value', () => {
  // The column default_value points one way, the settings override the other.
  const entities = {
    Animal: entity('Animal', { id: col(), name: col() }, [], {}),
    Vehicle: entity('Vehicle', { id: col(), name: col() }, [], {}),
    Dog: entity('Dog', {
      id: col(), name: col(),
      is_a: { attribute_kind: ['string'], default_value: 'Vehicle' },
    }, [], {
      show_is_a: true,
      is_a_column: 'is_a',
      is_a_parent: 'Animal',
    }),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.deepEqual(getIsAChain('Dog'), ['Animal']);
});

test('getIsAChain: falls back to the is_a column default_value when no is_a_parent', () => {
  const entities = {
    Animal: entity('Animal', { id: col(), name: col() }, [], {}),
    Dog: entity('Dog', {
      id: col(), name: col(),
      is_a: { attribute_kind: ['string'], default_value: 'Animal' },
    }, [], {
      show_is_a: true,
      is_a_column: 'is_a',
    }),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.deepEqual(getIsAChain('Dog'), ['Animal']);
});

test('getIsAChain: walks a multi-level chain mixing settings and default_value', () => {
  // Dog: is_a_parent=Mammal (settings). Mammal: default_value=Animal (column).
  const entities = {
    Animal: entity('Animal', { id: col(), name: col() }, [], {}),
    Mammal: entity('Mammal', {
      id: col(), name: col(),
      is_a: { attribute_kind: ['string'], default_value: 'Animal' },
    }, [], { show_is_a: true, is_a_column: 'is_a' }),
    Dog: entity('Dog', {
      id: col(), name: col(),
      is_a: { attribute_kind: ['string'], default_value: 'Animal' },
    }, [], { show_is_a: true, is_a_column: 'is_a', is_a_parent: 'Mammal' }),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.deepEqual(getIsAChain('Dog'), ['Mammal', 'Animal']);
});

test('getIsAChain: returns empty when show_is_a is disabled', () => {
  const entities = {
    Animal: entity('Animal', { id: col(), name: col() }, [], {}),
    Dog: entity('Dog', { id: col(), name: col() }, [], {
      // show_is_a omitted → inheritance off even with an explicit parent.
      is_a_parent: 'Animal',
    }),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.deepEqual(getIsAChain('Dog'), []);
});

test('getIsAChain: stops on a self-referential parent (no infinite loop)', () => {
  const entities = {
    Dog: entity('Dog', { id: col(), name: col() }, [], {
      show_is_a: true,
      is_a_parent: 'Dog',
    }),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.deepEqual(getIsAChain('Dog'), []);
});

test('getIsAChain: visited-set guard breaks a circular is_a_parent loop', () => {
  // A → B → A. The chain must terminate, not loop forever.
  const entities = {
    A: entity('A', { id: col() }, [], { show_is_a: true, is_a_parent: 'B' }),
    B: entity('B', { id: col() }, [], { show_is_a: true, is_a_parent: 'A' }),
  };
  setInheritanceDeps({ all_entities: entities });
  // Walking from A pushes B, then B pushes A, then revisiting A is blocked by
  // the visited-set guard → the chain terminates at ['B', 'A'] (no infinite loop).
  assert.deepEqual(getIsAChain('A'), ['B', 'A']);
});

/* ============================= getCanBeChildren =========================== */

test('getCanBeChildren: returns the explicit can_be_children list', () => {
  const entities = {
    Animal: entity('Animal', { id: col(), name: col() }, [], {
      can_be_children: ['Dog', 'Cat'],
    }),
    Dog: entity('Dog', { id: col(), name: col() }, [], {}),
    Cat: entity('Cat', { id: col(), name: col() }, [], {}),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.deepEqual(getCanBeChildren('Animal').sort(), ['Cat', 'Dog']);
});

test('getCanBeChildren: scans children declaring this entity via default_value', () => {
  const entities = {
    Animal: entity('Animal', { id: col(), name: col() }, [], {}),
    Dog: entity('Dog', {
      id: col(), name: col(),
      is_a: { attribute_kind: ['string'], default_value: 'Animal' },
    }, [], { show_is_a: true, is_a_column: 'is_a' }),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.deepEqual(getCanBeChildren('Animal'), ['Dog']);
});

test('getCanBeChildren: scans children declaring this entity via is_a_parent setting', () => {
  const entities = {
    Animal: entity('Animal', { id: col(), name: col() }, [], {}),
    Dog: entity('Dog', { id: col(), name: col() }, [], {
      show_is_a: true,
      is_a_parent: 'Animal',
    }),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.deepEqual(getCanBeChildren('Animal'), ['Dog']);
});

test('getCanBeChildren: unions explicit list with scanned children, de-duplicated', () => {
  // Dog appears in both the explicit list AND scans (default_value) → once only.
  const entities = {
    Animal: entity('Animal', { id: col(), name: col() }, [], {
      can_be_children: ['Dog', 'Cat'],
    }),
    Dog: entity('Dog', {
      id: col(), name: col(),
      is_a: { attribute_kind: ['string'], default_value: 'Animal' },
    }, [], { show_is_a: true, is_a_column: 'is_a' }),
    Cat: entity('Cat', { id: col(), name: col() }, [], {}),
    Bird: entity('Bird', { id: col(), name: col() }, [], {
      show_is_a: true,
      is_a_parent: 'Animal',
    }),
  };
  setInheritanceDeps({ all_entities: entities });
  const children = getCanBeChildren('Animal');
  // Explicit Dog/Cat plus scanned Bird; Dog (also scanned) is not duplicated.
  assert.deepEqual(children.sort(), ['Bird', 'Cat', 'Dog']);
  assert.equal(children.filter(c => c === 'Dog').length, 1);
});

test('getCanBeChildren: filters explicit entries to entities that exist', () => {
  const entities = {
    Animal: entity('Animal', { id: col(), name: col() }, [], {
      can_be_children: ['Dog', 'Ghost'], // Ghost is not a registered entity
    }),
    Dog: entity('Dog', { id: col(), name: col() }, [], {}),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.deepEqual(getCanBeChildren('Animal'), ['Dog']);
});

test('getCanBeChildren: never includes the entity itself', () => {
  const entities = {
    Animal: entity('Animal', { id: col(), name: col() }, [], {
      can_be_children: ['Animal', 'Dog'], // self-reference must be dropped
    }),
    Dog: entity('Dog', { id: col(), name: col() }, [], {}),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.deepEqual(getCanBeChildren('Animal'), ['Dog']);
});

test('getCanBeChildren: returns empty when there are no children', () => {
  const entities = {
    Animal: entity('Animal', { id: col(), name: col() }, [], {}),
    Vehicle: entity('Vehicle', { id: col(), name: col() }, [], {}),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.deepEqual(getCanBeChildren('Animal'), []);
});

test('getCanBeChildren: ignores would-be children with show_is_a disabled', () => {
  const entities = {
    Animal: entity('Animal', { id: col(), name: col() }, [], {}),
    Dog: entity('Dog', {
      id: col(), name: col(),
      is_a: { attribute_kind: ['string'], default_value: 'Animal' },
    }, [], { /* show_is_a omitted → not scanned as a child */ is_a_column: 'is_a' }),
  };
  setInheritanceDeps({ all_entities: entities });
  assert.deepEqual(getCanBeChildren('Animal'), []);
});
