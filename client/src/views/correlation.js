/**
 * @file correlation.js — Pairwise correlation analysis module.
 *
 * Provides a comprehensive suite of bivariate statistical methods:
 *   - Pearson product-moment correlation (linear, numeric)
 *   - Spearman rank correlation (monotonic, robust to outliers)
 *   - Kendall's Tau (ordinal, small samples)
 *   - Phi coefficient (2×2 binary association)
 *   - Point-biserial correlation (binary × continuous)
 *   - Cramér's V (categorical × categorical via chi-squared)
 *   - Eta squared (categorical × numeric ANOVA effect size)
 *   - Mutual information (general dependence, information-theoretic)
 *   - Distance correlation (detects non-linear dependence)
 *   - Polyserial / polychoric (ordinal × continuous / ordinal × ordinal)
 *   - Chatterjee's Xi (functional dependence)
 *   - Cosine similarity (vector angle, not mean-centered)
 *   - Jaccard index (set overlap / binary similarity)
 *
 * Single pairs and the all-pairs accordion share one calculation path.
 */
import { analysisColumns, completeCases, constant, sampleText, pearson } from '../core/analysis-columns.js';
import { escapeHtml } from '../core/utils.js';
import { getUiState, getSortedIndices } from '../core/state.js';

let _deps = {};

/**
 * Injects external dependencies required by this module.
 * Called once during application bootstrap from the main relation-builder.
 * @param {Object} deps - Dependency bag containing el, getAtt, state, etc.
 */
export function setCorrelationDeps(deps) {
  _deps = deps;
}

/** @private Shortcut — queries a DOM element via the injected `el` helper. */
function el(selector, st) { return _deps.el(selector, st); }
/** @private Shortcut — translates a key via the global `t()` i18n function. */
function t(key) { return (window.t || function(x) { return x; })(key); }
/** @private Shortcut — translates a key with interpolation variables via global `tf()`. */
function tf(key, vars) { return (window.tf || function(x) { return x; })(key, vars); }
/**
 * Initialises the correlation analysis UI panel.
 * Populates the X / Y column dropdowns with eligible columns (numeric, categorical, temporal),
 * and wires up "Calculate" and "Analyze All" buttons.
 * Displays an empty-data message when items are absent.
 *
 * Pattern: cloneNode + replaceChild is used to remove previous event listeners before re-binding.
 *
 * @param {Object} [st=_deps.state] - Relation state object.
 */
export function initCorrelationConfig(st = _deps.state) {
  const corrView = st.container ? st.container.querySelector('.view-analysis .analysis-pairwise') : el('.view-analysis .analysis-pairwise');
  if (!corrView) return;

  // Check for empty items
  const corrResult = corrView.querySelector('.correlation-result');
  if (!st.relation || !st.relation.items || st.relation.items.length === 0) {
    if (corrResult) {
      corrResult.innerHTML = '<p class="text-muted-foreground text-center py-8">' + t('relation.analysis.no_data_corr_calc') + '</p>';
    }
    return;
  }

  const cols = analysisColumns(st, _deps);

  const xSelect = corrView.querySelector('.corr-col-x');
  const ySelect = corrView.querySelector('.corr-col-y');

  if (!xSelect || !ySelect) return;

  let options = '<option value="">' + t('relation.analysis.select_column_placeholder') + '</option>';
  cols.forEach(c => {
    const typeLabel = c.effectiveType === 'numeric' ? t('relation.analysis.numeric') :
      c.effectiveType === 'temporal' ? t('relation.analysis.temporal') : t('relation.analysis.categorical');
    options += `<option value="${c.idx}">${escapeHtml(c.label)} (${typeLabel})</option>`;
  });

  xSelect.innerHTML = options;
  ySelect.innerHTML = options;

  const method = corrView.querySelector('.corr-method');
  if (method && corrResult) {
    const hint = corrView.querySelector('.analysis-minimum') || document.createElement('p');
    hint.className = 'analysis-minimum text-muted-foreground';
    corrResult.before(hint);
    method.onchange = () => { hint.textContent = minimumText(method.value); };
    method.onchange();
  }
  const calcBtn = corrView.querySelector('.btn-calculate-corr');
  if (calcBtn) {
    const newBtn = calcBtn.cloneNode(true);
    calcBtn.parentNode.replaceChild(newBtn, calcBtn);
    newBtn.addEventListener('click', () => calculateCorrelation(st));
  }

  const allBtn = corrView.querySelector('.btn-corr-all');
  if (allBtn) {
    const newBtn = allBtn.cloneNode(true);
    allBtn.parentNode.replaceChild(newBtn, allBtn);
    newBtn.addEventListener('click', () => analyzeAllPairs(st));
  }

}

/**
 * Computes fractional ranks for an array of numeric values (average-rank tie-breaking).
 * Groups of tied values share the mean of their positional ranks.
 *
 * @param {number[]} arr - Input values.
 * @returns {number[]} Array of ranks (1-based, fractional for ties).
 */
function corrHelperRank(arr) {
  const sorted = arr.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array(arr.length);
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j < sorted.length && sorted[j].v === sorted[i].v) j++;
    const avgRank = (i + 1 + j) / 2;
    for (let k = i; k < j; k++) ranks[sorted[k].i] = avgRank;
    i = j;
  }
  return ranks;
}

/**
 * Standard normal probability density function φ(x).
 * @param {number} x - Z-score.
 * @returns {number} Density value.
 */
function corrHelperNormalPdf(x) {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

/**
 * Approximate inverse of the standard normal CDF (quantile function).
 * Uses the rational approximation by Abramowitz & Stegun (26.2.23).
 * Accuracy is moderate — suitable for ranking-based normality transforms, not high-precision work.
 *
 * @param {number} p - Cumulative probability in (0, 1).
 * @returns {number} Approximate z-score.
 */
function corrHelperNormalInvApprox(p) {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  if (p === 0.5) return 0;
  const a = p < 0.5 ? p : 1 - p;
  const t = Math.sqrt(-2 * Math.log(a));
  const c0 = 2.515517, c1 = 0.802853, c2 = 0.010328;
  const d1 = 1.432788, d2 = 0.189269, d3 = 0.001308;
  let x = t - (c0 + c1 * t + c2 * t * t) / (1 + d1 * t + d2 * t * t + d3 * t * t * t);
  return p < 0.5 ? -x : x;
}

/**
 * Maps a [0, 1] association magnitude to a translated strength label.
 * Thresholds: ≥0.5 strong, ≥0.3 moderate, ≥0.1 weak, ≥0.05 very weak, else no association.
 *
 * @param {number} v - Unsigned association value (e.g., Cramér's V, eta²).
 * @returns {string} Translated strength descriptor.
 */
function corrHelperStrength01(v) {
  if (v >= 0.5) return t('relation.analysis.strong');
  if (v >= 0.3) return t('relation.analysis.moderate');
  if (v >= 0.1) return t('relation.analysis.weak');
  if (v >= 0.05) return t('relation.analysis.very_weak');
  return t('relation.analysis.no_association');
}

/**
 * Maps a [-1, 1] signed correlation value to a translated strength label.
 * Uses absolute value with thresholds: ≥0.9 very strong … ≥0.1 very weak, else no correlation.
 *
 * @param {number} v - Signed correlation coefficient.
 * @returns {string} Translated strength descriptor.
 */
function corrHelperStrengthSigned(v) {
  const a = Math.abs(v);
  if (a >= 0.9) return t('relation.analysis.very_strong');
  if (a >= 0.7) return t('relation.analysis.strong');
  if (a >= 0.5) return t('relation.analysis.moderate');
  if (a >= 0.3) return t('relation.analysis.weak');
  if (a >= 0.1) return t('relation.analysis.very_weak');
  return t('relation.analysis.no_correlation');
}

/**
 * Returns a CSS class name indicating sign/direction for signed correlation values.
 * Positive (>0.1) → 'correlation-positive', negative (<-0.1) → 'correlation-negative', else neutral.
 *
 * @param {number} v - Signed correlation value.
 * @returns {string} CSS class name.
 */
function corrHelperColorClass(v) {
  return v > 0.1 ? 'correlation-positive' : v < -0.1 ? 'correlation-negative' : 'correlation-neutral';
}

/**
 * Returns a CSS class name for unsigned [0,1] association values.
 * ≥0.3 → positive, ≥0.1 → neutral, else neutral.
 * Note: both mid and low thresholds return 'correlation-neutral' — possible bug (no 'negative' branch).
 *
 * @param {number} v - Unsigned association value.
 * @returns {string} CSS class name.
 */
function corrHelperColorClass01(v) {
  return v >= 0.3 ? 'correlation-positive' : v >= 0.1 ? 'correlation-neutral' : 'correlation-neutral';
}

/**
 * Renders a simple SVG scatter plot for an array of {x, y} pairs.
 * Axes show column names; dots are uniform colour. No outlier highlighting or trend line.
 *
 * @param {Array<{x: number, y: number}>} pairs - Data points.
 * @param {number} xIdx - Column index for the X axis (used for label).
 * @param {number} yIdx - Column index for the Y axis (used for label).
 * @param {Object} st - Relation state (provides columnNames).
 * @param {string} [dotColor='#3b82f6'] - Fill colour for scatter dots.
 * @returns {string} SVG markup string.
 */
function corrRenderScatter(pairs, xIdx, yIdx, st, dotColor) {
  const width = 400, height = 300, padding = 40;
  const xMin = Math.min(...pairs.map(p => p.x));
  const xMax = Math.max(...pairs.map(p => p.x));
  const yMin = Math.min(...pairs.map(p => p.y));
  const yMax = Math.max(...pairs.map(p => p.y));
  const xScale = (v) => padding + ((v - xMin) / (xMax - xMin || 1)) * (width - 2 * padding);
  const yScale = (v) => height - padding - ((v - yMin) / (yMax - yMin || 1)) * (height - 2 * padding);
  let svg = '<svg class="correlation-scatter" viewBox="0 0 ' + width + ' ' + height + '">';
  svg += '<line x1="' + padding + '" y1="' + (height - padding) + '" x2="' + (width - padding) + '" y2="' + (height - padding) + '" stroke="#ccc" stroke-width="1"/>';
  svg += '<line x1="' + padding + '" y1="' + padding + '" x2="' + padding + '" y2="' + (height - padding) + '" stroke="#ccc" stroke-width="1"/>';
  svg += '<text x="' + (width / 2) + '" y="' + (height - 5) + '" text-anchor="middle" font-size="12">' + escapeHtml(st.columnNames[xIdx]) + '</text>';
  svg += '<text x="15" y="' + (height / 2) + '" text-anchor="middle" font-size="12" transform="rotate(-90 15 ' + (height / 2) + ')">' + escapeHtml(st.columnNames[yIdx]) + '</text>';
  pairs.forEach(p => {
    svg += '<circle cx="' + xScale(p.x) + '" cy="' + yScale(p.y) + '" r="4" fill="' + (dotColor || '#3b82f6') + '" opacity="0.7"/>';
  });
  svg += '</svg>';
  return svg;
}

/**
 * Renders a horizontal progress-bar SVG for a [0, 1] value.
 * Background is grey; filled portion is green (#10b981). Labels "0" and "1" at ends.
 *
 * @param {number} value - Value in [0, 1].
 * @param {number} [width=300] - SVG width in pixels.
 * @returns {string} SVG markup string.
 */
function corrRenderBar01(value, width) {
  width = width || 300;
  const barHeight = 30;
  let svg = '<svg viewBox="0 0 ' + width + ' ' + (barHeight + 20) + '" style="width: ' + width + 'px; height: 50px;">';
  svg += '<rect x="0" y="0" width="' + width + '" height="' + barHeight + '" fill="#e5e7eb" rx="4"/>';
  svg += '<rect x="0" y="0" width="' + (Math.min(1, Math.max(0, value)) * width) + '" height="' + barHeight + '" fill="#10b981" rx="4"/>';
  svg += '<text x="10" y="' + (barHeight + 15) + '" font-size="11" fill="#666">0</text>';
  svg += '<text x="' + (width - 10) + '" y="' + (barHeight + 15) + '" font-size="11" fill="#666" text-anchor="end">1</text>';
  svg += '</svg>';
  return svg;
}

const ordinalMethods = ['polyserial', 'polychoric', 'somers_d', 'gamma', 'tau_c'];
const minPairs = method => ({hoeffding: 5, chatterjee: 3, cosine_sim: 1, jaccard: 1})[method] || 2;

function requirement(method) {
  if (method === 'auto' || ['cramers','lambda','uncertainty','mutual_info','jaccard'].includes(method)) return 'relation.analysis.any_pair';
  if (method === 'phi') return 'relation.analysis.two_boolean';
  if (method === 'tetrachoric') return 'relation.analysis.two_binary';
  if (['pointbiserial','biserial','rank_biserial'].includes(method)) return 'relation.analysis.binary_numeric';
  if (method === 'eta') return 'relation.analysis.cat_numeric';
  if (method === 'polyserial') return 'relation.analysis.ordinal_cont';
  if (method === 'polychoric') return 'relation.analysis.two_ordinal';
  if (ordinalMethods.includes(method)) return 'relation.analysis.ordered_pair';
  return 'relation.analysis.two_numeric';
}

function minimumText(method) {
  const variation = ['mutual_info','cosine_sim','jaccard'].includes(method) ? '' : ' · ' + t('relation.analysis.variation_required');
  return `${t(requirement(method))} · n ≥ ${minPairs(method)}${variation}`;
}

function compatible(method, x, y) {
  const binary = c => c.type === 'boolean';
  const number = c => c.effectiveType !== 'categorical';
  const ordinal = c => ['int','select'].includes(c.type);
  const continuous = c => number(c) && c.type !== 'int';
  switch (requirement(method)) {
    case 'relation.analysis.two_boolean': return binary(x) && binary(y);
    case 'relation.analysis.binary_numeric': return binary(x) && number(y) || binary(y) && number(x);
    case 'relation.analysis.cat_numeric': return number(x) !== number(y);
    case 'relation.analysis.ordinal_cont': return ordinal(x) && continuous(y) || ordinal(y) && continuous(x);
    case 'relation.analysis.two_ordinal': return ordinal(x) && ordinal(y);
    case 'relation.analysis.ordered_pair': return [x,y].every(c => number(c) || ordinal(c));
    case 'relation.analysis.two_numeric': return number(x) && number(y);
    default: return true;
  }
}

function autoMethod(x, y, n, all) {
  if (x.type === 'boolean' && y.type === 'boolean') return 'phi';
  if (compatible('pointbiserial', x, y)) return 'pointbiserial';
  if (compatible('pearson', x, y)) return !all && n < 30 ? 'kendall' : 'pearson';
  return 'cramers';
}

// Keep the explanatory terms in accordion details alongside the shared result.
function pairGlossary(method) {
  const terms = {
    pearson: [
      ['relation.analysis.glossary_r', 'relation.analysis.glossary_r_desc'],
      ['relation.analysis.glossary_r2', 'relation.analysis.glossary_r2_desc'],
      ['relation.analysis.glossary_n', 'relation.analysis.glossary_n_desc'],
    ],
    spearman: [
      ['relation.analysis.glossary_monotonic', 'relation.analysis.glossary_monotonic_desc'],
      ['relation.analysis.glossary_robust', 'relation.analysis.glossary_robust_desc'],
    ],
    kendall: [
      ['relation.analysis.glossary_tau', 'relation.analysis.glossary_tau_desc'],
      ['relation.analysis.glossary_formula', 'relation.analysis.glossary_tau_formula'],
    ],
    pointbiserial: [
      ['relation.analysis.glossary_rpb', 'relation.analysis.glossary_rpb_desc'],
      ['relation.analysis.glossary_mean', 'relation.analysis.glossary_mean_desc'],
      ['relation.analysis.glossary_groups', 'relation.analysis.glossary_groups_desc'],
    ],
    phi: [
      ['relation.analysis.glossary_phi', 'relation.analysis.glossary_phi_desc'],
      ['relation.analysis.glossary_contingency', 'relation.analysis.glossary_contingency_desc'],
      ['relation.analysis.glossary_formula', 'relation.analysis.glossary_phi_formula'],
    ],
    cramers: [
      ['relation.analysis.glossary_cramers_v', 'relation.analysis.glossary_cramers_v_desc'],
      ['relation.analysis.glossary_chi2', 'relation.analysis.glossary_chi2_desc'],
      ['relation.analysis.glossary_categories', 'relation.analysis.glossary_categories_desc'],
      ['relation.analysis.glossary_formula', 'relation.analysis.glossary_cramers_formula'],
    ],
  }[method];
  if (!terms) return '';
  return `<div class="stat-explanations"><details><summary>${t('relation.stats.what_do_values_mean')}</summary>
    <dl class="stat-definitions">${terms.map(([title, body]) => `<dt>${t(title)}</dt><dd>${t(body)}</dd>`).join('')}</dl>
    </details></div>`;
}

// Both accordion summaries and full results use this dispatcher. No DOM or
// UI state writes for summaries, and no second read of raw relation cells.
function runPair(st, x, y, method, target, all = false) {
  const {rows, sample} = completeCases(getSortedIndices(st), [x,y], ordinalMethods.includes(method));
  if (method === 'auto') method = autoMethod(x, y, sample.n, all);
  const result = { method, columns: [x.name, y.name], ...sample, value: null, timestamp: Date.now() };
  const values = [0,1].map(i => rows.map(row => row[i]));
  const categorical = ['cramers','lambda','uncertainty'];
  result.unique = sample.n >= 2 && [x,y].some((c,i) =>
    (categorical.includes(method) || c.effectiveType === 'categorical') && new Set(values[i]).size === sample.n);
  if (!compatible(method,x,y)) result.issue = requirement(method);
  else if (sample.n < minPairs(method)) result.issue = 'relation.analysis.not_enough_data';
  else if (!['mutual_info','jaccard','cosine_sim'].includes(method) && values.some(constant)) result.issue = 'relation.analysis.no_variation';
  else if (method === 'tetrachoric' && values.some(a => new Set(a).size !== 2)) result.issue = requirement(method);
  else if (method === 'cosine_sim' && values.some(a => a.every(v => v === 0))) result.issue = 'relation.analysis.zero_norm';
  if (target) target.replaceChildren();
  if (!result.issue) {
    const ctx = { all, columnNames: [x.label,y.label], target, result,
      alternative: next => runPair(st,x,y,next,target,all) };
    calculatePrepared(ctx, rows, x, y, method);
    if (!Number.isFinite(result.value)) {
      result.value = null;
      result.issue = 'relation.analysis.invalid_value';
    }
  }
  if (target) {
    if (result.issue) target.textContent = '— ' + t(result.issue);
    if (result.unique) {
      const warning = document.createElement('p');
      warning.className = 'correlation-warning';
      warning.textContent = t('relation.analysis.unique_categories');
      target.prepend(warning);
    }
    if (result.excluded || result.issue) {
      const info = document.createElement('p');
      info.textContent = sampleText(sample,t,!result.issue);
      target.prepend(info);
    }
    if (all && !result.issue) target.insertAdjacentHTML('beforeend', pairGlossary(method));
    if (!all) getUiState(st).analysisResult = result;
  }
  return result;
}

export function calculateCorrelation(st = _deps.state) {
  const view = st.container ? st.container.querySelector('.view-analysis .analysis-pairwise') : el('.view-analysis .analysis-pairwise');
  if (!view) return;
  const cols = analysisColumns(st, _deps);
  const selected = selector => cols.find(c => String(c.idx) === view.querySelector(selector)?.value);
  const x = selected('.corr-col-x'), y = selected('.corr-col-y');
  if (!x || !y) return alert(t('relation.analysis.select_both_cols'));
  return runPair(st,x,y,view.querySelector('.corr-method')?.value || 'auto', view.querySelector('.correlation-result'));
}

function calculatePrepared(st, rows, xCol, yCol, effectiveMethod) {
  const xIdx = 0, yIdx = 1;
  const xType = xCol.type, yType = yCol.type;
  const isBinaryX = xType === 'boolean', isBinaryY = yType === 'boolean';
  const corrResultEl = st.target;
  if (['pearson', 'spearman', 'kendall'].includes(effectiveMethod)) {
    const pairs = rows.map(([x,y]) => ({x,y}));

    if (effectiveMethod === 'spearman') {
      renderSpearmanCorrelation(pairs, xIdx, yIdx, st);
    } else if (effectiveMethod === 'kendall') {
      renderKendallCorrelation(pairs, xIdx, yIdx, st);
    } else {
      renderPearsonCorrelation(pairs, xIdx, yIdx, st);
    }
  } else if (effectiveMethod === 'pointbiserial') {
    const binaryIdx = isBinaryX ? xIdx : yIdx;
    const numericIdx = isBinaryX ? yIdx : xIdx;

    const pairs = [];
    rows.forEach(row => {
      const bVal = row[binaryIdx];
      const nVal = row[numericIdx];
      if (bVal !== null && nVal !== null) pairs.push({ binary: bVal ? 1 : 0, numeric: nVal });
    });

    renderPointBiserialCorrelation(pairs, xIdx, yIdx, binaryIdx, numericIdx, st);
  } else if (effectiveMethod === 'phi') {
    const pairs = [];
    rows.forEach(row => {
      const x = row[xIdx];
      const y = row[yIdx];
      if (x !== null && y !== null) pairs.push({ x: x ? 1 : 0, y: y ? 1 : 0 });
    });

    renderPhiCorrelation(pairs, xIdx, yIdx, st);
  } else if (effectiveMethod === 'eta') {
    // Eta Squared (η²): ANOVA-based effect size measuring proportion of variance
    // in numeric variable explained by categorical grouping. Range [0,1].
    // Edge case: ssTotal=0 (zero-variance numeric column) → returns 0.
    const isCatX = xCol.effectiveType === 'categorical';
    const catIdx = isCatX ? xIdx : yIdx;
    const numIdx = isCatX ? yIdx : xIdx;
    const groups = Object.create(null);
    const allVals = [];
    rows.forEach(row => {
      const cat = row[catIdx] !== null ? String(row[catIdx]) : null;
      const num = row[numIdx];
      if (cat !== null && num !== null) {
        if (!groups[cat]) groups[cat] = [];
        groups[cat].push(num);
        allVals.push(num);
      }
    });
    const grandMean = allVals.reduce((s, v) => s + v, 0) / allVals.length;
    let ssBetween = 0;
    let ssTotal = allVals.reduce((s, v) => s + (v - grandMean) ** 2, 0);
    Object.values(groups).forEach(g => {
      const gMean = g.reduce((s, v) => s + v, 0) / g.length;
      ssBetween += g.length * (gMean - grandMean) ** 2;
    });
    const eta2 = ssTotal === 0 ? 0 : ssBetween / ssTotal;
    const strength = corrHelperStrength01(eta2);
    st.result.value = eta2;
    if (!st.target) return;
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_eta') + '</div>';
    html += '<div class="correlation-value ' + corrHelperColorClass01(eta2) + '">' + eta2.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
    html += '<div class="correlation-label">n = ' + allVals.length + ' | Groups: ' + Object.keys(groups).length + '</div>';
    if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_eta') + '</div>';
    html += corrRenderBar01(eta2);
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'mutual_info') {
    // Mutual Information (MI): information-theoretic measure of general dependence.
    // Discretizes continuous variables into bins before computing MI = Σ p(x,y) log(p(x,y)/(p(x)p(y))).
    // Range [0, ∞). MI=0 iff variables are independent. Works for any data type.
    // Edge case: zero joint probability cells are skipped (0 * log(0) = 0 by convention).
    const bins = 10;
    function discretize(vals, type) {
      if (type !== 'categorical') {
        const nums = vals;
        if (nums.length === 0) return vals.map(() => null);
        const mn = Math.min(...nums);
        const mx = Math.max(...nums);
        const range = mx - mn || 1;
        return vals.map(v => {
          const n = v;
          if (n === null) return null;
          return String(Math.min(bins - 1, Math.floor((n - mn) / range * bins)));
        });
      }
      return vals.map(v => v !== null ? String(v) : null);
    }
    const rawX = rows.map(row => row[xIdx]);
    const rawY = rows.map(row => row[yIdx]);
    const dX = discretize(rawX, xCol.effectiveType);
    const dY = discretize(rawY, yCol.effectiveType);
    const joint = Object.create(null);
    const margX = Object.create(null);
    const margY = Object.create(null);
    let total = 0;
    for (let i = 0; i < dX.length; i++) {
      if (dX[i] === null || dY[i] === null) continue;
      const key = JSON.stringify([dX[i],dY[i]]);
      joint[key] = (joint[key] || 0) + 1;
      margX[dX[i]] = (margX[dX[i]] || 0) + 1;
      margY[dY[i]] = (margY[dY[i]] || 0) + 1;
      total++;
    }
    let mi = 0;
    for (const key of Object.keys(joint)) {
      const parts = JSON.parse(key);
      const pxy = joint[key] / total;
      const px = margX[parts[0]] / total;
      const py = margY[parts[1]] / total;
      if (pxy > 0 && px > 0 && py > 0) {
        mi += pxy * Math.log(pxy / (px * py));
      }
    }
    st.result.value = mi;
    if (!st.target) return;
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_mutual_info') + '</div>';
    html += '<div class="correlation-value correlation-positive">' + mi.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + (mi < 0.01 ? t('relation.analysis.no_association') : mi < 0.1 ? t('relation.analysis.weak') : mi < 0.3 ? t('relation.analysis.moderate') : t('relation.analysis.strong')) + '</div>';
    html += '<div class="correlation-label">n = ' + total + '</div>';
    if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_mutual_info') + '</div>';
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'distance_corr') {
    // Distance Correlation (dCor): detects any type of dependence (linear and non-linear).
    // Uses double-centered Euclidean distance matrices. dCor=0 iff variables are independent.
    // Range [0, 1]. O(n²) space and time for the distance matrices.
    // Edge case: dCovXX or dCovYY = 0 (constant column) → returns 0.
    const pairs = rows.map(([x,y]) => ({x,y}));
    const n = pairs.length;
    function distMatrix(vals) {
      const d = [];
      for (let i = 0; i < n; i++) {
        d[i] = [];
        for (let j = 0; j < n; j++) d[i][j] = Math.abs(vals[i] - vals[j]);
      }
      return d;
    }
    function doubleCenter(d) {
      const rowMeans = d.map(row => row.reduce((s, v) => s + v, 0) / n);
      const colMeans = [];
      for (let j = 0; j < n; j++) {
        let s = 0;
        for (let i = 0; i < n; i++) s += d[i][j];
        colMeans.push(s / n);
      }
      const grandMean = rowMeans.reduce((s, v) => s + v, 0) / n;
      const a = [];
      for (let i = 0; i < n; i++) {
        a[i] = [];
        for (let j = 0; j < n; j++) {
          a[i][j] = d[i][j] - rowMeans[i] - colMeans[j] + grandMean;
        }
      }
      return a;
    }
    const aX = doubleCenter(distMatrix(pairs.map(p => p.x)));
    const aY = doubleCenter(distMatrix(pairs.map(p => p.y)));
    let dCovXY = 0, dCovXX = 0, dCovYY = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        dCovXY += aX[i][j] * aY[i][j];
        dCovXX += aX[i][j] * aX[i][j];
        dCovYY += aY[i][j] * aY[i][j];
      }
    }
    dCovXY /= (n * n);
    dCovXX /= (n * n);
    dCovYY /= (n * n);
    const dCor = (dCovXX === 0 || dCovYY === 0) ? 0 : Math.sqrt(dCovXY / Math.sqrt(dCovXX * dCovYY));
    st.result.value = dCor;
    if (!st.target) return;
    const strength = corrHelperStrength01(dCor);
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_distance_corr') + '</div>';
    html += '<div class="correlation-value ' + corrHelperColorClass01(dCor) + '">' + dCor.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
    html += '<div class="correlation-label">n = ' + n + '</div>';
    if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_distance_corr') + '</div>';
    html += corrRenderScatter(pairs, xIdx, yIdx, st, '#8b5cf6');
    html += corrRenderBar01(dCor);
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'polyserial') {
    // Polyserial Correlation: association between ordinal and continuous variables.
    // Approximated via rank-Pearson — ranks the ordinal variable, then computes
    // Pearson between ranks and continuous values. Range [-1, 1].
    // Edge case: denominator=0 (zero variance in ranks or continuous) → returns 0.
    const isOrdX = ['int', 'select'].includes(xType);
    const ordIdx = isOrdX ? xIdx : yIdx;
    const contIdx = isOrdX ? yIdx : xIdx;
    const pairs = [];
    rows.forEach(row => {
      const ordVal = row[ordIdx];
      const contVal = row[contIdx];
      if (ordVal !== null && contVal !== null) {
        pairs.push({ ord: ordVal, cont: contVal });
      }
    });
    const ordRanks = corrHelperRank(pairs.map(p => p.ord));
    const n = pairs.length;
    const sumR = ordRanks.reduce((s, v) => s + v, 0);
    const sumC = pairs.reduce((s, p) => s + p.cont, 0);
    const sumRC = ordRanks.reduce((s, r, i) => s + r * pairs[i].cont, 0);
    const sumR2 = ordRanks.reduce((s, r) => s + r * r, 0);
    const sumC2 = pairs.reduce((s, p) => s + p.cont * p.cont, 0);
    const num = n * sumRC - sumR * sumC;
    const den = Math.sqrt((n * sumR2 - sumR * sumR) * (n * sumC2 - sumC * sumC));
    const rps = den === 0 ? 0 : num / den;
    st.result.value = rps;
    if (!st.target) return;
    const strength = corrHelperStrengthSigned(rps);
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_polyserial') + '</div>';
    html += '<div class="correlation-value ' + corrHelperColorClass(rps) + '">' + rps.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
    html += '<div class="correlation-label">n = ' + n + '</div>';
    if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_polyserial') + '</div>';
    const scatterPairs = pairs.map((p, i) => ({ x: ordRanks[i], y: p.cont }));
    html += corrRenderScatter(scatterPairs, ordIdx, contIdx, st, '#06b6d4');
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'polychoric') {
    // Polychoric Correlation: estimates correlation between two ordinal variables
    // assuming underlying bivariate normal distributions.
    // Approximated by converting ranks to normal quantiles via inverse CDF, then
    // computing Pearson on the transformed values. Range [-1, 1].
    // Edge case: denX or denY = 0 (zero variance after transform) → returns 0.
    const pairs = rows.map(([x,y]) => ({x,y}));
    const n = pairs.length;
    const xRanks = corrHelperRank(pairs.map(p => p.x));
    const yRanks = corrHelperRank(pairs.map(p => p.y));
    const xNorm = xRanks.map(r => corrHelperNormalInvApprox(r / (n + 1)));
    const yNorm = yRanks.map(r => corrHelperNormalInvApprox(r / (n + 1)));
    const meanXN = xNorm.reduce((s, v) => s + v, 0) / n;
    const meanYN = yNorm.reduce((s, v) => s + v, 0) / n;
    const num = xNorm.reduce((s, v, i) => s + (v - meanXN) * (yNorm[i] - meanYN), 0);
    const denX = Math.sqrt(xNorm.reduce((s, v) => s + (v - meanXN) ** 2, 0));
    const denY = Math.sqrt(yNorm.reduce((s, v) => s + (v - meanYN) ** 2, 0));
    const rpc = (denX === 0 || denY === 0) ? 0 : num / (denX * denY);
    st.result.value = rpc;
    if (!st.target) return;
    const strength = corrHelperStrengthSigned(rpc);
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_polychoric') + '</div>';
    html += '<div class="correlation-value ' + corrHelperColorClass(rpc) + '">' + rpc.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
    html += '<div class="correlation-label">n = ' + n + '</div>';
    if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_polyserial') + '</div>';
    const scatterPairs = xNorm.map((v, i) => ({ x: v, y: yNorm[i] }));
    html += corrRenderScatter(scatterPairs, xIdx, yIdx, st, '#ec4899');
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'tetrachoric') {
    // Tetrachoric Correlation: estimates correlation between two binary variables
    // assuming underlying bivariate normal distribution.
    // Uses cosine approximation: r_tet = cos(π / (1 + √(ad/bc))).
    // Edge cases: ad=0 and bc=0 → r=0; bc=0 (no discordant cells) → r=1.
    // Requires exactly 2 unique values per column.
    const uniqueX = new Set();
    const uniqueY = new Set();
    rows.forEach(row => {
      if (row[xIdx] !== null) uniqueX.add(String(row[xIdx]));
      if (row[yIdx] !== null) uniqueY.add(String(row[yIdx]));
    });
    const xVals = [...uniqueX];
    const yVals = [...uniqueY];
    let a = 0, b = 0, c = 0, d = 0;
    rows.forEach(row => {
      const xv = String(row[xIdx]);
      const yv = String(row[yIdx]);
      if (xv === xVals[0] && yv === yVals[0]) a++;
      else if (xv === xVals[0] && yv === yVals[1]) b++;
      else if (xv === xVals[1] && yv === yVals[0]) c++;
      else if (xv === xVals[1] && yv === yVals[1]) d++;
    });
    const n = a + b + c + d;
    let rt;
    if (a * d === 0 && b * c === 0) rt = 0;
    else if (b * c === 0) rt = 1;
    else {
      const ratio = Math.sqrt((a * d) / (b * c));
      rt = Math.cos(Math.PI / (1 + ratio));
    }
    st.result.value = rt;
    if (!st.target) return;
    const strength = corrHelperStrengthSigned(rt);
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_tetrachoric') + '</div>';
    html += '<div class="correlation-value ' + corrHelperColorClass(rt) + '">' + rt.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
    html += '<div class="correlation-label">n = ' + n + '</div>';
    if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_tetrachoric') + '</div>';
    html += '<table class="phi-table">';
    html += '<tr><th></th><th>' + escapeHtml(yVals[0]) + '</th><th>' + escapeHtml(yVals[1]) + '</th></tr>';
    html += '<tr><th>' + escapeHtml(xVals[0]) + '</th><td>' + a + '</td><td>' + b + '</td></tr>';
    html += '<tr><th>' + escapeHtml(xVals[1]) + '</th><td>' + c + '</td><td>' + d + '</td></tr>';
    html += '</table>';
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'biserial') {
    // Biserial Correlation: estimates correlation assuming the binary variable is a
    // dichotomized normal variable. Uses formula: r_b = ((M1-M0)/σ) × (p0×p1/φ(z)).
    // Can exceed [-1,1] range unlike point-biserial. Requires φ(z) ≠ 0.
    // Edge case: phiZ=0 (degenerate split) → returns 0.
    const binIdx = isBinaryX ? xIdx : yIdx;
    const contIdx = isBinaryX ? yIdx : xIdx;
    const pairs = [];
    rows.forEach(row => {
      const bv = row[binIdx];
      const cv = row[contIdx];
      if (bv !== null && cv !== null) pairs.push({ b: bv ? 1 : 0, c: cv });
    });
    const n = pairs.length;
    const g0 = pairs.filter(p => p.b === 0).map(p => p.c);
    const g1 = pairs.filter(p => p.b === 1).map(p => p.c);
    const m0 = g0.reduce((s, v) => s + v, 0) / g0.length;
    const m1 = g1.reduce((s, v) => s + v, 0) / g1.length;
    const allC = pairs.map(p => p.c);
    const meanC = allC.reduce((s, v) => s + v, 0) / n;
    const sdC = Math.sqrt(allC.reduce((s, v) => s + (v - meanC) ** 2, 0) / n) || 1;
    const p1 = g1.length / n;
    const p0 = g0.length / n;
    const z = corrHelperNormalInvApprox(p0);
    const phiZ = corrHelperNormalPdf(z);
    const rb = phiZ === 0 ? 0 : ((m1 - m0) / sdC) * (p1 * p0) / phiZ;
    st.result.value = rb;
    if (!st.target) return;
    const strength = corrHelperStrengthSigned(rb);
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_biserial') + '</div>';
    html += '<div class="correlation-value ' + corrHelperColorClass(rb) + '">' + rb.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
    html += '<div class="correlation-label">n = ' + n + ' | Group 0: ' + g0.length + ' (mean=' + m0.toFixed(2) + ') | Group 1: ' + g1.length + ' (mean=' + m1.toFixed(2) + ')</div>';
    if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_tetrachoric') + '</div>';
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'rank_biserial') {
    // Rank-Biserial Correlation: rank-based effect size between binary and continuous.
    // Formula: r_rb = 2 × (meanRank1 - meanRank0) / n. Range [-1, 1].
    // Non-parametric alternative to biserial; no distributional assumptions.
    // Edge case: one empty group → early exit.
    const binIdx = isBinaryX ? xIdx : yIdx;
    const contIdx = isBinaryX ? yIdx : xIdx;
    const pairs = [];
    rows.forEach(row => {
      const bv = row[binIdx];
      const cv = row[contIdx];
      if (bv !== null && cv !== null) pairs.push({ b: bv ? 1 : 0, c: cv });
    });
    const n = pairs.length;
    const ranks = corrHelperRank(pairs.map(p => p.c));
    const r0 = [], r1 = [];
    ranks.forEach((r, i) => { if (pairs[i].b === 0) r0.push(r); else r1.push(r); });
    const meanR0 = r0.reduce((s, v) => s + v, 0) / r0.length;
    const meanR1 = r1.reduce((s, v) => s + v, 0) / r1.length;
    const rrb = 2 * (meanR1 - meanR0) / n;
    st.result.value = rrb;
    if (!st.target) return;
    const strength = corrHelperStrengthSigned(rrb);
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_rank_biserial') + '</div>';
    html += '<div class="correlation-value ' + corrHelperColorClass(rrb) + '">' + rrb.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
    html += '<div class="correlation-label">n = ' + n + ' | Group 0: ' + r0.length + ' | Group 1: ' + r1.length + '</div>';
    if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_tetrachoric') + '</div>';
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'somers_d') {
    // Somers' D: asymmetric ordinal association measure. D(Y|X) = (C-D)/(C+D+Ty).
    // Accounts for ties on Y but not on X. O(n²) pair comparisons.
    // Range [-1, 1]. Edge case: C+D+Ty=0 (all tied) → returns 0.
    const pairs = rows.map(([x,y]) => ({x,y}));
    const n = pairs.length;
    let C = 0, D = 0, Ty = 0;
    for (let i = 0; i < n - 1; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = pairs[j].x - pairs[i].x;
        const dy = pairs[j].y - pairs[i].y;
        if (dx * dy > 0) C++;
        else if (dx * dy < 0) D++;
        else if (dx !== 0 && dy === 0) Ty++;
      }
    }
    const sd = (C + D + Ty) === 0 ? 0 : (C - D) / (C + D + Ty);
    st.result.value = sd;
    if (!st.target) return;
    const strength = corrHelperStrengthSigned(sd);
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_somers_d') + '</div>';
    html += '<div class="correlation-value ' + corrHelperColorClass(sd) + '">' + sd.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
    html += '<div class="correlation-label">n = ' + n + ' | C=' + C + ' D=' + D + ' Ty=' + Ty + '</div>';
    if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_somers') + '</div>';
    html += corrRenderScatter(pairs, xIdx, yIdx, st, '#f59e0b');
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'gamma') {
    // Goodman-Kruskal Gamma: symmetric ordinal association measure ignoring ties.
    // γ = (C-D)/(C+D). Range [-1, 1]. O(n²) pair comparisons.
    // Tends to overestimate strength when many ties are present.
    // Edge case: C+D=0 (all pairs tied) → returns 0.
    const pairs = rows.map(([x,y]) => ({x,y}));
    const n = pairs.length;
    let C = 0, D = 0;
    for (let i = 0; i < n - 1; i++) {
      for (let j = i + 1; j < n; j++) {
        const prod = (pairs[j].x - pairs[i].x) * (pairs[j].y - pairs[i].y);
        if (prod > 0) C++;
        else if (prod < 0) D++;
      }
    }
    const gamma = (C + D) === 0 ? 0 : (C - D) / (C + D);
    st.result.value = gamma;
    if (!st.target) return;
    const strength = corrHelperStrengthSigned(gamma);
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_gamma') + '</div>';
    html += '<div class="correlation-value ' + corrHelperColorClass(gamma) + '">' + gamma.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
    html += '<div class="correlation-label">n = ' + n + ' | C=' + C + ' D=' + D + '</div>';
    if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_somers') + '</div>';
    html += corrRenderScatter(pairs, xIdx, yIdx, st, '#14b8a6');
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'lambda') {
    // Goodman-Kruskal Lambda: proportional reduction in error (PRE) predicting Y from X.
    // λ = (E1 - E2) / E1 where E1 = errors without X, E2 = errors with X.
    // Range [0, 1]. Asymmetric — λ(Y|X) ≠ λ(X|Y) in general.
    // Edge case: E1=0 (Y has only one category, no errors possible) → returns 0.
    const contingency = Object.create(null);
    const yCounts = Object.create(null);
    const xCounts = Object.create(null);
    let total = 0;
    rows.forEach(row => {
      const xVal = row[xIdx] !== null ? String(row[xIdx]) : null;
      const yVal = row[yIdx] !== null ? String(row[yIdx]) : null;
      if (xVal !== null && yVal !== null) {
        if (!contingency[xVal]) contingency[xVal] = Object.create(null);
        contingency[xVal][yVal] = (contingency[xVal][yVal] || 0) + 1;
        yCounts[yVal] = (yCounts[yVal] || 0) + 1;
        xCounts[xVal] = (xCounts[xVal] || 0) + 1;
        total++;
      }
    });
    const e1 = total - Math.max(...Object.values(yCounts));
    let sumMaxPerX = 0;
    for (const xVal of Object.keys(contingency)) {
      sumMaxPerX += Math.max(...Object.values(contingency[xVal]));
    }
    const e2 = total - sumMaxPerX;
    const lambda = e1 === 0 ? 0 : (e1 - e2) / e1;
    st.result.value = lambda;
    if (!st.target) return;
    const strength = corrHelperStrength01(lambda);
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_lambda') + '</div>';
    html += '<div class="correlation-value ' + corrHelperColorClass01(lambda) + '">' + lambda.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
    html += '<div class="correlation-label">n = ' + total + ' | E1=' + e1 + ' E2=' + e2 + '</div>';

    html += corrRenderBar01(lambda);
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'tau_c') {
    // Kendall's Tau-c (Stuart's Tau-c): ordinal association adjusted for table size.
    // τ_c = 2m(C-D) / (n²(m-1)) where m = min(unique X, unique Y).
    // Suitable for rectangular (non-square) contingency tables. Range [-1, 1].
    // Edge case: m ≤ 1 (only one category) → returns 0.
    const pairs = rows.map(([x,y]) => ({x,y}));
    const n = pairs.length;
    const uniqueXSet = new Set(pairs.map(p => p.x));
    const uniqueYSet = new Set(pairs.map(p => p.y));
    const m = Math.min(uniqueXSet.size, uniqueYSet.size);
    let C = 0, D = 0;
    for (let i = 0; i < n - 1; i++) {
      for (let j = i + 1; j < n; j++) {
        const prod = (pairs[j].x - pairs[i].x) * (pairs[j].y - pairs[i].y);
        if (prod > 0) C++;
        else if (prod < 0) D++;
      }
    }
    const tauC = m <= 1 ? 0 : (2 * m * (C - D)) / (n * n * (m - 1));
    st.result.value = tauC;
    if (!st.target) return;
    const strength = corrHelperStrengthSigned(tauC);
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_tau_c') + '</div>';
    html += '<div class="correlation-value ' + corrHelperColorClass(tauC) + '">' + tauC.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
    html += '<div class="correlation-label">n = ' + n + ' | m=' + m + ' | C=' + C + ' D=' + D + '</div>';
    if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_somers') + '</div>';
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'uncertainty') {
    // Uncertainty Coefficient (Theil's U): information-theoretic PRE measure.
    // U = MI / H(Y) — proportion of Y's entropy explained by X.
    // Range [0, 1]. Asymmetric. U=0 iff X provides no information about Y.
    // Edge case: H(Y)=0 (Y is constant, entropy=0) → returns 0.
    const joint = Object.create(null);
    const margX = Object.create(null);
    const margY = Object.create(null);
    let total = 0;
    rows.forEach(row => {
      const xVal = row[xIdx] !== null ? String(row[xIdx]) : null;
      const yVal = row[yIdx] !== null ? String(row[yIdx]) : null;
      if (xVal !== null && yVal !== null) {
        const key = JSON.stringify([xVal,yVal]);
        joint[key] = (joint[key] || 0) + 1;
        margX[xVal] = (margX[xVal] || 0) + 1;
        margY[yVal] = (margY[yVal] || 0) + 1;
        total++;
      }
    });
    let hY = 0;
    for (const c of Object.values(margY)) {
      const p = c / total;
      if (p > 0) hY -= p * Math.log(p);
    }
    let mi = 0;
    for (const key of Object.keys(joint)) {
      const parts = JSON.parse(key);
      const pxy = joint[key] / total;
      const px = margX[parts[0]] / total;
      const py = margY[parts[1]] / total;
      if (pxy > 0 && px > 0 && py > 0) mi += pxy * Math.log(pxy / (px * py));
    }
    const u = hY === 0 ? 0 : mi / hY;
    st.result.value = u;
    if (!st.target) return;
    const strength = corrHelperStrength01(u);
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_uncertainty') + '</div>';
    html += '<div class="correlation-value ' + corrHelperColorClass01(u) + '">' + u.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
    html += '<div class="correlation-label">n = ' + total + ' | MI=' + mi.toFixed(4) + ' | H(Y)=' + hY.toFixed(4) + '</div>';

    html += corrRenderBar01(u);
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'hoeffding') {
    // Hoeffding's D: non-parametric test for any type of dependence (not just monotonic).
    // Based on bivariate ranks and joint rank counts. Range [-0.5, 1].
    // D ≈ 0 suggests independence. Requires n ≥ 5 for meaningful computation.
    // O(n²) for the inner rank-counting loop.
    const pairs = rows.map(([x,y]) => ({x,y}));
    const n = pairs.length;
    const Rx = corrHelperRank(pairs.map(p => p.x));
    const Ry = corrHelperRank(pairs.map(p => p.y));
    let D1 = 0, D2 = 0, D3 = 0;
    for (let i = 0; i < n; i++) {
      let qi = 0;
      for (let j = 0; j < n; j++) {
        if (Rx[j] < Rx[i] && Ry[j] < Ry[i]) qi++;
      }
      qi += 1;
      D1 += (qi - 1) * (qi - 2);
      D2 += (Rx[i] - 1) * (Rx[i] - 2) * (Ry[i] - 1) * (Ry[i] - 2);
      D3 += (Rx[i] - 2) * (Ry[i] - 2) * (qi - 1);
    }
    const hoefD = 30 * ((n - 2) * (n - 3) * D1 + D2 - 2 * (n - 2) * D3) / (n * (n - 1) * (n - 2) * (n - 3) * (n - 4));
    st.result.value = hoefD;
    if (!st.target) return;
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_hoeffding') + '</div>';
    html += '<div class="correlation-value ' + (hoefD > 0.05 ? 'correlation-positive' : 'correlation-neutral') + '">' + hoefD.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + (hoefD > 0.1 ? t('relation.analysis.strong') : hoefD > 0.05 ? t('relation.analysis.moderate') : hoefD > 0.01 ? t('relation.analysis.weak') : t('relation.analysis.no_association')) + '</div>';
    html += '<div class="correlation-label">n = ' + n + '</div>';
    if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_hoeffding') + '</div>';
    html += corrRenderScatter(pairs, xIdx, yIdx, st, '#7c3aed');
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'blomqvist') {
    // Blomqvist's Beta (medial correlation coefficient): concordance relative to medians.
    // β = 4 × (concordant/n) - 1. Range [-1, 1]. Highly robust to outliers.
    // Uses sample medians as reference point. Simple and interpretable.
    const pairs = rows.map(([x,y]) => ({x,y}));
    const n = pairs.length;
    const xs = pairs.map(p => p.x).sort((a, b) => a - b);
    const ys = pairs.map(p => p.y).sort((a, b) => a - b);
    const medX = n % 2 === 0 ? (xs[n / 2 - 1] + xs[n / 2]) / 2 : xs[Math.floor(n / 2)];
    const medY = n % 2 === 0 ? (ys[n / 2 - 1] + ys[n / 2]) / 2 : ys[Math.floor(n / 2)];
    let concordant = 0;
    pairs.forEach(p => {
      if ((p.x >= medX && p.y >= medY) || (p.x < medX && p.y < medY)) concordant++;
    });
    const beta = (concordant / n) * 4 - 1;
    st.result.value = beta;
    if (!st.target) return;
    const strength = corrHelperStrengthSigned(beta);
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_blomqvist') + '</div>';
    html += '<div class="correlation-value ' + corrHelperColorClass(beta) + '">' + beta.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
    html += '<div class="correlation-label">n = ' + n + ' | Concordant with medians: ' + concordant + '</div>';
    if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_blomqvist') + '</div>';
    html += corrRenderScatter(pairs, xIdx, yIdx, st, '#0ea5e9');
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'chatterjee') {
    // Chatterjee's Xi (ξ): detects any functional relationship (not just linear/monotonic).
    // ξ = 1 - 3Σ|R(i+1)-R(i)| / (n²-1), where R are Y-ranks after sorting by X.
    // Range [0, 1]. ξ≈0 = no functional dependence; ξ≈1 = Y is a function of X.
    // Requires n ≥ 3. Asymmetric — ξ(Y|X) ≠ ξ(X|Y).
    const pairs = rows.map(([x,y]) => ({x,y}));
    pairs.sort((a, b) => a.x - b.x);
    const n = pairs.length;
    const yRanks = corrHelperRank(pairs.map(p => p.y));
    let sumDiff = 0;
    for (let i = 0; i < n - 1; i++) {
      sumDiff += Math.abs(yRanks[i + 1] - yRanks[i]);
    }
    const xi = 1 - (3 * sumDiff) / (n * n - 1);
    st.result.value = xi;
    if (!st.target) return;
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_chatterjee') + '</div>';
    html += '<div class="correlation-value ' + corrHelperColorClass01(xi) + '">' + xi.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + (xi > 0.5 ? t('relation.analysis.strong') : xi > 0.3 ? t('relation.analysis.moderate') : xi > 0.1 ? t('relation.analysis.weak') : t('relation.analysis.no_association')) + '</div>';
    html += '<div class="correlation-label">n = ' + n + '</div>';
    if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_chatterjee') + '</div>';
    html += corrRenderScatter(pairs, xIdx, yIdx, st, '#d946ef');
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'cosine_sim') {
    // Cosine Similarity: measures the angle between two vectors (columns treated as vector components).
    // cos(θ) = (X·Y) / (|X|×|Y|). Range [-1, 1]. Unlike Pearson, not mean-centered.
    // Sensitive to magnitude differences. Edge case: zero-magnitude vector → returns 0.
    const pairs = rows.map(([x,y]) => ({x,y}));
    const n = pairs.length;
    const dotP = pairs.reduce((s, p) => s + p.x * p.y, 0);
    const magX = Math.sqrt(pairs.reduce((s, p) => s + p.x * p.x, 0));
    const magY = Math.sqrt(pairs.reduce((s, p) => s + p.y * p.y, 0));
    const cosine = (magX === 0 || magY === 0) ? 0 : dotP / (magX * magY);
    st.result.value = cosine;
    if (!st.target) return;
    const strength = corrHelperStrengthSigned(cosine);
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_cosine') + '</div>';
    html += '<div class="correlation-value ' + corrHelperColorClass(cosine) + '">' + cosine.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
    html += '<div class="correlation-label">n = ' + n + '</div>';
    if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_cosine') + '</div>';
    html += corrRenderScatter(pairs, xIdx, yIdx, st, '#f97316');
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else if (effectiveMethod === 'jaccard') {
    // Jaccard Index: set overlap / binary similarity measure.
    // Binary mode: J = n11 / (n11 + n10 + n01), ignoring 0-0 co-occurrences.
    // Categorical mode: J = |A∩B| / |A∪B| where A, B are sets of unique values.
    // Range [0, 1]. J=0 = disjoint; J=1 = identical.
    // Edge case: empty denominator → returns 0.
    const pairs = [];
    rows.forEach(row => {
      const x = row[xIdx];
      const y = row[yIdx];
      if (x !== null && y !== null) pairs.push({ x: xType === 'boolean' ? (x ? 1 : 0) : String(x), y: yType === 'boolean' ? (y ? 1 : 0) : String(y) });
    });
    const n = pairs.length;
    const isBoolMode = (isBinaryX || xType === 'boolean') && (isBinaryY || yType === 'boolean');
    let jaccardVal;
    if (isBoolMode) {
      let n11 = 0, n10 = 0, n01 = 0;
      pairs.forEach(p => {
        const a = p.x == 1 || p.x === 'true' || p.x === true ? 1 : 0;
        const b = p.y == 1 || p.y === 'true' || p.y === true ? 1 : 0;
        if (a === 1 && b === 1) n11++;
        else if (a === 1 && b === 0) n10++;
        else if (a === 0 && b === 1) n01++;
      });
      const denom = n11 + n10 + n01;
      jaccardVal = denom === 0 ? 0 : n11 / denom;
    } else {
      const setA = new Set(pairs.map(p => p.x));
      const setB = new Set(pairs.map(p => p.y));
      let intersection = 0;
      setA.forEach(v => { if (setB.has(v)) intersection++; });
      const unionSize = setA.size + setB.size - intersection;
      jaccardVal = unionSize === 0 ? 0 : intersection / unionSize;
    }
    st.result.value = jaccardVal;
    if (!st.target) return;
    const strength = corrHelperStrength01(jaccardVal);
    let html = '<div class="correlation-chart">';
    html += '<div class="correlation-label">' + t('relation.analysis.method_jaccard') + '</div>';
    html += '<div class="correlation-value ' + corrHelperColorClass01(jaccardVal) + '">' + jaccardVal.toFixed(4) + '</div>';
    if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
    html += '<div class="correlation-label">n = ' + n + '</div>';
    if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_jaccard') + '</div>';
    html += corrRenderBar01(jaccardVal);
    html += '</div>';
    corrResultEl.innerHTML = html;
  } else {
    // Default fallback: Cramér's V — categorical × categorical association via chi-squared.
    // V = √(χ² / (n × (min(r,c) - 1))). Range [0, 1].
    // Used when no specific method matches or as the catch-all for categorical columns.
    // Edge case: k ≤ 1 (only 1 category in one dimension) → returns 0.
    const contingency = Object.create(null);
    const xCounts = Object.create(null);
    const yCounts = Object.create(null);
    let total = 0;

    rows.forEach(row => {
      const xVal = row[xIdx] !== null ? String(row[xIdx]) : null;
      const yVal = row[yIdx] !== null ? String(row[yIdx]) : null;

      if (xVal !== null && yVal !== null) {
        if (!contingency[xVal]) contingency[xVal] = Object.create(null);
        if (!contingency[xVal][yVal]) contingency[xVal][yVal] = 0;
        contingency[xVal][yVal]++;
        xCounts[xVal] = (xCounts[xVal] || 0) + 1;
        yCounts[yVal] = (yCounts[yVal] || 0) + 1;
        total++;
      }
    });

    let chiSquared = 0;
    const xKeys = Object.keys(xCounts);
    const yKeys = Object.keys(yCounts);

    xKeys.forEach(xVal => {
      yKeys.forEach(yVal => {
        const observed = (contingency[xVal] && contingency[xVal][yVal]) || 0;
        const expected = (xCounts[xVal] * yCounts[yVal]) / total;
        if (expected > 0) chiSquared += Math.pow(observed - expected, 2) / expected;
      });
    });

    const k = Math.min(xKeys.length, yKeys.length);
    const cramersV = k > 1 ? Math.sqrt(chiSquared / (total * (k - 1))) : 0;

    renderCramersV(cramersV, total, xIdx, yIdx, xKeys.length, yKeys.length, st);
  }
}

/**
 * Detects outliers using the IQR (Interquartile Range) method.
 * Points below Q1 - 1.5×IQR or above Q3 + 1.5×IQR are considered outliers.
 *
 * @param {number[]} values - Numeric data array.
 * @returns {{lowerBound: number, upperBound: number, q1: number, q3: number, iqr: number}}
 *   Bounds and quartile information.
 */
function detectOutliers(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const q1 = sorted[Math.floor(n * 0.25)];
  const q3 = sorted[Math.floor(n * 0.75)];
  const iqr = q3 - q1;
  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;
  return { lowerBound, upperBound, q1, q3, iqr };
}

/**
 * Performs three normality tests on a numeric sample and returns a consensus verdict.
 *
 * Tests applied:
 *   1. **Jarque-Bera** — based on skewness and kurtosis; best for n > 50.
 *   2. **D'Agostino-Pearson K²** — z-scores of skewness and kurtosis; best for 20 < n < 50.
 *   3. **Shapiro-Wilk (simplified)** — correlation between ordered stats and expected normal
 *      quantiles; best for small n (3–50). Note: the p-value is approximated as a step function
 *      (not a proper critical-value table), so results are indicative only.
 *
 * Consensus rule: if ≥2 of 3 tests pass at α=0.05, the distribution is deemed normal.
 *
 * Edge cases:
 *   - n < 3 → returns null (insufficient data for any test).
 *   - Zero variance (std=0) → forced to 1 to avoid division by zero.
 *
 * Potential issue: The Shapiro-Wilk approximation uses a simplified inverse-normal
 * (`-sqrt(-2*log(p))`) instead of the Beasley-Springer-Moro algorithm mentioned in the comment.
 *
 * @param {number[]} values - Numeric data array.
 * @returns {Object|null} Normality result containing skewness, kurtosis, tests array,
 *   overall isNormal boolean, and recommended test name.
 */
function testNormality(values) {
  const n = values.length;
  if (n < 3) return null;

  const mean = values.reduce((s, v) => s + v, 0) / n;
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
  const std = Math.sqrt(variance) || 1;

  // Calculate skewness and kurtosis
  const m3 = values.reduce((s, v) => s + ((v - mean) / std) ** 3, 0) / n;
  const m4 = values.reduce((s, v) => s + ((v - mean) / std) ** 4, 0) / n;
  const skewness = m3;
  const kurtosis = m4 - 3; // Excess kurtosis (normal = 0)

  // Jarque-Bera test statistic
  const jbStat = (n / 6) * (skewness ** 2 + (kurtosis ** 2) / 4);
  // Approximate p-value using chi-square(2) distribution
  const jbPValue = Math.exp(-jbStat / 2);

  // D'Agostino-Pearson K² test (simplified)
  // Uses skewness and kurtosis z-scores
  const seSkew = Math.sqrt((6 * n * (n - 1)) / ((n - 2) * (n + 1) * (n + 3)));
  const seKurt = 2 * seSkew * Math.sqrt((n * n - 1) / ((n - 3) * (n + 5)));
  const zSkew = skewness / seSkew;
  const zKurt = kurtosis / seKurt;
  const dpK2 = zSkew ** 2 + zKurt ** 2;
  const dpPValue = Math.exp(-dpK2 / 2);

  // Shapiro-Wilk approximation for small samples (simplified)
  // Uses correlation between ordered stats and expected normal quantiles
  const sorted = [...values].sort((a, b) => a - b);
  let swW = 0;
  if (n >= 3 && n <= 50) {
    // Simplified approximation
    const expectedZ = sorted.map((_, i) => {
      const p = (i + 0.5) / n;
      // Approximate inverse normal using Beasley-Springer-Moro algorithm (simplified)
      return p < 0.5 ? -Math.sqrt(-2 * Math.log(p)) : Math.sqrt(-2 * Math.log(1 - p));
    });
    const sumEZ = expectedZ.reduce((s, z) => s + z, 0);
    const meanEZ = sumEZ / n;
    const ssEZ = expectedZ.reduce((s, z) => s + (z - meanEZ) ** 2, 0);
    const ssV = values.reduce((s, v) => s + (v - mean) ** 2, 0);
    const covar = sorted.reduce((s, v, i) => s + (v - mean) * (expectedZ[i] - meanEZ), 0);
    swW = ssV > 0 && ssEZ > 0 ? (covar ** 2) / (ssV * ssEZ) : 1;
  }
  const swPValue = swW > 0.9 ? 0.5 : swW > 0.8 ? 0.1 : swW > 0.7 ? 0.01 : 0.001;

  // Determine overall normality conclusion
  const alpha = 0.05;
  const jbNormal = jbPValue > alpha;
  const dpNormal = dpPValue > alpha;
  const swNormal = swPValue > alpha;

  // Consensus
  const normalVotes = (jbNormal ? 1 : 0) + (dpNormal ? 1 : 0) + (swNormal ? 1 : 0);
  const isNormal = normalVotes >= 2;

  return {
    n,
    skewness,
    kurtosis,
    tests: [
      {
        name: 'Jarque-Bera',
        stat: jbStat,
        pValue: jbPValue,
        isNormal: jbNormal,
        when: t('relation.analysis.when_jarque_bera')
      },
      {
        name: "D'Agostino-Pearson",
        stat: dpK2,
        pValue: dpPValue,
        isNormal: dpNormal,
        when: t('relation.analysis.when_dagostino')
      },
      {
        name: 'Shapiro-Wilk',
        stat: swW,
        pValue: swPValue,
        isNormal: swNormal,
        when: t('relation.analysis.when_shapiro_wilk')
      }
    ],
    isNormal,
    recommendation: n < 20 ? 'Shapiro-Wilk' : n < 50 ? "D'Agostino-Pearson" : 'Jarque-Bera'
  };
}

/**
 * Renders an HTML panel showing normality analysis for both X and Y variables.
 * Displays skewness, kurtosis, a table of test results (Jarque-Bera, D'Agostino-Pearson,
 * Shapiro-Wilk), and an overall conclusion on whether Pearson's assumptions hold.
 *
 * @param {number[]} xValues - X variable numeric data.
 * @param {number[]} yValues - Y variable numeric data.
 * @param {string} xName - Display name of X column.
 * @param {string} yName - Display name of Y column.
 * @returns {string} HTML markup for the normality panel (empty string if insufficient data).
 */
function renderNormalityPanel(xValues, yValues, xName, yName) {
  if (xValues.length < 30) return `<p class="correlation-warning">${t('relation.analysis.normality_small')}</p>`;
  const xNorm = testNormality(xValues);
  const yNorm = testNormality(yValues);

  if (!xNorm || !yNorm) return '';

  let html = '<div class="normality-panel">';
  html += '<div class="normality-header">Normality Analysis</div>';
  html += '<div class="normality-note">' + t('relation.analysis.normality_assumes') + '</div>';

  // X variable
  html += '<div class="normality-var">';
  html += '<div class="normality-var-name">' + escapeHtml(xName) + '</div>';
  html += '<div class="normality-stats">' + t('relation.stats.skewness_title') + ': ' + xNorm.skewness.toFixed(3) + ' | ' + t('relation.stats.kurtosis_title') + ': ' + xNorm.kurtosis.toFixed(3) + '</div>';
  html += '<table class="normality-table"><tr><th>' + t('relation.analysis.normality_table_test') + '</th><th>' + t('relation.analysis.normality_table_stat') + '</th><th>' + t('relation.analysis.normality_table_pvalue') + '</th><th>' + t('relation.analysis.normality_table_normal') + '</th><th>' + t('relation.analysis.normality_table_best_for') + '</th></tr>';
  xNorm.tests.forEach(tt => {
    const cls = tt.isNormal ? 'norm-pass' : 'norm-fail';
    const recommended = tt.name === xNorm.recommendation ? ' ' + t('relation.analysis.normality_recommended') : '';
    html += '<tr class="' + cls + '"><td>' + tt.name + recommended + '</td><td>' + tt.stat.toFixed(4) + '</td><td>' + tt.pValue.toFixed(4) + '</td><td>' + (tt.isNormal ? '✓' : '✗') + '</td><td>' + tt.when + '</td></tr>';
  });
  html += '</table>';
  html += '<div class="normality-conclusion ' + (xNorm.isNormal ? 'norm-pass' : 'norm-fail') + '">';
  html += xNorm.isNormal ? t('relation.analysis.data_normal') : t('relation.analysis.data_not_normal');
  html += '</div></div>';

  // Y variable
  html += '<div class="normality-var">';
  html += '<div class="normality-var-name">' + escapeHtml(yName) + '</div>';
  html += '<div class="normality-stats">' + t('relation.stats.skewness_title') + ': ' + yNorm.skewness.toFixed(3) + ' | ' + t('relation.stats.kurtosis_title') + ': ' + yNorm.kurtosis.toFixed(3) + '</div>';
  html += '<table class="normality-table"><tr><th>' + t('relation.analysis.normality_table_test') + '</th><th>' + t('relation.analysis.normality_table_stat') + '</th><th>' + t('relation.analysis.normality_table_pvalue') + '</th><th>' + t('relation.analysis.normality_table_normal') + '</th><th>' + t('relation.analysis.normality_table_best_for') + '</th></tr>';
  yNorm.tests.forEach(tt => {
    const cls = tt.isNormal ? 'norm-pass' : 'norm-fail';
    const recommended = tt.name === yNorm.recommendation ? ' ' + t('relation.analysis.normality_recommended') : '';
    html += '<tr class="' + cls + '"><td>' + tt.name + recommended + '</td><td>' + tt.stat.toFixed(4) + '</td><td>' + tt.pValue.toFixed(4) + '</td><td>' + (tt.isNormal ? '✓' : '✗') + '</td><td>' + tt.when + '</td></tr>';
  });
  html += '</table>';
  html += '<div class="normality-conclusion ' + (yNorm.isNormal ? 'norm-pass' : 'norm-fail') + '">';
  html += yNorm.isNormal ? t('relation.analysis.data_normal') : t('relation.analysis.data_not_normal');
  html += '</div></div>';

  // Overall conclusion
  const bothNormal = xNorm.isNormal && yNorm.isNormal;
  html += '<div class="normality-overall ' + (bothNormal ? 'norm-pass' : 'norm-fail') + '">';
  if (bothNormal) {
    html += '<strong>' + t('relation.analysis.conclusion') + '</strong> ' + t('relation.analysis.conclusion_normal');
  } else {
    html += '<strong>' + t('relation.analysis.conclusion') + '</strong> ' + t('relation.analysis.conclusion_not_normal');
  }
  html += '</div>';
  html += '</div>';

  return html;
}

/**
 * Computes and renders Pearson product-moment correlation (standalone variant).
 * Outputs: r value, R², strength label, scatter plot with trend line, outlier highlighting,
 * normality panel, and alternative-method buttons (Spearman / Kendall).
 *
 * Formula: r = (n·ΣXY - ΣX·ΣY) / √((n·ΣX² - (ΣX)²)(n·ΣY² - (ΣY)²))
 * Constant inputs are rejected before rendering.
 *
 * @param {Array<{x: number, y: number}>} pairs - Valid (non-null) numeric pairs.
 * @param {number} xIdx - X column index.
 * @param {number} yIdx - Y column index.
 * @param {Object} [st=_deps.state] - Relation state.
 */
function renderPearsonCorrelation(pairs, xIdx, yIdx, st = _deps.state) {
  const n = pairs.length;
  const xValues = pairs.map(p => p.x);
  const yValues = pairs.map(p => p.y);
  const r = pearson(xValues, yValues);

  st.result.value = r;
  if (r == null || !st.target) return;
  // Detect outliers using IQR method
  const xOutlierBounds = detectOutliers(xValues);
  const yOutlierBounds = detectOutliers(yValues);

  const outlierPairs = pairs.filter(p =>
    p.x < xOutlierBounds.lowerBound || p.x > xOutlierBounds.upperBound ||
    p.y < yOutlierBounds.lowerBound || p.y > yOutlierBounds.upperBound
  );
  const outlierCount = outlierPairs.length;

  const meanX = xValues.reduce((sum,v) => sum + v,0) / n;
  const meanY = yValues.reduce((sum,v) => sum + v,0) / n;
  const slope = pairs.reduce((sum,p) => sum + (p.x-meanX)*(p.y-meanY),0) /
    xValues.reduce((sum,v) => sum + (v-meanX)**2,0);
  const intercept = meanY - slope * meanX;
  const rSquared = r*r;
  const absR = Math.abs(r);
  let strength = t('relation.analysis.no_correlation');
  if (absR >= 0.9) strength = t('relation.analysis.very_strong');
  else if (absR >= 0.7) strength = t('relation.analysis.strong');
  else if (absR >= 0.5) strength = t('relation.analysis.moderate');
  else if (absR >= 0.3) strength = t('relation.analysis.weak');
  else if (absR >= 0.1) strength = t('relation.analysis.very_weak');

  const colorClass = r > 0.1 ? 'correlation-positive' : r < -0.1 ? 'correlation-negative' : 'correlation-neutral';

  let html = '<div class="correlation-chart">';
  html += '<div class="correlation-label">' + t('relation.analysis.pearson') + ' (r)</div>';
  html += '<div class="correlation-value ' + colorClass + '">' + r.toFixed(4) + '</div>';
  if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
  html += '<div class="correlation-label">n = ' + n + ' ' + t('relation.analysis.pairs') + ' | R² = ' + (rSquared * 100).toFixed(1) + '%</div>';

  // Sample size warning
  if (n < 30) {
    html += '<div class="correlation-warning">' + t('relation.analysis.warn_small_sample_kendall') + '</div>';
  }

  // Outlier warning
  if (outlierCount > 0) {
    const outlierPct = ((outlierCount / n) * 100).toFixed(1);
    html += '<div class="correlation-warning">' + tf('relation.analysis.warn_outliers_spearman', {count: outlierCount, pct: outlierPct}) + '</div>';
  }

  // Linearity indicator
  if (rSquared < 0.5 && absR > 0.3) {
    html += '<div class="correlation-warning">' + t('relation.analysis.warn_low_r2') + '</div>';
  }

  html += renderNormalityPanel(xValues, yValues, st.columnNames[xIdx], st.columnNames[yIdx]);

  const width = 400;
  const height = 300;
  const padding = 40;

  const xMin = Math.min(...pairs.map(p => p.x));
  const xMax = Math.max(...pairs.map(p => p.x));
  const yMin = Math.min(...pairs.map(p => p.y));
  const yMax = Math.max(...pairs.map(p => p.y));

  const xScale = (v) => padding + ((v - xMin) / (xMax - xMin || 1)) * (width - 2 * padding);
  const yScale = (v) => height - padding - ((v - yMin) / (yMax - yMin || 1)) * (height - 2 * padding);

  html += '<svg class="correlation-scatter" viewBox="0 0 ' + width + ' ' + height + '">';
  html += '<line x1="' + padding + '" y1="' + (height - padding) + '" x2="' + (width - padding) + '" y2="' + (height - padding) + '" stroke="#ccc" stroke-width="1"/>';
  html += '<line x1="' + padding + '" y1="' + padding + '" x2="' + padding + '" y2="' + (height - padding) + '" stroke="#ccc" stroke-width="1"/>';
  html += '<text x="' + (width/2) + '" y="' + (height - 5) + '" text-anchor="middle" font-size="12">' + escapeHtml(st.columnNames[xIdx]) + '</text>';
  html += '<text x="15" y="' + (height/2) + '" text-anchor="middle" font-size="12" transform="rotate(-90 15 ' + (height/2) + ')">' + escapeHtml(st.columnNames[yIdx]) + '</text>';

  // Draw points with outliers in different color
  pairs.forEach(p => {
    const cx = xScale(p.x);
    const cy = yScale(p.y);
    const isOutlier = p.x < xOutlierBounds.lowerBound || p.x > xOutlierBounds.upperBound ||
                      p.y < yOutlierBounds.lowerBound || p.y > yOutlierBounds.upperBound;
    const color = isOutlier ? '#ef4444' : '#3b82f6';
    const radius = isOutlier ? 6 : 4;
    html += '<circle cx="' + cx + '" cy="' + cy + '" r="' + radius + '" fill="' + color + '" opacity="0.7"/>';
  });

  // Trend line (using already calculated slope/intercept)
  const lineX1 = xMin;
  const lineY1 = slope * lineX1 + intercept;
  const lineX2 = xMax;
  const lineY2 = slope * lineX2 + intercept;

  html += '<line x1="' + xScale(lineX1) + '" y1="' + yScale(lineY1) + '" x2="' + xScale(lineX2) + '" y2="' + yScale(lineY2) + '" stroke="#10b981" stroke-width="2" stroke-dasharray="5,5"/>';
  html += '</svg>';
  if (outlierCount > 0) {
    html += '<div class="correlation-legend"><span class="legend-dot outlier"></span> Outliers (IQR method) <span class="legend-dot normal"></span> Normal points</div>';
  }
  if (!st.all) {
    html += '<div class="correlation-alternatives">';
    html += '<span class="correlation-alt-label">' + t('relation.analysis.alternative') + ':</span>';
    html += '<button class="btn-alt-spearman btn btn-outline btn-sm" data-testid="button-alt-spearman">Spearman</button>';
    html += '<button class="btn-alt-kendall btn btn-outline btn-sm" data-testid="button-alt-kendall">Kendall</button>';
    html += '</div>';
  }
  html += '</div>';

  const corrResultEl = st.target;
  if (corrResultEl) {
    corrResultEl.innerHTML = html;
    corrResultEl.querySelector('.btn-alt-spearman')?.addEventListener('click', () => {
      st.alternative('spearman');
    });
    corrResultEl.querySelector('.btn-alt-kendall')?.addEventListener('click', () => {
      st.alternative('kendall');
    });
  }
}

/**
 * Computes and renders Spearman rank correlation (standalone variant).
 * Converts values to ranks (with tie-breaking via average rank), then computes Pearson
 * on the ranks. Robust to outliers and non-linear monotonic relationships.
 *
 * Note: Contains a local `rank()` function that duplicates `corrHelperRank`.
 *
 * @param {Array<{x: number, y: number}>} pairs - Valid numeric pairs.
 * @param {number} xIdx - X column index.
 * @param {number} yIdx - Y column index.
 * @param {Object} [st=_deps.state] - Relation state.
 */
function renderSpearmanCorrelation(pairs, xIdx, yIdx, st = _deps.state) {
  const n = pairs.length;

  const xRanks = corrHelperRank(pairs.map(p => p.x));
  const yRanks = corrHelperRank(pairs.map(p => p.y));
  const rho = pearson(xRanks, yRanks);
  st.result.value = rho;
  if (!st.target) return;
  const absRho = Math.abs(rho);
  let strength = t('relation.analysis.no_correlation');
  if (absRho >= 0.9) strength = t('relation.analysis.very_strong');
  else if (absRho >= 0.7) strength = t('relation.analysis.strong');
  else if (absRho >= 0.5) strength = t('relation.analysis.moderate');
  else if (absRho >= 0.3) strength = t('relation.analysis.weak');
  else if (absRho >= 0.1) strength = t('relation.analysis.very_weak');

  const colorClass = rho > 0.1 ? 'correlation-positive' : rho < -0.1 ? 'correlation-negative' : 'correlation-neutral';

  // Detect outliers using IQR method
  const xValues = pairs.map(p => p.x);
  const yValues = pairs.map(p => p.y);
  const xOutlierBounds = detectOutliers(xValues);
  const yOutlierBounds = detectOutliers(yValues);

  const outlierCount = pairs.filter(p =>
    p.x < xOutlierBounds.lowerBound || p.x > xOutlierBounds.upperBound ||
    p.y < yOutlierBounds.lowerBound || p.y > yOutlierBounds.upperBound
  ).length;

  let html = '<div class="correlation-chart">';
  html += '<div class="correlation-label">' + t('relation.analysis.spearman') + ' (ρ)</div>';
  html += '<div class="correlation-value ' + colorClass + '">' + rho.toFixed(4) + '</div>';
  if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
  html += '<div class="correlation-label">n = ' + n + ' ' + t('relation.analysis.pairs') + '</div>';
  if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_spearman') + '</div>';

  if (n < 30) {
    html += '<div class="correlation-warning">' + t('relation.analysis.warn_small_sample_tau') + '</div>';
  }
  if (outlierCount > 0) {
    html += '<div class="correlation-warning">' + tf('relation.analysis.warn_outliers_info', {count: outlierCount}) + '</div>';
  }

  // SVG scatter plot
  const width = 400;
  const height = 300;
  const padding = 40;

  const xMin = Math.min(...pairs.map(p => p.x));
  const xMax = Math.max(...pairs.map(p => p.x));
  const yMin = Math.min(...pairs.map(p => p.y));
  const yMax = Math.max(...pairs.map(p => p.y));

  const xScale = (v) => padding + ((v - xMin) / (xMax - xMin || 1)) * (width - 2 * padding);
  const yScale = (v) => height - padding - ((v - yMin) / (yMax - yMin || 1)) * (height - 2 * padding);

  html += '<svg class="correlation-scatter" viewBox="0 0 ' + width + ' ' + height + '">';
  html += '<line x1="' + padding + '" y1="' + (height - padding) + '" x2="' + (width - padding) + '" y2="' + (height - padding) + '" stroke="#ccc" stroke-width="1"/>';
  html += '<line x1="' + padding + '" y1="' + padding + '" x2="' + padding + '" y2="' + (height - padding) + '" stroke="#ccc" stroke-width="1"/>';
  html += '<text x="' + (width/2) + '" y="' + (height - 5) + '" text-anchor="middle" font-size="12">' + escapeHtml(st.columnNames[xIdx]) + '</text>';
  html += '<text x="15" y="' + (height/2) + '" text-anchor="middle" font-size="12" transform="rotate(-90 15 ' + (height/2) + ')">' + escapeHtml(st.columnNames[yIdx]) + '</text>';

  pairs.forEach(p => {
    const cx = xScale(p.x);
    const cy = yScale(p.y);
    const isOutlier = p.x < xOutlierBounds.lowerBound || p.x > xOutlierBounds.upperBound ||
                      p.y < yOutlierBounds.lowerBound || p.y > yOutlierBounds.upperBound;
    const color = isOutlier ? '#ef4444' : '#10b981';
    const radius = isOutlier ? 6 : 4;
    html += '<circle cx="' + cx + '" cy="' + cy + '" r="' + radius + '" fill="' + color + '" opacity="0.7"/>';
  });

  html += '</svg>';
  if (!st.all) {
    html += '<div class="correlation-alternatives">';
    html += '<span class="correlation-alt-label">' + t('relation.analysis.alternative') + ':</span>';
    html += '<button class="btn-alt-pearson btn btn-outline btn-sm" data-testid="button-alt-pearson">Pearson</button>';
    html += '<button class="btn-alt-kendall btn btn-outline btn-sm" data-testid="button-alt-kendall">Kendall</button>';
    html += '</div>';
  }
  html += '</div>';

  const corrResultEl = st.target;
  if (corrResultEl) {
    corrResultEl.innerHTML = html;
    corrResultEl.querySelector('.btn-alt-pearson')?.addEventListener('click', () => {
      st.alternative('pearson');
    });
    corrResultEl.querySelector('.btn-alt-kendall')?.addEventListener('click', () => {
      st.alternative('kendall');
    });
  }
}

/**
 * Computes and renders Kendall's Tau-a correlation (standalone variant).
 * Counts concordant and discordant pairs: τ = (C - D) / (n(n-1)/2).
 *
 * Recommended for small samples (n < 30) and ordinal data.
 * O(n²) time complexity — may be slow for very large datasets.
 *
 * Note: Uses Tau-a (does not adjust for ties). Tau-b or Tau-c might be more appropriate
 * when many ties are expected.
 *
 * @param {Array<{x: number, y: number}>} pairs - Valid numeric pairs.
 * @param {number} xIdx - X column index.
 * @param {number} yIdx - Y column index.
 * @param {Object} [st=_deps.state] - Relation state.
 */
function renderKendallCorrelation(pairs, xIdx, yIdx, st = _deps.state) {
  const n = pairs.length;

  // Calculate Kendall's Tau
  let concordant = 0;
  let discordant = 0;

  for (let i = 0; i < n - 1; i++) {
    for (let j = i + 1; j < n; j++) {
      const xDiff = pairs[j].x - pairs[i].x;
      const yDiff = pairs[j].y - pairs[i].y;
      const product = xDiff * yDiff;
      if (product > 0) concordant++;
      else if (product < 0) discordant++;
    }
  }

  const totalPairs = (n * (n - 1)) / 2;
  const tau = totalPairs > 0 ? (concordant - discordant) / totalPairs : 0;

  st.result.value = tau;
  if (!st.target) return;
  const absTau = Math.abs(tau);
  let strength = t('relation.analysis.no_correlation');
  if (absTau >= 0.9) strength = t('relation.analysis.very_strong');
  else if (absTau >= 0.7) strength = t('relation.analysis.strong');
  else if (absTau >= 0.5) strength = t('relation.analysis.moderate');
  else if (absTau >= 0.3) strength = t('relation.analysis.weak');
  else if (absTau >= 0.1) strength = t('relation.analysis.very_weak');

  const colorClass = tau > 0.1 ? 'correlation-positive' : tau < -0.1 ? 'correlation-negative' : 'correlation-neutral';

  // Detect outliers using IQR method
  const xValues = pairs.map(p => p.x);
  const yValues = pairs.map(p => p.y);
  const xOutlierBounds = detectOutliers(xValues);
  const yOutlierBounds = detectOutliers(yValues);

  const outlierCount = pairs.filter(p =>
    p.x < xOutlierBounds.lowerBound || p.x > xOutlierBounds.upperBound ||
    p.y < yOutlierBounds.lowerBound || p.y > yOutlierBounds.upperBound
  ).length;

  let html = '<div class="correlation-chart">';
  html += '<div class="correlation-label">' + t('relation.analysis.kendall') + ' (τ)</div>';
  html += '<div class="correlation-value ' + colorClass + '">' + tau.toFixed(4) + '</div>';
  if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
  html += '<div class="correlation-label">n = ' + n + ' ' + t('relation.analysis.pairs') + ' | ' + t('relation.analysis.concordant') + ': ' + concordant + ' | ' + t('relation.analysis.discordant') + ': ' + discordant + '</div>';
  if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_kendall') + '</div>';

  if (n >= 30) {
    html += '<div class="correlation-warning">' + t('relation.analysis.warn_large_sample') + '</div>';
  }
  if (outlierCount > 0) {
    html += '<div class="correlation-warning">' + tf('relation.analysis.warn_outliers_detected', {count: outlierCount}) + '</div>';
  }

  // SVG scatter plot
  const width = 400;
  const height = 300;
  const padding = 40;

  const xMin = Math.min(...xValues);
  const xMax = Math.max(...xValues);
  const yMin = Math.min(...yValues);
  const yMax = Math.max(...yValues);

  const xScale = (v) => padding + ((v - xMin) / (xMax - xMin || 1)) * (width - 2 * padding);
  const yScale = (v) => height - padding - ((v - yMin) / (yMax - yMin || 1)) * (height - 2 * padding);

  html += '<svg class="correlation-scatter" viewBox="0 0 ' + width + ' ' + height + '">';
  html += '<line x1="' + padding + '" y1="' + (height - padding) + '" x2="' + (width - padding) + '" y2="' + (height - padding) + '" stroke="#ccc" stroke-width="1"/>';
  html += '<line x1="' + padding + '" y1="' + padding + '" x2="' + padding + '" y2="' + (height - padding) + '" stroke="#ccc" stroke-width="1"/>';
  html += '<text x="' + (width/2) + '" y="' + (height - 5) + '" text-anchor="middle" font-size="12">' + escapeHtml(st.columnNames[xIdx]) + '</text>';
  html += '<text x="15" y="' + (height/2) + '" text-anchor="middle" font-size="12" transform="rotate(-90 15 ' + (height/2) + ')">' + escapeHtml(st.columnNames[yIdx]) + '</text>';

  pairs.forEach(p => {
    const isOutlier = p.x < xOutlierBounds.lowerBound || p.x > xOutlierBounds.upperBound ||
                      p.y < yOutlierBounds.lowerBound || p.y > yOutlierBounds.upperBound;
    const color = isOutlier ? '#ef4444' : '#8b5cf6';
    const radius = isOutlier ? 6 : 4;
    html += '<circle cx="' + xScale(p.x) + '" cy="' + yScale(p.y) + '" r="' + radius + '" fill="' + color + '" opacity="0.7"/>';
  });

  html += '</svg>';
  if (!st.all) {
    html += '<div class="correlation-alternatives">';
    html += '<span class="correlation-alt-label">' + t('relation.analysis.alternative') + ':</span>';
    html += '<button class="btn-alt-pearson btn btn-outline btn-sm">Pearson</button>';
    html += '<button class="btn-alt-spearman btn btn-outline btn-sm">Spearman</button>';
    html += '</div>';
  }
  html += '</div>';

  const corrResultEl = st.target;
  if (corrResultEl) {
    corrResultEl.innerHTML = html;
    corrResultEl.querySelector('.btn-alt-pearson')?.addEventListener('click', () => st.alternative('pearson'));
    corrResultEl.querySelector('.btn-alt-spearman')?.addEventListener('click', () => st.alternative('spearman'));
  }
}

/**
 * Computes and renders Point-Biserial correlation (standalone variant).
 * Measures association between a binary variable and a continuous variable.
 * Formula: r_pb = ((M1 - M0) / σ) × √(n0·n1 / n²)
 *
 * Renders a dual-row dot plot showing group 0 and group 1 distributions with mean markers.
 *
 * @param {Array<{binary: number, numeric: number}>} pairs - Binary (0/1) + continuous value pairs.
 * @param {number} xIdx - Original X column index (for labelling).
 * @param {number} yIdx - Original Y column index (for labelling).
 * @param {number} binaryIdx - Column index of the binary variable.
 * @param {number} numericIdx - Column index of the continuous variable.
 * @param {Object} [st=_deps.state] - Relation state.
 */
function renderPointBiserialCorrelation(pairs, xIdx, yIdx, binaryIdx, numericIdx, st = _deps.state) {
  const n = pairs.length;
  const group0 = pairs.filter(p => p.binary === 0).map(p => p.numeric);
  const group1 = pairs.filter(p => p.binary === 1).map(p => p.numeric);

  const n0 = group0.length;
  const n1 = group1.length;
  const mean0 = group0.reduce((s, v) => s + v, 0) / n0;
  const mean1 = group1.reduce((s, v) => s + v, 0) / n1;
  const allValues = pairs.map(p => p.numeric);
  const meanAll = allValues.reduce((s, v) => s + v, 0) / n;
  const variance = allValues.reduce((s, v) => s + (v - meanAll) ** 2, 0) / n;
  const std = Math.sqrt(variance) || 1;

  const rpb = ((mean1 - mean0) / std) * Math.sqrt((n0 * n1) / (n * n));

  st.result.value = rpb;
  if (!st.target) return;
  const absRpb = Math.abs(rpb);
  let strength = t('relation.analysis.no_correlation');
  if (absRpb >= 0.9) strength = t('relation.analysis.very_strong');
  else if (absRpb >= 0.7) strength = t('relation.analysis.strong');
  else if (absRpb >= 0.5) strength = t('relation.analysis.moderate');
  else if (absRpb >= 0.3) strength = t('relation.analysis.weak');
  else if (absRpb >= 0.1) strength = t('relation.analysis.very_weak');

  const colorClass = rpb > 0.1 ? 'correlation-positive' : rpb < -0.1 ? 'correlation-negative' : 'correlation-neutral';

  let html = '<div class="correlation-chart">';
  html += '<div class="correlation-label">' + t('relation.analysis.method_pointbiserial') + '</div>';
  html += '<div class="correlation-value ' + colorClass + '">' + rpb.toFixed(4) + '</div>';
  if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
  html += '<div class="correlation-label">n = ' + n + ' | Group 0: ' + n0 + ' (mean=' + mean0.toFixed(2) + ') | Group 1: ' + n1 + ' (mean=' + mean1.toFixed(2) + ')</div>';
  if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_pointbiserial') + '</div>';

  if (n < 30) {
    html += '<div class="correlation-warning">' + t('relation.analysis.warn_small_sample_power') + '</div>';
  }
  if (Math.min(n0, n1) < 5) {
    html += '<div class="correlation-warning">' + t('relation.analysis.warn_unbalanced') + '</div>';
  }

  // Box plot visualization
  const width = 400;
  const height = 200;
  const padding = 50;

  const allMin = Math.min(...allValues);
  const allMax = Math.max(...allValues);
  const scale = (v) => padding + ((v - allMin) / (allMax - allMin || 1)) * (width - 2 * padding);

  html += '<svg class="correlation-scatter" viewBox="0 0 ' + width + ' ' + height + '">';
  html += '<line x1="' + padding + '" y1="' + (height - 30) + '" x2="' + (width - padding) + '" y2="' + (height - 30) + '" stroke="#ccc" stroke-width="1"/>';

  // Draw group 0 points
  group0.forEach(v => {
    html += '<circle cx="' + scale(v) + '" cy="50" r="4" fill="#f59e0b" opacity="0.6"/>';
  });
  html += '<line x1="' + scale(mean0) + '" y1="40" x2="' + scale(mean0) + '" y2="60" stroke="#f59e0b" stroke-width="3"/>';
  html += '<text x="' + 20 + '" y="55" font-size="11" fill="#666">0</text>';

  // Draw group 1 points
  group1.forEach(v => {
    html += '<circle cx="' + scale(v) + '" cy="100" r="4" fill="#06b6d4" opacity="0.6"/>';
  });
  html += '<line x1="' + scale(mean1) + '" y1="90" x2="' + scale(mean1) + '" y2="110" stroke="#06b6d4" stroke-width="3"/>';
  html += '<text x="' + 20 + '" y="105" font-size="11" fill="#666">1</text>';

  html += '<text x="' + (width/2) + '" y="' + (height - 5) + '" text-anchor="middle" font-size="12">' + escapeHtml(st.columnNames[numericIdx]) + '</text>';
  html += '</svg>';
  html += '</div>';

  const corrResultEl = st.target;
  if (corrResultEl) corrResultEl.innerHTML = html;
}

/**
 * Computes and renders the Phi coefficient for two binary variables (standalone variant).
 * Constructs a 2×2 contingency table (a, b, c, d) and computes:
 *   φ = (ad - bc) / √((a+b)(c+d)(a+c)(b+d))
 *
 * Equivalent to Pearson correlation on two binary variables.
 * Warns if any cell count < 5 (Fisher's exact test may be more appropriate).
 *
 * @param {Array<{x: number, y: number}>} pairs - Binary (0/1) pairs.
 * @param {number} xIdx - X column index.
 * @param {number} yIdx - Y column index.
 * @param {Object} [st=_deps.state] - Relation state.
 */
function renderPhiCorrelation(pairs, xIdx, yIdx, st = _deps.state) {
  const n = pairs.length;

  // Build 2x2 contingency table
  let a = 0, b = 0, c = 0, d = 0;
  pairs.forEach(p => {
    if (p.x === 1 && p.y === 1) a++;
    else if (p.x === 1 && p.y === 0) b++;
    else if (p.x === 0 && p.y === 1) c++;
    else d++;
  });

  const numerator = (a * d) - (b * c);
  const denominator = Math.sqrt((a + b) * (c + d) * (a + c) * (b + d));
  const phi = denominator === 0 ? 0 : numerator / denominator;

  st.result.value = phi;
  if (!st.target) return;
  const absPhi = Math.abs(phi);
  let strength = t('relation.analysis.no_association');
  if (absPhi >= 0.5) strength = t('relation.analysis.strong');
  else if (absPhi >= 0.3) strength = t('relation.analysis.moderate');
  else if (absPhi >= 0.1) strength = t('relation.analysis.weak');
  else if (absPhi >= 0.05) strength = t('relation.analysis.very_weak');

  const colorClass = phi > 0.1 ? 'correlation-positive' : phi < -0.1 ? 'correlation-negative' : 'correlation-neutral';

  let html = '<div class="correlation-chart">';
  html += '<div class="correlation-label">' + t('relation.analysis.method_phi') + '</div>';
  html += '<div class="correlation-value ' + colorClass + '">' + phi.toFixed(4) + '</div>';
  if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
  html += '<div class="correlation-label">n = ' + n + '</div>';
  if (!st.result.unique) html += '<div class="correlation-note">' + t('relation.analysis.help_phi') + '</div>';

  if (n < 30) {
    html += '<div class="correlation-warning">' + t('relation.analysis.warn_small_sample_power') + '</div>';
  }
  const minCell = Math.min(a, b, c, d);
  if (minCell < 5) {
    html += '<div class="correlation-warning">' + t('relation.analysis.warn_fisher') + '</div>';
  }

  html += '<table class="phi-table">';
  html += '<tr><th></th><th>' + escapeHtml(st.columnNames[yIdx]) + '=1</th><th>' + escapeHtml(st.columnNames[yIdx]) + '=0</th><th>' + t('relation.pivot.total') + '</th></tr>';
  html += '<tr><th>' + escapeHtml(st.columnNames[xIdx]) + '=1</th><td>' + a + '</td><td>' + b + '</td><td>' + (a + b) + '</td></tr>';
  html += '<tr><th>' + escapeHtml(st.columnNames[xIdx]) + '=0</th><td>' + c + '</td><td>' + d + '</td><td>' + (c + d) + '</td></tr>';
  html += '<tr><th>' + t('relation.pivot.total') + '</th><td>' + (a + c) + '</td><td>' + (b + d) + '</td><td>' + n + '</td></tr>';
  html += '</table>';
  html += '</div>';

  const corrResultEl = st.target;
  if (corrResultEl) corrResultEl.innerHTML = html;
}

/**
 * Renders Cramér's V result (standalone variant).
 * V is already computed by the caller; this function handles strength labelling,
 * visual bar chart, and output to the correlation result container.
 *
 * Cramér's V = √(χ² / (n × (min(r, c) - 1))), range [0, 1].
 *
 * @param {number} v - Pre-computed Cramér's V value.
 * @param {number} n - Total observation count.
 * @param {number} xIdx - X column index.
 * @param {number} yIdx - Y column index.
 * @param {number} xCategories - Number of unique X categories.
 * @param {number} yCategories - Number of unique Y categories.
 * @param {Object} [st=_deps.state] - Relation state.
 */
function renderCramersV(v, n, xIdx, yIdx, xCategories, yCategories, st = _deps.state) {
  st.result.value = v;
  if (!st.target) return;
  let strength = t('relation.analysis.no_association');
  if (v >= 0.5) strength = t('relation.analysis.strong');
  else if (v >= 0.3) strength = t('relation.analysis.moderate');
  else if (v >= 0.1) strength = t('relation.analysis.weak');
  else if (v >= 0.05) strength = t('relation.analysis.very_weak');

  const colorClass = v >= 0.3 ? 'correlation-positive' : v >= 0.1 ? 'correlation-neutral' : 'correlation-neutral';

  let html = '<div class="correlation-chart">';
  html += '<div class="correlation-label">' + t('relation.analysis.cramers_v_label') + '</div>';
  html += '<div class="correlation-value ' + colorClass + '">' + v.toFixed(4) + '</div>';
  if (!st.result.unique) html += '<div class="correlation-label">' + strength + '</div>';
  html += '<div class="correlation-label">n = ' + n + ' ' + t('relation.analysis.pairs') + ' | ' + xCategories + ' × ' + yCategories + ' ' + t('relation.analysis.categories') + '</div>';

  html += `<div class="correlation-label">χ² = ${(v*v*n*(Math.min(xCategories,yCategories)-1)).toFixed(2)}</div>`;
  // Visual bar for Cramér's V (0 to 1)
  const width = 300;
  const barHeight = 30;

  html += '<svg viewBox="0 0 ' + width + ' ' + (barHeight + 20) + '" style="width: 300px; height: 50px;">';
  html += '<rect x="0" y="0" width="' + width + '" height="' + barHeight + '" fill="#e5e7eb" rx="4"/>';
  html += '<rect x="0" y="0" width="' + (v * width) + '" height="' + barHeight + '" fill="#10b981" rx="4"/>';
  html += '<text x="10" y="' + (barHeight + 15) + '" font-size="11" fill="#666">0</text>';
  html += '<text x="' + (width - 10) + '" y="' + (barHeight + 15) + '" font-size="11" fill="#666" text-anchor="end">1</text>';
  html += '</svg>';

  html += '</div>';

  const corrResultEl = st.target;
  if (corrResultEl) corrResultEl.innerHTML = html;
}

/** Evaluate once per pair, rendering charts only when a detail is opened. */
export function analyzeAllPairs(st = _deps.state) {
  const view = st.container ? st.container.querySelector('.view-analysis .analysis-pairwise') : el('.view-analysis .analysis-pairwise');
  const target = view?.querySelector('.correlation-result');
  if (!target) return;
  const method = view.querySelector('.corr-method')?.value || 'auto';
  const cols = analysisColumns(st, _deps);
  const results = [];
  for (let i = 0; i < cols.length; i++) {
    for (const y of cols.slice(i + 1)) {
      const x = cols[i];
      if (compatible(method,x,y)) results.push({x,y,result: runPair(st,x,y,method,null,true)});
    }
  }
  const score = r => r.result.value === null ? -1 : Math.abs(r.result.value);
  results.sort((a,b) => score(b) - score(a));
  getUiState(st).analysisResult = { type: 'pairs', results: results.map(r => r.result) };
  if (!results.length) { target.textContent = minimumText(method); return; }
  const label = id => view.querySelector(`.corr-method option[value="${id}"]`)?.textContent || id;
  const accordion = document.createElement('div');
  accordion.className = 'correlation-accordion';
  target.replaceChildren(accordion);
  for (const {x,y,result} of results) {
    const item = document.createElement('div');
    item.className = 'corr-accordion-item';
    const abs = Math.abs(result.value);
    const strength = abs >= .5 ? 'strong' : abs >= .3 ? 'moderate' : abs >= .1 ? 'weak' : 'none';
    const value = result.issue ? '— ' + t(result.issue) : result.value.toFixed(4);
    item.innerHTML = `<div class="corr-accordion-header corr-${strength}">
      <span class="corr-accordion-title">${escapeHtml(x.label)} × ${escapeHtml(y.label)}</span>
      <span class="corr-accordion-meta">${escapeHtml(label(result.method))}: ${value} · ${sampleText(result,t)}</span>
      <span class="corr-accordion-arrow">▶</span></div>
      ${result.unique ? `<div class="correlation-warning">${t('relation.analysis.unique_categories')}</div>` : ''}
      <div class="corr-accordion-content" style="display:none"></div>`;
    accordion.append(item);
    const content = item.lastElementChild;
    item.firstElementChild.onclick = () => {
      const open = content.style.display === 'none';
      content.style.display = open ? 'block' : 'none';
      item.querySelector('.corr-accordion-arrow').textContent = open ? '▼' : '▶';
      if (!open || content.childElementCount) return;
      const detail = document.createElement('div');
      detail.className = 'pair-detail-content';
      content.append(detail);
      runPair(st,x,y,result.method,detail,true);
      for (const alt of ['pearson','spearman','kendall','phi','pointbiserial','cramers']) {
        if (alt === result.method || !compatible(alt,x,y)) continue;
        const btn = document.createElement('button');
        btn.className = 'btn btn-outline btn-sm try-alt-btn';
        btn.textContent = label(alt);
        btn.onclick = () => runPair(st,x,y,alt,detail,true);
        content.append(btn);
      }
    };
  }
}
