/**
 * Tests for `getLookupErrorRowIndices` (client/src/views/table.js) — the helper
 * that powers the clickable broken-reference header badge.
 *
 * Clicking the badge filters the table down to just the rows whose lookup
 * reference can't be resolved at the 'error'/'warning' severity (the same rows
 * the badge counts). This locks in that the helper returns exactly those row
 * indices: deleted targets (warning) and misconfigured paths (error) are
 * included, while a healthy row or a row with no related record selected (info)
 * are excluded.
 *
 * Setup mirrors lookup-resolution-errors.test.js: real association/introspection
 * helpers are fed to lookups.js via setLookupDeps, with a tiny hand-built entity
 * registry. A jsdom window is installed before importing table.js so the module
 * (which reaches for window/document at load) imports cleanly.
 */

import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
global.requestAnimationFrame = () => 0;
globalThis.t = (k) => k;
globalThis.tf = (k) => k;

import { setLookupDeps, isLookupAtt, getLookupConfig, resolveLookupPath } from '../client/src/core/lookups.js';
import { isAssociationAtt, getAssociationConfig } from '../client/src/core/associations.js';
import { resolveColumnKind, isAttObject, getAtt } from '../client/src/core/column-introspection.js';
import { setDerivedDeps, resolveDerivedCell } from '../client/src/core/derived.js';
import { setSortingDeps } from '../client/src/core/sorting.js';
import { setFilteringDeps } from '../client/src/core/filtering.js';
import { getFilters, getSortedIndices } from '../client/src/core/state.js';

const { setTableDeps, renderTable, getLookupErrorRowIndices } = await import('../client/src/views/table.js');
const { setTableInstanceDeps, attachTableEventListenersWithState } =
  await import('../client/src/views/table-instance.js');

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

function withDeps(all_entities, fn) {
  setLookupDeps({ all_entities, isAssociationAtt, getAssociationConfig, resolveColumnKind, isAttObject });
  try {
    return fn();
  } finally {
    setLookupDeps({});
  }
}

test('getLookupErrorRowIndices returns only the rows with a deleted target', () => {
  const all_entities = {
    Supplier: { name: 'Supplier', columns: { id: 'id', city: 'string' }, items: [[10, 'Lisbon']] }
  };
  const st = {
    relation: {
      name: 'Order',
      columns: { id: 'id', supplier: assocAtt('Supplier') },
      items: [
        [1, assocCell('Supplier', 10)],   // healthy
        [2, assocCell('Supplier', 999)],  // deleted target → warning
        [3, emptyAssocCell()],            // no record selected → info (excluded)
        [4, assocCell('Supplier', 998)],  // deleted target → warning
      ]
    }
  };
  withDeps(all_entities, () => {
    assert.deepEqual(getLookupErrorRowIndices(st, 'supplier.city'), [1, 3]);
  });
});

test('getLookupErrorRowIndices is empty when every reference resolves', () => {
  const all_entities = {
    Supplier: { name: 'Supplier', columns: { id: 'id', city: 'string' }, items: [[10, 'Lisbon']] }
  };
  const st = {
    relation: {
      name: 'Order',
      columns: { id: 'id', supplier: assocAtt('Supplier') },
      items: [[1, assocCell('Supplier', 10)], [2, emptyAssocCell()]]
    }
  };
  withDeps(all_entities, () => {
    assert.deepEqual(getLookupErrorRowIndices(st, 'supplier.city'), []);
  });
});

test('getLookupErrorRowIndices returns [] defensively when path/state is absent', () => {
  withDeps({}, () => {
    assert.deepEqual(getLookupErrorRowIndices({ relation: { items: [] } }, ''), []);
    assert.deepEqual(getLookupErrorRowIndices({}, 'supplier.city'), []);
  });
});

/* ===================================================================== *
 * End-to-end: the clickable broken-reference badge.
 *
 * The helper tests above lock in WHICH rows are broken. These tests drive the
 * real interaction wired in table-instance.js#attachTableEventListenersWithState:
 * renderTable paints the header badge, a click installs the `_lookupError`
 * indices filter (table filters down to the broken rows + badge flips active),
 * and a second click removes it (full view restored, badge back to inactive).
 *
 * Real engines are wired exactly as the app bootstraps them — lookups resolve
 * the association chain, derived.js classifies/reads the lookup column, and
 * filtering/sorting route through resolveDerivedCell — so the click path runs
 * end-to-end against production code, not stand-ins. renderTable's host helpers
 * come through setTableDeps; its `attachTableEventListeners` dep is pointed at
 * the *WithState variant so every re-render re-wires the badge.
 * ===================================================================== */

const noop = () => {};

/** A lookup attribute column following `path` across an association. */
function lookupAtt(path) {
  return { attribute_kind: ['lookup'], lookup: { path, editable: false } };
}

// getCurrentPageIndices mirrors relation-builder.js: the page slice of the
// sorted/filtered indices applyFilters+applySorting compute during renderTable.
setTableDeps({
  appendDerivedCellInput: () => false,
  applyConditionalFormatting: noop,
  attachTableEventListeners: (st, container) => attachTableEventListenersWithState(st, container),
  el: (sel) => document.querySelector(sel),
  getColumnWidth: () => 0,
  getCurrentPageIndices: (st) => getSortedIndices(st),
  getSortIndicator: () => '',
  // Show only the id + lookup columns; the association column stays in the model
  // (so the lookup can resolve through it) but isn't painted as a data column.
  getVisibleColumnIndices: () => [0, 2],
  renderGroupByPanel: noop,
  renderPagination: noop,
  reorderRowByDragDrop: noop,
  setupResizeHandle: noop,
  shouldShowHierarchy: () => false,
  syncFooterColumnWidths: noop,
  updateHeaderCheckbox: noop,
});

setTableInstanceDeps({
  el: (sel) => document.querySelector(sel),
  getCurrentPageIndices: (st) => getSortedIndices(st),
  isCardinalityMaxReached: () => false,
  shouldShowHierarchy: () => false,
  showStatisticsPanelForInstance: noop,
});

// Re-assert this file's module singletons before every test so another file's
// top-level setTableDeps / setTableInstanceDeps cannot bleed in when isolation
// is off.
beforeEach(() => {
  setTableDeps({
    appendDerivedCellInput: () => false,
    applyConditionalFormatting: noop,
    attachTableEventListeners: (st, container) => attachTableEventListenersWithState(st, container),
    el: (sel) => document.querySelector(sel),
    getColumnWidth: () => 0,
    getCurrentPageIndices: (st) => getSortedIndices(st),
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
  setTableInstanceDeps({
    el: (sel) => document.querySelector(sel),
    getCurrentPageIndices: (st) => getSortedIndices(st),
    isCardinalityMaxReached: () => false,
    shouldShowHierarchy: () => false,
    showStatisticsPanelForInstance: noop,
  });
});

/**
 * Wires every engine the lookup column flows through (lookups → derived →
 * filtering/sorting), then builds a fresh instance state with a populated
 * `.relation-table-container` to render into. Rows: one healthy, two with a
 * deleted target (broken), and one with no related record (info, not broken).
 */
function buildBadgeState() {
  const all_entities = {
    Supplier: { name: 'Supplier', columns: { id: 'id', city: 'string' }, items: [[10, 'Lisbon']] },
  };
  setLookupDeps({ all_entities, isAssociationAtt, getAssociationConfig, resolveColumnKind, isAttObject });
  setDerivedDeps({ all_entities, getAtt, isLookupAtt, getLookupConfig, resolveLookupPath });
  setSortingDeps({ resolveDerivedCell });
  setFilteringDeps({
    resolveDerivedCell,
    shouldShowHierarchy: () => false,
    getVisibleColumnIndices: () => [0, 2],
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
      general_line_options: [],
    },
  };
  return { st, container };
}

/** Row-index list (data-row-idx) of the rows currently painted in the table body. */
function renderedRowIndices(container) {
  return Array.from(container.querySelectorAll('tbody tr')).map((tr) => tr.dataset.rowIdx);
}

function teardownBadgeDeps() {
  setLookupDeps({});
  setDerivedDeps({});
  setSortingDeps({});
  setFilteringDeps({});
}

test('badge click: filters the table down to just the broken rows, then a re-click restores all', () => {
  const { st, container } = buildBadgeState();
  try {
    renderTable(st);

    // All four rows are shown and the badge starts inactive.
    assert.deepEqual(renderedRowIndices(container), ['0', '1', '2', '3'], 'all rows shown initially');
    const badge = container.querySelector('.lookup-error-badge');
    assert.ok(badge, 'broken-reference badge is rendered');
    assert.equal(badge.textContent.trim(), '⚠ 2', 'badge counts the two broken rows');
    assert.ok(!badge.classList.contains('lookup-error-badge-active'), 'badge starts inactive');

    // First click installs the filter: only the two deleted-target rows remain.
    badge.click();
    assert.deepEqual(renderedRowIndices(container), ['1', '3'], 'only the broken rows remain after filtering');
    const filter = getFilters(st)[2];
    assert.ok(filter && filter._lookupError, 'a _lookupError indices filter is installed on the column');
    const activeBadge = container.querySelector('.lookup-error-badge');
    assert.ok(activeBadge.classList.contains('lookup-error-badge-active'), 'badge flips to active');

    // Second click clears the filter and restores the full view.
    activeBadge.click();
    assert.deepEqual(renderedRowIndices(container), ['0', '1', '2', '3'], 'all rows restored after clearing');
    assert.equal(getFilters(st)[2], undefined, 'the filter is removed');
    assert.ok(
      !container.querySelector('.lookup-error-badge').classList.contains('lookup-error-badge-active'),
      'badge returns to inactive'
    );
  } finally {
    teardownBadgeDeps();
  }
});

test('badge keyboard activation: Enter and Space toggle the filter just like a click', () => {
  const { st, container } = buildBadgeState();
  try {
    renderTable(st);

    assert.deepEqual(renderedRowIndices(container), ['0', '1', '2', '3'], 'all rows shown initially');

    const pressKey = (key) => {
      const badge = container.querySelector('.lookup-error-badge');
      badge.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    };

    // Enter installs the filter: only the two deleted-target rows remain.
    pressKey('Enter');
    assert.deepEqual(renderedRowIndices(container), ['1', '3'], 'only the broken rows remain after Enter');
    assert.ok(getFilters(st)[2] && getFilters(st)[2]._lookupError, 'Enter installs the _lookupError filter');
    assert.ok(
      container.querySelector('.lookup-error-badge').classList.contains('lookup-error-badge-active'),
      'badge flips to active after Enter'
    );

    // Space clears the filter and restores the full view.
    pressKey(' ');
    assert.deepEqual(renderedRowIndices(container), ['0', '1', '2', '3'], 'all rows restored after Space');
    assert.equal(getFilters(st)[2], undefined, 'Space removes the filter');
    assert.ok(
      !container.querySelector('.lookup-error-badge').classList.contains('lookup-error-badge-active'),
      'badge returns to inactive after Space'
    );
  } finally {
    teardownBadgeDeps();
  }
});

test('badge title flips between "click to filter" and "click to clear" with the filter state', () => {
  const { st, container } = buildBadgeState();
  try {
    renderTable(st);
    const badge = container.querySelector('.lookup-error-badge');
    assert.ok(
      badge.title.includes('relation.lookup.header_click_to_filter'),
      'inactive badge invites filtering'
    );

    badge.click();
    const activeBadge = container.querySelector('.lookup-error-badge');
    assert.ok(
      activeBadge.title.includes('relation.lookup.header_click_to_clear'),
      'active badge invites clearing'
    );
  } finally {
    teardownBadgeDeps();
  }
});
