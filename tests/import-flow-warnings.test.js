/**
 * Tests for warning aggregation in the INTERACTIVE import dialog flow —
 * the `buildRegularFlow()` / `buildJoinFlow()` closures inside
 * client/src/data/import.js, driven through `showImportDialog` →
 * `runImportFlow` → `finalizeImport`/`commitImport`.
 *
 * The pure aggregators (importRowsIntoRelation / importRowsIntoJoin) are
 * covered by tests/import-validation.test.js. The dialog flow is a PARALLEL
 * implementation that the real UI actually uses: each flow defines its own
 * `prepareRow` + `commit` + `reportSummary`, and these can drift from the pure
 * path. This harness locks down the flow path's warning counting and
 * sampleWarnings reporting so the two stay in step.
 *
 * A warning-bearing row (a `recomended` column left empty) is suspicious but
 * NEVER blocked. It DOES route through the pre-commit review (so the user can
 * see the flagged rows) and is committed only when the review's Confirm button
 * is pressed. We confirm the warned row is committed AND that the warned-count +
 * warning-message summary toasts are emitted, for both the regular and join
 * flows. (The inline flagging in that review is covered by
 * import-review-warning-flagging.test.js; here we lock down the commit path's
 * warning counting and sampleWarnings reporting.)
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

// tf() echoes its params so we can assert on the interpolated counts.
const t = (k) => k;
const tf = (k, p) => (p ? `${k} ${JSON.stringify(p)}` : k);
globalThis.t = t;
globalThis.tf = tf;
window.t = t;
window.tf = tf;

const { showImportDialog } = await import('../client/src/data/import.js');

/** Identity convert: pass raw cell strings through unchanged. */
function convertValue(v) {
  return v == null ? '' : v;
}

const q = (sel) => document.body.querySelector(sel);

/**
 * Drains the macrotask queue until `predicate()` is truthy (or `turns` turns
 * elapse). `processFile` reads the upload via `await file.text()` and then
 * renders the preview/mapping asynchronously, so the dialog settles over
 * several macrotask turns. A fixed number of `setTimeout(0)` flushes can race
 * that settle under parallel-suite load (see the jsdom async-settling gotcha),
 * which is exactly how the warned-path checks here went intermittently red.
 * Polling for the expected DOM makes the wait deterministic instead.
 */
async function flushUntil(predicate, turns = 50) {
  for (let i = 0; i < turns; i++) {
    if (predicate()) return true;
    await new Promise((r) => setTimeout(r, 0));
  }
  return !!predicate();
}

/**
 * Opens the dialog, uploads `rows` as JSON, and lets parsing + auto-mapping
 * settle. (JSON, not CSV — the CSV branch of processFile double-wraps
 * parseCSV's already-array result; the flow under test is format-agnostic.)
 */
async function openDialogWithRows(st, rows) {
  document.body.innerHTML = '';
  showImportDialog(st);
  const json = JSON.stringify(rows);
  const fileInput = document.body.querySelector('.import-file-input');
  const file = { name: 'data.json', size: json.length, text: async () => json };
  Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
  fileInput.dispatchEvent(new window.Event('change'));
  // Wait until the upload has settled and the confirm button is rendered,
  // rather than guessing a fixed number of macrotask turns.
  await flushUntil(() => document.body.querySelector('.import-confirm'));
}

/* ============================ regular flow ============================ */

/** A regular relation: id (auto), name (string), note (recomended → warning). */
function makeRegularState() {
  const relation = {
    name: 'People',
    columns: { id: 'id', name: 'string', note: 'string' },
    items: [],
    log: [],
  };
  return {
    relation,
    columnNames: ['id', 'name', 'note'],
    columnTypes: ['id', 'string', 'string'],
    columnAtts: [
      null,
      { attribute_kind: ['string'] },
      { attribute_kind: ['string'], recomended: true },
    ],
  };
}

/** Recording relation-builder deps for a regular (non-virtual) relation. */
function installRegularRb() {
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

test('regular flow: warned-but-accepted row commits and is reported with a count and sample', async () => {
  const calls = installRegularRb();
  const st = makeRegularState();

  // Alice has a note (clean); Bob's recomended note is empty (warning, allowed).
  await openDialogWithRows(st, [
    { name: 'Alice', note: 'has note' },
    { name: 'Bob', note: '' },
  ]);

  const confirmBtn = q('.import-confirm');
  assert.ok(confirmBtn, 'confirm button present after upload');
  confirmBtn.click();

  // Warnings never block, but they DO route through the pre-commit review so the
  // user can see the flagged rows. Nothing is committed until that review is
  // confirmed; clicking its Confirm button then commits the whole batch.
  const reviewConfirm = q('.import-confirm-btn');
  assert.ok(reviewConfirm, 'review Confirm button present (warnings stop at the review)');
  assert.equal(st.relation.items.length, 0, 'nothing committed until the review is confirmed');
  reviewConfirm.click();

  // Both rows committed, warning row included.
  assert.equal(st.relation.items.length, 2, 'both rows committed, warning row included');
  const names = st.relation.items.map((r) => r[1]).sort();
  assert.deepEqual(names, ['Alice', 'Bob']);

  // reportSummary emitted the import summary with exactly one warned row.
  const summary = calls.toasts.find((tt) => tt.msg.startsWith('relation.import.summary '));
  assert.ok(summary, 'import summary toast emitted');

  const warnedToast = calls.toasts.find((tt) => tt.msg.startsWith('relation.import.summary_warned'));
  assert.ok(warnedToast, 'warned-count toast emitted');
  assert.equal(warnedToast.type, 'warning');
  assert.match(warnedToast.msg, /"warned":1/);

  // The sampleWarnings toast carries the actual warning message(s).
  const sampleToast = calls.toasts.find(
    (tt) => tt.type === 'warning' && !tt.msg.startsWith('relation.import.'),
  );
  assert.ok(sampleToast, 'sample warning message toast emitted');
  assert.ok(sampleToast.msg.length > 0, 'sample warning toast is non-empty');

  // The committed batch is logged once.
  assert.equal(calls.logs.length, 1);
  assert.equal(calls.logs[0].count, 2);
});

/* ============================== join flow ============================= */

/**
 * A virtual (join) relation: name (string), note (recomended → warning). Both
 * columns are editable so the import can route them; no id column. The minimal
 * `_virtual` shape (colProv + a single segment) is enough for the mapping +
 * computeJoinFields to treat both columns as writable join fields.
 */
function makeJoinState() {
  const relation = {
    name: 'CustomerOrders',
    columns: { name: 'string', note: 'string' },
    items: [],
    log: [],
    _virtual: {
      segments: [{ id: 0, relationName: 'Src' }],
      colProv: [
        { editable: true, relationName: 'Src', segmentId: 0, sourceColIdx: 0, sourceColName: 'name' },
        { editable: true, relationName: 'Src', segmentId: 0, sourceColIdx: 1, sourceColName: 'note' },
      ],
    },
  };
  return {
    relation,
    columnNames: ['name', 'note'],
    columnTypes: ['string', 'string'],
    columnAtts: [
      { attribute_kind: ['string'] },
      { attribute_kind: ['string'], recomended: true },
    ],
  };
}

/**
 * Recording deps for a virtual relation. `createVirtualRecord` always succeeds
 * with no match, so every prepared row is routed (imported) and warnings are
 * the only severity in play.
 */
function installJoinRb(routed) {
  const calls = { toasts: [], renders: 0, logs: [] };
  window._rb = {
    isVirtualRelation: (rel) => !!(rel && rel._virtual),
    resolveColumnKind: (k) => (typeof k === 'string' ? k : 'string'),
    convertValue,
    createVirtualRecord: (relation, newRow) => {
      routed.push(newRow.slice());
      return { ok: true, created: [] };
    },
    showToast: (msg, type) => calls.toasts.push({ msg, type }),
    renderTable: () => { calls.renders++; },
    logOperation: (st, op) => { calls.logs.push(op); },
    scrollFirstErrorIntoView: () => {},
  };
  return calls;
}

test('join flow: warned-but-accepted row routes and is reported with a count and sample', async () => {
  const routed = [];
  const calls = installJoinRb(routed);
  const st = makeJoinState();

  // Alice has a note (clean); Bob's recomended note is empty (warning, allowed).
  await openDialogWithRows(st, [
    { name: 'Alice', note: 'has note' },
    { name: 'Bob', note: '' },
  ]);

  const confirmBtn = q('.import-confirm');
  assert.ok(confirmBtn, 'confirm button present after upload');
  confirmBtn.click();

  // Warnings never block, but they DO route through the pre-commit review.
  // Nothing is routed until that review is confirmed.
  const reviewConfirm = q('.import-confirm-btn');
  assert.ok(reviewConfirm, 'review Confirm button present (warnings stop at the review)');
  assert.equal(routed.length, 0, 'nothing routed until the review is confirmed');
  reviewConfirm.click();

  // Both rows routed through createVirtualRecord.
  assert.equal(routed.length, 2, 'both rows routed, warning row included');

  // The join success toast reports both imported rows.
  const importedToast = calls.toasts.find((tt) => tt.msg.startsWith('relation.import.join_imported '));
  assert.ok(importedToast, 'join imported toast emitted');
  assert.match(importedToast.msg, /"count":2/);

  // The flow's reportSummary counts exactly one warned row.
  const warnedToast = calls.toasts.find((tt) => tt.msg.startsWith('relation.import.summary_warned'));
  assert.ok(warnedToast, 'warned-count toast emitted');
  assert.equal(warnedToast.type, 'warning');
  assert.match(warnedToast.msg, /"warned":1/);

  // The sampleWarnings toast carries the actual warning message(s).
  const sampleToast = calls.toasts.find(
    (tt) => tt.type === 'warning' && !tt.msg.startsWith('relation.import.'),
  );
  assert.ok(sampleToast, 'sample warning message toast emitted');
  assert.ok(sampleToast.msg.length > 0, 'sample warning toast is non-empty');

  // The committed batch is logged once as a virtual import.
  assert.equal(calls.logs.length, 1);
  assert.equal(calls.logs[0].count, 2);
  assert.equal(calls.logs[0].virtual, true);
});
