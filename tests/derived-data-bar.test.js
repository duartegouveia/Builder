/**
 * Regression test for DATA-BAR conditional formatting on CALCULATED (derived) columns.
 *
 * "Data bars" draw a proportional gradient fill across a numeric cell:
 *   percent = (value - min) / (max - min) * 100
 * and paint `linear-gradient(to right, color percent%, transparent percent%)`.
 *
 * For a derived/calculated column the cell holds NO raw value in `relation.items`;
 * relation-builder.js#applyConditionalFormatting must (a) resolve the COMPUTED value via
 * `core/derived.js#resolveDerivedCell` and (b) feed the derived column index to
 * `core/statistics.js#calculateStatistics` so min/max are taken over the COMPUTED values.
 * A regression in either wiring would silently stop drawing bars (or scale them off the
 * raw, empty cells). This test locks the percentage math in using the real product demo
 * derived column `reorder_point` (expression `min_stock * 2`, computed range 0..20).
 *
 * The modules are wired with the same dependency-injection helpers the app uses at
 * bootstrap, so the test exercises the production stats + derived paths, not stand-ins.
 * It mirrors tests/derived-conditional-formatting.test.js and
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
  isMultiBehavior,
  getMultiBaseType,
} from '../client/src/core/column-introspection.js';
import {
  setDerivedDeps,
  resolveDerivedCell,
  isDerivedColumn,
} from '../client/src/core/derived.js';
import {
  setStatisticsDeps,
  calculateStatistics,
} from '../client/src/core/statistics.js';

/* --------------------------- dependency wiring ---------------------------- */

// derived.js needs getAtt to classify/evaluate a column.
setDerivedDeps({ all_entities: {}, getAtt });

// statistics resolves each derived row and uses the presentation type.
setStatisticsDeps({
  getState: () => null,
  getAtt,
  isMultiBehavior,
  getMultiBaseType,
  isAttDateColumn: () => false,
  getAttDateNumeric: () => null,
  numericToGregorianDisplay: (n) => String(n),
  resolveDerivedCell,
  isDerivedColumn,
});

// Re-assert this file's module singletons before every test so another file's
// top-level setXxxDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setDerivedDeps({ all_entities: {}, getAtt });
  setStatisticsDeps({
    getState: () => null,
    getAtt,
    isMultiBehavior,
    getMultiBaseType,
    isAttDateColumn: () => false,
    getAttDateNumeric: () => null,
    numericToGregorianDisplay: (n) => String(n),
    resolveDerivedCell,
    isDerivedColumn,
  });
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

/** Resolves the computed value of a derived cell. */
function derivedVal(st, rowIdx, colIdx) {
  const r = resolveDerivedCell(st, rowIdx, colIdx);
  return r ? r.value : undefined;
}

/**
 * Mirrors relation-builder.js#applyConditionalFormatting's data-bar branch: resolve the
 * derived presentation type + computed value, take min/max from calculateStatistics over
 * the derived column, then compute the gradient fill percentage. Returns null when the
 * branch would not draw a bar (non-numeric type, or a degenerate min === max range).
 */
function dataBarPercent(st, rowIdx, colIdx) {
  const derivedCell = resolveDerivedCell(st, rowIdx, colIdx);
  let type = st.columnTypes[colIdx];
  if (derivedCell && derivedCell.type) type = derivedCell.type;
  const value = derivedCell ? derivedCell.value : st.relation.items[rowIdx][colIdx];

  if (!(type === 'int' || type === 'float' || type === 'range' || type === 'number' ||
        type === 'date' || type === 'datetime' || type === 'time')) {
    return null;
  }

  const stats = calculateStatistics(colIdx, st);
  const sMin = stats.numMin !== undefined ? stats.numMin : stats.min;
  const sMax = stats.numMax !== undefined ? stats.numMax : stats.max;
  if (sMin === undefined || sMax === undefined || sMax === sMin) return null;

  return ((value - sMin) / (sMax - sMin)) * 100;
}

/* ------------------------------- sanity ----------------------------------- */

test('fixture: reorder_point is a derived numeric column computing min_stock * 2', () => {
  const st = buildProductState();
  assert.ok(REORDER >= 0, 'demo derived column must exist');
  assert.equal(isDerivedColumn(st, REORDER), true);
  // The data-bar branch keys off the RESOLVED presentation type, not the raw 'derived'.
  assert.equal(resolveDerivedCell(st, 0, REORDER).type, 'int');
});

test('fixture: stats over the derived column span the computed range 0..20', () => {
  const st = buildProductState();
  const stats = calculateStatistics(REORDER, st);
  assert.equal(stats.min, 0);
  assert.equal(stats.max, 20);
});

/* ------------------------------ data bars --------------------------------- */

test('data-bar percentage is 0% at the derived min and 100% at the derived max', () => {
  const st = buildProductState();

  // Find a row computing the minimum (0) and one computing the maximum (20).
  let minRow = -1;
  let maxRow = -1;
  for (let r = 0; r < st.relation.items.length; r++) {
    const v = derivedVal(st, r, REORDER);
    if (v === 0 && minRow < 0) minRow = r;
    if (v === 20 && maxRow < 0) maxRow = r;
  }
  assert.ok(minRow >= 0, 'a row computing the min (0) must exist');
  assert.ok(maxRow >= 0, 'a row computing the max (20) must exist');

  assert.equal(dataBarPercent(st, minRow, REORDER), 0);
  assert.equal(dataBarPercent(st, maxRow, REORDER), 100);
});

test('data-bar percentage scales linearly for an intermediate computed value', () => {
  const st = buildProductState();

  // reorder_point = min_stock * 2; a min_stock-5 product computes 10 → halfway in 0..20.
  let midRow = -1;
  for (let r = 0; r < st.relation.items.length; r++) {
    if (derivedVal(st, r, REORDER) === 10) {
      midRow = r;
      break;
    }
  }
  assert.ok(midRow >= 0, 'a row computing 10 must exist');
  assert.equal(dataBarPercent(st, midRow, REORDER), 50);
});

test('every computed reorder_point yields a percentage matching (v - min)/(max - min)', () => {
  const st = buildProductState();
  const stats = calculateStatistics(REORDER, st);

  for (let r = 0; r < st.relation.items.length; r++) {
    const v = derivedVal(st, r, REORDER);
    const expected = ((v - stats.min) / (stats.max - stats.min)) * 100;
    const actual = dataBarPercent(st, r, REORDER);
    assert.equal(actual, expected, `row ${r} (value ${v})`);
    // Bars must stay within the cell width.
    assert.ok(actual >= 0 && actual <= 100, `row ${r} percent out of range: ${actual}`);
  }
});
