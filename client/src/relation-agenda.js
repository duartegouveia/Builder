(function () {
  'use strict';

  var TODAY = new Date();
  TODAY.setHours(0, 0, 0, 0);

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function toKey(y, m, d) { return y + '-' + pad(m + 1) + '-' + pad(d); }
  function el(tag, cls, attrs) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }

  function dayOfWeek(y, m, d, locale) {
    try { return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(y, m, d)); }
    catch (_) { return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(y, m, d).getDay()]; }
  }

  function monthName(m, locale, fmt) {
    try { return new Intl.DateTimeFormat(locale, { month: fmt || 'long' }).format(new Date(2020, m, 1)); }
    catch (_) { return ['January','February','March','April','May','June','July','August','September','October','November','December'][m]; }
  }

  function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
  function firstDow(y, m) { return new Date(y, m, 1).getDay(); }

  function buildDateIndex(dateSets) {
    var idx = {};
    if (!dateSets) return idx;
    dateSets.forEach(function (ds, si) {
      if (ds.hidden || ds.visible === false || !ds.dates) return;
      ds.dates.forEach(function (entry) {
        var key = typeof entry.date === 'string' ? entry.date.slice(0, 10) : '';
        if (!key) return;
        if (!idx[key]) idx[key] = [];
        idx[key].push({ setIndex: si, name: ds.name, color: ds.color, rowId: entry.rowId });
      });
    });
    return idx;
  }

  function renderDots(entries) {
    var wrap = el('div', 'rel-agenda-dots');
    var max = Math.min(entries.length, 9);
    for (var i = 0; i < max; i++) {
      var dot = el('span', 'rel-agenda-dot');
      dot.style.backgroundColor = entries[i].color || '#888';
      wrap.appendChild(dot);
    }
    var names = [];
    entries.forEach(function (e) { if (names.indexOf(e.name) === -1) names.push(e.name); });
    wrap.title = names.join(', ');
    return wrap;
  }

  function isToday(y, m, d) {
    return y === TODAY.getFullYear() && m === TODAY.getMonth() && d === TODAY.getDate();
  }

  function createAgendaView(container, options) {
    options = options || {};
    var state = {
      viewMode: options.viewMode || 'month',
      year: options.year || TODAY.getFullYear(),
      month: options.month != null ? options.month : TODAY.getMonth(),
      day: options.day || TODAY.getDate(),
      dateSets: options.dateSets || [],
      locale: options.locale || 'en'
    };
    var onDayClick = options.onDayClick || null;
    var onNavigate = options.onNavigate || null;
    var t = options.t || function (key) { return key; };

    function notify() {
      if (onNavigate) onNavigate(state.year, state.month, state.day, state.viewMode);
    }

    function setView(mode) { state.viewMode = mode; notify(); render(); }
    function goToday() {
      state.year = TODAY.getFullYear();
      state.month = TODAY.getMonth();
      state.day = TODAY.getDate();
      notify(); render();
    }

    function goPrev() {
      switch (state.viewMode) {
        case 'year_grid': case 'year_rows': state.year--; break;
        case 'month': state.month--; if (state.month < 0) { state.month = 11; state.year--; } break;
        case 'week': var d = new Date(state.year, state.month, state.day - 7); state.year = d.getFullYear(); state.month = d.getMonth(); state.day = d.getDate(); break;
        case 'day': var d2 = new Date(state.year, state.month, state.day - 1); state.year = d2.getFullYear(); state.month = d2.getMonth(); state.day = d2.getDate(); break;
      }
      notify(); render();
    }

    function goNext() {
      switch (state.viewMode) {
        case 'year_grid': case 'year_rows': state.year++; break;
        case 'month': state.month++; if (state.month > 11) { state.month = 0; state.year++; } break;
        case 'week': var d = new Date(state.year, state.month, state.day + 7); state.year = d.getFullYear(); state.month = d.getMonth(); state.day = d.getDate(); break;
        case 'day': var d2 = new Date(state.year, state.month, state.day + 1); state.year = d2.getFullYear(); state.month = d2.getMonth(); state.day = d2.getDate(); break;
      }
      notify(); render();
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

      var title = el('span', 'rel-agenda-title');
      switch (state.viewMode) {
        case 'year_grid': case 'year_rows': title.textContent = state.year; break;
        case 'month': title.textContent = monthName(state.month, state.locale) + ' ' + state.year; break;
        case 'week': case 'day':
          title.textContent = state.day + ' ' + monthName(state.month, state.locale, 'short') + ' ' + state.year;
          break;
      }
      nav.appendChild(btnPrev);
      nav.appendChild(btnToday);
      nav.appendChild(title);
      nav.appendChild(btnNext);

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

    function dayCell(y, m, d, idx, extraCls) {
      var cell = el('div', 'rel-agenda-cell' + (extraCls ? ' ' + extraCls : ''));
      var dow = new Date(y, m, d).getDay();
      if (dow === 0) cell.classList.add('rel-agenda-sunday');
      if (dow === 6) cell.classList.add('rel-agenda-saturday');
      if (isToday(y, m, d)) cell.classList.add('rel-agenda-today');
      var num = el('span', 'rel-agenda-day-num');
      num.textContent = d;
      cell.appendChild(num);
      var key = toKey(y, m, d);
      if (idx[key]) cell.appendChild(renderDots(idx[key]));
      cell.onclick = function () {
        state.day = d; state.month = m; state.year = y;
        if (onDayClick) onDayClick(key, idx[key] || []);
      };
      cell.setAttribute('data-testid', 'agenda-cell-' + key);
      return cell;
    }

    function weekdayHeaders(wrap, locale) {
      var row = el('div', 'rel-agenda-weekdays');
      for (var i = 0; i < 7; i++) {
        var h = el('span', 'rel-agenda-wday');
        h.textContent = dayOfWeek(2024, 0, i, locale);
        row.appendChild(h);
      }
      wrap.appendChild(row);
    }

    function renderMiniMonth(y, m, idx, parent) {
      var box = el('div', 'rel-agenda-mini-month');
      var hdr = el('div', 'rel-agenda-mini-title');
      hdr.textContent = monthName(m, state.locale, 'short');
      hdr.onclick = function () { state.month = m; state.year = y; setView('month'); };
      box.appendChild(hdr);
      weekdayHeaders(box, state.locale);
      var grid = el('div', 'rel-agenda-mini-grid');
      var fdow = firstDow(y, m);
      var dim = daysInMonth(y, m);
      for (var i = 0; i < fdow; i++) grid.appendChild(el('div', 'rel-agenda-cell rel-agenda-empty'));
      for (var d = 1; d <= dim; d++) grid.appendChild(dayCell(y, m, d, idx, 'rel-agenda-mini-cell'));
      box.appendChild(grid);
      parent.appendChild(box);
    }

    function renderYearGrid(wrap) {
      var idx = buildDateIndex(state.dateSets);
      var grid = el('div', 'rel-agenda-year-grid');
      for (var m = 0; m < 12; m++) renderMiniMonth(state.year, m, idx, grid);
      wrap.appendChild(grid);
    }

    function renderYearRows(wrap) {
      var idx = buildDateIndex(state.dateSets);
      var rows = el('div', 'rel-agenda-year-rows');
      for (var m = 0; m < 12; m++) {
        var row = el('div', 'rel-agenda-row');
        var label = el('span', 'rel-agenda-row-label');
        label.textContent = monthName(m, state.locale, 'short');
        label.onclick = (function (mm) { return function () { state.month = mm; state.year = state.year; setView('month'); }; })(m);
        row.appendChild(label);
        var dim = daysInMonth(state.year, m);
        for (var d = 1; d <= dim; d++) row.appendChild(dayCell(state.year, m, d, idx, 'rel-agenda-row-cell'));
        rows.appendChild(row);
      }
      wrap.appendChild(rows);
    }

    function renderMonth(wrap) {
      var idx = buildDateIndex(state.dateSets);
      weekdayHeaders(wrap, state.locale);
      var grid = el('div', 'rel-agenda-grid');
      var fdow = firstDow(state.year, state.month);
      var dim = daysInMonth(state.year, state.month);
      for (var i = 0; i < fdow; i++) grid.appendChild(el('div', 'rel-agenda-cell rel-agenda-empty'));
      for (var d = 1; d <= dim; d++) grid.appendChild(dayCell(state.year, state.month, d, idx, ''));
      wrap.appendChild(grid);
    }

    function hourLabels() {
      var arr = [];
      for (var h = 0; h < 24; h++) arr.push(pad(h) + ':00');
      return arr;
    }

    function renderWeek(wrap) {
      var idx = buildDateIndex(state.dateSets);
      var start = new Date(state.year, state.month, state.day);
      var dow = start.getDay();
      start.setDate(start.getDate() - dow);
      var headerRow = el('div', 'rel-agenda-week-header');
      headerRow.appendChild(el('div', 'rel-agenda-hour-spacer'));
      var days = [];
      for (var i = 0; i < 7; i++) {
        var dd = new Date(start);
        dd.setDate(dd.getDate() + i);
        days.push(dd);
        var th = el('div', 'rel-agenda-week-day-header');
        th.textContent = dayOfWeek(dd.getFullYear(), dd.getMonth(), dd.getDate(), state.locale) + ' ' + dd.getDate();
        if (isToday(dd.getFullYear(), dd.getMonth(), dd.getDate())) th.classList.add('rel-agenda-today');
        headerRow.appendChild(th);
      }
      wrap.appendChild(headerRow);
      var body = el('div', 'rel-agenda-week-body');
      var hours = hourLabels();
      hours.forEach(function (lbl) {
        var row = el('div', 'rel-agenda-week-row');
        var hlbl = el('div', 'rel-agenda-hour-label');
        hlbl.textContent = lbl;
        row.appendChild(hlbl);
        days.forEach(function (dd) {
          var cell = el('div', 'rel-agenda-week-cell');
          var key = toKey(dd.getFullYear(), dd.getMonth(), dd.getDate());
          if (idx[key]) {
            var dot = el('span', 'rel-agenda-dot');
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
      var idx = buildDateIndex(state.dateSets);
      var hdr = el('div', 'rel-agenda-day-header');
      hdr.textContent = dayOfWeek(state.year, state.month, state.day, state.locale) + ' ' +
        state.day + ' ' + monthName(state.month, state.locale) + ' ' + state.year;
      if (isToday(state.year, state.month, state.day)) hdr.classList.add('rel-agenda-today');
      wrap.appendChild(hdr);
      var key = toKey(state.year, state.month, state.day);
      var entries = idx[key] || [];
      if (entries.length) wrap.appendChild(renderDots(entries));
      var body = el('div', 'rel-agenda-day-body');
      var hours = hourLabels();
      hours.forEach(function (lbl) {
        var row = el('div', 'rel-agenda-day-row');
        var hlbl = el('div', 'rel-agenda-hour-label');
        hlbl.textContent = lbl;
        row.appendChild(hlbl);
        var cell = el('div', 'rel-agenda-day-cell');
        row.appendChild(cell);
        body.appendChild(row);
      });
      wrap.appendChild(body);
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

    return {
      render: render,
      setDateSets: function (ds) { state.dateSets = ds; render(); },
      setViewMode: function (m) { setView(m); },
      setDate: function (y, m, d) {
        state.year = y; state.month = m; state.day = d;
        notify(); render();
      },
      getState: function () { return { year: state.year, month: state.month, day: state.day, viewMode: state.viewMode }; }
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
