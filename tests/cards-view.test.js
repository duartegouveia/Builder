import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

import { PRODUCT_CATEGORY_JSON } from '../client/src/entities_as_json.js';
import {
  createRelationState,
  getSelectedRows,
  getCardsPageSize,
  setCardsPageSize,
  getCardsCurrentPage,
  setCardsCurrentPage,
  getQuickSearchText,
  getSortedIndices,
  setFilteredIndices,
  setSortedIndices,
  setShowAllDescendants,
  getHighlightedRow
} from '../client/src/core/state.js';
import { setFilteringDeps, applyFilters, applyQuickSearch, filterByQuickSearch } from '../client/src/core/filtering.js';
import { setCardsDeps, renderCardsView, resolveCardTitleColumn } from '../client/src/views/cards.js';
import { setMultiOpsDeps, buildMultiOptionsMenuHtml, handleMultiAction } from '../client/src/ui/multi-operations.js';
import { getAttDisplayName } from '../client/src/core/attribute-display.js';
import { getAtt } from '../client/src/core/column-introspection.js';

const transCtx = { window: {}, document: { querySelectorAll: () => [], addEventListener: () => {} }, localStorage: { getItem: () => null, setItem: () => {} } };
vm.runInNewContext(fs.readFileSync(new URL('../client/src/relation-translations.js', import.meta.url), 'utf8'), transCtx);
const RELATION_TRANSLATIONS = transCtx.window.RELATION_TRANSLATIONS;

function translate(key) {
  const entry = RELATION_TRANSLATIONS[key];
  if (!entry) return key;
  return entry.pt || entry.en || key;
}

function translateFmt(key, params = {}) {
  let out = translate(key);
  for (const [k, v] of Object.entries(params)) {
    out = out.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v));
  }
  return out;
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildCategoryState(overrides = {}) {
  const rel = JSON.parse(JSON.stringify(PRODUCT_CATEGORY_JSON));
  if (overrides.items !== undefined) rel.items = overrides.items;
  if (overrides.rel_options) Object.assign(rel.rel_options, overrides.rel_options);

  const st = createRelationState();
  st.relation = rel;
  st.columnNames = Object.keys(rel.columns);
  st.columnTypes = st.columnNames.map((k) => {
    const def = rel.columns[k];
    if (typeof def === 'string') return def;
    const kind = Array.isArray(def.attribute_kind) ? def.attribute_kind[0] : 'string';
    return kind === 'association' ? 'relation' : kind;
  });
  st.columnAtts = st.columnNames.map((k) => {
    const def = rel.columns[k];
    return typeof def === 'object' ? def : null;
  });
  st.rel_options = {
    editable: true,
    show_multicheck: true,
    show_natural_order: true,
    show_id: false,
    show_hierarchy: false,
    hierarchy_show_column: 'name',
    general_multi_options: ['Invert Page', 'Invert All', 'Check All', 'Uncheck All'],
    ...rel.rel_options,
    ...(overrides.rel_options || {})
  };
  return st;
}

function mountCardsDom(doc) {
  const container = doc.createElement('div');
  container.className = 'relation-container';
  container.innerHTML = `
    <div class="quick-search-wrapper">
      <input type="text" class="quick-search-input" value="">
      <button class="quick-search-clear" style="display:none;">✕</button>
    </div>
    <div class="cards-view-wrapper">
      <div class="cards-content"></div>
      <div class="cards-navigation"></div>
    </div>
  `;
  doc.body.appendChild(container);
  return container;
}

describe('Cards view — filtering, labels, keyboard & Table continuity', () => {
  let dom;
  let origWindow, origDocument, origHTMLElement, origResizeObserver;
  let openedRows;

  beforeEach(() => {
    dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
    origWindow = globalThis.window;
    origDocument = globalThis.document;
    origHTMLElement = globalThis.HTMLElement;
    origResizeObserver = globalThis.ResizeObserver;

    globalThis.window = dom.window;
    globalThis.document = dom.window.document;
    globalThis.HTMLElement = dom.window.HTMLElement;
    globalThis.ResizeObserver = undefined;
    dom.window.currentLang = 'pt';
    dom.window.t = translate;
    dom.window.tf = translateFmt;

    openedRows = [];

    setFilteringDeps({
      t: translate,
      getVisibleColumnIndices: (st) => st.columnNames.map((_, i) => i),
      shouldShowHierarchy: (st) => Boolean(st?.rel_options?.show_hierarchy)
    });

    setMultiOpsDeps({
      t: translate,
      tf: translateFmt,
      isCardinalityMaxReached: () => false,
      getSelectedRows,
      getSortedIndices,
      getCardsPageSize,
      getCardsCurrentPage,
      getCurrentView: () => 'cards',
      renderTable: () => {}
    });

    setCardsDeps({
      t: translate,
      tf: translateFmt,
      el: (sel) => document.querySelector(sel),
      escapeHtml,
      getAtt,
      getAttDisplayName,
      formatCellValue: (value, type) => {
        if (type === 'relation' && value && Array.isArray(value.items)) {
          if (value.items.length === 0) return '—';
          return value.items.map((r) => {
            const fk = r[2];
            const found = PRODUCT_CATEGORY_JSON.items.find((it) => String(it[0]) === String(fk));
            return found ? found[2] : String(fk);
          }).join(', ');
        }
        return value == null ? '' : escapeHtml(String(value));
      },
      getColumnOptions: () => ({}),
      buildMultiOptionsMenuHtml,
      handleMultiAction,
      shouldShowHierarchy: (st) => Boolean(st?.rel_options?.show_hierarchy),
      showNestedRelationDialog: () => {},
      closeAllMenus: () => {},
      showGenericDialog: () => {},
      renderQrToCanvas: () => {},
      applyFilters: (st) => {
        applyFilters(st);
      },
      applySorting: (st) => {
        const filtered = st.relation.items.map((_, i) => i);
        const searched = filterByQuickSearch(st, filtered);
        setFilteredIndices(st, filtered);
        setSortedIndices(st, searched);
      },
      handleRowOperation: (st, rowIdx, action) => {
        openedRows.push({ rowIdx, id: st.relation.items[rowIdx][0], action });
      }
    });
  });

  afterEach(() => {
    globalThis.window = origWindow;
    globalThis.document = origDocument;
    globalThis.HTMLElement = origHTMLElement;
    globalThis.ResizeObserver = origResizeObserver;
    dom.window.close();
  });

  it('shows 3 of 16 for "dog" from page 2 with 9 cards per page, and uses "cartões por página"', () => {
    const st = buildCategoryState({ rel_options: { show_hierarchy: false } });
    st.container = mountCardsDom(document);

    // Start on page 2 with 9 cards per page across 16 categories
    setCardsPageSize(st, 9);
    setCardsCurrentPage(st, 2);
    renderCardsView(st);

    assert.equal(getCardsPageSize(st), 9);
    assert.equal(getCardsCurrentPage(st), 2);
    assert.equal(st.container.querySelectorAll('.data-card').length, 7); // 16 - 9 = 7 on page 2
    assert.equal(st.container.querySelector('[data-testid="cards-info-visible"]').textContent, '16 de 16');

    const sizeOptions = Array.from(st.container.querySelectorAll('.cards-page-size option')).map((o) => o.textContent);
    assert.ok(sizeOptions.some((txt) => txt.includes('9 cartões por página')), 'expected "9 cartões por página" option');
    assert.ok(sizeOptions.every((txt) => !txt.includes('por card')), 'must not show "por card"');

    // Search "dog" while on page 2
    applyQuickSearch(st, 'dog');
    renderCardsView(st);

    const cards = Array.from(st.container.querySelectorAll('.data-card'));
    assert.equal(cards.length, 3);
    assert.equal(getCardsCurrentPage(st), 1);
    assert.equal(st.container.querySelector('[data-testid="cards-info-visible"]').textContent, '3 de 16');
    assert.equal(st.container.querySelector('[data-testid="cards-info-total"]').textContent, '16 total');
    assert.equal(st.container.querySelector('[data-testid="cards-info-filtered"]').textContent, '3 filtrados');
    assert.equal(st.container.querySelector('[data-testid="cards-info-selected"]').textContent, '0 marcados');

    const titles = cards.map((c) => c.querySelector('[data-testid="card-title"]').textContent);
    assert.deepEqual(titles, ['Dog Food', 'Dry Dog Food', 'Wet Dog Food']);
  });

  it('uses configured display column as title, shows Referência and Pai labels, and never suppresses equal values across distinct fields', () => {
    const st = buildCategoryState({ rel_options: { show_hierarchy: false, show_id: true } });
    st.container = mountCardsDom(document);

    assert.equal(resolveCardTitleColumn(st), st.columnNames.indexOf('name'));

    applyQuickSearch(st, 'dog');
    renderCardsView(st);

    const firstCard = st.container.querySelector('.data-card[data-row-id="3"]');
    assert.ok(firstCard, 'Dog Food card (id=3) should carry data-row-id="3"');
    assert.equal(firstCard.querySelector('[data-testid="card-title"]').textContent, 'Dog Food');

    const fields = Array.from(firstCard.querySelectorAll('.data-card-field')).map((f) => ({
      col: f.dataset.colName,
      label: f.querySelector('.data-card-label')?.textContent,
      value: f.querySelector('.data-card-value')?.textContent
    }));

    // Both id ("3") and external_ref ("3") have the exact same value — BOTH must appear with distinct labels
    const idField = fields.find((f) => f.col === 'id');
    const refField = fields.find((f) => f.col === 'external_ref');
    const parentField = fields.find((f) => f.col === 'parent');

    assert.ok(idField, 'ID field must be shown when show_id is true');
    assert.equal(idField.label, 'ID:');
    assert.equal(idField.value, '3');

    assert.ok(refField, 'Referência Externa field must be shown');
    assert.match(refField.label, /Referência/);
    assert.equal(refField.value, '3');

    assert.ok(parentField, 'Pai field must be shown');
    assert.equal(parentField.label, 'Pai:');
    assert.equal(parentField.value, 'Pet Food');
  });

  it('distinguishes empty relation from no-results search and provides Limpar button', () => {
    // 1. Truly empty relation -> no Limpar button
    const emptySt = buildCategoryState({ items: [] });
    emptySt.container = mountCardsDom(document);
    renderCardsView(emptySt);
    assert.ok(emptySt.container.querySelector('[data-testid="cards-empty-relation"]'));
    assert.equal(emptySt.container.querySelector('[data-testid="cards-clear-search"]'), null);

    // 2. Non-empty relation with zero matching search results -> shows Sem resultados + Limpar
    const st = buildCategoryState({ rel_options: { show_hierarchy: false } });
    st.container = mountCardsDom(document);
    applyQuickSearch(st, 'nao_existe_xyz');
    renderCardsView(st);

    assert.ok(st.container.querySelector('[data-testid="cards-no-results"]'));
    const clearBtn = st.container.querySelector('[data-testid="cards-clear-search"]');
    assert.ok(clearBtn);
    assert.equal(clearBtn.textContent, 'Limpar');
    assert.equal(st.container.querySelector('[data-testid="cards-info-visible"]').textContent, '0 de 16');

    // Click Limpar -> restores all 16 categories
    clearBtn.click();
    assert.equal(getQuickSearchText(st), '');
    assert.equal(st.container.querySelector('[data-testid="cards-info-visible"]').textContent, '16 de 16');
    assert.ok(st.container.querySelectorAll('.data-card').length > 0);
  });

  it('supports independent keyboard selection (Space) and record opening (Enter) and preserves ID + filter + selection', () => {
    const st = buildCategoryState({ rel_options: { show_hierarchy: false } });
    st.container = mountCardsDom(document);

    applyQuickSearch(st, 'dog');
    renderCardsView(st);

    const dryDogCard = st.container.querySelector('.data-card[data-row-id="15"]');
    assert.ok(dryDogCard, 'Dry Dog Food card (id=15) should render');
    const rowIdx = parseInt(dryDogCard.dataset.rowIdx, 10);

    // Space toggles selection WITHOUT opening the record
    dryDogCard.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    assert.equal(getSelectedRows(st).has(rowIdx), true);
    assert.equal(openedRows.length, 0);
    assert.equal(st.container.querySelector('[data-testid="cards-info-selected"]').textContent, '1 marcados');

    // Enter opens the record WITHOUT toggling selection off
    const refreshedCard = st.container.querySelector('.data-card[data-row-id="15"]');
    refreshedCard.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    assert.equal(openedRows.length, 1);
    assert.equal(openedRows[0].id, '15');
    assert.ok(openedRows[0].action === 'edit-row' || openedRows[0].action === 'view-row', `Expected edit-row or view-row, got ${openedRows[0].action}`);
    assert.equal(getSelectedRows(st).has(rowIdx), true);
    assert.equal(getHighlightedRow(st), rowIdx);

    // Shared state for Table view keeps exact same quick search, filtered indices, and selected record ID
    assert.equal(getQuickSearchText(st), 'dog');
    const selectedIds = [...getSelectedRows(st)].map((idx) => st.relation.items[idx][0]);
    assert.deepEqual(selectedIds, ['15']);
    assert.equal(getSortedIndices(st).length, 3);
  });

  it('renders the decorative pyramid SVG in the cards hierarchy indicator without the tree emoji', () => {
    const st = buildCategoryState({ rel_options: { show_hierarchy: true } });
    st.container = mountCardsDom(document);
    applyFilters(st);
    renderCardsView(st);

    const indicator = st.container.querySelector('[data-testid="cards-hierarchy-breadcrumb"] .hierarchy-indicator');
    assert.ok(indicator, 'cards hierarchy indicator is rendered');
    assert.ok(!indicator.textContent.includes('🌳'), 'tree emoji is removed');
    assert.equal(indicator.textContent.trim(), 'Hierarquia:');

    const svg = indicator.querySelector('svg.hierarchy-indicator-icon');
    assert.ok(svg, 'pyramid SVG icon is rendered inside cards hierarchy indicator');
    assert.equal(svg.getAttribute('aria-hidden'), 'true');
    assert.equal(svg.getAttribute('stroke'), 'currentColor');
    assert.ok(svg.querySelectorAll('path').length >= 2, 'pyramid SVG draws outline and front edge');
  });
});
