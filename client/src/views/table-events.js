/**
 * @file views/table-events.js — Table pagination, long-press, and event wiring for the Relation Builder.
 *
 * Extracted from the Relation Builder entry module. Pure/importable helpers are
 * imported directly; host-owned helpers that live in relation-builder.js
 * (DOM lookup, totals, cardinality checks, sort/selection handlers) are supplied
 * via setTableEventsDeps.
 */

import { getFormatting, getColumnsVisible, getCurrentPage, getHighlightedRow, getPageSize, getSelectedColumns, getSelectedRows, getSortedIndices, setColumnsVisible, setCurrentPage, setFilters, setHighlightedRow, setPageSize, setShowAllDescendants, state } from '../core/state.js';
import { activateOnKeyboard, logOperation } from '../core/utils.js';
import { navigateHierarchyDown, navigateHierarchyUp } from '../core/hierarchy.js';
import { closeAllMenus, openFilterDialogForColumn, showBinIntervalsPopup, showColumnMenu, showStatisticsPanel } from '../ui/column-menu.js';
import { handleAlwaysVisibleAction } from '../ui/advanced-search.js';
import { buildMultiOptionsMenuHtml, handleMultiAction } from '../ui/multi-operations.js';
import { handleRowOperation, showNestedRelationDialog, updateRelationFromInput } from '../ui/row-operations.js';
import { renderTable } from './table.js';
import { countHiddenSelections, paginateIndices } from '../core/pagination.js';
import { resolveSelectionScopes } from './selection-scope.js';

let _deps = {};
export function setTableEventsDeps(deps) { _deps = deps || {}; }
function el(...a) { return _deps.el(...a); }
function getTotalPages(...a) { return _deps.getTotalPages(...a); }
function isCardinalityMinUnmet(...a) { return _deps.isCardinalityMinUnmet(...a); }
function isCardinalityMaxReached(...a) { return _deps.isCardinalityMaxReached(...a); }
function updateHeaderCheckbox(...a) { return _deps.updateHeaderCheckbox(...a); }
function handleSort(...a) { return _deps.handleSort(...a); }
function toggleSelectAll(...a) { return _deps.toggleSelectAll(...a); }
function guardHierarchyCycle(...a) { return _deps.guardHierarchyCycle(...a); }
function showRowMenuForInstance(...a) { return _deps.showRowMenuForInstance(...a); }
function shouldShowHierarchy(...a) { return _deps.shouldShowHierarchy(...a); }

export function renderPagination(st = state) {
  // Get container - from instance container or pagination container
  const paginationContainer = st.container
    ? st.container.querySelector('.relation-pagination')
    : el('.relation-pagination');
  if (!paginationContainer) return;
  
  const totalRecords = st.relation.items.length;
  const matchingIndices = getSortedIndices(st);
  const filteredRecords = matchingIndices.length;
  
  // Handle empty results: show 0 of 0 with disabled controls
  const hasResults = filteredRecords > 0;
  const page = paginateIndices(getSortedIndices(st), getPageSize(st), getCurrentPage(st));
  const totalPages = page.totalPages;
  const currentPage = page.currentPage;
  if (hasResults && getCurrentPage(st) !== currentPage) setCurrentPage(st, currentPage);
  const selectionScopes = resolveSelectionScopes(
    st.relation.items,
    matchingIndices,
    page.pageIndices,
    getSelectedRows(st),
  );
  const selectedRecords = selectionScopes.selected.length;
  
  const hasFilter = filteredRecords !== totalRecords;
  const validSelections = [...getSelectedRows(st)].filter(index =>
    Number.isInteger(index) && index >= 0 && index < totalRecords
  );
  const hiddenSelected = countHiddenSelections(validSelections, getSortedIndices(st));
  
  const cardinalityMinUnmet = isCardinalityMinUnmet(st);
  const cardinalityMaxReached = isCardinalityMaxReached(st);
  const cardinalityMin = st.rel_options.cardinality_min || 0;
  const cardinalityMax = st.rel_options.cardinality_max;
  
  const showMulticheck = st.rel_options.show_multicheck;
  paginationContainer.innerHTML = `
    <div class="pagination-left">
      <div class="pagination-info">
        <span class="pagination-total" data-i18n="relation.pagination.total">${totalRecords} ${t('relation.pagination.total')}</span>
        ${hasFilter ? `<span class="pagination-filtered" data-i18n="relation.pagination.filtered">${filteredRecords} ${t('relation.pagination.filtered')}</span>` : ''}
        <span class="pagination-selected${showMulticheck ? '' : ' hidden'}" data-i18n="relation.pagination.checked">${selectedRecords} ${t('relation.pagination.checked')}</span>
        ${hiddenSelected > 0 ? `<span class="pagination-selected-hidden" data-testid="table-selected-hidden">${tf('relation.pagination.selected_hidden', { count: hiddenSelected })}</span>` : ''}
        <span class="pagination-selected-outside-page${showMulticheck ? '' : ' hidden'}">${tf('relation.pagination.checked_outside_page', {count: selectionScopes.selectedOutsidePage.length})}</span>
        ${cardinalityMinUnmet ? `<span class="cardinality-warning cardinality-min-warning" title="${tf('relation.cardinality.min_required', {min: cardinalityMin})}">⚠ min ${cardinalityMin}</span>` : ''}
        ${cardinalityMaxReached ? `<span class="cardinality-warning cardinality-max-warning" title="${tf('relation.cardinality.max_reached', {max: cardinalityMax})}">⚠ max ${cardinalityMax}</span>` : ''}
      </div>
      <div class="pagination-actions${showMulticheck && (st.rel_options.general_multi_options || []).length > 0 ? '' : ' hidden'}">
        ${buildMultiOptionsMenuHtml(st, selectedRecords, filteredRecords, matchingIndices, page.pageIndices)}
      </div>
    </div>
    <div class="pagination-right">
      <div class="pagination-size">
        <select class="page-size-select" ${!hasResults ? 'disabled' : ''}>
          <option value="5" ${getPageSize(st) === 5 ? 'selected' : ''}>5 ${t('relation.pagination.per_page')}</option>
          <option value="10" ${getPageSize(st) === 10 ? 'selected' : ''}>10 ${t('relation.pagination.per_page')}</option>
          <option value="20" ${getPageSize(st) === 20 ? 'selected' : ''}>20 ${t('relation.pagination.per_page')}</option>
          <option value="50" ${getPageSize(st) === 50 ? 'selected' : ''}>50 ${t('relation.pagination.per_page')}</option>
          <option value="100" ${getPageSize(st) === 100 ? 'selected' : ''}>100 ${t('relation.pagination.per_page')}</option>
          <option value="all" ${getPageSize(st) === 'all' ? 'selected' : ''} data-i18n="relation.pagination.all">${t('relation.pagination.all')}</option>
        </select>
      </div>
      <div class="pagination-nav">
        <button class="btn-page btn-first" ${!hasResults || currentPage === 1 ? 'disabled' : ''}>⟨⟨</button>
        <button class="btn-page btn-prev" ${!hasResults || currentPage === 1 ? 'disabled' : ''}>⟨</button>
        <span class="page-indicator">
          <input type="number" class="page-input" value="${currentPage}" min="${hasResults ? 1 : 0}" max="${totalPages}" ${!hasResults ? 'disabled' : ''} />
          <span data-i18n="relation.pagination.of">${t('relation.pagination.of')}\u00A0${totalPages}</span>
        </span>
        <button class="btn-page btn-next" ${!hasResults || currentPage >= totalPages ? 'disabled' : ''}>⟩</button>
        <button class="btn-page btn-last" ${!hasResults || currentPage >= totalPages ? 'disabled' : ''}>⟩⟩</button>
      </div>
    </div>
  `;
  
  // Helper to query within container or global
  const queryEl = (selector) => paginationContainer.querySelector(selector);
  
  // Event listeners
  queryEl('.page-size-select')?.addEventListener('change', (e) => {
    setPageSize(st, e.target.value === 'all' ? 'all' : parseInt(e.target.value));
    setCurrentPage(st, 1);
    renderTable(st);
  });
  
  queryEl('.btn-first')?.addEventListener('click', () => {
    setCurrentPage(st, 1);
    renderTable(st);
  });
  
  queryEl('.btn-prev')?.addEventListener('click', () => {
    if (getCurrentPage(st) > 1) {
      setCurrentPage(st, getCurrentPage(st) - 1);
      renderTable(st);
    }
  });
  
  queryEl('.btn-next')?.addEventListener('click', () => {
    if (getCurrentPage(st) < getTotalPages(st)) {
      setCurrentPage(st, getCurrentPage(st) + 1);
      renderTable(st);
    }
  });
  
  queryEl('.btn-last')?.addEventListener('click', () => {
    setCurrentPage(st, getTotalPages(st));
    renderTable(st);
  });
  
  queryEl('.page-input')?.addEventListener('change', (e) => {
    const raw = String(e.target.value).trim();
    const page = parseInt(raw, 10);
    if (raw !== '' && /^\d+$/.test(raw) && Number.isInteger(page) && page >= 1 && page <= getTotalPages(st)) {
      setCurrentPage(st, page);
      renderTable(st);
    } else {
      e.target.value = getCurrentPage(st);
    }
  });
  
  const checkedTrigger = queryEl('.checked-actions-trigger');
  const checkedMenu = queryEl('.checked-actions-menu');
  if (checkedTrigger && checkedMenu) {
    checkedTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = checkedMenu.classList.contains('open');
      closeAllMenus();
      if (!isOpen) {
        const rect = checkedTrigger.getBoundingClientRect();
        const vpW = window.innerWidth;
        const vpH = window.innerHeight;
        checkedMenu.style.position = 'fixed';
        checkedMenu.style.maxWidth = (vpW - 8) + 'px';
        checkedMenu.classList.add('open');
        const menuW = checkedMenu.offsetWidth;
        const menuH = checkedMenu.offsetHeight;
        checkedMenu.style.left = Math.max(4, Math.min(rect.left, vpW - menuW - 4)) + 'px';
        if (rect.bottom + menuH > vpH - 4) {
          checkedMenu.style.top = Math.max(4, rect.top - menuH) + 'px';
        } else {
          checkedMenu.style.top = rect.bottom + 'px';
        }
      }
    });
    checkedMenu.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (btn && !btn.disabled) {
        checkedMenu.classList.remove('open');
        handleMultiAction(st, btn.dataset.action);
      }
    });
  }
}

/**
 * Synchronizes footer table column widths with the main table header widths.
 * Uses requestAnimationFrame to wait for DOM rendering. Also syncs horizontal scroll
 * between the main table wrapper and footer wrapper.
 * @param {HTMLTableElement} mainTable - The main data table
 * @param {HTMLTableElement} footerTable - The footer/stats table to sync
 */
export function syncFooterColumnWidths(mainTable, footerTable) {
  // Wait for DOM to render, then sync widths
  requestAnimationFrame(() => {
    // Select the actual header row (last tr in thead), skipping breadcrumb and parent rows
    const headerRow = mainTable.querySelector('thead tr:last-child');
    const mainCells = headerRow ? headerRow.querySelectorAll('th') : [];
    const footerCells = footerTable.querySelectorAll('tfoot td');
    
    mainCells.forEach((th, idx) => {
      if (footerCells[idx]) {
        footerCells[idx].style.width = th.offsetWidth + 'px';
        footerCells[idx].style.minWidth = th.offsetWidth + 'px';
      }
    });
    
    // Match total table width
    footerTable.style.width = mainTable.offsetWidth + 'px';
  });
  
  // Sync horizontal scroll (footer has overflow hidden, main controls scroll)
  const tableWrapper = mainTable.closest('.relation-table-wrapper');
  const footerWrapper = footerTable.closest('.relation-footer-wrapper');
  
  if (tableWrapper && footerWrapper) {
    tableWrapper.addEventListener('scroll', () => {
      footerWrapper.scrollLeft = tableWrapper.scrollLeft;
    });
  }
}

// Global flag to prevent menu close after long press
let longPressJustTriggered = false;

/**
 * Returns whether a long press just fired (used to suppress the subsequent click/menu-close).
 * @returns {boolean}
 */
export function isLongPressJustTriggered() { return longPressJustTriggered; }

/**
 * Adds long-press support to a DOM element. Triggers callback after holding for `duration` ms.
 * Supports both mouse and touch events. Cancels on move or early release.
 * @param {HTMLElement} element - The target element
 * @param {Function} callback - Function called on long press with the triggering event
 * @param {number} [duration=500] - Hold duration in milliseconds
 */
export function addLongPressSupport(element, callback, duration = 500) {
  let pressTimer = null;
  let longPressTriggered = false;
  
  const startPress = (e) => {
    longPressTriggered = false;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    pressTimer = setTimeout(() => {
      longPressTriggered = true;
      longPressJustTriggered = true;
      callback(e, clientX, clientY);
      // Reset flag after a short delay to allow click events to be ignored
      setTimeout(() => { longPressJustTriggered = false; }, 300);
    }, duration);
  };
  
  const cancelPress = () => {
    if (pressTimer) {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
  };
  
  element.addEventListener('mousedown', startPress);
  element.addEventListener('mouseup', cancelPress);
  element.addEventListener('mouseleave', cancelPress);
  element.addEventListener('touchstart', (e) => {
    // Prevent default context menu on long press
    e.target.addEventListener('contextmenu', (ev) => ev.preventDefault(), { once: true });
    startPress(e);
  }, { passive: true });
  element.addEventListener('touchend', cancelPress);
  element.addEventListener('touchmove', cancelPress);
  
  // Return a function to check if long press was triggered (to prevent click)
  element._wasLongPress = () => longPressTriggered;
}

/**
 * Attaches all event listeners to the rendered table: header click (sort/column-select),
 * header context-menu, select-all checkbox, row checkboxes, pagination controls,
 * page-size selector, cell editing (change/input/focusout for inline edits), row ops buttons,
 * double-click (hierarchy drill-down or configured action), nested relation cell buttons,
 * long-press for row context menu, drag-and-drop row reordering, and hierarchy breadcrumb
 * navigation. Called at the end of renderTable().
 * @param {object} [st=state] - Relation state
 * @param {HTMLElement|null} [container=null] - Override container (defaults to st.container)
 */
export function attachTableEventListeners(st = state, container = null) {
  // Get the table container to scope event listener queries
  const tableContainer = container || el('.relation-table-container');
  if (!tableContainer) return;
  
  // Header click for sorting
  tableContainer.querySelectorAll('.relation-th-sortable').forEach(th => {
    // Add long press support for context menu
    addLongPressSupport(th, (e, clientX, clientY) => {
      e.preventDefault?.();
      const colIdx = parseInt(th.dataset.col);
      showColumnMenu(colIdx, clientX, clientY, st, th.querySelector('.column-menu-trigger'));
    });
    
    th.addEventListener('click', (e) => {
      if (e.target.closest('.column-menu-trigger, .col-resize-handle, button, input, select, textarea, [role="button"]')) return;
      // Skip if this was a long press
      if (th._wasLongPress && th._wasLongPress()) return;
      
      const colIdx = parseInt(th.dataset.col);
      if (e.ctrlKey || e.metaKey) {
        // Ctrl+click toggles column selection
        if (getSelectedColumns(st).has(colIdx)) {
          getSelectedColumns(st).delete(colIdx);
        } else {
          getSelectedColumns(st).add(colIdx);
        }
        renderTable(st);
      } else {
        // Normal click or shift+click for sorting
        handleSort(colIdx, e.shiftKey, st);
      }
    });
    
    th.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const colIdx = parseInt(th.dataset.col);
      showColumnMenu(colIdx, e.clientX, e.clientY, st, th.querySelector('.column-menu-trigger'));
    });

    th.addEventListener('keydown', (e) => {
      if (e.key !== 'F10' || !e.shiftKey) return;
      e.preventDefault();
      e.stopPropagation();
      const trigger = th.querySelector('.column-menu-trigger');
      const rect = trigger ? trigger.getBoundingClientRect() : th.getBoundingClientRect();
      showColumnMenu(parseInt(th.dataset.col), rect.left, rect.bottom, st, trigger);
    });
  });

  tableContainer.querySelectorAll('.column-menu-trigger').forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const rect = trigger.getBoundingClientRect();
      showColumnMenu(parseInt(trigger.dataset.col), rect.left, rect.bottom, st, trigger);
    });
  });

  tableContainer.querySelectorAll('.relation-empty-actions [data-empty-action]').forEach(button => {
    button.addEventListener('click', () => {
      if (button.dataset.emptyAction === 'import') {
        handleAlwaysVisibleAction(st, 'import-file');
      } else if (button.dataset.emptyAction === 'new-row' || button.dataset.emptyAction === 'new-fast-row') {
        handleAlwaysVisibleAction(st, button.dataset.emptyAction);
      } else if (button.dataset.emptyAction === 'clear-filters') {
        setFilters(st, {});
        setCurrentPage(st, 1);
        renderTable(st);
      }
    });
  });
  
  // Filter icon click - opens appropriate filter dialog
  tableContainer.querySelectorAll('.filter-icon').forEach(icon => {
    const openFilter = (e) => {
      e.stopPropagation(); // Prevent header click/sort
      const colIdx = parseInt(icon.dataset.col);
      openFilterDialogForColumn(colIdx, st);
    };
    icon.addEventListener('click', openFilter);
    // The icon is a focusable, button-styled span; activate on Enter/Space too.
    activateOnKeyboard(icon, openFilter);
  });
  
  // Bin info badge click - shows bin intervals popup
  tableContainer.querySelectorAll('.bin-info-badge').forEach(badge => {
    const openBinPopup = (e) => {
      e.stopPropagation(); // Prevent header click/sort
      const colIdx = parseInt(badge.dataset.col);
      // Keyboard activation has no pointer coords; anchor the popup to the badge.
      const rect = badge.getBoundingClientRect();
      const x = (typeof e.clientX === 'number' && e.clientX) ? e.clientX : rect.left;
      const y = (typeof e.clientY === 'number' && e.clientY) ? e.clientY : rect.bottom;
      showBinIntervalsPopup(colIdx, x, y, st);
    };
    badge.addEventListener('click', openBinPopup);
    activateOnKeyboard(badge, openBinPopup);
  });
  
  // Select all checkbox
  tableContainer.querySelector('.select-all-checkbox')?.addEventListener('click', () => toggleSelectAll(st));
  
  // Row selection
  tableContainer.querySelectorAll('.row-select-checkbox').forEach(checkbox => {
    checkbox.addEventListener('change', (e) => {
      const rowIdx = parseInt(e.target.dataset.rowIdx);
      if (e.target.checked) {
        getSelectedRows(st).add(rowIdx);
      } else {
        getSelectedRows(st).delete(rowIdx);
      }
      updateHeaderCheckbox(st, tableContainer);
      renderPagination(st);
      e.target.closest('tr').classList.toggle('row-selected', e.target.checked);
    });
  });
  
  // Row click for highlighting
  tableContainer.querySelectorAll('tbody tr').forEach(tr => {
    tr.addEventListener('click', (e) => {
      // Don't highlight if clicking directly on interactive elements
      if (e.target.matches('input, button, select, textarea, .btn-row-ops')) return;
      // Also skip if clicking on a nested table or its contents
      if (e.target.closest('.nested-relation-table-dynamic')) return;
      
      const rowIdx = parseInt(tr.dataset.rowIdx);
      if (isNaN(rowIdx)) return;
      
      // Toggle highlight: if same row clicked again, unhighlight
      const currentHighlight = getHighlightedRow(st);
      if (currentHighlight === rowIdx) {
        setHighlightedRow(st, null);
        tr.classList.remove('row-highlighted');
      } else {
        // Remove highlight from previous row
        tableContainer.querySelectorAll('tbody tr.row-highlighted').forEach(row => {
          row.classList.remove('row-highlighted');
        });
        setHighlightedRow(st, rowIdx);
        tr.classList.add('row-highlighted');
      }
    });
  });
  
  // Statistics buttons
  tableContainer.querySelectorAll('.btn-stats').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const colIdx = parseInt(e.target.dataset.col);
      showStatisticsPanel(colIdx, st);
    });
  });
  
  // Cell editing
  tableContainer.addEventListener('change', (e) => {
    if (e.target?.closest?.('.ss-inline-editor')) return;
    if (e.target.matches('.relation-input, .relation-textarea, .relation-select')) {
      if (!guardHierarchyCycle(st, e.target)) return;
      updateRelationFromInput(e.target, st);
      if (Object.keys(getFormatting(st)).length && !st.relation._virtual) renderTable(st);
    }
  });
  
  // Row operations button
  tableContainer.querySelectorAll('.btn-row-ops').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const rowIdx = parseInt(btn.dataset.row);
      showRowMenuForInstance(st, rowIdx, e.clientX, e.clientY);
    });
  });
  
  // Relation cell buttons (for nested relations)
  tableContainer.querySelectorAll('.relation-cell-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const rowIdx = parseInt(btn.dataset.row);
      const colIdx = parseInt(btn.dataset.col);
      showNestedRelationDialog(rowIdx, colIdx, st);
    });
  });
  
  // Hierarchy Up button - navigate to parent level
  const btnParentUp = tableContainer.querySelector('.btn-parent-up');
  if (btnParentUp && !btnParentUp.disabled) {
    btnParentUp.addEventListener('click', (e) => {
      navigateHierarchyUp(st);
    });
  }
  
  // Show all descendants checkbox
  const showAllCb = tableContainer.querySelector('.hierarchy-show-all-checkbox');
  if (showAllCb) {
    showAllCb.addEventListener('change', (e) => {
      setShowAllDescendants(st, e.target.checked);
      setCurrentPage(st, 1);
      renderTable(st);
    });
  }
  
  // Column resize handles
  tableContainer.querySelectorAll('.col-resize-handle').forEach(handle => {
    handle.addEventListener('click', (e) => { e.stopPropagation(); });
    handle.addEventListener('dblclick', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const colIdx = parseInt(handle.dataset.col);
      const cv = getColumnsVisible(st) || {};
      const newCV = Object.keys(cv).length > 0 ? { ...cv } : {};
      if (Object.keys(newCV).length === 0) {
        st.columnNames.forEach((n) => { newCV[n] = 0; });
      }
      newCV[st.columnNames[colIdx]] = 0;
      setColumnsVisible(st, newCV);
      logOperation(st, { op: 'resize_column', column: st.columnNames[colIdx], width: 0 });
      renderTable(st);
    });
    handle.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const colIdx = parseInt(handle.dataset.col);
      const th = handle.closest('th');
      const startX = e.clientX;
      const startWidth = th.offsetWidth;
      handle.classList.add('resizing');
      
      const onMouseMove = (moveE) => {
        const newWidth = Math.max(30, startWidth + (moveE.clientX - startX));
        th.style.width = newWidth + 'px';
        th.style.minWidth = newWidth + 'px';
        th.style.maxWidth = newWidth + 'px';
      };
      
      const onMouseUp = (upE) => {
        handle.classList.remove('resizing');
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        const finalWidth = th.offsetWidth;
        const cv = getColumnsVisible(st) || {};
        const newCV = Object.keys(cv).length > 0 ? { ...cv } : {};
        if (Object.keys(newCV).length === 0) {
          st.columnNames.forEach((n) => { newCV[n] = 0; });
        }
        newCV[st.columnNames[colIdx]] = finalWidth;
        setColumnsVisible(st, newCV);
        logOperation(st, { op: 'resize_column', column: st.columnNames[colIdx], width: finalWidth });
      };
      
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    });
  });

  // Column drag & drop reorder
  const headerThs = tableContainer.querySelectorAll('th.relation-th-sortable');
  headerThs.forEach(th => {
    th.setAttribute('draggable', 'true');
    th.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', th.dataset.col);
      e.dataTransfer.effectAllowed = 'move';
      th.classList.add('th-dragging');
    });
    th.addEventListener('dragend', () => {
      th.classList.remove('th-dragging');
      headerThs.forEach(t => t.classList.remove('th-drag-over'));
    });
    th.addEventListener('dragover', (e) => {
      e.preventDefault();
      th.classList.add('th-drag-over');
    });
    th.addEventListener('dragleave', () => {
      th.classList.remove('th-drag-over');
    });
    th.addEventListener('drop', (e) => {
      e.preventDefault();
      headerThs.forEach(t => t.classList.remove('th-drag-over'));
      const fromColIdx = parseInt(e.dataTransfer.getData('text/plain'));
      const toColIdx = parseInt(th.dataset.col);
      if (fromColIdx === toColIdx) return;
      
      const cv = getColumnsVisible(st) || {};
      let orderedNames;
      if (Object.keys(cv).length > 0) {
        orderedNames = Object.keys(cv);
      } else {
        orderedNames = [...st.columnNames];
      }
      
      const fromName = st.columnNames[fromColIdx];
      const toName = st.columnNames[toColIdx];
      const fromPos = orderedNames.indexOf(fromName);
      const toPos = orderedNames.indexOf(toName);
      
      if (fromPos === -1 || toPos === -1) return;
      
      orderedNames.splice(fromPos, 1);
      orderedNames.splice(toPos, 0, fromName);
      
      const newCV = {};
      orderedNames.forEach(name => {
        newCV[name] = cv[name] || 0;
      });
      setColumnsVisible(st, newCV);
      logOperation(st, { op: 'reorder_column', column: fromName, after: toName });
      renderTable(st);
    });
  });

  // Double-click on row - hierarchy drill-down takes priority, otherwise OnDoubleClickAction
  const dblClickAction = st.rel_options.OnDoubleClickAction || 'view';
  const DOUBLE_CLICK_ACTION_MAP = {
    'view': 'view-row',
    'edit': 'edit-row',
    'copy': 'copy-row',
    'new': 'new-row',
    'new_fast': 'new-fast-row',
    'delete': 'delete-row',
    'paper_form': 'paper-form-row',
    'print': 'print-row'
  };
  tableContainer.querySelectorAll('tbody tr').forEach(tr => {
    tr.addEventListener('dblclick', (e) => {
      if (e.target.matches('input, button, select, textarea, .btn-row-ops')) return;
      if (e.target.closest('.nested-relation-table-dynamic')) return;
      
      const rowIdx = parseInt(tr.dataset.rowIdx);
      if (isNaN(rowIdx)) return;
      
      if (shouldShowHierarchy(st)) {
        navigateHierarchyDown(rowIdx, st);
        return;
      }
      
      const mappedAction = DOUBLE_CLICK_ACTION_MAP[dblClickAction];
      if (mappedAction) {
        handleRowOperation(st, rowIdx, mappedAction);
      }
    });
  });
}
