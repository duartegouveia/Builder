import { DEFAULT_ATT, DEFAULT_REL_OPTIONS } from '../core/constants.js';

let _deps = {};

export function setSchemaDeps(deps) {
  _deps = deps;
}

function isAttObject(colValue) {
  return colValue && typeof colValue === 'object' && Array.isArray(colValue.attribute_kind);
}

function getUiState(st) { return _deps.getUiState ? _deps.getUiState(st) : {}; }
function serializeFilters(filters) { return _deps.serializeFilters ? _deps.serializeFilters(filters) : filters; }

export function filterRelOptionsDefaults(relOptions) {
  if (!relOptions || typeof relOptions !== 'object') return undefined;
  const filtered = {};
  for (const [key, value] of Object.entries(relOptions)) {
    if (key === 'uiState') continue;
    if (JSON.stringify(value) !== JSON.stringify(DEFAULT_REL_OPTIONS[key])) {
      filtered[key] = value;
    }
  }
  return Object.keys(filtered).length > 0 ? filtered : undefined;
}

export function expandRelOptionsWithDefaults(relOptions) {
  if (!relOptions || typeof relOptions !== 'object') return { ...DEFAULT_REL_OPTIONS };
  const expanded = {};
  for (const key of Object.keys(DEFAULT_REL_OPTIONS)) {
    if (key === 'uiState') continue;
    expanded[key] = relOptions[key] !== undefined ? relOptions[key] : JSON.parse(JSON.stringify(DEFAULT_REL_OPTIONS[key]));
  }
  for (const [key, value] of Object.entries(relOptions)) {
    if (key === 'uiState') continue;
    if (!(key in expanded)) expanded[key] = value;
  }
  return Object.keys(expanded).length > 0 ? expanded : undefined;
}

export function cleanRelationOutputFull(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (obj.rel_options) {
    const expanded = expandRelOptionsWithDefaults(obj.rel_options);
    if (expanded) {
      obj.rel_options = expanded;
    } else {
      delete obj.rel_options;
    }
  }
  if (Array.isArray(obj.items)) {
    for (const row of obj.items) {
      if (!Array.isArray(row)) continue;
      for (let c = 0; c < row.length; c++) {
        if (row[c] && typeof row[c] === 'object' && row[c].pot === 'relation') {
          cleanRelationOutputFull(row[c]);
        }
      }
    }
  }
  return obj;
}

export function cleanRelationOutput(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (obj.rel_options) {
    const filtered = filterRelOptionsDefaults(obj.rel_options);
    if (filtered) {
      obj.rel_options = filtered;
    } else {
      delete obj.rel_options;
    }
  }
  if (Array.isArray(obj.items)) {
    for (const row of obj.items) {
      if (!Array.isArray(row)) continue;
      for (let c = 0; c < row.length; c++) {
        if (row[c] && typeof row[c] === 'object' && row[c].pot === 'relation') {
          cleanRelationOutput(row[c]);
        }
      }
    }
  }
  return obj;
}

export function filterAttDefaults(att) {
  if (!att || typeof att !== 'object' || !Array.isArray(att.attribute_kind)) return att;
  const filtered = {};
  for (const [key, value] of Object.entries(att)) {
    if (key === '_active_kind') continue;
    const defaultVal = DEFAULT_ATT[key];
    if (defaultVal === undefined || JSON.stringify(value) !== JSON.stringify(defaultVal)) {
      filtered[key] = value;
    }
  }
  if (!filtered.attribute_kind) filtered.attribute_kind = att.attribute_kind;
  return filtered;
}

export function expandAttToFull(att) {
  if (!att || typeof att !== 'object' || !Array.isArray(att.attribute_kind)) return att;
  const full = {};
  const keyOrder = Object.keys(DEFAULT_ATT);
  for (const key of keyOrder) {
    full[key] = att[key] !== undefined ? att[key] : JSON.parse(JSON.stringify(DEFAULT_ATT[key]));
  }
  for (const key of Object.keys(att)) {
    if (key === '_active_kind') continue;
    if (!(key in full)) full[key] = att[key];
  }
  return full;
}

export function cleanColumnsCompact(columns) {
  if (!columns || typeof columns !== 'object') return columns;
  const result = {};
  for (const [name, colDef] of Object.entries(columns)) {
    if (isAttObject(colDef)) {
      result[name] = filterAttDefaults(colDef);
    } else {
      result[name] = colDef;
    }
  }
  return result;
}

export function cleanColumnsFull(columns) {
  if (!columns || typeof columns !== 'object') return columns;
  const result = {};
  for (const [name, colDef] of Object.entries(columns)) {
    if (isAttObject(colDef)) {
      result[name] = expandAttToFull(colDef);
    } else {
      result[name] = colDef;
    }
  }
  return result;
}

export function resolveRelOptionsNamedReferences(st) {
  const colNames = st.columnNames;
  if (!colNames || !st.rel_options) return;
  const nameToIdx = {};
  colNames.forEach((name, idx) => { nameToIdx[name] = idx; });

  const resolve = (criteria) => {
    if (!Array.isArray(criteria)) return criteria;
    return criteria.map(c => {
      if (typeof c.column === 'string' && c.column in nameToIdx) {
        return { ...c, column: nameToIdx[c.column] };
      }
      return c;
    });
  };

  const resolveKeyedObj = (obj) => {
    if (!obj || typeof obj !== 'object') return obj;
    const result = {};
    for (const [key, value] of Object.entries(obj)) {
      if (key in nameToIdx) {
        result[nameToIdx[key]] = value;
      } else {
        result[key] = value;
      }
    }
    return result;
  };

  const resolveArray = (arr) => {
    if (!Array.isArray(arr)) return arr;
    return arr.map(c => (typeof c === 'string' && c in nameToIdx) ? nameToIdx[c] : c);
  };

  if (st.rel_options.sortCriteria && st.rel_options.sortCriteria.length > 0) {
    st.rel_options.sortCriteria = resolve(st.rel_options.sortCriteria);
  }
  if (st.rel_options.filters && Object.keys(st.rel_options.filters).length > 0) {
    st.rel_options.filters = resolveKeyedObj(st.rel_options.filters);
  }
  if (st.rel_options.formatting && Object.keys(st.rel_options.formatting).length > 0) {
    st.rel_options.formatting = resolveKeyedObj(st.rel_options.formatting);
  }
  if (st.rel_options.groupByColumns && st.rel_options.groupByColumns.length > 0) {
    st.rel_options.groupByColumns = resolveArray(st.rel_options.groupByColumns);
  }

  const ui = getUiState(st);
  if (ui.sortCriteria && ui.sortCriteria.length > 0) {
    ui.sortCriteria = resolve(ui.sortCriteria);
  }
  if (ui.filters && Object.keys(ui.filters).length > 0) {
    ui.filters = resolveKeyedObj(ui.filters);
  }
  if (ui.formatting && Object.keys(ui.formatting).length > 0) {
    ui.formatting = resolveKeyedObj(ui.formatting);
  }
  if (ui.groupByColumns && ui.groupByColumns.length > 0) {
    ui.groupByColumns = resolveArray(ui.groupByColumns);
  }
}

export function unresolveRelOptionsNamedReferences(relOptions, colNames) {
  if (!relOptions || !colNames) return;
  const idxToName = {};
  colNames.forEach((name, idx) => { idxToName[idx] = name; });

  if (relOptions.sortCriteria && Array.isArray(relOptions.sortCriteria)) {
    relOptions.sortCriteria = relOptions.sortCriteria.map(c => {
      if (typeof c.column === 'number' && c.column in idxToName) {
        return { ...c, column: idxToName[c.column] };
      }
      return c;
    });
  }

  const unresolveKeyedObj = (obj) => {
    if (!obj || typeof obj !== 'object') return obj;
    const result = {};
    for (const [key, value] of Object.entries(obj)) {
      const idx = parseInt(key);
      if (!isNaN(idx) && idx in idxToName) {
        result[idxToName[idx]] = value;
      } else {
        result[key] = value;
      }
    }
    return result;
  };

  if (relOptions.filters && Object.keys(relOptions.filters).length > 0) {
    relOptions.filters = unresolveKeyedObj(relOptions.filters);
  }
  if (relOptions.formatting && Object.keys(relOptions.formatting).length > 0) {
    relOptions.formatting = unresolveKeyedObj(relOptions.formatting);
  }
  if (relOptions.groupByColumns && Array.isArray(relOptions.groupByColumns)) {
    relOptions.groupByColumns = relOptions.groupByColumns.map(c =>
      (typeof c === 'number' && c in idxToName) ? idxToName[c] : c
    );
  }
}

export function prepareRelationForOutput(relation) {
  const relOpts = relation.rel_options;
  if (relOpts) {
    if (relOpts.filters && typeof relOpts.filters === 'object') {
      relOpts.filters = serializeFilters(relOpts.filters);
    }
    if (relOpts.uiState && relOpts.uiState.filters && typeof relOpts.uiState.filters === 'object') {
      relOpts.uiState.filters = serializeFilters(relOpts.uiState.filters);
    }
  }
}

export function outputRelationState(st) {
  prepareRelationForOutput(st.relation);
  const output = JSON.parse(JSON.stringify(st.relation));
  cleanRelationOutput(output);
  if (output.rel_options) unresolveRelOptionsNamedReferences(output.rel_options, st.columnNames);
  if (output.columns) output.columns = cleanColumnsCompact(output.columns);
  const jsonString = JSON.stringify(output, null, 2);
  outputToConsoleAndElements(jsonString);
}

export function outputRelationStateFull(st) {
  prepareRelationForOutput(st.relation);
  const output = JSON.parse(JSON.stringify(st.relation));
  cleanRelationOutputFull(output);
  if (output.rel_options) unresolveRelOptionsNamedReferences(output.rel_options, st.columnNames);
  if (output.columns) output.columns = cleanColumnsFull(output.columns);
  const jsonString = JSON.stringify(output, null, 2);
  outputToConsoleAndElements(jsonString);
}

export function outputToConsoleAndElements(value) {
  const jsonString = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  console.log(jsonString);
  document.querySelectorAll('textarea.output_textarea_json').forEach(textarea => {
    textarea.value = jsonString;
  });
  document.querySelectorAll('div.output_div_json').forEach(div => {
    div.textContent = jsonString;
  });
}
