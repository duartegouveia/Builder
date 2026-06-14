/**
 * Regression coverage for the saved-views snapshot hardening in
 * client/src/views/saved.js (cheap clones, cached list metadata, and clear
 * "format-only" vs "records" snapshot semantics).
 *
 * These behaviours back two of the goals of the advanced-search / analysis /
 * saved-views layer:
 *   - saving/restoring stays cheap and the saved list renders counts from cached
 *     metadata (`computeSnapshotMeta`) instead of re-parsing the full snapshot;
 *   - a "records" snapshot replaces the live data with a point-in-time copy and
 *     must warn that it can be stale, while a "format-only" snapshot just
 *     re-applies layout to whatever data is loaded (an info toast, no warning).
 *
 * saved.js reads `window.t` / `window.tf` at call time and resolves the date
 * locale from `window.currentLang`, so every test installs a minimal global
 * `window`. With `window.tf` echoing its key (and vars), toast assertions can
 * check exactly which message fired.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  setSavedDeps,
  computeSnapshotMeta,
  createSavedSnapshot,
  createSavedSnapshotMulti,
  restoreSavedSnapshot,
} from '../client/src/views/saved.js';

beforeEach(() => {
  global.window = { currentLang: 'pt', t: (k) => k, tf: (k) => k };
});

/** Minimal relation state with 3 rows, 2 columns and a 2-op log. */
function makeSt() {
  return {
    rel_options: { general_view_options: ['Table', 'Cards'] },
    relation: {
      name: 'R',
      columns: { id: { type: 'int' }, name: { type: 'string' } },
      items: [
        [1, 'Ann'],
        [2, 'Bob'],
        [3, 'Cleo'],
      ],
      log: [{ op: 'set' }, { op: 'set' }],
    },
    container: null,
  };
}

/** Installs no-op deps plus a toast collector and returns the collected list. */
function withToastDeps() {
  const toasts = [];
  setSavedDeps({
    showToast: (msg, sev) => toasts.push({ msg, sev }),
    applyFilters() {},
    applySorting() {},
    switchView() {},
  });
  return toasts;
}

test('computeSnapshotMeta counts rows, columns and log ops from a full snapshot', () => {
  const meta = computeSnapshotMeta({
    items: [[1], [2], [3]],
    columns: { a: {}, b: {} },
    log: [{}, {}, {}, {}],
  });
  assert.deepEqual(meta, { rowCount: 3, colCount: 2, logCount: 4 });
});

test('computeSnapshotMeta returns zeros for null / empty / partial snapshots', () => {
  assert.deepEqual(computeSnapshotMeta(null), { rowCount: 0, colCount: 0, logCount: 0 });
  assert.deepEqual(computeSnapshotMeta({}), { rowCount: 0, colCount: 0, logCount: 0 });
  // A format-only snapshot has columns but no records / log.
  assert.deepEqual(
    computeSnapshotMeta({ columns: { a: {}, b: {}, c: {} } }),
    { rowCount: 0, colCount: 3, logCount: 0 },
  );
});

test('createSavedSnapshotMulti deep-clones records so the snapshot is isolated from live edits', () => {
  const st = makeSt();
  const snap = createSavedSnapshotMulti(st, { records: true });

  // Editing the live relation after saving must not leak into the snapshot…
  st.relation.items[0][1] = 'CHANGED';
  st.relation.items.push([99, 'New']);
  assert.equal(snap.items[0][1], 'Ann', 'snapshot must not see live mutations');
  assert.equal(snap.items.length, 3, 'snapshot row count is frozen at save time');

  // …and editing the snapshot must not leak back into the live relation.
  snap.items[1][1] = 'X';
  assert.equal(st.relation.items[1][1], 'Bob', 'live data must not see snapshot mutations');
});

test('createSavedSnapshotMulti format-only captures columns + uiState but no records / log', () => {
  const st = makeSt();
  const snap = createSavedSnapshotMulti(st, { format: true });

  assert.ok(snap.columns, 'format snapshot has columns');
  assert.ok(snap.uiState, 'format snapshot has uiState');
  assert.equal(snap.items, undefined, 'format snapshot has no records');
  assert.equal(snap.log, undefined, 'format snapshot has no log');

  const meta = computeSnapshotMeta(snap);
  assert.equal(meta.rowCount, 0);
  assert.equal(meta.colCount, 2);
  assert.equal(meta.logCount, 0);
});

test('restoreSavedSnapshot warns that a records snapshot may be stale, with a locale-formatted timestamp', () => {
  window.tf = (key, vars) => key + '::' + (vars && vars.when !== undefined ? vars.when : '');
  const toasts = withToastDeps();

  const st = makeSt();
  const snap = createSavedSnapshotMulti(st, { records: true });
  const iso = '2026-01-15T10:30:00.000Z';
  restoreSavedSnapshot(st, { data: JSON.stringify(snap), includes: { records: true }, datetime: iso });

  const warn = toasts.find((t) => t.sev === 'warning');
  assert.ok(warn, 'a records restore should emit a warning toast');
  assert.ok(
    warn.msg.startsWith('relation.toast.records_snapshot_restored'),
    'warning should use the stale-records message key',
  );
  const when = warn.msg.split('::')[1];
  assert.ok(when.length > 0, 'the warning should carry a formatted timestamp');
  assert.notEqual(when, iso, 'timestamp should be locale-formatted, not the raw ISO string');
});

test('restoreSavedSnapshot reports a format-only restore as an info toast (no stale warning)', () => {
  const toasts = withToastDeps();

  const st = makeSt();
  const snap = createSavedSnapshotMulti(st, { format: true });
  restoreSavedSnapshot(st, {
    data: JSON.stringify(snap),
    includes: { format: true },
    datetime: new Date().toISOString(),
  });

  assert.ok(!toasts.some((x) => x.sev === 'warning'), 'format-only restore must not warn about stale data');
  const info = toasts.find((x) => x.sev === 'info');
  assert.ok(info && info.msg === 'relation.toast.format_restored', 'format restore should emit the format-applied info toast');
});

test('restoreSavedSnapshot replaces live items with an isolated copy of the snapshot', () => {
  withToastDeps();

  const st = makeSt();
  const snap = createSavedSnapshotMulti(st, { records: true });
  // The user keeps editing after the snapshot was taken.
  st.relation.items = [[5, 'Zoe']];

  restoreSavedSnapshot(st, {
    data: JSON.stringify(snap),
    includes: { records: true },
    datetime: new Date().toISOString(),
  });

  assert.equal(st.relation.items.length, 3, 'records restore brings back the 3 snapshotted rows');
  assert.equal(st.relation.items[0][1], 'Ann');
  // The restored data is an isolated clone — mutating it must not touch the snapshot.
  st.relation.items[0][1] = 'edited';
  assert.equal(snap.items[0][1], 'Ann', 'restored rows must be a clone, not the snapshot array');
});

test('restoreSavedSnapshot honours a legacy type="both" entry (format + records) and still warns', () => {
  const toasts = withToastDeps();

  const st = makeSt();
  const snap = createSavedSnapshot(st, 'both');
  restoreSavedSnapshot(st, {
    data: JSON.stringify(snap),
    type: 'both',
    datetime: new Date().toISOString(),
  });

  assert.ok(
    toasts.some((x) => x.sev === 'warning'),
    'a legacy "both" snapshot still carries records and must warn about staleness',
  );
});
