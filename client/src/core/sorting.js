/**
 * @file core/sorting.js
 * @description Sorting engine for the relation builder. Provides multi-column sorting with
 * locale-aware string comparison via `Intl.Collator`, type-specific comparators for
 * numbers, dates, booleans, and the `number` kind (object-with-value pattern).
 * Also includes a drag-and-drop sort-panel dialog for user-configurable multi-criteria sorting.
 *
 * Pattern: Uses a `_deps` dependency-injection object set via `setSortingDeps()` to access
 * translation, rendering, date parsing, and UI functions from the main relation-builder
 * without circular imports.
 *
 * Potential issues:
 * - `compareValues` falls through to string collation for unknown types, which is safe
 *   but may produce unexpected ordering for complex object types.
 * - `buildCollator` creates a new `Intl.Collator` on every call; could be cached per
 *   options signature for performance in large datasets.
 * - The sort dialog's drag-and-drop reorder uses HTML5 drag events which may not work
 *   on all mobile browsers.
 */

import { state, getSortCriteria, setSortCriteria, getFilteredIndices, setSortedIndices } from './state.js';
import { logOperation } from './utils.js';
import { sortIndicesByManualOrder, buildManualOrderComparator } from './manual-order.js';

let _deps = {};

/**
 * Sets external dependencies used by the sorting module.
 * Must be called once during initialization before any sorting or dialog functions are used.
 * @param {Object} deps - Dependency map containing: t, getAttDateNumeric, filterByQuickSearch,
 *   getAttDisplayName, translateKind, closeAllMenus, renderTable, showToast
 */
export function setSortingDeps(deps) {
  _deps = deps;
}

/** @param {string} key - Translation key. @returns {string} Translated string or key as fallback. */
function t(key) { return _deps.t ? _deps.t(key) : key; }

/** @param {*} val - Date value to convert. @returns {number|null} Numeric timestamp for sorting. */
function getAttDateNumeric(val) { return _deps.getAttDateNumeric ? _deps.getAttDateNumeric(val) : null; }

/** @param {Object} st - Relation state. @param {number[]} indices - Row indices to filter. @returns {number[]} Filtered indices matching quick search. */
function filterByQuickSearch(st, indices) { return _deps.filterByQuickSearch ? _deps.filterByQuickSearch(st, indices) : indices; }

/** @param {Object} st - Relation state. @param {number} colIdx - Column index. @returns {string} Display name for the column. */
function getAttDisplayName(st, colIdx) { return _deps.getAttDisplayName ? _deps.getAttDisplayName(st, colIdx) : (st.columnNames ? st.columnNames[colIdx] : ''); }

/** @param {string} kind - Attribute kind key. @returns {string} Translated kind name. */
function translateKind(kind) { return _deps.translateKind ? _deps.translateKind(kind) : kind; }

/** Closes all open context/dropdown menus. */
function closeAllMenus() { if (_deps.closeAllMenus) _deps.closeAllMenus(); }

/** @param {Object} st - Relation state to re-render. */
function renderTable(st) { if (_deps.renderTable) _deps.renderTable(st); }

/** @param {string} msg - Toast message. @param {string} type - Toast type (info/success/error). @param {number} duration - Display duration in ms. */
function showToast(msg, type, duration) { if (_deps.showToast) _deps.showToast(msg, type, duration); }

/**
 * Resolves the comparison value and type for a single cell, transparently handling
 * derived/lookup (calculated) columns. For a derived column the raw row cell is empty,
 * so we evaluate it via the injected `resolveDerivedCell` and compare on the computed
 * value using its presentation type. Plain columns fall back to the raw cell + columnType.
 * @param {Object} st - Relation state.
 * @param {number} rowIdx - Row index in st.relation.items.
 * @param {number} colIdx - Column index.
 * @returns {{ value:*, type:string }}
 */
function resolveSortCell(st, rowIdx, colIdx) {
  const virtual = st._advancedSearchVirtualRows && st._advancedSearchVirtualRows.get(rowIdx);
  if (virtual) return { value: virtual.row[colIdx], type: st.columnTypes[colIdx] };
  if (_deps.resolveDerivedCell) {
    const r = _deps.resolveDerivedCell(st, rowIdx, colIdx);
    if (r) return { value: r.error ? null : r.value, type: r.type || st.columnTypes[colIdx] };
  }
  return { value: st.relation.items[rowIdx][colIdx], type: st.columnTypes[colIdx] };
}

function numberValue(value) {
  if (value && typeof value === 'object' && 'value' in value) return value.value;
  return typeof value === 'number' ? value : null;
}

/**
 * Applies multi-criteria sorting to the relation's filtered row indices.
 * Uses `getSortCriteria(st)` to retrieve the active sort criteria array. Each criterion
 * specifies a column index, direction ('asc'/'desc'), and optional collation options.
 * When no criteria are defined, the filtered indices are used as-is (preserving insertion order).
 * Also applies the quick-search filter before sorting.
 *
 * Mutates state via `setSortedIndices()` to store the resulting sorted index array.
 *
 * @param {Object} [st=state] - Relation state object. Defaults to the global singleton.
 */
export function applySorting(st = state) {
  let sortedIndices = [...getFilteredIndices(st)];

  sortedIndices = filterByQuickSearch(st, sortedIndices);

  if (getSortCriteria(st).length === 0) {
    sortIndicesByManualOrder(st, sortedIndices);
    setSortedIndices(st, sortedIndices);
    return;
  }

  const manualTieBreak = buildManualOrderComparator(st);
  sortedIndices.sort((a, b) => {
    for (const criterion of getSortCriteria(st)) {
      const cellA = resolveSortCell(st, a, criterion.column);
      const cellB = resolveSortCell(st, b, criterion.column);

      // Null placement is absolute, independent of the direction of present values.
      const missingA = (cellA.type === 'number' ? numberValue(cellA.value) : cellA.value) == null;
      const missingB = (cellB.type === 'number' ? numberValue(cellB.value) : cellB.value) == null;
      if (missingA && missingB) continue;
      if (missingA) return criterion.options?.nullsFirst ? -1 : 1;
      if (missingB) return criterion.options?.nullsFirst ? 1 : -1;

      const cmp = compareValues(cellA.value, cellB.value, cellA.type, criterion.options);
      if (cmp !== 0) return criterion.direction === 'desc' ? -cmp : cmp;
    }
    return manualTieBreak(a, b);
  });
  setSortedIndices(st, sortedIndices);
}

/**
 * Compares two cell values for sorting, dispatching to type-specific logic.
 *
 * Type handling:
 * - `int`, `float`, `range`: Numeric subtraction.
 * - `number`: Extracts `.value` from object-with-value pattern, then numeric subtraction.
 *   Falls back to 0 if either value is still an object after extraction (defensive).
 * - `boolean`: Converts to 0/1 for numeric comparison.
 * - `date`, `datetime`, `time`: Converts via `getAttDateNumeric()` for numeric comparison;
 *   falls back to string `localeCompare` if numeric conversion fails.
 * - All other types: Locale-aware string comparison via `buildCollator()`.
 *
 * Null/undefined handling: Nulls sort last by default, or first if `options.nullsFirst` is set.
 *
 * @param {*} a - First value.
 * @param {*} b - Second value.
 * @param {string} type - Column type/kind string.
 * @param {Object} [options] - Collation options (caseInsensitive, accentInsensitive,
 *   punctuationInsensitive, parseNumbers, nullsFirst).
 * @returns {number} Negative if a < b, positive if a > b, 0 if equal.
 */
export function compareValues(a, b, type, options) {
  const nullsFirst = options && options.nullsFirst;
  if (a === null || a === undefined) return b === null || b === undefined ? 0 : (nullsFirst ? -1 : 1);
  if (b === null || b === undefined) return nullsFirst ? 1 : -1;

  if (type === 'int' || type === 'float' || type === 'range') {
    return a - b;
  }
  if (type === 'number') {
    const va = numberValue(a);
    const vb = numberValue(b);
    if (va === null && vb === null) return 0;
    if (va === null) return nullsFirst ? -1 : 1;
    if (vb === null) return nullsFirst ? 1 : -1;
    if (typeof va === 'object' || typeof vb === 'object') return 0;
    return va - vb;
  }
  if (type === 'boolean') {
    return (a ? 1 : 0) - (b ? 1 : 0);
  }
  if (type === 'date' || type === 'datetime' || type === 'time') {
    const numA = getAttDateNumeric(a);
    const numB = getAttDateNumeric(b);
    if (numA !== null && numB !== null) return numA - numB;
    if (numA !== null) return -1;
    if (numB !== null) return 1;
    return String(a).localeCompare(String(b));
  }
  return buildCollator(options).compare(String(a), String(b));
}

/**
 * Builds an `Intl.Collator` instance configured for locale-aware string comparison.
 * Supports toggleable sensitivity options and numeric string parsing.
 *
 * Default behavior (all options default to `true` unless explicitly set to `false`):
 * - Case insensitive (A = a)
 * - Accent insensitive (é = e)
 * - Punctuation insensitive
 * - Numeric parsing enabled ("file2" < "file10")
 *
 * Uses locale `'und'` (undetermined) to avoid locale-specific ordering quirks.
 *
 * Note: A new Collator is instantiated on every call. For performance-sensitive scenarios
 * (sorting thousands of rows), consider caching by options hash.
 *
 * @param {Object} [options] - Collation options.
 * @param {boolean} [options.caseInsensitive=true] - Ignore case differences.
 * @param {boolean} [options.accentInsensitive=true] - Ignore accent/diacritic differences.
 * @param {boolean} [options.punctuationInsensitive=true] - Ignore punctuation.
 * @param {boolean} [options.parseNumbers=true] - Parse embedded numbers for natural sort.
 * @returns {Intl.Collator} Configured collator instance.
 */
export function buildCollator(options) {
  const opts = options || {};
  const caseInsensitive = opts.caseInsensitive !== false;
  const accentInsensitive = opts.accentInsensitive !== false;
  const punctuationInsensitive = opts.punctuationInsensitive !== false;
  const parseNumbers = opts.parseNumbers !== false;

  let sensitivity = 'variant';
  if (caseInsensitive && accentInsensitive) sensitivity = 'base';
  else if (caseInsensitive) sensitivity = 'accent';
  else if (accentInsensitive) sensitivity = 'case';

  return new Intl.Collator('und', {
    sensitivity,
    numeric: parseNumbers,
    ignorePunctuation: punctuationInsensitive
  });
}

/**
 * Opens the multi-criteria sort panel dialog. Allows users to:
 * - Add/remove sort criteria
 * - Select column and direction (ASC/DESC) for each criterion
 * - Toggle collation options per criterion (case, accent, punctuation sensitivity, numeric parsing, nulls-first)
 * - Reorder criteria via drag-and-drop
 * - View an info help overlay explaining each option
 *
 * The dialog operates on a deep-cloned copy of the current sort criteria. Changes are only
 * applied to the relation state when the user clicks "Apply", at which point the criteria
 * are committed, a log entry is recorded, and the table is re-rendered.
 *
 * UI structure: Uses the `export-dialog` CSS pattern (header/body/footer) with an overlay.
 * Each criterion row is a draggable element with column select, direction select, remove button,
 * and a row of checkbox options.
 *
 * The "Add" button picks the first unused column as default. The column dropdown respects
 * `show_id` and `show_column_kind` relation options for display.
 *
 * Note: Text-specific options (case, accent, punctuation sensitivity) are visually disabled
 * for non-text column types via the `disabled` attribute and reduced opacity.
 *
 * @param {Object} st - Relation state object containing columnNames, columnTypes, rel_options,
 *   relation.items, and current sort criteria.
 */
export function showSortPanelDialog(st) {
  closeAllMenus();

  const criteria = JSON.parse(JSON.stringify(getSortCriteria(st)));

  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay';
  overlay.style.zIndex = '100001';

  const dialog = document.createElement('div');
  dialog.className = 'export-dialog';
  dialog.style.width = 'min(700px, calc(100vw - 16px))';
  dialog.style.maxWidth = 'calc(100vw - 16px)';
  dialog.style.minWidth = '0';

  /**
   * Renders (or re-renders) the list of sort criteria rows inside the dialog.
   * Rebuilds the entire HTML content of `.sort-panel-list`, then re-attaches all event
   * listeners for selects, checkboxes, remove buttons, and drag-and-drop reordering.
   * Called on initial render and after any structural change (add, remove, reorder, column change).
   */
  function renderCriteriaList() {
    const listEl = dialog.querySelector('.sort-panel-list');
    if (!listEl) return;
    if (criteria.length === 0) {
      listEl.innerHTML = `<div class="sort-panel-empty">${t('relation.sort.no_criteria')}</div>`;
      return;
    }
    const showId = st.rel_options.show_id;
    const showKind = st.rel_options.show_column_kind;
    listEl.innerHTML = criteria.map((c, idx) => {
      const opts = c.options || {};
      const colType = st.columnTypes[c.column];
      const isTextType = colType === 'string' || colType === 'textarea' || colType === 'select';
      const disabledAttr = isTextType ? '' : 'disabled';
      const disabledStyle = isTextType ? '' : 'opacity:0.4;';
      return `
        <div class="sort-panel-row" draggable="true" data-sort-idx="${idx}" data-testid="sort-panel-row-${idx}">
          <span class="cv-drag-handle" style="cursor:grab;margin-right:6px;">☰</span>
          <select class="sort-panel-col-select" data-sort-idx="${idx}" data-testid="sort-panel-col-${idx}">
            ${st.columnNames.map((n, i) => {
              if (st.columnTypes[i] === 'id' && !showId) return '';
              const displayName = getAttDisplayName(st, i);
              const kindSuffix = showKind ? ' (' + translateKind(st.columnTypes[i]) + ')' : '';
              return `<option value="${i}" ${i === c.column ? 'selected' : ''}>${displayName}${kindSuffix}</option>`;
            }).join('')}
          </select>
          <select class="sort-panel-dir-select" data-sort-idx="${idx}" data-testid="sort-panel-dir-${idx}">
            <option value="asc" ${c.direction === 'asc' ? 'selected' : ''}>ASC ↑</option>
            <option value="desc" ${c.direction === 'desc' ? 'selected' : ''}>DESC ↓</option>
          </select>
          <button class="btn btn-outline sort-panel-remove" data-sort-idx="${idx}" title="${t('relation.sort.remove_criterion')}" style="padding:2px 6px;font-size:12px;" data-testid="sort-panel-remove-${idx}">✕</button>
          <div class="sort-panel-options" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;width:100%;">
            <label style="font-size:11px;display:flex;align-items:center;gap:3px;${disabledStyle}"><input type="checkbox" class="sort-opt-case" data-sort-idx="${idx}" ${opts.caseInsensitive !== false ? 'checked' : ''} ${disabledAttr} data-testid="sort-opt-case-${idx}"> ${t('relation.sort.case_insensitive')}</label>
            <label style="font-size:11px;display:flex;align-items:center;gap:3px;${disabledStyle}"><input type="checkbox" class="sort-opt-accent" data-sort-idx="${idx}" ${opts.accentInsensitive !== false ? 'checked' : ''} ${disabledAttr} data-testid="sort-opt-accent-${idx}"> ${t('relation.sort.accent_insensitive')}</label>
            <label style="font-size:11px;display:flex;align-items:center;gap:3px;${disabledStyle}"><input type="checkbox" class="sort-opt-punct" data-sort-idx="${idx}" ${opts.punctuationInsensitive !== false ? 'checked' : ''} ${disabledAttr} data-testid="sort-opt-punct-${idx}"> ${t('relation.sort.punct_insensitive')}</label>
            <label style="font-size:11px;display:flex;align-items:center;gap:3px;"><input type="checkbox" class="sort-opt-num" data-sort-idx="${idx}" ${opts.parseNumbers !== false ? 'checked' : ''} data-testid="sort-opt-num-${idx}"> ${t('relation.sort.parse_numbers')}</label>
            <label style="font-size:11px;display:flex;align-items:center;gap:3px;"><input type="checkbox" class="sort-opt-nulls-first" data-sort-idx="${idx}" ${opts.nullsFirst ? 'checked' : ''} data-testid="sort-opt-nulls-first-${idx}"> ${t('relation.sort.nulls_first')}</label>
          </div>
        </div>`;
    }).join('');

    listEl.querySelectorAll('.sort-panel-col-select').forEach(sel => {
      sel.addEventListener('change', e => {
        const idx = parseInt(e.target.dataset.sortIdx);
        criteria[idx].column = parseInt(e.target.value);
        renderCriteriaList();
      });
    });
    listEl.querySelectorAll('.sort-panel-dir-select').forEach(sel => {
      sel.addEventListener('change', e => {
        const idx = parseInt(e.target.dataset.sortIdx);
        criteria[idx].direction = e.target.value;
      });
    });
    listEl.querySelectorAll('.sort-panel-remove').forEach(btn => {
      btn.addEventListener('click', e => {
        const idx = parseInt(e.target.dataset.sortIdx);
        criteria.splice(idx, 1);
        renderCriteriaList();
      });
    });
    listEl.querySelectorAll('.sort-opt-case').forEach(cb => {
      cb.addEventListener('change', e => {
        const idx = parseInt(e.target.dataset.sortIdx);
        if (!criteria[idx].options) criteria[idx].options = {};
        criteria[idx].options.caseInsensitive = e.target.checked;
      });
    });
    listEl.querySelectorAll('.sort-opt-accent').forEach(cb => {
      cb.addEventListener('change', e => {
        const idx = parseInt(e.target.dataset.sortIdx);
        if (!criteria[idx].options) criteria[idx].options = {};
        criteria[idx].options.accentInsensitive = e.target.checked;
      });
    });
    listEl.querySelectorAll('.sort-opt-punct').forEach(cb => {
      cb.addEventListener('change', e => {
        const idx = parseInt(e.target.dataset.sortIdx);
        if (!criteria[idx].options) criteria[idx].options = {};
        criteria[idx].options.punctuationInsensitive = e.target.checked;
      });
    });
    listEl.querySelectorAll('.sort-opt-num').forEach(cb => {
      cb.addEventListener('change', e => {
        const idx = parseInt(e.target.dataset.sortIdx);
        if (!criteria[idx].options) criteria[idx].options = {};
        criteria[idx].options.parseNumbers = e.target.checked;
      });
    });
    listEl.querySelectorAll('.sort-opt-nulls-first').forEach(cb => {
      cb.addEventListener('change', e => {
        const idx = parseInt(e.target.dataset.sortIdx);
        if (!criteria[idx].options) criteria[idx].options = {};
        criteria[idx].options.nullsFirst = e.target.checked;
      });
    });

    let dragIdx = null;
    listEl.querySelectorAll('.sort-panel-row').forEach(row => {
      row.addEventListener('dragstart', e => {
        dragIdx = parseInt(row.dataset.sortIdx);
        row.style.opacity = '0.5';
        e.dataTransfer.effectAllowed = 'move';
      });
      row.addEventListener('dragend', () => {
        row.style.opacity = '1';
        dragIdx = null;
        listEl.querySelectorAll('.sort-panel-row').forEach(r => r.classList.remove('cv-drag-over'));
      });
      row.addEventListener('dragover', e => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        row.classList.add('cv-drag-over');
      });
      row.addEventListener('dragleave', () => {
        row.classList.remove('cv-drag-over');
      });
      row.addEventListener('drop', e => {
        e.preventDefault();
        const dropIdx = parseInt(row.dataset.sortIdx);
        if (dragIdx !== null && dragIdx !== dropIdx) {
          const moved = criteria.splice(dragIdx, 1)[0];
          criteria.splice(dropIdx, 0, moved);
          renderCriteriaList();
        }
        row.classList.remove('cv-drag-over');
      });
    });
  }

  dialog.innerHTML = `
    <div class="export-dialog-header">
      <h3>${t('relation.sort.title')}</h3>
      <span class="info-badge sort-info-badge" style="cursor:pointer;margin-left:auto;margin-right:8px;font-size:14px;" data-testid="sort-info-badge">ⓘ</span>
      <button class="btn btn-outline export-close">✕</button>
    </div>
    <div class="export-dialog-body" style="padding:12px;">
      <div class="sort-panel-list" style="display:flex;flex-direction:column;gap:8px;max-height:400px;overflow-y:auto;"></div>
      <div style="margin-top:10px;">
        <button class="btn btn-outline sort-panel-add" style="font-size:12px;" data-testid="sort-panel-add">${t('relation.sort.add_criterion')}</button>
        <button class="btn btn-outline sort-panel-clear-all" style="font-size:12px;margin-left:6px;" data-testid="sort-panel-clear-all">✕ ${t('relation.sort.clear_all')}</button>
      </div>
    </div>
    <div class="export-dialog-footer">
      <button class="btn btn-outline export-cancel" data-testid="sort-panel-cancel">${t('relation.common.cancel')}</button>
      <button class="btn btn-primary sort-panel-apply" data-testid="sort-panel-apply">${t('relation.common.apply')}</button>
    </div>
  `;

  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  renderCriteriaList();

  const closeDialog = () => overlay.remove();
  overlay.addEventListener('click', e => { if (e.target === overlay) closeDialog(); });
  dialog.querySelector('.export-close').addEventListener('click', closeDialog);
  dialog.querySelector('.export-cancel').addEventListener('click', closeDialog);

  dialog.querySelector('.sort-info-badge').addEventListener('click', (e) => {
    e.stopPropagation();
    const existing = document.querySelector('.sort-help-overlay');
    if (existing) existing.remove();
    const helpOverlay = document.createElement('div');
    helpOverlay.className = 'hierarchy-help-overlay sort-help-overlay';
    const helpDialog = document.createElement('div');
    helpDialog.className = 'hierarchy-help-dialog';
    helpDialog.style.maxWidth = '560px';
    helpDialog.innerHTML = `
      <h3>${t('relation.sort.info_title')}</h3>
      <div class="hierarchy-help-section">
        <div class="hierarchy-help-item"><span class="hierarchy-help-icon">📊</span><div><p>${t('relation.sort.info_purpose')}</p></div></div>
        <div class="hierarchy-help-item"><span class="hierarchy-help-icon">↕️</span><div><p>${t('relation.sort.info_asc_desc')}</p></div></div>
        <div class="hierarchy-help-item"><span class="hierarchy-help-icon">🔢</span><div><p>${t('relation.sort.info_multi_criteria')}</p></div></div>
        <div class="hierarchy-help-item"><span class="hierarchy-help-icon">☰</span><div><p>${t('relation.sort.info_drag_drop')}</p></div></div>
        <div class="hierarchy-help-item"><span class="hierarchy-help-icon">Aa</span><div><p>${t('relation.sort.info_case')}</p></div></div>
        <div class="hierarchy-help-item"><span class="hierarchy-help-icon">éè</span><div><p>${t('relation.sort.info_accent')}</p></div></div>
        <div class="hierarchy-help-item"><span class="hierarchy-help-icon">.,!</span><div><p>${t('relation.sort.info_punct')}</p></div></div>
        <div class="hierarchy-help-item"><span class="hierarchy-help-icon">#</span><div><p>${t('relation.sort.info_parse_num')}</p></div></div>
        <div class="hierarchy-help-item"><span class="hierarchy-help-icon">∅</span><div><p>${t('relation.sort.info_nulls')}</p></div></div>
        <div class="hierarchy-help-item"><span class="hierarchy-help-icon">⚠️</span><div><p>${t('relation.sort.info_disabled_note')}</p></div></div>
      </div>
      <button class="btn-close-dialog">${t('relation.hierarchy.got_it')}</button>
    `;
    helpOverlay.appendChild(helpDialog);
    helpOverlay.addEventListener('click', (ev) => { if (ev.target === helpOverlay) helpOverlay.remove(); });
    helpDialog.querySelector('.btn-close-dialog').addEventListener('click', () => helpOverlay.remove());
    document.body.appendChild(helpOverlay);
  });

  dialog.querySelector('.sort-panel-add').addEventListener('click', () => {
    const usedCols = new Set(criteria.map(c => c.column));
    let nextCol = 0;
    for (let i = 0; i < st.columnNames.length; i++) {
      if (!usedCols.has(i) && !(st.columnTypes[i] === 'id' && !st.rel_options.show_id)) { nextCol = i; break; }
    }
    criteria.push({
      column: nextCol,
      direction: 'asc',
      options: { caseInsensitive: true, accentInsensitive: true, punctuationInsensitive: true, parseNumbers: true }
    });
    renderCriteriaList();
  });

  dialog.querySelector('.sort-panel-clear-all').addEventListener('click', () => {
    criteria.length = 0;
    renderCriteriaList();
  });

  dialog.querySelector('.sort-panel-apply').addEventListener('click', () => {
    setSortCriteria(st, criteria);
    const logCriteria = criteria.map(c => ({
      column: st.columnNames[c.column],
      direction: c.direction,
      options: c.options || {}
    }));
    logOperation(st, { op: 'sort_panel', criteria: logCriteria });
    renderTable(st);
    closeDialog();
  });
}
