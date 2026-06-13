/**
 * jsdom tests for the LIVE PREVIEW panel of the calculated-column (derived)
 * section of the structure editor — client/src/views/structure.js.
 *
 * tests/derived-inline-validation.test.js (Task #370) covers the inline
 * formula/dependency error feedback as you type, but it renders against a state
 * with NO rows, so the preview panel always shows its empty state and is never
 * exercised. These tests render against a state that HAS rows and assert the
 * preview panel itself:
 *   - a valid expression renders a computed result (structure-dv-preview-ok),
 *   - a broken expression renders an inline error (structure-dv-preview-error),
 *   - an empty relation renders the empty state (structure-dv-preview-empty),
 *   - prev/next buttons and the 1-based number input move the previewed row and
 *     the output updates to that row's computed value.
 *
 * The panel is built by buildDerivedPreviewRow (called from
 * buildDerivedSectionImpl). It evaluates the working config against the chosen
 * sample row via previewDerivedCell and renders the value with the SAME cell
 * renderer the table uses (createInputForType). With a string presentation type
 * the rendered cell's textContent is just String(value), so the per-row computed
 * value can be read back directly.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import { buildDerivedSectionImpl } from '../client/src/views/structure.js';
import { setDerivedDeps } from '../client/src/core/derived.js';

/* ------------------------------------------------------------------ *
 * Ambient DOM + i18n. The section reads window.t / window.tf to localize
 * messages. tf echoes its key plus the interpolated params so an error/empty
 * message is still recognisable in textContent.
 * ------------------------------------------------------------------ */
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;
window.t = (k) => k;
window.tf = (k, p) => k + (p ? ' ' + Object.entries(p).map(([a, b]) => `${a}=${b}`).join(' ') : '');

setDerivedDeps({ all_entities: {} });

/* ------------------------------------------------------------------ *
 * Minimal stand-ins for the editor-scope helpers passed through ctx.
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
  let input;
  if (type === 'checkbox') {
    input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = !!value;
    input.addEventListener('change', () => onInput(input.checked));
  } else if (type === 'select' && Array.isArray(value)) {
    input = document.createElement('select');
    (value[1] || []).forEach((opt) => {
      const o = document.createElement('option');
      o.value = opt;
      o.textContent = opt;
      if (opt === value[0]) o.selected = true;
      input.appendChild(o);
    });
    input.addEventListener('change', () => onInput(input.value));
  } else {
    input = document.createElement('input');
    input.value = value != null ? value : '';
    input.addEventListener('input', () => onInput(input.value));
  }
  field.appendChild(input);
  parent.appendChild(field);
  return field;
}

/**
 * A host relation with two int columns (qty, price) and the given rows. Rows are
 * positional arrays in column order: [qty, price].
 */
function makeState(rows) {
  return {
    relation: {
      columns: { qty: 'int', price: 'int' },
      items: rows || [],
    },
    columnNames: ['qty', 'price'],
  };
}

/** A derived att in expression mode with the given expression + presentation type. */
function derivedAtt({ expression = 'qty * price', type = 'string' } = {}) {
  return {
    attribute_kind: ['derived'],
    derived: { mode: 'expression', expression, type, dependencies: { atts: [], relations: [] } },
  };
}

/**
 * Renders the derived section for `att` against a state with `rows` and returns
 * the preview DOM handles.
 */
function renderPreview(att, rows) {
  const st = makeState(rows);
  const editor = document.createElement('div');
  document.body.appendChild(editor);

  const pending = {};
  const ensure = () => { if (!pending[0]) pending[0] = { att: {} }; };

  buildDerivedSectionImpl(editor, att, 0, pending, ensure, () => {}, { st, makeSection, makeField });

  return {
    editor,
    out: editor.querySelector('.structure-dv-preview-out'),
    nav: editor.querySelector('.structure-dv-preview-nav'),
    rowInput: editor.querySelector('.structure-dv-preview-rowinput'),
    navBtns: Array.from(editor.querySelectorAll('.structure-dv-preview-navbtn')),
    formulaTa: editor.querySelector('textarea.structure-json-textarea'),
  };
}

const hasClass = (el, c) => el.classList.contains(c);
function type(el, value) {
  el.value = value;
  el.dispatchEvent(new dom.window.Event('input', { bubbles: true, cancelable: true }));
}
function click(el) {
  el.dispatchEvent(new dom.window.Event('click', { bubbles: true, cancelable: true }));
}

/* ================================================================== *
 * Result / error / empty states
 * ================================================================== */

test('a valid expression renders the computed result for the first sample row', () => {
  const { out } = renderPreview(derivedAtt({ expression: 'qty * price' }), [[2, 3], [4, 5], [9, 11]]);
  assert.ok(hasClass(out, 'structure-dv-preview-ok'), 'preview is in the ok state');
  assert.equal(out.textContent, '6', 'first row qty*price = 2*3 = 6 is shown');
});

test('a broken expression renders the inline error state', () => {
  const { out } = renderPreview(derivedAtt({ expression: 'qty * * price' }), [[2, 3]]);
  assert.ok(hasClass(out, 'structure-dv-preview-error'), 'preview is in the error state');
  assert.ok(!hasClass(out, 'structure-dv-preview-ok'), 'not flagged as ok');
  assert.ok(out.textContent.includes('dv_preview_error'), 'an error message is shown');
});

test('a relation with no rows renders the empty state and hides the row nav', () => {
  const { out, nav } = renderPreview(derivedAtt({ expression: 'qty * price' }), []);
  assert.ok(hasClass(out, 'structure-dv-preview-empty'), 'preview is in the empty state');
  assert.equal(out.textContent, 'relation.structure.dv_preview_empty', 'empty-state hint is shown');
  assert.equal(nav.style.display, 'none', 'the row selector is hidden when there are no rows');
});

test('clearing the formula switches the preview from a result to an error', () => {
  const { out, formulaTa } = renderPreview(derivedAtt({ expression: 'qty * price' }), [[2, 3]]);
  assert.ok(hasClass(out, 'structure-dv-preview-ok'), 'starts with a result');

  type(formulaTa, '   ');
  assert.ok(hasClass(out, 'structure-dv-preview-error'), 'an empty formula has no value to preview → error');
  assert.ok(!hasClass(out, 'structure-dv-preview-ok'), 'no longer ok');
});

test('editing the formula re-runs the preview against the same row', () => {
  const { out, formulaTa } = renderPreview(derivedAtt({ expression: 'qty * price' }), [[2, 3]]);
  assert.equal(out.textContent, '6', '2*3 = 6');

  type(formulaTa, 'qty + price');
  assert.ok(hasClass(out, 'structure-dv-preview-ok'), 'still ok after editing');
  assert.equal(out.textContent, '5', '2+3 = 5 after editing the formula');
});

/* ================================================================== *
 * Row navigation
 * ================================================================== */

test('the next/prev buttons move the previewed row and update the output', () => {
  const { out, navBtns } = renderPreview(derivedAtt({ expression: 'qty * price' }), [[2, 3], [4, 5], [9, 11]]);
  const [prevBtn, nextBtn] = navBtns;

  assert.equal(out.textContent, '6', 'row 1 → 2*3 = 6');
  assert.equal(prevBtn.disabled, true, 'prev disabled at the first row');

  click(nextBtn);
  assert.equal(out.textContent, '20', 'row 2 → 4*5 = 20');

  click(nextBtn);
  assert.equal(out.textContent, '99', 'row 3 → 9*11 = 99');
  assert.equal(nextBtn.disabled, true, 'next disabled at the last row');

  click(prevBtn);
  assert.equal(out.textContent, '20', 'prev steps back to row 2');
});

test('the next button clamps at the last row', () => {
  const { out, navBtns } = renderPreview(derivedAtt({ expression: 'qty * price' }), [[2, 3], [4, 5]]);
  const nextBtn = navBtns[1];

  click(nextBtn);
  assert.equal(out.textContent, '20', 'moved to the last row');
  click(nextBtn);
  assert.equal(out.textContent, '20', 'still on the last row, not past the end');
});

test('typing a 1-based row number jumps the preview to that row', () => {
  const { out, rowInput } = renderPreview(derivedAtt({ expression: 'qty * price' }), [[2, 3], [4, 5], [9, 11]]);

  type(rowInput, '3');
  assert.equal(out.textContent, '99', 'row number 3 (0-based 2) → 9*11 = 99');

  type(rowInput, '2');
  assert.equal(out.textContent, '20', 'row number 2 (0-based 1) → 4*5 = 20');
});

test('the row-number input reflects the row reached via the nav buttons', () => {
  const { rowInput, navBtns } = renderPreview(derivedAtt({ expression: 'qty * price' }), [[2, 3], [4, 5], [9, 11]]);
  assert.equal(rowInput.value, '1', 'starts at row 1');

  click(navBtns[1]);
  assert.equal(rowInput.value, '2', 'number input follows the next button');
});

test('each sample row previews its own computed value', () => {
  const { out, rowInput } = renderPreview(derivedAtt({ expression: 'qty * price' }), [[2, 3], [4, 5], [9, 11]]);
  const expected = ['6', '20', '99'];
  for (let i = 0; i < expected.length; i++) {
    type(rowInput, String(i + 1));
    assert.equal(out.textContent, expected[i], `row ${i + 1} computes ${expected[i]}`);
  }
});
