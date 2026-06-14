/**
 * Regression tests for GROUPING and PIVOT over CALCULATED (derived) columns.
 *
 * Derived/lookup columns store NO raw value in `relation.items` — their cell is
 * empty. Grouping and pivot must therefore resolve each calculated cell at read
 * time via `core/derived.js#resolveDerivedCell`. A missing resolution would
 * silently bucket every calculated row under `null`/blank, producing empty
 * groups and zero pivot aggregates. These tests lock that behaviour in using the
 * real product demo derived columns as fixtures:
 *   - `label`          — a function-mode derived string ("brand — name"), unique per row
 *   - `reorder_point`  — an expression-mode derived int (min_stock * 2): values 0/10/20
 *
 * The grouping engine (`core/grouping.js`) and pivot engine (`views/pivot.js`)
 * are wired with the same dependency-injection helpers the app uses at bootstrap,
 * so the tests exercise the production code paths, not stand-ins.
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
import { isAssociationAtt } from '../client/src/core/associations.js';
import {
  setDerivedDeps,
  resolveDerivedCell,
  isDerivedColumn,
} from '../client/src/core/derived.js';
import {
  resolveGroupValue,
  applyGroupBy,
  getGroupItemCount,
} from '../client/src/core/grouping.js';
import {
  getCategoricalOrNumericColumns,
  computePivotData,
  setPivotDeps,
} from '../client/src/views/pivot.js';
import {
  setGroupByColumns,
  setFilteredIndices,
  getGroupedData,
} from '../client/src/core/state.js';
import { setFilteringDeps } from '../client/src/core/filtering.js';
import { setOptionsDeps } from '../client/src/core/options.js';
import {
  renderGroupByPanel,
  setGroupByPanelDeps,
} from '../client/src/ui/group-by-panel.js';
import { installElDocument, el } from './helpers/fake-dom.js';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

/* --------------------------- dependency wiring ---------------------------- */

// derived.js needs getAtt to classify/evaluate a column. The demo derived
// columns are function/expression mode (not lookups), so no lookup deps needed.
setDerivedDeps({ all_entities: {}, getAtt });

// filtering.js (getUniqueValuesForColumn → resolveFilterCell) resolves each
// unique value through resolveDerivedCell, so the group-by panel's option list
// reflects *computed* values for calculated columns, not their empty raw cells.
setFilteringDeps({ resolveDerivedCell });

// options.js classifies att columns (isAttObject) and resolves select labels.
setOptionsDeps({ isAttObject });

// pivot.js routes every cell read through resolveDerivedCell and classifies
// calculated columns via isDerivedColumn. getSortedIndices / getPivotConfig are
// fed from per-state stashes the tests populate below.
setPivotDeps({
  t: (x) => x,
  el: () => null,
  getAtt,
  isAssociationAtt,
  escapeHtml: (x) => x,
  showToast: () => {},
  getColumnOptions: () => null,
  getSortedIndices: (st) => st._sortedIndices,
  getPivotConfig: (st) => st._pivotConfig,
  isDerivedColumn,
  resolveDerivedCell,
  state: null,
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
  const st = {
    relation: data,
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    rel_options: data.rel_options || {},
  };
  return st;
}

const COLS = Object.keys(PRODUCTS_JSON.columns);
const REORDER = COLS.indexOf('reorder_point');
const LABEL = COLS.indexOf('label');
const BRAND = COLS.indexOf('brand');

/** Resolves the computed value of a derived cell. */
function derivedVal(st, rowIdx, colIdx) {
  const r = resolveDerivedCell(st, rowIdx, colIdx);
  return r ? r.value : undefined;
}

/* ------------------------------- sanity ----------------------------------- */

test('fixture: derived columns exist and compute expected values', () => {
  const st = buildProductState();
  assert.ok(REORDER >= 0 && LABEL >= 0, 'derived columns must exist in the demo');
  assert.equal(isDerivedColumn(st, REORDER), true);
  assert.equal(isDerivedColumn(st, LABEL), true);
  // reorder_point = min_stock * 2 ; first row has min_stock 10 → 20.
  assert.equal(derivedVal(st, 0, REORDER), 20);
  assert.equal(derivedVal(st, 0, LABEL), 'Nestle — PURINA DOG Chow Adulto');
});

test('resolveGroupValue uses the computed value for a derived column', () => {
  const st = buildProductState();
  // The raw cell for a derived column is empty, but the resolved group value is
  // the computed number.
  assert.equal(st.relation.items[0][REORDER], undefined);
  assert.equal(resolveGroupValue(st, 0, REORDER), 20);
  assert.equal(resolveGroupValue(st, 0, LABEL), 'Nestle — PURINA DOG Chow Adulto');
});

/* ------------------------------ grouping ---------------------------------- */

test('applyGroupBy buckets rows by a derived int column (reorder_point)', () => {
  const st = buildProductState();
  setFilteredIndices(st, st.relation.items.map((_, i) => i));
  setGroupByColumns(st, [REORDER]);

  applyGroupBy(st);
  const groups = getGroupedData(st);
  assert.ok(groups instanceof Map);

  // reorder_point computes to 0, 10 or 20 → exactly three buckets.
  const keyVals = [...groups.values()]
    .map((g) => g.keyValues[0])
    .sort((a, b) => a - b);
  assert.deepEqual(keyVals, [0, 10, 20]);

  // Every bucketed row's computed value matches its bucket key (no row lands in
  // a blank/null group).
  let bucketed = 0;
  for (const g of groups.values()) {
    for (const idx of g.indices) {
      assert.equal(resolveGroupValue(st, idx, REORDER), g.keyValues[0]);
      bucketed++;
    }
  }
  assert.equal(bucketed, 15);

  // Bucket sizes follow the computed distribution: 9×20, 4×10, 2×0.
  const sizeByVal = {};
  for (const g of groups.values()) sizeByVal[g.keyValues[0]] = g.indices.length;
  assert.deepEqual(sizeByVal, { 0: 2, 10: 4, 20: 9 });
});

test('applyGroupBy buckets rows by a derived string column (label)', () => {
  const st = buildProductState();
  setFilteredIndices(st, st.relation.items.map((_, i) => i));
  setGroupByColumns(st, [LABEL]);

  applyGroupBy(st);
  const groups = getGroupedData(st);

  // Every product has a distinct label → one bucket per row, none blank.
  assert.equal(groups.size, 15);
  for (const g of groups.values()) {
    assert.equal(g.indices.length, 1);
    const idx = g.indices[0];
    assert.equal(g.keyValues[0], derivedVal(st, idx, LABEL));
    assert.ok(g.keyValues[0] && g.keyValues[0] !== 'null');
  }
});

test('applyGroupBy honours filteredIndices when bucketing a derived column', () => {
  const st = buildProductState();
  // Only the first three rows are in the filtered set.
  setFilteredIndices(st, [0, 1, 2]);
  setGroupByColumns(st, [REORDER]);

  applyGroupBy(st);
  const groups = getGroupedData(st);

  let total = 0;
  for (const g of groups.values()) total += g.indices.length;
  assert.equal(total, 3);
});

test('group-by panel item counts reflect a derived column computed values', () => {
  const st = buildProductState();
  // Mirrors renderGroupByPanel: per-distinct-value item counts via getGroupItemCount.
  assert.equal(getGroupItemCount(st, REORDER, 20), 9);
  assert.equal(getGroupItemCount(st, REORDER, 10), 4);
  assert.equal(getGroupItemCount(st, REORDER, 0), 2);
  // No computed row resolves to null, so the (null) bucket count is 0.
  assert.equal(getGroupItemCount(st, REORDER, null), 0);

  // Each distinct label appears exactly once.
  for (let i = 0; i < st.relation.items.length; i++) {
    assert.equal(getGroupItemCount(st, LABEL, derivedVal(st, i, LABEL)), 1);
  }
});

/* -------------------------------- pivot ----------------------------------- */

test('getCategoricalOrNumericColumns lists calculated columns as dimensions', () => {
  const st = buildProductState();
  const cols = getCategoricalOrNumericColumns(st);
  const byIdx = new Map(cols.map((c) => [c.idx, c]));

  // The numeric derived column is offered as a numeric dimension.
  const reorder = byIdx.get(REORDER);
  assert.ok(reorder, 'reorder_point must be an available pivot dimension');
  assert.equal(reorder.derivedType, 'numeric');
  assert.ok(['int', 'float'].includes(reorder.type));

  // The string derived column is offered as a (categorical) dimension.
  const label = byIdx.get(LABEL);
  assert.ok(label, 'label must be an available pivot dimension');
  assert.equal(label.type, 'string');
});

/** Configures the DOM-less row/col selection computePivotData reads from. */
function withPivotConfig(st, { rowIdx = null, colIdx = null, values = [] } = {}) {
  const map = {
    '.pivot-rows': { value: rowIdx === null ? '' : String(rowIdx) },
    '.pivot-cols': { value: colIdx === null ? '' : String(colIdx) },
  };
  st.container = { querySelector: (sel) => map[sel] || null };
  st._sortedIndices = st.relation.items.map((_, i) => i);
  st._pivotConfig = { values };
  return st;
}

test('computePivotData counts rows bucketed by a derived column computed value', () => {
  const st = buildProductState();
  withPivotConfig(st, { rowIdx: REORDER, values: [{ column: null, aggregation: 'count' }] });

  const data = computePivotData(st);
  assert.ok(data);
  // Row dimension buckets follow the computed values (string-keyed, sorted).
  assert.deepEqual(data.rowValuesArr, ['0', '10', '20']);

  const counts = data.pivotData[0];
  assert.equal(counts['0']['Total'], 2);
  assert.equal(counts['10']['Total'], 4);
  assert.equal(counts['20']['Total'], 9);
  assert.equal(data.grandTotal, 15);
});

test('computePivotData sums a derived column computed values', () => {
  const st = buildProductState();
  // Rows by brand (plain column), value = SUM of the derived reorder_point.
  withPivotConfig(st, {
    rowIdx: BRAND,
    values: [{ column: REORDER, aggregation: 'sum' }],
  });

  const data = computePivotData(st);
  assert.ok(data);
  // All demo products share the brand "Nestle" → a single row bucket whose sum
  // equals the total of every computed reorder_point (9×20 + 4×10 + 2×0 = 220).
  assert.deepEqual(data.rowValuesArr, ['Nestle']);
  assert.equal(data.pivotData[0]['Nestle']['Total'], 220);
  assert.equal(data.grandTotals[0], 220);
});

test('computePivotData averages a derived column computed values', () => {
  const st = buildProductState();
  withPivotConfig(st, {
    rowIdx: BRAND,
    values: [{ column: REORDER, aggregation: 'average' }],
  });

  const data = computePivotData(st);
  assert.ok(data);
  // Mean of all 15 computed reorder_point values = 220 / 15.
  assert.ok(Math.abs(data.pivotData[0]['Nestle']['Total'] - 220 / 15) < 1e-9);
});

test('computePivotData cross-tabs a derived row against a plain column', () => {
  const st = buildProductState();
  // Derived reorder_point as the row dimension, brand as the column dimension.
  withPivotConfig(st, {
    rowIdx: REORDER,
    colIdx: BRAND,
    values: [{ column: null, aggregation: 'count' }],
  });

  const data = computePivotData(st);
  assert.ok(data);
  assert.deepEqual(data.rowValuesArr, ['0', '10', '20']);
  assert.deepEqual(data.colValuesArr, ['Nestle']);
  // Counts land in the single brand column, bucketed by computed reorder_point.
  assert.equal(data.pivotData[0]['20']['Nestle'], 9);
  assert.equal(data.pivotData[0]['10']['Nestle'], 4);
  assert.equal(data.pivotData[0]['0']['Nestle'], 2);
});

/* -------------------------- group-by panel DOM ---------------------------- */
/*
 * The group-by *math* is covered above; these tests exercise the actual panel
 * DOM (renderGroupByPanel) end to end. The fake document stores assigned
 * innerHTML verbatim (it does not parse markup into child nodes), so — like the
 * lesson-panel render tests — we read back the indicator's stored innerHTML
 * string and assert on the produced <option> markup. A regression in how the
 * panel builds its <select> (option labels, the "#count" suffix, the
 * "All (#total)" entry, or select-option label resolution) would surface here.
 */

registerGlobalsTeardown();
installElDocument();
globalThis.window.currentLang = 'en';

// The panel reads its container from the injected `el()` host helper (the
// no-`st.container` branch). We hand it a fresh fake container per render and
// stub the view re-renderers, which only fire from event handlers (never during
// the initial render under test).
let _panelContainer = null;
setGroupByPanelDeps({
  el: () => _panelContainer,
  t: (k) => k,
  escapeHtml: (s) =>
    String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
  isInsideNestedRelation: () => false,
  renderCardsView: () => {},
  renderTable: () => {},
});

// Re-assert this file's module singletons before every test so another file's
// top-level setXxxDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setDerivedDeps({ all_entities: {}, getAtt });
  setFilteringDeps({ resolveDerivedCell });
  setOptionsDeps({ isAttObject });
  setPivotDeps({
    t: (x) => x,
    el: () => null,
    getAtt,
    isAssociationAtt,
    escapeHtml: (x) => x,
    showToast: () => {},
    getColumnOptions: () => null,
    getSortedIndices: (st) => st._sortedIndices,
    getPivotConfig: (st) => st._pivotConfig,
    isDerivedColumn,
    resolveDerivedCell,
    state: null,
  });
  setGroupByPanelDeps({
    el: () => _panelContainer,
    t: (k) => k,
    escapeHtml: (s) =>
      String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
    isInsideNestedRelation: () => false,
    renderCardsView: () => {},
    renderTable: () => {},
  });
});

/** Renders the panel for `st` and returns the indicator element + its markup. */
function renderPanel(st) {
  _panelContainer = el('div', { class: 'group-by-panel-container' });
  renderGroupByPanel(st);
  const indicator = _panelContainer.querySelector('.group-by-indicator');
  return { container: _panelContainer, indicator, html: indicator ? indicator.innerHTML : '' };
}

/** Builds a tiny relation with a select column carrying labelled options. */
function buildSelectState() {
  const status = {
    attribute_kind: ['select'],
    options: { open: 'Open Item', closed: 'Closed Item' },
  };
  const data = {
    name: 'tickets',
    columns: { id: 'id', status },
    items: [[1, 'open'], [2, 'open'], [3, 'closed']],
    rel_options: {},
  };
  const resolved = resolveCols(data.columns);
  return {
    relation: data,
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    rel_options: {},
  };
}

test('renderGroupByPanel lists one #count option per computed value for a derived int column', () => {
  const st = buildProductState();
  setFilteredIndices(st, st.relation.items.map((_, i) => i));
  setGroupByColumns(st, [REORDER]);

  const { indicator, html } = renderPanel(st);
  assert.ok(indicator, 'the group-by indicator was rendered into the panel container');

  // "All" option shows the distinct-value count and the grand total.
  assert.match(html, /<option value="__all__" selected>All \(3\) #15<\/option>/);

  // Exactly one option per distinct computed value, each carrying its #count.
  assert.match(html, /<option value="0">0 #2<\/option>/);
  assert.match(html, /<option value="10">10 #4<\/option>/);
  assert.match(html, /<option value="20">20 #9<\/option>/);

  // 3 value options + the "All" option, no stray (null) bucket.
  assert.equal((html.match(/<option /g) || []).length, 4);
  assert.ok(!html.includes('(null)'), 'no computed row resolves to null');
});

test('renderGroupByPanel lists one option per computed label for a derived string column', () => {
  const st = buildProductState();
  setFilteredIndices(st, st.relation.items.map((_, i) => i));
  setGroupByColumns(st, [LABEL]);

  const { html } = renderPanel(st);

  // 15 distinct computed labels → "All (15) #15".
  assert.match(html, /<option value="__all__" selected>All \(15\) #15<\/option>/);

  // One option per row (15 distinct labels) plus the "All" entry.
  assert.equal((html.match(/<option /g) || []).length, 16);

  // A specific computed label is emitted with a #1 count (each label is unique).
  assert.ok(html.includes('Nestle — PURINA DOG Chow Adulto #1'));
});

test('renderGroupByPanel resolves select-typed option labels via getColumnOptions', () => {
  const st = buildSelectState();
  const STATUS = st.columnNames.indexOf('status');
  setFilteredIndices(st, st.relation.items.map((_, i) => i));
  setGroupByColumns(st, [STATUS]);

  const { html } = renderPanel(st);

  // Labels come from the option map, while the raw key stays the option value.
  assert.match(html, /<option value="open">Open Item #2<\/option>/);
  assert.match(html, /<option value="closed">Closed Item #1<\/option>/);

  // The raw stored keys ("open"/"closed") are not used as the visible label.
  assert.ok(!/>open #/.test(html), 'raw key is not shown as the option label');
  assert.ok(!/>closed #/.test(html), 'raw key is not shown as the option label');

  // 2 distinct values → "All (2) #3".
  assert.match(html, /<option value="__all__" selected>All \(2\) #3<\/option>/);
});

test('renderGroupByPanel clears its container and renders nothing when no group-by columns are set', () => {
  const st = buildProductState();
  setFilteredIndices(st, st.relation.items.map((_, i) => i));
  setGroupByColumns(st, []);

  const { container, indicator } = renderPanel(st);
  assert.equal(indicator, null, 'no indicator is rendered without active grouping');
  assert.equal(container.innerHTML, '', 'the panel container is emptied');
});
