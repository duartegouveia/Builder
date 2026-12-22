/**
 * Regression test for color-coded CONDITIONAL FORMATTING on CALCULATED (derived) columns.
 *
 * Conditional formatting rules color/highlight a cell when its value matches a condition
 * (e.g. "highlight reorder_point >= 20"). Derived columns store NO raw cell value in
 * `relation.items`; the view must resolve the COMPUTED value via
 * `core/derived.js#resolveDerivedCell` before handing it to the formatting matcher
 * (`core/conditional-format.js#matchesFormattingCondition`). A missing resolveDerivedCell
 * wiring would feed `undefined` into the matcher and silently stop highlighting computed
 * cells — this test locks that path in using the real product demo derived column
 * `reorder_point` (expression `min_stock * 2`).
 *
 * The modules are wired with the same dependency-injection helpers the app uses at
 * bootstrap, so the test exercises the production matcher, not a stand-in. It mirrors
 * tests/derived-sort-filter-stats.test.js.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { PRODUCTS_JSON } from '../client/src/entities_as_json.js';
import { DEFAULT_ATT } from '../client/src/core/constants.js';
import {
  resolveColumnKind,
  isAttObject,
  getAtt,
} from '../client/src/core/column-introspection.js';
import {
  setDerivedDeps,
  resolveDerivedCell,
  isDerivedColumn,
} from '../client/src/core/derived.js';
import {
  setConditionalFormatDeps,
  matchesFormattingCondition,
} from '../client/src/core/conditional-format.js';

/* --------------------------- dependency wiring ---------------------------- */

// derived.js needs getAtt to classify/evaluate a column.
setDerivedDeps({ all_entities: {}, getAtt });

// The formatting matcher only reaches into hasActiveFilter for `activeFilter`
// conditions; none of the value-comparison conditions tested here use it.
setConditionalFormatDeps({ hasActiveFilter: () => false });

// Re-assert this file's module singletons before every test so another file's
// top-level setXxxDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setDerivedDeps({ all_entities: {}, getAtt });
  setConditionalFormatDeps({ hasActiveFilter: () => false });
});

/* ------------------------------ fixtures ---------------------------------- */

/** Mirror of relation-builder.js#resolveAttColumns (which is module-private). */
function resolveCols(columns) {
  const names = [];
  const types = [];
  const atts = [];
  for (const key of Object.keys(columns)) {
    const val = columns[key];
    names.push(key);
    if (isAttObject(val)) {
      types.push(resolveColumnKind(val));
      atts.push({ ...DEFAULT_ATT, ...val });
    } else {
      types.push(val);
      atts.push(val);
    }
  }
  return { names, types, atts };
}

/** Builds a fresh product relation state. */
function buildProductState() {
  const data = JSON.parse(JSON.stringify(PRODUCTS_JSON));
  const resolved = resolveCols(data.columns);
  return {
    relation: data,
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    rel_options: data.rel_options,
  };
}

const REORDER = Object.keys(PRODUCTS_JSON.columns).indexOf('reorder_point');
const MIN_STOCK = Object.keys(PRODUCTS_JSON.columns).indexOf('min_stock');

/**
 * Mirrors relation-builder.js#applyConditionalFormatting's value/type resolution: for a
 * derived column it reads the COMPUTED value and the resolved presentation type from
 * resolveDerivedCell, then tests the formatting condition against that value.
 */
function ruleMatchesRow(st, rule, rowIdx, colIdx) {
  const derivedCell = resolveDerivedCell(st, rowIdx, colIdx);
  const value = derivedCell ? derivedCell.value : st.relation.items[rowIdx][colIdx];
  let type = st.columnTypes[colIdx];
  if (derivedCell && derivedCell.type) type = derivedCell.type;
  return matchesFormattingCondition(value, rule.condition, type);
}

/* ------------------------------- sanity ----------------------------------- */

test('fixture: reorder_point is a derived column computing min_stock * 2', () => {
  const st = buildProductState();
  assert.ok(REORDER >= 0 && MIN_STOCK >= 0, 'demo columns must exist');
  assert.equal(isDerivedColumn(st, REORDER), true);
  const cell = resolveDerivedCell(st, 0, REORDER);
  assert.equal(cell.value, st.relation.items[0][MIN_STOCK] * 2);
});

/* ----------------------- conditional formatting --------------------------- */

test('formatting gte highlights every computed reorder_point >= 20', () => {
  const st = buildProductState();
  const rule = { condition: { gte: 20 }, style: { backgroundColor: '#ff0000' } };

  const matched = [];
  for (let r = 0; r < st.relation.items.length; r++) {
    if (ruleMatchesRow(st, rule, r, REORDER)) matched.push(r);
  }

  // The rule must match exactly the rows whose COMPUTED value is >= 20, and no others.
  const expected = [];
  for (let r = 0; r < st.relation.items.length; r++) {
    if (resolveDerivedCell(st, r, REORDER).value >= 20) expected.push(r);
  }
  assert.deepEqual(matched, expected);
  // Demo data: 9 products reach reorder_point 20 (min_stock 10).
  assert.equal(matched.length, 9);
  for (const r of matched) {
    assert.ok(resolveDerivedCell(st, r, REORDER).value >= 20);
  }
});

test('formatting equals/lt match computed derived values, not undefined', () => {
  const st = buildProductState();

  // equals 0 → only rows whose computed reorder_point is exactly 0.
  const eqRule = { condition: { equals: 0 }, style: {} };
  const eqMatched = st.relation.items
    .map((_, r) => r)
    .filter((r) => ruleMatchesRow(st, eqRule, r, REORDER));
  for (const r of eqMatched) {
    assert.equal(resolveDerivedCell(st, r, REORDER).value, 0);
  }

  // lt 20 → strictly below 20 (computed values 0 and 10): 6 rows.
  const ltRule = { condition: { lt: 20 }, style: {} };
  const ltMatched = st.relation.items
    .map((_, r) => r)
    .filter((r) => ruleMatchesRow(st, ltRule, r, REORDER));
  assert.equal(ltMatched.length, 6);
  for (const r of ltMatched) {
    assert.ok(resolveDerivedCell(st, r, REORDER).value < 20);
  }
});

test('lt excludes missing values but includes zero', () => {
  const values = [null, undefined, 0, 4, 5];
  assert.deepEqual(values.filter(v => matchesFormattingCondition(v, { lt: 5 }, 'int')), [0, 4]);
});

test('contains only matches text, ignoring case', () => {
  const values = [null, 0, 'Abc', 'Xabc'];
  assert.deepEqual(values.filter(v => matchesFormattingCondition(v, { contains: 'abc' }, 'text')), ['Abc', 'Xabc']);
  for (const v of [undefined, false, {}, 'xyz']) {
    assert.equal(matchesFormattingCondition(v, { contains: 'abc' }, 'text'), false);
  }
});

test('null checks, strict equality and active filter retain their own semantics', () => {
  const values = [null, undefined, 0, false, '', '0'];
  const matching = condition => values.filter(v => matchesFormattingCondition(v, condition, 'int'));
  assert.deepEqual(matching({ isNull: true }), [null, undefined]);
  assert.deepEqual(matching({ isNotNull: true }), [0, false, '', '0']);
  assert.deepEqual(matching({ equals: null }), [null]);
  assert.deepEqual(matching({ equals: 0 }), [0]);
  assert.deepEqual(matching({ activeFilter: true, isNull: true }), []);
  setConditionalFormatDeps({ hasActiveFilter: () => true });
  assert.deepEqual(matching({ activeFilter: true, gt: 5 }), values);
});

test('numeric formatting requires every bound, with inclusive and exclusive endpoints', () => {
  for (const type of ['int', 'float', 'range', 'number']) {
    const values = [1, 2, 3, 4, 5];
    const matching = condition => values.filter(v => matchesFormattingCondition(v, condition, type));
    assert.deepEqual(matching({ gt: 2, lt: 4 }), [3]);
    assert.deepEqual(matching({ gte: 2, lte: 4 }), [2, 3, 4]);
    assert.equal(matchesFormattingCondition('10', { gt: '2' }, type), true);
  }
  const wrapped = Object.freeze({ value: '4' });
  assert.equal(matchesFormattingCondition(wrapped, { lt: 5 }, 'number'), true);
  assert.equal(matchesFormattingCondition(wrapped, { gt: 5 }, 'number'), false);
});

test('invalid numeric values and limits never match a comparison', () => {
  for (const invalid of [null, false, true, '', '  ', 'abc', NaN, Infinity, -Infinity, {}, []]) {
    for (const op of ['gt', 'gte', 'lt', 'lte']) {
      const condition = { [op]: op.startsWith('g') ? -1 : 5 };
      for (const v of [invalid, { value: invalid }, undefined]) {
        assert.equal(matchesFormattingCondition(v, condition, 'number'), false);
      }
      assert.equal(matchesFormattingCondition(1, { [op]: invalid }, 'int'), false);
    }
  }
});

test('a failed derived expression does not trigger text or range formatting', () => {
  const st = buildProductState();
  const att = st.columnAtts[REORDER];
  att.derived = { ...att.derived, expression: 'missing_variable + 1' };
  const cell = resolveDerivedCell(st, 0, REORDER);
  assert.ok(cell.error);
  assert.equal(cell.value, null);
  for (const condition of [{ contains: 'abc' }, { gt: -1 }, { gte: 0 }, { lt: 5 }, { lte: 0 }]) {
    assert.equal(ruleMatchesRow(st, { condition }, 0, REORDER), false);
  }
});
