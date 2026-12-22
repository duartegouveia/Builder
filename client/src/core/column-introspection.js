import { DEFAULT_ATT, AUDIT_ATTRIBUTE_KINDS, isAttributeRecommended } from './constants.js';
import { resolveKindType } from './kind-registry.js';

/**
 * Column & attribute introspection helpers.
 *
 * Pure, stateless utilities for reading the kind/type and attribute metadata of
 * a relation's columns. Extracted from the Relation Builder God object so the
 * introspection layer has a clear, dependency-light home. These functions hold
 * no module-level state — they operate solely on their arguments and the static
 * `ATT_KIND_MAP` / `DEFAULT_ATT` constants.
 */

/**
 * Returns the raw active kind of an attribute object, i.e. its currently
 * selected `_active_kind` or the first declared `attribute_kind`. Unlike
 * {@link resolveColumnKind}, no type mapping is applied — the returned value is
 * the kind identifier itself (e.g. 'association', 'group', 'bundle'), which is
 * what kind-level comparisons and multi-kind value lookups require.
 *
 * This is the single canonical home for the `att._active_kind ||
 * att.attribute_kind[0]` pattern that was previously copied inline across view
 * and render modules. `resolveColumnKind` builds on top of it.
 *
 * @param {object} colValue - An attribute definition object.
 * @returns {string|undefined|null} The raw active kind, or null when `colValue`
 *   is not an attribute object.
 */
export function getActiveKind(colValue) {
  if (colValue && typeof colValue === 'object' && Array.isArray(colValue.attribute_kind)) {
    return colValue._active_kind || colValue.attribute_kind[0];
  }
  return null;
}

/**
 * Resolves the effective column kind from a column definition value.
 * Handles both simple string kinds (e.g., 'string', 'int') and complex attribute objects
 * with multi-kind support via `attribute_kind` arrays.
 * @param {string|object} colValue - Column definition: either a kind string or an attribute object
 * @returns {string} The resolved kind string (e.g., 'string', 'int', 'date')
 * @note Delegates alias resolution (e.g., 'text' → 'string') to the canonical
 *       capability layer via resolveKindType.
 * @issue No validation that colValue.attribute_kind contains valid kind strings
 */
export function resolveColumnKind(colValue) {
  if (typeof colValue === 'string') return colValue;
  if (colValue && typeof colValue === 'object' && Array.isArray(colValue.attribute_kind) && colValue.attribute_kind.length > 0) {
    return resolveKindType(getActiveKind(colValue));
  }
  return 'string';
}

/**
 * Checks if a column type string represents a multi-value type (prefixed with 'multi_').
 * @param {string} type - The column type string
 * @returns {boolean} True if the type starts with 'multi_'
 */
export function isMultiType(type) {
  return typeof type === 'string' && type.startsWith('multi_');
}

/**
 * Strips the 'multi_' prefix from a multi-value type to get the base type.
 * @param {string} type - The column type string (e.g., 'multi_int')
 * @returns {string} The base type (e.g., 'int'), or the original type if not multi
 */
export function getMultiBaseType(type) {
  if (isMultiType(type)) return type.substring(6);
  return type;
}

/**
 * Determines if a column should behave as multi-value, either by type prefix or att.multiple flag.
 * @param {string} type - The column type
 * @param {object|null} att - The attribute configuration object
 * @returns {boolean} True if multi-value behavior applies
 */
export function isMultiBehavior(type, att) {
  return isMultiType(type) || (att && att.multiple === true);
}

/**
 * Checks if a column value is a full attribute object (has an attribute_kind array).
 * Distinguishes between simple string types ('int') and rich attribute definitions.
 * @param {*} colValue - The column definition value from relation.columns
 * @returns {boolean} True if the value is an attribute object
 */
export function isAttObject(colValue) {
  return colValue && typeof colValue === 'object' && Array.isArray(colValue.attribute_kind);
}

/**
 * Retrieves the attribute definition object for a column by index.
 * Returns null for simple string types or missing attributes.
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {object|null} The attribute object or null
 */
export function getAtt(st, colIdx) {
  if (!st.columnAtts) return null;
  const att = st.columnAtts[colIdx];
  if (!att || typeof att === 'string') return null;
  return att;
}

/**
 * Gets a specific property from a column's attribute, with fallback to DEFAULT_ATT.
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @param {string} prop - Property name to retrieve
 * @param {*} [fallback] - Override fallback; uses DEFAULT_ATT[prop] if not provided
 * @returns {*} The property value
 */
export function getAttProp(st, colIdx, prop, fallback) {
  const att = getAtt(st, colIdx);
  if (!att) return fallback !== undefined ? fallback : DEFAULT_ATT[prop];
  return att[prop] !== undefined ? att[prop] : (fallback !== undefined ? fallback : DEFAULT_ATT[prop]);
}

const NEW_FAST_EXCLUDED_KINDS = new Set([
  'id', 'derived', 'group', 'tabsheet', 'accordion', 'button',
  ...AUDIT_ATTRIBUTE_KINDS,
]);

/**
 * Checks whether a single attribute definition is editable and visible during
 * record creation, and therefore eligible to appear in "New Fast".
 * Excludes `id`, read-only, hidden-in-new, audit, container, button, derived,
 * and non-editable lookup attributes.
 * @param {object|string|null} att - Attribute definition object (or primitive type string)
 * @param {string} [resolvedType] - Optional pre-resolved column type token
 * @returns {boolean} True when the attribute is eligible for "New Fast"
 */
export function isAttNewFastEligible(att, resolvedType) {
  if (!att || typeof att !== 'object') {
    return resolvedType !== 'id' && !NEW_FAST_EXCLUDED_KINDS.has(resolvedType);
  }
  const type = resolvedType || resolveColumnKind(att);
  const activeKind = getActiveKind(att);
  if (NEW_FAST_EXCLUDED_KINDS.has(type) || (activeKind && NEW_FAST_EXCLUDED_KINDS.has(activeKind))) {
    return false;
  }
  if (att._rbac_hidden || att.readonly || att.visible === false || att.visible_in_new === false) {
    return false;
  }
  if (Array.isArray(att.attribute_kind)) {
    if (att.attribute_kind.includes('derived')) return false;
    if (att.attribute_kind.some(k => AUDIT_ATTRIBUTE_KINDS.includes(k))) return false;
    if (att.attribute_kind.includes('lookup') && !(att.lookup && att.lookup.editable)) return false;
  } else if (type === 'lookup' && !(att.lookup && att.lookup.editable)) {
    return false;
  }
  return true;
}

/**
 * Determines whether a relation (state or raw definition) has at least one
 * editable, visible-in-new attribute marked as `mandatory` or `recommended`
 * (including the legacy `recomended` alias).
 * @param {object|null|undefined} stateOrRelation - Relation state (`st`) or relation definition (`{ columns }`)
 * @returns {boolean} True when "New Fast" should be available for this relation
 */
export function hasNewFastEligibleAttributes(stateOrRelation) {
  if (!stateOrRelation || typeof stateOrRelation !== 'object') return false;
  if (Array.isArray(stateOrRelation.columnAtts) && stateOrRelation.columnAtts.length > 0) {
    return stateOrRelation.columnAtts.some((att, idx) => {
      if (!att || typeof att !== 'object') return false;
      if (!att.mandatory && !isAttributeRecommended(att)) return false;
      return isAttNewFastEligible(att, stateOrRelation.columnTypes?.[idx]);
    });
  }
  const columns = stateOrRelation.relation?.columns || stateOrRelation.columns;
  if (!columns || typeof columns !== 'object') return false;
  return Object.values(columns).some((colDef) => {
    if (!colDef || typeof colDef !== 'object') return false;
    if (!colDef.mandatory && !isAttributeRecommended(colDef)) return false;
    return isAttNewFastEligible(colDef);
  });
}
