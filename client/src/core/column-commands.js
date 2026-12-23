import { computeQuartile } from './utils.js';
import { compareValues } from './sorting.js';
import { resolveDerivedCell } from './derived.js';

// Source order, never the current page, selection or filtered sort order.
export function columnSample(st, col) {
  const rows = [];
  st.relation.items.forEach((row, idx) => {
    const cell = resolveDerivedCell(st, idx, col);
    const type = cell?.type || st.columnTypes[col];
    let value = cell ? cell.value : row[col];
    if (type === 'number' && value && typeof value === 'object') value = value.value;
    if (cell?.error || value == null) return;
    if (['int','float','range','number'].includes(type)) {
      if (value === '' || !Number.isFinite(Number(value))) return;
      value = Number(value);
    }
    rows.push({ value, idx, type, numeric: Number.isFinite(cell ? cell.value : row[col]) || type === 'number' });
  });
  return rows;
}

function ordered(rows, descending = false) {
  return [...rows].sort((a,b) => (descending ? -1 : 1) * compareValues(a.value,b.value,a.type) || a.idx-b.idx);
}

export function positionPlan(rows, position, n, isPercent) {
  if (!['top','middle','bottom'].includes(position) || !Number.isFinite(n) ||
      (isPercent ? n < 0 || n > 100 : !Number.isSafeInteger(n) || n < 1)) {
    return { error: isPercent ? '0 ≤ % ≤ 100' : 'N ∈ {1, 2, 3, …}' };
  }
  const count = isPercent ? Math.ceil(rows.length*n/100) : Math.min(rows.length,n);
  const start = position === 'middle' ? Math.floor((rows.length-count)/2) : 0;
  const selected = ordered(rows,position !== 'bottom').slice(start,start+count);
  return { selected, params: { position, n, isPercent } };
}

function moments(values) {
  const mean = values.reduce((a,b) => a+b,0)/values.length;
  const sigma = Math.sqrt(values.reduce((s,x) => s+(x-mean)**2,0)/values.length);
  return { mean, sigma };
}

export function outlierPlan(rows, method, multiplier, mode) {
  const numeric = rows.filter(r => Number.isFinite(r.value));
  const minimum = method === 'iqr' ? 4 : 2;
  if (!Number.isFinite(multiplier) || multiplier <= 0) return { error: 'k > 0' };
  if (numeric.length < minimum) return { error: `n = ${numeric.length} < ${minimum}` };
  const values = numeric.map(r => r.value).sort((a,b) => a-b);
  let low, high;
  if (method === 'iqr') {
    const q1 = computeQuartile(values,.25), q3 = computeQuartile(values,.75);
    const span = multiplier*(q3-q1);
    low = q1-span;
    high = q3+span;
  } else {
    const { mean, sigma } = moments(values);
    low = mean-multiplier*sigma;
    high = mean+multiplier*sigma;
  }
  const selected = numeric.filter(({value}) => (value < low || value > high) === (mode === 'keep'));
  return { low, high, selected, params: { method, multiplier, mode } };
}

export function rankPlan(rows, descending = false) {
  let rank = 0, dense = 0;
  return ordered(rows, descending).map((row,i,all) => {
    if (!i || compareValues(row.value,all[i-1].value,row.type) !== 0) {
      rank = i+1;
      dense++;
    }
    return { ...row, 'row-number': i+1, rank, 'dense-rank': dense };
  });
}

export function binPlan(rows, bins, method) {
  rows = rows.filter(r => r.numeric !== false);
  const values = rows.map(r => r.value).filter(Number.isFinite).sort((a,b) => a-b);
  if (!values.length) return { error: 'n = 0' };
  const min = values[0], max = values.at(-1);
  const range = max-min;
  if (!range) bins = 1;
  else if (method === 'sturges') bins = Math.ceil(Math.log2(values.length)+1);
  else if (method === 'scott') {
    const width = 3.5*moments(values).sigma/Math.cbrt(values.length);
    if (!Number.isFinite(width) || width <= 0) return { error: 'σ' };
    bins = Math.max(2,Math.ceil(range/width));
  } else if (!Number.isInteger(bins) || bins < 2 || bins > 50) return { error: 'N ∈ {2, …, 50}' };
  if (!Number.isSafeInteger(bins) || (range && method !== 'equal_freq' && (!Number.isFinite(range/bins) || range/bins <= 0))) return { error: 'Δ' };
  const edges = [min];
  for (let i=1; i<bins; i++) {
    const edge = method === 'equal_freq' ? values[Math.min(i*Math.ceil(values.length/bins),values.length-1)] : min+i*(range/bins);
    edges.push(edge);
  }
  edges.push(max);
  if (edges.some((edge,i) => !Number.isFinite(edge) || edge < edges[i-1])) return { error:'Δ' };
  const labels = edges.slice(1).map((right,i) => `Bin ${i+1}: [${edges[i]}, ${right}${i === edges.length-2 ? ']' : ')'}`);
  const assignments = new Map();
  for (const {idx,value} of rows) {
    const end = edges.findIndex(x => x > value);
    if (Number.isFinite(value)) assignments.set(idx,end < 0 ? labels.length : end);
  }
  return { edges, labels, assignments };
}
