/**
 * jsdom tests for the rule-TYPE-SWITCH param carry-over in the "Field
 * Validations" section of the structure editor — client/src/views/structure.js.
 *
 * tests/field-validation-engine.test.js covers the pure validation engine, and
 * tests/live-field-validation-dom.test.js covers the live inline messages while
 * editing a record. Neither covers the editor behavior under test here: when an
 * author changes a rule's TYPE via the type <select>, the section rebuilds the
 * rule keeping only the params that still apply to the new type (matched by
 * key + kind in PARAM_DEFS) and dropping the rest.
 *
 * The section is built by buildFieldValidationsSectionImpl (extracted from the
 * renderColumnEditor closure so its DOM can be exercised directly). It persists
 * the rebuilt rule back into pending[attIdx].att.validations, which is what these
 * tests assert on after dispatching a 'change' on the type <select>.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import { registerGlobalsTeardown } from './helpers/test-isolation.js';

import { buildFieldValidationsSectionImpl } from '../client/src/views/structure.js';

/* ------------------------------------------------------------------ *
 * Ambient DOM + i18n. The section reads window.t / window.tf to
 * localize labels; key-passthrough is enough here.
 * ------------------------------------------------------------------ */
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;
window.t = (k) => k;
window.tf = (k) => k;

/* ------------------------------------------------------------------ *
 * Minimal stand-ins for the editor-scope helpers passed through ctx.
 * makeSection just builds the body inline; makeField renders a throwaway
 * control (the type <select> and per-type param inputs under test are
 * built directly by the section, not through makeField).
 * ------------------------------------------------------------------ */
function makeSection(label, collapsed, buildBody) {
  const section = document.createElement('div');
  section.className = 'structure-section';
  const body = document.createElement('div');
  body.className = 'structure-section-body';
  buildBody(body);
  section.appendChild(body);
  return section;
}

function makeField(parent, label, type, value, onInput) {
  const field = document.createElement('div');
  field.className = 'structure-field';
  parent.appendChild(field);
  return field;
}

/**
 * Renders the field-validations section for an attribute carrying the given
 * initial validation rules, and returns the editor element plus the pending
 * map the section persists into.
 *
 * `colNames` are the other columns in the host relation (so 'col'-kind params
 * like required_if/compare_field's `field` can render their select).
 */
function renderSection(validations, colNames = []) {
  const att = { validations: JSON.parse(JSON.stringify(validations)) };
  const row = { name: 'self' };
  const st = { columnNames: ['self', ...colNames] };
  const editor = document.createElement('div');
  document.body.appendChild(editor);

  const pending = {};
  const ensure = () => { if (!pending[0]) pending[0] = { att: {} }; };

  buildFieldValidationsSectionImpl(editor, att, 0, pending, ensure, st, row, { makeSection, makeField });
  return { editor, pending };
}

/** The first rule card's type <select>. */
function typeSelect(editor) {
  return editor.querySelector('.structure-fv-type');
}

/** Switch the first rule's type via its <select> and return the persisted rule. */
function switchType(editor, pending, newType) {
  const sel = typeSelect(editor);
  sel.value = newType;
  sel.dispatchEvent(new dom.window.Event('change'));
  return pending[0].att.validations[0];
}

/* ================================================================== *
 * Shared numeric params: length <-> range both use { min, max }
 * ================================================================== */

test('length -> range keeps the shared min/max params', () => {
  const { editor, pending } = renderSection([
    { type: 'length', severity: 'error', min: 2, max: 10 },
  ]);

  const rule = switchType(editor, pending, 'range');

  assert.equal(rule.type, 'range');
  assert.equal(rule.min, 2);
  assert.equal(rule.max, 10);
});

test('range -> length keeps the shared min/max params (reverse direction)', () => {
  const { editor, pending } = renderSection([
    { type: 'range', severity: 'warning', min: 1, max: 5 },
  ]);

  const rule = switchType(editor, pending, 'length');

  assert.equal(rule.type, 'length');
  assert.equal(rule.min, 1);
  assert.equal(rule.max, 5);
  // Severity is carried over too.
  assert.equal(rule.severity, 'warning');
});

/* ================================================================== *
 * Unrelated switch: range -> regex clears min/max (regex uses
 * pattern/flags, which share no key with min/max)
 * ================================================================== */

test('range -> regex clears the non-shared min/max params', () => {
  const { editor, pending } = renderSection([
    { type: 'range', severity: 'error', min: 3, max: 7 },
  ]);

  const rule = switchType(editor, pending, 'regex');

  assert.equal(rule.type, 'regex');
  assert.equal(rule.min, undefined);
  assert.equal(rule.max, undefined);
  // regex's own params start empty (nothing to carry from a range rule).
  assert.equal(rule.pattern, undefined);
  assert.equal(rule.flags, undefined);
});

/* ================================================================== *
 * Shared list param: in_list <-> not_in_list both use { values }
 * ================================================================== */

test('in_list -> not_in_list keeps the shared values list', () => {
  const { editor, pending } = renderSection([
    { type: 'in_list', severity: 'error', values: ['a', 'b', 'c'] },
  ]);

  const rule = switchType(editor, pending, 'not_in_list');

  assert.equal(rule.type, 'not_in_list');
  assert.deepEqual(rule.values, ['a', 'b', 'c']);
});

/* ================================================================== *
 * Partial overlap: required_if (field/op/value) -> compare_field
 * (field/op) keeps field+op, drops the now-irrelevant value
 * ================================================================== */

test('required_if -> compare_field keeps field+op but clears value', () => {
  const { editor, pending } = renderSection(
    [{ type: 'required_if', severity: 'error', field: 'other', op: 'eq', value: 'x' }],
    ['other'],
  );

  const rule = switchType(editor, pending, 'compare_field');

  assert.equal(rule.type, 'compare_field');
  assert.equal(rule.field, 'other');
  assert.equal(rule.op, 'eq');
  assert.equal(rule.value, undefined);
});

/* ================================================================== *
 * The user-authored message survives a type switch (it is not a
 * type-specific param, so it must always carry over).
 * ================================================================== */

test('a switched rule keeps its custom message', () => {
  const { editor, pending } = renderSection([
    { type: 'length', severity: 'error', min: 2, max: 4, message: { en: 'too long' } },
  ]);

  const rule = switchType(editor, pending, 'range');

  assert.deepEqual(rule.message, { en: 'too long' });
});
