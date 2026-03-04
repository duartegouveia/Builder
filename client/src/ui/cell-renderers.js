import { CALENDAR_DEFINITIONS, gregorianToJDN, jdnToGregorian, weekdayFromJDN, calendarToJDN, jdnToCalendar, getCalendarUnitRange } from '../calendar-engine.js';
import { isAssociationAtt, getAssociationConfig, createEmptyAssociationRelation, getNextAssociationId } from '../core/associations.js';
import { getPointerConfig } from '../core/pointers.js';
import { relationInstances, unregisterRelation, getSelectedRows } from '../core/state.js';
import { escapeHtml } from '../core/utils.js';

let _deps = {};

export function setCellRendererDeps(deps) {
  _deps = deps;
}

function t(k) { return (window.t || function(x) { return x; })(k); }
function tf(k, p) { return (window.tf || function(x) { return x; })(k, p); }

function getAtt(st, colIdx) {
  return _deps.getAtt ? _deps.getAtt(st, colIdx) : null;
}

function showToast(msg, type) {
  if (_deps.showToast) _deps.showToast(msg, type);
}

function logOperation(st, data) {
  if (_deps.logOperation) _deps.logOperation(st, data);
}

function renderTable(st) {
  if (_deps.renderTable) _deps.renderTable(st);
}

function updateJsonOutput(st) {
  if (_deps.updateJsonOutput) _deps.updateJsonOutput(st);
}

function openSelectOneDialog(st, opts) {
  if (_deps.openSelectOneDialog) _deps.openSelectOneDialog(st, opts);
}

function initRelationInstance(container, rel, opts) {
  if (_deps.initRelationInstance) return _deps.initRelationInstance(container, rel, opts);
  return null;
}

function cloneRelationForSelection(st, clearItems, overrideOptions) {
  if (_deps.cloneRelationForSelection) return _deps.cloneRelationForSelection(st, clearItems, overrideOptions);
  return null;
}

function setupSelectionSearch(dialog, instanceSt) {
  if (_deps.setupSelectionSearch) _deps.setupSelectionSearch(dialog, instanceSt);
}

function selectionSearchHtml() {
  if (_deps.selectionSearchHtml) return _deps.selectionSearchHtml();
  return '';
}

function getSelectionRowId(st, rowIdx) {
  if (_deps.getSelectionRowId) return _deps.getSelectionRowId(st, rowIdx);
  return null;
}

function getAssociationSupplementaryOptions(st, colName) {
  if (_deps.getAssociationSupplementaryOptions) return _deps.getAssociationSupplementaryOptions(st, colName);
  return { fixed: [], recentlyUsed: [], mostUsed: [], hasAccordion: false };
}

function updateRecentlyUsed(st, colName, key) {
  if (_deps.updateRecentlyUsed) _deps.updateRecentlyUsed(st, colName, key);
}

function recalcMostUsed(st, colName) {
  if (_deps.recalcMostUsed) _deps.recalcMostUsed(st, colName);
}

function syncAssociationDisplay(nestedSt) {
  if (_deps.syncAssociationDisplay) _deps.syncAssociationDisplay(nestedSt);
}

function getAllEntities() {
  return _deps.all_entities || {};
}

export function resolveAssociationFkLabel(counterpartName, fkId, config) {
  const counterparts = config && config.counterparts ? config.counterparts : [];
  const singleCounterpart = counterparts.length === 1;
  const displayAtts = singleCounterpart && typeof counterparts[0] === 'object' && Array.isArray(counterparts[0].counterpart_display_atts) ? counterparts[0].counterpart_display_atts : [];
  if (displayAtts.length > 0 && counterpartName && fkId) {
    const cpJson = getAllEntities()[counterpartName];
    if (cpJson && cpJson.columns && cpJson.items) {
      const cpColNames = Object.keys(cpJson.columns);
      const cpIdColIdx = cpColNames.findIndex(n => {
        const colType = cpJson.columns[n];
        return colType === 'id' || (typeof colType === 'object' && colType.kind === 'id');
      });
      const targetRow = cpJson.items.find(r => cpIdColIdx >= 0 && String(r[cpIdColIdx]) === String(fkId));
      if (targetRow) {
        const vals = displayAtts.map(attName => {
          const idx = cpColNames.indexOf(attName);
          return idx >= 0 && targetRow[idx] != null ? String(targetRow[idx]) : '';
        }).filter(v => v !== '');
        if (vals.length > 0) return vals.join('; ');
      }
    }
  }
  return singleCounterpart ? '#' + fkId : counterpartName + ' #' + fkId;
}

export function buildAssociationCompanionDropdown(rowIdx, colIdx, editable, st, actualRow, config, rebuildCell) {
  const colName = st.columnNames[colIdx];
  const supp = getAssociationSupplementaryOptions(st, colName);
  if (!supp.hasAccordion) return null;

  const counterpartDef = config.counterparts && config.counterparts[0];
  if (!counterpartDef) return null;
  const counterpartName = typeof counterpartDef === 'string' ? counterpartDef : counterpartDef.counterpart_entity;
  const counterpartAttName = typeof counterpartDef === 'object' ? counterpartDef.counterpart_association_att : null;

  const container = document.createElement('div');
  container.className = 'assoc-companion-container';
  container.style.position = 'relative';
  container.style.display = 'inline-block';

  const triggerBtn = document.createElement('button');
  triggerBtn.className = 'assoc-companion-btn';
  triggerBtn.textContent = '\u25BC';
  triggerBtn.title = t('relation.common.select');
  triggerBtn.dataset.testid = 'button-assoc-companion-' + colIdx;
  container.appendChild(triggerBtn);

  let dropdownEl = null;
  let isOpen = false;

  function closeDropdown() {
    if (dropdownEl) {
      dropdownEl.remove();
      dropdownEl = null;
    }
    isOpen = false;
  }

  function openDropdown() {
    if (isOpen) { closeDropdown(); return; }
    isOpen = true;
    dropdownEl = document.createElement('div');
    dropdownEl.className = 'assoc-companion-dropdown';

    const sections = [
      { key: 'fixed', label: t('relation.select.section_fixed'), items: supp.fixed },
      { key: 'recentlyUsed', label: t('relation.select.section_recently_used'), items: supp.recentlyUsed },
      { key: 'mostUsed', label: t('relation.select.section_most_used'), items: supp.mostUsed }
    ];

    let hasAnyItems = false;
    for (const sec of sections) {
      if (!sec.items || sec.items.length === 0) continue;
      hasAnyItems = true;

      const sectionDiv = document.createElement('div');
      sectionDiv.className = 'assoc-companion-section';

      const headerDiv = document.createElement('div');
      headerDiv.className = 'assoc-companion-section-header';
      headerDiv.textContent = sec.label;
      sectionDiv.appendChild(headerDiv);

      const bodyDiv = document.createElement('div');
      bodyDiv.className = 'assoc-companion-section-body';

      for (const fkId of sec.items) {
        const optDiv = document.createElement('div');
        optDiv.className = 'assoc-companion-option';
        optDiv.dataset.testid = 'assoc-companion-option-' + fkId;
        optDiv.textContent = resolveAssociationFkLabel(counterpartName, fkId, config);
        optDiv.title = counterpartName + ' #' + fkId;
        optDiv.addEventListener('click', (e) => {
          e.stopPropagation();
          closeDropdown();
          addAssociationBidirectional(rowIdx, colIdx, counterpartName, String(fkId), counterpartAttName, st, actualRow);
          updateRecentlyUsed(st, colName, String(fkId));
          recalcMostUsed(st, colName);
          rebuildCell();
        });
        bodyDiv.appendChild(optDiv);
      }
      sectionDiv.appendChild(bodyDiv);
      dropdownEl.appendChild(sectionDiv);
    }

    if (!hasAnyItems) { closeDropdown(); return; }

    container.appendChild(dropdownEl);

    const onClickOutside = (e) => {
      if (!container.contains(e.target)) {
        closeDropdown();
        document.removeEventListener('click', onClickOutside, true);
      }
    };
    setTimeout(() => document.addEventListener('click', onClickOutside, true), 0);
  }

  triggerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openDropdown();
  });

  return container;
}

export function openRelationInNewTab(relationData, st, colIdx) {
  const colName = st.columnNames[colIdx] || '';
  const relName = relationData?.name || colName;
  const serialized = JSON.stringify(relationData);
  const token = 'rel_tab_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  try {
    sessionStorage.setItem(token, serialized);
  } catch (e) {
    console.warn('[openRelationInNewTab] sessionStorage failed, using localStorage fallback', e);
    try { localStorage.setItem(token, serialized); } catch (e2) { /* ignore */ }
  }
  window.open('/relation.html?open_tab_token=' + encodeURIComponent(token) + '&open_tab_rel=' + encodeURIComponent(relName), '_blank');
}

export function buildAssociationCell(value, rowIdx, colIdx, editable, st, rowRef) {
  const wrapper = document.createElement('div');
  wrapper.className = 'assoc-cell';
  const att = getAtt(st, colIdx);
  const config = getAssociationConfig(att);
  const maxOne = config && config.cardinality_max === 1;
  const items = value?.items || [];
  const actualRow = rowRef || st.relation.items[rowIdx];

  const rebuildCell = () => {
    const newCell = buildAssociationCell(actualRow[colIdx], rowIdx, colIdx, editable, st, actualRow);
    wrapper.replaceWith(newCell);
  };

  if (maxOne) {
    if (items.length === 0) {
      const emptySpan = document.createElement('span');
      emptySpan.className = 'assoc-empty';
      emptySpan.textContent = '—';
      wrapper.appendChild(emptySpan);
      if (editable) {
        const selectBtn = document.createElement('button');
        selectBtn.className = 'assoc-select-btn';
        selectBtn.textContent = t('relation.common.select');
        selectBtn.title = t('relation.assoc.select_entity');
        selectBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openAssociationSelect(rowIdx, colIdx, st, actualRow, rebuildCell);
        });
        wrapper.appendChild(selectBtn);
        const companionEl = buildAssociationCompanionDropdown(rowIdx, colIdx, editable, st, actualRow, config, rebuildCell);
        if (companionEl) wrapper.appendChild(companionEl);
      }
    } else {
      const assocItem = items[0];
      const entity = assocItem[1] || '';
      const fk = assocItem[2] || '';
      const labelText = resolveAssociationFkLabel(entity, fk, config);
      const titleText = t('relation.assoc.entity_prefix') + entity + ', ID: ' + fk;
      const label = document.createElement('span');
      label.className = 'assoc-link-label';
      label.textContent = labelText;
      label.title = titleText;
      wrapper.appendChild(label);
      if (editable) {
        const clearBtn = document.createElement('button');
        clearBtn.className = 'assoc-clear-btn';
        clearBtn.textContent = '\u00D7';
        clearBtn.title = t('relation.assoc.remove_association');
        clearBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          removeAssociationRecord(rowIdx, colIdx, 0, st);
          rebuildCell();
        });
        wrapper.appendChild(clearBtn);
        const companionEl = buildAssociationCompanionDropdown(rowIdx, colIdx, editable, st, actualRow, config, rebuildCell);
        if (companionEl) wrapper.appendChild(companionEl);
      }
    }
  } else {
    const btn = document.createElement('button');
    btn.className = 'relation-cell-btn';
    const count = items.length;
    btn.innerHTML = `📋 ${count}`;
    btn.title = tf('relation.assoc.view_nested', {count: count});
    btn.dataset.row = rowIdx;
    btn.dataset.col = colIdx;
    wrapper.appendChild(btn);
    const openTabBtn = document.createElement('button');
    openTabBtn.className = 'assoc-open-tab-btn';
    openTabBtn.innerHTML = '↗';
    openTabBtn.title = t('relation.nav.open_in_new_tab') || 'Open in new tab';
    openTabBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openRelationInNewTab(value, st, colIdx);
    });
    wrapper.appendChild(openTabBtn);
  }

  return wrapper;
}

export function createEmptyPointerRelation() {
  return {
    pot: 'relation',
    guid: '',
    name: '',
    columns: { id: 'id', entity: 'string', foreign_key: 'string' },
    rel_options: {
      editable: false,
      show_multicheck: false,
      show_natural_order: false,
      show_id: true,
      show_column_kind: false,
      show_stats: false,
      cardinality_min: 0,
      cardinality_max: null,
      general_view_options: [],
      general_always_visible_options: [],
      general_line_options: [],
      general_multi_options: []
    },
    options: {},
    items: []
  };
}

export function getNextPointerId(pointerRelation) {
  let maxId = 0;
  if (pointerRelation && pointerRelation.items) {
    pointerRelation.items.forEach(item => {
      const id = parseInt(item[0], 10);
      if (!isNaN(id) && id > maxId) maxId = id;
    });
  }
  return String(maxId + 1);
}

export function getColumnDateConfig(colIdx, st) {
  if (!st || !st.relation || !st.relation.columns) return null;
  const colName = st.columnNames[colIdx];
  const colDef = st.relation.columns[colName];
  if (typeof colDef === 'object' && colDef !== null && Array.isArray(colDef.attribute_kind) && colDef.attribute_kind.includes('date')) {
    return colDef.date || null;
  }
  return null;
}

export function isAttDateColumn(colIdx, st) {
  if (!st || !st.relation || !st.relation.columns) return false;
  const colName = st.columnNames[colIdx];
  const colDef = st.relation.columns[colName];
  return typeof colDef === 'object' && colDef !== null && Array.isArray(colDef.attribute_kind) && colDef.attribute_kind.includes('date') && colDef.date && Array.isArray(colDef.date.calendar_s);
}

export function getAttDateNumeric(val) {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') return val;
  if (typeof val === 'object' && val.numeric !== undefined) return val.numeric;
  if (typeof val === 'string') {
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      const jdn = gregorianToJDN(d.getFullYear(), d.getMonth() + 1, d.getDate());
      const timeFrac = (d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600) / 24;
      return jdn + timeFrac;
    }
  }
  return null;
}

export function numericToGregorianDisplay(numeric) {
  if (numeric === null || numeric === undefined || isNaN(numeric)) return '';
  const jdn = Math.floor(numeric);
  const frac = numeric - jdn;
  const greg = jdnToGregorian(jdn);
  const totalSeconds = Math.round(frac * 86400);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${greg.year}-${String(greg.month).padStart(2, '0')}-${String(greg.day).padStart(2, '0')} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function componentsToNumeric(calendarId, components) {
  if (!components) return null;
  const jdn = calendarToJDN(calendarId, components);
  if (jdn === null) return null;
  const h = components.hour || components.decimal_hour || 0;
  const m = components.minute || components.decimal_minute || 0;
  const sec = components.second || components.decimal_second || 0;
  const ms = components.millisecond || 0;
  let timeFrac;
  if (calendarId === 'french_republican') {
    timeFrac = (h + m / 100 + sec / 10000) / 10;
  } else if (calendarId === 'gregorian_swatchbeats') {
    const beat = components.beat || 0;
    const centibeat = components.centibeat || 0;
    timeFrac = (beat + centibeat / 100) / 1000;
  } else {
    timeFrac = (h + m / 60 + (sec + ms / 1000) / 3600) / 24;
  }
  return jdn + timeFrac;
}

export function buildCalendarPanel(calendarId, minUnit, maxUnit, components, editable, onComponentChange) {
  const calDef = CALENDAR_DEFINITIONS[calendarId];
  if (!calDef) {
    const errSpan = document.createElement('span');
    errSpan.textContent = t('relation.calendar.unknown_calendar') + ': ' + calendarId;
    errSpan.style.color = 'var(--destructive, red)';
    return errSpan;
  }

  const allUnits = calDef.units || [];
  const excludeSet = new Set(calDef.exclude_units || []);

  const filteredUnits = allUnits.filter(uid => {
    if (excludeSet.has(uid)) return false;
    const minIdx = allUnits.indexOf(minUnit);
    const maxIdx = allUnits.indexOf(maxUnit);
    const curIdx = allUnits.indexOf(uid);
    if (minIdx === -1 || maxIdx === -1 || curIdx === -1) return false;
    return curIdx >= maxIdx && curIdx <= minIdx;
  });

  if (filteredUnits.length === 0) {
    const errSpan = document.createElement('span');
    errSpan.textContent = t('relation.calendar.invalid_date');
    errSpan.style.color = 'var(--destructive, red)';
    return errSpan;
  }

  const wrapper = document.createElement('div');
  wrapper.className = 'calendar-panel';
  wrapper.style.cssText = 'display: flex; flex-wrap: wrap; gap: 4px; align-items: flex-end;';
  const lang = window.currentLang || 'pt';
  const inputs = {};
  const currentComponents = { ...components };

  const timeUnitIds = new Set(['hour', 'minute', 'second', 'millisecond', 'beat', 'centibeat', 'decimal_hour', 'decimal_minute', 'decimal_second', 'timezone']);
  const autoWeekday = filteredUnits.includes('weekday');

  filteredUnits.forEach(uid => {
    if (uid === 'weekday') return;
    if (uid === 'timezone') return;

    const unitTransKey = 'relation.calendar.' + uid;
    const unitLabel = t(unitTransKey) !== unitTransKey ? t(unitTransKey) : uid;

    const label = document.createElement('label');
    label.style.cssText = 'display: flex; flex-direction: column; font-size: 11px; color: var(--muted-foreground);';
    label.textContent = unitLabel;

    const inp = document.createElement('input');
    inp.type = 'number';
    inp.className = 'calendar-unit-input';
    const w = (uid === 'year' || uid === 'cycle' || uid === 'era') ? '70px' : (uid === 'millisecond' || uid === 'centibeat') ? '55px' : '50px';
    inp.style.cssText = 'width: ' + w + '; padding: 2px 4px; font-size: 13px; border: 1px solid var(--border); border-radius: 4px;';

    const range = getCalendarUnitRange(calendarId, uid, currentComponents);
    if (range) { inp.min = range.min; inp.max = range.max; }

    if (currentComponents[uid] !== undefined && currentComponents[uid] !== null) {
      inp.value = uid === 'millisecond' ? String(currentComponents[uid]).padStart(3, '0') : currentComponents[uid];
    }
    inp.disabled = !editable;

    inp.addEventListener('input', () => {
      currentComponents[uid] = inp.value === '' ? null : parseInt(inp.value, 10);
      updateWeekday();
      if (onComponentChange) onComponentChange({ ...currentComponents });
    });

    inputs[uid] = inp;
    label.appendChild(inp);
    wrapper.appendChild(label);
  });

  const wdSpan = document.createElement('span');
  wdSpan.className = 'weekday-display';
  wdSpan.style.cssText = 'font-size: 12px; color: var(--muted-foreground); padding-bottom: 2px;';
  function updateWeekday() {
    if (!autoWeekday) return;
    if (currentComponents.year && currentComponents.month && currentComponents.day) {
      const jdn = calendarToJDN(calendarId, currentComponents);
      if (jdn !== null) {
        const wd = weekdayFromJDN(jdn);
        const wdNames = calDef.weekday_names && calDef.weekday_names[lang] ? calDef.weekday_names[lang] : (calDef.weekday_names && calDef.weekday_names['en'] ? calDef.weekday_names['en'] : null);
        wdSpan.textContent = wdNames ? (wdNames[wd] || String(wd)) : '';
      } else {
        wdSpan.textContent = '';
      }
    }
  }
  if (autoWeekday) {
    updateWeekday();
    wrapper.appendChild(wdSpan);
  }

  if (calendarId !== 'gregorian' && calendarId !== 'gregorian_swatchbeats') {
    const convSpan = document.createElement('span');
    convSpan.className = 'calendar-gregorian-equiv';
    convSpan.style.cssText = 'font-size: 11px; color: var(--muted-foreground); margin-left: 8px; padding-bottom: 2px;';
    function updateConv() {
      const jdn = calendarToJDN(calendarId, currentComponents);
      if (jdn !== null) {
        const greg = jdnToGregorian(jdn);
        convSpan.textContent = `= ${greg.year}-${String(greg.month).padStart(2, '0')}-${String(greg.day).padStart(2, '0')} (Greg.)`;
      } else {
        convSpan.textContent = '';
      }
    }
    updateConv();
    Object.values(inputs).forEach(inp => inp.addEventListener('input', updateConv));
    wrapper.appendChild(convSpan);
  }

  return wrapper;
}

export function buildCalendarDateInput(value, dateCfg, editable, onChange) {
  const calendarList = Array.isArray(dateCfg.calendar_s) ? dateCfg.calendar_s : [];
  const activeCalendars = calendarList.filter(c => c.active !== false);

  if (activeCalendars.length === 0) {
    const span = document.createElement('span');
    span.textContent = t('relation.calendar.unknown_calendar');
    span.style.color = 'var(--destructive, red)';
    return span;
  }

  let dateObj = null;
  if (value && typeof value === 'object' && value.numeric !== undefined) {
    dateObj = value;
  } else if (typeof value === 'number') {
    const jdn = Math.floor(value);
    const frac = value - jdn;
    const greg = jdnToGregorian(jdn);
    const totalSec = Math.round(frac * 86400);
    dateObj = {
      numeric: value,
      calendar: 'gregorian',
      components: { year: greg.year, month: greg.month, day: greg.day, hour: Math.floor(totalSec / 3600), minute: Math.floor((totalSec % 3600) / 60), second: totalSec % 60 }
    };
  }

  const currentCalendarId = dateObj ? dateObj.calendar : activeCalendars[0].calendar;
  const currentComponents = dateObj ? { ...(dateObj.components || {}) } : {};
  let selectedCalendar = currentCalendarId;

  if (activeCalendars.length === 1) {
    const calEntry = activeCalendars[0];
    const panel = buildCalendarPanel(calEntry.calendar, calEntry.min_unit || 'year', calEntry.max_unit || 'second', currentComponents, editable, (comps) => {
      const numeric = componentsToNumeric(calEntry.calendar, comps);
      if (onChange) onChange({ numeric, calendar: calEntry.calendar, components: comps });
    });
    return panel;
  }

  const outerWrapper = document.createElement('div');
  outerWrapper.className = 'calendar-date-input-multi';
  outerWrapper.style.cssText = 'display: flex; flex-direction: column; gap: 6px;';

  const tabBar = document.createElement('div');
  tabBar.className = 'calendar-tab-bar';
  tabBar.style.cssText = 'display: flex; gap: 2px; flex-wrap: wrap;';

  const panelContainer = document.createElement('div');
  panelContainer.className = 'calendar-panel-container';

  const lang = window.currentLang || 'pt';
  let activeComps = { ...currentComponents };
  let activeCalId = selectedCalendar;

  function convertComponentsTo(targetCalId, srcCalId, srcComps) {
    if (targetCalId === srcCalId) return { ...srcComps };
    const jdn = calendarToJDN(srcCalId, srcComps);
    if (jdn === null) return {};
    const converted = jdnToCalendar(targetCalId, jdn);
    const timeKeys = ['hour', 'minute', 'second', 'millisecond', 'beat', 'centibeat', 'decimal_hour', 'decimal_minute', 'decimal_second'];
    timeKeys.forEach(k => { if (srcComps[k] !== undefined) converted[k] = srcComps[k]; });
    return converted;
  }

  function renderActivePanel() {
    panelContainer.innerHTML = '';
    const calEntry = activeCalendars.find(c => c.calendar === activeCalId);
    if (!calEntry) return;
    const panel = buildCalendarPanel(calEntry.calendar, calEntry.min_unit || 'year', calEntry.max_unit || 'second', activeComps, editable, (comps) => {
      activeComps = comps;
      const numeric = componentsToNumeric(calEntry.calendar, comps);
      if (onChange) onChange({ numeric, calendar: calEntry.calendar, components: comps });
    });
    panelContainer.appendChild(panel);
  }

  activeCalendars.forEach(calEntry => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'calendar-tab-btn' + (calEntry.calendar === activeCalId ? ' active' : '');
    const title = calEntry.title && typeof calEntry.title === 'object' ? (calEntry.title[lang] || calEntry.title['en'] || calEntry.title['pt'] || calEntry.calendar) : calEntry.calendar;
    btn.textContent = title;
    btn.style.cssText = 'padding: 3px 8px; font-size: 11px; border: 1px solid var(--border); border-radius: 4px; cursor: pointer; background: ' + (calEntry.calendar === activeCalId ? 'var(--primary); color: var(--primary-foreground);' : 'var(--card); color: var(--foreground);');
    btn.addEventListener('click', () => {
      const newComps = convertComponentsTo(calEntry.calendar, activeCalId, activeComps);
      activeCalId = calEntry.calendar;
      activeComps = newComps;
      tabBar.querySelectorAll('.calendar-tab-btn').forEach(b => {
        b.classList.remove('active');
        b.style.background = 'var(--card)';
        b.style.color = 'var(--foreground)';
      });
      btn.classList.add('active');
      btn.style.background = 'var(--primary)';
      btn.style.color = 'var(--primary-foreground)';
      renderActivePanel();
    });
    tabBar.appendChild(btn);
  });

  outerWrapper.appendChild(tabBar);
  outerWrapper.appendChild(panelContainer);
  renderActivePanel();

  return outerWrapper;
}

export function buildMultiInput(values, baseType, editable, onChange) {
  const wrapper = document.createElement('div');
  wrapper.className = 'multi-input-wrapper';
  const arr = Array.isArray(values) ? [...values] : [];

  function renderEntries() {
    wrapper.innerHTML = '';
    const list = document.createElement('div');
    list.className = 'multi-input-list';

    arr.forEach((val, idx) => {
      const row = document.createElement('div');
      row.className = 'multi-input-entry';

      if (baseType === 'keyvalue') {
        const keyInput = document.createElement('input');
        keyInput.type = 'text';
        keyInput.className = 'multi-input-field multi-input-key';
        keyInput.placeholder = t('relation.assoc.key_placeholder');
        keyInput.value = val?.key || '';
        keyInput.disabled = !editable;
        keyInput.addEventListener('input', () => {
          arr[idx] = { key: keyInput.value, label: labelInput.value };
          if (onChange) onChange(arr);
        });
        const labelInput = document.createElement('input');
        labelInput.type = 'text';
        labelInput.className = 'multi-input-field multi-input-label';
        labelInput.placeholder = t('relation.assoc.label_placeholder');
        labelInput.value = val?.label || '';
        labelInput.disabled = !editable;
        labelInput.addEventListener('input', () => {
          arr[idx] = { key: keyInput.value, label: labelInput.value };
          if (onChange) onChange(arr);
        });
        row.appendChild(keyInput);
        row.appendChild(labelInput);
      } else if (baseType === 'textarea') {
        const ta = document.createElement('textarea');
        ta.className = 'multi-input-field multi-input-textarea';
        ta.rows = 2;
        ta.value = val !== null && val !== undefined ? val : '';
        ta.disabled = !editable;
        ta.addEventListener('input', () => {
          arr[idx] = ta.value;
          if (onChange) onChange(arr);
        });
        row.appendChild(ta);
      } else {
        const input = document.createElement('input');
        input.className = 'multi-input-field';
        if (baseType === 'number' || baseType === 'int' || baseType === 'float') {
          input.type = 'number';
          if (baseType === 'float') input.step = 'any';
        } else if (baseType === 'boolean') {
          input.type = 'checkbox';
          input.checked = !!val;
          input.className = 'multi-input-checkbox';
        } else if (baseType === 'date') {
          input.type = 'date';
        } else if (baseType === 'datetime') {
          input.type = 'datetime-local';
        } else if (baseType === 'time') {
          input.type = 'time';
        } else if (baseType === 'email') {
          input.type = 'email';
        } else if (baseType === 'tel') {
          input.type = 'tel';
        } else if (baseType === 'url') {
          input.type = 'url';
        } else if (baseType === 'color') {
          input.type = 'color';
          input.className = 'multi-input-field multi-input-color';
        } else if (baseType === 'search') {
          input.type = 'search';
        } else {
          input.type = 'text';
        }
        if (baseType !== 'boolean') input.value = val !== null && val !== undefined ? val : (baseType === 'color' ? '#000000' : '');
        input.disabled = !editable;
        input.addEventListener(baseType === 'boolean' ? 'change' : 'input', () => {
          if (baseType === 'boolean') {
            arr[idx] = input.checked;
          } else if (baseType === 'number' || baseType === 'int' || baseType === 'float') {
            arr[idx] = input.value === '' ? null : Number(input.value);
          } else {
            arr[idx] = input.value;
          }
          if (onChange) onChange(arr);
        });
        row.appendChild(input);
      }

      if (editable) {
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'multi-input-remove';
        removeBtn.innerHTML = '✕';
        removeBtn.title = t('relation.multi.remove');
        removeBtn.addEventListener('click', () => {
          arr.splice(idx, 1);
          renderEntries();
          if (onChange) onChange(arr);
        });
        row.appendChild(removeBtn);
      }

      list.appendChild(row);
    });

    wrapper.appendChild(list);

    if (editable) {
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'multi-input-add multi-input-add-round';
      addBtn.innerHTML = '+';
      addBtn.addEventListener('click', () => {
        if (baseType === 'keyvalue') {
          arr.push({ key: '', label: '' });
        } else if (baseType === 'boolean') {
          arr.push(false);
        } else if (baseType === 'number' || baseType === 'int' || baseType === 'float') {
          arr.push(null);
        } else if (baseType === 'color') {
          arr.push('#000000');
        } else {
          arr.push('');
        }
        renderEntries();
        if (onChange) onChange(arr);
        const entries = wrapper.querySelectorAll('.multi-input-entry');
        const last = entries[entries.length - 1];
        if (last) {
          const firstInput = last.querySelector('input');
          if (firstInput) firstInput.focus();
        }
      });
      wrapper.appendChild(addBtn);
    }
  }

  renderEntries();
  return wrapper;
}

export function buildPointerCell(value, rowIdx, colIdx, editable, st, rowRef) {
  const wrapper = document.createElement('div');
  wrapper.className = 'assoc-cell';
  const att = getAtt(st, colIdx);
  const config = getPointerConfig(att);
  const maxOne = config && config.cardinality_max === 1;
  const items = value?.items || [];
  const actualRow = rowRef || st.relation.items[rowIdx];

  const rebuildCell = () => {
    const newCell = buildPointerCell(actualRow[colIdx], rowIdx, colIdx, editable, st, actualRow);
    wrapper.replaceWith(newCell);
  };

  if (maxOne) {
    if (items.length === 0) {
      const emptySpan = document.createElement('span');
      emptySpan.className = 'assoc-empty';
      emptySpan.textContent = '—';
      wrapper.appendChild(emptySpan);
      if (editable) {
        const selectBtn = document.createElement('button');
        selectBtn.className = 'assoc-select-btn';
        selectBtn.textContent = t('relation.common.select');
        selectBtn.title = t('relation.assoc.select_pointer');
        selectBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openPointerSelect(rowIdx, colIdx, st, actualRow, rebuildCell);
        });
        wrapper.appendChild(selectBtn);
      }
    } else {
      const ptrItem = items[0];
      const entity = ptrItem[1] || '';
      const fk = ptrItem[2] || '';
      const label = document.createElement('span');
      label.className = 'assoc-link-label';
      label.textContent = entity + ' #' + fk;
      label.title = t('relation.assoc.entity_prefix') + entity + ', ID: ' + fk;
      wrapper.appendChild(label);
      if (editable) {
        const clearBtn = document.createElement('button');
        clearBtn.className = 'assoc-clear-btn';
        clearBtn.textContent = '\u00D7';
        clearBtn.title = t('relation.assoc.remove_pointer');
        clearBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          removePointerRecord(rowIdx, colIdx, 0, st);
          rebuildCell();
        });
        wrapper.appendChild(clearBtn);
      }
    }
  } else {
    const btn = document.createElement('button');
    btn.className = 'relation-cell-btn';
    const count = items.length;
    btn.innerHTML = `📋 ${count}`;
    btn.title = tf('relation.assoc.view_pointers', {count: count});
    btn.dataset.row = rowIdx;
    btn.dataset.col = colIdx;
    wrapper.appendChild(btn);
  }

  return wrapper;
}

export function openPointerSelect(rowIdx, colIdx, st, rowRef, onCellRebuild) {
  const att = getAtt(st, colIdx);
  const config = getPointerConfig(att);
  if (!config || !config.targets || config.targets.length === 0) {
    showToast(t('relation.toast.no_target_entities'), 'error');
    return;
  }
  const targetDef = config.targets[0];
  const targetName = targetDef.target_entity;
  const targetJson = getAllEntities()[targetName];
  if (!targetJson) {
    showToast(tf('relation.toast.target_not_found', {name: targetName}), 'error');
    return;
  }

  openSelectOneDialog(st, {
    relationData: targetJson,
    title: tf('relation.assoc.select_from', {name: targetName, count: (targetJson.items || []).length}),
    filters: config.filters,
    allow_new: config.allow_new,
    allow_new_fast: config.allow_new_fast,
    onSelect: (selectedId) => {
      if (selectedId !== null && selectedId !== undefined) {
        addPointerRecord(rowIdx, colIdx, targetName, String(selectedId), st, rowRef);
        if (onCellRebuild) onCellRebuild();
      }
    }
  });
}

export function addPointerRecord(rowIdx, colIdx, targetName, targetId, st, rowRef) {
  const row = rowRef || st.relation.items[rowIdx];
  let ptrRelation = row[colIdx];
  if (!ptrRelation || !ptrRelation.pot) {
    ptrRelation = createEmptyPointerRelation();
    row[colIdx] = ptrRelation;
  }

  const att = getAtt(st, colIdx);
  const config = getPointerConfig(att);
  if (config && config.cardinality_max === 1) {
    ptrRelation.items = [];
  }

  const isDuplicate = ptrRelation.items.some(item => item[1] === targetName && item[2] === targetId);
  if (isDuplicate) {
    showToast(tf('relation.toast.ref_exists', {name: targetName, id: targetId}), 'warning');
    return;
  }

  const newId = getNextPointerId(ptrRelation);
  ptrRelation.items.push([newId, targetName, targetId]);

  const isUnsavedRow = !st.relation.items.includes(row);
  if (!isUnsavedRow) {
    logOperation(st, {
      op: 'pointer_add',
      id: String(row[0]),
      column: st.columnNames[colIdx],
      target: targetName,
      targetId
    });
    renderTable(st);
    updateJsonOutput(st);
  }
  showToast(tf('relation.toast.pointer_created', {name: targetName, id: targetId}), 'success');
}

export function removePointerRecord(rowIdx, colIdx, ptrItemIdx, st) {
  const row = st.relation.items[rowIdx];
  const ptrRelation = row[colIdx];
  if (!ptrRelation || !ptrRelation.items || !ptrRelation.items[ptrItemIdx]) return;

  const removedItem = ptrRelation.items[ptrItemIdx];
  const targetName = removedItem[1];
  const targetId = removedItem[2];

  ptrRelation.items.splice(ptrItemIdx, 1);

  logOperation(st, {
    op: 'pointer_remove',
    id: String(row[0]),
    column: st.columnNames[colIdx],
    target: targetName,
    targetId
  });
  renderTable(st);
  updateJsonOutput(st);
  showToast(tf('relation.toast.pointer_removed', {name: targetName, id: targetId}), 'success');
}

export function openAssociationSelect(rowIdx, colIdx, st, rowRef, onCellRebuild) {
  const att = getAtt(st, colIdx);
  const config = getAssociationConfig(att);
  if (!config || !config.counterparts || config.counterparts.length === 0) {
    showToast(t('relation.toast.no_counterpart'), 'error');
    return;
  }
  const counterpartDef = config.counterparts[0];
  const counterpartName = typeof counterpartDef === 'string' ? counterpartDef : counterpartDef.counterpart_entity;
  const counterpartAttName = typeof counterpartDef === 'object' ? counterpartDef.counterpart_association_att : null;
  const counterpartJson = getAllEntities()[counterpartName];
  if (!counterpartJson) {
    showToast(tf('relation.toast.counterpart_not_found', {name: counterpartName}), 'error');
    return;
  }

  const counterpartDisplayName = (counterpartJson.title && typeof counterpartJson.title === 'object')
    ? (counterpartJson.title[window.currentLang] || counterpartJson.title['en'] || counterpartJson.title['pt'] || counterpartName)
    : counterpartName;

  openSelectOneDialog(st, {
    relationData: counterpartJson,
    title: tf('relation.dialog.select_from', {name: counterpartDisplayName, count: (counterpartJson.items || []).length}),
    filters: config.filters,
    allow_new: config.allow_new,
    allow_new_fast: config.allow_new_fast,
    onSelect: (selectedId) => {
      if (selectedId !== null && selectedId !== undefined) {
        addAssociationBidirectional(rowIdx, colIdx, counterpartName, String(selectedId), counterpartAttName, st, rowRef);
        if (onCellRebuild) onCellRebuild();
      }
    }
  });
}

export function addAssociationBidirectional(rowIdx, colIdx, counterpartName, counterpartId, counterpartAttName, st, rowRef) {
  const row = rowRef || st.relation.items[rowIdx];
  let assocRelation = row[colIdx];
  if (!assocRelation || !assocRelation.pot) {
    assocRelation = createEmptyAssociationRelation();
    row[colIdx] = assocRelation;
  }

  const att = getAtt(st, colIdx);
  const config = getAssociationConfig(att);
  if (config && config.cardinality_max === 1) {
    assocRelation.items = [];
  }

  const myEntityName = st.relation.name || '';
  const myRowId = String(row[0]);
  const newId = getNextAssociationId(assocRelation);
  assocRelation.items.push([newId, counterpartName, counterpartId]);

  const isUnsavedRow = !st.relation.items.includes(row);
  if (!isUnsavedRow) {
    syncCounterpartAssociation(counterpartName, counterpartId, myEntityName, myRowId, 'add', counterpartAttName);
    logOperation(st, {
      op: 'association_add',
      id: myRowId,
      column: st.columnNames[colIdx],
      counterpart: counterpartName,
      counterpartId
    });
    renderTable(st);
    updateJsonOutput(st);
  }
  showToast(tf('relation.toast.assoc_created', {name: counterpartName, id: counterpartId}), 'success');
}

export function removeAssociationRecord(rowIdx, colIdx, assocItemIdx, st) {
  const row = st.relation.items[rowIdx];
  const assocRelation = row[colIdx];
  if (!assocRelation || !assocRelation.items || !assocRelation.items[assocItemIdx]) return;

  const removedItem = assocRelation.items[assocItemIdx];
  const counterpartName = removedItem[1];
  const counterpartId = removedItem[2];
  const myEntityName = st.relation.name || '';
  const myRowId = String(row[0]);

  const att = getAtt(st, colIdx);
  const config = getAssociationConfig(att);
  let counterpartAttName = null;
  if (config && config.counterparts) {
    const cpDef = config.counterparts.find(c =>
      (typeof c === 'string' ? c : c.counterpart_entity) === counterpartName
    );
    if (cpDef && typeof cpDef === 'object') counterpartAttName = cpDef.counterpart_association_att;
  }

  assocRelation.items.splice(assocItemIdx, 1);

  syncCounterpartAssociation(counterpartName, counterpartId, myEntityName, myRowId, 'remove', counterpartAttName);

  logOperation(st, {
    op: 'association_remove',
    id: myRowId,
    column: st.columnNames[colIdx],
    counterpart: counterpartName,
    counterpartId
  });
  renderTable(st);
  updateJsonOutput(st);
  showToast(tf('relation.toast.assoc_removed', {name: counterpartName, id: counterpartId}), 'success');
}

export function syncCounterpartAssociation(counterpartName, counterpartRowId, myEntityName, myRowId, action, counterpartAttName) {
  const counterpartJson = getAllEntities()[counterpartName];
  if (!counterpartJson) return;

  const counterpartCols = Object.keys(counterpartJson.columns);

  let assocColIdx = -1;
  if (counterpartAttName) {
    assocColIdx = counterpartCols.indexOf(counterpartAttName);
  }
  if (assocColIdx < 0) {
    for (let i = 0; i < counterpartCols.length; i++) {
      const colVal = counterpartJson.columns[counterpartCols[i]];
      if (typeof colVal === 'object' && colVal !== null && isAssociationAtt(colVal)) {
        const cfg = getAssociationConfig(colVal);
        if (cfg && cfg.counterparts) {
          const match = cfg.counterparts.some(c =>
            (typeof c === 'string' ? c : c.counterpart_entity) === myEntityName
          );
          if (match) { assocColIdx = i; break; }
        }
      }
    }
  }
  if (assocColIdx < 0) return;

  const counterpartItems = counterpartJson.items || [];
  const targetRow = counterpartItems.find(r => String(r[0]) === String(counterpartRowId));
  if (!targetRow) return;

  let targetAssoc = targetRow[assocColIdx];
  if (!targetAssoc || !targetAssoc.pot) {
    targetAssoc = createEmptyAssociationRelation();
    targetRow[assocColIdx] = targetAssoc;
  }

  if (action === 'add') {
    const newId = getNextAssociationId(targetAssoc);
    targetAssoc.items.push([newId, myEntityName, myRowId]);
  } else if (action === 'remove') {
    targetAssoc.items = targetAssoc.items.filter(r =>
      !(String(r[1]) === myEntityName && String(r[2]) === String(myRowId))
    );
  }
}

export function handleAssocAddFromToolbar(nestedSt, mode) {
  const pa = nestedSt._parentAssociation;
  if (!pa) return;
  const config = pa.config;
  if (!config || !config.counterparts || config.counterparts.length === 0) {
    showToast(t('relation.toast.no_counterpart'), 'error');
    return;
  }

  if (config.counterparts.length === 1) {
    performAssocAdd(nestedSt, pa, config.counterparts[0], mode);
  } else {
    showCounterpartPicker(config.counterparts, (selectedCounterpart) => {
      performAssocAdd(nestedSt, pa, selectedCounterpart, mode);
    });
  }
}

export function showCounterpartPicker(counterparts, onSelect) {
  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  const dialog = document.createElement('div');
  dialog.className = 'nested-relation-dialog counterpart-picker-dialog';
  dialog.style.maxWidth = '340px';
  dialog.style.minWidth = '260px';

  const listHtml = counterparts.map((cp, idx) => {
    const name = typeof cp === 'string' ? cp : cp.counterpart_entity;
    return `<button class="btn btn-outline counterpart-pick-btn" data-idx="${idx}" data-testid="button-counterpart-${name}" style="width:100%;margin-bottom:6px;text-align:left;">${name}</button>`;
  }).join('');

  dialog.innerHTML = `
    <div class="filter-dialog-header">
      <span>${t('relation.dialog.choose_entity')}</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    <div class="popup-content-body" style="padding:12px;">
      ${listHtml}
    </div>
  `;

  document.body.appendChild(overlay);
  document.body.appendChild(dialog);

  const cleanup = () => { overlay.remove(); dialog.remove(); };

  dialog.querySelectorAll('.counterpart-pick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.idx);
      cleanup();
      onSelect(counterparts[idx]);
    });
  });

  overlay.addEventListener('click', (e) => { if (e.target === overlay) cleanup(); });
  dialog.querySelector('.btn-close-dialog').addEventListener('click', cleanup);
}

export function getAssociatedForeignKeys(nestedSt, counterpartName) {
  const keys = new Set();
  if (!nestedSt || !nestedSt.relation) return keys;
  const srcRelation = nestedSt.relation._sourceAssocRelation || nestedSt.relation;
  if (!srcRelation || !srcRelation.items) return keys;
  const colNames = Object.keys(srcRelation.columns);
  const entityIdx = colNames.indexOf('entity');
  const fkIdx = colNames.indexOf('foreign_key');
  if (entityIdx < 0 || fkIdx < 0) return keys;
  srcRelation.items.forEach(row => {
    const entity = row[entityIdx];
    const fk = row[fkIdx];
    if ((!counterpartName || entity === counterpartName) && fk !== null && fk !== undefined) {
      keys.add(String(fk));
    }
  });
  return keys;
}

export function findIdColIdx(columns) {
  const colEntries = Object.entries(columns);
  return colEntries.findIndex(([name, type]) => {
    if (typeof type === 'string' && type === 'id') return true;
    if (typeof type === 'object' && type !== null) {
      const kind = type.attribute_kind;
      if (Array.isArray(kind) && kind.includes('id')) return true;
    }
    return false;
  });
}

export function getCounterpartOccupiedIds(counterpartJson, counterpartAttName, myEntityName, myRowId) {
  if (!counterpartAttName || !counterpartJson) return new Set();
  const counterpartCols = Object.keys(counterpartJson.columns);
  const assocColIdx = counterpartCols.indexOf(counterpartAttName);
  if (assocColIdx < 0) return new Set();
  const colDef = counterpartJson.columns[counterpartAttName];
  if (!colDef || typeof colDef !== 'object') return new Set();
  if (!isAssociationAtt(colDef)) return new Set();
  const cfg = getAssociationConfig(colDef);
  if (!cfg || cfg.cardinality_max !== 1) return new Set();

  const occupied = new Set();
  const idColIdx = findIdColIdx(counterpartJson.columns);
  if (idColIdx < 0) return occupied;

  (counterpartJson.items || []).forEach(row => {
    const assocVal = row[assocColIdx];
    if (!assocVal || !assocVal.items || assocVal.items.length === 0) return;
    const linkedToMe = assocVal.items.some(item =>
      String(item[1]) === String(myEntityName) && String(item[2]) === String(myRowId)
    );
    if (!linkedToMe) {
      occupied.add(String(row[idColIdx]));
    }
  });
  return occupied;
}

export function performAssocAdd(nestedSt, pa, counterpartDef, mode) {
  const counterpartName = typeof counterpartDef === 'string' ? counterpartDef : counterpartDef.counterpart_entity;
  const counterpartAttName = typeof counterpartDef === 'object' ? counterpartDef.counterpart_association_att : null;
  const counterpartJson = getAllEntities()[counterpartName];
  if (!counterpartJson) {
    showToast(tf('relation.toast.counterpart_not_found', {name: counterpartName}), 'error');
    return;
  }

  const parentSt = pa.parentSt;
  const parentRowIdx = pa.parentRowIdx;
  const parentColIdx = pa.parentColIdx;
  const parentRow = parentSt.relation.items[parentRowIdx];
  const myEntityName = parentSt.relation.name || '';
  const myRowId = String(parentRow[0]);

  const alreadyAssociated = getAssociatedForeignKeys(nestedSt, counterpartName);
  const occupiedByOthers = getCounterpartOccupiedIds(counterpartJson, counterpartAttName, myEntityName, myRowId);

  if (mode === 'one') {
    const filteredJson = JSON.parse(JSON.stringify(counterpartJson));
    const idColIdx = findIdColIdx(filteredJson.columns);
    if (idColIdx >= 0) {
      filteredJson.items = filteredJson.items.filter(row => {
        const rowId = String(row[idColIdx]);
        if (alreadyAssociated.has(rowId)) return false;
        if (occupiedByOthers.has(rowId)) return false;
        return true;
      });
    }
    openSelectOneDialog(nestedSt, {
      relationData: filteredJson,
      title: tf('relation.dialog.associate_from', {name: counterpartName, count: filteredJson.items.length}),
      onSelect: (selectedId) => {
        if (selectedId !== null && selectedId !== undefined) {
          addAssociationBidirectional(parentRowIdx, parentColIdx, counterpartName, String(selectedId), counterpartAttName, parentSt, parentRow);
          syncAssociationDisplay(nestedSt);
          renderTable(nestedSt);
        }
      }
    });
  } else {
    const filteredJson = JSON.parse(JSON.stringify(counterpartJson));
    const idColIdx = findIdColIdx(filteredJson.columns);
    if (idColIdx >= 0 && occupiedByOthers.size > 0) {
      filteredJson.items = filteredJson.items.filter(row => {
        const rowId = String(row[idColIdx]);
        if (occupiedByOthers.has(rowId)) return false;
        return true;
      });
    }
    openAssocSelectManyDialog(filteredJson, counterpartName, alreadyAssociated, (newSelectedIds) => {
      rebuildAssociations(nestedSt, pa, counterpartName, counterpartAttName, newSelectedIds);
    });
  }
}

export function rebuildAssociations(nestedSt, pa, counterpartName, counterpartAttName, newSelectedIds) {
  const parentSt = pa.parentSt;
  const parentRowIdx = pa.parentRowIdx;
  const parentColIdx = pa.parentColIdx;
  const parentRow = parentSt.relation.items[parentRowIdx];
  let assocRelation = parentRow[parentColIdx];
  if (!assocRelation || !assocRelation.pot) {
    assocRelation = createEmptyAssociationRelation();
    parentRow[parentColIdx] = assocRelation;
  }

  const newSet = new Set(newSelectedIds.map(String));
  const oldItems = assocRelation.items.filter(row => row[1] === counterpartName);
  const oldFks = new Set(oldItems.map(row => String(row[2])));
  const myEntityName = parentSt.relation.name || '';
  const myRowId = String(parentRow[0]);

  const toRemove = [];
  oldItems.forEach(row => {
    if (!newSet.has(String(row[2]))) {
      toRemove.push(row);
    }
  });
  toRemove.forEach(row => {
    const idx = assocRelation.items.indexOf(row);
    if (idx >= 0) {
      assocRelation.items.splice(idx, 1);
      syncCounterpartAssociation(counterpartName, row[2], myEntityName, myRowId, 'remove', counterpartAttName);
      logOperation(parentSt, {
        op: 'association_remove',
        id: myRowId,
        column: parentSt.columnNames[parentColIdx],
        counterpart: counterpartName,
        counterpartId: row[2]
      });
    }
  });

  const toAdd = [];
  newSelectedIds.forEach(id => {
    if (!oldFks.has(String(id))) {
      toAdd.push(String(id));
    }
  });
  toAdd.forEach(fk => {
    const newId = getNextAssociationId(assocRelation);
    assocRelation.items.push([newId, counterpartName, fk]);
    syncCounterpartAssociation(counterpartName, fk, myEntityName, myRowId, 'add', counterpartAttName);
    logOperation(parentSt, {
      op: 'association_add',
      id: myRowId,
      column: parentSt.columnNames[parentColIdx],
      counterpart: counterpartName,
      counterpartId: fk
    });
  });

  if (toRemove.length > 0 || toAdd.length > 0) {
    renderTable(parentSt);
    updateJsonOutput(parentSt);
    syncAssociationDisplay(nestedSt);
    renderTable(nestedSt);
    if (toRemove.length > 0 && toAdd.length > 0) {
      showToast(tf('relation.toast.assoc_updated', {added: toAdd.length, removed: toRemove.length}), 'success');
    } else if (toAdd.length > 0) {
      showToast(tf('relation.toast.assoc_updated', {added: toAdd.length, removed: 0}), 'success');
    } else {
      showToast(tf('relation.toast.assoc_updated', {added: 0, removed: toRemove.length}), 'success');
    }
  }
}

export function openAssocSelectManyDialog(counterpartJson, counterpartName, alreadyAssociated, onDone) {
  const relCopy = cloneRelationForSelection({ relation: counterpartJson }, false, { show_multicheck: true });
  const dialogId = `assoc-select-many-${Date.now()}`;

  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.id = `${dialogId}-overlay`;

  const dialog = document.createElement('div');
  dialog.className = 'nested-relation-dialog selection-dialog';
  dialog.id = dialogId;

  dialog.innerHTML = `
    <div class="filter-dialog-header">
      <span>Associar Vários de ${escapeHtml(counterpartName)} (${relCopy.items.length} registos)</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    ${selectionSearchHtml()}
    <div class="popup-content-body">
      <div class="selection-relation-container" id="${dialogId}-builder"></div>
    </div>
    <div class="filter-dialog-footer">
      <button class="btn btn-primary confirm-assoc-selection">Confirmar</button>
      <button class="btn btn-outline close-selection">Fechar</button>
    </div>
  `;

  document.body.appendChild(overlay);
  document.body.appendChild(dialog);

  const builderContainer = document.getElementById(`${dialogId}-builder`);
  const instanceSt = initRelationInstance(builderContainer, relCopy, { showJsonEditor: false, isNested: true });
  setupSelectionSearch(dialog, instanceSt);

  if (alreadyAssociated && alreadyAssociated.size > 0) {
    const idColIdx = _deps.getIdColumnIndex ? _deps.getIdColumnIndex(instanceSt) : -1;
    if (idColIdx >= 0) {
      instanceSt.relation.items.forEach((row, rowIdx) => {
        if (alreadyAssociated.has(String(row[idColIdx]))) {
          getSelectedRows(instanceSt).add(rowIdx);
        }
      });
      renderTable(instanceSt);
    }
  }

  const cleanup = () => {
    if (instanceSt) {
      relationInstances.delete(instanceSt.uid);
      unregisterRelation(instanceSt.uid);
    }
    overlay.remove();
    dialog.remove();
  };

  const confirmAndClose = () => {
    const selected = getSelectedRows(instanceSt);
    const ids = [];
    if (selected && selected.size > 0) {
      selected.forEach(rowIdx => {
        const id = getSelectionRowId(instanceSt, rowIdx);
        if (id !== null && id !== undefined) ids.push(id);
      });
    }
    cleanup();
    onDone(ids);
  };

  dialog.querySelector('.confirm-assoc-selection').addEventListener('click', confirmAndClose);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) { cleanup(); } });
  dialog.querySelector('.btn-close-dialog').addEventListener('click', () => { cleanup(); });
  dialog.querySelector('.close-selection').addEventListener('click', () => { cleanup(); });
}
