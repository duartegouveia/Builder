/**
 * End-to-end test for the per-cell broken-reference indicator painted by
 * `renderTable` (client/src/views/table.js) through the REAL
 * `appendDerivedCellInput` (client/src/views/derived-cell.js).
 *
 * Task #547 added focused unit tests that call appendDerivedCellInput directly
 * with injected deps. The render harnesses (table-render.test.js,
 * relation-instance-views.test.js) still stub appendDerivedCellInput to return
 * false, so nothing proved that renderTable — wired with the production
 * appendDerivedCellInput — actually paints the clickable ⚠ indicator into the
 * real <td> for a broken lookup row, nor that clicking it highlights/opens that
 * row.
 *
 * This harness closes that gap. It mirrors lookup-error-filter.test.js: real
 * lookup/derived engines are wired (so the lookup column genuinely fails to
 * resolve a deleted target), and the real appendDerivedCellInput is handed to
 * renderTable via setTableDeps + setDerivedCellDeps. We then assert the painted
 * <td> carries the indicator span with data-testid=cell-lookup-error-<row>-<col>
 * and that clicking it runs the production handler: it marks the row
 * `row-highlighted` and routes through handleRowOperation to open the record.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
global.window = dom.window;
global.document = dom.window.document;
global.requestAnimationFrame = () => 0;
globalThis.t = (k) => k;
globalThis.tf = (k) => k;

import { setLookupDeps, isLookupAtt, getLookupConfig, resolveLookupPath } from '../client/src/core/lookups.js';
import { isAssociationAtt, getAssociationConfig } from '../client/src/core/associations.js';
import { resolveColumnKind, isAttObject, getAtt } from '../client/src/core/column-introspection.js';
import { setDerivedDeps, resolveDerivedCell } from '../client/src/core/derived.js';

const { setDerivedCellDeps, appendDerivedCellInput } = await import('../client/src/views/derived-cell.js');
const { setTableDeps, renderTable } = await import('../client/src/views/table.js');

const noop = () => {};

/** An association attribute column definition pointing at `counterpart`. */
function assocAtt(counterpart, cardinality_max = 1) {
  return {
    attribute_kind: ['association'],
    association: { cardinality_min: 0, cardinality_max, counterparts: [counterpart] }
  };
}

/** A populated association cell value (the nested association relation). */
function assocCell(entity, foreignKey) {
  return {
    columns: { id: 'id', entity: 'string', foreign_key: 'string' },
    items: [[-1, entity, String(foreignKey)]]
  };
}

/** An empty association cell value (no related record selected). */
function emptyAssocCell() {
  return { columns: { id: 'id', entity: 'string', foreign_key: 'string' }, items: [] };
}

/** A lookup attribute column following `path` across an association. */
function lookupAtt(path) {
  return { attribute_kind: ['lookup'], lookup: { path, editable: false } };
}

// Records of what the production click handler invoked, reset per state build.
let highlightCalls;
let rowOpCalls;

// renderTable host helpers. The lookup column lives at index 2; the association
// (index 1) stays in the model so the lookup can resolve through it but isn't
// painted as its own data column (getVisibleColumnIndices skips it).
setTableDeps({
  appendDerivedCellInput,
  applyConditionalFormatting: noop,
  attachTableEventListeners: noop,
  el: (sel) => document.querySelector(sel),
  getColumnWidth: () => 0,
  getCurrentPageIndices: (st) => st.relation.items.map((_, i) => i),
  getSortIndicator: () => '',
  getVisibleColumnIndices: () => [0, 2],
  renderGroupByPanel: noop,
  renderPagination: noop,
  reorderRowByDragDrop: noop,
  setupResizeHandle: noop,
  shouldShowHierarchy: () => false,
  syncFooterColumnWidths: noop,
  updateHeaderCheckbox: noop,
});

/**
 * Wires the lookup → derived engines exactly as the app bootstraps them, plus
 * the derived-cell host helpers, then builds a fresh instance state with a
 * mounted `.relation-table-container`. Rows: one healthy, two with a deleted
 * target (broken), one with no related record (info, not broken).
 */
function buildState() {
  highlightCalls = [];
  rowOpCalls = [];

  const all_entities = {
    Supplier: { name: 'Supplier', columns: { id: 'id', city: 'string' }, items: [[10, 'Lisbon']] },
  };
  setLookupDeps({ all_entities, isAssociationAtt, getAssociationConfig, resolveColumnKind, isAttObject });
  setDerivedDeps({ all_entities, getAtt, isLookupAtt, getLookupConfig, resolveLookupPath });
  setDerivedCellDeps({
    resolveDerivedCell,
    // Only called for the healthy (non-error) cell; return a simple node.
    createInputForType: (type, value) => {
      const span = document.createElement('span');
      span.className = 'derived-value';
      span.textContent = value == null ? '' : String(value);
      return span;
    },
    applyConditionalFormatting: noop,
    setHighlightedRow: (st, rowIdx) => { highlightCalls.push(rowIdx); },
    handleRowOperation: (st, rowIdx, action) => { rowOpCalls.push({ rowIdx, action }); },
  });

  document.body.innerHTML = '';
  const container = document.createElement('div');
  container.className = 'relation-table-container';
  const wrapper = document.createElement('div');
  wrapper.appendChild(container);
  document.body.appendChild(wrapper);

  const st = {
    container: wrapper,
    columnNames: ['id', 'supplier', 'supplier_city'],
    columnTypes: ['id', 'association', 'lookup'],
    columnAtts: [{ attribute_kind: ['id'] }, assocAtt('Supplier'), lookupAtt('supplier.city')],
    relation: {
      name: 'Order',
      columns: { id: 'id', supplier: assocAtt('Supplier'), supplier_city: lookupAtt('supplier.city') },
      items: [
        [1, assocCell('Supplier', 10), null],   // healthy
        [2, assocCell('Supplier', 999), null],  // deleted target → broken
        [3, emptyAssocCell(), null],            // no record selected → info (not broken)
        [4, assocCell('Supplier', 998), null],  // deleted target → broken
      ],
    },
    schemaErrorsByColumn: {},
    rel_options: {
      editable: false,
      show_multicheck: false,
      show_natural_order: true,
      show_id: true,
      show_column_kind: false,
      show_stats: false,
      general_line_options: ['Edit'],
    },
  };
  return { st, container };
}

function teardownDeps() {
  setLookupDeps({});
  setDerivedDeps({});
  setDerivedCellDeps({});
}

test('renderTable paints the clickable ⚠ indicator into the <td> of every broken lookup row', () => {
  const { st, container } = buildState();
  try {
    renderTable(st);

    // Broken rows are item indices 1 and 3 (deleted targets); the lookup column
    // is index 2. Each broken cell carries the testid-tagged indicator span.
    const broken1 = container.querySelector('[data-testid="cell-lookup-error-1-2"]');
    const broken3 = container.querySelector('[data-testid="cell-lookup-error-3-2"]');
    assert.ok(broken1, 'indicator painted for the first broken row');
    assert.ok(broken3, 'indicator painted for the second broken row');
    assert.ok(broken1.textContent.startsWith('⚠'), 'indicator shows the ⚠ glyph');
    assert.equal(broken1.getAttribute('role'), 'button', 'indicator is exposed as a button');
    assert.equal(broken1.getAttribute('tabindex'), '0', 'indicator is keyboard-focusable');
    assert.ok(
      broken1.classList.contains('relation-cell-lookup-error-clickable'),
      'indicator carries the clickable class'
    );

    // The containing <td> is flagged so the broken cell can be styled.
    const brokenTd = broken1.closest('td');
    assert.ok(
      brokenTd.classList.contains('relation-cell-has-lookup-warning'),
      'the broken cell <td> is tagged as a lookup warning'
    );

    // Healthy + info rows get NO indicator: item 0 (resolves) and item 2 (empty).
    assert.equal(
      container.querySelector('[data-testid="cell-lookup-error-0-2"]'), null,
      'no indicator on the healthy row'
    );
    assert.equal(
      container.querySelector('[data-testid="cell-lookup-error-2-2"]'), null,
      'no indicator on the info (no-record) row'
    );
    // Exactly the two broken rows are flagged.
    assert.equal(
      container.querySelectorAll('[data-testid^="cell-lookup-error-"]').length, 2,
      'only the two deleted-target rows show an indicator'
    );
  } finally {
    teardownDeps();
  }
});

test('clicking the per-cell indicator highlights its row and opens the record for editing', () => {
  const { st, container } = buildState();
  try {
    renderTable(st);

    const indicator = container.querySelector('[data-testid="cell-lookup-error-3-2"]');
    assert.ok(indicator, 'indicator present for the broken row');
    const tr = indicator.closest('tr');
    assert.ok(!tr.classList.contains('row-highlighted'), 'row is not highlighted before the click');

    indicator.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));

    // The click path runs end-to-end: it marks the row highlighted in the DOM,
    // records the highlight in state, and routes through handleRowOperation to
    // open the record (general_line_options includes 'Edit' → 'edit-row').
    assert.ok(tr.classList.contains('row-highlighted'), 'the clicked row is marked row-highlighted');
    assert.deepEqual(highlightCalls, [3], 'setHighlightedRow was called with the broken row index');
    assert.deepEqual(rowOpCalls, [{ rowIdx: 3, action: 'edit-row' }],
      'handleRowOperation opens the broken row for editing');
  } finally {
    teardownDeps();
  }
});

test('the per-cell indicator is keyboard-operable: Enter opens the broken row', () => {
  const { st, container } = buildState();
  try {
    renderTable(st);

    const indicator = container.querySelector('[data-testid="cell-lookup-error-1-2"]');
    indicator.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));

    assert.deepEqual(highlightCalls, [1], 'Enter highlights the broken row');
    assert.deepEqual(rowOpCalls, [{ rowIdx: 1, action: 'edit-row' }],
      'Enter opens the broken row for editing');
  } finally {
    teardownDeps();
  }
});
