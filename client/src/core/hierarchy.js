import { getCurrentHierarchyValue, setCurrentHierarchyValue, setCurrentPage, getCurrentView } from './state.js';
import { logOperation } from './utils.js';
import { getAssociationForeignKey } from './associations.js';

/**
 * Inline vector icon of a tall quadrangular pyramid for the hierarchy breadcrumb indicator.
 * Uses `currentColor` so it adapts to the active theme and `aria-hidden="true"` because
 * the adjacent translated label already conveys meaning to assistive technologies.
 */
export const HIERARCHY_PYRAMID_ICON_SVG =
  '<svg class="hierarchy-indicator-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
    '<path d="M12 2 L12 22 L19 17.5 Z" fill="currentColor" fill-opacity="0.16" stroke="none"/>' +
    '<path d="M12 2 L5 17.5 L12 22 L19 17.5 Z"/>' +
    '<path d="M12 2 L12 22"/>' +
  '</svg>';

let _deps = {};

/**
 * Registers external dependency functions used by hierarchy operations.
 * Uses the dependency-injection pattern to avoid circular imports.
 * Expected deps: renderTable, renderCardsView, insertColumnAfterInVisible, closeAllMenus, showToast.
 * @param {Object} deps - Map of dependency functions.
 */
export function setHierarchyDeps(deps) {
  _deps = deps;
}

function renderCurrentView(st) {
  const view = getCurrentView(st);
  if (view === 'cards' && _deps.renderCardsView) {
    _deps.renderCardsView(st);
  } else {
    _deps.renderTable(st);
  }
}

/**
 * Returns the translation for key `k` using the global `window.t` function,
 * falling back to identity if `window.t` is not available.
 * @param {string} k - Translation key.
 * @returns {string} Translated string.
 */
function t(k) { return (window.t || function(x) { return x; })(k); }

/**
 * Extracts the parent ID value from a row item based on the hierarchy column.
 *
 * Handles two formats:
 *  - Primitive value (string/number): coerced to string.
 *  - Association object `{ items: [[...]] }`: reads the foreign key via the shared accessor.
 *
 * Returns empty string when no parent is found (root-level item).
 *
 * @param {Object} st - Relation state containing `rel_options.hierarchy_column` and `columnNames`.
 * @param {Array} item - Row data array.
 * @returns {string} Parent ID as string, or '' if none.
 *
 * Note: the association foreign key is read through the shared `getAssociationForeignKey`
 * accessor, so it stays correct regardless of the association tuple's column layout.
 */
export function getHierarchyParentId(st, item) {
  const hierarchyColumn = st.rel_options.hierarchy_column;
  const hierarchyColIdx = st.columnNames.indexOf(hierarchyColumn);
  if (hierarchyColIdx < 0) return '';
  const val = item[hierarchyColIdx];
  if (val === null || val === undefined) return '';
  if (typeof val === 'object' && val !== null && val.items && Array.isArray(val.items)) {
    if (val.items.length === 0) return '';
    const fk = getAssociationForeignKey(val.items[0], val);
    return fk !== null && fk !== undefined ? String(fk) : '';
  }
  return String(val);
}

/**
 * Navigates one level up in the hierarchy by finding the current node's parent
 * and setting it as the new hierarchy value.
 *
 * Does nothing if already at root. Locates the current item by ID, reads its
 * grandparent via `getHierarchyParentId`, then re-renders the table at page 1.
 *
 * @param {Object} st - Relation state.
 *
 * Note: Performs a linear scan of all items to find the current node.
 * Could be slow on very large datasets — consider an ID-to-item index map.
 */
export function navigateHierarchyUp(st) {
  const currentVal = getCurrentHierarchyValue(st);
  const hierarchyRootVal = st.rel_options.hierarchy_root_value ?? '';
  
  if (currentVal === '' || currentVal === hierarchyRootVal) return;
  
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  if (idColIdx < 0) return;
  
  let parentItem = null;
  for (const item of st.relation.items) {
    const itemId = item[idColIdx];
    if (itemId !== null && String(itemId) === String(currentVal)) {
      parentItem = item;
      break;
    }
  }
  
  if (parentItem) {
    const grandparentVal = getHierarchyParentId(st, parentItem);
    setCurrentHierarchyValue(st, grandparentVal);
    setCurrentPage(st, 1);
    renderCurrentView(st);
  }
}

/**
 * Navigates one level down in the hierarchy by setting the clicked row's ID
 * as the new hierarchy parent filter, then re-renders at page 1.
 *
 * When the target row is a leaf (zero direct children), keeps the current
 * hierarchy level unchanged and shows a translated warning toast.
 *
 * @param {number} rowIdx - Index into `st.relation.items`.
 * @param {Object} st - Relation state.
 */
export function navigateHierarchyDown(rowIdx, st) {
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  if (idColIdx < 0) return;
  
  const item = st.relation.items[rowIdx];
  if (!item) return;
  
  const itemId = item[idColIdx];
  if (itemId === null || itemId === undefined) return;
  
  if (countDirectChildren(st, itemId) === 0) {
    if (_deps.showToast) {
      _deps.showToast(t('relation.hierarchy.no_children'), 'warning');
    }
    return;
  }
  
  setCurrentHierarchyValue(st, String(itemId));
  setCurrentPage(st, 1);
  renderCurrentView(st);
}

/**
 * Counts the number of direct children of a given parent value.
 * Performs a full scan of all items, comparing each item's parent ID.
 *
 * @param {Object} st - Relation state.
 * @param {*} parentValue - The parent ID to match (coerced to string; null/undefined → '').
 * @returns {number} Count of direct children.
 *
 * Note: O(n) per call. Multiple calls for different parents would benefit from
 * a pre-built parent→children map.
 */
export function countDirectChildren(st, parentValue) {
  const targetVal = parentValue === null || parentValue === undefined ? '' : String(parentValue);
  let count = 0;
  for (const item of st.relation.items) {
    const itemParentVal = getHierarchyParentId(st, item);
    if (itemParentVal === targetVal) count++;
  }
  return count;
}

/**
 * Builds a Map<parentId, childCount> in a single pass over `st.relation.items`.
 * Use this when you need to test "is leaf?" for many rows (e.g. one per render),
 * to avoid the O(n²) cost of calling `countDirectChildren` per row.
 *
 * @param {Object} st - Relation state.
 * @returns {Map<string, number>} Map keyed by parent ID (as string); '' is the root bucket.
 */
export function buildChildrenCountMap(st) {
  const map = new Map();
  for (const item of st.relation.items) {
    const parentVal = getHierarchyParentId(st, item);
    map.set(parentVal, (map.get(parentVal) || 0) + 1);
  }
  return map;
}

/**
 * Returns true when the given row is a hierarchy leaf (no direct children).
 * Looks up the row's own ID in the supplied count map.
 *
 * @param {Object} st - Relation state.
 * @param {Array} item - Row data array.
 * @param {Map<string, number>} countMap - Map produced by `buildChildrenCountMap`.
 * @returns {boolean} True when the row has zero direct children.
 */
export function isHierarchyLeaf(st, item, countMap) {
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  if (idColIdx < 0) return true;
  const itemId = item[idColIdx];
  if (itemId === null || itemId === undefined) return true;
  return (countMap.get(String(itemId)) || 0) === 0;
}

/**
 * Counts all descendants (children, grandchildren, etc.) of a given parent value
 * using BFS traversal with cycle detection via a visited set.
 *
 * @param {Object} st - Relation state.
 * @param {*} parentValue - The root parent value (coerced to string; null/undefined → '').
 * @returns {number} Total count of all descendants.
 *
 * Note: O(n * d) where n = total items and d = depth of the subtree,
 * because each BFS level rescans all items. A pre-built parent→children map
 * would reduce this to O(n).
 */
export function countAllDescendants(st, parentValue) {
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  if (idColIdx < 0) return 0;
  let total = 0;
  const queue = [parentValue === null || parentValue === undefined ? '' : String(parentValue)];
  const visited = new Set();
  while (queue.length > 0) {
    const current = queue.shift();
    if (visited.has(current)) continue;
    visited.add(current);
    for (const item of st.relation.items) {
      const itemParentVal = getHierarchyParentId(st, item);
      if (itemParentVal === current) {
        total++;
        const itemId = item[idColIdx] !== null && item[idColIdx] !== undefined ? String(item[idColIdx]) : '';
        if (itemId && !visited.has(itemId)) {
          queue.push(itemId);
        }
      }
    }
  }
  return total;
}

/**
 * Returns a Set of all descendant ID values (including the root itself) using BFS.
 * Includes cycle detection via a visited set.
 *
 * @param {Object} st - Relation state.
 * @param {*} parentValue - The root parent value (coerced to string; null/undefined → '').
 * @returns {Set<string>} Set of descendant IDs (strings), including the root value.
 *
 * Note: The root value itself is included in the returned set, which differs from
 * `countAllDescendants` (which only counts children, not the root).
 * Same O(n * d) performance concern as `countAllDescendants`.
 */
export function getAllDescendantValues(st, parentValue) {
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  if (idColIdx < 0) return new Set();
  const descendants = new Set();
  const rootVal = parentValue === null || parentValue === undefined ? '' : String(parentValue);
  descendants.add(rootVal);
  const queue = [rootVal];
  const visited = new Set();
  while (queue.length > 0) {
    const current = queue.shift();
    if (visited.has(current)) continue;
    visited.add(current);
    for (const item of st.relation.items) {
      const itemParentVal = getHierarchyParentId(st, item);
      if (itemParentVal === current) {
        const itemId = item[idColIdx] !== null && item[idColIdx] !== undefined ? String(item[idColIdx]) : '';
        if (itemId) {
          descendants.add(itemId);
          if (!visited.has(itemId)) {
            queue.push(itemId);
          }
        }
      }
    }
  }
  return descendants;
}

/**
 * Determines whether assigning `candidateParentValue` as the parent of the row
 * identified by `itemId` would introduce a cycle in the hierarchy.
 *
 * A cycle occurs when the candidate parent is the row itself, or is any of the
 * row's existing descendants (which would make the row its own ancestor).
 * Assigning the root/empty value never creates a cycle. All values are coerced
 * to strings to match the comparison semantics used elsewhere in this module.
 *
 * @param {Object} st - Relation state.
 * @param {*} itemId - ID of the row whose parent is being set.
 * @param {*} candidateParentValue - Proposed new parent value.
 * @returns {boolean} True if the assignment would create a circular reference.
 */
export function wouldCreateHierarchyCycle(st, itemId, candidateParentValue) {
  const candidate = candidateParentValue === null || candidateParentValue === undefined ? '' : String(candidateParentValue);
  const self = itemId === null || itemId === undefined ? '' : String(itemId);
  const rootVal = st.rel_options && st.rel_options.hierarchy_root_value !== null && st.rel_options.hierarchy_root_value !== undefined
    ? String(st.rel_options.hierarchy_root_value)
    : '';
  if (candidate === '' || candidate === rootVal) return false;
  if (self === '') return false;
  if (candidate === self) return true;
  return getAllDescendantValues(st, self).has(candidate);
}

/**
 * Builds the breadcrumb path from root to the current hierarchy position.
 * Traces upward from the current value through parent references, building
 * an ordered array of `{ value, label }` objects.
 *
 * Uses `hierarchy_show_column` for labels if configured, otherwise falls back
 * to the first string/textarea column that isn't the ID column.
 *
 * Includes cycle detection via a `seen` set to prevent infinite loops in
 * corrupted data.
 *
 * @param {Object} st - Relation state.
 * @returns {Array<{value: string, label: string}>} Breadcrumb path from root to current.
 *
 * Note: The root entry always uses the translated label 'relation.hierarchy.root'.
 * If already at root, returns a single-element array.
 */
export function buildHierarchyPath(st) {
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  const hierarchyRootVal = st.rel_options.hierarchy_root_value ?? '';
  const currentVal = getCurrentHierarchyValue(st);
  if (idColIdx < 0) return [];
  const showCol = st.rel_options.hierarchy_show_column;
  const showColIdx = showCol ? st.columnNames.indexOf(showCol) : -1;
  const labelColIdx = showColIdx >= 0 ? showColIdx : st.columnTypes.findIndex((tp, i) => i !== idColIdx && (tp === 'string' || tp === 'textarea'));
  const path = [];
  path.push({ value: hierarchyRootVal, label: t('relation.hierarchy.root') });
  if (currentVal === hierarchyRootVal || currentVal === '') {
    return path;
  }
  const chain = [];
  let traceVal = currentVal;
  const seen = new Set();
  while (traceVal !== '' && traceVal !== hierarchyRootVal && !seen.has(traceVal)) {
    seen.add(traceVal);
    let found = false;
    for (const item of st.relation.items) {
      const itemId = item[idColIdx] !== null && item[idColIdx] !== undefined ? String(item[idColIdx]) : '';
      if (itemId === traceVal) {
        const label = labelColIdx >= 0 && item[labelColIdx] ? String(item[labelColIdx]) : itemId;
        chain.unshift({ value: traceVal, label: label });
        traceVal = getHierarchyParentId(st, item);
        found = true;
        break;
      }
    }
    if (!found) break;
  }
  return [...path, ...chain];
}

/**
 * Returns the list of ascendant (ancestor) IDs for a given item, ordered from
 * the topmost ancestor down to the immediate parent.
 *
 * Traces upward through parent references with cycle detection.
 * Stops at root (empty string or `hierarchy_root_value`).
 *
 * @param {Object} st - Relation state.
 * @param {*} itemId - The ID of the item whose ascendants to find.
 * @returns {Array<string>} Ordered array of ancestor IDs (topmost first).
 *
 * Note: Uses nested loops — outer loop finds the starting item, inner loop
 * traces parents. For deep hierarchies with many items, this is O(depth * n).
 */
export function getHierarchyAscendants(st, itemId) {
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  const hierarchyRootVal = st.rel_options.hierarchy_root_value ?? '';
  if (idColIdx < 0) return [];
  const ascendants = [];
  let currentId = String(itemId);
  const seen = new Set();
  for (const item of st.relation.items) {
    if (String(item[idColIdx]) === currentId) {
      let parentVal = getHierarchyParentId(st, item);
      while (parentVal !== '' && parentVal !== hierarchyRootVal && !seen.has(parentVal)) {
        seen.add(parentVal);
        ascendants.unshift(parentVal);
        let found = false;
        for (const pItem of st.relation.items) {
          if (String(pItem[idColIdx]) === parentVal) {
            parentVal = getHierarchyParentId(st, pItem);
            found = true;
            break;
          }
        }
        if (!found) break;
      }
      break;
    }
  }
  return ascendants;
}

/**
 * Returns all descendant IDs of a given parent value as a flat array,
 * using BFS traversal with cycle detection.
 *
 * Unlike `getAllDescendantValues`, this returns an Array (not Set) and does
 * NOT include the root value itself.
 *
 * @param {Object} st - Relation state.
 * @param {*} parentValue - The root parent value (coerced to string; null/undefined → '').
 * @returns {Array<string>} Flat array of all descendant IDs.
 *
 * Note: Same O(n * d) performance pattern as `countAllDescendants`.
 */
export function getHierarchyDescendantIds(st, parentValue) {
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  if (idColIdx < 0) return [];
  const descendants = [];
  const queue = [parentValue === null || parentValue === undefined ? '' : String(parentValue)];
  const visited = new Set();
  while (queue.length > 0) {
    const current = queue.shift();
    if (visited.has(current)) continue;
    visited.add(current);
    for (const item of st.relation.items) {
      const itemParentVal = getHierarchyParentId(st, item);
      if (itemParentVal === current) {
        const itemId = item[idColIdx] !== null && item[idColIdx] !== undefined ? String(item[idColIdx]) : '';
        if (itemId) {
          descendants.push(itemId);
          if (!visited.has(itemId)) queue.push(itemId);
        }
      }
    }
  }
  return descendants;
}

/**
 * Computes and populates the `hierarchy_childs_column` for every item.
 * Builds a parent→children map in a single pass, then writes comma-separated
 * child IDs into the designated column for each row.
 *
 * This is a derived/computed column — values are overwritten on each call.
 *
 * @param {Object} st - Relation state with `rel_options.hierarchy_childs_column`.
 *
 * Note: This is the most efficient hierarchy function — it builds the map in O(n)
 * then writes in O(n), for O(n) total. Other functions could benefit from
 * reusing this parent→children map pattern.
 */
export function computeHierarchyChildsColumn(st) {
  const childsColName = st.rel_options.hierarchy_childs_column;
  if (!childsColName) return;
  const childsColIdx = st.columnNames.indexOf(childsColName);
  if (childsColIdx < 0) return;
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  if (idColIdx < 0) return;

  const childrenMap = {};
  for (const item of st.relation.items) {
    const parentVal = getHierarchyParentId(st, item);
    if (parentVal !== '') {
      if (!childrenMap[parentVal]) childrenMap[parentVal] = [];
      const childId = item[idColIdx];
      if (childId != null) childrenMap[parentVal].push(String(childId));
    }
  }

  for (const item of st.relation.items) {
    const itemId = item[idColIdx];
    const key = itemId != null ? String(itemId) : '';
    const children = childrenMap[key] || [];
    item[childsColIdx] = children.length > 0 ? children.join(',') : '';
  }
}

/**
 * Returns a human-readable path string for an item, e.g. "Root > Parent > Child".
 * Combines `getHierarchyAscendants` with label resolution to produce a
 * breadcrumb-style string joined by ' > '.
 *
 * Uses the first string/textarea column (excluding ID) for labels.
 *
 * @param {Object} st - Relation state.
 * @param {*} itemId - The ID of the target item.
 * @returns {string} Path string like "Grandparent > Parent > Item".
 */
export function getHierarchyPathString(st, itemId) {
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  const labelColIdx = st.columnTypes.findIndex((tp, i) => i !== idColIdx && (tp === 'string' || tp === 'textarea'));
  const ascendants = getHierarchyAscendants(st, itemId);
  const getLabel = (id) => {
    for (const item of st.relation.items) {
      if (String(item[idColIdx]) === String(id)) {
        return labelColIdx >= 0 && item[labelColIdx] ? String(item[labelColIdx]) : String(id);
      }
    }
    return String(id);
  };
  const parts = ascendants.map(id => getLabel(id));
  parts.push(getLabel(itemId));
  return parts.join(' > ');
}

/**
 * Derives a new column containing comma-separated ascendant IDs for each row.
 * Creates the column if it doesn't exist (named `{sourceColumn}_ascendants`),
 * then populates it for every item using `getHierarchyAscendants`.
 *
 * After computation, inserts the column visually after the source column,
 * logs the operation, and re-renders the table.
 *
 * @param {Object} st - Relation state.
 * @param {number} colIdx - Index of the source column (used for naming).
 *
 * Note: Mutates `st.relation.columns`, `st.columnNames`, `st.columnTypes`,
 * and every row in `st.relation.items`. Not undoable without external undo support.
 */
export function deriveHierarchyAscendants(st, colIdx) {
  const colName = st.columnNames[colIdx] + '_ascendants';
  let newColIdx = st.columnNames.indexOf(colName);
  const isNew = newColIdx === -1;
  if (isNew) {
    st.relation.columns[colName] = 'string';
    st.columnNames.push(colName);
    st.columnTypes.push('string');
    st.relation.items.forEach(row => row.push(null));
    newColIdx = st.columnNames.length - 1;
  }
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  st.relation.items.forEach(row => {
    const itemId = row[idColIdx];
    if (itemId === null || itemId === undefined) { row[newColIdx] = null; return; }
    const asc = getHierarchyAscendants(st, String(itemId));
    row[newColIdx] = asc.length > 0 ? asc.join(',') : '';
  });
  if (isNew) _deps.insertColumnAfterInVisible(st, st.columnNames[colIdx], colName);
  logOperation(st, { op: 'derive', type: 'hierarchy_ascendants', source_column: st.columnNames[colIdx], column_created: colName });
  _deps.closeAllMenus();
  _deps.renderTable(st);
}

/**
 * Derives a new column containing comma-separated descendant IDs for each row.
 * Creates the column if it doesn't exist (named `{sourceColumn}_descendants`),
 * then populates it for every item using `getHierarchyDescendantIds`.
 *
 * After computation, inserts the column visually after the source column,
 * logs the operation, and re-renders the table.
 *
 * @param {Object} st - Relation state.
 * @param {number} colIdx - Index of the source column (used for naming).
 *
 * Note: For n items with average subtree size s, this is O(n² * s) due to
 * calling `getHierarchyDescendantIds` (which itself is O(n * depth)) per row.
 */
export function deriveHierarchyDescendants(st, colIdx) {
  const colName = st.columnNames[colIdx] + '_descendants';
  let newColIdx = st.columnNames.indexOf(colName);
  const isNew = newColIdx === -1;
  if (isNew) {
    st.relation.columns[colName] = 'string';
    st.columnNames.push(colName);
    st.columnTypes.push('string');
    st.relation.items.forEach(row => row.push(null));
    newColIdx = st.columnNames.length - 1;
  }
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  st.relation.items.forEach(row => {
    const itemId = row[idColIdx];
    if (itemId === null || itemId === undefined) { row[newColIdx] = null; return; }
    const desc = getHierarchyDescendantIds(st, String(itemId));
    row[newColIdx] = desc.length > 0 ? desc.join(',') : '';
  });
  if (isNew) _deps.insertColumnAfterInVisible(st, st.columnNames[colIdx], colName);
  logOperation(st, { op: 'derive', type: 'hierarchy_descendants', source_column: st.columnNames[colIdx], column_created: colName });
  _deps.closeAllMenus();
  _deps.renderTable(st);
}

/**
 * Derives a new column containing the human-readable hierarchy path for each row.
 * Creates the column if it doesn't exist (named `{sourceColumn}_path`),
 * then populates it using `getHierarchyPathString` which produces
 * "Ancestor > Parent > Item" formatted strings.
 *
 * After computation, inserts the column visually after the source column,
 * logs the operation, and re-renders the table.
 *
 * @param {Object} st - Relation state.
 * @param {number} colIdx - Index of the source column (used for naming).
 *
 * Note: Same performance characteristics as `deriveHierarchyAscendants` since
 * `getHierarchyPathString` internally calls `getHierarchyAscendants`.
 */
export function deriveHierarchyPath(st, colIdx) {
  const colName = st.columnNames[colIdx] + '_path';
  let newColIdx = st.columnNames.indexOf(colName);
  const isNew = newColIdx === -1;
  if (isNew) {
    st.relation.columns[colName] = 'string';
    st.columnNames.push(colName);
    st.columnTypes.push('string');
    st.relation.items.forEach(row => row.push(null));
    newColIdx = st.columnNames.length - 1;
  }
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  st.relation.items.forEach(row => {
    const itemId = row[idColIdx];
    if (itemId === null || itemId === undefined) { row[newColIdx] = null; return; }
    row[newColIdx] = getHierarchyPathString(st, String(itemId));
  });
  if (isNew) _deps.insertColumnAfterInVisible(st, st.columnNames[colIdx], colName);
  logOperation(st, { op: 'derive', type: 'hierarchy_path', source_column: st.columnNames[colIdx], column_created: colName });
  _deps.closeAllMenus();
  _deps.renderTable(st);
}
