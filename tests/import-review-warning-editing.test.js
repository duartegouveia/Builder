/**
 * Tests for EDITING + RE-VALIDATING warning-bearing rows inline in the pre-commit
 * import review — client/src/data/import.js `showImportReview`
 * (warnedRowsHtml / captureEdits / revalidateWarned / doRevalidate).
 *
 * Task #402 flagged warned-but-valid rows read-only in the review. This suite
 * locks down the follow-up: warned rows now expose editable inputs for their
 * flagged field(s) (reusing the rejected-row retry machinery), Re-validate clears
 * warnings the edit resolved (and can surface new ones), and editing a warned
 * value never makes the row un-committable — warnings still never block.
 *
 * Like import-review-warning-flagging.test.js this drives the REAL dialog UI
 * through jsdom because the review markup is built with `innerHTML` in closures.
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
 * id (auto), name (required string), email (recommended string, max length 12 →
 * an over-long value is a hard ERROR), age (number). A blank email is
 * suspicious-but-allowed → WARNING; a too-long email is a hard ERROR so we can
 * prove an edit that would error keeps the row committable.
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
      { attribute_kind: ['string'], recomended: true, validations: [{ type: 'length', max: 12 }] },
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

/** Find the editable input for `srcIdx` inside the warned row with `index`. */
function warnedInput(index, srcIdx) {
  const row = byId(`row-import-warning-${index}`);
  if (!row) return null;
  return row.querySelector(`.import-retry-input[data-field-idx="${srcIdx}"]`);
}

test('warned row exposes an editable input for its flagged field', async () => {
  installRb();
  const st = makeState();

  await openDialogWithRows(st, [
    { name: 'Alice', email: 'a@x.com', age: 30 },
    { name: 'Bob', email: '', age: 40 }, // blank recommended email → warning
  ]);
  q('.import-confirm').click();

  // Bob is flagged in the warnings section AND now carries an editable input for
  // the offending `email` field (srcIdx 1: name=0, email=1, age=2).
  assert.ok(byId('row-import-warning-2'), 'warned row present');
  const input = warnedInput(2, 1);
  assert.ok(input, 'warned row exposes an editable input for the flagged email field');

  // A Re-validate button is offered even though there are no rejected rows.
  assert.ok(byId('button-import-revalidate'), 'Re-validate offered in warnings-only review');
});

test('re-validating a fixed warned value clears the warning', async () => {
  installRb();
  const st = makeState();

  await openDialogWithRows(st, [
    { name: 'Alice', email: 'a@x.com', age: 30 },
    { name: 'Bob', email: '', age: 40 },
  ]);
  q('.import-confirm').click();

  // Fill Bob's recommended email, then Re-validate (no commit yet).
  warnedInput(2, 1).value = 'bob@x.com';
  byId('button-import-revalidate').click();

  // The warning resolved → Bob is no longer flagged, and nothing was committed.
  assert.equal(byId('row-import-warning-2'), null, 'warning cleared after fix');
  assert.equal(st.relation.items.length, 0, 'nothing committed on re-validate');

  // Confirming now commits both rows with Bob's corrected email.
  byId('button-import-review-confirm').click();
  assert.equal(st.relation.items.length, 2, 'both rows committed');
  const bob = st.relation.items.find((r) => r[1] === 'Bob');
  assert.ok(bob, 'Bob committed');
  assert.equal(bob[2], 'bob@x.com', 'Bob committed with the corrected email');
});

test('an edit typed without Re-validate still applies on Confirm', async () => {
  installRb();
  const st = makeState();

  await openDialogWithRows(st, [
    { name: 'Bob', email: '', age: 40 },
  ]);
  q('.import-confirm').click();

  // Type a fix but go straight to Confirm without clicking Re-validate.
  warnedInput(1, 1).value = 'bob@x.com';
  byId('button-import-review-confirm').click();

  assert.equal(st.relation.items.length, 1, 'row committed');
  assert.equal(st.relation.items[0][2], 'bob@x.com', 'last-minute edit applied on confirm');
});

/** Find an editable input for `srcIdx` anywhere in the warned row (incl. the
 *  "other fields" block), not just the flagged-field list. */
function warnedOtherInput(index, srcIdx) {
  const row = byId(`row-import-warning-${index}`);
  if (!row) return null;
  const other = row.querySelector('.import-warned-other-fields');
  if (!other) return null;
  return other.querySelector(`.import-retry-input[data-field-idx="${srcIdx}"]`);
}

test('warned row exposes editable inputs for its non-flagged columns too', async () => {
  installRb();
  const st = makeState();

  await openDialogWithRows(st, [
    { name: 'Bob', email: '', age: 40 }, // blank email → warning on email only
  ]);
  q('.import-confirm').click();

  // The flagged email field has its editor in the warnings list. The other
  // columns (name=0, age=2) are exposed in the "other fields" block.
  assert.ok(warnedInput(1, 1), 'flagged email editor present');
  assert.ok(warnedOtherInput(1, 0), 'non-flagged name editor present');
  assert.ok(warnedOtherInput(1, 2), 'non-flagged age editor present');
  // The flagged field is NOT duplicated into the other-fields block.
  assert.equal(warnedOtherInput(1, 1), null, 'flagged field not duplicated in other-fields block');
});

test('editing a non-flagged column of a warned row is captured and committed', async () => {
  installRb();
  const st = makeState();

  await openDialogWithRows(st, [
    { name: 'Bob', email: '', age: 40 },
  ]);
  q('.import-confirm').click();

  // Fix the warned email AND correct a typo in the non-flagged name column.
  warnedInput(1, 1).value = 'bob@x.com';
  warnedOtherInput(1, 0).value = 'Bobby';
  byId('button-import-revalidate').click();

  // Warning cleared by the email fix; the name edit survives the re-render.
  assert.equal(byId('row-import-warning-1'), null, 'warning cleared after fix');

  byId('button-import-review-confirm').click();
  assert.equal(st.relation.items.length, 1, 'row committed');
  assert.equal(st.relation.items[0][1], 'Bobby', 'non-flagged name edit committed');
  assert.equal(st.relation.items[0][2], 'bob@x.com', 'flagged email edit committed');
});

test('editing only a non-flagged column (no Re-validate) still applies on Confirm', async () => {
  installRb();
  const st = makeState();

  await openDialogWithRows(st, [
    { name: 'Bob', email: '', age: 40 },
  ]);
  q('.import-confirm').click();

  // Touch only the non-flagged age column, then Confirm directly.
  warnedOtherInput(1, 2).value = '41';
  byId('button-import-review-confirm').click();

  assert.equal(st.relation.items.length, 1, 'row committed');
  assert.equal(st.relation.items[0][3], 41, 'non-flagged age edit applied on confirm');
});

test('editing a warned value into an error keeps the row committable (warnings never block)', async () => {
  installRb();
  const st = makeState();

  await openDialogWithRows(st, [
    { name: 'Bob', email: '', age: 40 },
  ]);
  q('.import-confirm').click();

  // Type an over-long email (> 12 chars) → a hard length ERROR on re-validate.
  warnedInput(1, 1).value = 'this-is-a-very-long-email@example.com';
  byId('button-import-revalidate').click();

  // The row is NOT moved to the rejected list and stays in the warnings section
  // with the error surfaced inline — it remains committable.
  assert.equal(byId('row-import-failure-1'), null, 'warned row never becomes a rejected failure');
  assert.ok(byId('row-import-warning-1'), 'warned row stays flagged in the warnings section');
  assert.ok(byId('button-import-review-confirm'), 'Confirm import still available');

  // Confirm commits the row using its last-good payload (the original blank email),
  // proving the warning never blocked the commit.
  byId('button-import-review-confirm').click();
  assert.equal(st.relation.items.length, 1, 'warned row still committed despite the bad edit');
});
