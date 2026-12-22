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

function finiteNumber(value) {
  if (typeof value === 'string' && value.trim() !== '') value = Number(value);
  return Number.isFinite(value) ? value : NaN;
}

/**
 * @function matchesFormattingCondition
 * @description Evaluates whether a cell value matches a conditional formatting rule.
 * Supports: equals, gt, gte, lt, lte, isNull, isNotNull, contains, and activeFilter.
 * All numeric comparisons are sequential (multiple conditions AND together).
 * @param {*} value - The cell value (for derived columns, the resolved computed value)
 * @param {object} condition - The condition object with comparison operators
 * @param {string} type - Resolved presentation type
 * @returns {boolean} True if the value matches the condition
 */
export function matchesFormattingCondition(value, condition, type) {
  if (condition.activeFilter) return _deps.hasActiveFilter ? _deps.hasActiveFilter() : false;
  if (condition.isNull) return value == null;
  if (condition.isNotNull) return value != null;
  if (condition.equals !== undefined) return value === condition.equals;
  const { gt, gte, lt, lte, contains } = condition;
  if (gt !== undefined || gte !== undefined || lt !== undefined || lte !== undefined) {
    if (value == null) return false;
    const numeric = ['int', 'float', 'range', 'number'].includes(type);
    const raw = type === 'number' && typeof value === 'object' ? value.value : value;
    const comparable = numeric ? finiteNumber(raw) : raw;
    const bound = limit => numeric ? finiteNumber(limit) : limit;
    // Require positive matches: invalid numbers (NaN) satisfy no bound.
    if (gt !== undefined && !(comparable > bound(gt))) return false;
    if (gte !== undefined && !(comparable >= bound(gte))) return false;
    if (lt !== undefined && !(comparable < bound(lt))) return false;
    if (lte !== undefined && !(comparable <= bound(lte))) return false;
  }
  if (contains !== undefined) {
    return typeof value === 'string' && typeof contains === 'string'
      && value.toLowerCase().includes(contains.toLowerCase());
  }
  return true;
}
