/**
 * Tests for the template-action gating + legacy migration behavior.
 *
 * Background: the relation `show_templates` flag is the single authoritative
 * gate for the template ops (Template Manage/Enter/Exit/Apply) in the actions
 * menu. The default `general_always_visible_options` checklist no longer lists
 * those ops. Older relations baked them into the checklist without ever setting
 * `show_templates`, so `resolveShowTemplatesFlag` migrates them by defaulting the
 * flag to true when legacy template ops are still present. This must hold on
 * EVERY load path (parseRelation and initRelationInstance share the helper) so
 * template actions never silently disappear.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_REL_OPTIONS,
  TEMPLATE_ALWAYS_VISIBLE_OPS,
  resolveShowTemplatesFlag
} from '../client/src/core/constants.js';

test('default checklist does not bake in template ops; they are seeded by the merge', () => {
  // The template ops are NOT baked into the raw default checklist — they are
  // seeded additively by mergeRelOptions when show_templates is on. This keeps
  // the per-relation merge the single place that controls template visibility.
  const hasTemplateOp = DEFAULT_REL_OPTIONS.general_always_visible_options
    .some(op => TEMPLATE_ALWAYS_VISIBLE_OPS.includes(op));
  assert.equal(hasTemplateOp, false);
  // Templates are now ON by default for every relation.
  assert.equal(DEFAULT_REL_OPTIONS.show_templates, true);
});

test('explicit show_templates value always wins', () => {
  assert.equal(resolveShowTemplatesFlag({ show_templates: true }), true);
  assert.equal(resolveShowTemplatesFlag({ show_templates: false }), false);
  // Explicit false wins even when legacy template ops are present.
  assert.equal(
    resolveShowTemplatesFlag({
      show_templates: false,
      general_always_visible_options: ['New', 'Template Enter', 'Template Apply']
    }),
    false
  );
});

test('legacy relation with template ops in checklist migrates to enabled', () => {
  // No explicit flag, but checklist still lists template ops (old default).
  assert.equal(
    resolveShowTemplatesFlag({
      general_always_visible_options: ['New', 'Template Enter', 'Template Exit', 'Template Apply']
    }),
    true
  );
  // Any single template op is enough to trigger the migration.
  assert.equal(
    resolveShowTemplatesFlag({ general_always_visible_options: ['Template Manage'] }),
    true
  );
});

test('relation without template ops falls back to default (on)', () => {
  // No explicit flag and no legacy template op in the checklist → the standard
  // default now enables templates for every relation.
  assert.equal(
    resolveShowTemplatesFlag({ general_always_visible_options: ['New', 'Advanced Search'] }),
    true
  );
  assert.equal(resolveShowTemplatesFlag({}), true);
  assert.equal(resolveShowTemplatesFlag(null), true);
  assert.equal(resolveShowTemplatesFlag(undefined), true);
});
