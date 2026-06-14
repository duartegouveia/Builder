/**
 * Tests for flagging suspicious-but-allowed (warning-bearing) rows inline in the
 * pre-commit import review — client/src/data/import.js `showImportReview` /
 * `runImportFlow`. Rows that PASS validation but carry warnings (e.g. a
 * recommended field left empty) are now listed in a dedicated "warnings" section
 * inside the review screen, naming the offending field and message, while staying
 * fully committable (warnings never block).
 *
 * Like import-review-retry-confirm.test.js this drives the REAL dialog UI through
 * jsdom because the review markup is built with `innerHTML` inside closures.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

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

function convertValue(v, kind) {
  if (kind === 'number') {
    if (v === '' || v == null) return '';
    const n = Number(String(v).trim());
    if (isNaN(n)) throw new Error('bad number');
    return n;
  }
  return v == null ? '' : v;
}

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
 * id (auto), name (required string), email (recommended string), age (number).
 * An empty `email` is suspicious-but-allowed → it produces a WARNING but the row
 * stays valid. A required-but-blank `name` produces a hard ERROR (rejection).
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
      { attribute_kind: ['string'], recomended: true },
      { attribute_kind: ['number'] },
    ],
  };
}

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

test('warned-but-valid rows open the review and are flagged inline (no failures)', async () => {
  installRb();
  const st = makeState();

  // Alice is clean; Bob leaves the recommended email blank → warning, still valid.
  await openDialogWithRows(st, [
    { name: 'Alice', email: 'a@x.com', age: 30 },
    { name: 'Bob', email: '', age: 40 },
  ]);

  // A batch with warnings but no failures must still stop at the review (instead
  // of committing immediately) so the user can see the flagged rows.
  q('.import-confirm').click();

  assert.equal(st.relation.items.length, 0, 'nothing committed while reviewing');

  // No failure rows; Bob is listed in the warnings section.
  assert.equal(byId('list-import-failures'), null, 'no failure list when nothing is rejected');
  const warnRow = byId('row-import-warning-2');
  assert.ok(warnRow, 'the warned row (Bob) is flagged in the review');

  // The flag names the offending field and the warning message.
  const warnField = byId('text-import-warning-2-0');
  assert.ok(warnField, 'the warning names the offending field');
  assert.match(warnField.textContent, /email/, 'offending field name shown');
  assert.match(warnField.textContent, /relation\.fieldval\.recommended/, 'warning message shown');

  // A per-row warning count badge is present.
  assert.ok(byId('badge-import-warning-2'), 'warned row carries a count badge');

  // Alice (clean) is NOT flagged.
  assert.equal(byId('row-import-warning-1'), null, 'clean row is not flagged');
});

test('warned rows remain committable as-is on confirm', async () => {
  installRb();
  const st = makeState();

  await openDialogWithRows(st, [
    { name: 'Alice', email: 'a@x.com', age: 30 },
    { name: 'Bob', email: '', age: 40 },
  ]);
  q('.import-confirm').click();

  // Confirm commits both rows — the warning never blocks.
  const reviewConfirm = byId('button-import-review-confirm');
  assert.ok(reviewConfirm, 'Confirm import button present in warnings-only review');
  reviewConfirm.click();

  assert.equal(st.relation.items.length, 2, 'both ready rows committed, including the warned one');
  const names = st.relation.items.map((r) => r[1]).sort();
  assert.deepEqual(names, ['Alice', 'Bob']);
});

test('warned rows are flagged alongside rejected rows in the same review', async () => {
  installRb();
  const st = makeState();

  // Alice clean; Bob warned (blank email); Carol rejected (blank required name).
  await openDialogWithRows(st, [
    { name: 'Alice', email: 'a@x.com', age: 30 },
    { name: 'Bob', email: '', age: 40 },
    { name: '', email: 'c@x.com', age: 50 },
  ]);
  q('.import-confirm').click();

  // Carol is a rejection; Bob is a warning — both surfaced in the review.
  assert.ok(byId('row-import-failure-3'), 'rejected row (Carol) listed as a failure');
  assert.ok(byId('row-import-warning-2'), 'warned row (Bob) listed in the warnings section');
  assert.ok(byId('list-import-failures'), 'failure list present');
  assert.ok(byId('list-import-warnings'), 'warnings list present');
  assert.equal(st.relation.items.length, 0, 'nothing committed while reviewing');
});
