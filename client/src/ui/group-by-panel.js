/**
 * @file ui/group-by-panel.js — Group-by panel renderer for the Relation Builder.
 *
 * Extracted from the Relation Builder entry module so the panel's option-building
 * DOM can be exercised in isolation. Pure/importable helpers (state accessors,
 * unique-value/option/count resolution, escaping) are imported directly; the
 * host-owned DOM lookup (`el`, `isInsideNestedRelation`), translator (`t`), and
 * view re-renderers (`renderCardsView`, `renderTable`) are supplied via
 * setGroupByPanelDeps so existing call sites stay untouched.
 */

import { logOperation } from '../core/utils.js';
import { getColumnOptions } from '../core/options.js';
import { getUniqueValuesForColumn } from '../core/filtering.js';
import { getGroupItemCount } from '../core/grouping.js';
import {
  state,
  getGroupByColumns,
  setGroupByColumns,
  getGroupBySelectedValues,
  setGroupBySelectedValues,
  getUiState,
  getCurrentView,
  setCurrentPage,
} from '../core/state.js';

let _deps = {};
export function setGroupByPanelDeps(deps) { _deps = deps || {}; }
function el(...a) { return _deps.el(...a); }
function t(...a) { return _deps.t(...a); }
function escapeHtml(...a) { return _deps.escapeHtml(...a); }
function isInsideNestedRelation(...a) { return _deps.isInsideNestedRelation(...a); }
function renderCardsView(...a) { return _deps.renderCardsView(...a); }
function renderTable(...a) { return _deps.renderTable(...a); }

/**
 * Renders the group-by indicator panel: one labelled <select> per active
 * group-by column, each listing an "All (#total)" option plus one option per
 * distinct computed value with a "#count" suffix. Calculated (derived/lookup)
 * columns are handled transparently because the unique values and per-value
 * counts are resolved via the grouping engine, which computes their cells.
 * @param {object} [st=state] - Relation state.
 */
export function renderGroupByPanel(st = state) {
  let panelContainer = null;
  if (st.container) {
    const mainPanel = st.container.querySelector(':scope > .relation-flex-wrapper > .relation-main-panel');
    const scope = mainPanel || st.container;
    const candidates = scope.querySelectorAll('.group-by-panel-container');
    for (const c of candidates) {
      if (!isInsideNestedRelation(c, scope)) { panelContainer = c; break; }
    }
  } else {
    panelContainer = el('.group-by-panel-container');
  }

  if (!panelContainer) return;

  panelContainer.innerHTML = '';

  if (getGroupByColumns(st).length === 0) return;

  const groupInfo = document.createElement('div');
  groupInfo.className = 'group-by-indicator';

  let groupHtml = '<span>' + t('relation.common.grouped_by') + ':</span>';
  getGroupByColumns(st).forEach(colIdx => {
    const colName = st.columnNames[colIdx];
    const uniqueValues = getUniqueValuesForColumn(colIdx, st);
    const currentValue = getGroupBySelectedValues(st)[colIdx];
    const hasSelection = currentValue !== undefined;

    const colType = st.columnTypes[colIdx];
    const totalItems = st.relation.items ? st.relation.items.length : 0;

    const getItemCountForValue = (value) => getGroupItemCount(st, colIdx, value);

    groupHtml += `
      <div class="group-by-col" data-col="${colIdx}">
        <strong>${colName}:</strong>
        <select class="group-value-select" data-col="${colIdx}">
          <option value="__all__"${!hasSelection ? ' selected' : ''}>All (${uniqueValues.length}) #${totalItems}</option>
          ${uniqueValues.map(v => {
            const val = v === null ? '__null__' : v;
            const itemCount = getItemCountForValue(v);
            let label;
            if (v === null) {
              label = '(null)';
            } else if (colType === 'select') {
              const colOptions = getColumnOptions(st, colName);
              label = (colOptions && colOptions[v] !== undefined) ? colOptions[v] : String(v);
            } else {
              label = String(v);
            }
            const selected = hasSelection && String(currentValue) === String(v) ? ' selected' : '';
            return `<option value="${val}"${selected}>${escapeHtml(label)} #${itemCount}</option>`;
          }).join('')}
        </select>
        <button class="btn-remove-group" data-col="${colIdx}" title="${t('relation.common.remove_grouping')}">✕</button>
      </div>
    `;
  });
  groupHtml += '<button class="btn-clear-groups" data-testid="button-clear-groups">✕ Clear</button>';

  groupInfo.innerHTML = groupHtml;
  panelContainer.appendChild(groupInfo);

  groupInfo.querySelector('.btn-clear-groups')?.addEventListener('click', () => {
    setGroupByColumns(st, []);
    setGroupBySelectedValues(st, {});
    getUiState(st).groupAllKeepVisible = false;
    logOperation(st, { op: 'clear_groups' });
    renderGroupByPanel(st);
    const currentView = getCurrentView(st);
    if (currentView === 'cards') {
      renderCardsView(st);
    } else if (currentView === 'table') {
      renderTable(st);
    }
  });

  groupInfo.querySelectorAll('.group-value-select').forEach(select => {
    select.addEventListener('change', (e) => {
      const colIdx = parseInt(e.target.dataset.col);
      const value = e.target.value;

      if (value === '__all__') {
        delete getGroupBySelectedValues(st)[colIdx];
      } else if (value === '__null__') {
        getGroupBySelectedValues(st)[colIdx] = null;
      } else {
        getGroupBySelectedValues(st)[colIdx] = value;
      }

      logOperation(st, { op: 'group_select_value', column: st.columnNames[colIdx], value: value === '__all__' ? null : (value === '__null__' ? null : value) });

      setCurrentPage(st, 1);
      const currentView = getCurrentView(st);
      if (currentView === 'cards') {
        renderCardsView(st);
      } else if (currentView === 'table') {
        renderTable(st);
      }
    });
  });

  groupInfo.querySelectorAll('.btn-remove-group').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const colIdx = parseInt(e.target.dataset.col);
      const currentGroups = getGroupByColumns(st);
      const newGroups = currentGroups.filter(idx => idx !== colIdx);
      setGroupByColumns(st, newGroups);
      delete getGroupBySelectedValues(st)[colIdx];
      getUiState(st).groupAllKeepVisible = false;
      logOperation(st, { op: 'remove_group', column: st.columnNames[colIdx] });
      setCurrentPage(st, 1);
      renderGroupByPanel(st);
      const currentView = getCurrentView(st);
      if (currentView === 'cards') {
        renderCardsView(st);
      } else if (currentView === 'table') {
        renderTable(st);
      }
    });
  });
}
