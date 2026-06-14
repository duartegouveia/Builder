/**
 * @module core/lookups
 * @description Lookup attribute support — predicates, path validation, and runtime path resolution.
 *
 * A "lookup" attribute derives its value by traversing a chain of association attributes
 * across related entities. The path is a dot-separated string like "supplier.city" where
 * each intermediate segment must be an association with cardinality_max=1, and the final
 * segment is the target attribute whose value is displayed.
 *
 * Key patterns:
 * - Dependency injection via `_deps` for access to entity registry, association helpers,
 *   kind resolution, and att-object detection — avoids circular imports.
 * - Two-phase usage: `validateLookupPaths` runs at init time to log config errors;
 *   `resolveLookupPath` runs at render time to fetch the actual value for a given row.
 * - `resolveLookupColumnDef` is a schema-only variant that resolves the target column
 *   definition without needing row data (used for type inference and rendering hints).
 *
 * Notes:
 * - `validateLookupPaths` returns an array of structured schema-validation errors
 *   (see core/schema-validation.js); it no longer logs to `console.error`.
 * - Foreign key extraction goes through `getAssociationForeignKey` (core/associations.js),
 *   which resolves the FK position by column name instead of a hardcoded tuple index.
 * - `resolveLookupPath` returns EMPTY on any resolution failure, but the EMPTY result now
 *   carries a structured `error` (see core/schema-validation.js) that distinguishes the cause:
 *   "path misconfigured" (severity error) vs "row has no association value" (severity info)
 *   vs "target row deleted" (severity warning). The cell renderer reads this to show a
 *   meaningful indicator/tooltip.
 */

import { DEFAULT_ATT, DEFAULT_LOOKUP_ELIGIBILITY } from './constants.js';
import { getAssociationForeignKey } from './associations.js';
import { makeSchemaError, SCHEMA_SEVERITY } from './schema-validation.js';

/**
 * @private
 * Module-level dependency container, injected via {@link setLookupDeps}.
 * Expected shape: { all_entities, isAssociationAtt, getAssociationConfig,
 *                    resolveColumnKind, isAttObject }
 * @type {Object}
 */
let _deps = {};

/**
 * Injects external dependencies needed by this module.
 * Called once during application bootstrap (from relation-builder.js) to avoid circular imports.
 *
 * @param {Object} deps - Dependency map
 * @param {Object} deps.all_entities - Registry of all loaded entity JSON definitions, keyed by name
 * @param {Function} deps.isAssociationAtt - Predicate: (att) => boolean
 * @param {Function} deps.getAssociationConfig - Extracts association sub-config from att
 * @param {Function} deps.resolveColumnKind - Resolves the effective kind string for a column definition
 * @param {Function} deps.isAttObject - Checks whether a column value is an attribute object (vs a plain string kind)
 */
export function setLookupDeps(deps) {
  _deps = deps;
}

/**
 * @private
 * Returns the full entity registry from injected deps.
 * Falls back to empty object if deps not yet injected.
 * @returns {Object} Map of entity name → entity JSON definition
 */
function _allEntities() { return _deps.all_entities || {}; }

/**
 * @private
 * Checks whether an attribute definition is an association kind.
 * @param {Object} att - Attribute definition
 * @returns {boolean}
 */
function _isAssociationAtt(att) { return _deps.isAssociationAtt ? _deps.isAssociationAtt(att) : false; }

/**
 * @private
 * Extracts the association sub-config from an attribute definition.
 * @param {Object} att - Attribute definition
 * @returns {Object|null} Association config or null
 */
function _getAssociationConfig(att) { return _deps.getAssociationConfig ? _deps.getAssociationConfig(att) : null; }

/**
 * @private
 * Resolves the effective kind string for a column definition (e.g. 'string', 'number', 'association').
 * @param {*} colValue - Column definition (string kind name or attribute object)
 * @returns {string} Resolved kind, defaults to 'string'
 */
function _resolveColumnKind(colValue) { return _deps.resolveColumnKind ? _deps.resolveColumnKind(colValue) : 'string'; }

/**
 * @private
 * Checks whether a column definition is a structured attribute object (not a plain string kind).
 * @param {*} colValue - Column definition
 * @returns {boolean}
 */
function _isAttObject(colValue) { return _deps.isAttObject ? _deps.isAttObject(colValue) : false; }

/**
 * Predicate: checks whether an attribute definition has the 'lookup' kind.
 *
 * @param {*} att - Attribute definition to check
 * @returns {boolean} True if att is an object with attribute_kind array containing 'lookup'
 */
export function isLookupAtt(att) {
  if (!att || typeof att !== 'object') return false;
  return Array.isArray(att.attribute_kind) && att.attribute_kind.includes('lookup');
}

/**
 * Extracts the lookup sub-config from an attribute definition.
 * Returns a default config `{ path: '', editable: false }` if the att is a lookup
 * but has no `.lookup` property defined.
 *
 * @param {Object} att - Attribute definition
 * @returns {Object|null} Lookup config `{ path: string, editable: boolean }`, or null if not a lookup att
 */
export function getLookupConfig(att) {
  if (!isLookupAtt(att)) return null;
  return att.lookup || { path: '', editable: false };
}

/**
 * Validates all lookup attribute paths in a relation at init time.
 *
 * For each column that is a lookup, this function:
 * 1. Checks that a path is defined and has at least 2 segments
 * 2. Walks each segment of the dot-separated path
 * 3. Verifies intermediate segments are associations with cardinality_max=1
 * 4. Verifies counterpart entities exist in the entity registry
 *
 * Returns an array of structured schema-validation errors (see core/schema-validation.js)
 * rather than logging — callers (relation-builder init) aggregate and surface them in the UI.
 * Validation is advisory: it does not prevent the relation from loading.
 *
 * @param {string} relationName - Name of the relation being validated (for error messages)
 * @param {string[]} columnNames - Ordered list of column names
 * @param {Object} columns - Column definitions keyed by name
 * @returns {Array<Object>} Array of structured schema-validation error objects (empty when valid)
 */
export function validateLookupPaths(relationName, columnNames, columns) {
  const all_entities = _allEntities();
  const errors = [];
  for (let i = 0; i < columnNames.length; i++) {
    const colName = columnNames[i];
    const colDef = columns[colName];
    if (!colDef || typeof colDef !== 'object') continue;
    if (!isLookupAtt(colDef)) continue;
    const lookupCfg = getLookupConfig(colDef);
    if (!lookupCfg || !lookupCfg.path) {
      errors.push(makeSchemaError({
        code: 'lookup_no_path', relation: relationName, attribute: colName,
        messageKey: 'relation.schema.lookup_no_path', params: { col: colName },
        message: `Lookup "${colName}": no path defined.`,
      }));
      continue;
    }
    const segments = lookupCfg.path.split('.');
    if (segments.length < 2) {
      errors.push(makeSchemaError({
        code: 'lookup_min_segments', relation: relationName, attribute: colName,
        messageKey: 'relation.schema.lookup_min_segments', params: { col: colName, path: lookupCfg.path },
        message: `Lookup "${colName}": path "${lookupCfg.path}" must have at least 2 segments (association.attribute).`,
      }));
      continue;
    }
    let currentColumns = columns;
    let currentEntityName = relationName;
    for (let s = 0; s < segments.length; s++) {
      const seg = segments[s];
      const isLast = s === segments.length - 1;
      if (!currentColumns || !currentColumns[seg]) {
        errors.push(makeSchemaError({
          code: 'lookup_attr_not_found', relation: relationName, attribute: colName,
          messageKey: 'relation.schema.lookup_attr_not_found', params: { col: colName, seg, entity: currentEntityName, path: lookupCfg.path },
          message: `Lookup "${colName}": attribute "${seg}" not found in entity "${currentEntityName}" (path: "${lookupCfg.path}").`,
        }));
        break;
      }
      if (!isLast) {
        const segDef = currentColumns[seg];
        if (!_isAssociationAtt(segDef)) {
          errors.push(makeSchemaError({
            code: 'lookup_not_association', relation: relationName, attribute: colName,
            messageKey: 'relation.schema.lookup_not_association', params: { col: colName, seg, entity: currentEntityName, path: lookupCfg.path },
            message: `Lookup "${colName}": intermediate segment "${seg}" in entity "${currentEntityName}" is not an association (path: "${lookupCfg.path}").`,
          }));
          break;
        }
        const segCfg = _getAssociationConfig(segDef);
        if (!segCfg || segCfg.cardinality_max !== 1) {
          errors.push(makeSchemaError({
            code: 'lookup_cardinality', relation: relationName, attribute: colName,
            messageKey: 'relation.schema.lookup_cardinality', params: { col: colName, seg, entity: currentEntityName, path: lookupCfg.path },
            message: `Lookup "${colName}": intermediate association "${seg}" in entity "${currentEntityName}" must have cardinality_max=1 (path: "${lookupCfg.path}").`,
          }));
          break;
        }
        if (segCfg.counterparts && segCfg.counterparts.length > 0) {
          const cpDef = segCfg.counterparts[0];
          const cpEntityName = typeof cpDef === 'string' ? cpDef : cpDef.counterpart_entity;
          const cpJson = all_entities[cpEntityName];
          if (!cpJson) {
            errors.push(makeSchemaError({
              code: 'lookup_counterpart_missing', relation: relationName, attribute: colName,
              messageKey: 'relation.schema.lookup_counterpart_missing', params: { col: colName, entity: cpEntityName, seg, path: lookupCfg.path },
              message: `Lookup "${colName}": counterpart entity "${cpEntityName}" for segment "${seg}" not found in all_entities (path: "${lookupCfg.path}").`,
            }));
            break;
          }
          currentColumns = cpJson.columns;
          currentEntityName = cpEntityName;
        } else {
          errors.push(makeSchemaError({
            code: 'lookup_no_counterparts', relation: relationName, attribute: colName,
            messageKey: 'relation.schema.lookup_no_counterparts', params: { col: colName, seg, entity: currentEntityName, path: lookupCfg.path },
            message: `Lookup "${colName}": association "${seg}" in entity "${currentEntityName}" has no counterparts defined (path: "${lookupCfg.path}").`,
          }));
          break;
        }
      }
    }
  }
  return errors;
}

/**
 * Resolves a lookup path at runtime for a specific row, returning the target value
 * and full resolution context.
 *
 * Traversal algorithm:
 * 1. Start at the current entity/row
 * 2. For each intermediate segment: find the association column, extract the foreign key
 *    from the first associated item (index [0], tuple position [2]), look up the counterpart
 *    entity and find the matching row by ID
 * 3. For the final segment: return the cell value at that column index in the resolved row
 *
 * Returns an EMPTY sentinel object on any resolution failure (missing path, missing column,
 * no association value, target row not found, etc.).
 *
 * Foreign key is extracted via `getAssociationForeignKey` (core/associations.js), which
 * resolves the FK position from the association relation's column layout rather than a
 * hardcoded tuple index.
 *
 * @param {Object} st - Relation state object containing `st.relation` with columns and items
 * @param {number} rowIdx - Index of the row in `st.relation.items` to resolve from
 * @param {string} path - Dot-separated lookup path (e.g. "supplier.city.name")
 * @returns {Object} Resolution result with shape:
 *   { value: *, targetEntity: Object|null, targetRow: Array|null,
 *     targetColIdx: number, targetColDef: Object|null, targetType: string|null,
 *     targetColName: string }
 *   Returns EMPTY (all nulls/empty) on failure.
 */
export function resolveLookupPath(st, rowIdx, path) {
  const all_entities = _allEntities();
  const relName = (st && st.relation && st.relation.name) || '';
  const EMPTY = { value: '', targetEntity: null, targetRow: null, targetColIdx: -1, targetColDef: null, targetType: null, error: null };
  /**
   * @private Builds an EMPTY result carrying a structured resolution error.
   * @param {string} code - Stable machine code.
   * @param {string} severity - One of SCHEMA_SEVERITY.
   * @param {string} messageKey - i18n key.
   * @param {Object} params - Interpolation params.
   * @param {string} message - Plain fallback message.
   * @returns {Object} EMPTY result with `.error` set.
   */
  const fail = (code, severity, messageKey, params, message) => ({
    ...EMPTY,
    error: makeSchemaError({ code, severity, relation: relName, attribute: '', messageKey, params, message }),
  });

  if (!path || typeof path !== 'string') {
    return fail('lookup_resolve_no_path', SCHEMA_SEVERITY.ERROR,
      'relation.lookup.resolve_no_path', { path: String(path) },
      'Lookup not resolvable: no path configured.');
  }

  const segments = path.split('.');
  let currentEntity = st.relation;
  let currentRow = st.relation.items[rowIdx];
  if (!currentRow) return EMPTY;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const isLast = i === segments.length - 1;
    const entityName = currentEntity.name || relName;

    const colNames = Object.keys(currentEntity.columns);
    const segColIdx = colNames.indexOf(seg);
    if (segColIdx < 0) {
      return fail('lookup_resolve_attr_not_found', SCHEMA_SEVERITY.ERROR,
        'relation.lookup.resolve_attr_not_found', { seg, entity: entityName, path },
        `Lookup not resolvable: attribute "${seg}" not found in "${entityName}" (path: "${path}").`);
    }

    const colDef = currentEntity.columns[seg];
    const colType = _resolveColumnKind(colDef);

    if (isLast) {
      return {
        value: currentRow[segColIdx],
        targetEntity: currentEntity,
        targetRow: currentRow,
        targetColIdx: segColIdx,
        targetColDef: colDef,
        targetType: colType,
        targetColName: seg,
        error: null
      };
    }

    const att = _isAttObject(colDef) ? { ...DEFAULT_ATT, ...colDef } : null;
    if (!_isAssociationAtt(att)) {
      return fail('lookup_resolve_not_association', SCHEMA_SEVERITY.ERROR,
        'relation.lookup.resolve_not_association', { seg, entity: entityName, path },
        `Lookup not resolvable: segment "${seg}" in "${entityName}" is not an association (path: "${path}").`);
    }
    const cfg = _getAssociationConfig(att);
    if (!cfg || cfg.cardinality_max !== 1) {
      return fail('lookup_resolve_cardinality', SCHEMA_SEVERITY.ERROR,
        'relation.lookup.resolve_cardinality', { seg, entity: entityName, path },
        `Lookup not resolvable: association "${seg}" in "${entityName}" must have cardinality_max=1 (path: "${path}").`);
    }

    const assocVal = currentRow[segColIdx];
    if (!assocVal || !assocVal.items || assocVal.items.length === 0) {
      return fail('lookup_resolve_no_value', SCHEMA_SEVERITY.INFO,
        'relation.lookup.resolve_no_value', { seg, entity: entityName, path },
        'No related record selected.');
    }

    const foreignKey = String(getAssociationForeignKey(assocVal.items[0], assocVal));
    const counterpartDef = cfg.counterparts && cfg.counterparts[0];
    if (!counterpartDef) {
      return fail('lookup_resolve_no_counterpart', SCHEMA_SEVERITY.ERROR,
        'relation.lookup.resolve_no_counterpart', { seg, entity: entityName, path },
        `Lookup not resolvable: association "${seg}" in "${entityName}" has no counterpart defined (path: "${path}").`);
    }

    const counterpartName = typeof counterpartDef === 'string' ? counterpartDef : counterpartDef.counterpart_entity;
    const counterpartJson = all_entities[counterpartName];
    if (!counterpartJson) {
      return fail('lookup_resolve_counterpart_missing', SCHEMA_SEVERITY.ERROR,
        'relation.lookup.resolve_counterpart_missing', { entity: counterpartName, seg, path },
        `Lookup not resolvable: counterpart entity "${counterpartName}" not found (path: "${path}").`);
    }

    const cpColEntries = Object.entries(counterpartJson.columns);
    const cpIdColIdx = cpColEntries.findIndex(([n, t]) => {
      if (typeof t === 'string' && t === 'id') return true;
      if (typeof t === 'object' && t !== null && Array.isArray(t.attribute_kind) && t.attribute_kind.includes('id')) return true;
      return false;
    });
    if (cpIdColIdx < 0) {
      return fail('lookup_resolve_no_id', SCHEMA_SEVERITY.ERROR,
        'relation.lookup.resolve_no_id', { entity: counterpartName, path },
        `Lookup not resolvable: counterpart entity "${counterpartName}" has no id attribute (path: "${path}").`);
    }

    const targetRow = (counterpartJson.items || []).find(r => String(r[cpIdColIdx]) === foreignKey);
    if (!targetRow) {
      return fail('lookup_resolve_target_deleted', SCHEMA_SEVERITY.WARNING,
        'relation.lookup.resolve_target_deleted', { entity: counterpartName, id: foreignKey, path },
        `Referenced ${counterpartName} record "${foreignKey}" was not found (it may have been deleted).`);
    }

    currentEntity = counterpartJson;
    currentRow = targetRow;
  }

  return EMPTY;
}

/**
 * Resolves a lookup path to its target column definition without needing row data.
 *
 * Similar to {@link resolveLookupPath} but operates purely at the schema level —
 * walks the path through entity column definitions and counterpart registrations
 * to determine the target column's kind and definition. Used for rendering hints
 * (e.g., determining what cell renderer to use for a lookup column) and type inference.
 *
 * Does not access row data or association values — only schema metadata.
 *
 * @param {Object} st - Relation state object containing `st.relation` with columns
 * @param {string} path - Dot-separated lookup path (e.g. "supplier.city")
 * @returns {Object} Schema resolution result with shape:
 *   { targetType: string|null, targetColDef: Object|null, targetColName: string|null }
 *   Returns EMPTY_DEF (all nulls) on failure.
 */
export function resolveLookupColumnDef(st, path) {
  const all_entities = _allEntities();
  const EMPTY_DEF = { targetType: null, targetColDef: null, targetColName: null };
  if (!path || typeof path !== 'string') return EMPTY_DEF;

  const segments = path.split('.');
  let currentEntity = st.relation;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const isLast = i === segments.length - 1;

    const colNames = Object.keys(currentEntity.columns);
    const segColIdx = colNames.indexOf(seg);
    if (segColIdx < 0) return EMPTY_DEF;

    const colDef = currentEntity.columns[seg];
    const colType = _resolveColumnKind(colDef);

    if (isLast) {
      return { targetType: colType, targetColDef: colDef, targetColName: seg };
    }

    const att = _isAttObject(colDef) ? { ...DEFAULT_ATT, ...colDef } : null;
    if (!_isAssociationAtt(att)) return EMPTY_DEF;
    const cfg = _getAssociationConfig(att);
    if (!cfg || cfg.cardinality_max !== 1) return EMPTY_DEF;

    const counterpartDef = cfg.counterparts && cfg.counterparts[0];
    if (!counterpartDef) return EMPTY_DEF;

    const counterpartName = typeof counterpartDef === 'string' ? counterpartDef : counterpartDef.counterpart_entity;
    const counterpartJson = all_entities[counterpartName];
    if (!counterpartJson) return EMPTY_DEF;

    currentEntity = counterpartJson;
  }

  return EMPTY_DEF;
}

/**
 * @private
 * Finds the column index of the id attribute within a column-definitions map.
 * An id column is either the plain kind string 'id' or an att-object whose
 * `attribute_kind` array includes 'id'.
 * @param {Object} columns - Column definitions keyed by name
 * @returns {number} Index of the id column, or -1 if none
 */
function _idColumnIndex(columns) {
  const entries = Object.entries(columns || {});
  return entries.findIndex(([, t]) => {
    if (typeof t === 'string' && t === 'id') return true;
    if (typeof t === 'object' && t !== null && Array.isArray(t.attribute_kind) && t.attribute_kind.includes('id')) return true;
    return false;
  });
}

/**
 * Returns the effective eligibility rules for a lookup attribute, merging any
 * configured `att.lookup.eligibility` over {@link DEFAULT_LOOKUP_ELIGIBILITY}.
 *
 * @param {Object} att - Attribute definition
 * @returns {Object|null} `{ prevent_cycles, exclude_self, target_filters }`, or null if not a lookup att
 */
export function getLookupEligibility(att) {
  const cfg = getLookupConfig(att);
  if (!cfg) return null;
  const e = (cfg.eligibility && typeof cfg.eligibility === 'object') ? cfg.eligibility : {};
  return {
    prevent_cycles: e.prevent_cycles !== false,
    exclude_self: e.exclude_self !== false,
    target_filters: Array.isArray(e.target_filters) ? e.target_filters : DEFAULT_LOOKUP_ELIGIBILITY.target_filters
  };
}

/**
 * Returns the immediate (first-hop) target of a lookup for a given row.
 *
 * Reads the first path segment (an association with cardinality_max=1), extracts
 * the foreign key from its first item tuple via the shared `getAssociationForeignKey`
 * accessor, and resolves the counterpart entity name. Used by cycle/self-reference
 * and eligibility checks.
 *
 * @param {Object} st - Relation state object (`st.relation` has columns + name)
 * @param {Array} row - Row data array (works for both saved and unsaved rows)
 * @param {string} path - Dot-separated lookup path
 * @returns {Object|null} `{ entityName, id }` of the referenced record, or null if unresolved
 */
export function getLookupImmediateTarget(st, row, path) {
  if (!row || !path || typeof path !== 'string') return null;
  const segments = path.split('.');
  if (segments.length < 2) return null;
  const assocName = segments[0];
  const colNames = Object.keys(st.relation.columns);
  const segColIdx = colNames.indexOf(assocName);
  if (segColIdx < 0) return null;
  const colDef = st.relation.columns[assocName];
  const att = _isAttObject(colDef) ? { ...DEFAULT_ATT, ...colDef } : null;
  if (!_isAssociationAtt(att)) return null;
  const cfg = _getAssociationConfig(att);
  if (!cfg) return null;
  const assocVal = row[segColIdx];
  if (!assocVal || !assocVal.items || assocVal.items.length === 0) return null;
  const foreignKey = String(getAssociationForeignKey(assocVal.items[0], assocVal));
  const counterpartDef = cfg.counterparts && cfg.counterparts[0];
  if (!counterpartDef) return null;
  const counterpartName = typeof counterpartDef === 'string' ? counterpartDef : counterpartDef.counterpart_entity;
  return { entityName: counterpartName, id: foreignKey };
}

/**
 * Detects a circular reference along a lookup's underlying association chain.
 *
 * Starting from `row`, it repeatedly follows the same-named association (the lookup
 * path's first segment) across entities, collecting each visited record as an
 * `entity#id` key in a Set — the same Set-based ancestor-protection pattern used by
 * inheritance.js (getIsAChain). A cycle exists when a record is reached that has
 * already been visited (which includes the starting record becoming its own ancestor).
 *
 * Keys are qualified by entity name so id collisions across different entities never
 * produce a false positive.
 *
 * @param {Object} st - Relation state object (`st.relation` has columns, items, name)
 * @param {Array} row - Starting row data array (saved or unsaved)
 * @param {string} path - Dot-separated lookup path
 * @returns {Object} `{ hasCycle: boolean, chain: string[] }` where chain is the list of
 *   `entity#id` keys visited up to and including the repeated node
 */
export function detectLookupCycle(st, row, path) {
  const all_entities = _allEntities();
  const result = { hasCycle: false, chain: [] };
  if (!row || !path || typeof path !== 'string') return result;
  const segments = path.split('.');
  if (segments.length < 2) return result;
  const assocName = segments[0];

  let currentEntity = st.relation;
  let currentEntityName = st.relation.name || '';
  let currentRow = row;

  const startIdIdx = _idColumnIndex(currentEntity.columns);
  const startId = startIdIdx >= 0 ? String(currentRow[startIdIdx]) : null;
  const visited = new Set();
  if (startId !== null) {
    const startKey = currentEntityName + '#' + startId;
    visited.add(startKey);
    result.chain.push(startKey);
  }

  let guard = 0;
  while (guard++ < 100000) {
    const colNames = Object.keys(currentEntity.columns);
    const segColIdx = colNames.indexOf(assocName);
    if (segColIdx < 0) break;
    const colDef = currentEntity.columns[assocName];
    const att = _isAttObject(colDef) ? { ...DEFAULT_ATT, ...colDef } : null;
    if (!_isAssociationAtt(att)) break;
    const cfg = _getAssociationConfig(att);
    if (!cfg || cfg.cardinality_max !== 1) break;

    const assocVal = currentRow[segColIdx];
    if (!assocVal || !assocVal.items || assocVal.items.length === 0) break;
    const foreignKey = String(getAssociationForeignKey(assocVal.items[0], assocVal));

    const counterpartDef = cfg.counterparts && cfg.counterparts[0];
    if (!counterpartDef) break;
    const counterpartName = typeof counterpartDef === 'string' ? counterpartDef : counterpartDef.counterpart_entity;
    const counterpartJson = all_entities[counterpartName];
    if (!counterpartJson) break;

    const key = counterpartName + '#' + foreignKey;
    if (visited.has(key)) {
      result.chain.push(key);
      result.hasCycle = true;
      return result;
    }
    visited.add(key);
    result.chain.push(key);

    const cpIdIdx = _idColumnIndex(counterpartJson.columns);
    if (cpIdIdx < 0) break;
    const targetRow = (counterpartJson.items || []).find(r => String(r[cpIdIdx]) === foreignKey);
    if (!targetRow) break;

    currentEntity = counterpartJson;
    currentEntityName = counterpartName;
    currentRow = targetRow;
  }
  return result;
}

/**
 * @private
 * Resolves the immediate (first-hop) target record of a lookup to its row data and
 * column metadata, for evaluating target_filters eligibility conditions.
 * @param {Object} st - Relation state
 * @param {Array} row - Starting row
 * @param {string} path - Lookup path
 * @returns {Object|null} `{ columns, colNames, row }` of the referenced record, or null
 */
function _resolveImmediateTargetRow(st, row, path) {
  const all_entities = _allEntities();
  const tgt = getLookupImmediateTarget(st, row, path);
  if (!tgt) return null;
  const cpJson = all_entities[tgt.entityName];
  if (!cpJson) return null;
  const idIdx = _idColumnIndex(cpJson.columns);
  if (idIdx < 0) return null;
  const r = (cpJson.items || []).find(rr => String(rr[idIdx]) === tgt.id);
  if (!r) return null;
  return { columns: cpJson.columns, colNames: Object.keys(cpJson.columns), row: r };
}

/**
 * @private
 * Evaluates a single target_filter condition against a cell value.
 * @param {*} val - The target record's cell value
 * @param {string} op - One of 'eq', 'ne', 'in', 'not_in', 'truthy', 'falsy'
 * @param {*} expected - Expected value (array for 'in'/'not_in')
 * @returns {boolean} True if the condition is satisfied
 */
function _matchFilter(val, op, expected) {
  const sv = val == null ? '' : String(val);
  switch (op) {
    case 'ne': return sv !== String(expected);
    case 'in': return Array.isArray(expected) ? expected.map(String).includes(sv) : false;
    case 'not_in': return Array.isArray(expected) ? !expected.map(String).includes(sv) : true;
    case 'truthy': return !!val;
    case 'falsy': return !val;
    case 'eq':
    default: return sv === String(expected);
  }
}

/**
 * Validates a lookup attribute's value for a row against its eligibility rules.
 *
 * Runs the configured checks (see {@link getLookupEligibility}):
 *  - exclude_self: flags a direct one-step self-reference (record points at itself)
 *  - prevent_cycles: flags any circular ancestor chain via {@link detectLookupCycle}
 *  - target_filters: flags a referenced record that fails any configured condition
 *
 * Returns i18n-agnostic descriptors `{ key, params }` so the caller (validation.js)
 * can translate them with the active language. Returns an empty array when valid or
 * when the attribute is not an editable/resolvable lookup.
 *
 * @param {Object} st - Relation state object
 * @param {Array} row - Row data array to validate (saved or unsaved)
 * @param {number} colIdx - Column index of the lookup attribute
 * @param {Object} att - The lookup attribute definition
 * @returns {Array<{key: string, params: Object}>} Validation error descriptors
 */
export function validateLookupConstraints(st, row, colIdx, att) {
  const errors = [];
  if (!isLookupAtt(att)) return errors;
  const cfg = getLookupConfig(att);
  if (!cfg || !cfg.path) return errors;
  const elig = getLookupEligibility(att);
  if (!elig) return errors;

  const colName = Object.keys(st.relation.columns)[colIdx];

  let flaggedSelf = false;
  if (elig.exclude_self) {
    const tgt = getLookupImmediateTarget(st, row, cfg.path);
    if (tgt) {
      const startIdIdx = _idColumnIndex(st.relation.columns);
      const startId = startIdIdx >= 0 ? String(row[startIdIdx]) : null;
      const startEntity = st.relation.name || '';
      if (startId !== null && tgt.entityName === startEntity && tgt.id === startId) {
        errors.push({ key: 'relation.lookup.self_reference', params: { col: colName } });
        flaggedSelf = true;
      }
    }
  }

  if (elig.prevent_cycles) {
    const cyc = detectLookupCycle(st, row, cfg.path);
    if (cyc.hasCycle) {
      const isPureSelf = cyc.chain.length === 2 && cyc.chain[0] === cyc.chain[1];
      if (!(isPureSelf && flaggedSelf)) {
        errors.push({ key: 'relation.lookup.cycle_detected', params: { col: colName, chain: cyc.chain.join(' \u2192 ') } });
      }
    }
  }

  if (elig.target_filters && elig.target_filters.length > 0) {
    const tgtRow = _resolveImmediateTargetRow(st, row, cfg.path);
    if (tgtRow) {
      for (const f of elig.target_filters) {
        if (!f || !f.column) continue;
        const ci = tgtRow.colNames.indexOf(f.column);
        if (ci < 0) {
          // The configured filter column no longer exists on the target entity
          // (the referenced entity changed). Surface it instead of silently
          // skipping so the dead rule does not pass unnoticed.
          errors.push({ key: 'relation.lookup.filter_column_missing', params: { col: colName, rule: f.column } });
          continue;
        }
        if (!_matchFilter(tgtRow.row[ci], f.op, f.value)) {
          errors.push({ key: 'relation.lookup.ineligible_target', params: { col: colName, rule: f.column } });
        }
      }
    }
  }

  return errors;
}
