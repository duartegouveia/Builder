// Shared by the relation renderer and unregistered in-memory exercises.
export function matchQuickSearch(st, indices, text, cvIndices) {
  const items = st.relation.items;
  const visibleColIndices = cvIndices.filter((idx) => {
    const type = st.columnTypes[idx];
    if (type === 'id' && !st.rel_options.show_id) return false;
    return true;
  });

  const matchingIndices = indices.filter((rowIdx) => {
    const virtual = st._advancedSearchVirtualRows && st._advancedSearchVirtualRows.get(rowIdx);
    const row = virtual ? virtual.row : items[rowIdx];
    if (!row) return false;
    return visibleColIndices.some((colIdx) => {
      const value = row[colIdx];
      if (value === null || value === undefined) return false;

      const type = st.columnTypes[colIdx];
      let searchValue = value;
      if ((type === 'select' || type === 'radio') && st.options && st.options[st.columnNames[colIdx]]) {
        const options = st.options[st.columnNames[colIdx]];
        searchValue = options[value] || value;
      }

      return String(searchValue).toLowerCase().includes(text);
    });
  });

  return matchingIndices;
}
