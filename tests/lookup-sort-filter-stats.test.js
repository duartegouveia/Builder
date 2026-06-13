/**
 * Regression tests for evaluation of LOOKUP (calculated) columns by the
 * sorting, filtering, unique-value and statistics engines.
 *
 * A lookup column is a derived column whose value is NOT authored as a function
 * or expression — it is pulled by following an association chain to another
 * relation (core/lookups.js#resolveLookupPath). Like function/expression derived
 * columns, a lookup stores NO raw cell value in `relation.items`; every view must
 * resolve it at read time through the SAME unified entry point as the other
 * derived kinds: `core/derived.js#resolveDerivedCell`.
 *
 * That shared read-time path means sorting/filtering/stats on a lookup column are
 * exactly as easy to silently regress as on a function/expression derived column
 * (a missing `resolveDerivedCell` wiring would just read `undefined` from the row
 * array and sort/filter/aggregate garbage). The companion suite
 * `derived-sort-filter-stats.test.js` locks in the function/expression branch;
 * this suite locks in the lookup branch.
 *
 * Fixture: the real `product` demo relation (PRODUCTS_JSON) carries a
 * `main_category` association → the `category` relation (CATEGORIES_JSON). We add
 * a lookup column `category_name` with path "main_category.name" and point each
 * product row at a known category, so every resolved value is deterministic. One
 * row is left with no related record to exercise the empty-lookup path too.
 *
 * The modules are wired with the same dependency-injection helpers the app uses
 * at bootstrap (setLookupDeps + setDerivedDeps + sorting/filtering/statistics),
 * so the tests exercise the production code paths end-to-end, not stand-ins.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { PRODUCTS_JSON, CATEGORIES_JSON } from '../client/src/entities_as_json.js';
import { DEFAULT_ATT } from '../client/src/core/constants.js';
import {
  resolveColumnKind,
  isAttObject,
  getAtt,
  isMultiBehavior,
  getMultiBaseType,
} from '../client/src/core/column-introspection.js';
import {
  isAssociationAtt,
  getAssociationConfig,
} from '../client/src/core/associations.js';
import {
  setLookupDeps,
  isLookupAtt,
  getLookupConfig,
  resolveLookupPath,
} from '../client/src/core/lookups.js';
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

/* ------------------------------ fixtures ---------------------------------- */

// Category ids (from CATEGORIES_JSON) used to build a deterministic spread of
// resolved lookup values across the 15 product rows.
//   4 → "Chocolate"   (6 rows)
//   5 → "Cereals"     (4 rows)
//   1 → "Dog Food"    (3 rows)
//   2 → "Cat Food"    (1 row)
//   (none)            (1 row — no related record selected → empty value)
const CATEGORY_BY_ROW = [4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 1, 1, 1, 2, null];

const CATEGORY_NAME_BY_ID = {
  1: 'Dog Food',
  2: 'Cat Food',
  4: 'Chocolate',
  5: 'Cereals',
};

/** Builds a populated association cell (the nested association relation) pointing at a category id. */
function categoryAssocCell(catId) {
  return {
    pot: 'relation', guid: '', name: '',
    columns: { id: 'id', entity: 'string', foreign_key: 'string' },
    rel_options: { editable: false },
    items: [['-1', 'category', String(catId)]],
  };
}

/** Builds an empty association cell (no related record selected). */
function emptyAssocCell() {
  return {
    pot: 'relation', guid: '', name: '',
    columns: { id: 'id', entity: 'string', foreign_key: 'string' },
    rel_options: { editable: false },
    items: [],
  };
}

/**
 * Deep-clones the product relation, injects a `category_name` lookup column
 * (path "main_category.name") and rewrites each row's `main_category` cell to the
 * deterministic category mapping above.
 */
function buildProductRelationWithLookup() {
  const product = JSON.parse(JSON.stringify(PRODUCTS_JSON));
  // Add the lookup column AFTER the existing columns (keeps main_category at the
  // same positional index the item arrays already use).
  product.columns.category_name = {
    attribute_kind: ['lookup'],
    name: 'Category Name',
    short_name: 'Cat',
    lookup: { path: 'main_category.name', editable: false },
  };

  const mainCatIdx = Object.keys(product.columns).indexOf('main_category');
  for (let i = 0; i < product.items.length; i++) {
    const catId = CATEGORY_BY_ROW[i];
    product.items[i][mainCatIdx] = catId === null ? emptyAssocCell() : categoryAssocCell(catId);
  }
  return product;
}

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
 * Builds a fresh product relation state (with the lookup column) and wires every
 * engine with the real dependency-injection helpers. The lookup resolver needs
 * the `category` counterpart entity in its registry.
 */
function buildLookupState() {
  const product = buildProductRelationWithLookup();
  const category = JSON.parse(JSON.stringify(CATEGORIES_JSON));
  const all_entities = { product, category };

  // lookups.js resolves the association chain at render time.
  setLookupDeps({ all_entities, isAssociationAtt, getAssociationConfig, resolveColumnKind, isAttObject });

  // derived.js classifies/evaluates the lookup column and delegates to lookups.js.
  setDerivedDeps({ all_entities, getAtt, isLookupAtt, getLookupConfig, resolveLookupPath });

  // sorting/filtering route a derived cell through resolveDerivedCell; with no
  // quick-search dep the internal quick-search wrapper is a no-op pass-through.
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

  const resolved = resolveCols(product.columns);
  const st = {
    relation: product,
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    rel_options: product.rel_options,
  };
  // Avoid the hierarchy filter branch entirely for these focused tests.
  st.rel_options.show_hierarchy = false;
  // Seed filteredIndices = every row (empty filters → all rows pass).
  applyFilters(st);
  return st;
}

const CAT_NAME = Object.keys(buildProductRelationWithLookup().columns).indexOf('category_name');

/** Resolves the computed value of a derived/lookup cell. */
function lookupVal(st, rowIdx, colIdx) {
  const r = resolveDerivedCell(st, rowIdx, colIdx);
  return r ? r.value : undefined;
}

/** Expected resolved value for a given row index (empty string for the no-related-record row). */
function expectedVal(rowIdx) {
  const catId = CATEGORY_BY_ROW[rowIdx];
  return catId === null ? '' : CATEGORY_NAME_BY_ID[catId];
}

/* ------------------------------- sanity ----------------------------------- */

test('fixture: lookup column is recognised as derived and resolves linked values', () => {
  const st = buildLookupState();
  assert.ok(CAT_NAME >= 0, 'lookup column must exist in the fixture');
  // A lookup column flows through the same unified derived path.
  assert.equal(isDerivedColumn(st, CAT_NAME), true);
  const r = resolveDerivedCell(st, 0, CAT_NAME);
  assert.equal(r.kind, 'lookup');
  assert.equal(r.readonly, true);
  // The presentation type comes from the target attribute (category.name = string).
  assert.equal(r.type, 'string');
  // Values are pulled across the association: row 0 → Chocolate, row 13 → Cat Food.
  assert.equal(lookupVal(st, 0, CAT_NAME), 'Chocolate');
  assert.equal(lookupVal(st, 13, CAT_NAME), 'Cat Food');
  // The no-related-record row resolves to an empty value (not undefined garbage).
  assert.equal(lookupVal(st, 14, CAT_NAME), '');
});

/* ------------------------------- sorting ---------------------------------- */

test('applySorting: ascending by a lookup string column (category_name)', () => {
  const st = buildLookupState();
  setSortCriteria(st, [{ column: CAT_NAME, direction: 'asc', options: {} }]);
  applySorting(st);

  const sorted = getSortedIndices(st);
  assert.equal(sorted.length, 15);

  const vals = sorted.map((i) => lookupVal(st, i, CAT_NAME));
  const collator = buildCollator({});
  for (let i = 1; i < vals.length; i++) {
    assert.ok(
      collator.compare(vals[i - 1], vals[i]) <= 0,
      `not collated-ascending at ${i}: "${vals[i - 1]}" > "${vals[i]}"`
    );
  }
  // Empty (no related record) sorts first; "Dog Food" sorts last.
  assert.equal(vals[0], '');
  assert.equal(vals[vals.length - 1], 'Dog Food');
});

test('applySorting: descending by a lookup string column (category_name)', () => {
  const st = buildLookupState();
  setSortCriteria(st, [{ column: CAT_NAME, direction: 'desc', options: {} }]);
  applySorting(st);

  const vals = getSortedIndices(st).map((i) => lookupVal(st, i, CAT_NAME));
  const collator = buildCollator({});
  for (let i = 1; i < vals.length; i++) {
    assert.ok(
      collator.compare(vals[i - 1], vals[i]) >= 0,
      `not collated-descending at ${i}: "${vals[i - 1]}" < "${vals[i]}"`
    );
  }
  assert.equal(vals[0], 'Dog Food');
  assert.equal(vals[vals.length - 1], '');
});

/* ------------------------------ filtering ---------------------------------- */

test('applyFilters: text "includes" on a lookup string column (category_name)', () => {
  const st = buildLookupState();
  setFilters(st, { [CAT_NAME]: { type: 'criteria', criteria: { textOp: 'includes', textValue: 'choc' } } });
  applyFilters(st);

  const fi = getFilteredIndices(st);
  // Six products resolve to "Chocolate" (case-insensitive match).
  assert.deepEqual(fi, [0, 1, 2, 3, 4, 5]);
  for (const i of fi) assert.equal(lookupVal(st, i, CAT_NAME), 'Chocolate');
});

test('applyFilters: text "includes" matching across two linked categories', () => {
  const st = buildLookupState();
  setFilters(st, { [CAT_NAME]: { type: 'criteria', criteria: { textOp: 'includes', textValue: 'food' } } });
  applyFilters(st);

  const fi = getFilteredIndices(st);
  // "Dog Food" (rows 10-12) and "Cat Food" (row 13) carry "Food".
  assert.deepEqual(fi, [10, 11, 12, 13]);
});

test('applyFilters: values filter on a lookup column (criteria via values list)', () => {
  const st = buildLookupState();
  setFilters(st, { [CAT_NAME]: { type: 'values', values: ['Cereals'] } });
  applyFilters(st);

  const fi = getFilteredIndices(st);
  // Four products resolve to "Cereals".
  assert.deepEqual(fi, [6, 7, 8, 9]);
});

/* --------------------------- unique values -------------------------------- */

test('getUniqueValuesForColumn: distinct resolved values for a lookup column', () => {
  const st = buildLookupState();
  const unique = getUniqueValuesForColumn(CAT_NAME, st);
  // Four distinct category names plus the empty (no-related-record) value.
  assert.deepEqual(unique, ['', 'Cat Food', 'Cereals', 'Chocolate', 'Dog Food']);
});

/* ------------------------------ statistics -------------------------------- */

test('calculateStatistics: string stats over a lookup column reflect resolved values', () => {
  const st = buildLookupState();
  const stats = calculateStatistics(CAT_NAME, st);

  // Every row resolves to a (possibly empty) string value — none are null.
  assert.equal(stats.total, 15);
  assert.equal(stats.nonNull, 15);
  assert.equal(stats.nullCount, 0);
  // Distinct resolved values: Chocolate, Cereals, Dog Food, Cat Food, "".
  assert.equal(stats.uniqueCount, 5);
  // "Chocolate" is the most frequent resolved value (6 rows).
  assert.deepEqual(stats.topValues[0], ['Chocolate', 6]);
});

/* --------------------- self-check of the fixture mapping -------------------- */

test('fixture: every row resolves to its mapped category value', () => {
  const st = buildLookupState();
  for (let i = 0; i < st.relation.items.length; i++) {
    assert.equal(lookupVal(st, i, CAT_NAME), expectedVal(i), `row ${i} lookup value mismatch`);
  }
});
