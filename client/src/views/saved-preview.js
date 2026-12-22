// Compare JSON content independently of object property insertion order. Arrays
// (including cells and the ordered column signature) remain positional.
function canonical(value) {
  return JSON.stringify(value, (_, v) => {
    if (v instanceof Set) return [...v];
    if (!isObject(v)) return v;
    return Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]]));
  });
}
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);

export function components(entry) {
  return entry.includes ?? {
    format: ['format', 'both', 'all'].includes(entry.type),
    records: ['records', 'both', 'all'].includes(entry.type),
    log: ['log', 'all'].includes(entry.type)
  };
}

function layout(columns) {
  return Object.entries(columns).map(([name, col]) => [name,
    typeof col === 'string' ? col : col?.attribute_kind ?? col?.type ?? col?.kind ?? null]);
}

export function snapshotSchema(relation) {
  const columns = layout(relation.columns);
  // Short display revision for relations without explicit version numbers.
  // Compatibility uses the entire ordered signature, never just this label.
  let n = 0;
  for (const c of canonical(columns)) n = (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0;
  const version = relation.schemaVersion ?? relation.schema_version ?? relation.version ?? `#${n.toString(16)}`;
  return { relation: relation.name, version, columns: structuredClone(columns) };
}

function indexRows(rows, col) {
  const index = new Map();
  for (const row of rows) {
    const id = row[col];
    if (!(Number.isFinite(id) || (typeof id === 'string' && id.trim())) || index.has(String(id))) return null;
    index.set(String(id), row);
  }
  return index;
}

function compareRows(st, columns, rows) {
  const typed = columns.flatMap(([, kind], i) =>
    (st.columnTypes?.[i] === 'id' || kind === 'id' || kind?.[0] === 'id') ? [i] : []);
  const candidates = typed.length ? typed : columns.flatMap(([name], i) => /^id$/i.test(name) ? [i] : []);
  if (candidates.length !== 1) return null;
  const col = candidates[0];
  const before = indexRows(st.relation.items, col);
  const after = indexRows(rows, col);
  if (!before || !after) return null;
  const diff = { restore: [], change: [], remove: [] };
  for (const [id, row] of after) {
    if (!before.has(id)) diff.restore.push(row[col]);
    else if (canonical(before.get(id)) !== canonical(row)) diff.change.push(row[col]);
  }
  for (const [id, row] of before) if (!after.has(id)) diff.remove.push(row[col]);
  return diff;
}

function validFormat(ui, width) {
  const validIndex = i => Number.isInteger(i) && i >= 0 && i < width;
  if (!isObject(ui)) return false;
  for (const key of ['sortCriteria','groupByColumns','selectedRows','selectedColumns','expandedGroups']) {
    if (key in ui && !Array.isArray(ui[key])) return false;
  }
  for (const key of ['filters','formatting','groupBySelectedValues','ssFormats','ssRowHeights']) {
    if (key in ui && !isObject(ui[key])) return false;
  }
  if (ui.sortCriteria?.some(c => !isObject(c) || !validIndex(c.column ?? c.colIdx)) ||
      ui.groupByColumns?.some(i => !validIndex(i))) return false;
  if (ui.columns_visible != null && !isObject(ui.columns_visible) && !Array.isArray(ui.columns_visible)) return false;
  if (ui.quickSearchText != null && typeof ui.quickSearchText !== 'string') return false;
  for (const key of ['advancedSearch', 'advancedSearchApplied']) {
    if (ui[key] != null && (!isObject(ui[key]) || !Array.isArray(ui[key].pipeline) || !ui[key].pipeline.every(isObject))) return false;
  }
  return Object.entries(ui.filters || {}).every(([k, f]) => validIndex(Number(k)) && isObject(f) && (
    (f.type === 'indices' && Array.isArray(f.indices)) ||
    (f.type === 'values' && Array.isArray(f.values)) ||
    (f.type === 'criteria' && isObject(f.criteria))));
}

// Use only the components that will be overwritten; opening another tab does
// not invalidate an undo, editing restored data does.
export function revision(st, inc) {
  const ui = st.rel_options?.uiState || {};
  return canonical([snapshotSchema(st.relation), st.columnNames, st.columnTypes,
    inc.records && st.relation.items, inc.log && st.relation.log,
    inc.format && Object.keys(ui.columns_visible || {}),
    inc.format && { ...ui, currentView: null, groupedData: null, filteredIndices: null, sortedIndices: null }]);
}

export function previewSavedSnapshot(st, entry) {
  const current = snapshotSchema(st.relation);
  const inc = components(entry);
  const result = { current, inc, error: 'relation.saved.invalid' };
  try {
    const data = JSON.parse(entry.data);
    if (!isObject(data) || !isObject(inc) || ![inc.records, inc.format, inc.log].includes(true) ||
        Object.values(inc).some(v => typeof v !== 'boolean')) return result;
    result.version = data.schema?.version ?? data.schemaVersion ?? entry.schemaVersion;
    if (inc.records && Array.isArray(data.items)) {
      result.before = st.relation.items.length;
      result.after = data.items.length;
    }
    if ((inc.records && !Array.isArray(data.items)) ||
        (inc.log && (!Array.isArray(data.log) || !data.log.every(isObject))) ||
        (inc.format && !isObject(data.uiState))) return result;
    const width = current.columns.length;
    if (data.schema !== undefined && (!isObject(data.schema) || !Array.isArray(data.schema.columns))) return result;
    if (data.columns !== undefined && !isObject(data.columns)) return result;
    if ((data.schema?.relation != null && data.schema.relation !== current.relation) ||
        (result.version != null && String(result.version) !== String(current.version)) ||
        (data.schema && canonical(data.schema.columns) !== canonical(current.columns)) ||
        (data.columns && canonical(layout(data.columns)) !== canonical(current.columns)) ||
        (st.columnNames?.length && canonical(st.columnNames) !== canonical(current.columns.map(c => c[0]))) ||
        (inc.records && data.items.some(row => !Array.isArray(row) || row.length !== width))) {
      return { ...result, error: 'relation.saved.incompatible' };
    }
    if (inc.format && !validFormat(data.uiState, width)) return result;
    if (inc.records) {
      result.diff = compareRows(st, current.columns, data.items);
      if (!result.diff) return { ...result, error: 'relation.saved.ambiguous' };
    }
    return { ...result, error: null, data, revision: revision(st, inc) };
  } catch {
    return result;
  }
}
