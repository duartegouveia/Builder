import { getUiState, setSelectedRows, setHighlightedRow } from './state.js';

export function removeRowsAt(items, indices) {
  const removed = [...indices].sort((a,b) => a-b).map(idx => ({idx, row: items[idx]}));
  for (let i = removed.length - 1; i >= 0; i--) items.splice(removed[i].idx, 1);
  return removed;
}

export function restoreRowsAt(items, removed) {
  for (const {idx, row} of removed) items.splice(Math.min(idx, items.length), 0, row);
}

export function requireValid(ok) {
  if (!ok) throw new Error('Invalid or stale row batch');
}

export function writable(st, rel, action, deps) {
  return !rel._virtual && !rel._sourceAssocRelation && rel.rel_options?.editable !== false &&
    (rel !== st.relation || (st.rel_options?.editable !== false && !deps.isTemplateMode?.(st))) &&
    (!deps.checkPermission || deps.checkPermission('relation', rel.name, action, globalThis.window?.currentUser || ''));
}

// Synchronous transaction. Store inverses only for touched cells/rows; never
// replace another user's entire relation with an old preview snapshot.
export function writeBatch(st, deps, mutate, operation) {
  const rel = st.relation;
  const ui = getUiState(st);
  const view = {...ui};
  const selected = [...(ui.selectedRows || [])].map(i => rel.items[i]);
  const highlighted = rel.items[ui.highlightedRow];
  const logLength = rel.log?.length;
  const inverses = [];
  let refreshStarted = false;
  try {
    mutate(fn => inverses.push(fn));
    refreshStarted = true;
    const indices = new Map(rel.items.map((r,i) => [r,i]));
    setSelectedRows(st, new Set(selected.filter(r => indices.has(r)).map(r => indices.get(r))));
    setHighlightedRow(st, indices.get(highlighted) ?? null);
    deps.applyFilters?.(st);
    deps.applySorting?.(st);
    deps.renderTable?.(st);
    deps.logOperation?.(st, operation);
    deps.updateJsonOutput?.(st);
  } catch (error) {
    for (const undo of inverses.reverse()) undo();
    if (logLength == null) delete rel.log;
    else rel.log.length = logLength;
    Object.assign(ui, view);
    if (refreshStarted) deps.renderTable?.(st);
    throw error;
  }
}
