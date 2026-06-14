/**
 * Regression tests for MULTI-VALUE (list-returning) LOOKUP columns evaluated by
 * the unique-value, filtering and statistics engines.
 *
 * The companion suite `lookup-sort-filter-stats.test.js` locks in SINGLE-value
 * lookups (one linked record → one scalar). This suite covers the distinct code
 * path where a lookup pulls a LIST of values: the target attribute at the end of
 * the association path is itself multi-valued (`multiple: true`), so
 * `core/lookups.js#resolveLookupPath` returns an ARRAY rather than a scalar, and
 * `core/derived.js#resolveDerivedCell` hands that array straight to the views.
 *
 * Why this is a separate path: a multi-value lookup column carries `multiple:true`
 * on its own att, so `isMultiBehavior` (core/column-introspection.js) reports true
 * and `core/statistics.js` takes its FLATTEN branch — every row's resolved list is
 * unrolled into individual values before the per-value frequency/aggregate stats
 * are computed. A missing or mis-wired flatten step would silently aggregate whole
 * arrays (or array references) instead of the linked values they contain.
 *
 * Fixture: the real `product` demo relation carries a `main_category` association
 * (cardinality_max=1) → the `category` relation. We give `category` a multi-value
 * `tags` attribute (a list of strings) and add a lookup column `category_tags`
 * with path "main_category.tags" that pulls that list. Each product row points at
 * a known category so every resolved list is deterministic. The spread also
 * exercises the two list-specific empties:
 *   - a category whose `tags` list is EMPTY (resolves to [] → contributes nothing)
 *   - a product with NO related category (resolves to '' → the empty-lookup path)
 *
 * Engine behaviour locked in here (each handles the list coherently):
 *   - calculateStatistics  → FLATTENS every list and aggregates per linked value
 *     (this is the headline multi-value behaviour; values are counted across
 *     several different linked records, e.g. "pet" from two distinct categories).
 *   - getUniqueValuesForColumn → returns the distinct WHOLE lists (deduped by the
 *     shared category-row array reference), which is what feeds the values-filter.
 *   - applyFilters → text "includes" matches an individual tag as a substring of
 *     the list's joined form; a "values" filter matches a whole list, consistent
 *     with getUniqueValuesForColumn.
 *
 * Modules are wired with the same dependency-injection helpers the app uses at
 * bootstrap, so the tests exercise the production code paths end-to-end.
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
  setFilteringDeps,
  applyFilters,
  getUniqueValuesForColumn,
} from '../client/src/core/filtering.js';
import {
  setStatisticsDeps,
  calculateStatistics,
} from '../client/src/core/statistics.js';
import {
  setFilters,
  getFilteredIndices,
} from '../client/src/core/state.js';

/* ------------------------------ fixtures ---------------------------------- */

// Category ids (from CATEGORIES_JSON) mapped across the 15 product rows. The
// chosen categories carry multi-value `tags` lists (below). Two list-empties are
// exercised: category 3 has an EMPTY list, and the last two rows have NO related
// category at all.
//   4 → ["sweet","snack","treat"]  (4 rows)
//   5 → ["breakfast","grain"]      (3 rows)
//   1 → ["pet","food"]             (3 rows)
//   2 → ["pet"]                    (1 row)
//   3 → []  (empty list)           (2 rows)
//   (none)                         (2 rows — empty lookup → '')
const CATEGORY_BY_ROW = [4, 4, 4, 4, 5, 5, 5, 1, 1, 1, 2, 3, 3, null, null];

const TAGS_BY_CAT = {
  1: ['pet', 'food'],
  2: ['pet'],
  3: [],
  4: ['sweet', 'snack', 'treat'],
  5: ['breakfast', 'grain'],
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
 * Deep-clones the product relation, adds a multi-value `tags` attribute to the
 * cloned `category` relation, injects a `category_tags` lookup column on product
 * (path "main_category.tags", multiple: true) and rewrites each product row's
 * `main_category` cell to the deterministic mapping above.
 */
function buildEntities() {
  const product = JSON.parse(JSON.stringify(PRODUCTS_JSON));
  const category = JSON.parse(JSON.stringify(CATEGORIES_JSON));

  // Give category a real multi-value attribute and populate each category row.
  category.columns.tags = { attribute_kind: ['string'], name: 'Tags', multiple: true };
  const catIdIdx = Object.keys(category.columns).indexOf('id');
  for (const row of category.items) {
    const id = Number(row[catIdIdx]);
    row.push(TAGS_BY_CAT[id] || []);
  }

  // The lookup column mirrors the multi-ness of its target (multiple: true), so
  // isMultiBehavior reports true and the stats engine flattens the resolved list.
  product.columns.category_tags = {
    attribute_kind: ['lookup'],
    name: 'Category Tags',
    short_name: 'Tags',
    multiple: true,
    lookup: { path: 'main_category.tags', editable: false },
  };

  const mainCatIdx = Object.keys(product.columns).indexOf('main_category');
  for (let i = 0; i < product.items.length; i++) {
    const catId = CATEGORY_BY_ROW[i];
    product.items[i][mainCatIdx] = catId === null ? emptyAssocCell() : categoryAssocCell(catId);
  }
  return { product, category };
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
 * Builds a fresh product relation state (with the multi-value lookup column) and
 * wires every engine with the real dependency-injection helpers.
 */
function buildState() {
  const { product, category } = buildEntities();
  const all_entities = { product, category };

  setLookupDeps({ all_entities, isAssociationAtt, getAssociationConfig, resolveColumnKind, isAttObject });
  setDerivedDeps({ all_entities, getAtt, isLookupAtt, getLookupConfig, resolveLookupPath });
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
    rel_options: { ...product.rel_options, show_hierarchy: false },
  };
  // Seed filteredIndices = every row (empty filters → all rows pass).
  applyFilters(st);
  return st;
}

const TAGS_COL = Object.keys(buildEntities().product.columns).indexOf('category_tags');

/** Resolves the computed value of a derived/lookup cell. */
function lookupVal(st, rowIdx, colIdx) {
  const r = resolveDerivedCell(st, rowIdx, colIdx);
  return r ? r.value : undefined;
}

/** Expected resolved list for a given row index ('' for the no-related-record rows). */
function expectedList(rowIdx) {
  const catId = CATEGORY_BY_ROW[rowIdx];
  return catId === null ? '' : TAGS_BY_CAT[catId];
}

/* ------------------------------- sanity ----------------------------------- */

test('fixture: multi-value lookup is derived, multi-behaviour and pulls linked lists', () => {
  const st = buildState();
  assert.ok(TAGS_COL >= 0, 'multi-value lookup column must exist in the fixture');

  // Flows through the same unified derived path, always read-only.
  assert.equal(isDerivedColumn(st, TAGS_COL), true);
  const r = resolveDerivedCell(st, 0, TAGS_COL);
  assert.equal(r.kind, 'lookup');
  assert.equal(r.readonly, true);

  // The lookup column opts into multi-value behaviour (it carries multiple:true),
  // so the stats engine will flatten the resolved lists.
  const att = getAtt(st, TAGS_COL);
  assert.equal(isMultiBehavior(r.type, att), true);

  // Values are pulled across the association as LISTS.
  assert.deepEqual(lookupVal(st, 0, TAGS_COL), ['sweet', 'snack', 'treat']);
  assert.deepEqual(lookupVal(st, 7, TAGS_COL), ['pet', 'food']);
  assert.deepEqual(lookupVal(st, 10, TAGS_COL), ['pet']);
  // A linked category with an empty list resolves to an empty array (not garbage).
  assert.deepEqual(lookupVal(st, 11, TAGS_COL), []);
  // A row with no related record resolves to the empty-lookup value.
  assert.equal(lookupVal(st, 13, TAGS_COL), '');
});

test('fixture: rows pointing at the same category share one resolved list reference', () => {
  const st = buildState();
  // Rows 0..3 all point at category 4; resolveLookupPath returns the same
  // category-row array, which is what lets getUniqueValuesForColumn dedupe lists.
  const a = lookupVal(st, 0, TAGS_COL);
  const b = lookupVal(st, 3, TAGS_COL);
  assert.equal(a, b, 'same-category rows must share the resolved list reference');
});

/* ------------------------------ statistics -------------------------------- */

test('calculateStatistics: flattens every linked list before aggregating', () => {
  const st = buildState();
  const stats = calculateStatistics(TAGS_COL, st);

  // The column behaves as multi-value, so totals count flattened values, not rows.
  assert.equal(stats.isMulti, true);

  // Flattened value count across all 15 rows:
  //   sweet/snack/treat ×4, breakfast/grain ×3, pet/food (cat1 ×3) + pet (cat2 ×1),
  //   empty-list rows contribute nothing, the two no-related rows contribute '' each.
  //   = 12 + 6 + (6 + 1) + 0 + 2 = 27
  assert.equal(stats.total, 27);
  assert.equal(stats.nonNull, 27);
  assert.equal(stats.nullCount, 0);

  // Distinct flattened values: 7 tags + the empty '' from the no-related rows.
  assert.equal(stats.uniqueCount, 8);
});

test('calculateStatistics: aggregates a value across several different linked records', () => {
  const st = buildState();
  const stats = calculateStatistics(TAGS_COL, st);

  // "pet" appears in TWO distinct linked categories (Dog Food ×3 rows + Cat Food
  // ×1 row) → it must aggregate to 4, proving cross-record flattening works.
  const pet = stats.topValues.find(([v]) => v === 'pet');
  assert.ok(pet, '"pet" must appear in the top values');
  assert.equal(pet[1], 4);

  // Top-5 frequencies are deterministic: four tags tie at 4, then a tag at 3.
  assert.deepEqual(stats.topValues.map(([, c]) => c), [4, 4, 4, 4, 3]);
});

/* --------------------------- unique values -------------------------------- */

test('getUniqueValuesForColumn: returns the distinct WHOLE linked lists', () => {
  const st = buildState();
  const unique = getUniqueValuesForColumn(TAGS_COL, st);

  // Six distinct resolved values: the empty list [] (category 3, shared ref), the
  // empty '' (no related record) and the four distinct tag lists. Whole lists are
  // returned (not flattened) — this is exactly what the values-filter consumes.
  assert.deepEqual(unique, [
    [],
    '',
    ['breakfast', 'grain'],
    ['pet'],
    ['pet', 'food'],
    ['sweet', 'snack', 'treat'],
  ]);
});

/* ------------------------------ filtering ---------------------------------- */

test('applyFilters: text "includes" matches a tag inside the linked lists', () => {
  const st = buildState();
  setFilters(st, { [TAGS_COL]: { type: 'criteria', criteria: { textOp: 'includes', textValue: 'pet' } } });
  applyFilters(st);

  const fi = getFilteredIndices(st);
  // "pet" appears in Dog Food (rows 7-9) and Cat Food (row 10): matched across
  // two different linked lists via substring of the joined representation.
  assert.deepEqual(fi, [7, 8, 9, 10]);
});

test('applyFilters: text "includes" on a tag present in only one linked list', () => {
  const st = buildState();
  setFilters(st, { [TAGS_COL]: { type: 'criteria', criteria: { textOp: 'includes', textValue: 'food' } } });
  applyFilters(st);

  const fi = getFilteredIndices(st);
  // "food" only appears in Dog Food's list (rows 7-9).
  assert.deepEqual(fi, [7, 8, 9]);
});

test('applyFilters: a "values" filter matches a whole linked list', () => {
  const st = buildState();
  // A value taken from getUniqueValuesForColumn (a whole list) selects the rows
  // whose resolved list equals it — consistent with the unique-values feed.
  setFilters(st, { [TAGS_COL]: { type: 'values', values: [['pet', 'food']] } });
  applyFilters(st);

  const fi = getFilteredIndices(st);
  assert.deepEqual(fi, [7, 8, 9]);
});

/* ------------- target-kind multi (multi-ness from the TARGET att) ---------- */

/*
 * The fixture above gets its multi-ness from the lookup column's OWN att
 * (multiple: true). This second fixture covers the distinct path where the
 * lookup column carries NO `multiple` flag — the list-valued behaviour comes
 * purely from the TARGET attribute's kind being `multi_string`. In that case the
 * resolved presentation type reads as 'multi_string', so the statistics engine
 * must still resolve the underlying base type ('string') before choosing the
 * aggregation; otherwise the per-value breakdown (unique count / top values)
 * silently comes back empty even though the flattened COUNT is correct.
 */
function buildTargetKindEntities(targetKind = 'multi_string', valuesByCat = TAGS_BY_CAT) {
  const product = JSON.parse(JSON.stringify(PRODUCTS_JSON));
  const category = JSON.parse(JSON.stringify(CATEGORIES_JSON));

  // Multi-ness lives ENTIRELY in the target attribute's kind (e.g. multi_string,
  // multi_int, multi_date), NOT in a `multiple` flag.
  category.columns.tags = { attribute_kind: [targetKind], name: 'Tags' };
  const catIdIdx = Object.keys(category.columns).indexOf('id');
  for (const row of category.items) {
    const id = Number(row[catIdIdx]);
    row.push(valuesByCat[id] || []);
  }

  // The lookup column itself is NOT flagged multiple: its multi behaviour is
  // inherited from the resolved target type (e.g. 'multi_string').
  product.columns.category_tags = {
    attribute_kind: ['lookup'],
    name: 'Category Tags',
    short_name: 'Tags',
    lookup: { path: 'main_category.tags', editable: false },
  };

  const mainCatIdx = Object.keys(product.columns).indexOf('main_category');
  for (let i = 0; i < product.items.length; i++) {
    const catId = CATEGORY_BY_ROW[i];
    product.items[i][mainCatIdx] = catId === null ? emptyAssocCell() : categoryAssocCell(catId);
  }
  return { product, category };
}

function buildTargetKindState(targetKind = 'multi_string', valuesByCat = TAGS_BY_CAT) {
  const { product, category } = buildTargetKindEntities(targetKind, valuesByCat);
  const all_entities = { product, category };

  setLookupDeps({ all_entities, isAssociationAtt, getAssociationConfig, resolveColumnKind, isAttObject });
  setDerivedDeps({ all_entities, getAtt, isLookupAtt, getLookupConfig, resolveLookupPath });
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
    rel_options: { ...product.rel_options, show_hierarchy: false },
  };
  return st;
}

const TK_TAGS_COL = Object.keys(buildTargetKindEntities().product.columns).indexOf('category_tags');

test('target-kind multi: resolved type is multi_string and behaves as multi without a multiple flag', () => {
  const st = buildTargetKindState();
  const r = resolveDerivedCell(st, 0, TK_TAGS_COL);
  // The presentation type comes straight from the target attribute's kind.
  assert.equal(r.type, 'multi_string');
  // The lookup column carries no `multiple` flag of its own...
  const att = getAtt(st, TK_TAGS_COL);
  assert.notEqual(att.multiple, true);
  // ...yet it still behaves as multi because the resolved type is multi_*.
  assert.equal(isMultiBehavior(r.type, att), true);
});

test('target-kind multi: statistics produce a non-empty per-value breakdown', () => {
  const st = buildTargetKindState();
  const stats = calculateStatistics(TK_TAGS_COL, st);

  // Flattening works regardless of where the multi-ness comes from.
  assert.equal(stats.isMulti, true);
  assert.equal(stats.total, 27);
  assert.equal(stats.nonNull, 27);

  // The headline of this regression: the string branch must be reached even
  // though the raw type is 'multi_string', so the breakdown is NOT empty.
  assert.equal(stats.uniqueCount, 8);
  assert.ok(Array.isArray(stats.topValues) && stats.topValues.length > 0);

  // Same cross-record aggregation as the multiple-flag fixture: "pet" spans two
  // distinct linked categories → 4.
  const pet = stats.topValues.find(([v]) => v === 'pet');
  assert.ok(pet, '"pet" must appear in the top values');
  assert.equal(pet[1], 4);
  assert.deepEqual(stats.topValues.map(([, c]) => c), [4, 4, 4, 4, 3]);
});

/* ------- target-kind multi for the numeric and date base types ------------- */

/*
 * The string case above proves the base-type collapse reaches the STRING branch.
 * These two fixtures lock in the other base types that travel the exact same
 * code path: a lookup with NO `multiple` flag whose multi-ness comes purely from
 * the target attribute's kind being `multi_int` / `multi_date`. Without the
 * `type = getMultiBaseType(type)` collapse in statistics.js the raw type would
 * read as 'multi_int' / 'multi_date', skip the numeric / date branches, and the
 * per-value breakdown (min/max/mean for numbers, min/max/mode for dates) would
 * silently come back empty even though the flattened COUNT is correct.
 *
 * Both reuse CATEGORY_BY_ROW (so two rows have NO related record → '' empties):
 *   - numeric: Number('') === 0 is NOT NaN, so the two empties coerce to 0 and
 *     are counted (mirrors how the string fixture counts '' as a unique value).
 *   - date:    new Date('') is NaN, so the two empties drop out of the numeric
 *     date series; they still count toward the flattened total.
 */
const INTS_BY_CAT = {
  1: [10, 20], // 3 rows
  2: [10],     // 1 row  → 10 spans cat1+cat2 (cross-record aggregation)
  3: [],       // 2 rows (empty list)
  4: [5, 15, 25], // 4 rows
  5: [30, 40],    // 3 rows
};

const DATES_BY_CAT = {
  1: ['2020-01-10', '2020-06-15'], // 3 rows
  2: ['2020-01-10'],               // 1 row → 2020-01-10 spans cat1+cat2
  3: [],                           // 2 rows (empty list)
  4: ['2019-03-01', '2019-07-04', '2019-12-25'], // 4 rows
  5: ['2021-02-14', '2021-08-30'],               // 3 rows
};

test('target-kind multi (int): resolved type is multi_int and behaves as multi without a multiple flag', () => {
  const st = buildTargetKindState('multi_int', INTS_BY_CAT);
  const r = resolveDerivedCell(st, 0, TK_TAGS_COL);
  // The presentation type comes straight from the target attribute's kind.
  assert.equal(r.type, 'multi_int');
  const att = getAtt(st, TK_TAGS_COL);
  assert.notEqual(att.multiple, true);
  assert.equal(isMultiBehavior(r.type, att), true);
  // The base type used by the numeric branch is recovered from the multi_ prefix.
  assert.equal(getMultiBaseType(r.type), 'int');
});

test('target-kind multi (int): statistics reach the numeric branch (non-empty min/max/mean)', () => {
  const st = buildTargetKindState('multi_int', INTS_BY_CAT);
  const stats = calculateStatistics(TK_TAGS_COL, st);

  // Flattening works regardless of where the multi-ness comes from.
  assert.equal(stats.isMulti, true);
  assert.equal(stats.total, 27);
  assert.equal(stats.nonNull, 27);

  // The headline: the NUMERIC branch must be reached even though the raw type is
  // 'multi_int', so descriptive numeric stats are produced (not empty).
  assert.equal(typeof stats.min, 'number');
  assert.equal(typeof stats.max, 'number');
  assert.equal(typeof stats.mean, 'number');

  // The largest linked value is 40; the two no-related-record rows coerce ('' →
  // 0) and pull the minimum down to 0, so sum still counts every flattened value.
  assert.equal(stats.max, 40);
  assert.equal(stats.min, 0);
  // sum = (5+15+25)*4 + (30+40)*3 + (10+20)*3 + 10 + 0*2 = 490
  assert.equal(stats.sum, 490);
  assert.ok(Math.abs(stats.mean - 490 / 27) < 1e-9);
});

test('target-kind multi (date): resolved type is multi_date and behaves as multi without a multiple flag', () => {
  const st = buildTargetKindState('multi_date', DATES_BY_CAT);
  const r = resolveDerivedCell(st, 0, TK_TAGS_COL);
  assert.equal(r.type, 'multi_date');
  const att = getAtt(st, TK_TAGS_COL);
  assert.notEqual(att.multiple, true);
  assert.equal(isMultiBehavior(r.type, att), true);
  // The base type used by the date branch is recovered from the multi_ prefix.
  assert.equal(getMultiBaseType(r.type), 'date');
});

test('target-kind multi (date): statistics reach the date branch (non-empty min/max/mode)', () => {
  const st = buildTargetKindState('multi_date', DATES_BY_CAT);
  const stats = calculateStatistics(TK_TAGS_COL, st);

  // Flattening counts every linked value (the two empties count toward the total
  // but drop out of the numeric date series because new Date('') is NaN).
  assert.equal(stats.isMulti, true);
  assert.equal(stats.total, 27);
  assert.equal(stats.nonNull, 27);

  // The headline: the DATE branch must be reached even though the raw type is
  // 'multi_date', so temporal extremes and a non-empty mode are produced.
  assert.equal(stats.min, '2019-03-01');
  assert.equal(stats.max, '2021-08-30');
  assert.ok(Array.isArray(stats.mode) && stats.mode.length > 0);

  // Cross-record aggregation: 2020-01-10 spans cat1 (×3 rows) + cat2 (×1 row) →
  // its frequency of 4 ties for the mode, proving values are flattened across
  // several different linked records before the breakdown is computed.
  assert.ok(stats.mode.includes('2020-01-10'), 'shared date must be among the modes');
});

/* ------------- target-kind multi for the boolean base type ----------------- */

/*
 * The int/date cases above prove the base-type collapse reaches the numeric and
 * date branches. This fixture locks in the remaining base type that travels the
 * same code path: a lookup with NO `multiple` flag whose multi-ness comes purely
 * from the target attribute's kind being `multi_boolean`. Without the
 * `type = getMultiBaseType(type)` collapse in statistics.js the raw type would
 * read as 'multi_boolean', skip the boolean branch, and the true/false breakdown
 * (trueCount / falseCount / truePercent) would silently come back empty even
 * though the flattened COUNT is correct.
 *
 * Reuses CATEGORY_BY_ROW (so two rows have NO related record → '' empties). In
 * the boolean branch the coercion is `v === true ? 'true' : 'false'`, so the two
 * '' empties count as 'false' (they still count toward the flattened total),
 * mirroring how the string fixture counts '' as a value.
 */
const BOOLS_BY_CAT = {
  1: [true, false],         // 3 rows → `true` spans cat1+cat2
  2: [true],                // 1 row
  3: [],                    // 2 rows (empty list)
  4: [true, true, false],   // 4 rows
  5: [false, true],         // 3 rows
};

test('target-kind multi (bool): resolved type is multi_boolean and behaves as multi without a multiple flag', () => {
  const st = buildTargetKindState('multi_boolean', BOOLS_BY_CAT);
  const r = resolveDerivedCell(st, 0, TK_TAGS_COL);
  assert.equal(r.type, 'multi_boolean');
  const att = getAtt(st, TK_TAGS_COL);
  assert.notEqual(att.multiple, true);
  assert.equal(isMultiBehavior(r.type, att), true);
  // The base type used by the boolean branch is recovered from the multi_ prefix.
  assert.equal(getMultiBaseType(r.type), 'boolean');
});

test('target-kind multi (bool): statistics reach the boolean branch (non-empty true/false breakdown)', () => {
  const st = buildTargetKindState('multi_boolean', BOOLS_BY_CAT);
  const stats = calculateStatistics(TK_TAGS_COL, st);

  // Flattening counts every linked value (the two empties count toward the total
  // and coerce to 'false' in the boolean branch).
  assert.equal(stats.isMulti, true);
  assert.equal(stats.total, 27);
  assert.equal(stats.nonNull, 27);

  // The headline: the BOOLEAN branch must be reached even though the raw type is
  // 'multi_boolean', so the true/false breakdown is produced (not empty).
  //   true  = cat4 (true×2 ×4) + cat5 (true ×3) + cat1 (true ×3) + cat2 (true ×1) = 15
  //   false = cat4 (false ×4)  + cat5 (false ×3) + cat1 (false ×3) + 2 empties    = 12
  assert.equal(stats.trueCount, 15);
  assert.equal(stats.falseCount, 12);
  assert.equal(stats.trueCount + stats.falseCount, stats.nonNull);
  assert.equal(stats.truePercent, '55.6');
  assert.equal(stats.falsePercent, '44.4');
});

/* --------------------- self-check of the fixture mapping -------------------- */

test('fixture: every row resolves to its mapped linked list', () => {
  const st = buildState();
  for (let i = 0; i < st.relation.items.length; i++) {
    const expected = expectedList(i);
    if (Array.isArray(expected)) {
      assert.deepEqual(lookupVal(st, i, TAGS_COL), expected, `row ${i} list mismatch`);
    } else {
      assert.equal(lookupVal(st, i, TAGS_COL), expected, `row ${i} empty-lookup mismatch`);
    }
  }
});
