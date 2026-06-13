/**
 * Tests for conditional visibility (showhide) on layout container attributes
 * (group / tabsheet / accordion) in client/src/core/conditional.js.
 *
 * Container attributes are ordinary attributes that carry a `showhide` config;
 * the engine must hide/show their rendered wrapper (located by `data-field-col`)
 * exactly as it does for leaf fields. These tests verify:
 *   - getShowHideConfig / isFieldHidden treat a container att like any att;
 *   - applyConditionalVisibility hides the container wrapper (and therefore its
 *     members, which live inside it) when the condition is not met, reading the
 *     source value from the row (the view-mode case where no input exists).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getShowHideConfig,
  isFieldHidden,
  applyConditionalVisibility
} from '../client/src/core/conditional.js';

/* ------------------------------------------------------------------ *
 * Minimal DOM double — only what the conditional engine touches.
 * ------------------------------------------------------------------ */

function makeEl(attrs = {}) {
  const classes = new Set();
  return {
    attrs,
    tagName: attrs.tagName || 'DIV',
    style: {},
    classList: {
      _set: classes,
      toggle(name, force) {
        const on = force === undefined ? !classes.has(name) : !!force;
        if (on) classes.add(name); else classes.delete(name);
        return on;
      },
      contains(name) { return classes.has(name); }
    },
    matchesSel(sel) {
      // Supports `[attr="val"]` (single token only).
      const m = sel.match(/^\[([\w-]+)="([^"]*)"\]$/);
      if (!m) return false;
      return String(this.attrs[m[1]]) === m[2];
    }
  };
}

function makeContainer(elements) {
  const matchAny = (el, selector) =>
    selector.split(',').map(s => s.trim()).some(tok => el.matchesSel(tok));
  return {
    querySelector(selector) {
      return elements.find(el => matchAny(el, selector)) || null;
    },
    querySelectorAll(selector) {
      return elements.filter(el => matchAny(el, selector));
    }
  };
}

/* ------------------------------------------------------------------ *
 * State helpers
 * ------------------------------------------------------------------ */

function makeState(columns) {
  // columns: [{ name, att }]
  return {
    columnNames: columns.map(c => c.name),
    columnAtts: columns.map(c => c.att || null),
    conditionalDependencies: null
  };
}

test('getShowHideConfig reads a container attribute showhide like any att', () => {
  const att = {
    attribute_kind: ['tabsheet'],
    tabsheet: { position: 'top', dynamic_items: ['notes'] },
    showhide: { is_show: true, conditions_and: [{ column: 'type', value: ['advanced'] }] }
  };
  const cfg = getShowHideConfig(att);
  assert.ok(cfg);
  assert.equal(cfg.is_show, true);
  assert.equal(cfg.conditions_and.length, 1);
});

test('isFieldHidden: is_show container hidden until condition met (row-value resolver)', () => {
  const st = makeState([
    { name: 'type' },
    {
      name: 'advancedTab',
      att: {
        attribute_kind: ['accordion'],
        accordion: { collapsed: false, dynamic_items: ['notes'] },
        showhide: { is_show: true, conditions_and: [{ column: 'type', value: ['advanced'] }] }
      }
    }
  ]);
  const containerIdx = 1;
  // Resolver reads the row: index 0 = 'type'.
  const hiddenWhenBasic = isFieldHidden(st, containerIdx, (i) => (['basic'])[i]);
  const hiddenWhenAdvanced = isFieldHidden(st, containerIdx, (i) => (['advanced'])[i]);
  assert.equal(hiddenWhenBasic, true, 'hidden when condition not met');
  assert.equal(hiddenWhenAdvanced, false, 'visible when condition met');
});

test('isFieldHidden: is_show:false container hides when condition met', () => {
  const st = makeState([
    { name: 'type' },
    {
      name: 'legacyGroup',
      att: {
        attribute_kind: ['group'],
        group: { orientation: 'vertical', dynamic_items: ['old'] },
        showhide: { is_show: false, conditions_and: [{ column: 'type', value: ['archived'] }] }
      }
    }
  ]);
  assert.equal(isFieldHidden(st, 1, () => 'archived'), true);
  assert.equal(isFieldHidden(st, 1, () => 'active'), false);
});

test('applyConditionalVisibility hides the container wrapper located by data-field-col', () => {
  const st = makeState([
    { name: 'type' },
    {
      name: 'advancedTab',
      att: {
        attribute_kind: ['tabsheet'],
        tabsheet: { position: 'top', dynamic_items: ['notes'] },
        showhide: { is_show: true, conditions_and: [{ column: 'type', value: ['advanced'] }] }
      }
    }
  ]);
  // Container wrapper carries data-field-col="1"; source field is a view-mode
  // span with no data-col, so the resolver falls back to the row value.
  const wrapper = makeEl({ 'data-field-col': '1' });
  const container = makeContainer([wrapper]);

  // Row: type = 'basic' → condition not met → container hidden.
  applyConditionalVisibility(container, st, ['basic', null]);
  assert.equal(wrapper.style.display, 'none');
  assert.equal(wrapper.classList.contains('row-field-conditionally-hidden'), true);

  // Row: type = 'advanced' → condition met → container shown.
  applyConditionalVisibility(container, st, ['advanced', null]);
  assert.equal(wrapper.style.display, '');
  assert.equal(wrapper.classList.contains('row-field-conditionally-hidden'), false);
});

test('applyConditionalVisibility leaves containers without showhide untouched', () => {
  const st = makeState([
    { name: 'type' },
    {
      name: 'plainGroup',
      att: { attribute_kind: ['group'], group: { orientation: 'horizontal', dynamic_items: [] } }
    }
  ]);
  const wrapper = makeEl({ 'data-field-col': '1' });
  const container = makeContainer([wrapper]);
  applyConditionalVisibility(container, st, ['basic', null]);
  assert.equal(wrapper.style.display, undefined, 'untouched: no display set');
});
