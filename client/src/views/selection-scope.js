/**
 * Normalizes the row-index scopes used by selection controls and bulk actions.
 * Indices are always relation-item indices; filtered/sorted/page scopes only
 * describe which of those items are currently in view.
 */
export function resolveSelectionScopes(items, matchingIndices, pageIndices, selectedIndices) {
  const valid = (indices) => [...new Set(indices || [])]
    .filter((index) => Number.isInteger(index) && index >= 0 && index < items.length);
  const matching = valid(matchingIndices);
  const matchingSet = new Set(matching);
  const page = valid(pageIndices).filter((index) => matchingSet.has(index));
  const pageSet = new Set(page);
  const selected = valid(selectedIndices);
  const selectedSet = new Set(selected);
  const selectedMatching = matching.filter((index) => selectedSet.has(index));
  const selectedPage = page.filter((index) => selectedSet.has(index));
  const selectedOutsidePage = selected.filter((index) => !pageSet.has(index));
  const selectedOutsideResults = selected.filter((index) => !matchingSet.has(index));
  return {
    matching,
    page,
    selected,
    selectedMatching,
    selectedPage,
    selectedOutsidePage,
    selectedOutsideResults,
  };
}

/** Capture grid indices before pagination, keeping marks outside the filter. */
export function resolveOutputScopes(st, origin, api = globalThis.window?._rb || {}) {
  const { items } = st.relation;
  const ui = st.rel_options?.uiState;
  const matching = api.getSortedIndices?.(st) ?? ui?.sortedIndices ?? [];
  const marks = api.getSelectedRows?.(st) ?? ui?.selectedRows ?? [];
  const active = origin === undefined ? (api.getHighlightedRow?.(st) ?? ui?.highlightedRow) : origin;
  const scopes = resolveSelectionScopes(items, matching, [], marks);
  return {
    all: items.map((_, i) => i),
    results: scopes.matching,
    checked: scopes.selected.sort((a, b) => a - b),
    selected: Number.isInteger(active) && active >= 0 && active < items.length ? [active] : [],
  };
}

// Keep the reviewed indices stable even if the grid selection subsequently changes.
// Reject replaced/reordered records rather than exporting a new occupant of a slot.
export function captureOutput(st, origin) {
  const relation = st.relation;
  const scopes = resolveOutputScopes(st, origin);
  const rows = relation.items.slice();
  const id = st.columnTypes?.indexOf('id') ?? -1;
  const ids = rows.map(row => row[id]);
  return { scopes, ids, valid(indices) {
    return st.relation === relation && indices.every(i => rows[i] === relation.items[i] && ids[i] === rows[i][id]);
  } };
}

export function outputLabels(t) {
  return { all: t('relation.export.scope_all'), results: t('relation.export.scope_results'),
    checked: t('relation.export.scope_checked'), selected: t('relation.export.scope_selected_row') };
}
