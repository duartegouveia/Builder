/**
 * jsdom render tests for the import review's row-level vs. field-level breakdown
 * — the real (non-exported) showImportReview / renderReview closures inside
 * client/src/data/import.js.
 *
 * In a long list of rejected rows, users need to tell at a glance which failures
 * are "fix one field" (field-level: a specific bad cell) vs. "whole-row"
 * (row-level: uniqueness / candidate-key / match failures that no single column
 * is to blame for). The review therefore:
 *
 *   - shows a summary breakdown line (`text-import-results-breakdown`) carrying
 *     the count of row-level failures and the count of field-level failures;
 *   - tags every whole-row failure with a row-level badge
 *     (`badge-import-rowlevel-*`) and every field-level failure with a
 *     field-level badge (`badge-import-fieldlevel-*`), so the two are visually
 *     distinguishable in the list.
 *
 * Because the review builds its markup with `innerHTML`, only a real DOM (jsdom)
 * can exercise it — same approach as import-review-field-flagging-dom.test.js.
 * A blank-required row gives a field-level failure; a row that duplicates an
 * existing composite candidate key gives a row-level failure with no offending
 * column, so both kinds are present in one review.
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
 * A regular relation: id (auto), name (required string), age (number). A
 * composite candidate key on (name, age) makes a row that duplicates an
 * existing record fail at the WHOLE-ROW level (no single column to blame),
 * while a blank-required name fails at the FIELD level.
 */
function makeState() {
  const relation = {
    name: 'People',
    columns: { id: 'id', name: 'string', age: 'number' },
    items: [[1, 'Alice', 30]],
    log: [],
    rel_options: { unique_candidate_keys: [['name', 'age']] },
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

test('the review summary splits row-level from field-level rejected rows', async () => {
  installRb();
  const st = makeState();

  // Row 1: blank name → field-level (required) failure.
  // Row 2: duplicates the existing (Alice, 30) candidate key → whole-row failure.
  await openDialogWithRows(st, [
    { name: '', age: 21 },
    { name: 'Alice', age: 30 },
  ]);

  document.body.querySelector('.import-confirm').click();

  const breakdown = byId('text-import-results-breakdown');
  assert.ok(breakdown, 'the breakdown line is shown');
  // tf() stub serializes its params, so the rendered text carries the counts.
  assert.match(breakdown.textContent, /"rowLevel":1/, 'one row-level failure counted');
  assert.match(breakdown.textContent, /"fieldLevel":1/, 'one field-level failure counted');

  // Nothing is committed while reviewing.
  assert.equal(st.relation.items.length, 1, 'only the pre-existing row remains');
});

test('each rejected row carries a badge marking its failure level', async () => {
  installRb();
  const st = makeState();

  await openDialogWithRows(st, [
    { name: '', age: 21 },
    { name: 'Alice', age: 30 },
  ]);

  document.body.querySelector('.import-confirm').click();

  // Row 1 (blank name) is a field-level failure: field badge, no row badge,
  // and the row is NOT marked as a whole-row error.
  assert.ok(byId('badge-import-fieldlevel-1'), 'field-level row carries the field badge');
  assert.equal(byId('badge-import-rowlevel-1'), null, 'field-level row has no row badge');
  const fieldRow = byId('row-import-failure-1');
  assert.ok(fieldRow, 'field-level row is listed');
  assert.ok(
    !fieldRow.classList.contains('row-level-validation-error'),
    'field-level row is not flagged as whole-row',
  );

  // Row 2 (duplicate candidate key) is a whole-row failure: row badge, no field
  // badge, and the row IS marked as a whole-row error.
  assert.ok(byId('badge-import-rowlevel-2'), 'row-level row carries the row badge');
  assert.equal(byId('badge-import-fieldlevel-2'), null, 'row-level row has no field badge');
  const rowLevelRow = byId('row-import-failure-2');
  assert.ok(rowLevelRow, 'row-level row is listed');
  assert.ok(
    rowLevelRow.classList.contains('row-level-validation-error'),
    'row-level row is flagged as whole-row',
  );
});
