/**
 * Regression tests for EXPORT of CALCULATED (derived) and LOOKUP columns to
 * CSV and JSON.
 *
 * Calculated columns store NO raw cell value in `relation.items` — their slot in
 * the positional row array is simply `undefined`. They are resolved at read time
 * through the unified entry point `core/derived.js#resolveDerivedCell` (expression
 * / function derived columns) or by following an association chain
 * (`core/lookups.js#resolveLookupPath`, also routed through `resolveDerivedCell`).
 *
 * Sorting/filtering/stats already route through that resolver (see
 * `derived-sort-filter-stats.test.js` and `lookup-sort-filter-stats.test.js`).
 * The data-export path (`data/export.js`) must do the same: if it read the raw
 * row arrays directly, every exported file would silently carry a blank/garbage
 * value for these columns. `getExportItems` materializes each row through the
 * resolver before handing it to the format serializers, so this suite locks that
 * in for the two formats that round-trip structured values: CSV and Firebase JSON.
 *
 * Fixture: the real `product` demo relation already carries two derived columns —
 *   - `label`          — a function-mode derived string  ("brand — name")
 *   - `reorder_point`  — an expression-mode derived int   (min_stock * 2)
 * We additionally inject a `category_name` LOOKUP column (path
 * "main_category.name") and point each product row at a known category, leaving
 * one row with no related record to exercise the empty-lookup export path.
 *
 * The engines are wired with the same dependency-injection helpers the app uses
 * at bootstrap, so the tests exercise the production export path end-to-end.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { PRODUCTS_JSON, CATEGORIES_JSON } from '../client/src/entities_as_json.js';
import { DEFAULT_ATT } from '../client/src/core/constants.js';
import {
  resolveColumnKind,
  isAttObject,
  getAtt,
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
} from '../client/src/core/derived.js';
import {
  getExportItems,
  exportToCSV,
  exportToFirebaseJSON,
  exportToExcelXML,
  exportToSQL,
  exportToCassandraCQL,
} from '../client/src/data/export.js';

/* ------------------------------ fixtures ---------------------------------- */

// Category ids (from CATEGORIES_JSON) used to build a deterministic spread of
// resolved lookup values across the 15 product rows. The last row carries no
// related record (→ empty lookup value).
//   4 → "Chocolate"   5 → "Cereals"   1 → "Dog Food"   2 → "Cat Food"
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
 * Builds a fresh product relation state (with lookup + derived columns) and wires
 * the lookup and derived engines with the real dependency-injection helpers.
 */
function buildExportState() {
  const product = buildProductRelationWithLookup();
  const category = JSON.parse(JSON.stringify(CATEGORIES_JSON));
  const all_entities = { product, category };

  setLookupDeps({ all_entities, isAssociationAtt, getAssociationConfig, resolveColumnKind, isAttObject });
  setDerivedDeps({ all_entities, getAtt, isLookupAtt, getLookupConfig, resolveLookupPath });

  const resolved = resolveCols(product.columns);
  return {
    relation: product,
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    rel_options: product.rel_options,
  };
}

const COLS = Object.keys(buildProductRelationWithLookup().columns);
const ID = COLS.indexOf('id');
const LABEL = COLS.indexOf('label');
const REORDER = COLS.indexOf('reorder_point');
const CAT_NAME = COLS.indexOf('category_name');

/** Expected resolved lookup value for a given row index ('' for the no-related-record row). */
function expectedCategory(rowIdx) {
  const catId = CATEGORY_BY_ROW[rowIdx];
  return catId === null ? '' : CATEGORY_NAME_BY_ID[catId];
}

/**
 * Minimal parser for the semicolon-delimited CSV produced by exportToCSV.
 * Handles double-quoted fields with "" escaping and embedded ; , \n.
 */
function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ';') {
      row.push(field); field = '';
    } else if (c === '\n') {
      row.push(field); field = ''; rows.push(row); row = [];
    } else {
      field += c;
    }
  }
  row.push(field); rows.push(row);
  return rows;
}

/* ------------------------------- sanity ----------------------------------- */

test('fixture: derived + lookup columns exist in the export fixture', () => {
  assert.ok(LABEL >= 0 && REORDER >= 0 && CAT_NAME >= 0, 'derived + lookup columns must exist');
  // The raw row arrays carry NO slot for these calculated columns.
  const st = buildExportState();
  const rawRow = st.relation.items[0];
  assert.equal(rawRow[LABEL], undefined);
  assert.equal(rawRow[REORDER], undefined);
});

/* ----------------------------- materialization ---------------------------- */

test('getExportItems: resolves derived + lookup columns into the row arrays', () => {
  const st = buildExportState();
  const { items, columnNames } = getExportItems(st, 'all');

  assert.equal(items.length, 15);
  assert.equal(columnNames[CAT_NAME], 'category_name');

  // Function-derived (label) and expression-derived (reorder_point) row 0.
  assert.equal(items[0][LABEL], 'Nestle — PURINA DOG Chow Adulto');
  assert.equal(items[0][REORDER], 20);

  // Lookup resolves across the association for every row...
  for (let i = 0; i < items.length; i++) {
    assert.equal(items[i][CAT_NAME], expectedCategory(i), `row ${i} lookup mismatch`);
  }
  // ...including the no-related-record row → empty value, NOT undefined garbage.
  assert.equal(items[14][CAT_NAME], '');
  assert.notEqual(items[14][CAT_NAME], undefined);
});

/* --------------------------------- CSV ------------------------------------ */

test('exportToCSV: derived + lookup columns carry resolved values, not blanks', () => {
  const st = buildExportState();
  const { items, columnNames } = getExportItems(st, 'all');
  const csv = exportToCSV(items, columnNames);
  const rows = parseCSV(csv);

  // Header + 15 data rows.
  assert.equal(rows.length, 16);
  const header = rows[0];
  assert.equal(header[LABEL], 'label');
  assert.equal(header[REORDER], 'reorder_point');
  assert.equal(header[CAT_NAME], 'category_name');

  // Row 0 (CSV row index 1): resolved derived + lookup values.
  assert.equal(rows[1][LABEL], 'Nestle — PURINA DOG Chow Adulto');
  assert.equal(rows[1][REORDER], '20');
  assert.equal(rows[1][CAT_NAME], 'Chocolate');

  // Every data row's lookup cell matches its mapped category (empty for last row).
  for (let i = 0; i < 15; i++) {
    assert.equal(rows[i + 1][CAT_NAME], expectedCategory(i), `csv row ${i} lookup mismatch`);
    assert.notEqual(rows[i + 1][LABEL], '', `csv row ${i} label must not be blank`);
    assert.notEqual(rows[i + 1][REORDER], '', `csv row ${i} reorder must not be blank`);
  }
  // The no-related-record row exports an EMPTY lookup cell (not "undefined").
  assert.equal(rows[15][CAT_NAME], '');
});

/* --------------------------------- JSON ----------------------------------- */

test('exportToFirebaseJSON: derived + lookup columns carry resolved values', () => {
  const st = buildExportState();
  const { items, columnNames } = getExportItems(st, 'all');
  const json = JSON.parse(exportToFirebaseJSON(items, columnNames, 'product'));

  const docs = json.product;
  assert.ok(docs && typeof docs === 'object');
  assert.equal(Object.keys(docs).length, 15);

  // Each doc is keyed by its id (first column). Build an id→row index map.
  for (let i = 0; i < items.length; i++) {
    const id = String(items[i][ID]);
    const doc = docs[id];
    assert.ok(doc, `missing exported doc for id ${id}`);

    // Derived columns serialize as their resolved (typed) values.
    assert.equal(doc.reorder_point, items[i][REORDER]);
    assert.equal(typeof doc.reorder_point, 'number');
    assert.equal(doc.label, items[i][LABEL]);
    assert.notEqual(doc.label, undefined);

    // Lookup column serializes the resolved linked value.
    assert.equal(doc.category_name, expectedCategory(i), `json row ${i} lookup mismatch`);
  }

  // Row 0 spot-check.
  const row0Id = String(items[0][ID]);
  assert.equal(docs[row0Id].reorder_point, 20);
  assert.equal(docs[row0Id].label, 'Nestle — PURINA DOG Chow Adulto');
  assert.equal(docs[row0Id].category_name, 'Chocolate');

  // The no-related-record row exports an empty (not undefined/missing) lookup value.
  const lastId = String(items[14][ID]);
  assert.equal(docs[lastId].category_name, '');
  assert.ok('category_name' in docs[lastId]);
});

/* ------------------------------ column kinds ------------------------------ */

test('getExportItems: columnKinds resolves derived/lookup type strings, not config objects', () => {
  const st = buildExportState();
  const { columnKinds } = getExportItems(st, 'all');

  // The expression-derived int column resolves to its presentation type 'int',
  // NOT the full attribute-config object stored in relation.columns.
  assert.equal(columnKinds[REORDER], 'int');
  assert.equal(typeof columnKinds[REORDER], 'string');

  // The lookup column resolves to its linked target type ('string' here).
  assert.equal(typeof columnKinds[CAT_NAME], 'string');

  // No remaining columnKinds entry leaks a raw att-config object.
  for (const k of columnKinds) {
    assert.equal(typeof k, 'string', 'every columnKind must be a plain kind string');
  }
});

/* --------------------------------- Excel ---------------------------------- */

test('exportToExcelXML: derived int column is emitted as ss:Type="Number"', () => {
  const st = buildExportState();
  const { items, columnNames, columnKinds } = getExportItems(st, 'all');
  const xml = exportToExcelXML(items, columnNames, columnKinds, 'product');

  // Each data row's reorder_point cell must be a Number cell carrying its value.
  for (let i = 0; i < items.length; i++) {
    const expected = `<Cell><Data ss:Type="Number">${items[i][REORDER]}</Data></Cell>`;
    assert.ok(
      xml.includes(expected),
      `row ${i} reorder_point must export as a Number cell (got value ${items[i][REORDER]})`
    );
  }

  // Regression guard: the int column must NOT be emitted as a String cell.
  assert.ok(
    !xml.includes('<Cell><Data ss:Type="String">20</Data></Cell>'),
    'derived int value 20 must not be a String cell'
  );
});

/* ---------------------------------- SQL ----------------------------------- */

test('exportToSQL: derived int column maps to INTEGER, not TEXT', () => {
  const st = buildExportState();
  const { items, columnNames, columnKinds } = getExportItems(st, 'all');
  const sql = exportToSQL(items, columnNames, columnKinds, 'product', 'postgresql');

  // The CREATE TABLE must declare reorder_point with a numeric SQL type.
  assert.match(sql, /reorder_point\s+INTEGER/);
  assert.doesNotMatch(sql, /reorder_point\s+TEXT/);
});

test('exportToSQL: number kind maps to NUMERIC (postgresql) and time kind to TIME, not TEXT', () => {
  const columnNames = ['id', 'amount', 'start_time'];
  const columnKinds = ['int', 'number', 'time'];
  const items = [[1, 12.5, '09:30:00']];

  const sql = exportToSQL(items, columnNames, columnKinds, 'events', 'postgresql');
  assert.match(sql, /amount\s+NUMERIC/);
  assert.match(sql, /start_time\s+TIME/);
  assert.doesNotMatch(sql, /amount\s+TEXT/);
  assert.doesNotMatch(sql, /start_time\s+TEXT/);

  // Non-postgresql dialects lack NUMERIC; number falls back to REAL but never TEXT.
  const mysql = exportToSQL(items, columnNames, columnKinds, 'events', 'mysql');
  assert.match(mysql, /amount\s+REAL/);
  assert.match(mysql, /start_time\s+TIME/);
  assert.doesNotMatch(mysql, /amount\s+TEXT/);
});

/* ---------------------------------- CQL ----------------------------------- */

test('exportToCassandraCQL: number kind maps to double and time kind to time, not text', () => {
  const columnNames = ['id', 'amount', 'start_time'];
  const columnKinds = ['int', 'number', 'time'];
  const items = [[1, 12.5, '09:30:00']];

  const cql = exportToCassandraCQL(items, columnNames, columnKinds, 'events');
  assert.match(cql, /amount\s+double/);
  assert.match(cql, /start_time\s+time/);
  assert.doesNotMatch(cql, /amount\s+text/);
  assert.doesNotMatch(cql, /start_time\s+text/);
});

test('exportToCassandraCQL: date kind maps to date and datetime kind to timestamp', () => {
  const columnNames = ['id', 'birthday', 'created_at'];
  const columnKinds = ['int', 'date', 'datetime'];
  const items = [[1, '2026-06-14', '2026-06-14T09:30:00']];

  const cql = exportToCassandraCQL(items, columnNames, columnKinds, 'events');
  assert.match(cql, /birthday\s+date/);
  assert.match(cql, /created_at\s+timestamp/);
  assert.doesNotMatch(cql, /birthday\s+timestamp/);
});
