// ─── Regular Expression Utilities ────────────────────────────────────────────
/** Validates a regular expression pattern string. @param {string} pattern @returns {{valid: boolean, error?: string}} */
export function validateRegExpPattern(pattern) {
  try { new RegExp(pattern); return true; } catch (e) { return false; }
}

/** Tests a regex pattern against a string with given flags. @param {string} pattern @param {string} flags @param {string} testString @returns {{matches: boolean, groups?: Array}} */
export function testRegExpPattern(pattern, flags, testString) {
  try {
    const re = new RegExp(pattern, flags || '');
    return { match: re.test(testString), groups: testString.match(re) };
  } catch (e) {
    return { match: false, error: e.message };
  }
}

