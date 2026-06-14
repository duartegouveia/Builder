/**
 * Regression tests for evaluation of CALCULATED (derived) columns by the
 * sorting, filtering, unique-value and statistics engines.
 *
 * Derived columns store NO raw cell value in `relation.items` — every view must
 * resolve them at read time via `core/derived.js#resolveDerivedCell`. That makes
 * the sort/filter/stats paths easy to silently regress (a missing
 * `resolveDerivedCell` wiring would just read `undefined` from the row array and
 * sort/filter/aggregate garbage). These tests lock the behaviour in using the
 * real product demo derived columns as fixtures:
 *   - `label`          — a function-mode derived string  ("brand — name")
 *   - `reorder_point`  — an expression-mode derived int   (min_stock * 2)
 *
 * The modules are wired with the same dependency-injection helpers the app uses
 * at bootstrap, so the tests exercise the production code paths, not stand-ins.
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
  setSortingDeps,
  applySorting,
  buildCollator,
} from '../client/src/core/sorting.js';
import {
  setFilteringDeps,
  applyFilters,
  getUniqueValuesForColumn,
} from '../client/src/core/filtering.js';
import {
  setStatisticsDeps,
  calculateStatistics,
} from '../client/src/core/statistics.js';
import {
  setSortCriteria,
  getSortedIndices,
  setFilters,
  getFilteredIndices,
} from '../client/src/core/state.js';

/* --------------------------- dependency wiring ---------------------------- */

// derived.js needs getAtt to classify/evaluate a column. No lookup support
// needed here (the demo derived columns are function/expression, not lookups).
setDerivedDeps({ all_entities: {}, getAtt });

// sorting/filtering route a derived cell through resolveDerivedCell; with no
// quick-search dep the internal quick-search wrapper is a no-op pass-through.
setSortingDeps({ resolveDerivedCell });
setFilteringDeps({
  resolveDerivedCell,
  shouldShowHierarchy: () => false,
  getVisibleColumnIndices: (st) => st.columnNames.map((_, i) => i),
});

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
  setSortingDeps({ resolveDerivedCell });
  setFilteringDeps({
    resolveDerivedCell,
    shouldShowHierarchy: () => false,
    getVisibleColumnIndices: (st) => st.columnNames.map((_, i) => i),
  });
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

/** Builds a fresh product relation state with all rows in the filtered set. */
function buildProductState() {
  const data = JSON.parse(JSON.stringify(PRODUCTS_JSON));
  const resolved = resolveCols(data.columns);
  const st = {
    relation: data,
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    rel_options: data.rel_options,
  };
  // Avoid the hierarchy filter branch entirely for these focused tests.
  st.rel_options.show_hierarchy = false;
  // Seed filteredIndices = every row (empty filters → all rows pass).
  applyFilters(st);
  return st;
}

const REORDER = PRODUCTS_JSON ? Object.keys(PRODUCTS_JSON.columns).indexOf('reorder_point') : -1;
const LABEL = Object.keys(PRODUCTS_JSON.columns).indexOf('label');

/** Resolves the computed value of a derived cell. */
function derivedVal(st, rowIdx, colIdx) {
  const r = resolveDerivedCell(st, rowIdx, colIdx);
  return r ? r.value : undefined;
}

/* ------------------------------- sanity ----------------------------------- */

test('fixture: derived columns are recognised and compute expected values', () => {
  const st = buildProductState();
  assert.ok(REORDER >= 0 && LABEL >= 0, 'derived columns must exist in the demo');
  assert.equal(isDerivedColumn(st, REORDER), true);
  assert.equal(isDerivedColumn(st, LABEL), true);
  // reorder_point = min_stock * 2 ; first row has min_stock 10.
  assert.equal(derivedVal(st, 0, REORDER), 20);
  // label = "brand — name"
  assert.equal(derivedVal(st, 0, LABEL), 'Nestle — PURINA DOG Chow Adulto');
});

/* ------------------------------- sorting ---------------------------------- */

test('applySorting: ascending by a derived int column (reorder_point)', () => {
  const st = buildProductState();
  setSortCriteria(st, [{ column: REORDER, direction: 'asc' }]);
  applySorting(st);

  const sorted = getSortedIndices(st);
  assert.equal(sorted.length, 15);

  const vals = sorted.map((i) => derivedVal(st, i, REORDER));
  for (let i = 1; i < vals.length; i++) {
    assert.ok(vals[i - 1] <= vals[i], `not ascending at ${i}: ${vals[i - 1]} > ${vals[i]}`);
  }
  assert.equal(vals[0], 0);
  assert.equal(vals[vals.length - 1], 20);
});

test('applySorting: descending by a derived int column (reorder_point)', () => {
  const st = buildProductState();
  setSortCriteria(st, [{ column: REORDER, direction: 'desc' }]);
  applySorting(st);

  const vals = getSortedIndices(st).map((i) => derivedVal(st, i, REORDER));
  for (let i = 1; i < vals.length; i++) {
    assert.ok(vals[i - 1] >= vals[i], `not descending at ${i}: ${vals[i - 1]} < ${vals[i]}`);
  }
  assert.equal(vals[0], 20);
  assert.equal(vals[vals.length - 1], 0);
});

test('applySorting: ascending by a derived string column (label)', () => {
  const st = buildProductState();
  setSortCriteria(st, [{ column: LABEL, direction: 'asc', options: {} }]);
  applySorting(st);

  const labels = getSortedIndices(st).map((i) => derivedVal(st, i, LABEL));
  const collator = buildCollator({});
  for (let i = 1; i < labels.length; i++) {
    assert.ok(
      collator.compare(labels[i - 1], labels[i]) <= 0,
      `not collated-ascending at ${i}: "${labels[i - 1]}" > "${labels[i]}"`
    );
  }
  // All labels share the "Nestle — " prefix, so order follows the product name;
  // "Arroz…" (A) sorts first.
  assert.equal(labels[0], 'Nestle — Arroz de Marisco Longa Vida');
});

/* ------------------------------ filtering ---------------------------------- */

test('applyFilters: comparison gte on a derived int column (reorder_point)', () => {
  const st = buildProductState();
  setFilters(st, { [REORDER]: { type: 'criteria', criteria: { comparison: 'gte', value: 20 } } });
  applyFilters(st);

  const fi = getFilteredIndices(st);
  // Only rows with min_stock 10 reach reorder_point 20.
  assert.equal(fi.length, 9);
  for (const i of fi) {
    assert.ok(derivedVal(st, i, REORDER) >= 20);
  }
});

test('applyFilters: text "includes" on a derived string column (label)', () => {
  const st = buildProductState();
  setFilters(st, { [LABEL]: { type: 'criteria', criteria: { textOp: 'includes', textValue: 'purina' } } });
  applyFilters(st);

  const fi = getFilteredIndices(st);
  // Two products carry "Purina" in their name (case-insensitive match).
  assert.deepEqual(fi, [0, 1]);
});

/* --------------------------- unique values -------------------------------- */

test('getUniqueValuesForColumn: distinct computed values for a derived column', () => {
  const st = buildProductState();

  const reorderUnique = getUniqueValuesForColumn(REORDER, st);
  assert.deepEqual([...reorderUnique].sort((a, b) => a - b), [0, 10, 20]);

  // Every product has a distinct name, so every computed label is unique.
  const labelUnique = getUniqueValuesForColumn(LABEL, st);
  assert.equal(labelUnique.length, 15);
});

/* ------------------------------ statistics -------------------------------- */

test('calculateStatistics: min/max (and totals) over a derived int column', () => {
  const st = buildProductState();
  const stats = calculateStatistics(REORDER, st);

  assert.equal(stats.min, 0);
  assert.equal(stats.max, 20);
  assert.equal(stats.nonNull, 15);
  assert.equal(stats.total, 15);
  // 9×20 + 4×10 + 2×0 = 220
  assert.equal(stats.sum, 220);
});
