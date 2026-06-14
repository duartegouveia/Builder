/**
 * End-to-end test for "take the user straight to the first flagged cell in a
 * rejected import row" — client/src/data/import.js `showImportReview` ->
 * `renderReview`, which (for every render, including after "Re-validate") calls
 * the shared `scrollFirstErrorIntoView` helper so the first still-invalid input
 * is scrolled into view and focused.
 *
 * The sibling import-review-retry-confirm harness stubs `scrollFirstErrorIntoView`
 * out, so it never proves the jump actually happens. Here we wire the REAL helper
 * (from client/src/ui/row-operations.js) into `window._rb` and assert that
 * `document.activeElement` lands on the first flagged `.import-retry-input-error`
 * input — on the initial review render AND again after a re-validate pass moves
 * the offending field to a different column.
 *
 * Both the regular and the join (virtual) import flows share this exact
 * `renderReview` body, so covering the regular flow exercises the shared
 * scroll/focus path for both.
 *
 * `requestAnimationFrame` is intentionally left undefined so the helper runs its
 * focus/scroll step synchronously (deterministic assertions) — mirroring
 * tests/row-operations-scroll-error.test.js.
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
// Run scrollFirstErrorIntoView's focus/scroll synchronously.
globalThis.requestAnimationFrame = undefined;
if ('requestAnimationFrame' in dom.window) {
  try { dom.window.requestAnimationFrame = undefined; } catch (_) {}
}

const t = (k) => k;
const tf = (k, p) => (p ? `${k} ${JSON.stringify(p)}` : k);
globalThis.t = t;
globalThis.tf = tf;
window.t = t;
window.tf = tf;

// Load the module under test and the REAL scroll/focus helper.
const { showImportDialog } = await import('../client/src/data/import.js');
const { scrollFirstErrorIntoView } = await import('../client/src/ui/row-operations.js');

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

/** Wire the import flow's relation-builder deps, using the REAL scroll helper. */
function installRb() {
  window._rb = {
    isVirtualRelation: () => false,
    resolveColumnKind: (k) => (typeof k === 'string' ? k : 'string'),
    convertValue,
    showToast: () => {},
    renderTable: () => {},
    logOperation: () => {},
    buildRowRecord: () => ({}),
    scrollFirstErrorIntoView,
  };
}

/** A regular relation: id (auto), name (required string), age (number). */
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

const byId = (id) => document.body.querySelector(`[data-testid="${id}"]`);

test('entering the review focuses the first flagged input', async () => {
  installRb();
  const st = makeState();

  // Alice imports cleanly; Bob fails to convert `age`, so his age input is the
  // first (and only) flagged cell.
  await openDialogWithRows(st, [
    { name: 'Alice', age: 30 },
    { name: 'Bob', age: 'bad' },
  ]);

  document.body.querySelector('.import-confirm').click();

  const ageInput = byId('input-retry-2-1');
  assert.ok(ageInput, "Bob's age input is present in the review");
  assert.ok(
    ageInput.classList.contains('import-retry-input-error'),
    "Bob's age input is flagged invalid",
  );
  assert.equal(
    document.activeElement,
    ageInput,
    'focus jumped straight to the first flagged input on entering the review',
  );
});

test('re-validate re-focuses the input that is now the first flagged cell', async () => {
  installRb();
  const st = makeState();

  await openDialogWithRows(st, [
    { name: 'Alice', age: 30 },
    { name: 'Bob', age: 'bad' },
  ]);

  document.body.querySelector('.import-confirm').click();

  // Fix the age (so it converts) but blank the required name: after re-validate
  // the offending cell moves from `age` to `name`, and focus must follow it.
  byId('input-retry-2-1').value = '40';
  byId('input-retry-2-0').value = '';

  byId('button-import-revalidate').click();

  const nameInput = byId('input-retry-2-0');
  assert.ok(nameInput, "Bob's name input is still present after re-validate");
  assert.ok(
    nameInput.classList.contains('import-retry-input-error'),
    "Bob's name input is now the flagged cell",
  );
  assert.equal(
    document.activeElement,
    nameInput,
    'focus followed the offending cell to the name input after re-validate',
  );
});
