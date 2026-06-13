/**
 * @module conditional-format
 * @description Conditional (color-coded) formatting condition matcher for Relation Builder cells.
 *
 * A formatting rule is `{ condition, style }`. The view layer resolves a cell's value
 * (for derived/calculated columns this is the COMPUTED value from
 * `core/derived.js#resolveDerivedCell`) and asks this matcher whether the value satisfies
 * the rule's condition before applying the rule's style (color, background, data bar, icon).
 *
 * Extracted from relation-builder.js (which has no exports) so the production matcher can be
 * imported both by relation-builder.js (identical name → zero call-site churn) and by tests.
 *
 * The only cross-module dependency is `hasActiveFilter` (used by the `activeFilter` condition),
 * injected via `setConditionalFormatDeps` to avoid a circular import with column-menu.js.
 */

/** @type {Object} Injected dependencies. */
let _deps = {};

/**
 * @function setConditionalFormatDeps
 * @description Registers cross-module dependencies used by the formatting matcher.
 * @param {Object} deps - { hasActiveFilter }
 */
export function setConditionalFormatDeps(deps) {
  _deps = { ..._deps, ...deps };
}

/**
 * @function matchesFormattingCondition
 * @description Evaluates whether a cell value matches a conditional formatting rule.
 * Supports: equals, gt, gte, lt, lte, isNull, isNotNull, contains, and activeFilter.
 * All numeric comparisons are sequential (multiple conditions AND together).
 * @param {*} value - The cell value (for derived columns, the resolved computed value)
 * @param {object} condition - The condition object with comparison operators
 * @param {string} type - Column type (currently unused but available for type-specific logic)
 * @returns {boolean} True if the value matches the condition
 */
export function matchesFormattingCondition(value, condition, type) {
  if (condition.activeFilter) return _deps.hasActiveFilter ? _deps.hasActiveFilter() : false;
  if (condition.equals !== undefined) return value === condition.equals;
  if (condition.gt !== undefined && value <= condition.gt) return false;
  if (condition.gte !== undefined && value < condition.gte) return false;
  if (condition.lt !== undefined && value >= condition.lt) return false;
  if (condition.lte !== undefined && value > condition.lte) return false;
  if (condition.isNull) return value === null || value === undefined;
  if (condition.isNotNull) return value !== null && value !== undefined;
  if (condition.contains && typeof value === 'string') {
    return value.toLowerCase().includes(condition.contains.toLowerCase());
  }
  return true;
}
