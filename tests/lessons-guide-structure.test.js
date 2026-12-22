import { test } from 'node:test';
import assert from 'node:assert/strict';

import { INTERFACE_CLASS_ACTION_JSON } from '../client/src/entities_as_json.js';

/**
 * Guard test: every `interface_class_action` row must carry a structurally valid
 * Guide cell so a future entity edit can't silently drop one and disable
 * auto-completion / the demo for that step.
 *
 * A valid Guide is `{ v, milestone: {...}, demo: {...} }` where:
 *   - milestone.on is a non-empty array of known event types
 *   - exactly one detection mode is described: `target` (+ match self|closest),
 *     `outside` (array), `custom` (a known sort_* predicate), or a bare `requires`
 *   - demo.steps is an array; every step is a target step, a clickOutside step,
 *     or (defensively) empty
 */

const KNOWN_EVENTS = new Set([
  'click', 'change', 'input', 'keydown', 'mouseup', 'mousedown',
  'dblclick', 'contextmenu', 'focusin', 'focus', 'mouseenter'
]);

const KNOWN_CUSTOM = new Set([
  'sort_asc', 'sort_desc', 'sort_remove', 'sort_simple', 'sort_multi', 'sort_clear'
]);

function columnIndex(entity, name) {
  return Object.keys(entity.columns).indexOf(name);
}

const guideIdx = columnIndex(INTERFACE_CLASS_ACTION_JSON, 'Guide');
const idIdx = columnIndex(INTERFACE_CLASS_ACTION_JSON, 'ID');
const rows = INTERFACE_CLASS_ACTION_JSON.items;

function validateMilestone(m, label) {
  assert.ok(m && typeof m === 'object', `${label}: milestone must be an object`);
  assert.ok(Array.isArray(m.on) && m.on.length > 0, `${label}: milestone.on must be a non-empty array`);
  m.on.forEach(ev => assert.ok(KNOWN_EVENTS.has(ev), `${label}: unknown milestone event "${ev}"`));

  if (m.key !== undefined) {
    assert.ok(Array.isArray(m.key) && m.key.length > 0, `${label}: milestone.key must be a non-empty array when present`);
  }

  if (m.custom != null) {
    assert.ok(KNOWN_CUSTOM.has(m.custom), `${label}: unknown custom predicate "${m.custom}"`);
  }
  if (m.target != null) {
    assert.equal(typeof m.target, 'string', `${label}: milestone.target must be a string`);
    assert.ok(['self', 'closest'].includes(m.match), `${label}: target milestone needs match self|closest`);
  }
  if (m.outside != null) {
    assert.ok(Array.isArray(m.outside) && m.outside.length > 0, `${label}: milestone.outside must be a non-empty array`);
  }

  // `outside` and `target` are mutually exclusive detection modes (sort `custom`
  // milestones legitimately also carry a `target` — the column header — so custom
  // is allowed to coexist). Every milestone must declare at least one mode: a
  // target, an outside set, a custom predicate, a bare `requires` selector, or a
  // key filter (e.g. "press Escape anywhere").
  assert.ok(!(m.target != null && m.outside != null),
    `${label}: milestone cannot use both target and outside`);
  const hasMode = m.target != null || m.outside != null || m.custom != null ||
    (typeof m.requires === 'string' && m.requires.length > 0) ||
    (Array.isArray(m.key) && m.key.length > 0);
  assert.ok(hasMode, `${label}: milestone must declare target, outside, custom, requires, or key`);
  if (m.requires !== undefined) {
    assert.equal(typeof m.requires, 'string', `${label}: milestone.requires must be a string`);
  }
}

function validateDemo(d, label) {
  assert.ok(d && typeof d === 'object', `${label}: demo must be an object`);
  assert.ok(Array.isArray(d.steps), `${label}: demo.steps must be an array`);
  d.steps.forEach((step, i) => {
    assert.ok(step && typeof step === 'object', `${label}: demo step ${i} must be an object`);
    if (step.clickOutside) {
      assert.equal(step.clickOutside, true, `${label}: demo step ${i} clickOutside must be true`);
      if (step.requires !== undefined) {
        assert.equal(typeof step.requires, 'string', `${label}: demo step ${i} requires must be a string`);
      }
    } else {
      assert.equal(typeof step.target, 'string', `${label}: demo step ${i} must have a string target`);
      if (step.click !== undefined) {
        assert.equal(typeof step.click, 'boolean', `${label}: demo step ${i} click must be a boolean`);
      }
    }
  });
  if (d.repeatable !== undefined) {
    assert.equal(typeof d.repeatable, 'boolean', `${label}: demo.repeatable must be a boolean`);
  }
}

test('action entity has a Guide column', () => {
  assert.ok(guideIdx >= 0, 'interface_class_action must define a Guide column');
  assert.ok(idIdx >= 0, 'interface_class_action must define an ID column');
});

test('there are migrated action rows to validate', () => {
  assert.ok(Array.isArray(rows) && rows.length > 0, 'interface_class_action must have items');
});

test('every interface_class_action row has a structurally valid Guide cell', () => {
  rows.forEach(row => {
    const actionId = row[idIdx];
    const label = `action ${actionId}`;
    const guide = row[guideIdx];

    assert.ok(guide && typeof guide === 'object' && !Array.isArray(guide), `${label}: Guide cell must be an object`);
    validateMilestone(guide.milestone, label);
    validateDemo(guide.demo, label);
  });
});

test('custom (sort) milestones always listen on click', () => {
  rows.forEach(row => {
    const guide = row[guideIdx];
    const m = guide && guide.milestone;
    if (m && m.custom) {
      assert.ok(m.on.includes('click'), `action ${row[idIdx]}: sort milestone should listen on click`);
    }
  });
});

import { INTERFACE_CLASS_JSON } from '../client/src/entities_as_json.js';
import { getAssociationForeignKey, getAssociationEntity } from '../client/src/core/associations.js';
import { lessonCatalog } from '../client/src/core/lesson-progress.js';

test('published lessons have unique steps, valid references, contiguous order and six translations', () => {
  const { leaves, byId } = lessonCatalog();
  assert.equal(INTERFACE_CLASS_JSON.items.length, 53);
  assert.equal(leaves.length, 47);
  assert.equal(rows.length, 151);
  assert.equal(new Set(rows.map(row => String(row[idIdx]))).size, 151);
  const classCols = Object.keys(INTERFACE_CLASS_JSON.columns);
  const classIdIdx = classCols.indexOf('ID');
  const classParentIdx = classCols.indexOf('parent');
  const classOrderIdx = classCols.indexOf('Order');
  const initChildren = INTERFACE_CLASS_JSON.items
    .filter(row => {
      const p = row[classParentIdx];
      return p?.items?.length && String(getAssociationForeignKey(p.items[0], p)) === '1';
    })
    .sort((a, b) => a[classOrderIdx] - b[classOrderIdx]);
  assert.deepEqual(initChildren.map(row => String(row[classIdIdx])), ['2', '3', '4', '11', '60', '20', '21', '22']);
  assert.deepEqual(initChildren.map(row => row[classOrderIdx]), [1, 2, 3, 4, 5, 6, 7, 8]);
  const orders = new Map(leaves.map(l => [l.id, []]));
  for (const [id, ref, context, , order] of rows) {
    assert.equal(ref.items.length, 1);
    assert.equal(getAssociationEntity(ref.items[0], ref), 'interface_class');
    const lesson = String(getAssociationForeignKey(ref.items[0], ref));
    assert.ok(byId.has(lesson), id);
    orders.get(lesson).push(order);
    for (const lang of ['pt','en','es','fr','it','de']) assert.ok(context[lang]?.trim(), `${id}: ${lang}`);
  }
  for (const [id, values] of orders) {
    assert.ok(values.length, id);
    assert.deepEqual(values.sort((a,b) => a-b), values.map((_,i) => i+1), id);
  }
});
