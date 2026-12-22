import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

import {
  setHierarchyDeps,
  navigateHierarchyDown,
} from '../client/src/core/hierarchy.js';
import {
  createRelationState,
  getCurrentHierarchyValue,
  setCurrentHierarchyValue,
  setCurrentView,
  setCurrentPage,
  getCurrentPage,
  setFilteredIndices,
  setSortedIndices,
} from '../client/src/core/state.js';
import {
  setFilteringDeps,
  applyFilters,
} from '../client/src/core/filtering.js';
import { setTableDeps, renderTable } from '../client/src/views/table.js';
import { setTableEventsDeps, attachTableEventListeners } from '../client/src/views/table-events.js';
import { setCardsDeps, renderCardsView } from '../client/src/views/cards.js';
import { setMultiOpsDeps } from '../client/src/ui/multi-operations.js';
import { setCellEditorDeps } from '../client/src/ui/cell-editors.js';
import { escapeHtml } from '../client/src/core/utils.js';

const ROOT = process.cwd();
const translationsSrc = fs.readFileSync(path.join(ROOT, 'client/src/relation-translations.js'), 'utf8');
const tableCssSrc = fs.readFileSync(path.join(ROOT, 'client/src/css/relation-table.css'), 'utf8');
const cardsCssSrc = fs.readFileSync(path.join(ROOT, 'client/src/css/relation-cards.css'), 'utf8');
const helpCssSrc = fs.readFileSync(path.join(ROOT, 'client/src/css/relation-help.css'), 'utf8');
const tokensCssSrc = fs.readFileSync(path.join(ROOT, 'client/src/css/tokens.css'), 'utf8');

function extractTranslationEntry(src, key) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`"${escaped}"\\s*:\\s*\\{([^}]+)\\}`);
  const m = src.match(re);
  if (!m) return null;
  const out = {};
  const pairRe = /(\w+)\s*:\s*"((?:\\.|[^"\\])*)"/g;
  let pm;
  while ((pm = pairRe.exec(m[1])) !== null) {
    out[pm[1]] = pm[2];
  }
  return out;
}

function makeHierarchyState(relOptionsOverride = {}) {
  const st = createRelationState();
  st.relation = {
    name: 'Categories',
    columns: {
      id: { kind: ['id'], name: 'id' },
      name: { kind: ['string'], name: 'name' },
      parent: { kind: ['string'], name: 'parent' },
    },
    items: [
      ['1', 'Animals', ''],     // parent (has child 2)
      ['2', 'Dogs', '1'],       // leaf under 1
      ['3', 'Minerals', ''],    // root-level leaf (0 children)
    ],
  };
  st.columnNames = ['id', 'name', 'parent'];
  st.columnTypes = ['id', 'string', 'string'];
  st.columnAtts = [
    { kind: ['id'], name: 'id' },
    { kind: ['string'], name: 'name' },
    { kind: ['string'], name: 'parent' },
  ];
  st.rel_options = {
    ...st.rel_options,
    show_hierarchy: true,
    hierarchy_column: 'parent',
    hierarchy_root_value: '',
    show_id: true,
    show_multicheck: true,
    show_natural_order: false,
    editable: false,
    general_line_options: [],
    ...relOptionsOverride,
  };
  return st;
}

describe('Hierarchy leaf feedback, cursors, and toast design', () => {
  let dom;
  let origWindow, origDocument, origHTMLElement, origRAF, origResizeObserver, origT, origTf;
  let toasts;
  let renderTableCalls;
  let renderCardsCalls;

  const translate = (k) => {
    const entry = extractTranslationEntry(translationsSrc, k);
    return (entry && entry.pt) || k;
  };

  beforeEach(() => {
    origWindow = globalThis.window;
    origDocument = globalThis.document;
    origHTMLElement = globalThis.HTMLElement;
    origRAF = globalThis.requestAnimationFrame;
    origResizeObserver = globalThis.ResizeObserver;
    origT = globalThis.t;
    origTf = globalThis.tf;

    dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>');
    globalThis.window = dom.window;
    globalThis.document = dom.window.document;
    globalThis.HTMLElement = dom.window.HTMLElement;
    globalThis.requestAnimationFrame = () => 0;
    globalThis.ResizeObserver = class { observe() {} disconnect() {} };

    dom.window.t = translate;
    dom.window.tf = (k) => translate(k);
    globalThis.t = dom.window.t;
    globalThis.tf = dom.window.tf;

    toasts = [];
    renderTableCalls = 0;
    renderCardsCalls = 0;

    setHierarchyDeps({
      renderTable: (st) => { renderTableCalls++; },
      renderCardsView: (st) => { renderCardsCalls++; },
      closeAllMenus: () => {},
      insertColumnAfterInVisible: () => {},
      showToast: (msg, type) => { toasts.push({ msg, type }); },
    });

    setFilteringDeps({
      t: translate,
      getVisibleColumnIndices: (st) => st.columnNames.map((_, i) => i),
      shouldShowHierarchy: (st) => Boolean(st?.rel_options?.show_hierarchy),
    });

    setCellEditorDeps({
      t: translate,
      tf: (k) => translate(k),
      getAtt: (st, idx) => st.columnAtts[idx],
      getColumnOptions: () => ({}),
      showToast: (msg, type) => { toasts.push({ msg, type }); },
    });
  });

  afterEach(() => {
    globalThis.window = origWindow;
    globalThis.document = origDocument;
    globalThis.HTMLElement = origHTMLElement;
    globalThis.requestAnimationFrame = origRAF;
    globalThis.ResizeObserver = origResizeObserver;
    globalThis.t = origT;
    globalThis.tf = origTf;
    dom.window.close();
  });

  it('defines relation.hierarchy.no_children in all 6 supported languages', () => {
    const entry = extractTranslationEntry(translationsSrc, 'relation.hierarchy.no_children');
    assert.ok(entry, 'relation.hierarchy.no_children must exist in relation-translations.js');
    for (const lang of ['pt', 'en', 'es', 'fr', 'it', 'de']) {
      assert.equal(typeof entry[lang], 'string', `missing ${lang} translation`);
      assert.ok(entry[lang].trim().length > 5, `${lang} translation must be non-empty`);
    }
  });

  it('navigateHierarchyDown shows a warning toast and does not navigate on a leaf row', () => {
    const st = makeHierarchyState();
    setCurrentHierarchyValue(st, '');
    setCurrentPage(st, 2);

    // Row index 2 is "Minerals" (root-level leaf, 0 direct children)
    navigateHierarchyDown(2, st);

    assert.equal(getCurrentHierarchyValue(st), '', 'hierarchy level stays unchanged');
    assert.equal(getCurrentPage(st), 2, 'page stays unchanged');
    assert.equal(renderTableCalls, 0, 'does not re-render table');
    assert.equal(renderCardsCalls, 0, 'does not re-render cards');
    assert.equal(toasts.length, 1);
    assert.equal(toasts[0].type, 'warning');
    assert.equal(toasts[0].msg, translate('relation.hierarchy.no_children'));
  });

  it('navigateHierarchyDown drills down normally on a parent row without showing a toast', () => {
    const st = makeHierarchyState();
    setCurrentPage(st, 2);
    setCurrentHierarchyValue(st, '');

    // Row index 0 is "Animals" (has child "Dogs")
    navigateHierarchyDown(0, st);

    assert.equal(getCurrentHierarchyValue(st), '1', 'drills down into parent id 1');
    assert.equal(getCurrentPage(st), 1, 'resets to page 1');
    assert.equal(renderTableCalls, 1, 're-renders table view');
    assert.equal(toasts.length, 0, 'no warning toast for parent row');
  });

  it('table view assigns hierarchy-parent-row / hierarchy-leaf-row and triggers warning toast on leaf dblclick', () => {
    const container = document.createElement('div');
    container.innerHTML = '<div class="relation-table-container"></div>';
    document.body.appendChild(container);

    const st = makeHierarchyState();
    st.container = container;
    setFilteredIndices(st, [0, 2]);
    setSortedIndices(st, [0, 2]);

    setTableEventsDeps({
      el: (sel) => container.querySelector(sel),
      getTotalPages: () => 1,
      isCardinalityMinUnmet: () => false,
      isCardinalityMaxReached: () => false,
      updateHeaderCheckbox: () => {},
      handleSort: () => {},
      toggleSelectAll: () => {},
      guardHierarchyCycle: () => true,
      showRowMenuForInstance: () => {},
      shouldShowHierarchy: (s) => Boolean(s?.rel_options?.show_hierarchy),
    });

    setTableDeps({
      appendDerivedCellInput: () => false,
      applyConditionalFormatting: () => {},
      attachTableEventListeners: (s, tc) => attachTableEventListeners(s, tc),
      el: (sel) => container.querySelector(sel),
      getColumnWidth: () => 0,
      getCurrentPageIndices: () => [0, 2],
      getSortIndicator: () => '',
      getVisibleColumnIndices: (s) => s.columnNames.map((_, i) => i),
      renderGroupByPanel: () => {},
      renderPagination: () => {},
      reorderRowByDragDrop: () => {},
      setupResizeHandle: () => {},
      shouldShowHierarchy: (s) => Boolean(s?.rel_options?.show_hierarchy),
      syncFooterColumnWidths: () => {},
      updateHeaderCheckbox: () => {},
    });

    renderTable(st);

    const parentTr = container.querySelector('tbody tr[data-row-idx="0"]');
    const leafTr = container.querySelector('tbody tr[data-row-idx="2"]');
    assert.ok(parentTr.classList.contains('hierarchy-parent-row'));
    assert.ok(!parentTr.classList.contains('hierarchy-leaf-row'));
    assert.ok(leafTr.classList.contains('hierarchy-leaf-row'));
    assert.ok(!leafTr.classList.contains('hierarchy-parent-row'));

    // Double-click leaf row -> warning toast, stays at root
    leafTr.dispatchEvent(new dom.window.MouseEvent('dblclick', { bubbles: true }));
    assert.equal(getCurrentHierarchyValue(st), '');
    assert.equal(toasts.length, 1);
    assert.equal(toasts[0].type, 'warning');
    assert.equal(toasts[0].msg, translate('relation.hierarchy.no_children'));

    // Double-click parent row -> navigates down into '1' without adding another toast
    parentTr.dispatchEvent(new dom.window.MouseEvent('dblclick', { bubbles: true }));
    assert.equal(getCurrentHierarchyValue(st), '1');
    assert.equal(toasts.length, 1);
  });

  it('cards view uses hierarchy-parent-card / hierarchy-leaf-card (no inline cursor) and shows a single warning toast on leaf double-click', () => {
    const container = document.createElement('div');
    container.className = 'relation-container';
    container.innerHTML = '<div class="cards-view-wrapper"><div class="cards-content"></div><div class="cards-navigation"></div></div>';
    document.body.appendChild(container);

    const st = makeHierarchyState();
    st.container = container;
    setCurrentView(st, 'cards');

    const openedRows = [];
    setMultiOpsDeps({
      t: translate,
      tf: (k) => translate(k),
      isCardinalityMaxReached: () => false,
      getSelectedRows: () => new Set(),
      getSortedIndices: () => [0, 2],
      getCardsPageSize: () => 20,
      getCardsCurrentPage: () => 1,
      getCurrentView: () => 'cards',
      renderTable: () => {},
    });

    setCardsDeps({
      t: translate,
      tf: (k) => translate(k),
      el: (sel) => container.querySelector(sel),
      escapeHtml,
      getAtt: (s, idx) => s.columnAtts[idx],
      getAttDisplayName: (s, name) => name,
      formatCellValue: (v) => (v == null ? '' : escapeHtml(String(v))),
      getColumnOptions: () => ({}),
      buildMultiOptionsMenuHtml: () => '',
      handleMultiAction: () => {},
      shouldShowHierarchy: (s) => Boolean(s?.rel_options?.show_hierarchy),
      showNestedRelationDialog: () => {},
      closeAllMenus: () => {},
      showGenericDialog: () => {},
      renderQrToCanvas: () => {},
      applyFilters: (s) => applyFilters(s),
      applySorting: (s) => {
        setFilteredIndices(s, [0, 2]);
        setSortedIndices(s, [0, 2]);
      },
      handleRowOperation: (s, rowIdx, action) => openedRows.push({ rowIdx, action }),
    });

    renderCardsView(st);

    const parentCard = container.querySelector('.data-card[data-row-idx="0"]');
    const leafCard = container.querySelector('.data-card[data-row-idx="2"]');

    assert.ok(parentCard.classList.contains('hierarchy-parent-card'));
    assert.ok(!parentCard.classList.contains('hierarchy-leaf-card'));
    assert.equal(parentCard.style.cursor, '', 'inline cursor must not be set on parent cards');

    assert.ok(leafCard.classList.contains('hierarchy-leaf-card'));
    assert.ok(leafCard.classList.contains('leaf-node'));
    assert.equal(leafCard.dataset.leaf, 'true');
    assert.equal(leafCard.style.cursor, '', 'inline cursor must not be set on leaf cards');

    // Simulate real browser double-click sequence: click(detail=2) immediately followed by dblclick
    leafCard.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, detail: 2 }));
    leafCard.dispatchEvent(new dom.window.MouseEvent('dblclick', { bubbles: true, detail: 2 }));

    assert.equal(getCurrentHierarchyValue(st), '', 'leaf card double-click does not navigate');
    assert.equal(openedRows.length, 0, 'leaf card double-click does not open record');
    assert.equal(toasts.length, 1, 'shows exactly one warning toast (no duplicate)');
    assert.equal(toasts[0].type, 'warning');
    assert.equal(toasts[0].msg, translate('relation.hierarchy.no_children'));

    // Synthetic dblclick alone on parent card navigates down
    parentCard.dispatchEvent(new dom.window.MouseEvent('dblclick', { bubbles: true }));
    assert.equal(getCurrentHierarchyValue(st), '1');
    assert.equal(renderCardsCalls, 1);
    assert.equal(toasts.length, 1);
  });

  it('CSS rules differentiate parent vs leaf cursors and preserve interactive control cursors', () => {
    assert.match(tableCssSrc, /tr\.hierarchy-parent-row\s*\{\s*cursor:\s*zoom-in;/);
    assert.match(tableCssSrc, /tr\.hierarchy-leaf-row\s*\{\s*cursor:\s*not-allowed;/);
    assert.match(tableCssSrc, /tr\.hierarchy-leaf-row\s*:is\([^)]*button[^)]*input\[type="checkbox"\][^)]*\)\s*\{\s*cursor:\s*pointer;/);
    assert.match(tableCssSrc, /tr\.hierarchy-leaf-row\s*\.drag-handle\s*\{\s*cursor:\s*grab;/);

    assert.match(cardsCssSrc, /\.data-card\.hierarchy-parent-card\s*\{\s*cursor:\s*zoom-in;/);
    assert.match(cardsCssSrc, /\.data-card\.hierarchy-leaf-card\s*\{\s*cursor:\s*not-allowed;/);
    assert.match(cardsCssSrc, /\.data-card\.hierarchy-leaf-card\s*:is\([^)]*\.data-card-title[^)]*\)\s*\{\s*cursor:\s*pointer;/);
  });

  it('toast design tokens are defined for light and dark themes and used by relation-help.css', () => {
    const darkIdx = tokensCssSrc.indexOf('[data-theme="dark"]');
    assert.ok(darkIdx > 0);
    const lightBlock = tokensCssSrc.slice(0, darkIdx);
    const darkBlock = tokensCssSrc.slice(darkIdx);

    for (const variant of ['info', 'success', 'warning', 'error']) {
      for (const prop of ['bg', 'border', 'accent', 'text']) {
        const token = `--toast-${variant}-${prop}:`;
        assert.ok(lightBlock.includes(token), `light theme missing ${token}`);
        assert.ok(darkBlock.includes(token), `dark theme missing ${token}`);
      }
    }
    assert.ok(lightBlock.includes('--toast-shadow:'));
    assert.ok(darkBlock.includes('--toast-shadow:'));

    // relation-help.css uses the new tokens and no longer uses saturated *-600 backgrounds
    for (const variant of ['info', 'success', 'warning', 'error']) {
      assert.ok(helpCssSrc.includes(`var(--toast-${variant}-bg)`));
      assert.ok(helpCssSrc.includes(`var(--toast-${variant}-border)`));
      assert.ok(helpCssSrc.includes(`var(--toast-${variant}-accent)`));
      assert.ok(helpCssSrc.includes(`var(--toast-${variant}-text)`));
    }
    assert.doesNotMatch(helpCssSrc, /\.toast-(success|error|info|warning)\s*\{\s*background:\s*var\(--(success|error|primary|amber)-600\)/);
  });
});
