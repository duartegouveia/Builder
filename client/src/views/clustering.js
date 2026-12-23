let _deps = {};

/**
 * Registers external dependencies for the clustering module.
 * Uses the dependency-injection pattern shared across all view modules,
 * avoiding direct imports and enabling loose coupling with the main relation-builder.
 * @param {Object} deps - Map of dependency functions and references (state, el, showToast, logOperation, etc.)
 */
export function setClusteringDeps(deps) {
  _deps = deps;
}

/** Curated palette for cluster coloring; extended on demand by `clusterColor`. */
const CLUSTER_COLORS = [
  '#e41a1c', '#377eb8', '#4daf4a', '#984ea3',
  '#ff7f00', '#ffff33', '#a65628', '#f781bf',
  '#66c2a5', '#fc8d62', '#8da0cb', '#e78ac3',
  '#a6d854', '#ffd92f', '#e5c494', '#b3b3b3',
  '#1b9e77', '#d95f02', '#7570b3', '#e7298a'
];

/**
 * Returns a stable color for cluster index `idx`. Uses CLUSTER_COLORS for the
 * first clusters, then generates distinct golden-angle hues so analyses with
 * more clusters than the palette length still get separable colors instead of
 * repeating.
 * @param {number} idx - Zero-based cluster index.
 * @returns {string} CSS color string.
 */
function clusterColor(idx) {
  const i = Number.isFinite(idx) && idx >= 0 ? Math.floor(idx) : 0;
  if (i < CLUSTER_COLORS.length) return CLUSTER_COLORS[i];
  const hue = ((i - CLUSTER_COLORS.length + 1) * 137.508) % 360;
  const lightness = 45 + ((i % 3) * 8);
  return `hsl(${hue.toFixed(1)}, 65%, ${lightness}%)`;
}

/** @returns {Object} Current relation instance state from deps. */
function getState() { return _deps.state; }
/** @returns {HTMLElement|null} DOM element matching selector within the instance container. */
function el(sel, st) { return _deps.el(sel, st || getState()); }
/** @returns {string} Translated string for key k, falls back to identity if t() unavailable. */
function t(k) { return (window.t || function(x) { return x; })(k); }
/** @returns {string} Translated string with interpolated values, falls back to identity. */
function tf(k, v) { return (window.tf || function(x) { return x; })(k, v); }
/** Displays a toast notification to the user. */
function showToast(msg, type, dur, options) { return _deps.showToast(msg, type, dur, options); }
/** Logs an operation to the audit trail for the given state. */
function logOperation(st, data) { return _deps.logOperation(st, data); }
/** Resolves a column definition value to its canonical kind string. */
function resolveColumnKind(colValue) { return _deps.resolveColumnKind(colValue); }
/** Resolves a relation columns map into parallel names, types, and atts arrays. */
function resolveAttColumns(columns) {
  if (typeof _deps.resolveAttColumns === 'function') {
    return _deps.resolveAttColumns(columns || {});
  }
  const names = Object.keys(columns || {});
  const types = names.map(name => resolveColumnKind ? resolveColumnKind(columns[name]) : columns[name]);
  const atts = names.map(name => columns[name]);
  return { names, types, atts };
}
/** @returns {number[]} Array of row indices after sorting has been applied. */
function getSortedIndices(st) { return _deps.getSortedIndices(st); }
/** @returns {number[]} Array of row indices after filtering has been applied. */
function getFilteredIndices(st) { return _deps.getFilteredIndices(st); }
/** Sets the filtered indices array on state. */
function setFilteredIndices(st, v) { return _deps.setFilteredIndices(st, v); }
/** Sets the sorted indices array on state. */
function setSortedIndices(st, v) { return _deps.setSortedIndices(st, v); }
/** @returns {Object[]} Array of diagram node objects with position, cluster, and color data. */
function getDiagramNodes(st) { return _deps.getDiagramNodes(st); }
/** Sets the diagram nodes array on state. */
function setDiagramNodes(st, v) { return _deps.setDiagramNodes(st, v); }
/** @returns {Object} Map of column names to visibility flags. */
function getColumnsVisible(st) { return _deps.getColumnsVisible(st); }
/** Sets the columns-visible map on state. */
function setColumnsVisible(st, v) { return _deps.setColumnsVisible(st, v); }

/** @private Session-only stable identity for rows without a persistent ID column. */
const sessionClusteringRowKeys = new WeakMap();
let nextSessionClusteringRowKey = 1;

/** Default destination column definitions for saving clustering output. */
export const DEFAULT_CLUSTER_COLUMNS = [
  { role: 'cluster', baseName: 'cluster', type: 'int' },
  { role: 'cluster_x', baseName: 'cluster_x', type: 'float' },
  { role: 'cluster_y', baseName: 'cluster_y', type: 'float' }
];

/**
 * Returns a stable row key for a relation row. Uses the persistent `id` column
 * value when present (non-null, non-undefined), or falls back to a session-only
 * WeakMap identity tied to the row object reference for ID-less relations.
 *
 * @param {Object} st - Relation state
 * @param {Array} row - Row array
 * @returns {string|null} Stable row key
 */
export function getClusteringRowKey(st, row) {
  if (!row) return null;
  const idColIdx = Array.isArray(st?.columnTypes) ? st.columnTypes.findIndex(type => type === 'id') : -1;
  if (idColIdx !== -1) {
    const id = row[idColIdx];
    if (id !== null && id !== undefined) {
      return 'id:' + typeof id + ':' + String(id);
    }
  }
  if ((typeof row !== 'object' && typeof row !== 'function') || row === null) return null;
  let sessionKey = sessionClusteringRowKeys.get(row);
  if (!sessionKey) {
    sessionKey = 'session:' + nextSessionClusteringRowKey++;
    sessionClusteringRowKeys.set(row, sessionKey);
  }
  return sessionKey;
}

/**
 * Canonicalizes a single cell value into a deterministic string token for
 * input-change detection.
 * @param {*} val - Cell value
 * @returns {string} Canonical token
 */
function canonicalizeInputValue(val) {
  if (val === null) return 'null';
  if (val === undefined) return 'undef';
  if (typeof val === 'number') {
    if (Number.isNaN(val)) return 'num:NaN';
    if (Object.is(val, -0)) return 'num:0';
    return 'num:' + String(val);
  }
  if (typeof val === 'boolean') return 'bool:' + (val ? '1' : '0');
  if (typeof val === 'string') return 'str:' + JSON.stringify(val);
  try {
    return 'obj:' + JSON.stringify(val);
  } catch {
    return 'other:' + String(val);
  }
}

/**
 * Computes a canonical signature over a row's clustering input columns.
 * @param {Array} row - Row array
 * @param {number[]} colIndices - Indices of input columns
 * @returns {string} Canonical signature
 */
export function computeClusteringInputSignature(row, colIndices) {
  return colIndices.map(ci => canonicalizeInputValue(row[ci])).join('\u001f');
}

/**
 * Proposes the three destination column names for saving clusters.
 * If none of the default names (`cluster`, `cluster_x`, `cluster_y`) exist in
 * `existingNames`, returns the defaults. If any default collides, finds the
 * smallest numeric suffix >= 2 such that all three suffixed names are free.
 *
 * @param {string[]} existingNames - Current column names in the relation
 * @returns {{ names: string[], suffix: number|null, defaultCollisions: string[] }}
 */
export function proposeClusterColumnNames(existingNames) {
  const existingSet = new Set(existingNames || []);
  const defaults = DEFAULT_CLUSTER_COLUMNS.map(c => c.baseName);
  const defaultCollisions = defaults.filter(name => existingSet.has(name));
  if (defaultCollisions.length === 0) {
    return { names: defaults, suffix: null, defaultCollisions: [] };
  }
  let suffix = 2;
  while (true) {
    const candidates = defaults.map(base => `${base}_${suffix}`);
    if (candidates.every(name => !existingSet.has(name))) {
      return { names: candidates, suffix, defaultCollisions };
    }
    suffix += 1;
  }
}

/**
 * Validates the three candidate destination column names against empty values,
 * existing relation columns, and collisions among the three destinations themselves.
 *
 * @param {string[]} rawNames - Array of 3 raw name strings
 * @param {string[]} existingNames - Current relation column names
 * @returns {{ valid: boolean, names: string[], perColumn: Array<{ ok: boolean, reason: string|null, name: string }> }}
 */
export function validateClusterColumnNames(rawNames, existingNames) {
  const existingSet = new Set(existingNames || []);
  const names = (rawNames || []).map(n => String(n ?? '').trim());
  const counts = new Map();
  names.forEach(name => {
    if (name) counts.set(name, (counts.get(name) || 0) + 1);
  });

  const perColumn = names.map(name => {
    if (!name) return { ok: false, reason: 'empty', name };
    if (existingSet.has(name)) return { ok: false, reason: 'exists', name };
    if ((counts.get(name) || 0) > 1) return { ok: false, reason: 'duplicate', name };
    return { ok: true, reason: null, name };
  });

  const valid = perColumn.length === DEFAULT_CLUSTER_COLUMNS.length && perColumn.every(entry => entry.ok);
  return { valid, names, perColumn };
}

/**
 * Resolves diagram nodes to current relation row indices by stable row keys and
 * verifies that no keys are missing or duplicated and that clustering input
 * columns and row values have not changed since clustering ran.
 *
 * @param {Object} st - Relation state
 * @param {Object[]} nodes - Diagram nodes from clustering
 * @returns {{ ok: true, targets: Array<{ node: Object, targetRowIdx: number, rowKey: string }> } | { ok: false, reason: 'missing_key'|'duplicate_key'|'stale_input' }}
 */
export function validateClusteringSaveTargets(st, nodes) {
  const items = st?.relation?.items;
  if (!Array.isArray(items) || !Array.isArray(nodes) || nodes.length === 0) {
    return { ok: false, reason: 'missing_key' };
  }

  const meta = st._clusteringMeta;
  if (!meta || !Array.isArray(meta.inputColumns)) {
    return { ok: false, reason: 'stale_input' };
  }

  // Verify persistent id column identity mode has not changed.
  const currentIdIdx = Array.isArray(st.columnTypes) ? st.columnTypes.findIndex(type => type === 'id') : -1;
  const currentIdColName = currentIdIdx !== -1 ? st.columnNames[currentIdIdx] : null;
  if (meta.idColName !== currentIdColName) {
    return { ok: false, reason: 'missing_key' };
  }

  // Resolve current indices of all clustering input columns and verify types match.
  const currentInputColIndices = [];
  for (const col of meta.inputColumns) {
    const idx = st.columnNames.indexOf(col.name);
    if (idx === -1 || st.columnTypes[idx] !== col.type) {
      return { ok: false, reason: 'stale_input' };
    }
    currentInputColIndices.push(idx);
  }

  // Index all current rows by stable row key.
  const keyToRowIndices = new Map();
  for (let r = 0; r < items.length; r++) {
    const key = getClusteringRowKey(st, items[r]);
    if (!key) continue;
    let list = keyToRowIndices.get(key);
    if (!list) {
      list = [];
      keyToRowIndices.set(key, list);
    }
    list.push(r);
  }

  const seenNodeKeys = new Set();
  const targets = [];

  for (const node of nodes) {
    if (!node || !node.rowKey) {
      return { ok: false, reason: 'missing_key' };
    }
    if (seenNodeKeys.has(node.rowKey)) {
      return { ok: false, reason: 'duplicate_key' };
    }
    seenNodeKeys.add(node.rowKey);

    const matches = keyToRowIndices.get(node.rowKey);
    if (!matches || matches.length === 0) {
      return { ok: false, reason: 'missing_key' };
    }
    if (matches.length > 1) {
      return { ok: false, reason: 'duplicate_key' };
    }

    const targetRowIdx = matches[0];
    const currentSig = computeClusteringInputSignature(items[targetRowIdx], currentInputColIndices);
    if (currentSig !== node.inputSignature) {
      return { ok: false, reason: 'stale_input' };
    }

    targets.push({ node, targetRowIdx, rowKey: node.rowKey });
  }

  return { ok: true, targets };
}

/**
 * Orchestrates the full clustering pipeline: data extraction, normalization, t-SNE
 * dimensionality reduction, k-means clustering, collision detection, and diagram rendering.
 *
 * Pipeline steps:
 * 1. Validates that data exists; initializes filtered/sorted indices if empty
 * 2. Warns user if dataset exceeds 500 points (O(n²) t-SNE complexity)
 * 3. Reads UI parameters (numClusters, perplexity, iterations) from DOM inputs
 * 4. Selects numeric/categorical columns suitable for clustering (boolean, string, select, int, float, range)
 * 5. Encodes data: booleans→0/1, numerics→number, strings→hash (DJB2 variant)
 * 6. Z-score normalizes each feature column (mean=0, std=1)
 * 7. Runs t-SNE to project high-dimensional data to 2D
 * 8. Runs k-means on the 2D embedding to assign cluster labels
 * 9. Applies collision detection to prevent node overlap on the canvas
 * 10. Stores nodes on state and renders the diagram
 *
 * Note: String hashing as a numeric encoding is a rough approximation — identical strings
 * get identical values but the distance metric is not meaningful for similar strings.
 * Consider ordinal/one-hot encoding for better clustering quality.
 *
 * @param {Object} [st] - Relation instance state; defaults to getState()
 */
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
  
  const rowIndices = [...getSortedIndices(st)];
  const inputColumns = cols.map(colIdx => ({
    name: st.columnNames[colIdx],
    type: st.columnTypes[colIdx]
  }));
  const idColIdx = st.columnTypes.findIndex(type => type === 'id');
  const idColName = idColIdx !== -1 ? st.columnNames[idColIdx] : null;
  const rowSnapshots = rowIndices.map(rowIdx => {
    const row = st.relation.items[rowIdx];
    return {
      rowIdx,
      rowKey: getClusteringRowKey(st, row),
      inputSignature: computeClusteringInputSignature(row, cols)
    };
  });
  const totalRowsAtRun = st.relation.items.length;

  const data = rowIndices.map(i => {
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
      idx: rowSnapshots[i].rowIdx,
      rowKey: rowSnapshots[i].rowKey,
      inputSignature: rowSnapshots[i].inputSignature,
      x: padding + ((p[0] - minX) / rangeX) * (width - 2 * padding),
      y: padding + ((p[1] - minY) / rangeY) * (height - 2 * padding),
      tsneX: p[0],
      tsneY: p[1],
      rawData: data[i],
      radius: ballRadius
    }));
    
    const effectiveClusters = Math.min(numClusters, nRows);

    const clusterAssignments = kMeansClustering(result, effectiveClusters);
    nodes.forEach((node, i) => {
      node.cluster = clusterAssignments[i];
      node.color = clusterColor(clusterAssignments[i]);
    });
    
    nodes = applyCollisionDetection(nodes, width, height, padding);
    
    st._clusteringMeta = {
      inputColumns,
      idColName,
      totalRowsAtRun,
      includedCount: rowIndices.length
    };
    setDiagramNodes(st, nodes);
    st.diagramBallRadius = ballRadius;
    
    if (progressEl) progressEl.style.display = 'none';
    
    const clustersBtn = diagramView?.querySelector('.btn-clusters-as-column');
    if (clustersBtn) clustersBtn.disabled = false;
    
    renderDiagram(st);
  }, 50);
}

/**
 * Refreshes Table, Spreadsheet (Folha), JSON output, and active auxiliary views
 * together after committing or undoing a cluster-column save.
 * @param {Object} st - Relation instance state
 */
function refreshViewsAfterClusterMutation(st) {
  if (typeof _deps.notifyRelationMutated === 'function') {
    _deps.notifyRelationMutated(st, { render: false, clearDerived: true, persist: true });
  } else {
    if (typeof _deps.clearDerivedCache === 'function') _deps.clearDerivedCache(st);
    if (typeof _deps.updateJsonOutput === 'function') _deps.updateJsonOutput(st);
    else if (typeof _deps.outputRelationState === 'function') _deps.outputRelationState(st);
  }

  const root = st.container || (typeof document !== 'undefined' ? document : null);
  if (typeof _deps.renderTable === 'function') {
    _deps.renderTable(st);
  }
  if (typeof _deps.renderSpreadsheet === 'function' && root && root.querySelector('.spreadsheet-table-container')) {
    _deps.renderSpreadsheet(st);
  }
  const currentView = typeof _deps.getCurrentView === 'function' ? _deps.getCurrentView(st) : null;
  if (currentView === 'structure' && typeof _deps.renderStructure === 'function') {
    _deps.renderStructure(st);
  } else if (currentView === 'cards' && typeof _deps.renderCardsView === 'function') {
    _deps.renderCardsView(st);
  }
}

/**
 * Builds and validates a staged copy of the relation columns, visibility map,
 * and rows before mutating live state.
 *
 * @param {Object} st - Relation state
 * @param {Array<{ node: Object, targetRowIdx: number, rowKey: string }>} targets - Resolved row targets
 * @param {string[]} destNames - Three validated destination column names
 * @returns {Object} Validation result with staged payload or `{ ok: false, reason }`
 */
export function stageClusterSave(st, targets, destNames) {
  const nameCheck = validateClusterColumnNames(destNames, st.columnNames);
  if (!nameCheck.valid) {
    return { ok: false, reason: 'invalid_names', nameCheck };
  }

  const cleanNames = nameCheck.names;
  const priorColCount = st.columnNames.length;
  const stagedColumns = { ...st.relation.columns };
  DEFAULT_CLUSTER_COLUMNS.forEach((def, idx) => {
    stagedColumns[cleanNames[idx]] = def.type;
  });

  const stagedResolved = resolveAttColumns(stagedColumns);
  if (stagedResolved.names.length !== priorColCount + DEFAULT_CLUSTER_COLUMNS.length) {
    return { ok: false, reason: 'column_count_mismatch' };
  }
  for (let i = 0; i < DEFAULT_CLUSTER_COLUMNS.length; i++) {
    const colIdx = priorColCount + i;
    if (stagedResolved.names[colIdx] !== cleanNames[i] || stagedResolved.types[colIdx] !== DEFAULT_CLUSTER_COLUMNS[i].type) {
      return { ok: false, reason: 'column_def_mismatch' };
    }
  }

  const stagedItems = st.relation.items.map(row => [...row, null, null, null]);
  const touchedIndices = new Set();

  for (const { node, targetRowIdx } of targets) {
    if (targetRowIdx < 0 || targetRowIdx >= stagedItems.length || touchedIndices.has(targetRowIdx)) {
      return { ok: false, reason: 'invalid_target_row' };
    }
    touchedIndices.add(targetRowIdx);

    const clusterVal = Math.trunc(Number(node.cluster)) + 1;
    const xVal = Math.round((node.tsneX ?? node.x) * 1000) / 1000;
    const yVal = Math.round((node.tsneY ?? node.y) * 1000) / 1000;
    if (!Number.isInteger(clusterVal) || clusterVal < 1 || !Number.isFinite(xVal) || !Number.isFinite(yVal)) {
      return { ok: false, reason: 'invalid_cluster_values' };
    }

    stagedItems[targetRowIdx][priorColCount] = clusterVal;
    stagedItems[targetRowIdx][priorColCount + 1] = xVal;
    stagedItems[targetRowIdx][priorColCount + 2] = yVal;
  }

  for (let r = 0; r < stagedItems.length; r++) {
    if (stagedItems[r].length !== stagedResolved.names.length) {
      return { ok: false, reason: 'row_length_mismatch' };
    }
  }

  const cv = getColumnsVisible(st);
  const hasCv = Boolean(cv && typeof cv === 'object' && Object.keys(cv).length > 0);
  const stagedCv = hasCv
    ? { ...cv, [cleanNames[0]]: 0, [cleanNames[1]]: 0, [cleanNames[2]]: 0 }
    : cv;

  return {
    ok: true,
    destNames: cleanNames,
    priorColCount,
    stagedColumns,
    stagedResolved,
    stagedItems,
    stagedCv,
    hasCv
  };
}

/**
 * Applies a validated staged cluster save atomically to live state, registers
 * a reversible undo entry, updates all views and JSON output, and logs the op.
 *
 * @param {Object} st - Relation state
 * @param {Object} staged - Validated output from `stageClusterSave`
 * @param {Array} targets - Resolved targets
 * @param {number} outsideFilterCount - Number of rows outside the clustered subset
 * @returns {{ ok: true, columns: string[], undoEntry: Object }}
 */
function commitStagedClusterSave(st, staged, targets, outsideFilterCount) {
  const { destNames, priorColCount, stagedColumns, stagedResolved, stagedItems, stagedCv, hasCv } = staged;

  const priorColumns = { ...st.relation.columns };
  const priorCvRaw = getColumnsVisible(st);
  const priorCv = priorCvRaw && typeof priorCvRaw === 'object' ? { ...priorCvRaw } : priorCvRaw;
  const priorItemsSnapshot = st.relation.items.map(row => [...row]);

  // Apply atomically to live state while preserving existing row array references
  // so WeakMap session keys on ID-less rows remain valid across commit and undo.
  st.relation.columns = stagedColumns;
  for (let r = 0; r < st.relation.items.length; r++) {
    st.relation.items[r].push(
      stagedItems[r][priorColCount],
      stagedItems[r][priorColCount + 1],
      stagedItems[r][priorColCount + 2]
    );
  }
  st.columnNames = stagedResolved.names;
  st.columnTypes = stagedResolved.types;
  st.columnAtts = stagedResolved.atts;
  if (typeof _deps.buildColumnDependencies === 'function') {
    _deps.buildColumnDependencies(st);
  }
  if (hasCv) {
    setColumnsVisible(st, stagedCv);
  }

  const numClusters = new Set(targets.map(entry => entry.node.cluster)).size;
  logOperation(st, {
    op: 'clusters_as_column',
    columns: [...destNames],
    types: DEFAULT_CLUSTER_COLUMNS.map(d => d.type),
    affected_rows: targets.length,
    outside_filter_rows: outsideFilterCount,
    num_clusters: numClusters
  });

  const undoEntry = {
    undone: false,
    columns: [...destNames],
    undo: () => {
      if (undoEntry.undone) return false;
      undoEntry.undone = true;

      st.relation.columns = { ...priorColumns };
      if (st.relation.items.length === priorItemsSnapshot.length) {
        for (let r = 0; r < priorItemsSnapshot.length; r++) {
          const row = st.relation.items[r];
          const snap = priorItemsSnapshot[r];
          row.length = snap.length;
          for (let c = 0; c < snap.length; c++) {
            row[c] = snap[c];
          }
        }
      } else {
        st.relation.items = priorItemsSnapshot.map(row => [...row]);
      }

      const restoredResolved = resolveAttColumns(st.relation.columns);
      st.columnNames = restoredResolved.names;
      st.columnTypes = restoredResolved.types;
      st.columnAtts = restoredResolved.atts;
      if (typeof _deps.buildColumnDependencies === 'function') {
        _deps.buildColumnDependencies(st);
      }

      setColumnsVisible(st, priorCv && typeof priorCv === 'object' ? { ...priorCv } : priorCv);

      logOperation(st, {
        op: 'clusters_as_column_undo',
        columns: [...destNames]
      });

      refreshViewsAfterClusterMutation(st);
      showToast(t('relation.toast.clusters_undone'), 'info');
      return true;
    }
  };

  if (!Array.isArray(st._clusterSaveUndoStack)) st._clusterSaveUndoStack = [];
  st._clusterSaveUndoStack.push(undoEntry);
  if (st._clusterSaveUndoStack.length > 20) st._clusterSaveUndoStack.shift();

  refreshViewsAfterClusterMutation(st);
  showToast(
    tf('relation.toast.clusters_saved_cols', { cols: destNames.join(', ') }),
    'success',
    7000,
    {
      actionLabel: t('relation.toast.undo'),
      onAction: () => undoEntry.undo()
    }
  );

  return { ok: true, columns: [...destNames], undoEntry };
}

/**
 * Undoes the most recent un-reverted cluster-column save operation on `st`.
 * @param {Object} [st] - Relation state; defaults to getState()
 * @returns {boolean} True if an undo entry was reverted, false otherwise
 */
export function undoLastClusterSave(st) {
  if (!st) st = getState();
  const stack = st?._clusterSaveUndoStack;
  if (!Array.isArray(stack) || stack.length === 0) return false;
  for (let i = stack.length - 1; i >= 0; i--) {
    if (!stack[i].undone) {
      return stack[i].undo();
    }
  }
  return false;
}

/**
 * Opens the pre-write confirmation dialog for saving clustering columns.
 * Displays the three destination names, their types (`int`, `float`, `float`),
 * conflict indicators, affected row count, and rows outside the current filter.
 * Allows editing all three names with live validation and blocks confirmation
 * on empty names or any collision. Cancel and Escape dismiss with zero mutations.
 *
 * @param {Object} st - Relation state
 * @param {Object[]} nodes - Diagram nodes
 * @param {Array} targets - Resolved targets from `validateClusteringSaveTargets`
 * @returns {HTMLElement} The dialog overlay element
 */
function openClusterSaveConfirmDialog(st, nodes, targets) {
  const existing = document.querySelector('.cluster-save-dialog-overlay');
  if (existing) existing.remove();

  const proposal = proposeClusterColumnNames(st.columnNames);
  const affectedCount = targets.length;
  const outsideFilterCount = Math.max(0, st.relation.items.length - affectedCount);

  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay cluster-save-dialog-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');

  const dialog = document.createElement('div');
  dialog.className = 'confirm-dialog cluster-save-dialog';

  const titleEl = document.createElement('h3');
  titleEl.className = 'cluster-save-dialog-title';
  titleEl.textContent = t('relation.clustering.save_dialog_title');
  dialog.appendChild(titleEl);

  const statsEl = document.createElement('div');
  statsEl.className = 'cluster-save-stats';
  const affectedBadge = document.createElement('span');
  affectedBadge.className = 'cluster-save-stat cluster-save-stat-affected';
  affectedBadge.textContent = tf('relation.clustering.affected_rows', { count: affectedCount });
  const outsideBadge = document.createElement('span');
  outsideBadge.className = 'cluster-save-stat cluster-save-stat-outside';
  outsideBadge.textContent = tf('relation.clustering.outside_filter_rows', { count: outsideFilterCount });
  statsEl.appendChild(affectedBadge);
  statsEl.appendChild(outsideBadge);
  dialog.appendChild(statsEl);

  if (proposal.defaultCollisions.length > 0) {
    const notice = document.createElement('div');
    notice.className = 'cluster-save-conflict-notice';
    notice.textContent = tf('relation.clustering.conflict_notice', {
      cols: proposal.defaultCollisions.join(', ')
    });
    dialog.appendChild(notice);
  }

  const table = document.createElement('table');
  table.className = 'cluster-save-table';
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  [
    t('relation.clustering.col_header_name'),
    t('relation.clustering.col_header_type'),
    t('relation.clustering.col_header_status')
  ].forEach(label => {
    const th = document.createElement('th');
    th.textContent = label;
    headRow.appendChild(th);
  });
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  const inputs = [];
  const statusEls = [];

  DEFAULT_CLUSTER_COLUMNS.forEach((def, idx) => {
    const tr = document.createElement('tr');
    tr.dataset.clusterRole = def.role;

    const nameTd = document.createElement('td');
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'cluster-col-name-input';
    input.dataset.clusterRole = def.role;
    input.value = proposal.names[idx];
    nameTd.appendChild(input);
    tr.appendChild(nameTd);

    const typeTd = document.createElement('td');
    const typeBadge = document.createElement('span');
    typeBadge.className = 'cluster-col-type-badge';
    typeBadge.textContent = def.type;
    typeTd.appendChild(typeBadge);
    tr.appendChild(typeTd);

    const statusTd = document.createElement('td');
    const statusSpan = document.createElement('span');
    statusSpan.className = 'cluster-col-status';
    statusTd.appendChild(statusSpan);
    tr.appendChild(statusTd);

    tbody.appendChild(tr);
    inputs.push(input);
    statusEls.push(statusSpan);
  });

  table.appendChild(tbody);
  dialog.appendChild(table);

  const errorBanner = document.createElement('div');
  errorBanner.className = 'cluster-save-validation-error';
  errorBanner.style.display = 'none';
  dialog.appendChild(errorBanner);

  const btnRow = document.createElement('div');
  btnRow.className = 'confirm-dialog-buttons';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn btn-outline btn-cluster-save-cancel';
  cancelBtn.textContent = t('relation.clustering.cancel');

  const confirmBtn = document.createElement('button');
  confirmBtn.type = 'button';
  confirmBtn.className = 'btn btn-primary btn-cluster-save-confirm';
  confirmBtn.textContent = t('relation.clustering.confirm_save');

  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(confirmBtn);
  dialog.appendChild(btnRow);
  overlay.appendChild(dialog);

  const closeDialog = () => {
    document.removeEventListener('keydown', onKeyDown, true);
    overlay.remove();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeDialog();
    }
  };

  const updateValidation = () => {
    const rawNames = inputs.map(inp => inp.value);
    const check = validateClusterColumnNames(rawNames, st.columnNames);
    const errors = [];

    check.perColumn.forEach((entry, idx) => {
      const def = DEFAULT_CLUSTER_COLUMNS[idx];
      const input = inputs[idx];
      const statusEl = statusEls[idx];
      input.classList.toggle('is-invalid', !entry.ok);
      statusEl.className = 'cluster-col-status';

      if (!entry.ok) {
        statusEl.classList.add('status-error');
        if (entry.reason === 'empty') {
          const msg = t('relation.clustering.err_empty_name');
          statusEl.textContent = msg;
          errors.push(msg);
        } else if (entry.reason === 'exists') {
          const msg = tf('relation.clustering.err_exists', { col: entry.name });
          statusEl.textContent = msg;
          errors.push(msg);
        } else if (entry.reason === 'duplicate') {
          const msg = t('relation.clustering.err_duplicate_dest');
          statusEl.textContent = msg;
          errors.push(msg);
        }
      } else if (proposal.defaultCollisions.includes(def.baseName) && entry.name !== def.baseName) {
        statusEl.classList.add('status-renamed');
        statusEl.textContent = tf('relation.clustering.status_renamed_from', { orig: def.baseName });
      } else {
        statusEl.classList.add('status-ok');
        statusEl.textContent = t('relation.clustering.status_ok');
      }
    });

    confirmBtn.disabled = !check.valid;
    if (errors.length > 0) {
      errorBanner.textContent = [...new Set(errors)].join(' ');
      errorBanner.style.display = 'block';
    } else {
      errorBanner.textContent = '';
      errorBanner.style.display = 'none';
    }
    return check;
  };

  inputs.forEach(input => {
    input.addEventListener('input', updateValidation);
  });

  cancelBtn.addEventListener('click', closeDialog);
  confirmBtn.addEventListener('click', () => {
    const check = updateValidation();
    if (!check.valid) return;

    // Re-validate row keys and input signatures right before committing.
    const targetCheck = validateClusteringSaveTargets(st, nodes);
    if (!targetCheck.ok) {
      closeDialog();
      showStaleClusteringToast(targetCheck.reason);
      return;
    }

    const latestOutsideCount = Math.max(0, st.relation.items.length - targetCheck.targets.length);
    const staged = stageClusterSave(st, targetCheck.targets, check.names);
    if (!staged.ok) {
      closeDialog();
      showToast(t('relation.toast.clusters_stage_failed'), 'error', 5000);
      return;
    }

    closeDialog();
    commitStagedClusterSave(st, staged, targetCheck.targets, latestOutsideCount);
  });

  document.addEventListener('keydown', onKeyDown, true);
  document.body.appendChild(overlay);
  updateValidation();
  if (!confirmBtn.disabled) confirmBtn.focus();
  else inputs[0]?.focus();

  return overlay;
}

/** Displays the appropriate stale-data warning toast prompting recalculation. */
function showStaleClusteringToast(reason) {
  if (reason === 'missing_key') {
    showToast(t('relation.clustering.stale_missing_key'), 'warning', 6000);
  } else if (reason === 'duplicate_key') {
    showToast(t('relation.clustering.stale_duplicate_key'), 'warning', 6000);
  } else {
    showToast(t('relation.clustering.stale_input_changed'), 'warning', 6000);
  }
}

/**
 * Protects existing columns and row alignment when saving clustering results:
 * validates stable row keys and input signatures against current data, opens a
 * confirmation dialog proposing conflict-free destination column names, stages
 * and validates the update on a copy, and commits atomically with Undo support.
 *
 * @param {Object} [st] - Relation instance state; defaults to getState()
 * @returns {{ ok: boolean, reason?: string, dialog?: HTMLElement }}
 */
export function addClustersAsColumn(st) {
  if (!st) st = getState();
  const nodes = getDiagramNodes(st);
  if (!nodes || nodes.length === 0) return { ok: false, reason: 'no_nodes' };

  const targetCheck = validateClusteringSaveTargets(st, nodes);
  if (!targetCheck.ok) {
    showStaleClusteringToast(targetCheck.reason);
    return { ok: false, reason: targetCheck.reason };
  }

  const dialog = openClusterSaveConfirmDialog(st, nodes, targetCheck.targets);
  return { ok: true, dialog };
}

/**
 * Implements Lloyd's k-means clustering algorithm on 2D points.
 *
 * Algorithm:
 * 1. Randomly selects k distinct points as initial centroids (uniform random, not k-means++)
 * 2. Iterates: assigns each point to nearest centroid, then recomputes centroids as cluster means
 * 3. Stops when assignments stabilize or maxIterations reached
 *
 * Uses squared Euclidean distance (no sqrt needed for comparison).
 * Only considers first 2 dimensions of each point (designed for t-SNE 2D output).
 *
 * Known issues:
 * - Random initialization (not k-means++) can lead to poor convergence or empty clusters
 * - Empty clusters are silently retained with stale centroids (no re-seeding)
 * - The while loop for selecting unique centroid indices could hang if k > n,
 *   though the caller clamps effectiveClusters = min(numClusters, nRows)
 *
 * @param {number[][]} points - Array of 2D points [[x,y], ...]
 * @param {number} k - Number of clusters to form
 * @param {number} [maxIterations=50] - Maximum iteration count
 * @returns {number[]} Array of cluster assignments (0-based) parallel to points
 */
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

/**
 * Applies iterative pairwise collision detection and resolution to prevent
 * diagram nodes from overlapping on the canvas.
 *
 * Algorithm: For each iteration, checks all node pairs (O(n²) per iteration).
 * When two nodes are closer than 2.1× the ball radius, pushes them apart equally
 * along the axis connecting their centers. After resolving collisions, clamps all
 * nodes to stay within the padded canvas bounds.
 *
 * Terminates early if no nodes moved in an iteration (stable layout).
 *
 * Performance note: O(iterations × n²) — acceptable for the 500-point cap enforced
 * by runClustering, but would not scale to thousands of nodes without spatial indexing.
 *
 * @param {Object[]} nodes - Array of node objects with {x, y, radius} properties (mutated in place)
 * @param {number} width - Canvas width in pixels
 * @param {number} height - Canvas height in pixels
 * @param {number} padding - Canvas padding in pixels
 * @param {number} [iterations=15] - Maximum collision resolution passes
 * @returns {Object[]} The same nodes array (mutated) with resolved positions
 */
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

/**
 * Implements the t-distributed Stochastic Neighbor Embedding (t-SNE) algorithm
 * for dimensionality reduction from arbitrary dimensions to 2D.
 *
 * Algorithm (van der Maaten & Hinton, 2008):
 * 1. Computes pairwise squared Euclidean distances in high-dimensional space
 * 2. Converts distances to symmetric joint probabilities via Gaussian kernels
 *    (calibrated per-point to match target perplexity)
 * 3. Applies early exaggeration (4×) for the first 100 iterations to encourage
 *    well-separated clusters in the embedding
 * 4. Gradient descent with adaptive gains and momentum:
 *    - Uses Student-t (Cauchy) distribution in low-dimensional space
 *    - Gains increase when gradient sign flips, decrease when consistent (adaptive learning rate)
 *    - Momentum switches from 0.5 to 0.8 at iteration 250
 * 5. Centers the embedding at origin after each iteration (prevents drift)
 *
 * Complexity: O(n² × iterations) for both memory and time — the full pairwise
 * distance matrix and probability matrices are computed. Not suitable for n > ~1000
 * without Barnes-Hut approximation.
 *
 * Non-finite safety: Checks for NaN/Infinity in momentum and positions, replacing
 * with zeros or small random values to prevent divergence.
 *
 * @param {number[][]} X - Input data matrix, one row per data point
 * @param {Object} [options] - Configuration options
 * @param {number} [options.perplexity=30] - Target perplexity (clamped to n/3)
 * @param {number} [options.iterations=500] - Number of gradient descent iterations
 * @param {number} [options.learningRate=200] - Base learning rate
 * @param {Function} [options.onProgress] - Callback(iter, total) for progress reporting
 * @returns {number[][]} 2D embedding, same length as X, each element is [x, y]
 */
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

/**
 * Computes the symmetric joint probability matrix P for t-SNE from a pairwise
 * distance matrix, calibrating per-point Gaussian bandwidths to match the target perplexity.
 *
 * For each point i, performs binary search over sigma (Gaussian bandwidth) to find
 * the value that produces a conditional probability distribution with entropy equal
 * to log(perplexity). Uses up to 50 binary search iterations per point.
 *
 * After computing conditional probabilities P(j|i), symmetrizes:
 *   P_ij = max( (P(j|i) + P(i|j)) / (2n), 1e-12 )
 *
 * The 1e-12 floor prevents log(0) in the KL divergence gradient computation.
 *
 * @param {number[][]} D - n×n pairwise squared Euclidean distance matrix
 * @param {number} perplexity - Target perplexity (effective number of neighbors)
 * @param {number} n - Number of data points
 * @returns {number[][]} n×n symmetric joint probability matrix P
 */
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

/**
 * Renders the clustering diagram on a canvas element, drawing all nodes as colored
 * circles and a cluster legend at the bottom.
 *
 * Rendering steps:
 * 1. Clears the canvas and fills with a light background (#fafafa)
 * 2. Draws each node as a filled circle with its cluster color and a dark stroke
 * 3. Draws a legend row at the bottom showing cluster color swatches labeled C1, C2, etc.
 * 4. Adds a summary text line with row count and interaction hint
 *
 * Note: Uses a hardcoded background color (#fafafa) and text color (#333/#666) — does not
 * adapt to dark mode. The legend uses a separate (shorter) color palette from runClustering's
 * 20-color array, which could cause color mismatches for clusters > 8.
 *
 * @param {Object} [st] - Relation instance state; defaults to getState()
 */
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

  let legendX = 10;
  ctx.font = '11px sans-serif';
  clusters.forEach((cluster, i) => {
    const color = clusterColor(cluster);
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

/**
 * Sets up a click event handler on the clustering diagram canvas to enable
 * interactive node inspection. Removes any previously attached handler to
 * prevent duplicate listeners on re-initialization.
 *
 * @param {Object} [st] - Relation instance state; defaults to getState()
 */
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

/**
 * Handles click events on the clustering diagram canvas. Performs hit-testing
 * against all diagram nodes (reverse order for z-index priority) by checking
 * if the click coordinates fall within any node's radius. Shows a popup for
 * the clicked node, or hides the existing popup if clicking empty space.
 *
 * @param {MouseEvent} event - The click event from the canvas
 * @param {Object} [st] - Relation instance state; defaults to getState()
 */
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

/**
 * Creates and displays a floating popup showing all column values for a clicked
 * diagram node's corresponding data row.
 *
 * Builds a DOM popup with:
 * - Header: row number + colored cluster badge
 * - Content: list of all columns with their values, truncated for display
 *   (relations show row count, textareas truncated to 100 chars, others to 50)
 *
 * Positions the popup near the click point, adjusting if it would overflow the
 * viewport boundaries. Sets up a delayed outside-click listener to dismiss.
 *
 * Note: The popup is appended to document.body (not scoped to the instance container),
 * which means it works across scroll contexts but could persist if the instance is
 * destroyed without cleanup.
 *
 * @param {Object} node - Diagram node object with {idx, color, cluster} properties
 * @param {number} clientX - Click X coordinate (viewport-relative)
 * @param {number} clientY - Click Y coordinate (viewport-relative)
 * @param {Object} [st] - Relation instance state; defaults to getState()
 */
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

/**
 * Removes the currently displayed diagram popup from the DOM and detaches
 * the outside-click listener. Safe to call when no popup is displayed.
 */
export function hideDiagramPopup() {
  const existing = document.querySelector('.diagram-popup-instance');
  if (existing) existing.remove();
  document.removeEventListener('click', closeDiagramPopupOnOutsideClick);
}

/**
 * Document-level click handler that dismisses the diagram popup when the user
 * clicks outside of it. Registered with a 10ms delay to avoid immediately
 * closing the popup on the same click that opened it.
 *
 * @param {MouseEvent} event - The click event
 */
export function closeDiagramPopupOnOutsideClick(event) {
  const popup = document.querySelector('.diagram-popup-instance');
  if (popup && !popup.contains(event.target)) {
    hideDiagramPopup();
  }
}

/**
 * Destroys and re-initializes a relation instance from the structure view.
 * Used when structural changes (column additions/removals, type changes) require
 * a full re-render of the relation.
 *
 * Steps:
 * 1. Removes the old instance from the registry (relationInstances map + unregister)
 * 2. Clears the container DOM
 * 3. Strips uiState from rel_options to ensure a clean init
 * 4. Re-initializes with the same container, data, and options
 * 5. Switches back to structure view
 *
 * Note: This function lives in the clustering module but serves a general purpose —
 * it could be refactored to a shared utility module.
 *
 * @param {Object} st - The relation instance state to reinitialize
 */
export function reinitRelationFromStructure(st) {
  const container = st.container;
  if (!container || !_deps.initRelationInstance) return;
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

/**
 * Strips base64-encoded data from file-type columns in a relation to reduce
 * payload size before serialization (e.g., for saving snapshots or sending to AI).
 *
 * For each column with kind 'file', iterates over all rows and removes the 'data'
 * sub-column from the nested file relation. Both the column definition and the
 * corresponding data cells are cleaned:
 * - Deletes `fileRel.columns.data`
 * - Splices out the data index from each nested row array
 *
 * Mutates the input relationData in place.
 *
 * @param {Object} relationData - Relation data object with {columns, items} structure
 */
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
