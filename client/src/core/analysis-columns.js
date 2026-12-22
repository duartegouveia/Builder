import { resolveDerivedCell, isDerivedColumn } from './derived.js';
import { resolveColumnKind } from './column-introspection.js';

const numeric = ['number', 'decimal', 'float', 'int', 'range', 'id'];
const temporal = ['date', 'datetime', 'time'];
const categorical = ['boolean', 'string', 'select', 'email', 'tel', 'url', 'search', 'textarea', 'password', 'radio', 'color'];
const links = ['relation', 'association', 'parent', 'childs', 'file'];
const missing = v => v == null || (typeof v === 'string' && !v.trim());
const invalid = { reason: 'invalid' };

export function normalizeCell(raw, type, hint) {
  const count = links.includes(type) || type.startsWith('multi_') || ['count','multi_count','multi_numeric'].includes(hint);
  const number = numeric.includes(type) || hint === 'numeric';
  const v = !count && number && raw && typeof raw === 'object' && Object.hasOwn(raw, 'value') ? raw.value : raw;
  if (missing(v)) return { reason: 'missing' };
  if (count) {
    const list = Array.isArray(v) ? v : v.items;
    return Array.isArray(list) ? { value: list.length } : invalid;
  }
  if (type === 'boolean') return typeof v === 'boolean' ? { value: +v } : invalid;
  if (typeof v !== 'number' && typeof v !== 'string') return invalid;
  if (typeof v === 'number' && !Number.isFinite(v)) return invalid;
  if (number) return Number.isFinite(Number(v)) ? { value: Number(v) } : invalid;
  if (type === 'time') {
    const m = /^(\d{1,2}):([0-5]\d)(?::([0-5]\d(?:\.\d+)?))?$/.exec(v);
    return m && +m[1] < 24 ? { value: m[1]*3600 + m[2]*60 + Number(m[3] || 0) } : invalid;
  }
  if (temporal.includes(type)) {
    const value = new Date(v).getTime();
    return Number.isFinite(value) ? { value } : invalid;
  }
  return { value: String(v) };
}

// A descriptor belongs to one analysis run. Cache only within that run, keyed
// by original row index (not the position after filtering or sorting).
export function analysisColumns(st, deps = {}) {
  const t = deps.t || globalThis.window?.t || (k => k);
  const names = st.columnNames || Object.keys(st.relation.columns);
  const cols = [];
  names.forEach((name, idx) => {
    const att = deps.getAtt?.(st, idx) ?? st.columnAtts?.[idx] ?? st.relation.columns?.[name];
    const kinds = att?.attribute_kind || [];
    const declaredType = st.columnTypes?.[idx] || (typeof att === 'string' ? att : resolveColumnKind(att));
    const derived = kinds.includes('derived') || kinds.includes('lookup') || (deps.isDerivedColumn || isDerivedColumn)(st, idx);
    const resolve = i => (deps.resolveDerivedCell || resolveDerivedCell)(st, i, idx);
    const cache = new Map();
    let type = declaredType;
    if (derived) {
      type = att?.derived?.type;
      if (!type) {
        for (let i = 0; i < st.relation.items.length; i++) {
          const r = resolve(i);
          if (!r || r.error || r.errorInfo || missing(r.value)) continue;
          const candidate = r.type || (typeof r.value === 'number' ? 'number' : 'string');
          const cell = normalizeCell(r.value, candidate);
          if (cell.reason) continue;
          type = candidate;
          cache.set(i, cell);
          break;
        }
      }
      type ||= 'string';
    } else if (kinds.some(k => links.includes(k) && k !== 'file')) type = 'relation';
    else if (!type?.startsWith('multi_') && (kinds.includes('number') || kinds.includes('range'))) type = 'number';
    else if (kinds.includes('pointer')) type = 'string';
    const multi = type?.startsWith('multi_');
    const count = links.includes(type) || multi;
    if (!count && !numeric.includes(type) && !temporal.includes(type) && !categorical.includes(type)) return;
    const effectiveType = count || numeric.includes(type) ? 'numeric' : temporal.includes(type) ? 'temporal' : 'categorical';
    const derivedType = multi ? (numeric.includes(type.slice(6)) ? 'multi_numeric' : 'multi_count') : count ? 'count' : effectiveType === 'numeric' ? 'numeric' : undefined;
    const suffix = multi ? t('relation.analysis.value_count') : type === 'file' ? t('relation.analysis.file_count') : count ? t('relation.analysis.item_count') : null;
    function read(i) {
      if (!cache.has(i)) {
        const cell = derived ? resolve(i) : { value: st.relation.items[i]?.[idx] };
        cache.set(i, !cell || cell.error || cell.errorInfo ? { reason: 'error' } : normalizeCell(cell.value, type, derivedType));
      }
      return cache.get(i);
    }
    cols.push({ idx, name, declaredType, type, effectiveType, derivedType, read,
      label: suffix ? `${name} (${suffix})` : name,
      quantitative: effectiveType !== 'categorical' || type === 'boolean' });
  });
  return cols;
}

// First rejection per row, in selection order, so reason counts sum to excluded.
export function completeCases(indices, cols, ordinal = false) {
  const rows = [], reasons = {};
  for (const i of indices) {
    const row = [];
    for (const col of cols) {
      let cell = col.read(i);
      if (ordinal && !cell.reason && col.type === 'select') cell = normalizeCell(cell.value, 'number');
      if (cell.reason) {
        reasons[cell.reason] = (reasons[cell.reason] || 0) + 1;
        break;
      }
      row.push(cell.value);
    }
    if (row.length === cols.length) rows.push(row);
  }
  return { rows, sample: { n: rows.length, excluded: indices.length - rows.length, reasons } };
}

export function sampleText({n, excluded, reasons}, t, exclusionsOnly = false) {
  const labels = { missing: 'relation.analysis.missing_value', invalid: 'relation.analysis.invalid_value', error: 'relation.analysis.calc_error' };
  const counts = Object.entries(reasons).map(([key, count]) => `${t(labels[key])}: ${count}`);
  const parts = exclusionsOnly ? [] : [`n = ${n}`];
  if (excluded) parts.push(`${t('relation.analysis.excluded_rows')}: ${excluded} (${counts.join(', ')})`);
  return parts.join(' · ');
}

export function constant(values) {
  return values.length > 0 && values.every(v => v === values[0]);
}

export function pearson(x, y) {
  if (x.length < 2 || constant(x) || constant(y)) return null;
  const center = a => {
    const mean = a.reduce((s,v) => s + v, 0) / a.length;
    return a.map(v => v - mean);
  };
  const dot = (a,b) => a.reduce((s,v,i) => s + v*b[i], 0);
  const a = center(x), b = center(y);
  const r = dot(a,b) / Math.sqrt(dot(a,a)) / Math.sqrt(dot(b,b));
  if (!Number.isFinite(r)) return null;
  return Math.abs(r) >= 1 - Number.EPSILON ? Math.sign(r) : r;
}
