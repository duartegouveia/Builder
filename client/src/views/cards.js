/**
 * @file views/cards.js — Cards view rendering module
 *
 * Renders relation data as a responsive card grid instead of a table.
 * Each card represents one row, with fields displayed inside it.
 * Supports pagination, selection (checkboxes), highlighting, hierarchy
 * breadcrumbs, audit columns, lookup resolution, nested relations,
 * GPS/HTML/QR-code/button special field rendering, and multi-action menus.
 *
 * **Patterns used**:
 * - Dependency injection via `_deps` object (set by `setCardsDeps`)
 * - All external functions (translation, escaping, formatting, dialogs)
 *   are accessed through `_deps` with safe fallback stubs
 * - DOM is generated as HTML strings then inserted via `innerHTML`,
 *   followed by imperative event-listener attachment
 * - ResizeObserver auto-adjusts cards-per-row on container resize
 *
 * **Potential issues / refactoring notes**:
 * - `renderCardsView` is a single ~350-line function doing layout
 *   calculation, HTML generation, and event wiring — could benefit from
 *   being split into smaller helpers (buildCardHtml, attachCardEvents, etc.)
 * - ResizeObserver is only created for the non-container (global) case;
 *   for container-scoped instances the grid won't auto-adapt on resize
 * - `pageSizeOptions` are recalculated every render and mutate the
 *   stored page size as a side-effect, which may cause subtle jumps
 * - Event listeners are re-attached on every render without cleanup;
 *   since `innerHTML` replaces the DOM this is safe but wasteful for
 *   the ResizeObserver which is only guarded by a module-level flag
 * - The `activeKind === 'group'` skip inside cards relies on
 *   `colAtt.attribute_kind` being an array; single-kind group columns
 *   are not explicitly skipped here (handled upstream by table logic)
 */

import { isTemplateMode, persistTemplates, renderTemplateTopBar } from '../core/templates.js';
import { state, getSortedIndices, getFilteredIndices, setFilteredIndices, setSortedIndices,
  getCurrentView, getCardsPageSize, setCardsPageSize, getCardsCurrentPage, setCardsCurrentPage,
  getSelectedRows, getHighlightedRow, setHighlightedRow, setCurrentHierarchyValue, setCurrentPage,
  getShowAllDescendants, setShowAllDescendants, getFilters, setFilters, getQuickSearchText } from '../core/state.js';
import { getActiveKind } from '../core/column-introspection.js';
import { buildHierarchyPath, countDirectChildren, countAllDescendants, HIERARCHY_PYRAMID_ICON_SVG, navigateHierarchyDown } from '../core/hierarchy.js';
import { isAuditAtt, getAuditColumnIndices, hasAnyAuditColumns, formatAuditDisplay } from '../core/audit.js';
import { isLookupAtt, getLookupConfig, resolveLookupPath } from '../core/lookups.js';
import { resolveDerivedCell } from '../core/derived.js';
import { isAssociationAtt, getAssociationConfig } from '../core/associations.js';
import { resolveAssociationFkLabel } from '../ui/cell-renderers.js';
import { resolveOptionsForDisplay } from '../core/options.js';
import { getNumberConfig, formatNumberValue } from '../core/validation.js';
import { DEFAULT_REL_OPTIONS } from '../core/constants.js';
import { applyQuickSearch } from '../core/filtering.js';
import { paginateIndices, countHiddenSelections } from '../core/pagination.js';
import { resolveSelectionScopes } from './selection-scope.js';

/** @type {Object} Dependency-injection container populated by `setCardsDeps`. */
let _deps = {};

/** @type {ResizeObserver|null} Module-level observer for auto-resizing the card grid. */
let cardsResizeObserver = null;

/**
 * Registers external dependencies used by this module.
 *
 * Called once during application bootstrap (from `relation-builder.js`)
 * to inject shared helpers such as `t`, `el`, `escapeHtml`,
 * `getAtt`, `formatCellValue`, dialog openers, etc.
 *
 * @param {Object} deps — Map of named helper functions.
 */
export function setCardsDeps(deps) {
  _deps = deps;
}

/**
 * Translates a key using the injected `t()` function.
 * Falls back to returning the raw key if `_deps.t` is not set.
 *
 * @param {string} key — Translation key (e.g. `'relation.cards.no_data'`).
 * @returns {string} Translated string or the key itself.
 */
function t(key) { return _deps.t ? _deps.t(key) : key; }

/**
 * Translates a key with placeholder params using the injected `tf()` function.
 * Falls back to the raw key if `_deps.tf` is not set.
 *
 * @param {string} key — Translation key.
 * @param {Object} [params] — Placeholder substitution map.
 * @returns {string} Translated string or the key itself.
 */
function tf(key, params) { return _deps.tf ? _deps.tf(key, params) : key; }

/**
 * Queries a DOM element by CSS selector using the injected `el()` helper.
 * Falls back to `document.querySelector` if `_deps.el` is not set.
 *
 * @param {string} selector — CSS selector string.
 * @returns {Element|null}
 */
function el(selector) { return _deps.el ? _deps.el(selector) : document.querySelector(selector); }

/**
 * Escapes HTML special characters in a string.
 * Falls back to returning the raw string if `_deps.escapeHtml` is not set.
 *
 * @param {string} s — Raw string.
 * @returns {string} HTML-safe string.
 */
function escapeHtml(s) { return _deps.escapeHtml ? _deps.escapeHtml(s) : s; }

/**
 * Retrieves the attribute (column definition) object for a given column index.
 *
 * @param {Object} st — Relation state.
 * @param {number} colIdx — Column index.
 * @returns {Object|null} Attribute definition or null.
 */
function getAtt(st, colIdx) { return _deps.getAtt ? _deps.getAtt(st, colIdx) : null; }

/**
 * Returns the display name for a column (respecting i18n overrides).
 *
 * @param {Object} st — Relation state.
 * @param {number} colIdx — Column index.
 * @returns {string} Display name.
 */
function getAttDisplayName(st, colIdx) { return _deps.getAttDisplayName ? _deps.getAttDisplayName(st, colIdx) : (st.columnNames?.[colIdx] || ''); }

/**
 * Formats a cell value for display (e.g. dates, booleans, selects, colors).
 *
 * @param {*} value — Raw cell value.
 * @param {string} type — Column kind/type.
 * @param {string} colName — Column name.
 * @param {Object} st — Relation state.
 * @returns {string} HTML-safe display string.
 */
function formatCellValue(value, type, colName, st) { return _deps.formatCellValue ? _deps.formatCellValue(value, type, colName, st) : String(value ?? ''); }

/**
 * Returns options map for a select-type column.
 *
 * @param {Object} st — Relation state.
 * @param {string} colName — Column name.
 * @returns {Object} Key-value map of select options.
 */
function getColumnOptions(st, colName) { return _deps.getColumnOptions ? _deps.getColumnOptions(st, colName) : {}; }

/**
 * Builds the HTML for the multi-selection actions dropdown menu.
 *
 * @param {Object} st — Relation state.
 * @param {number} selectedCount — Number of currently selected rows.
 * @param {number} filteredCount — Number of filtered (visible) rows.
 * @returns {string} HTML string for the menu.
 */
function buildMultiOptionsMenuHtml(st, selectedCount, filteredCount, matchingIndices, pageIndices) { return _deps.buildMultiOptionsMenuHtml ? _deps.buildMultiOptionsMenuHtml(st, selectedCount, filteredCount, matchingIndices, pageIndices) : ''; }

/**
 * Dispatches a multi-row action (e.g. delete, export) on the selected rows.
 *
 * @param {Object} st — Relation state.
 * @param {string} action — Action identifier.
 * @param {Object} opts — Options including page/all indices and render callback.
 */
function handleMultiAction(st, action, opts) { return _deps.handleMultiAction ? _deps.handleMultiAction(st, action, opts) : undefined; }

/**
 * Checks whether the hierarchy feature should be displayed for this relation.
 *
 * @param {Object} st — Relation state.
 * @returns {boolean}
 */
function shouldShowHierarchy(st) { return _deps.shouldShowHierarchy ? _deps.shouldShowHierarchy(st) : false; }

/**
 * Opens a dialog to view/edit a nested relation (sub-table) cell.
 *
 * @param {number} rowIdx — Row index in items.
 * @param {number} colIdx — Column index.
 * @param {Object} st — Relation state.
 */
function showNestedRelationDialog(rowIdx, colIdx, st) { return _deps.showNestedRelationDialog ? _deps.showNestedRelationDialog(rowIdx, colIdx, st) : undefined; }

/**
 * Closes all open dropdown/context menus.
 */
function closeAllMenus() { return _deps.closeAllMenus ? _deps.closeAllMenus() : undefined; }

/**
 * Opens a generic modal dialog with arbitrary HTML content.
 *
 * @param {string} title — Dialog title.
 * @param {string} contentHtml — HTML body of the dialog.
 */
function showGenericDialog(title, contentHtml) { return _deps.showGenericDialog ? _deps.showGenericDialog(title, contentHtml) : undefined; }

/**
 * Renders a QR code onto a canvas element.
 *
 * @param {HTMLCanvasElement} canvas — Target canvas.
 * @param {string} data — Data to encode.
 * @param {number} size — Pixel size of the QR code.
 */
function renderQrToCanvas(canvas, data, size) { return _deps.renderQrToCanvas ? _deps.renderQrToCanvas(canvas, data, size) : undefined; }

/**
 * Executes a per-row line action (e.g. view, edit, delete).
 *
 * @param {Object} st — Relation state.
 * @param {string} action — Action name.
 * @param {number} rowIdx — Target row index.
 */
function handleLineAction(st, action, rowIdx) { return _deps.handleLineAction ? _deps.handleLineAction(st, action, rowIdx) : undefined; }

/**
 * Opens a row operation (e.g. 'edit-row', 'view-row') for a given row.
 *
 * @param {Object} st — Relation state.
 * @param {number} rowIdx — Target row index.
 * @param {string} action — Row operation identifier.
 */
function handleRowOperation(st, rowIdx, action) { return _deps.handleRowOperation ? _deps.handleRowOperation(st, rowIdx, action) : undefined; }

/**
 * Renders the full cards view for a relation, replacing the content of
 * `.cards-view-wrapper` with a paginated, responsive card grid.
 *
 * **Algorithm**:
 * 1. Locate DOM containers (`.cards-view-wrapper`, `.cards-content`,
 *    `.cards-navigation`) either scoped to `st.container` or globally.
 * 2. If no items exist, show an empty-state message.
 * 3. Initialize sorted/filtered index arrays if empty.
 * 4. Set up a `ResizeObserver` (once) to re-render on container resize.
 * 5. Compute `cardsPerRow` from container width (min 2 columns).
 * 6. Compute pagination: page size, total pages, current slice.
 * 7. If hierarchy is enabled, render a breadcrumb bar with navigation
 *    and a "show all descendants" checkbox.
 * 8. Build card HTML for each row in the current page:
 *    - Skip audit columns and `group`-kind columns.
 *    - Resolve lookup values via `resolveLookupPath`.
 *    - Format each cell value and build a tooltip.
 *    - Wide fields (`textarea`, `relation`, `string`) get a CSS modifier.
 * 9. Insert cards HTML and attach special-field event handlers:
 *    - GPS icons → open coordinates dialog with OpenStreetMap link
 *    - HTML icons → show raw HTML content in a dialog
 *    - Button icons → show available line actions in a dialog
 *    - QR icons → render QR codes onto embedded canvases
 * 10. Build pagination/navigation bar with page size selector,
 *     page buttons (first/prev/next/last), and multi-action menu.
 * 11. Attach checkbox (selection), click (highlight toggle),
 *     nested-relation click, pagination, and multi-action event handlers.
 *
 * **Side-effects**:
 * - Mutates `st` pagination/selection state via state setters.
 * - Replaces `innerHTML` of cards content and navigation containers.
 * - Creates a module-level `ResizeObserver` on first non-container call.
 *
 * @param {Object} [st=state] — Relation state object (defaults to global state).
 */
/**
 * Resolves which column index supplies the card's primary title.
 * Prefers the relation's configured display column (`card_title_column`,
 * `display_column`, or `hierarchy_show_column`), then a visible `name`/`title`
 * column, and finally the first visible non-id/non-audit/non-group column.
 *
 * @param {Object} st — Relation state.
 * @returns {number} Column index, or -1 if none found.
 */
export function resolveCardTitleColumn(st) {
  const names = st.columnNames || [];
  const types = st.columnTypes || [];
  const ro = st.rel_options || {};

  const isEligible = (idx) => {
    if (idx < 0 || idx >= names.length) return false;
    const colAtt = getAtt(st, idx);
    if (isAuditAtt(colAtt)) return false;
    if (colAtt && colAtt.visible === false) return false;
    if (colAtt && Array.isArray(colAtt.attribute_kind)) {
      const activeKind = getActiveKind(colAtt);
      if (activeKind === 'group' || activeKind === 'tabsheet' || activeKind === 'accordion') return false;
    }
    return true;
  };

  for (const key of ['card_title_column', 'display_column', 'hierarchy_show_column']) {
    const colName = ro[key];
    if (typeof colName === 'string' && colName) {
      const idx = names.indexOf(colName);
      if (isEligible(idx)) return idx;
    }
  }

  for (const preferred of ['name', 'title']) {
    const idx = names.findIndex((n, i) => String(n).toLowerCase() === preferred && isEligible(i));
    if (idx >= 0) return idx;
  }

  return names.findIndex((_, i) => types[i] !== 'id' && isEligible(i));
}

export function renderCardsView(st = state) {
  if (isTemplateMode(st)) {
    persistTemplates(st);
    renderTemplateTopBar(st);
  }
  if (!st.relation) return;
  
  const wrapper = st.container ? st.container.querySelector('.cards-view-wrapper') : el('.cards-view-wrapper');
  const cardsContent = st.container ? st.container.querySelector('.cards-content') : el('.cards-content');
  const cardsNavigation = st.container ? st.container.querySelector('.cards-navigation') : el('.cards-navigation');
  
  if (!wrapper || !cardsContent || !cardsNavigation) return;
  
  if (!st.relation.items || st.relation.items.length === 0) {
    cardsContent.innerHTML = '<div class="empty-relation-state" data-testid="cards-empty-relation"><p class="text-muted-foreground text-center py-8">' + escapeHtml(t('relation.cards.no_data')) + '</p></div>';
    cardsNavigation.innerHTML = '';
    return;
  }
  
  if (_deps.applyFilters) {
    _deps.applyFilters(st);
  }
  if (_deps.applySorting) {
    _deps.applySorting(st);
  }
  const hasColumnFilter = Object.keys(getFilters(st) || {}).length > 0;
  const hasQuickSearch = Boolean(getQuickSearchText(st));
  const hasActiveFilter = hasColumnFilter || hasQuickSearch || shouldShowHierarchy(st);
  if (!hasActiveFilter && getSortedIndices(st).length === 0 && getFilteredIndices(st).length === 0) {
    setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
    setSortedIndices(st, [...getFilteredIndices(st)]);
  }
  
  const indices = getSortedIndices(st);
  
  if (!st.container && !cardsResizeObserver && typeof ResizeObserver !== 'undefined') {
    cardsResizeObserver = new ResizeObserver(() => {
      if (getCurrentView(st) === 'cards') {
        renderCardsView(st);
      }
    });
    cardsResizeObserver.observe(wrapper);
  }
  
  const containerWidth = wrapper.offsetWidth || 900;
  const cardMinWidth = 320;
  const cardsPerRow = Math.max(1, Math.floor(containerWidth / cardMinWidth));
  
  const currentPageSize = Number(getCardsPageSize(st));
  const baseSizes = [6, 9, 12, 18, 24];
  const pageSizeSet = new Set(baseSizes);
  if (Number.isInteger(currentPageSize) && currentPageSize > 0) {
    pageSizeSet.add(currentPageSize);
  } else {
    setCardsPageSize(st, 9);
  }
  const pageSizeOptions = [...pageSizeSet].sort((a, b) => a - b);
  
  const totalItems = indices.length;
  const page = paginateIndices(indices, getCardsPageSize(st), getCardsCurrentPage(st));
  if (totalItems > 0 && getCardsCurrentPage(st) !== page.currentPage) {
    setCardsCurrentPage(st, page.currentPage);
  }
  const totalPages = page.totalPages;
  const currentPage = page.currentPage;
  const pageIndices = page.pageIndices;
  
  const existingBcPrev = wrapper.querySelector('.cards-breadcrumb-bar');
  if (existingBcPrev) existingBcPrev.remove();
  const showHierarchy = shouldShowHierarchy(st);
  if (showHierarchy) {
    let breadcrumbHtml = '<div class="cards-breadcrumb-bar hierarchy-breadcrumb-bar" data-testid="cards-hierarchy-breadcrumb">';
    breadcrumbHtml += '<span class="hierarchy-indicator">' + HIERARCHY_PYRAMID_ICON_SVG + '<span>' + escapeHtml(t('relation.hierarchy.indicator_label')) + '</span></span>';
    const hierPath = buildHierarchyPath(st);
    hierPath.forEach((segment, segIdx) => {
      if (segIdx > 0) breadcrumbHtml += '<span class="hierarchy-breadcrumb-sep"> > </span>';
      const direct = countDirectChildren(st, segment.value);
      const total = countAllDescendants(st, segment.value);
      breadcrumbHtml += '<span class="hierarchy-breadcrumb-segment' + (segIdx === hierPath.length - 1 ? ' active' : '') + '" data-testid="cards-breadcrumb-' + segIdx + '" data-hier-value="' + escapeHtml(String(segment.value)) + '">';
      breadcrumbHtml += escapeHtml(segment.label) + ' ' + direct + '>' + total;
      breadcrumbHtml += '</span>';
    });
    const showAllChecked = getShowAllDescendants(st) ? ' checked' : '';
    breadcrumbHtml += '<label class="hierarchy-show-all-label"><input type="checkbox" class="hierarchy-show-all-checkbox cards-show-all-descendants"' + showAllChecked + '> <span>' + t('relation.hierarchy.show_all_descendants') + '</span></label>';
    breadcrumbHtml += '</div>';
    cardsContent.insertAdjacentHTML('beforebegin', breadcrumbHtml);
    const bcBar = wrapper.querySelector('.cards-breadcrumb-bar');
    if (bcBar) {
      bcBar.querySelectorAll('.hierarchy-breadcrumb-segment').forEach(seg => {
        seg.style.cursor = 'pointer';
        seg.addEventListener('click', () => {
          const val = seg.dataset.hierValue;
          setCurrentHierarchyValue(st, val === 'undefined' ? '' : val);
          setCurrentPage(st, 1);
          renderCardsView(st);
        });
      });
      const showAllCb = bcBar.querySelector('.cards-show-all-descendants');
      if (showAllCb) {
        showAllCb.addEventListener('change', () => {
          setShowAllDescendants(st, showAllCb.checked);
          setCurrentPage(st, 1);
          renderCardsView(st);
        });
      }
    }
  } else {
    const existingBc = wrapper.querySelector('.cards-breadcrumb-bar');
    if (existingBc) existingBc.remove();
  }

  let cardsHtml = '';
  if (totalItems === 0) {
    cardsHtml = '<div class="no-results-state" data-testid="cards-no-results"><p>' +
      escapeHtml(t('relation.pagination.no_results')) +
      '</p>' + (hasActiveFilter
        ? '<button type="button" class="no-results-clear-search" data-testid="cards-clear-search">' + escapeHtml(t('relation.cards.clear_filters')) + '</button>'
        : '') + '</div>';
  } else {
    cardsHtml = '<div class="cards-grid" style="--cards-per-row: ' + cardsPerRow + ';">';
  }
  
  const titleColIdx = resolveCardTitleColumn(st);
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  const showId = Boolean(st.rel_options && st.rel_options.show_id);

  pageIndices.forEach((rowIdx) => {
    const row = st.relation.items[rowIdx];
    const isSelected = getSelectedRows(st).has(rowIdx);
    const isHighlighted = getHighlightedRow(st) === rowIdx;
    const recordId = (idColIdx >= 0 && row && row[idColIdx] !== null && row[idColIdx] !== undefined) ? row[idColIdx] : null;
    let isLeaf = false;
    if (showHierarchy && idColIdx >= 0 && row) {
      const itemId = row[idColIdx];
      if (itemId !== null && itemId !== undefined && countDirectChildren(st, itemId) === 0) {
        isLeaf = true;
      }
    }

    let cardTitleText = recordId !== null ? ('#' + recordId) : ('#' + (rowIdx + 1));
    if (titleColIdx >= 0 && row) {
      const rawTitleVal = row[titleColIdx];
      const titleType = st.columnTypes[titleColIdx];
      const titleColName = st.columnNames[titleColIdx];
      const derivedTitle = resolveDerivedCell(st, rowIdx, titleColIdx);
      const effectiveVal = derivedTitle ? (derivedTitle.error ? '' : derivedTitle.value) : rawTitleVal;
      if (effectiveVal !== null && effectiveVal !== undefined && String(effectiveVal).trim() !== '') {
        if (titleType === 'select') {
          const opts = getColumnOptions(st, titleColName);
          cardTitleText = (opts && opts[effectiveVal] !== undefined) ? String(opts[effectiveVal]) : String(effectiveVal);
        } else {
          cardTitleText = String(effectiveVal);
        }
      }
    }
    const idBadgeText = recordId !== null ? ('#' + recordId) : ('#' + (rowIdx + 1));
    const rowIdAttr = recordId !== null ? (' data-row-id="' + escapeHtml(String(recordId)) + '"') : '';
    const hierarchyCardClass = showHierarchy ? (isLeaf ? ' hierarchy-leaf-card' : ' hierarchy-parent-card') : '';
    
    cardsHtml += '<div class="data-card' + (isSelected ? ' selected' : '') + (isHighlighted ? ' highlighted' : '') + hierarchyCardClass + (isLeaf ? ' leaf-node' : '') + '" role="article" tabindex="0" aria-label="' + escapeHtml(cardTitleText) + '" data-row-idx="' + rowIdx + '"' + rowIdAttr + (isLeaf ? ' data-leaf="true"' : '') + '>';
    cardsHtml += '<div class="data-card-header">';
    cardsHtml += '<input type="checkbox" class="data-card-checkbox" ' + (isSelected ? 'checked' : '') + ' data-row-idx="' + rowIdx + '"' + rowIdAttr + ' aria-label="' + escapeHtml(t('relation.cards.select_record') + ' ' + cardTitleText) + '">';
    cardsHtml += '<button type="button" class="data-card-title" data-testid="card-title" data-row-idx="' + rowIdx + '"' + rowIdAttr + ' title="' + escapeHtml(t('relation.cards.open_record')) + '">' + escapeHtml(cardTitleText) + '</button>';
    cardsHtml += '<span class="data-card-id" data-testid="card-id-badge">' + escapeHtml(idBadgeText) + '</span>';
    cardsHtml += '</div>';
    cardsHtml += '<div class="data-card-body">';
    
    st.columnNames.forEach((colName, colIdx) => {
      if (colIdx === titleColIdx) return;
      const colAtt = getAtt(st, colIdx);
      if (isAuditAtt(colAtt)) return;
      if (colAtt && colAtt.visible === false) return;
      if (colAtt && Array.isArray(colAtt.attribute_kind)) {
        const activeKind = getActiveKind(colAtt);
        if (activeKind === 'group' || activeKind === 'tabsheet' || activeKind === 'accordion') return;
      }
      if (st.columnTypes[colIdx] === 'id' && !showId) return;
      let value = row[colIdx];
      let type = st.columnTypes[colIdx];
      let derivedError = null;
      let lookupErrorInfo = null;
      // Authored presentation map for a derived (calculated) cell. A derived
      // column has no live att.options / att.number, so its select labels and
      // number config live on att.derived.options. Capturing it here lets both
      // the visible value AND the hover tooltip below render the same formatted
      // text (mirrors the table view's createInputForType presentation path).
      let derivedOptions = null;
      const derivedResult = resolveDerivedCell(st, rowIdx, colIdx);
      if (derivedResult) {
        type = derivedResult.type || 'string';
        if (derivedResult.error) {
          derivedError = derivedResult.error;
          value = null;
        } else {
          value = derivedResult.value;
          if (derivedResult.errorInfo) lookupErrorInfo = derivedResult.errorInfo;
          if (derivedResult.options && typeof derivedResult.options === 'object' && Object.keys(derivedResult.options).length) {
            derivedOptions = derivedResult.options;
          }
        }
      }
      let displayValue;
      if (lookupErrorInfo) {
        // Broken-reference indicator, mirroring the Table view: a clickable
        // badge that jumps to this one broken record (highlight + scroll, then
        // open it for editing) so users can fix breakage one row at a time.
        const info = lookupErrorInfo;
        const msg = (info.messageKey ? tf(info.messageKey, info.params) : info.message) || info.message;
        const isWarning = info.severity === 'warning';
        const titleText = msg + '\n' + t('relation.lookup.cell_click_to_fix');
        displayValue = '<span class="relation-cell-lookup-error relation-cell-lookup-error-clickable cards-lookup-error-clickable'
          + (isWarning ? ' relation-cell-lookup-warning' : '') + '" role="button" tabindex="0"'
          + ' data-row-idx="' + rowIdx + '" data-col-idx="' + colIdx + '"'
          + ' data-testid="cards-cell-lookup-error-' + rowIdx + '-' + colIdx + '"'
          + ' title="' + escapeHtml(titleText) + '">⚠ ' + escapeHtml(msg) + '</span>';
      } else if (derivedError) {
        displayValue = '⚠ ' + derivedError;
      } else if (derivedOptions && type === 'select' && value !== null && value !== undefined) {
        // Derived select: resolve the authored option label (matching the table
        // view) instead of falling through to getColumnOptions, which only sees
        // the underlying att.options (empty for a derived column).
        const colOptions = resolveOptionsForDisplay(derivedOptions);
        const label = (colOptions && colOptions[value] !== undefined) ? colOptions[value] : escapeHtml(String(value));
        displayValue = '<span class="select-display">' + label + '</span>';
      } else if (derivedOptions && type === 'number' && value !== null && value !== undefined) {
        // Derived number: apply the authored number config (decimals, separators,
        // currency prefix/suffix) merged over the column's base config.
        const cfg = { ...getNumberConfig(colAtt), ...derivedOptions };
        const numObj = (value && typeof value === 'object' && 'value' in value) ? value : { value, error: null };
        displayValue = '<span class="number-cell-display">' + escapeHtml(formatNumberValue(numObj, cfg) || String(value)) + '</span>';
      } else {
        displayValue = formatCellValue(value, type, colName, st);
      }
      
      let tooltipValue = '';
      if (value !== null && value !== undefined) {
        if (type === 'select') {
          // Mirror the visible value: prefer the derived option map when this is
          // a derived select so the tooltip shows the label, not the raw key.
          const colOptions = derivedOptions ? resolveOptionsForDisplay(derivedOptions) : getColumnOptions(st, colName);
          tooltipValue = (colOptions && colOptions[value] !== undefined) ? colOptions[value] : String(value);
        } else if (type === 'number' && derivedOptions) {
          const cfg = { ...getNumberConfig(colAtt), ...derivedOptions };
          const numObj = (value && typeof value === 'object' && 'value' in value) ? value : { value, error: null };
          tooltipValue = formatNumberValue(numObj, cfg) || String(value);
        } else if (type === 'relation') {
          if (isAssociationAtt(colAtt)) {
            const items = value?.items || [];
            if (items.length === 0) {
              tooltipValue = '—';
            } else {
              const cfg = getAssociationConfig(colAtt);
              tooltipValue = items.map(r => resolveAssociationFkLabel(r[1] || '', r[2] || '', cfg)).join(', ');
            }
          } else {
            tooltipValue = (value?.items?.length || 0) + ' rows';
          }
        } else {
          tooltipValue = String(value);
        }
      }
      
      const isWide = type === 'textarea' || type === 'relation' || type === 'string';
      const fieldClass = 'data-card-field data-card-col-' + colIdx + (isWide ? ' data-card-field-wide' : '');
      
      const dataAttrs = type === 'relation' ? ' data-row-idx="' + rowIdx + '" data-col-idx="' + colIdx + '" data-type="relation"' : '';
      
      const displayColName = getAttDisplayName(st, colIdx);
      cardsHtml += '<div class="' + fieldClass + '" data-col-name="' + escapeHtml(colName) + '" title="' + escapeHtml(displayColName) + ': ' + escapeHtml(tooltipValue) + '"' + dataAttrs + '>';
      cardsHtml += '<span class="data-card-label">' + escapeHtml(displayColName) + ':</span>';
      cardsHtml += '<span class="data-card-value">' + displayValue + '</span>';
      cardsHtml += '</div>';
    });
    
    if (hasAnyAuditColumns(st)) {
      const auditIdx = getAuditColumnIndices(st);
      const lines = formatAuditDisplay(row, auditIdx);
      if (lines.length > 0) {
        cardsHtml += '<div class="data-card-audit">';
        cardsHtml += lines.map(l => '<div class="audit-line">' + l + '</div>').join('');
        cardsHtml += '</div>';
      }
    }
    
    cardsHtml += '</div>';
    cardsHtml += '</div>';
  });
  
  if (totalItems > 0) cardsHtml += '</div>';
  cardsContent.innerHTML = cardsHtml;

  cardsContent.querySelector('.no-results-clear-search')?.addEventListener('click', () => {
    applyQuickSearch(st, '');
    if (Object.keys(getFilters(st) || {}).length > 0) {
      setFilters(st, {});
    }
    setCurrentPage(st, 1);
    setCardsCurrentPage(st, 1);
    const searchInput = st.container
      ? st.container.querySelector('.quick-search-input')
      : document.querySelector('.quick-search-input');
    if (searchInput) searchInput.value = '';
    const clearButton = st.container
      ? st.container.querySelector('.quick-search-clear')
      : document.querySelector('.quick-search-clear');
    if (clearButton) clearButton.style.display = 'none';
    renderCardsView(st);
  });

  cardsContent.querySelectorAll('.cards-lookup-error-clickable').forEach(span => {
    span.style.cursor = 'pointer';
    const openBrokenRow = (ev) => {
      ev.stopPropagation();
      const card = span.closest('.data-card');
      if (!card) return;
      const rIdx = parseInt(card.dataset.rowIdx);
      if (isNaN(rIdx)) return;
      // Highlight + scroll so the card stays marked after any dialog closes.
      cardsContent.querySelectorAll('.data-card.highlighted').forEach(c => c.classList.remove('highlighted'));
      setHighlightedRow(st, rIdx);
      card.classList.add('highlighted');
      try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_e) {}
      // Open the record so the broken reference can be fixed in place. Respect
      // the relation's configured line operations; fall back to view-only, or to
      // just the highlight when neither edit nor view is available.
      const lineOptions = st.rel_options.general_line_options || DEFAULT_REL_OPTIONS.general_line_options;
      const action = lineOptions.includes('Edit') ? 'edit-row' : (lineOptions.includes('View') ? 'view-row' : null);
      if (action) handleRowOperation(st, rIdx, action);
    };
    span.addEventListener('click', openBrokenRow);
    span.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        openBrokenRow(ev);
      }
    });
  });
  cardsContent.querySelectorAll('.gps-card-icon').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const coords = el.dataset.coords || '';
      const parts = coords.split(',').map(s => s.trim());
      const lat = parts[0] || '';
      const lng = parts[1] || '';
      const mapsUrl = lat && lng ? `https://www.openstreetmap.org/?mlat=${encodeURIComponent(lat)}&mlon=${encodeURIComponent(lng)}#map=15/${encodeURIComponent(lat)}/${encodeURIComponent(lng)}` : '';
      let html = '<div class="gps-dialog-content">';
      html += '<p><b>' + t('relation.cards.gps_coordinates') + ':</b> ' + escapeHtml(coords) + '</p>';
      if (mapsUrl) {
        html += '<p><a href="' + escapeHtml(mapsUrl) + '" target="_blank" rel="noopener">' + t('relation.cards.open_in_maps') + ' ↗</a></p>';
      }
      html += '</div>';
      showGenericDialog(t('relation.cards.gps_coordinates'), html);
    });
  });
  cardsContent.querySelectorAll('.html-card-icon').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const rawHtml = el.dataset.html || '';
      let html = '<div class="html-dialog-content" style="max-height:400px;overflow:auto;border:1px solid var(--border);padding:8px;border-radius:4px;">';
      html += rawHtml;
      html += '</div>';
      showGenericDialog(t('relation.cards.html_content'), html);
    });
  });
  cardsContent.querySelectorAll('.button-card-icon').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = el.closest('.data-card');
      if (!card) return;
      const rowIdx = parseInt(card.dataset.rowIdx);
      if (isNaN(rowIdx)) return;
      const lineOpts = st.rel_options.general_line_options || [];
      if (lineOpts.length === 0) return;
      let html = '<div class="button-dialog-actions">';
      lineOpts.forEach(action => {
        html += '<button class="btn btn-outline button-dialog-action" data-action="' + escapeHtml(action) + '" style="display:block;width:100%;margin-bottom:6px;padding:8px;text-align:left;">' + escapeHtml(t('relation.rowops.' + action.toLowerCase().replace(/\s+/g, '_')) || action) + '</button>';
      });
      html += '</div>';
      const dialogTitle = t('relation.cards.actions');
      showGenericDialog(dialogTitle, html);
      const overlay = document.querySelector('.generic-dialog-overlay:last-of-type');
      if (overlay) {
        overlay.querySelectorAll('.button-dialog-action').forEach(btn => {
          btn.addEventListener('click', () => {
            overlay.remove();
            handleLineAction(st, btn.dataset.action, rowIdx);
          });
        });
      }
    });
  });
  cardsContent.querySelectorAll('.qr-card-icon').forEach(el => {
    const data = el.dataset.qr || '';
    const canvas = el.querySelector('.qr-card-canvas');
    if (canvas && data) renderQrToCanvas(canvas, data, 64);
  });
  
  const totalRecords = st.relation.items.length;
  const visibleRecords = indices.length;
  const hasFilter = visibleRecords !== totalRecords;
  
  const scopes = resolveSelectionScopes(st.relation.items, indices, pageIndices, getSelectedRows(st));
  const selectedRecords = scopes.selected.length;
  const selectedCount = scopes.selected.length;
  const filteredCount = scopes.matching.length;
  const showMulticheck = st.rel_options.show_multicheck;

  let navHtml = '<div class="cards-left">';
  navHtml += '<div class="cards-info">';
  navHtml += '<span class="cards-info-visible" data-testid="cards-info-visible">' + escapeHtml(tf('relation.cards.showing_of_total', { visible: visibleRecords, total: totalRecords })) + '</span>';
  navHtml += '<span class="cards-info-total" data-testid="cards-info-total" data-i18n="relation.pagination.total">' + totalRecords + ' ' + t('relation.pagination.total') + '</span>';
  if (hasFilter) {
    navHtml += '<span class="cards-info-filtered" data-testid="cards-info-filtered" data-i18n="relation.pagination.filtered">' + visibleRecords + ' ' + t('relation.pagination.filtered') + '</span>';
  }
  navHtml += '<span class="cards-info-selected' + (showMulticheck ? '' : ' hidden') + '" data-testid="cards-info-selected" data-i18n="relation.pagination.checked">' + selectedRecords + ' ' + t('relation.pagination.checked') + '</span>';
  const hiddenSelected = countHiddenSelections(
    [...getSelectedRows(st)].filter(index => Number.isInteger(index) && index >= 0 && index < st.relation.items.length),
    indices
  );
  if (hiddenSelected > 0) {
    navHtml += '<span class="pagination-selected-hidden" data-testid="cards-selected-hidden">' +
      tf('relation.pagination.selected_hidden', { count: hiddenSelected }) + '</span>';
  }
  navHtml += '<span class="cards-info-outside-page' + (showMulticheck ? '' : ' hidden') + '">' +
    tf('relation.pagination.checked_outside_page', {count: scopes.selectedOutsidePage.length}) + '</span>';
  navHtml += '</div>';
  const hasMultiOpts = (st.rel_options.general_multi_options || []).length > 0;
  navHtml += '<div class="cards-actions' + (showMulticheck && hasMultiOpts ? '' : ' hidden') + '">';
  navHtml += buildMultiOptionsMenuHtml(st, selectedCount, filteredCount, indices, pageIndices);
  navHtml += '</div>';
  navHtml += '</div>';

  navHtml += '<div class="cards-right">';
  navHtml += '<select class="cards-page-size">';
  pageSizeOptions.forEach(size => {
    navHtml += '<option value="' + size + '" ' + (getCardsPageSize(st) === size ? 'selected' : '') + '>' + size + ' ' + t('relation.pagination.per_card') + '</option>';
  });
  navHtml += '</select>';
  navHtml += '<div class="cards-pagination">';
  navHtml += '<button class="btn btn-outline btn-sm" data-action="cards-first" ' + (getCardsCurrentPage(st) <= 1 ? 'disabled' : '') + '>⟨⟨</button>';
  navHtml += '<button class="btn btn-outline btn-sm" data-action="cards-prev" ' + (getCardsCurrentPage(st) <= 1 ? 'disabled' : '') + '>⟨</button>';
  navHtml += '<span data-testid="cards-page-indicator" data-i18n="relation.pagination.page">' + t('relation.pagination.page') + ' ' + currentPage + ' ' + t('relation.pagination.of') + ' ' + totalPages + '</span>';
  navHtml += '<button class="btn btn-outline btn-sm" data-action="cards-next" ' + (!totalPages || currentPage >= totalPages ? 'disabled' : '') + '>⟩</button>';
  navHtml += '<button class="btn btn-outline btn-sm" data-action="cards-last" ' + (!totalPages || currentPage >= totalPages ? 'disabled' : '') + '>⟩⟩</button>';
  navHtml += '</div>';
  navHtml += '</div>';
  
  cardsNavigation.innerHTML = navHtml;
  
  const toggleCardSelection = (idx, focusSelector) => {
    if (getSelectedRows(st).has(idx)) {
      getSelectedRows(st).delete(idx);
    } else {
      getSelectedRows(st).add(idx);
    }
    renderCardsView(st);
    if (focusSelector) {
      const target = cardsContent.querySelector(focusSelector);
      if (target && typeof target.focus === 'function') target.focus();
    }
  };

  const openCardRecord = (rowIdx) => {
    setHighlightedRow(st, rowIdx);
    if (_deps.handleRowOperation) {
      const lineOptions = st.rel_options.general_line_options || DEFAULT_REL_OPTIONS.general_line_options;
      const rawAction = String(st.rel_options.OnDoubleClickAction || '').toLowerCase();
      let action = null;
      if (rawAction === 'view' || rawAction === 'view-row') {
        action = 'view-row';
      } else if (rawAction === 'edit' || rawAction === 'edit-row') {
        action = 'edit-row';
      } else {
        action = lineOptions.includes('Edit') ? 'edit-row' : (lineOptions.includes('View') ? 'view-row' : 'view-row');
      }
      _deps.handleRowOperation(st, rowIdx, action);
      return true;
    }
    return false;
  };

  cardsContent.querySelectorAll('.data-card-checkbox').forEach(cb => {
    cb.addEventListener('click', (e) => e.stopPropagation());
    cb.addEventListener('change', (e) => {
      const idx = parseInt(e.target.dataset.rowIdx);
      if (isNaN(idx)) return;
      if (e.target.checked) {
        getSelectedRows(st).add(idx);
      } else {
        getSelectedRows(st).delete(idx);
      }
      renderCardsView(st);
      const nextCb = cardsContent.querySelector('.data-card-checkbox[data-row-idx="' + idx + '"]');
      if (nextCb && typeof nextCb.focus === 'function') nextCb.focus();
    });
  });

  cardsContent.querySelectorAll('.data-card-title').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const rowIdx = parseInt(btn.dataset.rowIdx);
      if (!isNaN(rowIdx)) openCardRecord(rowIdx);
    });
  });
  
  cardsContent.querySelectorAll('.data-card').forEach(card => {
    let handledViaClickDetail = false;
    const handleDoubleActivation = (e) => {
      if (e.target.closest('input, button, select, textarea, [type="checkbox"]')) return false;
      const rowIdx = parseInt(card.dataset.rowIdx);
      if (shouldShowHierarchy(st)) {
        navigateHierarchyDown(rowIdx, st);
        return true;
      }
      return openCardRecord(rowIdx);
    };
    card.addEventListener('keydown', (e) => {
      if (e.target !== card) return;
      const rowIdx = parseInt(card.dataset.rowIdx);
      if (isNaN(rowIdx)) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        openCardRecord(rowIdx);
      } else if (e.key === ' ') {
        e.preventDefault();
        toggleCardSelection(rowIdx, '.data-card[data-row-idx="' + rowIdx + '"]');
      }
    });
    card.addEventListener('click', (e) => {
      if (e.target.closest('input, button, [data-type="relation"]')) return;

      if (e.detail >= 2) {
        if (handleDoubleActivation(e)) {
          handledViaClickDetail = true;
          setTimeout(() => { handledViaClickDetail = false; }, 0);
          return;
        }
      }

      const rowIdx = parseInt(card.dataset.rowIdx);
      const currentHighlight = getHighlightedRow(st);
      if (currentHighlight === rowIdx) {
        setHighlightedRow(st, null);
        card.classList.remove('highlighted');
      } else {
        cardsContent.querySelectorAll('.data-card.highlighted').forEach(c => {
          c.classList.remove('highlighted');
        });
        setHighlightedRow(st, rowIdx);
        card.classList.add('highlighted');
      }
    });
    card.addEventListener('dblclick', (e) => {
      if (handledViaClickDetail) {
        handledViaClickDetail = false;
        return;
      }
      handleDoubleActivation(e);
    });
  });
  
  cardsContent.querySelectorAll('[data-type="relation"]').forEach(field => {
    field.style.cursor = 'pointer';
    field.addEventListener('click', (e) => {
      const rowIdx = parseInt(field.dataset.rowIdx);
      const colIdx = parseInt(field.dataset.colIdx);
      showNestedRelationDialog(rowIdx, colIdx, st);
    });
  });
  
  cardsNavigation.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const action = e.target.dataset.action;
      if (action === 'cards-first') setCardsCurrentPage(st, 1);
      else if (action === 'cards-prev') setCardsCurrentPage(st, Math.max(1, currentPage - 1));
      else if (action === 'cards-next' && totalPages) setCardsCurrentPage(st, Math.min(totalPages, currentPage + 1));
      else if (action === 'cards-last') setCardsCurrentPage(st, totalPages);
      renderCardsView(st);
    });
  });
  
  cardsNavigation.querySelector('.cards-page-size')?.addEventListener('change', (e) => {
    setCardsPageSize(st, parseInt(e.target.value));
    setCardsCurrentPage(st, 1);
    renderCardsView(st);
  });
  
  const cardsCheckedTrigger = cardsNavigation.querySelector('.checked-actions-trigger');
  const cardsCheckedMenu = cardsNavigation.querySelector('.checked-actions-menu');
  if (cardsCheckedTrigger && cardsCheckedMenu) {
    cardsCheckedTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = cardsCheckedMenu.classList.contains('open');
      closeAllMenus();
      if (!isOpen) {
        const rect = cardsCheckedTrigger.getBoundingClientRect();
        const vpW = window.innerWidth;
        const vpH = window.innerHeight;
        cardsCheckedMenu.style.position = 'fixed';
        cardsCheckedMenu.style.maxWidth = (vpW - 8) + 'px';
        cardsCheckedMenu.classList.add('open');
        const menuW = cardsCheckedMenu.offsetWidth;
        const menuH = cardsCheckedMenu.offsetHeight;
        cardsCheckedMenu.style.left = Math.max(4, Math.min(rect.left, vpW - menuW - 4)) + 'px';
        if (rect.bottom + menuH > vpH - 4) {
          cardsCheckedMenu.style.top = Math.max(4, rect.top - menuH) + 'px';
        } else {
          cardsCheckedMenu.style.top = rect.bottom + 'px';
        }
      }
    });
    cardsCheckedMenu.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (btn && !btn.disabled) {
        cardsCheckedMenu.classList.remove('open');
        handleMultiAction(st, btn.dataset.action, { pageIndices, allIndices: indices, renderFn: () => renderCardsView(st) });
      }
    });
  }
}
