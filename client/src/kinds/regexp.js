// ─── Regular Expression Utilities ────────────────────────────────────────────
// File: kinds/regexp.js (16 lines)
// Purpose: RegExp pattern validation and testing utilities.
// Pattern: Pure utility functions with no dependencies. Uses native RegExp constructor.
// Inspection notes:
//   - validateRegExpPattern: JSDoc declares return type as {valid, error?} but actually
//     returns boolean (true/false). This is a documentation/contract inconsistency but
//     callers likely just use truthy checks so it works in practice.
//   - testRegExpPattern: JSDoc declares return type with `groups` but actual return uses
//     `match` (boolean) not `matches`. Return shape is {match, groups} on success or
//     {match, error} on failure — inconsistent with JSDoc but internally consistent.
//     Uses String.match() which returns null on no match — groups can be null.
//     The `flags` parameter defaults to empty string if falsy — correct behavior.
// No critical bugs. Minor JSDoc/contract inconsistencies noted above.

/** Validates a regular expression pattern string by attempting to construct a RegExp.
 * @param {string} pattern - The regex pattern to validate
 * @returns {boolean} True if pattern compiles without error, false otherwise */
export function validateRegExpPattern(pattern) {
  try { new RegExp(pattern); return true; } catch (e) { return false; }
}

/** Tests a regex pattern against a string with optional flags.
 * @param {string} pattern - The regex pattern to test
 * @param {string} flags - RegExp flags (e.g. 'gi'); defaults to '' if falsy
 * @param {string} testString - The string to test against
 * @returns {{match: boolean, groups?: Array|null, error?: string}} Test results:
 *   - match: whether the pattern matches the test string
 *   - groups: match groups from String.match(), or null if no match
 *   - error: present only if pattern/flags are invalid */
export function testRegExpPattern(pattern, flags, testString) {
  try {
    const re = new RegExp(pattern, flags || '');
    return { match: re.test(testString), groups: testString.match(re) };
  } catch (e) {
    return { match: false, error: e.message };
  }
}
