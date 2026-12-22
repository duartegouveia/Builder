/**
 * Unit tests for "template mode" itself — the reference-swap that points a
 * relation's live `items` array at a template's row array and back again, in
 * client/src/core/templates.js.
 *
 * Companion to:
 *   - template-engine.test.js      (applyTemplate / renameTemplate / deleteTemplate)
 *   - template-persistence.test.js (localStorage snapshot/restore round-trip)
 *
 * This file locks in the riskiest, previously-untested part of the engine: the
 * mode swap. The module's own header flags a DATA CORRUPTION RISK if a stale
 * `items` reference is mutated, so these tests prove the real records survive
 * entering, editing within, and exiting template mode.
 *
 *   - enterTemplateMode: saves the real `items` into `_baseItems` exactly once,
 *     swaps `items` to the template array, sets `window.templateName`, and lazily
 *     creates a missing template array (reusing an existing one in place).
 *   - exitTemplateMode: restores `items` from `_baseItems` and clears
 *     `window.templateName`.
 *   - syncItemsForMode: re-points `items` correctly for both template and normal
 *     mode, and is null-safe.
 *   - data safety: editing rows while in template mode never mutates the real
 *     `items` array (no shared-reference leak).
 *   - getActiveItems / setActiveItems: read/write the correct array per mode.
 *
 * The DOM/localStorage doubles must be installed BEFORE importing the module:
 * its top-level reads `window.templateName` and the functions touch
 * `localStorage`/`document` at call time. enter/exit/sync drive the top-bar
 * rendering (renderTemplateTopBar / hideTemplateTopBar), which touches
 * document.documentElement, document.getElementById, createElement and the bar's
 * own DOM. We install fake `el()` nodes for those so the side-effecting render
 * runs without throwing while we assert on the data-safety behavior.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { el, installFakeLocalStorage } from './helpers/fake-dom.js';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

registerGlobalsTeardown();
installFakeLocalStorage();

// window must exist before import: templates.js seeds window.templateName at
// module load. The functions read document at call time, so it can be defined
// here too.
globalThis.window = {};

// The enter/exit/sync paths render a "template top bar". Give getElementById a
// stable, fully-featured `el()` node so renderTemplateTopBar reuses it (never
// hitting document.body.insertBefore), and an inert documentElement that records
// the data-template-mode attribute.
const _templateBar = el('div', { id: 'template-top-bar' });
const _docAttrs = new Set();
globalThis.document = {
  documentElement: {
    setAttribute(k) { _docAttrs.add(k); },
    removeAttribute(k) { _docAttrs.delete(k); },
    hasAttribute(k) { return _docAttrs.has(k); }
  },
  getElementById(id) { return id === 'template-top-bar' ? _templateBar : null; },
  createElement(tag) { return el(tag); },
  body: el('body')
};

const {
  enterTemplateMode,
  exitTemplateMode,
  syncItemsForMode,
  getActiveItems,
  setActiveItems,
  isTemplateMode,
  setTemplateDeps
} = await import('../client/src/core/templates.js');

/**
 * Resets the global active-template name, the recorded doc attributes, and the
 * persisted store between tests. `all_entities` is injected so persistTemplates
 * (called by enter/exit) has a map to iterate; renderTable is a no-op.
 */
function reset(entities = {}) {
  window.templateName = '';
  _docAttrs.clear();
  if (typeof localStorage !== 'undefined') localStorage.clear();
  setTemplateDeps({ all_entities: entities, renderTable() {} });
}

/* ============================ enterTemplateMode ========================== */

test('enterTemplateMode: saves real items, swaps to template array, sets name', () => {
  reset();
  const realItems = [['real-1'], ['real-2']];
  const rel = { name: 'person', items: realItems };
  reset({ person: rel });

  enterTemplateMode({ relation: rel }, 'T');

  assert.equal(window.templateName, 'T', 'global active name set');
  assert.equal(isTemplateMode(), true, 'reports template mode active');
  assert.equal(rel._baseItems, realItems, 'real items stashed in _baseItems');
  assert.ok(Array.isArray(rel.template_items.T), 'missing template array created');
  assert.equal(rel.items, rel.template_items.T, 'items now points at the template array');
  assert.notEqual(rel.items, realItems, 'items no longer points at the real array');
});

test('enterTemplateMode: reuses an existing template array instead of replacing it', () => {
  reset();
  const existingRows = [['draft']];
  const rel = { name: 'person', items: [['real']], template_items: { T: existingRows } };
  reset({ person: rel });

  enterTemplateMode({ relation: rel }, 'T');

  assert.equal(rel.template_items.T, existingRows, 'existing template array kept in place');
  assert.equal(rel.items, existingRows, 'items points at the existing template rows');
});

test('enterTemplateMode: saves _baseItems only once across template switches', () => {
  reset();
  const realItems = [['real']];
  const rel = { name: 'person', items: realItems };
  reset({ person: rel });

  enterTemplateMode({ relation: rel }, 'A');
  // Switch straight to another template without exiting first.
  enterTemplateMode({ relation: rel }, 'B');

  assert.equal(window.templateName, 'B', 'active name follows the latest enter');
  assert.equal(rel._baseItems, realItems, '_baseItems still the ORIGINAL real items, not template A');
  assert.equal(rel.items, rel.template_items.B, 'items points at template B');
});

test('enterTemplateMode: empty name is a no-op', () => {
  reset();
  const realItems = [['real']];
  const rel = { name: 'person', items: realItems };
  reset({ person: rel });

  enterTemplateMode({ relation: rel }, '');

  assert.equal(window.templateName, '', 'still not in template mode');
  assert.equal(rel.items, realItems, 'items untouched');
  assert.equal(rel._baseItems, undefined, 'no _baseItems stashed');
});

/* ============================ exitTemplateMode ========================== */

test('exitTemplateMode: restores real items and clears the active name', () => {
  reset();
  const realItems = [['real-1'], ['real-2']];
  const rel = { name: 'person', items: realItems };
  reset({ person: rel });

  enterTemplateMode({ relation: rel }, 'T');
  // sanity: we really swapped away from the real array
  assert.notEqual(rel.items, realItems);

  exitTemplateMode({ relation: rel });

  assert.equal(window.templateName, '', 'active name cleared');
  assert.equal(isTemplateMode(), false, 'no longer in template mode');
  assert.equal(rel.items, realItems, 'items restored to the original real array');
});

test('exitTemplateMode: with no _baseItems just clears the active name', () => {
  reset();
  const rel = { name: 'person', items: [['x']] };
  reset({ person: rel });
  window.templateName = 'Ghost'; // active name with nothing stashed

  exitTemplateMode({ relation: rel });

  assert.equal(window.templateName, '', 'active name cleared');
  assert.deepEqual(rel.items, [['x']], 'items left as-is when there is nothing to restore');
});

/* ============================ syncItemsForMode ========================== */

test('syncItemsForMode: in template mode re-points items at the template array', () => {
  reset();
  const realItems = [['real']];
  const rel = { name: 'person', items: realItems, template_items: { T: [['tpl']] } };
  reset({ person: rel });
  window.templateName = 'T'; // mode flag set, but items still wrongly on the real array

  syncItemsForMode({ relation: rel });

  assert.equal(rel._baseItems, realItems, 'real items stashed if not already');
  assert.equal(rel.items, rel.template_items.T, 'items re-pointed at the template array');
});

test('syncItemsForMode: in template mode lazily creates a missing template array', () => {
  reset();
  const rel = { name: 'person', items: [['real']] };
  reset({ person: rel });
  window.templateName = 'New';

  syncItemsForMode({ relation: rel });

  assert.ok(Array.isArray(rel.template_items.New), 'missing template array created');
  assert.equal(rel.items, rel.template_items.New, 'items points at the new template array');
});

test('syncItemsForMode: in normal mode restores items from _baseItems', () => {
  reset();
  const realItems = [['real']];
  const rel = {
    name: 'person',
    items: [['tpl']],        // currently swapped to a template array
    _baseItems: realItems,
    template_items: { T: [['tpl']] }
  };
  reset({ person: rel });
  window.templateName = ''; // normal mode

  syncItemsForMode({ relation: rel });

  assert.equal(rel.items, realItems, 'items restored from _baseItems');
});

test('syncItemsForMode: is null-safe', () => {
  reset();
  assert.doesNotThrow(() => syncItemsForMode(null), 'null state tolerated');
  assert.doesNotThrow(() => syncItemsForMode({}), 'state without relation tolerated');
  assert.doesNotThrow(() => syncItemsForMode(undefined), 'undefined tolerated');
});

/* ===================== data safety across the swap ===================== */

test('editing rows in template mode never mutates the real items array', () => {
  reset();
  const realItems = [['real-1'], ['real-2']];
  const rel = { name: 'person', items: realItems };
  reset({ person: rel });

  enterTemplateMode({ relation: rel }, 'T');

  // Simulate the user adding and editing records while in template mode. These
  // operations run on st.relation.items, which is now the template array.
  rel.items.push(['template-row-1']);
  rel.items.push(['template-row-2']);
  rel.items[0][0] = 'edited-in-template';

  // The real records must be completely untouched.
  assert.deepEqual(realItems, [['real-1'], ['real-2']], 'real items unchanged by template edits');
  assert.notEqual(rel.items, realItems, 'template edits target a different array');

  // Exiting restores the pristine real records...
  exitTemplateMode({ relation: rel });
  assert.equal(rel.items, realItems, 'items back to the real array');
  assert.deepEqual(rel.items, [['real-1'], ['real-2']], 'real records intact after the round-trip');

  // ...and the template edits were preserved on the template array.
  assert.deepEqual(
    rel.template_items.T,
    [['edited-in-template'], ['template-row-2']],
    'template edits live on the template array'
  );
});

test('enter→exit→re-enter keeps the same real and template arrays', () => {
  reset();
  const realItems = [['real']];
  const rel = { name: 'person', items: realItems };
  reset({ person: rel });

  enterTemplateMode({ relation: rel }, 'T');
  rel.items.push(['draft']);
  exitTemplateMode({ relation: rel });
  assert.equal(rel.items, realItems, 'real array restored');

  enterTemplateMode({ relation: rel }, 'T');
  assert.deepEqual(rel.items, [['draft']], 're-entry shows the previously-saved template rows');
  assert.equal(rel.items, rel.template_items.T, 'items points back at the template array');
});

/* ===================== getActiveItems / setActiveItems ================= */

test('getActiveItems: returns real items in normal mode, template array in template mode', () => {
  reset();
  const realItems = [['real']];
  const rel = { name: 'person', items: realItems, template_items: { T: [['tpl']] } };
  const st = { relation: rel };
  reset({ person: rel });

  assert.equal(getActiveItems(st), realItems, 'normal mode → real items');

  window.templateName = 'T';
  assert.equal(getActiveItems(st), rel.template_items.T, 'template mode → template array');
});

test('getActiveItems: lazily creates the template array and is null-safe', () => {
  reset();
  const rel = { name: 'person', items: [] };
  const st = { relation: rel };
  reset({ person: rel });
  window.templateName = 'Fresh';

  const active = getActiveItems(st);
  assert.ok(Array.isArray(active), 'created a template array');
  assert.equal(rel.template_items.Fresh, active, 'stored under the active name');

  assert.deepEqual(getActiveItems(null), [], 'null state returns empty array');
  assert.deepEqual(getActiveItems({}), [], 'state without relation returns empty array');
});

test('setActiveItems: writes real items in normal mode, template array in template mode', () => {
  reset();
  const rel = { name: 'person', items: [['old']] };
  const st = { relation: rel };
  reset({ person: rel });

  const newReal = [['new-real']];
  setActiveItems(st, newReal);
  assert.equal(rel.items, newReal, 'normal mode → wrote st.relation.items');

  window.templateName = 'T';
  const newTpl = [['new-tpl']];
  setActiveItems(st, newTpl);
  assert.equal(rel.template_items.T, newTpl, 'template mode → wrote the template array');
  assert.equal(rel.items, newReal, 'real items untouched while writing template array');
});

test('RBTEST_modelo isolates compound values and never captures another relation during refresh', () => {
  const original = [[{ nested: [{ value: 'real' }] }]];
  const a = { name: 'A', items: original, template_items: { RBTEST_modelo: [original[0]] } };
  const b = { name: 'B', items: [['other']] };
  reset({ A: a, B: b });
  const st = { relation: a };
  enterTemplateMode(st, 'RBTEST_modelo');
  syncItemsForMode({ relation: b });
  assert.deepEqual(b, { name: 'B', items: [['other']] });
  assert.equal(isTemplateMode({ relation: b }), false);
  a.items[0][0].nested[0].value = 'example';
  exitTemplateMode(st);
  assert.equal(a.items[0][0].nested[0].value, 'real');
  assert.equal(a.template_items.RBTEST_modelo[0][0].nested[0].value, 'example');
});
