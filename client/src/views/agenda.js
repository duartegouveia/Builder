/**
 * @file views/agenda.js — Agenda (calendar) view rendering
 *
 * Extracts the date/datetime columns of a relation into per-column date
 * sets and renders them through the global Agenda calendar widget
 * (`window.createAgendaView` / `window.renderAgendaLegend`), with an
 * accessible event-list detail panel, legend synchronization, Escape-to-close,
 * and three distinct empty states (no date columns, no records, empty period).
 */

import { resolveColumnKind, getAtt as defaultGetAtt } from '../core/column-introspection.js';
import { getAttI18nTitle } from '../core/attribute-display.js';
import { escapeHtml } from '../core/utils.js';
import { jdnToGregorian } from '../calendar-engine.js';
import { isAssociationAtt, getAssociationConfig } from '../core/associations.js';
import { resolveAssociationFkLabel } from '../ui/cell-renderers.js';

/** @type {Object} Dependency-injection container populated by `setAgendaDeps`. */
let _deps = {};

/**
 * Registers host-owned helpers used by this module.
 * @param {Object} deps
 */
export function setAgendaDeps(deps) {
  _deps = deps || {};
}

function elMain(selector, st) { return _deps.elMain ? _deps.elMain(selector, st) : document.querySelector(selector); }
function numericToGregorianDisplay(numeric) {
  if (_deps.numericToGregorianDisplay) return _deps.numericToGregorianDisplay(numeric);
  if (numeric === null || numeric === undefined || isNaN(numeric)) return '';
  const jdn = Math.floor(numeric);
  const greg = jdnToGregorian(jdn);
  if (!greg) return '';
  return `${greg.year}-${String(greg.month).padStart(2, '0')}-${String(greg.day).padStart(2, '0')}`;
}
function t(key, fallback) {
  const fn = _deps.t || (typeof window !== 'undefined' && window.t);
  if (typeof fn === 'function') {
    const res = fn(key);
    if (res && res !== key) return res;
  }
  return fallback !== undefined ? fallback : key;
}
function tf(key, params, fallback) {
  const fn = _deps.tf || (typeof window !== 'undefined' && window.tf);
  if (typeof fn === 'function') {
    const res = fn(key, params);
    if (res && res !== key) return res;
  }
  let out = fallback !== undefined ? fallback : key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      out = out.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v));
    }
  }
  return out;
}
function getAtt(st, colIdx) {
  if (_deps.getAtt) return _deps.getAtt(st, colIdx);
  return defaultGetAtt(st, colIdx);
}
function getColumnOptions(st, colName) {
  return _deps.getColumnOptions ? _deps.getColumnOptions(st, colName) : null;
}

const ISO_DATE_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?([Zz]|[+-]\d{2}:?\d{2})?)/;

/**
 * Classifies a date column as start ('start'), end ('end'), or generic (null)
 * based on its internal name and localized title.
 * @param {string} colName
 * @param {string} title
 * @returns {'start'|'end'|null}
 */
export function resolveDateFieldRole(colName, title) {
  const combined = `${colName || ''} ${title || ''}`.toLowerCase();
  if (/(^|[_\s-])(start|inicio|início|begin|from|data_inicio|start_date|dt_inicio|starts|opening)([_\s-]|$)/.test(combined)) {
    return 'start';
  }
  if (/(^|[_\s-])(end|fim|final|finish|until|due|data_fim|end_date|dt_fim|ends|closing)([_\s-]|$)/.test(combined)) {
    return 'end';
  }
  return null;
}

/**
 * Parses a date or datetime cell into `{ date: 'YYYY-MM-DD', time: 'HH:MM'|null }`.
 * For date-only values (kind === 'date' or strings without time), extracts the
 * civil calendar date directly without UTC conversion so timezone offsets never
 * shift the civil day.
 * @param {*} val
 * @param {'date'|'datetime'} kind
 * @returns {{ date: string, time: string|null }|null}
 */
export function parseAgendaCellDate(val, kind) {
  if (val === null || val === undefined || val === '') return null;
  const pad2 = (n) => String(n).padStart(2, '0');

  if (typeof val === 'object' && !(val instanceof Date) && val.numeric !== undefined && val.numeric !== null && !isNaN(val.numeric)) {
    const jdn = Math.floor(val.numeric);
    const greg = jdnToGregorian(jdn);
    if (!greg) return null;
    const dateStr = `${greg.year}-${pad2(greg.month)}-${pad2(greg.day)}`;
    let timeStr = null;
    if (kind === 'datetime') {
      const frac = val.numeric - jdn;
      if (frac > 0) {
        const totalMins = Math.round(frac * 1440);
        const h = Math.floor(totalMins / 60) % 24;
        const m = totalMins % 60;
        timeStr = `${pad2(h)}:${pad2(m)}`;
      }
    }
    return { date: dateStr, time: timeStr };
  }

  if (typeof val === 'number' && !isNaN(val)) {
    const jdn = Math.floor(val);
    const greg = jdnToGregorian(jdn);
    if (!greg) return null;
    const dateStr = `${greg.year}-${pad2(greg.month)}-${pad2(greg.day)}`;
    let timeStr = null;
    if (kind === 'datetime') {
      const frac = val - jdn;
      if (frac > 0) {
        const totalMins = Math.round(frac * 1440);
        const h = Math.floor(totalMins / 60) % 24;
        const m = totalMins % 60;
        timeStr = `${pad2(h)}:${pad2(m)}`;
      }
    }
    return { date: dateStr, time: timeStr };
  }

  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return null;
    const match = ISO_DATE_PREFIX_RE.exec(trimmed);
    if (match) {
      const [, y, mo, da, hh, mm, , tz] = match;
      // Date-only column or string without time/timezone: preserve civil date verbatim (no UTC shift)
      if (kind === 'date' || (!hh && !tz)) {
        return { date: `${y}-${mo}-${da}`, time: null };
      }
      if (!tz) {
        return { date: `${y}-${mo}-${da}`, time: `${hh}:${mm}` };
      }
      // Explicit timezone on a datetime: convert to local civil date & time
      const d = new Date(trimmed);
      if (!isNaN(d.getTime())) {
        return {
          date: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`,
          time: `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
        };
      }
      return { date: `${y}-${mo}-${da}`, time: `${hh}:${mm}` };
    }
    const d = new Date(trimmed);
    if (!isNaN(d.getTime())) {
      const dateStr = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
      const timeStr = kind === 'datetime' ? `${pad2(d.getHours())}:${pad2(d.getMinutes())}` : null;
      return { date: dateStr, time: timeStr };
    }
    return null;
  }

  if (val instanceof Date && !isNaN(val.getTime())) {
    const dateStr = `${val.getFullYear()}-${pad2(val.getMonth() + 1)}-${pad2(val.getDate())}`;
    const timeStr = kind === 'datetime' ? `${pad2(val.getHours())}:${pad2(val.getMinutes())}` : null;
    return { date: dateStr, time: timeStr };
  }

  return null;
}

/**
 * Extracts date/datetime column values from a relation state for agenda/calendar display.
 * Preserves source field metadata (`colIdx`, `colName`, `fieldLabel`, `role`, `time`) on
 * every extracted event and avoids UTC day shifts on civil dates.
 * @param {object} st
 * @returns {Array<{name:string, color:string, dates:Array<{date:string, time:string|null, rowId:number, colIdx:number, colName:string, fieldLabel:string, role:'start'|'end'|null}>, visible:boolean, colIdx:number, colName:string, role:'start'|'end'|null}>}
 */
export function extractAgendaDates(st) {
  const items = st?.relation?.items || st?.data || [];
  if (!st || !st.columnTypes) return [];
  const dateSets = [];
  const colors = ['#4a9eff', '#e53935', '#43a047', '#fb8c00', '#8e24aa', '#00acc1', '#d81b60', '#5c6bc0'];
  let colorIdx = 0;
  for (let c = 0; c < st.columnTypes.length; c++) {
    const rawKind = st.columnTypes[c];
    const kind = resolveColumnKind(rawKind);
    if (kind !== 'date' && kind !== 'datetime') continue;
    const colName = (st.columnNames && st.columnNames[c]) || 'date_' + c;
    const name = getAttI18nTitle(st, c) || colName || 'Date ' + c;
    const role = resolveDateFieldRole(colName, name);
    const dates = [];
    for (let r = 0; r < items.length; r++) {
      const row = items[r];
      if (!row) continue;
      const parsed = parseAgendaCellDate(row[c], kind);
      if (parsed && parsed.date) {
        dates.push({
          date: parsed.date,
          time: parsed.time,
          rowId: r,
          colIdx: c,
          colName: colName,
          fieldLabel: name,
          role: role
        });
      }
    }
    dateSets.push({
      name: name,
      color: colors[colorIdx % colors.length],
      dates: dates,
      visible: true,
      colIdx: c,
      colName: colName,
      role: role
    });
    colorIdx++;
  }
  return dateSets;
}

function stripHtmlToText(html) {
  if (!html) return '';
  if (typeof document !== 'undefined') {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return (tmp.textContent || '').replace(/\s+/g, ' ').trim();
  }
  return String(html).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

/**
 * Formats any cell value from a relation row into a human-readable plain-text
 * summary without ever calling `String(object)` on plain objects.
 * Reuses the Table association summary (`resolveAssociationFkLabel` / `formatCellValue`).
 * @param {object} st
 * @param {Array} row
 * @param {number} colIdx
 * @returns {string}
 */
export function formatAgendaCellSummary(st, row, colIdx) {
  if (!row || colIdx < 0 || colIdx >= row.length) return '';
  const val = row[colIdx];
  if (val === null || val === undefined || val === '') return '';

  const colName = st.columnNames ? st.columnNames[colIdx] : '';
  const rawType = st.columnTypes ? st.columnTypes[colIdx] : 'string';
  const kind = resolveColumnKind(rawType);
  const att = getAtt(st, colIdx);

  // Association / relation object -> same summary as Table view
  if (kind === 'relation' || kind === 'association' || kind === 'pointer' || (typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date) && Array.isArray(val.items))) {
    if (isAssociationAtt(att) && val && Array.isArray(val.items)) {
      if (val.items.length === 0) return '—';
      const cfg = getAssociationConfig(att);
      const labels = val.items.map((itemRow) => {
        if (!Array.isArray(itemRow)) return '';
        const entity = itemRow[1] || '';
        const fk = itemRow[2] || '';
        return resolveAssociationFkLabel(entity, fk, cfg);
      }).filter(Boolean);
      return labels.length <= 1 ? (labels[0] || '—') : labels.join(' · ');
    }
    if (_deps.formatCellValue) {
      const text = stripHtmlToText(_deps.formatCellValue(val, rawType, colName, st));
      if (text) return text;
    }
    if (val && Array.isArray(val.items)) {
      return `${val.items.length}`;
    }
    return '';
  }

  // Date/datetime numeric JDN object
  if (typeof val === 'object' && !(val instanceof Date) && val.numeric !== undefined) {
    return numericToGregorianDisplay(val.numeric);
  }

  // Number object { input, value }
  if (typeof val === 'object' && !(val instanceof Date) && ('input' in val || 'value' in val)) {
    if (val.input !== undefined && val.input !== null && String(val.input) !== '') return String(val.input);
    if (val.value !== undefined && val.value !== null) return String(val.value);
    return '';
  }

  // Select / radio
  if ((kind === 'select' || kind === 'radio') && typeof val !== 'object') {
    const opts = getColumnOptions(st, colName);
    if (opts && opts[val] !== undefined) {
      return formatAgendaScalarOrI18n(opts[val]);
    }
    return String(val);
  }

  // Boolean
  if (typeof val === 'boolean') return val ? '✓' : '✗';

  // Date instance
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return '';
    return `${val.getFullYear()}-${String(val.getMonth() + 1).padStart(2, '0')}-${String(val.getDate()).padStart(2, '0')}`;
  }

  // Arrays
  if (Array.isArray(val)) {
    return val.map((item) => formatAgendaScalarOrI18n(item)).filter(Boolean).join(', ');
  }

  // Generic objects (i18n maps or structured bundles) — never String(obj)
  if (typeof val === 'object') {
    return formatAgendaScalarOrI18n(val);
  }

  return String(val);
}

function formatAgendaScalarOrI18n(val) {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  if (typeof val === 'boolean') return val ? '✓' : '✗';
  if (Array.isArray(val)) return val.map(formatAgendaScalarOrI18n).filter(Boolean).join(', ');
  if (typeof val === 'object') {
    const lang = (typeof window !== 'undefined' && window.currentLang) || 'pt';
    if (typeof val[lang] === 'string' && val[lang]) return val[lang];
    for (const k of ['pt', 'en', 'es', 'fr', 'it', 'de']) {
      if (typeof val[k] === 'string' && val[k]) return val[k];
    }
    if (typeof val.label === 'string' && val.label) return val.label;
    if (typeof val.name === 'string' && val.name) return val.name;
    if (typeof val.title === 'string' && val.title) return val.title;
    const parts = Object.entries(val)
      .filter(([, v]) => v !== null && v !== undefined && v !== '' && typeof v !== 'object')
      .map(([k, v]) => `${k}: ${v}`);
    return parts.join(', ');
  }
  return '';
}

function resolveEventColumns(st) {
  const names = st.columnNames || [];
  const types = st.columnTypes || [];

  const findByPattern = (re) => names.findIndex((n, i) => {
    const kind = resolveColumnKind(types[i]);
    if (kind === 'date' || kind === 'datetime') return false;
    const title = getAttI18nTitle(st, i) || '';
    return re.test(String(n)) || re.test(String(title));
  });

  const codeIdx = findByPattern(/^(code|codigo|código|ref|external_ref|sku)$/i);
  const nameIdx = findByPattern(/^(name|nome|title|titulo|título|subject|assunto)$/i);
  const idIdx = names.findIndex((n, i) => resolveColumnKind(types[i]) === 'id' || /^id$/i.test(String(n)));

  const extraIndices = [];
  for (let i = 0; i < names.length; i++) {
    if (i === codeIdx || i === nameIdx || i === idIdx) continue;
    const kind = resolveColumnKind(types[i]);
    if (kind === 'date' || kind === 'datetime') continue;
    const att = getAtt(st, i);
    if (att && att.visible === false) continue;
    // Prioritize associations / pointers first, then other informative fields
    if (isAssociationAtt(att) || kind === 'relation' || kind === 'pointer') {
      extraIndices.unshift(i);
    } else if (extraIndices.length < 3) {
      extraIndices.push(i);
    }
  }

  return {
    codeIdx: codeIdx >= 0 ? codeIdx : idIdx,
    nameIdx: nameIdx,
    extraIndices: extraIndices.slice(0, 3)
  };
}

function getSourceRoleLabel(entry) {
  if (entry.role === 'start') return t('relation.agenda.event_start', 'Início');
  if (entry.role === 'end') return t('relation.agenda.event_end', 'Fim');
  return entry.fieldLabel || entry.name || '';
}

/**
 * Renders the agenda/calendar view for a relation state into its `.view-agenda` container.
 * @param {object} st
 */
export function renderAgendaView(st) {
  const container = st.container ? st.container.querySelector('.view-agenda') : elMain('.view-agenda', st);
  if (!container) return;

  if (typeof container._agendaCleanup === 'function') {
    container._agendaCleanup();
    container._agendaCleanup = null;
  }

  container.innerHTML = '';
  const items = st?.relation?.items || st?.data || [];
  const dateSets = extractAgendaDates(st);

  // Empty state 1: model has no date/datetime columns
  if (dateSets.length === 0) {
    const emptyDiv = document.createElement('div');
    emptyDiv.className = 'rel-agenda-empty-state';
    emptyDiv.setAttribute('data-testid', 'agenda-empty-no-date-columns');
    emptyDiv.innerHTML =
      '<p class="rel-agenda-empty-title">' + escapeHtml(t('relation.agenda.no_date_columns', 'Sem colunas de data')) + '</p>' +
      '<p class="rel-agenda-empty-desc">' + escapeHtml(t('relation.agenda.no_date_columns_desc', 'Esta relação não tem colunas de data ou data/hora para mostrar no calendário.')) + '</p>' +
      '<div class="rel-agenda-empty-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" data-testid="agenda-action-structure">' + escapeHtml(t('relation.agenda.go_to_structure', 'Ir para Estrutura')) + '</button>' +
        '<button type="button" class="btn btn-outline btn-sm" data-testid="agenda-action-table">' + escapeHtml(t('relation.agenda.back_to_table', 'Voltar à Tabela')) + '</button>' +
      '</div>';
    container.appendChild(emptyDiv);
    const structBtn = emptyDiv.querySelector('[data-testid="agenda-action-structure"]');
    if (structBtn) structBtn.addEventListener('click', () => { if (_deps.switchView) _deps.switchView('structure'); });
    const tableBtn = emptyDiv.querySelector('[data-testid="agenda-action-table"]');
    if (tableBtn) tableBtn.addEventListener('click', () => { if (_deps.switchView) _deps.switchView('table'); });
    return;
  }

  // Empty state 2: relation has date columns but zero records
  if (items.length === 0) {
    const editable = !st.rel_options || st.rel_options.editable !== false;
    const emptyDiv = document.createElement('div');
    emptyDiv.className = 'rel-agenda-empty-state';
    emptyDiv.setAttribute('data-testid', 'agenda-empty-no-records');
    emptyDiv.innerHTML =
      '<p class="rel-agenda-empty-title">' + escapeHtml(t('relation.agenda.no_records', 'Sem registos para mostrar na Agenda.')) + '</p>' +
      '<div class="rel-agenda-empty-actions">' +
        (editable ? '<button type="button" class="btn btn-primary btn-sm" data-testid="agenda-action-new-record">+ ' + escapeHtml(t('relation.agenda.add_record', 'Novo registo')) + '</button>' : '') +
        '<button type="button" class="btn btn-outline btn-sm" data-testid="agenda-action-table">' + escapeHtml(t('relation.agenda.back_to_table', 'Voltar à Tabela')) + '</button>' +
      '</div>';
    container.appendChild(emptyDiv);
    const newBtn = emptyDiv.querySelector('[data-testid="agenda-action-new-record"]');
    if (newBtn) {
      newBtn.addEventListener('click', () => {
        if (_deps.handleRowOperation) _deps.handleRowOperation(st, -1, 'new-row');
      });
    }
    const tableBtn = emptyDiv.querySelector('[data-testid="agenda-action-table"]');
    if (tableBtn) tableBtn.addEventListener('click', () => { if (_deps.switchView) _deps.switchView('table'); });
    return;
  }

  if (typeof window.createAgendaView !== 'function') {
    container.innerHTML = '<p style="padding:16px;">Agenda module not loaded.</p>';
    return;
  }

  const calendarContainer = document.createElement('div');
  calendarContainer.className = 'rel-agenda-calendar-wrap';
  container.appendChild(calendarContainer);

  const periodNotice = document.createElement('div');
  periodNotice.className = 'rel-agenda-period-notice';
  periodNotice.setAttribute('data-testid', 'agenda-empty-period');
  periodNotice.style.display = 'none';
  container.appendChild(periodNotice);

  const legendContainer = document.createElement('div');
  legendContainer.className = 'rel-agenda-legend-wrap';
  container.appendChild(legendContainer);

  const drillArea = document.createElement('div');
  drillArea.className = 'rel-agenda-drill-area';
  drillArea.setAttribute('data-testid', 'agenda-day-detail');
  container.appendChild(drillArea);

  let openDayKey = null;
  let lastTriggerEl = null;
  let view = null;

  const eventCols = resolveEventColumns(st);

  function closeDayDetail(restoreFocus) {
    openDayKey = null;
    drillArea.innerHTML = '';
    if (view && typeof view.clearSelectedDay === 'function') view.clearSelectedDay();
    if (restoreFocus && lastTriggerEl && typeof lastTriggerEl.focus === 'function' && lastTriggerEl.isConnected) {
      lastTriggerEl.focus();
    }
    lastTriggerEl = null;
  }

  function renderDayDetail(key, entries) {
    openDayKey = key;
    drillArea.innerHTML = '';
    const wrapper = document.createElement('div');
    wrapper.className = 'rel-agenda-drill-container';

    const header = document.createElement('div');
    header.className = 'rel-agenda-drill-header';
    const heading = document.createElement('h4');
    heading.className = 'rel-agenda-drill-title';
    heading.setAttribute('data-testid', 'agenda-detail-date');
    heading.textContent = key;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn btn-outline btn-sm rel-agenda-drill-close';
    closeBtn.setAttribute('data-testid', 'agenda-detail-close');
    closeBtn.setAttribute('aria-label', t('relation.agenda.close_detail', 'Fechar detalhe'));
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => closeDayDetail(true));
    header.appendChild(heading);
    header.appendChild(closeBtn);
    wrapper.appendChild(header);

    if (!entries || entries.length === 0) {
      const emptyP = document.createElement('p');
      emptyP.className = 'rel-agenda-drill-empty';
      emptyP.setAttribute('data-testid', 'agenda-detail-empty');
      emptyP.textContent = t('relation.agenda.no_events_day', 'Sem eventos visíveis neste dia.');
      wrapper.appendChild(emptyP);
      drillArea.appendChild(wrapper);
      return;
    }

    const list = document.createElement('ul');
    list.className = 'rel-agenda-event-list';
    list.setAttribute('data-testid', 'agenda-event-list');

    entries.forEach((entry) => {
      const rowIdx = entry.rowId;
      const row = (rowIdx !== undefined && rowIdx >= 0) ? items[rowIdx] : null;
      if (!row) return;

      const li = document.createElement('li');
      li.className = 'rel-agenda-event-item';
      li.setAttribute('data-testid', 'agenda-event-item');
      li.dataset.rowIdx = String(rowIdx);
      if (entry.colIdx !== undefined) li.dataset.colIdx = String(entry.colIdx);
      if (entry.colName) li.dataset.colName = String(entry.colName);

      const badge = document.createElement('span');
      badge.className = 'rel-agenda-event-badge';
      badge.setAttribute('data-testid', 'agenda-event-role');
      badge.style.borderLeftColor = entry.color || '#888';
      badge.textContent = getSourceRoleLabel(entry);
      li.appendChild(badge);

      if (eventCols.codeIdx >= 0) {
        const codeText = formatAgendaCellSummary(st, row, eventCols.codeIdx);
        if (codeText) {
          const codeEl = document.createElement('span');
          codeEl.className = 'rel-agenda-event-code';
          codeEl.setAttribute('data-testid', 'agenda-event-code');
          codeEl.textContent = codeText;
          li.appendChild(codeEl);
        }
      }

      if (eventCols.nameIdx >= 0) {
        const nameText = formatAgendaCellSummary(st, row, eventCols.nameIdx);
        if (nameText) {
          const nameEl = document.createElement('span');
          nameEl.className = 'rel-agenda-event-name';
          nameEl.setAttribute('data-testid', 'agenda-event-name');
          nameEl.textContent = nameText;
          li.appendChild(nameEl);
        }
      }

      if (entry.time) {
        const timeEl = document.createElement('span');
        timeEl.className = 'rel-agenda-event-time';
        timeEl.setAttribute('data-testid', 'agenda-event-time');
        timeEl.textContent = entry.time;
        li.appendChild(timeEl);
      }

      const metaParts = [];
      eventCols.extraIndices.forEach((ci) => {
        const summary = formatAgendaCellSummary(st, row, ci);
        if (!summary) return;
        const lbl = getAttI18nTitle(st, ci) || (st.columnNames && st.columnNames[ci]) || '';
        metaParts.push({ label: lbl, value: summary, colName: st.columnNames ? st.columnNames[ci] : '' });
      });

      if (metaParts.length > 0) {
        const metaWrap = document.createElement('span');
        metaWrap.className = 'rel-agenda-event-meta';
        metaWrap.setAttribute('data-testid', 'agenda-event-meta');
        metaParts.forEach((mp) => {
          const chip = document.createElement('span');
          chip.className = 'rel-agenda-event-meta-item';
          if (mp.colName) chip.dataset.colName = mp.colName;
          chip.textContent = mp.label ? `${mp.label}: ${mp.value}` : mp.value;
          metaWrap.appendChild(chip);
        });
        li.appendChild(metaWrap);
      }

      list.appendChild(li);
    });

    wrapper.appendChild(list);
    drillArea.appendChild(wrapper);
  }

  function updatePeriodNotice() {
    if (!view || typeof view.getPeriodSummary !== 'function') return;
    const summary = view.getPeriodSummary();
    if (summary.visibleEventsInPeriod > 0) {
      periodNotice.style.display = 'none';
      periodNotice.innerHTML = '';
      return;
    }

    periodNotice.style.display = '';
    if (summary.totalEvents > 0 && summary.totalVisibleEvents === 0) {
      periodNotice.innerHTML =
        '<span>' + escapeHtml(t('relation.agenda.all_series_hidden', 'Todas as séries de datas estão ocultas na legenda.')) + '</span>' +
        '<button type="button" class="btn btn-outline btn-sm" data-testid="agenda-action-show-all">' + escapeHtml(t('relation.agenda.show_all', 'Mostrar Todos')) + '</button>';
      const showAllBtn = periodNotice.querySelector('[data-testid="agenda-action-show-all"]');
      if (showAllBtn) {
        showAllBtn.addEventListener('click', () => {
          dateSets.forEach((ds) => { ds.visible = true; ds.hidden = false; });
          if (view && view.setDateSets) view.setDateSets(dateSets);
          renderLegendControl();
          updatePeriodNotice();
          if (openDayKey && view.getEntriesForGregorianKey) {
            renderDayDetail(openDayKey, view.getEntriesForGregorianKey(openDayKey));
          }
        });
      }
    } else if (summary.nearestEventDate) {
      const parts = summary.nearestEventDate.split('-').map((n) => parseInt(n, 10));
      periodNotice.innerHTML =
        '<span>' + escapeHtml(t('relation.agenda.no_events_in_period', 'Sem eventos neste período.')) + '</span>' +
        '<button type="button" class="btn btn-outline btn-sm" data-testid="agenda-action-go-event">' + escapeHtml(t('relation.agenda.go_to_nearest_event', 'Ir para evento')) + ' (' + escapeHtml(summary.nearestEventDate) + ')</button>';
      const goBtn = periodNotice.querySelector('[data-testid="agenda-action-go-event"]');
      if (goBtn) {
        goBtn.addEventListener('click', () => {
          if (view && view.setDate && parts.length === 3) {
            view.setDate(parts[0], parts[1] - 1, parts[2]);
          }
        });
      }
    } else {
      periodNotice.innerHTML =
        '<span>' + escapeHtml(t('relation.agenda.no_events_in_period', 'Sem eventos neste período.')) + '</span>' +
        '<button type="button" class="btn btn-outline btn-sm" data-testid="agenda-action-table">' + escapeHtml(t('relation.agenda.back_to_table', 'Voltar à Tabela')) + '</button>';
      const tblBtn = periodNotice.querySelector('[data-testid="agenda-action-table"]');
      if (tblBtn) tblBtn.addEventListener('click', () => { if (_deps.switchView) _deps.switchView('table'); });
    }
  }

  const agendaConfig = (st.rel_options && st.rel_options.agenda_config) || {};
  const now = new Date();
  view = window.createAgendaView(calendarContainer, {
    viewMode: agendaConfig.viewMode || 'month',
    year: agendaConfig.year || now.getFullYear(),
    month: agendaConfig.month !== undefined ? agendaConfig.month : now.getMonth(),
    day: agendaConfig.day || now.getDate(),
    dateSets: dateSets,
    locale: (typeof window !== 'undefined' && window.currentLang) || 'pt',
    t: (k) => t(k),
    tf: (k, p) => tf(k, p),
    onNavigate: () => {
      updatePeriodNotice();
    },
    onDayClick: (key, entries, triggerEl) => {
      lastTriggerEl = triggerEl || null;
      renderDayDetail(key, entries);
    }
  });

  function renderLegendControl() {
    if (typeof window.renderAgendaLegend === 'function') {
      window.renderAgendaLegend(legendContainer, dateSets, (idx, visible) => {
        if (!dateSets[idx]) return;
        dateSets[idx].visible = visible;
        dateSets[idx].hidden = !visible;
        if (view && view.setDateSets) view.setDateSets(dateSets);
        updatePeriodNotice();
        if (openDayKey && view && typeof view.getEntriesForGregorianKey === 'function') {
          const updatedEntries = view.getEntriesForGregorianKey(openDayKey);
          renderDayDetail(openDayKey, updatedEntries);
        }
      });
    }
  }

  renderLegendControl();
  updatePeriodNotice();

  const handleEscapeKey = (e) => {
    if (e.key === 'Escape' && openDayKey) {
      e.preventDefault();
      closeDayDetail(true);
    }
  };
  document.addEventListener('keydown', handleEscapeKey);

  container._agendaCleanup = () => {
    document.removeEventListener('keydown', handleEscapeKey);
    if (view && typeof view.destroy === 'function') view.destroy();
  };
  container._agendaView = view;
}
