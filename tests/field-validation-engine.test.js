/**
 * Tests for the configurable field-rule validation engine in
 * client/src/core/field-validation.js.
 *
 * The engine interprets per-attribute `att.validations` rule descriptors
 * (required, required_if, length, range, regex, compare_field, in_list,
 * not_in_list) plus auto-correction rules (trim/uppercase/lowercase), tags
 * each outcome with a severity (error / warning / correction) and aggregates
 * them via summarizeResults(). evaluateRow() gates record saving: any ERROR
 * result sets hasErrors=true; corrections may be written back into the row.
 *
 * These tests exercise evaluateRow()/summarizeResults() for each supported
 * rule type (pass + fail + correction cases), assert severity bucketing
 * (errors block, warnings/corrections do not) and that applyCorrections
 * writes corrected values back to the row in place.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

// The engine resolves i18n messages through window.t / window.tf at call time
// (with graceful fallbacks). In Node there is no window, so provide a minimal
// stub before the validators run. Messages aren't asserted here — only
// severity, field targeting and corrected values are.
globalThis.window = globalThis.window || {};

import {
  SEVERITY,
  getSupportedRuleTypes,
  evaluateRow,
  evaluateSingleColumn,
  summarizeResults,
} from '../client/src/core/field-validation.js';

/* ------------------------------------------------------------------ *
 * State + option helpers.
 *
 * The engine reads st.columnNames, st.columnTypes and (via getAtt) the
 * per-column attribute descriptors. We build a state from a compact column
 * spec [{ name, type, att }] and wire getAtt/getLabel through opts so the
 * engine can resolve each column's validations.
 * ------------------------------------------------------------------ */

function makeState(columns) {
  return {
    columnNames: columns.map((c) => c.name),
    columnTypes: columns.map((c) => c.type || 'text'),
    columnAtts: columns.map((c) => c.att || null),
    // Row-level candidate-key check reads st.relation.{items,rel_options};
    // none are defined here so it is a no-op.
    relation: { items: [], rel_options: {} },
  };
}

function optsFor(columns, extra = {}) {
  return {
    getAtt: (st, colIdx) => columns[colIdx] && columns[colIdx].att || null,
    getLabel: (st, colIdx) => st.columnNames[colIdx],
    ...extra,
  };
}

/** Builds a single-column state + opts and evaluates one row value. */
function evalSingle(att, value, { type = 'text', applyCorrections = false } = {}) {
  const columns = [{ name: 'field', type, att }];
  const st = makeState(columns);
  const row = [value];
  const summary = evaluateRow(st, row, optsFor(columns, { applyCorrections }));
  return { summary, row };
}

/* ================================================================== *
 * getSupportedRuleTypes
 * ================================================================== */

test('getSupportedRuleTypes lists every supported rule type', () => {
  const types = getSupportedRuleTypes();
  const expected = [
    'required', 'required_if', 'length', 'range', 'regex',
    'compare_field', 'in_list', 'not_in_list',
    'trim', 'uppercase', 'lowercase',
  ];
  for (const t of expected) {
    assert.ok(types.includes(t), `missing rule type: ${t}`);
  }
});

/* ================================================================== *
 * summarizeResults — severity bucketing
 * ================================================================== */

test('summarizeResults buckets by severity and only errors set hasErrors', () => {
  const results = [
    { severity: SEVERITY.ERROR, message: 'e' },
    { severity: SEVERITY.WARNING, message: 'w' },
    { severity: SEVERITY.CORRECTION, message: 'c' },
    { severity: SEVERITY.WARNING, message: 'w2' },
  ];
  const s = summarizeResults(results);
  assert.equal(s.errors.length, 1);
  assert.equal(s.warnings.length, 2);
  assert.equal(s.corrections.length, 1);
  assert.equal(s.hasErrors, true);
});

test('summarizeResults: warnings and corrections alone do not block', () => {
  const s = summarizeResults([
    { severity: SEVERITY.WARNING, message: 'w' },
    { severity: SEVERITY.CORRECTION, message: 'c' },
  ]);
  assert.equal(s.hasErrors, false);
  assert.equal(s.errors.length, 0);
});

test('summarizeResults: empty input is clean', () => {
  const s = summarizeResults([]);
  assert.equal(s.hasErrors, false);
  assert.deepEqual(s.errors, []);
});

/* ================================================================== *
 * required
 * ================================================================== */

test('required: fails (error) on empty value', () => {
  const { summary } = evalSingle({ validations: [{ type: 'required' }] }, '');
  assert.equal(summary.hasErrors, true);
  assert.equal(summary.errors.length, 1);
  assert.equal(summary.errors[0].field, 'field');
});

test('required: passes on a non-empty value', () => {
  const { summary } = evalSingle({ validations: [{ type: 'required' }] }, 'hi');
  assert.equal(summary.hasErrors, false);
});

test('required: whitespace-only string counts as empty', () => {
  const { summary } = evalSingle({ validations: [{ type: 'required' }] }, '   ');
  assert.equal(summary.hasErrors, true);
});

test('required: severity override downgrades to warning (does not block)', () => {
  const { summary } = evalSingle(
    { validations: [{ type: 'required', severity: SEVERITY.WARNING }] }, ''
  );
  assert.equal(summary.hasErrors, false);
  assert.equal(summary.warnings.length, 1);
});

/* ================================================================== *
 * required_if (cross-field)
 * ================================================================== */

test('required_if: required when the other field meets the condition', () => {
  const columns = [
    { name: 'kind', type: 'text', att: null },
    { name: 'detail', type: 'text', att: { validations: [{ type: 'required_if', field: 'kind', op: '=', value: 'other' }] } },
  ];
  const st = makeState(columns);
  const row = ['other', '']; // condition met, detail empty → error
  const summary = evaluateRow(st, row, optsFor(columns));
  assert.equal(summary.hasErrors, true);
  assert.equal(summary.errors[0].field, 'detail');
});

test('required_if: not required when condition is not met', () => {
  const columns = [
    { name: 'kind', type: 'text', att: null },
    { name: 'detail', type: 'text', att: { validations: [{ type: 'required_if', field: 'kind', op: '=', value: 'other' }] } },
  ];
  const st = makeState(columns);
  const row = ['normal', '']; // condition not met → no error
  const summary = evaluateRow(st, row, optsFor(columns));
  assert.equal(summary.hasErrors, false);
});

test('required_if: default op uses not_empty on the other field', () => {
  const columns = [
    { name: 'kind', type: 'text', att: null },
    { name: 'detail', type: 'text', att: { validations: [{ type: 'required_if', field: 'kind' }] } },
  ];
  const st = makeState(columns);
  assert.equal(evaluateRow(st, ['set', ''], optsFor(columns)).hasErrors, true);
  assert.equal(evaluateRow(st, ['', ''], optsFor(columns)).hasErrors, false);
});

/* ================================================================== *
 * length
 * ================================================================== */

test('length: error when below min', () => {
  const { summary } = evalSingle({ validations: [{ type: 'length', min: 3 }] }, 'ab');
  assert.equal(summary.hasErrors, true);
});

test('length: error when above max', () => {
  const { summary } = evalSingle({ validations: [{ type: 'length', max: 3 }] }, 'abcd');
  assert.equal(summary.hasErrors, true);
});

test('length: passes within bounds', () => {
  const { summary } = evalSingle({ validations: [{ type: 'length', min: 2, max: 5 }] }, 'abc');
  assert.equal(summary.hasErrors, false);
});

test('length: empty value is skipped (use required to enforce presence)', () => {
  const { summary } = evalSingle({ validations: [{ type: 'length', min: 3 }] }, '');
  assert.equal(summary.hasErrors, false);
});

/* ================================================================== *
 * range
 * ================================================================== */

test('range: error below min', () => {
  const { summary } = evalSingle({ validations: [{ type: 'range', min: 10 }] }, '5');
  assert.equal(summary.hasErrors, true);
});

test('range: error above max', () => {
  const { summary } = evalSingle({ validations: [{ type: 'range', max: 10 }] }, '15');
  assert.equal(summary.hasErrors, true);
});

test('range: passes within bounds', () => {
  const { summary } = evalSingle({ validations: [{ type: 'range', min: 0, max: 100 }] }, '50');
  assert.equal(summary.hasErrors, false);
});

test('range: non-numeric value is skipped', () => {
  const { summary } = evalSingle({ validations: [{ type: 'range', min: 0, max: 10 }] }, 'abc');
  assert.equal(summary.hasErrors, false);
});

/* ================================================================== *
 * regex
 * ================================================================== */

test('regex: passes when pattern matches', () => {
  const { summary } = evalSingle({ validations: [{ type: 'regex', pattern: '^[A-Z]{3}$' }] }, 'ABC');
  assert.equal(summary.hasErrors, false);
});

test('regex: fails when pattern does not match', () => {
  const { summary } = evalSingle({ validations: [{ type: 'regex', pattern: '^[A-Z]{3}$' }] }, 'abc');
  assert.equal(summary.hasErrors, true);
});

test('regex: invalid pattern produces an explicit error', () => {
  const { summary } = evalSingle({ validations: [{ type: 'regex', pattern: '([' }] }, 'anything');
  assert.equal(summary.hasErrors, true);
});

/* ================================================================== *
 * compare_field (cross-field)
 * ================================================================== */

test('compare_field: passes when comparison holds', () => {
  const columns = [
    { name: 'min', type: 'number', att: null },
    { name: 'max', type: 'number', att: { validations: [{ type: 'compare_field', field: 'min', op: '>=' }] } },
  ];
  const st = makeState(columns);
  const summary = evaluateRow(st, [5, 10], optsFor(columns));
  assert.equal(summary.hasErrors, false);
});

test('compare_field: fails when comparison is violated', () => {
  const columns = [
    { name: 'min', type: 'number', att: null },
    { name: 'max', type: 'number', att: { validations: [{ type: 'compare_field', field: 'min', op: '>=' }] } },
  ];
  const st = makeState(columns);
  const summary = evaluateRow(st, [10, 5], optsFor(columns));
  assert.equal(summary.hasErrors, true);
  assert.equal(summary.errors[0].field, 'max');
});

/* ================================================================== *
 * in_list / not_in_list
 * ================================================================== */

test('in_list: passes when value is allowed', () => {
  const { summary } = evalSingle({ validations: [{ type: 'in_list', values: ['a', 'b', 'c'] }] }, 'b');
  assert.equal(summary.hasErrors, false);
});

test('in_list: fails when value is not in the list', () => {
  const { summary } = evalSingle({ validations: [{ type: 'in_list', values: ['a', 'b', 'c'] }] }, 'z');
  assert.equal(summary.hasErrors, true);
});

test('not_in_list: fails when value is forbidden', () => {
  const { summary } = evalSingle({ validations: [{ type: 'not_in_list', values: ['x', 'y'] }] }, 'x');
  assert.equal(summary.hasErrors, true);
});

test('not_in_list: passes when value is not forbidden', () => {
  const { summary } = evalSingle({ validations: [{ type: 'not_in_list', values: ['x', 'y'] }] }, 'z');
  assert.equal(summary.hasErrors, false);
});

/* ================================================================== *
 * Corrections: trim / uppercase / lowercase
 * ================================================================== */

test('trim: reports a correction (never blocks) and suggests the fixed value', () => {
  const { summary } = evalSingle({ validations: [{ type: 'trim' }] }, '  hi  ');
  assert.equal(summary.hasErrors, false);
  assert.equal(summary.corrections.length, 1);
  assert.equal(summary.corrections[0].correctedValue, 'hi');
});

test('trim: collapse option also collapses interior whitespace', () => {
  const { summary } = evalSingle({ validations: [{ type: 'trim', collapse: true }] }, '  a   b  ');
  assert.equal(summary.corrections[0].correctedValue, 'a b');
});

test('trim: no correction when value is already clean', () => {
  const { summary } = evalSingle({ validations: [{ type: 'trim' }] }, 'clean');
  assert.equal(summary.corrections.length, 0);
});

test('uppercase: reports a correction with the uppercased value', () => {
  const { summary } = evalSingle({ validations: [{ type: 'uppercase' }] }, 'abc');
  assert.equal(summary.corrections.length, 1);
  assert.equal(summary.corrections[0].correctedValue, 'ABC');
});

test('lowercase: reports a correction with the lowercased value', () => {
  const { summary } = evalSingle({ validations: [{ type: 'lowercase' }] }, 'ABC');
  assert.equal(summary.corrections.length, 1);
  assert.equal(summary.corrections[0].correctedValue, 'abc');
});

/* ================================================================== *
 * applyCorrections: writing corrected values back to the row
 * ================================================================== */

test('applyCorrections=true writes the corrected value back into the row', () => {
  const { summary, row } = evalSingle({ validations: [{ type: 'trim' }] }, '  hi  ', { applyCorrections: true });
  assert.equal(row[0], 'hi', 'row value mutated in place');
  assert.equal(summary.corrections.length, 1);
});

test('applyCorrections defaults to true in evaluateRow', () => {
  const columns = [{ name: 'field', type: 'text', att: { validations: [{ type: 'uppercase' }] } }];
  const st = makeState(columns);
  const row = ['abc'];
  evaluateRow(st, row, optsFor(columns)); // no applyCorrections passed
  assert.equal(row[0], 'ABC');
});

test('applyCorrections=false leaves the row value untouched', () => {
  const { row } = evalSingle({ validations: [{ type: 'uppercase' }] }, 'abc', { applyCorrections: false });
  assert.equal(row[0], 'abc', 'row value preserved');
});

test('chained corrections both apply in order (trim then uppercase)', () => {
  const columns = [{ name: 'field', type: 'text', att: { validations: [{ type: 'trim' }, { type: 'uppercase' }] } }];
  const st = makeState(columns);
  const row = ['  hi  '];
  const summary = evaluateRow(st, row, optsFor(columns, { applyCorrections: true }));
  assert.equal(row[0], 'HI');
  assert.equal(summary.corrections.length, 2);
});

/* ================================================================== *
 * Unknown rules and id columns
 * ================================================================== */

test('unknown rule type produces an explicit error (never silently ignored)', () => {
  const { summary } = evalSingle({ validations: [{ type: 'does_not_exist' }] }, 'x');
  assert.equal(summary.hasErrors, true);
  assert.equal(summary.errors.length, 1);
});

test('id columns are skipped entirely by the engine', () => {
  const columns = [{ name: 'id', type: 'id', att: { validations: [{ type: 'required' }] } }];
  const st = makeState(columns);
  const summary = evaluateRow(st, [''], optsFor(columns));
  assert.equal(summary.hasErrors, false);
});

/* ================================================================== *
 * Built-in attribute presence (mandatory / recommended)
 * ================================================================== */

test('mandatory attribute: empty value blocks (error)', () => {
  const { summary } = evalSingle({ mandatory: true }, '');
  assert.equal(summary.hasErrors, true);
});

test('recommended attribute: empty value warns but does not block', () => {
  const { summary } = evalSingle({ recomended: true }, '');
  assert.equal(summary.hasErrors, false);
  assert.equal(summary.warnings.length, 1);
});

/* ================================================================== *
 * evaluateSingleColumn — per-field live validation
 * ================================================================== */

test('evaluateSingleColumn evaluates one column in isolation', () => {
  const columns = [
    { name: 'a', type: 'text', att: { validations: [{ type: 'required' }] } },
    { name: 'b', type: 'text', att: { validations: [{ type: 'required' }] } },
  ];
  const st = makeState(columns);
  const row = ['', ''];
  const results = evaluateSingleColumn(st, row, 1, optsFor(columns));
  assert.equal(results.length, 1);
  assert.equal(results[0].field, 'b');
});

test('evaluateSingleColumn returns [] for an out-of-range column index', () => {
  const columns = [{ name: 'a', type: 'text', att: null }];
  const st = makeState(columns);
  assert.deepEqual(evaluateSingleColumn(st, [''], 5, optsFor(columns)), []);
});
