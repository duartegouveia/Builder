/**
 * jsdom render tests for the import review's per-field flagging — the real
 * (non-exported) showImportReview / renderReview / doRevalidate closures inside
 * client/src/data/import.js. The pure splitter (collectFailureMessages) is
 * covered by import-review-field-flagging.test.js; this harness instead locks
 * the RENDERED DOM behaviour and the clearing-on-retry path:
 *
 *   - given a row that fails on MULTIPLE fields, the review flags EVERY offending
 *     input at once — each with the `import-retry-input-error` class +
 *     `aria-invalid="true"` + a matching `aria-describedby`, and its reason in the
 *     matching `text-retry-error-*` span;
 *   - the row's valid inputs carry none of those flags;
 *   - after one flagged field is fixed and the row is re-validated, that field's
 *     flag (class / aria-invalid / error text) CLEARS while the still-bad
 *     field(s) stay flagged;
 *   - fixing the last bad field removes the row from the failure list.
 *
 * Because the review builds its markup with `innerHTML`, only a real DOM (jsdom,
 * not the fake-dom doubles) can exercise it — same approach as
 * import-review-retry-confirm.test.js.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

/* ------------------------------------------------------------------ *
 * jsdom bootstrap + the globals import.js reaches for at call time.
 * ------------------------------------------------------------------ */
const dom = new JSDOM('<!DOCTYPE html><body></body>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Event = dom.window.Event;
globalThis.Node = dom.window.Node;

const t = (k) => k;
const tf = (k, p) => (p ? `${k} ${JSON.stringify(p)}` : k);
globalThis.t = t;
globalThis.tf = tf;
window.t = t;
window.tf = tf;

// Now that the DOM globals exist, load the module under test.
const { showImportDialog } = await import('../client/src/data/import.js');

/** convertValue stand-in: numbers must parse or the row fails conversion. */
function convertValue(v, kind) {
  if (kind === 'number') {
    if (v === '' || v == null) return '';
    const n = Number(String(v).trim());
    if (isNaN(n)) throw new Error('bad number');
    return n;
  }
  return v == null ? '' : v;
}

/** Recording relation-builder deps the import flow looks up via `window._rb`. */
function installRb() {
  window._rb = {
    isVirtualRelation: () => false,
    resolveColumnKind: (k) => (typeof k === 'string' ? k : 'string'),
    convertValue,
    showToast: () => {},
    renderTable: () => {},
    logOperation: () => {},
    buildRowRecord: () => ({}),
    scrollFirstErrorIntoView: () => {},
  };
}

/**
 * A regular (non-virtual) relation: id (auto), name (required string), email
 * (required string), age (number). The two required string columns let a single
 * row fail on more than one field, so the review's "flag the exact offending
 * cell, then follow it on retry" behaviour can be exercised end to end.
 */
function makeState() {
  const relation = {
    name: 'People',
    columns: { id: 'id', name: 'string', email: 'string', age: 'number' },
    items: [],
    log: [],
  };
  return {
    relation,
    columnNames: ['id', 'name', 'email', 'age'],
    columnTypes: ['id', 'string', 'string', 'number'],
    columnAtts: [
      null,
      { attribute_kind: ['string'], validations: [{ type: 'required' }] },
      { attribute_kind: ['string'], validations: [{ type: 'required' }] },
      { attribute_kind: ['number'] },
    ],
  };
}

/** Opens the dialog, uploads rows as JSON, and lets parsing + auto-mapping settle. */
async function openDialogWithRows(st, rows) {
  document.body.innerHTML = '';
  showImportDialog(st);
  const json = JSON.stringify(rows);
  const fileInput = document.body.querySelector('.import-file-input');
  const file = { name: 'data.json', size: json.length, text: async () => json };
  Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
  fileInput.dispatchEvent(new window.Event('change'));
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
}

const q = (sel) => document.body.querySelector(sel);
const byId = (id) => document.body.querySelector(`[data-testid="${id}"]`);

/** Asserts the given retry input is flagged (class + aria-invalid + error span). */
function assertFlagged(srcIdx, label) {
  const input = byId(`input-retry-1-${srcIdx}`);
  assert.ok(input, `${label} input rendered`);
  assert.ok(
    input.classList.contains('import-retry-input-error'),
    `${label} input carries the error class`,
  );
  assert.equal(input.getAttribute('aria-invalid'), 'true', `${label} input is aria-invalid`);
  const errId = `text-retry-error-1-${srcIdx}`;
  assert.equal(
    input.getAttribute('aria-describedby'),
    errId,
    `${label} input points at its error span`,
  );
  const errSpan = byId(errId);
  assert.ok(errSpan, `${label} per-field error text is shown`);
  assert.ok(errSpan.textContent.trim().length > 0, `${label} error text is non-empty`);
}

/** Asserts the given retry input is NOT flagged. */
function assertNotFlagged(srcIdx, label) {
  const input = byId(`input-retry-1-${srcIdx}`);
  assert.ok(input, `${label} input rendered`);
  assert.ok(
    !input.classList.contains('import-retry-input-error'),
    `${label} input has no error class`,
  );
  assert.equal(input.getAttribute('aria-invalid'), null, `${label} input is not aria-invalid`);
  assert.equal(byId(`text-retry-error-1-${srcIdx}`), null, `${label} has no per-field error text`);
}

/* =============================== the tests ============================== */

test('review flags EVERY offending cell at once and leaves the valid inputs clean', async () => {
  installRb();
  const st = makeState();

  // One row that fails on more than one field (name AND email are blank-required);
  // age is a valid number. The review must flag BOTH offending inputs at once —
  // not just the first — while leaving the valid age input clean.
  await openDialogWithRows(st, [{ name: '', email: '', age: 30 }]);

  q('.import-confirm').click();

  // The failing row is listed and nothing is committed while reviewing.
  assert.ok(byId('row-import-failure-1'), 'the failing row is listed');
  assert.equal(st.relation.items.length, 0, 'nothing written while reviewing');

  // BOTH offending cells carry the error flags simultaneously; age stays clean.
  assertFlagged(0, 'name');
  assertFlagged(1, 'email');
  assertNotFlagged(2, 'age');
});

test('a fixed field clears while the still-bad field(s) stay flagged on re-validate', async () => {
  installRb();
  const st = makeState();

  // Same multi-field failure: name + email both blank-required.
  await openDialogWithRows(st, [{ name: '', email: '', age: 30 }]);
  q('.import-confirm').click();

  // Both bad fields are flagged at once.
  assertFlagged(0, 'name');
  assertFlagged(1, 'email');

  // Fix name; the row still fails (email blank), so it stays listed. name's flag
  // CLEARS while email's flag stays put — pointing at the exact remaining bad cell.
  byId('input-retry-1-0').value = 'Ada';
  byId('button-import-revalidate').click();

  assert.ok(byId('row-import-failure-1'), 'row stays while email is still blank');
  assertNotFlagged(0, 'name');
  assertFlagged(1, 'email');

  // Fix the last bad cell; the row now validates and leaves the failure list.
  byId('input-retry-1-1').value = 'ada@example.com';
  byId('button-import-revalidate').click();

  assert.equal(byId('row-import-failure-1'), null, 'fixed row left the failure list');
  assert.ok(byId('text-import-results-summary'), 'a ready-to-confirm summary is shown');

  // Re-validate never writes to the relation.
  assert.equal(st.relation.items.length, 0, 'retry never writes to the relation');
});
