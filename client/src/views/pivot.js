/**
 * @fileoverview Pivot table module — provides pivot table configuration, data computation,
 * multi-aggregation support, chart rendering (bar, horizontal bar, line, area, pie),
 * trendline fitting (linear, polynomial, exponential, logarithmic), chart options dialog,
 * and GIF/PNG export. Uses a dependency-injection pattern via `_deps` for access to
 * shared utilities (translation, DOM helpers, state, etc.).
 *
 * Patterns: dependency injection via `setPivotDeps`, canvas-based chart rendering,
 * LZW compression for GIF encoding, least-squares regression for trendlines.
 *
 * Potential issues:
 * - `drawPieChart` always shows data labels regardless of `opts.showDataLabels` (line: `if (opts.showDataLabels || true)`)
 * - `encodeGif` uses string-key LZW dictionary which may be slow for large images
 * - `downloadPivotChart` always exports PNG regardless of `format` parameter
 * - Stacked horizontal bar mode does not handle negative values (only accumulates positively)
 * - No null/undefined guard on `_deps.state` default parameter references
 */
let _deps = {};

/**
 * Injects external dependencies used throughout the pivot module.
 * Must be called before any other function in this module.
 * @param {Object} deps - Dependency map containing t, el, getAtt, isAssociationAtt, escapeHtml, showToast, getColumnOptions, getSortedIndices, getPivotConfig, state
 */
export function setPivotDeps(deps) {
  _deps = deps;
}

/** @param {string} k - Translation key. @returns {string} Translated string or key itself as fallback. */
function t(k) { return (_deps.t || (x => x))(k); }
/** @param {string} sel - CSS selector. @returns {Element|null} DOM element. */
function el(sel, st) { return _deps.el(sel, st); }
/** @param {Object} st - Relation state. @param {number} idx - Column index. @returns {Object} Attribute config. */
function getAtt(st, idx) { return _deps.getAtt(st, idx); }
/** @param {Object} att - Attribute config. @returns {boolean} Whether att is an association. */
function isAssociationAtt(att) { return _deps.isAssociationAtt(att); }
/** @param {string} s - Raw string. @returns {string} HTML-escaped string. */
function escapeHtml(s) { return _deps.escapeHtml(s); }
/** @param {string} msg - Message text. @param {string} type - Toast type. @param {number} dur - Duration ms. */
function showToast(msg, type, dur) { return _deps.showToast(msg, type, dur); }
/** @param {Object} st - Relation state. @param {string} name - Column name. @returns {Object|null} Column options map. */
function getColumnOptions(st, name) { return _deps.getColumnOptions(st, name); }
/** @param {Object} st - Relation state. @returns {number[]} Sorted row indices respecting current sort/filter. */
function getSortedIndices(st) { return _deps.getSortedIndices(st); }
/** @param {Object} st - Relation state. @returns {Object} Pivot configuration with `.values` array. */
function getPivotConfig(st) { return _deps.getPivotConfig(st); }
/** @param {Object} st - Relation state. @param {number} idx - Column index. @returns {boolean} Whether the column is a derived/lookup (calculated) column. */
function isDerivedColumn(st, idx) { return _deps.isDerivedColumn ? _deps.isDerivedColumn(st, idx) : false; }

/**
 * Resolves a single cell's value for pivot purposes, transparently handling
 * derived/lookup (calculated) columns. A calculated column's raw row cell is empty,
 * so it is computed via the injected `resolveDerivedCell`; plain columns read the raw cell.
 * @param {Object} st - Relation state.
 * @param {number} rowIndex - Row index in st.relation.items.
 * @param {number} colIdx - Column index.
 * @returns {*} The resolved value (null when a derived evaluation errors).
 */
function pivotCellValue(st, rowIndex, colIdx, errorValue = null) {
  if (_deps.resolveDerivedCell) {
    const r = _deps.resolveDerivedCell(st, rowIndex, colIdx);
    if (r) return r.error ? errorValue : r.value;
  }
  return st.relation.items[rowIndex][colIdx];
}

/**
 * Resolves the presentation type of a derived/lookup column by evaluating its first
 * available cell (the type is fixed per column). Used to classify calculated columns
 * as categorical or numeric dimensions for pivot analysis.
 * @param {Object} st - Relation state.
 * @param {number} colIdx - Column index.
 * @returns {string|null} The resolved presentation type, or null if unavailable.
 */
function derivedDisplayType(st, colIdx) {
  if (!_deps.resolveDerivedCell) return null;
  const items = (st.relation && st.relation.items) ? st.relation.items : [];
  for (let i = 0; i < items.length; i++) {
    const r = _deps.resolveDerivedCell(st, i, colIdx);
    if (r && r.type) return r.type;
  }
  return null;
}

/**
 * Collects all columns that can serve as categorical or numeric dimensions for pivot analysis.
 * Iterates `st.columnNames` and classifies each by its type or attribute kind into suitable
 * pivot column descriptors. Relation and file types are treated as count-based; multi-value
 * numeric types get a special `multi_numeric` derivedType; pointers are treated as categorical.
 * @param {Object} [st=_deps.state] - Relation state object
 * @returns {Array<{idx:number, name:string, type:string, derivedType?:string, label?:string}>} Column descriptors
 */
export function getCategoricalOrNumericColumns(st = _deps.state) {
  const cols = [];
  st.columnNames.forEach((name, idx) => {
    const type = st.columnTypes[idx];
    const att = getAtt(st, idx);
    const attKinds = att?.attribute_kind || [];
    if (isDerivedColumn(st, idx)) {
      const dType = derivedDisplayType(st, idx) || 'string';
      if (['int', 'float'].includes(dType)) {
        cols.push({ idx, name, type: dType, derivedType: 'numeric' });
      } else if (['id', 'boolean', 'string', 'select', 'date', 'datetime', 'time'].includes(dType)) {
        cols.push({ idx, name, type: dType });
      } else {
        cols.push({ idx, name, type: 'string' });
      }
      return;
    }
    if (['id', 'boolean', 'string', 'select', 'int', 'float', 'date', 'datetime', 'time'].includes(type)) {
      cols.push({ idx, name, type });
    } else if (attKinds.includes('number') || attKinds.includes('range')) {
      cols.push({ idx, name, type: 'number', derivedType: 'numeric' });
    } else if (type === 'relation') {
      cols.push({ idx, name, type, derivedType: 'count', label: name + ' (' + t('relation.analysis.item_count') + ')' });
    } else if (type === 'file') {
      cols.push({ idx, name, type: 'file', derivedType: 'count', label: name + ' (' + t('relation.analysis.file_count') + ')' });
    } else if (['email', 'tel', 'url', 'search', 'textarea', 'password', 'radio', 'color'].includes(type)) {
      cols.push({ idx, name, type });
    } else if (type && type.startsWith('multi_')) {
      const baseType = type.replace('multi_', '');
      if (['int', 'float'].includes(baseType)) {
        cols.push({ idx, name, type, derivedType: 'multi_numeric', label: name + ' (' + t('relation.analysis.value_count') + ')' });
      } else {
        cols.push({ idx, name, type, derivedType: 'multi_count', label: name + ' (' + t('relation.analysis.value_count') + ')' });
      }
    } else if (attKinds.includes('pointer')) {
      cols.push({ idx, name, type: 'string', derivedType: 'categorical' });
    }
  });
  return cols;
}

/**
 * Initializes the pivot view UI: populates row/column select dropdowns with available columns,
 * sets up event listeners for Generate, Add Value, toggle table/chart, chart type, bar mode,
 * chart options, and PNG download buttons. Disables controls when no data is available.
 * Clones buttons before adding listeners to prevent duplicate handler accumulation.
 * @param {Object} [st=_deps.state] - Relation state object
 */
export function initPivotConfig(st = _deps.state) {
  const pivotView = st.container ? st.container.querySelector('.view-pivot') : el('.view-pivot');
  if (!pivotView) return;
  
  const noDataMsg = pivotView.querySelector('.pivot-no-data-msg');
  const pivotContainer = pivotView.querySelector('.pivot-table-container');
  const hasData = st.relation && st.relation.items && st.relation.items.length > 0;
  
  const rowSelect = pivotView.querySelector('.pivot-rows');
  const colSelect = pivotView.querySelector('.pivot-cols');
  const generateBtn = pivotView.querySelector('.btn-generate-pivot');
  const addValueBtn = pivotView.querySelector('.btn-add-pivot-value');
  
  if (noDataMsg) {
    if (!hasData) {
      noDataMsg.innerHTML = '<p class="text-muted-foreground text-center py-8">' + t('relation.pivot.no_data') + '</p>';
      noDataMsg.style.display = '';
    } else {
      noDataMsg.style.display = 'none';
    }
  }
  
  if (!hasData) {
    if (rowSelect) rowSelect.disabled = true;
    if (colSelect) colSelect.disabled = true;
    if (generateBtn) generateBtn.disabled = true;
    if (addValueBtn) addValueBtn.disabled = true;
    if (pivotContainer) pivotContainer.innerHTML = '';
    return;
  }
  
  if (rowSelect) rowSelect.disabled = false;
  if (colSelect) colSelect.disabled = false;
  if (generateBtn) generateBtn.disabled = false;
  if (addValueBtn) addValueBtn.disabled = false;
  
  const cols = getCategoricalOrNumericColumns(st);
  
  if (!rowSelect || !colSelect) return;
  
  let options = '<option value="">' + t('relation.pivot.select_col_placeholder') + '</option>';
  cols.forEach(c => {
    const colLabel = c.label || (c.name + ' (' + c.type + ')');
    options += '<option value="' + c.idx + '">' + escapeHtml(colLabel) + '</option>';
  });
  
  rowSelect.innerHTML = options;
  colSelect.innerHTML = options;
  
  // Initialize values config
  renderPivotValuesConfig(st);
  
  // Add event listeners for Generate Pivot button
  if (generateBtn) {
    const newBtn = generateBtn.cloneNode(true);
    generateBtn.parentNode.replaceChild(newBtn, generateBtn);
    newBtn.addEventListener('click', () => generatePivotTable(st));
  }
  
  // Add event listener for Add Value button
  if (addValueBtn) {
    const newBtn = addValueBtn.cloneNode(true);
    addValueBtn.parentNode.replaceChild(newBtn, addValueBtn);
    newBtn.addEventListener('click', () => {
      getPivotConfig(st).values.push({ column: null, aggregation: 'count' });
      renderPivotValuesConfig(st);
    });
  }

  const toggleTableBtn = pivotView.querySelector('.pivot-toggle-table');
  if (toggleTableBtn) {
    toggleTableBtn.addEventListener('click', () => {
      const container = pivotView.querySelector('.pivot-table-container');
      if (container) container.style.display = container.style.display === 'none' ? '' : 'none';
      toggleTableBtn.classList.toggle('active');
    });
  }

  const toggleChartBtn = pivotView.querySelector('.pivot-toggle-chart');
  if (toggleChartBtn) {
    toggleChartBtn.addEventListener('click', () => {
      const panel = pivotView.querySelector('.pivot-chart-panel');
      if (panel) panel.style.display = panel.style.display === 'none' ? '' : 'none';
      toggleChartBtn.classList.toggle('active');
    });
  }

  const chartTypeSelect = pivotView.querySelector('.pivot-chart-type');
  if (chartTypeSelect) {
    chartTypeSelect.addEventListener('change', () => {
      if (chartTypeSelect.value === 'pie' && st._pivotChartOptions) {
        st._pivotChartOptions.showDataLabels = true;
      }
      renderPivotChart(st);
    });
  }

  const barModeSelect = pivotView.querySelector('.pivot-chart-bar-mode');
  if (barModeSelect) {
    barModeSelect.addEventListener('change', () => renderPivotChart(st));
  }

  const optionsBtn = pivotView.querySelector('.pivot-chart-options-btn');
  if (optionsBtn) {
    optionsBtn.addEventListener('click', () => showPivotChartOptionsDialog(st));
  }

  const pngBtn = pivotView.querySelector('.pivot-download-png');
  if (pngBtn) {
    pngBtn.addEventListener('click', () => downloadPivotChart(st, 'png'));
  }

}

/**
 * Renders the pivot value aggregation configuration UI. For each configured value in
 * `getPivotConfig(st).values`, renders a column select, aggregation type select (count, sum,
 * average, median, stddev, pctTotal, pctRow, pctCol), and a remove button. Attaches change
 * and click event listeners for interactive editing.
 * @param {Object} [st=_deps.state] - Relation state object
 */
export function renderPivotValuesConfig(st = _deps.state) {
  const container = st.container ? st.container.querySelector('.pivot-values-config') : el('.pivot-values-config');
  if (!container) return;
  
  const cols = getCategoricalOrNumericColumns(st);
  
  let html = '';
  getPivotConfig(st).values.forEach((v, i) => {
    const colName = v.column !== null ? st.columnNames[v.column] : '';
    html += '<div class="pivot-value-item">';
    html += '<select class="pivot-value-col" data-idx="' + i + '">';
    html += '<option value="">' + t('relation.pivot.select_column') + '</option>';
    cols.forEach(c => {
      html += '<option value="' + c.idx + '" ' + (v.column === c.idx ? 'selected' : '') + '>' + escapeHtml(c.name) + '</option>';
    });
    html += '</select>';
    html += '<select class="pivot-value-agg" data-idx="' + i + '">';
    html += '<option value="count" ' + (v.aggregation === 'count' ? 'selected' : '') + '>' + t('relation.pivot.agg_count') + '</option>';
    html += '<option value="sum" ' + (v.aggregation === 'sum' ? 'selected' : '') + '>' + t('relation.pivot.agg_sum') + '</option>';
    html += '<option value="average" ' + (v.aggregation === 'average' ? 'selected' : '') + '>' + t('relation.pivot.agg_average') + '</option>';
    html += '<option value="median" ' + (v.aggregation === 'median' ? 'selected' : '') + '>' + t('relation.pivot.agg_median') + '</option>';
    html += '<option value="stddev" ' + (v.aggregation === 'stddev' ? 'selected' : '') + '>' + t('relation.pivot.agg_stddev') + '</option>';
    html += '<option value="pctTotal" ' + (v.aggregation === 'pctTotal' ? 'selected' : '') + '>' + t('relation.pivot.agg_pct_total') + '</option>';
    html += '<option value="pctRow" ' + (v.aggregation === 'pctRow' ? 'selected' : '') + '>' + t('relation.pivot.agg_pct_row') + '</option>';
    html += '<option value="pctCol" ' + (v.aggregation === 'pctCol' ? 'selected' : '') + '>' + t('relation.pivot.agg_pct_col') + '</option>';
    html += '</select>';
    html += '<button data-remove-idx="' + i + '">×</button>';
    html += '</div>';
  });
  
  container.innerHTML = html;
  
  // Event listeners
  container.querySelectorAll('.pivot-value-col').forEach(sel => {
    sel.addEventListener('change', (e) => {
      const idx = parseInt(e.target.dataset.idx);
      getPivotConfig(st).values[idx].column = e.target.value ? parseInt(e.target.value) : null;
    });
  });
  
  container.querySelectorAll('.pivot-value-agg').forEach(sel => {
    sel.addEventListener('change', (e) => {
      const idx = parseInt(e.target.dataset.idx);
      getPivotConfig(st).values[idx].aggregation = e.target.value;
    });
  });
  
  container.querySelectorAll('[data-remove-idx]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt(e.target.dataset.removeIdx);
      getPivotConfig(st).values.splice(idx, 1);
      renderPivotValuesConfig(st);
    });
  });
}

/** Default color palette for chart series (10 distinguishable colors). */
export const CHART_COLORS = [
  '#4e79a7', '#f28e2b', '#e15759', '#76b7b2', '#59a14f',
  '#edc948', '#b07aa1', '#ff9da7', '#9c755f', '#bab0ac'
];

/**
 * Returns a stable color for chart series index `idx`. Uses the curated
 * CHART_COLORS palette for the first entries, then generates additional
 * distinct hues via the golden-angle (137.5°) so charts with more series than
 * the palette length still get visually separable colors instead of cycling
 * back to the start.
 *
 * @param {number} idx - Zero-based series index.
 * @returns {string} A CSS color string.
 */
export function seriesColor(idx) {
  const i = Number.isFinite(idx) && idx >= 0 ? Math.floor(idx) : 0;
  if (i < CHART_COLORS.length) return CHART_COLORS[i];
  const hue = ((i - CHART_COLORS.length + 1) * 137.508) % 360;
  const lightness = 45 + ((i % 3) * 8);
  return `hsl(${hue.toFixed(1)}, 62%, ${lightness}%)`;
}

/** @returns {Object<string,string>} Map of aggregation type to full translated label. */
export function getAggLabels() { return { count: t('relation.pivot.agg_count'), sum: t('relation.pivot.agg_sum'), average: t('relation.pivot.agg_average'), median: t('relation.pivot.agg_median'), stddev: t('relation.pivot.agg_stddev'), pctTotal: t('relation.pivot.agg_pct_total'), pctRow: t('relation.pivot.agg_pct_row'), pctCol: t('relation.pivot.agg_pct_col') }; }
/** @returns {Object<string,string>} Map of aggregation type to abbreviated translated label for table headers. */
export function getAggShortLabels() { return { count: t('relation.pivot.agg_short_count'), sum: t('relation.pivot.agg_short_sum'), average: t('relation.pivot.agg_short_average'), median: t('relation.pivot.agg_short_median'), stddev: t('relation.pivot.agg_short_stddev'), pctTotal: t('relation.pivot.agg_short_pct_total'), pctRow: t('relation.pivot.agg_short_pct_row'), pctCol: t('relation.pivot.agg_short_pct_col') }; }

/** @param {number[]} arr @returns {number} Sum of all elements. */
function pivotCalcSum(arr) { return arr.reduce((a, b) => a + b, 0); }
/** @param {number[]} arr @returns {number} Arithmetic mean, or 0 if empty. */
function pivotCalcMean(arr) { return arr.length > 0 ? pivotCalcSum(arr) / arr.length : 0; }
/**
 * Computes the median of an array. Sorts a copy of the array and returns
 * the middle value (odd length) or average of two middle values (even length).
 * @param {number[]} arr - Numeric values
 * @returns {number} Median value, or 0 if empty
 */
function pivotCalcMedian(arr) {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
/**
 * Computes population standard deviation of an array.
 * Uses the formula: sqrt(mean of squared deviations from mean).
 * Note: uses population stddev (divides by N), not sample stddev (N-1).
 * @param {number[]} arr - Numeric values
 * @returns {number} Standard deviation, or 0 if empty
 */
function pivotCalcStdDev(arr) {
  if (arr.length < 1) return 0;
  const mean = pivotCalcMean(arr);
  const sqDiffs = arr.map(v => (v - mean) ** 2);
  return Math.sqrt(pivotCalcSum(sqDiffs) / arr.length);
}

/**
 * Resolves a numeric aggregation on raw data. If data is an array, applies the
 * specified aggregation function; otherwise returns the numeric value or 0.
 * @param {number[]|number} data - Raw data (array for sum/average/median/stddev, scalar otherwise)
 * @param {string} aggType - Aggregation type: 'sum', 'average', 'median', 'stddev'
 * @returns {number} Aggregated result
 */
function resolveAggNumeric(data, aggType) {
  if (Array.isArray(data)) {
    if (data.length === 0) return 0;
    if (aggType === 'sum') return pivotCalcSum(data);
    if (aggType === 'average') return pivotCalcMean(data);
    if (aggType === 'median') return pivotCalcMedian(data);
    if (aggType === 'stddev') return pivotCalcStdDev(data);
  }
  return typeof data === 'number' ? data : 0;
}

const INVALID = Symbol('invalid');
const UNKNOWN = Symbol('unknown');

// Map by typed value first. Keep ordinary string keys compatible with existing
// consumers, escaping only collisions when projecting into the result dictionaries.
function pivotAxis(st, idx) {
  const groups = new Map();
  const name = st.columnNames[idx];
  const att = idx === null ? null : getAtt(st, idx);
  const type = st.columnTypes[idx];
  const association = isAssociationAtt(att);
  const parent = association && (name === 'parent' || name === st.rel_options?.hierarchy_column);
  const count = association || type === 'relation' || type === 'file' || type?.startsWith('multi_');
  const rate = /^(vat|tax)_?rate$/i.test(name);
  const options = idx === null || count ? null : getColumnOptions(st, name);

  function resolve(value) {
    if (value === null && parent && !(att.association?.cardinality_min > 0)) return 0;
    if (value == null) return UNKNOWN;
    if (count) {
      if (Array.isArray(value)) return value.length;
      return Array.isArray(value.items) ? value.items.length : INVALID;
    }
    if (typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)) return value;
    return INVALID;
  }

  function add(value) {
    if (groups.has(value)) return groups.get(value);
    const special = value === UNKNOWN || value === INVALID;
    const key = special ? (value === UNKNOWN ? ':unknown' : ':invalid') : String(value);
    const option = options && Object.hasOwn(options, key) ? options[key] : undefined;
    const label = idx === null ? t('relation.pivot.total') :
      value === UNKNOWN ? t('relation.pivot.unknown') : value === INVALID ? t('relation.pivot.invalid') :
      typeof option === 'string' ? option : rate && key && !key.endsWith('%') ? key + '%' : key;
    const number = key.trim() ? Number(key.replace(/%$/, '').replace(',', '.')) : NaN;
    const group = { key, label, number, special, type: typeof value };
    groups.set(value, group);
    return group;
  }
  if (idx === null) add('Total');

  function finish() {
    const sorted = [...groups.values()].sort((a, b) =>
      a.special - b.special || Number.isFinite(b.number) - Number.isFinite(a.number) ||
      a.number - b.number || a.label.localeCompare(b.label) || a.type.localeCompare(b.type));
    const labels = Object.create(null);
    const used = new Set();
    for (const group of sorted) {
      while (Object.hasOwn(labels, group.key)) group.key = ':' + group.key;
      let label = group.label;
      for (let n = 2; used.has(label); n++) label = `${group.label} (${n})`;
      used.add(label);
      labels[group.key] = label;
    }
    return { keys: sorted.map(g => g.key), labels };
  }
  return { read: i => idx === null ? groups.get('Total') : add(resolve(pivotCellValue(st, i, idx, INVALID))), finish };
}

// Match purchase prices only with purchase currency, not the sale currency.
function currencyAxis(st, agg, rowIdx, colIdx) {
  if (agg.aggregation !== 'sum') return null;
  const normal = idx => st.columnNames[idx]?.replaceAll('_', '').toLowerCase();
  const measure = normal(agg.column);
  if (!/(price|amount|cost)$/.test(measure)) return null;
  const prefix = /buy|purchase/.test(measure) ? 'buy' : '';
  const matches = idx => idx !== null && [prefix + 'currencycode', prefix + 'currency'].includes(normal(idx));
  return matches(rowIdx) ? 'row' : matches(colIdx) ? 'col' : null;
}

/**
 * Computes the full pivot table data structure from the current relation state.
 * Reads row and column dimension selections from the DOM, iterates all visible rows
 * (via `getSortedIndices`), and builds cross-tabulated aggregation results.
 *
 * Supports multiple simultaneous aggregations (count, sum, average, median, stddev,
 * pctTotal, pctRow, pctCol). For numeric aggregations, collects raw value arrays
 * per cell for subsequent computation. Computes row totals, column totals, and grand totals.
 *
 * @param {Object} [st=_deps.state] - Relation state object
 * @returns {Object|null} Pivot data structure containing rowValuesArr, colValuesArr,
 *   aggregations, pivotData, rowTotals, colTotals, grandTotals, stdDevData, rawData,
 *   plus metadata (rowLabel, colLabel, hasRows, hasCols, etc.), or null if no dimensions selected
 */
export function computePivotData(st = _deps.state) {
  if (!st.relation || !st.relation.items || st.relation.items.length === 0) return null;

  const rowSelect = st.container ? st.container.querySelector('.pivot-rows') : el('.pivot-rows');
  const colSelect = st.container ? st.container.querySelector('.pivot-cols') : el('.pivot-cols');
  const rowColIdx = rowSelect?.value;
  const colColIdx = colSelect?.value;

  const hasRows = rowColIdx !== '' && rowColIdx !== null && rowColIdx !== undefined;
  const hasCols = colColIdx !== '' && colColIdx !== null && colColIdx !== undefined;

  if (!hasRows && !hasCols) return null;

  const rowIdx = hasRows ? parseInt(rowColIdx) : null;
  const colIdx = hasCols ? parseInt(colColIdx) : null;

  const idColumnIdx = st.columnNames.indexOf('id') !== -1 ? st.columnNames.indexOf('id') : 0;
  const aggregations = getPivotConfig(st).values.length > 0 ?
    getPivotConfig(st).values.filter(v => v.column !== null || v.aggregation === 'count') :
    [{ column: idColumnIdx, aggregation: 'count' }];

  if (aggregations.length === 0) {
    aggregations.push({ column: idColumnIdx, aggregation: 'count' });
  }

  const rows = pivotAxis(st, rowIdx);
  const cols = colIdx === rowIdx ? rows : pivotAxis(st, colIdx);
  const records = getSortedIndices(st).map(i => {
    const row = rows.read(i);
    return { i, row, col: rows === cols ? row : cols.read(i) };
  });
  const { keys: rowValuesArr, labels: rowLabels } = rows.finish();
  const { keys: colValuesArr, labels: colLabels } = cols.finish();
  const currencyAxes = aggregations.map(agg => currencyAxis(st, agg, rowIdx, colIdx));

  // Each numeric sample belongs to one cell and three total buckets. Track the
  // unit of each bucket by array identity; null means incompatible currencies.
  const units = new Map();
  function recordUnit(bucket, key) {
    if (!units.has(bucket)) units.set(bucket, key);
    else if (units.get(bucket) !== key) units.set(bucket, null);
  }
  function total(bucket, aggregation) {
    return units.get(bucket) === null ? null : resolveAggNumeric(bucket, aggregation);
  }

  const rawData = Object.create(null);
  let grandTotal = 0;
  const countRowTotals = Object.create(null);
  const countColTotals = Object.create(null);
  const rowValuesData = Object.create(null);
  const colValuesData = Object.create(null);
  const grandValuesData = Object.create(null);

  const numericAggs = ['sum', 'average', 'median', 'stddev'];

  aggregations.forEach((agg, aggIdx) => {
    rawData[aggIdx] = Object.create(null);
    rowValuesData[aggIdx] = Object.create(null);
    colValuesData[aggIdx] = Object.create(null);
    grandValuesData[aggIdx] = [];
    rowValuesArr.forEach(rv => {
      rawData[aggIdx][rv] = Object.create(null);
      rowValuesData[aggIdx][rv] = [];
      colValuesArr.forEach(cv => {
        rawData[aggIdx][rv][cv] = numericAggs.includes(agg.aggregation) ? [] : 0;
      });
    });
    colValuesArr.forEach(cv => {
      colValuesData[aggIdx][cv] = [];
    });
  });

  rowValuesArr.forEach(rv => { countRowTotals[rv] = 0; });
  colValuesArr.forEach(cv => { countColTotals[cv] = 0; });

  records.forEach(({ i, row, col }) => {
    const rv = row.key, cv = col.key;
    aggregations.forEach((agg, aggIdx) => {
      if (numericAggs.includes(agg.aggregation)) {
        if (agg.column !== null) {
          const raw = pivotCellValue(st, i, agg.column);
          const val = typeof raw === 'string' ? parseFloat(raw) : raw;
          if (Number.isFinite(val)) {
            rawData[aggIdx][rv][cv].push(val);
            const axis = currencyAxes[aggIdx];
            for (const bucket of [rowValuesData[aggIdx][rv], colValuesData[aggIdx][cv], grandValuesData[aggIdx]]) {
              bucket.push(val);
              if (axis) recordUnit(bucket, axis === 'row' ? rv : cv);
            }
          }
        }
      } else {
        rawData[aggIdx][rv][cv]++;
      }
    });
    countRowTotals[rv]++;
    countColTotals[cv]++;
    grandTotal++;
  });

  const pivotData = Object.create(null);
  const stdDevData = Object.create(null);
  const rowTotals = Object.create(null);
  const colTotals = Object.create(null);
  const grandTotals = [];

  aggregations.forEach((agg, aggIdx) => {
    pivotData[aggIdx] = Object.create(null);
    stdDevData[aggIdx] = Object.create(null);
    rowTotals[aggIdx] = Object.create(null);
    colTotals[aggIdx] = Object.create(null);

    rowValuesArr.forEach(rv => {
      pivotData[aggIdx][rv] = Object.create(null);
      stdDevData[aggIdx][rv] = Object.create(null);
      colValuesArr.forEach(cv => {
        const cellRaw = rawData[aggIdx][rv][cv];
        if (numericAggs.includes(agg.aggregation)) {
          pivotData[aggIdx][rv][cv] = resolveAggNumeric(cellRaw, agg.aggregation);
          stdDevData[aggIdx][rv][cv] = Array.isArray(cellRaw) ? pivotCalcStdDev(cellRaw) : 0;
        } else if (agg.aggregation === 'count') {
          pivotData[aggIdx][rv][cv] = cellRaw;
          stdDevData[aggIdx][rv][cv] = 0;
        } else if (agg.aggregation === 'pctTotal') {
          pivotData[aggIdx][rv][cv] = grandTotal > 0 ? (cellRaw / grandTotal * 100) : 0;
          stdDevData[aggIdx][rv][cv] = 0;
        } else if (agg.aggregation === 'pctRow') {
          pivotData[aggIdx][rv][cv] = countRowTotals[rv] > 0 ? (cellRaw / countRowTotals[rv] * 100) : 0;
          stdDevData[aggIdx][rv][cv] = 0;
        } else if (agg.aggregation === 'pctCol') {
          pivotData[aggIdx][rv][cv] = countColTotals[cv] > 0 ? (cellRaw / countColTotals[cv] * 100) : 0;
          stdDevData[aggIdx][rv][cv] = 0;
        } else {
          pivotData[aggIdx][rv][cv] = cellRaw;
          stdDevData[aggIdx][rv][cv] = 0;
        }
      });

      if (numericAggs.includes(agg.aggregation)) {
        rowTotals[aggIdx][rv] = total(rowValuesData[aggIdx][rv], agg.aggregation);
      } else if (agg.aggregation === 'count') {
        rowTotals[aggIdx][rv] = countRowTotals[rv];
      } else if (agg.aggregation === 'pctTotal') {
        rowTotals[aggIdx][rv] = grandTotal > 0 ? (countRowTotals[rv] / grandTotal * 100) : 0;
      } else if (agg.aggregation === 'pctRow') {
        rowTotals[aggIdx][rv] = 100;
      } else {
        rowTotals[aggIdx][rv] = grandTotal > 0 ? (countRowTotals[rv] / grandTotal * 100) : 0;
      }
    });

    colValuesArr.forEach(cv => {
      if (numericAggs.includes(agg.aggregation)) {
        colTotals[aggIdx][cv] = total(colValuesData[aggIdx][cv], agg.aggregation);
      } else if (agg.aggregation === 'count') {
        colTotals[aggIdx][cv] = countColTotals[cv];
      } else if (agg.aggregation === 'pctTotal') {
        colTotals[aggIdx][cv] = grandTotal > 0 ? (countColTotals[cv] / grandTotal * 100) : 0;
      } else if (agg.aggregation === 'pctRow') {
        colTotals[aggIdx][cv] = grandTotal > 0 ? (countColTotals[cv] / grandTotal * 100) : 0;
      } else {
        colTotals[aggIdx][cv] = 100;
      }
    });

    if (numericAggs.includes(agg.aggregation)) {
      grandTotals.push(total(grandValuesData[aggIdx], agg.aggregation));
    } else if (agg.aggregation === 'count') {
      grandTotals.push(grandTotal);
    } else {
      grandTotals.push(100);
    }
  });

  const rowLabel = hasRows ? st.columnNames[rowIdx] : '';
  const colLabel = hasCols ? st.columnNames[colIdx] : '';

  return {
    rowValuesArr, colValuesArr, aggregations, pivotData, rowTotals, colTotals, grandTotals,
    rowLabel, colLabel, hasRows, hasCols, numericAggs, grandTotal, stdDevData,
    rowLabels, colLabels, units, currencyAxes, rowIdx, colIdx, rawData, countRowTotals, countColTotals, rowValuesData, colValuesData, grandValuesData
  };
}

function formatPivotNumber(value, aggregation) {
  if (aggregation === 'count') return String(value);
  const percent = aggregation.startsWith('pct');
  const digits = percent ? 1 : 2;
  const lang = globalThis.window?.currentLang || 'pt';
  return value.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits }) + (percent ? '%' : '');
}

/**
 * Generates and renders the full pivot table HTML, then triggers chart rendering.
 * Calls `computePivotData` to get cross-tabulated results, builds an HTML table with
 * multi-level headers (column values × aggregation types), body rows with formatted
 * cell values, row/column totals, and a grand total row. Stores result in `st._lastPivotData`
 * for chart reuse. Initializes chart options on first run and makes the chart panel visible.
 *
 * @param {Object} [st=_deps.state] - Relation state object
 */
export function generatePivotTable(st = _deps.state) {
  if (!st.relation || !st.relation.items || st.relation.items.length === 0) {
    initPivotConfig(st);
    return;
  }

  const data = computePivotData(st);
  if (!data) {
    alert(t('relation.pivot.select_dimension'));
    return;
  }

  const { rowValuesArr, colValuesArr, aggregations, pivotData, rowTotals, colTotals, grandTotals,
    rowLabel, colLabel, hasRows, hasCols, rawData, rowLabels, colLabels,
    rowValuesData, colValuesData, grandValuesData } = data;

  function format(value, idx, raw) {
    if (value === null) return escapeHtml(t('relation.pivot.mixed_currency'));
    if (data.numericAggs.includes(aggregations[idx].aggregation) && !raw.length) return '-';
    const number = formatPivotNumber(value, aggregations[idx].aggregation);
    if (!data.units.has(raw)) return number;
    const labels = data.currencyAxes[idx] === 'row' ? rowLabels : colLabels;
    return number + ' ' + escapeHtml(labels[data.units.get(raw)]);
  }

  let html = '<table class="pivot-table">';
  const headerLabel = hasRows && hasCols ? escapeHtml(rowLabel) + ' \\ ' + escapeHtml(colLabel) : (hasRows ? escapeHtml(rowLabel) : escapeHtml(colLabel));

  html += '<thead><tr>';
  html += '<th class="pivot-row-header" rowspan="2">' + headerLabel + '</th>';

  if (hasCols) {
    colValuesArr.forEach(cv => {
      html += '<th colspan="' + aggregations.length + '">' + escapeHtml(colLabels[cv]) + '</th>';
    });
    html += '<th colspan="' + aggregations.length + '" class="pivot-total">' + t('relation.pivot.total') + '</th>';
  } else {
    aggregations.forEach(agg => {
      const label = getAggShortLabels()[agg.aggregation] || agg.aggregation;
      html += '<th>' + label + '</th>';
    });
  }
  html += '</tr>';

  if (hasCols) {
    html += '<tr>';
    for (let c = 0; c <= colValuesArr.length; c++) {
      aggregations.forEach(agg => {
        const label = getAggShortLabels()[agg.aggregation] || agg.aggregation;
        html += '<th style="font-size: var(--text-sm); font-weight: normal;">' + label + '</th>';
      });
    }
    html += '</tr>';
  }
  html += '</thead>';

  html += '<tbody>';
  if (hasRows) rowValuesArr.forEach(rv => {
    html += '<tr><td class="pivot-row-header">' + escapeHtml(rowLabels[rv]) + '</td>';
    colValuesArr.forEach(cv => {
      aggregations.forEach((agg, i) => {
        html += '<td>' + format(pivotData[i][rv][cv], i, rawData[i][rv][cv]) + '</td>';
      });
    });
    if (hasCols) aggregations.forEach((agg, i) => {
      html += '<td class="pivot-total">' + format(rowTotals[i][rv], i, rowValuesData[i][rv]) + '</td>';
    });
    html += '</tr>';
  });

  html += '<tr class="pivot-total"><td class="pivot-row-header pivot-total">' + t('relation.pivot.total') + '</td>';
  if (hasCols) colValuesArr.forEach(cv => {
    aggregations.forEach((agg, i) => {
      html += '<td>' + format(colTotals[i][cv], i, colValuesData[i][cv]) + '</td>';
    });
  });
  aggregations.forEach((agg, i) => {
    html += '<td>' + format(grandTotals[i], i, grandValuesData[i]) + '</td>';
  });
  html += '</tr>';
  html += '</tbody></table>';

  const pivotContainer = st.container ? st.container.querySelector('.pivot-table-container') : el('.pivot-table-container');
  if (pivotContainer) pivotContainer.innerHTML = html;

  st._lastPivotData = data;

  if (!st._pivotChartOptions) {
    st._pivotChartOptions = getDefaultChartOptions();
    if (data.currencyAxes.some(Boolean)) {
      st._pivotChartOptions.showDataLabels = true;
      st._pivotChartOptions.trendline = 'none';
    }
  }

  const toolbar = st.container ? st.container.querySelector('.pivot-panels-toolbar') : el('.pivot-panels-toolbar');
  if (toolbar) toolbar.style.display = 'flex';
  const chartPanel = st.container ? st.container.querySelector('.pivot-chart-panel') : el('.pivot-chart-panel');
  if (chartPanel) chartPanel.style.display = '';

  renderPivotChart(st);
}

/**
 * Returns the default chart display options object with sensible defaults
 * for titles, axes, data labels, error bars, gridlines, legend, trendlines, and Y-axis range.
 * @returns {Object} Default chart options
 */
function getDefaultChartOptions() {
  return {
    title: '',
    showTitle: true,
    xAxisTitle: '',
    yAxisTitle: '',
    showAxisTitles: true,
    showDataLabels: false,
    showErrorBars: false,
    showGridlines: true,
    showLegend: true,
    legendPosition: 'bottom',
    trendline: 'auto',
    showTrendR2: true,
    showTrendEquation: false,
    xLabelRotation: 0,
    yMin: '',
    yMax: ''
  };
}

/**
 * Opens a modal dialog for configuring chart display options. Renders form controls
 * for: title, axis titles, X-label rotation, Y-axis min/max, data labels, error bars,
 * gridlines, legend position, trendline type, R² display, and equation display.
 * On Apply, updates `st._pivotChartOptions` and re-renders the chart.
 * Uses overlay pattern with clone-free event delegation.
 * @param {Object} [st=_deps.state] - Relation state object
 */
function showPivotChartOptionsDialog(st = _deps.state) {
  const opts = st._pivotChartOptions || getDefaultChartOptions();

  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay';
  overlay.style.zIndex = '100001';

  const dialog = document.createElement('div');
  dialog.className = 'confirm-dialog pivot-chart-options-dialog';
  dialog.innerHTML = `
    <div class="dialog-header">
      <span class="dialog-title" data-i18n="relation.pivot.chart_options_title">${t('relation.pivot.chart_options_title')}</span>
      <button class="dialog-close" data-testid="button-chart-options-close">&times;</button>
    </div>
    <div class="dialog-body">
      <div class="chart-options-section">
        <div class="chart-options-section-title" data-i18n="relation.pivot.opt_title_section">${t('relation.pivot.opt_title_section')}</div>
        <div class="chart-options-row">
          <label><input type="checkbox" class="opt-show-title" ${opts.showTitle ? 'checked' : ''}> <span data-i18n="relation.pivot.opt_show_title">${t('relation.pivot.opt_show_title')}</span></label>
        </div>
        <div class="chart-options-row">
          <input type="text" class="opt-title" value="${escapeHtml(opts.title)}" placeholder="${t('relation.pivot.opt_auto_title')}" data-i18n-placeholder="relation.pivot.opt_auto_title">
        </div>
      </div>
      <div class="chart-options-section">
        <div class="chart-options-section-title" data-i18n="relation.pivot.opt_axes_section">${t('relation.pivot.opt_axes_section')}</div>
        <div class="chart-options-row">
          <label><input type="checkbox" class="opt-show-axis-titles" ${opts.showAxisTitles ? 'checked' : ''}> <span data-i18n="relation.pivot.opt_show_axis_titles">${t('relation.pivot.opt_show_axis_titles')}</span></label>
        </div>
        <div class="chart-options-row">
          <span style="font-size:var(--text-base);min-width:20px;">X:</span>
          <input type="text" class="opt-x-title" value="${escapeHtml(opts.xAxisTitle)}" placeholder="${t('relation.pivot.opt_auto')}" data-i18n-placeholder="relation.pivot.opt_auto">
        </div>
        <div class="chart-options-row">
          <span style="font-size:var(--text-base);min-width:20px;">Y:</span>
          <input type="text" class="opt-y-title" value="${escapeHtml(opts.yAxisTitle)}" placeholder="${t('relation.pivot.opt_auto')}" data-i18n-placeholder="relation.pivot.opt_auto">
        </div>
        <div class="chart-options-row">
          <span style="font-size:var(--text-base);min-width:70px;" data-i18n="relation.pivot.opt_x_rotation">${t('relation.pivot.opt_x_rotation')}</span>
          <select class="opt-x-rotation">
            <option value="0" ${opts.xLabelRotation === 0 ? 'selected' : ''}>0°</option>
            <option value="-45" ${opts.xLabelRotation === -45 ? 'selected' : ''}>-45°</option>
            <option value="-90" ${opts.xLabelRotation === -90 ? 'selected' : ''}>-90°</option>
          </select>
        </div>
        <div class="chart-options-row">
          <span style="font-size:var(--text-base);min-width:50px;" data-i18n="relation.pivot.opt_y_min">${t('relation.pivot.opt_y_min')}</span>
          <input type="number" class="opt-y-min" value="${opts.yMin}" placeholder="${t('relation.pivot.opt_auto')}" data-i18n-placeholder="relation.pivot.opt_auto" style="width:80px;">
          <span style="font-size:var(--text-base);min-width:50px;margin-left:8px;" data-i18n="relation.pivot.opt_y_max">${t('relation.pivot.opt_y_max')}</span>
          <input type="number" class="opt-y-max" value="${opts.yMax}" placeholder="${t('relation.pivot.opt_auto')}" data-i18n-placeholder="relation.pivot.opt_auto" style="width:80px;">
        </div>
      </div>
      <div class="chart-options-section">
        <div class="chart-options-section-title" data-i18n="relation.pivot.opt_data_section">${t('relation.pivot.opt_data_section')}</div>
        <div class="chart-options-row">
          <label><input type="checkbox" class="opt-data-labels" ${opts.showDataLabels ? 'checked' : ''}> <span data-i18n="relation.pivot.opt_show_data_labels">${t('relation.pivot.opt_show_data_labels')}</span></label>
        </div>
        <div class="chart-options-row">
          <label><input type="checkbox" class="opt-error-bars" ${opts.showErrorBars ? 'checked' : ''}> <span data-i18n="relation.pivot.opt_show_error_bars">${t('relation.pivot.opt_show_error_bars')}</span></label>
        </div>
        <div class="chart-options-row">
          <label><input type="checkbox" class="opt-gridlines" ${opts.showGridlines ? 'checked' : ''}> <span data-i18n="relation.pivot.opt_show_gridlines">${t('relation.pivot.opt_show_gridlines')}</span></label>
        </div>
      </div>
      <div class="chart-options-section">
        <div class="chart-options-section-title" data-i18n="relation.pivot.opt_legend_section">${t('relation.pivot.opt_legend_section')}</div>
        <div class="chart-options-row">
          <label><input type="checkbox" class="opt-show-legend" ${opts.showLegend ? 'checked' : ''}> <span data-i18n="relation.pivot.opt_show_legend">${t('relation.pivot.opt_show_legend')}</span></label>
          <select class="opt-legend-pos">
            <option value="top" ${opts.legendPosition === 'top' ? 'selected' : ''} data-i18n="relation.pivot.opt_top">${t('relation.pivot.opt_top')}</option>
            <option value="bottom" ${opts.legendPosition === 'bottom' ? 'selected' : ''} data-i18n="relation.pivot.opt_bottom">${t('relation.pivot.opt_bottom')}</option>
            <option value="left" ${opts.legendPosition === 'left' ? 'selected' : ''} data-i18n="relation.pivot.opt_left">${t('relation.pivot.opt_left')}</option>
            <option value="right" ${opts.legendPosition === 'right' ? 'selected' : ''} data-i18n="relation.pivot.opt_right">${t('relation.pivot.opt_right')}</option>
          </select>
        </div>
      </div>
      <div class="chart-options-section">
        <div class="chart-options-section-title" data-i18n="relation.pivot.opt_trendline_section">${t('relation.pivot.opt_trendline_section')}</div>
        <div class="chart-options-row">
          <select class="opt-trendline">
            <option value="auto" ${opts.trendline === 'auto' ? 'selected' : ''} data-i18n="relation.pivot.opt_trend_auto">${t('relation.pivot.opt_trend_auto')}</option>
            <option value="none" ${opts.trendline === 'none' ? 'selected' : ''} data-i18n="relation.pivot.opt_trend_none">${t('relation.pivot.opt_trend_none')}</option>
            <option value="linear" ${opts.trendline === 'linear' ? 'selected' : ''} data-i18n="relation.pivot.opt_trend_linear">${t('relation.pivot.opt_trend_linear')}</option>
            <option value="polynomial2" ${opts.trendline === 'polynomial2' ? 'selected' : ''} data-i18n="relation.pivot.opt_trend_poly2">${t('relation.pivot.opt_trend_poly2')}</option>
            <option value="polynomial3" ${opts.trendline === 'polynomial3' ? 'selected' : ''} data-i18n="relation.pivot.opt_trend_poly3">${t('relation.pivot.opt_trend_poly3')}</option>
            <option value="exponential" ${opts.trendline === 'exponential' ? 'selected' : ''} data-i18n="relation.pivot.opt_trend_exp">${t('relation.pivot.opt_trend_exp')}</option>
            <option value="logarithmic" ${opts.trendline === 'logarithmic' ? 'selected' : ''} data-i18n="relation.pivot.opt_trend_log">${t('relation.pivot.opt_trend_log')}</option>
          </select>
        </div>
        <div class="chart-options-row">
          <label><input type="checkbox" class="opt-show-trend-r2" ${opts.showTrendR2 ? 'checked' : ''}> <span data-i18n="relation.pivot.show_trend_r2">${t('relation.pivot.show_trend_r2')}</span></label>
        </div>
        <div class="chart-options-row">
          <label><input type="checkbox" class="opt-show-trend-equation" ${opts.showTrendEquation ? 'checked' : ''}> <span data-i18n="relation.pivot.opt_show_equation">${t('relation.pivot.opt_show_equation')}</span></label>
        </div>
      </div>
    </div>
    <div class="dialog-footer">
      <button class="btn btn-outline btn-sm opt-close-btn" data-i18n="relation.common.close">${t('relation.common.close')}</button>
      <button class="btn btn-primary btn-sm opt-apply-btn" data-i18n="relation.common.apply">${t('relation.common.apply')}</button>
    </div>
  `;

  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  const closeDialog = () => { overlay.remove(); };

  dialog.querySelector('.dialog-close').addEventListener('click', closeDialog);
  dialog.querySelector('.opt-close-btn').addEventListener('click', closeDialog);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeDialog(); });

  dialog.querySelector('.opt-apply-btn').addEventListener('click', () => {
    st._pivotChartOptions = {
      title: dialog.querySelector('.opt-title').value,
      showTitle: dialog.querySelector('.opt-show-title').checked,
      xAxisTitle: dialog.querySelector('.opt-x-title').value,
      yAxisTitle: dialog.querySelector('.opt-y-title').value,
      showAxisTitles: dialog.querySelector('.opt-show-axis-titles').checked,
      showDataLabels: dialog.querySelector('.opt-data-labels').checked,
      showErrorBars: dialog.querySelector('.opt-error-bars').checked,
      showGridlines: dialog.querySelector('.opt-gridlines').checked,
      showLegend: dialog.querySelector('.opt-show-legend').checked,
      legendPosition: dialog.querySelector('.opt-legend-pos').value,
      trendline: dialog.querySelector('.opt-trendline').value,
      showTrendR2: dialog.querySelector('.opt-show-trend-r2').checked,
      showTrendEquation: dialog.querySelector('.opt-show-trend-equation').checked,
      xLabelRotation: parseInt(dialog.querySelector('.opt-x-rotation').value),
      yMin: dialog.querySelector('.opt-y-min').value,
      yMax: dialog.querySelector('.opt-y-max').value
    };
    renderPivotChart(st);
    closeDialog();
  });
}

/**
 * Computes simple linear regression (y = mx + b) using least-squares method.
 * @param {Array<{x:number,y:number}>} points - Data points
 * @returns {{type:string, predict:function, m:number, b:number}|null} Trend object with predict function, or null if < 2 points or degenerate
 */
function trendLinearRegression(points) {
  const n = points.length;
  if (n < 2) return null;
  let sx = 0, sy = 0, sxy = 0, sx2 = 0;
  points.forEach(p => { sx += p.x; sy += p.y; sxy += p.x * p.y; sx2 += p.x * p.x; });
  const denom = n * sx2 - sx * sx;
  if (Math.abs(denom) < 1e-12) return null;
  const m = (n * sxy - sx * sy) / denom;
  const b = (sy - m * sx) / n;
  return { type: 'linear', predict: x => m * x + b, m, b };
}

/**
 * Computes polynomial regression of specified degree using normal equations solved
 * via Gaussian elimination with partial pivoting. Constructs the Vandermonde matrix
 * system A·c = B and solves for coefficient vector c.
 * @param {Array<{x:number,y:number}>} points - Data points
 * @param {number} degree - Polynomial degree (2 for quadratic, 3 for cubic, etc.)
 * @returns {{type:string, predict:function, coeffs:number[]}|null} Trend object, or null if insufficient points or singular matrix
 */
function trendPolynomial(points, degree) {
  const n = points.length;
  if (n <= degree) return null;
  const size = degree + 1;
  const A = [];
  const B = [];
  for (let i = 0; i < size; i++) {
    A[i] = [];
    for (let j = 0; j < size; j++) {
      let s = 0;
      points.forEach(p => { s += Math.pow(p.x, i + j); });
      A[i][j] = s;
    }
    let s = 0;
    points.forEach(p => { s += p.y * Math.pow(p.x, i); });
    B[i] = s;
  }
  for (let col = 0; col < size; col++) {
    let maxRow = col;
    for (let row = col + 1; row < size; row++) {
      if (Math.abs(A[row][col]) > Math.abs(A[maxRow][col])) maxRow = row;
    }
    [A[col], A[maxRow]] = [A[maxRow], A[col]];
    [B[col], B[maxRow]] = [B[maxRow], B[col]];
    if (Math.abs(A[col][col]) < 1e-12) return null;
    for (let row = col + 1; row < size; row++) {
      const factor = A[row][col] / A[col][col];
      for (let j = col; j < size; j++) A[row][j] -= factor * A[col][j];
      B[row] -= factor * B[col];
    }
  }
  const coeffs = new Array(size);
  for (let i = size - 1; i >= 0; i--) {
    let s = B[i];
    for (let j = i + 1; j < size; j++) s -= A[i][j] * coeffs[j];
    coeffs[i] = s / A[i][i];
  }
  return {
    type: 'polynomial' + degree,
    predict: x => { let y = 0; coeffs.forEach((c, i) => { y += c * Math.pow(x, i); }); return y; },
    coeffs
  };
}

/**
 * Computes exponential regression (y = a·e^(bx)) by taking log of positive y-values
 * and applying linear regression on the log-transformed data.
 * Filters out non-positive y-values before fitting.
 * @param {Array<{x:number,y:number}>} points - Data points
 * @returns {{type:string, predict:function, a:number, b:number}|null} Trend object, or null if < 2 positive-y points
 */
function trendExponential(points) {
  const filtered = points.filter(p => p.y > 0);
  if (filtered.length < 2) return null;
  const logPoints = filtered.map(p => ({ x: p.x, y: Math.log(p.y) }));
  const lr = trendLinearRegression(logPoints);
  if (!lr) return null;
  const a = Math.exp(lr.b);
  const b = lr.m;
  return { type: 'exponential', predict: x => a * Math.exp(b * x), a, b };
}

/**
 * Computes logarithmic regression (y = b·ln(x) + a) by taking log of positive x-values
 * and applying linear regression on the log-transformed x data.
 * Filters out non-positive x-values. Returns 0 for x ≤ 0 in predict function.
 * @param {Array<{x:number,y:number}>} points - Data points
 * @returns {{type:string, predict:function, a:number, b:number}|null} Trend object, or null if < 2 positive-x points
 */
function trendLogarithmic(points) {
  const filtered = points.filter(p => p.x > 0);
  if (filtered.length < 2) return null;
  const logPoints = filtered.map(p => ({ x: Math.log(p.x), y: p.y }));
  const lr = trendLinearRegression(logPoints);
  if (!lr) return null;
  return { type: 'logarithmic', predict: x => x > 0 ? lr.m * Math.log(x) + lr.b : 0, a: lr.b, b: lr.m };
}

/**
 * Computes the coefficient of determination (R²) for a prediction function against data points.
 * R² = 1 - (SS_res / SS_tot), clamped to [0, 1]. Returns 0 for degenerate cases
 * (< 2 points or zero total variance).
 * @param {Array<{x:number,y:number}>} points - Data points
 * @param {function(number):number} predictFn - Prediction function
 * @returns {number} R² value between 0 and 1
 */
function computeR2(points, predictFn) {
  const n = points.length;
  if (n < 2) return 0;
  const meanY = points.reduce((s, p) => s + p.y, 0) / n;
  let ssTot = 0, ssRes = 0;
  points.forEach(p => {
    ssTot += (p.y - meanY) ** 2;
    ssRes += (p.y - predictFn(p.x)) ** 2;
  });
  if (ssTot < 1e-12) return 0;
  return Math.max(0, 1 - ssRes / ssTot);
}

/**
 * Selects the best-fitting trendline from all candidate types (linear, poly2, poly3,
 * exponential, logarithmic) by comparing R² values. Returns null if best R² < 0.3
 * (poor fit threshold).
 * @param {Array<{x:number,y:number}>} points - Data points
 * @returns {Object|null} Best trendline object with `.r2` attached, or null
 */
function bestTrendline(points) {
  const candidates = [
    trendLinearRegression(points),
    trendPolynomial(points, 2),
    trendPolynomial(points, 3),
    trendExponential(points),
    trendLogarithmic(points)
  ].filter(Boolean);

  let best = null, bestR2 = -1;
  candidates.forEach(c => {
    const r2 = computeR2(points, c.predict);
    if (r2 > bestR2) { bestR2 = r2; best = c; }
  });
  if (bestR2 < 0.3) return null;
  return best ? { ...best, r2: bestR2 } : null;
}

/**
 * Returns a trendline of the specified type for the given data points.
 * Dispatches to the appropriate fitting function, or uses `bestTrendline` for 'auto'.
 * Attaches R² to the result.
 * @param {Array<{x:number,y:number}>} points - Data points
 * @param {string} type - Trendline type: 'none','auto','linear','polynomial2','polynomial3','exponential','logarithmic'
 * @returns {Object|null} Trendline object with `.predict`, `.r2`, etc., or null
 */
function getTrendlineForType(points, type) {
  if (type === 'none') return null;
  if (type === 'auto') return bestTrendline(points);
  let trend = null;
  if (type === 'linear') trend = trendLinearRegression(points);
  else if (type === 'polynomial2') trend = trendPolynomial(points, 2);
  else if (type === 'polynomial3') trend = trendPolynomial(points, 3);
  else if (type === 'exponential') trend = trendExponential(points);
  else if (type === 'logarithmic') trend = trendLogarithmic(points);
  if (trend) trend.r2 = computeR2(points, trend.predict);
  return trend;
}

/**
 * Formats a trendline's mathematical equation as a human-readable string.
 * Handles linear (y = mx + b), polynomial2/3, exponential (y = ae^(bx)),
 * and logarithmic (y = b·ln(x) + a) types. Uses adaptive precision formatting.
 * @param {Object} trend - Trendline object with `.type` and coefficients
 * @returns {string} Equation string, or empty string if unsupported type
 */
function getTrendlineEquation(trend) {
  if (!trend) return '';
  const fmt = (v) => {
    if (Math.abs(v) >= 100) return v.toFixed(1);
    if (Math.abs(v) >= 1) return v.toFixed(2);
    if (Math.abs(v) >= 0.01) return v.toFixed(4);
    return v.toExponential(2);
  };
  if (trend.type === 'linear') {
    return 'y = ' + fmt(trend.m) + 'x ' + (trend.b >= 0 ? '+ ' : '− ') + fmt(Math.abs(trend.b));
  }
  if (trend.type === 'polynomial2' && trend.coeffs) {
    const c = trend.coeffs;
    let eq = 'y = ' + fmt(c[2]) + 'x²';
    eq += (c[1] >= 0 ? ' + ' : ' − ') + fmt(Math.abs(c[1])) + 'x';
    eq += (c[0] >= 0 ? ' + ' : ' − ') + fmt(Math.abs(c[0]));
    return eq;
  }
  if (trend.type === 'polynomial3' && trend.coeffs) {
    const c = trend.coeffs;
    let eq = 'y = ' + fmt(c[3]) + 'x³';
    eq += (c[2] >= 0 ? ' + ' : ' − ') + fmt(Math.abs(c[2])) + 'x²';
    eq += (c[1] >= 0 ? ' + ' : ' − ') + fmt(Math.abs(c[1])) + 'x';
    eq += (c[0] >= 0 ? ' + ' : ' − ') + fmt(Math.abs(c[0]));
    return eq;
  }
  if (trend.type === 'exponential') {
    return 'y = ' + fmt(trend.a) + 'e^(' + fmt(trend.b) + 'x)';
  }
  if (trend.type === 'logarithmic') {
    return 'y = ' + fmt(trend.b) + 'ln(x) ' + (trend.a >= 0 ? '+ ' : '− ') + fmt(Math.abs(trend.a));
  }
  return '';
}

// Keep currencies in separate series regardless of which axis was selected.
// For a single non-monetary dimension use the categories as X labels on either axis.
export function pivotChartSeries(st, data) {
  const { aggregations, pivotData, stdDevData, currencyAxes } = data;
  const transpose = currencyAxes.includes('row') || (!data.hasRows && !currencyAxes.includes('col'));
  const categories = transpose ? data.colValuesArr : data.rowValuesArr;
  const columns = transpose ? data.rowValuesArr : data.colValuesArr;
  const rowLabel = transpose ? data.colLabel : data.rowLabel;
  const colLabel = transpose ? data.rowLabel : data.colLabel;
  const labels = transpose ? data.colLabels : data.rowLabels;
  const legends = transpose ? data.rowLabels : data.colLabels;
  const series = [];
  columns.forEach(key => {
    aggregations.forEach((agg, i) => {
      const read = grid => categories.map(cat => transpose ? grid[i][key][cat] : grid[i][cat][key]);
      const measure = agg.column !== null ? st.columnNames[agg.column] : '';
      const description = getAggLabels()[agg.aggregation] + (measure ? ' ' + t('relation.pivot.of_label') + ' ' + measure : '');
      const label = !colLabel ? description : (aggregations.length > 1 ? description + ' - ' : '') + legends[key];
      const values = read(pivotData);
      const stddevs = read(stdDevData);
      if (currencyAxes[i]) {
        const raw = read(data.rawData);
        raw.forEach((bucket, j) => { if (!bucket.length) values[j] = null; });
      }
      // Both sale and purchase currency can be selected with their own measures.
      // A measure whose unit varies along X needs one series per unit too.
      if (transpose && currencyAxes[i] === 'col') {
        values.forEach((v, j) => {
          if (v === null) return;
          series.push({ values: values.map((_, k) => j === k ? v : null), stddevs,
            label: label + ' - ' + labels[categories[j]], aggregation: agg.aggregation, colorIdx: series.length });
        });
      } else {
        series.push({ values, stddevs, label, aggregation: agg.aggregation, colorIdx: series.length });
      }
    });
  });
  return { series, rowValuesArr: categories.map(key => labels[key]), rowLabel, colLabel };
}

/**
 * Renders the pivot chart on a canvas element. Reads chart type, bar mode, and options
 * from the DOM and `st._pivotChartOptions`. Builds data series from `st._lastPivotData`,
 * then delegates to type-specific rendering: pie charts via `drawPieChart`, or
 * bar/horizontalBar/line/area via direct canvas drawing.
 *
 * Handles: DPI scaling, Y-axis auto-range with nice intervals, gridlines, axis labels
 * with rotation, grouped/stacked bar modes, line/area point rendering, data labels,
 * error bars (±1 stddev), trendline overlay with R²/equation labels, axis titles, and legend.
 *
 * Inner functions:
 * - `niceInterval`: computes aesthetically pleasing tick intervals for axis scales
 * - `toCanvasX`/`toCanvasY`: map data coordinates to canvas pixel coordinates
 *
 * @param {Object} [st=_deps.state] - Relation state object
 */
export function renderPivotChart(st = _deps.state) {
  const data = st._lastPivotData;
  if (!data) return;

  const chartPanel = st.container ? st.container.querySelector('.pivot-chart-panel') : el('.pivot-chart-panel');
  if (!chartPanel) return;

  const canvas = chartPanel.querySelector('.pivot-chart-canvas');
  if (!canvas) return;

  const opts = st._pivotChartOptions || getDefaultChartOptions();
  const chartTypeSelect = st.container ? st.container.querySelector('.pivot-chart-type') : el('.pivot-chart-type');
  const barModeSelect = st.container ? st.container.querySelector('.pivot-chart-bar-mode') : el('.pivot-chart-bar-mode');
  const chartType = chartTypeSelect?.value || 'bar';
  const mixed = data.grandTotals.includes(null);
  const barMode = mixed ? 'grouped' : barModeSelect?.value || 'grouped';
  if (barModeSelect) {
    barModeSelect.disabled = mixed;
    if (mixed) barModeSelect.value = 'grouped';
  }
  const barModeRow = st.container ? st.container.querySelector('.pivot-chart-bar-mode-row') : el('.pivot-chart-bar-mode-row');
  if (barModeRow) barModeRow.style.display = (chartType === 'bar' || chartType === 'horizontalBar') ? '' : 'none';

  const { series, rowValuesArr, rowLabel, colLabel } = pivotChartSeries(st, data);
  const hasRows = !!rowLabel, hasCols = !!colLabel;
  if (series.length === 0) return;

  const autoTitle = opts.title || (() => {
    if (series.length === 1) return series[0].label + (hasRows ? ' ' + t('relation.pivot.by_label') + ' ' + rowLabel : '');
    return (hasRows ? rowLabel : '') + (hasCols ? (hasRows ? ' × ' : '') + colLabel : '');
  })();

  const autoXTitle = opts.xAxisTitle || (hasRows ? rowLabel : t('relation.pivot.category_label'));
  const autoYTitle = opts.yAxisTitle || (series.length === 1 ? series[0].label : t('relation.pivot.value_label'));

  const dpr = window.devicePixelRatio || 1;
  const containerWidth = chartPanel.clientWidth || 800;
  const displayWidth = containerWidth;
  const displayHeight = 500;
  canvas.style.width = displayWidth + 'px';
  canvas.style.height = displayHeight + 'px';
  canvas.width = displayWidth * dpr;
  canvas.height = displayHeight * dpr;

  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, displayWidth, displayHeight);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, displayWidth, displayHeight);

  if (mixed) {
    ctx.fillStyle = '#92400e';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t('relation.pivot.mixed_currency'), displayWidth / 2, 44, displayWidth - 12);
    // A pie needs a common total, which is undefined across currencies.
    if (chartType === 'pie') return;
  }
  if (chartType === 'pie') {
    drawPieChart(ctx, displayWidth, displayHeight, series, rowValuesArr, opts, autoTitle);
    return;
  }

  let marginTop = 60, marginRight = 30, marginBottom = 80, marginLeft = 70;
  if (opts.xLabelRotation === -45) marginBottom = 110;
  if (opts.xLabelRotation === -90) marginBottom = 130;
  if (opts.showLegend && opts.legendPosition === 'bottom') marginBottom += 30;
  if (opts.showLegend && opts.legendPosition === 'top') marginTop += 30;
  if (opts.showLegend && opts.legendPosition === 'right') marginRight += 120;
  if (opts.showLegend && opts.legendPosition === 'left') marginLeft += 120;

  const isHorizontal = chartType === 'horizontalBar';
  const chartW = displayWidth - marginLeft - marginRight;
  const chartH = displayHeight - marginTop - marginBottom;

  if (opts.showTitle && autoTitle) {
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(autoTitle, displayWidth / 2, 24);
  }

  let allVals = [];
  series.forEach(s => s.values.forEach(v => { if (typeof v === 'number' && isFinite(v)) allVals.push(v); }));
  if (barMode === 'stacked' && (chartType === 'bar' || chartType === 'horizontalBar')) {
    allVals = [];
    rowValuesArr.forEach((rv, ri) => {
      let stackPos = 0, stackNeg = 0;
      series.forEach(s => {
        const v = s.values[ri] || 0;
        if (v >= 0) stackPos += v; else stackNeg += v;
      });
      allVals.push(stackPos, stackNeg);
    });
  }

  let yMin = opts.yMin !== '' ? parseFloat(opts.yMin) : Math.min(0, ...allVals);
  let yMax = opts.yMax !== '' ? parseFloat(opts.yMax) : Math.max(0, ...allVals);
  if (yMin === yMax) { yMax = yMin + 1; }
  const yRange = yMax - yMin;
  const yPad = yRange * 0.1;
  if (opts.yMin === '') yMin -= yPad;
  if (opts.yMax === '') yMax += yPad;

  function niceInterval(range, maxTicks) {
    const rough = range / maxTicks;
    const mag = Math.pow(10, Math.floor(Math.log10(rough)));
    const residual = rough / mag;
    let nice;
    if (residual <= 1.5) nice = 1; else if (residual <= 3) nice = 2; else if (residual <= 7) nice = 5; else nice = 10;
    return nice * mag;
  }

  const yInterval = niceInterval(yMax - yMin, 8);
  const yTickStart = Math.ceil(yMin / yInterval) * yInterval;

  function toCanvasX(idx) { return marginLeft + (idx + 0.5) * (chartW / rowValuesArr.length); }
  function toCanvasY(val) { return marginTop + chartH - ((val - yMin) / (yMax - yMin)) * chartH; }

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  if (!isHorizontal) {
    ctx.beginPath();
    ctx.moveTo(marginLeft, marginTop + chartH);
    ctx.lineTo(marginLeft + chartW, marginTop + chartH);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(marginLeft, marginTop);
    ctx.lineTo(marginLeft, marginTop + chartH);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(marginLeft, marginTop);
    ctx.lineTo(marginLeft, marginTop + chartH);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(marginLeft, marginTop + chartH);
    ctx.lineTo(marginLeft + chartW, marginTop + chartH);
    ctx.stroke();
  }

  if (opts.showGridlines) {
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#e2e8f0';
    if (!isHorizontal) {
      for (let y = yTickStart; y <= yMax; y += yInterval) {
        const cy = toCanvasY(y);
        ctx.beginPath(); ctx.moveTo(marginLeft, cy); ctx.lineTo(marginLeft + chartW, cy); ctx.stroke();
      }
    } else {
      const xInterval = niceInterval(yMax - yMin, 8);
      for (let x = yTickStart; x <= yMax; x += xInterval) {
        const cx = marginLeft + ((x - yMin) / (yMax - yMin)) * chartW;
        ctx.beginPath(); ctx.moveTo(cx, marginTop); ctx.lineTo(cx, marginTop + chartH); ctx.stroke();
      }
    }
    ctx.setLineDash([]);
  }

  ctx.fillStyle = '#64748b';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'right';
  if (!isHorizontal) {
    for (let y = yTickStart; y <= yMax; y += yInterval) {
      const cy = toCanvasY(y);
      ctx.fillText(y % 1 === 0 ? String(y) : y.toFixed(1), marginLeft - 6, cy + 4);
      ctx.beginPath(); ctx.moveTo(marginLeft - 3, cy); ctx.lineTo(marginLeft, cy); ctx.strokeStyle = '#94a3b8'; ctx.stroke();
    }
  } else {
    for (let x = yTickStart; x <= yMax; x += yInterval) {
      const cx = marginLeft + ((x - yMin) / (yMax - yMin)) * chartW;
      ctx.textAlign = 'center';
      ctx.fillText(x % 1 === 0 ? String(x) : x.toFixed(1), cx, marginTop + chartH + 16);
    }
  }

  const rotation = (opts.xLabelRotation || 0) * Math.PI / 180;
  ctx.fillStyle = '#64748b';
  ctx.font = '11px sans-serif';
  if (!isHorizontal) {
    rowValuesArr.forEach((rv, i) => {
      const x = toCanvasX(i);
      const y = marginTop + chartH + 14;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.textAlign = rotation ? 'right' : 'center';
      ctx.textBaseline = 'middle';
      const maxLen = 20;
      const label = rv.length > maxLen ? rv.substring(0, maxLen) + '...' : rv;
      ctx.fillText(label, 0, 0);
      ctx.restore();
    });
  } else {
    ctx.textAlign = 'right';
    rowValuesArr.forEach((rv, i) => {
      const y = marginTop + (i + 0.5) * (chartH / rowValuesArr.length);
      const maxLen = 15;
      const label = rv.length > maxLen ? rv.substring(0, maxLen) + '...' : rv;
      ctx.fillText(label, marginLeft - 6, y + 4);
    });
  }

  if (chartType === 'bar' || chartType === 'horizontalBar') {
    const numCategories = rowValuesArr.length;
    const numSeries = series.length;

    if (!isHorizontal) {
      const catWidth = chartW / numCategories;
      const gap = catWidth * 0.15;
      const barAreaWidth = catWidth - gap * 2;

      if (barMode === 'grouped') {
        const barW = barAreaWidth / numSeries;
        series.forEach((s, si) => {
          ctx.fillStyle = seriesColor(s.colorIdx);
          s.values.forEach((v, ri) => {
            if (typeof v !== 'number' || !isFinite(v)) return;
            const x = marginLeft + ri * catWidth + gap + si * barW;
            const barTop = toCanvasY(Math.max(v, 0));
            const barBottom = toCanvasY(Math.min(v, 0));
            const barHeight = barBottom - barTop;
            ctx.fillRect(x, barTop, barW - 1, barHeight);

            if (opts.showDataLabels) {
              ctx.fillStyle = '#1e293b';
              ctx.font = '10px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(formatPivotNumber(v, s.aggregation), x + barW / 2, barTop - 4);
              ctx.fillStyle = seriesColor(s.colorIdx);
            }

            if (opts.showErrorBars && s.stddevs[ri] > 0) {
              const sd = s.stddevs[ri];
              const cx = x + barW / 2;
              const top = toCanvasY(v + sd);
              const bot = toCanvasY(v - sd);
              ctx.strokeStyle = '#1e293b';
              ctx.lineWidth = 1.5;
              ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, bot); ctx.stroke();
              ctx.beginPath(); ctx.moveTo(cx - 3, top); ctx.lineTo(cx + 3, top); ctx.stroke();
              ctx.beginPath(); ctx.moveTo(cx - 3, bot); ctx.lineTo(cx + 3, bot); ctx.stroke();
              ctx.lineWidth = 1;
            }
          });
        });
      } else {
        rowValuesArr.forEach((rv, ri) => {
          let stackPos = 0, stackNeg = 0;
          series.forEach((s, si) => {
            const v = s.values[ri] || 0;
            ctx.fillStyle = seriesColor(s.colorIdx);
            const x = marginLeft + ri * catWidth + gap;
            if (v >= 0) {
              const barTop = toCanvasY(stackPos + v);
              const barBottom = toCanvasY(stackPos);
              ctx.fillRect(x, barTop, barAreaWidth, barBottom - barTop);
              stackPos += v;
            } else {
              const barTop = toCanvasY(stackNeg);
              const barBottom = toCanvasY(stackNeg + v);
              ctx.fillRect(x, barBottom, barAreaWidth, barTop - barBottom);
              stackNeg += v;
            }
          });
        });
      }
    } else {
      const catHeight = chartH / numCategories;
      const gap = catHeight * 0.15;
      const barAreaH = catHeight - gap * 2;

      if (barMode === 'grouped') {
        const barH = barAreaH / numSeries;
        series.forEach((s, si) => {
          ctx.fillStyle = seriesColor(s.colorIdx);
          s.values.forEach((v, ri) => {
            if (typeof v !== 'number' || !isFinite(v)) return;
            const y = marginTop + ri * catHeight + gap + si * barH;
            const barLeft = marginLeft;
            const barRight = marginLeft + ((v - yMin) / (yMax - yMin)) * chartW;
            ctx.fillRect(barLeft, y, barRight - barLeft, barH - 1);

            if (opts.showDataLabels) {
              ctx.fillStyle = '#1e293b';
              ctx.font = '10px sans-serif';
              ctx.textAlign = 'left';
              ctx.fillText(formatPivotNumber(v, s.aggregation), barRight + 4, y + barH / 2 + 4);
              ctx.fillStyle = seriesColor(s.colorIdx);
            }
          });
        });
      } else {
        rowValuesArr.forEach((rv, ri) => {
          let stack = 0;
          series.forEach((s, si) => {
            const v = s.values[ri] || 0;
            ctx.fillStyle = seriesColor(s.colorIdx);
            const y = marginTop + ri * catHeight + gap;
            const x0 = marginLeft + ((stack - yMin) / (yMax - yMin)) * chartW;
            const x1 = marginLeft + ((stack + v - yMin) / (yMax - yMin)) * chartW;
            ctx.fillRect(x0, y, x1 - x0, barAreaH);
            stack += v;
          });
        });
      }
    }
  }

  if (chartType === 'line' || chartType === 'area') {
    series.forEach((s, si) => {
      const color = seriesColor(s.colorIdx);
      const points = [];
      s.values.forEach((v, ri) => {
        if (typeof v === 'number' && isFinite(v)) {
          points.push({ ri, x: toCanvasX(ri), y: toCanvasY(v), val: v });
        }
      });
      if (points.length === 0) return;

      if (chartType === 'area') {
        ctx.fillStyle = color + '33';
        ctx.beginPath();
        ctx.moveTo(points[0].x, toCanvasY(Math.max(yMin, 0)));
        points.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.lineTo(points[points.length - 1].x, toCanvasY(Math.max(yMin, 0)));
        ctx.closePath();
        ctx.fill();
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      points.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      ctx.stroke();

      points.forEach(p => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();

        if (opts.showDataLabels) {
          ctx.fillStyle = '#1e293b';
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(formatPivotNumber(p.val, s.aggregation), p.x, p.y - 8);
        }

        if (opts.showErrorBars) {
          const sd = s.stddevs[p.ri] || 0;
          if (sd > 0) {
            const top = toCanvasY(p.val + sd);
            const bot = toCanvasY(p.val - sd);
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(p.x, top); ctx.lineTo(p.x, bot); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(p.x - 3, top); ctx.lineTo(p.x + 3, top); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(p.x - 3, bot); ctx.lineTo(p.x + 3, bot); ctx.stroke();
            ctx.lineWidth = 2;
            ctx.strokeStyle = color;
          }
        }
      });
    });
  }

  if (opts.trendline !== 'none' && (chartType === 'bar' || chartType === 'line' || chartType === 'area')) {
    series.forEach((s, si) => {
      const pts = s.values.map((v, i) => ({ x: i, y: v })).filter(p => typeof p.y === 'number' && isFinite(p.y));
      if (pts.length < 2) return;
      const trend = getTrendlineForType(pts, opts.trendline);
      if (!trend) return;

      const color = seriesColor(s.colorIdx);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (let step = 0; step <= 50; step++) {
        const x = (step / 50) * (rowValuesArr.length - 1);
        const y = trend.predict(x);
        const cx = toCanvasX(x);
        const cy = toCanvasY(y);
        if (step === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      const labelParts = [];
      if (opts.showTrendR2 && trend.r2 !== undefined) {
        labelParts.push('R²=' + trend.r2.toFixed(3));
      }
      if (opts.showTrendEquation) {
        const eq = getTrendlineEquation(trend);
        if (eq) labelParts.push(eq);
      }
      if (labelParts.length > 0) {
        ctx.fillStyle = color;
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'left';
        const lx = toCanvasX(rowValuesArr.length - 1) + 4;
        const ly = toCanvasY(trend.predict(rowValuesArr.length - 1));
        const startX = Math.min(lx, displayWidth - marginRight - 120);
        labelParts.forEach((part, i) => {
          ctx.fillText(part, startX, Math.max(ly + i * 14, marginTop + 12 + i * 14));
        });
      }
    });
  }

  if (opts.showAxisTitles) {
    ctx.fillStyle = '#475569';
    ctx.font = '12px sans-serif';
    if (!isHorizontal) {
      ctx.textAlign = 'center';
      ctx.fillText(autoXTitle, marginLeft + chartW / 2, displayHeight - (opts.showLegend && opts.legendPosition === 'bottom' ? 40 : 10));
      ctx.save();
      ctx.translate(14, marginTop + chartH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillText(autoYTitle, 0, 0);
      ctx.restore();
    } else {
      ctx.textAlign = 'center';
      ctx.fillText(autoYTitle, marginLeft + chartW / 2, displayHeight - (opts.showLegend && opts.legendPosition === 'bottom' ? 40 : 10));
      ctx.save();
      ctx.translate(14, marginTop + chartH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillText(autoXTitle, 0, 0);
      ctx.restore();
    }
  }

  if (opts.showLegend && series.length > 0) {
    drawLegend(ctx, series, opts.legendPosition, marginLeft, marginTop, chartW, chartH, displayWidth, displayHeight);
  }
}

/**
 * Renders a pie chart on the canvas context. Draws slices proportional to values
 * in the first series, with percentage labels inside slices (when angle > 0.15 rad).
 * Always shows data labels regardless of `opts.showDataLabels` due to `|| true` condition.
 * Draws white stroke between slices for visual separation. Delegates legend to `drawLegend`.
 *
 * Issue: condition `if (opts.showDataLabels || true)` makes the option ineffective.
 *
 * @param {CanvasRenderingContext2D} ctx - Canvas 2D context
 * @param {number} w - Canvas display width
 * @param {number} h - Canvas display height
 * @param {Array} series - Data series array (uses first series' values)
 * @param {string[]} labels - Category labels for legend
 * @param {Object} opts - Chart display options
 * @param {string} title - Chart title text
 */
function drawPieChart(ctx, w, h, series, labels, opts, title) {
  if (opts.showTitle && title) {
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, w / 2, 24);
  }

  const vals = series[0]?.values || [];
  const total = vals.reduce((s, v) => s + Math.max(0, v || 0), 0);
  if (total === 0) return;

  const cx = w / 2;
  const cy = h / 2 + 10;
  const radius = Math.min(w, h) / 2 - 60;
  let startAngle = -Math.PI / 2;

  vals.forEach((v, i) => {
    if (!v || v <= 0) return;
    const sliceAngle = (v / total) * Math.PI * 2;
    const color = seriesColor(i);

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    const midAngle = startAngle + sliceAngle / 2;
    const pct = (v / total * 100).toFixed(1) + '%';
    const labelR = radius * 0.7;
    const lx = cx + Math.cos(midAngle) * labelR;
    const ly = cy + Math.sin(midAngle) * labelR;

    if (opts.showDataLabels || true) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (sliceAngle > 0.15) ctx.fillText(pct, lx, ly);
    }

    startAngle += sliceAngle;
  });

  if (opts.showLegend) {
    const legendItems = labels.map((l, i) => ({ label: l, colorIdx: i }));
    drawLegend(ctx, legendItems, opts.legendPosition || 'bottom', 0, 0, w, h, w, h);
  }
}

/**
 * Draws a color-coded legend on the canvas at the specified position.
 * Supports four positions: bottom (horizontal), top (horizontal), right (vertical),
 * and left/default (vertical). Each item gets a colored box and text label.
 * @param {CanvasRenderingContext2D} ctx - Canvas 2D context
 * @param {Array<{label?:string, colorIdx?:number}>} items - Legend items
 * @param {string} position - Legend position: 'bottom', 'top', 'right', or 'left'
 * @param {number} ml - Margin left
 * @param {number} mt - Margin top
 * @param {number} cw - Chart width
 * @param {number} ch - Chart height
 * @param {number} dw - Display width
 * @param {number} dh - Display height
 */
function drawLegend(ctx, items, position, ml, mt, cw, ch, dw, dh) {
  ctx.font = '11px sans-serif';
  const itemHeight = 16;
  const boxSize = 10;
  const padding = 6;

  if (position === 'bottom') {
    let x = ml + 10;
    const y = dh - 16;
    items.forEach((s, i) => {
      const label = s.label || '';
      const textW = ctx.measureText(label).width;
      ctx.fillStyle = seriesColor((s.colorIdx || i));
      ctx.fillRect(x, y - boxSize, boxSize, boxSize);
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'left';
      ctx.fillText(label, x + boxSize + 4, y);
      x += boxSize + textW + 16;
    });
  } else if (position === 'top') {
    let x = ml + 10;
    const y = mt - 6;
    items.forEach((s, i) => {
      const label = s.label || '';
      const textW = ctx.measureText(label).width;
      ctx.fillStyle = seriesColor((s.colorIdx || i));
      ctx.fillRect(x, y - boxSize, boxSize, boxSize);
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'left';
      ctx.fillText(label, x + boxSize + 4, y);
      x += boxSize + textW + 16;
    });
  } else if (position === 'right') {
    const x = ml + cw + 20;
    items.forEach((s, i) => {
      const y = mt + 10 + i * itemHeight;
      const label = s.label || '';
      ctx.fillStyle = seriesColor((s.colorIdx || i));
      ctx.fillRect(x, y, boxSize, boxSize);
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'left';
      ctx.fillText(label, x + boxSize + 4, y + boxSize);
    });
  } else {
    let y = mt + 10;
    items.forEach((s, i) => {
      const label = s.label || '';
      ctx.fillStyle = seriesColor((s.colorIdx || i));
      ctx.fillRect(ml - 110, y, boxSize, boxSize);
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'left';
      ctx.fillText(label, ml - 96, y + boxSize);
      y += itemHeight;
    });
  }
}

/**
 * Encodes a canvas as a GIF89a image using LZW compression.
 * Extracts pixel data, builds a 256-color palette (first 256 unique colors found,
 * with nearest-color fallback for overflow), creates indexed pixel array, then
 * performs LZW compression with variable-length codes (9-12 bits) and table resets
 * at 4096 entries. Assembles the full GIF binary structure including header,
 * logical screen descriptor, global color table, image descriptor, and trailer.
 *
 * Performance note: uses string-concatenation keys in LZW dictionary, which may be
 * slow for large images. A numeric hashing approach would be faster.
 *
 * Inner functions:
 * - `nearestColor(r,g,b)`: finds closest palette entry by Euclidean RGB distance
 * - `lzwCompress(indices)`: LZW-encodes indexed pixel array with variable code sizes (9-12 bits)
 *   - `writeBits(code, bits)`: packs variable-length codes into a byte stream buffer
 *
 * @param {HTMLCanvasElement} canvas - Source canvas element
 * @returns {Uint8Array} GIF binary data
 */
function encodeGif(canvas) {
  const ctx = canvas.getContext('2d');
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = imgData.data;
  const w = canvas.width;
  const h = canvas.height;

  const colorMap = new Map();
  const palette = [];
  for (let i = 0; i < pixels.length; i += 4) {
    const key = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2];
    if (!colorMap.has(key)) {
      colorMap.set(key, (colorMap.size < 256) ? colorMap.size : 0);
      if (palette.length < 256) palette.push([pixels[i], pixels[i + 1], pixels[i + 2]]);
    }
  }

  while (palette.length < 256) palette.push([0, 0, 0]);

  function nearestColor(r, g, b) {
    const key = (r << 16) | (g << 8) | b;
    if (colorMap.has(key) && colorMap.get(key) < 256) return colorMap.get(key);
    let best = 0, bestDist = Infinity;
    for (let i = 0; i < 256; i++) {
      const dr = r - palette[i][0], dg = g - palette[i][1], db = b - palette[i][2];
      const d = dr * dr + dg * dg + db * db;
      if (d < bestDist) { bestDist = d; best = i; }
    }
    return best;
  }

  const indexedPixels = new Uint8Array(w * h);
  for (let i = 0, j = 0; i < pixels.length; i += 4, j++) {
    indexedPixels[j] = nearestColor(pixels[i], pixels[i + 1], pixels[i + 2]);
  }

  const minCodeSize = 8;
  const clearCode = 256;
  const eoiCode = 257;

  function lzwCompress(indices) {
    const output = [];
    let codeSize = minCodeSize + 1;
    let nextCode = eoiCode + 1;
    const table = new Map();
    for (let i = 0; i < clearCode; i++) table.set(String(i), i);

    let buffer = 0, bitsInBuffer = 0;
    const bytes = [];

    function writeBits(code, bits) {
      buffer |= (code << bitsInBuffer);
      bitsInBuffer += bits;
      while (bitsInBuffer >= 8) {
        bytes.push(buffer & 0xff);
        buffer >>= 8;
        bitsInBuffer -= 8;
      }
    }

    writeBits(clearCode, codeSize);
    let current = String(indices[0]);

    for (let i = 1; i < indices.length; i++) {
      const next = current + ',' + indices[i];
      if (table.has(next)) {
        current = next;
      } else {
        writeBits(table.get(current), codeSize);
        if (nextCode < 4096) {
          table.set(next, nextCode++);
          if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
        } else {
          writeBits(clearCode, codeSize);
          table.clear();
          for (let k = 0; k < clearCode; k++) table.set(String(k), k);
          nextCode = eoiCode + 1;
          codeSize = minCodeSize + 1;
        }
        current = String(indices[i]);
      }
    }
    writeBits(table.get(current), codeSize);
    writeBits(eoiCode, codeSize);
    if (bitsInBuffer > 0) bytes.push(buffer & 0xff);
    return bytes;
  }

  const compressed = lzwCompress(indexedPixels);

  const parts = [];

  parts.push(0x47, 0x49, 0x46, 0x38, 0x39, 0x61);

  parts.push(w & 0xff, (w >> 8) & 0xff);
  parts.push(h & 0xff, (h >> 8) & 0xff);
  parts.push(0xf7, 0x00, 0x00);

  for (let i = 0; i < 256; i++) {
    parts.push(palette[i][0], palette[i][1], palette[i][2]);
  }

  parts.push(0x2c);
  parts.push(0, 0, 0, 0);
  parts.push(w & 0xff, (w >> 8) & 0xff);
  parts.push(h & 0xff, (h >> 8) & 0xff);
  parts.push(0x00);

  parts.push(minCodeSize);
  let pos = 0;
  while (pos < compressed.length) {
    const chunk = Math.min(255, compressed.length - pos);
    parts.push(chunk);
    for (let i = 0; i < chunk; i++) parts.push(compressed[pos++]);
  }
  parts.push(0x00);

  parts.push(0x3b);

  return new Uint8Array(parts);
}

/**
 * Downloads the current pivot chart as a PNG image file. Locates the chart canvas
 * within the chart panel and triggers a browser download via a temporary anchor element.
 *
 * Issue: the `format` parameter is accepted but ignored — always exports as PNG.
 * The `encodeGif` function exists but is never called from here.
 *
 * @param {Object} st - Relation state object
 * @param {string} format - Intended export format (currently unused, always PNG)
 */
export function downloadPivotChart(st, format) {
  const chartPanel = st.container ? st.container.querySelector('.pivot-chart-panel') : el('.pivot-chart-panel');
  if (!chartPanel) return;
  const canvas = chartPanel.querySelector('.pivot-chart-canvas');
  if (!canvas) { showToast(t('relation.toast.no_chart'), 'warning'); return; }

  const link = document.createElement('a');
  link.download = 'pivot-chart.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}
