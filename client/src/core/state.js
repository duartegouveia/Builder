// ─── State Management ─────────────────────────────────────────────────

import { DEFAULT_REL_OPTIONS, DEFAULT_UI_STATE } from './constants.js';
import { generateUID } from './utils.js';

export const relationsRegistry = [];

// Serialize filters object (convert Sets in filters to Arrays)
export function serializeFilters(filters) {
  if (!filters) return {};
  const result = {};
  for (const [key, filter] of Object.entries(filters)) {
    if (filter && filter.type === 'indices' && filter.indices instanceof Set) {
      result[key] = { ...filter, indices: Array.from(filter.indices) };
    } else {
      result[key] = filter;
    }
  }
  return result;
}

// Deserialize filters object (convert Arrays in filters back to Sets)
export function deserializeFilters(filters) {
  if (!filters) return {};
  const result = {};
  for (const [key, filter] of Object.entries(filters)) {
    if (filter && filter.type === 'indices' && Array.isArray(filter.indices)) {
      result[key] = { ...filter, indices: new Set(filter.indices) };
    } else {
      result[key] = filter;
    }
  }
  return result;
}

// Convert uiState Sets to Arrays for JSON serialization
// Note: groupedData is runtime-computed and excluded from serialization
export function serializeUiState(uiState) {
  return {
    ...uiState,
    selectedRows: uiState.selectedRows instanceof Set ? Array.from(uiState.selectedRows) : uiState.selectedRows,
    expandedGroups: uiState.expandedGroups instanceof Set ? Array.from(uiState.expandedGroups) : uiState.expandedGroups,
    selectedColumns: uiState.selectedColumns instanceof Set ? Array.from(uiState.selectedColumns) : uiState.selectedColumns,
    filters: serializeFilters(uiState.filters),
    // Exclude runtime-computed data that cannot be serialized (Map, computed indices)
    groupedData: null,
    filteredIndices: [],
    sortedIndices: []
  };
}

// Convert uiState Arrays back to Sets for runtime use
export function deserializeUiState(uiState) {
  return {
    ...uiState,
    selectedRows: new Set(Array.isArray(uiState.selectedRows) ? uiState.selectedRows : []),
    expandedGroups: new Set(Array.isArray(uiState.expandedGroups) ? uiState.expandedGroups : []),
    selectedColumns: new Set(Array.isArray(uiState.selectedColumns) ? uiState.selectedColumns : []),
    filters: deserializeFilters(uiState.filters),
    // Runtime-computed data will be recalculated on render
    groupedData: null,
    filteredIndices: [],
    sortedIndices: []
  };
}

// Initialize uiState on a relation (ensures defaults exist)
export function initializeUiState(relation) {
  if (!relation.rel_options) {
    relation.rel_options = { ...DEFAULT_REL_OPTIONS };
  }
  if (!relation.rel_options.uiState) {
    relation.rel_options.uiState = { ...DEFAULT_UI_STATE };
  } else {
    relation.rel_options.uiState = { ...DEFAULT_UI_STATE, ...relation.rel_options.uiState };
  }
  if (relation.rel_options.columns_visible && !relation.rel_options.uiState.columns_visible) {
    relation.rel_options.uiState.columns_visible = relation.rel_options.columns_visible;
  }
  if (relation.rel_options.sortCriteria && relation.rel_options.sortCriteria.length > 0 && (!relation.rel_options.uiState.sortCriteria || relation.rel_options.uiState.sortCriteria.length === 0)) {
    relation.rel_options.uiState.sortCriteria = relation.rel_options.sortCriteria;
  }
  if (relation.rel_options.filters && Object.keys(relation.rel_options.filters).length > 0 && (!relation.rel_options.uiState.filters || Object.keys(relation.rel_options.uiState.filters).length === 0)) {
    relation.rel_options.uiState.filters = relation.rel_options.filters;
  }
  if (relation.rel_options.formatting && Object.keys(relation.rel_options.formatting).length > 0 && (!relation.rel_options.uiState.formatting || Object.keys(relation.rel_options.uiState.formatting).length === 0)) {
    relation.rel_options.uiState.formatting = relation.rel_options.formatting;
  }
  if (relation.rel_options.groupByColumns && relation.rel_options.groupByColumns.length > 0 && (!relation.rel_options.uiState.groupByColumns || relation.rel_options.uiState.groupByColumns.length === 0)) {
    relation.rel_options.uiState.groupByColumns = relation.rel_options.groupByColumns;
  }
  return relation;
}

// Register a relation instance
export function registerRelation(instance) {
  const existing = relationsRegistry.findIndex(r => r.uid === instance.uid);
  if (existing >= 0) {
    relationsRegistry[existing] = instance;
  } else {
    relationsRegistry.push(instance);
  }
}

// Unregister a relation instance
export function unregisterRelation(uid) {
  const index = relationsRegistry.findIndex(r => r.uid === uid);
  if (index >= 0) {
    relationsRegistry.splice(index, 1);
  }
}

// Find a relation instance by uid
export function findRelation(uid) {
  return relationsRegistry.find(r => r.uid === uid);
}

// Factory function to create a new relation state (instance-level, not persisted)
export function createRelationState() {
  return {
    uid: generateUID(),
    container: null,
    relation: null,            // Reference to the relation data (contains rel_options.uiState)
    columnNames: [],
    columnTypes: [],
    columnAtts: [],
    options: {},
    rel_options: { ...DEFAULT_REL_OPTIONS, uiState: deserializeUiState({ ...DEFAULT_UI_STATE }) },
    // Runtime-only properties (not persisted)
    cardsResizeObserver: null,
    columnDependencies: {}
  };
}

// Accessor: get uiState from state (with Set hydration)
export function getUiState(st) {
  if (!st.rel_options) st.rel_options = { ...DEFAULT_REL_OPTIONS };
  if (!st.rel_options.uiState) {
    st.rel_options.uiState = deserializeUiState({ ...DEFAULT_UI_STATE });
  }
  return st.rel_options.uiState;
}

// Accessor shortcuts for commonly used uiState properties
export function getSelectedRows(st) { return getUiState(st).selectedRows; }

export function setSelectedRows(st, value) { getUiState(st).selectedRows = value instanceof Set ? value : new Set(value); }

export function getSortCriteria(st) { return getUiState(st).sortCriteria; }

export function setSortCriteria(st, value) {
  getUiState(st).sortCriteria = value;
  if (st.rel_options) st.rel_options.sortCriteria = value;
  if (st.relation && st.relation.rel_options) st.relation.rel_options.sortCriteria = value;
}

export function getFilters(st) { return getUiState(st).filters; }

export function setFilters(st, value) {
  getUiState(st).filters = value;
  if (st.rel_options) st.rel_options.filters = value;
  if (st.relation && st.relation.rel_options) st.relation.rel_options.filters = value;
}

export function getFormatting(st) { return getUiState(st).formatting; }

export function setFormatting(st, value) {
  getUiState(st).formatting = value;
  if (st.rel_options) st.rel_options.formatting = value;
  if (st.relation && st.relation.rel_options) st.relation.rel_options.formatting = value;
}

export function getGroupByColumns(st) { return getUiState(st).groupByColumns; }

export function setGroupByColumns(st, value) {
  getUiState(st).groupByColumns = value;
  if (st.rel_options) st.rel_options.groupByColumns = value;
  if (st.relation && st.relation.rel_options) st.relation.rel_options.groupByColumns = value;
}

export function getGroupedData(st) { return getUiState(st).groupedData; }

export function setGroupedData(st, value) { getUiState(st).groupedData = value; }

export function getExpandedGroups(st) { return getUiState(st).expandedGroups; }

export function setExpandedGroups(st, value) { getUiState(st).expandedGroups = value instanceof Set ? value : new Set(value); }

export function getGroupBySelectedValues(st) { return getUiState(st).groupBySelectedValues; }

export function setGroupBySelectedValues(st, value) { getUiState(st).groupBySelectedValues = value; }

export function getSelectedColumns(st) { return getUiState(st).selectedColumns; }

export function setSelectedColumns(st, value) { getUiState(st).selectedColumns = value instanceof Set ? value : new Set(value); }

export function getPivotConfig(st) { return getUiState(st).pivotConfig; }

export function setPivotConfig(st, value) { getUiState(st).pivotConfig = value; }

export function getDiagramNodes(st) { return getUiState(st).diagramNodes; }

export function setDiagramNodes(st, value) { getUiState(st).diagramNodes = value; }

export function getFilteredIndices(st) { return getUiState(st).filteredIndices; }

export function setFilteredIndices(st, value) { getUiState(st).filteredIndices = value; }

export function getSortedIndices(st) { return getUiState(st).sortedIndices; }

export function setSortedIndices(st, value) { getUiState(st).sortedIndices = value; }

export function getQuickSearchText(st) { return getUiState(st).quickSearchText || ''; }

export function setQuickSearchText(st, value) { getUiState(st).quickSearchText = value; }

export function getColumnsVisible(st) { return getUiState(st).columns_visible; }

export function setColumnsVisible(st, value) {
  getUiState(st).columns_visible = value;
  if (st.rel_options) {
    st.rel_options.columns_visible = value;
  }
  if (st.relation && st.relation.rel_options) {
    st.relation.rel_options.columns_visible = value;
  }
}

export function getBinning(st) { return getUiState(st).binning || {}; }

export function setBinning(st, value) { getUiState(st).binning = value; }

export function getBinningConfig(st, colIdx) { return getBinning(st)[colIdx]; }

export function setBinningConfig(st, colIdx, config) { 
  if (!getUiState(st).binning) getUiState(st).binning = {};
  if (config) {
    getUiState(st).binning[colIdx] = config;
  } else {
    delete getUiState(st).binning[colIdx];
  }
}

export function getCurrentView(st) { return getUiState(st).currentView; }

export function setCurrentView(st, value) { getUiState(st).currentView = value; }

export function getPageSize(st) { return getUiState(st).pageSize; }

export function setPageSize(st, value) { getUiState(st).pageSize = value; }

export function getCurrentPage(st) { return getUiState(st).currentPage; }

export function setCurrentPage(st, value) { getUiState(st).currentPage = value; }

export function getManualResizeHeight(st) { return getUiState(st).manualResizeHeight; }

export function setManualResizeHeight(st, value) { getUiState(st).manualResizeHeight = value; }

export function getCardsPageSize(st) { return getUiState(st).cardsPageSize; }

export function setCardsPageSize(st, value) { getUiState(st).cardsPageSize = value; }

export function getCardsCurrentPage(st) { return getUiState(st).cardsCurrentPage; }

export function setCardsCurrentPage(st, value) { getUiState(st).cardsCurrentPage = value; }

export function getHighlightedRow(st) { return getUiState(st).highlightedRow; }

export function setHighlightedRow(st, value) { getUiState(st).highlightedRow = value; }

export function getCurrentHierarchyValue(st) { 
  const val = getUiState(st).currentHierarchyValue;
  // If null, use the hierarchy_root_value from rel_options
  if (val === null) {
    return st.rel_options.hierarchy_root_value ?? '';
  }
  return val;
}

export function setCurrentHierarchyValue(st, value) { getUiState(st).currentHierarchyValue = value; }

export function getShowAllDescendants(st) { return getUiState(st).showAllDescendants || false; }

export function setShowAllDescendants(st, value) { getUiState(st).showAllDescendants = !!value; }


export let state = createRelationState();
export const relationInstances = new Map();
