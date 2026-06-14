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
