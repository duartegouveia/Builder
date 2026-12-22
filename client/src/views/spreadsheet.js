/**
 * @module views/spreadsheet
 * @description The "Folha de Cálculo" (Spreadsheet) view for the Relation Builder.
 *
 * This view deliberately REUSES the Table view's rendering machinery
 * ({@link module:views/table.renderTable}) — sorting, filtering, grouping, column
 * resize, footer totals and pagination all come for free by pointing renderTable
 * at the spreadsheet container (`st._gridRenderOpts`). On top of that grid this
 * module layers the spreadsheet ergonomics:
 *
 *   - A column-letter header row (A, B, C ...) and row numbers that follow the
 *     CURRENT SORT ORDER (so A1 references line up with what the user sees).
 *   - Dual cell addressing: A1 and L#C# (Linha/Coluna, R1C1-style), toggled in the
 *     toolbar; every data cell carries both as `data-a1` / `data-lc`.
 *   - A formula bar that, for a per-column formula column, edits the COLUMN formula
 *     (auto-propagated to every row); for a plain editable cell, edits that cell.
 *   - Range selection with keyboard + mouse, copy/paste as TSV (Excel-compatible).
 *   - Inline edit with a popup (row dialog) fallback for non-scalar cells.
 *   - "Add formula column" action.
 *
 * Per-column formulas live on the att's derived config (`mode:'spreadsheet'`); the
 * engine ({@link module:core/spreadsheet-engine}) evaluates them, so computed cells
 * are read-only in every view.
 *
 * Host-owned helpers are injected via {@link setSpreadsheetDeps} to avoid an import
 * cycle with the relation-builder entry module.
 */

import { ownedElement } from './view-scope.js';
import { state, getCurrentView, getCurrentPage, getPageSize, getSortedIndices, getUiState } from '../core/state.js';
import { getActiveNumberSeparators, getNumberConfig, isNumberContinuous, isNumberAttColumn } from '../core/validation.js';
import { renderTable } from './table.js';
import {
  buildAddressModel,
  columnNumberToLetter,
  cellToA1,
  cellToLC,
  getCellValue,
  pageRowOffset,
  validateSpreadsheetFormula,
  formatSpreadsheetFormulaError,
  clearSpreadsheetParserCache,
  lowerSameRowReferencesToAttributeKeys,
  projectFormulaToDisplayNotation
} from '../core/spreadsheet-engine.js';
import {
  getDerivedRecordOverride,
  setDerivedRecordOverride,
  removeDerivedRecordOverride,
  getStableRecordIdForRow
} from '../core/derived.js';
import { getRowId, logOperation, escapeHtml } from '../core/utils.js';
import { getAssociationForeignKey } from '../core/associations.js';
import { checkPermission as rbacCheckPermission } from '../core/rbac.js';

/** @type {Object} Injected dependency container populated by setSpreadsheetDeps. */
let _deps = {};

/**
 * @const {string[]} A curated list of CSS named colors offered as autocomplete
 * suggestions in the text/fill color name inputs. Any valid CSS color string the
 * user types is accepted; this list is only the convenience dropdown.
 */
const SS_NAMED_COLORS = [
  'black', 'white', 'gray', 'silver', 'red', 'maroon', 'orange', 'gold', 'yellow',
  'olive', 'lime', 'green', 'teal', 'cyan', 'aqua', 'turquoise', 'blue', 'navy',
  'indigo', 'purple', 'violet', 'magenta', 'pink', 'brown', 'beige', 'ivory',
  'lavender', 'coral', 'salmon', 'tomato', 'crimson', 'khaki', 'tan', 'chocolate',
  'transparent'
];

/**
 * Injects host-owned dependencies.
 * Expected: { getVisibleColumnIndices, getAtt, resolveDerivedCell, isDerivedColumn,
 *   showToast, showRowEditDialog, addFormulaColumn, clearDerivedCache }.
 * @param {Object} deps
 */
export function setSpreadsheetDeps(deps) {
  _deps = { ..._deps, ...(deps || {}) };
}

/** @private i18n with pt/en fallback (modules pass fallbacks per project convention). */
function t(key, fallback) {
  const fn = (typeof window !== 'undefined' && window.t) ? window.t : null;
  const v = fn ? fn(key) : null;
  if (v && v !== key) return v;
  return fallback != null ? fallback : key;
}

/** @private Formatted i18n helper with placeholder fallback. */
function tf(key, params, fallback) {
  const fn = (typeof window !== 'undefined' && window.tf) ? window.tf : null;
  const v = fn ? fn(key, params) : null;
  if (v && v !== key) return v;
  let out = fallback != null ? fallback : key;
  if (params && typeof params === 'object') {
    for (const [k, val] of Object.entries(params)) {
      out = out.replace(new RegExp('\\{' + k + '\\}', 'g'), String(val ?? ''));
    }
  }
  return out;
}

const DIALOG_SELECTOR = '[role="dialog"],.modal,.modal-overlay,.selection-dialog,.confirm-dialog-overlay,.generic-dialog-overlay';
const EDITABLE_SELECTOR = 'input,textarea,select,[contenteditable="true"],[contenteditable=""],.ss-inline-editor';

/** @private Scalar column types that support quick inline editing in the grid. */
const INLINE_EDITABLE_TYPES = new Set([
  'string', 'text', 'number', 'int', 'integer', 'float', 'decimal', 'currency',
  'percent', 'date', 'datetime', 'time', 'email', 'url', 'phone', 'tel',
  'boolean', 'select', 'radio', 'textarea', 'range', 'password', 'search',
  'color', 'guid', 'ulid', 'fid', 'isbn', 'credit_card', 'bank_account',
  'regular_expression', 'code'
]);

/** @private Resolves the spreadsheet root + scope element for a relation state. */
function getScope(st) {
  if (st.container) return ownedElement(st.container, '.view-spreadsheet');
  return typeof document !== 'undefined' ? (document.querySelector('.view-spreadsheet') || null) : null;
}

/** @private Resolves the focusable grid container inside the spreadsheet root. */
function getGridContainer(root) {
  return root ? root.querySelector('.spreadsheet-table-container') : null;
}

/**
 * Unmounts spreadsheet-level listeners (clipboard, keyboard, drag) for a relation
 * state. Called when leaving the Spreadsheet view or when the grid DOM is replaced.
 * @param {Object} [st=state] - Relation state.
 */
export function unmountSpreadsheet(st = state) {
  if (!st || !st._ssMount) return;
  const mount = st._ssMount;
  st._ssMount = null;
  st._ssClipboardWired = false;
  st._ssKbdWired = false;
  if (mount.dragCleanup) {
    try { mount.dragCleanup(); } catch (_) {}
  }
  if (mount.cleanup) {
    try { mount.cleanup(); } catch (_) {}
  }
}

/**
 * Renders the Spreadsheet view: draws the reused grid into the spreadsheet
 * container, then decorates it (letters, row numbers, addresses, selection) and
 * (re)builds the toolbar / formula bar.
 * @param {Object} [st=state] - Relation state.
 */
export function renderSpreadsheet(st = state) {
  const root = getScope(st);
  if (!root) return;

  const gridContainer = getGridContainer(root);
  const prevActiveEl = typeof document !== 'undefined' ? document.activeElement : null;
  const shouldRestoreFocus = !prevActiveEl ||
    prevActiveEl === document.body ||
    prevActiveEl === document.documentElement ||
    (gridContainer && gridContainer.contains(prevActiveEl));

  st._ssNotation = st._ssNotation || 'a1';
  if (!st._ssSel) st._ssSel = null;

  // Render the grid into the spreadsheet container using the shared table engine.
  const prevOpts = st._gridRenderOpts;
  st._gridRenderOpts = { containerSelector: '.spreadsheet-table-container', spreadsheet: true };
  try {
    renderTable(st);
  } finally {
    st._gridRenderOpts = prevOpts || null;
  }

  if (gridContainer && !gridContainer.hasAttribute('tabindex')) {
    gridContainer.tabIndex = 0;
  }

  decorateGrid(st, root);
  renderToolbar(st, root, true);
  reconcileSelectionAfterRender(st, root, shouldRestoreFocus);
  mountSpreadsheetListeners(st, root);
}

/** @private Session-only identity for rows without a persistent ID. */
const sessionRowIds = new WeakMap();
let nextSessionRowId = 1;

/**
 * @private Returns an identity token for a relation row. Persistent IDs survive
 * row replacement; ID-less rows use their stable array reference for this session.
 */
function getStableRowIdentity(st, rowIdx) {
  const row = st.relation && st.relation.items && st.relation.items[rowIdx];
  if (!row) return null;
  const id = getRowId(st, row);
  if (id !== null && id !== undefined) {
    return 'id:' + typeof id + ':' + String(id);
  }
  if ((typeof row !== 'object' && typeof row !== 'function') || row === null) return null;
  let sessionId = sessionRowIds.get(row);
  if (!sessionId) {
    sessionId = 'session:' + nextSessionRowId++;
    sessionRowIds.set(row, sessionId);
  }
  return sessionId;
}

/** @private Records row/column identities for the live selection coordinates. */
function captureSelectionIdentity(st) {
  const sel = st._ssSel;
  if (!sel || !st._ssActive) {
    st._ssSelIdentity = null;
    return;
  }
  const endpoint = (r, c) => {
    const td = cellNodeAt(st, r, c);
    if (!td) return null;
    const rowIdx = parseInt(td.closest('tr').dataset.rowIdx, 10);
    const colIdx = parseInt(td.dataset.col, 10);
    return {
      rowKey: getStableRowIdentity(st, rowIdx),
      colKey: st.columnNames[colIdx]
    };
  };
  st._ssSelIdentity = {
    start: endpoint(sel.r1, sel.c1),
    end: endpoint(sel.r2, sel.c2)
  };
}

/** @private Converts a visible DOM cell to the stable identity used for writes. */
function identityForCell(st, td) {
  if (!td) return null;
  const rowIdx = parseInt(td.closest('tr').dataset.rowIdx, 10);
  const colIdx = parseInt(td.dataset.col, 10);
  return {
    rowKey: getStableRowIdentity(st, rowIdx),
    colKey: st.columnNames[colIdx]
  };
}

/**
 * @private Reattaches selection to the same row and column after a table redraw.
 * Current row/column coordinates are recalculated from the newly rendered page;
 * missing active targets clear the selection and formula bar.
 */
function reconcileSelectionAfterRender(st, root, shouldRestoreFocus = true) {
  const act = st._ssActive;
  if (!act) {
    st._ssSel = null;
    st._ssSelIdentity = null;
    applySelectionStyles(st, root);
    refreshFormulaBar(st, root);
    return;
  }

  // Upgrade selections created before stable identities were recorded.
  if (!act.rowKey && Number.isInteger(act.rowIdx)) {
    act.rowKey = getStableRowIdentity(st, act.rowIdx);
  }
  if (!act.colKey && Number.isInteger(act.colIdx)) {
    act.colKey = st.columnNames[act.colIdx];
  }

  const table = root && root.querySelector('.spreadsheet-table-container .spreadsheet-table');
  const visibleHeader = table && Array.from(table.querySelectorAll('thead .relation-th-sortable'))
    .find((th) => st.columnNames[parseInt(th.dataset.col, 10)] === act.colKey && !th.classList.contains('hidden'));
  const activeRow = table && Array.from(table.querySelectorAll('tbody tr[data-row-idx]'))
    .find((tr) => getStableRowIdentity(st, parseInt(tr.dataset.rowIdx, 10)) === act.rowKey);
  const activeCell = activeRow && visibleHeader
    ? Array.from(activeRow.querySelectorAll('td.ss-cell'))
      .find((td) => st.columnNames[parseInt(td.dataset.col, 10)] === act.colKey)
    : null;

  if (!activeCell) {
    st._ssActive = null;
    st._ssSel = null;
    st._ssSelIdentity = null;
    applySelectionStyles(st, root);
    refreshFormulaBar(st, root);
    return;
  }

  const setCoords = (identity) => {
    if (!identity || !identity.rowKey || !identity.colKey) return null;
    const colIdx = st.columnNames.indexOf(identity.colKey);
    const header = colIdx >= 0 && table.querySelector(`thead .relation-th-sortable[data-col="${colIdx}"]`);
    if (!header || header.classList.contains('hidden')) return null;
    const row = Array.from(table.querySelectorAll('tbody tr[data-row-idx]'))
      .find((tr) => getStableRowIdentity(st, parseInt(tr.dataset.rowIdx, 10)) === identity.rowKey);
    if (!row) return null;
    const cell = Array.from(row.querySelectorAll('td.ss-cell'))
      .find((td) => st.columnNames[parseInt(td.dataset.col, 10)] === identity.colKey);
    if (!cell) return null;
    return {
      r: parseInt(cell.dataset.ssRow, 10),
      c: parseInt(cell.dataset.ssCol, 10),
      rowIdx: parseInt(row.dataset.rowIdx, 10),
      colIdx: parseInt(cell.dataset.col, 10)
    };
  };

  const activeCoords = {
    r: parseInt(activeCell.dataset.ssRow, 10),
    c: parseInt(activeCell.dataset.ssCol, 10),
    rowIdx: parseInt(activeRow.dataset.rowIdx, 10),
    colIdx: parseInt(activeCell.dataset.col, 10)
  };
  st._ssActive = { ...activeCoords, rowKey: act.rowKey, colKey: act.colKey };

  const selected = st._ssSelIdentity;
  const start = selected && setCoords(selected.start);
  const end = selected && setCoords(selected.end);
  if (start && end) {
    st._ssSel = { r1: start.r, c1: start.c, r2: end.r, c2: end.c };
  } else {
    st._ssSel = { r1: activeCoords.r, c1: activeCoords.c, r2: activeCoords.r, c2: activeCoords.c };
    st._ssSelIdentity = {
      start: { rowKey: act.rowKey, colKey: act.colKey },
      end: { rowKey: act.rowKey, colKey: act.colKey }
    };
  }

  applySelectionStyles(st, root);
  refreshFormulaBar(st, root);
  if (shouldRestoreFocus) {
    activeCell.focus({ preventScroll: true });
  }
}

/**
 * @private Adds the column-letter header row, row numbers (sort order) and per-cell
 * A1 / L#C# addresses, and attaches selection + edit handlers (event-delegated).
 */
function decorateGrid(st, root) {
  const table = root.querySelector('.spreadsheet-table-container .spreadsheet-table');
  if (!table) return;

  const thead = table.querySelector('thead');
  const headerRow = thead?.querySelector('.relation-th-index')?.closest('tr') || thead?.querySelector('tr');
  if (!headerRow) return;

  // Force the index (row-number) column visible — the spreadsheet always needs it.
  headerRow.querySelectorAll('.relation-th-index.hidden').forEach((th) => th.classList.remove('hidden'));

  // Build (or rebuild) the column-letter row.
  const existingLetterRow = thead.querySelector('.ss-letter-row');
  if (existingLetterRow) existingLetterRow.remove();
  const letterRow = document.createElement('tr');
  letterRow.className = 'ss-letter-row';
  const model = buildAddressModel(st);
  const addressCol = idx => model.letterCols.indexOf(idx)+1;
  let letterIdx = 0;
  Array.from(headerRow.children).forEach((th) => {
    const cell = document.createElement('th');
    if (th.classList.contains('relation-th-sortable')) {
      letterIdx += 1;
      const c = letterIdx;
      cell.className = 'ss-col-letter' + (th.classList.contains('hidden') ? ' hidden' : '');
      cell.dataset.addressCol = addressCol(Number(th.dataset.col)) || c;
      cell.textContent = columnHeaderLabel(st, Number(cell.dataset.addressCol));
      cell.dataset.ssCol = c;
      // Clicking a column header selects the whole column (shift extends).
      cell.addEventListener('click', (e) => selectColumn(st, c, e.shiftKey));
    } else {
      cell.className = 'ss-corner';
    }
    letterRow.appendChild(cell);
  });
  thead.insertBefore(letterRow, headerRow);

  // Row numbers (current sort-order position) + per-cell addresses.
  const tbody = table.querySelector('tbody');
  if (tbody) {
    const start = pageRowOffset(getPageSize(st), getCurrentPage(st));
    const rows = Array.from(tbody.querySelectorAll(':scope > tr')).filter((tr) => tr.dataset.rowIdx !== undefined);
    const heights = getRowHeights(st);
    const formats = getCellFormats(st);
    rows.forEach((tr, i) => {
      const R = start + i + 1;
      const rowIdx = parseInt(tr.dataset.rowIdx, 10);
      tr.dataset.ssRow = R;
      const idxTd = tr.querySelector('.relation-td-index');
      if (idxTd) {
        idxTd.classList.remove('hidden');
        idxTd.textContent = R;
        // Clicking a row header selects the whole row (shift extends).
        idxTd.addEventListener('click', (e) => selectRow(st, R, e.shiftKey));
        idxTd.addEventListener('contextmenu', (e) => {
          if (!_deps.showRowMenuForInstance) return;
          e.preventDefault();
          e.stopPropagation();
          selectRow(st, R, false);
          _deps.showRowMenuForInstance(st, rowIdx, e.clientX, e.clientY);
        });
        // Row-resize handle (heights persist per relation row in view state).
        const handle = document.createElement('div');
        handle.className = 'ss-row-resize';
        handle.dataset.testid = `ss-row-resize-${rowIdx}`;
        handle.addEventListener('mousedown', (e) => startRowResize(e, st, tr, rowIdx));
        idxTd.appendChild(handle);
      }
      if (heights[rowIdx]) tr.style.height = heights[rowIdx] + 'px';
      let C = 0;
      tr.querySelectorAll('td[data-col]').forEach((td) => {
        C += 1;
        const colIdx = parseInt(td.dataset.col, 10);
        td.dataset.ssRow = R;
        td.dataset.ssCol = C;
        td.dataset.a1 = cellToA1(R, addressCol(colIdx));
        td.dataset.lc = cellToLC(R, addressCol(colIdx));
        td.classList.add('ss-cell');
        td.tabIndex = -1;
        td.title = st._ssNotation === 'lc' ? td.dataset.lc : td.dataset.a1;
        applyCellFormat(st, td, formats[rowIdx + ':' + colIdx]);
      });
    });
  }

  wireGridInteractions(st, table);
}

/**
 * @private Wires mouse selection + double-click edit on the grid (event-delegated,
 * re-bound each render since the table DOM is rebuilt).
 */
function wireGridInteractions(st, table) {
  const tbody = table.querySelector('tbody');
  if (!tbody) return;

  let dragging = false;
  let activeDragCleanup = null;
  const stopDrag = () => {
    dragging = false;
    if (activeDragCleanup) {
      activeDragCleanup();
      activeDragCleanup = null;
      if (st._ssMount) st._ssMount.dragCleanup = null;
    }
  };

  tbody.addEventListener('mousedown', (e) => {
    if (e.target.closest('.ss-inline-editor')) return;
    const auditTd = e.target.closest('td.relation-td-audit');
    if (auditTd) {
      const root = getScope(st);
      const reasonEl = root && root.querySelector('.ss-readonly-reason');
      const editInFormBtn = root && root.querySelector('.ss-edit-in-form-btn');
      const reason = t('relation.spreadsheet.readonly_audit', 'Audit fields are read-only');
      auditTd.dataset.readonlyReason = reason;
      if (reasonEl) {
        reasonEl.textContent = reason;
        reasonEl.dataset.reasonCode = 'audit';
        reasonEl.classList.remove('ss-hidden');
      }
      if (editInFormBtn) editInFormBtn.classList.add('ss-hidden');
      return;
    }
    const td = e.target.closest('td.ss-cell');
    if (!td) return;
    clearPasteErrorStyles(getScope(st));
    const r = parseInt(td.dataset.ssRow, 10);
    const c = parseInt(td.dataset.ssCol, 10);
    if (e.shiftKey && st._ssSel) {
      st._ssSel.r2 = r;
      st._ssSel.c2 = c;
    } else {
      st._ssSel = { r1: r, c1: c, r2: r, c2: c };
    }
    setActiveFromCell(st, r, c);
    td.focus({ preventScroll: true });
    captureSelectionIdentity(st);
    dragging = true;
    if (typeof document !== 'undefined' && !activeDragCleanup) {
      const onDocMouseUp = () => stopDrag();
      document.addEventListener('mouseup', onDocMouseUp);
      activeDragCleanup = () => document.removeEventListener('mouseup', onDocMouseUp);
      if (st._ssMount) st._ssMount.dragCleanup = activeDragCleanup;
    }
    applySelectionStyles(st, getScope(st));
    refreshFormulaBar(st, getScope(st));
  });

  tbody.addEventListener('mouseover', (e) => {
    if (!dragging || !st._ssSel) return;
    const td = e.target.closest('td.ss-cell');
    if (!td) return;
    st._ssSel.r2 = parseInt(td.dataset.ssRow, 10);
    st._ssSel.c2 = parseInt(td.dataset.ssCol, 10);
    captureSelectionIdentity(st);
    applySelectionStyles(st, getScope(st));
  });

  tbody.addEventListener('mouseup', stopDrag);

  tbody.addEventListener('dblclick', (e) => {
    if (e.target.closest('.ss-inline-editor')) return;
    const auditTd = e.target.closest('td.relation-td-audit');
    if (auditTd) {
      e.preventDefault();
      e.stopPropagation();
      const reason = t('relation.spreadsheet.readonly_audit', 'Audit fields are read-only');
      auditTd.dataset.readonlyReason = reason;
      if (_deps.showToast) _deps.showToast(reason, 'info');
      return;
    }
    const td = e.target.closest('td.ss-cell');
    if (!td) return;
    e.preventDefault();
    e.stopPropagation();
    beginCellEdit(st, td);
  }, true);
}

/** @private Live (persisted) per-row heights, keyed by relation rowIdx. */
function getRowHeights(st) {
  const ui = getUiState(st);
  if (!ui.ssRowHeights || typeof ui.ssRowHeights !== 'object') ui.ssRowHeights = {};
  return ui.ssRowHeights;
}

/** @private Live (persisted) per-cell formats, keyed by "rowIdx:colIdx". */
function getCellFormats(st) {
  const ui = getUiState(st);
  if (!ui.ssFormats || typeof ui.ssFormats !== 'object') ui.ssFormats = {};
  return ui.ssFormats;
}

/**
 * @private Merges `patch` into the stored format of every cell in the current
 * selection (or the active cell). `patch === null` clears the format. Persists
 * into the saved view state and re-decorates so the change is immediate.
 */
/**
 * @private Returns the <td> nodes currently targeted by formatting actions:
 * the selection range if one exists, otherwise the single active cell.
 */
function selectedFormatCells(st, root) {
  const table = root && root.querySelector('.spreadsheet-table-container .spreadsheet-table');
  if (!table) return [];
  const sel = st._ssSel;
  const cells = [];
  if (sel) {
    const rLo = Math.min(sel.r1, sel.r2), rHi = Math.max(sel.r1, sel.r2);
    const cLo = Math.min(sel.c1, sel.c2), cHi = Math.max(sel.c1, sel.c2);
    table.querySelectorAll('td.ss-cell').forEach((td) => {
      const r = parseInt(td.dataset.ssRow, 10);
      const c = parseInt(td.dataset.ssCol, 10);
      if (r >= rLo && r <= rHi && c >= cLo && c <= cHi) cells.push(td);
    });
  } else if (st._ssActive) {
    const a = st._ssActive;
    const td = cellNodeAt(st, a.r, a.c);
    if (td) cells.push(td);
  }
  return cells;
}

/**
 * @private Toggles a boolean format (bold/italic) on the selection. Clicking
 * again removes it: if every targeted cell already has the flag on, the flag is
 * turned off for all of them; otherwise it is turned on.
 */
function toggleFormatOnSelection(st, root, kind) {
  const cells = selectedFormatCells(st, root);
  if (!cells.length) return;
  const formats = getCellFormats(st);
  const allOn = cells.every((td) => {
    const rowIdx = parseInt(td.closest('tr').dataset.rowIdx, 10);
    const colIdx = parseInt(td.dataset.col, 10);
    const f = formats[rowIdx + ':' + colIdx];
    return f && f[kind];
  });
  applyFormatToSelection(st, root, { [kind]: !allOn });
}

function applyFormatToSelection(st, root, patch) {
  const formats = getCellFormats(st);
  const cells = selectedFormatCells(st, root);
  cells.forEach((td) => {
    const rowIdx = parseInt(td.closest('tr').dataset.rowIdx, 10);
    const colIdx = parseInt(td.dataset.col, 10);
    if (isNaN(rowIdx) || isNaN(colIdx)) return;
    const key = rowIdx + ':' + colIdx;
    if (patch === null) {
      delete formats[key];
    } else {
      formats[key] = { ...(formats[key] || {}), ...patch };
    }
    applyCellFormat(st, td, formats[key]);
  });
}

/**
 * @private Applies a stored format descriptor to a cell <td>. Formatting is
 * per-cell (matching Excel/Sheets semantics, where a single column can mix
 * formatted and plain cells), persisted in uiState.ssFormats keyed by
 * relationRowIdx:relationColIdx so it survives sort, paging and re-render.
 * Conditional/column formatting is inherited for free from the reused Table
 * renderer; this layer adds spreadsheet-only bold/italic/color/number formats.
 */
function applyCellFormat(st, td, fmt) {
  td.classList.remove('ss-fmt-bold', 'ss-fmt-italic');
  td.style.color = '';
  td.style.backgroundColor = '';
  td.style.textAlign = '';
  // Restore any value we previously overwrote with a number format.
  if (td.dataset.ssNumOrig !== undefined) {
    td.textContent = td.dataset.ssNumOrig;
    delete td.dataset.ssNumOrig;
  }
  if (!fmt) {
    // Still flag cells that carry a per-record calculated override.
    markOverrideCellIndicator(st, td);
    return;
  }
  markOverrideCellIndicator(st, td);
  if (fmt.bold) td.classList.add('ss-fmt-bold');
  if (fmt.italic) td.classList.add('ss-fmt-italic');
  if (fmt.color) td.style.color = fmt.color;
  if (fmt.bg) td.style.backgroundColor = fmt.bg;
  if (fmt.align) td.style.textAlign = fmt.align;
  if (fmt.numFmt && st) {
    const tr = td.closest('tr');
    const rowIdx = tr ? parseInt(tr.dataset.rowIdx, 10) : NaN;
    const colIdx = parseInt(td.dataset.col, 10);
    if (!isNaN(rowIdx) && !isNaN(colIdx)) {
      const formatted = formatNumberByFmt(getCellValue(st, rowIdx, colIdx), fmt.numFmt, fmt.numDec);
      if (formatted !== null) {
        td.dataset.ssNumOrig = td.textContent;
        td.textContent = formatted;
      }
    }
  }
}

/** @private Adds/clears the visual indicator class for cells with a per-record override. */
function markOverrideCellIndicator(st, td) {
  if (!st || !td) return;
  const tr = td.closest('tr');
  const rowIdx = tr ? parseInt(tr.dataset.rowIdx, 10) : NaN;
  const colIdx = parseInt(td.dataset.col, 10);
  if (isNaN(rowIdx) || isNaN(colIdx)) {
    td.classList.remove('ss-cell-override');
    delete td.dataset.ssOverride;
    return;
  }
  const att = _deps.getAtt ? _deps.getAtt(st, colIdx) : null;
  const sscfg = getSpreadsheetCfg(att);
  if (!sscfg) {
    td.classList.remove('ss-cell-override');
    delete td.dataset.ssOverride;
    return;
  }
  const colName = st.columnNames && st.columnNames[colIdx];
  const recordId = getStableRecordIdForRow(st, rowIdx);
  const override = recordId ? getDerivedRecordOverride(sscfg, recordId, colName) : null;
  if (override) {
    td.classList.add('ss-cell-override');
    td.dataset.ssOverride = 'true';
  } else {
    td.classList.remove('ss-cell-override');
    delete td.dataset.ssOverride;
  }
}

/**
 * @private Formats a numeric value for a spreadsheet number format token. Returns
 * null when the value is not numeric (the cell's rendered text is then left as-is).
 */
function formatNumberByFmt(raw, numFmt, numDec) {
  const n = typeof raw === 'number' ? raw : parseFloat(raw);
  if (!isFinite(n)) return null;
  const d = (typeof numDec === 'number' && numDec >= 0) ? Math.min(10, Math.floor(numDec)) : null;
  switch (numFmt) {
    case 'int': return String(Math.round(n));
    case 'num': return d === null ? String(n) : n.toFixed(d);
    case 'dec2': return n.toFixed(2);
    case 'pct': return d === null ? Math.round(n * 100) + '%' : (n * 100).toFixed(d) + '%';
    case 'pct2': return (n * 100).toFixed(2) + '%';
    default: return null;
  }
}

/**
 * @private Drag-to-resize one row's height; the height persists per relation row
 * in the saved view state so it survives re-render, sort and pagination.
 */
function startRowResize(e, st, tr, rowIdx) {
  e.preventDefault();
  e.stopPropagation();
  const heights = getRowHeights(st);
  const startY = e.clientY;
  const startH = tr.getBoundingClientRect().height || heights[rowIdx] || 24;
  const onMove = (ev) => {
    const h = Math.max(20, Math.round(startH + (ev.clientY - startY)));
    heights[rowIdx] = h;
    tr.style.height = h + 'px';
  };
  const onUp = () => {
    if (typeof document === 'undefined') return;
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', onUp);
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }
}

/**
 * @private Highlights the current selection range + active cell.
 */
function applySelectionStyles(st, root) {
  if (!root) return;
  const table = root.querySelector('.spreadsheet-table-container .spreadsheet-table');
  if (!table) return;
  table.querySelectorAll('td.ss-selected, td.ss-active').forEach((td) => {
    td.classList.remove('ss-selected', 'ss-active');
  });
  const sel = st._ssSel;
  if (sel) {
    const rMin = Math.min(sel.r1, sel.r2), rMax = Math.max(sel.r1, sel.r2);
    const cMin = Math.min(sel.c1, sel.c2), cMax = Math.max(sel.c1, sel.c2);
    table.querySelectorAll('td.ss-cell').forEach((td) => {
      const r = parseInt(td.dataset.ssRow, 10);
      const c = parseInt(td.dataset.ssCol, 10);
      if (r >= rMin && r <= rMax && c >= cMin && c <= cMax) td.classList.add('ss-selected');
    });
  }
  const act = st._ssActive;
  if (act) {
    const cell = table.querySelector(`td.ss-cell[data-ss-row="${act.r}"][data-ss-col="${act.c}"]`);
    if (cell) cell.classList.add('ss-active');
  }
  updateFormatGroupVisibility(st, root);
}

/**
 * @private (Re)builds the toolbar: cell reference, notation toggle, formula bar and
 * the add-formula-column action.
 */
function renderToolbar(st, root, deferSelectionSync = false) {
  const toolbar = root.querySelector('.spreadsheet-toolbar');
  if (!toolbar) return;
  const notationLabel = st._ssNotation === 'lc'
    ? t('relation.spreadsheet.notation_lc', 'R1C1')
    : t('relation.spreadsheet.notation_a1', 'A1');
  toolbar.innerHTML = `
    <span class="ss-cell-ref" data-testid="text-ss-cellref">—</span>
    <button class="ss-notation-toggle" data-testid="button-ss-notation" title="${t('relation.spreadsheet.notation', 'Notation')}">${notationLabel}</button>
    <select class="ss-formula-scope-select ss-hidden" data-testid="select-ss-formula-scope"
      aria-label="${t('relation.spreadsheet.scope_label', 'Âmbito da fórmula')}"
      title="${t('relation.spreadsheet.scope_label', 'Âmbito da fórmula')}">
      <option value="column">${t('relation.spreadsheet.scope_column', 'Toda a coluna')}</option>
      <option value="record">${t('relation.spreadsheet.scope_record', 'Só este registo')}</option>
    </select>
    <input type="text" class="ss-formula-input" data-testid="input-ss-formula"
      placeholder="${t('relation.spreadsheet.formula_placeholder', 'Enter a value or =formula')}"
      title="${t('relation.spreadsheet.formula_help', 'Use A1 or R1C1 references')}" />
    <button type="button" class="ss-formula-inherit-btn ss-hidden" data-testid="button-ss-formula-inherit"
      title="${t('relation.spreadsheet.inherit_btn', 'Voltar a herdar')}">${t('relation.spreadsheet.inherit_btn', 'Voltar a herdar')}</button>
    <span class="ss-formula-scope-warning ss-hidden" data-testid="text-ss-formula-scope">${t('relation.spreadsheet.formula_scope_warning', 'Fórmula de coluna: alterações afetam toda a coluna')}</span>
    <span class="ss-decimal-hint ss-hidden" data-testid="text-ss-decimal-hint" role="status">
      <span class="ss-decimal-hint-text"></span>
      <button type="button" class="ss-decimal-hint-prefs-btn ss-hidden" data-testid="button-ss-decimal-prefs">${t('relation.preferences.title', 'Preferences')}</button>
    </span>
    <span class="ss-readonly-reason ss-hidden" data-testid="text-ss-readonly-reason" role="status"></span>
    <button type="button" class="ss-edit-in-form-btn ss-hidden" data-testid="button-ss-edit-in-form"
      title="${t('relation.spreadsheet.edit_in_form', 'Editar na ficha')}">${t('relation.spreadsheet.edit_in_form', 'Editar na ficha')}</button>
    <button class="ss-add-formula-col" data-testid="button-ss-add-formula" title="${t('relation.spreadsheet.add_formula_column', 'Add formula column')}">ƒ +</button>
    <button class="ss-insert-row-btn" data-side="above" data-testid="button-ss-insert-above" title="${t('relation.lineops.insert_above', 'Insert above')}">+↑</button>
    <button class="ss-insert-row-btn" data-side="below" data-testid="button-ss-insert-below" title="${t('relation.lineops.insert_below', 'Insert below')}">+↓</button>
    <span class="ss-format-group">
      <button class="ss-fmt-btn" data-fmt="bold" data-testid="button-ss-bold" title="${t('relation.spreadsheet.format_bold', 'Bold')}"><b>B</b></button>
      <button class="ss-fmt-btn" data-fmt="italic" data-testid="button-ss-italic" title="${t('relation.spreadsheet.format_italic', 'Italic')}"><i>I</i></button>
      <label class="ss-fmt-color" title="${t('relation.spreadsheet.format_text_color', 'Text color')}">A<input type="color" class="ss-fmt-text-color" data-testid="input-ss-text-color" value="#000000"></label>
      <input type="text" class="ss-fmt-text-color-name" list="ss-color-names" data-testid="input-ss-text-color-name" placeholder="${t('relation.spreadsheet.color_name', 'name')}" title="${t('relation.spreadsheet.format_text_color', 'Text color')}">
      <label class="ss-fmt-color" title="${t('relation.spreadsheet.format_fill_color', 'Fill color')}">▣<input type="color" class="ss-fmt-fill-color" data-testid="input-ss-fill-color" value="#ffff00"></label>
      <input type="text" class="ss-fmt-fill-color-name" list="ss-color-names" data-testid="input-ss-fill-color-name" placeholder="${t('relation.spreadsheet.color_name', 'name')}" title="${t('relation.spreadsheet.format_fill_color', 'Fill color')}">
      <datalist id="ss-color-names">${SS_NAMED_COLORS.map((c) => `<option value="${c}"></option>`).join('')}</datalist>
      <select class="ss-fmt-num" data-testid="select-ss-numformat" title="${t('relation.spreadsheet.format_number', 'Number format')}">
        <option value="">${t('relation.spreadsheet.num_general', 'General')}</option>
        <option value="int">${t('relation.spreadsheet.num_integer', 'Integer')}</option>
        <option value="num">${t('relation.spreadsheet.num_decimal', 'Decimal')}</option>
        <option value="pct">${t('relation.spreadsheet.num_percent', 'Percent')}</option>
      </select>
      <input type="number" class="ss-fmt-dec" min="0" max="10" step="1" value="2" data-testid="input-ss-decimals" title="${t('relation.spreadsheet.format_decimals', 'Decimal places')}">
      <button class="ss-fmt-btn" data-fmt="clear" data-testid="button-ss-clear-format" title="${t('relation.spreadsheet.format_clear', 'Clear formatting')}">⌫</button>
    </span>
  `;

  toolbar.querySelector('.ss-notation-toggle').addEventListener('click', () => {
    st._ssNotation = st._ssNotation === 'lc' ? 'a1' : 'lc';
    renderToolbar(st, root);
    decorateTitlesAndRef(st, root);
    refreshFormulaBar(st, root);
  });

  const addBtn = toolbar.querySelector('.ss-add-formula-col');
  addBtn.addEventListener('click', () => {
    openNewCalculatedFieldDialog(st);
  });

  const decimalPrefsBtn = toolbar.querySelector('.ss-decimal-hint-prefs-btn');
  if (decimalPrefsBtn) {
    decimalPrefsBtn.addEventListener('click', () => {
      const prefsBtn = typeof document !== 'undefined' ? document.getElementById('preferences-btn') : null;
      if (prefsBtn) prefsBtn.click();
    });
  }

  toolbar.querySelectorAll('.ss-insert-row-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!_deps.startAnchoredInsert) return;
      const act = st._ssActive;
      if (!act || !Number.isInteger(act.rowIdx)) return;
      const anchorRow = st.relation && Array.isArray(st.relation.items) ? st.relation.items[act.rowIdx] : null;
      if (!anchorRow) return;
      const anchorId = getRowId(st, anchorRow);
      _deps.startAnchoredInsert(st, {
        anchorId,
        anchorRow,
        side: btn.dataset.side === 'above' ? 'above' : 'below',
        mode: 'new'
      });
    });
  });

  toolbar.querySelectorAll('.ss-fmt-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.fmt;
      if (kind === 'clear') applyFormatToSelection(st, root, null);
      else toggleFormatOnSelection(st, root, kind);
    });
  });
  const textColor = toolbar.querySelector('.ss-fmt-text-color');
  if (textColor) textColor.addEventListener('input', (e) => applyFormatToSelection(st, root, { color: e.target.value }));
  const fillColor = toolbar.querySelector('.ss-fmt-fill-color');
  if (fillColor) fillColor.addEventListener('input', (e) => applyFormatToSelection(st, root, { bg: e.target.value }));
  const textColorName = toolbar.querySelector('.ss-fmt-text-color-name');
  if (textColorName) textColorName.addEventListener('change', (e) => {
    const v = e.target.value.trim();
    if (v) applyFormatToSelection(st, root, { color: v });
  });
  const fillColorName = toolbar.querySelector('.ss-fmt-fill-color-name');
  if (fillColorName) fillColorName.addEventListener('change', (e) => {
    const v = e.target.value.trim();
    if (v) applyFormatToSelection(st, root, { bg: v });
  });
  const numFmt = toolbar.querySelector('.ss-fmt-num');
  const decInput = toolbar.querySelector('.ss-fmt-dec');
  const readDecimals = () => {
    if (!decInput) return null;
    const d = parseInt(decInput.value, 10);
    return isNaN(d) ? null : Math.max(0, Math.min(10, d));
  };
  if (numFmt) numFmt.addEventListener('change', (e) => {
    const v = e.target.value || null;
    applyFormatToSelection(st, root, { numFmt: v, numDec: v ? readDecimals() : null });
  });
  if (decInput) decInput.addEventListener('change', () => {
    const v = numFmt ? (numFmt.value || null) : null;
    if (v) applyFormatToSelection(st, root, { numFmt: v, numDec: readDecimals() });
  });

  const input = toolbar.querySelector('.ss-formula-input');
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitFormulaBar(st, root, input.value);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      refreshFormulaBar(st, root);
    }
  });

  const scopeSelect = toolbar.querySelector('.ss-formula-scope-select');
  if (scopeSelect) {
    scopeSelect.addEventListener('change', () => {
      updateFormulaScopePresentation(st, root, scopeSelect.value);
    });
  }

  const inheritBtn = toolbar.querySelector('.ss-formula-inherit-btn');
  if (inheritBtn) {
    inheritBtn.addEventListener('click', () => {
      restoreActiveCellInheritance(st, root);
    });
  }

  const editInFormBtn = toolbar.querySelector('.ss-edit-in-form-btn');
  if (editInFormBtn) {
    editInFormBtn.addEventListener('click', () => {
      const act = st._ssActive;
      if (!act || !Number.isInteger(act.rowIdx)) return;
      const editability = evaluateSpreadsheetCellEditability(st, act.colIdx);
      if (!editability.canEditInForm) return;
      if (_deps.showRowEditDialog) {
        _deps.showRowEditDialog(st, act.rowIdx, 'edit');
      }
    });
  }

  if (!deferSelectionSync) {
    refreshFormulaBar(st, root);
    updateFormatGroupVisibility(st, root);
  }
}

/** @private Updates the cell-ref label, per-cell titles and the column-header
 * letters for the current notation (A,B,C in A1 mode; C1,C2,C3 in R1C1 mode). */
function decorateTitlesAndRef(st, root) {
  const table = root.querySelector('.spreadsheet-table-container .spreadsheet-table');
  if (table) {
    table.querySelectorAll('td.ss-cell').forEach((td) => {
      td.title = st._ssNotation === 'lc' ? td.dataset.lc : td.dataset.a1;
    });
    table.querySelectorAll('th.ss-col-letter').forEach((th) => {
      const c = parseInt(th.dataset.addressCol, 10);
      if (!isNaN(c)) th.textContent = columnHeaderLabel(st, c);
    });
  }
}

/** @private Column-header label for column C: letters (A,B,C…) in A1 mode,
 * C1,C2,C3… in R1C1 (L#C#) mode, matching the active cell-addressing notation. */
function columnHeaderLabel(st, c) {
  return st._ssNotation === 'lc' ? ('C' + c) : columnNumberToLetter(c);
}

/** @private Current grid bounds for the rendered page. Rows are reported as the
 * ABSOLUTE ss-row range present in the DOM (`rowMin`..`rowMax`), since row numbers
 * follow the page offset (page 2 might be rows 51..100); columns are always 1..cols. */
function gridBounds(st) {
  const root = getScope(st);
  const table = root && root.querySelector('.spreadsheet-table-container .spreadsheet-table');
  if (!table) return { rowMin: 0, rowMax: 0, cols: 0 };
  const cols = table.querySelectorAll('thead .ss-letter-row th.ss-col-letter').length;
  let rowMin = Infinity, rowMax = 0;
  table.querySelectorAll('tbody tr').forEach((tr) => {
    if (tr.dataset.ssRow === undefined) return;
    const r = parseInt(tr.dataset.ssRow, 10);
    if (isNaN(r)) return;
    if (r < rowMin) rowMin = r;
    if (r > rowMax) rowMax = r;
  });
  if (rowMax === 0) return { rowMin: 0, rowMax: 0, cols };
  return { rowMin, rowMax, cols };
}

/** @private Sets the active cell from a spreadsheet (R,C), reading the DOM cell so
 * the relation rowIdx/colIdx travel with it. No-op when the cell isn't on-page. */
function setActiveFromCell(st, R, C) {
  const td = cellNodeAt(st, R, C);
  if (!td) return;
  const active = {
    r: R, c: C,
    rowIdx: parseInt(td.closest('tr').dataset.rowIdx, 10),
    colIdx: parseInt(td.dataset.col, 10)
  };
  const identity = identityForCell(st, td);
  st._ssActive = { ...active, rowKey: identity && identity.rowKey, colKey: identity && identity.colKey };
}

/** @private Selects an entire column (all on-page rows). Shift extends the column
 * span of the existing selection. */
function selectColumn(st, c, extend) {
  const { rowMin, rowMax } = gridBounds(st);
  if (rowMax < 1) return;
  if (extend && st._ssSel) {
    st._ssSel.r1 = rowMin;
    st._ssSel.r2 = rowMax;
    st._ssSel.c2 = c;
  } else {
    st._ssSel = { r1: rowMin, c1: c, r2: rowMax, c2: c };
  }
  setActiveFromCell(st, rowMin, c);
  captureSelectionIdentity(st);
  applySelectionStyles(st, getScope(st));
  refreshFormulaBar(st, getScope(st));
  const td = cellNodeAt(st, rowMin, c);
  if (td) td.focus({ preventScroll: true });
}

/** @private Selects an entire row (all columns). Shift extends the row span. */
function selectRow(st, R, extend) {
  const { cols } = gridBounds(st);
  if (cols < 1) return;
  if (extend && st._ssSel) {
    st._ssSel.c1 = 1;
    st._ssSel.c2 = cols;
    st._ssSel.r2 = R;
  } else {
    st._ssSel = { r1: R, c1: 1, r2: R, c2: cols };
  }
  setActiveFromCell(st, R, 1);
  captureSelectionIdentity(st);
  applySelectionStyles(st, getScope(st));
  refreshFormulaBar(st, getScope(st));
  const td = cellNodeAt(st, R, 1);
  if (td) td.focus({ preventScroll: true });
}

/** @private Shows the cell-format controls only when a cell/range is selected,
 *  and enables the Insert Above/Below buttons only when an active row exists. */
function updateFormatGroupVisibility(st, root) {
  const grp = root && root.querySelector('.ss-format-group');
  if (grp) {
    grp.classList.toggle('ss-hidden', !(st._ssSel || st._ssActive));
  }
  if (!root) return;
  const hasActiveRow = !!(st._ssActive && Number.isInteger(st._ssActive.rowIdx) && st.relation && st.relation.items && st.relation.items[st._ssActive.rowIdx]);
  const maxReached = _deps.isCardinalityMaxReached ? _deps.isCardinalityMaxReached(st) : false;
  root.querySelectorAll('.ss-insert-row-btn').forEach((btn) => {
    btn.disabled = !hasActiveRow || maxReached;
  });
}

/** @private Name of the column the active cell sits in, or null. */
function selectedColumnName(st) {
  const act = st._ssActive;
  if (act && typeof act.colIdx === 'number' && Array.isArray(st.columnNames)) {
    return st.columnNames[act.colIdx] || null;
  }
  return null;
}

/** @private Updates the scope warning banner text when the user switches scope. */
function updateFormulaScopePresentation(st, root, scope) {
  if (!root) return;
  const scopeEl = root.querySelector('.ss-formula-scope-warning');
  if (!scopeEl) return;
  if (scope === 'record') {
    scopeEl.textContent = t('relation.spreadsheet.scope_record_warning', 'Exceção de registo: aplica-se apenas a este registo (ID estável)');
  } else {
    scopeEl.textContent = t('relation.spreadsheet.formula_scope_warning', 'Fórmula de coluna: alterações afetam toda a coluna');
  }
}

/** @private Restores inheritance ("Voltar a herdar") for the active cell's record override. */
function restoreActiveCellInheritance(st, root) {
  const act = st._ssActive;
  if (!act) return;
  const target = resolveIdentityTarget(st, act.rowKey, act.colKey);
  if (!target) return;
  if (_deps.canAuthorDerived && !_deps.canAuthorDerived()) {
    if (_deps.showToast) _deps.showToast(t('relation.structure.dv_rbac_denied', 'Permission denied'), 'error');
    return;
  }
  const colName = st.columnNames[target.colIdx];
  const res = removeDerivedRecordOverride(st, target.colIdx, target.rowIdx);
  if (!res.ok || !res.removed) return;
  clearSpreadsheetParserCache(st);
  if (_deps.clearDerivedCache) _deps.clearDerivedCache(st);
  if (_deps.buildColumnDependencies) _deps.buildColumnDependencies(st);
  logOperation(st, { op: 'spreadsheet_remove_formula_override', column: colName, record_id: res.recordId });
  if (_deps.outputRelationState) _deps.outputRelationState(st);
  if (_deps.updateJsonOutput) _deps.updateJsonOutput(st);
  if (_deps.showToast) _deps.showToast(t('relation.spreadsheet.override_removed', 'O registo voltou a herdar a regra da coluna.'), 'success');
  renderSpreadsheet(st);
}

/**
 * @private Returns true when the given column accepts decimal input inline.
 */
function isDecimalSpreadsheetColumn(st, colIdx) {
  if (!st || !Array.isArray(st.columnTypes) || colIdx < 0) return false;
  const type = st.columnTypes[colIdx];
  if (type === 'float' || type === 'range') return true;
  if (type === 'number' || isNumberAttColumn(colIdx, st)) {
    const att = _deps.getAtt ? _deps.getAtt(st, colIdx) : null;
    return isNumberContinuous(getNumberConfig(att));
  }
  return false;
}

/**
 * @private Updates the contextual decimal separator hint next to the formula bar.
 */
function updateDecimalHint(st, root, colIdx, editability) {
  if (!root) return;
  const hintEl = root.querySelector('.ss-decimal-hint');
  if (!hintEl) return;
  const textEl = hintEl.querySelector('.ss-decimal-hint-text');
  const prefsBtn = hintEl.querySelector('.ss-decimal-hint-prefs-btn');
  const show = !!(editability && editability.canEditInline && isDecimalSpreadsheetColumn(st, colIdx));
  if (!show) {
    if (textEl) textEl.textContent = '';
    hintEl.classList.add('ss-hidden');
    if (prefsBtn) prefsBtn.classList.add('ss-hidden');
    return;
  }
  const { decSep } = getActiveNumberSeparators();
  const example = `12${decSep}50`;
  const hintText = tf(
    'relation.spreadsheet.decimal_hint',
    { example },
    `Decimals: e.g. ${example} — changeable in Preferences`
  );
  if (textEl) textEl.textContent = hintText;
  const hasPrefsTrigger = !!(typeof document !== 'undefined' && document.getElementById('preferences-btn'));
  if (prefsBtn) {
    prefsBtn.textContent = t('relation.preferences.title', 'Preferences');
    prefsBtn.classList.toggle('ss-hidden', !hasPrefsTrigger);
  }
  hintEl.classList.remove('ss-hidden');
}

/**
 * @private Refreshes the cell-ref label + formula bar value for the active cell.
 */
function refreshFormulaBar(st, root) {
  if (!root) return;
  const refEl = root.querySelector('.ss-cell-ref');
  const input = root.querySelector('.ss-formula-input');
  const scopeEl = root.querySelector('.ss-formula-scope-warning');
  const scopeSelect = root.querySelector('.ss-formula-scope-select');
  const inheritBtn = root.querySelector('.ss-formula-inherit-btn');
  const reasonEl = root.querySelector('.ss-readonly-reason');
  const editInFormBtn = root.querySelector('.ss-edit-in-form-btn');
  if (!refEl || !input) return;
  input.removeAttribute('aria-invalid');
  const clearEditStatus = () => {
    if (reasonEl) {
      reasonEl.textContent = '';
      delete reasonEl.dataset.reasonCode;
      reasonEl.classList.add('ss-hidden');
    }
    if (editInFormBtn) editInFormBtn.classList.add('ss-hidden');
  };
  const showEditStatus = (editability) => {
    if (reasonEl) {
      if (editability && !editability.canEditInline && editability.reason) {
        reasonEl.textContent = editability.reason;
        reasonEl.dataset.reasonCode = editability.code || '';
        reasonEl.classList.remove('ss-hidden');
      } else {
        reasonEl.textContent = '';
        delete reasonEl.dataset.reasonCode;
        reasonEl.classList.add('ss-hidden');
      }
    }
    if (editInFormBtn) {
      const offerFormEdit = !!(editability && !editability.canEditInline && editability.canEditInForm && typeof _deps.showRowEditDialog === 'function');
      editInFormBtn.classList.toggle('ss-hidden', !offerFormEdit);
    }
  };
  const act = st._ssActive;
  if (!act) {
    refEl.textContent = '—';
    input.value = '';
    input.disabled = true;
    input.dataset.mode = 'readonly';
    if (scopeEl) scopeEl.classList.add('ss-hidden');
    if (scopeSelect) scopeSelect.classList.add('ss-hidden');
    if (inheritBtn) inheritBtn.classList.add('ss-hidden');
    updateDecimalHint(st, root, -1, null);
    clearEditStatus();
    return;
  }
  const addressCol = buildAddressModel(st).letterCols.indexOf(act.colIdx)+1;
  refEl.textContent = st._ssNotation === 'lc' ? cellToLC(act.r, addressCol) : cellToA1(act.r, addressCol);

  const colIdx = act.colIdx;
  const att = _deps.getAtt ? _deps.getAtt(st, colIdx) : null;
  const sscfg = getSpreadsheetCfg(att);
  const editability = evaluateSpreadsheetCellEditability(st, colIdx);
  if (sscfg) {
    // Formula column: show explicit scope selector («Toda a coluna» vs «Só este registo»)
    // and project stable attribute keys to the current grid column letters for display.
    const colName = st.columnNames && st.columnNames[colIdx];
    const recordId = getStableRecordIdForRow(st, act.rowIdx);
    const override = recordId ? getDerivedRecordOverride(sscfg, recordId, colName) : null;
    const rawFormula = override ? override.formula : (sscfg.formula || '');
    const displayFormula = projectFormulaToDisplayNotation(rawFormula, st, {
      row: act.r,
      col: addressCol,
      notation: st._ssNotation === 'lc' ? 'lc' : 'a1'
    });
    const canAuthorFormula = (!_deps.canAuthorDerived || _deps.canAuthorDerived()) && hasRbacRelationUpdatePermission(st);
    input.value = displayFormula;
    input.disabled = !canAuthorFormula;
    input.dataset.mode = canAuthorFormula ? 'formula' : 'readonly';
    const activeScope = override ? 'record' : 'column';
    if (scopeSelect) {
      scopeSelect.value = activeScope;
      scopeSelect.disabled = !canAuthorFormula;
      scopeSelect.classList.remove('ss-hidden');
    }
    if (inheritBtn) {
      inheritBtn.classList.toggle('ss-hidden', !override || !canAuthorFormula);
    }
    if (scopeEl) {
      scopeEl.classList.remove('ss-hidden');
      updateFormulaScopePresentation(st, root, activeScope);
    }
    updateDecimalHint(st, root, colIdx, null);
    showEditStatus(editability);
  } else if (_deps.isDerivedColumn && _deps.isDerivedColumn(st, colIdx)) {
    // Other derived (e.g. lookup): read-only, show the computed value.
    const d = _deps.resolveDerivedCell ? _deps.resolveDerivedCell(st, act.rowIdx, colIdx) : null;
    input.value = d && !d.error ? formatScalar(d.value) : '';
    input.disabled = true;
    input.dataset.mode = 'readonly';
    if (scopeEl) scopeEl.classList.add('ss-hidden');
    if (scopeSelect) scopeSelect.classList.add('ss-hidden');
    if (inheritBtn) inheritBtn.classList.add('ss-hidden');
    updateDecimalHint(st, root, colIdx, null);
    showEditStatus(editability);
  } else {
    const row = st.relation.items[act.rowIdx];
    const v = row ? row[colIdx] : null;
    input.value = formatScalarValue(v);
    input.disabled = !editability.canEditInline;
    input.dataset.mode = editability.canEditInline ? 'value' : 'readonly';
    if (scopeEl) scopeEl.classList.add('ss-hidden');
    if (scopeSelect) scopeSelect.classList.add('ss-hidden');
    if (inheritBtn) inheritBtn.classList.add('ss-hidden');
    updateDecimalHint(st, root, colIdx, editability);
    showEditStatus(editability);
  }
}

/**
 * @private Commits the formula-bar value: validates and updates either the inherited
 * column formula («Toda a coluna») or a per-record override («Só este registo») for
 * a formula column, or writes a plain scalar cell (never overriding IDs or implicitly
 * converting normal columns into calculated columns).
 */
function commitFormulaBar(st, root, raw) {
  const act = st._ssActive;
  if (!act) return;
  const target = resolveIdentityTarget(st, act.rowKey, act.colKey);
  if (!target) return;
  const input = root.querySelector('.ss-formula-input');
  const mode = input ? input.dataset.mode : '';
  const colType = st.columnTypes && st.columnTypes[target.colIdx];
  if (colType === 'id') {
    if (_deps.showToast) _deps.showToast(t('relation.spreadsheet.err_id_override', 'Não é possível sobrescrever um campo ID.'), 'error');
    refreshFormulaBar(st, root);
    return;
  }
  if (mode === 'readonly') return;

  if (mode === 'formula') {
    if ((_deps.canAuthorDerived && !_deps.canAuthorDerived()) || !hasRbacRelationUpdatePermission(st)) {
      if (_deps.showToast) _deps.showToast(t('relation.structure.dv_rbac_denied', 'Permission denied'), 'error');
      return;
    }
    const att = _deps.getAtt ? _deps.getAtt(st, target.colIdx) : null;
    const cfg = getSpreadsheetCfg(att);
    if (!cfg) return;
    const scopeSelect = root.querySelector('.ss-formula-scope-select');
    const scope = (scopeSelect && scopeSelect.value === 'record') ? 'record' : 'column';
    const rawTrimmed = String(raw || '').trim();
    const loweredFormula = lowerSameRowReferencesToAttributeKeys(rawTrimmed, st, { anchorRow: act.r, anchorCol: buildAddressModel(st).letterCols.indexOf(target.colIdx)+1 });
    const colName = st.columnNames[target.colIdx];
    const fieldLabel = _deps.getAttDisplayName ? _deps.getAttDisplayName(st, target.colIdx) : colName;

    if (scope === 'record') {
      const recordId = getStableRecordIdForRow(st, target.rowIdx);
      if (!recordId) {
        const msg = t('relation.spreadsheet.err_missing_record_id', 'Não é possível criar uma exceção sem um ID estável de registo.');
        if (input) { input.setAttribute('aria-invalid', 'true'); input.title = msg; }
        if (_deps.showToast) _deps.showToast(msg, 'error');
        return;
      }
      const validation = validateSpreadsheetFormula(
        st,
        { ...cfg, formula: loweredFormula },
        { targetColIdx: target.colIdx, targetColName: colName, fieldLabel, scope: 'record', overrideRowIdx: target.rowIdx }
      );
      if (!validation.valid) {
        const msg = validation.errors.map((err) => formatSpreadsheetFormulaError(err, t, tf)).join('\n');
        if (input) {
          input.setAttribute('aria-invalid', 'true');
          input.title = msg;
          input.focus({ preventScroll: true });
        }
        if (_deps.showToast) _deps.showToast(msg, 'error');
        return;
      }
      const setRes = setDerivedRecordOverride(st, target.colIdx, target.rowIdx, { formula: loweredFormula });
      if (!setRes.ok) {
        const msg = setRes.code === 'id_column'
          ? t('relation.spreadsheet.err_id_override', 'Não é possível sobrescrever um campo ID.')
          : t('relation.spreadsheet.err_missing_record_id', 'Não é possível criar uma exceção sem um ID estável de registo.');
        if (_deps.showToast) _deps.showToast(msg, 'error');
        return;
      }
      clearSpreadsheetParserCache(st);
      if (_deps.clearDerivedCache) _deps.clearDerivedCache(st);
      if (_deps.buildColumnDependencies) _deps.buildColumnDependencies(st);
      logOperation(st, { op: 'spreadsheet_edit_formula_override', column: colName, record_id: setRes.recordId, formula: loweredFormula });
      if (_deps.outputRelationState) _deps.outputRelationState(st);
      if (_deps.updateJsonOutput) _deps.updateJsonOutput(st);
      if (_deps.showToast) _deps.showToast(t('relation.spreadsheet.override_updated', 'Exceção calculada guardada para este registo.'), 'success');
      renderSpreadsheet(st);
      return;
    }

    // Scope === 'column': update inherited column formula.
    const validation = validateSpreadsheetFormula(
      st,
      { ...cfg, formula: loweredFormula },
      { targetColIdx: target.colIdx, targetColName: colName, fieldLabel }
    );
    if (!validation.valid) {
      const msg = validation.errors.map((err) => formatSpreadsheetFormulaError(err, t, tf)).join('\n');
      if (input) {
        input.setAttribute('aria-invalid', 'true');
        input.title = msg;
        input.focus({ preventScroll: true });
      }
      if (_deps.showToast) _deps.showToast(msg, 'error');
      return;
    }
    cfg.formula = loweredFormula;
    const rawCol = st.relation && st.relation.columns && st.relation.columns[colName];
    if (rawCol && typeof rawCol === 'object' && rawCol.derived && typeof rawCol.derived === 'object') {
      rawCol.derived.formula = loweredFormula;
    }
    clearSpreadsheetParserCache(st);
    if (_deps.clearDerivedCache) _deps.clearDerivedCache(st);
    if (_deps.buildColumnDependencies) _deps.buildColumnDependencies(st);
    logOperation(st, { op: 'spreadsheet_edit_formula_column', column: colName, formula: loweredFormula });
    if (_deps.outputRelationState) _deps.outputRelationState(st);
    if (_deps.updateJsonOutput) _deps.updateJsonOutput(st);
    if (_deps.showToast) _deps.showToast(t('relation.spreadsheet.formula_updated', 'Column formula updated for all records.'), 'success');
    renderSpreadsheet(st);
    return;
  }

  // Never implicitly convert a normal (non-derived) column into a calculated column.
  if (typeof raw === 'string' && raw.trim().startsWith('=')) {
    const msg = t('relation.spreadsheet.err_no_implicit_calc', 'Não é possível converter uma coluna normal em calculada pela barra de fórmulas. Use ƒ +.');
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      input.title = msg;
    }
    if (_deps.showToast) _deps.showToast(msg, 'error');
    refreshFormulaBar(st, root);
    return;
  }

  // Plain cell value write.
  const editability = evaluateSpreadsheetCellEditability(st, target.colIdx);
  if (!editability.canEditInline) {
    if (editability.reason && _deps.showToast) _deps.showToast(editability.reason, 'info');
    refreshFormulaBar(st, root);
    return;
  }
  if (setCellValue(st, target.rowIdx, target.colIdx, raw, { rowKey: act.rowKey, colKey: act.colKey })) {
    clearSpreadsheetParserCache(st);
    if (_deps.clearDerivedCache) _deps.clearDerivedCache(st);
    if (_deps.outputRelationState) _deps.outputRelationState(st);
    renderSpreadsheet(st);
  }
}

/** @private RBAC permission check using injected dep or core/rbac checkPermission. */
function checkPerm(resourceType, resourceId, action, username) {
  const fn = _deps.checkPermission || rbacCheckPermission;
  return fn ? fn(resourceType, resourceId, action, username) : true;
}

/** @private Resolves the current username for RBAC evaluation. */
function getCurrentRbacUsername() {
  return (typeof window !== 'undefined' && window.currentUser) ? window.currentUser : '';
}

/** @private True when RBAC permits updating the relation (independent of DOM buttons). */
function hasRbacRelationUpdatePermission(st) {
  const entityName = st && st.relation && st.relation.name ? st.relation.name : '';
  if (!entityName) return true;
  return checkPerm('relation', entityName, 'update', getCurrentRbacUsername());
}

/**
 * Shared editability evaluator for the Spreadsheet view (F2, double-click, typing,
 * paste, formula bar, and toolbar status).
 *
 * Evaluation order:
 *   1. Protected categories (ID, audit, derived/calculated, readonly, RBAC-hidden).
 *   2. Effective RBAC authorization for relation and column update (never DOM buttons).
 *   3. Inline editing preference of the relation / Spreadsheet (`editable` or `spreadsheet_editable`).
 *   4. Inline type support.
 *
 * @param {Object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {{ canEditInline: boolean, canEditInForm: boolean, code: string, reason: string|null }}
 */
export function evaluateSpreadsheetCellEditability(st, colIdx) {
  const att = _deps.getAtt ? _deps.getAtt(st, colIdx) : null;
  const type = st && st.columnTypes ? st.columnTypes[colIdx] : null;

  // 1. Protected categories
  if (type === 'id') {
    return { canEditInline: false, canEditInForm: false, code: 'id', reason: t('relation.spreadsheet.readonly_id', 'ID fields are read-only') };
  }
  if (_deps.isAuditAtt && _deps.isAuditAtt(att)) {
    return { canEditInline: false, canEditInForm: false, code: 'audit', reason: t('relation.spreadsheet.readonly_audit', 'Audit fields are read-only') };
  }
  if (getSpreadsheetCfg(att) || (_deps.isDerivedColumn && _deps.isDerivedColumn(st, colIdx))) {
    return { canEditInline: false, canEditInForm: false, code: 'derived', reason: t('relation.spreadsheet.readonly_derived', 'Calculated fields are read-only') };
  }
  if (att && att.readonly) {
    return { canEditInline: false, canEditInForm: false, code: 'readonly_attribute', reason: t('relation.spreadsheet.readonly_attribute', 'This field is read-only') };
  }
  if (att && att._rbac_hidden) {
    return { canEditInline: false, canEditInForm: false, code: 'rbac_hidden', reason: t('relation.spreadsheet.readonly_permission', 'Sem permissão para editar este campo') };
  }

  // 2. Effective RBAC authorization (relation + column)
  const entityName = st && st.relation && st.relation.name ? st.relation.name : '';
  const colName = st && st.columnNames ? st.columnNames[colIdx] : '';
  const username = getCurrentRbacUsername();
  if (entityName && !checkPerm('relation', entityName, 'update', username)) {
    return { canEditInline: false, canEditInForm: false, code: 'rbac_denied', reason: t('relation.spreadsheet.readonly_permission_relation', 'Sem permissão para editar esta relação') };
  }
  if (entityName && colName && !checkPerm('column', entityName + '.' + colName, 'update', username)) {
    return { canEditInline: false, canEditInForm: false, code: 'rbac_denied', reason: t('relation.spreadsheet.readonly_permission_column', 'Sem permissão para editar esta coluna') };
  }

  // 3. Inline editing preference (relation editable OR spreadsheet-specific editable)
  const ro = st && st.rel_options;
  const inlineEnabled = !!(ro && (ro.editable === true || ro.spreadsheet_editable === true));
  if (!inlineEnabled) {
    return { canEditInline: false, canEditInForm: true, code: 'inline_disabled', reason: t('relation.spreadsheet.inline_disabled', 'Edição direta na grelha desativada') };
  }

  // 4. Inline type support
  const typeSupported = !(att && att.multiple === true) && (
    type === 'relation'
      ? !!(_deps.isAssociationAtt && _deps.isAssociationAtt(att))
      : INLINE_EDITABLE_TYPES.has(type)
  );
  if (!typeSupported) {
    return { canEditInline: false, canEditInForm: true, code: 'unsupported_type', reason: t('relation.spreadsheet.edit_in_form_only', 'Este tipo de campo só pode ser editado na ficha') };
  }

  return { canEditInline: true, canEditInForm: true, code: 'ok', reason: null };
}

/** @private Explains why a cell cannot be edited directly. */
function cellReadOnlyReason(st, colIdx) {
  const editability = evaluateSpreadsheetCellEditability(st, colIdx);
  if (editability.canEditInline || editability.code === 'unsupported_type') return null;
  return editability.reason;
}

function cloneCellValue(value) {
  if (value === null || value === undefined || typeof value !== 'object') return value;
  if (typeof structuredClone === 'function') {
    try { return structuredClone(value); } catch (_) { /* use the JSON-safe fallback */ }
  }
  try { return JSON.parse(JSON.stringify(value)); } catch (_) { return value; }
}

function sameCellValue(a, b) {
  if (Object.is(a, b)) return true;
  try { return JSON.stringify(a) === JSON.stringify(b); } catch (_) { return false; }
}

/**
 * @private Opens the form's typed editor inside a cell and commits only after
 * parsing and validating an isolated copy of the complete row.
 */
function beginCellEdit(st, td, initialKey = null) {
  if (td.querySelector('.ss-inline-editor')) return;
  const rowIdx = parseInt(td.closest('tr').dataset.rowIdx, 10);
  const colIdx = parseInt(td.dataset.col, 10);
  const identity = identityForCell(st, td);
  const att = _deps.getAtt ? _deps.getAtt(st, colIdx) : null;
  const editability = evaluateSpreadsheetCellEditability(st, colIdx);
  if (!editability.canEditInline) {
    if (editability.code === 'unsupported_type' && editability.canEditInForm && _deps.showRowEditDialog) {
      _deps.showRowEditDialog(st, rowIdx, 'edit');
      return;
    }
    if (editability.reason) {
      td.dataset.readonlyReason = editability.reason;
      if (_deps.showToast) _deps.showToast(editability.reason, 'info');
    }
    return;
  }

  const liveRow = st.relation.items[rowIdx];
  if (!liveRow || typeof _deps.createSpreadsheetCellEditor !== 'function') {
    if (_deps.showRowEditDialog) _deps.showRowEditDialog(st, rowIdx, 'edit');
    return;
  }
  const draftRow = liveRow.slice();
  draftRow[colIdx] = cloneCellValue(liveRow[colIdx]);
  const editor = _deps.createSpreadsheetCellEditor(st, rowIdx, colIdx, draftRow);
  if (!editor || !editor.element) {
    if (_deps.showRowEditDialog) _deps.showRowEditDialog(st, rowIdx, 'edit');
    return;
  }

  td.innerHTML = '';
  td.appendChild(editor.element);
  updateDecimalHint(st, getScope(st), colIdx, editability);
  const focusTarget = editor.element.querySelector('input:not([type="hidden"]),select,textarea,button') || editor.element;
  const textLikeSelector = 'input[type="text"],input[type="number"],input[type="email"],input[type="url"],input[type="tel"],input[type="search"],textarea';
  if (initialKey && focusTarget.matches(textLikeSelector)) {
    focusTarget.value = initialKey;
    try { focusTarget.setSelectionRange(focusTarget.value.length, focusTarget.value.length); } catch (_) {}
  } else if (focusTarget.select && focusTarget.matches(textLikeSelector)) {
    focusTarget.select();
  }
  focusTarget.focus({ preventScroll: true });
  td.setAttribute('aria-label', t('relation.spreadsheet.editing_cell', 'Editing cell') + ' ' + (td.dataset.a1 || ''));

  let done = false;
  let committing = false;
  const finish = (save, movement = null) => {
    if (done || committing) return;
    if (!save) {
      done = true;
      renderSpreadsheet(st);
      return;
    }
    committing = true;
    const readResult = editor.read();
    if (!readResult || readResult.error) {
      committing = false;
      const message = readResult?.error || t('relation.spreadsheet.invalid_value', 'Invalid value');
      const invalidControl = editor.element.querySelector('input,select,textarea') || focusTarget;
      invalidControl.setAttribute('aria-invalid', 'true');
      invalidControl.title = message;
      if (_deps.showToast) _deps.showToast(message, 'error');
      invalidControl.focus({ preventScroll: true });
      return;
    }

    const target = resolveIdentityTarget(st, identity && identity.rowKey, identity && identity.colKey);
    if (!target) {
      done = true;
      committing = false;
      if (_deps.showToast) _deps.showToast(t('relation.spreadsheet.edit_target_missing', 'The edited record is no longer available'), 'warning');
      renderSpreadsheet(st);
      return;
    }
    const currentRow = st.relation.items[target.rowIdx];
    const oldValue = currentRow[target.colIdx];
    const candidate = currentRow.slice();
    candidate[target.colIdx] = readResult.value;
    const validation = _deps.evaluateRow
      ? _deps.evaluateRow(st, candidate, {
          excludeRowIdx: target.rowIdx,
          getAtt: (s, c) => _deps.getAtt ? _deps.getAtt(s, c) : null,
          getLabel: (s, c) => _deps.getAttDisplayName ? _deps.getAttDisplayName(s, c) : s.columnNames[c],
          applyCorrections: true
        })
      : { hasErrors: false, errors: [], warnings: [], corrections: [] };
    if (validation.hasErrors) {
      committing = false;
      const message = validation.errors.map((item) => item.message).filter(Boolean).join('\n') ||
        t('relation.spreadsheet.invalid_value', 'Invalid value');
      const invalidControl = editor.element.querySelector('input,select,textarea') || focusTarget;
      invalidControl.setAttribute('aria-invalid', 'true');
      invalidControl.title = message;
      if (_deps.showToast) _deps.showToast(message, 'error');
      invalidControl.focus({ preventScroll: true });
      return;
    }

    if (validation.corrections?.length && _deps.showToast) {
      _deps.showToast(validation.corrections.map((item) => item.message).filter(Boolean).join('\n'), 'success');
    }
    if (validation.warnings?.length && _deps.showToast) {
      _deps.showToast(validation.warnings.map((item) => item.message).filter(Boolean).join('\n'), 'warning');
    }

    const newValue = candidate[target.colIdx];
    if (!sameCellValue(oldValue, newValue)) {
      if (_deps.isAssociationAtt && _deps.isAssociationAtt(att) && _deps.syncAssociationDraftChanges) {
        _deps.syncAssociationDraftChanges(st, target.rowIdx, target.colIdx, oldValue, newValue);
      }
      if (_deps.stampAuditFields) _deps.stampAuditFields(st, candidate, false);
      for (let i = 0; i < currentRow.length; i++) currentRow[i] = candidate[i];
      logOperation(st, {
        op: 'inline_edit',
        id: getRowId(st, currentRow),
        column: st.columnNames[target.colIdx],
        old: oldValue,
        new: newValue
      });
      if (_deps.clearDerivedCache) _deps.clearDerivedCache(st);
      if (_deps.updateJsonOutput) _deps.updateJsonOutput(st);
    }
    done = true;
    committing = false;
    renderSpreadsheet(st);
    if (movement) moveAfterCellEdit(st, movement);
  };

  td.addEventListener('assoc-changed', () => finish(true), { once: true });
  editor.element.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      finish(false);
    } else if (e.key === 'Enter') {
      if (e.target?.tagName === 'TEXTAREA' && (e.shiftKey || e.altKey)) return;
      e.preventDefault();
      finish(true, { kind: 'down' });
    } else if (e.key === 'Tab') {
      e.preventDefault();
      finish(true, { kind: e.shiftKey ? 'previous' : 'next' });
    }
  });
  editor.element.addEventListener('focusout', (e) => {
    if (att && st.columnTypes[colIdx] === 'relation' && _deps.isAssociationAtt?.(att)) return;
    if (e.relatedTarget && td.contains(e.relatedTarget)) return;
    if (document.querySelector('[role="dialog"],.modal,.modal-overlay,.selection-dialog')) return;
    finish(true);
  });
  if (editor.element.querySelectorAll('input,select,textarea,button').length <= 1) {
    focusTarget.addEventListener('blur', () => {
      if (document.querySelector('[role="dialog"],.modal,.modal-overlay,.selection-dialog')) return;
      finish(true);
    });
  }
}

/**
 * @private Writes a scalar value to a cell, coercing numeric strings to numbers so
 * formulas compute correctly. Derived/computed cells are never written.
 * @returns {boolean} true if written, false if skipped (read-only).
 */
function setCellValue(st, rowIdx, colIdx, raw, expectedIdentity = null) {
  if (!evaluateSpreadsheetCellEditability(st, colIdx).canEditInline) return false;
  const row = st.relation.items[rowIdx];
  if (!row) return false;
  if (expectedIdentity && getStableRowIdentity(st, rowIdx) !== expectedIdentity.rowKey) return false;
  let v = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed === '') v = '';
    else if (!isNaN(Number(trimmed)) && /^[-+]?[0-9]*\.?[0-9]+([eE][-+]?[0-9]+)?$/.test(trimmed)) v = Number(trimmed);
    else v = raw;
  }
  row[colIdx] = v;
  return true;
}

/**
 * @private Resolves a pending edit's stable row/column identity against current data.
 * Returns null rather than redirecting a stale edit to a different row or column.
 */
function resolveIdentityTarget(st, rowKey, colKey) {
  if (!rowKey || !colKey || !st.relation || !Array.isArray(st.relation.items)) return null;
  const rowIdx = st.relation.items.findIndex((_, i) => getStableRowIdentity(st, i) === rowKey);
  const colIdx = Array.isArray(st.columnNames) ? st.columnNames.indexOf(colKey) : -1;
  if (rowIdx < 0 || colIdx < 0) return null;
  return { rowIdx, colIdx };
}

/** @private Moves to the next editable cell after a successful keyboard commit. */
function moveAfterCellEdit(st, movement) {
  const root = getScope(st);
  const table = root && root.querySelector('.spreadsheet-table-container .spreadsheet-table');
  if (!table || !st._ssActive) return;
  const cells = Array.from(table.querySelectorAll('td.ss-cell'));
  const active = st._ssActive;
  const currentIndex = cells.findIndex((td) =>
    Number(td.dataset.ssRow) === active.r && Number(td.dataset.ssCol) === active.c
  );
  if (currentIndex < 0) return;
  let target = null;
  if (movement.kind === 'down') {
    target = cells.slice(currentIndex + 1).find((td) =>
      Number(td.dataset.ssCol) === active.c &&
      isCellInlineEditable(st, Number(td.dataset.col))
    );
  } else {
    const direction = movement.kind === 'previous' ? -1 : 1;
    for (let i = currentIndex + direction; i >= 0 && i < cells.length; i += direction) {
      if (isCellInlineEditable(st, Number(cells[i].dataset.col))) {
        target = cells[i];
        break;
      }
    }
  }
  if (!target) return;
  const row = Number(target.dataset.ssRow);
  const col = Number(target.dataset.ssCol);
  st._ssSel = { r1: row, c1: col, r2: row, c2: col };
  setActiveFromCell(st, row, col);
  captureSelectionIdentity(st);
  applySelectionStyles(st, root);
  refreshFormulaBar(st, root);
  target.focus({ preventScroll: true });
}

/**
 * @private Reads a cell's output value as a string for copy/clipboard.
 */
function getCellOutput(st, rowIdx, colIdx) {
  if (_deps.isDerivedColumn && _deps.isDerivedColumn(st, colIdx)) {
    const d = _deps.resolveDerivedCell ? _deps.resolveDerivedCell(st, rowIdx, colIdx) : null;
    return d && !d.error ? formatScalar(d.value) : '';
  }
  const row = st.relation.items[rowIdx];
  const v = row ? row[colIdx] : null;
  const att = _deps.getAtt ? _deps.getAtt(st, colIdx) : null;
  if (st.columnTypes && st.columnTypes[colIdx] === 'relation' && _deps.isAssociationAtt && _deps.isAssociationAtt(att)) {
    if (v && Array.isArray(v.items) && v.items.length === 1) {
      const fk = getAssociationForeignKey(v.items[0], v);
      return fk != null ? String(fk) : '';
    }
    return '';
  }
  return formatScalarValue(v);
}

/** @private Clears any previous paste-error visual markers from the grid. */
function clearPasteErrorStyles(root) {
  if (!root) return;
  root.querySelectorAll('td.ss-paste-error').forEach((td) => {
    td.classList.remove('ss-paste-error');
    delete td.dataset.pasteError;
  });
}

/** @private True when an element is or lives inside a native/inline editable control. */
function isEditableElement(node) {
  if (!node || node.nodeType !== 1) return false;
  if (node.isContentEditable) return true;
  const tag = node.tagName ? node.tagName.toLowerCase() : '';
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  return !!node.closest(EDITABLE_SELECTOR);
}

/** @private True when a DOM node belongs to THIS spreadsheet instance's grid (not a nested relation). */
function isNodeOwnedByGrid(st, root, gridContainer, node) {
  if (!node || !gridContainer || !root) return false;
  const el = node.nodeType === 1 ? node : node.parentElement;
  if (!el || !gridContainer.contains(el)) return false;
  if (el.closest('.view-spreadsheet') !== root) return false;
  if (el.closest('.spreadsheet-table-container') !== gridContainer) return false;
  const ownerRel = st.container && st.container.closest ? st.container.closest('.relation-container') : null;
  const targetRel = el.closest('.relation-container');
  if (targetRel && ownerRel && targetRel !== ownerRel) return false;
  if (targetRel && !ownerRel && gridContainer.contains(targetRel)) return false;
  return true;
}

/** @private True when an open modal/dialog overlays the page. */
function isOpenModalDialog() {
  if (typeof document === 'undefined') return false;
  return !!document.querySelector(DIALOG_SELECTOR);
}

/**
 * @private Strict ownership & focus guard for clipboard and keyboard events on
 * the spreadsheet grid. Ensures editable fields, formula bar, quick search,
 * dialogs, and nested relations keep native copy/paste and key handling.
 */
function isOwnedGridEvent(st, root, gridContainer, e) {
  if (!e || e.defaultPrevented) return false;
  if (getCurrentView(st) !== 'spreadsheet') return false;
  if (!root || !root.isConnected || !gridContainer || !gridContainer.isConnected) {
    unmountSpreadsheet(st);
    return false;
  }
  if (isOpenModalDialog()) return false;
  const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
  if (!isNodeOwnedByGrid(st, root, gridContainer, activeEl)) return false;
  if (isEditableElement(activeEl)) return false;
  const target = e.target;
  if (!isNodeOwnedByGrid(st, root, gridContainer, target)) return false;
  if (isEditableElement(target)) return false;
  return true;
}

/**
 * @private Mounts grid-scoped keyboard and clipboard listeners once per grid
 * container mount. Repeated renders reuse the same mount; switching away or
 * replacing the container cleans up the previous mount.
 */
function mountSpreadsheetListeners(st, root) {
  if (typeof document === 'undefined') return;
  const gridContainer = getGridContainer(root);
  if (!gridContainer) return;

  if (st._ssMount && st._ssMount.gridContainer === gridContainer && st._ssMount.root === root) {
    return;
  }
  if (st._ssMount) {
    unmountSpreadsheet(st);
  }

  const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

  const onKeyDown = (e) => {
    if (!isOwnedGridEvent(st, root, gridContainer, e)) return;
    if (e.isComposing || e.keyCode === 229) return;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key && e.key.toLowerCase() === 'z') {
      if (undoLastSpreadsheetPaste(st)) {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }
    if (!st._ssActive) return;
    const target = e.target;
    const tag = target && target.tagName ? target.tagName.toLowerCase() : '';
    if (tag === 'button') return;
    const cell = target?.closest?.('td.ss-cell') || cellNodeAt(st, st._ssActive.r, st._ssActive.c);
    if (cell && e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      moveAfterCellEdit(st, { kind: e.shiftKey ? 'previous' : 'next' });
      return;
    }
    if (cell && e.key === 'F2') {
      e.preventDefault();
      e.stopPropagation();
      beginCellEdit(st, cell);
      return;
    }
    if (cell && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      e.stopPropagation();
      beginCellEdit(st, cell, e.key);
      return;
    }
    const delta = ARROWS[e.key];
    if (!delta) return;
    e.preventDefault();
    const { rowMin, rowMax, cols } = gridBounds(st);
    if (rowMax < 1 || cols < 1) return;
    const act = st._ssActive;
    const nr = Math.min(Math.max(act.r + delta[0], rowMin), rowMax);
    const nc = Math.min(Math.max(act.c + delta[1], 1), cols);
    if (e.shiftKey) {
      if (!st._ssSel) st._ssSel = { r1: act.r, c1: act.c, r2: act.r, c2: act.c };
      st._ssSel.r2 = nr;
      st._ssSel.c2 = nc;
    } else {
      st._ssSel = { r1: nr, c1: nc, r2: nr, c2: nc };
    }
    setActiveFromCell(st, nr, nc);
    captureSelectionIdentity(st);
    applySelectionStyles(st, getScope(st));
    refreshFormulaBar(st, getScope(st));
    const nextTd = cellNodeAt(st, nr, nc);
    if (nextTd) nextTd.focus({ preventScroll: true });
  };

  const onCopy = (e) => {
    if (!isOwnedGridEvent(st, root, gridContainer, e)) return;
    if (!st._ssSel) return;
    const text = buildSelectionTSV(st);
    if (text == null) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.clipboardData) e.clipboardData.setData('text/plain', text);
  };

  const onPaste = (e) => {
    if (!isOwnedGridEvent(st, root, gridContainer, e)) return;
    if (!st._ssActive) return;
    const cd = e.clipboardData;
    if (!cd) return;
    const text = cd.getData('text/plain');
    if (text == null || text === '') return;
    e.preventDefault();
    e.stopPropagation();
    pasteAtActive(st, text);
  };

  gridContainer.addEventListener('keydown', onKeyDown);
  gridContainer.addEventListener('copy', onCopy);
  gridContainer.addEventListener('paste', onPaste);

  st._ssClipboardWired = true;
  st._ssKbdWired = true;
  st._ssMount = {
    root,
    gridContainer,
    dragCleanup: null,
    cleanup: () => {
      gridContainer.removeEventListener('keydown', onKeyDown);
      gridContainer.removeEventListener('copy', onCopy);
      gridContainer.removeEventListener('paste', onPaste);
    }
  };
}

/**
 * @private Maps a spreadsheet (R, C) back to relation (rowIdx, colIdx) using the DOM
 * cell, which already carries both. Returns null if the cell isn't on this page.
 */
function cellNodeAt(st, R, C) {
  const root = getScope(st);
  if (!root) return null;
  return root.querySelector(`td.ss-cell[data-ss-row="${R}"][data-ss-col="${C}"]`);
}

/** @private Formats a spreadsheet (R, C) coordinate in the active notation (A1 or L#C#). */
function formatCoord(st, R, C) {
  const cell = cellNodeAt(st,R,C);
  if (cell) return st._ssNotation === 'lc' ? cell.dataset.lc : cell.dataset.a1;
  return st._ssNotation === 'lc' ? cellToLC(R, C) : cellToA1(R, C);
}

/** @private Builds a TSV string of the current selection (for copy). */
function buildSelectionTSV(st) {
  const sel = st._ssSel;
  if (!sel) return null;
  const rMin = Math.min(sel.r1, sel.r2), rMax = Math.max(sel.r1, sel.r2);
  const cMin = Math.min(sel.c1, sel.c2), cMax = Math.max(sel.c1, sel.c2);
  const lines = [];
  for (let R = rMin; R <= rMax; R++) {
    const cols = [];
    for (let C = cMin; C <= cMax; C++) {
      const node = cellNodeAt(st, R, C);
      if (!node) { cols.push(''); continue; }
      const rowIdx = parseInt(node.closest('tr').dataset.rowIdx, 10);
      const colIdx = parseInt(node.dataset.col, 10);
      cols.push(getCellOutput(st, rowIdx, colIdx));
    }
    lines.push(cols.join('\t'));
  }
  return lines.join('\n');
}

/** @private Reuses Task #820's typed value converter for a pasted cell. */
function parsePasteCellValue(st, colIdx, raw) {
  if (typeof _deps.parseSpreadsheetCellValue === 'function') {
    return _deps.parseSpreadsheetCellValue(st, colIdx, raw, {
      getAllEntities: _deps.getAllEntities
    });
  }
  if (typeof _deps.createSpreadsheetCellEditor === 'function') {
    const draft = st.relation.items[0] ? st.relation.items[0].slice() : [];
    const editor = _deps.createSpreadsheetCellEditor(st, 0, colIdx, draft);
    if (editor && editor.element) {
      const ctrl = editor.element.querySelector('input,select,textarea');
      if (ctrl) {
        if (ctrl.type === 'checkbox') ctrl.checked = String(raw).trim().toLowerCase() === 'true';
        else ctrl.value = String(raw ?? '');
      }
      return editor.read();
    }
  }
  return { value: String(raw ?? '') };
}

/**
 * Undoes the most recent spreadsheet paste transaction on `st`, restoring all
 * original values and audit fields as a single atomic operation.
 * @param {Object} [st=state] - Relation state.
 * @returns {boolean} True if an undo entry was reverted.
 */
export function undoLastSpreadsheetPaste(st = state) {
  if (!st || !Array.isArray(st._ssUndoStack) || st._ssUndoStack.length === 0) return false;
  while (st._ssUndoStack.length > 0) {
    const entry = st._ssUndoStack.pop();
    if (entry && !entry.undone) {
      return entry.undo();
    }
  }
  return false;
}

/**
 * @private Pastes TSV/Excel clipboard text starting at the active cell as a
 * typed, all-or-nothing, undoable transaction.
 * @returns {boolean} True if the block was valid and applied, false if rejected.
 */
function pasteAtActive(st, text) {
  const act = st._ssActive;
  const root = getScope(st);
  if (!act || !root) return false;

  const normalized = String(text).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const grid = normalized.split('\n').map((line) => line.split('\t'));
  if (grid.length > 1 && grid[grid.length - 1].length === 1 && grid[grid.length - 1][0] === '') {
    grid.pop();
  }
  if (!grid.length) return false;

  clearPasteErrorStyles(root);

  const table = root.querySelector('.spreadsheet-table-container .spreadsheet-table');
  const visibleColKeys = new Set();
  if (table) {
    table.querySelectorAll('thead .relation-th-sortable').forEach((th) => {
      if (!th.classList.contains('hidden')) {
        const colIdx = parseInt(th.dataset.col, 10);
        if (!isNaN(colIdx) && st.columnNames[colIdx]) visibleColKeys.add(st.columnNames[colIdx]);
      }
    });
  }

  const failures = [];
  const plannedCells = [];

  for (let dr = 0; dr < grid.length; dr++) {
    const cols = grid[dr];
    for (let dc = 0; dc < cols.length; dc++) {
      const R = act.r + dr;
      const C = act.c + dc;
      const coord = formatCoord(st, R, C);
      const rawVal = cols[dc];
      const node = cellNodeAt(st, R, C);

      if (!node || node.classList.contains('hidden')) {
        failures.push({ coord, node: null, reason: t('relation.spreadsheet.paste_out_of_bounds', 'Out of grid bounds') });
        continue;
      }

      const identity = identityForCell(st, node);
      if (!identity || !identity.rowKey || !identity.colKey || (visibleColKeys.size > 0 && !visibleColKeys.has(identity.colKey))) {
        failures.push({ coord, node, reason: t('relation.spreadsheet.paste_out_of_bounds', 'Out of grid bounds') });
        continue;
      }

      const target = resolveIdentityTarget(st, identity.rowKey, identity.colKey);
      if (!target) {
        failures.push({ coord, node, reason: t('relation.spreadsheet.edit_target_missing', 'The edited record is no longer available') });
        continue;
      }

      const editability = evaluateSpreadsheetCellEditability(st, target.colIdx);
      if (!editability.canEditInline) {
        const reason = editability.code === 'unsupported_type'
          ? t('relation.spreadsheet.paste_unsupported', 'This column does not support pasting')
          : editability.reason;
        failures.push({ coord, node, reason });
        continue;
      }

      const parsed = parsePasteCellValue(st, target.colIdx, rawVal);
      if (!parsed || parsed.error) {
        failures.push({
          coord,
          node,
          reason: (parsed && parsed.error) || t('relation.spreadsheet.invalid_value', 'Invalid value')
        });
        continue;
      }

      plannedCells.push({
        coord,
        node,
        rowKey: identity.rowKey,
        colKey: identity.colKey,
        rowIdx: target.rowIdx,
        colIdx: target.colIdx,
        value: parsed.value
      });
    }
  }

  // Group planned cells by target row and validate candidates without mutating live data.
  const rowPlans = new Map();
  if (failures.length === 0) {
    for (const cell of plannedCells) {
      let plan = rowPlans.get(cell.rowIdx);
      if (!plan) {
        const liveRow = st.relation.items[cell.rowIdx];
        plan = {
          rowIdx: cell.rowIdx,
          rowKey: cell.rowKey,
          liveRow,
          candidate: liveRow.slice(),
          cells: []
        };
        rowPlans.set(cell.rowIdx, plan);
      }
      plan.candidate[cell.colIdx] = cloneCellValue(cell.value);
      plan.cells.push(cell);
    }

    const shadowItems = st.relation.items.slice();
    for (const [rowIdx, plan] of rowPlans.entries()) {
      shadowItems[rowIdx] = plan.candidate;
    }
    const shadowSt = { ...st, relation: { ...st.relation, items: shadowItems } };

    for (const plan of rowPlans.values()) {
      const validation = _deps.evaluateRow
        ? _deps.evaluateRow(shadowSt, plan.candidate, {
            excludeRowIdx: plan.rowIdx,
            getAtt: (s, c) => _deps.getAtt ? _deps.getAtt(s, c) : null,
            getLabel: (s, c) => _deps.getAttDisplayName ? _deps.getAttDisplayName(s, c) : s.columnNames[c],
            applyCorrections: true
          })
        : { hasErrors: false, errors: [], warnings: [], corrections: [] };

      if (validation.hasErrors) {
        for (const err of (validation.errors || [])) {
          const matchedCell = plan.cells.find((c) => c.colIdx === err.colIdx || c.colKey === err.column) || plan.cells[0];
          failures.push({
            coord: matchedCell ? matchedCell.coord : formatCoord(st, act.r, act.c),
            node: matchedCell ? matchedCell.node : null,
            reason: err.message || t('relation.spreadsheet.invalid_value', 'Invalid value')
          });
        }
      }
    }
  }

  // Reject the entire block on any failure, showing invalid coordinates without mutating data.
  if (failures.length > 0) {
    const seenCoords = [];
    const seenReasons = [];
    for (const f of failures) {
      if (f.coord && !seenCoords.includes(f.coord)) seenCoords.push(f.coord);
      if (f.reason && !seenReasons.includes(f.reason)) seenReasons.push(f.reason);
      if (f.node) {
        f.node.classList.add('ss-paste-error');
        f.node.dataset.pasteError = f.reason;
      }
    }
    const coordsText = seenCoords.join(', ');
    const reasonText = seenReasons.join('; ');
    const message = tf(
      'relation.spreadsheet.paste_rejected',
      { coords: coordsText, reason: reasonText },
      `Paste cancelled — invalid cells: ${coordsText} (${reasonText})`
    );
    if (_deps.showToast) _deps.showToast(message, 'error');
    return false;
  }

  // Commit all validated changes atomically as a single undoable operation.
  const undoRows = [];
  const logChanges = [];

  for (const plan of rowPlans.values()) {
    const currentRow = plan.liveRow;
    const oldRowSnapshot = currentRow.map((val) => cloneCellValue(val));
    const candidate = plan.candidate;
    let rowChanged = false;

    for (const cell of plan.cells) {
      const oldVal = oldRowSnapshot[cell.colIdx];
      const newVal = candidate[cell.colIdx];
      if (!sameCellValue(oldVal, newVal)) {
        rowChanged = true;
        const att = _deps.getAtt ? _deps.getAtt(st, cell.colIdx) : null;
        if (_deps.isAssociationAtt && _deps.isAssociationAtt(att) && _deps.syncAssociationDraftChanges) {
          _deps.syncAssociationDraftChanges(st, plan.rowIdx, cell.colIdx, oldVal, newVal);
        }
      }
    }

    if (!rowChanged) continue;

    if (_deps.stampAuditFields) _deps.stampAuditFields(st, candidate, false);

    const touchedCols = [];
    for (let colIdx = 0; colIdx < currentRow.length; colIdx++) {
      if (!sameCellValue(oldRowSnapshot[colIdx], candidate[colIdx])) {
        const colKey = st.columnNames[colIdx];
        const att = _deps.getAtt ? _deps.getAtt(st, colIdx) : null;
        const isAssoc = !!(_deps.isAssociationAtt && _deps.isAssociationAtt(att));
        touchedCols.push({
          colKey,
          oldValue: oldRowSnapshot[colIdx],
          newValue: cloneCellValue(candidate[colIdx]),
          isAssoc
        });
        currentRow[colIdx] = candidate[colIdx];
      }
    }

    for (const cell of plan.cells) {
      const oldVal = oldRowSnapshot[cell.colIdx];
      const newVal = currentRow[cell.colIdx];
      if (!sameCellValue(oldVal, newVal)) {
        logChanges.push({
          id: getRowId(st, currentRow),
          column: cell.colKey,
          old: oldVal,
          new: cloneCellValue(newVal)
        });
      }
    }

    undoRows.push({ rowKey: plan.rowKey, touchedCols });
  }

  if (undoRows.length === 0) return true;

  const anchorCoord = formatCoord(st, act.r, act.c);
  logOperation(st, {
    op: 'spreadsheet_paste',
    count: logChanges.length,
    anchor: anchorCoord,
    changes: logChanges
  });

  const undoEntry = {
    undone: false,
    undo: () => {
      if (undoEntry.undone) return false;
      undoEntry.undone = true;
      for (const rowEntry of undoRows) {
        for (const colEntry of rowEntry.touchedCols) {
          const target = resolveIdentityTarget(st, rowEntry.rowKey, colEntry.colKey);
          if (!target) continue;
          const row = st.relation.items[target.rowIdx];
          const currentVal = row[target.colIdx];
          const restoredVal = cloneCellValue(colEntry.oldValue);
          if (colEntry.isAssoc && _deps.syncAssociationDraftChanges) {
            _deps.syncAssociationDraftChanges(st, target.rowIdx, target.colIdx, currentVal, restoredVal);
          }
          row[target.colIdx] = restoredVal;
        }
      }
      logOperation(st, {
        op: 'spreadsheet_paste_undo',
        count: logChanges.length,
        anchor: anchorCoord
      });
      if (_deps.clearDerivedCache) _deps.clearDerivedCache(st);
      renderSpreadsheet(st);
      if (_deps.showToast) _deps.showToast(t('relation.spreadsheet.paste_undone', 'Paste undone'), 'info');
      return true;
    }
  };

  if (!Array.isArray(st._ssUndoStack)) st._ssUndoStack = [];
  st._ssUndoStack.push(undoEntry);
  if (st._ssUndoStack.length > 50) st._ssUndoStack.shift();

  if (_deps.clearDerivedCache) _deps.clearDerivedCache(st);
  renderSpreadsheet(st);
  if (_deps.showToast) {
    _deps.showToast(t('relation.spreadsheet.pasted', 'Pasted'), 'success', 5000, {
      actionLabel: t('relation.toast.undo', 'Undo'),
      onAction: () => undoEntry.undo()
    });
  }
  return true;
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** @private Returns the spreadsheet derived config for an att, or null. */
function getSpreadsheetCfg(att) {
  if (att && att.derived && att.derived.mode === 'spreadsheet') return att.derived;
  return null;
}

/** @private True when a column is a simple scalar that supports inline edit. */
function isCellInlineEditable(st, colIdx) {
  return evaluateSpreadsheetCellEditability(st, colIdx).canEditInline;
}

/** @private Unwraps number objects before formatting as a scalar string. */
function formatScalarValue(v) {
  if (v && typeof v === 'object') {
    if ('value' in v && (typeof v.value === 'number' || typeof v.value === 'boolean' || typeof v.value === 'string')) {
      return formatScalar(v.value);
    }
    return '';
  }
  return formatScalar(v);
}

/** @private Formats a scalar value for display/clipboard. */
function formatScalar(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  return String(v);
}

// ---------------------------------------------------------------------------
// "Novo campo calculado" draft dialog (non-mutating until validated & confirmed)
// ---------------------------------------------------------------------------

/** @const {string[]} Result types selectable in the New Calculated Field dialog. */
const CALC_RESULT_TYPES = ['number', 'int', 'float', 'string', 'boolean', 'date', 'datetime', 'time', 'select'];

/** @private Suggests the next unique technical name (`formula`, `formula_2`, ...). */
function suggestUniqueFormulaName(st) {
  const existing = new Set(Array.isArray(st?.columnNames) ? st.columnNames : []);
  let name = 'formula';
  let n = 1;
  while (existing.has(name)) {
    n += 1;
    name = 'formula_' + n;
  }
  return name;
}

/** @private Validates the technical name of a draft calculated column. */
function validateTechnicalName(rawName, existingNames) {
  const name = String(rawName || '').trim();
  if (!name) return t('relation.spreadsheet.err_name_empty', 'Indique um nome técnico para o campo.');
  if (!/^[A-Za-z_À-ÿ][A-Za-z0-9_À-ÿ]*$/.test(name)) {
    return t('relation.spreadsheet.err_name_invalid', 'Nome técnico inválido (use letras, números e _).');
  }
  if (Array.isArray(existingNames) && existingNames.includes(name)) {
    return tf('relation.spreadsheet.err_name_duplicate', { name }, 'Já existe um campo com o nome técnico "{name}".');
  }
  return null;
}

/**
 * Opens the «Novo campo calculado» draft modal. Collects technical name, title,
 * result type, formula, and position, shows available fields by name and a live
 * preview of up to 3 records, and validates everything before committing once.
 * Cancelling leaves columns, rows, options, and operation log untouched.
 *
 * @param {Object} [st=state] - Relation state.
 * @returns {HTMLElement|null} The created overlay element, or null when blocked.
 */
export function openNewCalculatedFieldDialog(st = state) {
  if (!st || !st.relation || typeof document === 'undefined') return null;
  if (_deps.canAuthorDerived && !_deps.canAuthorDerived()) {
    if (_deps.showToast) _deps.showToast(t('relation.structure.dv_rbac_denied', 'Permission denied'), 'error');
    return null;
  }

  // Close any previously open instance of this dialog.
  document.querySelectorAll('.ss-calc-dialog-overlay').forEach((el) => el.remove());

  const existingNames = Array.isArray(st.columnNames) ? st.columnNames.slice() : [];
  const suggestedName = suggestUniqueFormulaName(st);
  const defaultTitle = t('relation.spreadsheet.formula_column_name', 'Fórmula');
  const visIndices = _deps.getVisibleColumnIndices
    ? _deps.getVisibleColumnIndices(st)
    : existingNames.map((_, i) => i);
  const selCol = selectedColumnName(st);
  const defaultPos = (selCol && existingNames.includes(selCol)) ? selCol : '__end__';

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay ss-calc-dialog-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.dataset.testid = 'dialog-ss-new-calc';

  const dialog = document.createElement('div');
  dialog.className = 'modal ss-calc-dialog';
  dialog.innerHTML = `
    <div class="modal-header ss-calc-dialog-header">
      <h3 class="ss-calc-dialog-title">${escapeHtml(t('relation.spreadsheet.new_calc_title', 'Novo campo calculado'))}</h3>
      <button type="button" class="ss-calc-close" data-testid="button-ss-calc-close" aria-label="${escapeHtml(t('relation.common.cancel', 'Cancelar'))}">×</button>
    </div>
    <div class="modal-body ss-calc-dialog-body">
      <div class="ss-calc-scope-warning" data-testid="text-ss-calc-scope">${escapeHtml(t('relation.spreadsheet.new_calc_scope_warning', 'Esta fórmula define e calcula toda a coluna dinamicamente (só de leitura). Os resultados não são guardados como valores manuais nas linhas.'))}</div>
      <div class="ss-calc-form-grid">
        <label class="ss-calc-field">
          <span>${escapeHtml(t('relation.spreadsheet.field_tech_name', 'Nome técnico'))}</span>
          <input type="text" class="ss-calc-name" data-testid="input-ss-calc-name" value="${escapeHtml(suggestedName)}" />
        </label>
        <label class="ss-calc-field">
          <span>${escapeHtml(t('relation.spreadsheet.field_title', 'Título'))}</span>
          <input type="text" class="ss-calc-title" data-testid="input-ss-calc-title" value="${escapeHtml(defaultTitle)}" />
        </label>
        <label class="ss-calc-field">
          <span>${escapeHtml(t('relation.spreadsheet.field_result_type', 'Tipo de resultado'))}</span>
          <select class="ss-calc-type" data-testid="select-ss-calc-type">
            ${CALC_RESULT_TYPES.map((tp) => `<option value="${tp}"${tp === 'number' ? ' selected' : ''}>${escapeHtml(tp)}</option>`).join('')}
          </select>
        </label>
        <label class="ss-calc-field">
          <span>${escapeHtml(t('relation.spreadsheet.field_position', 'Posição'))}</span>
          <select class="ss-calc-position" data-testid="select-ss-calc-position">
            <option value="__start__">${escapeHtml(t('relation.spreadsheet.pos_start', 'No início'))}</option>
            ${visIndices.map((ci) => {
              const cn = existingNames[ci];
              const disp = _deps.getAttDisplayName ? _deps.getAttDisplayName(st, ci) : cn;
              const lbl = disp && disp !== cn ? `${disp} (${cn})` : cn;
              const selected = cn === defaultPos ? ' selected' : '';
              return `<option value="${escapeHtml(cn)}"${selected}>${escapeHtml(tf('relation.spreadsheet.pos_after', { col: lbl }, 'Depois de ' + lbl))}</option>`;
            }).join('')}
            <option value="__end__"${defaultPos === '__end__' ? ' selected' : ''}>${escapeHtml(t('relation.spreadsheet.pos_end', 'No fim'))}</option>
          </select>
        </label>
      </div>
      <div class="ss-calc-fields-section">
        <div class="ss-calc-section-label">${escapeHtml(t('relation.spreadsheet.available_fields', 'Campos disponíveis (clique para inserir)'))}</div>
        <div class="ss-calc-fields-list" data-testid="list-ss-calc-fields"></div>
      </div>
      <label class="ss-calc-field ss-calc-formula-field">
        <span>${escapeHtml(t('relation.spreadsheet.field_formula', 'Fórmula'))}</span>
        <input type="text" class="ss-calc-formula" data-testid="input-ss-calc-formula"
          placeholder="${escapeHtml(t('relation.spreadsheet.formula_placeholder', 'Introduza um valor ou =fórmula'))}" />
      </label>
      <div class="ss-calc-errors ss-hidden" data-testid="text-ss-calc-errors" role="alert"></div>
      <div class="ss-calc-preview-section">
        <div class="ss-calc-section-label">${escapeHtml(t('relation.spreadsheet.preview_heading', 'Prévia (até 3 registos)'))}</div>
        <div class="ss-calc-preview-list" data-testid="list-ss-calc-preview"></div>
      </div>
    </div>
    <div class="modal-footer ss-calc-dialog-footer">
      <button type="button" class="btn ss-calc-cancel" data-testid="button-ss-calc-cancel">${escapeHtml(t('relation.common.cancel', 'Cancelar'))}</button>
      <button type="button" class="btn btn-primary ss-calc-confirm" data-testid="button-ss-calc-confirm">${escapeHtml(t('relation.spreadsheet.create_calc_btn', 'Criar campo calculado'))}</button>
    </div>
  `;
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  const nameInput = dialog.querySelector('.ss-calc-name');
  const titleInput = dialog.querySelector('.ss-calc-title');
  const typeSelect = dialog.querySelector('.ss-calc-type');
  const posSelect = dialog.querySelector('.ss-calc-position');
  const formulaInput = dialog.querySelector('.ss-calc-formula');
  const fieldsList = dialog.querySelector('.ss-calc-fields-list');
  const errorsBox = dialog.querySelector('.ss-calc-errors');
  const previewList = dialog.querySelector('.ss-calc-preview-list');

  // Populate available fields by technical name (with column letter/C#).
  const addressModel = buildAddressModel(st);
  existingNames.forEach((cn, ci) => {
    const disp = _deps.getAttDisplayName ? _deps.getAttDisplayName(st, ci) : cn;
    const visPos = visIndices.indexOf(ci);
    const addr = visPos >= 0 ? columnHeaderLabel(st, addressModel.letterCols.indexOf(ci)+1) : '';
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'ss-calc-field-chip';
    chip.dataset.fieldName = cn;
    chip.dataset.testid = `chip-ss-field-${cn}`;
    chip.title = disp && disp !== cn ? `${disp} (${cn})` : cn;
    chip.textContent = addr ? `${cn} (${addr})` : cn;
    chip.addEventListener('click', () => {
      const cur = formulaInput.value || '';
      const start = typeof formulaInput.selectionStart === 'number' ? formulaInput.selectionStart : cur.length;
      const end = typeof formulaInput.selectionEnd === 'number' ? formulaInput.selectionEnd : cur.length;
      const prefix = cur.trim() === '' ? '=' : '';
      const next = prefix + cur.slice(0, start) + cn + cur.slice(end);
      formulaInput.value = next;
      const caret = (prefix ? 1 : 0) + start + cn.length;
      try { formulaInput.setSelectionRange(caret, caret); } catch (_) {}
      formulaInput.focus({ preventScroll: true });
      refreshPreview(false);
    });
    fieldsList.appendChild(chip);
  });

  const renderErrors = (messages) => {
    if (!messages || messages.length === 0) {
      errorsBox.textContent = '';
      errorsBox.classList.add('ss-hidden');
      return;
    }
    errorsBox.innerHTML = messages.map((m) => `<div class="ss-calc-error-line">${escapeHtml(m)}</div>`).join('');
    errorsBox.classList.remove('ss-hidden');
  };

  const evaluateDraft = () => {
    const techName = String(nameInput.value || '').trim();
    const title = String(titleInput.value || '').trim() || techName || defaultTitle;
    const type = typeSelect.value || 'number';
    const position = posSelect.value || '__end__';
    const formula = String(formulaInput.value || '').trim();
    const nameErr = validateTechnicalName(techName, existingNames);
    const res = validateSpreadsheetFormula(
      st,
      { mode: 'spreadsheet', formula, type, options: {} },
      {
        targetColIdx: -1,
        targetColName: techName || '__draft__',
        insertAfterColName: position,
        fieldLabel: title,
        previewLimit: 3
      }
    );
    const allErrors = [];
    if (nameErr) allErrors.push(nameErr);
    if (!res.valid) {
      res.errors.forEach((e) => allErrors.push(formatSpreadsheetFormulaError(e, t, tf)));
    }
    return { techName, title, type, position, formula, res, allErrors };
  };

  const refreshPreview = (showEmptyErrors) => {
    const { formula, res, allErrors } = evaluateDraft();
    const items = Array.isArray(st.relation.items) ? st.relation.items : [];
    if (!formula) {
      renderErrors(showEmptyErrors ? allErrors : []);
      previewList.innerHTML = `<div class="ss-calc-preview-empty">${escapeHtml(
        items.length === 0
          ? t('relation.spreadsheet.preview_empty', 'Sem registos para prévia.')
          : t('relation.spreadsheet.preview_enter_formula', 'Introduza uma fórmula para ver a prévia.')
      )}</div>`;
      return;
    }

    renderErrors(allErrors);

    if (items.length === 0) {
      previewList.innerHTML = `<div class="ss-calc-preview-empty">${escapeHtml(t('relation.spreadsheet.preview_empty', 'Sem registos para prévia.'))}</div>`;
      return;
    }

    if (res.previewRows.length === 0) {
      previewList.innerHTML = `<div class="ss-calc-preview-empty">—</div>`;
      return;
    }

    previewList.innerHTML = res.previewRows.map((row) => {
      const recLabel = row.recordId != null ? `#${row.recordId} (L${row.recordNumber})` : `L${row.recordNumber}`;
      const valHtml = row.error
        ? `<span class="ss-calc-preview-err">${escapeHtml(row.error)}</span>`
        : `<span class="ss-calc-preview-val">${escapeHtml(formatScalar(row.value))}</span>`;
      return `<div class="ss-calc-preview-row" data-testid="preview-ss-row-${row.recordNumber}">
        <span class="ss-calc-preview-rec">${escapeHtml(tf('relation.spreadsheet.preview_record', { record: recLabel }, 'Registo ' + recLabel))}</span>
        ${valHtml}
      </div>`;
    }).join('');
  };

  const closeDialog = () => {
    document.removeEventListener('keydown', onKeyDown, true);
    overlay.remove();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeDialog();
    }
  };
  document.addEventListener('keydown', onKeyDown, true);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeDialog();
  });
  dialog.querySelector('.ss-calc-close').addEventListener('click', closeDialog);
  dialog.querySelector('.ss-calc-cancel').addEventListener('click', closeDialog);

  nameInput.addEventListener('input', () => refreshPreview(false));
  titleInput.addEventListener('input', () => refreshPreview(false));
  typeSelect.addEventListener('change', () => refreshPreview(false));
  posSelect.addEventListener('change', () => refreshPreview(false));
  formulaInput.addEventListener('input', () => refreshPreview(false));
  formulaInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      dialog.querySelector('.ss-calc-confirm').click();
    }
  });

  dialog.querySelector('.ss-calc-confirm').addEventListener('click', () => {
    const { techName, title, type, position, formula, allErrors } = evaluateDraft();
    if (allErrors.length > 0) {
      refreshPreview(true);
      if (_deps.showToast) _deps.showToast(allErrors[0], 'error');
      return;
    }
    const storedFormula = lowerSameRowReferencesToAttributeKeys(formula, st, { anchorRow: 1 });
    if (_deps.addFormulaColumn) {
      _deps.addFormulaColumn(st, { name: techName, title, type, formula: storedFormula, position });
    }
    closeDialog();
    renderSpreadsheet(st);
  });

  refreshPreview(false);
  formulaInput.focus({ preventScroll: true });
  return overlay;
}
