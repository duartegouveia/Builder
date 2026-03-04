/**
 * @file agenda.js — Standalone agenda/calendar UI module
 *
 * Provides a full calendar interface with five view modes: year-grid, year-rows, month, week, and day.
 * This is a standalone page (loaded via `client/agenda.html`) that operates independently from the
 * relation builder system. It does NOT integrate with relation data or date-kind columns.
 *
 * **Relationship with `relation-agenda.js`**:
 * - `relation-agenda.js` is the data-aware agenda component used *inside* the relation builder.
 *   It receives `dateSets` (extracted from relation columns of kind `date`/`datetime`), supports
 *   locale-aware labels via the `t()` translation function, renders colored dots for events,
 *   and exposes a programmatic API (`setDateSets`, `setViewMode`, `setDate`, `getState`).
 *   It is wrapped in an IIFE and exported via `window.createAgendaView` / `window.renderAgendaLegend`.
 * - `agenda.js` (this file) is a standalone, self-contained calendar with no data integration.
 *   It uses hardcoded English labels, has no event/dot rendering, and manages its own module-level
 *   `state` object. It renders directly into `#agenda-app` on DOMContentLoaded.
 *
 * **Potential refactoring**: Both files share significant structural overlap (day/month/year rendering,
 * navigation, toolbar). They could be consolidated into a single configurable module, with
 * `relation-agenda.js` passing dateSets and locale, and this file using defaults. This would
 * eliminate ~400 lines of duplicated logic.
 *
 * **Issues found**:
 * 1. `getWeekOfYear` uses a simplified calculation (millisecond diff / 7-day span) that does not
 *    conform to ISO 8601 week numbering. Weeks can be off by one depending on the year's start day.
 * 2. `getWeekStart` calculates the start of a week by offsetting from Jan 1, which can produce
 *    incorrect dates for weeks at year boundaries (e.g., week 0 in a year starting on Saturday
 *    yields Dec 25 of the prior year).
 * 3. The `state` object is module-level mutable state with no encapsulation — any external script
 *    sharing the same scope could accidentally modify it.
 * 4. `makeDayCell` creates a background div (`agenda-day-bg`) that is visually styled via CSS but
 *    never receives any content — this is intentional (hover/today highlight surface).
 * 5. No accessibility attributes (aria-label, role) on interactive elements.
 * 6. `render()` uses `innerHTML = ''` to clear the container, which destroys all event listeners
 *    each time — acceptable for a full re-render pattern but inefficient for large DOMs.
 */

/** @constant {string[]} Short weekday names (English, Sunday-first) */
const WEEKDAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** @constant {string[]} Minimal single-letter weekday abbreviations (Sunday-first) */
const WEEKDAY_NAMES_MIN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** @constant {string[]} Full month names (English) */
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

/** @constant {string[]} Short month names (English) */
const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

/**
 * @constant {Array<{id: string, label: string}>} Available view modes with display labels.
 * Maps internal view IDs to human-readable names for the tab bar.
 */
const VIEWS = [
  { id: 'year-grid', label: 'Year' },
  { id: 'year-rows', label: 'Year Rows' },
  { id: 'month', label: 'Month' },
  { id: 'week', label: 'Week' },
  { id: 'day', label: 'Day' }
];

/**
 * Module-level mutable state for the standalone agenda.
 * Tracks the current view mode, focused date components, and a Date object for navigation.
 * @type {{view: string, year: number, month: number, week: number, day: number, focusDate: Date}}
 */
let state = {
  view: 'year-grid',
  year: new Date().getFullYear(),
  month: new Date().getMonth(),
  week: getWeekOfYear(new Date()),
  day: new Date().getDate(),
  focusDate: new Date()
};

/**
 * Calculates the week number of the year for a given date.
 * Uses a simplified millisecond-based calculation from January 1st.
 *
 * **Issue**: This does not follow ISO 8601 week numbering. The result can be off by one
 * because it doesn't account for the first Thursday rule or year-boundary weeks.
 *
 * @param {Date} d - The date to compute the week number for
 * @returns {number} Zero-based week number (0 = first week of the year)
 */
function getWeekOfYear(d) {
  const start = new Date(d.getFullYear(), 0, 1);
  const diff = d - start;
  return Math.floor(diff / (7 * 24 * 60 * 60 * 1000));
}

/**
 * Computes the start date (Sunday) of a given week number within a year.
 * Offsets from January 1st by the day-of-week of Jan 1 to align to Sunday,
 * then advances by `weekNum` weeks.
 *
 * **Issue**: For years where Jan 1 is not a Sunday, week 0 can produce a date
 * in the previous year (e.g., if Jan 1 is Saturday, week 0 starts Dec 26).
 *
 * @param {number} year - The target year
 * @param {number} weekNum - Zero-based week number
 * @returns {Date} The Sunday that starts the specified week
 */
function getWeekStart(year, weekNum) {
  const jan1 = new Date(year, 0, 1);
  const jan1Day = jan1.getDay();
  const offset = -jan1Day;
  const weekStart = new Date(year, 0, 1 + offset + weekNum * 7);
  return weekStart;
}

/**
 * Returns the number of days in a given month.
 * Uses the "day 0 of next month" trick to get the last day of the target month.
 *
 * @param {number} year - Full year (e.g. 2024)
 * @param {number} month - Zero-based month (0 = January, 11 = December)
 * @returns {number} Number of days in the month (28-31)
 */
function daysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

/**
 * Checks whether a given date is today (matches year, month, and day of current date).
 *
 * @param {Date} date - The date to check
 * @returns {boolean} True if the date matches today's date
 */
function isToday(date) {
  const t = new Date();
  return date.getFullYear() === t.getFullYear() &&
    date.getMonth() === t.getMonth() &&
    date.getDate() === t.getDate();
}

/**
 * Checks whether a day-of-week index represents a weekend day.
 *
 * @param {number} dayOfWeek - Day of week (0 = Sunday, 6 = Saturday)
 * @returns {boolean} True if Sunday (0) or Saturday (6)
 */
function isWeekend(dayOfWeek) {
  return dayOfWeek === 0 || dayOfWeek === 6;
}

/**
 * Creates a DOM element for a single day cell.
 * Each cell contains a background div (for hover/today styling) and a day number span.
 * Optionally attaches a click handler.
 *
 * @param {Date} date - The date this cell represents
 * @param {string} classes - CSS class string for the cell container
 * @param {Function|null} onClick - Optional click handler receiving the date
 * @returns {HTMLDivElement} The constructed day cell element
 */
function makeDayCell(date, classes, onClick) {
  const cell = document.createElement('div');
  cell.className = classes;

  const bg = document.createElement('div');
  bg.className = 'agenda-day-bg';
  cell.appendChild(bg);

  const num = document.createElement('span');
  num.className = 'agenda-day-num';
  num.textContent = date.getDate();
  cell.appendChild(num);

  if (onClick) {
    cell.addEventListener('click', () => onClick(date));
  }

  return cell;
}

/**
 * Renders the top toolbar containing navigation buttons (Today, Prev, Next),
 * an editable title area (year/month/day depending on view), and view mode tabs.
 *
 * Pattern: Imperative DOM construction — creates elements, attaches event listeners,
 * and appends to the container in a single pass.
 *
 * @param {HTMLElement} container - Parent element to append the toolbar into
 */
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

/**
 * Creates an inline-editable year display. Clicking the year text replaces it with a
 * number input. On blur or Enter, the year is committed and the view re-renders.
 *
 * Pattern: Progressive enhancement — static text transforms into editable input on interaction.
 *
 * @param {HTMLElement} container - Parent element to append the editable year span into
 */
function makeEditableYear(container) {
  const span = document.createElement('span');
  span.className = 'agenda-editable';
  span.textContent = state.focusDate.getFullYear();
  span.setAttribute('data-testid', 'edit-year');
  span.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'number';
    input.className = 'agenda-editable-input agenda-editable-input-year';
    input.value = state.focusDate.getFullYear();
    input.min = 1;
    input.max = 9999;
    const commit = () => {
      const v = parseInt(input.value);
      if (!isNaN(v) && v >= 1 && v <= 9999) {
        state.focusDate.setFullYear(v);
        state.year = v;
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

/**
 * Creates an inline-editable month display. Clicking the month name replaces it with a
 * select dropdown of all 12 months. On change or blur, the month is committed and re-rendered.
 *
 * Pattern: Progressive enhancement — static text transforms into a select on interaction.
 *
 * @param {HTMLElement} container - Parent element to append the editable month span into
 */
function makeEditableMonth(container) {
  const span = document.createElement('span');
  span.className = 'agenda-editable';
  span.textContent = MONTH_NAMES[state.focusDate.getMonth()];
  span.setAttribute('data-testid', 'edit-month');
  span.addEventListener('click', () => {
    const select = document.createElement('select');
    select.className = 'agenda-editable-input agenda-editable-input-month';
    MONTH_NAMES.forEach((name, i) => {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = name;
      if (i === state.focusDate.getMonth()) opt.selected = true;
      select.appendChild(opt);
    });
    const commit = () => {
      const v = parseInt(select.value);
      state.focusDate.setMonth(v);
      state.month = v;
      state.day = state.focusDate.getDate();
      render();
    };
    select.addEventListener('change', commit);
    select.addEventListener('blur', () => render());
    span.replaceWith(select);
    select.focus();
  });
  container.appendChild(span);
}

/**
 * Creates an inline-editable day-of-month display. Clicking the day number replaces it
 * with a number input bounded by valid days for the current month. On blur or Enter,
 * the day is committed and re-rendered.
 *
 * Pattern: Progressive enhancement — static text transforms into editable input on interaction.
 *
 * @param {HTMLElement} container - Parent element to append the editable day span into
 */
function makeEditableDay(container) {
  const span = document.createElement('span');
  span.className = 'agenda-editable';
  span.textContent = state.focusDate.getDate();
  span.setAttribute('data-testid', 'edit-day');
  span.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'number';
    input.className = 'agenda-editable-input agenda-editable-input-day';
    input.value = state.focusDate.getDate();
    input.min = 1;
    input.max = daysInMonth(state.focusDate.getFullYear(), state.focusDate.getMonth());
    const commit = () => {
      const v = parseInt(input.value);
      const max = daysInMonth(state.focusDate.getFullYear(), state.focusDate.getMonth());
      if (!isNaN(v) && v >= 1 && v <= max) {
        state.focusDate.setDate(v);
        state.day = v;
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

/**
 * Appends a separator span (e.g., a space character) between editable title components.
 *
 * @param {HTMLElement} container - Parent element to append the separator into
 * @param {string} text - Separator text content (typically a space)
 */
function addSeparator(container, text) {
  const sep = document.createElement('span');
  sep.className = 'agenda-title-sep';
  sep.textContent = text;
  container.appendChild(sep);
}

/**
 * Builds the editable title area based on the current view mode.
 * - Year views: editable year only
 * - Month view: editable month + space + editable year
 * - Week view: static date range text + editable year
 * - Day view: editable day + space + editable month + space + editable year
 *
 * @param {HTMLElement} container - The title label element to populate
 */
function buildTitleEditable(container) {
  const { view } = state;
  if (view === 'year-grid' || view === 'year-rows') {
    makeEditableYear(container);
  } else if (view === 'month') {
    makeEditableMonth(container);
    addSeparator(container, ' ');
    makeEditableYear(container);
  } else if (view === 'week') {
    const y = state.focusDate.getFullYear();
    const ws = getWeekStart(y, state.week);
    const we = new Date(ws);
    we.setDate(we.getDate() + 6);
    const fmt = (d) => d.getDate() + ' ' + MONTH_NAMES_SHORT[d.getMonth()];
    const rangeSpan = document.createElement('span');
    rangeSpan.textContent = fmt(ws) + ' – ' + fmt(we) + ' ';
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

/**
 * Navigates the calendar forward or backward by one unit based on the current view mode.
 * - Year views: ±1 year
 * - Month view: ±1 month
 * - Week view: ±7 days
 * - Day view: ±1 day
 * After navigation, syncs all state components (year, month, day, week) and re-renders.
 *
 * @param {number} dir - Direction: +1 for forward, -1 for backward
 */
function navigate(dir) {
  const { view, focusDate } = state;
  if (view === 'year-grid' || view === 'year-rows') {
    focusDate.setFullYear(focusDate.getFullYear() + dir);
  } else if (view === 'month') {
    focusDate.setMonth(focusDate.getMonth() + dir);
  } else if (view === 'week') {
    focusDate.setDate(focusDate.getDate() + dir * 7);
    state.week = getWeekOfYear(focusDate);
  } else if (view === 'day') {
    focusDate.setDate(focusDate.getDate() + dir);
  }
  state.year = focusDate.getFullYear();
  state.month = focusDate.getMonth();
  state.day = focusDate.getDate();
  render();
}

/**
 * Resets the calendar to today's date across all state components and re-renders.
 */
function goToday() {
  const now = new Date();
  state.focusDate = now;
  state.year = now.getFullYear();
  state.month = now.getMonth();
  state.day = now.getDate();
  state.week = getWeekOfYear(now);
  render();
}

/**
 * Drills down from the current view to a more detailed view for the clicked date.
 * - From year views → month view
 * - From month view → day view
 * Updates all state components to the selected date and re-renders.
 *
 * @param {Date} date - The date that was clicked to drill into
 */
function drillDown(date) {
  state.focusDate = new Date(date);
  state.year = date.getFullYear();
  state.month = date.getMonth();
  state.day = date.getDate();
  state.week = getWeekOfYear(date);

  if (state.view === 'year-grid' || state.view === 'year-rows') {
    state.view = 'month';
  } else if (state.view === 'month') {
    state.view = 'day';
  }
  render();
}

/**
 * Drills directly to the month view for a specific year and month.
 * Sets day to 1 (first of month) and switches to month view.
 *
 * @param {number} year - Target year
 * @param {number} month - Target month (0-based)
 */
function drillToMonth(year, month) {
  state.focusDate = new Date(year, month, 1);
  state.year = year;
  state.month = month;
  state.day = 1;
  state.view = 'month';
  render();
}

/**
 * Drills directly to the day view for a specific date.
 *
 * @param {Date} date - Target date to display in day view
 */
function drillToDay(date) {
  state.focusDate = new Date(date);
  state.year = date.getFullYear();
  state.month = date.getMonth();
  state.day = date.getDate();
  state.view = 'day';
  render();
}

/**
 * Renders the year-grid view: a 12-block grid, one mini-calendar per month.
 * Each month block shows abbreviated weekday headers and day cells.
 * Day cells are clickable (drill down), highlighted for today, and styled for weekends.
 * Empty cells pad the start and end of each month to align with the weekday grid.
 *
 * @param {HTMLElement} container - Parent element to append the year grid into
 */
function renderYearGrid(container) {
  const grid = document.createElement('div');
  grid.className = 'agenda-year-grid';

  for (let m = 0; m < 12; m++) {
    const block = document.createElement('div');
    block.className = 'agenda-month-block';

    const title = document.createElement('div');
    title.className = 'agenda-month-block-title';
    title.textContent = MONTH_NAMES_SHORT[m];
    title.addEventListener('click', () => drillToMonth(state.year, m));
    block.appendChild(title);

    const weekdays = document.createElement('div');
    weekdays.className = 'agenda-mini-weekdays';
    WEEKDAY_NAMES_MIN.forEach(d => {
      const wd = document.createElement('div');
      wd.className = 'agenda-mini-weekday';
      wd.textContent = d;
      weekdays.appendChild(wd);
    });
    block.appendChild(weekdays);

    const daysContainer = document.createElement('div');
    daysContainer.className = 'agenda-mini-days';

    const firstDay = new Date(state.year, m, 1).getDay();
    const totalDays = daysInMonth(state.year, m);

    for (let i = 0; i < firstDay; i++) {
      const cell = document.createElement('div');
      cell.className = 'agenda-mini-day other-month';
      daysContainer.appendChild(cell);
    }

    for (let d = 1; d <= totalDays; d++) {
      const date = new Date(state.year, m, d);
      const dow = date.getDay();
      let cls = 'agenda-mini-day';
      if (isToday(date)) cls += ' today';
      if (isWeekend(dow)) cls += ' weekend';
      const cell = makeDayCell(date, cls, () => drillDown(date));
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

/**
 * Renders the year-rows view: each month as a horizontal row of day cells.
 * A header row shows repeating weekday labels across the maximum column span.
 * Each month row is offset by its first day-of-week to align days to weekday columns.
 * Slots beyond the month's filled weeks render as empty cells.
 *
 * Uses CSS Grid with dynamic `gridTemplateColumns` based on the maximum slot count
 * across all 12 months, plus a fixed-width label column.
 *
 * @param {HTMLElement} container - Parent element to append the year rows layout into
 */
function renderYearRows(container) {
  const wrapper = document.createElement('div');
  wrapper.className = 'agenda-year-rows';

  let maxSlot = 0;
  for (let m = 0; m < 12; m++) {
    const firstDow = new Date(state.year, m, 1).getDay();
    const total = daysInMonth(state.year, m);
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
    WEEKDAY_NAMES_MIN.forEach((name, i) => {
      const cell = document.createElement('div');
      cell.className = 'agenda-year-rows-header-cell' + (isWeekend(i) ? ' weekend' : '');
      cell.textContent = name;
      header.appendChild(cell);
    });
  }
  for (let i = 0; i < extraDays; i++) {
    const cell = document.createElement('div');
    cell.className = 'agenda-year-rows-header-cell' + (isWeekend(i) ? ' weekend' : '');
    cell.textContent = WEEKDAY_NAMES_MIN[i];
    header.appendChild(cell);
  }
  wrapper.appendChild(header);

  for (let m = 0; m < 12; m++) {
    const row = document.createElement('div');
    row.className = 'agenda-year-row';
    row.style.gridTemplateColumns = colTemplate;

    const label = document.createElement('div');
    label.className = 'agenda-year-row-label';
    label.textContent = MONTH_NAMES_SHORT[m];
    label.addEventListener('click', () => drillToMonth(state.year, m));
    row.appendChild(label);

    const firstDow = new Date(state.year, m, 1).getDay();
    const totalDays = daysInMonth(state.year, m);
    const monthWeeks = Math.ceil((firstDow + totalDays) / 7);
    const monthCols = monthWeeks * 7;

    for (let slot = 0; slot < totalCols; slot++) {
      const dayNum = slot - firstDow + 1;
      if (slot < firstDow || dayNum > totalDays || slot >= monthCols) {
        const empty = document.createElement('div');
        empty.className = 'agenda-year-row-cell empty';
        row.appendChild(empty);
      } else {
        const date = new Date(state.year, m, dayNum);
        const dow = date.getDay();
        let cls = 'agenda-year-row-cell';
        if (isToday(date)) cls += ' today';
        if (isWeekend(dow)) cls += ' weekend';

        const cell = document.createElement('div');
        cell.className = cls;

        const bg = document.createElement('div');
        bg.className = 'agenda-day-bg';
        cell.appendChild(bg);

        const num = document.createElement('span');
        num.className = 'agenda-day-num';
        num.textContent = dayNum;
        cell.appendChild(num);

        cell.addEventListener('click', () => drillDown(date));
        row.appendChild(cell);
      }
    }

    wrapper.appendChild(row);
  }

  container.appendChild(wrapper);
}

/**
 * Renders the month view: a 7-column grid with weekday headers and day cells.
 * Shows leading days from the previous month and trailing days from the next month
 * (styled as `other-month`) to fill complete weeks. Each day cell is clickable
 * to drill into the day view.
 *
 * @param {HTMLElement} container - Parent element to append the month grid into
 */
function renderMonth(container) {
  const grid = document.createElement('div');
  grid.className = 'agenda-month-grid';

  WEEKDAY_NAMES_SHORT.forEach(d => {
    const header = document.createElement('div');
    header.className = 'agenda-month-weekday-header';
    header.textContent = d;
    grid.appendChild(header);
  });

  const year = state.focusDate.getFullYear();
  const month = state.focusDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const totalDays = daysInMonth(year, month);

  for (let i = 0; i < firstDay; i++) {
    const d = new Date(year, month, -(firstDay - i - 1));
    const cell = document.createElement('div');
    cell.className = 'agenda-month-cell other-month';
    const bg = document.createElement('div');
    bg.className = 'agenda-day-bg';
    cell.appendChild(bg);
    const num = document.createElement('div');
    num.className = 'agenda-day-num';
    num.textContent = d.getDate();
    cell.appendChild(num);
    cell.addEventListener('click', () => drillToDay(d));
    grid.appendChild(cell);
  }

  for (let d = 1; d <= totalDays; d++) {
    const date = new Date(year, month, d);
    const dow = date.getDay();
    let cls = 'agenda-month-cell';
    if (isToday(date)) cls += ' today';
    if (isWeekend(dow)) cls += ' weekend';

    const cell = document.createElement('div');
    cell.className = cls;
    const bg = document.createElement('div');
    bg.className = 'agenda-day-bg';
    cell.appendChild(bg);
    const num = document.createElement('div');
    num.className = 'agenda-day-num';
    num.textContent = d;
    cell.appendChild(num);
    cell.addEventListener('click', () => drillToDay(date));
    grid.appendChild(cell);
  }

  const totalCells = firstDay + totalDays;
  const remaining = (7 - (totalCells % 7)) % 7;
  for (let i = 1; i <= remaining; i++) {
    const d = new Date(year, month + 1, i);
    const cell = document.createElement('div');
    cell.className = 'agenda-month-cell other-month';
    const bg = document.createElement('div');
    bg.className = 'agenda-day-bg';
    cell.appendChild(bg);
    const num = document.createElement('div');
    num.className = 'agenda-day-num';
    num.textContent = d.getDate();
    cell.appendChild(num);
    cell.addEventListener('click', () => drillToDay(d));
    grid.appendChild(cell);
  }

  container.appendChild(grid);
}

/**
 * Renders the week view: a time-grid with 7 day columns and 24 hour rows.
 * The header row shows weekday abbreviations with date numbers; the body contains
 * hourly cells. Today's column is highlighted with `today-col` class.
 * Uses `getWeekStart` to determine the Sunday of the displayed week.
 *
 * @param {HTMLElement} container - Parent element to append the week grid into
 */
function renderWeek(container) {
  const grid = document.createElement('div');
  grid.className = 'agenda-week-grid';

  const ws = getWeekStart(state.focusDate.getFullYear(), state.week);

  const corner = document.createElement('div');
  corner.className = 'agenda-week-header-corner';
  grid.appendChild(corner);

  const weekDates = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(ws);
    d.setDate(ws.getDate() + i);
    weekDates.push(d);

    const header = document.createElement('div');
    header.className = 'agenda-week-header-cell' + (isToday(d) ? ' today' : '');
    header.textContent = WEEKDAY_NAMES_SHORT[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
    header.addEventListener('click', () => drillToDay(d));
    grid.appendChild(header);
  }

  for (let h = 0; h < 24; h++) {
    const hourLabel = document.createElement('div');
    hourLabel.className = 'agenda-week-hour-label';
    hourLabel.textContent = String(h).padStart(2, '0') + ':00';
    grid.appendChild(hourLabel);

    for (let i = 0; i < 7; i++) {
      const cell = document.createElement('div');
      cell.className = 'agenda-week-hour-cell' + (isToday(weekDates[i]) ? ' today-col' : '');
      const bg = document.createElement('div');
      bg.className = 'agenda-day-bg';
      cell.appendChild(bg);
      grid.appendChild(cell);
    }
  }

  container.appendChild(grid);
}

/**
 * Renders the day view: a single-column time grid with 24 hourly slots.
 * Displays a header with the full date string (weekday, day, month, year)
 * and 24 hour rows with time labels and empty cells.
 *
 * @param {HTMLElement} container - Parent element to append the day grid into
 */
function renderDay(container) {
  const grid = document.createElement('div');
  grid.className = 'agenda-day-grid';

  const d = state.focusDate;
  const headerText = WEEKDAY_NAMES_SHORT[d.getDay()] + ', ' + d.getDate() + ' ' + MONTH_NAMES[d.getMonth()] + ' ' + d.getFullYear();

  const header = document.createElement('div');
  header.className = 'agenda-day-header';
  header.textContent = headerText;
  grid.appendChild(header);

  for (let h = 0; h < 24; h++) {
    const hourLabel = document.createElement('div');
    hourLabel.className = 'agenda-day-hour-label';
    hourLabel.textContent = String(h).padStart(2, '0') + ':00';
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

/**
 * Main render function. Clears the `#agenda-app` container and re-renders
 * the toolbar and the active view (year-grid, year-rows, month, week, or day).
 *
 * Called on every state change (navigation, view switch, date edit).
 * Uses `innerHTML = ''` to clear — all prior DOM and event listeners are discarded.
 */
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

document.addEventListener('DOMContentLoaded', render);
