/**
 * @module core/pointers
 * @description Pointer attribute handling — predicates, config extraction with defaults,
 * and target entity validation. Pointer attributes reference records in other entities
 * (foreign-key-like references). This module provides utilities to check if an attribute
 * is a pointer, retrieve its normalized config (targets, cardinality, filters, creation flags),
 * and validate that all referenced target entities actually exist in the loaded entity set.
 *
 * Dependencies are injected via `setPointerDeps` to avoid circular imports;
 * the only dependency used is `all_entities` (the full entity registry).
 */

import { makeSchemaError } from './schema-validation.js';

let _deps = {};

/**
 * Injects external dependencies needed by this module.
 * Called once during application bootstrap to provide access to shared state
 * without creating circular module imports.
 *
 * @param {Object} deps - Dependency object.
 * @param {Object} [deps.all_entities] - Map of entity name → entity JSON definition,
 *   used by `validatePointerTargets` to verify target entities exist.
 */
export function setPointerDeps(deps) {
  _deps = deps;
}

/**
 * Returns the full entity registry from injected dependencies.
 * Falls back to an empty object if dependencies have not been set or
 * `all_entities` is not provided.
 *
 * @returns {Object} Map of entity name → entity definition.
 */
function getAllEntities() {
  return _deps.all_entities || {};
}

/**
 * Checks whether an attribute definition is a pointer attribute.
 * A pointer attribute has an `attribute_kind` array that includes `'pointer'`.
 *
 * @param {Object|null|undefined} att - The attribute definition to check.
 * @returns {boolean} `true` if `att` is a valid object with `'pointer'` in its `attribute_kind` array.
 */
export function isPointerAtt(att) {
  if (!att || typeof att !== 'object') return false;
  return Array.isArray(att.attribute_kind) && att.attribute_kind.includes('pointer');
}

/**
 * Extracts and normalizes the pointer configuration from an attribute definition.
 * Returns `null` for non-pointer attributes. For pointer attributes, merges the
 * stored `.pointer` sub-config with sensible defaults:
 *
 * - `targets` (Array): List of target descriptors, each with `target_entity` and
 *   optionally `target_column`. Defaults to `[]`.
 * - `cardinality_min` (number): Minimum number of referenced records. Defaults to `0`.
 * - `cardinality_max` (number): Maximum number of referenced records. Defaults to `1`
 *   (single-select pointer).
 * - `filters` (Object): Structural filters applied to selection dialogs. Defaults to `{}`.
 * - `allow_new` (boolean): Whether "New" record creation is available in selection dialogs.
 *   Defaults to `false`.
 * - `allow_new_fast` (boolean): Whether "New Fast" record creation is available.
 *   Defaults to `false`.
 *
 * @param {Object} att - The attribute definition.
 * @returns {Object|null} Normalized pointer config object, or `null` if not a pointer.
 */
export function getPointerConfig(att) {
  if (!isPointerAtt(att)) return null;
  const cfg = att.pointer || {};
  return { targets: cfg.targets || [], cardinality_min: cfg.cardinality_min ?? 0, cardinality_max: cfg.cardinality_max ?? 1, filters: cfg.filters || {}, allow_new: cfg.allow_new ?? false, allow_new_fast: cfg.allow_new_fast ?? false };
}

/**
 * Validates that all pointer attributes in a relation reference existing target entities.
 * Iterates over every column; for each pointer attribute, checks every target descriptor
 * to ensure:
 *   1. The target has a `target_entity` property defined.
 *   2. The referenced entity exists in `all_entities`.
 *
 * Returns an array of structured schema-validation errors (see core/schema-validation.js)
 * rather than logging — callers (relation-builder init) aggregate and surface them in the UI.
 * Does not throw — validation is advisory and non-blocking.
 *
 * @param {string} relationName - Name of the relation being validated (used in error messages).
 * @param {string[]} columnNames - Ordered list of column names in the relation.
 * @param {Object} columns - Map of column name → attribute definition.
 * @returns {Array<Object>} Array of structured schema-validation error objects (empty when valid)
 */
export function validatePointerTargets(relationName, columnNames, columns) {
  const all_entities = getAllEntities();
  const errors = [];
  for (let i = 0; i < columnNames.length; i++) {
    const colName = columnNames[i];
    const colDef = columns[colName];
    if (!colDef || typeof colDef !== 'object') continue;
    if (!isPointerAtt(colDef)) continue;
    const cfg = getPointerConfig(colDef);
    if (!cfg || !cfg.targets) continue;
    for (const t of cfg.targets) {
      const targetEntity = t.target_entity;
      if (!targetEntity) {
        errors.push(makeSchemaError({
          code: 'pointer_no_entity', relation: relationName, attribute: colName,
          messageKey: 'relation.schema.pointer_no_entity', params: { col: colName },
          message: `Pointer "${colName}": target has no entity defined.`,
        }));
        continue;
      }
      const targetJson = all_entities[targetEntity];
      if (!targetJson) {
        errors.push(makeSchemaError({
          code: 'pointer_entity_not_found', relation: relationName, attribute: colName,
          messageKey: 'relation.schema.pointer_entity_not_found', params: { col: colName, entity: targetEntity },
          message: `Pointer "${colName}": target entity "${targetEntity}" not found in all_entities.`,
        }));
      }
    }
  }
  return errors;
}
