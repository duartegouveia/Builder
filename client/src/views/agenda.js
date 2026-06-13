/**
 * @file views/agenda.js — Agenda (calendar) view rendering
 *
 * Extracts the date/datetime columns of a relation into per-column date
 * sets and renders them through the global Agenda calendar widget
 * (`window.createAgendaView` / `window.renderAgendaLegend`), with a
 * drill-down table for the rows of a clicked day.
 *
 * Extracted from the Relation Builder God object. Pure helpers are
 * imported directly; the two host-owned helpers (`elMain`,
 * `numericToGregorianDisplay`) are supplied via `setAgendaDeps`.
 */

import { resolveColumnKind } from '../core/column-introspection.js';
import { getAttI18nTitle } from '../core/attribute-display.js';
import { escapeHtml } from '../core/utils.js';
import { jdnToGregorian } from '../calendar-engine.js';

/** @type {Object} Dependency-injection container populated by `setAgendaDeps`. */
let _deps = {};

/**
 * Registers host-owned helpers used by this module.
 * @param {Object} deps - Map with `elMain` and `numericToGregorianDisplay`.
 */
export function setAgendaDeps(deps) {
  _deps = deps || {};
}

function elMain(selector, st) { return _deps.elMain(selector, st); }
function numericToGregorianDisplay(numeric) { return _deps.numericToGregorianDisplay(numeric); }

/**
 * Extracts date/datetime column values from a relation state for agenda/calendar display.
 * Iterates all columns, finds date/datetime kinds, and collects date strings per column.
 * Supports multiple date formats: numeric JDN objects, ISO strings, raw numbers, and Date instances.
 * @param {object} st - Relation state with columnTypes, columnNames, and relation.items
 * @returns {Array<{name:string, color:string, dates:Array<{date:string, rowId:number}>, visible:boolean, colIdx:number}>}
 *   Array of date sets, one per date/datetime column, each with extracted dates and a cycling color
 * @issue Uses a fixed 8-color palette that may not be sufficient for relations with many date columns
 * @issue Does not handle timezone offsets for string-based date parsing
 */
export function extractAgendaDates(st) {
  const items = st?.relation?.items || st?.data;
  if (!items || !st.columnTypes) return [];
  const dateSets = [];
  const colors = ['#4a9eff', '#e53935', '#43a047', '#fb8c00', '#8e24aa', '#00acc1', '#d81b60', '#5c6bc0'];
  let colorIdx = 0;
  for (let c = 0; c < st.columnTypes.length; c++) {
    const rawKind = st.columnTypes[c];
    const kind = resolveColumnKind(rawKind);
    if (kind !== 'date' && kind !== 'datetime') continue;
    const name = getAttI18nTitle(st, c) || st.columnNames[c] || 'Date ' + c;
    const dates = [];
    for (let r = 0; r < items.length; r++) {
      const val = items[r][c];
      if (!val) continue;
      let dateStr = null;
      if (typeof val === 'object' && val.numeric !== undefined) {
        const jdn = Math.round(val.numeric);
        const greg = jdnToGregorian(jdn);
        if (greg) {
          dateStr = greg.year + '-' + String(greg.month).padStart(2, '0') + '-' + String(greg.day).padStart(2, '0');
        }
      } else if (typeof val === 'string') {
        const d = new Date(val);
        if (!isNaN(d.getTime())) {
          dateStr = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        }
      } else if (typeof val === 'number') {
        const jdn = Math.round(val);
        const greg = jdnToGregorian(jdn);
        if (greg) {
          dateStr = greg.year + '-' + String(greg.month).padStart(2, '0') + '-' + String(greg.day).padStart(2, '0');
        }
      } else if (val instanceof Date) {
        dateStr = val.getFullYear() + '-' + String(val.getMonth() + 1).padStart(2, '0') + '-' + String(val.getDate()).padStart(2, '0');
      }
      if (dateStr) {
        dates.push({ date: dateStr, rowId: r });
      }
    }
    dateSets.push({ name: name, color: colors[colorIdx % colors.length], dates: dates, visible: true, colIdx: c });
    colorIdx++;
  }
  return dateSets;
}

/**
 * Renders the agenda/calendar view for a relation state into its `.view-agenda` container.
 * Delegates calendar rendering to the global `window.createAgendaView` widget and wires a
 * drill-down table that lists matching rows when a day is clicked.
 * @param {object} st - Relation state (defaults handled by caller / global state).
 */
export function renderAgendaView(st) {
  const container = st.container ? st.container.querySelector('.view-agenda') : elMain('.view-agenda', st);
  if (!container) return;
  container.innerHTML = '';
  const dateSets = extractAgendaDates(st);
  if (typeof window.createAgendaView === 'function') {
    const calendarContainer = document.createElement('div');
    calendarContainer.className = 'rel-agenda-calendar-wrap';
    container.appendChild(calendarContainer);
    const legendContainer = document.createElement('div');
    legendContainer.className = 'rel-agenda-legend-wrap';
    container.appendChild(legendContainer);
    const drillArea = document.createElement('div');
    drillArea.className = 'rel-agenda-drill-area';
    container.appendChild(drillArea);
    const agendaConfig = (st.rel_options && st.rel_options.agenda_config) || {};
    const view = window.createAgendaView(calendarContainer, {
      viewMode: agendaConfig.viewMode || 'month',
      year: new Date().getFullYear(),
      month: new Date().getMonth(),
      day: new Date().getDate(),
      dateSets: dateSets,
      locale: window.currentLang || 'en',
      t: window.t || function(k) { return k; },
      onDayClick: function(key, entries) {
        drillArea.innerHTML = '';
        if (!entries || !entries.length) return;
        let tableHtml = '<h4>' + escapeHtml(key) + '</h4><table class="rel-agenda-drill-table"><thead><tr>';
        const visibleCols = st.columnNames.slice(0, Math.min(st.columnNames.length, 6));
        visibleCols.forEach(c => { tableHtml += '<th>' + escapeHtml(c) + '</th>'; });
        tableHtml += '</tr></thead><tbody>';
        const matchingRows = new Set();
        entries.forEach(e => { if (e.rowId !== undefined) matchingRows.add(e.rowId); });
        const items = st.relation?.items || [];
        matchingRows.forEach(rowIdx => {
          const row = items[rowIdx];
          if (!row) return;
          tableHtml += '<tr>';
          visibleCols.forEach((_, ci) => {
            let cellVal = row[ci];
            if (cellVal && typeof cellVal === 'object' && cellVal.numeric !== undefined) {
              cellVal = numericToGregorianDisplay(cellVal.numeric);
            }
            tableHtml += '<td>' + escapeHtml(cellVal != null ? String(cellVal) : '') + '</td>';
          });
          tableHtml += '</tr>';
        });
        tableHtml += '</tbody></table>';
        drillArea.innerHTML = tableHtml;
      }
    });
    if (typeof window.renderAgendaLegend === 'function') {
      window.renderAgendaLegend(legendContainer, dateSets, function(idx, visible) {
        dateSets[idx].visible = visible;
        if (view && view.setDateSets) view.setDateSets(dateSets);
      });
    }
  } else {
    container.innerHTML = '<p style="padding:16px;">Agenda module not loaded.</p>';
  }
}
