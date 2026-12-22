import { relationInstances, unregisterRelation, getSelectedRows, setSelectedRows, setFilteredIndices, setSortedIndices, getHighlightedRow, setHighlightedRow, setFilters } from '../core/state.js';
import { hasNewFastEligibleAttributes } from '../core/column-introspection.js';
import { escapeHtml } from '../core/utils.js';
import { outputToConsoleAndElements } from '../data/schema.js';

let _deps = {};

/**
 * Registers external dependencies used by this module.
 * Uses a dependency-injection pattern so that selection-dialogs can call
 * functions from relation-builder and other modules without circular imports.
 * Expected keys: initRelationInstance, renderTable, applyQuickSearch,
 * applyFilters, applySorting, showRowNewDialog.
 * @param {Object} deps - Map of dependency name → function.
 */
export function setSelectionDeps(deps) {
  _deps = deps;
}

/**
 * Shorthand translation helper. Delegates to the global `window.t` if available,
 * otherwise returns the raw key as a fallback.
 * @param {string} key - Translation key.
 * @returns {string} Translated string or the key itself.
 */
function t(key) { return window.t ? window.t(key) : key; }

/**
 * Default relation options applied to every selection dialog's cloned relation.
 * Disables editing, multicheck (unless overridden), and most view options,
 * while enabling ID display and stats. Double-click triggers "view".
 */
const SELECTION_REL_OPTIONS = {
  editable: false,
  show_multicheck: false,
  show_natural_order: false,
  show_id: true,
  show_column_kind: false,
  show_stats: true,
  show_hierarchy: false,
  hierarchy_column: 'parent',
  single_item_mode: 'bottom',
  label_field_top_down: true,
  OnDoubleClickAction: 'view',
  general_view_options: [],
  general_always_visible_options: [],
  general_line_options: [],
  general_multi_options: []
};

/**
 * Deep-clones a relation for use inside a selection dialog.
 * The clone gets selection-specific rel_options merged with any overrides.
 * Optionally clears items (used by chooseMany for the target pane).
 * Sorts items by the `order` column if present and items are kept.
 * @param {Object} st - Source relation state object (must have `st.relation`).
 * @param {boolean} [clearItems=false] - If true, the cloned relation starts with no items.
 * @param {Object} [overrideOptions={}] - Extra rel_options to merge on top of defaults.
 * @returns {Object} A deep-cloned relation object ready for dialog instantiation.
 */
export function cloneRelationForSelection(st, clearItems = false, overrideOptions = {}) {
  const copy = JSON.parse(JSON.stringify(st.relation));
  delete copy.name;
  copy.rel_options = { ...SELECTION_REL_OPTIONS, ...overrideOptions };
  if (clearItems) {
    copy.items = [];
  } else {
    sortItemsForSelection(copy);
  }
  return copy;
}

/**
 * Sorts a relation's items in-place by the `order` column (ascending).
 * Null/empty order values are pushed to the end. Items with equal order
 * retain their original (natural) insertion order (stable sort).
 * No-ops if the relation has no `order` column or no items.
 * @param {Object} rel - Relation object with `columns` and `items`.
 */
export function sortItemsForSelection(rel) {
  if (!rel || !rel.columns || !rel.items || rel.items.length === 0) return;
  const colNames = Object.keys(rel.columns);
  const orderIdx = colNames.indexOf('order');
  if (orderIdx < 0) return;
  const indexed = rel.items.map((item, i) => ({ item, natural: i }));
  indexed.sort((a, b) => {
    const oa = a.item[orderIdx];
    const ob = b.item[orderIdx];
    const aNull = oa === null || oa === undefined || oa === '';
    const bNull = ob === null || ob === undefined || ob === '';
    if (aNull && bNull) return a.natural - b.natural;
    if (aNull) return 1;
    if (bNull) return -1;
    if (oa < ob) return -1;
    if (oa > ob) return 1;
    return a.natural - b.natural;
  });
  rel.items = indexed.map(e => e.item);
}

/**
 * Finds the column index for the row identifier in a dialog instance.
 * Looks for columns named `id`, `ID`, or with kind `id` (in that priority).
 * @param {Object} instanceSt - Dialog relation state object.
 * @returns {number} Column index of the ID field, or -1 if none found.
 */
export function getIdColumnIndex(instanceSt) {
  let idx = instanceSt.columnNames.indexOf('id');
  if (idx < 0) idx = instanceSt.columnNames.indexOf('ID');
  if (idx < 0) idx = instanceSt.columnTypes.indexOf('id');
  return idx;
}

/**
 * Retrieves the ID value of a specific row in a dialog instance.
 * @param {Object} instanceSt - Dialog relation state object.
 * @param {number} rowIdx - Zero-based row index.
 * @returns {*} The ID value, or null if the ID column doesn't exist or the row is invalid.
 */
export function getSelectionRowId(instanceSt, rowIdx) {
  const idCol = getIdColumnIndex(instanceSt);
  if (idCol < 0 || !instanceSt.relation.items[rowIdx]) return null;
  return instanceSt.relation.items[rowIdx][idCol];
}

/**
 * Wires up the search input inside a selection dialog to perform live quick-search
 * filtering. Listens for `input` events on `.selection-search-input` and delegates
 * to `_deps.applyQuickSearch`, then re-sorts and re-renders the table.
 * Also sets up the clear button to reset the search.
 * @param {HTMLElement} dialog - The dialog (or section) DOM element containing the search bar.
 * @param {Object} instanceSt - The dialog's relation state object.
 */
export function setupSelectionSearch(dialog, instanceSt) {
  const searchInput = dialog.querySelector('.selection-search-input');
  const clearBtn = dialog.querySelector('.selection-search-clear');
  if (!searchInput || !clearBtn) return;
  searchInput.addEventListener('input', (e) => {
    _deps.applyQuickSearch(instanceSt, e.target.value);
    _deps.applySorting(instanceSt);
    _deps.renderTable(instanceSt);
    clearBtn.style.display = e.target.value ? 'block' : 'none';
  });
  clearBtn.addEventListener('click', () => {
    setHighlightedRow(instanceSt, null);
    searchInput.value = '';
    clearBtn.style.display = 'none';
    _deps.applyQuickSearch(instanceSt, '');
    _deps.applySorting(instanceSt);
    _deps.renderTable(instanceSt);
  });
}

/**
 * Wires arrow-key / Enter / Escape navigation onto a single-select dialog's
 * search input, mirroring the import-retry picker's combobox keyboard UX so the
 * main edit form's linked-record picker is fully keyboard-friendly.
 *
 * - ArrowDown / ArrowUp move a highlight through the currently visible table
 *   rows (wrapping at the ends), updating both the `row-highlighted` class and
 *   the instance's highlighted-row state for explicit confirmation.
 * - Enter picks the highlighted row; with no highlight it falls back to an
 *   exact (case-insensitive) match of the typed text against a visible row's
 *   cell text, then to the sole visible row — so typing a label resolves a
 *   record without an explicit click.
 * - Escape closes the dialog.
 * - Typing clears any stale highlight so navigation restarts from the new list.
 *
 * The handler reads the live DOM rows on every keystroke, so it stays correct
 * across the re-renders that quick-search filtering triggers.
 *
 * @param {HTMLElement} dialog - The dialog element (holds the search input).
 * @param {HTMLElement} builderContainer - The container rendering the table.
 * @param {Object} instanceSt - The dialog's relation instance state.
 * @param {Function} onPick - Called with a visible row index to stage a choice.
 * @param {Function} onClose - Called to dismiss the dialog without a pick.
 */
export function setupSelectionKeyboardNav(dialog, builderContainer, instanceSt, onPick, onClose) {
  const searchInput = dialog && dialog.querySelector('.selection-search-input');
  if (!searchInput || !builderContainer) return;

  const visibleRows = () => Array.from(builderContainer.querySelectorAll('tbody tr[data-row-idx]'))
    .filter(tr => !isNaN(parseInt(tr.dataset.rowIdx)) && !tr.closest('.nested-relation-table-dynamic'));

  const activeIndex = (rows) => rows.findIndex(tr => tr.classList.contains('row-highlighted'));

  function clearHighlight() {
    builderContainer.querySelectorAll('tbody tr.row-highlighted').forEach(r => r.classList.remove('row-highlighted'));
    setHighlightedRow(instanceSt, null);
  }

  function setActive(rows, idx) {
    builderContainer.querySelectorAll('tbody tr.row-highlighted').forEach(r => r.classList.remove('row-highlighted'));
    if (idx < 0 || idx >= rows.length) { setHighlightedRow(instanceSt, null); return; }
    const tr = rows[idx];
    tr.classList.add('row-highlighted');
    const rowIdx = parseInt(tr.dataset.rowIdx);
    setHighlightedRow(instanceSt, isNaN(rowIdx) ? null : rowIdx);
    if (typeof tr.scrollIntoView === 'function') {
      try { tr.scrollIntoView({ block: 'nearest' }); } catch (e) { /* jsdom has no layout */ }
    }
  }

  // A row's data-cell texts (control cells — select/ops — skipped), used to
  // resolve an exact-label match for type-and-Enter.
  function rowCellTexts(tr) {
    return Array.from(tr.querySelectorAll('td'))
      .filter(td => !td.classList.contains('relation-td-select') && !td.classList.contains('relation-td-ops'))
      .map(td => (td.textContent || '').trim())
      .filter(s => s !== '');
  }

  // Index of the single visible row whose any cell text exactly equals the
  // query (case-insensitive). -1 when there is no match or it is ambiguous.
  function exactMatchIndex(rows, q) {
    if (!q) return -1;
    const ql = q.toLowerCase();
    let found = -1;
    for (let i = 0; i < rows.length; i++) {
      if (rowCellTexts(rows[i]).some(txt => txt.toLowerCase() === ql)) {
        if (found >= 0) return -1;
        found = i;
      }
    }
    return found;
  }

  searchInput.addEventListener('input', clearHighlight);

  searchInput.addEventListener('keydown', (e) => {
    const rows = visibleRows();
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (rows.length === 0) return;
      const cur = activeIndex(rows);
      setActive(rows, cur < rows.length - 1 ? cur + 1 : 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (rows.length === 0) return;
      const cur = activeIndex(rows);
      setActive(rows, cur > 0 ? cur - 1 : rows.length - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      let idx = activeIndex(rows);
      if (idx < 0) {
        const q = searchInput.value.trim();
        idx = exactMatchIndex(rows, q);
        if (idx < 0 && rows.length === 1) idx = 0;
      }
      if (idx >= 0) {
        const rowIdx = parseInt(rows[idx].dataset.rowIdx);
        if (!isNaN(rowIdx) && typeof onPick === 'function') onPick(rowIdx);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (typeof onClose === 'function') onClose();
    }
  });
}

/**
 * Returns the HTML string for the selection search bar, including a text input
 * with i18n placeholder and a clear button.
 * @returns {string} HTML markup for the search bar.
 */
export function selectionSearchHtml() {
  return `<div class="selection-search-bar">
    <div class="quick-search-wrapper">
      <input type="text" class="selection-search-input quick-search-input" placeholder="${t('relation.common.search')}" data-i18n-placeholder="relation.common.search" data-testid="input-selection-search">
      <button class="selection-search-clear quick-search-clear" title="${t('relation.common.clear_search')}" data-testid="button-clear-selection-search">✕</button>
    </div>
  </div>`;
}

/**
 * Applies pre-configured structural filters to a dialog's relation instance.
 * Resolves column-name-based filter keys to numeric column indices, then sets
 * and applies the filters via state helpers and `_deps.applyFilters`.
 * Structural filters are immutable constraints (e.g., from association/pointer config),
 * not user-applied filters — they persist for the lifetime of the dialog.
 * No-ops if filters is empty or not an object.
 * @param {Object} instanceSt - The dialog's relation state object.
 * @param {Object} filters - Filter map keyed by column name, values are filter descriptors.
 */
function applyStructuralFilters(instanceSt, filters) {
  if (!filters || typeof filters !== 'object' || Object.keys(filters).length === 0) return;
  var resolved = {};
  for (var colName in filters) {
    var colIdx = instanceSt.columnNames.indexOf(colName);
    if (colIdx === -1) continue;
    resolved[colIdx] = JSON.parse(JSON.stringify(filters[colName]));
  }
  if (Object.keys(resolved).length > 0) {
    setFilters(instanceSt, resolved);
    _deps.applyFilters(instanceSt);
    _deps.applySorting(instanceSt);
  }
}

/**
 * Builds HTML for optional "New" and "New Fast" buttons in dialog footers.
 * These buttons allow creating new records directly from selection dialogs
 * when the association/pointer config enables it.
 * @param {boolean} allowNew - Whether to render the "New" button.
 * @param {boolean} allowNewFast - Whether to render the "New Fast" (➕⚡) button.
 * @returns {string} HTML markup for the buttons (empty string if neither is allowed).
 */
function buildNewButtonsHtml(allowNew, allowNewFast) {
  var html = '';
  if (allowNew) {
    html += '<button class="btn btn-primary selection-new-btn" data-testid="button-selection-new">' + t('relation.selection.new_record') + '</button>';
  }
  if (allowNewFast) {
    html += '<button class="btn btn-outline selection-new-fast-btn" data-testid="button-selection-new-fast">➕⚡ ' + t('relation.selection.new_fast_record') + '</button>';
  }
  return html;
}

/**
 * Wires up event listeners for the "New" and "New Fast" buttons inside a dialog.
 * When a new record is saved via `_deps.showRowNewDialog`, a callback on
 * `instanceSt._onNewRecordSaved` also appends the row to the source relation's
 * items array so the record persists outside the dialog clone.
 * @param {HTMLElement} dialog - The dialog DOM element containing the buttons.
 * @param {Object} instanceSt - The dialog's relation state (clone).
 * @param {Object} sourceRelation - The original relation whose items should also receive new records.
 * @param {Object} filters - Structural filters (currently unused in button setup, reserved for pre-fill).
 * @param {Function} [onRecordCreated] - Optional callback invoked after a record is saved (e.g., to update UI counts).
 */
function setupNewButtons(dialog, instanceSt, sourceRelation, filters, onRecordCreated) {
  var newBtn = dialog.querySelector('.selection-new-btn');
  var newFastBtn = dialog.querySelector('.selection-new-fast-btn');

  instanceSt._onNewRecordSaved = function(newRow) {
    if (sourceRelation && sourceRelation.items) {
      sourceRelation.items.push(JSON.parse(JSON.stringify(newRow)));
    }
    if (onRecordCreated) onRecordCreated();
  };

  var handleNew = function(mode) {
    if (_deps.showRowNewDialog) {
      _deps.showRowNewDialog(instanceSt, -1, mode);
    }
  };

  if (newBtn) {
    newBtn.addEventListener('click', function() { handleNew('new'); });
  }
  if (newFastBtn) {
    newFastBtn.addEventListener('click', function() { handleNew('new-fast'); });
  }
}

// Only this button delivers a result. Escape, backdrop, X and Cancel never
// invoke the caller (including the console/JSON output fallback).
function wireConfirmation(dialog, overlay, options, source, read, cleanup, single = false) {
  const footer = dialog.querySelector('.filter-dialog-footer');
  const status = document.createElement('span');
  status.setAttribute('aria-live', 'polite');
  status.style.marginRight = 'auto';
  const confirm = document.createElement('button');
  confirm.className = 'btn btn-primary confirm-selection';
  if (options.initialIds) confirm.classList.add('confirm-assoc-selection');
  confirm.textContent = t('relation.common.confirm');
  footer.prepend(status);
  footer.append(confirm);
  const update = () => {
    const ids = read();
    const destination = options.destination || (options.onSelect ? source?.name : `${source?.name || ''} → JSON`);
    status.textContent = `${t('relation.preview.destination')}: ${destination || 'ID'} · ${t('relation.dialog.chosen')}: ${ids.length}`;
    confirm.disabled = single && !ids.length;
  };
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', dialog.querySelector('.filter-dialog-header span').textContent);
  for (const event of ['click', 'input', 'change', 'keydown', 'dblclick']) dialog.addEventListener(event, update);
  dialog.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); cleanup(); }
  }, true);
  overlay.addEventListener('click', cleanup);
  dialog.querySelector('.btn-close-dialog').addEventListener('click', cleanup);
  dialog.querySelector('.close-selection').addEventListener('click', cleanup);
  confirm.addEventListener('click', () => {
    if (!dialog.isConnected) return;
    const ids = read();
    if (single && !ids.length) return;
    const result = single ? ids[0] : ids;
    cleanup();
    if (options.onSelect) options.onSelect(result);
    else outputToConsoleAndElements(JSON.stringify(result));
  });
  update();
  dialog.querySelector('.selection-search-input').focus();
  return update;
}

function modeTitle(mode, title) {
  return title ? `${mode} — ${title}` : mode;
}

function wireRowAction(container, action) {
  container.addEventListener('dblclick', e => {
    const row = e.target.closest('tbody tr[data-row-idx]');
    if (!row || row.closest('.selection-relation-container') !== container) return;
    e.stopPropagation();
    action(Number(row.dataset.rowIdx));
  }, true);
}

export function openSelectOneDialog(st, options = {}) {
  const { relationData, title, filters, allow_new, allow_new_fast, excludeIds } = options;
  const sourceRelation = relationData || (st && st.relation);
  const relCopy = relationData
    ? cloneRelationForSelection({ relation: relationData })
    : cloneRelationForSelection(st);
  if (excludeIds && excludeIds.size > 0 && Array.isArray(relCopy.items) && relCopy.columns) {
    const colNames = Object.keys(relCopy.columns);
    let idCol = colNames.indexOf('id');
    if (idCol < 0) idCol = colNames.indexOf('ID');
    if (idCol < 0) idCol = Object.values(relCopy.columns).findIndex(c => c === 'id' || c?.type === 'id' || c?.attribute_kind?.includes('id'));
    if (idCol >= 0) {
      relCopy.items = relCopy.items.filter(item => {
        const itemId = item[idCol] !== null && item[idCol] !== undefined ? String(item[idCol]) : '';
        return !excludeIds.has(itemId);
      });
    }
  }
  const dialogId = `select-one-${Date.now()}`;
  const dialogTitle = modeTitle(t('relation.dialog.select_one'), title);
  const canNewFast = !!allow_new_fast && hasNewFastEligibleAttributes(sourceRelation || st);
  const newBtnsHtml = buildNewButtonsHtml(allow_new, canNewFast);

  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.id = `${dialogId}-overlay`;

  const dialog = document.createElement('div');
  dialog.className = 'nested-relation-dialog selection-dialog';
  dialog.id = dialogId;

  dialog.innerHTML = `
    <div class="filter-dialog-header">
      <span>${escapeHtml(dialogTitle)}</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    ${selectionSearchHtml()}
    <div class="popup-content-body">
      <div class="selection-relation-container" id="${dialogId}-builder"></div>
    </div>
    <div class="filter-dialog-footer">
      ${newBtnsHtml}
      <button class="btn btn-outline close-selection">${t('relation.common.cancel')}</button>
    </div>
  `;

  document.body.appendChild(overlay);
  document.body.appendChild(dialog);

  const builderContainer = document.getElementById(`${dialogId}-builder`);
  const instanceSt = _deps.initRelationInstance(builderContainer, relCopy, { showJsonEditor: false, isNested: true });
  setupSelectionSearch(dialog, instanceSt);
  applyStructuralFilters(instanceSt, filters);

  if (allow_new || canNewFast) {
    setupNewButtons(dialog, instanceSt, sourceRelation, filters);
  }

  const cleanup = () => {
    if (instanceSt) {
      delete instanceSt._onNewRecordSaved;
      relationInstances.delete(instanceSt.uid);
      unregisterRelation(instanceSt.uid);
    }
    overlay.remove();
    dialog.remove();
  };

  const update = wireConfirmation(dialog, overlay, options, sourceRelation, () => {
    const id = getSelectionRowId(instanceSt, getHighlightedRow(instanceSt));
    return id == null ? [] : [id];
  }, cleanup, true);
  const pick = idx => {
    setHighlightedRow(instanceSt, idx);
    builderContainer.querySelectorAll('tbody tr[data-row-idx]').forEach(row =>
      row.classList.toggle('row-highlighted', Number(row.dataset.rowIdx) === idx));
    update();
  };
  wireRowAction(builderContainer, pick);
  setupSelectionKeyboardNav(dialog, builderContainer, instanceSt, pick, cleanup);
}

export function openSelectManyDialog(st, options = {}) {
  const { filters, allow_new, allow_new_fast } = options;
  const relCopy = cloneRelationForSelection(st, false, { show_multicheck: true });
  const dialogId = `select-many-${Date.now()}`;
  const canNewFast = !!allow_new_fast && hasNewFastEligibleAttributes(st);
  const newBtnsHtml = buildNewButtonsHtml(allow_new, canNewFast);

  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.id = `${dialogId}-overlay`;

  const dialog = document.createElement('div');
  dialog.className = 'nested-relation-dialog selection-dialog';
  dialog.id = dialogId;

  dialog.innerHTML = `
    <div class="filter-dialog-header">
      <span>${escapeHtml(modeTitle(t('relation.dialog.select_many'), options.title))}</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    ${selectionSearchHtml()}
    <div class="popup-content-body">
      <div class="selection-relation-container" id="${dialogId}-builder"></div>
    </div>
    <div class="filter-dialog-footer">
      ${newBtnsHtml}
      <button class="btn btn-outline close-selection">${t('relation.common.cancel')}</button>
    </div>
  `;

  document.body.appendChild(overlay);
  document.body.appendChild(dialog);

  const builderContainer = document.getElementById(`${dialogId}-builder`);
  const instanceSt = _deps.initRelationInstance(builderContainer, relCopy, { showJsonEditor: false, isNested: true });
  setupSelectionSearch(dialog, instanceSt);
  applyStructuralFilters(instanceSt, filters);

  if (allow_new || canNewFast) {
    setupNewButtons(dialog, instanceSt, st && st.relation, filters);
  }

  const cleanup = () => {
    if (instanceSt) {
      delete instanceSt._onNewRecordSaved;
      relationInstances.delete(instanceSt.uid);
      unregisterRelation(instanceSt.uid);
    }
    overlay.remove();
    dialog.remove();
  };

  if (options.initialIds?.size) {
    instanceSt.relation.items.forEach((_, idx) => {
      const id = getSelectionRowId(instanceSt, idx);
      if (id != null && options.initialIds.has(String(id))) getSelectedRows(instanceSt).add(idx);
    });
    _deps.renderTable(instanceSt);
  }
  const update = wireConfirmation(dialog, overlay, options, st.relation, () =>
    [...getSelectedRows(instanceSt)].map(idx => getSelectionRowId(instanceSt, idx)).filter(id => id != null), cleanup);
  const toggle = idx => {
    const selected = getSelectedRows(instanceSt);
    if (selected.has(idx)) selected.delete(idx); else selected.add(idx);
    _deps.renderTable(instanceSt);
    update();
  };
  setupSelectionKeyboardNav(dialog, builderContainer, instanceSt, toggle, cleanup);
  wireRowAction(builderContainer, toggle);
}

export function openChooseManyDialog(st, options = {}) {
  const { filters, allow_new, allow_new_fast } = options;
  const relSource = cloneRelationForSelection(st);
  const relTarget = cloneRelationForSelection(st, true);
  const dialogId = `choose-many-${Date.now()}`;
  const canNewFast = !!allow_new_fast && hasNewFastEligibleAttributes(st);

  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.id = `${dialogId}-overlay`;

  const dialog = document.createElement('div');
  dialog.className = 'nested-relation-dialog selection-dialog choose-many-dialog';
  dialog.id = dialogId;

  dialog.innerHTML = `
    <div class="filter-dialog-header">
      <span>${escapeHtml(modeTitle(t('relation.dialog.choose_many'), options.title))}</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    <div class="popup-content-body choose-many-body">
      <div class="choose-many-section">
        <div class="choose-many-accordion-header" data-accordion="source" data-expanded="true">
          <span class="choose-many-accordion-arrow">▼</span>
          <span class="choose-many-label">${t('relation.dialog.available')} (<span class="cm-source-count">${relSource.items.length}</span>)</span>
          <span class="cm-feedback hidden"></span>
        </div>
        <div class="choose-many-accordion-body" data-accordion="source">
          ${selectionSearchHtml()}
          <div class="selection-relation-container choose-source-container" id="${dialogId}-source"></div>
        </div>
      </div>
      <div class="choose-many-section">
        <div class="choose-many-accordion-header" data-accordion="target" data-expanded="true">
          <span class="choose-many-accordion-arrow">▼</span>
          <span class="choose-many-label">${t('relation.dialog.chosen')} (<span class="cm-target-count">0</span>)</span>
          <span class="cm-feedback hidden"></span>
        </div>
        <div class="choose-many-accordion-body" data-accordion="target">
          ${selectionSearchHtml()}
          <div class="selection-relation-container choose-target-container" id="${dialogId}-target"></div>
        </div>
      </div>
    </div>
    <div class="filter-dialog-footer">
      ${buildNewButtonsHtml(allow_new, canNewFast)}
      <button class="btn btn-outline close-selection">${t('relation.common.cancel')}</button>
    </div>
  `;

  document.body.appendChild(overlay);
  document.body.appendChild(dialog);

  const sourceContainer = document.getElementById(`${dialogId}-source`);
  const targetContainer = document.getElementById(`${dialogId}-target`);

  const sourceSt = _deps.initRelationInstance(sourceContainer, relSource, { showJsonEditor: false, isNested: true });
  const targetSt = _deps.initRelationInstance(targetContainer, relTarget, { showJsonEditor: false, isNested: true });
  const originalOrder = new Map(relSource.items.map((row,i) => [row,i]));
  const sourceSection = dialog.querySelector('.choose-many-section');
  setupSelectionSearch(sourceSection, sourceSt);
  applyStructuralFilters(sourceSt, filters);

  if (allow_new || canNewFast) {
    setupNewButtons(dialog, sourceSt, st && st.relation, filters, function() {
      updateLabels();
    });
  }

  dialog.querySelectorAll('.choose-many-accordion-header').forEach(header => {
    header.tabIndex = 0;
    header.setAttribute('role', 'button');
    header.setAttribute('aria-expanded', 'true');
    header.addEventListener('keydown', e => { if (['Enter', ' '].includes(e.key)) { e.preventDefault(); header.click(); } });
    header.addEventListener('click', () => {
      const expanded = header.dataset.expanded === 'true';
      header.dataset.expanded = expanded ? 'false' : 'true';
      header.setAttribute('aria-expanded', header.dataset.expanded);
      const arrow = header.querySelector('.choose-many-accordion-arrow');
      if (arrow) arrow.textContent = expanded ? '▶' : '▼';
      const acc = header.dataset.accordion;
      const body = dialog.querySelector(`.choose-many-accordion-body[data-accordion="${acc}"]`);
      if (body) body.classList.toggle('hidden', expanded);
    });
  });

  const updateLabels = () => {
    const srcCount = dialog.querySelector('.cm-source-count');
    const tgtCount = dialog.querySelector('.cm-target-count');
    if (srcCount) srcCount.textContent = sourceSt.relation.items.length;
    if (tgtCount) tgtCount.textContent = targetSt.relation.items.length;
  };

  const showAlreadyExistsFeedback = () => {
    const feedbackEl = dialog.querySelector('.choose-many-accordion-header[data-accordion="target"] .cm-feedback');
    if (!feedbackEl) return;
    feedbackEl.textContent = t('relation.misc.already_in_list');
    feedbackEl.classList.remove('hidden');
    clearTimeout(feedbackEl._timer);
    feedbackEl._timer = setTimeout(() => feedbackEl.classList.add('hidden'), 2000);
  };

  const cleanup = () => {
    [sourceSt, targetSt].forEach(ist => {
      if (ist) {
        delete ist._onNewRecordSaved;
        relationInstances.delete(ist.uid);
        unregisterRelation(ist.uid);
      }
    });
    overlay.remove();
    dialog.remove();
  };

  const update = wireConfirmation(dialog, overlay, options, st.relation, () =>
    targetSt.relation.items.map((_, idx) => getSelectionRowId(targetSt, idx)).filter(id => id != null), cleanup);
  function add(rowIdx) {
    if (getSelectionRowId(sourceSt, rowIdx) == null) return;
    const item = sourceSt.relation.items[rowIdx];
    const idCol = getIdColumnIndex(sourceSt);
    if (idCol >= 0) {
      const itemId = item[idCol];
      const alreadyExists = targetSt.relation.items.some(r => r[idCol] === itemId);
      if (alreadyExists) { showAlreadyExistsFeedback(); return; }
    }
    sourceSt.relation.items.splice(rowIdx, 1);
    targetSt.relation.items.push(item);
    refresh();
  }
  function remove(rowIdx) {
    if (!targetSt.relation.items[rowIdx]) return;
    const [item] = targetSt.relation.items.splice(rowIdx, 1);
    sourceSt.relation.items.push(item);
    sourceSt.relation.items.sort((a,b) => (originalOrder.get(a) ?? Infinity) - (originalOrder.get(b) ?? Infinity));
    refresh();
  }
  function refresh() {
    for (const pane of [sourceSt,targetSt]) {
      setHighlightedRow(pane, null);
      const indices = pane.relation.items.map((_,i) => i);
      setFilteredIndices(pane, indices);
      setSortedIndices(pane, [...indices]);
      setSelectedRows(pane, new Set());
      _deps.applyFilters(pane);
      _deps.applySorting(pane);
      _deps.renderTable(pane);
    }
    updateLabels();
    update();
  }
  const targetSection = dialog.querySelectorAll('.choose-many-section')[1];
  setupSelectionSearch(targetSection, targetSt);
  for (const [section, container, instance, act] of [
    [sourceSection, sourceContainer, sourceSt, add], [targetSection, targetContainer, targetSt, remove]
  ]) {
    wireRowAction(container, act);
    setupSelectionKeyboardNav(section, container, instance, act, cleanup);
    const button = document.createElement('button');
    button.className = 'btn btn-outline';
    button.textContent = act === add ? t('relation.preview.move') : t('relation.common.remove');
    button.onclick = () => act(getHighlightedRow(instance));
    section.querySelector('.selection-search-bar').append(button);
  }
}
