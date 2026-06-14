/**
 * jsdom tests for the DOM-bound live inline-validation wiring in
 * client/src/ui/row-operations.js.
 *
 * The pure validation engine (`evaluateSingleColumn`) is covered in
 * tests/live-field-validation.test.js. This suite covers the layer that drives
 * the live inline messages while a record is being edited:
 *
 *   - `readLiveFieldValue`  — reads one field's current value out of the DOM
 *                             inputs, type by type (and returns undefined for
 *                             skip/complex types so the base row stands in).
 *   - `buildLiveRow`        — assembles a row snapshot from the live DOM values
 *                             for cross-field context, falling back to baseRow
 *                             for skip/multi columns.
 *   - `revalidateSingleField` — re-runs the edited column and creates/clears the
 *                             inline message element, suppressing corrections.
 *   - `attachLiveFieldValidation` — debounces `input`, runs `change`/`blur`
 *                             immediately, isolated to the edited column.
 *
 * Bugs in this wiring (wrong value read, stale cross-field context, debounce not
 * firing) would show wrong or missing inline errors even though the engine is
 * correct, so they are exercised here against a real DOM.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

import {
  setRowOpsDeps,
  readLiveFieldValue,
  buildLiveRow,
  revalidateSingleField,
  attachLiveFieldValidation,
} from '../client/src/ui/row-operations.js';

/* ------------------------------------------------------------------ *
 * jsdom bootstrap + the globals/deps row-operations needs. The deps
 * here mirror the production wiring: getAtt/getAttDisplayName resolve
 * from the state's columnAtts, and isMultiBehavior is opt-in per type.
 * ------------------------------------------------------------------ */
const dom = new JSDOM('<!DOCTYPE html><body></body>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
window.t = (k) => k;
window.tf = (k) => k;

let MULTI_TYPES = new Set();
setRowOpsDeps({
  getAtt: (st, i) => (st.columnAtts ? st.columnAtts[i] : null) || null,
  getAttDisplayName: (st, i) => st.columnNames[i],
  getAttFullName: (st, i) => st.columnNames[i],
  isMultiBehavior: (type) => MULTI_TYPES.has(type),
});
// Re-assert this file's module singletons before every test so another file's
// top-level setRowOpsDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setRowOpsDeps({
    getAtt: (st, i) => (st.columnAtts ? st.columnAtts[i] : null) || null,
    getAttDisplayName: (st, i) => st.columnNames[i],
    getAttFullName: (st, i) => st.columnNames[i],
    isMultiBehavior: (type) => MULTI_TYPES.has(type),
  });
});

/* ------------------------------------------------------------------ *
 * Fixtures
 * ------------------------------------------------------------------ */

function makeState(columns) {
  return {
    columnNames: columns.map((c) => c.name),
    columnTypes: columns.map((c) => c.type || 'text'),
    columnAtts: columns.map((c) => c.att || null),
    relation: { items: [], rel_options: {} },
  };
}

/** A fresh detached container element to render fields into. */
function makeContainer() {
  return dom.window.document.createElement('div');
}

/**
 * Appends a `[data-field-col]` wrapper holding one input `[data-col]` and
 * returns the wrapper. Mirrors the production field markup that the live
 * validators key off of.
 */
function addField(container, colIdx, build) {
  const field = dom.window.document.createElement('div');
  field.setAttribute('data-field-col', String(colIdx));
  build(field, colIdx);
  container.appendChild(field);
  return field;
}

/** A plain input carrying the column's `data-col`. */
function addTextField(container, colIdx, value, type = 'text') {
  return addField(container, colIdx, (field) => {
    const input = dom.window.document.createElement('input');
    input.setAttribute('data-col', String(colIdx));
    input.type = type === 'boolean' ? 'checkbox' : 'text';
    input.value = value == null ? '' : String(value);
    field.appendChild(input);
  });
}

/* ================================================================== *
 * readLiveFieldValue — simple types read straight from the DOM
 * ================================================================== */

test('readLiveFieldValue reads a plain text value', () => {
  const st = makeState([{ name: 'name', type: 'text' }]);
  const container = makeContainer();
  addTextField(container, 0, 'Ada');
  assert.equal(readLiveFieldValue(container, st, 0, 0), 'Ada');
});

test('readLiveFieldValue parses int and float inputs', () => {
  const st = makeState([{ name: 'i', type: 'int' }, { name: 'f', type: 'float' }]);
  const container = makeContainer();
  addTextField(container, 0, '42');
  addTextField(container, 1, '3.5');
  assert.equal(readLiveFieldValue(container, st, 0, 0), 42);
  assert.equal(readLiveFieldValue(container, st, 1, 0), 3.5);
});

test('readLiveFieldValue returns null for an empty int/float input', () => {
  const st = makeState([{ name: 'i', type: 'int' }, { name: 'f', type: 'float' }]);
  const container = makeContainer();
  addTextField(container, 0, '');
  addTextField(container, 1, '');
  assert.equal(readLiveFieldValue(container, st, 0, 0), null);
  assert.equal(readLiveFieldValue(container, st, 1, 0), null);
});

test('readLiveFieldValue reads a boolean checkbox state', () => {
  const st = makeState([{ name: 'flag', type: 'boolean' }]);
  const container = makeContainer();
  const field = addTextField(container, 0, '', 'boolean');
  const input = field.querySelector('[data-col="0"]');
  input.checked = true;
  assert.equal(readLiveFieldValue(container, st, 0, 0), true);
  input.checked = false;
  assert.equal(readLiveFieldValue(container, st, 0, 0), false);
});

test('readLiveFieldValue reads the checked radio value (null when none)', () => {
  const st = makeState([{ name: 'choice', type: 'radio' }]);
  const container = makeContainer();
  const field = addField(container, 0, (f) => {
    const group = dom.window.document.createElement('div');
    group.setAttribute('data-col', '0');
    ['a', 'b'].forEach((v) => {
      const r = dom.window.document.createElement('input');
      r.type = 'radio';
      r.name = 'choice';
      r.value = v;
      group.appendChild(r);
    });
    f.appendChild(group);
  });
  // Nothing checked yet → null.
  assert.equal(readLiveFieldValue(container, st, 0, 0), null);
  // Check the second radio → its value.
  field.querySelectorAll('input[type="radio"]')[1].checked = true;
  assert.equal(readLiveFieldValue(container, st, 0, 0), 'b');
});

test('readLiveFieldValue reads guid/ulid/fid wrapper inputs', () => {
  const cases = [
    { type: 'guid', wrap: 'guid-input-wrapper', value: 'g-1' },
    { type: 'ulid', wrap: 'ulid-input-wrapper', value: 'u-1' },
    { type: 'fid', wrap: 'fid-input-wrapper', value: 'f-1' },
  ];
  for (const { type, wrap, value } of cases) {
    const st = makeState([{ name: type, type }]);
    const container = makeContainer();
    addField(container, 0, (field) => {
      const w = dom.window.document.createElement('div');
      w.className = wrap;
      const input = dom.window.document.createElement('input');
      input.setAttribute('data-col', '0');
      input.value = value;
      w.appendChild(input);
      field.appendChild(w);
    });
    assert.equal(readLiveFieldValue(container, st, 0, 0), value, `${type} read live`);
  }
});

test('readLiveFieldValue strips separators from an isbn input', () => {
  const st = makeState([{ name: 'isbn', type: 'isbn' }]);
  const container = makeContainer();
  addField(container, 0, (field) => {
    const w = dom.window.document.createElement('div');
    w.className = 'isbn-input-wrapper';
    const input = dom.window.document.createElement('input');
    input.setAttribute('data-col', '0');
    input.value = '978-0-13-468599-1';
    w.appendChild(input);
    field.appendChild(w);
  });
  assert.equal(readLiveFieldValue(container, st, 0, 0), '9780134685991');
});

test('readLiveFieldValue reads a range number input', () => {
  const st = makeState([{ name: 'r', type: 'range' }]);
  const container = makeContainer();
  addField(container, 0, (field) => {
    const input = dom.window.document.createElement('input');
    input.className = 'range-number';
    input.setAttribute('data-col', '0');
    input.value = '7.5';
    field.appendChild(input);
  });
  assert.equal(readLiveFieldValue(container, st, 0, 0), 7.5);
});

test('readLiveFieldValue uses a composite value accessor (credit_card)', () => {
  const st = makeState([{ name: 'cc', type: 'credit_card' }]);
  const container = makeContainer();
  addField(container, 0, (field) => {
    const form = dom.window.document.createElement('div');
    form.className = 'credit-card-form';
    form.setAttribute('data-col', '0');
    form._getCreditCardValue = () => ({ number: '4111' });
    field.appendChild(form);
  });
  assert.deepEqual(readLiveFieldValue(container, st, 0, 0), { number: '4111' });
});

test('readLiveFieldValue returns undefined when the field input is absent', () => {
  const st = makeState([{ name: 'name', type: 'text' }]);
  const container = makeContainer();
  assert.equal(readLiveFieldValue(container, st, 0, 0), undefined);
});

test('readLiveFieldValue returns undefined for complex/skip types (no live input)', () => {
  // object/i18n/bundle editors mutate the row in place; there is no [data-col]
  // input to read, so the live reader reports undefined.
  const st = makeState([{ name: 'meta', type: 'object' }]);
  const container = makeContainer();
  assert.equal(readLiveFieldValue(container, st, 0, 0), undefined);
});

/* ================================================================== *
 * buildLiveRow — snapshot of the form, skip/multi fall back to base
 * ================================================================== */

test('buildLiveRow overlays live DOM values onto the base row', () => {
  const st = makeState([
    { name: 'a', type: 'text' },
    { name: 'b', type: 'int' },
  ]);
  const container = makeContainer();
  addTextField(container, 0, 'live-a');
  addTextField(container, 1, '99');
  const row = buildLiveRow(container, st, ['base-a', 1], 0);
  assert.deepEqual(row, ['live-a', 99]);
});

test('buildLiveRow keeps the base value when a field input is missing', () => {
  const st = makeState([
    { name: 'a', type: 'text' },
    { name: 'b', type: 'text' },
  ]);
  const container = makeContainer();
  addTextField(container, 0, 'live-a');
  // Column 1 has no DOM input → its base value survives.
  const row = buildLiveRow(container, st, ['base-a', 'base-b'], 0);
  assert.deepEqual(row, ['live-a', 'base-b']);
});

test('buildLiveRow falls back to the base value for skip (complex) types', () => {
  // object is in _LIVE_VALIDATION_SKIP_TYPES, so its base value is kept even if
  // a stray [data-col] input were present.
  const st = makeState([
    { name: 'name', type: 'text' },
    { name: 'meta', type: 'object' },
  ]);
  const container = makeContainer();
  addTextField(container, 0, 'live-name');
  addTextField(container, 1, 'IGNORED');
  const baseMeta = { k: 'v' };
  const row = buildLiveRow(container, st, ['base-name', baseMeta], 0);
  assert.equal(row[0], 'live-name');
  assert.equal(row[1], baseMeta, 'object column keeps its base-row value');
});

test('buildLiveRow falls back to the base value for multi-behavior columns', () => {
  MULTI_TYPES = new Set(['multi_string']);
  try {
    const st = makeState([
      { name: 'name', type: 'text' },
      { name: 'tags', type: 'multi_string' },
    ]);
    const container = makeContainer();
    addTextField(container, 0, 'live-name');
    addTextField(container, 1, 'IGNORED');
    const baseTags = ['x', 'y'];
    const row = buildLiveRow(container, st, ['base-name', baseTags], 0);
    assert.equal(row[0], 'live-name');
    assert.equal(row[1], baseTags, 'multi column keeps its base-row value');
  } finally {
    MULTI_TYPES = new Set();
  }
});

test('buildLiveRow returns a copy of the base row for malformed state', () => {
  const container = makeContainer();
  const base = ['a', 'b'];
  const row = buildLiveRow(container, null, base, 0);
  assert.deepEqual(row, base);
  assert.notEqual(row, base, 'returns a fresh array, not the same reference');
});

/* ================================================================== *
 * revalidateSingleField — creates / clears the inline message element
 * ================================================================== */

/** Convenience: the inline message block under a field, or null. */
function inlineMessage(field) {
  return field.querySelector(':scope > .row-field-validation');
}

function ctxFor(st, baseRow = []) {
  return { st, getBaseRow: () => baseRow, excludeRowIdx: -1 };
}

test('revalidateSingleField renders an inline error for an invalid value', () => {
  const st = makeState([{ name: 'name', type: 'text', att: { validations: [{ type: 'required' }] } }]);
  const container = makeContainer();
  const field = addTextField(container, 0, '');
  revalidateSingleField(container, ctxFor(st), 0);
  const msg = inlineMessage(field);
  assert.ok(msg, 'an inline message element is created');
  assert.ok(field.classList.contains('row-field-validation-error'), 'field flagged as error');
});

test('revalidateSingleField renders an inline warning for a recommended-empty value', () => {
  const st = makeState([{ name: 'note', type: 'text', att: { recomended: true } }]);
  const container = makeContainer();
  const field = addTextField(container, 0, '');
  revalidateSingleField(container, ctxFor(st), 0);
  assert.ok(inlineMessage(field), 'an inline message element is created');
  assert.ok(field.classList.contains('row-field-validation-warning'), 'field flagged as warning');
});

test('revalidateSingleField removes the message once the value becomes valid', () => {
  const st = makeState([{ name: 'name', type: 'text', att: { validations: [{ type: 'required' }] } }]);
  const container = makeContainer();
  const field = addTextField(container, 0, '');
  revalidateSingleField(container, ctxFor(st), 0);
  assert.ok(inlineMessage(field), 'message present while invalid');

  // User types a value → re-validate → message cleared.
  field.querySelector('[data-col="0"]').value = 'Ada';
  revalidateSingleField(container, ctxFor(st), 0);
  assert.equal(inlineMessage(field), null, 'message removed once valid');
  assert.ok(!field.classList.contains('row-field-validation-error'), 'error class cleared');
});

test('revalidateSingleField shows no message for a valid value from the start', () => {
  const st = makeState([{ name: 'name', type: 'text', att: { validations: [{ type: 'required' }] } }]);
  const container = makeContainer();
  const field = addTextField(container, 0, 'Ada');
  revalidateSingleField(container, ctxFor(st), 0);
  assert.equal(inlineMessage(field), null);
});

test('revalidateSingleField suppresses correction-only hints while editing', () => {
  // trim yields a CORRECTION; corrections apply silently on save and must not
  // surface as an inline hint live.
  const st = makeState([{ name: 'tag', type: 'text', att: { validations: [{ type: 'trim' }] } }]);
  const container = makeContainer();
  const field = addTextField(container, 0, '  spaced  ');
  revalidateSingleField(container, ctxFor(st), 0);
  assert.equal(inlineMessage(field), null, 'correction is not shown inline');
});

test('revalidateSingleField uses the live DOM row for cross-field rules', () => {
  // confirm (col 1) must equal password (col 0); the comparison reads col 0's
  // *live* DOM value, not the base row.
  const st = makeState([
    { name: 'password', type: 'text' },
    { name: 'confirm', type: 'text', att: { validations: [{ type: 'compare_field', field: 'password', op: '=' }] } },
  ]);
  const container = makeContainer();
  addTextField(container, 0, 'secret');
  const confirmField = addTextField(container, 1, 'typo');
  // base row deliberately has matching values; only the live DOM mismatches.
  revalidateSingleField(container, ctxFor(st, ['secret', 'secret']), 1);
  assert.ok(inlineMessage(confirmField), 'mismatch detected from live DOM values');

  // Correct the confirmation in the DOM → message clears.
  confirmField.querySelector('[data-col="1"]').value = 'secret';
  revalidateSingleField(container, ctxFor(st, ['secret', 'secret']), 1);
  assert.equal(inlineMessage(confirmField), null, 'match clears the message');
});

test('revalidateSingleField is a no-op when the field wrapper is absent', () => {
  const st = makeState([{ name: 'name', type: 'text', att: { validations: [{ type: 'required' }] } }]);
  const container = makeContainer();
  // No [data-field-col] wrapper → nothing to render into, no throw.
  assert.doesNotThrow(() => revalidateSingleField(container, ctxFor(st), 0));
});

/* ================================================================== *
 * attachLiveFieldValidation — debounced input vs immediate change/blur
 * ================================================================== */

/** Dispatches a real bubbling DOM event from a field's input. */
function fire(field, type) {
  const input = field.querySelector('[data-col]');
  input.dispatchEvent(new dom.window.Event(type, { bubbles: true }));
}

test('attachLiveFieldValidation debounces input events', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.after(() => t.mock.timers.reset());

  const st = makeState([{ name: 'name', type: 'text', att: { validations: [{ type: 'required' }] } }]);
  const container = makeContainer();
  const field = addTextField(container, 0, '');
  attachLiveFieldValidation(container, ctxFor(st));

  fire(field, 'input');
  assert.equal(inlineMessage(field), null, 'no message before the debounce elapses');

  t.mock.timers.tick(299);
  assert.equal(inlineMessage(field), null, 'still nothing just before 300ms');

  t.mock.timers.tick(1);
  assert.ok(inlineMessage(field), 'message appears once the 300ms debounce fires');
});

test('attachLiveFieldValidation coalesces rapid input into a single run', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.after(() => t.mock.timers.reset());

  const st = makeState([{ name: 'name', type: 'text', att: { validations: [{ type: 'required' }] } }]);
  const container = makeContainer();
  const field = addTextField(container, 0, '');
  attachLiveFieldValidation(container, ctxFor(st));

  // Three keystrokes inside the window: only the last timer should survive.
  fire(field, 'input');
  t.mock.timers.tick(100);
  fire(field, 'input');
  t.mock.timers.tick(100);
  fire(field, 'input');
  t.mock.timers.tick(299);
  assert.equal(inlineMessage(field), null, 'earlier timers were cleared, none fired yet');

  t.mock.timers.tick(1);
  assert.ok(inlineMessage(field), 'the final debounce fires exactly once');
});

test('attachLiveFieldValidation runs immediately on change', () => {
  const st = makeState([{ name: 'name', type: 'text', att: { validations: [{ type: 'required' }] } }]);
  const container = makeContainer();
  const field = addTextField(container, 0, '');
  attachLiveFieldValidation(container, ctxFor(st));

  fire(field, 'change');
  assert.ok(inlineMessage(field), 'change validates synchronously (no debounce)');
});

test('attachLiveFieldValidation runs immediately on blur', () => {
  const st = makeState([{ name: 'name', type: 'text', att: { validations: [{ type: 'required' }] } }]);
  const container = makeContainer();
  const field = addTextField(container, 0, '');
  attachLiveFieldValidation(container, ctxFor(st));

  // blur does not bubble, but the listeners are attached in the capture phase.
  field.querySelector('[data-col]').dispatchEvent(new dom.window.Event('blur', { bubbles: false }));
  assert.ok(inlineMessage(field), 'blur validates synchronously via the capture listener');
});

test('attachLiveFieldValidation immediate run cancels a pending debounce', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.after(() => t.mock.timers.reset());

  const st = makeState([{ name: 'name', type: 'text', att: { validations: [{ type: 'required' }] } }]);
  const container = makeContainer();
  const field = addTextField(container, 0, '');
  attachLiveFieldValidation(container, ctxFor(st));

  fire(field, 'input');      // schedule debounce
  fire(field, 'change');     // immediate run + clears the pending timer
  assert.ok(inlineMessage(field), 'change ran immediately');

  // The previously scheduled input timer must have been cleared: ticking past
  // 300ms must not throw or double-run (message simply stays present).
  const before = inlineMessage(field);
  t.mock.timers.tick(500);
  assert.equal(inlineMessage(field), before, 'no stale debounce fired after the immediate run');
});

test('attachLiveFieldValidation binds a container only once', () => {
  const container = makeContainer();
  const st = makeState([{ name: 'name', type: 'text' }]);
  attachLiveFieldValidation(container, ctxFor(st));
  assert.equal(container._liveFieldValidationBound, true);
  // A second call is a no-op (does not throw, flag stays set).
  assert.doesNotThrow(() => attachLiveFieldValidation(container, ctxFor(st)));
  assert.equal(container._liveFieldValidationBound, true);
});

test('attachLiveFieldValidation ignores events outside any data-field-col', () => {
  const st = makeState([{ name: 'name', type: 'text', att: { validations: [{ type: 'required' }] } }]);
  const container = makeContainer();
  // An input with no [data-field-col] ancestor.
  const stray = dom.window.document.createElement('input');
  container.appendChild(stray);
  attachLiveFieldValidation(container, ctxFor(st));
  assert.doesNotThrow(() => stray.dispatchEvent(new dom.window.Event('change', { bubbles: true })));
});
