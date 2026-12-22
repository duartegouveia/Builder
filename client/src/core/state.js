/**
 * @file state.js — Application State Management
 *
 * Centralized state management for the Relation Builder application.
 * Provides a global registry of relation instances, serialization/deserialization
 * of UI state (handling Set↔Array conversions for JSON compatibility), and
 * accessor functions (getters/setters) for all persisted and runtime UI state properties.
 *
 * Patterns:
 * - **Registry pattern**: `relationsRegistry` is a mutable global array holding all active relation instances,
 *   with register/unregister/find operations.
 * - **Accessor pattern**: Each UI state property has a dedicated getter/setter pair that ensures
 *   the property exists (lazy initialization via `getUiState`) and reads/writes the LIVE view
 *   state, which lives in a single place: `st.rel_options.uiState` (see `getUiState`).
 * - **Serialization boundary**: Sets (selectedRows, expandedGroups, selectedColumns, filter indices)
 *   are converted to Arrays for JSON serialization and back to Sets on deserialization.
 *   Runtime-only computed data (groupedData, filteredIndices, sortedIndices) is excluded from serialization.
 *
 * Potential issues / observations:
 * - `relationsRegistry` is a module-level mutable array — no concurrency protection, but acceptable
 *   in a single-threaded browser environment.
 * - `state` is a module-level singleton exported as `let` — consumers can reassign it, which could
 *   cause subtle bugs if multiple modules hold stale references.
 * - **Single source of truth**: view setters (e.g., `setSortCriteria`, `setFilters`, `setFormatting`,
 *   `setGroupByColumns`, `setColumnsVisible`) write ONLY to the live `uiState`; they no longer
 *   mirror into `st.rel_options.*` / `st.relation.rel_options.*`. The top-level `rel_options.*`
 *   fields are the PERSISTED default, updated solely by `saveCurrentViewAsDefault` (the one explicit
 *   uiState→default bridge). `getUiState` seeds the live state from legacy top-level fields once on init.
 * - `getUiState` mutates `st` in-place if properties are missing (side-effectful getter).
 * - `deserializeUiState` silently defaults to empty arrays/sets when given unexpected input shapes.
 * - `serializeFilters` / `deserializeFilters` only handle the `type: 'indices'` filter variant;
 *   other filter types (e.g., `type: 'values'`, `type: 'criteria'`) pass through unchanged, which
 *   is correct since they don't contain Sets.
 */

import { DEFAULT_REL_OPTIONS, DEFAULT_UI_STATE } from './constants.js';
import { generateUID } from './utils.js';

/**
 * Global registry of all active relation instances.
 * Each entry is a relation state object with a unique `uid`.
 * Used to look up relation instances by UID across the application.
 * @type {Array<Object>}
 */
export const relationsRegistry = [];

/**
 * Serializes a filters object for JSON persistence.
 * Converts any `Set` instances (used in `type: 'indices'` filters) to plain Arrays,
 * since Sets are not JSON-serializable. Other filter types pass through unchanged.
 *
 * @param {Object|null|undefined} filters - The filters object keyed by column index.
 *   Each value may have `{ type: 'indices', indices: Set }` or other filter shapes.
 * @returns {Object} A new filters object with Sets converted to Arrays.
 *   Returns `{}` if input is falsy.
 *
 * @note Only handles `type: 'indices'` with `instanceof Set`. Other filter types
 *   (values, criteria) are shallow-copied as-is, which is safe since they contain
 *   only plain objects and primitives.
 */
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

/**
 * Deserializes a filters object from JSON persistence back to runtime form.
 * Converts Arrays in `type: 'indices'` filters back to Sets for efficient
 * membership testing during filtering operations.
 *
 * @param {Object|null|undefined} filters - The serialized filters object.
 * @returns {Object} A new filters object with Arrays converted back to Sets
 *   for `type: 'indices'` filters. Returns `{}` if input is falsy.
 *
 * @note Inverse of `serializeFilters`. Only converts arrays that are explicitly
 *   typed as `'indices'` — other filter types pass through unchanged.
 */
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

/**
 * Serializes a `uiState` object for JSON persistence.
 * Converts runtime Set instances (selectedRows, expandedGroups, selectedColumns)
 * to Arrays, serializes filters, and strips runtime-computed data that cannot
 * or should not be persisted (groupedData, filteredIndices, sortedIndices).
 *
 * @param {Object} uiState - The runtime UI state object containing Sets and
 *   computed data.
 * @returns {Object} A new plain object safe for `JSON.stringify`.
 *
 * @note `groupedData` is explicitly set to `null` and indices to `[]` because
 *   these are recomputed on every render cycle. This prevents stale computed
 *   data from being persisted and loaded into a future session.
 * Nested options belong to the snapshot, never to the live view.
 */
export function serializeUiState(uiState) {
  return structuredClone({
    ...uiState,
    selectedRows: uiState.selectedRows instanceof Set ? Array.from(uiState.selectedRows) : uiState.selectedRows,
    expandedGroups: uiState.expandedGroups instanceof Set ? Array.from(uiState.expandedGroups) : uiState.expandedGroups,
    selectedColumns: uiState.selectedColumns instanceof Set ? Array.from(uiState.selectedColumns) : uiState.selectedColumns,
    filters: serializeFilters(uiState.filters),
    groupedData: null,
    filteredIndices: [],
    sortedIndices: []
  });
}

/**
 * Deserializes a `uiState` object from JSON persistence back to runtime form.
 * Converts Arrays back to Sets for selectedRows, expandedGroups, selectedColumns;
 * deserializes filter indices; and initializes runtime-computed fields to empty defaults.
 *
 * @param {Object} uiState - The serialized UI state (from JSON).
 * @returns {Object} A new runtime-ready UI state object with proper Set instances
 *   and initialized computed fields.
 *
 * @note Defensive: wraps non-array selectedRows/expandedGroups/selectedColumns in
 *   `new Set([])` to avoid errors from corrupted or legacy persisted state.
 */
export function deserializeUiState(uiState) {
  return structuredClone({
    ...uiState,
    selectedRows: new Set(Array.isArray(uiState.selectedRows) || uiState.selectedRows instanceof Set ? uiState.selectedRows : []),
    expandedGroups: new Set(Array.isArray(uiState.expandedGroups) || uiState.expandedGroups instanceof Set ? uiState.expandedGroups : []),
    selectedColumns: new Set(Array.isArray(uiState.selectedColumns) || uiState.selectedColumns instanceof Set ? uiState.selectedColumns : []),
    filters: deserializeFilters(uiState.filters),
    formatting: { ...uiState.formatting },
    binning: { ...uiState.binning },
    groupedData: null,
    filteredIndices: [],
    sortedIndices: []
  });
}

/**
 * Initializes the `uiState` on a relation object, ensuring all default properties exist.
 * Migrates legacy top-level `rel_options` properties (columns_visible, sortCriteria,
 * filters, formatting, groupByColumns) into the nested `uiState` if they exist at the
 * top level but not yet inside `uiState`.
 *
 * This migration logic supports backward compatibility with older persisted relation
 * data that stored these properties directly on `rel_options` rather than nested
 * under `rel_options.uiState`.
 *
 * @param {Object} relation - The relation data object. Modified in-place.
 * @returns {Object} The same relation object (for chaining).
 *
 * @note Mutates the input `relation` object directly.
 * @note The migration is one-directional: top-level → uiState. It does not
 *   clear the top-level properties after migration; they are retained as the
 *   persisted default view. Live view setters write only to `uiState`; the
 *   top-level default is updated solely via {@link saveCurrentViewAsDefault}.
 */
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
  for (const key of ['ssFormats', 'ssRowHeights']) {
    if (relation.rel_options[key] && !Object.keys(relation.rel_options.uiState[key] || {}).length) {
      relation.rel_options.uiState[key] = relation.rel_options[key];
    }
  }
  relation.rel_options.uiState = structuredClone(relation.rel_options.uiState);
  return relation;
}

/**
 * Registers a relation instance in the global registry.
 * If an instance with the same `uid` already exists, it is replaced (updated).
 * Otherwise, the new instance is appended.
 *
 * @param {Object} instance - The relation state object to register. Must have a `uid` property.
 *
 * @note Uses linear search (`findIndex`) — adequate for the expected small number
 *   of concurrent relation instances (typically < 50). A Map keyed by uid would be
 *   more efficient but the current approach works fine at this scale.
 */
export function registerRelation(instance) {
  const existing = relationsRegistry.findIndex(r => r.uid === instance.uid);
  if (existing >= 0) {
    relationsRegistry[existing] = instance;
  } else {
    relationsRegistry.push(instance);
  }
}

/**
 * Unregisters (removes) a relation instance from the global registry by its uid.
 * If no instance with the given uid is found, this is a no-op.
 *
 * @param {string} uid - The unique identifier of the relation instance to remove.
 *
 * @note Uses `splice` which shifts subsequent elements — acceptable at the expected
 *   registry size. Does not clean up any external references to the removed instance.
 */
export function unregisterRelation(uid) {
  const index = relationsRegistry.findIndex(r => r.uid === uid);
  if (index >= 0) {
    relationsRegistry.splice(index, 1);
  }
}

/**
 * Finds and returns a relation instance from the global registry by its uid.
 *
 * @param {string} uid - The unique identifier of the relation instance to find.
 * @returns {Object|undefined} The matching relation state object, or `undefined` if not found.
 */
export function findRelation(uid) {
  return relationsRegistry.find(r => r.uid === uid);
}

/**
 * Factory function that creates a new, empty relation state object.
 * This is the canonical shape of an instance-level state used throughout the application.
 * Includes a unique `uid`, empty column arrays, default rel_options with a deserialized
 * uiState, and runtime-only properties (not persisted).
 *
 * @returns {Object} A fresh relation state object with:
 *   - `uid` {string} — unique identifier generated via `generateUID()`
 *   - `container` {HTMLElement|null} — DOM container reference
 *   - `relation` {Object|null} — reference to the persisted relation data
 *   - `columnNames` {string[]} — ordered column name array
 *   - `columnTypes` {string[]} — ordered column kind/type array
 *   - `columnAtts` {Object[]} — ordered column attribute config array
 *   - `options` {Object} — instance options
 *   - `rel_options` {Object} — relation options with nested `uiState`
 *   - `cardsResizeObserver` {ResizeObserver|null} — runtime observer for cards view
 *   - `columnDependencies` {Object} — runtime dependency graph between columns
 */
export function createRelationState() {
  return {
    uid: generateUID(),
    container: null,
    relation: null,
    columnNames: [],
    columnTypes: [],
    columnAtts: [],
    options: {},
    rel_options: { ...DEFAULT_REL_OPTIONS, savedSearches: [], uiState: deserializeUiState({ ...DEFAULT_UI_STATE }) },
    cardsResizeObserver: null,
    columnDependencies: {}
  };
}

/**
 * Retrieves the `uiState` from a relation state object, lazily initializing
 * `rel_options` and `uiState` if they are missing.
 *
 * @param {Object} st - The relation state object.
 * @returns {Object} The `uiState` object (guaranteed to exist after this call).
 *
 * @note Side-effectful getter: mutates `st` in-place if `rel_options` or `uiState`
 *   is missing. This ensures downstream code can always access uiState properties
 *   without null checks, but callers should be aware of the mutation.
 */
export function getUiState(st) {
  if (!st.rel_options) st.rel_options = { ...DEFAULT_REL_OPTIONS };
  if (!st.rel_options.uiState) {
    st.rel_options.uiState = deserializeUiState({ ...DEFAULT_UI_STATE });
  }
  return st.rel_options.uiState;
}

/**
 * Returns the set of selected row indices.
 * @param {Object} st - The relation state object.
 * @returns {Set<number>} The selected rows Set.
 */
export function getSelectedRows(st) { return getUiState(st).selectedRows; }

/**
 * Sets the selected row indices. Ensures the value is always a Set.
 * @param {Object} st - The relation state object.
 * @param {Set<number>|Array<number>} value - The new selected rows (Set or Array).
 */
export function setSelectedRows(st, value) { getUiState(st).selectedRows = value instanceof Set ? value : new Set(value); }

/**
 * Returns the current sort criteria array.
 * @param {Object} st - The relation state object.
 * @returns {Array<Object>} Sort criteria array (each entry has colIdx, direction, etc.).
 */
export function getSortCriteria(st) { return getUiState(st).sortCriteria; }

/**
 * Sets the sort criteria. Writes only to the live `uiState` — the persisted
 * top-level `rel_options` default is updated solely via {@link saveCurrentViewAsDefault}.
 * @param {Object} st - The relation state object.
 * @param {Array<Object>} value - The new sort criteria.
 */
export function setSortCriteria(st, value) {
  getUiState(st).sortCriteria = value;
}

/**
 * Returns the current filters object.
 * @param {Object} st - The relation state object.
 * @returns {Object} Filters keyed by column index.
 */
export function getFilters(st) { return getUiState(st).filters; }

/**
 * Sets the filters object. Writes only to the live `uiState` — the persisted
 * top-level `rel_options` default is updated solely via {@link saveCurrentViewAsDefault}.
 * @param {Object} st - The relation state object.
 * @param {Object} value - The new filters object.
 */
export function setFilters(st, value) {
  getUiState(st).filters = value;
  setCurrentPage(st, 1);
  setCardsCurrentPage(st, 1);
}

/**
 * Returns the current column formatting configuration.
 * @param {Object} st - The relation state object.
 * @returns {Object} Formatting keyed by column index.
 */
export function getFormatting(st) { return getUiState(st).formatting; }

/**
 * Sets the column formatting configuration. Writes only to the live `uiState` — the
 * persisted top-level `rel_options` default is updated solely via {@link saveCurrentViewAsDefault}.
 * @param {Object} st - The relation state object.
 * @param {Object} value - The new formatting object.
 */
export function setFormatting(st, value) {
  getUiState(st).formatting = value;
}

/**
 * Returns the current group-by column indices.
 * @param {Object} st - The relation state object.
 * @returns {Array<number>} Array of column indices used for grouping.
 */
export function getGroupByColumns(st) { return getUiState(st).groupByColumns; }

/**
 * Sets the group-by columns. Writes only to the live `uiState` — the persisted
 * top-level `rel_options` default is updated solely via {@link saveCurrentViewAsDefault}.
 * @param {Object} st - The relation state object.
 * @param {Array<number>} value - The new group-by column indices.
 */
export function setGroupByColumns(st, value) {
  getUiState(st).groupByColumns = value;
}

/**
 * Returns the runtime-computed grouped data (Map structure).
 * This is never persisted — it is recalculated on each render.
 * @param {Object} st - The relation state object.
 * @returns {Map|null} The grouped data Map, or null if not computed yet.
 */
export function getGroupedData(st) { return getUiState(st).groupedData; }

/**
 * Sets the runtime-computed grouped data.
 * @param {Object} st - The relation state object.
 * @param {Map|null} value - The grouped data Map.
 */
export function setGroupedData(st, value) { getUiState(st).groupedData = value; }

/**
 * Returns the set of expanded group keys (for collapsible grouped rows).
 * @param {Object} st - The relation state object.
 * @returns {Set<string>} The expanded groups Set.
 */
export function getExpandedGroups(st) { return getUiState(st).expandedGroups; }

/**
 * Sets the expanded groups. Ensures the value is always a Set.
 * @param {Object} st - The relation state object.
 * @param {Set<string>|Array<string>} value - The new expanded groups.
 */
export function setExpandedGroups(st, value) { getUiState(st).expandedGroups = value instanceof Set ? value : new Set(value); }

/**
 * Returns the selected values for group-by filtering.
 * @param {Object} st - The relation state object.
 * @returns {*} The group-by selected values.
 */
export function getGroupBySelectedValues(st) { return getUiState(st).groupBySelectedValues; }

/**
 * Sets the group-by selected values.
 * @param {Object} st - The relation state object.
 * @param {*} value - The new group-by selected values.
 */
export function setGroupBySelectedValues(st, value) { getUiState(st).groupBySelectedValues = value; }

/**
 * Returns the set of selected column indices.
 * @param {Object} st - The relation state object.
 * @returns {Set<number>} The selected columns Set.
 */
export function getSelectedColumns(st) { return getUiState(st).selectedColumns; }

/**
 * Sets the selected columns. Ensures the value is always a Set.
 * @param {Object} st - The relation state object.
 * @param {Set<number>|Array<number>} value - The new selected columns.
 */
export function setSelectedColumns(st, value) { getUiState(st).selectedColumns = value instanceof Set ? value : new Set(value); }

/**
 * Returns the pivot table configuration.
 * @param {Object} st - The relation state object.
 * @returns {Object|undefined} The pivot configuration.
 */
export function getPivotConfig(st) { return getUiState(st).pivotConfig; }

/**
 * Sets the pivot table configuration.
 * @param {Object} st - The relation state object.
 * @param {Object} value - The new pivot configuration.
 */
export function setPivotConfig(st, value) { getUiState(st).pivotConfig = value; }

/**
 * Returns the diagram/structure view node positions.
 * @param {Object} st - The relation state object.
 * @returns {Array|undefined} The diagram node positions.
 */
export function getDiagramNodes(st) { return getUiState(st).diagramNodes; }

/**
 * Sets the diagram/structure view node positions.
 * @param {Object} st - The relation state object.
 * @param {Array} value - The new diagram nodes.
 */
export function setDiagramNodes(st, value) { getUiState(st).diagramNodes = value; }

/**
 * Returns the array of filtered row indices (runtime-computed).
 * @param {Object} st - The relation state object.
 * @returns {Array<number>} The filtered indices array.
 */
export function getFilteredIndices(st) { return getUiState(st).filteredIndices; }

function invalidateDerivedState(st) {
  if (!st) return;
  if (st._derivedCache) st._derivedCache.clear();
  if (st._ssParserCache) st._ssParserCache = null;
  st._derivedVersion = (st._derivedVersion || 0) + 1;
}

/**
 * Sets the filtered row indices (runtime-computed).
 * @param {Object} st - The relation state object.
 * @param {Array<number>} value - The new filtered indices.
 */
export function setFilteredIndices(st, value) {
  getUiState(st).filteredIndices = value;
  invalidateDerivedState(st);
}

/**
 * Returns the array of sorted row indices (runtime-computed).
 * @param {Object} st - The relation state object.
 * @returns {Array<number>} The sorted indices array.
 */
export function getSortedIndices(st) { return getUiState(st).sortedIndices; }

/**
 * Sets the sorted row indices (runtime-computed).
 * @param {Object} st - The relation state object.
 * @param {Array<number>} value - The new sorted indices.
 */
export function setSortedIndices(st, value) {
  getUiState(st).sortedIndices = value;
  invalidateDerivedState(st);
}

/**
 * Returns the current quick search text, defaulting to empty string.
 * @param {Object} st - The relation state object.
 * @returns {string} The quick search text.
 */
export function getQuickSearchText(st) { return getUiState(st).quickSearchText || ''; }

/**
 * Sets the quick search text.
 * @param {Object} st - The relation state object.
 * @param {string} value - The new quick search text.
 */
export function setQuickSearchText(st, value) { getUiState(st).quickSearchText = value; }

/**
 * Returns the visible columns configuration.
 * @param {Object} st - The relation state object.
 * @returns {*} The columns_visible value (typically an array or object).
 */
export function getColumnsVisible(st) { return getUiState(st).columns_visible; }

/**
 * Sets the visible columns. Writes only to the live `uiState` — the persisted
 * top-level `rel_options` default is updated solely via {@link saveCurrentViewAsDefault}.
 * @param {Object} st - The relation state object.
 * @param {*} value - The new columns_visible value.
 */
export function setColumnsVisible(st, value) {
  getUiState(st).columns_visible = value;
  invalidateDerivedState(st);
}

/**
 * Returns the binning configuration object for histogram/distribution views.
 * Defaults to empty object if not set.
 * @param {Object} st - The relation state object.
 * @returns {Object} The binning configuration keyed by column index.
 */
export function getBinning(st) { return getUiState(st).binning || {}; }

/**
 * Sets the entire binning configuration object.
 * @param {Object} st - The relation state object.
 * @param {Object} value - The new binning configuration.
 */
export function setBinning(st, value) { getUiState(st).binning = value; }

/**
 * Returns the binning configuration for a specific column.
 * @param {Object} st - The relation state object.
 * @param {number|string} colIdx - The column index.
 * @returns {Object|undefined} The binning config for the specified column.
 */
export function getBinningConfig(st, colIdx) { return getBinning(st)[colIdx]; }

/**
 * Sets or removes the binning configuration for a specific column.
 * Lazily initializes the binning object if needed. Passing a falsy config
 * removes the entry for that column.
 * @param {Object} st - The relation state object.
 * @param {number|string} colIdx - The column index.
 * @param {Object|null|undefined} config - The binning config to set, or falsy to remove.
 */
export function setBinningConfig(st, colIdx, config) { 
  if (!getUiState(st).binning) getUiState(st).binning = {};
  if (config) {
    getUiState(st).binning[colIdx] = config;
  } else {
    delete getUiState(st).binning[colIdx];
  }
}

/**
 * Returns the current view mode (e.g., 'table', 'cards', 'pivot', 'structure').
 * @param {Object} st - The relation state object.
 * @returns {string} The current view identifier.
 */
export function getCurrentView(st) { return getUiState(st).currentView; }

/**
 * Sets the current view mode.
 * @param {Object} st - The relation state object.
 * @param {string} value - The new view identifier.
 */
export function setCurrentView(st, value) { getUiState(st).currentView = value; }

/**
 * Returns the page size for table view pagination.
 * @param {Object} st - The relation state object.
 * @returns {number} The page size.
 */
export function getPageSize(st) { return getUiState(st).pageSize; }

/**
 * Sets the page size for table view pagination.
 * @param {Object} st - The relation state object.
 * @param {number} value - The new page size.
 */
export function setPageSize(st, value) { getUiState(st).pageSize = value; }

/**
 * Returns the current page number for table view pagination.
 * @param {Object} st - The relation state object.
 * @returns {number} The current page (0-indexed or 1-indexed depending on usage).
 */
export function getCurrentPage(st) { return getUiState(st).currentPage; }

/**
 * Sets the current page number for table view pagination.
 * @param {Object} st - The relation state object.
 * @param {number} value - The new page number.
 */
export function setCurrentPage(st, value) { getUiState(st).currentPage = value; }

/**
 * Returns the manually set resize height for the relation container.
 * @param {Object} st - The relation state object.
 * @returns {number|null} The manual resize height in pixels, or null if not set.
 */
export function getManualResizeHeight(st) { return getUiState(st).manualResizeHeight; }

/**
 * Sets the manual resize height for the relation container.
 * @param {Object} st - The relation state object.
 * @param {number|null} value - The height in pixels, or null to reset.
 */
export function setManualResizeHeight(st, value) { getUiState(st).manualResizeHeight = value; }

/**
 * Returns the page size for cards view pagination.
 * @param {Object} st - The relation state object.
 * @returns {number} The cards page size.
 */
export function getCardsPageSize(st) { return getUiState(st).cardsPageSize; }

/**
 * Sets the page size for cards view pagination.
 * @param {Object} st - The relation state object.
 * @param {number} value - The new cards page size.
 */
export function setCardsPageSize(st, value) { getUiState(st).cardsPageSize = value; }

/**
 * Returns the current page number for cards view pagination.
 * @param {Object} st - The relation state object.
 * @returns {number} The current cards page number.
 */
export function getCardsCurrentPage(st) { return getUiState(st).cardsCurrentPage; }

/**
 * Sets the current page number for cards view pagination.
 * @param {Object} st - The relation state object.
 * @param {number} value - The new cards page number.
 */
export function setCardsCurrentPage(st, value) { getUiState(st).cardsCurrentPage = value; }

/**
 * Returns the index of the currently highlighted row (for keyboard navigation).
 * @param {Object} st - The relation state object.
 * @returns {number|null} The highlighted row index, or null/undefined if none.
 */
export function getHighlightedRow(st) { return getUiState(st).highlightedRow; }

/**
 * Sets the currently highlighted row index.
 * @param {Object} st - The relation state object.
 * @param {number|null} value - The row index to highlight, or null to clear.
 */
export function setHighlightedRow(st, value) { getUiState(st).highlightedRow = value; }

/**
 * Returns the current hierarchy navigation value.
 * Falls back to the configured `hierarchy_root_value` from rel_options
 * when the uiState value is null (i.e., user hasn't navigated yet).
 *
 * @param {Object} st - The relation state object.
 * @returns {*} The current hierarchy value (typically a string ID or empty string).
 *
 * @note Uses nullish coalescing (`??`) for `hierarchy_root_value`, defaulting to
 *   empty string if neither the uiState nor rel_options has a value.
 */
export function getCurrentHierarchyValue(st) { 
  const val = getUiState(st).currentHierarchyValue;
  if (val === null) {
    return st.rel_options.hierarchy_root_value ?? '';
  }
  return val;
}

/**
 * Sets the current hierarchy navigation value.
 * @param {Object} st - The relation state object.
 * @param {*} value - The new hierarchy value.
 */
export function setCurrentHierarchyValue(st, value) {
  getUiState(st).currentHierarchyValue = value;
  setCurrentPage(st, 1);
  setCardsCurrentPage(st, 1);
}

/**
 * Returns whether to show all descendants in hierarchy view (vs. only direct children).
 * Defaults to `false` if not set.
 * @param {Object} st - The relation state object.
 * @returns {boolean} True if all descendants should be shown.
 */
export function getShowAllDescendants(st) { return getUiState(st).showAllDescendants || false; }

/**
 * Sets the show-all-descendants flag for hierarchy view.
 * Normalizes to boolean via `!!`.
 * @param {Object} st - The relation state object.
 * @param {*} value - Truthy/falsy value to set.
 */
export function setShowAllDescendants(st, value) {
  getUiState(st).showAllDescendants = !!value;
  setCurrentPage(st, 1);
  setCardsCurrentPage(st, 1);
}

/**
 * Persists the current live view (`uiState`) as the relation's default view.
 *
 * Copies the five view-defining fields — `sortCriteria`, `filters`, `formatting`,
 * `groupByColumns`, and `columns_visible` — from the live `uiState` into the
 * top-level `rel_options` of both the instance state (`st.rel_options`) and the
 * underlying persisted relation (`st.relation.rel_options`). Serialization reads
 * these top-level fields, so this is what makes the current view the saved default;
 * subsequent loads then seed `uiState` from it via {@link initializeUiState}.
 *
 * This is the explicit replacement for the former auto-save-on-change behavior:
 * the view setters now write only to `uiState`, and the live view becomes the
 * persisted default only when this function is invoked.
 *
 * @param {Object} st - The relation state object.
 */
export function saveCurrentViewAsDefault(st) {
  const ui = getUiState(st);
  const fields = ['sortCriteria', 'filters', 'formatting', 'groupByColumns', 'columns_visible', 'ssFormats', 'ssRowHeights'];
  if (st.relation) st.relation.rel_options ??= {};
  for (const f of fields) {
    st.rel_options[f] = structuredClone(ui[f]);
    if (st.relation) {
      const value = f === 'filters' ? serializeFilters(ui[f]) : ui[f];
      st.relation.rel_options[f] = structuredClone(value);
      // A relation reopened in memory may already have a previous seed.
      if (st.relation.rel_options.uiState && st.relation.rel_options.uiState !== ui) {
        st.relation.rel_options.uiState[f] = structuredClone(value);
      }
    }
  }
}


/**
 * Module-level singleton state instance. Used as the default/global state
 * when no specific relation instance is targeted.
 *
 * @note Exported as `let` — can be reassigned by consumers, which may cause
 *   issues if other modules hold stale references to the old value.
 * @type {Object}
 */
export let state = createRelationState();

/**
 * Map of all relation instances keyed by their UID.
 * Provides O(1) lookup as an alternative to the `relationsRegistry` array.
 *
 * @note This Map and the `relationsRegistry` array serve overlapping purposes.
 *   `relationsRegistry` is used for iteration/search, while `relationInstances`
 *   provides direct UID-based access. They should be kept in sync.
 * @type {Map<string, Object>}
 */
export const relationInstances = new Map();
