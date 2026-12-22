/**
 * Builds a safe page slice from an already filtered and sorted index list.
 * Empty lists have no pages; "all" has one page only when there are results.
 */
export function paginateIndices(indices, pageSize, requestedPage) {
  const totalItems = Array.isArray(indices) ? indices.length : 0;
  if (totalItems === 0) {
    return { totalItems: 0, totalPages: 0, currentPage: 0, pageIndices: [] };
  }

  if (pageSize === 'all') {
    return { totalItems, totalPages: 1, currentPage: 1, pageIndices: [...indices] };
  }

  const size = Math.max(1, Math.floor(Number(pageSize) || 1));
  const totalPages = Math.ceil(totalItems / size);
  const page = Math.min(totalPages, Math.max(1, Math.floor(Number(requestedPage) || 1)));
  const start = (page - 1) * size;

  return {
    totalItems,
    totalPages,
    currentPage: page,
    pageIndices: indices.slice(start, start + size),
  };
}

/** Counts selected row indices that are not in the final visible result set. */
export function countHiddenSelections(selectedRows, visibleIndices) {
  const visible = new Set(visibleIndices || []);
  let hidden = 0;
  for (const index of selectedRows || []) {
    if (!visible.has(index)) hidden++;
  }
  return hidden;
}
