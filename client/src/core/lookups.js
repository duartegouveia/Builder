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
 * Potential issues / refactoring notes:
 * - All validation errors are logged to `console.error` with no structured error collection;
 *   callers cannot programmatically detect failures. Consider returning an errors array.
 * - `resolveLookupPath` silently returns EMPTY on any resolution failure — no distinction
 *   between "path misconfigured" vs "row has no association value" vs "target row deleted".
 * - Foreign key extraction at line `String(assocVal.items[0][2])` hardcodes column index 2
 *   as the foreign key position within association item tuples — fragile if tuple format changes.
 * - The `[n, t]` destructuring in `cpColEntries.findIndex` leaves `n` unused (lint warning).
 */

import { DEFAULT_ATT } from './constants.js';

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
 * 5. Logs `console.error` for any misconfiguration found
 *
 * Note: This function only logs errors — it does not return them or prevent
 * the relation from loading. A future improvement could return a structured
 * error list for integration with the integrity check system.
 *
 * @param {string} relationName - Name of the relation being validated (for error messages)
 * @param {string[]} columnNames - Ordered list of column names
 * @param {Object} columns - Column definitions keyed by name
 */
export function validateLookupPaths(relationName, columnNames, columns) {
  const all_entities = _allEntities();
  for (let i = 0; i < columnNames.length; i++) {
    const colName = columnNames[i];
    const colDef = columns[colName];
    if (!colDef || typeof colDef !== 'object') continue;
    if (!isLookupAtt(colDef)) continue;
    const lookupCfg = getLookupConfig(colDef);
    if (!lookupCfg || !lookupCfg.path) {
      console.error(`[Relation "${relationName}"] Lookup "${colName}": no path defined.`);
      continue;
    }
    const segments = lookupCfg.path.split('.');
    if (segments.length < 2) {
      console.error(`[Relation "${relationName}"] Lookup "${colName}": path "${lookupCfg.path}" must have at least 2 segments (association.attribute).`);
      continue;
    }
    let currentColumns = columns;
    let currentEntityName = relationName;
    for (let s = 0; s < segments.length; s++) {
      const seg = segments[s];
      const isLast = s === segments.length - 1;
      if (!currentColumns || !currentColumns[seg]) {
        console.error(`[Relation "${relationName}"] Lookup "${colName}": attribute "${seg}" not found in entity "${currentEntityName}" (path: "${lookupCfg.path}").`);
        break;
      }
      if (!isLast) {
        const segDef = currentColumns[seg];
        if (!_isAssociationAtt(segDef)) {
          console.error(`[Relation "${relationName}"] Lookup "${colName}": intermediate segment "${seg}" in entity "${currentEntityName}" is not an association (path: "${lookupCfg.path}").`);
          break;
        }
        const segCfg = _getAssociationConfig(segDef);
        if (!segCfg || segCfg.cardinality_max !== 1) {
          console.error(`[Relation "${relationName}"] Lookup "${colName}": intermediate association "${seg}" in entity "${currentEntityName}" must have cardinality_max=1 (path: "${lookupCfg.path}").`);
          break;
        }
        if (segCfg.counterparts && segCfg.counterparts.length > 0) {
          const cpDef = segCfg.counterparts[0];
          const cpEntityName = typeof cpDef === 'string' ? cpDef : cpDef.counterpart_entity;
          const cpJson = all_entities[cpEntityName];
          if (!cpJson) {
            console.error(`[Relation "${relationName}"] Lookup "${colName}": counterpart entity "${cpEntityName}" for segment "${seg}" not found in all_entities (path: "${lookupCfg.path}").`);
            break;
          }
          currentColumns = cpJson.columns;
          currentEntityName = cpEntityName;
        } else {
          console.error(`[Relation "${relationName}"] Lookup "${colName}": association "${seg}" in entity "${currentEntityName}" has no counterparts defined (path: "${lookupCfg.path}").`);
          break;
        }
      }
    }
  }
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
 * Important: Foreign key is extracted via `assocVal.items[0][2]` — this assumes the
 * association tuple format is `[localKey, label, foreignKey, ...]`. If the tuple format
 * changes, this hardcoded index will break silently.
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
  const EMPTY = { value: '', targetEntity: null, targetRow: null, targetColIdx: -1, targetColDef: null, targetType: null };
  if (!path || typeof path !== 'string') return EMPTY;

  const segments = path.split('.');
  let currentEntity = st.relation;
  let currentRow = st.relation.items[rowIdx];
  if (!currentRow) return EMPTY;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const isLast = i === segments.length - 1;

    const colNames = Object.keys(currentEntity.columns);
    const segColIdx = colNames.indexOf(seg);
    if (segColIdx < 0) return EMPTY;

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
        targetColName: seg
      };
    }

    const att = _isAttObject(colDef) ? { ...DEFAULT_ATT, ...colDef } : null;
    if (!_isAssociationAtt(att)) return EMPTY;
    const cfg = _getAssociationConfig(att);
    if (!cfg || cfg.cardinality_max !== 1) return EMPTY;

    const assocVal = currentRow[segColIdx];
    if (!assocVal || !assocVal.items || assocVal.items.length === 0) return EMPTY;

    const foreignKey = String(assocVal.items[0][2]);
    const counterpartDef = cfg.counterparts && cfg.counterparts[0];
    if (!counterpartDef) return EMPTY;

    const counterpartName = typeof counterpartDef === 'string' ? counterpartDef : counterpartDef.counterpart_entity;
    const counterpartJson = all_entities[counterpartName];
    if (!counterpartJson) return EMPTY;

    const cpColEntries = Object.entries(counterpartJson.columns);
    const cpIdColIdx = cpColEntries.findIndex(([n, t]) => {
      if (typeof t === 'string' && t === 'id') return true;
      if (typeof t === 'object' && t !== null && Array.isArray(t.attribute_kind) && t.attribute_kind.includes('id')) return true;
      return false;
    });
    if (cpIdColIdx < 0) return EMPTY;

    const targetRow = (counterpartJson.items || []).find(r => String(r[cpIdColIdx]) === foreignKey);
    if (!targetRow) return EMPTY;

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
