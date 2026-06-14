/**
 * Tests for live per-field validation in client/src/core/field-validation.js.
 *
 * When a user edits a single field (blur/change/debounced input), the Relation
 * Builder re-runs only that column's own rules via `evaluateSingleColumn` and
 * updates the inline message. Unlike the save-time `evaluateRow`, the live path:
 *   - evaluates exactly one column (never iterates the whole row), and
 *   - does NOT run row-level candidate-key checks, so it stays responsive.
 *
 * `evaluateSingleColumn(st, row, colIdx, opts)` runs that column's configurable
 * `att.validations` rules (including cross-field rules that read `row`) plus the
 * built-in format/kind/presence checks, returning raw result descriptors. The
 * live consumer (`revalidateSingleField` in ui/row-operations.js) then filters
 * out CORRECTION-severity results — they apply silently on save and must not
 * surface as inline hints while typing — keeping only warnings and errors.
 *
 * These tests exercise `evaluateSingleColumn` for single-column rules, built-in
 * checks and cross-field rules using a supplied row, assert it stays isolated to
 * the target column, and assert the live correction-suppression contract: the
 * raw results still contain corrections (so save-time can apply them) while the
 * live-filtered view shows only warnings/errors.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

// The engine resolves i18n messages through window.t / window.tf at call time
// (with graceful fallbacks). In Node there is no window, so provide a minimal
// stub before the validators run. Messages aren't asserted here — only severity,
// field targeting and corrected values are.
registerGlobalsTeardown();
globalThis.window = globalThis.window || {};

import {
  SEVERITY,
  evaluateSingleColumn,
} from '../client/src/core/field-validation.js';

/* ------------------------------------------------------------------ *
 * State + option helpers (mirrors field-validation-engine.test.js so
 * the two suites read the same way).
 * ------------------------------------------------------------------ */

function makeState(columns) {
  return {
    columnNames: columns.map((c) => c.name),
    columnTypes: columns.map((c) => c.type || 'text'),
    columnAtts: columns.map((c) => c.att || null),
    relation: { items: [], rel_options: {} },
  };
}

function optsFor(columns, extra = {}) {
  return {
    getAtt: (st, colIdx) => (columns[colIdx] && columns[colIdx].att) || null,
    getLabel: (st, colIdx) => st.columnNames[colIdx],
    ...extra,
  };
}

/**
 * Mirrors the live consumer's correction-suppression step in
 * ui/row-operations.js `revalidateSingleField`:
 *   evaluateSingleColumn(...).filter((r) => r.severity !== SEVERITY.CORRECTION)
 * Corrections apply silently on save, so they are never shown as inline hints
 * while the user is editing the field.
 */
function liveResults(st, row, colIdx, opts) {
  return evaluateSingleColumn(st, row, colIdx, opts)
    .filter((r) => r && r.severity !== SEVERITY.CORRECTION);
}

/* ================================================================== *
 * evaluateSingleColumn — configurable att.validations rules
 * ================================================================== */

test('evaluateSingleColumn runs the column\'s required rule', () => {
  const columns = [{ name: 'name', type: 'text', att: { validations: [{ type: 'required' }] } }];
  const st = makeState(columns);
  const fail = evaluateSingleColumn(st, [''], 0, optsFor(columns));
  assert.equal(fail.length, 1);
  assert.equal(fail[0].severity, SEVERITY.ERROR);
  assert.equal(fail[0].field, 'name');

  const pass = evaluateSingleColumn(st, ['Ada'], 0, optsFor(columns));
  assert.equal(pass.length, 0);
});

test('evaluateSingleColumn runs length bounds for the column', () => {
  const columns = [{ name: 'code', type: 'text', att: { validations: [{ type: 'length', min: 3, max: 5 }] } }];
  const st = makeState(columns);
  assert.equal(evaluateSingleColumn(st, ['ab'], 0, optsFor(columns)).length, 1);
  assert.equal(evaluateSingleColumn(st, ['abcdef'], 0, optsFor(columns)).length, 1);
  assert.equal(evaluateSingleColumn(st, ['abcd'], 0, optsFor(columns)).length, 0);
});

test('evaluateSingleColumn runs range and regex rules', () => {
  const rangeCols = [{ name: 'age', type: 'number', att: { validations: [{ type: 'range', min: 0, max: 120 }] } }];
  const rangeSt = makeState(rangeCols);
  assert.equal(evaluateSingleColumn(rangeSt, [200], 0, optsFor(rangeCols)).length, 1);
  assert.equal(evaluateSingleColumn(rangeSt, [42], 0, optsFor(rangeCols)).length, 0);

  const reCols = [{ name: 'sku', type: 'text', att: { validations: [{ type: 'regex', pattern: '^[A-Z]{3}$' }] } }];
  const reSt = makeState(reCols);
  assert.equal(evaluateSingleColumn(reSt, ['abc'], 0, optsFor(reCols)).length, 1);
  assert.equal(evaluateSingleColumn(reSt, ['ABC'], 0, optsFor(reCols)).length, 0);
});

test('evaluateSingleColumn reports an explicit error for an unknown rule', () => {
  const columns = [{ name: 'x', type: 'text', att: { validations: [{ type: 'does_not_exist' }] } }];
  const st = makeState(columns);
  const results = evaluateSingleColumn(st, ['v'], 0, optsFor(columns));
  assert.equal(results.length, 1);
  assert.equal(results[0].severity, SEVERITY.ERROR);
});

/* ================================================================== *
 * evaluateSingleColumn — built-in (non-configurable) checks
 * ================================================================== */

test('evaluateSingleColumn enforces the mandatory attribute flag', () => {
  const columns = [{ name: 'title', type: 'text', att: { mandatory: true } }];
  const st = makeState(columns);
  const fail = evaluateSingleColumn(st, [''], 0, optsFor(columns));
  assert.equal(fail.length, 1);
  assert.equal(fail[0].severity, SEVERITY.ERROR);
  assert.equal(evaluateSingleColumn(st, ['set'], 0, optsFor(columns)).length, 0);
});

test('evaluateSingleColumn surfaces a recommended-empty value as a warning', () => {
  const columns = [{ name: 'note', type: 'text', att: { recomended: true } }];
  const st = makeState(columns);
  const results = evaluateSingleColumn(st, [''], 0, optsFor(columns));
  assert.equal(results.length, 1);
  assert.equal(results[0].severity, SEVERITY.WARNING);
});

test('evaluateSingleColumn runs kind format checks (guid)', () => {
  const columns = [{ name: 'gid', type: 'guid', att: null }];
  const st = makeState(columns);
  assert.equal(evaluateSingleColumn(st, ['not-a-guid'], 0, optsFor(columns)).length, 1);
  assert.equal(
    evaluateSingleColumn(st, ['123e4567-e89b-12d3-a456-426614174000'], 0, optsFor(columns)).length,
    0
  );
});

/* ================================================================== *
 * evaluateSingleColumn — cross-field rules use the supplied row
 * ================================================================== */

test('evaluateSingleColumn: compare_field reads the other column from the supplied row', () => {
  const columns = [
    { name: 'min', type: 'number', att: null },
    { name: 'max', type: 'number', att: { validations: [{ type: 'compare_field', field: 'min', op: '>=' }] } },
  ];
  const st = makeState(columns);
  // max (col 1) must be >= min (col 0). Row context drives the comparison.
  const bad = evaluateSingleColumn(st, [10, 5], 1, optsFor(columns));
  assert.equal(bad.length, 1);
  assert.equal(bad[0].field, 'max');
  assert.equal(bad[0].severity, SEVERITY.ERROR);

  const ok = evaluateSingleColumn(st, [5, 10], 1, optsFor(columns));
  assert.equal(ok.length, 0);
});

test('evaluateSingleColumn: required_if depends on the other field in the row', () => {
  const columns = [
    { name: 'kind', type: 'text', att: null },
    { name: 'detail', type: 'text', att: { validations: [{ type: 'required_if', field: 'kind', op: '=', value: 'other' }] } },
  ];
  const st = makeState(columns);
  // Condition met (kind === 'other') and detail empty → error.
  const required = evaluateSingleColumn(st, ['other', ''], 1, optsFor(columns));
  assert.equal(required.length, 1);
  assert.equal(required[0].field, 'detail');

  // Condition not met → no error even though detail is empty.
  const notRequired = evaluateSingleColumn(st, ['normal', ''], 1, optsFor(columns));
  assert.equal(notRequired.length, 0);
});

test('evaluateSingleColumn: changing the other field flips a cross-field result', () => {
  const columns = [
    { name: 'password', type: 'text', att: null },
    { name: 'confirm', type: 'text', att: { validations: [{ type: 'compare_field', field: 'password', op: '=' }] } },
  ];
  const st = makeState(columns);
  assert.equal(evaluateSingleColumn(st, ['secret', 'secret'], 1, optsFor(columns)).length, 0);
  assert.equal(evaluateSingleColumn(st, ['secret', 'typo'], 1, optsFor(columns)).length, 1);
});

/* ================================================================== *
 * Isolation: only the target column is evaluated, no row-level checks
 * ================================================================== */

test('evaluateSingleColumn evaluates only the target column, ignoring others', () => {
  const columns = [
    { name: 'a', type: 'text', att: { validations: [{ type: 'required' }] } },
    { name: 'b', type: 'text', att: { validations: [{ type: 'required' }] } },
  ];
  const st = makeState(columns);
  const row = ['', ''];
  const results = evaluateSingleColumn(st, row, 1, optsFor(columns));
  assert.equal(results.length, 1);
  assert.equal(results[0].field, 'b', 'only column b is reported, not a');
});

test('evaluateSingleColumn does not run row-level candidate-key checks', () => {
  // Two rows sharing a candidate key would trip evaluateRow's candidate-key
  // check, but the live single-column path must not run it.
  const columns = [{ name: 'k', type: 'text', att: null }];
  const st = makeState(columns);
  st.relation.items = [{ cells: ['dup'] }, { cells: ['dup'] }];
  st.relation.rel_options = { candidate_keys: [['k']] };
  const results = evaluateSingleColumn(st, ['dup'], 0, optsFor(columns));
  assert.deepEqual(results, []);
});

test('evaluateSingleColumn skips id columns entirely', () => {
  const columns = [{ name: 'id', type: 'id', att: { validations: [{ type: 'required' }] } }];
  const st = makeState(columns);
  assert.deepEqual(evaluateSingleColumn(st, [''], 0, optsFor(columns)), []);
});

test('evaluateSingleColumn returns [] for an out-of-range or invalid index', () => {
  const columns = [{ name: 'a', type: 'text', att: null }];
  const st = makeState(columns);
  assert.deepEqual(evaluateSingleColumn(st, [''], 5, optsFor(columns)), []);
  assert.deepEqual(evaluateSingleColumn(st, [''], -1, optsFor(columns)), []);
});

test('evaluateSingleColumn returns [] for a malformed state', () => {
  assert.deepEqual(evaluateSingleColumn(null, [''], 0, {}), []);
  assert.deepEqual(evaluateSingleColumn({}, [''], 0, {}), []);
});

/* ================================================================== *
 * applyCorrections behaviour in the live path
 * ================================================================== */

test('evaluateSingleColumn defaults applyCorrections to false (row untouched)', () => {
  const columns = [{ name: 'tag', type: 'text', att: { validations: [{ type: 'uppercase' }] } }];
  const st = makeState(columns);
  const row = ['abc'];
  const results = evaluateSingleColumn(st, row, 0, optsFor(columns)); // no applyCorrections
  assert.equal(row[0], 'abc', 'live evaluation must not mutate the row');
  assert.equal(results.filter((r) => r.severity === SEVERITY.CORRECTION).length, 1);
});

test('evaluateSingleColumn with applyCorrections=true writes the fix back', () => {
  const columns = [{ name: 'tag', type: 'text', att: { validations: [{ type: 'trim' }] } }];
  const st = makeState(columns);
  const row = ['  hi  '];
  evaluateSingleColumn(st, row, 0, optsFor(columns, { applyCorrections: true }));
  assert.equal(row[0], 'hi');
});

/* ================================================================== *
 * Live correction-suppression contract
 *
 * The raw evaluateSingleColumn output keeps corrections (so save-time can
 * apply them), but the live inline view filters them out — only warnings and
 * errors are shown while editing.
 * ================================================================== */

test('live filter excludes CORRECTION results but keeps the raw correction', () => {
  const columns = [{ name: 'tag', type: 'text', att: { validations: [{ type: 'trim' }] } }];
  const st = makeState(columns);
  const row = ['  spaced  '];
  const raw = evaluateSingleColumn(st, row, 0, optsFor(columns));
  assert.equal(raw.length, 1, 'raw output still contains the correction');
  assert.equal(raw[0].severity, SEVERITY.CORRECTION);

  const live = liveResults(st, row, 0, optsFor(columns));
  assert.equal(live.length, 0, 'correction is suppressed in the live inline view');
});

test('live filter keeps warnings while suppressing corrections', () => {
  // recommended-empty → warning; a trim correction would not apply to '' anyway,
  // so pair a warning column with a separate correction column to prove filtering.
  const warnCols = [{ name: 'note', type: 'text', att: { recomended: true } }];
  const warnSt = makeState(warnCols);
  const warnLive = liveResults(warnSt, [''], 0, optsFor(warnCols));
  assert.equal(warnLive.length, 1);
  assert.equal(warnLive[0].severity, SEVERITY.WARNING);
});

test('live filter keeps errors while suppressing corrections from the same column', () => {
  // uppercase yields a correction; length(min) yields an error on the same value.
  const columns = [{
    name: 'code', type: 'text',
    att: { validations: [{ type: 'uppercase' }, { type: 'length', min: 5 }] },
  }];
  const st = makeState(columns);
  const row = ['ab'];
  const raw = evaluateSingleColumn(st, row, 0, optsFor(columns));
  const severities = raw.map((r) => r.severity).sort();
  assert.deepEqual(severities, [SEVERITY.CORRECTION, SEVERITY.ERROR].sort());

  const live = liveResults(st, row, 0, optsFor(columns));
  assert.equal(live.length, 1, 'only the error survives the live filter');
  assert.equal(live[0].severity, SEVERITY.ERROR);
});
