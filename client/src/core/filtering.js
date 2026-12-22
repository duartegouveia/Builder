import { getFilters, getGroupBySelectedValues, setFilteredIndices, getQuickSearchText, setQuickSearchText, getCurrentHierarchyValue, getShowAllDescendants, setCurrentPage, setCardsCurrentPage } from './state.js';
import { getAllDescendantValues, getHierarchyParentId } from './hierarchy.js';
import { executeAdvancedSearchPreview, pipelineFromPortable } from '../ui/advanced-search.js';

let _deps = {};

/**
 * @description Injects external dependencies used throughout the filtering module.
 * Uses the dependency-injection pattern (`_deps`) shared across all modules to avoid
 * circular imports.
 * @param {Object} deps - Dependencies object, expected to contain `state`, `t`,
 *   `getVisibleColumnIndices`, `shouldShowHierarchy`.
 * @issues None — straightforward setter.
 */
export function setFilteringDeps(deps) {
  _deps = deps;
}

/**
 * @description Resolves the value and presentation type for a single cell, transparently
 * handling derived/lookup (calculated) columns. A derived column's raw row cell is empty,
 * so it is evaluated via the injected `resolveDerivedCell` and filtered on the computed
 * value using its presentation type. Plain columns fall back to the raw cell + columnType.
 * @param {Object} st - Relation state.
 * @param {number} rowIdx - Row index in st.relation.items.
 * @param {number} colIdx - Column index.
 * @returns {{ value:*, type:string }}
 */
function resolveFilterCell(st, rowIdx, colIdx) {
  const virtual = st._advancedSearchVirtualRows && st._advancedSearchVirtualRows.get(rowIdx);
  if (virtual) return { value: virtual.row[colIdx], type: st.columnTypes[colIdx] };
  if (_deps.resolveDerivedCell) {
    const r = _deps.resolveDerivedCell(st, rowIdx, colIdx);
    if (r) return { value: r.error ? null : r.value, type: r.type || st.columnTypes[colIdx] };
  }
  return { value: st.relation.items[rowIdx][colIdx], type: st.columnTypes[colIdx] };
}

/**
 * @description Core filter engine that evaluates every row in `relation.items` against
 * active hierarchy constraints, column filters, and group-by selections, producing
 * a list of passing row indices stored via `setFilteredIndices`.
 *
 * Pipeline order:
 *   1. Hierarchy filter — if hierarchy is enabled, rows must match the current
 *      hierarchy value (or its descendants when "show all" is active).
 *   2. Column filters — iterated from `getFilters(st)`, keyed by column index string.
 *      Supports three filter types: `indices` (row-index set), `values` (value-match
 *      list), and `criteria` (comparison-based via `matchesCriteria`).
 *   3. Group-by selection — further restricts to rows matching the selected group-by
 *      value per column.
 *
 * @param {Object} [st] - Relation state object. Falls back to `_deps.state` if omitted.
 *
 * @issues
 * - **Descendant cache side-effect**: `st._descendantCache` is set directly on the state
 *   object as an ad-hoc cache. This works but is undocumented in the state model and
 *   may surprise consumers inspecting state properties.
 * - **String coercion in value filter**: Both filter value and cell value are coerced
 *   via `String()` for comparison, which means `0` matches `"0"` and `false` matches
 *   `"false"`. This is intentional for loose matching but could produce unexpected
 *   results with boolean or numeric columns.
 * - **No validation of filter structure**: If a filter object has an unrecognised `type`,
 *   the row silently passes (no `else` branch after the three `if` checks). This is
 *   safe but means typos in filter type go unnoticed.
 */
export function applyFilters(st) {
  const defaultSt = st || _deps.state;
  const items = defaultSt.relation.items;
  const filteredIndices = [];
  const uiState = defaultSt.rel_options && defaultSt.rel_options.uiState;
  const applied = uiState && uiState.advancedSearchApplied;
  const advancedPreview = applied
    ? executeAdvancedSearchPreview(defaultSt, pipelineFromPortable(applied.pipeline || [], defaultSt), applied.mode)
    : null;
  const virtualRows = new Map();
  if (advancedPreview) {
    for (const [idx, origin] of advancedPreview.virtualRowOrigins) {
      virtualRows.set(idx, { row: advancedPreview.items[idx], ...origin });
    }
  }
  defaultSt._advancedSearchVirtualRows = virtualRows;
  const candidateIndices = advancedPreview ? advancedPreview.indices : items.map((_, i) => i);
  if (applied) applied.matchCount = candidateIndices.length;
  
  const hierarchyEnabled = defaultSt.rel_options.show_hierarchy && _deps.shouldShowHierarchy(defaultSt);
  const currentHierarchyVal = hierarchyEnabled ? getCurrentHierarchyValue(defaultSt) : null;
  defaultSt._descendantCache = null;
  
  for (const i of candidateIndices) {
    let passes = true;
    const row = virtualRows.has(i) ? virtualRows.get(i).row : items[i];
    if (!row) continue;
    
    if (hierarchyEnabled) {
      const showAll = getShowAllDescendants(defaultSt);
      if (showAll) {
        if (!defaultSt._descendantCache) {
          defaultSt._descendantCache = getAllDescendantValues(defaultSt, currentHierarchyVal);
        }
        const itemParentVal = getHierarchyParentId(defaultSt, row);
        if (!defaultSt._descendantCache.has(itemParentVal)) {
          passes = false;
        }
      } else {
        const itemParentVal = getHierarchyParentId(defaultSt, row);
        const targetVal = currentHierarchyVal === null || currentHierarchyVal === undefined ? '' : String(currentHierarchyVal);
        if (itemParentVal !== targetVal) {
          passes = false;
        }
      }
    }
    
    if (!passes) continue;
    
    for (const [colIdxStr, filter] of Object.entries(getFilters(defaultSt))) {
      const colIdx = parseInt(colIdxStr);
      const cell = resolveFilterCell(defaultSt, i, colIdx);
      const value = cell.value;
      
      if (filter.type === 'indices') {
        if (!filter.indices.has(i)) {
          passes = false;
          break;
        }
      } else if (filter.type === 'values') {
        const matches = filter.values.some(v => {
          if (v === null) return value === null;
          if (value === null) return false;
          return String(v) === String(value);
        });
        if (!matches) {
          passes = false;
          break;
        }
      } else if (filter.type === 'criteria') {
        if (!matchesCriteria(value, filter.criteria, colIdx, defaultSt, cell.type)) {
          passes = false;
          break;
        }
      }
    }
    
    if (passes) {
      for (const [colIdxStr, selectedValue] of Object.entries(getGroupBySelectedValues(defaultSt))) {
        const colIdx = parseInt(colIdxStr);
        const value = resolveFilterCell(defaultSt, i, colIdx).value;
        if (selectedValue === null) {
          if (value !== null) {
            passes = false;
            break;
          }
        } else if (value === null || String(value) !== String(selectedValue)) {
          passes = false;
          break;
        }
      }
    }
    
    if (passes) {
      filteredIndices.push(i);
    }
  }
  setFilteredIndices(defaultSt, filteredIndices);
}

/**
 * @description Collects all unique cell values for a given column across all rows
 * (unfiltered). Returns them sorted with nulls last, using locale-aware string
 * comparison for non-null values.
 *
 * @param {number} colIdx - Zero-based column index.
 * @param {Object} [st] - Relation state object. Falls back to `_deps.state`.
 * @returns {Array} Sorted array of unique values (nulls at end).
 *
 * @issues
 * - Operates on **all** items, not just filtered ones. This is intentional (filter
 *   dropdowns should show all possible values), but callers should be aware.
 * - Mixed-type columns (e.g., numbers and strings) will be sorted by `String.localeCompare`,
 *   which may produce non-intuitive ordering for numeric values.
 */
export function getUniqueValuesForColumn(colIdx, st) {
  const defaultSt = st || _deps.state;
  const values = new Set();
  const n = defaultSt.relation.items.length;
  for (let i = 0; i < n; i++) {
    values.add(resolveFilterCell(defaultSt, i, colIdx).value);
  }
  return Array.from(values).sort((a, b) => {
    if (a === null) return 1;
    if (b === null) return -1;
    return String(a).localeCompare(String(b));
  });
}

/**
 * @description Evaluates a single cell value against a criteria object. Supports multiple
 * matching modes checked in priority order:
 *
 *   1. `nullOnly` — passes only if value is null/undefined
 *   2. `notNull` — passes only if value is not null/undefined
 *   3. `top` — always passes (top-N filtering is handled elsewhere; this is a marker)
 *   4. `min` / `max` — simple range bounds (raw value comparison, no type coercion)
 *   5. `contains` — case-insensitive substring match on strings
 *   6. `textOp` — rich text operations: includes, equals, startsWith, endsWith, regex
 *   7. `comparison` — typed comparison operators: eq, neq, gt, gte, lt, lte, between.
 *      Coerces values based on column type (int/float/range/number → Number,
 *      date/datetime → Date.getTime, time → parseTimeToMs).
 *
 * @param {*} value - The cell value to test.
 * @param {Object} criteria - Criteria descriptor with one of the mode properties above.
 * @param {number} colIdx - Column index, used to look up column type for coercion.
 * @param {Object} [st] - Relation state object. Falls back to `_deps.state`.
 * @param {string} [typeOverride] - When provided, overrides the column type used for
 *   coercion. Used for derived/lookup columns whose `columnTypes[colIdx]` is the
 *   meta-kind ('derived'/'lookup') rather than the resolved presentation type.
 * @returns {boolean} True if the value satisfies the criteria.
 *
 * @issues
 * - **min/max without type coercion**: The `min`/`max` checks (lines ~119-120) use raw
 *   `<` / `>` operators without coercing to the column's type. For date strings, this
 *   performs lexicographic comparison which may work for ISO format but fails for other
 *   date formats. The later `comparison` branch handles coercion properly — these two
 *   code paths are inconsistent.
 * - **Regex safety**: User-supplied regex patterns are compiled inside a try/catch, which
 *   prevents crashes from invalid patterns, but there is no protection against ReDoS
 *   (catastrophic backtracking). Long inputs with pathological patterns could freeze the UI.
 * - **`number` kind with object values**: The `comparison` branch handles `number` kind
 *   objects (`{ value: ... }`) but the `min`/`max` branch does not, leading to `[object Object] < N`
 *   which always returns false — a subtle inconsistency.
 * - **Falls through to `return true`**: If no criteria property matches (e.g., an empty
 *   criteria object `{}`), the function returns `true`, silently passing all rows.
 *   This is safe as a default but could mask misconfigured filters.
 */
export function matchesCriteria(value, criteria, colIdx, st, typeOverride) {
  const defaultSt = st || _deps.state;
  const type = typeOverride !== undefined ? typeOverride : defaultSt.columnTypes[colIdx];
  
  if (criteria.nullOnly) {
    return value === null || value === undefined;
  }
  if (criteria.notNull) {
    return value !== null && value !== undefined;
  }
  if (criteria.top !== undefined) {
    return true;
  }
  if (criteria.min !== undefined && value < criteria.min) return false;
  if (criteria.max !== undefined && value > criteria.max) return false;
  if (criteria.contains && typeof value === 'string') {
    return value.toLowerCase().includes(criteria.contains.toLowerCase());
  }
  
  if (criteria.textOp) {
    if (value === null || value === undefined) return false;
    const strValue = String(value);
    const searchValue = criteria.textValue || '';
    const caseSensitive = criteria.caseSensitive;
    
    const compareStr = caseSensitive ? strValue : strValue.toLowerCase();
    const compareSearch = caseSensitive ? searchValue : searchValue.toLowerCase();
    
    switch (criteria.textOp) {
      case 'includes':
        return compareStr.includes(compareSearch);
      case 'equals':
        return compareStr === compareSearch;
      case 'startsWith':
        return compareStr.startsWith(compareSearch);
      case 'endsWith':
        return compareStr.endsWith(compareSearch);
      case 'regex':
        try {
          const regex = new RegExp(searchValue, caseSensitive ? '' : 'i');
          return regex.test(strValue);
        } catch {
          return false;
        }
      default:
        return true;
    }
  }
  
  if (criteria.comparison) {
    if (value === null || value === undefined) return false;
    
    let numValue = value;
    let compValue = criteria.value;
    let compValue2 = criteria.value2;
    
    if (type === 'int' || type === 'float' || type === 'range' || type === 'number') {
      if (type === 'number' && value && typeof value === 'object' && 'value' in value) numValue = value.value;
      else numValue = Number(value);
      compValue = Number(compValue);
      if (compValue2 !== undefined) compValue2 = Number(compValue2);
    } else if (type === 'date' || type === 'datetime') {
      numValue = new Date(value).getTime();
      compValue = new Date(compValue).getTime();
      if (compValue2 !== undefined) compValue2 = new Date(compValue2).getTime();
    } else if (type === 'time') {
      numValue = parseTimeToMs(value);
      compValue = parseTimeToMs(compValue);
      if (compValue2 !== undefined) compValue2 = parseTimeToMs(compValue2);
    }
    
    switch (criteria.comparison) {
      case 'eq': return numValue === compValue;
      case 'neq': return numValue !== compValue;
      case 'gt': return numValue > compValue;
      case 'gte': return numValue >= compValue;
      case 'lt': return numValue < compValue;
      case 'lte': return numValue <= compValue;
      case 'between': return numValue >= compValue && numValue <= compValue2;
      default: return true;
    }
  }
  
  return true;
}

/**
 * @description Parses a time string in "HH:MM" or "HH:MM:SS" format into milliseconds
 * since midnight. Used by `matchesCriteria` for time-column comparisons.
 *
 * @param {string|*} timeStr - Time string to parse. Coerced to string via `String()`.
 * @returns {number} Milliseconds since midnight, or 0 if the format is unrecognised.
 *
 * @issues
 * - **No validation of numeric ranges**: Accepts "99:99:99" without error, producing
 *   a large but meaningless millisecond value. This is acceptable for comparison purposes
 *   (both sides would be parsed the same way) but could confuse debugging.
 * - **NaN propagation**: If parts contain non-numeric characters, `Number()` returns NaN,
 *   and arithmetic with NaN produces NaN. The `|| 0` fallback on each part prevents this
 *   for individual components, but malformed strings like "abc" with no colons return 0.
 */
export function parseTimeToMs(timeStr) {
  const parts = String(timeStr).split(':').map(Number);
  if (parts.length >= 2) {
    const hours = parts[0] || 0;
    const minutes = parts[1] || 0;
    const seconds = parts[2] || 0;
    return (hours * 3600 + minutes * 60 + seconds) * 1000;
  }
  return 0;
}

/**
 * @description Generates the HTML for the quick-search input bar, including a text input
 * with i18n placeholder and a clear button.
 *
 * @returns {string} HTML string containing the search wrapper, input, and clear button.
 *   All interactive elements have `data-testid` attributes for testing.
 *
 * @issues None — simple HTML template. Uses `_deps.t` with a fallback identity function.
 */
export function buildSearchInputHtml() {
  const t = _deps.t || function(k) { return k; };
  return `<div class="quick-search-wrapper">
    <input type="text" class="quick-search-input" placeholder="${t('relation.common.search')}" data-i18n-placeholder="relation.common.search" data-testid="input-quick-search">
    <button class="quick-search-clear" title="Clear search" data-testid="button-clear-search">✕</button>
  </div>`;
}

/**
 * @description Sets the quick-search text in state after trimming whitespace.
 * Does not trigger filtering — the caller is responsible for re-running the filter
 * pipeline after calling this.
 *
 * @param {Object} st - Relation state object.
 * @param {string} searchText - Raw search input text.
 *
 * @issues None — straightforward state setter.
 */
export function applyQuickSearch(st, searchText) {
  const nextText = String(searchText || '').trim();
  const previousText = getQuickSearchText(st);
  const changed = previousText.toLocaleLowerCase() !== nextText.toLocaleLowerCase();
  setQuickSearchText(st, nextText);
  if (changed) {
    setCurrentPage(st, 1);
    setCardsCurrentPage(st, 1);
  }
  return changed;
}

/**
 * @description Filters an array of row indices by matching cell values against the
 * quick-search text. Searches across all visible columns (respecting `show_id` setting),
 * performing case-insensitive substring matching.
 *
 * For `select` and `radio` column types, the search matches against the display label
 * (resolved from `st.options`) rather than the raw stored value.
 *
 * @param {Object} st - Relation state object.
 * @param {number[]} indices - Pre-filtered row indices to search within.
 * @returns {number[]} Subset of `indices` where at least one visible column's value
 *   contains the search text.
 *
 * @issues
 * - **Option resolution scope**: Only resolves display labels for `select` and `radio`
 *   types. Other option-backed types (e.g., `checkbox` with labels, `association`
 *   display values) are searched by raw value, which may not match user expectations.
 * - **Performance**: For large datasets, this performs O(rows × columns) string operations
 *   on every keystroke. No debouncing or indexing is applied at this level (debouncing
 *   should be handled by the caller).
 * - **Null safety**: Correctly skips null/undefined values with an early return, avoiding
 *   `String(null)` which would match the literal text "null".
 */
export function filterByQuickSearch(st, indices) {
  const text = getQuickSearchText(st).toLowerCase();
  
  if (!text) {
    return indices;
  }
  
  const items = st.relation.items;
  const cvIndices = _deps.getVisibleColumnIndices(st);
  const visibleColIndices = cvIndices.filter(idx => {
    const type = st.columnTypes[idx];
    if (type === 'id' && !st.rel_options.show_id) return false;
    return true;
  });
  
  const matchingIndices = indices.filter(rowIdx => {
    const virtual = st._advancedSearchVirtualRows && st._advancedSearchVirtualRows.get(rowIdx);
    const row = virtual ? virtual.row : items[rowIdx];
    if (!row) return false;
    return visibleColIndices.some(colIdx => {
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

/** Preview the intersection without replacing the live filter, clearing its
 * caches, sorting the grid or changing the saved advanced-search count. */
export function previewFilterCount(st, col, indices) {
  const ui = st.rel_options.uiState;
  if (!ui.quickSearchText && !ui.advancedSearchApplied && !st.rel_options.show_hierarchy &&
      !Object.keys(ui.groupBySelectedValues || {}).length && !Object.keys(ui.filters).some(k => Number(k) !== col)) return indices.size;
  const uiState = {
    ...ui,
    advancedSearchApplied: ui.advancedSearchApplied && { ...ui.advancedSearchApplied },
    filters: { ...ui.filters, [col]: { type:'indices', indices } }
  };
  const preview = {
    ...st, rel_options:{ ...st.rel_options, uiState },
    _derivedCache: new Map(), _ssParserCache:null
  };
  applyFilters(preview);
  return filterByQuickSearch(preview,uiState.filteredIndices).length;
}
