/**
 * @file agenda.js — Standalone agenda/calendar UI module with multi-calendar support
 *
 * Provides a full calendar interface with five view modes: year-grid, year-rows, month, week, and day.
 * Supports multiple calendar systems via calendar-engine.js.
 * This is a standalone page (loaded via `client/agenda.html`) that operates independently from the
 * relation builder system.
 */

var calEngine = null;
var engineReady = false;
var enginePromise = null;

function ensureEngine() {
  if (!calEngine && typeof window !== 'undefined' && window.CalendarEngine) {
    calEngine = window.CalendarEngine;
    engineReady = true;
  }
  if (engineReady) return Promise.resolve();
  if (enginePromise) return enginePromise;
  enginePromise = import('./calendar-engine.js').then(function (mod) {
    calEngine = mod;
    engineReady = true;
  }).catch(function (err) {
    console.error('[agenda] Failed to load calendar-engine:', err);
    enginePromise = null;
  });
  return enginePromise;
}

var TODAY_G = new Date();
TODAY_G.setHours(0, 0, 0, 0);
var TODAY_YEAR = TODAY_G.getFullYear();
var TODAY_MONTH = TODAY_G.getMonth() + 1;
var TODAY_DAY = TODAY_G.getDate();

const VIEWS = [
  { id: 'year-grid', label: 'Year' },
  { id: 'year-rows', label: 'Year Rows' },
  { id: 'month', label: 'Month' },
  { id: 'week', label: 'Week' },
  { id: 'day', label: 'Day' }
];

let state = {
  view: 'year-grid',
  calendarType: localStorage.getItem('agenda_calendar_type') || 'gregorian',
  year: new Date().getFullYear(),
  month: new Date().getMonth() + 1,
  day: new Date().getDate(),
  jdn: null,
  week: 0
};

function getActiveLang() {
  try {
    if (typeof window !== 'undefined' && window.currentLang) return window.currentLang;
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem('relation_lang') || localStorage.getItem('app_lang') || localStorage.getItem('lang') || 'en';
    }
  } catch (_) {}
  return 'en';
}

function getCalDaysInMonth(cal, year, month) {
  if (!calEngine) return 30;
  var def = calEngine.CALENDAR_DEFINITIONS[cal];
  if (!def) return 30;
  switch (cal) {
    case 'persian': return calEngine.persianDaysInMonth(year, month);
    case 'hebrew': return calEngine.hebrewDaysInMonth(year, month);
    case 'hindu': return calEngine.hinduDaysInMonth(year, month);
    case 'ethiopian': return calEngine.ethiopianDaysInMonth(year, month);
    case 'coptic': return calEngine.copticDaysInMonth(year, month);
    case 'hijri': return calEngine.hijriDaysInMonth(year, month);
    case 'french_republican':
      if (month <= 12) return 30;
      return calEngine.isFrenchRepublicanLeapYear(year) ? 6 : 5;
    case 'chinese':
      return calEngine.chineseDaysInMonth
        ? calEngine.chineseDaysInMonth(year, month)
        : calEngine.gregorianDaysInMonth(year - 2697, month);
    case 'japanese':
    case 'rumi':
    case 'gregorian_swatchbeats':
      return calEngine.gregorianDaysInMonth(year, month);
    default:
      if (cal === 'gregorian') {
        return calEngine.gregorianDaysInMonth(year, month);
      }
      var dpm = def.days_per_month;
      if (dpm && dpm[month - 1] !== undefined) return dpm[month - 1];
      return 30;
  }
}

function getCalMonthsInYear(cal, year) {
  if (!calEngine) return 12;
  if (cal === 'hebrew') return calEngine.hebrewMonthsInYear(year);
  var def = calEngine.CALENDAR_DEFINITIONS[cal];
  return (def && def.months_per_year) ? def.months_per_year : 12;
}

function getCalFirstDow(cal, year, month) {
  if (!calEngine) return 0;
  var jdn = calEngine.calendarToJDN(cal, { year: year, month: month, day: 1 });
  return calEngine.weekdayFromJDN(jdn);
}

function getCalMonthName(cal, month, lang, fmt) {
  if (!calEngine) return 'Month ' + month;
  var def = calEngine.CALENDAR_DEFINITIONS[cal];
  if (!def || !def.month_names) {
    if (cal === 'gregorian' || cal === 'gregorian_swatchbeats') {
      try {
        var d = new Date(2020, month - 1, 1);
        return new Intl.DateTimeFormat(lang, { month: fmt || 'long' }).format(d);
      } catch (_) {}
    }
    return 'Month ' + month;
  }
  var names = def.month_names[lang] || def.month_names.en || def.month_names.pt || def.month_names[Object.keys(def.month_names)[0]];
  if (!names) return 'Month ' + month;
  return names[month - 1] || ('Month ' + month);
}

function getCalWeekdayName(cal, dowIndex, lang, fmt) {
  if (fmt === 'min') fmt = 'narrow';
  var defFmt = (fmt === 'long') ? 'full' : fmt;
  if (cal === 'gregorian' || cal === 'gregorian_swatchbeats' || !calEngine) {
    var def0 = calEngine && calEngine.CALENDAR_DEFINITIONS[cal];
    if (def0 && def0.weekday_names) {
      var lnames = def0.weekday_names[lang] || def0.weekday_names.en || def0.weekday_names[Object.keys(def0.weekday_names)[0]];
      if (lnames) {
        var arr = (typeof lnames === 'object' && !Array.isArray(lnames)) ? (lnames[defFmt] || lnames[fmt] || lnames.short || lnames.full) : lnames;
        if (arr && arr[dowIndex] !== undefined) return arr[dowIndex];
      }
    }
    try {
      var d = new Date(2024, 0, dowIndex);
      return new Intl.DateTimeFormat(lang, { weekday: fmt || 'short' }).format(d);
    } catch (_) {
      return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][dowIndex % 7];
    }
  }
  var def = calEngine.CALENDAR_DEFINITIONS[cal];
  if (def && def.weekday_names) {
    var names = def.weekday_names[lang] || def.weekday_names.en || def.weekday_names[Object.keys(def.weekday_names)[0]];
    if (names) {
      if (typeof names === 'object' && !Array.isArray(names)) {
        var arr2 = names[defFmt] || names[fmt] || names.short || names.full;
        if (arr2 && arr2[dowIndex] !== undefined) return arr2[dowIndex];
      } else if (names[dowIndex] !== undefined) {
        return names[dowIndex];
      }
    }
  }
  try {
    var d2 = new Date(2024, 0, dowIndex);
    return new Intl.DateTimeFormat(lang, { weekday: fmt || 'short' }).format(d2);
  } catch (_) {
    return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][dowIndex % 7];
  }
}

function gregorianToCal(cal, gY, gM, gD) {
  if (!calEngine || cal === 'gregorian') return { year: gY, month: gM, day: gD };
  var jdn = calEngine.gregorianToJDN(gY, gM, gD);
  var result = calEngine.jdnToCalendar(cal, jdn);
  if (cal === 'japanese') {
    result.eraYear = result.year;
    result.year = gY;
  }
  return result;
}

function calToGregorian(cal, y, m, d) {
  if (!calEngine || cal === 'gregorian') return { year: y, month: m, day: d };
  var jdn = calEngine.calendarToJDN(cal, { year: y, month: m, day: d });
  return calEngine.jdnToGregorian(jdn);
}

function jdnToCalSafe(cal, jdn) {
  if (!calEngine) return { year: 0, month: 1, day: 1 };
  var result = calEngine.jdnToCalendar(cal, jdn);
  if (cal === 'japanese') {
    var g = calEngine.jdnToGregorian(jdn);
    result.eraYear = result.year;
    result.year = g.year;
  }
  return result;
}

function calAddDays(cal, year, month, day, numDays) {
  if (!calEngine) return { year: year, month: month, day: day };
  var jdn = calEngine.calendarToJDN(cal, { year: year, month: month, day: day });
  jdn += numDays;
  var result = calEngine.jdnToCalendar(cal, jdn);
  if (cal === 'japanese') {
    var g = calEngine.jdnToGregorian(jdn);
    result.eraYear = result.year;
    result.year = g.year;
  }
  return result;
}

function isTodayInCal(cal, y, m, d) {
  if (cal === 'gregorian') return y === TODAY_YEAR && m === TODAY_MONTH && d === TODAY_DAY;
  var todayCal = gregorianToCal(cal, TODAY_YEAR, TODAY_MONTH, TODAY_DAY);
  return todayCal.year === y && todayCal.month === m && todayCal.day === d;
}

function getJapaneseEraLabel(gYear, gMonth, gDay) {
  if (!calEngine || !calEngine.CALENDAR_DEFINITIONS.japanese) return '';
  var eras = calEngine.CALENDAR_DEFINITIONS.japanese.eras;
  var m = gMonth || 1;
  var d = gDay || 1;
  for (var i = eras.length - 1; i >= 0; i--) {
    var s = eras[i].start;
    if (gYear > s.year || (gYear === s.year && (m > s.month || (m === s.month && d >= s.day)))) {
      var ey = gYear - s.year + 1;
      return eras[i].kanji + ey + ' (' + gYear + ')';
    }
  }
  return String(gYear);
}

function calToJdnSafe(cal, y, m, d) {
  if (!calEngine) return null;
  try {
    if (cal === 'japanese') {
      return calEngine.gregorianToJDN(y, m, d);
    }
    var jdn = calEngine.calendarToJDN(cal, { year: y, month: m, day: d });
    return Number.isFinite(jdn) ? jdn : null;
  } catch (_) {
    return null;
  }
}

function syncStateJdn() {
  var jdn = calToJdnSafe(state.calendarType, state.year, state.month, state.day);
  if (jdn !== null) state.jdn = jdn;
}

function getActiveCalendars() {
  if (!calEngine) return [{ key: 'gregorian', title: 'Gregorian' }];
  var defs = calEngine.CALENDAR_DEFINITIONS;
  var lang = getActiveLang();
  var result = [];
  var keys = Object.keys(defs);
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    var dd = defs[k];
    if (dd.active !== false) {
      var title = (dd.title && (dd.title[lang] || dd.title.en || dd.title.pt)) ? (dd.title[lang] || dd.title.en || dd.title.pt) : k;
      result.push({ key: k, title: title });
    }
  }
  return result;
}

function isWeekend(dayOfWeek, cal) {
  var calName = cal || (state && state.calendarType);
  var def = calEngine && calName ? calEngine.CALENDAR_DEFINITIONS[calName] : null;
  if (def && Array.isArray(def.rest_days) && def.rest_days.length > 0) {
    return def.rest_days.indexOf(dayOfWeek) !== -1;
  }
  return dayOfWeek === 0 || dayOfWeek === 6;
}

// Returns extra class names ('' / ' weekend' / ' weekend weekend-primary' /
// ' weekend weekend-secondary'). Gregorian-style Sat/Sun calendars keep the
// uniform 'weekend' look; non-default rest_days (e.g. Hebrew, Islamic) get
// distinct primary/secondary modifiers consistent with relation-agenda.js.
function weekendClass(dayOfWeek, cal) {
  var calName = cal || (state && state.calendarType);
  var def = calEngine && calName ? calEngine.CALENDAR_DEFINITIONS[calName] : null;
  var rd = def && Array.isArray(def.rest_days) ? def.rest_days : null;
  if (!rd || rd.length === 0) {
    return (dayOfWeek === 0 || dayOfWeek === 6) ? ' weekend' : '';
  }
  var isDefaultSatSun = rd.length === 2
    && ((rd[0] === 0 && rd[1] === 6) || (rd[0] === 6 && rd[1] === 0));
  if (rd[0] === dayOfWeek) {
    return isDefaultSatSun ? ' weekend' : ' weekend weekend-primary';
  }
  if (rd.length > 1 && rd[1] === dayOfWeek) {
    return isDefaultSatSun ? ' weekend' : ' weekend weekend-secondary';
  }
  return rd.indexOf(dayOfWeek) !== -1 ? ' weekend' : '';
}

function getDow(cal, y, m, d) {
  if (!calEngine) return 0;
  var jdn = calEngine.calendarToJDN(cal, { year: y, month: m, day: d });
  return calEngine.weekdayFromJDN(jdn);
}

function makeDayCell(dayNum, classes, onClick) {
  const cell = document.createElement('div');
  cell.className = classes;

  const bg = document.createElement('div');
  bg.className = 'agenda-day-bg';
  cell.appendChild(bg);

  const num = document.createElement('span');
  num.className = 'agenda-day-num';
  num.textContent = dayNum;
  cell.appendChild(num);

  if (onClick) {
    cell.addEventListener('click', onClick);
  }

  return cell;
}

function switchCalendar(newCal) {
  var oldCal = state.calendarType;
  if (newCal === oldCal) return;
  var jdn = (typeof state.jdn === 'number' && Number.isFinite(state.jdn))
    ? state.jdn
    : calToJdnSafe(oldCal, state.year, state.month, state.day);
  state.calendarType = newCal;
  localStorage.setItem('agenda_calendar_type', newCal);
  if (jdn !== null && calEngine) {
    state.jdn = jdn;
    var newDate = jdnToCalSafe(newCal, jdn);
    state.year = newDate.year;
    state.month = newDate.month;
    state.day = newDate.day;
  } else {
    var gDate = calToGregorian(oldCal, state.year, state.month, state.day);
    var fallbackDate = gregorianToCal(newCal, gDate.year, gDate.month, gDate.day);
    state.year = fallbackDate.year;
    state.month = fallbackDate.month;
    state.day = fallbackDate.day;
  }
  render();
}

function renderToolbar(container) {
  const toolbar = document.createElement('div');
  toolbar.className = 'agenda-toolbar';

  const leftGroup = document.createElement('div');
  leftGroup.className = 'agenda-toolbar-left';

  const todayBtn = document.createElement('button');
  todayBtn.className = 'agenda-nav-btn';
  todayBtn.textContent = 'Today';
  todayBtn.setAttribute('data-testid', 'btn-today');
  todayBtn.addEventListener('click', goToday);
  leftGroup.appendChild(todayBtn);

  const calSelect = document.createElement('select');
  calSelect.className = 'agenda-cal-select';
  calSelect.setAttribute('data-testid', 'agenda-calendar-select');
  var calendars = getActiveCalendars();
  for (var ci = 0; ci < calendars.length; ci++) {
    var opt = document.createElement('option');
    opt.value = calendars[ci].key;
    opt.textContent = calendars[ci].title;
    if (calendars[ci].key === state.calendarType) opt.selected = true;
    calSelect.appendChild(opt);
  }
  calSelect.addEventListener('change', function () {
    switchCalendar(calSelect.value);
  });
  leftGroup.appendChild(calSelect);

  const centerGroup = document.createElement('div');
  centerGroup.className = 'agenda-toolbar-center';

  const prevBtn = document.createElement('button');
  prevBtn.className = 'agenda-nav-btn';
  prevBtn.textContent = '◀';
  prevBtn.setAttribute('data-testid', 'btn-prev');
  prevBtn.addEventListener('click', () => navigate(-1));

  const titleLabel = document.createElement('div');
  titleLabel.className = 'agenda-title-label';
  titleLabel.setAttribute('data-testid', 'agenda-title');
  buildTitleEditable(titleLabel);

  const nextBtn = document.createElement('button');
  nextBtn.className = 'agenda-nav-btn';
  nextBtn.textContent = '▶';
  nextBtn.setAttribute('data-testid', 'btn-next');
  nextBtn.addEventListener('click', () => navigate(1));

  centerGroup.appendChild(prevBtn);
  centerGroup.appendChild(titleLabel);
  centerGroup.appendChild(nextBtn);

  const viewTabs = document.createElement('div');
  viewTabs.className = 'agenda-view-tabs';
  viewTabs.setAttribute('data-testid', 'view-tabs');

  VIEWS.forEach(v => {
    const tab = document.createElement('button');
    tab.className = 'agenda-view-tab' + (state.view === v.id ? ' active' : '');
    tab.textContent = v.label;
    tab.setAttribute('data-testid', 'tab-' + v.id);
    tab.addEventListener('click', () => {
      state.view = v.id;
      render();
    });
    viewTabs.appendChild(tab);
  });

  toolbar.appendChild(leftGroup);
  toolbar.appendChild(centerGroup);
  toolbar.appendChild(viewTabs);
  container.appendChild(toolbar);
}

function makeEditableYear(container) {
  const span = document.createElement('span');
  span.className = 'agenda-editable';
  span.textContent = (state.calendarType === 'japanese') ? getJapaneseEraLabel(state.year, state.month, state.day) : state.year;
  span.setAttribute('data-testid', 'edit-year');
  span.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'number';
    input.className = 'agenda-editable-input agenda-editable-input-year';
    input.value = state.year;
    input.min = 1;
    input.max = 9999;
    const commit = () => {
      const v = parseInt(input.value);
      if (!isNaN(v) && v >= 1 && v <= 9999) {
        state.year = v;
        var dim = getCalDaysInMonth(state.calendarType, state.year, state.month);
        if (state.day > dim) state.day = Math.max(1, dim);
        syncStateJdn();
      }
      render();
    };
    input.addEventListener('blur', commit);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
    span.replaceWith(input);
    input.focus();
    input.select();
  });
  container.appendChild(span);
}

function makeEditableMonth(container) {
  const cal = state.calendarType;
  const lang = getActiveLang();
  const numMonths = getCalMonthsInYear(cal, state.year);
  const span = document.createElement('span');
  span.className = 'agenda-editable';
  span.textContent = getCalMonthName(cal, state.month, lang);
  span.setAttribute('data-testid', 'edit-month');
  span.addEventListener('click', () => {
    const select = document.createElement('select');
    select.className = 'agenda-editable-input agenda-editable-input-month';
    for (let i = 1; i <= numMonths; i++) {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = getCalMonthName(cal, i, lang);
      if (i === state.month) opt.selected = true;
      select.appendChild(opt);
    }
    const commit = () => {
      const v = parseInt(select.value);
      state.month = v;
      var dim = getCalDaysInMonth(cal, state.year, state.month);
      if (state.day > dim) state.day = dim;
      syncStateJdn();
      render();
    };
    select.addEventListener('change', commit);
    select.addEventListener('blur', () => render());
    span.replaceWith(select);
    select.focus();
  });
  container.appendChild(span);
}

function makeEditableDay(container) {
  const cal = state.calendarType;
  const maxDay = getCalDaysInMonth(cal, state.year, state.month);
  const span = document.createElement('span');
  span.className = 'agenda-editable';
  span.textContent = state.day;
  span.setAttribute('data-testid', 'edit-day');
  span.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'number';
    input.className = 'agenda-editable-input agenda-editable-input-day';
    input.value = state.day;
    input.min = 1;
    input.max = maxDay;
    const commit = () => {
      const v = parseInt(input.value);
      if (!isNaN(v) && v >= 1 && v <= maxDay) {
        state.day = v;
        syncStateJdn();
      }
      render();
    };
    input.addEventListener('blur', commit);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
    span.replaceWith(input);
    input.focus();
    input.select();
  });
  container.appendChild(span);
}

function addSeparator(container, text) {
  const sep = document.createElement('span');
  sep.className = 'agenda-title-sep';
  sep.textContent = text;
  container.appendChild(sep);
}

function buildTitleEditable(container) {
  const { view } = state;
  const cal = state.calendarType;
  if (view === 'year-grid' || view === 'year-rows') {
    makeEditableYear(container);
  } else if (view === 'month') {
    makeEditableMonth(container);
    addSeparator(container, ' ');
    makeEditableYear(container);
  } else if (view === 'week') {
    var lang = getActiveLang();
    var jdn = calEngine ? calEngine.calendarToJDN(cal, { year: state.year, month: state.month, day: state.day }) : 0;
    var dow = calEngine ? calEngine.weekdayFromJDN(jdn) : 0;
    var startJdn = jdn - dow;
    var endJdn = startJdn + 6;
    var startDate = calEngine ? jdnToCalSafe(cal, startJdn) : { year: state.year, month: state.month, day: state.day };
    var endDate = calEngine ? jdnToCalSafe(cal, endJdn) : { year: state.year, month: state.month, day: state.day };
    var fmt = function(dt) { return dt.day + ' ' + getCalMonthName(cal, dt.month, lang, 'short'); };
    const rangeSpan = document.createElement('span');
    rangeSpan.textContent = fmt(startDate) + ' – ' + fmt(endDate) + ' ';
    container.appendChild(rangeSpan);
    makeEditableYear(container);
  } else if (view === 'day') {
    makeEditableDay(container);
    addSeparator(container, ' ');
    makeEditableMonth(container);
    addSeparator(container, ' ');
    makeEditableYear(container);
  }
}

function navigate(dir) {
  const { view } = state;
  const cal = state.calendarType;
  if (view === 'year-grid' || view === 'year-rows') {
    state.year += dir;
    var maxMonthsY = getCalMonthsInYear(cal, state.year);
    if (state.month > maxMonthsY) state.month = maxMonthsY;
    var maxDayY = getCalDaysInMonth(cal, state.year, state.month);
    if (state.day > maxDayY) state.day = Math.max(1, maxDayY);
  } else if (view === 'month') {
    state.month += dir;
    var maxM = getCalMonthsInYear(cal, state.year);
    if (state.month < 1) {
      state.year--;
      state.month = getCalMonthsInYear(cal, state.year);
    } else if (state.month > maxM) {
      state.month = 1;
      state.year++;
    }
    while (getCalDaysInMonth(cal, state.year, state.month) === 0) {
      state.month += dir;
      maxM = getCalMonthsInYear(cal, state.year);
      if (state.month < 1) { state.year--; state.month = getCalMonthsInYear(cal, state.year); }
      else if (state.month > maxM) { state.month = 1; state.year++; }
    }
    var maxDayM = getCalDaysInMonth(cal, state.year, state.month);
    if (state.day > maxDayM) state.day = Math.max(1, maxDayM);
  } else if (view === 'week') {
    var r = calAddDays(cal, state.year, state.month, state.day, dir * 7);
    state.year = r.year;
    state.month = r.month;
    state.day = r.day;
  } else if (view === 'day') {
    var r2 = calAddDays(cal, state.year, state.month, state.day, dir);
    state.year = r2.year;
    state.month = r2.month;
    state.day = r2.day;
  }
  syncStateJdn();
  render();
}

function goToday() {
  const cal = state.calendarType;
  var tc = gregorianToCal(cal, TODAY_YEAR, TODAY_MONTH, TODAY_DAY);
  state.year = tc.year;
  state.month = tc.month;
  state.day = tc.day;
  syncStateJdn();
  render();
}

function drillDown(cal, y, m, d) {
  state.year = y;
  state.month = m;
  state.day = d;
  syncStateJdn();

  if (state.view === 'year-grid' || state.view === 'year-rows') {
    state.view = 'month';
  } else if (state.view === 'month') {
    state.view = 'day';
  }
  render();
}

function drillToMonth(year, month) {
  state.year = year;
  state.month = month;
  state.day = 1;
  syncStateJdn();
  state.view = 'month';
  render();
}

function drillToDay(cal, y, m, d) {
  state.year = y;
  state.month = m;
  state.day = d;
  syncStateJdn();
  state.view = 'day';
  render();
}

function renderYearGrid(container) {
  const cal = state.calendarType;
  const lang = getActiveLang();
  const grid = document.createElement('div');
  grid.className = 'agenda-year-grid';

  const numMonths = getCalMonthsInYear(cal, state.year);

  for (let m = 1; m <= numMonths; m++) {
    const block = document.createElement('div');
    block.className = 'agenda-month-block';

    const title = document.createElement('div');
    title.className = 'agenda-month-block-title';
    title.textContent = getCalMonthName(cal, m, lang, 'short');
    title.addEventListener('click', ((mm) => () => drillToMonth(state.year, mm))(m));
    block.appendChild(title);

    const daysContainer = document.createElement('div');
    daysContainer.className = 'agenda-mini-days';
    for (let wd = 0; wd < 7; wd++) {
      const wdEl = document.createElement('div');
      wdEl.className = 'agenda-mini-weekday' + weekendClass(wd, cal);
      wdEl.textContent = getCalWeekdayName(cal, wd, lang, 'narrow');
      daysContainer.appendChild(wdEl);
    }

    const firstDay = getCalFirstDow(cal, state.year, m);
    const totalDays = getCalDaysInMonth(cal, state.year, m);

    for (let i = 0; i < firstDay; i++) {
      const cell = document.createElement('div');
      cell.className = 'agenda-mini-day other-month';
      daysContainer.appendChild(cell);
    }

    for (let d = 1; d <= totalDays; d++) {
      const dow = getDow(cal, state.year, m, d);
      let cls = 'agenda-mini-day';
      if (isTodayInCal(cal, state.year, m, d)) cls += ' today';
      cls += weekendClass(dow, cal);
      const cell = makeDayCell(d, cls, ((mm, dd) => () => drillDown(cal, state.year, mm, dd))(m, d));
      daysContainer.appendChild(cell);
    }

    const totalCells = firstDay + totalDays;
    const remaining = (7 - (totalCells % 7)) % 7;
    for (let i = 0; i < remaining; i++) {
      const cell = document.createElement('div');
      cell.className = 'agenda-mini-day other-month';
      daysContainer.appendChild(cell);
    }

    block.appendChild(daysContainer);
    grid.appendChild(block);
  }

  container.appendChild(grid);
}

function renderYearRows(container) {
  const cal = state.calendarType;
  const lang = getActiveLang();
  const wrapper = document.createElement('div');
  wrapper.className = 'agenda-year-rows';

  const numMonths = getCalMonthsInYear(cal, state.year);

  let maxSlot = 0;
  for (let m = 1; m <= numMonths; m++) {
    const firstDow = getCalFirstDow(cal, state.year, m);
    const total = getCalDaysInMonth(cal, state.year, m);
    const lastSlot = firstDow + total - 1;
    if (lastSlot > maxSlot) maxSlot = lastSlot;
  }

  const totalCols = maxSlot + 1;
  const fullWeeks = Math.floor(totalCols / 7);
  const extraDays = totalCols % 7;
  const colTemplate = '70px repeat(' + totalCols + ', 1fr)';

  const header = document.createElement('div');
  header.className = 'agenda-year-rows-header';
  header.style.gridTemplateColumns = colTemplate;
  const cornerCell = document.createElement('div');
  cornerCell.className = 'agenda-year-rows-header-cell';
  cornerCell.textContent = '';
  header.appendChild(cornerCell);
  for (let w = 0; w < fullWeeks; w++) {
    for (let i = 0; i < 7; i++) {
      const cell = document.createElement('div');
      cell.className = 'agenda-year-rows-header-cell' + weekendClass(i, cal);
      cell.textContent = getCalWeekdayName(cal, i, lang, 'min');
      cell.title = getCalWeekdayName(cal, i, lang, 'long');
      header.appendChild(cell);
    }
  }
  for (let i = 0; i < extraDays; i++) {
    const cell = document.createElement('div');
    cell.className = 'agenda-year-rows-header-cell' + weekendClass(i, cal);
    cell.textContent = getCalWeekdayName(cal, i, lang, 'min');
    cell.title = getCalWeekdayName(cal, i, lang, 'long');
    header.appendChild(cell);
  }
  wrapper.appendChild(header);

  for (let m = 1; m <= numMonths; m++) {
    const row = document.createElement('div');
    row.className = 'agenda-year-row';
    row.style.gridTemplateColumns = colTemplate;

    const label = document.createElement('div');
    label.className = 'agenda-year-row-label';
    label.textContent = getCalMonthName(cal, m, lang, 'short');
    label.addEventListener('click', ((mm) => () => drillToMonth(state.year, mm))(m));
    row.appendChild(label);

    const firstDow = getCalFirstDow(cal, state.year, m);
    const totalDays = getCalDaysInMonth(cal, state.year, m);
    const monthWeeks = Math.ceil((firstDow + totalDays) / 7);
    const monthCols = monthWeeks * 7;

    for (let slot = 0; slot < totalCols; slot++) {
      const dayNum = slot - firstDow + 1;
      if (slot < firstDow || dayNum > totalDays || slot >= monthCols) {
        const empty = document.createElement('div');
        empty.className = 'agenda-year-row-cell empty';
        row.appendChild(empty);
      } else {
        const dow = getDow(cal, state.year, m, dayNum);
        let cls = 'agenda-year-row-cell';
        if (isTodayInCal(cal, state.year, m, dayNum)) cls += ' today';
        cls += weekendClass(dow, cal);

        const cell = document.createElement('div');
        cell.className = cls;

        const bg = document.createElement('div');
        bg.className = 'agenda-day-bg';
        cell.appendChild(bg);

        const num = document.createElement('span');
        num.className = 'agenda-day-num';
        num.textContent = dayNum;
        cell.appendChild(num);

        cell.addEventListener('click', ((mm, dd) => () => drillDown(cal, state.year, mm, dd))(m, dayNum));
        row.appendChild(cell);
      }
    }

    wrapper.appendChild(row);
  }

  container.appendChild(wrapper);
}

function renderMonth(container) {
  const cal = state.calendarType;
  const lang = getActiveLang();
  const grid = document.createElement('div');
  grid.className = 'agenda-month-grid';

  for (let wd = 0; wd < 7; wd++) {
    const header = document.createElement('div');
    header.className = 'agenda-month-weekday-header' + weekendClass(wd, cal);
    header.textContent = getCalWeekdayName(cal, wd, lang, 'short');
    grid.appendChild(header);
  }

  const year = state.year;
  const month = state.month;
  const firstDay = getCalFirstDow(cal, year, month);
  const totalDays = getCalDaysInMonth(cal, year, month);

  for (let i = 0; i < firstDay; i++) {
    var prevDate = calAddDays(cal, year, month, 1, -(firstDay - i));
    const cell = document.createElement('div');
    cell.className = 'agenda-month-cell other-month';
    const bg = document.createElement('div');
    bg.className = 'agenda-day-bg';
    cell.appendChild(bg);
    const num = document.createElement('div');
    num.className = 'agenda-day-num';
    num.textContent = prevDate.day;
    cell.appendChild(num);
    cell.addEventListener('click', ((pd) => () => drillToDay(cal, pd.year, pd.month, pd.day))(prevDate));
    grid.appendChild(cell);
  }

  for (let d = 1; d <= totalDays; d++) {
    const dow = getDow(cal, year, month, d);
    let cls = 'agenda-month-cell';
    if (isTodayInCal(cal, year, month, d)) cls += ' today';
    cls += weekendClass(dow, cal);

    const cell = document.createElement('div');
    cell.className = cls;
    const bg = document.createElement('div');
    bg.className = 'agenda-day-bg';
    cell.appendChild(bg);
    const num = document.createElement('div');
    num.className = 'agenda-day-num';
    num.textContent = d;
    cell.appendChild(num);
    cell.addEventListener('click', ((dd) => () => drillToDay(cal, year, month, dd))(d));
    grid.appendChild(cell);
  }

  const totalCells = firstDay + totalDays;
  const remaining = (7 - (totalCells % 7)) % 7;
  for (let i = 1; i <= remaining; i++) {
    var nextDate = calAddDays(cal, year, month, totalDays, i);
    const cell = document.createElement('div');
    cell.className = 'agenda-month-cell other-month';
    const bg = document.createElement('div');
    bg.className = 'agenda-day-bg';
    cell.appendChild(bg);
    const num = document.createElement('div');
    num.className = 'agenda-day-num';
    num.textContent = nextDate.day;
    cell.appendChild(num);
    cell.addEventListener('click', ((nd) => () => drillToDay(cal, nd.year, nd.month, nd.day))(nextDate));
    grid.appendChild(cell);
  }

  container.appendChild(grid);
}

function renderWeek(container) {
  const cal = state.calendarType;
  const lang = getActiveLang();
  const grid = document.createElement('div');
  grid.className = 'agenda-week-grid';

  var jdn = calEngine ? calEngine.calendarToJDN(cal, { year: state.year, month: state.month, day: state.day }) : 0;
  var dow = calEngine ? calEngine.weekdayFromJDN(jdn) : 0;
  var startJdn = jdn - dow;

  const corner = document.createElement('div');
  corner.className = 'agenda-week-header-corner';
  grid.appendChild(corner);

  const weekDates = [];
  for (let i = 0; i < 7; i++) {
    var dayJdn = startJdn + i;
    var dd = calEngine ? jdnToCalSafe(cal, dayJdn) : { year: state.year, month: state.month, day: state.day + i };
    weekDates.push(dd);

    const header = document.createElement('div');
    header.className = 'agenda-week-header-cell' + (isTodayInCal(cal, dd.year, dd.month, dd.day) ? ' today' : '');
    var wdName = document.createElement('div');
    wdName.className = 'agenda-week-header-wday';
    wdName.textContent = getCalWeekdayName(cal, i, lang, 'short');
    var wdNum = document.createElement('div');
    wdNum.className = 'agenda-week-header-daynum';
    wdNum.textContent = dd.day + '/' + dd.month;
    header.appendChild(wdName);
    header.appendChild(wdNum);
    header.addEventListener('click', ((d) => () => drillToDay(cal, d.year, d.month, d.day))(dd));
    grid.appendChild(header);
  }

  var isSwatch = (cal === 'gregorian_swatchbeats');
  var timeSlots = isSwatch ? [] : [];
  if (isSwatch) {
    for (let b = 0; b < 1000; b += 42) timeSlots.push('@' + String(b).padStart(3, '0'));
  } else {
    for (let h = 0; h < 24; h++) timeSlots.push(String(h).padStart(2, '0') + ':00');
  }
  for (let s = 0; s < timeSlots.length; s++) {
    const hourLabel = document.createElement('div');
    hourLabel.className = 'agenda-week-hour-label';
    hourLabel.textContent = timeSlots[s];
    grid.appendChild(hourLabel);

    for (let i = 0; i < 7; i++) {
      const cell = document.createElement('div');
      cell.className = 'agenda-week-hour-cell' + (isTodayInCal(cal, weekDates[i].year, weekDates[i].month, weekDates[i].day) ? ' today-col' : '');
      const bg = document.createElement('div');
      bg.className = 'agenda-day-bg';
      cell.appendChild(bg);
      grid.appendChild(cell);
    }
  }

  container.appendChild(grid);
}

function renderDay(container) {
  const cal = state.calendarType;
  const lang = getActiveLang();
  const grid = document.createElement('div');
  grid.className = 'agenda-day-grid';

  var jdn = calEngine ? calEngine.calendarToJDN(cal, { year: state.year, month: state.month, day: state.day }) : 0;
  var dow = calEngine ? calEngine.weekdayFromJDN(jdn) : 0;

  const headerText = getCalWeekdayName(cal, dow, lang, 'short') + ', ' + state.day + ' ' + getCalMonthName(cal, state.month, lang) + ' ' + state.year;

  const header = document.createElement('div');
  header.className = 'agenda-day-header';
  header.textContent = headerText;
  grid.appendChild(header);

  var dayIsSwatch = (cal === 'gregorian_swatchbeats');
  var daySlots = [];
  if (dayIsSwatch) {
    for (let b = 0; b < 1000; b += 42) daySlots.push('@' + String(b).padStart(3, '0'));
  } else {
    for (let h = 0; h < 24; h++) daySlots.push(String(h).padStart(2, '0') + ':00');
  }
  for (let s = 0; s < daySlots.length; s++) {
    const hourLabel = document.createElement('div');
    hourLabel.className = 'agenda-day-hour-label';
    hourLabel.textContent = daySlots[s];
    grid.appendChild(hourLabel);

    const cell = document.createElement('div');
    cell.className = 'agenda-day-hour-cell';
    const bg = document.createElement('div');
    bg.className = 'agenda-day-bg';
    cell.appendChild(bg);
    grid.appendChild(cell);
  }

  container.appendChild(grid);
}

function render() {
  const app = document.getElementById('agenda-app');
  if (!app) return;
  app.innerHTML = '';

  renderToolbar(app);

  const body = document.createElement('div');
  body.className = 'agenda-body';
  body.setAttribute('data-testid', 'agenda-body');

  if (state.view === 'year-grid') {
    renderYearGrid(body);
  } else if (state.view === 'year-rows') {
    renderYearRows(body);
  } else if (state.view === 'month') {
    renderMonth(body);
  } else if (state.view === 'week') {
    renderWeek(body);
  } else if (state.view === 'day') {
    renderDay(body);
  }

  app.appendChild(body);
}

function initLangSelector() {
  var sel = document.getElementById('lang-selector');
  if (!sel) return;
  sel.value = getActiveLang();
  sel.addEventListener('change', function (e) {
    var lang = e.target.value;
    if (typeof window !== 'undefined') window.currentLang = lang;
    try { localStorage.setItem('relation_lang', lang); } catch (_) {}
    document.documentElement.lang = lang;
    render();
  });
}

document.addEventListener('DOMContentLoaded', function () {
  document.documentElement.lang = getActiveLang();
  initLangSelector();
  ensureEngine().then(function () {
    var cal = state.calendarType;
    if (cal !== 'gregorian' && engineReady) {
      var tc = gregorianToCal(cal, TODAY_YEAR, TODAY_MONTH, TODAY_DAY);
      state.year = tc.year;
      state.month = tc.month;
      state.day = tc.day;
    }
    syncStateJdn();
    render();
  });
});
