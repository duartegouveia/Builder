/**
 * End-to-end tests for the import dialog's on-screen retry-and-confirm review —
 * the non-exported closures inside client/src/data/import.js `showImportDialog`
 * (showImportReview / doRevalidate / captureEdits / finalizeImport / commit).
 *
 * The helper-level coverage (import-retry-failed-rows.test.js) exercises the
 * pure convert → validate → write-back pipeline. This harness instead drives the
 * REAL dialog UI through a jsdom DOM: it uploads a CSV, lets the auto-mapping
 * pick destination columns, clicks "Confirm" to reach the pre-commit review,
 * edits the inline inputs, clicks "Re-validate", and finally clicks "Confirm
 * import". Because the review pieces live in closures and build their markup with
 * `innerHTML`, only a real DOM (not the fake-dom doubles) can exercise them.
 *
 * Behaviours locked down here:
 *   - a row fixed in the review (its inline input edited) leaves the failure list
 *     on Re-validate, while a row that still fails STAYS and gets a REFRESHED
 *     reason (conversion_error → validation_error);
 *   - NOTHING is written to the relation until the final "Confirm import" is
 *     clicked, and confirming commits EXACTLY the ready rows (dropping any rows
 *     left unfixed).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

/* ------------------------------------------------------------------ *
 * jsdom bootstrap + the globals import.js reaches for at call time.
 * import.js uses bare `t`/`tf` (resolved to globals in the browser) and
 * `window.t`, plus a `window._rb` service-locator for relation-builder deps.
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

/**
 * convertValue stand-in: numbers must parse or the row fails conversion (the
 * same shape the real relation-builder convertValue + import flow rely on).
 */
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
  const calls = { toasts: [], renders: 0, logs: [] };
  window._rb = {
    isVirtualRelation: () => false,
    resolveColumnKind: (k) => (typeof k === 'string' ? k : 'string'),
    convertValue,
    showToast: (msg, type) => calls.toasts.push({ msg, type }),
    renderTable: () => { calls.renders++; },
    logOperation: (st, op) => { calls.logs.push(op); },
    buildRowRecord: () => ({}),
    scrollFirstErrorIntoView: () => {},
  };
  return calls;
}

/**
 * A regular (non-virtual) relation: id (auto), name (required string), age
 * (number). The required `name` lets a blank value fail validation; the numeric
 * `age` lets a non-numeric value fail conversion.
 */
function makeState() {
  const relation = {
    name: 'People',
    columns: { id: 'id', name: 'string', age: 'number' },
    items: [],
    log: [],
  };
  return {
    relation,
    columnNames: ['id', 'name', 'age'],
    columnTypes: ['id', 'string', 'number'],
    columnAtts: [
      null,
      { attribute_kind: ['string'], validations: [{ type: 'required' }] },
      { attribute_kind: ['number'] },
    ],
  };
}

/**
 * Opens the dialog, uploads a small relation as JSON, and waits for parsing +
 * auto-mapping. (JSON is used here; a dedicated CSV upload is exercised by
 * openDialogWithCsvRows below. The review closures under test are
 * format-agnostic.)
 */
async function openDialogWithRows(st, rows) {
  document.body.innerHTML = '';
  showImportDialog(st);
  const json = JSON.stringify(rows);
  const fileInput = document.body.querySelector('.import-file-input');
  const file = { name: 'data.json', size: json.length, text: async () => json };
  Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
  fileInput.dispatchEvent(new window.Event('change'));
  // processFile is async (awaits file.text()); let its microtasks settle so the
  // preview + column mapping are built and the Confirm button is shown.
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
}

/**
 * Same as openDialogWithRows but uploads an actual `.csv` file, exercising the
 * processFile CSV branch end-to-end. `rows` is an array of {name, age} objects;
 * it is serialized to CSV text with a `name,age` header.
 */
async function openDialogWithCsvRows(st, rows) {
  document.body.innerHTML = '';
  showImportDialog(st);
  const csv = ['name,age', ...rows.map((r) => `${r.name},${r.age}`)].join('\n');
  const fileInput = document.body.querySelector('.import-file-input');
  const file = { name: 'data.csv', size: csv.length, text: async () => csv };
  Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
  fileInput.dispatchEvent(new window.Event('change'));
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
}

const q = (sel) => document.body.querySelector(sel);
const qa = (sel) => Array.from(document.body.querySelectorAll(sel));
const byId = (id) => document.body.querySelector(`[data-testid="${id}"]`);

/* =============================== the tests ============================== */

test('review retry: a fixed row leaves the failure list, a still-broken row stays with a refreshed reason', async () => {
  installRb();
  const st = makeState();

  // Alice imports cleanly; Bob and Carol both fail to convert `age`.
  await openDialogWithRows(st, [
    { name: 'Alice', age: 30 },
    { name: 'Bob', age: 'bad' },
    { name: 'Carol', age: 'bad' },
  ]);

  // The Confirm button is visible once a table is parsed + mapped.
  const confirmBtn = q('.import-confirm');
  assert.ok(confirmBtn, 'confirm button present after upload');
  confirmBtn.click();

  // Pre-commit review: both failing rows are listed, nothing committed yet.
  assert.ok(byId('row-import-failure-2'), 'Bob is listed as a failure');
  assert.ok(byId('row-import-failure-3'), 'Carol is listed as a failure');
  assert.equal(st.relation.items.length, 0, 'nothing written while reviewing');

  // Both rows initially failed CONVERSION → the offending `age` input carries a
  // per-field error (no row-head reason yet).
  assert.ok(byId('text-retry-error-3-1'), 'Carol shows a per-field age error first');

  // Fix Bob's age; fix Carol's age but blank her (required) name so she fails
  // VALIDATION on the retry pass instead of conversion.
  byId('input-retry-2-1').value = '40';   // Bob.age → valid
  byId('input-retry-3-1').value = '50';   // Carol.age → valid
  byId('input-retry-3-0').value = '';     // Carol.name → blank → required fails

  // Re-validate WITHOUT committing.
  byId('button-import-revalidate').click();

  // Bob was fixed → he left the failure list. Carol still fails.
  assert.equal(byId('row-import-failure-2'), null, 'fixed row left the failure list');
  assert.ok(byId('row-import-failure-3'), 'still-broken row stays listed');

  // Carol's reason was refreshed from a conversion error on `age` to a validation
  // error on `name`: the per-field highlight follows the now-offending field. The
  // old age error is cleared and the name input is flagged with the new reason.
  assert.equal(byId('text-retry-error-3-1'), null, 'old age conversion error cleared');
  const carolNameErr = byId('text-retry-error-3-0');
  assert.ok(carolNameErr, 'refreshed error now flags the name field');
  assert.match(carolNameErr.textContent, /validation_error/);
  assert.doesNotMatch(carolNameErr.textContent, /conversion_error/);

  // Still nothing committed after the retry pass.
  assert.equal(st.relation.items.length, 0, 'retry never writes to the relation');
});

test('confirm: nothing is written until the final Confirm, which commits exactly the ready rows', async () => {
  installRb();
  const st = makeState();

  // Alice clean; Bob fixable; Carol permanently broken (left unfixed).
  await openDialogWithRows(st, [
    { name: 'Alice', age: 30 },
    { name: 'Bob', age: 'bad' },
    { name: 'Carol', age: 'bad' },
  ]);
  q('.import-confirm').click();

  // Review reached, nothing committed.
  assert.equal(st.relation.items.length, 0, 'no write on entering review');

  // Fix only Bob; leave Carol broken.
  byId('input-retry-2-1').value = '40';
  byId('button-import-revalidate').click();

  // Bob moved to ready, Carol still failing — and STILL nothing committed: the
  // ready rows are only committed on the explicit Confirm.
  assert.equal(byId('row-import-failure-2'), null, 'Bob ready after fix');
  assert.ok(byId('row-import-failure-3'), 'Carol still failing');
  assert.equal(st.relation.items.length, 0, 'nothing written before final Confirm');

  // Final Confirm import: commits exactly the ready rows (Alice + Bob), drops
  // the still-broken Carol.
  const reviewConfirm = byId('button-import-review-confirm');
  assert.ok(reviewConfirm, 'Confirm import button present');
  reviewConfirm.click();

  assert.equal(st.relation.items.length, 2, 'exactly the two ready rows were committed');
  const names = st.relation.items.map((r) => r[1]).sort();
  assert.deepEqual(names, ['Alice', 'Bob']);
  assert.ok(!st.relation.items.some((r) => r[1] === 'Carol'), 'broken row was not committed');
});

test('CSV upload parses, previews, and confirms end-to-end through the import dialog', async () => {
  installRb();
  const st = makeState();

  // Upload a real .csv file (not JSON). Before the parseCSV double-wrap fix this
  // left currentTable as the inner array, so currentTable.rows was undefined and
  // confirming threw "Cannot read properties of undefined (reading 'forEach')".
  await openDialogWithCsvRows(st, [
    { name: 'Alice', age: 30 },
    { name: 'Bob', age: 31 },
  ]);

  // The CSV parsed into a real table: the preview rendered and Confirm is shown.
  const confirmBtn = q('.import-confirm');
  assert.ok(confirmBtn, 'confirm button present after CSV upload');
  assert.ok(q('.import-preview-table-wrap'), 'preview wrapper present');

  // Both rows are clean → confirming commits straight through (no review needed).
  confirmBtn.click();

  assert.equal(st.relation.items.length, 2, 'both CSV rows were committed');
  const names = st.relation.items.map((r) => r[1]).sort();
  assert.deepEqual(names, ['Alice', 'Bob']);
});
