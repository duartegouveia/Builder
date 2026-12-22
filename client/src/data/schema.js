import { DEFAULT_ATT, DEFAULT_REL_OPTIONS, canonicalizeRecommendedAttribute } from '../core/constants.js';
import { normalizeDerivedOverrides } from '../core/derived.js';
import { applyBundleStorageToOutput, resolveBundleStorageMode } from './bundle-storage.js';

/**
 * Normalizes `att.derived.options.record_overrides` on a cloned attribute definition
 * so serialization preserves schema `version: 1` for non-empty overrides and
 * cleanly omits empty override containers.
 * @param {Object} att
 * @returns {Object}
 */
function sanitizeDerivedOverridesOnAtt(att) {
  if (!att || typeof att !== 'object' || !att.derived || typeof att.derived !== 'object') return att;
  const d = att.derived;
  if (!d.options || typeof d.options !== 'object' || !('record_overrides' in d.options)) return att;
  const normalized = normalizeDerivedOverrides(d.options);
  const nextOptions = { ...d.options };
  if (Object.keys(normalized.entries).length > 0) {
    nextOptions.record_overrides = normalized;
  } else {
    delete nextOptions.record_overrides;
  }
  return {
    ...att,
    derived: {
      ...d,
      options: nextOptions
    }
  };
}

let _deps = {};

/**
 * Injects external dependencies used by this module.
 * Uses a dependency-injection pattern to avoid circular imports — the caller
 * (typically relation-builder.js) passes helper functions that this module
 * needs but cannot import directly.
 *
 * @param {Object} deps - Dependency bag containing:
 *   - {Function} getUiState  - Retrieves the transient UI state from a relation state object.
 *   - {Function} serializeFilters - Converts filter objects into a JSON-safe format.
 */
export function setSchemaDeps(deps) {
  _deps = deps;
}

/**
 * Checks whether a value is a valid attribute (column) definition object.
 * An att object must be a non-null object with an `attribute_kind` array.
 *
 * @param {*} colValue - The value to test.
 * @returns {boolean} `true` if `colValue` looks like an attribute definition.
 */
function isAttObject(colValue) {
  return colValue && typeof colValue === 'object' && Array.isArray(colValue.attribute_kind);
}

/**
 * Returns the transient UI state for a relation state object, delegating to
 * the injected `getUiState` dependency.  Falls back to an empty object if
 * the dependency has not been provided.
 *
 * @param {Object} st - Relation state object.
 * @returns {Object} The UI state sub-object (or `{}`).
 */
function getUiState(st) { return _deps.getUiState ? _deps.getUiState(st) : {}; }

/**
 * Serializes filter objects into a JSON-safe representation, delegating to
 * the injected `serializeFilters` dependency.  Returns filters as-is if the
 * dependency is unavailable.
 *
 * @param {Object} filters - The filter map to serialize.
 * @returns {Object} Serialized filters.
 */
function serializeFilters(filters) { return _deps.serializeFilters ? _deps.serializeFilters(filters) : filters; }

/**
 * Strips default values from `rel_options`, producing a compact representation
 * that only contains properties whose values differ from `DEFAULT_REL_OPTIONS`.
 * The `uiState` key is always excluded (transient, not persisted).
 *
 * @param {Object|null|undefined} relOptions - The relation options object.
 * @returns {Object|undefined} A filtered object with non-default entries only,
 *   or `undefined` if every property matched the default.
 */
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

/**
 * Expands a (possibly partial) `rel_options` object to include every key from
 * `DEFAULT_REL_OPTIONS`, filling in missing values with deep-cloned defaults.
 * Extra keys present in `relOptions` but absent from the defaults are preserved.
 * The `uiState` key is always excluded.
 *
 * @param {Object|null|undefined} relOptions - The relation options to expand.
 * @returns {Object|undefined} Fully expanded options, or a fresh copy of all
 *   defaults if `relOptions` is falsy.
 */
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

/**
 * Recursively expands `rel_options` on a relation object (and any nested
 * sub-relations found in `items` cells) to include all default values.
 * Mutates the object in-place and returns it.
 *
 * Used for the "Full" output mode where every option is explicitly present.
 *
 * @param {Object} obj - A relation object with optional `rel_options` and `items`.
 * @returns {Object} The same object, mutated.
 */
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

/**
 * Recursively strips default `rel_options` values from a relation object (and
 * any nested sub-relations in `items` cells), producing a compact output where
 * only non-default option values remain.  Mutates the object in-place.
 *
 * @param {Object} obj - A relation object with optional `rel_options` and `items`.
 * @returns {Object} The same object, mutated.
 */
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

/**
 * Strips default values from a single attribute definition, producing a compact
 * representation.  Only keys whose values differ from `DEFAULT_ATT` are kept.
 * The `attribute_kind` array is always preserved (it is the identity of the att).
 * The transient `_active_kind` key is always excluded.
 *
 * @param {Object} att - An attribute definition object.
 * @returns {Object} A filtered copy with non-default entries only.
 */
export function filterAttDefaults(att) {
  if (!att || typeof att !== 'object' || !Array.isArray(att.attribute_kind)) return att;
  att = sanitizeDerivedOverridesOnAtt(canonicalizeRecommendedAttribute(att));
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

/**
 * Expands a (possibly compact) attribute definition to include every key from
 * `DEFAULT_ATT`, filling in missing values with deep-cloned defaults.  Extra
 * keys present in `att` but absent from defaults are preserved.  The transient
 * `_active_kind` key is excluded.
 *
 * @param {Object} att - An attribute definition object.
 * @returns {Object} A fully expanded copy of the attribute.
 */
export function expandAttToFull(att) {
  if (!att || typeof att !== 'object' || !Array.isArray(att.attribute_kind)) return att;
  att = sanitizeDerivedOverridesOnAtt(canonicalizeRecommendedAttribute(att));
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

/**
 * Applies `filterAttDefaults` to every attribute definition in a `columns`
 * map, stripping default values for compact serialization.  Non-att entries
 * (e.g. plain column type strings) are passed through unchanged.
 *
 * @param {Object} columns - Map of column name → column definition.
 * @returns {Object} A new map with compact attribute definitions.
 */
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

/**
 * Applies `expandAttToFull` to every attribute definition in a `columns` map,
 * expanding all defaults for the "Full" output mode.  Non-att entries are
 * passed through unchanged.
 *
 * @param {Object} columns - Map of column name → column definition.
 * @returns {Object} A new map with fully expanded attribute definitions.
 */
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

/**
 * Resolves named (string-based) column references in `rel_options` and the
 * transient `uiState` to their numeric column indices.  This is called after
 * loading/importing a relation whose persisted form uses column names for
 * portability — at runtime, sort criteria, filters, formatting, and groupBy
 * all reference columns by numeric index.
 *
 * Handles: `sortCriteria[].column`, `filters{}` keys, `formatting{}` keys,
 * and `groupByColumns[]` entries — in both `rel_options` and `uiState`.
 *
 * Mutates `st.rel_options` and the UI state in-place.
 *
 * @param {Object} st - Relation state with `columnNames` and `rel_options`.
 */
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

/**
 * Converts numeric column-index references in `relOptions` back to column
 * name strings for portable serialization.  This is the inverse of
 * `resolveRelOptionsNamedReferences` and is called before exporting/saving a
 * relation to ensure the persisted format uses human-readable column names
 * instead of fragile numeric indices.
 *
 * Handles: `sortCriteria[].column`, `filters{}` keys, `formatting{}` keys,
 * and `groupByColumns[]` entries.
 *
 * Mutates `relOptions` in-place.
 *
 * @param {Object} relOptions - The relation options object to unresolve.
 * @param {string[]} colNames - Ordered array of column names (index → name).
 */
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

/**
 * Prepares a relation object for JSON output by serializing its filter objects
 * (both in `rel_options.filters` and `rel_options.uiState.filters`) into a
 * JSON-safe format via the injected `serializeFilters` dependency.
 *
 * Mutates the relation in-place.
 *
 * @param {Object} relation - The relation object to prepare.
 */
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

/** Serialize without mutating the live filters or opening the editor. */
export function serializeRelation(st, mode = 'compact') {
  const full = mode === 'full';
  const source = { ...st.relation };
  if (source.rel_options) {
    source.rel_options = { ...source.rel_options };
    delete source.rel_options.uiState;
  } else if (full) source.rel_options = {};
  prepareRelationForOutput(source);
  const output = JSON.parse(JSON.stringify(source));
  if (full) cleanRelationOutputFull(output);
  else cleanRelationOutput(output);
  applyBundleStorageToOutput(output, resolveBundleStorageMode(st.relation.rel_options));
  if (output.rel_options) unresolveRelOptionsNamedReferences(output.rel_options, st.columnNames);
  if (output.columns) output.columns = full ? cleanColumnsFull(output.columns) : cleanColumnsCompact(output.columns);
  return JSON.stringify(output, null, 2);
}

const _relationRevisions = new WeakMap();

/**
 * Returns the current monotonic revision number for a relation object.
 * Stored in a WeakMap so serialized JSON output is never polluted.
 * @param {Object|null|undefined} relation
 * @returns {number}
 */
export function getRelationRevision(relation) {
  if (!relation || typeof relation !== 'object') return 0;
  return _relationRevisions.get(relation) || 0;
}

/**
 * Increments and returns the monotonic revision number for a relation object.
 * @param {Object|null|undefined} relation
 * @returns {number}
 */
export function bumpRelationRevision(relation) {
  if (!relation || typeof relation !== 'object') return 0;
  const next = (_relationRevisions.get(relation) || 0) + 1;
  _relationRevisions.set(relation, next);
  return next;
}

/** Only explicit commands specify a mode. Edits refresh the current mode silently. */
export function outputRelationState(st, requestedMode, relationRevision) {
  const serialize = mode => serializeRelation(st, mode);
  const rev = relationRevision !== undefined ? relationRevision : getRelationRevision(st && st.relation);
  if (_deps.presentRelationJson) _deps.presentRelationJson(st, requestedMode, serialize, rev);
  else outputToConsoleAndElements(serialize(requestedMode));
}

export function outputRelationStateFull(st) {
  outputRelationState(st, 'full');
}

/**
 * Writes a JSON string to matching legacy output
 * elements in the DOM:
 *   - `<textarea class="output_textarea_json">` — value is set
 *   - `<div class="output_div_json">` — textContent is set
 *
 * Accepts either a pre-formatted JSON string or an object (which will be
 * pretty-printed with 2-space indentation).
 *
 * @param {string|Object} value - The JSON string or object to output.
 */
export function outputToConsoleAndElements(value) {
  const jsonString = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  if (typeof document === 'undefined') return;
  document.querySelectorAll('textarea.output_textarea_json').forEach(textarea => {
    textarea.value = jsonString;
    textarea.dispatchEvent(new window.Event('input'));
  });
  document.querySelectorAll('div.output_div_json').forEach(div => {
    div.textContent = jsonString;
  });
}
