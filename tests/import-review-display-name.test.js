/**
 * Tests that the import failure report shows each column's user-facing display
 * name (the i18n-aware name shown in the table header), not the raw internal
 * key — covering client/src/data/import.js columnDisplayName() plus the rendered
 * review field label.
 *
 *   - columnDisplayName() resolves a column that has an i18n display name to that
 *     name, and falls back to the raw key for a column without one (and for an
 *     unknown column);
 *   - the rendered review (renderReview) shows the friendly display name in each
 *     failing field's label.
 *
 * The pure helper feeds both the on-screen per-field label and the downloaded
 * CSV "Column" cell, so unit-testing it locks the CSV cell value too; the jsdom
 * harness additionally locks the rendered label. Mirrors the setup used by
 * import-review-field-flagging-dom.test.js.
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
window.currentLang = 'en';

const { showImportDialog, columnDisplayName } = await import('../client/src/data/import.js');

/* ============================ the pure helper ========================== */

/**
 * A relation whose `name` column carries an i18n display name and whose `email`
 * column is a plain string (no display name), so both branches are exercised.
 */
function makeHelperState() {
  return {
    relation: {
      name: 'People',
      columns: { id: 'id', name: 'string', email: 'string' },
      items: [],
      log: [],
    },
    columnNames: ['id', 'name', 'email'],
    columnTypes: ['id', 'string', 'string'],
    columnAtts: [
      null,
      { attribute_kind: ['string'], name: { en: 'Full Name', pt: 'Nome Completo' } },
      { attribute_kind: ['string'] },
    ],
  };
}

test('columnDisplayName resolves a column with an i18n display name', () => {
  const st = makeHelperState();
  assert.equal(columnDisplayName(st, 'name'), 'Full Name');
});

test('columnDisplayName falls back to the raw key when the column has no display name', () => {
  const st = makeHelperState();
  assert.equal(columnDisplayName(st, 'email'), 'email');
});

test('columnDisplayName falls back to the raw key for an unknown column', () => {
  const st = makeHelperState();
  assert.equal(columnDisplayName(st, 'nope'), 'nope');
});

test('columnDisplayName returns an empty string for an empty column name', () => {
  const st = makeHelperState();
  assert.equal(columnDisplayName(st, ''), '');
});

/* ========================= the rendered review ========================= */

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

/** People relation: the required `name` column carries an i18n display name. */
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
      { attribute_kind: ['string'], name: { en: 'Full Name', pt: 'Nome Completo' }, validations: [{ type: 'required' }] },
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

test('the review labels each failing field with its friendly display name', async () => {
  installRb();
  const st = makeState();

  // One row whose required `name` cell is blank, so the field is flagged and its
  // label is rendered in the review.
  await openDialogWithRows(st, [{ name: '', age: 30 }]);
  q('.import-confirm').click();

  const labels = [...document.body.querySelectorAll('.import-retry-field-label')]
    .map((el) => el.textContent.trim());

  // The friendly display name shows, not the raw `name` key.
  assert.ok(labels.includes('Full Name'), 'friendly display name is shown as the field label');
  assert.ok(!labels.includes('name'), 'raw column key is not used as the label');
});
