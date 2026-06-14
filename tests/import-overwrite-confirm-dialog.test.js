/**
 * jsdom tests for the import overwrite-warning WIRING inside
 * client/src/data/import.js `showImportDialog` (Task #295 follow-up).
 *
 * The pure dry-run that backs the warning (`previewVirtualUpdate`) is unit-tested
 * in virtual-relations-import-overwrite-preview.test.js. This harness instead
 * drives the REAL import dialog UI through a jsdom DOM — uploading a small JSON
 * file, letting the auto-mapping pick destination columns, configuring a
 * per-segment "Link and update fields" match, and clicking "Confirm" — to lock
 * down the closures that surface the warning:
 *   - buildJoinFlow().previewUpdates(prepared) de-dupes records touched by
 *     several import rows (merging per-column, last value wins);
 *   - finalizeImport opens the confirmation overlay (data-testid
 *     "import-overwrite-overlay") ONLY for update-mode imports that would
 *     actually change a record (not link-only, not no-op updates);
 *   - Cancel commits NOTHING (source relations untouched, dialog stays open)
 *     while Confirm commits the batch (the matched record is overwritten).
 *
 * Because these pieces live in closures and build their markup with innerHTML,
 * only a real DOM (not the fake-dom doubles) can exercise them.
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

// Load the modules under test only after the DOM globals exist.
const { showImportDialog } = await import('../client/src/data/import.js');
const {
  setVirtualRelationsDeps,
  buildVirtualRelationFromPipeline,
  createVirtualRecord,
  previewVirtualUpdate,
  isVirtualRelation,
} = await import('../client/src/core/virtual-relations.js');

/** Minimal resolveAttColumns: a column def is either a kind string or an att obj. */
function resolveAttColumns(cols) {
  const names = Object.keys(cols || {});
  const types = names.map((n) => {
    const def = cols[n];
    if (typeof def === 'string') return def;
    if (def && def.attribute_kind) return def.attribute_kind[0];
    return 'string';
  });
  const atts = names.map((n) => (cols[n] && typeof cols[n] === 'object' ? cols[n] : null));
  return { names, types, atts };
}

function makeBaseState(rel) {
  const r = resolveAttColumns(rel.columns);
  return { relation: rel, columnNames: r.names, columnTypes: r.types, columnAtts: r.atts };
}

/**
 * Builds a fresh Customer ⋈ Order virtual relation (Customer.name == Order.customer)
 * with its own source entities, so each test mutates an isolated world.
 */
function makeWorld() {
  const Customer = {
    pot: 'relation', name: 'Customer',
    columns: { id: 'id', name: 'string', city: 'string' },
    items: [[1, 'Alice', 'Lisbon'], [2, 'Bob', 'Porto']],
    log: [],
  };
  const Order = {
    pot: 'relation', name: 'Order',
    columns: { id: 'id', customer: 'string', total: 'number' },
    items: [[10, 'Alice', 100], [20, 'Bob', 200]],
    log: [],
  };
  const entities = { Customer, Order };
  setVirtualRelationsDeps({ getAllEntities: () => entities, resolveAttColumns });

  const pipeline = [{ type: 'join', joinType: 'inner', withRelation: 'Order', onColumns: [{ left: 1, right: 1 }] }];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Customer), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

/** convertValue stand-in mirroring the relation-builder contract. */
function convertValue(v, kind) {
  if (kind === 'number') {
    if (v === '' || v == null) return '';
    const n = Number(String(v).trim());
    if (isNaN(n)) throw new Error('bad number');
    return n;
  }
  return v == null ? '' : v;
}

/** Recording relation-builder deps the join import flow looks up via `window._rb`. */
function installRb() {
  const calls = { toasts: [], renders: 0, logs: [] };
  window._rb = {
    isVirtualRelation,
    createVirtualRecord,
    previewVirtualUpdate,
    convertValue,
    resolveColumnKind: (k) => (typeof k === 'string' ? k : 'string'),
    showToast: (msg, type) => calls.toasts.push({ msg, type }),
    renderTable: () => { calls.renders++; },
    logOperation: () => {},
    buildRowRecord: () => ({}),
    scrollFirstErrorIntoView: () => {},
  };
  return calls;
}

const q = (sel) => document.body.querySelector(sel);
const byId = (id) => document.body.querySelector(`[data-testid="${id}"]`);

/**
 * Opens the dialog on the given virtual relation, uploads `rows` as JSON, lets
 * the preview + auto-mapping settle, then configures the Customer segment's match
 * mode. `mode` is 'update' (link and update), 'link' (link only), or null (create
 * new). Returns once the Confirm button is ready to click.
 */
async function openJoinDialog(st, rows, mode) {
  document.body.innerHTML = '';
  showImportDialog(st);
  const json = JSON.stringify(rows);
  const fileInput = q('.import-file-input');
  const file = { name: 'data.json', size: json.length, text: async () => json };
  Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
  fileInput.dispatchEvent(new window.Event('change'));
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));

  if (mode) {
    // Match the Customer segment (id 0) by its `name` column (source idx 1).
    const matchSelect = byId('import-match-select-0');
    assert.ok(matchSelect, 'Customer segment match select rendered');
    matchSelect.value = '1';
    matchSelect.dispatchEvent(new window.Event('change'));
    const updateSelect = byId('import-match-update-select-0');
    assert.ok(updateSelect, 'link/update select rendered after picking a match column');
    updateSelect.value = mode === 'update' ? 'update' : 'link';
    updateSelect.dispatchEvent(new window.Event('change'));
  }
}

/* ===================================================================== *
 * previewUpdates de-dup / aggregation across rows hitting one record.
 * ===================================================================== */

test('previewUpdates: several rows hitting the same record collapse into one overwrite entry', async () => {
  installRb();
  const { rel, entities } = makeWorld();
  const st = makeBaseState(rel);

  // Two import rows both match Customer "Alice" but set different cities. The
  // de-dup must report ONE record, last value winning the per-column merge.
  await openJoinDialog(st, [
    { name: 'Alice', city: 'Coimbra' },
    { name: 'Alice', city: 'Braga' },
  ], 'update');

  q('.import-confirm').click();

  // The overwrite confirmation opens (real changes in update mode).
  const overlay = byId('import-overwrite-overlay');
  assert.ok(overlay, 'overwrite overlay opened for an update-mode import with changes');

  // De-dup: exactly one record entry despite two import rows hitting Alice.
  const records = overlay.querySelectorAll('.import-overwrite-record');
  assert.equal(records.length, 1, 'two rows on the same record collapse to one entry');
  assert.ok(byId('import-overwrite-record-1'), 'the single entry is Customer record #1 (Alice)');

  // Last value wins the per-column merge: city → Braga, reported once.
  const changes = overlay.querySelectorAll('.import-overwrite-change');
  assert.equal(changes.length, 1, 'the city column is reported once, not per row');
  assert.equal(overlay.querySelector('.import-overwrite-old').textContent, 'Lisbon');
  assert.equal(overlay.querySelector('.import-overwrite-new').textContent, 'Braga',
    'merged change keeps the last row value');

  // Summary reflects 1 record / 1 field.
  const summary = byId('text-import-overwrite-summary');
  assert.match(summary.textContent, /"records":1/);
  assert.match(summary.textContent, /"fields":1/);

  // Strictly a dry-run so far: nothing committed to the source relations.
  assert.deepEqual(entities.Customer.items.find((r) => r[0] === 1), [1, 'Alice', 'Lisbon'],
    'previewing never mutates the source record');
});

/* ===================================================================== *
 * finalizeImport gating: overlay only for real, update-mode changes.
 * ===================================================================== */

test('finalizeImport: link-only match never opens the overwrite overlay', async () => {
  const calls = installRb();
  const { rel, entities } = makeWorld();
  const st = makeBaseState(rel);

  // A real city change, but the segment is "link only" (update:false).
  await openJoinDialog(st, [{ name: 'Alice', city: 'Coimbra' }], 'link');
  q('.import-confirm').click();

  assert.equal(byId('import-overwrite-overlay'), null,
    'no overwrite overlay when the match is link-only');
  // Committed straight away; link-only does not overwrite the matched record.
  assert.deepEqual(entities.Customer.items.find((r) => r[0] === 1), [1, 'Alice', 'Lisbon'],
    'link-only leaves the matched record untouched');
  assert.equal(q('.import-dialog'), null, 'import dialog closed after a direct commit');
  assert.ok(calls.renders > 0, 'table re-rendered after the commit');
});

test('finalizeImport: an update-mode match with no value difference opens no overlay', async () => {
  installRb();
  const { rel, entities } = makeWorld();
  const st = makeBaseState(rel);

  // Update mode, but the imported city equals the stored value → no real change.
  await openJoinDialog(st, [{ name: 'Alice', city: 'Lisbon' }], 'update');
  q('.import-confirm').click();

  assert.equal(byId('import-overwrite-overlay'), null,
    'no overlay when an update-mode row would change nothing');
  assert.equal(q('.import-dialog'), null, 'import dialog closed (committed directly)');
  assert.deepEqual(entities.Customer.items.find((r) => r[0] === 1), [1, 'Alice', 'Lisbon'],
    'a no-op update leaves the record as it was');
});

/* ===================================================================== *
 * Cancel vs Confirm on the overwrite overlay.
 * ===================================================================== */

test('overwrite overlay: Cancel commits nothing and leaves the import dialog open', async () => {
  installRb();
  const { rel, entities } = makeWorld();
  const st = makeBaseState(rel);
  const customerBefore = entities.Customer.items.map((r) => r.slice());
  const orderBefore = entities.Order.items.map((r) => r.slice());

  await openJoinDialog(st, [{ name: 'Alice', city: 'Coimbra' }], 'update');
  q('.import-confirm').click();

  const overlay = byId('import-overwrite-overlay');
  assert.ok(overlay, 'overlay opened');

  byId('button-import-overwrite-cancel').click();

  assert.equal(byId('import-overwrite-overlay'), null, 'overlay dismissed on Cancel');
  assert.ok(q('.import-dialog'), 'underlying import dialog stays open after Cancel');
  // Absolutely nothing was written to either source relation.
  assert.deepEqual(entities.Customer.items, customerBefore, 'Customer untouched after Cancel');
  assert.deepEqual(entities.Order.items, orderBefore, 'Order untouched after Cancel');
});

test('overwrite overlay: Confirm writes the batch (the matched record is overwritten)', async () => {
  installRb();
  const { rel, entities } = makeWorld();
  const st = makeBaseState(rel);

  await openJoinDialog(st, [{ name: 'Alice', city: 'Coimbra' }], 'update');
  q('.import-confirm').click();

  assert.ok(byId('import-overwrite-overlay'), 'overlay opened before confirming');
  assert.deepEqual(entities.Customer.items.find((r) => r[0] === 1), [1, 'Alice', 'Lisbon'],
    'still untouched until the user confirms');

  byId('button-import-overwrite-confirm').click();

  assert.equal(byId('import-overwrite-overlay'), null, 'overlay closes on Confirm');
  assert.deepEqual(entities.Customer.items.find((r) => r[0] === 1), [1, 'Alice', 'Coimbra'],
    'the matched Customer record is overwritten with the imported city');
  assert.equal(q('.import-dialog'), null, 'import dialog closes after a successful commit');
});

/* ===================================================================== *
 * Late write-back failure: commit the rows that succeeded, re-offer the
 * salvageable straggler for review instead of silently dropping it.
 * ===================================================================== */

/**
 * Like {@link installRb} but wraps `createVirtualRecord` so that any payload
 * containing `failSentinel` fails at write-back time ({ ok:false }) while every
 * other row routes through the real write-back. This reproduces the rare branch
 * where a row passes validation yet its final commit fails.
 */
function installRbWithLateFailure(failSentinel) {
  const calls = installRb();
  const real = createVirtualRecord;
  let failed = 0;
  window._rb.createVirtualRecord = (relation, payload, matchConfig, overwriteAllow) => {
    if (Array.isArray(payload) && payload.includes(failSentinel)) {
      failed++;
      return { ok: false, reason: 'unknown' };
    }
    return real(relation, payload, matchConfig, overwriteAllow);
  };
  return Object.assign(calls, { failedCount: () => failed });
}

test('late write-back failure: successful rows commit, the failing row re-opens for review', async () => {
  // Row 1 (Alice → Coimbra) commits fine; row 2 (Bob → Faro) passes validation
  // but its write-back returns { ok:false }. The good row must be saved and the
  // straggler must be re-offered editable, not lost.
  const calls = installRbWithLateFailure('Faro');
  const { rel, entities } = makeWorld();
  const st = makeBaseState(rel);

  await openJoinDialog(st, [
    { name: 'Alice', city: 'Coimbra' },
    { name: 'Bob', city: 'Faro' },
  ], 'update');
  q('.import-confirm').click();

  // Both records are real changes in update mode, so the overwrite overlay opens.
  assert.ok(byId('import-overwrite-overlay'), 'overwrite overlay opened for the batch');
  byId('button-import-overwrite-confirm').click();
  assert.equal(byId('import-overwrite-overlay'), null, 'overlay closed after confirming the batch');

  // The succeeding row WAS committed to its source relation...
  assert.deepEqual(entities.Customer.items.find((r) => r[0] === 1), [1, 'Alice', 'Coimbra'],
    'the row whose write-back succeeded is persisted');
  // ...and the failing row was attempted (so it really did fail at commit time)...
  assert.equal(calls.failedCount(), 1, 'exactly one row failed at write-back');
  assert.deepEqual(entities.Customer.items.find((r) => r[0] === 2), [2, 'Bob', 'Porto'],
    'the failing row left its source record untouched');

  // ...and the dialog stays open, re-offering ONLY the failing row for review.
  assert.ok(q('.import-dialog'), 'import dialog stays open to re-review the straggler');
  assert.ok(byId('row-import-failure-2'), 'the failing row (#2, Bob) is re-offered for review');
  assert.equal(byId('row-import-failure-1'), null, 'the committed row (#1, Alice) is NOT re-listed');
  const failingRows = document.body.querySelectorAll('[data-testid^="row-import-failure-"]');
  assert.equal(failingRows.length, 1, 'exactly one straggler is re-offered, the rest are kept');
});

/* ===================================================================== *
 * Second-try loop: a re-offered straggler, once corrected, re-validates,
 * commits to its source relation, and the dialog closes cleanly.
 * ===================================================================== */

test('re-offered straggler: corrected on the second try, it commits and the dialog closes', async () => {
  // Row 1 (Alice → Coimbra) commits fine on the first pass. Row 2 (Bob → Faro)
  // passes validation but its write-back returns { ok:false } the FIRST time, so
  // it is re-offered editable. The user edits the offending city away from the
  // `Faro` sentinel, re-validates, and confirms again — the second write-back
  // succeeds, the row is committed, and nothing is left dangling.
  const calls = installRbWithLateFailure('Faro');
  const { rel, entities } = makeWorld();
  const st = makeBaseState(rel);

  await openJoinDialog(st, [
    { name: 'Alice', city: 'Coimbra' },
    { name: 'Bob', city: 'Faro' },
  ], 'update');
  q('.import-confirm').click();

  // First pass: confirm the batch. Alice commits; Bob fails at write-back.
  assert.ok(byId('import-overwrite-overlay'), 'overwrite overlay opened for the batch');
  byId('button-import-overwrite-confirm').click();
  assert.equal(byId('import-overwrite-overlay'), null, 'overlay closed after confirming the batch');

  // Bob is re-offered for review (Alice already committed and is not re-listed).
  assert.ok(q('.import-dialog'), 'import dialog stays open to re-review the straggler');
  const failRow = byId('row-import-failure-2');
  assert.ok(failRow, 'the failing row (#2, Bob) is re-offered for review');
  assert.equal(calls.failedCount(), 1, 'exactly one row failed on the first write-back');
  assert.deepEqual(entities.Customer.items.find((r) => r[0] === 2), [2, 'Bob', 'Porto'],
    'Bob left its source record untouched after the first, failed write-back');

  // The user corrects the offending value so the second write-back will succeed.
  const cityInput = Array.from(failRow.querySelectorAll('.import-retry-input'))
    .find((inp) => inp.value === 'Faro');
  assert.ok(cityInput, 'the re-offered row exposes an editable input for the bad value');
  cityInput.value = 'Évora';

  // Re-validate: the corrected row moves into the ready set, no failures remain.
  byId('button-import-revalidate').click();
  assert.equal(byId('row-import-failure-2'), null,
    'no failing rows remain once the fix re-validates');
  const reviewConfirm = byId('button-import-review-confirm');
  assert.ok(reviewConfirm, 'the ready-to-confirm state offers a final confirm button');

  // Confirm again: the corrected update re-opens the overwrite confirmation.
  reviewConfirm.click();
  const overlay2 = byId('import-overwrite-overlay');
  assert.ok(overlay2, 'overwrite overlay re-opens for the corrected update');
  byId('button-import-overwrite-confirm').click();

  // Second try succeeds end-to-end: Bob is committed and the dialog closes clean.
  assert.deepEqual(entities.Customer.items.find((r) => r[0] === 2), [2, 'Bob', 'Évora'],
    'the re-offered row, once corrected, is committed to its source relation on the second try');
  assert.equal(calls.failedCount(), 1, 'the second write-back did not fail again');
  assert.equal(byId('row-import-failure-2'), null, 'no straggler left dangling');
  assert.equal(byId('import-overwrite-overlay'), null, 'overwrite overlay closed after the second commit');
  assert.equal(q('.import-dialog'), null, 'import dialog closes cleanly after the second commit');
});
