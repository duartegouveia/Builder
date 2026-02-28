let _deps = {};

export function setMathAnalysisDeps(deps) {
  _deps = deps;
}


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

export function mvMatAdd(A, B) {
  return A.map((row, i) => row.map((v, j) => v + B[i][j]));
}

export function mvMatTrace(A) {
  let t = 0;
  for (let i = 0; i < A.length; i++) t += A[i][i];
  return t;
}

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

export function mvMatMul(A, B) {
  const m = A.length, n = B[0].length, k = B.length;
  const C = [];
  for (let i = 0; i < m; i++) {
    C[i] = new Array(n).fill(0);
    for (let j = 0; j < n; j++) for (let l = 0; l < k; l++) C[i][j] += A[i][l] * B[l][j];
  }
  return C;
}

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
