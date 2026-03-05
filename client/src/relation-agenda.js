/**
 * @file relation-agenda.js
 * @description Agenda/calendar integration for the relation builder. Provides a self-contained
 * calendar widget with five view modes (year grid, year rows, month, week, day) and a legend
 * component for toggling date-set visibility. All rendering is done via imperative DOM
 * manipulation (no framework). The module registers two globals: `createAgendaView` and
 * `renderAgendaLegend`.
 *
 * Patterns:
 * - IIFE to avoid polluting the global scope; exposes API via `window.*`
 * - Internal state object mutated by navigation functions; `render()` rebuilds the entire DOM
 *   on every state change (simple but not incremental — acceptable for calendar-sized DOM trees)
 * - Date indexing: date-sets are pre-indexed into a `{ 'YYYY-MM-DD': [...] }` lookup for O(1)
 *   per-cell access during rendering
 *
 * Potential issues / refactoring notes:
 * - `TODAY` is captured once at module load time. If the app stays open past midnight, "today"
 *   highlighting becomes stale. Consider recomputing on each render.
 * - `var` declarations inside `switch` cases (`goPrev`, `goNext`) share function scope — safe
 *   here because only one case executes, but could be confusing; `let`/`const` would be clearer.
 * - Week view only renders a single dot per hour-row per day (first entry's color). Events are
 *   not placed at their actual hour — the hour grid is purely visual scaffolding.
 * - Day view similarly shows dots at the top but does not slot events into hour rows.
 * - `render()` does `container.innerHTML = ''` on every call — any external event listeners
 *   attached to child elements would be lost. Current usage is safe because all listeners are
 *   re-attached during render.
 * - No debounce on rapid prev/next clicks; each click triggers a full re-render.
 * - `weekdayHeaders` uses Jan 2024 (a Monday-start month) starting from index 0 (Sunday) — this
 *   produces correct short weekday names for Sun–Sat regardless of the hardcoded year, because
 *   `dayOfWeek` uses `Intl.DateTimeFormat` with the actual `Date` object.
 */
(function () {
  'use strict';

  /**
   * @constant {Date} TODAY
   * @description Snapshot of the current date at module load time, with time zeroed out.
   * Used for "today" highlighting. Note: not updated after midnight — see file-level notes.
   */
  var TODAY = new Date();
  TODAY.setHours(0, 0, 0, 0);

  /**
   * Pads a single-digit number with a leading zero.
   * @param {number} n - Integer 0–99.
   * @returns {string} Two-character string (e.g. '03', '12').
   */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  /**
   * Builds an ISO-style date key 'YYYY-MM-DD' from year, zero-based month, and day.
   * @param {number} y - Full year.
   * @param {number} m - Zero-based month (0 = January).
   * @param {number} d - Day of month.
   * @returns {string} Date key, e.g. '2024-01-05'.
   */
  function toKey(y, m, d) { return y + '-' + pad(m + 1) + '-' + pad(d); }

  /**
   * Creates a DOM element with optional class name and attributes.
   * Utility wrapper around `document.createElement` to reduce boilerplate.
   * @param {string} tag - HTML tag name.
   * @param {string} [cls] - CSS class string (space-separated for multiple classes).
   * @param {Object<string,string>} [attrs] - Key-value pairs to set as HTML attributes.
   * @returns {HTMLElement} The created element.
   */
  function el(tag, cls, attrs) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }

  /**
   * Returns the localized short weekday name for a given date.
   * Uses `Intl.DateTimeFormat` when available; falls back to a hardcoded English array.
   * @param {number} y - Full year.
   * @param {number} m - Zero-based month.
   * @param {number} d - Day of month.
   * @param {string} locale - BCP 47 locale string (e.g. 'pt', 'en-US').
   * @returns {string} Short weekday name (e.g. 'Mon', 'Seg').
   */
  function dayOfWeek(y, m, d, locale) {
    try { return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(y, m, d)); }
    catch (_) { return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(y, m, d).getDay()]; }
  }

  /**
   * Returns the localized month name for a zero-based month index.
   * Uses `Intl.DateTimeFormat` with the specified format ('long' or 'short');
   * falls back to hardcoded English month names.
   * @param {number} m - Zero-based month (0 = January).
   * @param {string} locale - BCP 47 locale string.
   * @param {string} [fmt='long'] - Month format: 'long' or 'short'.
   * @returns {string} Month name (e.g. 'January', 'Jan', 'Janeiro').
   */
  function monthName(m, locale, fmt) {
    try { return new Intl.DateTimeFormat(locale, { month: fmt || 'long' }).format(new Date(2020, m, 1)); }
    catch (_) { return ['January','February','March','April','May','June','July','August','September','October','November','December'][m]; }
  }

  /**
   * Returns the number of days in a given month.
   * Uses the "day 0 of next month" trick to let the Date constructor compute the last day.
   * @param {number} y - Full year.
   * @param {number} m - Zero-based month.
   * @returns {number} Number of days (28–31).
   */
  function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }

  /**
   * Returns the day-of-week (0 = Sunday) for the 1st of a given month.
   * Used to calculate leading empty cells in month grid rendering.
   * @param {number} y - Full year.
   * @param {number} m - Zero-based month.
   * @returns {number} Day of week index (0–6).
   */
  function firstDow(y, m) { return new Date(y, m, 1).getDay(); }

  /**
   * Builds a date-keyed index from an array of date-sets for fast lookup during rendering.
   * Each date-set contains a `dates` array of `{ date, rowId }` entries. Hidden or invisible
   * sets are skipped. The result maps 'YYYY-MM-DD' keys to arrays of entry metadata.
   *
   * @param {Array<{hidden?:boolean, visible?:boolean, dates:Array<{date:string, rowId:*}>, name:string, color:string}>} dateSets
   * @returns {Object<string, Array<{setIndex:number, name:string, color:string, rowId:*}>>}
   *   Lookup object keyed by date string.
   *
   * Note: If `entry.date` is not a string (e.g. a Date object), the slice produces an empty
   * key and the entry is silently dropped. Callers must ensure dates are ISO strings.
   */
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

  /**
   * Renders colored dots representing calendar entries for a single day cell.
   * Displays up to 9 dots (capped to avoid overflow). Sets the wrapper's `title`
   * attribute to a comma-separated list of unique date-set names for tooltip display.
   *
   * @param {Array<{color:string, name:string}>} entries - Entries for the day.
   * @returns {HTMLElement} A `div.rel-agenda-dots` element containing dot spans.
   */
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

  /**
   * Checks whether a given date matches the module-level `TODAY` snapshot.
   * @param {number} y - Full year.
   * @param {number} m - Zero-based month.
   * @param {number} d - Day of month.
   * @returns {boolean} True if the date is today.
   */
  function isToday(y, m, d) {
    return y === TODAY.getFullYear() && m === TODAY.getMonth() && d === TODAY.getDate();
  }

  /**
   * Creates the main agenda/calendar view widget and attaches it to a container element.
   * Returns a public API object for external control (set data, change view, etc.).
   *
   * The widget maintains internal mutable state (viewMode, year, month, day, dateSets, locale)
   * and re-renders the entire DOM tree on every state change via `render()`.
   *
   * @param {HTMLElement} container - The DOM element to render the agenda into.
   * @param {Object} [options] - Configuration options.
   * @param {string} [options.viewMode='month'] - Initial view mode: 'year_grid'|'year_rows'|'month'|'week'|'day'.
   * @param {number} [options.year] - Initial year (defaults to current year).
   * @param {number} [options.month] - Initial zero-based month (defaults to current month).
   * @param {number} [options.day] - Initial day (defaults to current day).
   * @param {Array} [options.dateSets=[]] - Array of date-set objects to display.
   * @param {string} [options.locale='en'] - BCP 47 locale for date formatting.
   * @param {Function} [options.onDayClick] - Callback `(dateKey, entries)` when a day cell is clicked.
   * @param {Function} [options.onNavigate] - Callback `(year, month, day, viewMode)` on navigation.
   * @param {Function} [options.t] - Translation function `(key) => string`; defaults to identity.
   * @returns {{render:Function, setDateSets:Function, setViewMode:Function, setDate:Function, getState:Function}}
   *   Public API for controlling the widget externally.
   */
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

    /**
     * Fires the `onNavigate` callback with the current state, if one was provided.
     * Called after every navigation action (prev, next, today, view change, setDate).
     */
    function notify() {
      if (onNavigate) onNavigate(state.year, state.month, state.day, state.viewMode);
    }

    /**
     * Changes the view mode and triggers re-render.
     * @param {string} mode - One of 'year_grid', 'year_rows', 'month', 'week', 'day'.
     */
    function setView(mode) { state.viewMode = mode; notify(); render(); }

    /**
     * Navigates to today's date and re-renders.
     * Uses the module-level `TODAY` snapshot (see file-level note about staleness).
     */
    function goToday() {
      state.year = TODAY.getFullYear();
      state.month = TODAY.getMonth();
      state.day = TODAY.getDate();
      notify(); render();
    }

    /**
     * Navigates backward by one unit depending on the current view mode:
     * - year_grid/year_rows: previous year
     * - month: previous month (with year rollover)
     * - week: 7 days back
     * - day: 1 day back
     *
     * Note: Uses `var` inside switch cases — variables share function scope but only one
     * case executes, so there is no collision. Using `let` would be cleaner.
     */
    function goPrev() {
      switch (state.viewMode) {
        case 'year_grid': case 'year_rows': state.year--; break;
        case 'month': state.month--; if (state.month < 0) { state.month = 11; state.year--; } break;
        case 'week': var d = new Date(state.year, state.month, state.day - 7); state.year = d.getFullYear(); state.month = d.getMonth(); state.day = d.getDate(); break;
        case 'day': var d2 = new Date(state.year, state.month, state.day - 1); state.year = d2.getFullYear(); state.month = d2.getMonth(); state.day = d2.getDate(); break;
      }
      notify(); render();
    }

    /**
     * Navigates forward by one unit depending on the current view mode:
     * - year_grid/year_rows: next year
     * - month: next month (with year rollover)
     * - week: 7 days forward
     * - day: 1 day forward
     *
     * Note: Same `var`-in-switch pattern as `goPrev`.
     */
    function goNext() {
      switch (state.viewMode) {
        case 'year_grid': case 'year_rows': state.year++; break;
        case 'month': state.month++; if (state.month > 11) { state.month = 0; state.year++; } break;
        case 'week': var d = new Date(state.year, state.month, state.day + 7); state.year = d.getFullYear(); state.month = d.getMonth(); state.day = d.getDate(); break;
        case 'day': var d2 = new Date(state.year, state.month, state.day + 1); state.year = d2.getFullYear(); state.month = d2.getMonth(); state.day = d2.getDate(); break;
      }
      notify(); render();
    }

    /**
     * Renders the navigation bar: prev/next/today buttons, current date title, and
     * view-mode toggle buttons. Appends to the provided wrapper element.
     *
     * Translation keys used:
     * - `relation.agenda.today` — label for the Today button
     * - `relation.agenda.mode.{mode}` — label for each view mode button
     *
     * Falls back to raw key text if translation returns the key unchanged (identity check).
     *
     * @param {HTMLElement} wrap - Parent element to append the nav bar into.
     */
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

    /**
     * Creates a single day cell element for the calendar grid.
     * Applies CSS classes for Sunday, Saturday, and today highlighting.
     * Renders event dots if entries exist for this date in the index.
     * Attaches a click handler that updates state and fires `onDayClick`.
     *
     * @param {number} y - Full year.
     * @param {number} m - Zero-based month.
     * @param {number} d - Day of month.
     * @param {Object} idx - Date index from `buildDateIndex`.
     * @param {string} [extraCls] - Additional CSS class(es) to apply to the cell.
     * @returns {HTMLElement} The day cell `div` element.
     */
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

    /**
     * Renders a row of weekday header labels (Sun–Sat) using the configured locale.
     * Uses Jan 2024 dates starting from index 0 — since `dayOfWeek` constructs a real
     * `Date(2024, 0, i)`, days 0–6 map to Mon 30 Dec 2023 through Sun 5 Jan 2024,
     * but `Intl.DateTimeFormat` returns the correct weekday name regardless.
     *
     * @param {HTMLElement} wrap - Parent element to append the header row into.
     * @param {string} locale - BCP 47 locale string.
     */
    function weekdayHeaders(wrap, locale) {
      var row = el('div', 'rel-agenda-weekdays');
      for (var i = 0; i < 7; i++) {
        var h = el('span', 'rel-agenda-wday');
        h.textContent = dayOfWeek(2024, 0, i, locale);
        row.appendChild(h);
      }
      wrap.appendChild(row);
    }

    /**
     * Renders a compact mini-month calendar (used in year_grid view).
     * Includes a clickable title that navigates to the full month view,
     * weekday headers, and a grid of day cells with leading empty cells
     * for proper weekday alignment.
     *
     * @param {number} y - Full year.
     * @param {number} m - Zero-based month.
     * @param {Object} idx - Date index from `buildDateIndex`.
     * @param {HTMLElement} parent - Parent element to append the mini-month into.
     */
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

    /**
     * Renders the year-grid view: a 4×3 grid of mini-month calendars for the current year.
     * Builds the date index once and passes it to all 12 mini-months.
     * @param {HTMLElement} wrap - Parent element to append the grid into.
     */
    function renderYearGrid(wrap) {
      var idx = buildDateIndex(state.dateSets);
      var grid = el('div', 'rel-agenda-year-grid');
      for (var m = 0; m < 12; m++) renderMiniMonth(state.year, m, idx, grid);
      wrap.appendChild(grid);
    }

    /**
     * Renders the year-rows view: each month as a horizontal row of day cells.
     * Each row has a clickable month label on the left that navigates to month view.
     * Provides a compact linear overview of the entire year.
     *
     * Note: The `state.year = state.year` assignment in the label's onclick IIFE is
     * redundant but harmless.
     *
     * @param {HTMLElement} wrap - Parent element to append the rows into.
     */
    function renderYearRows(wrap) {
      var idx = buildDateIndex(state.dateSets);
      var maxSlots = 37;
      var rows = el('div', 'rel-agenda-year-rows');

      var headerRow = el('div', 'rel-agenda-year-rows-header');
      headerRow.appendChild(el('span', 'rel-agenda-year-rows-header-spacer'));
      for (var i = 0; i < maxSlots; i++) {
        var wh = el('span', 'rel-agenda-year-rows-header-cell');
        wh.textContent = dayOfWeek(2024, 0, i, state.locale);
        headerRow.appendChild(wh);
      }
      rows.appendChild(headerRow);

      for (var m = 0; m < 12; m++) {
        var row = el('div', 'rel-agenda-row');
        var label = el('span', 'rel-agenda-row-label');
        label.textContent = monthName(m, state.locale, 'short');
        label.onclick = (function (mm) { return function () { state.month = mm; state.year = state.year; setView('month'); }; })(m);
        row.appendChild(label);
        var fdow_m = firstDow(state.year, m);
        for (var e = 0; e < fdow_m; e++) row.appendChild(el('div', 'rel-agenda-cell rel-agenda-empty rel-agenda-row-cell'));
        var dim = daysInMonth(state.year, m);
        for (var d = 1; d <= dim; d++) row.appendChild(dayCell(state.year, m, d, idx, 'rel-agenda-row-cell'));
        var trailing = maxSlots - fdow_m - dim;
        for (var tr = 0; tr < trailing; tr++) row.appendChild(el('div', 'rel-agenda-cell rel-agenda-empty rel-agenda-row-cell'));
        rows.appendChild(row);
      }
      wrap.appendChild(rows);
    }

    /**
     * Renders the month view: weekday headers followed by a grid of day cells for the
     * current month. Leading empty cells align the 1st to its correct weekday column.
     * @param {HTMLElement} wrap - Parent element to append the month grid into.
     */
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

    /**
     * Generates an array of 24 hour labels ('00:00' through '23:00').
     * Used by both week and day views as row labels.
     * @returns {string[]} Array of 24 formatted hour strings.
     */
    function hourLabels() {
      var arr = [];
      for (var h = 0; h < 24; h++) arr.push(pad(h) + ':00');
      return arr;
    }

    /**
     * Renders the week view: a 7-column time grid showing the week containing the
     * current day. The week starts on Sunday (day-of-week 0).
     *
     * Structure: header row with day names/numbers, then 24 hour rows × 7 day columns.
     * Each cell shows at most one dot (first entry's color) if events exist on that date.
     *
     * Limitations:
     * - Events are not placed at their actual time — only the date is matched, and a dot
     *   appears in every hour row for that date's first entry.
     * - Actually, the dot only appears once per cell check: `idx[key]` is the same for all
     *   hours, so every hour-row for a day with events gets a dot. This could be noisy for
     *   days with many events.
     *
     * @param {HTMLElement} wrap - Parent element to append the week grid into.
     */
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

    /**
     * Renders the single-day view: a header with the full date string, event dots
     * (if any), and a 24-hour vertical time grid.
     *
     * Limitations:
     * - Events are shown as dots above the hour grid but are not slotted into their
     *   actual time rows. The hour grid is purely visual scaffolding.
     * - Today highlighting is applied to the header if applicable.
     *
     * @param {HTMLElement} wrap - Parent element to append the day view into.
     */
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

    /**
     * Main render function. Clears the container and rebuilds the entire agenda DOM tree
     * from scratch based on the current internal state. Delegates to view-specific render
     * functions based on `state.viewMode`.
     *
     * Pattern: Full re-render on every state change. Simple and correct for the DOM size
     * involved (calendar grids are small), though not optimal for very frequent updates.
     */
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

    var langHandler = function () { render(); };
    window.addEventListener('languageChanged', langHandler);

    return {
      /** Re-renders the agenda with current state. */
      render: render,
      /** Removes the language change listener for cleanup. */
      destroy: function () { window.removeEventListener('languageChanged', langHandler); },
      /**
       * Replaces the date-sets and re-renders.
       * @param {Array} ds - New array of date-set objects.
       */
      setDateSets: function (ds) { state.dateSets = ds; render(); },
      /**
       * Switches view mode and re-renders.
       * @param {string} m - View mode string.
       */
      setViewMode: function (m) { setView(m); },
      /**
       * Navigates to a specific date and re-renders.
       * @param {number} y - Year.
       * @param {number} m - Zero-based month.
       * @param {number} d - Day.
       */
      setDate: function (y, m, d) {
        state.year = y; state.month = m; state.day = d;
        notify(); render();
      },
      /**
       * Returns a snapshot of the current navigation state.
       * @returns {{year:number, month:number, day:number, viewMode:string}}
       */
      getState: function () { return { year: state.year, month: state.month, day: state.day, viewMode: state.viewMode }; }
    };
  }

  /**
   * Renders a legend component showing all date-sets with toggleable checkboxes and
   * color swatches. Allows users to show/hide individual date-sets on the calendar.
   *
   * @param {HTMLElement} container - DOM element to render the legend into (cleared first).
   * @param {Array<{name:string, color:string, visible?:boolean, hidden?:boolean}>} dateSets
   *   Array of date-set descriptors.
   * @param {Function} [onToggle] - Callback `(index, checked)` fired when a checkbox changes.
   *
   * Note: The function returns early (with an empty container) if dateSets is falsy or empty,
   * but the `wrap` element is never appended in that case — the container stays cleared.
   */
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
