/**
 * Regression test for DATA-BAR conditional formatting on a CALCULATED (derived)
 * column rendered as an ATT-DATE (calendar-system) date.
 *
 * tests/derived-data-bar-datetime.test.js locks the data-bar gradient for derived
 * columns whose value is a PLAIN JavaScript 'date'/'datetime'/'time'. It deliberately
 * stubs the calendar-engine path (isAttDateColumn -> false, getAttDateNumeric -> null),
 * so the SEPARATE att-date branch stays untested. That branch is two paired pieces of
 * wiring that must agree on units:
 *   - relation-builder.js#applyConditionalFormatting: when getAttDateNumeric(value) is
 *     non-null it uses that numeric (calendar days/JDN) for the cell value, AND
 *   - core/statistics.js: when isAttDateColumn() is true it derives min/max by mapping
 *     each resolved value through getAttDateNumeric.
 * A unit mismatch between the two (like the seconds-vs-milliseconds bug fixed for plain
 * time) would silently mis-scale or stop drawing the bar. This test exercises that
 * att-date branch on a DERIVED column with the REAL isAttDateColumn + getAttDateNumeric
 * implementations, asserting 0% at the computed min and 100% at the computed max.
 *
 * It reuses the resolveDerivedCell + calculateStatistics dependency-injection wiring
 * from tests/derived-data-bar-datetime.test.js (and tests/derived-data-bar.test.js),
 * swapping the stubbed att-date deps for the production cell-renderer functions.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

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
import {
  isAttDateColumn,
  getAttDateNumeric,
  numericToGregorianDisplay,
} from '../client/src/ui/cell-renderers.js';

/* --------------------------- dependency wiring ---------------------------- */

// derived.js needs getAtt to classify/evaluate a column.
setDerivedDeps({ all_entities: {}, getAtt });

// statistics resolves each derived row and uses the presentation type. Unlike the
// plain-datetime test, the att-date deps here are the REAL calendar-engine functions.
setStatisticsDeps({
  getState: () => null,
  getAtt,
  isMultiBehavior,
  getMultiBaseType,
  isAttDateColumn,
  getAttDateNumeric,
  numericToGregorianDisplay,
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
    isAttDateColumn,
    getAttDateNumeric,
    numericToGregorianDisplay,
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

/**
 * Builds a relation with a DERIVED + ATT-DATE column. `due_date` is a calendar-system
 * date attribute (attribute_kind includes 'date' with a `date.calendar_s` array, so
 * isAttDateColumn() returns true) that is ALSO derived (attribute_kind includes
 * 'derived'): it computes a Gregorian/JDN numeric date `start_jdn + offset_days`.
 * Each row stores `start_jdn` (a Julian Day Number) and an integer `offset_days`.
 */
function buildAttDateState() {
  const columns = {
    id: 'int',
    start_jdn: 'int',
    offset_days: 'int',
    due_date: {
      ...DEFAULT_ATT,
      attribute_kind: ['derived', 'date'],
      type: 'date',
      date: { calendar_s: ['gregorian'] },
      derived: {
        mode: 'expression',
        type: 'date',
        // mathjs expression over the record: a calendar-system numeric (JDN) date.
        expression: 'start_jdn + offset_days',
        dependencies: { atts: [], relations: [] },
      },
    },
  };
  // Base JDN for 2026-06-14; offsets give a spread of calendar dates.
  const BASE = 2461206;
  const items = [
    [1, BASE, 0],   // due_date numeric = BASE       (computed MIN)
    [2, BASE, 10],  // due_date numeric = BASE + 10
    [3, BASE, 25],  // due_date numeric = BASE + 25
    [4, BASE, 40],  // due_date numeric = BASE + 40  (computed MAX)
  ];
  const relation = { name: 'tasks', columns, items };
  const resolved = resolveCols(columns);
  return {
    relation,
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    rel_options: {},
  };
}

const DUE = 3; // index of the `due_date` column.

/** Resolves the computed value of a derived cell. */
function derivedVal(st, rowIdx, colIdx) {
  const r = resolveDerivedCell(st, rowIdx, colIdx);
  return r ? r.value : undefined;
}

/**
 * Mirrors relation-builder.js#applyConditionalFormatting's data-bar branch for the
 * att-date path: resolve the derived presentation type + computed value, take min/max
 * from calculateStatistics over the derived column, then — because getAttDateNumeric()
 * returns a non-null numeric — use that calendar numeric as the cell value and compute
 * the gradient fill percentage. Returns null when the branch would not draw a bar.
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

  // The branch under test: att-date values convert through getAttDateNumeric.
  let numValue = value;
  const attDateNum = getAttDateNumeric(value);
  if (attDateNum !== null) {
    numValue = attDateNum;
  } else if (type === 'date' || type === 'datetime') {
    numValue = new Date(value).getTime();
  } else if (type === 'time') {
    const [h, m, s] = String(value).split(':').map(Number);
    numValue = (h || 0) * 3600 + (m || 0) * 60 + (s || 0);
  }

  return ((numValue - sMin) / (sMax - sMin)) * 100;
}

/* ------------------------------- sanity ----------------------------------- */

test('fixture: due_date is a derived att-date column computing a calendar numeric', () => {
  const st = buildAttDateState();
  assert.equal(isDerivedColumn(st, DUE), true);
  // The data-bar branch keys off the RESOLVED presentation type, not the raw 'derived'.
  assert.equal(resolveDerivedCell(st, 0, DUE).type, 'date');
  // The calendar-engine path must recognise this column as an att-date column.
  assert.equal(isAttDateColumn(DUE, st), true);
});

test('fixture: att-date stats span the computed calendar range via getAttDateNumeric', () => {
  const st = buildAttDateState();
  const stats = calculateStatistics(DUE, st);
  // isAttDate true -> numMin/numMax are JDN numerics from getAttDateNumeric.
  assert.equal(stats.isAttDate, true);
  const BASE = 2461206;
  assert.equal(stats.numMin, BASE);
  assert.equal(stats.numMax, BASE + 40);
});

/* ------------------------------ data bars --------------------------------- */

test('att-date data-bar is 0% at the derived min and 100% at the derived max', () => {
  const st = buildAttDateState();

  let minRow = -1;
  let maxRow = -1;
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (let r = 0; r < st.relation.items.length; r++) {
    const v = getAttDateNumeric(derivedVal(st, r, DUE));
    if (v < minVal) { minVal = v; minRow = r; }
    if (v > maxVal) { maxVal = v; maxRow = r; }
  }
  assert.ok(minRow >= 0 && maxRow >= 0);

  assert.equal(dataBarPercent(st, minRow, DUE), 0);
  assert.equal(dataBarPercent(st, maxRow, DUE), 100);
});

test('att-date data-bar scales linearly for an intermediate calendar date', () => {
  const st = buildAttDateState();
  const stats = calculateStatistics(DUE, st);

  // Row 2 computes BASE + 10 over a 0..40 span -> 25% of the way across.
  const v = getAttDateNumeric(derivedVal(st, 1, DUE));
  const expected = ((v - stats.numMin) / (stats.numMax - stats.numMin)) * 100;
  assert.equal(expected, 25);
  assert.equal(dataBarPercent(st, 1, DUE), 25);
});

test('every computed att-date yields a percentage matching the calendar (v-min)/(max-min)', () => {
  const st = buildAttDateState();
  const stats = calculateStatistics(DUE, st);

  for (let r = 0; r < st.relation.items.length; r++) {
    const v = getAttDateNumeric(derivedVal(st, r, DUE));
    const expected = ((v - stats.numMin) / (stats.numMax - stats.numMin)) * 100;
    const actual = dataBarPercent(st, r, DUE);
    assert.equal(actual, expected, `row ${r} (numeric ${v})`);
    assert.ok(actual >= 0 && actual <= 100, `row ${r} percent out of range: ${actual}`);
  }
});

/* --------------------- blanks mixed with valid dates ---------------------- */

/**
 * Real data is rarely complete: a derived calendar column commonly computes a valid
 * date for some rows and a blank one for others (the source field is empty, or the
 * computed value isn't a parseable date). getAttDateNumeric() returns null for those
 * three shapes — null, '' and an unparseable string — and BOTH consumers must drop
 * them: core/statistics.js#att-date filters `getAttDateNumeric(v) !== null` out of
 * numMin/numMax, and relation-builder.js#applyConditionalFormatting only draws a bar
 * when getAttDateNumeric(value) is non-null. If the blanks leaked into the stats they
 * would be counted as 0 (or NaN), collapsing the range and mis-scaling every valid
 * bar; this fixture proves the valid rows still span exactly 0%..100% over the valid
 * range alone.
 *
 * Uses FUNCTION mode (not expression mode) so a single derived column can emit each
 * blank shape deterministically per row via a `kind` marker, while staying an att-date
 * column (attribute_kind still includes 'date' with date.calendar_s).
 */
function buildAttDateStateWithBlanks() {
  const columns = {
    id: 'int',
    start_jdn: 'int',
    offset_days: 'int',
    kind: 'string',
    due_date: {
      ...DEFAULT_ATT,
      attribute_kind: ['derived', 'date'],
      type: 'date',
      date: { calendar_s: ['gregorian'] },
      derived: {
        mode: 'function',
        type: 'date',
        // Emits a blank shape (null / '' / unparseable) for the marked rows and a
        // valid calendar numeric (start_jdn + offset_days) otherwise.
        fn: "const r = ctx.record; if (r.kind === 'null') return null; if (r.kind === 'empty') return ''; if (r.kind === 'bad') return 'not-a-date'; return r.start_jdn + r.offset_days;",
        dependencies: { atts: [], relations: [] },
      },
    },
  };
  const BASE = 2461206; // JDN for 2026-06-14.
  // Valid rows span BASE..BASE+40; blanks are interspersed so a leak would shift min/max.
  const items = [
    [1, BASE, 0, 'valid'],   // due_date numeric = BASE        (valid MIN)
    [2, BASE, 0, 'null'],    // derived value null             (blank)
    [3, BASE, 10, 'valid'],  // due_date numeric = BASE + 10
    [4, BASE, 0, 'empty'],   // derived value ''               (blank)
    [5, BASE, 25, 'valid'],  // due_date numeric = BASE + 25
    [6, BASE, 0, 'bad'],     // derived value 'not-a-date'     (blank)
    [7, BASE, 40, 'valid'],  // due_date numeric = BASE + 40   (valid MAX)
  ];
  const relation = { name: 'tasks', columns, items };
  const resolved = resolveCols(columns);
  return {
    relation,
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    rel_options: {},
  };
}

const DUE_B = 4; // index of `due_date` in the with-blanks fixture (after the `kind` col).
const BASE_B = 2461206;

test('blanks fixture: every blank shape resolves to a null att-date numeric', () => {
  const st = buildAttDateStateWithBlanks();
  // Sanity: the column is still recognised as a derived att-date column.
  assert.equal(isDerivedColumn(st, DUE_B), true);
  assert.equal(isAttDateColumn(DUE_B, st), true);

  // Rows 1, 3, 5 are the null/''/'not-a-date' shapes — all null through getAttDateNumeric.
  for (const r of [1, 3, 5]) {
    assert.equal(getAttDateNumeric(derivedVal(st, r, DUE_B)), null, `row ${r} should be blank`);
  }
  // Rows 0, 2, 4, 6 are valid calendar numerics.
  for (const r of [0, 2, 4, 6]) {
    assert.notEqual(getAttDateNumeric(derivedVal(st, r, DUE_B)), null, `row ${r} should be valid`);
  }
});

test('blanks are ignored: numMin/numMax span only the valid calendar range', () => {
  const st = buildAttDateStateWithBlanks();
  const stats = calculateStatistics(DUE_B, st);

  assert.equal(stats.isAttDate, true);
  // Blanks counted as 0 would crush numMin to ~0; an NaN leak would poison min/max.
  assert.equal(stats.numMin, BASE_B);
  assert.equal(stats.numMax, BASE_B + 40);
  // nonNull counts the resolved non-null derived values: the 4 valid + the '' and
  // 'not-a-date' strings (non-null values), but NOT the null-valued row.
  assert.ok(Number.isFinite(stats.numMin) && Number.isFinite(stats.numMax));
});

test('valid att-date bars still span 0%..100% despite interspersed blanks', () => {
  const st = buildAttDateStateWithBlanks();

  // Locate the valid min/max rows by their resolved calendar numeric (skip blanks).
  let minRow = -1;
  let maxRow = -1;
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (let r = 0; r < st.relation.items.length; r++) {
    const v = getAttDateNumeric(derivedVal(st, r, DUE_B));
    if (v === null) continue;
    if (v < minVal) { minVal = v; minRow = r; }
    if (v > maxVal) { maxVal = v; maxRow = r; }
  }
  assert.ok(minRow >= 0 && maxRow >= 0);

  // The valid range alone defines the gradient: min -> 0%, max -> 100%.
  assert.equal(dataBarPercent(st, minRow, DUE_B), 0);
  assert.equal(dataBarPercent(st, maxRow, DUE_B), 100);
});

test('intermediate valid bars scale over the valid range only (blanks excluded)', () => {
  const st = buildAttDateStateWithBlanks();
  const stats = calculateStatistics(DUE_B, st);

  // Every VALID row's percentage equals (v - numMin)/(numMax - numMin) and stays in 0..100.
  for (let r = 0; r < st.relation.items.length; r++) {
    const v = getAttDateNumeric(derivedVal(st, r, DUE_B));
    if (v === null) continue; // blanks don't draw a bar
    const expected = ((v - stats.numMin) / (stats.numMax - stats.numMin)) * 100;
    const actual = dataBarPercent(st, r, DUE_B);
    assert.equal(actual, expected, `valid row ${r} (numeric ${v})`);
    assert.ok(actual >= 0 && actual <= 100, `valid row ${r} percent out of range: ${actual}`);
  }

  // Spot-check the two interior valid rows: BASE+10 -> 25%, BASE+25 -> 62.5%.
  assert.equal(dataBarPercent(st, 2, DUE_B), 25);
  assert.equal(dataBarPercent(st, 4, DUE_B), 62.5);
});
