/**
 * End-to-end test for the import dialog's captureEdits → re-run loop, the
 * non-exported closures inside client/src/data/import.js `showImportDialog`
 * (showImportReview / captureEdits / doRevalidate / finalizeImport / commit).
 *
 * The helper-level coverage (import-retry-editor-kinds / import-retry-failed-rows)
 * verifies the building blocks in isolation: the right editor renders per column
 * kind, and an edited value flows through convert+validate. What is NOT covered
 * there is the dialog's OWN wiring: that captureEdits reads every
 * `.import-retry-input`, rebuilds each failed `srcRow` by its `data-field-idx`,
 * and re-runs only the failed subset — landing each corrected value in its
 * CORRECT destination column.
 *
 * To make a field-idx off-by-one observable, the uploaded CSV deliberately lists
 * its columns in a DIFFERENT order than the relation (so each field's source
 * index differs from its destination index). A failed row is then edited across
 * THREE different editor kinds at once — a <select> dropdown, a number input and
 * a text input — and the test asserts every corrected value routes to the right
 * relation column. A second row left broken must stay surfaced in the review.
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

const { showImportDialog } = await import('../client/src/data/import.js');

/**
 * convertValue stand-in: numbers must parse or the row fails conversion; every
 * other kind passes through unchanged (matching the real import flow's shape).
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
 * A regular (non-virtual) relation whose columns are, in order:
 *   0 id     (id, auto)
 *   1 name   (required string)  → text editor
 *   2 status (select)           → dropdown editor (options below)
 *   3 amount (number)           → number editor
 * The required `name` lets a blank value fail validation; the numeric `amount`
 * lets a non-numeric value fail conversion.
 */
function makeState() {
  const relation = {
    name: 'Tasks',
    columns: { id: 'id', name: 'string', status: 'select', amount: 'number' },
    items: [],
    log: [],
  };
  return {
    relation,
    columnNames: ['id', 'name', 'status', 'amount'],
    columnTypes: ['id', 'string', 'select', 'number'],
    columnAtts: [
      null,
      { attribute_kind: ['string'], validations: [{ type: 'required' }] },
      { attribute_kind: ['select'] },
      { attribute_kind: ['number'] },
    ],
    // Select options live on st.options (getColumnOptions falls back to it).
    options: { status: { open: 'Open', closed: 'Closed', wip: 'In Progress' } },
  };
}

/**
 * Uploads a real `.csv` whose HEADER ORDER differs from the relation column
 * order: `amount,status,name`. Auto-mapping matches each header to its same-named
 * destination, so the resulting fields have srcIdx (0,1,2) ≠ destIdx (3,2,1).
 * That divergence is what makes a data-field-idx off-by-one observable.
 * @param {Object} st
 * @param {Array<{amount:string, status:string, name:string}>} rows
 */
async function openDialogWithCsv(st, rows) {
  document.body.innerHTML = '';
  showImportDialog(st);
  const csv = ['amount,status,name', ...rows.map((r) => `${r.amount},${r.status},${r.name}`)].join('\n');
  const fileInput = document.body.querySelector('.import-file-input');
  const file = { name: 'data.csv', size: csv.length, text: async () => csv };
  Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
  fileInput.dispatchEvent(new window.Event('change'));
  // processFile is async (awaits file.text()); let its microtasks settle so the
  // preview + auto column-mapping are built and Confirm is shown.
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
}

const q = (sel) => document.body.querySelector(sel);
const byId = (id) => document.body.querySelector(`[data-testid="${id}"]`);

/* =============================== the test ============================== */

test('captureEdits routes multi-field, multi-kind edits into the correct columns while a broken row stays surfaced', async () => {
  installRb();
  const st = makeState();

  // Row 1 imports cleanly. Row 2 fails the required `name` (everything else
  // valid → it gets a number + select + text editor). Row 3 fails to convert
  // `amount` and is deliberately left unfixed.
  await openDialogWithCsv(st, [
    { amount: '10', status: 'open', name: 'Alice' },   // clean
    { amount: '20', status: 'open', name: '' },        // blank required name
    { amount: 'bad', status: 'open', name: 'Bob' },    // amount not a number
  ]);

  const confirmBtn = q('.import-confirm');
  assert.ok(confirmBtn, 'confirm button present after CSV upload');
  confirmBtn.click();

  // Pre-commit review: both failing rows listed, the clean row is not, and
  // nothing has been written yet.
  assert.ok(byId('row-import-failure-2'), 'row 2 (blank name) is listed as a failure');
  assert.ok(byId('row-import-failure-3'), 'row 3 (bad amount) is listed as a failure');
  assert.equal(st.relation.items.length, 0, 'nothing written while reviewing');

  // Row 2 renders ALL THREE mapped fields as editors of distinct kinds. The
  // data-testid is input-retry-{rowIndex}-{srcIdx}; the CSV order makes the
  // source indices amount=0, status=1, name=2.
  const amountInput = byId('input-retry-2-0');
  const statusInput = byId('input-retry-2-1');
  const nameInput = byId('input-retry-2-2');
  assert.ok(amountInput && statusInput && nameInput, 'all three row-2 editors rendered');
  // The editors match their destination kinds, not the source order.
  assert.equal(statusInput.tagName, 'SELECT', 'status renders a dropdown');
  assert.equal(amountInput.tagName, 'INPUT', 'amount renders an input');
  assert.equal(amountInput.getAttribute('type'), 'number', 'amount is a number input');
  assert.equal(nameInput.getAttribute('type'), 'text', 'name is a text input');
  // Each editor carries the field index of its SOURCE column (not its dest).
  assert.equal(amountInput.getAttribute('data-field-idx'), '0');
  assert.equal(statusInput.getAttribute('data-field-idx'), '1');
  assert.equal(nameInput.getAttribute('data-field-idx'), '2');

  // Edit all three fields at once, each to a value distinct enough that a wrong
  // column would be caught: name←Carol, status←closed, amount←99.
  nameInput.value = 'Carol';
  statusInput.value = 'closed';
  amountInput.value = '99';

  // Re-validate (the retry action): captureEdits reads every input back into its
  // srcRow by data-field-idx and re-runs ONLY the failed subset.
  byId('button-import-revalidate').click();

  // Row 2 was fixed → it left the failure list. Row 3 is still broken → stays
  // surfaced for further editing. Still nothing committed.
  assert.equal(byId('row-import-failure-2'), null, 'fixed row left the failure list');
  assert.ok(byId('row-import-failure-3'), 'still-broken row stays surfaced');
  assert.equal(st.relation.items.length, 0, 'retry never writes to the relation');

  // Final Confirm import: commits exactly the ready rows (Alice + Carol) and
  // drops the still-broken Bob row.
  const reviewConfirm = byId('button-import-review-confirm');
  assert.ok(reviewConfirm, 'Confirm import button present');
  reviewConfirm.click();

  // Exactly the two ready rows landed; the broken row was dropped.
  assert.equal(st.relation.items.length, 2, 'only the two ready rows were committed');
  assert.ok(!st.relation.items.some((r) => r[1] === 'Bob'), 'broken row was not committed');

  // The corrected row's edits routed into the RIGHT destination columns despite
  // the source/destination index mismatch: name→col 1, status→col 2, amount→col 3.
  const carol = st.relation.items.find((r) => r[1] === 'Carol');
  assert.ok(carol, 'the corrected row was committed under its edited name');
  assert.equal(carol[2], 'closed', 'edited select value landed in the status column');
  assert.equal(carol[3], 99, 'edited number value landed in the amount column (converted)');

  // The clean first-pass row is intact and routed identically.
  const alice = st.relation.items.find((r) => r[1] === 'Alice');
  assert.ok(alice, 'the clean row is present');
  assert.equal(alice[2], 'open', 'clean row status routed correctly');
  assert.equal(alice[3], 10, 'clean row amount routed correctly');
});
