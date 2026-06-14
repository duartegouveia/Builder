// ─── Utility Functions ────────────────────────────────────────────────

import { ALL_LANGUAGES } from './constants.js';
import { getActiveKind } from './column-introspection.js';

/**
 * Checks whether an object is an i18n (internationalization) translation object.
 * An i18n object has only 2-character language code keys (e.g. 'en', 'pt', 'fr')
 * that are all present in the ALL_LANGUAGES dictionary.
 *
 * @param {*} obj - The value to test.
 * @returns {boolean} `true` if `obj` is a non-empty plain object whose every key
 *   is a 2-char language code found in ALL_LANGUAGES; `false` otherwise.
 *
 * Edge cases:
 *  - Returns false for null, undefined, primitives, arrays, and empty objects.
 *  - Only validates key format/membership; does not check value types.
 */
export function isI18nObject(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const keys = Object.keys(obj);
  if (keys.length === 0) return false;
  return keys.every(k => k.length === 2 && ALL_LANGUAGES[k] !== undefined);
}

/**
 * Escapes a string for safe insertion into HTML content using the browser's
 * built-in DOM text-content-to-innerHTML conversion (XSS-safe).
 *
 * @param {*} text - The value to escape. Coerced to string via `String()`.
 * @returns {string} HTML-escaped string, or empty string if input is null/undefined.
 *
 * Pattern: Uses a temporary DOM element — sets `textContent` (which is safe from
 * injection) then reads back `innerHTML` (which contains escaped entities).
 * Note: Requires a DOM environment; will throw in non-browser contexts (e.g. Node.js).
 */
export function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  const str = String(text);
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/**
 * Wires keyboard activation onto a custom element styled as a button
 * (i.e. a `<span>`/`<div>` carrying `role="button"` + `tabindex="0"`).
 *
 * Native `<button>`/`<a>` elements fire click on Enter/Space for free; custom
 * elements do not, so keyboard and screen-reader users can't activate them
 * unless we translate Enter/Space into the same action a mouse click triggers.
 * Space is `preventDefault`ed to stop the page from scrolling on activation.
 *
 * @param {HTMLElement} el - The focusable, button-styled element.
 * @param {(event: KeyboardEvent) => void} handler - Same callback used for click.
 */
export function activateOnKeyboard(el, handler) {
  if (!el) return;
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      handler(e);
    }
  });
}

/**
 * Escapes a string for safe use inside HTML attribute values.
 * Replaces `&`, `"`, `<`, and `>` with their corresponding HTML entities.
 *
 * @param {*} text - The value to escape. Coerced to string via `String()`.
 * @returns {string} Attribute-safe escaped string, or empty string if null/undefined.
 *
 * Note: Does not escape single quotes (`'`). If attributes are single-quoted,
 * this could allow injection — however the codebase consistently uses double quotes.
 */
export function escapeAttr(text) {
  if (text === null || text === undefined) return '';
  return String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Computes the relative luminance of a hex colour following the WCAG 2.x specification
 * (W3C formula based on sRGB linearization and ITU-R BT.709 coefficients).
 *
 * @param {string} hexColor - A hex colour string, with or without leading '#'
 *   (e.g. '#ff8800' or 'ff8800'). Must be 6 hex digits (no shorthand '#f80').
 * @returns {number} Relative luminance in the range [0, 1], where 0 is black and 1 is white.
 *
 * Edge cases / issues:
 *  - Does not validate input format; passing shorthand hex (3 digits), named colours,
 *    or non-hex strings will produce incorrect results without error.
 *  - Uses `substr` (deprecated); `substring` would be more future-proof.
 */
export function getRelativeLuminance(hexColor) {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16) / 255;
  const g = parseInt(hex.substr(2, 2), 16) / 255;
  const b = parseInt(hex.substr(4, 2), 16) / 255;

  const rLin = r <= 0.04045 ? r / 12.92 : Math.pow((r + 0.055) / 1.055, 2.4);
  const gLin = g <= 0.04045 ? g / 12.92 : Math.pow((g + 0.055) / 1.055, 2.4);
  const bLin = b <= 0.04045 ? b / 12.92 : Math.pow((b + 0.055) / 1.055, 2.4);

  return 0.2126 * rLin + 0.7152 * gLin + 0.0722 * bLin;
}

/**
 * Computes the WCAG 2.x contrast ratio between two hex colours.
 * The ratio ranges from 1:1 (identical) to 21:1 (black vs white).
 *
 * @param {string} hexColor - First hex colour (e.g. '#ffffff').
 * @param {string} textColor - Second hex colour (e.g. '#000000').
 * @returns {number} Contrast ratio ≥ 1. WCAG AA requires ≥ 4.5 for normal text.
 *
 * Note: No input validation — delegates to `getRelativeLuminance` which also
 * does not validate. Invalid hex strings will produce NaN-based results silently.
 */
export function getWcagContrastRatio(hexColor, textColor) {
  const l1 = getRelativeLuminance(hexColor);
  const l2 = getRelativeLuminance(textColor);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Determines the best text colour (black or white) for readability on a given
 * background colour, based on WCAG contrast ratio comparison.
 *
 * @param {string} hexColor - Background hex colour (e.g. '#3366cc'). Must start with '#'.
 * @returns {string|null} '#ffffff' or '#000000', whichever has higher contrast
 *   against the background. Returns `null` if input is falsy or doesn't start with '#'.
 *
 * Note: The luminance constants (1.0 for white, 0.0 for black) are hardcoded
 * rather than computed, which is correct since those are the exact luminance values.
 */
export function getContrastTextColor(hexColor) {
  if (!hexColor || !hexColor.startsWith('#')) return null;

  const bgLum = getRelativeLuminance(hexColor);
  const whiteLum = 1.0;
  const blackLum = 0.0;

  const contrastWithWhite = (Math.max(bgLum, whiteLum) + 0.05) / (Math.min(bgLum, whiteLum) + 0.05);
  const contrastWithBlack = (Math.max(bgLum, blackLum) + 0.05) / (Math.min(bgLum, blackLum) + 0.05);

  return contrastWithWhite > contrastWithBlack ? '#ffffff' : '#000000';
}

/**
 * Computes a percentile value from a pre-sorted numeric array using linear
 * interpolation between the two nearest ranked values.
 *
 * @param {number[]} sortedArr - Array of numbers sorted in ascending order.
 *   Caller is responsible for ensuring correct sort order.
 * @param {number} p - Percentile as a fraction in [0, 1] (e.g. 0.25 for Q1, 0.5 for median).
 * @returns {number|null} The interpolated percentile value, or `null` if array is empty/falsy.
 *
 * Algorithm: Uses the "exclusive" percentile method — position = (n-1) * p,
 * then linearly interpolates between floor and ceil positions.
 *
 * Edge cases:
 *  - Does not validate that `p` is within [0, 1]; out-of-range values will
 *    access out-of-bounds indices producing `undefined`-based NaN results.
 *  - Does not verify the array is actually sorted; unsorted input yields incorrect results silently.
 */
export function computeQuartile(sortedArr, p) {
  if (!sortedArr || sortedArr.length === 0) return null;
  if (sortedArr.length === 1) return sortedArr[0];
  
  const pos = (sortedArr.length - 1) * p;
  const lower = Math.floor(pos);
  const upper = Math.ceil(pos);
  const fraction = pos - lower;
  
  if (lower === upper) return sortedArr[lower];
  return sortedArr[lower] + fraction * (sortedArr[upper] - sortedArr[lower]);
}

/**
 * Generates a short random unique identifier for a relation instance.
 * Format: 'r' prefix followed by 9 random base-36 alphanumeric characters.
 *
 * @returns {string} A UID string like 'r4k7x2m9p1'.
 *
 * Note: Uses `Math.random()` which is not cryptographically secure and has a
 * limited entropy pool. Collision probability is low but non-zero for large datasets.
 * Uses deprecated `substr`; `substring` would be more future-proof.
 */
export function generateUID() {
  return 'r' + Math.random().toString(36).substr(2, 9);
}

/**
 * Resolves the single-item display mode from a raw configuration value.
 * Handles both array format (picks first element) and string format.
 *
 * @param {string|string[]|null|undefined} raw - The raw single_item_mode config value.
 *   May be a string, an array of strings, or falsy.
 * @returns {string} The resolved mode string, defaulting to 'dialog' if empty/falsy.
 *
 * Pattern: Defensive normalization — callers may store this as either a string
 * or a single-element array depending on how options were configured.
 */
export function resolveSingleItemMode(raw) {
  if (Array.isArray(raw)) return raw[0] || 'dialog';
  return raw || 'dialog';
}

/**
 * Appends an operation log entry to the relation's audit log array.
 * Each entry is timestamped with the current ISO datetime and tagged with
 * `pot: 'relation_op'`.
 *
 * @param {Object} st - The relation state object.
 * @param {Object} st.relation - The relation data object; `.log` array will be
 *   created if it does not exist.
 * @param {Object} op - The operation descriptor to log (spread into the entry).
 *
 * Note: Mutates `st.relation` directly. No size limit or rotation — log array
 * grows unbounded over the session lifetime.
 */
export function logOperation(st, op) {
  if (!st.relation.log) st.relation.log = [];
  st.relation.log.push({ pot: 'relation_op', timestamp: new Date().toISOString(), ...op });
}

/**
 * Converts a row array into a keyed record object using the relation's column names.
 * Maps each positional value `row[i]` to its corresponding column name `st.columnNames[i]`.
 *
 * @param {Object} st - The relation state object.
 * @param {string[]} st.columnNames - Ordered array of column names.
 * @param {Array} row - A row array whose indices correspond to `st.columnNames`.
 * @returns {Object} A plain object with column names as keys and row values as values.
 *
 * Note: If `row` has fewer elements than `columnNames`, trailing keys will be `undefined`.
 * If `row` has more elements, extras are silently ignored.
 */
export function buildRowRecord(st, row) {
  const record = {};
  st.columnNames.forEach((name, i) => {
    record[name] = row[i];
  });
  return record;
}

/**
 * Extracts the ID value from a row array by finding the column whose type is 'id'.
 *
 * @param {Object} st - The relation state object.
 * @param {string[]} st.columnTypes - Array of column type strings (e.g. 'id', 'string').
 * @param {Array} row - A row array corresponding to the relation's columns.
 * @returns {*|null} The value at the 'id' column position, or `null` if no 'id' column exists.
 *
 * Note: Uses `findIndex` on every call — O(n) per invocation. For performance-critical
 * loops, caching the id column index would be more efficient.
 */
export function getRowId(st, row) {
  const idColIdx = st.columnTypes.findIndex(t => t === 'id');
  return idColIdx !== -1 ? row[idColIdx] : null;
}

/**
 * Retrieves the ID value for a row at a given index in the relation's items array.
 * Convenience wrapper around `getRowId` that resolves the row by index first.
 *
 * @param {Object} st - The relation state object.
 * @param {number} rowIdx - Zero-based index into `st.relation.items`.
 * @returns {*|null} The row's ID value, or `null` if the row index is out of bounds
 *   or no 'id' column exists.
 */
export function getRowIdByIdx(st, rowIdx) {
  const row = st.relation.items[rowIdx];
  return row ? getRowId(st, row) : null;
}

/**
 * Resolves group dynamic_items for all group-kind columns in the relation.
 * Performs a two-pass scan over the relation's columns:
 *
 * Pass 1 — Clears `dynamic_items` on every column whose active kind is 'group',
 *   ensuring a clean slate for re-initialization.
 * Pass 2 — For every column with a non-empty `in_group` reference, looks up the
 *   target group column and appends the referencing column's name to the group's
 *   `dynamic_items` array. This builds the ordered membership list.
 *
 * @param {Object} st - The relation state object.
 * @param {Object} st.relation - The relation data containing `.columns`.
 * @param {string[]} st.columnNames - Ordered array of column names.
 *
 * Supports nested groups: if a group att itself has `in_group` pointing to another
 * group, it will be added to the parent group's `dynamic_items`.
 * Self-references (`in_group` pointing to the column's own name) are skipped.
 *
 * Mutates column definitions in `st.relation.columns` directly.
 * Silently skips invalid references (non-existent target, non-group target).
 * Initializes missing `.group` sub-config with default `{ orientation: 'horizontal', dynamic_items: [] }`.
 */
export function resolveGroupDynamicItems(st) {
  var cols = st.relation ? st.relation.columns : null;
  if (!cols) return;
  var names = st.columnNames;
  if (!names) return;
  var CONTAINERS = ['group', 'tabsheet', 'accordion'];
  for (var i = 0; i < names.length; i++) {
    var colDef = cols[names[i]];
    if (!colDef || typeof colDef !== 'object') continue;
    var kinds = colDef.attribute_kind;
    if (!Array.isArray(kinds)) continue;
    var activeKind = getActiveKind(colDef);
    if (CONTAINERS.indexOf(activeKind) !== -1) {
      if (!colDef[activeKind] || typeof colDef[activeKind] !== 'object') colDef[activeKind] = {};
      colDef[activeKind].dynamic_items = [];
    }
  }
  for (var i = 0; i < names.length; i++) {
    var colDef = cols[names[i]];
    if (!colDef || typeof colDef !== 'object') continue;
    var inGroup = colDef.in_group;
    if (!inGroup || typeof inGroup !== 'string' || inGroup === '') continue;
    var targetDef = cols[inGroup];
    if (!targetDef || typeof targetDef !== 'object') continue;
    var targetKinds = targetDef.attribute_kind;
    if (!Array.isArray(targetKinds)) continue;
    var targetActiveKind = getActiveKind(targetDef);
    if (CONTAINERS.indexOf(targetActiveKind) === -1) continue;
    if (inGroup === names[i]) continue;
    if (!targetDef[targetActiveKind] || typeof targetDef[targetActiveKind] !== 'object') targetDef[targetActiveKind] = {};
    if (!Array.isArray(targetDef[targetActiveKind].dynamic_items)) targetDef[targetActiveKind].dynamic_items = [];
    targetDef[targetActiveKind].dynamic_items.push(names[i]);
  }
}
