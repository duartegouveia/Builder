/**
 * @file multi-operations.js
 * @description Multi-record operations module for the Relation Builder.
 *
 * Provides dialogs and logic for batch operations on checked (selected) rows:
 * - **Multi View**: Side-by-side read-only comparison of 1–4 checked records with independent navigation.
 * - **Multi Edit**: Side-by-side editable panels with drafts retained during navigation and atomic save.
 * - **Group Edit**: Batch-update specific fields across all checked records; shows histograms of current values.
 * - **Merge**: Combines multiple records into one; source panels provide radio-button field selection and
 *   checkbox-based relation sub-item merging. Handles duplicate negative ID reassignment.
 * - **Multi Copy**: Clones checked records N times with regenerated unique-kind values (guid, ulid, fid).
 * - **Multi Delete**: Confirms and removes all checked records.
 *
 * Architecture:
 * - Uses dependency injection (`setMultiOpsDeps`) to receive rendering, state, and translation functions
 *   from the main relation-builder module, avoiding circular imports.
 * - All dialogs use `showContentBasedOnMode` for consistent panel/popup rendering.
 * - Multi-panel dialogs share a common infrastructure: `renderMultiPanelContent` for panel layout,
 *   `buildMultiPanelNavigationHtml` for navigation, `alignMultiPanelFieldHeights` for visual alignment,
 *   and `setupMultiPanelSyncScroll` for synchronised scrolling.
 *
 * Patterns:
 * - Deferred event binding via `setTimeout(() => {...}, 0)` after dialog rendering to ensure DOM availability.
 * - Panel positions tracked as a mutable array passed by reference across navigation callbacks.
 * - `findNextAvailablePos` prevents multiple panels from showing the same record in edit/merge modes.
 *
 * Known issues / refactoring opportunities:
 * - `showMergeDialog` destructures `getSelectedRows` twice (also as `_gs`), the alias is unused.
 * - Value collection in save handlers (multi-edit, group-edit, merge) repeats type-specific parsing
 *   logic (boolean/int/float/range) — could be extracted into a shared `extractInputValue(type, input)` utility.
 * - The `removeSelectedRows` call in multi-delete passes `true` as a second argument but the parameter
 *   semantics are not documented here — relies on the injected implementation.
 * - `showMultiCopyDialog` and `showMultiDeleteDialog` require ≥2 checked records, but `showGroupEditDialog`
 *   requires ≥1 — this inconsistency may be intentional but is not documented.
 */
import { CARDINALITY_BLOCKED_MULTI, DEFAULT_REL_OPTIONS } from '../core/constants.js';
import { generateGuid } from '../kinds/guid.js';
import { generateUlid } from '../kinds/ulid.js';
import { generateFid } from '../kinds/fid.js';
import { resolveUnselectedTargets } from '../views/row-selection.js';
import { resolveSelectionScopes } from '../views/selection-scope.js';
import { evaluateRow } from '../core/field-validation.js';
import { isAuditAtt } from '../core/audit.js';
import { relationInstances, unregisterRelation } from '../core/state.js';

let deps = {};

/**
 * Injects external dependencies used by all multi-operation functions.
 * Uses the dependency-injection pattern to avoid circular imports — the caller
 * (relation-builder.js) passes translation helpers, state accessors, rendering
 * functions, and storage utilities as a single object.
 * @param {Object} d - Dependency map containing t, tf, getSelectedRows, renderTable, etc.
 */
export function setMultiOpsDeps(d) {
  deps = d;
}

/**
 * Builds the list of available multi-operations for the checked-actions menu.
 * Each operation is enriched with an icon, translated label, and a disabled flag
 * based on whether rows are selected and whether cardinality limits are reached.
 * The available operations are controlled by `st.rel_options.general_multi_options`.
 * @param {Object} st - Relation state object.
 * @param {number|null} [selectedCount=null] - Number of selected rows; inferred when omitted.
 * @param {number|null} [filteredCount=null] - Number of matching rows; inferred when omitted.
 * @returns {Array<{value: string, icon: string, label: string, disabled: boolean}>} Ordered operation descriptors.
 */
export function getMultiOperationsList(st, selectedCount = null, filteredCount = null, matchingIndices = null, pageIndices = null) {
  const { t, tf, isCardinalityMaxReached, getSelectedRows, getSortedIndices, getCurrentPageIndices } = deps;
  const scope = matchingIndices || (getSortedIndices ? getSortedIndices(st) : []);
  const selected = getSelectedRows ? getSelectedRows(st) : new Set();
  const items = (st.relation && Array.isArray(st.relation.items)) ? st.relation.items : [];
  const page = pageIndices || (getCurrentPageIndices
    ? getCurrentPageIndices(st)
    : getFallbackPageIndices(st, scope));
  const scopes = resolveSelectionScopes(items, scope, page, selected);
  if (!Number.isFinite(selectedCount)) selectedCount = scopes.selected.length;
  if (!Number.isFinite(filteredCount)) filteredCount = scopes.matching.length;
  const unselectedCount = resolveUnselectedTargets(items, scopes.matching, selected).targets.length;
  const multiOperationsMap = {
    'Invert Page': { value: 'invert-page', icon: '↔', label: t('relation.multiops.invert_page') },
    'Invert All': { value: 'invert-all', icon: '↔', label: t('relation.multiops.invert_results') },
    'Invert Results': { value: 'invert-all', icon: '↔', label: t('relation.multiops.invert_results') },
    'Check All': { value: 'select-all', icon: '✓', label: t('relation.multiops.check_all') },
    'Uncheck All': { value: 'deselect-all', icon: '✗', label: t('relation.multiops.uncheck_all') },
    'Clear Outside Page': { value: 'clear-outside-page', icon: '✗', label: tf('relation.multiops.clear_outside_page', {count: scopes.selectedOutsidePage.length}) },
    'Remove Checked': { value: 'remove-selected', icon: '✕', label: tf('relation.multiops.remove_checked', {count: selectedCount}), needsSelection: true },
    'Remove Unchecked': { value: 'remove-unselected', icon: '✕', label: tf('relation.multiops.remove_unchecked', {count: unselectedCount}), needsSelection: true },
    'Multi View': { value: 'multi-view', icon: '👁', label: tf('relation.multiops.multi_view_label', {count: selectedCount}), needsSelection: true },
    'Multi Edit': { value: 'multi-edit', icon: '✏️', label: tf('relation.multiops.multi_edit_label', {count: selectedCount}), needsSelection: true },
    'Edit in Parallel': { value: 'multi-edit', icon: '✏️', label: tf('relation.multiops.multi_edit_label', {count: selectedCount}), needsSelection: true },
    'Group Edit': { value: 'group-edit', icon: '📝', label: tf('relation.multiops.group_edit_label', {count: selectedCount}), needsSelection: true },
    'Apply Same Value': { value: 'group-edit', icon: '📝', label: tf('relation.multiops.group_edit_label', {count: selectedCount}), needsSelection: true },
    'Merge': { value: 'merge', icon: '🔗', label: tf('relation.multiops.merge_label', {count: selectedCount}), needsSelection: true },
    'Multi Copy': { value: 'multi-copy', icon: '📋', label: tf('relation.multiops.multi_copy_label', {count: selectedCount}), needsSelection: true },
    'Multi Delete': { value: 'multi-delete', icon: '🗑️', label: tf('relation.multiops.multi_delete_label', {count: selectedCount}), needsSelection: true }
  };
  
  const configuredOptions = st.rel_options.general_multi_options || DEFAULT_REL_OPTIONS.general_multi_options;
  const multiOptions = configuredOptions.includes('Clear Outside Page') || configuredOptions.length === 0
    ? configuredOptions
    : [...configuredOptions, 'Clear Outside Page'];
  const maxReached = isCardinalityMaxReached(st);
  
  return multiOptions
    .filter(opt => multiOperationsMap[opt])
    .map(opt => {
      const op = multiOperationsMap[opt];
      const selectionDisabled = op.value === 'merge'
        ? selectedCount < 2
        : op.needsSelection && selectedCount === 0;
      const cardinalityDisabled = maxReached && CARDINALITY_BLOCKED_MULTI.has(op.value);
      const removeUnselectedDisabled = op.value === 'remove-unselected' &&
        (scopes.selectedMatching.length === 0 || unselectedCount === 0);
      const clearOutsidePageDisabled = op.value === 'clear-outside-page' &&
        scopes.selectedOutsidePage.length === 0;
      const disabled = selectionDisabled || cardinalityDisabled ||
        removeUnselectedDisabled || clearOutsidePageDisabled;
      return { ...op, disabled };
    });
}

function getFallbackPageIndices(st, matchingIndices) {
  const { getPageSize, getCurrentPage, getCurrentView, getCardsPageSize, getCardsCurrentPage } = deps;
  const isCards = getCurrentView && getCurrentView(st) === 'cards';
  const sizeFn = isCards && getCardsPageSize ? getCardsPageSize : getPageSize;
  const pageFn = isCards && getCardsCurrentPage ? getCardsCurrentPage : getCurrentPage;
  if (!sizeFn || !pageFn) return matchingIndices;
  const pageSize = sizeFn(st);
  if (pageSize === 'all') return matchingIndices;
  const size = Math.max(1, Number(pageSize) || 1);
  const start = (Math.max(1, Number(pageFn(st)) || 1) - 1) * size;
  return matchingIndices.slice(start, start + size);
}

/**
 * Generates an HTML string of `<option>` elements for the multi-operations `<select>` dropdown.
 * Delegates to `getMultiOperationsList` for the data, then maps each entry to an option tag.
 * @param {Object} st - Relation state object.
 * @param {number} [selectedCount=0] - Number of selected rows.
 * @param {number} [filteredCount=0] - Total filtered row count.
 * @returns {string} Concatenated HTML option strings.
 */
export function buildMultiOptionsHtml(st, selectedCount = null, filteredCount = null, matchingIndices = null, pageIndices = null) {
  return getMultiOperationsList(st, selectedCount, filteredCount, matchingIndices, pageIndices)
    .map(op => `<option value="${op.value}"${op.disabled ? ' disabled' : ''}>${op.icon} ${op.label}</option>`)
    .join('\n        ');
}

/**
 * Generates an HTML string for the checked-actions popup menu (button-triggered dropdown).
 * Renders each multi-operation as a `<button>` with a `data-action` attribute, wrapped
 * in a `.checked-actions-wrapper` container with a trigger button.
 * @param {Object} st - Relation state object.
 * @param {number} [selectedCount=0] - Number of selected rows.
 * @param {number} [filteredCount=0] - Total filtered row count.
 * @returns {string} Complete HTML for the checked-actions dropdown menu.
 */
export function buildMultiOptionsMenuHtml(st, selectedCount = null, filteredCount = null, matchingIndices = null, pageIndices = null) {
  const { t } = deps;
  const items = getMultiOperationsList(st, selectedCount, filteredCount, matchingIndices, pageIndices);
  const itemsHtml = items
    .map(op => `<button class="column-menu-item" data-action="${op.value}" data-testid="button-multi-${op.value}"${op.disabled ? ' disabled' : ''}>${op.icon} ${op.label}</button>`)
    .join('\n      ');
  return `<div class="checked-actions-wrapper" data-testid="button-checked-actions">
    <button class="checked-actions-trigger" data-testid="button-checked-trigger">${t('relation.pagination.checked_actions')} ▾</button>
    <div class="checked-actions-menu">
      ${itemsHtml}
    </div>
  </div>`;
}

/**
 * Dispatches a multi-operation action by name. Handles selection toggling (invert, select-all,
 * deselect-all), row removal (remove-selected/unselected), and opens dialogs for multi-view,
 * multi-edit, group-edit, merge, multi-copy, and multi-delete. After the action, calls the
 * provided render function or the default `renderTable`.
 * @param {Object} st - Relation state object.
 * @param {string} action - Action identifier (e.g., 'invert-page', 'multi-edit', 'merge').
 * @param {Object} [options={}] - Optional overrides: pageIndices, allIndices, renderFn.
 */
export function handleMultiAction(st, action, options = {}) {
  const { getSortedIndices, getCurrentPageIndices, getSelectedRows, removeSelectedRows, removeUnselectedRows, renderTable } = deps;
  const { pageIndices = null, allIndices = null, renderFn = null } = options;
  const getAllIndices = () => allIndices || getSortedIndices(st);
  const getPageIndicesLocal = () => pageIndices || (getCurrentPageIndices
    ? getCurrentPageIndices(st)
    : getFallbackPageIndices(st, getAllIndices()));
  
  switch (action) {
    case 'invert-page':
      getPageIndicesLocal().forEach(idx => {
        if (getSelectedRows(st).has(idx)) {
          getSelectedRows(st).delete(idx);
        } else {
          getSelectedRows(st).add(idx);
        }
      });
      break;
    case 'invert-all':
      getAllIndices().forEach(idx => {
        if (getSelectedRows(st).has(idx)) {
          getSelectedRows(st).delete(idx);
        } else {
          getSelectedRows(st).add(idx);
        }
      });
      break;
    case 'clear-outside-page': {
      const page = new Set(getPageIndicesLocal());
      [...getSelectedRows(st)].forEach(idx => { if (!page.has(idx)) getSelectedRows(st).delete(idx); });
      break;
    }
    case 'select-all':
      getAllIndices().forEach(idx => getSelectedRows(st).add(idx));
      break;
    case 'deselect-all':
      getSelectedRows(st).clear();
      break;
    case 'remove-selected':
      removeSelectedRows(st);
      break;
    case 'remove-unselected':
      removeUnselectedRows(st, getAllIndices(), renderFn || (() => renderTable(st)));
      return;
    case 'multi-view':
      showMultiViewDialog(st);
      break;
    case 'multi-edit':
      showMultiEditDialog(st);
      break;
    case 'group-edit':
      showGroupEditDialog(st);
      break;
    case 'merge':
      showMergeDialog(st);
      break;
    case 'multi-copy':
      showMultiCopyDialog(st);
      break;
    case 'multi-delete':
      showMultiDeleteDialog(st);
      break;
  }
  
  if (renderFn) {
    renderFn();
  } else {
    renderTable(st);
  }
}

/**
 * Builds the HTML navigation bar for a single panel in a multi-panel dialog.
 * Includes first/prev/next/last buttons and a numeric input for direct position entry.
 * Buttons are disabled when at the boundary of the checked records range.
 * @param {number} panelIdx - Zero-based panel index (used in data-panel attributes).
 * @param {number} currentRecordPos - Current position within checkedIndices.
 * @param {number} totalChecked - Total number of checked records.
 * @returns {string} HTML string for the navigation bar.
 */
export function buildMultiPanelNavigationHtml(panelIdx, currentRecordPos, totalChecked) {
  return `<div class="multi-panel-nav" data-panel="${panelIdx}">
    <button class="btn-page mp-first" data-panel="${panelIdx}" ${currentRecordPos <= 0 ? 'disabled' : ''}>⟨⟨</button>
    <button class="btn-page mp-prev" data-panel="${panelIdx}" ${currentRecordPos <= 0 ? 'disabled' : ''}>⟨</button>
    <span class="mp-indicator">
      <input type="number" class="mp-input" data-panel="${panelIdx}" value="${currentRecordPos + 1}" min="1" max="${totalChecked}" style="width:50px;text-align:center;">
      <span>of ${totalChecked}</span>
    </span>
    <button class="btn-page mp-next" data-panel="${panelIdx}" ${currentRecordPos >= totalChecked - 1 ? 'disabled' : ''}>⟩</button>
    <button class="btn-page mp-last" data-panel="${panelIdx}" ${currentRecordPos >= totalChecked - 1 ? 'disabled' : ''}>⟩⟩</button>
  </div>`;
}

/**
 * Aligns the heights of corresponding `.row-field` elements across all panels in a
 * multi-panel dialog. Iterates field indices, finds the maximum height among panels
 * at each index, and sets `minHeight` on all matching fields. Called via
 * `requestAnimationFrame` after panel content is rendered.
 * @param {HTMLElement} container - The container element holding all `.multi-panel` elements.
 */
export function alignMultiPanelFieldHeights(container) {
  const panels = container.querySelectorAll('.multi-panel');
  if (panels.length < 2) return;
  const fieldsByIndex = {};
  panels.forEach(panel => {
    panel.querySelectorAll('.row-field').forEach((field, idx) => {
      if (!fieldsByIndex[idx]) fieldsByIndex[idx] = [];
      field.style.minHeight = '';
      fieldsByIndex[idx].push(field);
    });
  });
  Object.values(fieldsByIndex).forEach(fields => {
    let maxH = 0;
    fields.forEach(f => { maxH = Math.max(maxH, f.offsetHeight); });
    fields.forEach(f => { f.style.minHeight = maxH + 'px'; });
  });
}

/**
 * Renders the content of all panels in a multi-panel dialog (view, edit, merge modes).
 * Clears and rebuilds the `.multi-panels-grid`, creating one `.multi-panel` per panel.
 * Each panel shows a navigation bar and the formatted row content for its current position
 * in `checkedIndices`. For merge mode, the first panel is editable and subsequent panels
 * are read-only with radio buttons for field selection. Initialises relation/file fields,
 * sets up navigation events, scroll sync, and merge radio events as needed.
 * @param {HTMLElement} container - Parent container with a `.multi-panels-grid` child.
 * @param {Object} st - Relation state object.
 * @param {number[]} checkedIndices - Array of selected row indices.
 * @param {number[]} panelPositions - Current position within checkedIndices for each panel.
 * @param {number} numPanels - Number of panels to render (1–4).
 * @param {string} mode - Rendering mode: 'view' or 'edit'.
 * @param {Object} [options={}] - Additional flags: isEdit, isMerge, mergeState.
 */
export function renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, mode, options = {}) {
  const {
    generateRowFormattedContent, initRelationFieldsInContainer, initFileFieldsInContainer,
    initMergeEditorsInContainer, injectDatapotViewUi
  } = deps;
  const { isEdit = false, isMerge = false, mergeState = null } = options;
  const panelsDiv = container.querySelector('.multi-panels-grid');
  if (!panelsDiv) return;
  if (isMerge && mergeState) {
    container._mergeState = mergeState;
    const targetRowIdx = checkedIndices[panelPositions[0]];
    if (Number.isInteger(targetRowIdx)) {
      getMergeRadioSelections(mergeState, targetRowIdx);
      getMergeInputErrors(mergeState, targetRowIdx);
    }
  }
  cleanupMultiPanelNestedInstances(panelsDiv);
  if (options.relationEditors && typeof options.relationEditors.clear === 'function') {
    options.relationEditors.clear();
  }
  panelsDiv.innerHTML = '';
  panelsDiv.className = 'multi-panels-grid multi-panels-' + numPanels;
  for (let p = 0; p < numPanels; p++) {
    const pos = panelPositions[p];
    const rowIdx = checkedIndices[pos];
    const sourceRow = st.relation.items[rowIdx];
    const row = isMerge && p === 0
      ? getMergeCandidateRow(st, rowIdx, mergeState)
      : (isEdit && typeof options.getEditRow === 'function' ? options.getEditRow(rowIdx) : sourceRow);
    const rowKey = typeof options.getRowKey === 'function'
      ? options.getRowKey(rowIdx)
      : getStableParentRowKey(st, sourceRow, rowIdx);
    const panelDiv = document.createElement('div');
    panelDiv.className = 'multi-panel';
    panelDiv.dataset.panel = p;
    panelDiv.dataset.rowIdx = rowIdx;
    panelDiv.dataset.rowKey = rowKey;
    let panelMode = mode;
    if (isMerge) {
      panelMode = p === 0 ? 'edit' : 'view';
    }
    const navHtml = buildMultiPanelNavigationHtml(p, pos, checkedIndices.length);
    let contentHtml = '';
    if (isMerge && p > 0) {
      contentHtml = generateMergePanelContent(st, row, rowIdx, mergeState, p);
    } else {
      contentHtml = generateRowFormattedContent(st, row, panelMode);
    }
    panelDiv.innerHTML = navHtml + '<div class="multi-panel-body">' + contentHtml + '</div>';
    panelsDiv.appendChild(panelDiv);
    initRelationFieldsInContainer(panelDiv, st, row, isMerge ? 'view' : 'edit', {
      rowIdx,
      parentRowKey: rowKey,
      onRelationEditorMounted: (entry) => {
        if (options.relationEditors && entry?.colName) {
          options.relationEditors.set(`${rowKey}::${entry.colName}`, entry);
        }
      },
    });
    if (isEdit && options.relationEditors) {
      panelDiv.querySelectorAll('.row-field-relation-container').forEach((relEl) => {
        const colIdx = Number.parseInt(relEl.dataset.col, 10);
        const colName = relEl.dataset.colName || (Number.isInteger(colIdx) ? st.columnNames?.[colIdx] : '');
        if (!colName) return;
        const mapKey = `${rowKey}::${colName}`;
        if (!options.relationEditors.has(mapKey) && (relEl._relationEditorEntry || relEl._relationInstance)) {
          const inst = relEl._relationEditorEntry?.instanceState || relEl._relationInstance;
          options.relationEditors.set(mapKey, relEl._relationEditorEntry || {
            parentRowKey: rowKey,
            rowIdx,
            colIdx,
            colName,
            container: relEl,
            instanceState: inst,
            getRelation: () => (inst && inst.relation ? inst.relation : undefined),
          });
        }
      });
    }
    initFileFieldsInContainer(panelDiv, st, row, isMerge ? 'view' : 'edit');
    if (isMerge && p === 0) {
      if (typeof initMergeEditorsInContainer === 'function') {
        initMergeEditorsInContainer(panelDiv, st, row);
      }
      markMergeEditors(panelDiv);
      recordMergeEditorSnapshots(panelDiv, st);
      injectMergeRadiosIntoEditPanel(panelDiv, st, rowIdx, mergeState);
    }
    if (isEdit) markMergeEditors(panelDiv);
    if (panelMode === 'view' && !(isMerge && p > 0) && typeof injectDatapotViewUi === 'function') {
      injectDatapotViewUi(panelDiv, st, row);
    }
  }
  requestAnimationFrame(() => alignMultiPanelFieldHeights(container));
  setupMultiPanelNavEvents(container, st, checkedIndices, panelPositions, numPanels, mode, options);
  if (isMerge) setupMergeRadioEvents(container, st, checkedIndices, panelPositions);
  setupMultiPanelSyncScroll(container);
}

/**
 * Synchronises vertical scroll position across all `.multi-panel-body` elements
 * within the container. When one panel body scrolls, all others are updated to
 * the same `scrollTop`. Uses a `syncing` guard flag to prevent recursive scroll events.
 * @param {HTMLElement} container - The multi-panel container element.
 */
export function setupMultiPanelSyncScroll(container) {
  const bodies = container.querySelectorAll('.multi-panel-body');
  if (bodies.length < 2) return;
  let syncing = false;
  bodies.forEach(body => {
    body.addEventListener('scroll', () => {
      if (syncing) return;
      syncing = true;
      const top = body.scrollTop;
      bodies.forEach(other => {
        if (other !== body) other.scrollTop = top;
      });
      syncing = false;
    });
  });
}

/**
 * Attaches change event listeners to `.merge-field-radio` inputs in merge dialogs.
 * When a radio button is selected (choosing a source value from a non-edit panel),
 * the corresponding input in the edit panel (panel 0) is updated with the source
 * row's value. Handles type-specific value assignment for booleans, numbers, selects,
 * and text inputs.
 * @param {HTMLElement} container - The merge dialog container.
 * @param {Object} st - Relation state object.
 * @param {number[]} checkedIndices - Selected row indices.
 * @param {number[]} panelPositions - Current panel positions.
 */
export function setupMergeRadioEvents(container, st, checkedIndices, panelPositions) {
  container.querySelectorAll('.merge-field-radio').forEach(radio => {
    radio.addEventListener('change', () => {
      const colIdx = Number.parseInt(radio.dataset.col, 10);
      const srcRowIdx = Number.parseInt(radio.dataset.rowIdx, 10);
      const mergeState = container._mergeState;
      if (!mergeState || !Number.isInteger(colIdx) || !Number.isInteger(srcRowIdx)) return;
      const editPanel = container.querySelector('.multi-panel[data-panel="0"]');
      const targetRowIdx = Number(editPanel?.dataset.rowIdx);
      const radioSelections = Number.isInteger(targetRowIdx)
        ? getMergeRadioSelections(mergeState, targetRowIdx)
        : (mergeState.radioSelections || (mergeState.radioSelections = {}));
      radioSelections[colIdx] = srcRowIdx;
      const value = st.relation.items[srcRowIdx]?.[colIdx];
      if (Number.isInteger(targetRowIdx)) {
        const candidate = getMergeCandidateRow(st, targetRowIdx, mergeState);
        if (candidate) candidate[colIdx] = cloneMergeValue(value);
        getMergeInputErrors(mergeState, targetRowIdx).delete(colIdx);
      } else if (mergeState.inputErrors) {
        mergeState.inputErrors.delete(colIdx);
      }
      if (editPanel) clearMergeFieldError(editPanel, colIdx);
      // Keep simple editors visually in sync with the original source row value.
      // Complex editors are read from the isolated candidate/source value at confirmation time.
      const input = resolveMergeEditor(editPanel, colIdx);
      if (!input) return;
      syncMergeEditorControl(editPanel, input, st.columnTypes[colIdx], value, colIdx);
    });
  });
}

/**
 * Wires up click/change events for multi-panel navigation buttons (first, prev, next, last)
 * and the numeric position input. In edit mode, uses `findNextAvailablePos` to skip
 * positions already occupied by other panels. Each navigation action updates the panel
 * position and re-renders all panel content.
 * @param {HTMLElement} container - The multi-panel container element.
 * @param {Object} st - Relation state object.
 * @param {number[]} checkedIndices - Selected row indices.
 * @param {number[]} panelPositions - Mutable array of current positions per panel.
 * @param {number} numPanels - Number of active panels.
 * @param {string} mode - 'view' or 'edit'.
 * @param {Object} options - Additional flags (isEdit, isMerge, etc.).
 */
export function setupMultiPanelNavEvents(container, st, checkedIndices, panelPositions, numPanels, mode, options) {
  const { isEdit = false, isMerge = false } = options;
  const beforeNavigate = () => {
    if (isMerge && typeof options.beforeNavigate === 'function') options.beforeNavigate();
    if (isEdit && typeof options.collectDrafts === 'function') options.collectDrafts();
  };
  container.querySelectorAll('.multi-panel-nav').forEach(nav => {
    const p = parseInt(nav.dataset.panel);
    nav.querySelector('.mp-first')?.addEventListener('click', () => {
      beforeNavigate();
      panelPositions[p] = 0;
      if (isEdit) panelPositions[p] = findNextAvailablePos(panelPositions, p, 0, checkedIndices.length, 1);
      renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, mode, options);
    });
    nav.querySelector('.mp-prev')?.addEventListener('click', () => {
      beforeNavigate();
      let newPos = panelPositions[p] - 1;
      if (isEdit) newPos = findNextAvailablePos(panelPositions, p, newPos, checkedIndices.length, -1);
      if (newPos >= 0) { panelPositions[p] = newPos; renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, mode, options); }
    });
    nav.querySelector('.mp-next')?.addEventListener('click', () => {
      beforeNavigate();
      let newPos = panelPositions[p] + 1;
      if (isEdit) newPos = findNextAvailablePos(panelPositions, p, newPos, checkedIndices.length, 1);
      if (newPos < checkedIndices.length) { panelPositions[p] = newPos; renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, mode, options); }
    });
    nav.querySelector('.mp-last')?.addEventListener('click', () => {
      beforeNavigate();
      panelPositions[p] = checkedIndices.length - 1;
      if (isEdit) panelPositions[p] = findNextAvailablePos(panelPositions, p, checkedIndices.length - 1, checkedIndices.length, -1);
      renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, mode, options);
    });
    nav.querySelector('.mp-input')?.addEventListener('change', (e) => {
      beforeNavigate();
      let val = parseInt(e.target.value) - 1;
      if (isNaN(val) || val < 0) val = 0;
      if (val >= checkedIndices.length) val = checkedIndices.length - 1;
      if (isEdit) val = findNextAvailablePos(panelPositions, p, val, checkedIndices.length, 1);
      panelPositions[p] = val;
      renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, mode, options);
    });
  });
}

/**
 * Finds the next unoccupied position for a panel, starting from `startPos` and
 * moving in the given direction. A position is "occupied" if another panel already
 * points to it. If no free position is found in the primary direction, reverses
 * direction to search backwards. Falls back to the panel's current position if
 * all positions are occupied.
 * @param {number[]} panelPositions - Array of current positions for all panels.
 * @param {number} currentPanel - Index of the panel being repositioned.
 * @param {number} startPos - Starting position to search from.
 * @param {number} total - Total number of checked records.
 * @param {number} direction - Search direction: 1 (forward) or -1 (backward).
 * @returns {number} The next available position index.
 */
export function findNextAvailablePos(panelPositions, currentPanel, startPos, total, direction) {
  let pos = startPos;
  while (pos >= 0 && pos < total) {
    const used = panelPositions.some((pp, idx) => idx !== currentPanel && pp === pos);
    if (!used) return pos;
    pos += direction;
  }
  pos = startPos - direction;
  while (pos >= 0 && pos < total) {
    const used = panelPositions.some((pp, idx) => idx !== currentPanel && pp === pos);
    if (!used) return pos;
    pos -= direction;
  }
  return panelPositions[currentPanel];
}

/**
 * Computes the initial position mapping for multi-panel dialogs. Each panel starts
 * at a sequential index (0, 1, 2, …), clamped to the last available checked record
 * if there are fewer checked records than panels.
 * @param {number} numPanels - Number of panels requested.
 * @param {number} totalChecked - Total number of checked records.
 * @returns {number[]} Array of initial position indices, one per panel.
 */
function getInitialPanelPositions(numPanels, totalChecked) {
  const positions = [];
  for (let i = 0; i < numPanels; i++) {
    positions.push(Math.min(i, totalChecked - 1));
  }
  return positions;
}

function isProtectedBatchColumn(st, colIdx, { allowRelation = false } = {}) {
  const att = deps.getAtt ? deps.getAtt(st, colIdx) : null;
  const isBlockedRelation = !allowRelation && st.columnTypes[colIdx] === 'relation';
  return st.columnTypes[colIdx] === 'id' || isBlockedRelation ||
    st.columnTypes[colIdx] === 'lookup' || st.columnTypes[colIdx] === 'derived' ||
    isAuditAtt(att) || !!(att && (att.readonly || att.derived || att.formula || att.expression ||
      (Array.isArray(att.attribute_kind) && att.attribute_kind.includes('derived'))));
}

function getStableParentRowKey(st, row, rowIdx) {
  const idColIdx = Array.isArray(st?.columnTypes) ? st.columnTypes.indexOf('id') : -1;
  if (idColIdx >= 0 && row && row[idColIdx] !== null && row[idColIdx] !== undefined && row[idColIdx] !== '') {
    return `id:${String(row[idColIdx])}`;
  }
  if (typeof deps.getRowId === 'function' && row) {
    const rid = deps.getRowId(st, row);
    if (rid !== null && rid !== undefined && rid !== '') return `id:${String(rid)}`;
  }
  return `idx:${rowIdx}`;
}

function cleanupMultiPanelNestedInstances(rootContainer) {
  if (!rootContainer) return;
  if (typeof deps.cleanupNestedRelationInstances === 'function') {
    deps.cleanupNestedRelationInstances(rootContainer);
    return;
  }
  const uids = new Set();
  if (rootContainer.dataset?.relationUid) uids.add(rootContainer.dataset.relationUid);
  if (rootContainer._relationInstance?.uid) uids.add(rootContainer._relationInstance.uid);
  rootContainer.querySelectorAll?.('[data-relation-uid], .relation-instance, .row-field-relation-container').forEach((node) => {
    if (node.dataset?.relationUid) uids.add(node.dataset.relationUid);
    if (node._relationInstance?.uid) uids.add(node._relationInstance.uid);
    if (node._relationEditorEntry?.instanceState?.uid) uids.add(node._relationEditorEntry.instanceState.uid);
    delete node._relationInstance;
    delete node._relationEditorEntry;
  });
  relationInstances.forEach((inst, uid) => {
    if (inst?.container && (inst.container === rootContainer || rootContainer.contains?.(inst.container))) {
      uids.add(uid);
    }
  });
  uids.forEach((uid) => {
    relationInstances.delete(uid);
    unregisterRelation(uid);
  });
}

function flushMultiEditEditors(container, relationEditors) {
  if (!container) return new Map();
  if (typeof deps.flushActiveEditors === 'function') {
    return deps.flushActiveEditors(container, relationEditors);
  }
  const parseErrorsByEditor = new Map();
  const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
  if (activeEl && activeEl !== document.body && container.contains?.(activeEl)) {
    const isNavControl = Boolean(
      activeEl.matches?.('.mp-input, .mp-panel-count') ||
      activeEl.closest?.('.multi-panel-nav')
    );
    if (!isNavControl && activeEl.matches?.('input, textarea, select')) {
      try { activeEl.dispatchEvent(new Event('change', { bubbles: true })); } catch (_) {}
      try { if (typeof activeEl.blur === 'function') activeEl.blur(); } catch (_) {}
    }
  }
  if (relationEditors && typeof relationEditors.forEach === 'function') {
    relationEditors.forEach((entry, mapKey) => {
      const inst = entry?.instanceState || entry?.container?._relationInstance;
      const host = entry?.container || inst?.container;
      if (!inst || !inst.relation || !Array.isArray(inst.relation.items) || !host) return;
      const errs = [];
      host.querySelectorAll('.relation-input, .relation-textarea, .relation-select').forEach((input) => {
        const rIdx = Number.parseInt(input.dataset.row, 10);
        const cIdx = Number.parseInt(input.dataset.col, 10);
        if (!Number.isInteger(rIdx) || !Number.isInteger(cIdx) || !inst.relation.items[rIdx]) return;
        const type = inst.columnTypes?.[cIdx] || 'string';
        if (type === 'boolean') {
          inst.relation.items[rIdx][cIdx] = input.indeterminate ? null : !!input.checked;
        } else if (type === 'int') {
          const raw = String(input.value ?? '').trim();
          if (raw === '') inst.relation.items[rIdx][cIdx] = null;
          else {
            const num = Number(raw);
            if (!Number.isInteger(num)) errs.push({ subRowIdx: rIdx, subColIdx: cIdx, message: tMergeNumberError() });
            else inst.relation.items[rIdx][cIdx] = num;
          }
        } else if (type === 'float' || type === 'range') {
          const raw = String(input.value ?? '').trim();
          if (raw === '') inst.relation.items[rIdx][cIdx] = null;
          else {
            const num = Number(raw);
            if (!Number.isFinite(num)) errs.push({ subRowIdx: rIdx, subColIdx: cIdx, message: tMergeNumberError() });
            else inst.relation.items[rIdx][cIdx] = num;
          }
        } else if (type === 'number') {
          const raw = String(input.value ?? '').trim();
          if (raw === '') inst.relation.items[rIdx][cIdx] = null;
          else {
            const parse = deps.parseNumberInput;
            const val = parse ? parse(raw, deps.getNumberConfig?.(inst.columnAtts?.[cIdx]) || {}) : Number(raw);
            if (val && typeof val === 'object') {
              if (val.value === null) errs.push({ subRowIdx: rIdx, subColIdx: cIdx, message: val.errorMessage || tMergeNumberError() });
              else inst.relation.items[rIdx][cIdx] = val;
            } else if (!Number.isFinite(val)) {
              errs.push({ subRowIdx: rIdx, subColIdx: cIdx, message: tMergeNumberError() });
            } else {
              inst.relation.items[rIdx][cIdx] = { input: raw, value: val, error: null };
            }
          }
        } else if (type === 'datetime') {
          inst.relation.items[rIdx][cIdx] = String(input.value ?? '').replace('T', ' ');
        } else if (type === 'select' || type === 'radio') {
          inst.relation.items[rIdx][cIdx] = input.value || null;
        } else {
          inst.relation.items[rIdx][cIdx] = input.value;
        }
      });
      if (errs.length > 0) parseErrorsByEditor.set(mapKey, errs);
    });
  }
  return parseErrorsByEditor;
}

function resolveBatchSubColumns(columns) {
  if (typeof deps.resolveAttColumns === 'function') return deps.resolveAttColumns(columns || {});
  const names = Object.keys(columns || {});
  const types = names.map((name) => {
    const col = columns[name];
    if (typeof col === 'string') return col;
    if (col && Array.isArray(col.attribute_kind)) return col.attribute_kind[0] || 'string';
    return (col && (col.attribute_kind || col.type)) || 'string';
  });
  const atts = names.map((name) => (typeof columns[name] === 'object' ? columns[name] : null));
  return { names, types, atts };
}

function validateBatchSubRelation(subRel, parseErrors = []) {
  if (typeof deps.validateSubRelationData === 'function') {
    return deps.validateSubRelationData(subRel, { parseErrors });
  }
  const results = [];
  const seen = new Set();
  parseErrors.forEach((err) => {
    const k = `${err.subRowIdx}:${err.subColIdx}:${err.message}`;
    seen.add(k);
    results.push({ subRowIdx: err.subRowIdx, subColIdx: err.subColIdx, message: err.message });
  });
  if (!subRel || !subRel.columns || !Array.isArray(subRel.items)) return results;
  const resolved = resolveBatchSubColumns(subRel.columns);
  const subState = {
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    options: subRel.options || {},
    rel_options: subRel.rel_options || {},
    relation: subRel,
  };
  for (let rIdx = 0; rIdx < subRel.items.length; rIdx++) {
    const vr = evaluateRow(subState, subRel.items[rIdx], {
      excludeRowIdx: rIdx,
      getAtt: (s, c) => s.columnAtts?.[c] || null,
      getLabel: (s, c) => s.columnNames?.[c] || String(c),
    });
    vr.errors.forEach((error) => {
      const subColIdx = Number.isInteger(error.colIdx) ? error.colIdx : -1;
      const k = `${rIdx}:${subColIdx}:${error.message}`;
      if (!seen.has(k)) {
        seen.add(k);
        results.push({ subRowIdx: rIdx, subColIdx, message: error.message });
      }
    });
  }
  return results;
}

function isRelationObjectLike(v) {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v) && v.columns && Array.isArray(v.items));
}

function multiEditValuesEqual(a, b, seen = new WeakMap()) {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (a instanceof Date || b instanceof Date) return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const paired = seen.get(a);
  if (paired === b) return true;
  if (paired) return false;
  seen.set(a, b);
  if (isRelationObjectLike(a) && isRelationObjectLike(b)) {
    return multiEditValuesEqual(a.name ?? null, b.name ?? null, seen) &&
      multiEditValuesEqual(a.columns, b.columns, seen) &&
      multiEditValuesEqual(a.items, b.items, seen) &&
      multiEditValuesEqual(a.options || {}, b.options || {}, seen);
  }
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  return aKeys.length === bKeys.length &&
    aKeys.every((key) => Object.prototype.hasOwnProperty.call(b, key) && multiEditValuesEqual(a[key], b[key], seen));
}

function openUnsavedChangesPrompt({ onSave, onDiscard, onContinue }) {
  if (typeof deps.showUnsavedChangesDialog === 'function') {
    return deps.showUnsavedChangesDialog({ onSave, onDiscard, onContinue });
  }
  const { t } = deps;
  const tt = (k) => (typeof t === 'function' ? t(k) : k);
  document.querySelectorAll('[data-testid="unsaved-changes-overlay"]').forEach((el) => el.remove());
  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay';
  overlay.setAttribute('data-testid', 'unsaved-changes-overlay');
  const dialog = document.createElement('div');
  dialog.className = 'confirm-dialog';
  const msg = document.createElement('p');
  msg.className = 'confirm-dialog-message';
  msg.textContent = tt('relation.dialog.unsaved_changes_msg');
  dialog.appendChild(msg);
  const btnRow = document.createElement('div');
  btnRow.className = 'confirm-dialog-buttons';
  btnRow.style.flexWrap = 'wrap';
  const dismiss = () => {
    document.removeEventListener('keydown', onKeyDown);
    overlay.remove();
  };
  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      dismiss();
      if (onContinue) onContinue();
    }
  };
  const mkBtn = (cls, label, testid, handler) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = label;
    b.setAttribute('data-testid', testid);
    b.addEventListener('click', () => { dismiss(); if (handler) handler(); });
    return b;
  };
  btnRow.append(
    mkBtn('btn btn-outline', tt('relation.dialog.unsaved_continue'), 'button-unsaved-continue', onContinue),
    mkBtn('btn btn-danger', tt('relation.dialog.unsaved_discard'), 'button-unsaved-discard', onDiscard),
    mkBtn('btn btn-primary', tt('relation.dialog.unsaved_save'), 'button-unsaved-save', onSave),
  );
  dialog.appendChild(btnRow);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
  document.addEventListener('keydown', onKeyDown);
  return overlay;
}

function collectMultiEditDrafts(container, st, draftsByKey, inputErrors, relationEditors, subInputErrors) {
  if (!container) return;
  const flushedSubErrors = flushMultiEditEditors(container, relationEditors);

  // Sync sub-relation parse errors for currently mounted editors
  if (relationEditors && subInputErrors) {
    relationEditors.forEach((_, mapKey) => {
      if (flushedSubErrors.has(mapKey)) subInputErrors.set(mapKey, flushedSubErrors.get(mapKey));
      else subInputErrors.delete(mapKey);
    });
  }

  container.querySelectorAll('.multi-panel').forEach((panel) => {
    const rowIdx = Number(panel.dataset.rowIdx);
    const rowKey = panel.dataset.rowKey || getStableParentRowKey(st, st.relation.items[rowIdx], rowIdx);
    const draftEntry = draftsByKey.get(rowKey);
    const row = draftEntry?.draftRow;
    if (!row) return;
    st.columnNames.forEach((colName, colIdx) => {
      if (isProtectedBatchColumn(st, colIdx, { allowRelation: true })) return;
      const type = st.columnTypes[colIdx];
      if (type === 'relation') {
        const mapKey = `${rowKey}::${colName}`;
        const editor = relationEditors?.get(mapKey);
        if (editor && typeof editor.getRelation === 'function') {
          const relVal = editor.getRelation();
          if (relVal !== undefined) {
            row[colIdx] = cloneMergeValue(relVal);
          }
        }
        return;
      }
      const result = readMultiOperationFieldValue(panel, st, row, colIdx);
      const key = `${rowKey}:${colIdx}`;
      if (result?.error) {
        inputErrors.set(key, { rowIdx: draftEntry.initialRowIdx, rowKey, colIdx, message: result.error });
        const editor = panel.querySelector(`[data-merge-editor="true"][data-col="${colIdx}"]`);
        const control = editor?.matches('input,select,textarea')
          ? editor
          : editor?.querySelector('input:not([type="radio"]),select,textarea');
        if (control && 'value' in control) row[colIdx] = control.value;
      }
      else if (result && result.value !== undefined) {
        row[colIdx] = cloneMergeValue(result.value);
        inputErrors.delete(key);
      }
    });
  });
}

function readMultiOperationFieldValue(container, st, row, colIdx) {
  const type = st.columnTypes[colIdx];
  const editor = container.querySelector(`[data-merge-editor="true"][data-col="${colIdx}"]`);
  if (['date', 'datetime', 'time'].includes(type) &&
      !container.querySelector(`.calendar-date-editor[data-col="${colIdx}"]`)) {
    const control = editor?.matches('input,select,textarea')
      ? editor
      : editor?.querySelector('input,select,textarea');
    if (control) return { value: control.value || null };
  }
  return deps.readMergeFieldValue
    ? deps.readMergeFieldValue(container, st, row, colIdx)
    : readBatchFieldValue(container, st, row, colIdx);
}

function readBatchFieldValue(container, st, row, colIdx) {
  const type = st.columnTypes[colIdx];
  const input = container.querySelector(`[data-merge-editor="true"][data-col="${colIdx}"]`);
  if (!input) return { value: row[colIdx] };
  const control = input.matches('input,select,textarea')
    ? input
    : input.querySelector('input:not([type="radio"]),select,textarea');
  if (!control) return { value: row[colIdx] };
  if (type === 'boolean') return { value: !!control.checked };
  if (type === 'number') {
    const raw = control.value;
    if (!raw.trim()) return { value: null };
    const parse = deps.parseNumberInput;
    const value = parse ? parse(raw, deps.getNumberConfig?.(deps.getAtt?.(st, colIdx)) || {}) : Number(raw);
    if (value && typeof value === 'object') return value.value === null ? { error: value.errorMessage || tMergeNumberError() } : { value };
    return Number.isFinite(value) ? { value } : { error: tMergeNumberError() };
  }
  if (type === 'int' || type === 'float' || type === 'range') {
    if (control.value === '') return { value: null };
    const value = Number(control.value);
    return Number.isFinite(value) && (type !== 'int' || Number.isInteger(value))
      ? { value }
      : { error: tMergeNumberError() };
  }
  if (type === 'radio') return { value: container.querySelector(`[data-col="${colIdx}"] input[type="radio"]:checked`)?.value ?? null };
  return { value: control.value };
}

function validateBatchCandidates(st, rowIndices, candidateRows, inputErrors = new Map(), options = {}) {
  const { allowRelation = false, subInputErrors = new Map(), rowKeyByIdx = null } = options;
  const errors = new Map();
  const subErrors = [];
  const stagedItems = st.relation.items.map((row, index) =>
    candidateRows.has(index) ? cloneMergeValue(candidateRows.get(index)) : cloneMergeValue(row));
  const candidateState = {
    ...st,
    relation: { ...st.relation, items: stagedItems },
    _derivedCache: new Map(),
  };

  for (const [key, entry] of inputErrors) {
    if (entry && typeof entry === 'object') {
      const { rowIdx, colIdx, message } = entry;
      if (!errors.has(rowIdx)) errors.set(rowIdx, new Map());
      errors.get(rowIdx).set(colIdx, [message]);
    } else {
      const [rowIdx, colIdx] = String(key).split(':').map(Number);
      if (!errors.has(rowIdx)) errors.set(rowIdx, new Map());
      errors.get(rowIdx).set(colIdx, [entry]);
    }
  }

  for (const rowIdx of rowIndices) {
    const candidate = stagedItems[rowIdx];
    const validationCandidate = cloneMergeValue(candidate);
    const rowKey = rowKeyByIdx?.get(rowIdx) || getStableParentRowKey(st, candidate, rowIdx);
    if (typeof deps.resolveDerivedCell === 'function') {
      st.columnNames.forEach((_, colIdx) => {
        const att = deps.getAtt ? deps.getAtt(st, colIdx) : null;
        if (st.columnTypes[colIdx] === 'derived' || st.columnTypes[colIdx] === 'lookup' ||
            (att && (att.derived || att.formula || att.expression ||
              (Array.isArray(att.attribute_kind) && att.attribute_kind.includes('derived'))))) {
          const computed = deps.resolveDerivedCell(candidateState, rowIdx, colIdx);
          if (computed && !computed.error && computed.value !== undefined) {
            validationCandidate[colIdx] = cloneMergeValue(computed.value);
          }
        }
      });
    }
    const validation = evaluateRow(candidateState, validationCandidate, {
      excludeRowIdx: rowIdx,
      getAtt: (state, colIdx) => deps.getAtt ? deps.getAtt(state, colIdx) : null,
      getLabel: (state, colIdx) =>
        (deps.getAttDisplayName ? deps.getAttDisplayName(state, colIdx) : null) || st.columnNames[colIdx],
    });
    validation.corrections.forEach((correction) => {
      if (Number.isInteger(correction.colIdx) && !isProtectedBatchColumn(st, correction.colIdx, { allowRelation })) {
        candidate[correction.colIdx] = cloneMergeValue(validationCandidate[correction.colIdx]);
      }
    });
    validation.errors.forEach((error) => {
      if (!errors.has(rowIdx)) errors.set(rowIdx, new Map());
      const colIdx = Number.isInteger(error.colIdx) ? error.colIdx : -1;
      const current = errors.get(rowIdx).get(colIdx) || [];
      errors.get(rowIdx).set(colIdx, [...current, error.message]);
    });

    if (allowRelation) {
      st.columnNames.forEach((colName, colIdx) => {
        if (st.columnTypes[colIdx] !== 'relation') return;
        const mapKey = `${rowKey}::${colName}`;
        const parseErrs = subInputErrors.get(mapKey) || [];
        const relErrs = validateBatchSubRelation(candidate[colIdx], parseErrs);
        relErrs.forEach((err) => {
          subErrors.push({ rowIdx, rowKey, colIdx, colName, ...err });
          if (!errors.has(rowIdx)) errors.set(rowIdx, new Map());
          const current = errors.get(rowIdx).get(colIdx) || [];
          errors.get(rowIdx).set(colIdx, [...current, err.message]);
        });
      });
    }
  }
  return { errors, subErrors, stagedItems };
}

function renderBatchValidationErrors(container, rowIdx, errorsByRow, subErrors = []) {
  container.querySelectorAll('.batch-field-validation').forEach((element) => element.remove());
  container.querySelectorAll('.batch-field-invalid').forEach((field) => field.classList.remove('batch-field-invalid'));
  container.querySelectorAll('.sub-cell-invalid').forEach((cell) => cell.classList.remove('sub-cell-invalid'));
  const errors = errorsByRow.get(rowIdx);
  if (errors) {
    errors.forEach((messages, colIdx) => {
      const field = colIdx >= 0
        ? container.querySelector(`[data-field-col="${colIdx}"], .ge-field[data-col="${colIdx}"]`)
        : container.querySelector('.multi-panel-body');
      if (!field) return;
      const block = document.createElement('div');
      block.className = 'row-field-validation batch-field-validation';
      messages.filter(Boolean).forEach((message) => {
        const item = document.createElement('div');
        item.className = 'row-field-validation-item row-field-validation-item-error';
        item.textContent = message;
        block.appendChild(item);
      });
      field.classList.add('batch-field-invalid');
      field.appendChild(block);
    });
  }
  subErrors.filter((e) => e.rowIdx === rowIdx).forEach((err) => {
    const relHost = container.querySelector(`.row-field-relation-container[data-col="${err.colIdx}"]`);
    const badInput = relHost?.querySelector(`[data-row="${err.subRowIdx}"][data-col="${err.subColIdx}"]`);
    if (badInput) {
      badInput.classList.add('sub-cell-invalid', 'batch-field-invalid');
    }
  });
}

function focusFirstBatchInvalidCell(wrapper, errorsByRow, subErrors = []) {
  if (!wrapper) return false;
  if (subErrors.length > 0) {
    for (const err of subErrors) {
      const panel = wrapper.querySelector(`.multi-panel[data-row-idx="${err.rowIdx}"]`);
      if (!panel) continue;
      const relHost = panel.querySelector(`.row-field-relation-container[data-col="${err.colIdx}"]`);
      const badInput = relHost?.querySelector(`[data-row="${err.subRowIdx}"][data-col="${err.subColIdx}"]`);
      if (badInput) {
        try { if (typeof badInput.scrollIntoView === 'function') badInput.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
        try { if (typeof badInput.focus === 'function') badInput.focus(); } catch (_) {}
        return true;
      }
    }
  }
  for (const [rowIdx, byCol] of errorsByRow) {
    const panel = wrapper.querySelector(`.multi-panel[data-row-idx="${rowIdx}"]`);
    if (!panel) continue;
    for (const colIdx of byCol.keys()) {
      const field = colIdx >= 0 ? panel.querySelector(`[data-field-col="${colIdx}"]`) : panel;
      const focusable = field?.querySelector('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])');
      if (focusable) {
        try { if (typeof focusable.scrollIntoView === 'function') focusable.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
        try { if (typeof focusable.focus === 'function') focusable.focus(); } catch (_) {}
        return true;
      }
    }
  }
  return false;
}

function getBatchValidationMessages(errors) {
  return [...errors.values()].flatMap((byColumn) => [...byColumn.values()].flat()).filter(Boolean);
}

function buildBatchSelectionSummary(st, rowIndices) {
  const codes = rowIndices.map((rowIdx) => {
    const id = deps.getRowId ? deps.getRowId(st, st.relation.items[rowIdx]) : null;
    return id === null || id === undefined ? `#${rowIdx + 1}` : String(id);
  });
  const escape = deps.escapeHtml || ((value) => String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]));
  const translate = deps.tf || ((key, vars = {}) =>
    Object.entries(vars).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), key));
  return `<div class="batch-selection-summary">${translate('relation.multiops.batch_scope', {
    count: rowIndices.length,
    codes: escape(codes.join(', ')),
  })}</div>`;
}

/**
 * Opens the Multi View dialog, showing side-by-side read-only panels for checked records.
 * Users can navigate each panel independently through the checked records and adjust the
 * number of panels (1–4). Uses `showContentBasedOnMode` for dialog rendering and
 * `renderMultiPanelContent` for panel content. Panel count changes reset positions.
 * @param {Object} st - Relation state object.
 */
function showMultiViewDialog(st) {
  const { t, tf, getSelectedRows, showToast, showContentBasedOnMode } = deps;
  const checkedIndices = Array.from(getSelectedRows(st));
  if (checkedIndices.length < 2) { showToast(t('relation.toast.select_2_records'), 'warning'); return; }
  let numPanels = Math.min(2, checkedIndices.length);
  let panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);

  const footerHtml = `
    <select class="mp-panel-count">
      <option value="1">${tf('relation.multiops.panel_count', {count: 1})}</option>
      <option value="2" selected>${tf('relation.multiops.panel_count', {count: 2})}</option>
      <option value="3" ${checkedIndices.length < 3 ? 'disabled' : ''}>${tf('relation.multiops.panel_count', {count: 3})}</option>
      <option value="4" ${checkedIndices.length < 4 ? 'disabled' : ''}>${tf('relation.multiops.panel_count', {count: 4})}</option>
    </select>
  `;

  let bodyRef = null;
  const closeHandler = showContentBasedOnMode(st, (container) => {
    bodyRef = container;
    container.innerHTML = buildBatchSelectionSummary(st, checkedIndices) + '<div class="multi-panels-grid"></div>';
    renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, 'view');
  }, `👁 ${tf('relation.multiops.multi_view', {count: checkedIndices.length})}`, footerHtml, { skipFocus: true });

  setTimeout(() => {
    const wrapper = bodyRef?.closest('.detail-panel-content, .nested-relation-dialog');
    const panelCountSel = wrapper?.querySelector('.mp-panel-count');
    if (panelCountSel) {
      panelCountSel.addEventListener('change', (e) => {
        numPanels = parseInt(e.target.value);
        panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);
        if (bodyRef) renderMultiPanelContent(bodyRef, st, checkedIndices, panelPositions, numPanels, 'view');
      });
    }
  }, 0);
}

/**
 * Opens the Multi Edit dialog, showing side-by-side editable panels for checked records.
 * Each panel displays its record in edit mode with input fields. The "Save" button
 * collects values from all visible panels, writes them back to `st.relation.items`,
 * re-renders the table, and outputs updated state. Handles type-specific value parsing
 * (boolean, int, float, range). Panel navigation avoids duplicate positions via
 * `findNextAvailablePos`.
 * @param {Object} st - Relation state object.
 */
export function showMultiEditDialog(st) {
  const { t, tf, getSelectedRows, showToast, showContentBasedOnMode, renderTable, outputRelationState } = deps;
  const checkedIndices = Array.from(getSelectedRows(st));
  if (checkedIndices.length < 2) { showToast(t('relation.toast.select_2_records'), 'warning'); return; }
  const idColIdx = Array.isArray(st.columnTypes) ? st.columnTypes.indexOf('id') : -1;
  const draftsByKey = new Map();
  const rowKeyByIdx = new Map();
  checkedIndices.forEach((idx) => {
    const src = st.relation.items[idx];
    const rowKey = getStableParentRowKey(st, src, idx);
    const rowId = idColIdx >= 0 && src ? src[idColIdx] : (typeof deps.getRowId === 'function' ? deps.getRowId(st, src) : null);
    rowKeyByIdx.set(idx, rowKey);
    draftsByKey.set(rowKey, {
      rowKey,
      initialRowIdx: idx,
      rowId,
      draftRow: cloneMergeValue(src),
      baselineSnapshot: cloneMergeValue(src),
    });
  });
  const inputErrors = new Map();
  const subInputErrors = new Map();
  const relationEditors = new Map();
  let numPanels = Math.min(2, checkedIndices.length);
  let panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);
  let bodyRef = null;

  const editOptions = {
    isEdit: true,
    relationEditors,
    getRowKey: (rowIdx) => rowKeyByIdx.get(rowIdx) || getStableParentRowKey(st, st.relation.items[rowIdx], rowIdx),
    getEditRow: (rowIdx) => draftsByKey.get(rowKeyByIdx.get(rowIdx))?.draftRow,
    collectDrafts: () => collectMultiEditDrafts(bodyRef, st, draftsByKey, inputErrors, relationEditors, subInputErrors),
  };

  const hasUnsavedChanges = () => {
    editOptions.collectDrafts();
    if (inputErrors.size > 0 || subInputErrors.size > 0) return true;
    for (const entry of draftsByKey.values()) {
      if (!multiEditValuesEqual(entry.baselineSnapshot, entry.draftRow)) return true;
    }
    return false;
  };

  const resolveCurrentRowIdx = (entry) => {
    if (idColIdx >= 0 && entry.rowId !== null && entry.rowId !== undefined) {
      const found = st.relation.items.findIndex((r) => r && r[idColIdx] === entry.rowId);
      if (found >= 0) return found;
    }
    return entry.initialRowIdx;
  };

  const performSave = (forceCloseFn) => {
    const wrapper = bodyRef?.closest('.detail-panel-content, .nested-relation-dialog');
    editOptions.collectDrafts();
    const draftsByIdx = new Map();
    draftsByKey.forEach((entry) => {
      draftsByIdx.set(entry.initialRowIdx, entry.draftRow);
    });
    const validation = validateBatchCandidates(st, checkedIndices, draftsByIdx, inputErrors, {
      allowRelation: true,
      subInputErrors,
      rowKeyByIdx,
    });
    if (wrapper) {
      wrapper.querySelectorAll('.multi-panel').forEach((panel) => {
        renderBatchValidationErrors(panel, Number(panel.dataset.rowIdx), validation.errors, validation.subErrors);
      });
    }
    if (validation.errors.size > 0) {
      if (wrapper && !focusFirstBatchInvalidCell(wrapper, validation.errors, validation.subErrors)) {
        const firstErrRowIdx = validation.subErrors[0]?.rowIdx ?? [...validation.errors.keys()][0];
        const pos = checkedIndices.indexOf(firstErrRowIdx);
        if (pos >= 0 && bodyRef) {
          panelPositions[0] = pos;
          renderMultiPanelContent(bodyRef, st, checkedIndices, panelPositions, numPanels, 'edit', editOptions);
          wrapper.querySelectorAll('.multi-panel').forEach((panel) => {
            renderBatchValidationErrors(panel, Number(panel.dataset.rowIdx), validation.errors, validation.subErrors);
          });
          focusFirstBatchInvalidCell(wrapper, validation.errors, validation.subErrors);
        }
      }
      showToast(getBatchValidationMessages(validation.errors).join('\n') || t('relation.toast.merge_validation_failed'), 'error');
      return false;
    }

    // Atomic commit after full validation passes
    checkedIndices.forEach((initialIdx) => {
      const rowKey = rowKeyByIdx.get(initialIdx);
      const entry = draftsByKey.get(rowKey);
      const targetIdx = entry ? resolveCurrentRowIdx(entry) : initialIdx;
      const original = st.relation.items[targetIdx];
      const candidate = validation.stagedItems[initialIdx];
      if (!original || !candidate) return;
      candidate.forEach((value, colIdx) => {
        if (isProtectedBatchColumn(st, colIdx, { allowRelation: true })) return;
        original[colIdx] = cloneMergeValue(value);
      });
    });

    if (typeof deps.clearDerivedCache === 'function') deps.clearDerivedCache(st);
    if (st._ssParserCache) st._ssParserCache = null;
    renderTable(st);
    if (typeof deps.updateJsonOutput === 'function') {
      deps.updateJsonOutput(st);
    } else if (typeof outputRelationState === 'function') {
      outputRelationState(st);
    }
    cleanupMultiPanelNestedInstances(bodyRef);
    relationEditors.clear();
    if (typeof forceCloseFn === 'function') forceCloseFn();
    else if (typeof closeHandler === 'function') closeHandler(true);
    showToast(tf('relation.toast.records_saved', {count: checkedIndices.length}), 'success');
    return true;
  };

  const footerHtml = `
    <select class="mp-panel-count">
      <option value="1">${tf('relation.multiops.panel_count', {count: 1})}</option>
      <option value="2" selected>${tf('relation.multiops.panel_count', {count: 2})}</option>
      <option value="3" ${checkedIndices.length < 3 ? 'disabled' : ''}>${tf('relation.multiops.panel_count', {count: 3})}</option>
      <option value="4" ${checkedIndices.length < 4 ? 'disabled' : ''}>${tf('relation.multiops.panel_count', {count: 4})}</option>
    </select>
      <button class="btn btn-primary mp-save-all">${t('relation.multiops.save_all')}</button>
  `;

  const closeHandler = showContentBasedOnMode(st, (container) => {
    bodyRef = container;
    container.innerHTML = buildBatchSelectionSummary(st, checkedIndices) + '<div class="multi-panels-grid"></div>';
    renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, 'edit', editOptions);
  }, `✏️ ${tf('relation.multiops.multi_edit', {count: checkedIndices.length})}`, footerHtml, {
    onBeforeClose: (forceClose) => {
      if (!hasUnsavedChanges()) {
        cleanupMultiPanelNestedInstances(bodyRef);
        relationEditors.clear();
        forceClose();
        return false;
      }
      openUnsavedChangesPrompt({
        onSave: () => {
          performSave(forceClose);
        },
        onDiscard: () => {
          cleanupMultiPanelNestedInstances(bodyRef);
          relationEditors.clear();
          forceClose();
        },
        onContinue: () => {},
      });
      return false;
    },
  });

  setTimeout(() => {
    const wrapper = bodyRef?.closest('.detail-panel-content, .nested-relation-dialog');
    if (!wrapper) return;
    wrapper.querySelector('.mp-panel-count')?.addEventListener('change', (e) => {
      numPanels = parseInt(e.target.value);
      editOptions.collectDrafts();
      panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);
      if (bodyRef) renderMultiPanelContent(bodyRef, st, checkedIndices, panelPositions, numPanels, 'edit', editOptions);
    });
    wrapper.querySelector('.mp-save-all')?.addEventListener('click', () => {
      performSave(closeHandler);
    });
  }, 0);
}

/**
 * Opens the Group Edit dialog for batch-updating specific fields across all checked records.
 * Displays all columns with a checkbox, a histogram of current values across checked rows,
 * and an editable input (hidden until the checkbox is ticked). On save, only checked fields
 * are written to all checked records simultaneously. Supports multi-value editors (e.g.,
 * accordion selects) and standard input types. Shows a toast with the count of updated
 * fields and records.
 * @param {Object} st - Relation state object.
 */
export function showGroupEditDialog(st) {
  const { t, tf, getSelectedRows, getAtt, showToast, showContentBasedOnMode, renderTable, outputRelationState, escapeHtml, createEditInputHtml, initAccordionSelectsInContainer, initColorEditorsInContainer, initRelationFieldsInContainer, isMultiBehavior } = deps;
  const checkedIndices = Array.from(getSelectedRows(st));
  if (checkedIndices.length === 0) return;
  const drafts = new Map(checkedIndices.map((idx) => [idx, cloneMergeValue(st.relation.items[idx])]));
  const editorRow = cloneMergeValue(st.relation.items[checkedIndices[0]]);

  const footerHtml = `
    <button class="btn btn-primary ge-save-all">${t('relation.multiops.apply_same_value')}</button>
    <span class="info-badge ge-info-badge" title="${t('relation.common.info')}">ℹ</span>
    <div class="info-popup ge-info-popup hidden">
      <p><strong>${t('relation.multiops.group_edit_title')}</strong></p>
      <p>${t('relation.multiops.group_edit_desc')}</p>
      <p>${t('relation.multiops.group_edit_instructions')}</p>
    </div>
  `;

  let bodyRef = null;
  const closeHandler = showContentBasedOnMode(st, (container) => {
    bodyRef = container;
    const labelTopDown = st.rel_options.label_field_top_down !== false;
    const layoutClass = labelTopDown ? 'row-layout-top-down' : 'row-layout-horizontal';
    let html = buildBatchSelectionSummary(st, checkedIndices) + `<div class="group-edit-content ${layoutClass}">`;
    st.columnNames.forEach((name, colIdx) => {
      const type = st.columnTypes[colIdx];
      const isEditable = !isProtectedBatchColumn(st, colIdx);
      const histogram = buildFieldHistogram(st, checkedIndices, colIdx);
      html += `<div class="ge-field" data-col="${colIdx}">`;
      html += `<div class="ge-field-header">`;
      if (isEditable) {
        html += `<label>${escapeHtml(name)} <select class="ge-field-mode" data-col="${colIdx}">
          <option value="keep">${t('relation.multiops.field_keep')}</option>
          <option value="clear">${t('relation.multiops.field_clear')}</option>
          <option value="set">${t('relation.multiops.field_set')}</option>
        </select></label>`;
      } else {
        html += `<label class="row-field-label">${escapeHtml(name)}</label>`;
      }
      html += `</div>`;
      html += `<div class="ge-field-edit hidden" data-col="${colIdx}">`;
      if (isEditable) {
        html += createEditInputHtml(type, editorRow[colIdx], colIdx, st);
      }
      html += `</div>`;
      html += `<div class="ge-field-histogram" data-col="${colIdx}">${histogram}</div>`;
      html += `</div>`;
    });
    html += '</div>';
    container.innerHTML = html;
    initAccordionSelectsInContainer(container, st);
    initColorEditorsInContainer(container);
    if (initRelationFieldsInContainer) initRelationFieldsInContainer(container, st, editorRow, 'edit');
    container.querySelectorAll('.ge-field-edit[data-col], .ge-field-edit [data-col]').forEach((node) => {
      node.dataset.mergeEditor = 'true';
    });
    container.querySelectorAll('.ge-field-mode').forEach((modeSelect) => {
      modeSelect.addEventListener('change', () => {
        const col = modeSelect.dataset.col;
        const editDiv = container.querySelector(`.ge-field-edit[data-col="${col}"]`);
        const histDiv = container.querySelector(`.ge-field-histogram[data-col="${col}"]`);
        if (modeSelect.value === 'set') {
          editDiv?.classList.remove('hidden');
          histDiv?.classList.add('hidden');
        } else if (modeSelect.value === 'clear') {
          editDiv?.classList.add('hidden');
          histDiv?.classList.remove('hidden');
        } else {
          editDiv?.classList.add('hidden');
          histDiv?.classList.remove('hidden');
        }
      });
    });
  }, `📝 ${tf('relation.multiops.group_edit', {count: checkedIndices.length})}`, footerHtml);

  setTimeout(() => {
    const wrapper = bodyRef?.closest('.detail-panel-content, .nested-relation-dialog');
    if (!wrapper) return;
    const infoBadge = wrapper.querySelector('.ge-info-badge');
    const infoPopup = wrapper.querySelector('.ge-info-popup');
    if (infoBadge && infoPopup) {
      infoBadge.addEventListener('click', () => infoPopup.classList.toggle('hidden'));
    }
    wrapper.querySelector('.ge-save-all')?.addEventListener('click', () => {
      const body = wrapper.querySelector('.detail-panel-body, .popup-content-body');
      if (!body) return;
      const selectedFields = [...body.querySelectorAll('.ge-field-mode')]
        .filter((field) => field.value !== 'keep');
      if (selectedFields.length === 0) { showToast(t('relation.toast.no_field_selected'), 'warning'); return; }
      const blockedProtected = selectedFields.some((fieldMode) => isProtectedBatchColumn(st, Number(fieldMode.dataset.col)));
      if (blockedProtected) {
        showToast(t('relation.spreadsheet.readonly_derived'), 'error');
        return;
      }
      const inputErrors = new Map();
      const values = new Map();
      selectedFields.forEach((fieldMode) => {
        const colIdx = Number(fieldMode.dataset.col);
        const type = st.columnTypes[colIdx];
        if (fieldMode.value === 'clear') {
          values.set(colIdx, null);
          return;
        }
        const colAtt = getAtt(st, colIdx);
        const multiEditor = body.querySelector(`.multi-value-editor[data-col="${colIdx}"]`);
        if (isMultiBehavior(type, colAtt) && multiEditor?._multiValues) {
          values.set(colIdx, [...multiEditor._multiValues]);
          return;
        }
        const result = readMultiOperationFieldValue(body, st, editorRow, colIdx);
        if (result?.error) checkedIndices.forEach((rowIdx) => inputErrors.set(`${rowIdx}:${colIdx}`, result.error));
        else if (result && result.value !== undefined) values.set(colIdx, cloneMergeValue(result.value));
      });
      checkedIndices.forEach((rowIdx) => {
        const candidate = drafts.get(rowIdx);
        values.forEach((value, colIdx) => { candidate[colIdx] = cloneMergeValue(value); });
      });
      const validation = validateBatchCandidates(st, checkedIndices, drafts, inputErrors);
      renderBatchValidationErrors(body, checkedIndices[0], validation.errors);
      if (validation.errors.size > 0) {
        showToast(getBatchValidationMessages(validation.errors).join('\n') || t('relation.toast.merge_validation_failed'), 'error');
        return;
      }
      checkedIndices.forEach((rowIdx) => {
        const original = st.relation.items[rowIdx];
        validation.stagedItems[rowIdx].forEach((value, colIdx) => {
          if (isProtectedBatchColumn(st, colIdx)) return;
          original[colIdx] = cloneMergeValue(value);
        });
      });
      if (typeof deps.clearDerivedCache === 'function') deps.clearDerivedCache(st);
      if (st._ssParserCache) st._ssParserCache = null;
      renderTable(st);
      outputRelationState(st);
      showToast(tf('relation.toast.fields_updated', {fields: selectedFields.length, records: checkedIndices.length}), 'success');
      if (closeHandler) closeHandler();
    });
  }, 0);
}

/**
 * Builds an HTML histogram showing the distribution of values for a given column
 * across the checked records. Groups values by string representation, sorts by
 * frequency (descending), and renders each as a row with the value and its count.
 * Null/undefined values are displayed as "(null)".
 * @param {Object} st - Relation state object.
 * @param {number[]} checkedIndices - Indices of checked rows to aggregate.
 * @param {number} colIdx - Column index to build the histogram for.
 * @returns {string} HTML string containing the histogram rows.
 */
function buildFieldHistogram(st, checkedIndices, colIdx) {
  const { escapeHtml, formatCellValue, resolveDerivedCell } = deps;
  const counts = new Map();
  const att = deps.getAtt ? deps.getAtt(st, colIdx) : null;
  const isDerivedCol = st.columnTypes[colIdx] === 'derived' ||
    !!(att && Array.isArray(att.attribute_kind) && att.attribute_kind.includes('derived'));
  checkedIndices.forEach(idx => {
    let val = st.relation.items[idx][colIdx];
    let displayType = st.columnTypes[colIdx];
    if (isDerivedCol && typeof resolveDerivedCell === 'function') {
      const resolved = resolveDerivedCell(st, idx, colIdx);
      if (resolved) {
        val = resolved.error ? ('⚠ ' + resolved.error) : resolved.value;
        displayType = resolved.type || 'string';
      }
    }
    const key = val === null || val === undefined ? '(null)' :
      (typeof val === 'object' ? JSON.stringify(val) : String(val));
    const display = val === null || val === undefined
      ? '(null)'
      : (formatCellValue
        ? formatCellValue(val, displayType, st.columnNames[colIdx], st)
        : escapeHtml(String(val)));
    const entry = counts.get(key) || { display, count: 0 };
    entry.count++;
    counts.set(key, entry);
  });
  const entries = [...counts.values()].sort((a, b) => b.count - a.count);
  return '<div class="ge-histogram">' + entries.map(({ display, count }) =>
    `<div class="ge-histogram-row"><span class="ge-histogram-val">${display}</span> <span class="ge-histogram-count">#${count}</span></div>`
  ).join('') + '</div>';
}

/**
 * Opens the Merge dialog for combining selected records. It edits an isolated
 * destination candidate, validates it against the post-merge rows, asks the user
 * to confirm the field changes and removed IDs, then applies and logs the merge.
 * Relation sub-items are copied without mutating their source rows, and the
 * success toast can restore the original rows and their order.
 * @param {Object} st - Relation state object.
 */
export function showMergeDialog(st) {
  const {
    t, tf, getSelectedRows, showToast, showConfirmDialog, showContentBasedOnMode,
    renderTable, outputRelationState, escapeHtml, setFilteredIndices, setSortedIndices,
    getFilteredIndices, getSortedIndices, getRowId, buildRowRecord, logOperation,
    getAtt, getAttDisplayName, readMergeFieldValue, resolveDerivedCell
  } = deps;
  const checkedIndices = Array.from(getSelectedRows(st));
  if (checkedIndices.length < 2) { showToast(t('relation.toast.select_2_merge'), 'warning'); return; }
  let numPanels = Math.min(2, checkedIndices.length);
  let panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);
  const mergeState = {
    radioSelections: {},
    radioSelectionsByTarget: new Map(),
    candidates: new Map(),
    inputErrorsByTarget: new Map(),
  };

  const getCandidate = (rowIdx) => getMergeCandidateRow(st, rowIdx, mergeState);
  const collectCurrentTarget = () => {
    if (!bodyRef) return;
    const editPanel = bodyRef.querySelector('.multi-panel[data-panel="0"]');
    const rowIdx = Number(editPanel?.dataset.rowIdx);
    if (!editPanel || !Number.isInteger(rowIdx)) return;
    const row = getCandidate(rowIdx);
    if (!row) return;
    const inputErrors = getMergeInputErrors(mergeState, rowIdx);
    const radioSelections = getMergeRadioSelections(mergeState, rowIdx);
    st.columnNames.forEach((_, colIdx) => {
      if (isProtectedMergeColumn(st, colIdx, getAtt)) return;
      const editor = resolveMergeEditor(editPanel, colIdx);
      const snapshot = getMergeControlSnapshot(editor, st.columnTypes[colIdx]);
      if (snapshot !== undefined && !inputErrors.has(colIdx) &&
          editor && Object.is(snapshot, editor._mergeSyncedSnapshot)) {
        return;
      }
      const result = readMergeFieldValue
        ? readMergeFieldValue(editPanel, st, row, colIdx)
        : readMergeEditorValueFromDom(editPanel, st, row, colIdx);
      if (!result) return;
      if (result.error) {
        inputErrors.set(colIdx, result.error);
        delete radioSelections[colIdx];
      } else {
        if (result.value === undefined) return;
        row[colIdx] = cloneMergeValue(result.value);
        inputErrors.delete(colIdx);
        if (snapshot !== undefined && editor) {
          editor._mergeSyncedSnapshot = snapshot;
          delete radioSelections[colIdx];
        }
      }
    });
  };

  const panelCountOptions = [2, 3, 4].map(n =>
    `<option value="${n}" ${n === numPanels ? 'selected' : ''} ${checkedIndices.length < n ? 'disabled' : ''}>${tf('relation.multiops.panel_count', {count: n})}</option>`
  ).join('');

  const footerHtml = `
    <select class="mp-panel-count">${panelCountOptions}</select>
    <button class="btn btn-primary merge-execute">${t('relation.multiops.merge_execute')}</button>
    <span class="info-badge merge-info-badge" title="${t('relation.common.info')}">ℹ</span>
    <div class="info-popup merge-info-popup hidden">
      <p><strong>${t('relation.multiops.merge_title')}</strong></p>
      <p>${t('relation.multiops.merge_desc_1')}</p>
      <p>${t('relation.multiops.merge_desc_2')}</p>
      <p>${t('relation.multiops.merge_desc_3')}</p>
      <p>${t('relation.multiops.merge_desc_4')}</p>
    </div>
  `;

  const mergeRenderOptions = { isMerge: true, mergeState, beforeNavigate: collectCurrentTarget };
  let bodyRef = null;
  const closeHandler = showContentBasedOnMode(st, (container) => {
    bodyRef = container;
    container.innerHTML = buildBatchSelectionSummary(st, checkedIndices) + '<div class="multi-panels-grid"></div>';
    container._mergeState = mergeState;
    renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, 'view', mergeRenderOptions);
  }, `🔗 ${tf('relation.multiops.merge', {count: checkedIndices.length})}`, footerHtml);

  setTimeout(() => {
    const wrapper = bodyRef?.closest('.detail-panel-content, .nested-relation-dialog');
    if (!wrapper) return;
    const infoBadge = wrapper.querySelector('.merge-info-badge');
    const infoPopup = wrapper.querySelector('.merge-info-popup');
    if (infoBadge && infoPopup) {
      infoBadge.addEventListener('click', () => infoPopup.classList.toggle('hidden'));
    }
    wrapper.querySelector('.mp-panel-count')?.addEventListener('change', (e) => {
      collectCurrentTarget();
      numPanels = parseInt(e.target.value);
      panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);
      if (bodyRef) renderMultiPanelContent(bodyRef, st, checkedIndices, panelPositions, numPanels, 'view', mergeRenderOptions);
    });
    wrapper.querySelector('.merge-execute')?.addEventListener('click', () => {
      if (!bodyRef) return;
      if (checkedIndices.length < 2) {
        showToast(t('relation.toast.select_2_merge'), 'warning');
        return;
      }
      collectCurrentTarget();
      const editPanel = bodyRef.querySelector('.multi-panel[data-panel="0"]');
      if (!editPanel) return;
      const targetRowIdx = Number(editPanel.dataset.rowIdx);
      const originalTarget = st.relation.items[targetRowIdx];
      const candidate = cloneMergeValue(getCandidate(targetRowIdx));
      const radioSelections = getMergeRadioSelections(mergeState, targetRowIdx);
      const errorsByColumn = new Map(getMergeInputErrors(mergeState, targetRowIdx));

      st.columnNames.forEach((_, colIdx) => {
        if (isProtectedMergeColumn(st, colIdx, getAtt)) return;
        const sourceRowIdx = radioSelections[colIdx];
        if (Number.isInteger(sourceRowIdx)) {
          candidate[colIdx] = cloneMergeValue(st.relation.items[sourceRowIdx]?.[colIdx]);
        }
        if (containsNonFiniteNumber(candidate[colIdx])) {
          errorsByColumn.set(colIdx, t('relation.fieldval.number_invalid') || 'Invalid numeric value.');
        }
      });

      // Relation sub-items are additive and retain their relation metadata.
      st.columnNames.forEach((_, colIdx) => {
        if (st.columnTypes[colIdx] !== 'relation') return;
        const selected = bodyRef.querySelectorAll(`.merge-rel-check[data-col="${colIdx}"]:checked`);
        if (!selected.length) return;
        const destination = candidate[colIdx];
        let mergedRelation = destination && typeof destination === 'object'
          ? cloneMergeValue(destination)
          : null;
        for (const checkbox of selected) {
          const sourcePanel = Number(checkbox.dataset.srcPanel);
          const itemIdx = Number(checkbox.dataset.itemIdx);
          const sourceRowIdx = checkedIndices[panelPositions[sourcePanel]];
          const sourceRelation = st.relation.items[sourceRowIdx]?.[colIdx];
          const sourceItem = sourceRelation?.items?.[itemIdx];
          if (!sourceItem) continue;
          if (!mergedRelation) mergedRelation = cloneMergeValue(sourceRelation);
          if (!Array.isArray(mergedRelation.items)) mergedRelation.items = [];
          const item = cloneMergeValue(sourceItem);
          const idColIdx = getNestedRelationIdColumn(sourceRelation);
          if (idColIdx >= 0 && item[idColIdx] < 0) {
            const existingIds = mergedRelation.items.map((r) => r[idColIdx]).filter(Number.isFinite);
            if (existingIds.includes(item[idColIdx])) item[idColIdx] = Math.min(0, ...existingIds) - 1;
          }
          mergedRelation.items.push(item);
        }
        if (mergedRelation) candidate[colIdx] = mergedRelation;
      });

      const removedAscending = checkedIndices
        .filter((idx) => idx !== targetRowIdx)
        .sort((a, b) => a - b);
      const removedSet = new Set(removedAscending);
      const remainingItems = st.relation.items.flatMap((row, idx) =>
        removedSet.has(idx) ? [] : [idx === targetRowIdx ? candidate : row]
      );
      const candidateRowIdx = remainingItems.indexOf(candidate);
      const candidateState = {
        ...st,
        relation: { ...st.relation, items: remainingItems },
        _derivedCache: new Map(),
      };

      // Resolve calculated columns against the isolated post-merge state before
      // running the full row validator, without writing computed values to source rows.
      const validationCandidate = cloneMergeValue(candidate);
      if (typeof resolveDerivedCell === 'function') {
        st.columnNames.forEach((_, colIdx) => {
          const att = getAtt ? getAtt(st, colIdx) : null;
          if (st.columnTypes[colIdx] === 'derived' || st.columnTypes[colIdx] === 'lookup' ||
              (att && (att.derived || att.formula || att.expression ||
                (Array.isArray(att.attribute_kind) && att.attribute_kind.includes('derived'))))) {
            const computed = resolveDerivedCell(candidateState, candidateRowIdx, colIdx);
            if (computed && !computed.error && computed.value !== undefined) {
              validationCandidate[colIdx] = cloneMergeValue(computed.value);
            }
          }
        });
      }

      const validation = evaluateRow(candidateState, validationCandidate, {
        excludeRowIdx: candidateRowIdx,
        getAtt: (s, c) => getAtt ? getAtt(s, c) : null,
        getLabel: (s, c) => (getAttDisplayName ? getAttDisplayName(s, c) : null) || st.columnNames[c],
      });
      validation.corrections.forEach((correction) => {
        if (Number.isInteger(correction.colIdx) && !isProtectedMergeColumn(st, correction.colIdx, getAtt)) {
          candidate[correction.colIdx] = cloneMergeValue(validationCandidate[correction.colIdx]);
        }
      });
      validation.errors.forEach((error) => {
        if (Number.isInteger(error.colIdx)) {
          const existing = errorsByColumn.get(error.colIdx) || [];
          errorsByColumn.set(error.colIdx, [...existing, error.message]);
        }
      });
      renderMergeValidationErrors(editPanel, errorsByColumn);
      if (errorsByColumn.size > 0 || validation.hasErrors) {
        const messages = [
          ...Array.from(errorsByColumn.values()).flat(),
          ...validation.errors.filter((error) => !Number.isInteger(error.colIdx)).map((error) => error.message),
        ];
        showToast(messages.filter(Boolean).join('\n') || t('relation.toast.merge_validation_failed'), 'error');
        return;
      }

      const changes = st.columnNames.flatMap((name, colIdx) => {
        if (mergeValuesEqual(originalTarget[colIdx], candidate[colIdx])) return [];
        const label = (getAttDisplayName ? getAttDisplayName(st, colIdx) : null) || name;
        return [`${label}: ${formatMergeValue(originalTarget[colIdx])} → ${formatMergeValue(candidate[colIdx])}`];
      });
      const mergedIds = removedAscending.map((idx) => getRowId(st, st.relation.items[idx]));
      const confirmation = [
        t('relation.multiops.merge_confirm_intro') || 'Confirmar a fusão das alterações seguintes:',
        ...(changes.length ? changes.map((change) => `• ${change}`) : [`• ${t('relation.multiops.merge_no_field_changes') || 'Sem alterações de campos.'}`]),
        `${t('relation.multiops.merge_remove_ids') || 'IDs dos registos a remover'}: ${mergedIds.map(formatMergeValue).join(', ')}`,
      ].join('\n');

      showConfirmDialog(confirmation, () => {
        const originalRows = checkedIndices
          .map((idx) => ({ idx, row: st.relation.items[idx] }))
          .sort((a, b) => a.idx - b.idx);
        const originalFiltered = [...getFilteredIndices(st)];
        const originalSorted = [...getSortedIndices(st)];
        const originalSelection = [...getSelectedRows(st)];

        st.relation.items[targetRowIdx] = candidate;
        removedAscending.slice().reverse().forEach((idx) => st.relation.items.splice(idx, 1));
        getSelectedRows(st).clear();
        setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
        setSortedIndices(st, [...getFilteredIndices(st)]);
        const mergedIntoId = getRowId(st, candidate);
        logOperation(st, {
          op: 'merge',
          merged_count: removedAscending.length,
          target_id: mergedIntoId,
          merged_ids: mergedIds,
          result: buildRowRecord(st, candidate),
        });
        renderTable(st);
        if (typeof deps.updateJsonOutput === 'function') deps.updateJsonOutput(st);
        else outputRelationState(st);
        showToast(t('relation.toast.merge_success'), 'success', 5000, {
          actionLabel: t('relation.toast.undo'),
          onAction: () => {
            const currentTargetIdx = st.relation.items.indexOf(candidate);
            if (currentTargetIdx >= 0) {
              st.relation.items.splice(currentTargetIdx, 1, originalTarget);
            } else {
              st.relation.items.splice(Math.min(targetRowIdx, st.relation.items.length), 0, originalTarget);
            }
            originalRows.filter(({ idx }) => idx !== targetRowIdx).forEach(({ idx, row }) => {
              st.relation.items.splice(Math.min(idx, st.relation.items.length), 0, row);
            });
            setFilteredIndices(st, originalFiltered);
            setSortedIndices(st, originalSorted);
            const selection = getSelectedRows(st);
            selection.clear();
            originalSelection.forEach((idx) => selection.add(idx));
            logOperation(st, { op: 'undo_merge', target_id: mergedIntoId, restored_ids: mergedIds });
            renderTable(st);
            if (typeof deps.updateJsonOutput === 'function') deps.updateJsonOutput(st);
            else outputRelationState(st);
          },
        });
        if (closeHandler) closeHandler();
      });
    });
  }, 0);
}

/**
 * Injects radio buttons into the edit panel (panel 0) of a merge dialog. For each
 * editable field (non-id, non-relation), adds a pre-checked radio input as the first
 * child of the `.row-field` element, allowing the user to confirm or switch the source
 * for that field's value. The radio's `name` attribute groups all panels per column.
 * @param {HTMLElement} panelDiv - The edit panel's DOM element.
 * @param {Object} st - Relation state object.
 * @param {number} rowIdx - Row index of the record displayed in the edit panel.
 */
function injectMergeRadiosIntoEditPanel(panelDiv, st, rowIdx, mergeState) {
  const fields = panelDiv.querySelectorAll('[data-field-col]');
  fields.forEach(field => {
    const colIdx = Number.parseInt(field.dataset.fieldCol, 10);
    if (!Number.isInteger(colIdx) || isProtectedMergeColumn(st, colIdx, deps.getAtt)) return;
    const input = resolveMergeEditor(field, colIdx);
    if (!input) return;
    field.classList.add('merge-field-row');
    const radioWrapper = document.createElement('div');
    radioWrapper.className = 'merge-radio-wrapper';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.className = 'merge-field-radio';
    radio.name = `merge-field-${colIdx}`;
    radio.dataset.col = colIdx;
    radio.dataset.panel = '0';
    radio.dataset.rowIdx = rowIdx;
    radio.dataset.mergeSource = 'true';
    radio.checked = mergeState?.radioSelections?.[colIdx] === undefined
      ? true
      : mergeState.radioSelections[colIdx] === rowIdx;
    radioWrapper.appendChild(radio);
    field.insertBefore(radioWrapper, field.firstChild);
  });
}

/**
 * Generates HTML content for a read-only source panel in the merge dialog (panels 1+).
 * For each column: renders a radio button (to select this panel's value as the merge
 * source), the field label, and the formatted display value. For relation columns,
 * renders checkboxes for each sub-item allowing selective merging of nested records.
 * Uses top-down or horizontal layout based on `st.rel_options.label_field_top_down`.
 * @param {Object} st - Relation state object.
 * @param {Array} row - The row data array for this panel's record.
 * @param {number} rowIdx - The row's index in `st.relation.items`.
 * @param {Object} mergeState - Shared merge state tracking radio selections.
 * @param {number} panelIdx - The panel index (1-based for source panels).
 * @returns {string} HTML string for the panel content.
 */
function generateMergePanelContent(st, row, rowIdx, mergeState, panelIdx) {
  const { escapeHtml, formatValueForViewDisplay } = deps;
  const labelTopDown = st.rel_options.label_field_top_down !== false;
  const layoutClass = labelTopDown ? 'row-layout-top-down' : 'row-layout-horizontal';
  let html = `<div class="row-operation-content ${layoutClass}">`;
  st.columnNames.forEach((name, colIdx) => {
    const type = st.columnTypes[colIdx];
    if (type === 'id') return;
    const value = row[colIdx];
    const canSelect = !isProtectedMergeColumn(st, colIdx, deps.getAtt);
    html += `<div class="row-field row-field-${type} row-field-top-down merge-field-row">`;
    if (type === 'relation') {
      html += `<label class="row-field-label">${escapeHtml(name)}</label>`;
      if (value && value.items && value.items.length > 0) {
        html += '<div class="merge-rel-items">';
        value.items.forEach((item, itemIdx) => {
          const itemSummary = item.map((v, i) => v !== null && v !== undefined ? String(v) : '').filter(s => s).slice(0, 3).join(', ');
          html += `<label class="merge-rel-item"><input type="checkbox" class="merge-rel-check" data-col="${colIdx}" data-src-panel="${panelIdx}" data-item-idx="${itemIdx}"> ${escapeHtml(itemSummary || '(item)')}</label>`;
        });
        html += '</div>';
      } else {
        html += '<span class="null-value"></span>';
      }
    } else {
      if (canSelect) {
        html += `<div class="merge-radio-wrapper">`;
        const checked = mergeState?.radioSelections?.[colIdx] === rowIdx;
        html += `<input type="radio" class="merge-field-radio" name="merge-field-${colIdx}" data-merge-source="true" data-col="${colIdx}" data-panel="${panelIdx}" data-row-idx="${rowIdx}"${checked ? ' checked' : ''}>`;
        html += `</div>`;
      }
      html += `<label class="row-field-label">${escapeHtml(name)}</label>`;
      html += `<span class="row-field-value row-field-value-${type}">${formatValueForViewDisplay(value, type, st, colIdx)}</span>`;
    }
    html += `</div>`;
  });
  html += '</div>';
  return html;
}

function getMergeCandidateRow(st, rowIdx, mergeState) {
  if (!mergeState) return cloneMergeValue(st.relation.items[rowIdx]);
  if (!mergeState.candidates) mergeState.candidates = new Map();
  if (!mergeState.candidates.has(rowIdx)) {
    mergeState.candidates.set(rowIdx, cloneMergeValue(st.relation.items[rowIdx]));
  }
  return mergeState.candidates.get(rowIdx);
}

function getMergeRadioSelections(mergeState, targetRowIdx) {
  if (!mergeState) return {};
  if (!mergeState.radioSelectionsByTarget) mergeState.radioSelectionsByTarget = new Map();
  if (!mergeState.radioSelectionsByTarget.has(targetRowIdx)) {
    mergeState.radioSelectionsByTarget.set(targetRowIdx, {});
  }
  const selections = mergeState.radioSelectionsByTarget.get(targetRowIdx);
  mergeState.radioSelections = selections;
  return selections;
}

function getMergeInputErrors(mergeState, targetRowIdx) {
  if (!mergeState) return new Map();
  if (!mergeState.inputErrorsByTarget) mergeState.inputErrorsByTarget = new Map();
  if (!mergeState.inputErrorsByTarget.has(targetRowIdx)) {
    mergeState.inputErrorsByTarget.set(targetRowIdx, new Map());
  }
  const errors = mergeState.inputErrorsByTarget.get(targetRowIdx);
  mergeState.inputErrors = errors;
  return errors;
}

function getMergeEditorControl(editor, colType) {
  if (!editor) return null;
  if (colType === 'boolean') {
    if (editor.matches?.('input[type="checkbox"]')) return editor;
    return editor.querySelector?.('input[type="checkbox"]:not(.merge-field-radio)') || null;
  }
  if (colType === 'range') {
    return editor.querySelector?.('.range-number') ||
      (editor.matches?.('input:not([type="radio"])') ? editor : editor.querySelector?.('input:not([type="radio"])')) || null;
  }
  if (colType === 'radio') return editor;
  if (editor.matches?.('input:not([type="radio"]),select,textarea')) return editor;
  return editor.querySelector?.('input:not([type="radio"]),select,textarea') || null;
}

function getMergeControlSnapshot(editor, colType) {
  if (!editor) return undefined;
  if (['relation', 'pointer', 'file', 'i18n', 'object', 'bundle', 'set', 'bag', 'tuple',
    'credit_card', 'bank_account', 'regular_expression', 'code', 'guid', 'ulid', 'fid',
    'date', 'datetime', 'time'].includes(colType)) {
    return undefined;
  }
  if (colType === 'radio') {
    const checked = editor.querySelector?.('input[type="radio"]:not(.merge-field-radio):checked');
    return checked ? checked.value : null;
  }
  const control = getMergeEditorControl(editor, colType);
  if (!control) return undefined;
  if (colType === 'boolean') return !!control.checked;
  return control.value;
}

function recordMergeEditorSnapshots(panelDiv, st) {
  st.columnNames.forEach((_, colIdx) => {
    if (isProtectedMergeColumn(st, colIdx, deps.getAtt)) return;
    const editor = resolveMergeEditor(panelDiv, colIdx);
    if (!editor) return;
    const snapshot = getMergeControlSnapshot(editor, st.columnTypes[colIdx]);
    if (snapshot !== undefined) editor._mergeSyncedSnapshot = snapshot;
  });
}

function syncMergeEditorControl(editPanel, input, colType, value, colIdx) {
  if (!input) return;
  if (colType === 'boolean') {
    const control = getMergeEditorControl(input, colType);
    if (!control) return;
    control.checked = !!value;
  } else if (colType === 'radio') {
    const targetVal = value == null ? null : String(value);
    input.querySelectorAll?.('input[type="radio"]:not(.merge-field-radio)').forEach((r) => {
      r.checked = targetVal !== null && r.value === targetVal;
    });
  } else if (colType === 'range') {
    const textVal = value == null ? '' : String(value);
    const slider = editPanel?.querySelector(`.range-slider[data-merge-editor="true"][data-col="${colIdx}"]`) ||
      input.querySelector?.('.range-slider');
    const numberInput = editPanel?.querySelector(`.range-number[data-merge-editor="true"][data-col="${colIdx}"]`) ||
      input.querySelector?.('.range-number');
    if (slider) slider.value = textVal;
    if (numberInput) numberInput.value = textVal;
    if (!slider && !numberInput) {
      const control = getMergeEditorControl(input, colType);
      if (control) control.value = textVal;
    }
  } else {
    const control = getMergeEditorControl(input, colType);
    if (!control) return;
    if (control.tagName === 'SELECT') {
      control.value = value == null ? '' : String(value);
    } else if (control.type !== 'checkbox' && control.type !== 'radio') {
      const displayVal = colType === 'number' && value && typeof value === 'object'
        ? (value.input ?? value.value ?? '')
        : (value == null ? '' : value);
      control.value = displayVal === null || displayVal === undefined ? '' : String(displayVal);
    }
  }
  const snapshot = getMergeControlSnapshot(input, colType);
  if (snapshot !== undefined) input._mergeSyncedSnapshot = snapshot;
}

function clearMergeFieldError(panel, colIdx) {
  const field = panel?.querySelector(`[data-field-col="${colIdx}"]`);
  if (!field) return;
  field.classList.remove('merge-field-invalid');
  field.querySelectorAll('.merge-field-validation').forEach((el) => el.remove());
}

function cloneMergeValue(value, seen = new WeakMap()) {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);
  if (value instanceof Date) return new Date(value.getTime());
  if (value instanceof Map) {
    const copy = new Map();
    seen.set(value, copy);
    value.forEach((v, k) => copy.set(cloneMergeValue(k, seen), cloneMergeValue(v, seen)));
    return copy;
  }
  if (value instanceof Set) {
    const copy = new Set();
    seen.set(value, copy);
    value.forEach((v) => copy.add(cloneMergeValue(v, seen)));
    return copy;
  }
  if (value instanceof RegExp) return new RegExp(value.source, value.flags);
  if (typeof Blob !== 'undefined' && value instanceof Blob) return value;
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return value.slice ? value.slice() : value;
  // Keep browser-native values (File, Blob, DOM nodes, etc.) by reference. They
  // are immutable payloads, not editable object graphs.
  if (typeof Node !== 'undefined' && value instanceof Node) return value;
  const copy = Array.isArray(value) ? [] : Object.create(Object.getPrototypeOf(value));
  seen.set(value, copy);
  Object.keys(value).forEach((key) => { copy[key] = cloneMergeValue(value[key], seen); });
  return copy;
}

function getNestedRelationIdColumn(relation) {
  const columns = relation && relation.columns;
  if (Array.isArray(columns)) {
    return columns.findIndex((col) =>
      (Array.isArray(col) ? col[1] : col?.type) === 'id' ||
      (Array.isArray(col) ? col[0] : col?.name) === 'id'
    );
  }
  if (columns && typeof columns === 'object') {
    return Object.keys(columns).findIndex((name) => {
      const column = columns[name];
      const kinds = column && (column.attribute_kind || column.kind || column.type);
      return name === 'id' || kinds === 'id' || (Array.isArray(kinds) && kinds.includes('id'));
    });
  }
  return -1;
}

function mergeValuesEqual(a, b, seen = new WeakMap()) {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (a instanceof Date || b instanceof Date) return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  let paired = seen.get(a);
  if (paired === b) return true;
  if (paired) return false;
  seen.set(a, b);
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  return aKeys.length === bKeys.length &&
    aKeys.every((key) => Object.prototype.hasOwnProperty.call(b, key) && mergeValuesEqual(a[key], b[key], seen));
}

function formatMergeValue(value) {
  if (value === null || value === undefined) return '∅';
  if (typeof value === 'object') {
    try { return JSON.stringify(value); } catch (_) { return '[objeto]'; }
  }
  return String(value);
}

function containsNonFiniteNumber(value, seen = new WeakSet()) {
  if (typeof value === 'number') return !Number.isFinite(value);
  if (!value || typeof value !== 'object') return false;
  if (seen.has(value)) return false;
  seen.add(value);
  return Object.keys(value).some((key) => containsNonFiniteNumber(value[key], seen));
}

function isProtectedMergeColumn(st, colIdx, getAtt) {
  const type = st.columnTypes[colIdx];
  const att = getAtt ? getAtt(st, colIdx) : null;
  if (type === 'id' || type === 'lookup' || type === 'derived' || isAuditAtt(att)) return true;
  if (att && (att.readonly || att.derived || att.formula || att.expression || att.unique_in_relation)) return true;
  if (att && Array.isArray(att.attribute_kind) && att.attribute_kind.includes('derived')) return true;
  const candidateKeys = st.relation?.rel_options?.unique_candidate_keys || [];
  return candidateKeys.some((group) => Array.isArray(group) && group.includes(st.columnNames[colIdx]));
}

function markMergeEditors(panelDiv) {
  panelDiv.querySelectorAll('[data-field-col]').forEach((field) => {
    const colIdx = Number.parseInt(field.dataset.fieldCol, 10);
    if (!Number.isInteger(colIdx)) return;
    field.querySelectorAll(`[data-col="${colIdx}"]`).forEach((element) => {
      if (element.matches('.merge-field-radio, .merge-rel-check') ||
          element.closest('[data-field-col]') !== field) return;
      element.dataset.mergeEditor = 'true';
    });
  });
}

function resolveMergeEditor(container, colIdx) {
  if (!container) return null;
  const matches = [...container.querySelectorAll(`[data-merge-editor="true"][data-col="${colIdx}"]`)];
  return matches.find((element) => element.matches('input,select,textarea')) ||
    matches.find((element) => element.matches('.number-input-wrapper,.credit-card-form,.bank-account-form,.regex-form,.code-editor-form,.guid-edit-wrapper,.ulid-edit-wrapper,.fid-edit-wrapper,.isbn-input-wrapper,.multi-value-editor,.i18n-editor,.object-editor,.bundle-editor,.calendar-date-editor')) ||
    matches[0] || null;
}

function readMergeEditorValueFromDom(container, st, row, colIdx) {
  const type = st.columnTypes[colIdx];
  const editor = resolveMergeEditor(container, colIdx);
  if (!editor) return { value: row[colIdx] };
  const control = editor.matches('input,select,textarea') ? editor :
    editor.querySelector('input:not([type="radio"]),select,textarea');
  if (type === 'boolean') return { value: control ? !!control.checked : row[colIdx] };
  if (type === 'number') {
    const raw = control ? control.value : '';
    if (!raw.trim()) return { value: null };
    const att = deps.getAtt ? deps.getAtt(st, colIdx) : null;
    const cfg = deps.getNumberConfig ? deps.getNumberConfig(att) : {};
    const parsed = deps.parseNumberInput ? deps.parseNumberInput(raw, cfg) : { input: raw, value: Number(raw), error: null };
    return parsed.value === null ? { error: parsed.errorMessage || tMergeNumberError() } : { value: parsed };
  }
  if (type === 'int' || type === 'float' || type === 'range') {
    const range = container.querySelector(`.range-number[data-merge-editor="true"][data-col="${colIdx}"]`);
    const raw = range ? range.value : control?.value;
    if (raw === '' || raw === null || raw === undefined) return { value: null };
    const n = Number(raw);
    if (!Number.isFinite(n) || (type === 'int' && !Number.isInteger(n))) return { error: tMergeNumberError() };
    return { value: n };
  }
  if (type === 'radio') {
    const selected = editor.querySelector('input[type="radio"]:checked');
    return { value: selected ? selected.value : null };
  }
  if (control) return { value: control.value };
  return { value: row[colIdx] };
}

function tMergeNumberError() {
  return (deps.t && deps.t('relation.fieldval.number_invalid')) || 'Valor numérico inválido.';
}

function renderMergeValidationErrors(panel, errorsByColumn) {
  panel.querySelectorAll('.merge-field-validation').forEach((element) => element.remove());
  panel.querySelectorAll('.merge-field-invalid').forEach((field) => field.classList.remove('merge-field-invalid'));
  errorsByColumn.forEach((messages, colIdx) => {
    const field = panel.querySelector(`[data-field-col="${colIdx}"]`);
    if (!field) return;
    const block = document.createElement('div');
    block.className = 'row-field-validation merge-field-validation';
    (Array.isArray(messages) ? messages : [messages]).filter(Boolean).forEach((message) => {
      const item = document.createElement('div');
      item.className = 'row-field-validation-item row-field-validation-item-error';
      item.textContent = message;
      block.appendChild(item);
    });
    field.classList.add('merge-field-invalid');
    field.appendChild(block);
  });
}

/**
 * Opens the Multi Copy dialog, showing checked records in read-only panels with
 * a numeric input to specify how many copies per record. On "Generate Copies":
 * clones each checked row N times, assigning new negative IDs and regenerating
 * unique-kind values (guid, ulid, fid). Appends copies to `st.relation.items`,
 * resets filter/sort indices, logs the operation, and refreshes the table.
 * @param {Object} st - Relation state object.
 */
export function showMultiCopyDialog(st) {
  const { t, tf, getSelectedRows, showToast, showContentBasedOnMode, renderTable, outputRelationState, setFilteredIndices, setSortedIndices, getFilteredIndices, getNextNegativeId, logOperation, getRowId } = deps;
  const checkedIndices = Array.from(getSelectedRows(st));
  if (checkedIndices.length < 2) { showToast(t('relation.toast.select_2_records'), 'warning'); return; }
  let numPanels = Math.min(2, checkedIndices.length);
  let panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);

  const footerHtml = `
    <select class="mp-panel-count">
      <option value="1">${tf('relation.multiops.panel_count', {count: 1})}</option>
      <option value="2" selected>${tf('relation.multiops.panel_count', {count: 2})}</option>
      <option value="3" ${checkedIndices.length < 3 ? 'disabled' : ''}>${tf('relation.multiops.panel_count', {count: 3})}</option>
      <option value="4" ${checkedIndices.length < 4 ? 'disabled' : ''}>${tf('relation.multiops.panel_count', {count: 4})}</option>
    </select>
    <input type="number" class="copy-count-input" min="1" value="1" style="width: 60px;">
    <button class="btn btn-primary mp-generate-copies">${t('relation.dialog.generate_copies')}</button>
  `;

  let bodyRef = null;
  const closeHandler = showContentBasedOnMode(st, (container) => {
    bodyRef = container;
    container.innerHTML = buildBatchSelectionSummary(st, checkedIndices) + '<div class="multi-panels-grid"></div>';
    renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, 'view');
  }, `📋 ${tf('relation.multiops.multi_copy', {count: checkedIndices.length})}`, footerHtml, { skipFocus: true });

  setTimeout(() => {
    const wrapper = bodyRef?.closest('.detail-panel-content, .nested-relation-dialog');
    if (!wrapper) return;
    wrapper.querySelector('.mp-panel-count')?.addEventListener('change', (e) => {
      numPanels = parseInt(e.target.value);
      panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);
      if (bodyRef) renderMultiPanelContent(bodyRef, st, checkedIndices, panelPositions, numPanels, 'view');
    });
    wrapper.querySelector('.mp-generate-copies')?.addEventListener('click', () => {
      const countInput = wrapper.querySelector('.copy-count-input');
      const count = Math.max(1, parseInt(countInput?.value) || 1);
      const idColIdx = st.columnTypes.findIndex(t => t === 'id');
      let totalCopied = 0;
      checkedIndices.forEach(rowIdx => {
        const row = st.relation.items[rowIdx];
        for (let i = 0; i < count; i++) {
          const newRow = [...row];
          if (idColIdx !== -1) newRow[idColIdx] = getNextNegativeId(st);
          st.columnTypes.forEach((ct, ci) => {
            if (ct === 'guid') newRow[ci] = generateGuid();
            if (ct === 'ulid') newRow[ci] = generateUlid();
            if (ct === 'fid') newRow[ci] = generateFid(st, ci, newRow);
          });
          st.relation.items.push(newRow);
          totalCopied++;
        }
      });
      setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
      setSortedIndices(st, [...getFilteredIndices(st)]);
      const copiedSourceIds = checkedIndices.map(idx => getRowId(st, st.relation.items[idx]));
      logOperation(st, { op: 'multi_copy', count: totalCopied, copies_per_source: count, source_ids: copiedSourceIds });
      renderTable(st);
      outputRelationState(st);
      showToast(tf('relation.toast.copies_generated', {count: totalCopied}), 'success');
      if (closeHandler) closeHandler();
    });
  }, 0);
}

/**
 * Opens the Multi Delete dialog, showing checked records in read-only panels with
 * a "Delete All" button. On confirmation (via `showConfirmDialog`), removes all
 * selected rows using `removeSelectedRows`, shows a success toast, and closes the dialog.
 * @param {Object} st - Relation state object.
 */
export function showMultiDeleteDialog(st) {
  const { t, tf, getSelectedRows, showToast, showConfirmDialog, showContentBasedOnMode, removeSelectedRows, renderTable, getRowId } = deps;
  const checkedIndices = Array.from(getSelectedRows(st));
  if (checkedIndices.length < 2) { showToast(t('relation.toast.select_2_records'), 'warning'); return; }
  let numPanels = Math.min(2, checkedIndices.length);
  let panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);

  const footerHtml = `
    <select class="mp-panel-count">
      <option value="1">${tf('relation.multiops.panel_count', {count: 1})}</option>
      <option value="2" selected>${tf('relation.multiops.panel_count', {count: 2})}</option>
      <option value="3" ${checkedIndices.length < 3 ? 'disabled' : ''}>${tf('relation.multiops.panel_count', {count: 3})}</option>
      <option value="4" ${checkedIndices.length < 4 ? 'disabled' : ''}>${tf('relation.multiops.panel_count', {count: 4})}</option>
    </select>
    <button class="btn btn-danger mp-delete-all">${t('relation.multiops.delete_all')}</button>
  `;

  let bodyRef = null;
  const closeHandler = showContentBasedOnMode(st, (container) => {
    bodyRef = container;
    container.innerHTML = buildBatchSelectionSummary(st, checkedIndices) + '<div class="multi-panels-grid"></div>';
    renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, 'view');
  }, `🗑️ ${tf('relation.multiops.multi_delete', {count: checkedIndices.length})}`, footerHtml, { skipFocus: true });

  setTimeout(() => {
    const wrapper = bodyRef?.closest('.detail-panel-content, .nested-relation-dialog');
    if (!wrapper) return;
    wrapper.querySelector('.mp-panel-count')?.addEventListener('change', (e) => {
      numPanels = parseInt(e.target.value);
      panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);
      if (bodyRef) renderMultiPanelContent(bodyRef, st, checkedIndices, panelPositions, numPanels, 'view');
    });
    wrapper.querySelector('.mp-delete-all')?.addEventListener('click', () => {
      const codes = checkedIndices
        .map((rowIdx) => getRowId ? getRowId(st, st.relation.items[rowIdx]) : rowIdx + 1)
        .filter((id) => id !== null && id !== undefined)
        .map(String)
        .join(', ');
      showConfirmDialog(tf('relation.multiops.delete_codes_confirm', {
        count: checkedIndices.length,
        codes: codes || '—',
      }), () => {
        // removeSelectedRows already captures the removed rows and shows a
        // success toast with an "Undo" action, so don't emit a second toast
        // here (a duplicate would obscure the undo affordance).
        removeSelectedRows(st, true);
        if (closeHandler) closeHandler();
      }, { confirmText: t('relation.multiops.delete_all') });
    });
  }, 0);
}
