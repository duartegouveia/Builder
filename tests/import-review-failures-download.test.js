/**
 * jsdom test for the rejected-rows CSV download — the real (non-exported)
 * downloadImportFailures closure inside client/src/data/import.js.
 *
 * The import review screen lets users download a CSV of the rejected rows. That
 * file carries a "Failure type" column (between "Reason" and "Column") marking
 * each row as a whole-row problem (uniqueness / cross-field / match) or a
 * field-level problem (one bad cell). This test drives a mix of both kinds of
 * failures and asserts:
 *
 *   - the generated CSV header puts the "Failure type" column in the right
 *     position (right after Reason, right before Column);
 *   - each row's failure-type cell matches the on-screen badge — i.e. it
 *     reuses the same `byCol.size === 0` signal (via collectFailureMessages)
 *     that renderReview uses to pick the row-level vs. field-level badge.
 *
 * Same setup as import-review-level-breakdown.test.js: a blank-required row is a
 * field-level failure, and a row duplicating an existing composite candidate key
 * is a whole-row (row-level) failure, so both kinds appear in one review.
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

// downloadFile() (in export.js) builds a Blob, makes an object URL and clicks an
// <a download>. Capture the Blob's content so we can read the generated CSV
// instead of triggering a real download.
let capturedDownload = null;
globalThis.Blob = class {
  constructor(parts) {
    capturedDownload = (parts || []).join('');
  }
};
globalThis.URL = { createObjectURL: () => 'blob:test', revokeObjectURL: () => {} };
window.Blob = globalThis.Blob;
window.URL = globalThis.URL;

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
 * composite candidate key on (name, age) makes a duplicate row fail at the
 * WHOLE-ROW level, while a blank-required name fails at the FIELD level.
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

/** Split a single (possibly quoted) CSV line on the `;` delimiter exportToCSV uses. */
function splitCsvLine(line) {
  const cells = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; }
        else inQuotes = false;
      } else cur += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ';') {
      cells.push(cur);
      cur = '';
    } else cur += ch;
  }
  cells.push(cur);
  return cells;
}

test('the downloaded CSV header carries "Failure type" between Reason and Column', async () => {
  installRb();
  const st = makeState();

  await openDialogWithRows(st, [
    { name: '', age: 21 },     // field-level (required) failure
    { name: 'Alice', age: 30 }, // whole-row (duplicate candidate key) failure
  ]);
  document.body.querySelector('.import-confirm').click();

  capturedDownload = null;
  byId('button-import-results-download').click();
  assert.ok(capturedDownload, 'a CSV was generated for download');

  const lines = capturedDownload.replace(/^\uFEFF/, '').split('\n');
  const headerCols = splitCsvLine(lines[0]);
  const reasonIdx = headerCols.indexOf('relation.import.failures_csv_reason');
  const levelIdx = headerCols.indexOf('relation.import.failures_csv_level');
  const columnIdx = headerCols.indexOf('relation.import.failures_csv_column');

  assert.ok(levelIdx >= 0, 'the Failure type column is present in the header');
  assert.equal(levelIdx, reasonIdx + 1, 'Failure type comes right after Reason');
  assert.equal(columnIdx, levelIdx + 1, 'Failure type comes right before Column');
});

test('each CSV row\'s failure-type cell matches its on-screen badge', async () => {
  installRb();
  const st = makeState();

  await openDialogWithRows(st, [
    { name: '', age: 21 },     // field-level failure → field-level badge
    { name: 'Alice', age: 30 }, // whole-row failure → row-level badge
  ]);
  document.body.querySelector('.import-confirm').click();

  // On-screen badges (with the identity `t` stub their text IS the i18n key).
  const fieldBadge = byId('badge-import-fieldlevel-1');
  const rowBadge = byId('badge-import-rowlevel-2');
  assert.ok(fieldBadge, 'row 1 shows the field-level badge on screen');
  assert.ok(rowBadge, 'row 2 shows the row-level badge on screen');

  capturedDownload = null;
  byId('button-import-results-download').click();
  assert.ok(capturedDownload, 'a CSV was generated for download');

  const lines = capturedDownload.replace(/^\uFEFF/, '').split('\n');
  const headerCols = splitCsvLine(lines[0]);
  const rowNumIdx = headerCols.indexOf('relation.import.failures_csv_row');
  const levelIdx = headerCols.indexOf('relation.import.failures_csv_level');

  // Index every data row by its source row number (first cell).
  const cellByRow = new Map();
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    const cells = splitCsvLine(lines[i]);
    cellByRow.set(cells[rowNumIdx], cells[levelIdx]);
  }

  // The CSV failure-type cell must equal the on-screen badge text for each row.
  assert.equal(cellByRow.get('1'), fieldBadge.textContent,
    'row 1 CSV failure-type matches the field-level badge');
  assert.equal(cellByRow.get('2'), rowBadge.textContent,
    'row 2 CSV failure-type matches the row-level badge');

  // Sanity: the two failure types are the distinct field/row labels.
  assert.equal(cellByRow.get('1'), 'relation.import.field_level_badge');
  assert.equal(cellByRow.get('2'), 'relation.import.row_level_badge');
});
