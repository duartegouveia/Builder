import { analysisColumns, completeCases, normalizeCell, sampleText, constant, pearson } from '../core/analysis-columns.js';
/**
 * @module views/matrix
 * @description Correlation matrix heatmap and multivariate analysis UI.
 * Provides computation and rendering of correlation/mutual-information matrices
 * with heatmap visualization, plus a multivariate analysis configuration panel
 * supporting PCA, factor analysis, canonical correlation, and MANOVA methods.
 *
 * Patterns: dependency-injection via `_deps`, DOM-based rendering, clone-and-replace
 * for event listener cleanup, matrix symmetry optimization (compute upper triangle only).
 *
 * Potential issues:
 * - `matrixToNumeric` silently returns null for unrecognized types, which may hide data issues.
 * - `calculateMatrix` uses `Math.min/max(...arr)` on potentially large arrays (stack overflow risk).
 * - `discretizeArr` inside `calculateMatrix` is redefined on every MI cell computation (could be hoisted).
 * - Local `t()` at bottom shadows any module-level import; relies on `window.t` global.
 * - `updateMultivariateUI` mutates DOM directly with `_bound` flags — fragile if DOM is rebuilt externally.
 */

let _deps = {};

/**
 * @function setMatrixDeps
 * @description Injects external dependencies used by this module.
 * Called once during application bootstrap to provide shared utilities
 * (state, escapeHtml, getAtt, getSortedIndices, getUiState, runMultivariate).
 * @param {Object} deps - Dependency map containing shared functions and state references.
 */
export function setMatrixDeps(deps) {
  _deps = deps;
}

/**
 * @function initMatrixView
 * @description Initializes the correlation/MI matrix analysis panel.
 * Binds the "Calculate" button click to `calculateMatrix`, and toggles
 * the method-select row visibility based on the selected matrix type
 * (hidden for mutual information, shown for correlation).
 * Uses clone-and-replace pattern to prevent duplicate event listeners on re-init.
 * @param {Object} [st] - Relation state object. Falls back to `_deps.state`.
 */
export function initMatrixView(st) {
  if (!st) st = _deps.state;
  const container = st.container || document.querySelector('.relation-container');
  if (!container) return;
  const matrixView = container.querySelector('.view-analysis .analysis-matrix');
  if (!matrixView) return;
  const matrixResult = matrixView.querySelector('.matrix-result');
  if (matrixResult && !matrixResult.innerHTML.trim()) {
    matrixResult.innerHTML = '<p class="text-muted-foreground text-center py-8">' + t('relation.analysis.select_calc_msg') + '</p>';
  }
  if (matrixResult) {
    const hint = matrixView.querySelector('.analysis-minimum') || document.createElement('p');
    hint.className = 'analysis-minimum text-muted-foreground';
    const type = matrixView.querySelector('.matrix-type-select');
    const updateHint = () => {
      hint.textContent = t('relation.analysis.matrix_min') + (type?.value === 'mi' ? '' : ' ' + t('relation.analysis.variation_required'));
    };
    if (type) type.onchange = updateHint;
    updateHint();
    matrixResult.before(hint);
  }
  const calcBtn = matrixView.querySelector('.btn-calculate-matrix');
  if (calcBtn) {
    const newBtn = calcBtn.cloneNode(true);
    calcBtn.parentNode.replaceChild(newBtn, calcBtn);
    newBtn.addEventListener('click', () => calculateMatrix(st));
  }
  const typeSelect = matrixView.querySelector('.matrix-type-select');
  const methodRow = matrixView.querySelector('.matrix-method-select')?.closest('.matrix-config-row');
  if (typeSelect && methodRow) {
    typeSelect.addEventListener('change', () => {
      methodRow.style.display = typeSelect.value === 'mi' ? 'none' : 'flex';
    });
  }
}

/**
 * @function matrixToNumeric
 * @description Converts a cell value to a numeric representation suitable for
 * correlation/MI computation. Handles int, float, date, datetime, time, number
 * (object with `.value`), boolean, relation/file (count of items), and multi-types.
 * Returns null for values that cannot be converted.
 * @param {*} val - The raw cell value.
 * @param {string} type - The column type (e.g., 'int', 'float', 'date', 'boolean').
 * @param {string} [derivedType] - Optional derived type hint ('numeric', 'count', 'multi_numeric', 'multi_count').
 * @returns {number|null} Numeric representation or null if not convertible.
 */
export function matrixToNumeric(val, type, derivedType) {
  const cell = normalizeCell(val, type || '', derivedType);
  return typeof cell.value === 'number' ? cell.value : null;
}

/**
 * @function matrixComputeSpearman
 * @description Computes Spearman's rank correlation coefficient. Converts both
 * arrays to fractional ranks (handling ties via average rank), then computes
 * Pearson correlation on the ranks.
 * @param {number[]} xArr - First variable values.
 * @param {number[]} yArr - Second variable values.
 * @returns {number} Spearman rank correlation in [-1, 1].
 */
function matrixComputeSpearman(xArr, yArr) {
  function rank(arr) {
    const sorted = arr.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
    const ranks = new Array(arr.length);
    let k = 0;
    while (k < sorted.length) {
      let l = k;
      while (l < sorted.length && sorted[l].v === sorted[k].v) l++;
      const avgRank = (k + 1 + l) / 2;
      for (let m = k; m < l; m++) ranks[sorted[m].i] = avgRank;
      k = l;
    }
    return ranks;
  }
  const xRanks = rank(xArr);
  const yRanks = rank(yArr);
  return pearson(xRanks, yRanks);
}

/**
 * @function matrixComputeKendall
 * @description Computes Kendall's tau-b rank correlation coefficient using the
 * concordant/discordant pairs method. Iterates all unique pairs (i,j) and counts
 * whether the ordering is consistent across both variables.
 * O(n²) complexity — may be slow for large datasets.
 * @param {number[]} xArr - First variable values.
 * @param {number[]} yArr - Second variable values.
 * @returns {number} Kendall's tau in [-1, 1], or 0 if fewer than 2 points.
 */
function matrixComputeKendall(xArr, yArr) {
  const n = xArr.length;
  if (n < 2) return 0;
  let concordant = 0, discordant = 0;
  for (let i = 0; i < n - 1; i++) {
    for (let j = i + 1; j < n; j++) {
      const product = (xArr[j] - xArr[i]) * (yArr[j] - yArr[i]);
      if (product > 0) concordant++;
      else if (product < 0) discordant++;
    }
  }
  const totalPairs = (n * (n - 1)) / 2;
  return totalPairs > 0 ? (concordant - discordant) / totalPairs : 0;
}

/**
 * @function matrixHeatmapColor
 * @description Maps a numeric value to an RGB color string for heatmap cells.
 * For correlation matrices (range [-1, 1]): blue for negative, white at zero, red for positive.
 * For non-correlation (e.g., mutual information, range [0, 1]): white to red scale.
 * Values are clamped to the valid range before mapping.
 * @param {number} value - The numeric value to map.
 * @param {boolean} isCorrelation - If true, uses diverging blue-white-red scale; otherwise white-red.
 * @returns {string} CSS `rgb(r,g,b)` color string.
 */
export function matrixHeatmapColor(value, isCorrelation) {
  if (isCorrelation) {
    const clamped = Math.max(-1, Math.min(1, value));
    let r, g, b;
    if (clamped < 0) {
      const t = 1 + clamped;
      r = Math.round(0 + t * 255);
      g = Math.round(0 + t * 255);
      b = Math.round(255);
    } else {
      const t = clamped;
      r = Math.round(255);
      g = Math.round(255 - t * 255);
      b = Math.round(255 - t * 255);
    }
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  } else {
    const t = Math.max(0, Math.min(1, value));
    const r = Math.round(255);
    const g = Math.round(255 - t * 255);
    const b = Math.round(255 - t * 255);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
}

/**
 * @function calculateMatrix
 * @description Computes and renders a correlation or mutual information matrix
 * as an HTML heatmap table. Steps:
 * 1. Identifies numeric-compatible columns (int, float, date, time, boolean, number kind, relation count, multi-types).
 * 2. Extracts column data using sorted indices and normalizes via the shared descriptor.
 * 3. Computes pairwise values using Pearson/Spearman/Kendall (correlation) or binned MI.
 * 4. Exploits matrix symmetry: only computes upper triangle, mirrors to lower.
 * 5. Renders an HTML table with heatmap coloring via `matrixHeatmapColor`.
 * 6. Stores result in `getUiState(st).analysisResult` for export/reuse.
 *
 * Potential issues:
 * - `discretizeArr` uses `Math.min/max(...arr)` spread which can overflow the call stack on very large arrays.
 * - The `discretizeArr` function is re-declared inside the inner loop (every MI cell pair) — should be hoisted.
 *
 * @param {Object} [st] - Relation state object. Falls back to `_deps.state`.
 */
export function calculateMatrix(st) {
  if (!st) st = _deps.state;
  const container = st.container || document.querySelector('.relation-container');
  if (!container) return;
  const matrixView = container.querySelector('.view-analysis .analysis-matrix');
  if (!matrixView) return;
  const resultEl = matrixView.querySelector('.matrix-result');
  if (!resultEl) return;
  const typeSelect = matrixView.querySelector('.matrix-type-select');
  const methodSelect = matrixView.querySelector('.matrix-method-select');
  const matrixType = typeSelect ? typeSelect.value : 'correlation';
  const method = methodSelect ? methodSelect.value : 'pearson';

  const { escapeHtml, getSortedIndices, getUiState } = _deps;
  const t = window.t || (k => k);
  const tf = window.tf || ((k) => k);

  getUiState(st).analysisResult = null;
  const numCols = analysisColumns(st, _deps).filter(c => c.quantitative);
  if (numCols.length < 2) {
    resultEl.innerHTML = '<p class="text-muted-foreground">' + tf('relation.analysis.need_2_matrix', {count: numCols.length}) + '</p>';
    return;
  }

  const indices = getSortedIndices(st);
  const n = numCols.length;
  const matrix = [], samples = [];
  for (let i = 0; i < n; i++) {
    matrix[i] = [];
    samples[i] = [];
    for (let j = 0; j < n; j++) {
      if (j < i) {
        matrix[i][j] = matrix[j][i];
        samples[i][j] = samples[j][i];
      } else {
        const {rows, sample} = completeCases(indices, [numCols[i], numCols[j]]);
        samples[i][j] = sample;
        const xData = rows.map(r => r[0]), yData = rows.map(r => r[1]);
        if (sample.n < 2) {
          matrix[i][j] = null;
          sample.issue = 'relation.analysis.not_enough_data';
        } else if (matrixType === 'mi') {
          const bins = 10;
          function discretizeArr(arr) {
            const mn = Math.min(...arr);
            const mx = Math.max(...arr);
            const range = mx - mn || 1;
            return arr.map(v => Math.min(bins - 1, Math.floor((v - mn) / range * bins)));
          }
          const dX = discretizeArr(xData);
          const dY = discretizeArr(yData);
          const joint = {}, margX = {}, margY = {};
          let total = dX.length;
          for (let k = 0; k < total; k++) {
            const key = dX[k] + '|' + dY[k];
            joint[key] = (joint[key] || 0) + 1;
            margX[dX[k]] = (margX[dX[k]] || 0) + 1;
            margY[dY[k]] = (margY[dY[k]] || 0) + 1;
          }
          let mi = 0;
          for (const key of Object.keys(joint)) {
            const parts = key.split('|');
            const pxy = joint[key] / total;
            const px = margX[parts[0]] / total;
            const py = margY[parts[1]] / total;
            if (pxy > 0 && px > 0 && py > 0) mi += pxy * Math.log(pxy / (px * py));
          }
          matrix[i][j] = mi;
        } else if (constant(xData) || constant(yData)) {
          matrix[i][j] = null;
          sample.issue = 'relation.analysis.no_variation';
        } else if (i === j) {
          matrix[i][j] = 1;
        } else {
          if (method === 'spearman') matrix[i][j] = matrixComputeSpearman(xData, yData);
          else if (method === 'kendall') matrix[i][j] = matrixComputeKendall(xData, yData);
          else matrix[i][j] = pearson(xData, yData);
        }
      }
    }
  }

  const isCorrelation = matrixType === 'correlation';
  const maxMiVal = isCorrelation ? 1 : Math.max(...matrix.flat());

  let html = '<div style="overflow-x:auto;"><table class="matrix-heatmap"><thead><tr><th></th>';
  numCols.forEach(col => {
    html += '<th class="rotated">' + escapeHtml(col.label) + '</th>';
  });
  html += '</tr></thead><tbody>';
  for (let i = 0; i < n; i++) {
    html += '<tr><th>' + escapeHtml(numCols[i].label) + '</th>';
    for (let j = 0; j < n; j++) {
      const val = matrix[i][j];
      const normalizedVal = isCorrelation ? val : (maxMiVal > 0 ? val / maxMiVal : 0);
      const bgColor = matrixHeatmapColor(isCorrelation ? val : normalizedVal, isCorrelation);
      const textColor = Math.abs(isCorrelation ? val : normalizedVal) > 0.6 ? '#fff' : '#000';
      const sample = samples[i][j];
      const value = val == null ? '— ' + t(sample.issue || 'relation.analysis.invalid_value') : val.toFixed(4);
      const style = val == null ? '' : `background:${bgColor};color:${textColor};`;
      html += `<td style="${style}">${value}<br><small>${sampleText(sample, t)}</small></td>`;
    }
    html += '</tr>';
  }
  html += '</tbody></table></div>';

  resultEl.innerHTML = html;
  getUiState(st).analysisResult = { type: 'matrix', matrixType, method, matrix, samples, columns: numCols.map(c => c.name) };
}

/**
 * @function initMultivariateView
 * @description Initializes the multivariate analysis panel UI. Binds the "Run"
 * button to `_deps.runMultivariate` and the method-select dropdown to
 * `updateMultivariateUI` for dynamic config panel updates. Uses clone-and-replace
 * pattern for event listener cleanup on re-init. Shows introductory placeholder
 * text if the result area is empty.
 * @param {Object} [st] - Relation state object. Falls back to `_deps.state`.
 */
export function initMultivariateView(st) {
  if (!st) st = _deps.state;
  const container = st.container || document.querySelector('.relation-container');
  if (!container) return;
  const mvView = container.querySelector('.view-analysis .analysis-multivariate');
  if (!mvView) return;
  const mvResult = mvView.querySelector('.multivariate-result');
  if (mvResult && !mvResult.innerHTML.trim()) {
    mvResult.innerHTML = '<p class="text-muted-foreground text-center py-8">' + t('relation.analysis.multivariate_intro') + '</p>';
  }
  const runBtn = mvView.querySelector('.btn-run-multivariate');
  if (runBtn) {
    const newBtn = runBtn.cloneNode(true);
    runBtn.parentNode.replaceChild(newBtn, runBtn);
    newBtn.addEventListener('click', () => _deps.runMultivariate(st));
  }
  const methodSelect = mvView.querySelector('.multivariate-method-select');
  if (methodSelect) {
    const newSelect = methodSelect.cloneNode(true);
    methodSelect.parentNode.replaceChild(newSelect, methodSelect);
    newSelect.addEventListener('change', () => updateMultivariateUI(st));
    updateMultivariateUI(st);
  }
}

/**
 * @function updateMultivariateUI
 * @description Updates the multivariate analysis configuration panel based on the
 * selected analysis method. Handles:
 * - PCA / Factor analysis: shows component count row, hides method-specific configs.
 * - Canonical correlation: shows dual column selectors (X predictors, Y outcomes).
 * - MANOVA: shows grouping column selector from categorical columns.
 * Also manages the numeric column checkbox grid with select-all/unselect-all buttons,
 * and auto-sizes checkbox labels to the widest column name.
 *
 * Potential issues:
 * - Uses `_bound` flag on DOM elements to prevent duplicate listeners — fragile if DOM is rebuilt externally.
 * - `requestAnimationFrame` for measuring label widths may race with CSS transitions.
 * - Removes and re-creates dynamic config divs on every call, which could cause flicker.
 *
 * @param {Object} [st] - Relation state object. Falls back to `_deps.state`.
 */
export function updateMultivariateUI(st) {
  if (!st) st = _deps.state;
  const { escapeHtml } = _deps;
  const container = st.container || document.querySelector('.relation-container');
  if (!container) return;
  const mvView = container.querySelector('.view-analysis .analysis-multivariate');
  if (!mvView) return;
  const methodSelect = mvView.querySelector('.multivariate-method-select');
  const method = methodSelect ? methodSelect.value : 'pca';
  const componentsRow = mvView.querySelector('.pca-components-row');
  if (componentsRow) componentsRow.style.display = (method === 'pca' || method === 'factor') ? 'flex' : 'none';

  let canonicalConfig = mvView.querySelector('.canonical-config-dynamic');
  let manovaConfig = mvView.querySelector('.manova-config-dynamic');
  if (canonicalConfig) canonicalConfig.remove();
  if (manovaConfig) manovaConfig.remove();

  const cols = analysisColumns(st, _deps);
  const numCols = cols.filter(c => c.quantitative);
  const catCols = cols.filter(c => c.effectiveType === 'categorical');
  const result = mvView.querySelector('.multivariate-result');
  if (result) {
    const hint = mvView.querySelector('.analysis-minimum') || document.createElement('p');
    hint.className = 'analysis-minimum text-muted-foreground';
    hint.textContent = t(method === 'canonical' ? 'relation.analysis.canonical_min' : method === 'manova' ? 'relation.analysis.manova_min' : 'relation.analysis.mv_min');
    result.before(hint);
  }

  const checkboxContainer = mvView.querySelector('.mv-col-checkboxes');
  if (checkboxContainer) {
    const currentColKey = numCols.map(c => c.idx + ':' + c.label).join(',');
    if (checkboxContainer.dataset.colKey !== currentColKey) {
      checkboxContainer.dataset.colKey = currentColKey;
      checkboxContainer.innerHTML = numCols.map(c =>
        `<label class="mv-col-checkbox-label"><input type="checkbox" class="mv-col-cb" data-col-idx="${c.idx}" checked> ${escapeHtml(c.label)}</label>`
      ).join('');
      requestAnimationFrame(() => {
        let maxW = 0;
        checkboxContainer.querySelectorAll('.mv-col-checkbox-label').forEach(lbl => {
          const w = lbl.scrollWidth;
          if (w > maxW) maxW = w;
        });
        if (maxW > 0) checkboxContainer.style.setProperty('--mv-col-min-w', maxW + 'px');
      });
    }
  }

  const selectAllBtn = mvView.querySelector('.mv-select-all');
  const unselectAllBtn = mvView.querySelector('.mv-unselect-all');
  if (selectAllBtn && !selectAllBtn._bound) {
    selectAllBtn._bound = true;
    selectAllBtn.addEventListener('click', () => {
      mvView.querySelectorAll('.mv-col-cb').forEach(cb => cb.checked = true);
    });
  }
  if (unselectAllBtn && !unselectAllBtn._bound) {
    unselectAllBtn._bound = true;
    unselectAllBtn.addEventListener('click', () => {
      mvView.querySelectorAll('.mv-col-cb').forEach(cb => cb.checked = false);
    });
  }

  const colSelector = mvView.querySelector('.multivariate-column-selector');
  if (colSelector) {
    colSelector.style.display = method === 'canonical' ? 'none' : '';
  }

  const configArea = mvView.querySelector('.multivariate-config');
  if (!configArea) return;

  if (method === 'canonical') {
    const div = document.createElement('div');
    div.className = 'canonical-config-dynamic';
    let optionsHtml = numCols.map(c => '<option value="' + c.idx + '">' + escapeHtml(c.label) + '</option>').join('');
    div.innerHTML = '<div class="canonical-column-lists">' +
      '<div class="canonical-column-list"><label>X:</label><select class="canonical-x-select" multiple>' + optionsHtml + '</select></div>' +
      '<div class="canonical-column-list"><label>Y:</label><select class="canonical-y-select" multiple>' + optionsHtml + '</select></div>' +
      '</div>';
    configArea.appendChild(div);
  }

  if (method === 'manova') {
    const div = document.createElement('div');
    div.className = 'manova-config-dynamic';
    let catOptions = catCols.map(c => '<option value="' + c.idx + '">' + escapeHtml(c.label) + '</option>').join('');
    div.innerHTML = '<div class="manova-group-config"><label>' + t('relation.analysis.group_column') + ':</label><select class="manova-group-select pivot-select">' + catOptions + '</select>' +
      '</div>';
    configArea.appendChild(div);
  }
}

/**
 * @function t
 * @description Module-level translation helper. Delegates to the global `window.t`
 * function if available, otherwise returns the key as-is. This local definition
 * shadows any imported `t` and ensures the module works even if the global
 * translation system is not yet initialized.
 * @param {string} key - Translation key.
 * @returns {string} Translated string or the key itself as fallback.
 */
function t(key) {
  return (window.t || (k => k))(key);
}
