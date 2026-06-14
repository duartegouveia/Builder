/**
 * @file views/table-instance.js — Nested-instance table rendering, events, and menus.
 *
 * Extracted from the Relation Builder entry module. Holds the legacy *WithState
 * table variants used to render and wire nested relation instances, plus the
 * per-instance column/row context menus and the hierarchy-cycle edit guard.
 * Pure/importable helpers are imported directly; host-owned helpers that live in
 * relation-builder.js (DOM lookup, page-index math, cardinality/hierarchy checks,
 * statistics panel) are supplied via setTableInstanceDeps.
 */

import { state, getSortCriteria, setSortCriteria, getSelectedRows, getSelectedColumns, getFilters, getSortedIndices, getPageSize, getCurrentPage, setCurrentPage, setPageSize } from '../core/state.js';
import { escapeHtml, logOperation, getRowId } from '../core/utils.js';
import { getAtt } from '../core/column-introspection.js';
import { isLookupAtt, getLookupConfig } from '../core/lookups.js';
import { navigateHierarchyDown, wouldCreateHierarchyCycle } from '../core/hierarchy.js';
import { stampAuditFields } from '../core/audit.js';
import { closeAllMenus, adjustMenuPosition } from '../ui/column-menu.js';
import { createInputForType } from '../ui/cell-editors.js';
import { handleRowOperation, showNestedRelationDialog } from '../ui/row-operations.js';
import { showToast } from '../ui/dialogs.js';
import { renderTable, getLookupErrorRowIndices } from './table.js';
import { DEFAULT_REL_OPTIONS, CARDINALITY_BLOCKED_LINE } from '../core/constants.js';

let _deps = {};
export function setTableInstanceDeps(deps) { _deps = deps || {}; }
function el(...a) { return _deps.el(...a); }
function getCurrentPageIndices(...a) { return _deps.getCurrentPageIndices(...a); }
function isCardinalityMaxReached(...a) { return _deps.isCardinalityMaxReached(...a); }
function shouldShowHierarchy(...a) { return _deps.shouldShowHierarchy(...a); }
function showStatisticsPanelForInstance(...a) { return _deps.showStatisticsPanelForInstance(...a); }

/**
 * Legacy *WithState variant of askAI. Sends question to /api/ai/analyze with column context
 * and sample data. Less complete than the parametrized askAI — consider removal.
 * @param {string} question - The user's question
 * @param {object} [st=state] - Relation state
 * @async
 * @deprecated Use askAI(question, st) instead
 */
async function askAIWithState(question, st = state) {
  if (!st.relation) return;
  
  const responseContainer = st.container ? st.container.querySelector('.ai-response') : el('.ai-response');
  if (!responseContainer) return;
  
  responseContainer.innerHTML = '<p class="text-muted-foreground">' + t('relation.ai.analyzing') + '</p>';
  
  try {
    const context = {
      columns: st.columnNames.map((name, i) => ({ name, type: st.columnTypes[i] })),
      rowCount: st.relation.items.length,
      sampleData: st.relation.items.slice(0, 5)
    };
    
    const response = await fetch('/api/ai/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, context })
    });
    
    if (!response.ok) throw new Error('AI request failed');
    
    const result = await response.json();
    responseContainer.innerHTML = '<div class="ai-result">' + escapeHtml(result.answer || result.response || t('relation.ai.no_response')) + '</div>';
  } catch (error) {
    responseContainer.innerHTML = '<p class="text-error">Error: ' + escapeHtml(error.message) + '</p>';
  }
}

// renderTableWithState removed - using parametrized renderTable(st) directly

/**
 * Legacy *WithState variant of getSortIndicator. Uses ▲/▼ arrows instead of ↑/↓.
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {string} HTML sort indicator string
 * @deprecated Use getSortIndicator(colIdx, st) instead
 */
function getSortIndicatorWithState(st, colIdx) {
  const criteria = getSortCriteria(st);
  const sortInfo = criteria.find(c => c.column === colIdx);
  if (!sortInfo) return '';
  
  const position = criteria.findIndex(c => c.column === colIdx) + 1;
  const arrow = sortInfo.direction === 'asc' ? '▲' : '▼';
  return criteria.length > 1 ? ` <span class="sort-indicator">${arrow}<sub>${position}</sub></span>` : ` <span class="sort-indicator">${arrow}</span>`;
}

/**
 * Legacy *WithState variant of updateHeaderCheckbox. Operates on page indices only
 * (vs all sorted indices in the parametrized version).
 * @param {object} st - Relation state
 * @param {HTMLElement} container - Container element
 * @deprecated Use updateHeaderCheckbox(st, container) instead
 */
function updateHeaderCheckboxWithState(st, container) {
  const headerCheckbox = container.querySelector('.select-all-checkbox');
  if (!headerCheckbox) return;
  
  const pageIndices = getCurrentPageIndices(st);
  const selectedOnPage = pageIndices.filter(idx => getSelectedRows(st).has(idx)).length;
  
  if (selectedOnPage === 0) {
    headerCheckbox.checked = false;
    headerCheckbox.indeterminate = false;
  } else if (selectedOnPage === pageIndices.length) {
    headerCheckbox.checked = true;
    headerCheckbox.indeterminate = false;
  } else {
    headerCheckbox.checked = false;
    headerCheckbox.indeterminate = true;
  }
}

/**
 * Legacy *WithState variant of renderPagination. Renders a simpler pagination bar
 * without multi-action menus or cardinality warnings.
 * @param {object} st - Relation state
 * @param {HTMLElement} paginationDiv - The pagination container element
 * @deprecated Use renderPagination(st) instead
 */
function renderPaginationWithState(st, paginationDiv) {
  const totalItems = getSortedIndices(st).length;
  const pageSize = getPageSize(st);
  const effectivePageSize = pageSize === 'all' ? totalItems : pageSize;
  
  // Handle empty results: show 0 of 0 with disabled controls
  const hasResults = totalItems > 0;
  const totalPages = hasResults ? Math.max(1, Math.ceil(totalItems / effectivePageSize)) : 0;
  const currentPage = hasResults ? getCurrentPage(st) : 0;
  
  const selectedCount = getSelectedRows(st).size;
  const showMulticheck = st.rel_options.show_multicheck;
  
  paginationDiv.innerHTML = `
    <span class="pagination-info" data-i18n="relation.pagination.rows">${totalItems} ${t('relation.pagination.rows')}</span>
    <span class="pagination-selected${showMulticheck ? '' : ' hidden'}" data-i18n="relation.pagination.checked">${selectedCount} ${t('relation.pagination.checked')}</span>
    <select class="page-size-select" ${!hasResults ? 'disabled' : ''}>
      <option value="10" ${pageSize === 10 ? 'selected' : ''}>10</option>
      <option value="20" ${pageSize === 20 ? 'selected' : ''}>20</option>
      <option value="50" ${pageSize === 50 ? 'selected' : ''}>50</option>
      <option value="100" ${pageSize === 100 ? 'selected' : ''}>100</option>
      <option value="all" ${pageSize === 'all' ? 'selected' : ''} data-i18n="relation.pagination.all">${t('relation.pagination.all')}</option>
    </select>
    <button class="btn btn-sm page-btn" data-action="first" ${!hasResults || currentPage === 1 ? 'disabled' : ''}>«</button>
    <button class="btn btn-sm page-btn" data-action="prev" ${!hasResults || currentPage === 1 ? 'disabled' : ''}>‹</button>
    <span class="page-info" data-i18n="relation.pagination.page">${t('relation.pagination.page')}\u00A0${currentPage}\u00A0${t('relation.pagination.of')}\u00A0${totalPages}</span>
    <button class="btn btn-sm page-btn" data-action="next" ${!hasResults || currentPage >= totalPages ? 'disabled' : ''}>›</button>
    <button class="btn btn-sm page-btn" data-action="last" ${!hasResults || currentPage >= totalPages ? 'disabled' : ''}>»</button>
  `;
}

/**
 * Legacy *WithState variant that delegates to createInputForType.
 * @param {object} st - Relation state
 * @param {string} type - Column type
 * @param {*} value - Current value
 * @param {number} rowIdx - Row index
 * @param {number} colIdx - Column index
 * @param {boolean} editable - Whether the input should be editable
 * @returns {string} HTML input string
 * @deprecated Use createInputForType directly
 */
function createInputForTypeWithState(st, type, value, rowIdx, colIdx, editable) {
  // Delegate to createInputForType, forwarding the per-instance state `st` so rendering
  // never falls back to the global `state` singleton.
  return createInputForType(type, value, rowIdx, colIdx, editable, st);
}

/**
 * Legacy *WithState variant of attachTableEventListeners. Attaches header sort, selection,
 * pagination, cell editing, row ops, and double-click listeners for a specific instance.
 * @param {object} st - Relation state
 * @param {HTMLElement} container - The table container element
 * @deprecated The parametrized attachTableEventListeners is integrated into renderTable
 */
function attachTableEventListenersWithState(st, container) {
  const totalItems = getSortedIndices(st).length;
  const pageSize = getPageSize(st);
  const effectivePageSize = pageSize === 'all' ? totalItems : pageSize;
  const totalPages = Math.max(1, Math.ceil(totalItems / effectivePageSize));
  
  // Header click for sorting
  container.querySelectorAll('.relation-th-sortable').forEach(th => {
    th.addEventListener('click', (e) => {
      const colIdx = parseInt(th.dataset.col);
      if (e.ctrlKey || e.metaKey) {
        if (getSelectedColumns(st).has(colIdx)) {
          getSelectedColumns(st).delete(colIdx);
        } else {
          getSelectedColumns(st).add(colIdx);
        }
        renderTable(st);
      } else {
        handleSortWithState(st, colIdx, e.shiftKey);
      }
    });
    
    th.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const colIdx = parseInt(th.dataset.col);
      showColumnMenuForInstance(st, colIdx, e.clientX, e.clientY);
    });
  });

  // Lookup broken-reference badge: click to filter the table down to just the
  // rows whose reference can't be resolved in that column; click again to clear.
  container.querySelectorAll('.lookup-error-badge').forEach(badge => {
    const toggleLookupErrorFilter = (e) => {
      // Prevent the parent header click handler from sorting the column.
      e.stopPropagation();
      const colIdx = parseInt(badge.dataset.col);
      if (isNaN(colIdx)) return;
      const existing = getFilters(st)[colIdx];
      if (existing && existing._lookupError) {
        delete getFilters(st)[colIdx];
      } else {
        const att = getAtt(st, colIdx);
        if (!isLookupAtt(att)) return;
        const lookupCfg = getLookupConfig(att);
        const brokenIndices = getLookupErrorRowIndices(st, lookupCfg.path);
        if (brokenIndices.length === 0) return;
        getFilters(st)[colIdx] = { type: 'indices', indices: new Set(brokenIndices), _lookupError: true };
      }
      setCurrentPage(st, 1);
      renderTable(st);
    };
    badge.addEventListener('click', toggleLookupErrorFilter);
    // Keyboard activation: the badge is focusable (role="button" tabindex="0"),
    // so Enter and Space should toggle the filter just like a mouse click.
    badge.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        toggleLookupErrorFilter(e);
      }
    });
  });
  
  // Select all checkbox
  container.querySelector('.select-all-checkbox')?.addEventListener('click', () => {
    toggleSelectAllWithState(st, container);
  });
  
  // Row selection
  container.querySelectorAll('.row-select-checkbox').forEach(checkbox => {
    checkbox.addEventListener('change', (e) => {
      const rowIdx = parseInt(e.target.dataset.rowIdx);
      if (e.target.checked) {
        getSelectedRows(st).add(rowIdx);
      } else {
        getSelectedRows(st).delete(rowIdx);
      }
      updateHeaderCheckboxWithState(st, container);
      renderPaginationWithState(st, container.querySelector('.relation-pagination'));
      e.target.closest('tr').classList.toggle('row-selected', e.target.checked);
    });
  });
  
  // Statistics buttons
  container.querySelectorAll('.btn-stats').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const colIdx = parseInt(e.target.dataset.col);
      showStatisticsPanelForInstance(st, colIdx);
    });
  });
  
  // Page size change
  container.querySelector('.page-size-select')?.addEventListener('change', (e) => {
    const newSize = e.target.value === 'all' ? 'all' : parseInt(e.target.value);
    setPageSize(st, newSize);
    setCurrentPage(st, 1);
    renderTable(st);
  });
  
  // Pagination buttons
  container.querySelectorAll('.page-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      if (action === 'first') setCurrentPage(st, 1);
      else if (action === 'prev') setCurrentPage(st, Math.max(1, getCurrentPage(st) - 1));
      else if (action === 'next') setCurrentPage(st, Math.min(totalPages, getCurrentPage(st) + 1));
      else if (action === 'last') setCurrentPage(st, totalPages);
      renderTable(st);
    });
  });
  
  // Cell editing
  container.addEventListener('change', (e) => {
    if (e.target.matches('.relation-input, .relation-textarea, .relation-select')) {
      if (!guardHierarchyCycle(st, e.target)) return;
      updateRelationFromInputWithState(st, e.target);
    }
  });
  
  // Row operations button
  container.querySelectorAll('.btn-row-ops').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const rowIdx = parseInt(btn.dataset.row);
      showRowMenuForInstance(st, rowIdx, e.clientX, e.clientY);
    });
  });
  
  // Relation cell buttons (for nested relations)
  container.querySelectorAll('.relation-cell-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const rowIdx = parseInt(btn.dataset.row);
      const colIdx = parseInt(btn.dataset.col);
      showNestedRelationDialog(rowIdx, colIdx, st);
    });
  });

  // Double-click on row - hierarchy drill-down takes priority, otherwise OnDoubleClickAction
  const dblClickActionNested = st.rel_options.OnDoubleClickAction || 'view';
  const NESTED_DOUBLE_CLICK_MAP = {
    'view': 'view-row',
    'edit': 'edit-row',
    'copy': 'copy-row',
    'new': 'new-row',
    'new_fast': 'new-fast-row',
    'delete': 'delete-row',
    'paper_form': 'paper-form-row',
    'print': 'print-row'
  };
  container.querySelectorAll('tbody tr').forEach(tr => {
    tr.addEventListener('dblclick', (e) => {
      if (e.target.matches('input, button, select, textarea, .btn-row-ops')) return;
      if (e.target.closest('.nested-relation-table-dynamic')) return;
      
      const rowIdx = parseInt(tr.dataset.rowIdx);
      if (isNaN(rowIdx)) return;
      
      if (shouldShowHierarchy(st)) {
        navigateHierarchyDown(rowIdx, st);
        return;
      }
      
      const mappedAction = NESTED_DOUBLE_CLICK_MAP[dblClickActionNested];
      if (mappedAction) {
        handleRowOperation(st, rowIdx, mappedAction);
      }
    });
  });
}

/**
 * Legacy *WithState variant of handleSort. Same cycle logic (unsorted→asc→desc→unsorted).
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @param {boolean} addToExisting - Whether to add to multi-sort
 * @deprecated Use handleSort(colIdx, addToExisting, st) instead
 */
function handleSortWithState(st, colIdx, addToExisting) {
  const criteria = getSortCriteria(st);
  const existingIdx = criteria.findIndex(c => c.column === colIdx);
  
  if (existingIdx >= 0) {
    const existing = criteria[existingIdx];
    if (existing.direction === 'asc') {
      existing.direction = 'desc';
    } else {
      criteria.splice(existingIdx, 1);
    }
  } else {
    if (!addToExisting) {
      setSortCriteria(st, []);
    }
    getSortCriteria(st).push({ column: colIdx, direction: 'asc' });
  }
  
  renderTable(st);
}

/**
 * Legacy *WithState variant of toggleSelectAll. Operates on current page indices only.
 * @param {object} st - Relation state
 * @param {HTMLElement} container - Container element
 * @deprecated Use toggleSelectAll(st) instead
 */
function toggleSelectAllWithState(st, container) {
  const pageIndices = getCurrentPageIndices(st);
  const allSelected = pageIndices.every(idx => getSelectedRows(st).has(idx));
  
  if (allSelected) {
    pageIndices.forEach(idx => getSelectedRows(st).delete(idx));
  } else {
    pageIndices.forEach(idx => getSelectedRows(st).add(idx));
  }
  
  renderTable(st);
}

/**
 * Guards inline edits to the hierarchy (parent) column against circular references.
 * Returns true when the edit is safe to commit; returns false when the new parent
 * would make the row its own ancestor (or itself), in which case the input is
 * reverted to its previous value and an error toast is shown.
 * @param {object} st - Relation state
 * @param {HTMLInputElement} input - The changed input (with data-row / data-col)
 * @returns {boolean} Whether the commit may proceed
 */
function guardHierarchyCycle(st, input) {
  const hierarchyColumn = st.rel_options && st.rel_options.hierarchy_column;
  if (!hierarchyColumn) return true;
  const rowIdx = parseInt(input.dataset.row);
  const colIdx = parseInt(input.dataset.col);
  if (isNaN(rowIdx) || isNaN(colIdx)) return true;
  if (st.columnNames[colIdx] !== hierarchyColumn) return true;
  const item = st.relation.items[rowIdx];
  if (!item) return true;
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  if (idColIdx < 0) return true;
  if (!wouldCreateHierarchyCycle(st, item[idColIdx], input.value)) return true;
  const oldValue = item[colIdx];
  input.value = oldValue === null || oldValue === undefined ? '' : String(oldValue);
  showToast(t('relation.hierarchy.cycle_error'), 'error');
  return false;
}

/**
 * Legacy *WithState variant for updating relation data from an inline input change.
 * Handles boolean, int, float, and string types. Stamps audit fields and logs the operation.
 * @param {object} st - Relation state
 * @param {HTMLInputElement} input - The changed input element (with data-row and data-col)
 * @deprecated Use updateRelationFromInput(input, st) instead
 */
function updateRelationFromInputWithState(st, input) {
  const rowIdx = parseInt(input.dataset.row);
  const colIdx = parseInt(input.dataset.col);
  const type = st.columnTypes[colIdx];
  
  let value;
  if (type === 'boolean') {
    if (input.indeterminate) value = null;
    else value = input.checked;
  } else if (type === 'int') {
    value = input.value === '' ? null : parseInt(input.value);
  } else if (type === 'float' || type === 'range') {
    value = input.value === '' ? null : parseFloat(input.value);
  } else {
    value = input.value;
  }
  
  const oldValue = st.relation.items[rowIdx][colIdx];
  st.relation.items[rowIdx][colIdx] = value;
  
  if (oldValue !== value) {
    stampAuditFields(st, st.relation.items[rowIdx], false);
    logOperation(st, {
      op: 'inline_edit',
      id: getRowId(st, st.relation.items[rowIdx]),
      column: st.columnNames[colIdx],
      old: oldValue,
      new: value
    });
  }
}

/**
 * Shows a simplified context menu for a column header in a nested instance.
 * Offers sort ascending/descending, filter, and clear filter options.
 * @param {object} st - Instance state
 * @param {number} colIdx - Column index
 * @param {number} x - Mouse X position
 * @param {number} y - Mouse Y position
 */
function showColumnMenuForInstance(st, colIdx, x, y) {
  closeAllMenus();
  
  const menu = document.createElement('div');
  menu.className = 'column-menu';
  menu.style.left = x + 'px';
  menu.style.top = y + 'px';
  
  const type = st.columnTypes[colIdx];
  const name = st.columnNames[colIdx];
  
  menu.innerHTML = `
    <div class="column-menu-header">${name} (${type})</div>
    <div class="column-menu-item" data-action="sort-asc">${t('relation.colmenu.sort_ascending')}</div>
    <div class="column-menu-item" data-action="sort-desc">${t('relation.colmenu.sort_descending')}</div>
    <div class="column-menu-separator"></div>
    <div class="column-menu-item" data-action="filter">${t('relation.colmenu.filter_dots')}</div>
    <div class="column-menu-item" data-action="clear-filter" ${!getFilters(st)[colIdx] ? 'style="display:none"' : ''}>${t('relation.colmenu.clear_filter')}</div>
  `;
  
  document.body.appendChild(menu);
  adjustMenuPosition(menu);
  
  menu.querySelectorAll('.column-menu-item').forEach(item => {
    item.addEventListener('click', () => {
      const action = item.dataset.action;
      if (action === 'sort-asc') {
        setSortCriteria(st, [{ column: colIdx, direction: 'asc' }]);
        renderTable(st);
      } else if (action === 'sort-desc') {
        setSortCriteria(st, [{ column: colIdx, direction: 'desc' }]);
        renderTable(st);
      } else if (action === 'clear-filter') {
        delete getFilters(st)[colIdx];
        setCurrentPage(st, 1);
        renderTable(st);
      }
      menu.remove();
    });
  });
  
  setTimeout(() => {
    document.addEventListener('click', function closeMenu(e) {
      if (!menu.contains(e.target)) {
        menu.remove();
        document.removeEventListener('click', closeMenu);
      }
    });
  }, 10);
}

/**
 * Shows a context menu for a row in a nested instance with line operations
 * (view, edit, copy, new, delete, etc.) and bulk operations for selected rows.
 * Respects cardinality constraints for row-adding operations.
 * @param {object} st - Instance state
 * @param {number} rowIdx - Row index
 * @param {number} x - Mouse X position
 * @param {number} y - Mouse Y position
 */
function showRowMenuForInstance(st, rowIdx, x, y) {
  closeAllMenus();
  
  const menu = document.createElement('div');
  menu.className = 'row-ops-menu';
  menu.style.left = x + 'px';
  menu.style.top = y + 'px';
  
  const hasSelection = getSelectedRows(st).size > 0;
  const maxReached = isCardinalityMaxReached(st);
  
  const lineOperationsMap = {
    'View': { action: 'view-row', icon: '👁', label: t('relation.lineops.view') },
    'Edit': { action: 'edit-row', icon: '✏️', label: t('relation.lineops.edit') },
    'Copy': { action: 'copy-row', icon: '📋', label: t('relation.lineops.copy') },
    'New': { action: 'new-row', icon: '➕', label: t('relation.lineops.new') },
    'New Fast': { action: 'new-fast-row', icon: '⚡', label: t('relation.lineops.new_fast') },
    'Delete': { action: 'delete-row', icon: '🗑️', label: t('relation.lineops.delete') },
    'Paper Form': { action: 'paper-form-row', icon: '📄', label: t('relation.lineops.paper_form') },
    'Print': { action: 'print-row', icon: '🖨️', label: t('relation.lineops.print') }
  };
  
  const lineOptions = st.rel_options.general_line_options || DEFAULT_REL_OPTIONS.general_line_options;
  
  const lineButtonsHtml = lineOptions
    .filter(opt => lineOperationsMap[opt])
    .map(opt => {
      const op = lineOperationsMap[opt];
      const disabled = maxReached && CARDINALITY_BLOCKED_LINE.has(op.action) ? ' disabled' : '';
      return `<button class="column-menu-item" data-action="${op.action}" data-testid="button-row-${op.action}"${disabled}>${op.icon} ${op.label}</button>`;
    })
    .join('\n    ');
  
  menu.innerHTML = `
    ${lineButtonsHtml}
    ${hasSelection ? `
      <div class="column-menu-section">
        <div class="column-menu-title">${tf('relation.multiops.checked_rows', {count: getSelectedRows(st).size})}</div>
        <button class="column-menu-item" data-action="delete-selected">🗑️ ${t('relation.multiops.remove_checked')}</button>
      </div>
    ` : ''}
  `;
  
  document.body.appendChild(menu);
  adjustMenuPosition(menu);
  
  menu.addEventListener('click', (e) => {
    const actionBtn = e.target.closest('[data-action]');
    if (!actionBtn) return;
    const action = actionBtn.dataset.action;
    
    handleRowOperation(st, rowIdx, action);
    menu.remove();
  });
  
  setTimeout(() => {
    document.addEventListener('click', function closeMenu(e) {
      if (!menu.contains(e.target)) {
        menu.remove();
        document.removeEventListener('click', closeMenu);
      }
    });
  }, 10);
}

/**
 * Simple display formatter for values — a lighter alternative to formatCellValue.
 * Handles boolean (✓/✗), relation (📋 count), and falls back to escaped string.
 * @param {*} value - The value to format
 * @param {string} type - Column type
 * @returns {string} Formatted display string
 */
function formatValueForDisplay(value, type) {
  if (value === null || value === undefined) return '';
  if (type === 'boolean') return value ? '✓ true' : '✗ false';
  if (type === 'relation') return `📋 ${value?.items?.length || 0} rows`;
  return escapeHtml(String(value));
}

export {
  askAIWithState,
  getSortIndicatorWithState,
  updateHeaderCheckboxWithState,
  renderPaginationWithState,
  createInputForTypeWithState,
  attachTableEventListenersWithState,
  handleSortWithState,
  guardHierarchyCycle,
  toggleSelectAllWithState,
  updateRelationFromInputWithState,
  showColumnMenuForInstance,
  showRowMenuForInstance,
  formatValueForDisplay
};
