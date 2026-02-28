import { getFilters, getGroupBySelectedValues, setFilteredIndices, getQuickSearchText, setQuickSearchText, getCurrentHierarchyValue, getShowAllDescendants } from './state.js';
import { getAllDescendantValues, getHierarchyParentId } from './hierarchy.js';

let _deps = {};

export function setFilteringDeps(deps) {
  _deps = deps;
}

export function applyFilters(st) {
  const defaultSt = st || _deps.state;
  const items = defaultSt.relation.items;
  const filteredIndices = [];
  
  const hierarchyEnabled = defaultSt.rel_options.show_hierarchy && _deps.shouldShowHierarchy(defaultSt);
  const currentHierarchyVal = hierarchyEnabled ? getCurrentHierarchyValue(defaultSt) : null;
  defaultSt._descendantCache = null;
  
  for (let i = 0; i < items.length; i++) {
    let passes = true;
    
    if (hierarchyEnabled) {
      const showAll = getShowAllDescendants(defaultSt);
      if (showAll) {
        if (!defaultSt._descendantCache) {
          defaultSt._descendantCache = getAllDescendantValues(defaultSt, currentHierarchyVal);
        }
        const itemParentVal = getHierarchyParentId(defaultSt, items[i]);
        if (!defaultSt._descendantCache.has(itemParentVal)) {
          passes = false;
        }
      } else {
        const itemParentVal = getHierarchyParentId(defaultSt, items[i]);
        const targetVal = currentHierarchyVal === null || currentHierarchyVal === undefined ? '' : String(currentHierarchyVal);
        if (itemParentVal !== targetVal) {
          passes = false;
        }
      }
    }
    
    if (!passes) continue;
    
    for (const [colIdxStr, filter] of Object.entries(getFilters(defaultSt))) {
      const colIdx = parseInt(colIdxStr);
      const value = items[i][colIdx];
      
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
        if (!matchesCriteria(value, filter.criteria, colIdx, defaultSt)) {
          passes = false;
          break;
        }
      }
    }
    
    if (passes) {
      for (const [colIdxStr, selectedValue] of Object.entries(getGroupBySelectedValues(defaultSt))) {
        const colIdx = parseInt(colIdxStr);
        const value = items[i][colIdx];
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

export function getUniqueValuesForColumn(colIdx, st) {
  const defaultSt = st || _deps.state;
  const values = new Set();
  defaultSt.relation.items.forEach(row => {
    values.add(row[colIdx]);
  });
  return Array.from(values).sort((a, b) => {
    if (a === null) return 1;
    if (b === null) return -1;
    return String(a).localeCompare(String(b));
  });
}

export function matchesCriteria(value, criteria, colIdx, st) {
  const defaultSt = st || _deps.state;
  const type = defaultSt.columnTypes[colIdx];
  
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

export function buildSearchInputHtml() {
  const t = _deps.t || function(k) { return k; };
  return `<div class="quick-search-wrapper">
    <input type="text" class="quick-search-input" placeholder="${t('relation.common.search')}" data-i18n-placeholder="relation.common.search" data-testid="input-quick-search">
    <button class="quick-search-clear" title="Clear search" data-testid="button-clear-search">✕</button>
  </div>`;
}

export function applyQuickSearch(st, searchText) {
  setQuickSearchText(st, (searchText || '').trim());
}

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
    const row = items[rowIdx];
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
