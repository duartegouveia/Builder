/**
 * jsdom tests for the LIST OPERATIONS in the "Field Validations" section of the
 * structure editor — client/src/views/structure.js.
 *
 * tests/field-validation-type-switch-dom.test.js covers what happens when a
 * rule's TYPE changes (param carry-over). This file covers the surrounding
 * list-level behaviors that previously had no DOM coverage:
 *   - clicking "add rule" appends a new default rule
 *   - the per-rule delete (✕) button removes the right rule (and only it)
 *   - changing a rule's severity <select> persists the new severity
 *
 * The section is built by buildFieldValidationsSectionImpl, which persists the
 * live rule list back into pending[attIdx].att.validations. Every assertion
 * reads that persisted array back after dispatching the relevant DOM event.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import { registerGlobalsTeardown } from './helpers/test-isolation.js';

import { buildFieldValidationsSectionImpl } from '../client/src/views/structure.js';
import { getSupportedRuleTypes } from '../client/src/core/field-validation.js';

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
 * Minimal stand-ins for the editor-scope helpers passed through ctx,
 * mirroring tests/field-validation-type-switch-dom.test.js.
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

/** The persisted rule list (undefined until a list op has persisted). */
function persisted(pending) {
  return pending[0] && pending[0].att ? pending[0].att.validations : undefined;
}

/** All rule cards' type <select>s, in render order. */
function typeSelects(editor) {
  return [...editor.querySelectorAll('.structure-fv-type')];
}

function severitySelects(editor) {
  return [...editor.querySelectorAll('.structure-fv-severity')];
}

function delButtons(editor) {
  return [...editor.querySelectorAll('.structure-fv-del')];
}

function addButton(editor) {
  return editor.querySelector('.structure-fv-add');
}

function fire(el, type) {
  el.dispatchEvent(new dom.window.Event(type));
}

/* ================================================================== *
 * Add rule
 * ================================================================== */

test('clicking "add rule" on an empty list appends one default rule', () => {
  const { editor, pending } = renderSection([]);

  // Nothing persisted yet (no list op has happened).
  assert.equal(persisted(pending), undefined);

  addButton(editor).dispatchEvent(new dom.window.Event('click'));

  const rules = persisted(pending);
  assert.equal(rules.length, 1);
  // Default type is the first supported rule type, severity defaults to error.
  assert.equal(rules[0].type, getSupportedRuleTypes()[0]);
  assert.equal(rules[0].severity, 'error');
});

test('"add rule" appends to an existing list without disturbing prior rules', () => {
  const { editor, pending } = renderSection([
    { type: 'length', severity: 'warning', min: 2, max: 8 },
  ]);

  addButton(editor).dispatchEvent(new dom.window.Event('click'));

  const rules = persisted(pending);
  assert.equal(rules.length, 2);
  // The pre-existing rule is untouched.
  assert.deepEqual(rules[0], { type: 'length', severity: 'warning', min: 2, max: 8 });
  // The new rule is the default one, appended at the end.
  assert.equal(rules[1].type, getSupportedRuleTypes()[0]);
  assert.equal(rules[1].severity, 'error');

  // The DOM also reflects the new card.
  assert.equal(typeSelects(editor).length, 2);
});

/* ================================================================== *
 * Delete rule
 * ================================================================== */

test('the delete (✕) button removes the right rule, keeping the others', () => {
  const { editor, pending } = renderSection([
    { type: 'length', severity: 'error', min: 1, max: 3 },
    { type: 'regex', severity: 'warning', pattern: 'ab+' },
    { type: 'in_list', severity: 'error', values: ['x', 'y'] },
  ]);

  // Delete the MIDDLE rule.
  delButtons(editor)[1].dispatchEvent(new dom.window.Event('click'));

  const rules = persisted(pending);
  assert.equal(rules.length, 2);
  assert.equal(rules[0].type, 'length');
  assert.equal(rules[1].type, 'in_list');
  // The deleted regex rule is gone.
  assert.equal(rules.some(r => r.type === 'regex'), false);

  // DOM re-rendered with two cards.
  assert.equal(typeSelects(editor).length, 2);
});

test('deleting the last remaining rule leaves an empty validations list', () => {
  const { editor, pending } = renderSection([
    { type: 'length', severity: 'error', min: 1, max: 3 },
  ]);

  delButtons(editor)[0].dispatchEvent(new dom.window.Event('click'));

  assert.deepEqual(persisted(pending), []);
  assert.equal(typeSelects(editor).length, 0);
});

/* ================================================================== *
 * Change severity
 * ================================================================== */

test('changing a rule\'s severity <select> persists the new severity', () => {
  const { editor, pending } = renderSection([
    { type: 'length', severity: 'error', min: 2, max: 10 },
  ]);

  const sev = severitySelects(editor)[0];
  sev.value = 'warning';
  fire(sev, 'change');

  const rules = persisted(pending);
  assert.equal(rules[0].severity, 'warning');
  // The rest of the rule is preserved.
  assert.equal(rules[0].type, 'length');
  assert.equal(rules[0].min, 2);
  assert.equal(rules[0].max, 10);
});

test('severity change targets only the edited rule among several', () => {
  const { editor, pending } = renderSection([
    { type: 'length', severity: 'error', min: 2, max: 10 },
    { type: 'regex', severity: 'error', pattern: 'ab+' },
  ]);

  // Change the SECOND rule's severity to correction.
  const sev = severitySelects(editor)[1];
  sev.value = 'correction';
  fire(sev, 'change');

  const rules = persisted(pending);
  assert.equal(rules[0].severity, 'error');
  assert.equal(rules[1].severity, 'correction');
});
