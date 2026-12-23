/**
 * @file relation-agenda.js
 * @description Agenda/calendar integration for the relation builder. Provides a self-contained
 * calendar widget with five view modes (year grid, year rows, month, week, day) and a legend
 * component for toggling date-set visibility. Supports multiple calendar systems via
 * calendar-engine.js (Gregorian, Persian, Hebrew, Hindu, Ethiopian, Coptic, Hijri, etc.).
 * All rendering is done via imperative DOM manipulation (no framework).
 */
(function () {
  'use strict';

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
      console.error('[relation-agenda] Failed to load calendar-engine:', err);
      enginePromise = null;
    });
    return enginePromise;
  }

  var TODAY_G = new Date();
  TODAY_G.setHours(0, 0, 0, 0);
  var TODAY_YEAR = TODAY_G.getFullYear();
  var TODAY_MONTH = TODAY_G.getMonth() + 1;
  var TODAY_DAY = TODAY_G.getDate();

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function toKey(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }

  function el(tag, cls, attrs) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }

  function gregorianDaysInMonthFallback(year, month) {
    return new Date(year, month, 0).getDate();
  }

  function gregorianFirstDowFallback(year, month) {
    return new Date(year, month - 1, 1).getDay();
  }

  function gregorianAddDaysFallback(year, month, day, numDays) {
    var d = new Date(year, month - 1, day + numDays);
    return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
  }

  function getCalDaysInMonth(cal, year, month) {
    if (!calEngine) {
      if (cal === 'gregorian' || cal === 'gregorian_swatchbeats') return gregorianDaysInMonthFallback(year, month);
      return 30;
    }
    var def = calEngine.CALENDAR_DEFINITIONS[cal];
    if (!def) return gregorianDaysInMonthFallback(year, month);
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
    if (!calEngine) {
      if (cal === 'gregorian' || cal === 'gregorian_swatchbeats') return gregorianFirstDowFallback(year, month);
      return 0;
    }
    var jdn = calEngine.calendarToJDN(cal, { year: year, month: month, day: 1 });
    return calEngine.weekdayFromJDN(jdn);
  }

  function getCalMonthName(cal, month, lang, fmt) {
    if (!calEngine) {
      if (cal === 'gregorian' || cal === 'gregorian_swatchbeats') {
        try {
          var df = new Date(2020, month - 1, 1);
          return new Intl.DateTimeFormat(lang, { month: fmt || 'long' }).format(df);
        } catch (_) {}
      }
      return 'Month ' + month;
    }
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
    if (cal === 'gregorian' || cal === 'gregorian_swatchbeats' || !calEngine) {
      var def0 = calEngine && calEngine.CALENDAR_DEFINITIONS[cal];
      if (def0 && def0.weekday_names) {
        var lnames = def0.weekday_names[lang] || def0.weekday_names.en || def0.weekday_names[Object.keys(def0.weekday_names)[0]];
        if (lnames) {
          var arr = (typeof lnames === 'object' && !Array.isArray(lnames)) ? (lnames[fmt] || lnames.short || lnames.full) : lnames;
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
          var arr2 = names[fmt] || names.short || names.full;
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

  function calToGregorian(cal, year, month, day) {
    if (!calEngine || cal === 'gregorian') return { year: year, month: month, day: day };
    var jdn = calEngine.calendarToJDN(cal, { year: year, month: month, day: day });
    return calEngine.jdnToGregorian(jdn);
  }

  function gregorianToCal(cal, gYear, gMonth, gDay) {
    if (!calEngine || cal === 'gregorian') return { year: gYear, month: gMonth, day: gDay };
    var jdn = calEngine.gregorianToJDN(gYear, gMonth, gDay);
    var result = calEngine.jdnToCalendar(cal, jdn);
    if (cal === 'japanese') {
      result.eraYear = result.year;
      result.year = gYear;
    }
    return result;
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
    if (!calEngine) {
      if (cal === 'gregorian' || cal === 'gregorian_swatchbeats') {
        return gregorianAddDaysFallback(year, month, day, numDays);
      }
      return { year: year, month: month, day: day };
    }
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
    var now = new Date();
    var ty = now.getFullYear(), tm = now.getMonth() + 1, td = now.getDate();
    if (cal === 'gregorian') return y === ty && m === tm && d === td;
    var todayCal = gregorianToCal(cal, ty, tm, td);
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

  function getActiveCalendars() {
    if (!calEngine) return [{ key: 'gregorian', title: 'Gregorian' }];
    var defs = calEngine.CALENDAR_DEFINITIONS;
    var result = [];
    var keys = Object.keys(defs);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var d = defs[k];
      if (d.active !== false) {
        result.push({ key: k, title: d.title || {} });
      }
    }
    return result;
  }

  function buildDateIndex(dateSets, cal) {
    var idx = {};
    if (!dateSets) return idx;
    dateSets.forEach(function (ds, si) {
      if (ds.hidden || ds.visible === false || !ds.dates) return;
      ds.dates.forEach(function (entry) {
        var dateStr = typeof entry.date === 'string' ? entry.date.slice(0, 10) : '';
        if (!dateStr) return;
        var parts = dateStr.split('-');
        if (parts.length < 3) return;
        var gY = parseInt(parts[0], 10);
        var gM = parseInt(parts[1], 10);
        var gD = parseInt(parts[2], 10);
        var calDate = gregorianToCal(cal, gY, gM, gD);
        var key = toKey(calDate.year, calDate.month, calDate.day);
        if (!idx[key]) idx[key] = [];
        idx[key].push({
          setIndex: si,
          name: ds.name,
          color: ds.color,
          rowId: entry.rowId,
          colIdx: entry.colIdx !== undefined ? entry.colIdx : ds.colIdx,
          colName: entry.colName || ds.colName || null,
          fieldLabel: entry.fieldLabel || ds.name || '',
          role: entry.role !== undefined ? entry.role : (ds.role || null),
          time: entry.time || null,
          date: dateStr
        });
      });
    });
    return idx;
  }

  function renderDots(entries, tFn) {
    var wrap = el('div', 'rel-agenda-dots');
    var max = Math.min(entries.length, 9);
    for (var i = 0; i < max; i++) {
      var dot = el('span', 'rel-agenda-dot', { 'aria-hidden': 'true' });
      dot.style.backgroundColor = entries[i].color || '#888';
      wrap.appendChild(dot);
    }
    var countBadge = el('span', 'rel-agenda-count', { 'data-testid': 'agenda-day-count' });
    countBadge.textContent = String(entries.length);
    wrap.appendChild(countBadge);
    var names = [];
    entries.forEach(function (e) {
      var lbl = e.fieldLabel || e.name;
      if (lbl && names.indexOf(lbl) === -1) names.push(lbl);
    });
    var countDesc = entries.length === 1
      ? (tFn ? tFn('relation.agenda.events_count_one', { count: 1 }) : '1 event')
      : (tFn ? tFn('relation.agenda.events_count_many', { count: entries.length }) : entries.length + ' events');
    wrap.title = countDesc + (names.length ? ': ' + names.join(', ') : '');
    return wrap;
  }

  function calToJdnSafe(cal, year, month, day) {
    if (!calEngine) return null;
    try {
      if (cal === 'japanese') {
        return calEngine.gregorianToJDN(year, month, day);
      }
      var jdn = calEngine.calendarToJDN(cal, { year: year, month: month, day: day });
      return Number.isFinite(jdn) ? jdn : null;
    } catch (_) {
      return null;
    }
  }

  function createAgendaView(container, options) {
    options = options || {};
    if (options.calendarEngine) {
      calEngine = options.calendarEngine;
      engineReady = true;
    }
    var todayCal = { year: TODAY_YEAR, month: TODAY_MONTH, day: TODAY_DAY };
    var initialCal = options.calendarType || localStorage.getItem('agenda_calendar_type') || 'gregorian';

    var state = {
      calendarType: initialCal,
      viewMode: options.viewMode || 'month',
      year: options.year || todayCal.year,
      month: options.month != null ? options.month + 1 : todayCal.month,
      day: options.day || todayCal.day,
      jdn: null,
      dateSets: options.dateSets || [],
      locale: options.locale || 'en'
    };
    var onDayClick = options.onDayClick || null;
    var onNavigate = options.onNavigate || null;
    var t = options.t || function (key) { return key; };
    var tf = options.tf || function (key, params) {
      var s = t(key);
      if (params) {
        Object.keys(params).forEach(function (pk) {
          s = s.replace(new RegExp('\\{' + pk + '\\}', 'g'), String(params[pk]));
        });
      }
      return s;
    };
    var initialized = false;
    var selectedGregorianKey = null;

    function syncStateJdn() {
      var jdn = calToJdnSafe(state.calendarType, state.year, state.month, state.day);
      if (jdn !== null) state.jdn = jdn;
    }

    function initCalState() {
      if (engineReady) {
        if (!initialized) {
          if (state.calendarType !== 'gregorian') {
            var baseGYear = options.year || TODAY_YEAR;
            var baseGMonth = options.month != null ? options.month + 1 : TODAY_MONTH;
            var baseGDay = options.day || TODAY_DAY;
            var baseJdn = calEngine.gregorianToJDN(baseGYear, baseGMonth, baseGDay);
            state.jdn = baseJdn;
            var tc = jdnToCalSafe(state.calendarType, baseJdn);
            state.year = tc.year;
            state.month = tc.month;
            state.day = tc.day;
          } else {
            syncStateJdn();
          }
        } else if (state.jdn === null) {
          syncStateJdn();
        }
      }
      initialized = true;
    }

    function notify() {
      if (onNavigate) onNavigate(state.year, state.month - 1, state.day, state.viewMode);
    }

    function setView(mode) { state.viewMode = mode; notify(); render(); }

    function goToday() {
      var now = new Date();
      var tc = gregorianToCal(state.calendarType, now.getFullYear(), now.getMonth() + 1, now.getDate());
      state.year = tc.year;
      state.month = tc.month;
      state.day = tc.day;
      syncStateJdn();
      // Explicitly preserves state.viewMode (scale)
      notify(); render();
    }

    function goPrev() {
      var cal = state.calendarType;
      switch (state.viewMode) {
        case 'year_grid': case 'year_rows':
          state.year--;
          var prevMaxM = getCalMonthsInYear(cal, state.year);
          if (state.month > prevMaxM) state.month = prevMaxM;
          var prevMaxYD = getCalDaysInMonth(cal, state.year, state.month);
          if (state.day > prevMaxYD) state.day = Math.max(1, prevMaxYD);
          break;
        case 'month':
          state.month--;
          if (state.month < 1) {
            state.year--;
            state.month = getCalMonthsInYear(cal, state.year);
          }
          while (getCalDaysInMonth(cal, state.year, state.month) === 0 && state.month > 0) state.month--;
          if (state.month < 1) { state.year--; state.month = getCalMonthsInYear(cal, state.year); }
          var maxPrevD = getCalDaysInMonth(cal, state.year, state.month);
          if (state.day > maxPrevD) state.day = Math.max(1, maxPrevD);
          break;
        case 'week':
          var r = calAddDays(cal, state.year, state.month, state.day, -7);
          state.year = r.year; state.month = r.month; state.day = r.day;
          break;
        case 'day':
          var r2 = calAddDays(cal, state.year, state.month, state.day, -1);
          state.year = r2.year; state.month = r2.month; state.day = r2.day;
          break;
      }
      syncStateJdn();
      notify(); render();
    }

    function goNext() {
      var cal = state.calendarType;
      switch (state.viewMode) {
        case 'year_grid': case 'year_rows':
          state.year++;
          var nextMaxM = getCalMonthsInYear(cal, state.year);
          if (state.month > nextMaxM) state.month = nextMaxM;
          var nextMaxYD = getCalDaysInMonth(cal, state.year, state.month);
          if (state.day > nextMaxYD) state.day = Math.max(1, nextMaxYD);
          break;
        case 'month':
          state.month++;
          var maxM = getCalMonthsInYear(cal, state.year);
          if (state.month > maxM) { state.month = 1; state.year++; }
          while (getCalDaysInMonth(cal, state.year, state.month) === 0 && state.month < getCalMonthsInYear(cal, state.year)) state.month++;
          var maxNextD = getCalDaysInMonth(cal, state.year, state.month);
          if (state.day > maxNextD) state.day = Math.max(1, maxNextD);
          break;
        case 'week':
          var r = calAddDays(cal, state.year, state.month, state.day, 7);
          state.year = r.year; state.month = r.month; state.day = r.day;
          break;
        case 'day':
          var r2 = calAddDays(cal, state.year, state.month, state.day, 1);
          state.year = r2.year; state.month = r2.month; state.day = r2.day;
          break;
      }
      syncStateJdn();
      notify(); render();
    }

    function makeRelEditableYear(container, cal, lang) {
      var span = el('span', 'rel-agenda-editable', { 'data-testid': 'rel-agenda-edit-year' });
      span.textContent = (cal === 'japanese') ? getJapaneseEraLabel(state.year, state.month, state.day) : state.year;
      span.onclick = function () {
        var input = el('input', 'rel-agenda-editable-input rel-agenda-editable-input-year', { type: 'number', min: '1', max: '9999' });
        input.value = state.year;
        var committed = false;
        var commit = function () {
          if (committed) return;
          committed = true;
          var v = parseInt(input.value);
          if (!isNaN(v) && v >= 1 && v <= 9999) {
            state.year = v;
            var numMonths = getCalMonthsInYear(cal, state.year);
            if (state.month > numMonths) state.month = numMonths;
            var dim = getCalDaysInMonth(cal, state.year, state.month);
            if (state.day > dim) state.day = Math.max(1, dim);
            syncStateJdn();
          }
          notify(); render();
        };
        input.onblur = commit;
        input.onkeydown = function (e) { if (e.key === 'Enter') input.blur(); };
        span.replaceWith(input);
        input.focus();
        input.select();
      };
      container.appendChild(span);
    }

    function makeRelEditableMonth(container, cal, lang) {
      var numMonths = getCalMonthsInYear(cal, state.year);
      var span = el('span', 'rel-agenda-editable', { 'data-testid': 'rel-agenda-edit-month' });
      span.textContent = getCalMonthName(cal, state.month, lang);
      span.onclick = function () {
        var select = el('select', 'rel-agenda-editable-input rel-agenda-editable-input-month');
        for (var i = 1; i <= numMonths; i++) {
          var opt = el('option', '', { value: String(i) });
          opt.textContent = getCalMonthName(cal, i, lang);
          if (i === state.month) opt.selected = true;
          select.appendChild(opt);
        }
        var committed = false;
        var commit = function () {
          if (committed) return;
          committed = true;
          var v = parseInt(select.value);
          state.month = v;
          var dim = getCalDaysInMonth(cal, state.year, state.month);
          if (state.day > dim) state.day = dim;
          syncStateJdn();
          notify(); render();
        };
        select.onchange = commit;
        select.onblur = function () { if (!committed) render(); };
        span.replaceWith(select);
        select.focus();
      };
      container.appendChild(span);
    }

    function makeRelEditableDay(container, cal, lang) {
      var maxDay = getCalDaysInMonth(cal, state.year, state.month);
      var span = el('span', 'rel-agenda-editable', { 'data-testid': 'rel-agenda-edit-day' });
      span.textContent = state.day;
      span.onclick = function () {
        var input = el('input', 'rel-agenda-editable-input rel-agenda-editable-input-day', { type: 'number', min: '1', max: String(maxDay) });
        input.value = state.day;
        var committed = false;
        var commit = function () {
          if (committed) return;
          committed = true;
          var v = parseInt(input.value);
          if (!isNaN(v) && v >= 1 && v <= maxDay) {
            state.day = v;
            syncStateJdn();
          }
          notify(); render();
        };
        input.onblur = commit;
        input.onkeydown = function (e) { if (e.key === 'Enter') input.blur(); };
        span.replaceWith(input);
        input.focus();
        input.select();
      };
      container.appendChild(span);
    }

    function addRelSeparator(container, text) {
      var sep = el('span', 'rel-agenda-title-sep');
      sep.textContent = text;
      container.appendChild(sep);
    }

    function buildRelTitleEditable(container, cal, lang) {
      var vm = state.viewMode;
      if (vm === 'year_grid' || vm === 'year_rows') {
        makeRelEditableYear(container, cal, lang);
      } else if (vm === 'month') {
        makeRelEditableMonth(container, cal, lang);
        addRelSeparator(container, ' ');
        makeRelEditableYear(container, cal, lang);
      } else if (vm === 'week') {
        var jdn = calEngine ? calEngine.calendarToJDN(cal, { year: state.year, month: state.month, day: state.day }) : 0;
        var dow = calEngine ? calEngine.weekdayFromJDN(jdn) : 0;
        var startJdn = jdn - dow;
        var endJdn = startJdn + 6;
        var startDate = calEngine ? jdnToCalSafe(cal, startJdn) : { year: state.year, month: state.month, day: state.day };
        var endDate = calEngine ? jdnToCalSafe(cal, endJdn) : { year: state.year, month: state.month, day: state.day };
        var fmtD = function(dt) { return dt.day + ' ' + getCalMonthName(cal, dt.month, lang, 'short'); };
        var rangeSpan = el('span', 'rel-agenda-title-range');
        rangeSpan.textContent = fmtD(startDate) + ' – ' + fmtD(endDate) + ' ';
        container.appendChild(rangeSpan);
        makeRelEditableYear(container, cal, lang);
      } else if (vm === 'day') {
        makeRelEditableDay(container, cal, lang);
        addRelSeparator(container, ' ');
        makeRelEditableMonth(container, cal, lang);
        addRelSeparator(container, ' ');
        makeRelEditableYear(container, cal, lang);
      }
    }

    function renderNav(wrap) {
      var nav = el('div', 'rel-agenda-nav');
      var btnPrev = el('button', 'rel-agenda-nav-btn', { 'data-testid': 'agenda-prev' });
      btnPrev.textContent = '\u25C0';
      btnPrev.onclick = goPrev;
      var btnNext = el('button', 'rel-agenda-nav-btn', { 'data-testid': 'agenda-next' });
      btnNext.textContent = '\u25B6';
      btnNext.onclick = goNext;
      var btnToday = el('button', 'rel-agenda-nav-btn', { 'data-testid': 'agenda-today' });
      btnToday.textContent = t('relation.agenda.today') !== 'relation.agenda.today' ? t('relation.agenda.today') : 'Today';
      btnToday.onclick = goToday;

      var title = el('div', 'rel-agenda-title');
      var cal = state.calendarType;
      var lang = state.locale;
      buildRelTitleEditable(title, cal, lang);
      nav.appendChild(btnPrev);
      nav.appendChild(btnToday);
      nav.appendChild(title);
      nav.appendChild(btnNext);

      var calSelect = el('select', 'rel-agenda-cal-select', { 'data-testid': 'agenda-calendar-select' });
      var calendars = getActiveCalendars();
      for (var ci = 0; ci < calendars.length; ci++) {
        var opt = el('option', '', { value: calendars[ci].key });
        var calTitle = calendars[ci].title[lang] || calendars[ci].title.en || calendars[ci].key;
        opt.textContent = calTitle;
        if (calendars[ci].key === state.calendarType) opt.selected = true;
        calSelect.appendChild(opt);
      }
      calSelect.onchange = function () {
        switchCalendar(calSelect.value);
      };
      nav.appendChild(calSelect);

      var modes = el('div', 'rel-agenda-modes');
      ['year_grid','year_rows','month','week','day'].forEach(function (m) {
        var b = el('button', 'rel-agenda-mode-btn' + (m === state.viewMode ? ' active' : ''), { 'data-testid': 'agenda-mode-' + m });
        var label = t('relation.agenda.mode.' + m);
        b.textContent = label !== 'relation.agenda.mode.' + m ? label : m.replace('_', ' ');
        b.onclick = function () { setView(m); };
        modes.appendChild(b);
      });
      nav.appendChild(modes);
      wrap.appendChild(nav);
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
      notify(); render();
    }

    function formatDayAriaLabel(cal, y, m, d, entries) {
      var dateText = d + ' ' + getCalMonthName(cal, m, state.locale) + ' ' + y;
      if (!entries || !entries.length) {
        return dateText;
      }
      var countText = entries.length === 1
        ? tf('relation.agenda.events_count_one', { count: 1 })
        : tf('relation.agenda.events_count_many', { count: entries.length });
      var names = [];
      entries.forEach(function (e) {
        var lbl = e.fieldLabel || e.name;
        if (lbl && names.indexOf(lbl) === -1) names.push(lbl);
      });
      return dateText + ' — ' + countText + (names.length ? ': ' + names.join(', ') : '');
    }

    function dayCell(y, m, d, idx, extraCls) {
      var cal = state.calendarType;
      var cell = el('div', 'rel-agenda-cell' + (extraCls ? ' ' + extraCls : ''), {
        role: 'button',
        tabindex: '0'
      });
      var jdn = calEngine ? calEngine.calendarToJDN(cal, { year: y, month: m, day: d }) : 0;
      var dow = calEngine ? calEngine.weekdayFromJDN(jdn) : new Date(y, m - 1, d).getDay();
      var calDef = calEngine ? calEngine.CALENDAR_DEFINITIONS[cal] : null;
      if (calDef && calDef.rest_decade_day) {
        if (m === 13) {
          cell.classList.add('rel-agenda-holiday');
        } else {
          var dayInDecade = ((d - 1) % 10) + 1;
          if (dayInDecade === calDef.rest_decade_day) cell.classList.add('rel-agenda-rest-primary');
        }
      } else if (calDef && calDef.rest_days) {
        if (calDef.rest_days[0] !== undefined && dow === calDef.rest_days[0]) cell.classList.add('rel-agenda-rest-primary');
        if (calDef.rest_days[1] !== undefined && dow === calDef.rest_days[1]) cell.classList.add('rel-agenda-rest-secondary');
      } else {
        if (dow === 0) cell.classList.add('rel-agenda-rest-primary');
        if (dow === 6) cell.classList.add('rel-agenda-rest-secondary');
      }
      if (isTodayInCal(cal, y, m, d)) cell.classList.add('rel-agenda-today');
      var gDateForKey = calToGregorian(cal, y, m, d);
      var gKeyForCell = toKey(gDateForKey.year, gDateForKey.month, gDateForKey.day);
      if (selectedGregorianKey && selectedGregorianKey === gKeyForCell) {
        cell.classList.add('rel-agenda-selected');
      }
      var num = el('span', 'rel-agenda-day-num');
      num.textContent = d;
      cell.appendChild(num);
      var key = toKey(y, m, d);
      var entries = idx[key];
      if (entries && entries.length) cell.appendChild(renderDots(entries, tf));
      cell.setAttribute('aria-label', formatDayAriaLabel(cal, y, m, d, entries));
      cell.setAttribute('data-testid', 'agenda-cell-' + y + '-' + m + '-' + d);
      cell.setAttribute('data-gregorian-key', gKeyForCell);
      var activate = function () {
        state.day = d; state.month = m; state.year = y;
        syncStateJdn();
        selectedGregorianKey = gKeyForCell;
        container.querySelectorAll('.rel-agenda-cell.rel-agenda-selected').forEach(function (c) {
          c.classList.remove('rel-agenda-selected');
        });
        cell.classList.add('rel-agenda-selected');
        notify();
        if (onDayClick) {
          onDayClick(gKeyForCell, entries || [], cell);
        }
      };
      cell.onclick = activate;
      cell.onkeydown = function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          activate();
        }
      };
      return cell;
    }

    function weekdayHeaders(wrap, locale) {
      var row = el('div', 'rel-agenda-weekdays');
      for (var i = 0; i < 7; i++) {
        var h = el('span', 'rel-agenda-wday');
        h.textContent = getCalWeekdayName(state.calendarType, i, locale, 'narrow');
        row.appendChild(h);
      }
      wrap.appendChild(row);
    }

    function renderMiniMonth(y, m, idx, parent) {
      var cal = state.calendarType;
      var dim = getCalDaysInMonth(cal, y, m);
      if (dim === 0) return;
      var box = el('div', 'rel-agenda-mini-month');
      var hdr = el('div', 'rel-agenda-mini-title');
      hdr.textContent = getCalMonthName(cal, m, state.locale, 'short');
      hdr.onclick = function () {
        state.month = m; state.year = y;
        var maxD = getCalDaysInMonth(cal, state.year, state.month);
        if (state.day > maxD) state.day = Math.max(1, maxD);
        syncStateJdn();
        setView('month');
      };
      box.appendChild(hdr);
      var grid = el('div', 'rel-agenda-mini-grid');
      for (var w = 0; w < 7; w++) {
        var wh = el('span', 'rel-agenda-mini-wday');
        wh.textContent = getCalWeekdayName(cal, w, state.locale, 'narrow');
        grid.appendChild(wh);
      }
      var fdow = getCalFirstDow(cal, y, m);
      for (var i = 0; i < fdow; i++) grid.appendChild(el('div', 'rel-agenda-cell rel-agenda-empty'));
      for (var d = 1; d <= dim; d++) grid.appendChild(dayCell(y, m, d, idx, 'rel-agenda-mini-cell'));
      var totalCells = fdow + dim;
      var trailing = (7 - totalCells % 7) % 7;
      for (var t = 0; t < trailing; t++) grid.appendChild(el('div', 'rel-agenda-cell rel-agenda-empty'));
      box.appendChild(grid);
      parent.appendChild(box);
    }

    function renderYearGrid(wrap) {
      var cal = state.calendarType;
      var idx = buildDateIndex(state.dateSets, cal);
      var grid = el('div', 'rel-agenda-year-grid');
      var numMonths = getCalMonthsInYear(cal, state.year);
      for (var m = 1; m <= numMonths; m++) renderMiniMonth(state.year, m, idx, grid);
      wrap.appendChild(grid);
    }

    function renderYearRows(wrap) {
      var cal = state.calendarType;
      var idx = buildDateIndex(state.dateSets, cal);
      var maxSlots = 37;
      var rows = el('div', 'rel-agenda-year-rows');
      var headerRow = el('div', 'rel-agenda-year-rows-header');
      headerRow.appendChild(el('span', 'rel-agenda-year-rows-header-spacer'));
      for (var i = 0; i < maxSlots; i++) {
        var wh = el('span', 'rel-agenda-year-rows-header-cell');
        var wname = getCalWeekdayName(cal, i % 7, state.locale, 'narrow') || '';
        var wchar = wname ? wname.charAt(0) : '';
        try { wchar = wchar.toLocaleUpperCase(state.locale); } catch (_) { wchar = wchar.toUpperCase(); }
        wh.textContent = wchar;
        headerRow.appendChild(wh);
      }
      rows.appendChild(headerRow);
      var numMonths = getCalMonthsInYear(cal, state.year);
      for (var m = 1; m <= numMonths; m++) {
        var dim = getCalDaysInMonth(cal, state.year, m);
        if (dim === 0) continue;
        var row = el('div', 'rel-agenda-row');
        var label = el('span', 'rel-agenda-row-label');
        label.textContent = getCalMonthName(cal, m, state.locale, 'short');
        label.onclick = (function (mm) {
          return function () {
            state.month = mm;
            var maxD = getCalDaysInMonth(cal, state.year, state.month);
            if (state.day > maxD) state.day = Math.max(1, maxD);
            syncStateJdn();
            setView('month');
          };
        })(m);
        row.appendChild(label);
        var fdow_m = getCalFirstDow(cal, state.year, m);
        for (var e = 0; e < fdow_m; e++) row.appendChild(el('div', 'rel-agenda-cell rel-agenda-empty rel-agenda-row-cell'));
        for (var d = 1; d <= dim; d++) row.appendChild(dayCell(state.year, m, d, idx, 'rel-agenda-row-cell'));
        var trailing = maxSlots - fdow_m - dim;
        for (var tr = 0; tr < trailing; tr++) row.appendChild(el('div', 'rel-agenda-cell rel-agenda-empty rel-agenda-row-cell'));
        rows.appendChild(row);
      }
      wrap.appendChild(rows);
    }

    function renderMonth(wrap) {
      var cal = state.calendarType;
      var idx = buildDateIndex(state.dateSets, cal);
      weekdayHeaders(wrap, state.locale);
      var grid = el('div', 'rel-agenda-grid');
      var fdow = getCalFirstDow(cal, state.year, state.month);
      var dim = getCalDaysInMonth(cal, state.year, state.month);
      for (var i = 0; i < fdow; i++) grid.appendChild(el('div', 'rel-agenda-cell rel-agenda-empty'));
      for (var d = 1; d <= dim; d++) grid.appendChild(dayCell(state.year, state.month, d, idx, ''));
      var totalCells = fdow + dim;
      var trailing = (7 - totalCells % 7) % 7;
      for (var t = 0; t < trailing; t++) grid.appendChild(el('div', 'rel-agenda-cell rel-agenda-empty'));
      wrap.appendChild(grid);
    }

    function hourLabels() {
      var arr = [];
      if (state.calendarType === 'gregorian_swatchbeats') {
        for (var h = 0; h < 24; h++) {
          var beat = Math.round(h * 1000 / 24);
          var beatStr = '@' + String(beat).padStart(3, '0');
          var localTime = '';
          if (calEngine) {
            var utc = calEngine.swatchBeatsToTime(beat);
            var userOffset = window.currentUserUTC || 0;
            var local = calEngine.applyTimezoneOffset(utc.hours, utc.minutes, 0, userOffset);
            localTime = pad(local.hours) + ':' + pad(local.minutes);
          }
          arr.push({ beat: beatStr, local: localTime });
        }
        return arr;
      }
      for (var h = 0; h < 24; h++) arr.push({ beat: pad(h) + ':00', local: '' });
      return arr;
    }

    function getWeekDays(cal) {
      var days = [];
      if (calEngine) {
        var jdn = calEngine.calendarToJDN(cal, { year: state.year, month: state.month, day: state.day });
        var dow = calEngine.weekdayFromJDN(jdn);
        var startJdn = jdn - dow;
        for (var i = 0; i < 7; i++) days.push(jdnToCalSafe(cal, startJdn + i));
      } else {
        var dowFb = new Date(state.year, state.month - 1, state.day).getDay();
        for (var j = 0; j < 7; j++) {
          days.push(gregorianAddDaysFallback(state.year, state.month, state.day, j - dowFb));
        }
      }
      return days;
    }

    function renderWeek(wrap) {
      var cal = state.calendarType;
      var idx = buildDateIndex(state.dateSets, cal);
      var headerRow = el('div', 'rel-agenda-week-header');
      headerRow.appendChild(el('div', 'rel-agenda-hour-spacer'));
      var days = getWeekDays(cal);
      for (var i = 0; i < 7; i++) {
        (function (dd, dayIdx) {
          var th = el('div', 'rel-agenda-week-day-header', { role: 'button', tabindex: '0' });
          var wdName = el('div', 'rel-agenda-week-header-wday');
          wdName.textContent = getCalWeekdayName(cal, dayIdx, state.locale, 'short');
          var wdNum = el('div', 'rel-agenda-week-header-daynum');
          wdNum.textContent = dd.day + '/' + dd.month;
          th.appendChild(wdName);
          th.appendChild(wdNum);
          var key = toKey(dd.year, dd.month, dd.day);
          var dayEntries = idx[key] || [];
          if (dayEntries.length) th.appendChild(renderDots(dayEntries, tf));
          th.setAttribute('aria-label', formatDayAriaLabel(cal, dd.year, dd.month, dd.day, dayEntries));
          if (isTodayInCal(cal, dd.year, dd.month, dd.day)) th.classList.add('rel-agenda-today');
          var openWeekDay = function () {
            if (onDayClick) {
              var gDate = calToGregorian(cal, dd.year, dd.month, dd.day);
              var gKey = toKey(gDate.year, gDate.month, gDate.day);
              selectedGregorianKey = gKey;
              onDayClick(gKey, dayEntries, th);
            }
          };
          th.onclick = openWeekDay;
          th.onkeydown = function (ev) {
            if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openWeekDay(); }
          };
          headerRow.appendChild(th);
        })(days[i], i);
      }
      wrap.appendChild(headerRow);
      var body = el('div', 'rel-agenda-week-body');
      var hours = hourLabels();
      hours.forEach(function (lbl) {
        var row = el('div', 'rel-agenda-week-row');
        var hlbl = el('div', 'rel-agenda-hour-label');
        var beatSpan = el('span', 'rel-agenda-hour-beat');
        beatSpan.textContent = lbl.beat;
        hlbl.appendChild(beatSpan);
        if (lbl.local) {
          var localSpan = el('span', 'rel-agenda-hour-local');
          localSpan.textContent = lbl.local;
          hlbl.appendChild(localSpan);
        }
        row.appendChild(hlbl);
        days.forEach(function (dd) {
          var cell = el('div', 'rel-agenda-week-cell');
          var key = toKey(dd.year, dd.month, dd.day);
          if (idx[key]) {
            var dot = el('span', 'rel-agenda-dot', { 'aria-hidden': 'true' });
            dot.style.backgroundColor = idx[key][0].color || '#888';
            cell.appendChild(dot);
          }
          row.appendChild(cell);
        });
        body.appendChild(row);
      });
      wrap.appendChild(body);
    }

    function renderDay(wrap) {
      var cal = state.calendarType;
      var idx = buildDateIndex(state.dateSets, cal);
      var hdr = el('div', 'rel-agenda-day-header', { role: 'button', tabindex: '0' });
      var jdn = calEngine ? calEngine.calendarToJDN(cal, { year: state.year, month: state.month, day: state.day }) : 0;
      var dow = calEngine ? calEngine.weekdayFromJDN(jdn) : new Date(state.year, state.month - 1, state.day).getDay();
      hdr.textContent = getCalWeekdayName(cal, dow, state.locale, 'short') + ' ' +
        state.day + ' ' + getCalMonthName(cal, state.month, state.locale) + ' ' + state.year;
      if (isTodayInCal(cal, state.year, state.month, state.day)) hdr.classList.add('rel-agenda-today');
      var key = toKey(state.year, state.month, state.day);
      var entries = idx[key] || [];
      hdr.setAttribute('aria-label', formatDayAriaLabel(cal, state.year, state.month, state.day, entries));
      var openCurrentDay = function () {
        if (onDayClick) {
          var gDate = calToGregorian(cal, state.year, state.month, state.day);
          var gKey = toKey(gDate.year, gDate.month, gDate.day);
          selectedGregorianKey = gKey;
          onDayClick(gKey, entries, hdr);
        }
      };
      hdr.onclick = openCurrentDay;
      hdr.onkeydown = function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openCurrentDay(); }
      };
      wrap.appendChild(hdr);
      if (entries.length) wrap.appendChild(renderDots(entries, tf));
      var body = el('div', 'rel-agenda-day-body');
      var hours = hourLabels();
      hours.forEach(function (lbl) {
        var row = el('div', 'rel-agenda-day-row');
        var hlbl = el('div', 'rel-agenda-hour-label');
        var beatSpan = el('span', 'rel-agenda-hour-beat');
        beatSpan.textContent = lbl.beat;
        hlbl.appendChild(beatSpan);
        if (lbl.local) {
          var localSpan = el('span', 'rel-agenda-hour-local');
          localSpan.textContent = lbl.local;
          hlbl.appendChild(localSpan);
        }
        row.appendChild(hlbl);
        var cell = el('div', 'rel-agenda-day-cell');
        row.appendChild(cell);
        body.appendChild(row);
      });
      wrap.appendChild(body);
    }

    function getPeriodSummary() {
      var cal = state.calendarType;
      var idx = buildDateIndex(state.dateSets, cal);
      var visibleEventsInPeriod = 0;
      if (state.viewMode === 'year_grid' || state.viewMode === 'year_rows') {
        var prefixY = state.year + '-';
        Object.keys(idx).forEach(function (k) {
          if (k.indexOf(prefixY) === 0) visibleEventsInPeriod += idx[k].length;
        });
      } else if (state.viewMode === 'month') {
        var prefixM = state.year + '-' + pad(state.month) + '-';
        Object.keys(idx).forEach(function (k) {
          if (k.indexOf(prefixM) === 0) visibleEventsInPeriod += idx[k].length;
        });
      } else if (state.viewMode === 'week') {
        var wDays = getWeekDays(cal);
        wDays.forEach(function (dd) {
          var k = toKey(dd.year, dd.month, dd.day);
          if (idx[k]) visibleEventsInPeriod += idx[k].length;
        });
      } else if (state.viewMode === 'day') {
        var dk = toKey(state.year, state.month, state.day);
        if (idx[dk]) visibleEventsInPeriod += idx[dk].length;
      }

      var totalEvents = 0;
      var totalVisibleEvents = 0;
      var visibleGregorianDates = [];
      (state.dateSets || []).forEach(function (ds) {
        var count = (ds.dates && ds.dates.length) || 0;
        totalEvents += count;
        if (!ds.hidden && ds.visible !== false && ds.dates) {
          totalVisibleEvents += count;
          ds.dates.forEach(function (e) {
            if (typeof e.date === 'string' && e.date.length >= 10) {
              visibleGregorianDates.push(e.date.slice(0, 10));
            }
          });
        }
      });
      visibleGregorianDates.sort();
      var nearestEventDate = visibleGregorianDates.length ? visibleGregorianDates[0] : null;
      return {
        viewMode: state.viewMode,
        year: state.year,
        month: state.month - 1,
        day: state.day,
        visibleEventsInPeriod: visibleEventsInPeriod,
        totalVisibleEvents: totalVisibleEvents,
        totalEvents: totalEvents,
        nearestEventDate: nearestEventDate
      };
    }

    function getEntriesForGregorianKey(gKey) {
      if (!gKey || typeof gKey !== 'string') return [];
      var parts = gKey.slice(0, 10).split('-');
      if (parts.length < 3) return [];
      var cal = state.calendarType;
      var idx = buildDateIndex(state.dateSets, cal);
      var calDate = gregorianToCal(cal, parseInt(parts[0], 10), parseInt(parts[1], 10), parseInt(parts[2], 10));
      var key = toKey(calDate.year, calDate.month, calDate.day);
      return idx[key] || [];
    }

    function render() {
      container.innerHTML = '';
      var wrap = el('div', 'rel-agenda-container');
      renderNav(wrap);
      switch (state.viewMode) {
        case 'year_grid': renderYearGrid(wrap); break;
        case 'year_rows': renderYearRows(wrap); break;
        case 'month': renderMonth(wrap); break;
        case 'week': renderWeek(wrap); break;
        case 'day': renderDay(wrap); break;
      }
      container.appendChild(wrap);
    }

    render();
    ensureEngine().then(function () {
      initCalState();
      render();
    });

    var langHandler = function () { render(); };
    window.addEventListener('languageChanged', langHandler);

    return {
      render: render,
      destroy: function () { window.removeEventListener('languageChanged', langHandler); },
      setDateSets: function (ds) { state.dateSets = ds; render(); },
      setViewMode: function (m) { setView(m); },
      setDate: function (y, m, d) {
        state.year = y; state.month = m + 1; state.day = d;
        syncStateJdn();
        notify(); render();
      },
      clearSelectedDay: function () {
        selectedGregorianKey = null;
        container.querySelectorAll('.rel-agenda-cell.rel-agenda-selected').forEach(function (c) {
          c.classList.remove('rel-agenda-selected');
        });
      },
      getPeriodSummary: getPeriodSummary,
      getEntriesForGregorianKey: getEntriesForGregorianKey,
      setCalendar: function (cal) { switchCalendar(cal); },
      getState: function () {
        return {
          year: state.year, month: state.month - 1, day: state.day,
          jdn: state.jdn,
          viewMode: state.viewMode, calendarType: state.calendarType
        };
      }
    };
  }

  function renderLegend(container, dateSets, onToggle) {
    container.innerHTML = '';
    var wrap = el('div', 'rel-agenda-legend');
    if (!dateSets || !dateSets.length) return;
    dateSets.forEach(function (ds, i) {
      var item = el('label', 'rel-agenda-legend-item');
      var cb = el('input', '', { type: 'checkbox', 'data-testid': 'legend-toggle-' + i });
      cb.checked = ds.visible !== false && !ds.hidden;
      cb.onchange = function () {
        if (onToggle) onToggle(i, cb.checked);
      };
      var swatch = el('span', 'rel-agenda-legend-swatch');
      swatch.style.backgroundColor = ds.color || '#888';
      var lbl = el('span', 'rel-agenda-legend-label');
      lbl.textContent = ds.name || '';
      item.appendChild(cb);
      item.appendChild(swatch);
      item.appendChild(lbl);
      wrap.appendChild(item);
    });
    container.appendChild(wrap);
  }

  window.createAgendaView = createAgendaView;
  window.renderAgendaLegend = renderLegend;
})();
