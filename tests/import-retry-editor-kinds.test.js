/**
 * DOM tests for the import-review retry EDITOR rendering in
 * client/src/data/import.js (`buildRetryInputHtml`).
 *
 * When a row fails to import, the review/retry step renders a per-field editor
 * that matches the destination column's kind so corrections are guided rather
 * than free-typed:
 *   - option-backed columns (select / radio / boolean / lookup) → a <select>
 *     dropdown carrying that column's options;
 *   - date columns → a native <input type="date"> (normalizing the raw value);
 *   - numeric columns → an <input type="number">;
 *   - everything else (and un-normalizable values) → an <input type="text">.
 *
 * Every variant carries the `import-retry-input` class and `data-field-idx`
 * attribute so the dialog's `captureEdits` reads each one back uniformly via
 * `.value`. The pure convert+validate path is unchanged, so an edited value
 * that satisfies the column's validation clears the row's failure.
 *
 * These assert the rendered editor type per kind, the value read-back path, and
 * the two value-preservation fallbacks (out-of-list current value kept as an
 * extra <option>; non-normalizable date / non-numeric number degrade to text so
 * the original value isn't silently dropped).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import { registerGlobalsTeardown } from './helpers/test-isolation.js';

// buildRetryInputHtml → getValueOptionsForColumn → field-validation read
// window.t/tf at call time. Provide an inert window with an identity t() so the
// boolean yes/no labels resolve to their keys instead of throwing.
const dom = new JSDOM('<!DOCTYPE html><body></body>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
window.t = (k) => k;
window.tf = (k) => k;

import {
  buildRetryInputHtml,
  importRowsIntoRelation,
} from '../client/src/data/import.js';

// ─── Helpers ───────────────────────────────────────────────────────────

/** Parses an editor HTML string and returns its single `.import-retry-input`. */
function renderEditor(html) {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.querySelector('.import-retry-input');
}

/**
 * Builds a relation state covering one column of every editor-relevant kind:
 *   0 id      (id)
 *   1 name    (string)   → text fallback
 *   2 status  (select)   → dropdown, options from st.options
 *   3 active  (boolean)  → dropdown, fixed yes/no
 *   4 owner   (lookup)   → dropdown, distinct values from data
 *   5 due     (date)     → date picker
 *   6 amount  (number)   → number input
 */
function makeState() {
  return {
    relation: {
      columns: {
        id: 'id', name: 'string', status: 'select',
        active: 'boolean', owner: 'lookup', due: 'date', amount: 'number',
      },
      items: [
        ['1', 'A', 'open', 'true', 'Alice', '2024-01-01', '10'],
        ['2', 'B', 'closed', 'false', 'Bob', '2024-02-02', '20'],
      ],
    },
    columnNames: ['id', 'name', 'status', 'active', 'owner', 'due', 'amount'],
    columnTypes: ['id', 'string', 'select', 'boolean', 'lookup', 'date', 'number'],
    columnAtts: [null, null, null, null, { attribute_kind: ['lookup'] }, null, null],
    options: { status: { open: 'Open', closed: 'Closed', wip: 'In Progress' } },
  };
}

// ─── Editor type per destination kind ──────────────────────────────────

test('select column renders a <select> carrying the column options', () => {
  const st = makeState();
  const el = renderEditor(
    buildRetryInputHtml(st, { srcIdx: 0, destCol: 'status', kind: 'select' }, 'open', 1)
  );
  assert.equal(el.tagName, 'SELECT');
  const values = Array.from(el.options).map(o => o.value);
  // Empty placeholder + the three configured options.
  assert.deepEqual(values, ['', 'open', 'closed', 'wip']);
  assert.equal(el.value, 'open');           // current value pre-selected
  assert.equal(el.getAttribute('data-field-idx'), '0');
});

test('boolean column renders a <select> with fixed yes/no options', () => {
  const st = makeState();
  const el = renderEditor(
    buildRetryInputHtml(st, { srcIdx: 1, destCol: 'active', kind: 'checkbox' }, 'true', 1)
  );
  assert.equal(el.tagName, 'SELECT');
  const values = Array.from(el.options).map(o => o.value);
  assert.deepEqual(values, ['', 'true', 'false']);
  assert.equal(el.value, 'true');
});

test('lookup column renders a <select> of the distinct values present in the data', () => {
  const st = makeState();
  const el = renderEditor(
    buildRetryInputHtml(st, { srcIdx: 2, destCol: 'owner', kind: 'lookup' }, 'Alice', 1)
  );
  assert.equal(el.tagName, 'SELECT');
  const values = Array.from(el.options).map(o => o.value);
  assert.deepEqual(values, ['', 'Alice', 'Bob']);
  assert.equal(el.value, 'Alice');
});

test('date column renders <input type="date"> with the value normalized to ISO', () => {
  const st = makeState();
  const el = renderEditor(
    buildRetryInputHtml(st, { srcIdx: 3, destCol: 'due', kind: 'date' }, '03/01/2024', 1)
  );
  assert.equal(el.tagName, 'INPUT');
  assert.equal(el.getAttribute('type'), 'date');
  assert.equal(el.value, '2024-03-01');
});

test('number column renders <input type="number"> for a numeric value', () => {
  const st = makeState();
  const el = renderEditor(
    buildRetryInputHtml(st, { srcIdx: 4, destCol: 'amount', kind: 'number' }, '42', 1)
  );
  assert.equal(el.tagName, 'INPUT');
  assert.equal(el.getAttribute('type'), 'number');
  assert.equal(el.value, '42');
});

test('plain column falls back to <input type="text">', () => {
  const st = makeState();
  const el = renderEditor(
    buildRetryInputHtml(st, { srcIdx: 5, destCol: 'name', kind: 'string' }, 'hello', 1)
  );
  assert.equal(el.tagName, 'INPUT');
  assert.equal(el.getAttribute('type'), 'text');
  assert.equal(el.value, 'hello');
});

// ─── Value-preservation fallbacks ──────────────────────────────────────

test('select preserves an out-of-list current value as an extra selected option', () => {
  const st = makeState();
  const el = renderEditor(
    buildRetryInputHtml(st, { srcIdx: 0, destCol: 'status', kind: 'select' }, 'archived', 1)
  );
  assert.equal(el.tagName, 'SELECT');
  const values = Array.from(el.options).map(o => o.value);
  // The unknown 'archived' is kept (between the placeholder and the real options)
  // so the user sees and can retain it rather than having it silently reset.
  assert.ok(values.includes('archived'));
  assert.deepEqual(values, ['', 'archived', 'open', 'closed', 'wip']);
  assert.equal(el.value, 'archived');
});

test('date column degrades to text when the raw value cannot be normalized', () => {
  const st = makeState();
  const el = renderEditor(
    buildRetryInputHtml(st, { srcIdx: 3, destCol: 'due', kind: 'date' }, 'not-a-date', 1)
  );
  assert.equal(el.tagName, 'INPUT');
  assert.equal(el.getAttribute('type'), 'text');   // not a date picker
  assert.equal(el.value, 'not-a-date');            // original value preserved
});

test('number column degrades to text for a non-numeric value so it is not lost', () => {
  const st = makeState();
  const el = renderEditor(
    buildRetryInputHtml(st, { srcIdx: 4, destCol: 'amount', kind: 'number' }, '1,234 USD', 1)
  );
  assert.equal(el.tagName, 'INPUT');
  assert.equal(el.getAttribute('type'), 'text');
  assert.equal(el.value, '1,234 USD');
});

test('invalid flag adds the error class and aria wiring to whichever editor renders', () => {
  const st = makeState();
  const sel = renderEditor(
    buildRetryInputHtml(st, { srcIdx: 0, destCol: 'status', kind: 'select' }, 'open', 2, { invalid: true, errId: 'err-x' })
  );
  assert.ok(sel.classList.contains('import-retry-input-error'));
  assert.equal(sel.getAttribute('aria-invalid'), 'true');
  assert.equal(sel.getAttribute('aria-describedby'), 'err-x');

  const txt = renderEditor(
    buildRetryInputHtml(st, { srcIdx: 5, destCol: 'name', kind: 'string' }, '', 2, { invalid: true, errId: 'err-y' })
  );
  assert.ok(txt.classList.contains('import-retry-input-error'));
  assert.equal(txt.getAttribute('aria-describedby'), 'err-y');
});

// ─── Read-back through the real convert + validate path ─────────────────

test('a dropdown selection is read back via .import-retry-input and clears the failure on re-validate', () => {
  // A required `status` select column: a blank value is an import ERROR.
  const st = {
    relation: { columns: { id: 'id', status: 'select' }, items: [] },
    columnNames: ['id', 'status'],
    columnTypes: ['id', 'select'],
    columnAtts: [null, { attribute_kind: ['select'], validations: [{ type: 'required' }] }],
    options: { status: { open: 'Open', closed: 'Closed' } },
  };
  const mapping = [{ srcIdx: 0, destSelect: { value: 'status' } }];
  const convertValue = (v) => v; // identity convert for this test

  // First pass: blank status fails the required validation, nothing imported.
  const pass1 = importRowsIntoRelation(st, { rows: [['']] }, mapping, { convertValue });
  assert.equal(pass1.imported, 0);
  assert.equal(pass1.rejected, 1);

  // The retry editor renders for the failed field; the user picks a valid option.
  const editor = renderEditor(
    buildRetryInputHtml(st, { srcIdx: 0, destCol: 'status', kind: 'select' }, '', 1, { invalid: true, errId: 'e' })
  );
  assert.equal(editor.tagName, 'SELECT');
  editor.value = 'open';

  // captureEdits-style read-back: pull the value off the .import-retry-input and
  // place it back into the source row at its data-field-idx.
  const wrapper = document.createElement('div');
  wrapper.appendChild(editor);
  const fixedRow = [''];
  wrapper.querySelectorAll('.import-retry-input').forEach(inp => {
    fixedRow[Number(inp.getAttribute('data-field-idx'))] = inp.value;
  });
  assert.equal(fixedRow[0], 'open');

  // Re-run only the corrected row through the SAME convert + validate path: it
  // now passes and is imported, leaving the failure list.
  const pass2 = importRowsIntoRelation(st, { rows: [fixedRow] }, mapping, { convertValue });
  assert.equal(pass2.imported, 1);
  assert.equal(pass2.rejected, 0);
  assert.equal(st.relation.items.length, 1);
  assert.equal(st.relation.items[0][1], 'open');
});
