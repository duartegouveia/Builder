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
