import { getCurrentHierarchyValue, setCurrentHierarchyValue, setCurrentPage } from './state.js';
import { logOperation } from './utils.js';

let _deps = {};

export function setHierarchyDeps(deps) {
  _deps = deps;
}

function t(k) { return (window.t || function(x) { return x; })(k); }

export function getHierarchyParentId(st, item) {
  const hierarchyColumn = st.rel_options.hierarchy_column;
  const hierarchyColIdx = st.columnNames.indexOf(hierarchyColumn);
  if (hierarchyColIdx < 0) return '';
  const val = item[hierarchyColIdx];
  if (val === null || val === undefined) return '';
  if (typeof val === 'object' && val !== null && val.items && Array.isArray(val.items)) {
    if (val.items.length === 0) return '';
    const fk = val.items[0][2];
    return fk !== null && fk !== undefined ? String(fk) : '';
  }
  return String(val);
}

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
    _deps.renderTable(st);
  }
}

export function navigateHierarchyDown(rowIdx, st) {
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  if (idColIdx < 0) return;
  
  const item = st.relation.items[rowIdx];
  if (!item) return;
  
  const itemId = item[idColIdx];
  if (itemId === null || itemId === undefined) return;
  
  setCurrentHierarchyValue(st, String(itemId));
  setCurrentPage(st, 1);
  _deps.renderTable(st);
}

export function countDirectChildren(st, parentValue) {
  const targetVal = parentValue === null || parentValue === undefined ? '' : String(parentValue);
  let count = 0;
  for (const item of st.relation.items) {
    const itemParentVal = getHierarchyParentId(st, item);
    if (itemParentVal === targetVal) count++;
  }
  return count;
}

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
