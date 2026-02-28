let _deps = {};

export function setClusteringDeps(deps) {
  _deps = deps;
}

function getState() { return _deps.state; }
function el(sel, st) { return _deps.el(sel, st || getState()); }
function t(k) { return (window.t || function(x) { return x; })(k); }
function tf(k, v) { return (window.tf || function(x) { return x; })(k, v); }
function showToast(msg, type, dur) { return _deps.showToast(msg, type, dur); }
function logOperation(st, data) { return _deps.logOperation(st, data); }
function resolveColumnKind(colValue) { return _deps.resolveColumnKind(colValue); }
function getSortedIndices(st) { return _deps.getSortedIndices(st); }
function getFilteredIndices(st) { return _deps.getFilteredIndices(st); }
function setFilteredIndices(st, v) { return _deps.setFilteredIndices(st, v); }
function setSortedIndices(st, v) { return _deps.setSortedIndices(st, v); }
function getDiagramNodes(st) { return _deps.getDiagramNodes(st); }
function setDiagramNodes(st, v) { return _deps.setDiagramNodes(st, v); }
function getColumnsVisible(st) { return _deps.getColumnsVisible(st); }
function setColumnsVisible(st, v) { return _deps.setColumnsVisible(st, v); }

export function runClustering(st) {
  if (!st) st = getState();
  if (!st.relation || !st.relation.items || st.relation.items.length === 0) {
    const diagramView = st.container ? st.container.querySelector('.view-analysis .analysis-clustering') : el('.view-analysis .analysis-clustering');
    const diagramResult = diagramView?.querySelector('.diagram-result');
    if (diagramResult) {
      diagramResult.innerHTML = '<p class="text-muted-foreground text-center py-8">Não existem dados para executar clustering.</p>';
    }
    return;
  }
  
  if (getSortedIndices(st).length === 0 && getFilteredIndices(st).length === 0) {
    setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
    setSortedIndices(st, [...getFilteredIndices(st)]);
  }
  
  const n = getSortedIndices(st).length;
  const maxPoints = 500;
  
  if (n > maxPoints) {
    if (!confirm(tf('relation.confirm.tsne_slow', {n: n, max: maxPoints}))) {
      return;
    }
  }
  
  const diagramView = st.container ? st.container.querySelector('.view-analysis .analysis-clustering') : el('.view-analysis .analysis-clustering');
  const numClusters = parseInt(diagramView?.querySelector('.tsne-clusters')?.value) || 5;
  const perplexity = parseInt(diagramView?.querySelector('.tsne-perplexity')?.value) || 30;
  const iterations = parseInt(diagramView?.querySelector('.tsne-iterations')?.value) || 500;
  
  const cols = [];
  st.columnTypes.forEach((type, idx) => {
    if (['boolean', 'string', 'select', 'int', 'float', 'range'].includes(type)) {
      cols.push(idx);
    }
  });
  
  if (cols.length === 0) {
    alert('No suitable columns for clustering');
    return;
  }
  
  const data = getSortedIndices(st).map(i => {
    const row = st.relation.items[i];
    return cols.map(colIdx => {
      const val = row[colIdx];
      const type = st.columnTypes[colIdx];
      if (val == null) return 0;
      if (type === 'boolean') return val ? 1 : 0;
      if (type === 'int' || type === 'float' || type === 'range') {
        const num = Number(val);
        return isFinite(num) ? num : 0;
      }
      if (type === 'string' || type === 'select') {
        let hash = 0;
        const str = String(val);
        for (let j = 0; j < str.length; j++) {
          hash = ((hash << 5) - hash) + str.charCodeAt(j);
          hash |= 0;
        }
        return hash;
      }
      return 0;
    });
  });
  
  const nCols = cols.length;
  const nRows = data.length;
  
  for (let c = 0; c < nCols; c++) {
    let mean = 0;
    for (let r = 0; r < nRows; r++) mean += data[r][c];
    mean /= nRows;
    if (!isFinite(mean)) mean = 0;
    
    let variance = 0;
    for (let r = 0; r < nRows; r++) variance += (data[r][c] - mean) ** 2;
    variance /= nRows;
    const std = Math.sqrt(variance) || 1;
    
    for (let r = 0; r < nRows; r++) {
      data[r][c] = (data[r][c] - mean) / std;
      if (!isFinite(data[r][c])) data[r][c] = 0;
    }
  }
  
  const progressEl = diagramView?.querySelector('.tsne-progress');
  if (progressEl) progressEl.style.display = 'block';
  
  setTimeout(() => {
    const result = tSNE(data, {
      perplexity: Math.min(perplexity, Math.floor(nRows / 3)),
      iterations: iterations,
      learningRate: 200,
      onProgress: (iter, total) => {
        if (progressEl) {
          progressEl.textContent = tf('relation.misc.tsne_progress', {pct: Math.round(iter / total * 100)});
        }
      }
    });
    
    const canvas = diagramView?.querySelector('.diagram-canvas');
    if (!canvas) return;
    const width = canvas.width;
    const height = canvas.height;
    const padding = 40;
    
    for (let i = 0; i < result.length; i++) {
      if (!isFinite(result[i][0])) result[i][0] = Math.random() * 2 - 1;
      if (!isFinite(result[i][1])) result[i][1] = Math.random() * 2 - 1;
    }
    
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    result.forEach(p => {
      minX = Math.min(minX, p[0]);
      maxX = Math.max(maxX, p[0]);
      minY = Math.min(minY, p[1]);
      maxY = Math.max(maxY, p[1]);
    });
    
    const rangeX = maxX - minX || 1;
    const rangeY = maxY - minY || 1;
    
    const ballRadius = Math.max(4, Math.min(12, 200 / Math.sqrt(nRows)));
    
    let nodes = result.map((p, i) => ({
      idx: getSortedIndices(st)[i],
      x: padding + ((p[0] - minX) / rangeX) * (width - 2 * padding),
      y: padding + ((p[1] - minY) / rangeY) * (height - 2 * padding),
      tsneX: p[0],
      tsneY: p[1],
      rawData: data[i],
      radius: ballRadius
    }));
    
    const effectiveClusters = Math.min(numClusters, nRows);
    const clusterColors = [
      '#e41a1c', '#377eb8', '#4daf4a', '#984ea3',
      '#ff7f00', '#ffff33', '#a65628', '#f781bf',
      '#66c2a5', '#fc8d62', '#8da0cb', '#e78ac3',
      '#a6d854', '#ffd92f', '#e5c494', '#b3b3b3',
      '#1b9e77', '#d95f02', '#7570b3', '#e7298a'
    ];
    
    const clusterAssignments = kMeansClustering(result, effectiveClusters);
    nodes.forEach((node, i) => {
      node.cluster = clusterAssignments[i];
      node.color = clusterColors[clusterAssignments[i] % clusterColors.length];
    });
    
    nodes = applyCollisionDetection(nodes, width, height, padding);
    
    setDiagramNodes(st, nodes);
    st.diagramBallRadius = ballRadius;
    
    if (progressEl) progressEl.style.display = 'none';
    
    const clustersBtn = diagramView?.querySelector('.btn-clusters-as-column');
    if (clustersBtn) clustersBtn.disabled = false;
    
    renderDiagram(st);
  }, 50);
}

export function addClustersAsColumn(st) {
  if (!st) st = getState();
  const nodes = getDiagramNodes(st);
  if (!nodes || nodes.length === 0) return;
  
  const colDefs = [
    { name: 'cluster', type: 'int' },
    { name: 'cluster_x', type: 'float' },
    { name: 'cluster_y', type: 'float' }
  ];
  const cv = getColumnsVisible(st);
  const hasCv = cv && Object.keys(cv).length > 0;
  const colIndices = [];
  let anyNew = false;
  
  colDefs.forEach(def => {
    let idx = st.columnNames.indexOf(def.name);
    const isNew = idx === -1;
    if (isNew) {
      anyNew = true;
      st.relation.columns[def.name] = def.type;
      st.columnNames.push(def.name);
      st.columnTypes.push(def.type);
      st.relation.items.forEach(row => row.push(null));
      idx = st.columnNames.length - 1;
      if (hasCv) {
        cv[def.name] = 0;
      }
    }
    colIndices.push(idx);
  });
  
  if (anyNew && hasCv) {
    setColumnsVisible(st, cv);
  }
  
  nodes.forEach(node => {
    if (node.idx != null && node.idx < st.relation.items.length) {
      const row = st.relation.items[node.idx];
      row[colIndices[0]] = node.cluster + 1;
      row[colIndices[1]] = Math.round((node.tsneX ?? node.x) * 1000) / 1000;
      row[colIndices[2]] = Math.round((node.tsneY ?? node.y) * 1000) / 1000;
    }
  });
  
  logOperation(st, { op: 'clusters_as_column', columns: colDefs.map(d => d.name), num_clusters: new Set(nodes.map(n => n.cluster)).size });
  showToast(t('relation.toast.clusters_updated'));
}

export function kMeansClustering(points, k, maxIterations = 50) {
  const n = points.length;
  if (n === 0) return [];
  
  const centroidIndices = [];
  while (centroidIndices.length < k) {
    const idx = Math.floor(Math.random() * n);
    if (!centroidIndices.includes(idx)) {
      centroidIndices.push(idx);
    }
  }
  let centroids = centroidIndices.map(i => [...points[i]]);
  
  let assignments = new Array(n).fill(0);
  
  for (let iter = 0; iter < maxIterations; iter++) {
    let changed = false;
    for (let i = 0; i < n; i++) {
      let minDist = Infinity;
      let minCluster = 0;
      for (let c = 0; c < k; c++) {
        const dist = (points[i][0] - centroids[c][0]) ** 2 + (points[i][1] - centroids[c][1]) ** 2;
        if (dist < minDist) {
          minDist = dist;
          minCluster = c;
        }
      }
      if (assignments[i] !== minCluster) {
        assignments[i] = minCluster;
        changed = true;
      }
    }
    
    if (!changed) break;
    
    const counts = new Array(k).fill(0);
    const sums = centroids.map(() => [0, 0]);
    for (let i = 0; i < n; i++) {
      const c = assignments[i];
      counts[c]++;
      sums[c][0] += points[i][0];
      sums[c][1] += points[i][1];
    }
    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        centroids[c][0] = sums[c][0] / counts[c];
        centroids[c][1] = sums[c][1] / counts[c];
      }
    }
  }
  
  return assignments;
}

export function applyCollisionDetection(nodes, width, height, padding, iterations = 15) {
  const minDist = (nodes[0]?.radius || 8) * 2.1;
  
  for (let iter = 0; iter < iterations; iter++) {
    let moved = false;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < minDist && dist > 0) {
          const overlap = (minDist - dist) / 2;
          const ux = dx / dist;
          const uy = dy / dist;
          
          nodes[i].x -= ux * overlap;
          nodes[i].y -= uy * overlap;
          nodes[j].x += ux * overlap;
          nodes[j].y += uy * overlap;
          moved = true;
        }
      }
    }
    
    for (let i = 0; i < nodes.length; i++) {
      const r = nodes[i].radius;
      nodes[i].x = Math.max(padding + r, Math.min(width - padding - r, nodes[i].x));
      nodes[i].y = Math.max(padding + r, Math.min(height - padding - r, nodes[i].y));
    }
    
    if (!moved) break;
  }
  
  return nodes;
}

export function tSNE(X, options = {}) {
  const n = X.length;
  const dim = 2;
  const perplexity = options.perplexity || 30;
  const iterations = options.iterations || 500;
  const learningRate = options.learningRate || 200;
  const onProgress = options.onProgress || (() => {});
  const earlyExaggeration = 4;
  const earlyExaggerationEnd = 100;
  
  const D = [];
  for (let i = 0; i < n; i++) {
    D[i] = [];
    for (let j = 0; j < n; j++) {
      let sum = 0;
      for (let k = 0; k < X[i].length; k++) {
        sum += (X[i][k] - X[j][k]) ** 2;
      }
      D[i][j] = sum;
    }
  }
  
  const P = computeJointProbabilities(D, perplexity, n);
  
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      P[i][j] *= earlyExaggeration;
    }
  }
  
  const Y = [];
  for (let i = 0; i < n; i++) {
    Y[i] = [Math.random() * 0.0001, Math.random() * 0.0001];
  }
  
  const gains = [];
  const Ymom = [];
  const prevGrads = [];
  for (let i = 0; i < n; i++) {
    gains[i] = [1, 1];
    Ymom[i] = [0, 0];
    prevGrads[i] = [0, 0];
  }
  
  for (let iter = 0; iter < iterations; iter++) {
    if (iter === earlyExaggerationEnd) {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          P[i][j] /= earlyExaggeration;
        }
      }
    }
    
    const Qnum = [];
    let Qsum = 0;
    
    for (let i = 0; i < n; i++) {
      Qnum[i] = [];
      for (let j = 0; j < n; j++) {
        if (i === j) {
          Qnum[i][j] = 0;
        } else {
          const dist = (Y[i][0] - Y[j][0]) ** 2 + (Y[i][1] - Y[j][1]) ** 2;
          Qnum[i][j] = 1 / (1 + dist);
          Qsum += Qnum[i][j];
        }
      }
    }
    
    const Q = [];
    for (let i = 0; i < n; i++) {
      Q[i] = [];
      for (let j = 0; j < n; j++) {
        Q[i][j] = Math.max(Qnum[i][j] / Qsum, 1e-12);
      }
    }
    
    const grads = [];
    for (let i = 0; i < n; i++) {
      let gx = 0, gy = 0;
      for (let j = 0; j < n; j++) {
        if (i !== j) {
          const mult = (P[i][j] - Q[i][j]) * Qnum[i][j];
          gx += mult * (Y[i][0] - Y[j][0]);
          gy += mult * (Y[i][1] - Y[j][1]);
        }
      }
      grads[i] = [4 * gx, 4 * gy];
    }
    
    const momentum = iter < 250 ? 0.5 : 0.8;
    
    for (let i = 0; i < n; i++) {
      for (let d = 0; d < dim; d++) {
        const sameSign = Math.sign(grads[i][d]) === Math.sign(prevGrads[i][d]);
        gains[i][d] = sameSign ? gains[i][d] * 0.8 : gains[i][d] + 0.2;
        gains[i][d] = Math.max(gains[i][d], 0.01);
        
        Ymom[i][d] = momentum * Ymom[i][d] - learningRate * gains[i][d] * grads[i][d];
        if (!isFinite(Ymom[i][d])) Ymom[i][d] = 0;
        Y[i][d] += Ymom[i][d];
        if (!isFinite(Y[i][d])) Y[i][d] = Math.random() * 0.0001;
        
        prevGrads[i][d] = grads[i][d];
      }
    }
    
    let meanX = 0, meanY = 0;
    for (let i = 0; i < n; i++) {
      meanX += Y[i][0];
      meanY += Y[i][1];
    }
    meanX /= n;
    meanY /= n;
    for (let i = 0; i < n; i++) {
      Y[i][0] -= meanX;
      Y[i][1] -= meanY;
    }
    
    if (iter % 50 === 0) {
      onProgress(iter, iterations);
    }
  }
  
  onProgress(iterations, iterations);
  return Y;
}

export function computeJointProbabilities(D, perplexity, n) {
  const P = [];
  const targetEntropy = Math.log(perplexity);
  
  for (let i = 0; i < n; i++) {
    P[i] = [];
    
    let sigma = 1;
    let sigmaMin = -Infinity;
    let sigmaMax = Infinity;
    
    for (let attempt = 0; attempt < 50; attempt++) {
      let sumP = 0;
      const pRow = [];
      
      for (let j = 0; j < n; j++) {
        if (i === j) {
          pRow[j] = 0;
        } else {
          pRow[j] = Math.exp(-D[i][j] / (2 * sigma * sigma));
          sumP += pRow[j];
        }
      }
      
      let entropy = 0;
      for (let j = 0; j < n; j++) {
        pRow[j] = sumP > 0 ? pRow[j] / sumP : 0;
        if (pRow[j] > 1e-12) {
          entropy -= pRow[j] * Math.log(pRow[j]);
        }
      }
      
      const diff = entropy - targetEntropy;
      if (Math.abs(diff) < 1e-5) {
        P[i] = pRow;
        break;
      }
      
      if (diff > 0) {
        sigmaMax = sigma;
        sigma = sigmaMin === -Infinity ? sigma / 2 : (sigma + sigmaMin) / 2;
      } else {
        sigmaMin = sigma;
        sigma = sigmaMax === Infinity ? sigma * 2 : (sigma + sigmaMax) / 2;
      }
      
      if (attempt === 49) {
        P[i] = pRow;
      }
    }
  }
  
  const Psym = [];
  for (let i = 0; i < n; i++) {
    Psym[i] = [];
    for (let j = 0; j < n; j++) {
      Psym[i][j] = Math.max((P[i][j] + P[j][i]) / (2 * n), 1e-12);
    }
  }
  
  return Psym;
}

export function renderDiagram(st) {
  if (!st) st = getState();
  const container = st.container;
  const canvas = container 
    ? container.querySelector('.diagram-canvas')
    : el('.diagram-canvas');
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  ctx.fillStyle = '#fafafa';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  getDiagramNodes(st).forEach(node => {
    const radius = node.radius || 8;
    ctx.beginPath();
    ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = node.color;
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.stroke();
  });
  
  const clusters = [...new Set(getDiagramNodes(st).map(n => n.cluster))].sort((a, b) => a - b);
  const clusterColors = [
    '#e41a1c', '#377eb8', '#4daf4a', '#984ea3',
    '#ff7f00', '#ffff33', '#a65628', '#f781bf'
  ];
  
  let legendX = 10;
  ctx.font = '11px sans-serif';
  clusters.forEach((cluster, i) => {
    const color = clusterColors[cluster % clusterColors.length];
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(legendX + 6, canvas.height - 20, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#333';
    const label = 'C' + (cluster + 1);
    ctx.fillText(label, legendX + 15, canvas.height - 16);
    legendX += 40;
  });
  
  ctx.fillStyle = '#666';
  ctx.font = '12px sans-serif';
  ctx.fillText('Rows: ' + getDiagramNodes(st).length + ' | Click a point to see data', 10, canvas.height - 40);
}

export function setupDiagramClickHandler(st) {
  if (!st) st = getState();
  const diagramView = st.container ? st.container.querySelector('.view-analysis .analysis-clustering') : el('.view-analysis .analysis-clustering');
  const canvas = diagramView?.querySelector('.diagram-canvas');
  if (!canvas) return;
  
  if (canvas._diagramClickHandler) {
    canvas.removeEventListener('click', canvas._diagramClickHandler);
  }
  
  const handler = (event) => handleDiagramClick(event, st);
  canvas._diagramClickHandler = handler;
  canvas.addEventListener('click', handler);
}

export function handleDiagramClick(event, st) {
  if (!st) st = getState();
  const canvas = event.target;
  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  
  let clickedNode = null;
  for (let i = getDiagramNodes(st).length - 1; i >= 0; i--) {
    const node = getDiagramNodes(st)[i];
    const dx = x - node.x;
    const dy = y - node.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= (node.radius || 8)) {
      clickedNode = node;
      break;
    }
  }
  
  if (clickedNode) {
    showDiagramPopup(clickedNode, event.clientX, event.clientY, st);
  } else {
    hideDiagramPopup();
  }
}

export function showDiagramPopup(node, clientX, clientY, st) {
  if (!st) st = getState();
  hideDiagramPopup();
  
  const rowIdx = node.idx;
  const rowData = st.relation.items[rowIdx];
  
  const popup = document.createElement('div');
  popup.className = 'diagram-popup diagram-popup-instance';
  
  const header = document.createElement('div');
  header.className = 'diagram-popup-header';
  header.textContent = tf('relation.misc.row_n', {n: rowIdx + 1}) + ' ';
  
  const badge = document.createElement('span');
  badge.className = 'cluster-badge';
  badge.style.background = node.color;
  badge.textContent = tf('relation.misc.cluster_n', {n: node.cluster + 1});
  header.appendChild(badge);
  
  popup.appendChild(header);
  
  const content = document.createElement('div');
  content.className = 'diagram-popup-content';
  
  st.columnNames.forEach((col, i) => {
    const value = rowData[i];
    const type = st.columnTypes[i];
    
    const field = document.createElement('div');
    field.className = 'popup-field';
    
    const label = document.createElement('span');
    label.className = 'popup-label';
    label.textContent = col + ': ';
    field.appendChild(label);
    
    const valueSpan = document.createElement('span');
    valueSpan.className = 'popup-value';
    
    if (value === null || value === undefined) {
      valueSpan.className += ' null-value';
      valueSpan.textContent = '';
    } else if (type === 'relation') {
      valueSpan.textContent = tf('relation.misc.relation_rows', {count: value.items?.length || 0});
    } else if (typeof value === 'object') {
      valueSpan.textContent = JSON.stringify(value);
    } else if (type === 'textarea') {
      const str = String(value);
      valueSpan.textContent = str.substring(0, 100) + (str.length > 100 ? '...' : '');
    } else {
      const str = String(value);
      valueSpan.textContent = str.substring(0, 50) + (str.length > 50 ? '...' : '');
    }
    
    field.appendChild(valueSpan);
    content.appendChild(field);
  });
  
  popup.appendChild(content);
  
  document.body.appendChild(popup);
  
  const popupRect = popup.getBoundingClientRect();
  let left = clientX + 10;
  let top = clientY + 10;
  
  if (left + popupRect.width > window.innerWidth) {
    left = clientX - popupRect.width - 10;
  }
  if (top + popupRect.height > window.innerHeight) {
    top = clientY - popupRect.height - 10;
  }
  
  popup.style.left = left + 'px';
  popup.style.top = top + 'px';
  
  setTimeout(() => {
    document.addEventListener('click', closeDiagramPopupOnOutsideClick);
  }, 10);
}

export function hideDiagramPopup() {
  const existing = document.querySelector('.diagram-popup-instance');
  if (existing) existing.remove();
  document.removeEventListener('click', closeDiagramPopupOnOutsideClick);
}

export function closeDiagramPopupOnOutsideClick(event) {
  const popup = document.querySelector('.diagram-popup-instance');
  if (popup && !popup.contains(event.target)) {
    hideDiagramPopup();
  }
}

export function reinitRelationFromStructure(st) {
  const container = st.container;
  if (!container) return;
  const oldUid = st.uid;
  const initOpts = st._initOptions || {};
  const relationData = st.relation;

  _deps.relationInstances.delete(oldUid);
  _deps.unregisterRelation(oldUid);
  container.innerHTML = '';

  if (relationData.rel_options) {
    delete relationData.rel_options.uiState;
  }

  const newSt = _deps.initRelationInstance(container, relationData, initOpts);
  _deps.switchViewForInstance(newSt, 'structure');
}

export function stripBase64FromFileColumns(relationData) {
  if (!relationData || !relationData.columns || !relationData.items) return;
  const colNames = Object.keys(relationData.columns);
  colNames.forEach((colName, ci) => {
    const colDef = relationData.columns[colName];
    const kind = resolveColumnKind(colDef);
    if (kind === 'file') {
      relationData.items.forEach(row => {
        const fileRel = row[ci];
        if (fileRel && typeof fileRel === 'object' && fileRel.columns && fileRel.columns.data) {
          const nestedCols = Object.keys(fileRel.columns);
          const dataIdx = nestedCols.indexOf('data');
          delete fileRel.columns.data;
          if (fileRel.items && dataIdx >= 0) {
            fileRel.items = fileRel.items.map(r => {
              const nr = [...r];
              nr.splice(dataIdx, 1);
              return nr;
            });
          }
        }
      });
    }
  });
}
