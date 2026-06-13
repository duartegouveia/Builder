/**
 * Unit tests for the shared rel_options merge in client/src/core/constants.js.
 *
 * A relation can be loaded two ways:
 *   - via the JSON editor → parseRelation() in client/src/relation-builder.js
 *   - as a live instance   → initRelationInstance() in client/src/views/relation-instance.js
 *
 * Both paths historically listed rel_options fields by hand and drifted apart,
 * silently dropping different saved options (the JSON-editor path notably lost
 * the inheritance/hierarchy settings). They now both funnel through the single
 * mergeRelOptions(parsedRelOptions) helper, so these tests lock in that helper's
 * contract: every saved option survives, missing ones fall back to defaults,
 * default arrays/objects are cloned (never shared), the legacy show_templates
 * migration is honored, and the produced field set is identical no matter which
 * path called it.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_REL_OPTIONS,
  TEMPLATE_ALWAYS_VISIBLE_OPS,
  mergeRelOptions,
  resolveShowTemplatesFlag,
} from '../client/src/core/constants.js';

/**
 * Re-implements exactly how each load path derives its rel_options field set
 * from the persisted input, so the "same field set" assertion exercises the
 * real call shape used in the source rather than a hand-written expectation.
 *
 * parseRelation (relation-builder.js):
 *   data.rel_options = mergeRelOptions(data.rel_options || {})
 *
 * initRelationInstance (relation-instance.js):
 *   instanceState.rel_options = mergeRelOptions(relationData.rel_options || {})
 *   instanceState.rel_options.uiState = deserializeUiState(...)  // caller-added, non-default key
 */
function parsePathRelOptions(relationData) {
  return mergeRelOptions(relationData.rel_options || {});
}

function instancePathRelOptions(relationData) {
  const relOptions = mergeRelOptions(relationData.rel_options || {});
  // The instance loader layers a deserialized uiState on top of the shared merge.
  // It is intentionally NOT a DEFAULT_REL_OPTIONS key (see core/state.js).
  relOptions.uiState = { __uiState: true };
  return relOptions;
}

test('mergeRelOptions preserves every saved rel_option value', () => {
  const saved = {
    // inheritance settings — previously dropped on the JSON-editor path
    show_is_a: true,
    is_a_column: 'parent_type',
    can_be_column: 'allowed_children',
    is_a_parent: 'Thing',
    can_be_children: ['Person', 'Organization'],
    // hierarchy settings
    show_hierarchy: true,
    hierarchy_column: 'reports_to',
    hierarchy_childs_column: 'subordinates',
    hierarchy_show_column: 'name',
    hierarchy_root_value: 'CEO',
    hierarchy_initial_value: 'CTO',
    // a few unrelated saved options for good measure
    editable: true,
    show_id: false,
    cardinality_max: 25,
  };

  const merged = mergeRelOptions(saved);

  for (const [key, value] of Object.entries(saved)) {
    assert.deepEqual(merged[key], value, `saved rel_option "${key}" must survive the merge`);
  }
});

test('mergeRelOptions fills missing options from defaults', () => {
  const merged = mergeRelOptions({ editable: true });

  // explicitly provided value wins
  assert.equal(merged.editable, true);

  // everything else falls back to DEFAULT_REL_OPTIONS
  assert.equal(merged.show_is_a, DEFAULT_REL_OPTIONS.show_is_a);
  assert.equal(merged.is_a_column, DEFAULT_REL_OPTIONS.is_a_column);
  assert.equal(merged.can_be_column, DEFAULT_REL_OPTIONS.can_be_column);
  assert.equal(merged.is_a_parent, DEFAULT_REL_OPTIONS.is_a_parent);
  assert.deepEqual(merged.can_be_children, DEFAULT_REL_OPTIONS.can_be_children);
  assert.equal(merged.hierarchy_childs_column, DEFAULT_REL_OPTIONS.hierarchy_childs_column);
});

test('mergeRelOptions(undefined) returns a fully-populated defaults object', () => {
  const merged = mergeRelOptions(undefined);
  const mergedEmpty = mergeRelOptions({});

  assert.deepEqual(
    Object.keys(merged).sort(),
    Object.keys(DEFAULT_REL_OPTIONS).sort(),
    'merging nothing must still produce the complete default field set'
  );
  assert.deepEqual(merged, mergedEmpty, 'undefined and {} inputs must merge identically');
});

test('mergeRelOptions produces exactly the DEFAULT_REL_OPTIONS field set', () => {
  // No matter the input, the shared merge only ever emits keys declared in the
  // defaults. This is what guarantees the two load paths agree on the field set.
  const merged = mergeRelOptions({
    show_is_a: true,
    some_unknown_legacy_field: 'ignored',
  });

  assert.deepEqual(
    Object.keys(merged).sort(),
    Object.keys(DEFAULT_REL_OPTIONS).sort()
  );
  assert.ok(!('some_unknown_legacy_field' in merged), 'unknown keys are not carried through');
});

test('mergeRelOptions clones default arrays/objects (no sharing with DEFAULT_REL_OPTIONS)', () => {
  const a = mergeRelOptions({});
  const b = mergeRelOptions({});

  // The defaulted array must not be the same reference as the shared default...
  assert.notEqual(a.can_be_children, DEFAULT_REL_OPTIONS.can_be_children);
  assert.notEqual(a.sortCriteria, DEFAULT_REL_OPTIONS.sortCriteria);
  assert.notEqual(a.order, DEFAULT_REL_OPTIONS.order);

  // ...and two merged results must not share the same reference either.
  assert.notEqual(a.can_be_children, b.can_be_children);
  assert.notEqual(a.order, b.order);

  // Mutating one merged result must not affect the other or the shared default.
  a.can_be_children.push('Mutated');
  a.order.DragDrop_Order = false;
  a.sortCriteria.push({ column: 0 });

  assert.deepEqual(b.can_be_children, [], 'sibling merge must be unaffected');
  assert.equal(b.order.DragDrop_Order, true, 'sibling merge must be unaffected');
  assert.deepEqual(b.sortCriteria, [], 'sibling merge must be unaffected');
  assert.deepEqual(
    DEFAULT_REL_OPTIONS.can_be_children,
    [],
    'shared DEFAULT_REL_OPTIONS must never be mutated'
  );
  assert.equal(DEFAULT_REL_OPTIONS.order.DragDrop_Order, true);
});

test('parseRelation and initRelationInstance produce the same rel_options field set', () => {
  const relationData = {
    rel_options: {
      show_is_a: true,
      is_a_parent: 'Thing',
      can_be_children: ['Person'],
      show_hierarchy: true,
      hierarchy_childs_column: 'kids',
      editable: true,
    },
  };

  const parseFields = Object.keys(parsePathRelOptions(relationData)).sort();
  const instanceFields = Object.keys(instancePathRelOptions(relationData)).sort();

  // The instance path layers one extra caller-added key (uiState) on top of the
  // shared merge; strip it before comparing the saved-option field sets.
  const instanceSavedFields = instanceFields.filter((k) => k !== 'uiState');

  assert.deepEqual(
    parseFields,
    instanceSavedFields,
    'both load paths must agree on exactly the saved rel_options field set'
  );
  assert.deepEqual(
    parseFields,
    Object.keys(DEFAULT_REL_OPTIONS).sort(),
    'the agreed field set is the full DEFAULT_REL_OPTIONS key set'
  );
  assert.ok(
    instanceFields.includes('uiState'),
    'the instance path additionally carries the caller-added uiState key'
  );
});

test('parseRelation and initRelationInstance preserve the same saved values', () => {
  const relationData = {
    rel_options: {
      show_is_a: true,
      is_a_column: 'parent_type',
      can_be_column: 'allowed',
      is_a_parent: 'CreativeWork',
      can_be_children: ['Article', 'Book'],
      hierarchy_childs_column: 'descendants',
    },
  };

  const parsed = parsePathRelOptions(relationData);
  const instance = instancePathRelOptions(relationData);

  for (const key of Object.keys(relationData.rel_options)) {
    assert.deepEqual(parsed[key], instance[key], `both paths must agree on "${key}"`);
    assert.deepEqual(parsed[key], relationData.rel_options[key], `"${key}" must be preserved`);
  }
});

test('resolveShowTemplatesFlag: explicit value always wins', () => {
  assert.equal(resolveShowTemplatesFlag({ show_templates: true }), true);
  assert.equal(resolveShowTemplatesFlag({ show_templates: false }), false);

  // explicit false wins even when legacy template ops are still listed
  assert.equal(
    resolveShowTemplatesFlag({
      show_templates: false,
      general_always_visible_options: [...TEMPLATE_ALWAYS_VISIBLE_OPS],
    }),
    false
  );
});

test('resolveShowTemplatesFlag: legacy checklist migration enables templates', () => {
  // No explicit flag, but a template op is still baked into the checklist →
  // migrate to true so those actions don't silently vanish.
  assert.equal(
    resolveShowTemplatesFlag({
      general_always_visible_options: ['New', TEMPLATE_ALWAYS_VISIBLE_OPS[0]],
    }),
    true
  );

  // No explicit flag and no template op in the checklist → standard default.
  assert.equal(
    resolveShowTemplatesFlag({ general_always_visible_options: ['New', 'Edit'] }),
    DEFAULT_REL_OPTIONS.show_templates
  );

  // No options at all → standard default.
  assert.equal(resolveShowTemplatesFlag(undefined), DEFAULT_REL_OPTIONS.show_templates);
  assert.equal(resolveShowTemplatesFlag({}), DEFAULT_REL_OPTIONS.show_templates);
});

test('mergeRelOptions routes show_templates through the legacy migration', () => {
  // legacy checklist with template ops but no explicit flag → migrated to true
  const migrated = mergeRelOptions({
    general_always_visible_options: ['New', TEMPLATE_ALWAYS_VISIBLE_OPS[0]],
  });
  assert.equal(migrated.show_templates, true);

  // explicit flag survives the merge unchanged
  const explicit = mergeRelOptions({ show_templates: true });
  assert.equal(explicit.show_templates, true);

  // nothing relevant → default
  const plain = mergeRelOptions({});
  assert.equal(plain.show_templates, DEFAULT_REL_OPTIONS.show_templates);
});
