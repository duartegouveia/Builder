/**
 * Renders a unified derived cell (lookup OR generic derived) into a td/th.
 *
 * Extracted from relation-builder.js (the entry module has no exports) so the
 * real lookup-error branch — including the clickable "jump to this broken row"
 * indicator — can be exercised under test. Host helpers are injected through
 * setDerivedCellDeps; relation-builder.js wires the production implementations
 * and re-exports appendDerivedCellInput under the same name (zero call-site
 * churn: it is still passed straight into setTableDeps).
 */

import { DEFAULT_REL_OPTIONS } from '../core/constants.js';

let _deps = {};

/**
 * Injects the host helpers appendDerivedCellInput needs.
 * @param {object} deps
 * @param {Function} deps.resolveDerivedCell - (st, rowIdx, colIdx) → result | null
 * @param {Function} deps.createInputForType - builds the read-only value display
 * @param {Function} deps.applyConditionalFormatting - paints conditional styles
 * @param {Function} deps.setHighlightedRow - (st, rowIdx) state setter
 * @param {Function} deps.handleRowOperation - (st, rowIdx, action) dialog opener
 */
export function setDerivedCellDeps(deps) {
  _deps = deps || {};
}

/**
 * Renders a unified derived cell (lookup OR generic derived) into a td/th element.
 * Derived columns share a single calc/recalc path via resolveDerivedCell(): they are
 * always read-only, and evaluation errors are surfaced explicitly in the cell instead
 * of silently failing or breaking the view.
 *
 * @param {HTMLElement} cellEl - The td/th to render into.
 * @param {object} st - Relation state.
 * @param {number} rowIdx - Row index in st.relation.items.
 * @param {number} colIdx - Column index.
 * @param {boolean} applyCond - Whether to apply conditional formatting on the value.
 * @returns {boolean} True if the column is derived and was handled; false otherwise.
 */
export function appendDerivedCellInput(cellEl, st, rowIdx, colIdx, applyCond) {
  const { resolveDerivedCell, createInputForType, applyConditionalFormatting, setHighlightedRow, handleRowOperation } = _deps;
  const result = resolveDerivedCell(st, rowIdx, colIdx);
  if (!result) return false;
  if (result.error) {
    const span = document.createElement('span');
    span.className = 'relation-cell-derived-error';
    span.textContent = '⚠ ' + result.error;
    span.title = result.error;
    cellEl.classList.add('relation-cell-has-derived-error');
    cellEl.appendChild(span);
    return true;
  }
  if (result.errorInfo) {
    const info = result.errorInfo;
    const msg = (info.messageKey ? tf(info.messageKey, info.params) : info.message) || info.message;
    const isWarning = info.severity === 'warning';
    const span = document.createElement('span');
    span.className = 'relation-cell-lookup-error relation-cell-lookup-error-clickable' + (isWarning ? ' relation-cell-lookup-warning' : '');
    span.textContent = '⚠ ' + msg;
    // The per-cell indicator is clickable: jump straight to this one broken
    // record (highlight + scroll, then open it for editing) so users can fix
    // breakage one row at a time, alongside the header-badge column filter.
    span.title = msg + '\n' + t('relation.lookup.cell_click_to_fix');
    span.setAttribute('role', 'button');
    span.setAttribute('tabindex', '0');
    span.dataset.testid = `cell-lookup-error-${rowIdx}-${colIdx}`;
    const openBrokenRow = (ev) => {
      ev.stopPropagation();
      // Highlight + scroll so the row stays marked after any dialog closes.
      setHighlightedRow(st, rowIdx);
      const tr = cellEl.closest('tr');
      if (tr) {
        const tbody = tr.closest('tbody');
        if (tbody) tbody.querySelectorAll('tr.row-highlighted').forEach(r => r.classList.remove('row-highlighted'));
        tr.classList.add('row-highlighted');
        try { tr.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_e) {}
      }
      // Open the record so the broken reference can be fixed in place. Respect
      // the relation's configured line operations; fall back to view-only, or to
      // just the highlight when neither edit nor view is available.
      const lineOptions = st.rel_options.general_line_options || DEFAULT_REL_OPTIONS.general_line_options;
      const action = lineOptions.includes('Edit') ? 'edit-row' : (lineOptions.includes('View') ? 'view-row' : null);
      if (action) handleRowOperation(st, rowIdx, action);
    };
    span.addEventListener('click', openBrokenRow);
    span.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        openBrokenRow(ev);
      }
    });
    cellEl.classList.add(isWarning ? 'relation-cell-has-lookup-warning' : 'relation-cell-has-lookup-error');
    cellEl.appendChild(span);
    return true;
  }
  cellEl.appendChild(createInputForType(result.type || 'string', result.value, rowIdx, colIdx, false, st, result.options));
  if (applyCond) applyConditionalFormatting(result.value, colIdx, cellEl, rowIdx, st);
  return true;
}
