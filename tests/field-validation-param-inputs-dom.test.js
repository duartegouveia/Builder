/**
 * jsdom tests for the per-type PARAM INPUTS in the "Field Validations" section
 * of the structure editor — client/src/views/structure.js.
 *
 * tests/field-validation-type-switch-dom.test.js covers switching a rule's TYPE
 * (param carry-over), and tests/field-validation-list-ops-dom.test.js covers the
 * list-level ops (add, delete, severity change). Neither confirms that typing
 * into the per-type param controls themselves persists the value back into
 * pending[attIdx].att.validations. This file fills that gap, exercising every
 * param kind the render loop produces:
 *   - number kind (length/range min,max): typing persists Number(value),
 *     clearing persists undefined
 *   - list kind (in_list/not_in_list values): "a, b, c" persists ['a','b','c']
 *   - col kind (required_if/compare_field field): selecting a column persists it
 *   - text kind (regex pattern): typing persists the raw string
 *   - checkbox kind (trim collapse): checking persists true
 *   - message (i18n): editing persists the message object
 *
 * The section is built by buildFieldValidationsSectionImpl, which persists the
 * live rule list into pending[attIdx].att.validations. Every assertion reads
 * that persisted array back after dispatching the relevant DOM event.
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
 * Editor-scope helper stand-ins passed through ctx.
 *
 * makeSection builds the body inline. makeField mirrors the real
 * editor's i18n branch (the message field is the only control the
 * section builds via makeField), so the message-object wiring under
 * test is exercised faithfully through real per-language inputs.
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
  const lbl = document.createElement('label');
  lbl.textContent = label;
  field.appendChild(lbl);

  if (type === 'i18n') {
    const i18nLangs = ['pt', 'en', 'es', 'fr', 'it', 'de'];
    const i18nObj = (value && typeof value === 'object' && !Array.isArray(value)) ? value : {};
    const container = document.createElement('div');
    container.className = 'structure-i18n-container';
    i18nLangs.forEach(lang => {
      const row = document.createElement('div');
      row.className = 'structure-i18n-row';
      const langLabel = document.createElement('span');
      langLabel.className = 'structure-i18n-lang';
      langLabel.textContent = lang;
      row.appendChild(langLabel);
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'structure-i18n-input';
      input.value = i18nObj[lang] || '';
      input.addEventListener('input', () => {
        const updated = {};
        container.querySelectorAll('.structure-i18n-row').forEach(r => {
          const lg = r.querySelector('.structure-i18n-lang').textContent;
          const v = r.querySelector('.structure-i18n-input').value;
          if (v) updated[lg] = v;
        });
        onInput(Object.keys(updated).length > 0 ? updated : undefined);
      });
      row.appendChild(input);
      container.appendChild(row);
    });
    field.appendChild(container);
  }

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

/** The persisted rule list (undefined until a param/list op has persisted). */
function persisted(pending) {
  return pending[0] && pending[0].att ? pending[0].att.validations : undefined;
}

function fire(el, type) {
  el.dispatchEvent(new dom.window.Event(type));
}

/**
 * The input/select for a given param key on a given rule card, located by the
 * param's label (t('relation.structure.fv_' + key), passed through as the key).
 */
function paramControl(editor, ruleIdx, key) {
  const card = editor.querySelectorAll('.structure-fv-rule')[ruleIdx];
  const labelText = 'relation.structure.fv_' + key;
  const fields = [...card.querySelectorAll('.structure-field')];
  for (const f of fields) {
    const lbl = f.querySelector('label');
    if (lbl && lbl.textContent === labelText) return f.querySelector('input, select');
  }
  return null;
}

/** The per-language message inputs on a given rule card. */
function messageInputs(editor, ruleIdx) {
  const card = editor.querySelectorAll('.structure-fv-rule')[ruleIdx];
  return [...card.querySelectorAll('.structure-i18n-input')];
}

function messageInput(editor, ruleIdx, lang) {
  const card = editor.querySelectorAll('.structure-fv-rule')[ruleIdx];
  for (const row of card.querySelectorAll('.structure-i18n-row')) {
    if (row.querySelector('.structure-i18n-lang').textContent === lang) {
      return row.querySelector('.structure-i18n-input');
    }
  }
  return null;
}

/* ================================================================== *
 * number kind — length/range min,max
 * ================================================================== */

test('number param: typing a min persists Number(value)', () => {
  const { editor, pending } = renderSection([{ type: 'length', severity: 'error' }]);

  const minInp = paramControl(editor, 0, 'min');
  minInp.value = '3';
  fire(minInp, 'input');

  assert.strictEqual(persisted(pending)[0].min, 3);
  assert.strictEqual(typeof persisted(pending)[0].min, 'number');
});

test('number param: a decimal min is stored as a number, not a string', () => {
  const { editor, pending } = renderSection([{ type: 'range', severity: 'error' }]);

  const maxInp = paramControl(editor, 0, 'max');
  maxInp.value = '10.5';
  fire(maxInp, 'input');

  assert.strictEqual(persisted(pending)[0].max, 10.5);
});

test('number param: clearing the box persists undefined (key dropped on serialize)', () => {
  const { editor, pending } = renderSection([{ type: 'length', severity: 'error', min: 5, max: 9 }]);

  const minInp = paramControl(editor, 0, 'min');
  minInp.value = '';
  fire(minInp, 'input');

  assert.strictEqual(persisted(pending)[0].min, undefined);
  // The other param is untouched.
  assert.strictEqual(persisted(pending)[0].max, 9);
});

/* ================================================================== *
 * list kind — in_list/not_in_list values
 * ================================================================== */

test('list param: typing "a, b, c" persists a trimmed array', () => {
  const { editor, pending } = renderSection([{ type: 'in_list', severity: 'error' }]);

  const inp = paramControl(editor, 0, 'values');
  inp.value = 'a, b, c';
  fire(inp, 'input');

  assert.deepEqual(persisted(pending)[0].values, ['a', 'b', 'c']);
});

test('list param: empty entries and stray whitespace are filtered out', () => {
  const { editor, pending } = renderSection([{ type: 'not_in_list', severity: 'error' }]);

  const inp = paramControl(editor, 0, 'values');
  inp.value = 'x , , y ,';
  fire(inp, 'input');

  assert.deepEqual(persisted(pending)[0].values, ['x', 'y']);
});

/* ================================================================== *
 * col kind — required_if/compare_field field
 * ================================================================== */

test('col param: selecting a column persists its name', () => {
  const { editor, pending } = renderSection(
    [{ type: 'required_if', severity: 'error' }],
    ['other'],
  );

  const sel = paramControl(editor, 0, 'field');
  sel.value = 'other';
  fire(sel, 'change');

  assert.strictEqual(persisted(pending)[0].field, 'other');
});

test('col param: choosing the blank option persists undefined', () => {
  const { editor, pending } = renderSection(
    [{ type: 'compare_field', severity: 'error', field: 'other' }],
    ['other'],
  );

  const sel = paramControl(editor, 0, 'field');
  sel.value = '';
  fire(sel, 'change');

  assert.strictEqual(persisted(pending)[0].field, undefined);
});

/* ================================================================== *
 * text kind — regex pattern (else branch, non-number path)
 * ================================================================== */

test('text param: typing a regex pattern persists the raw string', () => {
  const { editor, pending } = renderSection([{ type: 'regex', severity: 'error' }]);

  const inp = paramControl(editor, 0, 'pattern');
  inp.value = 'ab+c';
  fire(inp, 'input');

  assert.strictEqual(persisted(pending)[0].pattern, 'ab+c');
});

/* ================================================================== *
 * checkbox kind — trim collapse
 * ================================================================== */

test('checkbox param: checking trim collapse persists true', () => {
  const { editor, pending } = renderSection([{ type: 'trim', severity: 'error' }]);

  const cb = paramControl(editor, 0, 'collapse');
  cb.checked = true;
  fire(cb, 'change');

  assert.strictEqual(persisted(pending)[0].collapse, true);
});

test('checkbox param: unchecking trim collapse persists false', () => {
  const { editor, pending } = renderSection([{ type: 'trim', severity: 'error', collapse: true }]);

  const cb = paramControl(editor, 0, 'collapse');
  cb.checked = false;
  fire(cb, 'change');

  assert.strictEqual(persisted(pending)[0].collapse, false);
});

/* ================================================================== *
 * message (i18n) — editing persists the message object
 * ================================================================== */

test('message param: editing one language persists a message object', () => {
  const { editor, pending } = renderSection([{ type: 'length', severity: 'error', min: 2, max: 4 }]);

  const enInp = messageInput(editor, 0, 'en');
  enInp.value = 'too long';
  fire(enInp, 'input');

  assert.deepEqual(persisted(pending)[0].message, { en: 'too long' });
  // The rule's own params are preserved alongside the new message.
  assert.strictEqual(persisted(pending)[0].min, 2);
  assert.strictEqual(persisted(pending)[0].max, 4);
});

test('message param: filling two languages persists both keys', () => {
  const { editor, pending } = renderSection([{ type: 'regex', severity: 'error' }]);

  const enInp = messageInput(editor, 0, 'en');
  enInp.value = 'bad';
  fire(enInp, 'input');
  const ptInp = messageInput(editor, 0, 'pt');
  ptInp.value = 'mau';
  fire(ptInp, 'input');

  assert.deepEqual(persisted(pending)[0].message, { en: 'bad', pt: 'mau' });
});

test('message param: clearing the only message language persists undefined', () => {
  const { editor, pending } = renderSection([{ type: 'length', severity: 'error', message: { en: 'x' } }]);

  // The pre-filled value comes back through makeField; clear it.
  const enInp = messageInputs(editor, 0).find(i => i.value === 'x');
  enInp.value = '';
  fire(enInp, 'input');

  assert.strictEqual(persisted(pending)[0].message, undefined);
});
