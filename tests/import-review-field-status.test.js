/**
 * Tests for the PER-FIELD re-validate feedback in the pre-commit import review —
 * client/src/data/import.js `showImportReview` (fieldStatuses / fieldStatusBadge
 * wired through doRevalidate, warnedRowsHtml and the rejected-row renderer).
 *
 * Task #604: after a user fixes a flagged value and clicks Re-validate, each
 * previously-flagged field should show an inline cue — a green check (resolved),
 * an amber mark (still-warned), or a red mark (errored) — keyed to the individual
 * field, for BOTH warned rows and rejected (retry) rows.
 *
 * Drives the REAL dialog UI through jsdom because the review markup is built with
 * `innerHTML` in closures.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!DOCTYPE html><body></body>');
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
  const calls = { toasts: [] };
  window._rb = {
    isVirtualRelation: () => false,
    resolveColumnKind: (k) => (typeof k === 'string' ? k : 'string'),
    convertValue,
    showToast: (msg, type) => calls.toasts.push({ msg, type }),
    renderTable: () => {},
    logOperation: () => {},
    buildRowRecord: () => ({}),
    scrollFirstErrorIntoView: () => {},
  };
  return calls;
}

/**
 * id (auto), name (required string), email (recommended string → blank is a
 * WARNING, over-12-chars is a hard ERROR), age (number, required → non-numeric
 * is a hard ERROR so we can build rejected rows with two bad fields).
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
      { attribute_kind: ['number'], validations: [{ type: 'required' }] },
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
const statusOf = (index, srcIdx) => {
  const el = byId(`status-import-field-${index}-${srcIdx}`);
  return el ? el.getAttribute('data-status') : null;
};
function warnedInput(index, srcIdx) {
  const row = byId(`row-import-warning-${index}`);
  return row ? row.querySelector(`.import-retry-input[data-field-idx="${srcIdx}"]`) : null;
}
function retryInput(index, srcIdx) {
  const row = byId(`row-import-failure-${index}`);
  return row ? row.querySelector(`.import-retry-input[data-field-idx="${srcIdx}"]`) : null;
}

test('no per-field status cues appear before the first Re-validate', async () => {
  installRb();
  const st = makeState();
  await openDialogWithRows(st, [{ name: 'Bob', email: '', age: 40 }]);
  q('.import-confirm').click();

  assert.ok(byId('row-import-warning-1'), 'warned row present');
  assert.equal(byId('status-import-field-1-1'), null, 'no status cue until Re-validate runs');
});

test('warned row: fixing one of two flagged fields shows resolved + still-warned cues', async () => {
  installRb();
  const st = makeState();
  // Two recommended/warned-ish fields on one row: blank email is a warning. We
  // also leave a SECOND warning by importing a second blank-email row so the
  // first row keeps a flagged sibling. Simpler: one row with a blank email
  // (warning) — fix it and confirm the cue is resolved while another row stays.
  await openDialogWithRows(st, [
    { name: 'Bob', email: '', age: 40 },   // row 1: blank email warning
    { name: 'Cara', email: '', age: 50 },  // row 2: blank email warning
  ]);
  q('.import-confirm').click();

  // Fix only Bob's email, then Re-validate.
  warnedInput(1, 1).value = 'bob@x.com';
  byId('button-import-revalidate').click();

  // Bob's warning resolved → Bob's row vanishes from the warnings list; Cara is
  // still flagged with an amber still-warned cue on her email field.
  assert.equal(byId('row-import-warning-1'), null, 'fully-resolved warned row is removed');
  assert.ok(byId('row-import-warning-2'), 'still-warned row stays');
  assert.equal(statusOf(2, 1), 'warned', 'still-warned field shows the amber cue');
});

test('warned row: an edit that introduces a hard error shows the errored cue inline', async () => {
  installRb();
  const st = makeState();
  await openDialogWithRows(st, [{ name: 'Bob', email: '', age: 40 }]);
  q('.import-confirm').click();

  // Type an over-long email (> 12 chars) → a hard length ERROR on re-validate.
  warnedInput(1, 1).value = 'this-is-a-very-long-email@example.com';
  byId('button-import-revalidate').click();

  assert.ok(byId('row-import-warning-1'), 'row stays in the warnings section (warnings never block)');
  assert.equal(statusOf(1, 1), 'errored', 'the edited field shows the red errored cue');
});

test('rejected row: fixing one field shows resolved on it and errored on the remaining bad field', async () => {
  installRb();
  const st = makeState();
  // One row with TWO hard VALIDATION problems (so both fields are flagged at
  // once): missing name (required) and an over-12-char email (length). Age is a
  // valid number so conversion passes and validation surfaces both errors.
  await openDialogWithRows(st, [
    { name: '', email: 'this-is-a-very-long-email@example.com', age: 30 },
  ]);
  q('.import-confirm').click();

  // It lands in the rejected list. Source columns map name=0, email=1, age=2.
  assert.ok(byId('row-import-failure-1'), 'rejected row present');
  assert.ok(retryInput(1, 0), 'name input present');
  assert.ok(retryInput(1, 1), 'email input present');

  // Fix only the name; leave the email broken, then Re-validate.
  retryInput(1, 0).value = 'Alice';
  byId('button-import-revalidate').click();

  // Row is still rejected (email still bad). The name field now reads resolved,
  // the email field stays errored — per-field, not just per-row.
  assert.ok(byId('row-import-failure-1'), 'row still rejected for the bad email');
  assert.equal(statusOf(1, 0), 'resolved', 'fixed name field shows the green resolved cue');
  assert.equal(statusOf(1, 1), 'errored', 'still-bad email field shows the red errored cue');
});
