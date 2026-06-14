/**
 * jsdom tests for the LIVE inline error feedback in the calculated-column
 * (derived) section of the structure editor — client/src/views/structure.js.
 *
 * tests/derived-config-validation.test.js covers the engine check
 * (validateDerivedConfig) in isolation, and tests/structure-derived-save-gate.js
 * covers the SAVE-TIME gate. Neither covers the inline UI that flags a broken
 * formula / dependency *as you type*, before any save. These tests do.
 *
 * The section is built by buildDerivedSectionImpl (extracted from the
 * renderColumnEditor closure so its DOM can be exercised directly). It paints,
 * under the formula textarea and each dependency input, an error slot that the
 * editor toggles via validateInline() on every keystroke:
 *   - the input element gets the `structure-json-invalid` class,
 *   - the adjacent `structure-json-error` slot is shown with a message.
 * A valid formula + valid deps clears all of them again.
 *
 * Typing is simulated the way the editor wires it: set `.value`, then dispatch
 * an 'input' event (the dependency inputs and the formula textarea both listen
 * on 'input').
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import { buildDerivedSectionImpl } from '../client/src/views/structure.js';
import { setDerivedDeps } from '../client/src/core/derived.js';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

/* ------------------------------------------------------------------ *
 * Ambient DOM + i18n. The section reads window.t / window.tf to localize
 * messages; key-passthrough is enough to prove a message was produced.
 * ------------------------------------------------------------------ */
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;
window.t = (k) => k;
window.tf = (k) => k;

/* Relation dependencies (dependencies.relations) resolve against the injected
 * all_entities; att dependencies resolve against the host relation's columns
 * (passed by the section via st.relation.columns). */
setDerivedDeps({
  all_entities: {
    Orders: { columns: {}, items: [] },
    Customers: { columns: {}, items: [] },
  },
});
// Re-assert this file's module singletons before every test so another file's
// top-level setDerivedDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setDerivedDeps({
    all_entities: {
      Orders: { columns: {}, items: [] },
      Customers: { columns: {}, items: [] },
    },
  });
});

/* ------------------------------------------------------------------ *
 * Minimal stand-ins for the editor-scope helpers passed through ctx.
 * makeSection just builds the body inline; makeField renders a throwaway
 * control (the formula/dependency fields under test are built directly by
 * the section, not through makeField).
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

/** A host relation with two real columns and no rows (preview stays empty). */
function makeState() {
  return {
    relation: {
      columns: { qty: 'int', price: 'int' },
      items: [],
    },
  };
}

/** A derived att in the given mode with the given formula/deps. */
function derivedAtt({ mode = 'expression', expression = '', fn = '', atts = [], relations = [] } = {}) {
  return {
    attribute_kind: ['derived'],
    derived: { mode, expression, fn, dependencies: { atts, relations } },
  };
}

/**
 * Renders the derived section for `att` against a fresh state and returns the
 * key DOM handles: the formula textarea, the two dependency inputs, and each
 * one's adjacent inline-error slot.
 */
function renderSection(att) {
  const st = makeState();
  const editor = document.createElement('div');
  document.body.appendChild(editor);

  const pending = {};
  const ensure = () => { if (!pending[0]) pending[0] = { att: {} }; };

  buildDerivedSectionImpl(editor, att, 0, pending, ensure, () => {}, { st, makeSection, makeField });

  // Two <textarea class="structure-json-textarea"> are built, in order:
  // [0] the formula textarea, [1] the presentation-options JSON textarea.
  const textareas = Array.from(editor.querySelectorAll('textarea.structure-json-textarea'));
  const formulaTa = textareas[0];
  const optTa = textareas[1];
  // Dependency inputs are <input class="structure-json-textarea"> built after
  // the JSON-options textarea; collect them in document order.
  const depInputs = Array.from(editor.querySelectorAll('input.structure-json-textarea'));
  const depAtt = depInputs[0];
  const depRel = depInputs[1];

  const slotAfter = (el) => {
    let n = el.nextElementSibling;
    if (n && n.classList.contains('structure-json-error')) return n;
    // dependency fields wrap input + error inside the same .structure-field
    const sib = el.parentElement && el.parentElement.querySelector('.structure-json-error');
    return sib || null;
  };

  return {
    editor,
    pending,
    formulaTa,
    formulaErr: slotAfter(formulaTa),
    optTa,
    optErr: slotAfter(optTa),
    depAtt,
    depAttErr: slotAfter(depAtt),
    depRel,
    depRelErr: slotAfter(depRel),
  };
}

/** Sets an input/textarea value and fires the 'input' event the editor listens on. */
function type(el, value) {
  el.value = value;
  el.dispatchEvent(new dom.window.Event('input', { bubbles: true, cancelable: true }));
}

const isFlagged = (el, err) =>
  el.classList.contains('structure-json-invalid') && err && err.style.display !== 'none';

/* ================================================================== *
 * Formula: expression mode
 * ================================================================== */

test('typing an unparseable expression flags the formula field inline', () => {
  const { formulaTa, formulaErr } = renderSection(derivedAtt({ mode: 'expression', expression: 'qty' }));
  // Clean to start (a valid one-token expression).
  assert.equal(isFlagged(formulaTa, formulaErr), false, 'valid expression starts clean');

  type(formulaTa, '1 + * 2');
  assert.equal(isFlagged(formulaTa, formulaErr), true, 'broken expression is flagged');
  assert.ok(formulaErr.textContent.length > 0, 'an inline message is shown');
});

test('an empty expression stays silent (not flagged as an error)', () => {
  const { formulaTa, formulaErr } = renderSection(derivedAtt({ mode: 'expression', expression: 'qty' }));
  type(formulaTa, '   ');
  assert.equal(isFlagged(formulaTa, formulaErr), false,
    'an empty formula is treated like the empty JSON-options field: no error');
});

test('correcting the expression clears the inline formula error', () => {
  const { formulaTa, formulaErr } = renderSection(derivedAtt({ mode: 'expression', expression: 'qty' }));
  type(formulaTa, '1 + * 2');
  assert.equal(isFlagged(formulaTa, formulaErr), true, 'flagged while broken');
  type(formulaTa, 'qty * price');
  assert.equal(isFlagged(formulaTa, formulaErr), false, 'cleared once valid');
});

/* ================================================================== *
 * Formula: function mode
 * ================================================================== */

test('typing a syntactically broken function body flags the formula field', () => {
  const { formulaTa, formulaErr } = renderSection(derivedAtt({ mode: 'function', fn: 'return 1;' }));
  assert.equal(isFlagged(formulaTa, formulaErr), false, 'valid body starts clean');

  type(formulaTa, 'return (1 +');
  assert.equal(isFlagged(formulaTa, formulaErr), true, 'broken function body is flagged');

  type(formulaTa, 'return ctx.record.qty * 2;');
  assert.equal(isFlagged(formulaTa, formulaErr), false, 'cleared once the body compiles');
});

/* ================================================================== *
 * Dependencies
 * ================================================================== */

test('a dependency att that is not a column flags the att dependency field', () => {
  const { depAtt, depAttErr } = renderSection(derivedAtt({ mode: 'expression', expression: 'qty' }));
  assert.equal(isFlagged(depAtt, depAttErr), false, 'no deps → clean');

  // qty exists, ghost does not.
  type(depAtt, 'qty, ghost');
  assert.equal(isFlagged(depAtt, depAttErr), true, 'unknown dependency att is flagged');
  assert.ok(depAttErr.textContent.length > 0);

  // Removing the unknown one clears it.
  type(depAtt, 'qty, price');
  assert.equal(isFlagged(depAtt, depAttErr), false, 'all-known atts clear the flag');
});

test('a dependency relation that does not exist flags the relation dependency field', () => {
  const { depRel, depRelErr } = renderSection(derivedAtt({ mode: 'expression', expression: 'qty' }));
  assert.equal(isFlagged(depRel, depRelErr), false, 'no deps → clean');

  // Orders is registered, Nope is not.
  type(depRel, 'Orders, Nope');
  assert.equal(isFlagged(depRel, depRelErr), true, 'unknown relation dependency is flagged');

  type(depRel, 'Orders, Customers');
  assert.equal(isFlagged(depRel, depRelErr), false, 'all-known relations clear the flag');
});

test('the att and relation dependency errors are independent', () => {
  const { depAtt, depAttErr, depRel, depRelErr } =
    renderSection(derivedAtt({ mode: 'expression', expression: 'qty' }));

  type(depRel, 'Nope');
  assert.equal(isFlagged(depRel, depRelErr), true, 'relation field flagged');
  assert.equal(isFlagged(depAtt, depAttErr), false, 'att field untouched');

  type(depAtt, 'ghost');
  assert.equal(isFlagged(depAtt, depAttErr), true, 'att field now flagged too');
  assert.equal(isFlagged(depRel, depRelErr), true, 'relation field still flagged');
});

/* ================================================================== *
 * The all-clear path
 * ================================================================== */

test('a valid formula plus valid deps clears every inline error', () => {
  const { formulaTa, formulaErr, depAtt, depAttErr, depRel, depRelErr } =
    renderSection(derivedAtt({ mode: 'expression', expression: 'qty' }));

  // Make a mess on every field first.
  type(formulaTa, '1 + * 2');
  type(depAtt, 'ghost');
  type(depRel, 'Nope');
  assert.ok(isFlagged(formulaTa, formulaErr) && isFlagged(depAtt, depAttErr) && isFlagged(depRel, depRelErr),
    'everything is flagged after the bad input');

  // Fix every field.
  type(formulaTa, 'qty * price');
  type(depAtt, 'qty, price');
  type(depRel, 'Orders, Customers');

  assert.equal(isFlagged(formulaTa, formulaErr), false, 'formula cleared');
  assert.equal(isFlagged(depAtt, depAttErr), false, 'att deps cleared');
  assert.equal(isFlagged(depRel, depRelErr), false, 'relation deps cleared');
});

/* ================================================================== *
 * Presentation options (JSON) field
 *
 * The options textarea forwards a JSON *object* to the cell renderer.
 * Unparseable JSON — or valid JSON that is not a plain object (e.g. an
 * array) — flags the field (structure-json-invalid + a visible
 * structure-json-error message). Clearing it, or entering a valid object,
 * clears the flag and persists cfg.options through the pending buffer.
 * ================================================================== */

/** The persisted options object, read from the pending buffer persist() writes to. */
const persistedOptions = ({ pending }) =>
  pending[0] && pending[0].att && pending[0].att.derived
    ? pending[0].att.derived.options
    : undefined;

test('typing unparseable JSON flags the options field inline', () => {
  const section = renderSection(derivedAtt({ mode: 'expression', expression: 'qty' }));
  const { optTa, optErr } = section;
  assert.equal(isFlagged(optTa, optErr), false, 'empty options field starts clean');

  type(optTa, '{ bad json ');
  assert.equal(isFlagged(optTa, optErr), true, 'broken JSON is flagged');
  assert.ok(optErr.textContent.length > 0, 'an inline message is shown');
});

test('typing a JSON array (non-object) is rejected the same way', () => {
  const section = renderSection(derivedAtt({ mode: 'expression', expression: 'qty' }));
  const { optTa, optErr } = section;

  type(optTa, '[1, 2, 3]');
  assert.equal(isFlagged(optTa, optErr), true, 'a JSON array is rejected like invalid JSON');
  assert.ok(optErr.textContent.length > 0, 'an inline message is shown');
});

test('a valid JSON object clears the flag and persists cfg.options', () => {
  const section = renderSection(derivedAtt({ mode: 'expression', expression: 'qty' }));
  const { optTa, optErr } = section;

  type(optTa, '{ "decimals": 2, "prefix": "$" }');
  assert.equal(isFlagged(optTa, optErr), false, 'a valid object clears the flag');
  assert.deepEqual(persistedOptions(section), { decimals: 2, prefix: '$' },
    'the parsed object is persisted to cfg.options');
});

test('emptying the options field clears the flag and resets cfg.options', () => {
  const section = renderSection(derivedAtt({ mode: 'expression', expression: 'qty' }));
  const { optTa, optErr } = section;

  // First make it invalid, then clear it.
  type(optTa, '{ bad ');
  assert.equal(isFlagged(optTa, optErr), true, 'flagged while broken');

  type(optTa, '   ');
  assert.equal(isFlagged(optTa, optErr), false, 'empty input is not an error');
  assert.deepEqual(persistedOptions(section), {}, 'cfg.options resets to an empty object');
});

test('correcting invalid options JSON clears the inline error', () => {
  const section = renderSection(derivedAtt({ mode: 'expression', expression: 'qty' }));
  const { optTa, optErr } = section;

  type(optTa, '[1, 2, 3]');
  assert.equal(isFlagged(optTa, optErr), true, 'flagged while a non-object');

  type(optTa, '{ "align": "right" }');
  assert.equal(isFlagged(optTa, optErr), false, 'cleared once a valid object is entered');
  assert.deepEqual(persistedOptions(section), { align: 'right' }, 'the corrected object persists');
});
