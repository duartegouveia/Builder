const WEEKDAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAY_NAMES_MIN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

const VIEWS = [
  { id: 'year-grid', label: 'Year' },
  { id: 'year-rows', label: 'Year Rows' },
  { id: 'month', label: 'Month' },
  { id: 'week', label: 'Week' },
  { id: 'day', label: 'Day' }
];

let state = {
  view: 'year-grid',
  year: new Date().getFullYear(),
  month: new Date().getMonth(),
  week: getWeekOfYear(new Date()),
  day: new Date().getDate(),
  focusDate: new Date()
};

function getWeekOfYear(d) {
  const start = new Date(d.getFullYear(), 0, 1);
  const diff = d - start;
  return Math.floor(diff / (7 * 24 * 60 * 60 * 1000));
}

function getWeekStart(year, weekNum) {
  const jan1 = new Date(year, 0, 1);
  const jan1Day = jan1.getDay();
  const offset = -jan1Day;
  const weekStart = new Date(year, 0, 1 + offset + weekNum * 7);
  return weekStart;
}

function daysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function isToday(date) {
  const t = new Date();
  return date.getFullYear() === t.getFullYear() &&
    date.getMonth() === t.getMonth() &&
    date.getDate() === t.getDate();
}

function isWeekend(dayOfWeek) {
  return dayOfWeek === 0 || dayOfWeek === 6;
}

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

function addSeparator(container, text) {
  const sep = document.createElement('span');
  sep.className = 'agenda-title-sep';
  sep.textContent = text;
  container.appendChild(sep);
}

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

function goToday() {
  const now = new Date();
  state.focusDate = now;
  state.year = now.getFullYear();
  state.month = now.getMonth();
  state.day = now.getDate();
  state.week = getWeekOfYear(now);
  render();
}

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

function drillToMonth(year, month) {
  state.focusDate = new Date(year, month, 1);
  state.year = year;
  state.month = month;
  state.day = 1;
  state.view = 'month';
  render();
}

function drillToDay(date) {
  state.focusDate = new Date(date);
  state.year = date.getFullYear();
  state.month = date.getMonth();
  state.day = date.getDate();
  state.view = 'day';
  render();
}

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
      const prevMonthDays = m > 0 ? daysInMonth(state.year, m - 1) : daysInMonth(state.year - 1, 11);
      const d = new Date(state.year, m, -(firstDay - i - 1));
      const cell = makeDayCell(d, 'agenda-mini-day other-month', () => drillDown(d));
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
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(state.year, m + 1, i);
      const cell = makeDayCell(d, 'agenda-mini-day other-month', () => drillDown(d));
      daysContainer.appendChild(cell);
    }

    block.appendChild(daysContainer);
    grid.appendChild(block);
  }

  container.appendChild(grid);
}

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
