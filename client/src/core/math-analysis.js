/**
 * @module core/math-analysis
 * @description Multivariate statistical analysis module providing PCA, Factor Analysis,
 * Canonical Correlation, and MANOVA. Also includes fundamental linear algebra operations
 * (matrix determinant, inverse, multiplication, trace, addition).
 *
 * Uses a dependency injection pattern via `_deps` for accessing shared utilities
 * (`getSortedIndices`, `matrixToNumeric`, `t`, `escapeHtml`, `getUiState`, `state`).
 *
 * Numerical concerns:
 * - Power iteration for eigenvalue decomposition may not converge for ill-conditioned matrices
 *   or matrices with repeated eigenvalues.
 * - Random initial vector in power iteration can lead to non-deterministic results.
 * - No explicit check for numerical overflow in matrix operations.
 * - Division by `(n - 1 || 1)` in covariance handles n=1 but produces 0-variance, which
 *   downstream code may not expect.
 * - Wilks' Lambda computed as detW/detT can suffer from floating-point precision issues
 *   with large matrices.
 */

let _deps = {};

/**
 * @function setMathAnalysisDeps
 * @description Sets the dependency injection object used by all functions in this module.
 * Must be called before any analysis functions are invoked.
 * @param {Object} deps - Dependencies object containing:
 *   - `getSortedIndices(st)`: returns sorted row indices
 *   - `matrixToNumeric(value, type)`: converts cell value to a number or null
 *   - `t(key)`: translation function
 *   - `escapeHtml(str)`: HTML escaping utility
 *   - `getUiState(st)`: returns UI state object for storing analysis results
 *   - `state`: default relation state object
 */
export function setMathAnalysisDeps(deps) {
  _deps = deps;
}


/**
 * @function mvGetNumericData
 * @description Extracts numeric column data from the relation state, filtered by user-selected
 * checkboxes in the multivariate analysis view. Only rows where all selected numeric columns
 * have non-null values are included (complete-case analysis).
 * @param {Object} st - Relation state object with `columnNames`, `columnTypes`, `relation.items`, `container`
 * @returns {{ numCols: Array<{idx: number, name: string, type: string}>, rows: number[][] }}
 *   `numCols` describes the selected numeric columns; `rows` is a matrix of numeric values.
 *
 * Numerical concern: Complete-case deletion may drastically reduce sample size if missing
 * data is common, potentially leading to biased or underpowered analyses.
 *
 * Possible bug: If `container` is null and no `.relation-container` exists in DOM,
 * `mvView` will be null, `selectedIdxs` will be empty, and all numeric columns are included
 * — this is intentional fallback behavior but undocumented.
 */
export function mvGetNumericData(st) {
  const numericTypes = ['int', 'float', 'date', 'datetime', 'time'];
  const colNames = st.columnNames || Object.keys(st.relation.columns);
  const colTypes = st.columnTypes || Object.values(st.relation.columns);

  const container = st.container || document.querySelector('.relation-container');
  const mvView = container ? container.querySelector('.view-analysis .analysis-multivariate') : null;
  const selectedIdxs = new Set();
  if (mvView) {
    const cbs = mvView.querySelectorAll('.mv-col-cb:checked');
    cbs.forEach(cb => selectedIdxs.add(parseInt(cb.dataset.colIdx)));
  }

  const numCols = [];
  for (let i = 0; i < colNames.length; i++) {
    if (numericTypes.includes(colTypes[i])) {
      if (selectedIdxs.size === 0 || selectedIdxs.has(i)) {
        numCols.push({ idx: i, name: colNames[i], type: colTypes[i] });
      }
    }
  }
  const indices = _deps.getSortedIndices(st);
  const rows = [];
  indices.forEach(i => {
    const row = numCols.map(c => _deps.matrixToNumeric(st.relation.items[i][c.idx], c.type));
    if (row.every(v => v !== null)) rows.push(row);
  });
  return { numCols, rows };
}

/**
 * @function mvStandardize
 * @description Standardizes a data matrix to zero mean and unit standard deviation (z-scores)
 * for each column. Uses population standard deviation (divides by n, not n-1).
 * @param {number[][]} rows - Data matrix (n rows × p columns)
 * @param {number} p - Number of columns (variables)
 * @returns {{ standardized: number[][], means: number[], stds: number[] }}
 *
 * Numerical concern: If a column has zero variance (all identical values), std is set to 1
 * via the `|| 1` guard, producing standardized values of 0 for that column. This avoids
 * division-by-zero but silently masks constant columns.
 */
export function mvStandardize(rows, p) {
  const n = rows.length;
  const means = new Array(p).fill(0);
  const stds = new Array(p).fill(0);
  for (let j = 0; j < p; j++) {
    for (let i = 0; i < n; i++) means[j] += rows[i][j];
    means[j] /= n;
    for (let i = 0; i < n; i++) stds[j] += (rows[i][j] - means[j]) ** 2;
    stds[j] = Math.sqrt(stds[j] / n) || 1;
  }
  const std = rows.map(row => row.map((v, j) => (v - means[j]) / stds[j]));
  return { standardized: std, means, stds };
}

/**
 * @function mvCovarianceMatrix
 * @description Computes the sample covariance matrix for a p-dimensional dataset.
 * Uses Bessel's correction (divides by n-1). Only computes the lower triangle and mirrors
 * it for efficiency.
 * @param {number[][]} data - Standardized (or raw) data matrix (n × p)
 * @param {number} p - Number of variables
 * @returns {number[][]} p × p covariance matrix
 *
 * Numerical concern: When n=1, divides by `(n - 1 || 1)` = 1, producing sum-of-products
 * rather than variance. This edge case is handled but may produce misleading results.
 */
export function mvCovarianceMatrix(data, p) {
  const n = data.length;
  const cov = [];
  for (let i = 0; i < p; i++) {
    cov[i] = new Array(p).fill(0);
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = 0; k < n; k++) sum += data[k][i] * data[k][j];
      cov[i][j] = sum / (n - 1 || 1);
      if (i !== j) cov[j][i] = cov[i][j];
    }
  }
  return cov;
}

/**
 * @function mvPowerIteration
 * @description Computes eigenvalues and eigenvectors of a symmetric matrix using the
 * power iteration method with deflation. Extracts one eigenpair per iteration, then
 * deflates the matrix by subtracting the outer product of the found eigenvector.
 * @param {number[][]} matrix - Symmetric p × p matrix
 * @param {number} p - Matrix dimension
 * @param {number} [maxIter=200] - Maximum iterations per eigenpair
 * @returns {{ eigenvalues: number[], eigenvectors: number[][] }}
 *   Returns all p eigenpairs, ordered by extraction (largest magnitude first for
 *   positive-definite matrices, but order is not guaranteed for indefinite matrices).
 *
 * Numerical concerns:
 * - Random initialization (`Math.random() - 0.5`) means results are non-deterministic.
 *   A fixed seed or deterministic initial vector would improve reproducibility.
 * - Power iteration only finds the dominant eigenvalue; deflation can accumulate errors,
 *   especially for eigenvalues that are close in magnitude.
 * - The sign correction (`sign` variable) handles negative eigenvalues but the approach
 *   of using `Math.abs(eigenvalue)` for normalization may produce incorrect eigenvectors
 *   if eigenvalue is very close to zero.
 * - No convergence check — always runs `maxIter` iterations. Adding a tolerance-based
 *   early exit would improve performance.
 * - For matrices with repeated eigenvalues, deflation may not correctly separate
 *   the eigenspaces.
 */
export function mvPowerIteration(matrix, p, maxIter) {
  maxIter = maxIter || 200;
  const A = matrix.map(r => [...r]);
  const eigenvalues = [];
  const eigenvectors = [];
  for (let ev = 0; ev < p; ev++) {
    let v = new Array(p);
    for (let i = 0; i < p; i++) v[i] = Math.random() - 0.5;
    let norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
    v = v.map(x => x / norm);
    let eigenvalue = 0;
    for (let iter = 0; iter < maxIter; iter++) {
      const Av = new Array(p).fill(0);
      for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) Av[i] += A[i][j] * v[j];
      eigenvalue = Math.sqrt(Av.reduce((s, x) => s + x * x, 0));
      if (eigenvalue === 0) break;
      const sign = Av.reduce((s, x, i) => s + x * v[i], 0) >= 0 ? 1 : -1;
      eigenvalue *= sign;
      v = Av.map(x => x / Math.abs(eigenvalue));
      norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0));
      v = v.map(x => x / norm);
    }
    eigenvalues.push(eigenvalue);
    eigenvectors.push([...v]);
    for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) A[i][j] -= eigenvalue * v[i] * v[j];
  }
  return { eigenvalues, eigenvectors };
}

/**
 * @function mvMatDet
 * @description Computes the determinant of a square matrix using LU decomposition with
 * partial pivoting. Creates a copy to avoid mutating the input.
 * @param {number[][]} A - Square matrix (n × n)
 * @returns {number} The determinant value. Returns 0 if the matrix is singular
 *   (pivot element < 1e-12).
 *
 * Numerical concern: The singularity threshold of 1e-12 is hardcoded. For matrices with
 * very small but non-zero determinants, this may incorrectly return 0.
 */
export function mvMatDet(A) {
  const n = A.length;
  if (n === 1) return A[0][0];
  if (n === 2) return A[0][0] * A[1][1] - A[0][1] * A[1][0];
  const M = A.map(r => [...r]);
  let det = 1;
  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let row = col + 1; row < n; row++) if (Math.abs(M[row][col]) > Math.abs(M[maxRow][col])) maxRow = row;
    if (maxRow !== col) { [M[col], M[maxRow]] = [M[maxRow], M[col]]; det *= -1; }
    if (Math.abs(M[col][col]) < 1e-12) return 0;
    det *= M[col][col];
    for (let row = col + 1; row < n; row++) {
      const factor = M[row][col] / M[col][col];
      for (let j = col; j < n; j++) M[row][j] -= factor * M[col][j];
    }
  }
  return det;
}

/**
 * @function mvMatAdd
 * @description Element-wise addition of two matrices of the same dimensions.
 * @param {number[][]} A - First matrix
 * @param {number[][]} B - Second matrix (must have same dimensions as A)
 * @returns {number[][]} Result matrix A + B
 *
 * Possible bug: No dimension validation — if B has fewer rows or columns than A,
 * this will throw a runtime error or produce undefined values.
 */
export function mvMatAdd(A, B) {
  return A.map((row, i) => row.map((v, j) => v + B[i][j]));
}

/**
 * @function mvMatTrace
 * @description Computes the trace (sum of diagonal elements) of a square matrix.
 * @param {number[][]} A - Square matrix
 * @returns {number} The trace value
 */
export function mvMatTrace(A) {
  let t = 0;
  for (let i = 0; i < A.length; i++) t += A[i][i];
  return t;
}

/**
 * @function mvMatInverse
 * @description Computes the inverse of a square matrix using Gauss-Jordan elimination
 * with partial pivoting. Returns null if the matrix is singular.
 * @param {number[][]} A - Square matrix (n × n)
 * @returns {number[][]|null} The inverse matrix, or null if singular (pivot < 1e-12)
 *
 * Numerical concern: Same hardcoded singularity threshold (1e-12) as `mvMatDet`.
 * Near-singular matrices may produce an inverse with very large values, leading to
 * numerical instability in downstream computations (e.g., canonical correlation).
 */
export function mvMatInverse(A) {
  const n = A.length;
  const M = A.map((r, i) => {
    const row = [...r];
    for (let j = 0; j < n; j++) row.push(i === j ? 1 : 0);
    return row;
  });
  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let row = col + 1; row < n; row++) if (Math.abs(M[row][col]) > Math.abs(M[maxRow][col])) maxRow = row;
    if (maxRow !== col) [M[col], M[maxRow]] = [M[maxRow], M[col]];
    if (Math.abs(M[col][col]) < 1e-12) return null;
    const pivot = M[col][col];
    for (let j = 0; j < 2 * n; j++) M[col][j] /= pivot;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = M[row][col];
      for (let j = 0; j < 2 * n; j++) M[row][j] -= factor * M[col][j];
    }
  }
  return M.map(r => r.slice(n));
}

/**
 * @function mvMatMul
 * @description Standard matrix multiplication (A × B). Computes C[i][j] = Σ A[i][l] * B[l][j].
 * @param {number[][]} A - Left matrix (m × k)
 * @param {number[][]} B - Right matrix (k × n)
 * @returns {number[][]} Result matrix (m × n)
 *
 * Possible bug: No validation that A's column count matches B's row count.
 * Mismatched dimensions will produce incorrect results without error.
 */
export function mvMatMul(A, B) {
  const m = A.length, n = B[0].length, k = B.length;
  const C = [];
  for (let i = 0; i < m; i++) {
    C[i] = new Array(n).fill(0);
    for (let j = 0; j < n; j++) for (let l = 0; l < k; l++) C[i][j] += A[i][l] * B[l][j];
  }
  return C;
}

/**
 * @function runMultivariate
 * @description Dispatcher for multivariate analysis methods. Reads the selected method
 * and number of components from the DOM, then delegates to the appropriate analysis function.
 * @param {Object} [st=_deps.state] - Relation state object
 *
 * Supported methods:
 * - `'pca'` → `runPCA`
 * - `'factor'` → `runFactorAnalysis`
 * - `'canonical'` → `runCanonicalCorrelation`
 * - `'manova'` → `runMANOVA`
 *
 * Silently returns if container or result element is not found in the DOM.
 */
export function runMultivariate(st = _deps.state) {
  const container = st.container || document.querySelector('.relation-container');
  if (!container) return;
  const mvView = container.querySelector('.view-analysis .analysis-multivariate');
  if (!mvView) return;
  const resultEl = mvView.querySelector('.multivariate-result');
  if (!resultEl) return;
  const methodSelect = mvView.querySelector('.multivariate-method-select');
  const method = methodSelect ? methodSelect.value : 'pca';
  const componentsInput = mvView.querySelector('.multivariate-components');
  const nComponents = componentsInput ? parseInt(componentsInput.value) || 2 : 2;

  if (method === 'pca') runPCA(st, resultEl, nComponents);
  else if (method === 'factor') runFactorAnalysis(st, resultEl, nComponents);
  else if (method === 'canonical') runCanonicalCorrelation(st, resultEl, mvView);
  else if (method === 'manova') runMANOVA(st, resultEl, mvView);
}

/**
 * @function runPCA
 * @description Performs Principal Component Analysis on the selected numeric columns.
 * Standardizes data, computes covariance matrix, extracts eigenpairs via power iteration,
 * and renders:
 * 1. Eigenvalues table with variance explained percentages
 * 2. Scree plot (SVG bar chart)
 * 3. Loading matrix with color-coded cells (blue=positive, red=negative)
 * 4. 2D scatter plot of PC1 vs PC2 scores (if ≥2 components)
 *
 * Stores results in `getUiState(st).analysisResult` for potential export.
 *
 * @param {Object} st - Relation state
 * @param {HTMLElement} resultEl - DOM element to render results into
 * @param {number} nComponents - Number of principal components to display
 *
 * Numerical concerns:
 * - Negative eigenvalues (from numerical errors in power iteration) are clamped to 0
 *   for variance percentage calculation via `Math.max(0, eigenvalues[i])`.
 * - Total variance uses `|| 1` guard to avoid division by zero.
 * - Scree plot SVG dimensions are fixed (400×200), which may not render well on
 *   very small screens or with many variables.
 */
export function runPCA(st, resultEl, nComponents) {
  const { numCols, rows } = mvGetNumericData(st);
  if (numCols.length < 2) { resultEl.innerHTML = '<p class="text-muted-foreground">Need at least 2 numeric columns.</p>'; return; }
  if (rows.length < 2) { resultEl.innerHTML = '<p class="text-muted-foreground">Need at least 2 complete rows.</p>'; return; }
  const p = numCols.length;
  const nComp = Math.min(nComponents, p);
  const { standardized } = mvStandardize(rows, p);
  const covMatrix = mvCovarianceMatrix(standardized, p);
  const { eigenvalues, eigenvectors } = mvPowerIteration(covMatrix, p, 300);

  const totalVariance = eigenvalues.reduce((s, v) => s + Math.max(0, v), 0) || 1;
  let html = '<div class="multivariate-section"><h4>Eigenvalues & Variance Explained</h4>';
  html += '<table class="multivariate-summary-table"><thead><tr><th>' + _deps.t('relation.analysis.pca_component') + '</th><th>' + _deps.t('relation.analysis.pca_eigenvalue') + '</th><th>' + _deps.t('relation.analysis.pca_variance_pct') + '</th><th>' + _deps.t('relation.analysis.pca_cumulative_pct') + '</th></tr></thead><tbody>';
  let cumulative = 0;
  for (let i = 0; i < Math.min(nComp, p); i++) {
    const pct = (Math.max(0, eigenvalues[i]) / totalVariance) * 100;
    cumulative += pct;
    html += '<tr><td>PC' + (i + 1) + '</td><td>' + eigenvalues[i].toFixed(4) + '</td><td>' + pct.toFixed(2) + '%</td><td>' + cumulative.toFixed(2) + '%</td></tr>';
  }
  html += '</tbody></table></div>';

  html += '<div class="multivariate-section"><h4>' + _deps.t('relation.analysis.pca_scree_plot') + '</h4><div class="scree-plot">';
  const svgW = 400, svgH = 200, barW = Math.min(50, (svgW - 40) / p);
  const maxEv = Math.max(...eigenvalues.map(v => Math.max(0, v)), 0.001);
  html += '<svg width="' + svgW + '" height="' + svgH + '" style="border:1px solid var(--border-color,#e0e0e0);border-radius:4px;">';
  for (let i = 0; i < p; i++) {
    const barH = (Math.max(0, eigenvalues[i]) / maxEv) * (svgH - 40);
    const x = 30 + i * (barW + 4);
    const y = svgH - 20 - barH;
    html += '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + barH + '" fill="' + (i < nComp ? '#3b82f6' : '#d4d4d4') + '" rx="2"/>';
    html += '<text x="' + (x + barW / 2) + '" y="' + (svgH - 6) + '" text-anchor="middle" font-size="10">PC' + (i + 1) + '</text>';
    html += '<text x="' + (x + barW / 2) + '" y="' + (y - 4) + '" text-anchor="middle" font-size="9">' + eigenvalues[i].toFixed(2) + '</text>';
  }
  html += '</svg></div></div>';

  html += '<div class="multivariate-section"><h4>' + _deps.t('relation.analysis.pca_loading_matrix') + '</h4>';
  html += '<table class="loading-matrix"><thead><tr><th>' + _deps.t('relation.analysis.pca_variable') + '</th>';
  for (let i = 0; i < nComp; i++) html += '<th>PC' + (i + 1) + '</th>';
  html += '</tr></thead><tbody>';
  for (let j = 0; j < p; j++) {
    html += '<tr><td style="text-align:left;font-weight:600;">' + _deps.escapeHtml(numCols[j].name) + '</td>';
    for (let i = 0; i < nComp; i++) {
      const val = eigenvectors[i][j];
      const absVal = Math.abs(val);
      const bg = absVal > 0.5 ? (val > 0 ? 'rgba(59,130,246,0.3)' : 'rgba(239,68,68,0.3)') : absVal > 0.3 ? (val > 0 ? 'rgba(59,130,246,0.15)' : 'rgba(239,68,68,0.15)') : 'transparent';
      html += '<td style="background:' + bg + ';">' + val.toFixed(4) + '</td>';
    }
    html += '</tr>';
  }
  html += '</tbody></table></div>';

  if (nComp >= 2 && rows.length > 0) {
    html += '<div class="multivariate-section"><h4>' + _deps.t('relation.analysis.pca_scatter_2d') + '</h4>';
    const scores = standardized.map(row => {
      const pc1 = row.reduce((s, v, j) => s + v * eigenvectors[0][j], 0);
      const pc2 = row.reduce((s, v, j) => s + v * eigenvectors[1][j], 0);
      return [pc1, pc2];
    });
    const minX = Math.min(...scores.map(s => s[0]));
    const maxX = Math.max(...scores.map(s => s[0]));
    const minY = Math.min(...scores.map(s => s[1]));
    const maxY = Math.max(...scores.map(s => s[1]));
    const rangeX = maxX - minX || 1;
    const rangeY = maxY - minY || 1;
    const plotW = 500, plotH = 400, pad = 40;
    html += '<svg width="' + plotW + '" height="' + plotH + '" style="border:1px solid var(--border-color,#e0e0e0);border-radius:4px;">';
    html += '<line x1="' + pad + '" y1="' + (plotH - pad) + '" x2="' + (plotW - pad) + '" y2="' + (plotH - pad) + '" stroke="#ccc"/>';
    html += '<line x1="' + pad + '" y1="' + pad + '" x2="' + pad + '" y2="' + (plotH - pad) + '" stroke="#ccc"/>';
    html += '<text x="' + (plotW / 2) + '" y="' + (plotH - 5) + '" text-anchor="middle" font-size="12">PC1</text>';
    html += '<text x="12" y="' + (plotH / 2) + '" text-anchor="middle" font-size="12" transform="rotate(-90,12,' + (plotH / 2) + ')">PC2</text>';
    scores.forEach(s => {
      const cx = pad + ((s[0] - minX) / rangeX) * (plotW - 2 * pad);
      const cy = (plotH - pad) - ((s[1] - minY) / rangeY) * (plotH - 2 * pad);
      html += '<circle cx="' + cx + '" cy="' + cy + '" r="3" fill="#3b82f6" opacity="0.6"/>';
    });
    html += '</svg></div>';
  }

  resultEl.innerHTML = html;
  _deps.getUiState(st).analysisResult = { type: 'pca', eigenvalues, eigenvectors, columns: numCols.map(c => c.name) };
}

/**
 * @function runFactorAnalysis
 * @description Performs exploratory Factor Analysis using iterated principal axis factoring.
 * Iteratively estimates communalities (up to 50 iterations or convergence at 0.001 tolerance),
 * then extracts factor loadings from the reduced correlation matrix.
 *
 * Renders:
 * 1. Factor loadings table with color-coded cells
 * 2. Communalities for each variable
 * 3. Eigenvalues table
 *
 * @param {Object} st - Relation state
 * @param {HTMLElement} resultEl - DOM element to render results into
 * @param {number} nFactors - Number of factors to extract
 *
 * Numerical concerns:
 * - Communalities are clamped to [0, 1] via `Math.min(1, ...)` but no lower bound check
 *   (negative communalities from numerical error are possible).
 * - Initial communality estimate of 0.5 for all variables is a common heuristic but may
 *   lead to slow convergence for variables with very high or low communalities.
 * - No rotation (e.g., Varimax) is applied — raw unrotated loadings may be harder to
 *   interpret. Consider adding rotation as a future enhancement.
 * - The convergence check (`maxDiff < 0.001`) uses absolute difference, which may be
 *   too strict or too lenient depending on the scale of the data.
 */
export function runFactorAnalysis(st, resultEl, nFactors) {
  const { numCols, rows } = mvGetNumericData(st);
  if (numCols.length < 2) { resultEl.innerHTML = '<p class="text-muted-foreground">Need at least 2 numeric columns.</p>'; return; }
  if (rows.length < 2) { resultEl.innerHTML = '<p class="text-muted-foreground">Need at least 2 complete rows.</p>'; return; }
  const p = numCols.length;
  const nF = Math.min(nFactors, p);
  const { standardized } = mvStandardize(rows, p);
  const R = mvCovarianceMatrix(standardized, p);

  let communalities = new Array(p).fill(0.5);
  for (let iter = 0; iter < 50; iter++) {
    const reduced = R.map((row, i) => row.map((v, j) => i === j ? communalities[i] : v));
    const { eigenvalues, eigenvectors } = mvPowerIteration(reduced, p, 200);
    const newComm = new Array(p).fill(0);
    for (let j = 0; j < p; j++) {
      for (let f = 0; f < nF; f++) {
        const loading = eigenvectors[f][j] * Math.sqrt(Math.max(0, eigenvalues[f]));
        newComm[j] += loading * loading;
      }
      newComm[j] = Math.min(1, newComm[j]);
    }
    let maxDiff = 0;
    for (let j = 0; j < p; j++) maxDiff = Math.max(maxDiff, Math.abs(newComm[j] - communalities[j]));
    communalities = newComm;
    if (maxDiff < 0.001) break;
  }

  const reduced = R.map((row, i) => row.map((v, j) => i === j ? communalities[i] : v));
  const { eigenvalues, eigenvectors } = mvPowerIteration(reduced, p, 300);
  const loadings = [];
  for (let f = 0; f < nF; f++) {
    loadings[f] = eigenvectors[f].map(v => v * Math.sqrt(Math.max(0, eigenvalues[f])));
  }

  let html = '<div class="multivariate-section"><h4>Factor Loadings</h4>';
  html += '<table class="loading-matrix"><thead><tr><th>' + _deps.t('relation.analysis.pca_variable') + '</th>';
  for (let f = 0; f < nF; f++) html += '<th>' + _deps.t('relation.analysis.factor_label') + ' ' + (f + 1) + '</th>';
  html += '<th>' + _deps.t('relation.analysis.communality') + '</th></tr></thead><tbody>';
  for (let j = 0; j < p; j++) {
    html += '<tr><td style="text-align:left;font-weight:600;">' + _deps.escapeHtml(numCols[j].name) + '</td>';
    for (let f = 0; f < nF; f++) {
      const val = loadings[f][j];
      const absVal = Math.abs(val);
      const bg = absVal > 0.5 ? (val > 0 ? 'rgba(59,130,246,0.3)' : 'rgba(239,68,68,0.3)') : absVal > 0.3 ? (val > 0 ? 'rgba(59,130,246,0.15)' : 'rgba(239,68,68,0.15)') : 'transparent';
      html += '<td style="background:' + bg + ';">' + val.toFixed(4) + '</td>';
    }
    html += '<td>' + communalities[j].toFixed(4) + '</td></tr>';
  }
  html += '</tbody></table></div>';

  html += '<div class="multivariate-section"><h4>' + _deps.t('relation.analysis.pca_eigenvalues') + '</h4>';
  html += '<table class="multivariate-summary-table"><thead><tr><th>' + _deps.t('relation.analysis.factor_label') + '</th><th>' + _deps.t('relation.analysis.pca_eigenvalue') + '</th></tr></thead><tbody>';
  for (let f = 0; f < nF; f++) {
    html += '<tr><td>' + _deps.t('relation.analysis.factor_label') + ' ' + (f + 1) + '</td><td>' + eigenvalues[f].toFixed(4) + '</td></tr>';
  }
  html += '</tbody></table></div>';

  resultEl.innerHTML = html;
  _deps.getUiState(st).analysisResult = { type: 'factor', loadings, communalities, eigenvalues: eigenvalues.slice(0, nF), columns: numCols.map(c => c.name) };
}

/**
 * @function runCanonicalCorrelation
 * @description Performs Canonical Correlation Analysis (CCA) between two sets of variables
 * (X and Y), selected via multi-select DOM elements. Computes canonical correlations by
 * solving the eigenvalue problem on Rxx⁻¹ · Rxy · Ryy⁻¹ · Ryx.
 *
 * Renders:
 * 1. Canonical correlations table with R² values
 * 2. Cross-correlation matrix (X × Y) with color-coded cells
 *
 * @param {Object} st - Relation state
 * @param {HTMLElement} resultEl - DOM element to render results into
 * @param {HTMLElement} mvView - Multivariate analysis view container (for accessing select elements)
 *
 * Numerical concerns:
 * - Requires matrix inversion of Rxx and Ryy — fails gracefully (shows error) if singular.
 * - Near-singular matrices may produce inflated canonical correlations.
 * - Canonical correlations are computed as sqrt of eigenvalues, which may produce NaN if
 *   eigenvalues are negative due to numerical error (guarded by `Math.max(0, v)`).
 * - The number of canonical correlations is min(px, py), but the eigenvalue problem is
 *   solved on the px × px matrix, so extra eigenvalues beyond min(px, py) should be
 *   ignored (they are, since `nCanon = Math.min(px, py)`).
 *
 * Possible bug: Column overlap check uses `Array.filter` but doesn't prevent the user
 * from proceeding — it only shows an error message. The check is correct.
 */
export function runCanonicalCorrelation(st, resultEl, mvView) {
  const xSelect = mvView.querySelector('.canonical-x-select');
  const ySelect = mvView.querySelector('.canonical-y-select');
  if (!xSelect || !ySelect) { resultEl.innerHTML = '<p class="text-muted-foreground">Please select columns for X and Y sets.</p>'; return; }
  const xIndices = Array.from(xSelect.selectedOptions).map(o => parseInt(o.value));
  const yIndices = Array.from(ySelect.selectedOptions).map(o => parseInt(o.value));
  if (xIndices.length === 0 || yIndices.length === 0) { resultEl.innerHTML = '<p class="text-muted-foreground">Please select at least one column in each set.</p>'; return; }
  const overlap = xIndices.filter(v => yIndices.includes(v));
  if (overlap.length > 0) { resultEl.innerHTML = '<p class="text-muted-foreground">X and Y sets must not share columns.</p>'; return; }

  const colNames = st.columnNames || Object.keys(st.relation.columns);
  const colTypes = st.columnTypes || Object.values(st.relation.columns);
  const indices = _deps.getSortedIndices(st);
  const allIndices = [...xIndices, ...yIndices];
  const allTypes = allIndices.map(i => colTypes[i]);
  const validRows = [];
  indices.forEach(idx => {
    const row = st.relation.items[idx];
    const vals = allIndices.map((ci, k) => _deps.matrixToNumeric(row[ci], allTypes[k]));
    if (vals.every(v => v !== null)) validRows.push(vals);
  });
  if (validRows.length < 2) { resultEl.innerHTML = '<p class="text-muted-foreground">Not enough complete rows.</p>'; return; }

  const px = xIndices.length, py = yIndices.length;
  const p = px + py;
  const { standardized } = mvStandardize(validRows, p);

  const xData = standardized.map(r => r.slice(0, px));
  const yData = standardized.map(r => r.slice(px));

  const Rxx = mvCovarianceMatrix(xData, px);
  const Ryy = mvCovarianceMatrix(yData, py);
  const n = xData.length;
  const Rxy = [];
  for (let i = 0; i < px; i++) {
    Rxy[i] = new Array(py).fill(0);
    for (let j = 0; j < py; j++) {
      for (let k = 0; k < n; k++) Rxy[i][j] += xData[k][i] * yData[k][j];
      Rxy[i][j] /= (n - 1 || 1);
    }
  }
  const Ryx = Rxy[0].map((_, j) => Rxy.map(row => row[j]));

  const RxxInv = mvMatInverse(Rxx);
  const RyyInv = mvMatInverse(Ryy);
  if (!RxxInv || !RyyInv) { resultEl.innerHTML = '<p class="text-muted-foreground">' + _deps.t('relation.analysis.singular_matrix') + '</p>'; return; }

  const M = mvMatMul(mvMatMul(RxxInv, Rxy), mvMatMul(RyyInv, Ryx));
  const { eigenvalues } = mvPowerIteration(M, px, 300);
  const canonCorrs = eigenvalues.map(v => Math.sqrt(Math.max(0, v)));

  let html = '<div class="multivariate-section"><h4>Canonical Correlations</h4>';
  html += '<table class="multivariate-summary-table"><thead><tr><th>#</th><th>Canonical Correlation</th><th>Canonical R²</th></tr></thead><tbody>';
  const nCanon = Math.min(px, py);
  for (let i = 0; i < nCanon; i++) {
    html += '<tr><td>' + (i + 1) + '</td><td>' + canonCorrs[i].toFixed(4) + '</td><td>' + (canonCorrs[i] * canonCorrs[i]).toFixed(4) + '</td></tr>';
  }
  html += '</tbody></table></div>';

  html += '<div class="multivariate-section"><h4>Cross-Correlation Matrix (X × Y)</h4>';
  html += '<table class="loading-matrix"><thead><tr><th></th>';
  yIndices.forEach(yi => { html += '<th>' + _deps.escapeHtml(colNames[yi]) + '</th>'; });
  html += '</tr></thead><tbody>';
  xIndices.forEach((xi, i) => {
    html += '<tr><td style="text-align:left;font-weight:600;">' + _deps.escapeHtml(colNames[xi]) + '</td>';
    yIndices.forEach((yi, j) => {
      const val = Rxy[i][j];
      const absVal = Math.abs(val);
      const bg = absVal > 0.5 ? (val > 0 ? 'rgba(59,130,246,0.3)' : 'rgba(239,68,68,0.3)') : absVal > 0.3 ? (val > 0 ? 'rgba(59,130,246,0.15)' : 'rgba(239,68,68,0.15)') : 'transparent';
      html += '<td style="background:' + bg + ';">' + val.toFixed(4) + '</td>';
    });
    html += '</tr>';
  });
  html += '</tbody></table></div>';

  resultEl.innerHTML = html;
  _deps.getUiState(st).analysisResult = { type: 'canonical', canonCorrs, xCols: xIndices.map(i => colNames[i]), yCols: yIndices.map(i => colNames[i]) };
}

/**
 * @function runMANOVA
 * @description Performs one-way Multivariate Analysis of Variance (MANOVA). Groups data by
 * a user-selected categorical column, then computes:
 * 1. Within-group (W) and between-group (B) scatter matrices
 * 2. Wilks' Lambda (det(W) / det(W+B)) — closer to 0 means stronger group separation
 * 3. Pillai's Trace — sum of θᵢ/(1+θᵢ) where θᵢ are eigenvalues of W⁻¹B
 * 4. Group means table
 *
 * @param {Object} st - Relation state
 * @param {HTMLElement} resultEl - DOM element to render results into
 * @param {HTMLElement} mvView - Multivariate analysis view container
 *
 * Numerical concerns:
 * - Only uses 'int' and 'float' types (excludes 'date', 'datetime', 'time' unlike
 *   `mvGetNumericData`). This inconsistency may confuse users.
 * - Wilks' Lambda is computed as detW/detT where T=W+B. If detT is 0, lambda is set to 0,
 *   which may be misleading (it should indicate a degenerate case).
 * - Pillai's Trace requires W to be invertible. If W is singular (e.g., fewer observations
 *   than variables in any group), `mvMatInverse` returns null and Pillai's Trace is 0.
 * - No F-statistic or p-value approximation is computed, limiting inferential utility.
 *   Consider adding Rao's F approximation for Wilks' Lambda in the future.
 * - Rows with null grouping values are silently excluded.
 *
 * Possible bug: If a group has only 1 observation, it contributes 0 to the within-group
 * scatter matrix W, which may make W singular. No warning is shown for small groups.
 */
export function runMANOVA(st, resultEl, mvView) {
  const groupSelect = mvView.querySelector('.manova-group-select');
  if (!groupSelect) { resultEl.innerHTML = '<p class="text-muted-foreground">Please configure a grouping column.</p>'; return; }
  const groupIdx = parseInt(groupSelect.value);
  const colNames = st.columnNames || Object.keys(st.relation.columns);
  const colTypes = st.columnTypes || Object.values(st.relation.columns);

  const numericTypes = ['int', 'float'];
  const numCols = [];
  for (let i = 0; i < colNames.length; i++) {
    if (numericTypes.includes(colTypes[i]) && i !== groupIdx) numCols.push({ idx: i, name: colNames[i], type: colTypes[i] });
  }
  if (numCols.length < 2) { resultEl.innerHTML = '<p class="text-muted-foreground">Need at least 2 numeric columns for MANOVA.</p>'; return; }

  const indices = _deps.getSortedIndices(st);
  const groups = {};
  indices.forEach(i => {
    const row = st.relation.items[i];
    const g = row[groupIdx] !== null ? String(row[groupIdx]) : null;
    if (!g) return;
    const vals = numCols.map(c => _deps.matrixToNumeric(row[c.idx], c.type));
    if (vals.some(v => v === null)) return;
    if (!groups[g]) groups[g] = [];
    groups[g].push(vals);
  });

  const groupKeys = Object.keys(groups);
  if (groupKeys.length < 2) { resultEl.innerHTML = '<p class="text-muted-foreground">Need at least 2 groups for MANOVA.</p>'; return; }

  const p = numCols.length;
  const allRows = groupKeys.flatMap(g => groups[g]);
  const N = allRows.length;
  const grandMean = new Array(p).fill(0);
  allRows.forEach(row => row.forEach((v, j) => { grandMean[j] += v; }));
  grandMean.forEach((_, j) => { grandMean[j] /= N; });

  const W = Array.from({ length: p }, () => new Array(p).fill(0));
  const B = Array.from({ length: p }, () => new Array(p).fill(0));

  groupKeys.forEach(g => {
    const gRows = groups[g];
    const ng = gRows.length;
    const gMean = new Array(p).fill(0);
    gRows.forEach(row => row.forEach((v, j) => { gMean[j] += v; }));
    gMean.forEach((_, j) => { gMean[j] /= ng; });

    gRows.forEach(row => {
      for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) W[i][j] += (row[i] - gMean[i]) * (row[j] - gMean[j]);
    });

    for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) B[i][j] += ng * (gMean[i] - grandMean[i]) * (gMean[j] - grandMean[j]);
  });

  const T = mvMatAdd(W, B);
  const detW = mvMatDet(W);
  const detT = mvMatDet(T);
  const wilksLambda = detT !== 0 ? detW / detT : 0;

  const WInv = mvMatInverse(W);
  let pillaisTrace = 0;
  if (WInv) {
    const WInvB = mvMatMul(WInv, B);
    const { eigenvalues } = mvPowerIteration(WInvB, p, 200);
    pillaisTrace = eigenvalues.reduce((s, ev) => s + Math.max(0, ev) / (1 + Math.max(0, ev)), 0);
  }

  const k = groupKeys.length;
  const dfB = k - 1;
  const dfW = N - k;

  let html = '<div class="multivariate-section"><h4>MANOVA Summary</h4>';
  html += '<table class="multivariate-summary-table"><thead><tr><th>Statistic</th><th>Value</th><th>Description</th></tr></thead><tbody>';
  html += '<tr><td>' + _deps.t('relation.analysis.wilks_lambda') + '</td><td>' + wilksLambda.toFixed(6) + '</td><td>' + _deps.t('relation.analysis.wilks_closer') + '</td></tr>';
  html += '<tr><td>' + _deps.t('relation.analysis.pillai_trace') + '</td><td>' + pillaisTrace.toFixed(6) + '</td><td>' + _deps.t('relation.analysis.pillai_higher') + '</td></tr>';
  html += '<tr><td>Number of groups</td><td>' + k + '</td><td></td></tr>';
  html += '<tr><td>Total N</td><td>' + N + '</td><td></td></tr>';
  html += '<tr><td>df (between)</td><td>' + dfB + '</td><td></td></tr>';
  html += '<tr><td>df (within)</td><td>' + dfW + '</td><td></td></tr>';
  html += '<tr><td>Numeric variables</td><td>' + p + '</td><td></td></tr>';
  html += '</tbody></table></div>';

  html += '<div class="multivariate-section"><h4>Group Means</h4>';
  html += '<table class="multivariate-summary-table"><thead><tr><th>Group</th>';
  numCols.forEach(c => { html += '<th>' + _deps.escapeHtml(c.name) + '</th>'; });
  html += '<th>n</th></tr></thead><tbody>';
  groupKeys.forEach(g => {
    const gRows = groups[g];
    html += '<tr><td>' + _deps.escapeHtml(g) + '</td>';
    numCols.forEach((c, j) => {
      const mean = gRows.reduce((s, r) => s + r[j], 0) / gRows.length;
      html += '<td>' + mean.toFixed(3) + '</td>';
    });
    html += '<td>' + gRows.length + '</td></tr>';
  });
  html += '</tbody></table></div>';

  resultEl.innerHTML = html;
  _deps.getUiState(st).analysisResult = { type: 'manova', wilksLambda, pillaisTrace, groups: groupKeys, variables: numCols.map(c => c.name) };
}
