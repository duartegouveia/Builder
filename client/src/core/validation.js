import { DEFAULT_NUMBER_CONFIG, OBJECT_PROPERTY_DESCRIPTOR_DEFAULTS } from './constants.js';
import { validateGuid } from '../kinds/guid.js';
import { validateUlid } from '../kinds/ulid.js';
import { validateISBN } from '../kinds/isbn.js';
import { parseCreditCardValue } from '../kinds/credit-card.js';
import { validateIBAN, validateBIC, parseBankAccountValue } from '../kinds/bank-account.js';
import { isLookupAtt, validateLookupConstraints } from './lookups.js';

const t = (k) => (typeof window !== 'undefined' && window.t ? window.t(k) : k);
const tf = (k, v) => (typeof window !== 'undefined' && window.tf ? window.tf(k, v) : k);

/**
 * Checks whether a value is unique across all rows in a relation column.
 * Compares using string coercion (`String(value)`), skipping null/undefined/empty values
 * and optionally excluding a specific row index (useful during edits).
 *
 * @param {Object} st - The relation state containing `relation.items`.
 * @param {number} colIdx - The column index to check uniqueness against.
 * @param {*} value - The value to check for uniqueness.
 * @param {number} [excludeRowIdx] - Row index to exclude from comparison (e.g., the row being edited).
 * @returns {boolean} `true` if the value is unique or empty, `false` if a duplicate exists.
 *
 * @note Uses string coercion for comparison, which means `1` and `"1"` are considered equal.
 *       This is intentional for cell-level validation but could mask type-distinct duplicates.
 */
function validateUniqueInRelation(st, colIdx, value, excludeRowIdx) {
  if (value === null || value === undefined || value === '') return true;
  const strVal = String(value);
  for (let i = 0; i < st.relation.items.length; i++) {
    if (i === excludeRowIdx) continue;
    const rowVal = st.relation.items[i][colIdx];
    if (rowVal !== null && rowVal !== undefined && String(rowVal) === strVal) return false;
  }
  return true;
}

/**
 * Validates that all values within a multi-value (array) attribute are unique.
 * Empty/null values are ignored. Uses string coercion for comparison via `Set`.
 *
 * @param {Array} values - The array of values to check for internal duplicates.
 * @returns {boolean} `true` if all non-empty values are unique or input is not an array, `false` if duplicates found.
 */
function validateUniqueInMultiple(values) {
  if (!Array.isArray(values)) return true;
  const seen = new Set();
  for (const v of values) {
    const key = String(v ?? '');
    if (key === '') continue;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

/**
 * Validates composite candidate key constraints on a row against all other rows in the relation.
 * Candidate keys are defined in `st.relation.rel_options.unique_candidate_keys` as arrays of
 * column name groups (each group having 2+ columns). A violation occurs when all columns in a
 * group match another existing row (using string comparison).
 *
 * @param {Object} st - The relation state with `relation.items`, `columnNames`, and `rel_options`.
 * @param {Array} row - The row data to validate.
 * @param {number} [excludeRowIdx] - Row index to exclude (the row being edited/inserted).
 * @returns {string|null} The comma-separated key group names if a violation is found, or `null` if valid.
 *
 * @note Silently skips key groups with fewer than 2 resolved column indices, so single-column
 *       candidate keys are not enforced here (they should use `unique_in_relation` instead).
 * @note Uses string coercion for comparison, consistent with `validateUniqueInRelation`.
 */
function validateCandidateKeys(st, row, excludeRowIdx) {
  const keys = st.relation.rel_options?.unique_candidate_keys;
  if (!keys || !Array.isArray(keys) || keys.length === 0) return null;
  for (const keyGroup of keys) {
    if (!Array.isArray(keyGroup) || keyGroup.length < 2) continue;
    const colIndices = keyGroup.map(name => st.columnNames.indexOf(name)).filter(i => i >= 0);
    if (colIndices.length < 2) continue;
    const rowVals = colIndices.map(ci => String(row[ci] ?? ''));
    for (let i = 0; i < st.relation.items.length; i++) {
      if (i === excludeRowIdx) continue;
      const other = st.relation.items[i];
      const otherVals = colIndices.map(ci => String(other[ci] ?? ''));
      if (rowVals.every((v, idx) => v === otherVals[idx])) {
        return keyGroup.join(', ');
      }
    }
  }
  return null;
}

/**
 * Validates a value against a regular expression pattern.
 * Returns `true` for empty/null values or if the pattern is empty (permissive by default).
 * Also returns `true` if the regex pattern is invalid (fails to compile), avoiding
 * validation failures due to misconfigured patterns.
 *
 * @param {*} value - The value to validate (coerced to string).
 * @param {string} pattern - The regular expression pattern string.
 * @returns {boolean} `true` if the value matches or validation is skipped, `false` if it fails.
 *
 * @note Swallows regex compilation errors silently, returning `true`. This prevents bad regex
 *       patterns from blocking data entry but could hide configuration errors.
 */
function validateRegex(value, pattern) {
  if (!pattern || value === null || value === undefined || value === '') return true;
  try {
    return new RegExp(pattern).test(String(value));
  } catch (e) {
    return true;
  }
}

/**
 * Runs all row-level validations for a relation row, collecting error messages.
 * Checks performed per column:
 * - Unique-in-relation constraint (`att.unique_in_relation`)
 * - Unique-in-multiple constraint for array values (`att.unique_in_multiple`)
 * - Custom regex validation (`att.validation_regex`)
 * - Kind-specific validations: GUID, ULID, ISBN format; credit card expiry; IBAN/BIC format
 * After column checks, validates composite candidate keys.
 *
 * @param {Object} st - The relation state.
 * @param {Array} row - The row data array to validate.
 * @param {number} [excludeRowIdx] - Row index to exclude for uniqueness checks.
 * @param {Function} getAttFn - Function `(st, colIdx) => att` to retrieve attribute config for a column.
 * @returns {string[]} Array of translated error message strings. Empty array if no errors.
 *
 * @note Skips columns with type `'id'` (auto-generated).
 * @note Credit card expiry check uses `new Date(year, month, 0)` to get last day of expiry month,
 *       which correctly handles month-end boundaries.
 * @note Does not validate required fields — that is handled elsewhere in the form submission flow.
 */
function runRowValidations(st, row, excludeRowIdx, getAttFn) {
  const errors = [];
  st.columnNames.forEach((colName, colIdx) => {
    const type = st.columnTypes[colIdx];
    if (type === 'id') return;
    const att = getAttFn(st, colIdx);
    const value = row[colIdx];
    if (att && att.unique_in_relation && !validateUniqueInRelation(st, colIdx, value, excludeRowIdx)) {
      errors.push(tf('relation.unique.duplicate_value', { col: colName }));
    }
    if (att && att.unique_in_multiple && Array.isArray(value) && !validateUniqueInMultiple(value)) {
      errors.push(t('relation.unique.duplicate_multi'));
    }
    if (att && att.validation_regex && !validateRegex(value, att.validation_regex)) {
      errors.push(tf('relation.validation.regex_fail', { pattern: att.validation_regex }));
    }
    if (type === 'guid' && value && !validateGuid(value)) {
      errors.push(t('relation.guid.invalid'));
    }
    if (type === 'ulid' && value && !validateUlid(value)) {
      errors.push(t('relation.ulid.invalid'));
    }
    if (type === 'isbn' && value && !validateISBN(String(value))) {
      errors.push(t('relation.isbn.invalid') || 'Invalid ISBN');
    }
    if (type === 'credit_card' && value && typeof value === 'object') {
      const cc = parseCreditCardValue(value);
      if (cc.last4 && cc.expiry_month && cc.expiry_year) {
        const now = new Date();
        const expDate = new Date(cc.expiry_year, cc.expiry_month, 0);
        if (expDate < now) errors.push(t('relation.credit_card.expired') || 'Card expired');
      }
    }
    if (type === 'bank_account' && value && typeof value === 'object') {
      const ba = parseBankAccountValue(value);
      if (ba.iban && !validateIBAN(ba.iban)) errors.push(t('relation.bank_account.invalid_iban') || 'Invalid IBAN');
      if (ba.bic_swift && !validateBIC(ba.bic_swift)) errors.push(t('relation.bank_account.invalid_bic') || 'Invalid BIC/SWIFT');
    }
    if (att && isLookupAtt(att)) {
      const lookupErrors = validateLookupConstraints(st, row, colIdx, att);
      for (const e of lookupErrors) errors.push(tf(e.key, e.params));
    }
  });
  const ckViolation = validateCandidateKeys(st, row, excludeRowIdx);
  if (ckViolation) {
    errors.push(tf('relation.unique.candidate_key_violation', { keys: ckViolation }));
  }
  return errors;
}

/**
 * Returns a complete number configuration by merging the attribute's `.number` sub-config
 * with `DEFAULT_NUMBER_CONFIG` defaults. If the attribute has no `.number` config, returns
 * a fresh copy of the defaults.
 *
 * @param {Object} att - The attribute configuration object.
 * @returns {Object} Merged number configuration with all default fields populated.
 */
function getNumberConfig(att) {
  if (!att || !att.number) return { ...DEFAULT_NUMBER_CONFIG };
  return { ...DEFAULT_NUMBER_CONFIG, ...att.number };
}

/**
 * Determines the default continuity (real vs integer) based on the number group prefix.
 * Groups starting with 'N' (naturals) or 'Z' (integers) default to discrete (non-continuous),
 * while all others (R, Q, C, etc.) default to continuous.
 *
 * @param {string} group - The number group identifier (e.g., 'N', 'Z', 'R', 'Q', 'C', 'R+', 'Z-').
 * @returns {boolean} `true` if the group defaults to continuous, `false` for discrete.
 */
function isNumberContinuousDefault(group) {
  if (!group) return true;
  if (group.startsWith('N') || group.startsWith('Z')) return false;
  return true;
}

/**
 * Determines whether a number config allows continuous (non-integer) values.
 * Uses the explicit `continuous` flag if set, otherwise falls back to the group-based default.
 *
 * @param {Object} cfg - The number configuration object.
 * @returns {boolean} `true` if continuous values are allowed.
 */
function isNumberContinuous(cfg) {
  if (cfg.continuous !== null && cfg.continuous !== undefined) return cfg.continuous;
  return isNumberContinuousDefault(cfg.group);
}

/**
 * Returns the active decimal and thousands separators from `window`.
 * When `window.thousandsSeparator` is not explicitly configured, it defaults to
 * the complementary separator (`'.'` when decimal is `','`, otherwise `','`),
 * while preserving explicit equal values so callers can detect and reject them.
 *
 * @returns {{ decSep: string, thousSep: string }}
 */
function getActiveNumberSeparators() {
  const w = typeof window !== 'undefined' ? window : null;
  const decSep = (w && typeof w.decimalSeparator === 'string' && w.decimalSeparator.length > 0)
    ? w.decimalSeparator
    : '.';
  const hasExplicitThous = !!(w && typeof w.thousandsSeparator === 'string' && w.thousandsSeparator.length > 0);
  const thousSep = hasExplicitThous ? w.thousandsSeparator : (decSep === ',' ? '.' : ',');
  return { decSep, thousSep };
}

function escapeRegexChar(ch) {
  return String(ch).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Returns a localized human-readable label for the given decimal separator.
 * @param {string} decSep
 * @returns {string}
 */
function getDecimalSeparatorLabel(decSep) {
  if (decSep === '.') {
    const label = t('relation.number.sep_dot');
    return label && label !== 'relation.number.sep_dot' ? label : 'dot (.)';
  }
  if (decSep === ',') {
    const label = t('relation.number.sep_comma');
    return label && label !== 'relation.number.sep_comma' ? label : 'comma (,)';
  }
  return `"${decSep}"`;
}

/**
 * Builds the localized numeric format error message referencing the active
 * decimal separator, a concrete example (`12.50` / `12,50`), and Preferences.
 * If both separators are misconfigured to the same character, returns the
 * equal-separators error instead.
 *
 * @returns {string}
 */
function formatDecimalParseError() {
  const { decSep, thousSep } = getActiveNumberSeparators();
  if (decSep === thousSep) {
    const eqMsg = t('relation.preferences.separators_equal_error');
    return eqMsg && eqMsg !== 'relation.preferences.separators_equal_error'
      ? eqMsg
      : 'Decimal and thousands separators cannot be the same.';
  }
  const sep = getDecimalSeparatorLabel(decSep);
  const example = `12${decSep}50`;
  const msg = tf('relation.number.decimal_format_error', { sep, example });
  return msg && msg !== 'relation.number.decimal_format_error'
    ? msg
    : `Invalid number: the active decimal separator is ${sep} (e.g., ${example}). You can change it in Preferences.`;
}

/**
 * Strictly validates and normalizes a locale-formatted number string into a
 * canonical JavaScript numeric string (dot decimal, no thousands separators).
 *
 * Enforces the active `window.decimalSeparator` and `window.thousandsSeparator`:
 * - Rejects equal decimal and thousands separators (`null`).
 * - Rejects ambiguous inputs such as `"12,50"` under dot decimal or `"12.50"`
 *   under comma decimal.
 * - Requires thousands separators (when present) to appear only in the integer
 *   part in strict 3-digit groups (`^\d{1,3}(?:<thous>\d{3})+$`).
 * - Rejects multiple decimal separators, non-digit fractional characters, or
 *   stray punctuation/text.
 *
 * @param {string} s - The raw number string from user input.
 * @returns {string|null} Canonical numeric string suitable for `Number()`, or `null` if invalid.
 */
function normalizeNumberStr(s) {
  if (s === null || s === undefined) return null;
  const raw = String(s).trim();
  if (!raw) return null;

  const { decSep, thousSep } = getActiveNumberSeparators();
  if (decSep === thousSep) return null;

  const signMatch = raw.match(/^([+-])?(.*)$/);
  const sign = signMatch[1] || '';
  const body = signMatch[2];
  if (!body) return null;

  const expMatch = body.match(/^(.*?)([eE][+-]?\d+)$/);
  const mantissa = expMatch ? expMatch[1] : body;
  const exp = expMatch ? expMatch[2] : '';
  if (!mantissa) return null;

  const parts = mantissa.split(decSep);
  if (parts.length > 2) return null;

  const intPart = parts[0];
  const hasDec = parts.length === 2;
  const fracPart = hasDec ? parts[1] : '';

  if (hasDec && !/^\d*$/.test(fracPart)) return null;
  if (intPart === '' && (!hasDec || fracPart.length === 0)) return null;

  let cleanInt = intPart;
  if (intPart !== '') {
    if (intPart.includes(thousSep)) {
      const groupedRe = new RegExp(`^\\d{1,3}(?:${escapeRegexChar(thousSep)}\\d{3})+$`);
      if (!groupedRe.test(intPart)) return null;
      cleanInt = intPart.split(thousSep).join('');
    } else if (!/^\d+$/.test(intPart)) {
      return null;
    }
  }

  return `${sign}${cleanInt}${hasDec ? '.' + fracPart : ''}${exp}`;
}

/**
 * Parses a number string supporting multiple bases and fraction notation.
 * Supported formats:
 * - Decimal: `"123.45"`, `"1,234.56"` (locale-aware via `normalizeNumberStr`)
 * - Fraction: `"3/4"` → 0.75
 * - Hexadecimal: `"0xFF"`, `"0xFF.8"` (with fractional hex digits)
 * - Octal: `"0o77"`, `"0o7.4"` (with fractional octal digits)
 * - Binary: `"0b1010"`, `"0b1.1"` (with fractional binary digits)
 *
 * @param {string} str - The number string to parse.
 * @returns {number|null} The parsed numeric value, or `null` if parsing fails.
 *
 * @note Fractional hex/octal/binary parsing computes digit-by-digit: each fractional digit `d`
 *       at position `i` contributes `d / base^(i+1)`.
 * @note Hex negative sign detection (`str[0] === '-'`) is applied after `0x` prefix removal,
 *       which means `-0xFF` would not be correctly handled — the sign check looks at the
 *       original string's first character, but the `parseInt(hex, 16)` on `substring(2)` would
 *       not include the sign. This is a potential bug for negative hex fractional numbers.
 * @note Octal fractional parsing does not apply the same sign handling as hex, which is inconsistent.
 */
function parseBaseNumber(str) {
  str = str.trim();
  if (!str) return null;
  if (str.includes('/')) {
    const parts = str.split('/');
    if (parts.length === 2) {
      const normNum = normalizeNumberStr(parts[0]);
      const normDen = normalizeNumberStr(parts[1]);
      if (normNum !== null && normDen !== null) {
        const num = Number(normNum);
        const den = Number(normDen);
        if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) return num / den;
      }
    }
    return null;
  }
  if (str.startsWith('0x') || str.startsWith('0X')) {
    const hex = str.substring(2);
    if (hex.includes('.')) {
      const hp = hex.split('.');
      const intPart = parseInt(hp[0] || '0', 16);
      let fracPart = 0;
      if (hp[1]) {
        for (let i = 0; i < hp[1].length; i++) {
          const d = parseInt(hp[1][i], 16);
          if (isNaN(d)) return null;
          fracPart += d / Math.pow(16, i + 1);
        }
      }
      return (str[0] === '-' ? -1 : 1) * (intPart + fracPart);
    }
    const v = parseInt(hex, 16);
    return isNaN(v) ? null : v;
  }
  if (str.startsWith('0o') || str.startsWith('0O')) {
    const oct = str.substring(2);
    if (oct.includes('.')) {
      const op = oct.split('.');
      const intPart = parseInt(op[0] || '0', 8);
      let fracPart = 0;
      if (op[1]) {
        for (let i = 0; i < op[1].length; i++) {
          const d = parseInt(op[1][i], 8);
          if (isNaN(d) || d >= 8) return null;
          fracPart += d / Math.pow(8, i + 1);
        }
      }
      return intPart + fracPart;
    }
    const v = parseInt(oct, 8);
    return isNaN(v) ? null : v;
  }
  if (str.startsWith('0b') || str.startsWith('0B')) {
    const bin = str.substring(2);
    if (bin.includes('.')) {
      const bp = bin.split('.');
      const intPart = parseInt(bp[0] || '0', 2);
      let fracPart = 0;
      if (bp[1]) {
        for (let i = 0; i < bp[1].length; i++) {
          const d = parseInt(bp[1][i], 2);
          if (isNaN(d) || d >= 2) return null;
          fracPart += d / Math.pow(2, i + 1);
        }
      }
      return intPart + fracPart;
    }
    const v = parseInt(bin, 2);
    return isNaN(v) ? null : v;
  }
  const normalized = normalizeNumberStr(str);
  if (normalized === null) return null;
  const v = Number(normalized);
  return Number.isFinite(v) ? v : null;
}

/**
 * Parses a complex number string in the form `a+bi` or `bi` or just `a`.
 * Delegates real/imaginary part parsing to `parseBaseNumber`.
 *
 * Supported formats:
 * - Pure real: `"3.14"` → `{ re: 3.14, im: 0 }`
 * - Pure imaginary: `"2i"` → `{ re: 0, im: 2 }`, `"i"` → `{ re: 0, im: 1 }`
 * - Complex: `"3+2i"` → `{ re: 3, im: 2 }`, `"3-2i"` → `{ re: 3, im: -2 }`
 *
 * @param {string} str - The complex number string.
 * @returns {{re: number, im: number}|null} Parsed complex number or `null` if parsing fails.
 *
 * @note The sign-splitting logic (`lastIndexOf('+')` / `lastIndexOf('-')`) requires `plusIdx > 0`
 *       to avoid treating a leading negative sign as the separator. This means `-3+2i` works
 *       (split at `+`), but `-3-2i` also works (split at last `-`).
 * @note When the imaginary part string is empty (e.g., `"i"` alone), it defaults to `1`,
 *       which correctly handles the mathematical convention.
 */
function parseComplexNumber(str) {
  str = str.trim();
  if (!str) return null;
  const iIdx = str.indexOf('i');
  if (iIdx === -1) {
    const v = parseBaseNumber(str);
    return v !== null ? { re: v, im: 0 } : null;
  }
  if (iIdx === str.length - 1) {
    const before = str.substring(0, iIdx).trim();
    const plusIdx = Math.max(before.lastIndexOf('+'), before.lastIndexOf('-'));
    if (plusIdx > 0) {
      const realStr = before.substring(0, plusIdx).trim();
      const imagStr = before.substring(plusIdx).trim();
      const re = parseBaseNumber(realStr);
      const im = parseBaseNumber(imagStr || '1');
      if (re !== null && im !== null) return { re, im };
    }
    const im = parseBaseNumber(before || '1');
    if (im !== null) return { re: 0, im };
  }
  return null;
}

/**
 * Parses a number input string into a structured result object, handling:
 * - Complex numbers (group 'C')
 * - Associated error/uncertainty notation (`value ± error`)
 * - Step rounding (snaps to nearest step multiple)
 * - Decimal precision clamping
 * - Fixed and percentage-based error propagation
 *
 * @param {string} inputStr - The raw input string from the user.
 * @param {Object} cfg - The number configuration object (from `getNumberConfig`).
 * @returns {{input: string, value: number|{re:number,im:number}|null, error: number|{re:number,im:number}|null}}
 *          Parsed result with the original input, numeric value, and optional error/uncertainty.
 *
 * @note The `±` separator regex (`/^(.+?)\s*(?:\+\-|\-\+)\s*(.+)$/)` uses non-greedy matching
 *       on the main part, which correctly handles values like `-3.14 ± 0.01`.
 * @note When `associated_error` is a percentage string (e.g., `"5%"`), the error is computed as
 *       `|value * percentage|`. When it's a fixed numeric string, the value is also rounded to
 *       the nearest multiple of that error (quantization), which may be unexpected.
 * @note Step rounding is applied before decimal precision, so the final value respects both
 *       constraints in sequence.
 */
function parseNumberInput(inputStr, cfg) {
  if (inputStr === null || inputStr === undefined || inputStr === '') {
    return { input: '', value: null, error: null };
  }
  const raw = String(inputStr).trim();
  if (!raw) return { input: raw, value: null, error: null };

  const isComplex = cfg && cfg.group === 'C';
  const hasAssocError = cfg && cfg.associated_error;

  let mainPart = raw;
  let errorPart = null;

  if (hasAssocError) {
    const errMatch = raw.match(/^(.+?)\s*(?:\+\-|\-\+)\s*(.+)$/);
    if (errMatch) {
      mainPart = errMatch[1].trim();
      errorPart = errMatch[2].trim();
    }
  }

  let value = null;
  let error = null;

  if (isComplex) {
    const cVal = parseComplexNumber(mainPart);
    if (cVal !== null) {
      value = cVal;
      if (errorPart) {
        const cErr = parseComplexNumber(errorPart);
        if (cErr !== null) error = cErr;
      }
    }
  } else {
    value = parseBaseNumber(mainPart);
    if (errorPart) {
      error = parseBaseNumber(errorPart);
    }
  }

  if (value !== null && hasAssocError && cfg.associated_error !== 'input') {
    if (typeof value === 'number') {
      if (cfg.associated_error.endsWith('%')) {
        const pct = parseFloat(cfg.associated_error) / 100;
        error = Math.abs(value * pct);
      } else {
        const fixedErr = parseFloat(cfg.associated_error);
        if (!isNaN(fixedErr) && fixedErr > 0) {
          error = fixedErr;
          value = Math.round(value / fixedErr) * fixedErr;
        }
      }
    }
  }

  if (value !== null && cfg) {
    if (cfg.step && typeof value === 'number') {
      value = Math.round(value / cfg.step) * cfg.step;
    }
    if (cfg.decimal_units !== null && cfg.decimal_units !== undefined && typeof value === 'number') {
      value = parseFloat(value.toFixed(cfg.decimal_units));
    }
  }

  return { input: raw, value, error };
}

/**
 * Formats a parsed number object (from `parseNumberInput`) back into a display string,
 * applying locale-specific separators and optional thousands grouping.
 * Handles both real and complex numbers, with optional `±` error display.
 *
 * @param {Object} numObj - The parsed number object `{ value, error }`.
 * @param {Object} cfg - The number configuration (decimal_units, show_thousands_separator, group).
 * @returns {string} Formatted display string, or empty string if value is null/undefined.
 *
 * @note Uses `window.decimalSeparator` and `window.thousandsSeparator` globals for locale formatting.
 * @note The `fmtComplex` inner function checks `c.re || 0` and `c.im || 0`, which means a
 *       complex value of `{ re: 0, im: 5 }` would display as `"5i"` (omitting the zero real part),
 *       which is mathematically correct shorthand.
 */
function formatNumberValue(numObj, cfg) {
  if (!numObj || numObj.value === null || numObj.value === undefined) return '';
  const isComplex = cfg && cfg.group === 'C';

  function fmtNum(v) {
    if (v === null || v === undefined) return '';
    let s;
    if (cfg && cfg.decimal_units !== null && cfg.decimal_units !== undefined) {
      s = v.toFixed(cfg.decimal_units);
    } else {
      s = String(v);
    }
    const decSep = window.decimalSeparator || '.';
    const thousSep = window.thousandsSeparator || ',';
    if (cfg && cfg.show_thousands_separator) {
      const parts = s.split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, thousSep);
      s = parts.join(decSep);
    } else if (decSep !== '.') {
      s = s.replace('.', decSep);
    }
    return s;
  }

  function fmtComplex(c) {
    if (!c || typeof c !== 'object') return fmtNum(c);
    const re = c.re || 0;
    const im = c.im || 0;
    if (im === 0) return fmtNum(re);
    if (re === 0) return fmtNum(im) + 'i';
    const sign = im >= 0 ? '+' : '';
    return fmtNum(re) + sign + fmtNum(im) + 'i';
  }

  let result;
  if (isComplex) {
    result = fmtComplex(numObj.value);
  } else {
    result = fmtNum(numObj.value);
  }

  if (numObj.error !== null && numObj.error !== undefined) {
    const errStr = isComplex ? fmtComplex(numObj.error) : fmtNum(numObj.error);
    result += ' \u00B1 ' + errStr;
  }

  // Optional presentation affixes (e.g. a currency symbol). Only applied when the
  // config explicitly carries them, so configs without these keys are unaffected.
  if (cfg && cfg.prefix) result = String(cfg.prefix) + result;
  if (cfg && cfg.suffix) result = result + String(cfg.suffix);

  return result;
}

/**
 * Validates a parsed number value against its configuration constraints.
 * Checks performed:
 * - Integer requirement for discrete groups (N, Z and variants)
 * - Natural number minimum (N: ≥1, N0: ≥0)
 * - Sign constraints from group modifiers (+, -, 0 suffixes)
 * - Min/max bounds from configuration
 *
 * @param {Object} numObj - The parsed number object `{ value, error }`.
 * @param {Object} cfg - The number configuration with `group`, `min`, `max`, `continuous` fields.
 * @returns {string[]} Array of error key strings (e.g., 'value_not_integer', 'value_below_min').
 *                     Empty array if valid.
 *
 * @note Complex numbers (group 'C') skip all validation and return an empty array.
 *       This means there's no min/max validation for complex numbers.
 * @note Group sign modifiers are parsed by checking for '+', '-', and '0' characters in the
 *       group string (e.g., 'R+' = positive reals, 'R+0' = non-negative reals, 'Z-' = negative integers).
 *       This substring matching approach could produce false positives for unusual group names
 *       containing these characters.
 */
function validateNumberValue(numObj, cfg) {
  if (!numObj || numObj.value === null) return [];
  const errors = [];
  const v = numObj.value;
  const g = cfg.group || 'R';
  const isComplex = g === 'C';

  if (isComplex) {
    return errors;
  }

  if (typeof v !== 'number') return errors;

  if (!isNumberContinuous(cfg) && !Number.isInteger(v)) {
    errors.push('value_not_integer');
  }

  if (g === 'N' && v < 1) errors.push('value_below_natural');
  if (g === 'N0' && v < 0) errors.push('value_negative');

  if (g.includes('+') && !g.includes('0') && v <= 0) errors.push('value_not_positive');
  if (g.includes('+') && g.includes('0') && v < 0) errors.push('value_negative');
  if (g.includes('-') && !g.includes('0') && v >= 0) errors.push('value_not_negative');
  if (g.includes('-') && g.includes('0') && v > 0) errors.push('value_positive');

  if (cfg.min !== null && cfg.min !== undefined && v < cfg.min) errors.push('value_below_min');
  if (cfg.max !== null && cfg.max !== undefined && v > cfg.max) errors.push('value_above_max');

  return errors;
}

/**
 * Translates a validation error key into a localized human-readable message.
 * Uses the `tf` (template format) function for errors that include parameters (min, max, group),
 * and falls back to `t('relation.number.' + errKey)` for standard error keys.
 *
 * @param {string} errKey - The error key from `validateNumberValue` (e.g., 'value_below_min').
 * @param {Object} cfg - The number configuration (used to populate template parameters).
 * @returns {string} The translated error message, or the raw key if no translation found.
 */
function formatValidationError(errKey, cfg) {
  const g = (cfg && cfg.group) || 'R';
  if (errKey === 'value_below_min') return tf('relation.number.value_below_min', { min: cfg.min });
  if (errKey === 'value_above_max') return tf('relation.number.value_above_max', { max: cfg.max });
  if (errKey === 'value_parse_error') {
    if (g === 'C') return tf('relation.number.value_parse_error', { group: g });
    return formatDecimalParseError();
  }
  if (errKey === 'value_not_continuous') return tf('relation.number.value_not_continuous', { group: g });
  return t('relation.number.' + errKey) || errKey;
}

/**
 * Generates the next auto-increment value for a number column.
 * Scans all existing rows to find the current maximum value, then returns `max + 1`.
 * Updates the attribute's `autoincrement_max` to track the last generated value.
 *
 * @param {Object} st - The relation state with `relation.items` and `columnNames`.
 * @param {number} colIdx - The column index of the number attribute.
 * @param {Function} getAttFn - Function `(st, colIdx) => att` to retrieve attribute config.
 * @returns {number|null} The next auto-increment value, or `null` if autoincrement is not enabled.
 *
 * @note Handles both wrapped number objects (`{ value: n }`) and raw numbers in cell values.
 * @note Mutates `att.number.autoincrement_max` as a side effect to persist the counter.
 *       If `att.number` doesn't exist, creates a new number config object with the counter.
 * @note The initial max comes from `cfg.autoincrement_max || 0`, so the first generated value is 1.
 * @note Does not check for gaps in the sequence — always produces `max(existing) + 1`.
 */
function getNumberAutoincrement(st, colIdx, getAttFn) {
  const att = getAttFn(st, colIdx);
  if (!att) return null;
  const cfg = getNumberConfig(att);
  if (!cfg.autoincrement) return null;
  let max = cfg.autoincrement_max || 0;
  const colName = st.columnNames[colIdx];
  if (st.relation && st.relation.items) {
    for (const row of st.relation.items) {
      const cellVal = row[colIdx];
      const numVal = (cellVal && typeof cellVal === 'object' && cellVal.value !== undefined) ? cellVal.value : (typeof cellVal === 'number' ? cellVal : null);
      if (numVal !== null && typeof numVal === 'number' && numVal > max) max = numVal;
    }
  }
  const next = max + 1;
  if (att.number) att.number.autoincrement_max = next;
  else att.number = { ...DEFAULT_NUMBER_CONFIG, autoincrement_max: next };
  return next;
}

/**
 * Checks whether a column at the given index is a number-kind attribute.
 *
 * @param {number} colIdx - The column index.
 * @param {Object} st - The relation state with `columnTypes`.
 * @returns {boolean} `true` if the column type is `'number'`.
 */
function isNumberAttColumn(colIdx, st) {
  if (!st || colIdx < 0) return false;
  const type = st.columnTypes ? st.columnTypes[colIdx] : null;
  return type === 'number';
}

/**
 * Returns a complete object property descriptor configuration by merging the attribute's
 * `.object` sub-config with `OBJECT_PROPERTY_DESCRIPTOR_DEFAULTS`.
 *
 * @param {Object} att - The attribute configuration object.
 * @returns {Object} Merged object configuration with all default fields populated.
 */
function getObjectConfig(att) {
  if (!att || !att.object) return { ...OBJECT_PROPERTY_DESCRIPTOR_DEFAULTS };
  return { ...OBJECT_PROPERTY_DESCRIPTOR_DEFAULTS, ...att.object };
}

/**
 * Validates an object-type attribute value against its property descriptor configuration.
 * Checks performed:
 * - Maximum nesting depth enforcement
 * - Required property presence (in `key_mode: 'fixed'` mode)
 * - Unknown property detection (in `key_mode: 'fixed'` mode)
 * - JSON primitive value constraint (`value_constraint: 'json_primitive'`)
 *
 * @param {*} value - The object value to validate.
 * @param {Object} objectConfig - The object property descriptor configuration.
 * @param {number} [depth=0] - Current recursion depth (for nested object validation).
 * @returns {Array<{path: string, message: string}>} Array of validation errors with path and message.
 *
 * @note Returns an empty array for non-object or array values without reporting an error,
 *       which means passing an array or primitive to an object field silently passes validation.
 * @note The `depth` parameter is accepted but recursive validation into nested objects is not
 *       actually implemented — only the top-level object properties are checked. The depth guard
 *       only prevents entry at excessive depth but doesn't recurse into sub-objects.
 * @note The `json_primitive` constraint allows `null`, `string`, `number`, and `boolean` but
 *       rejects nested objects and arrays, which is correct for flat JSON structures.
 */
function validateObjectValue(value, objectConfig, depth) {
  depth = depth || 0;
  const errors = [];
  if (!value || typeof value !== 'object' || Array.isArray(value)) return errors;
  const config = objectConfig || OBJECT_PROPERTY_DESCRIPTOR_DEFAULTS;
  if (depth > (config.max_depth || 3)) {
    errors.push({ path: '', message: window.tf ? window.tf('relation.object.error_max_depth', { max: config.max_depth || 3 }) : 'Maximum depth exceeded' });
    return errors;
  }
  if (config.key_mode === 'fixed' && config.properties) {
    config.properties.forEach(prop => {
      if (prop.required && (value[prop.key] === undefined || value[prop.key] === null || value[prop.key] === '')) {
        errors.push({ path: prop.key, message: window.tf ? window.tf('relation.object.error_required_key', { key: prop.key }) : 'Required property missing: ' + prop.key });
      }
    });
    Object.keys(value).forEach(key => {
      if (!config.properties.find(p => p.key === key)) {
        errors.push({ path: key, message: window.tf ? window.tf('relation.object.error_unknown_key', { key: key }) : 'Unknown key: ' + key });
      }
    });
  }
  if (config.value_constraint === 'json_primitive') {
    Object.entries(value).forEach(([key, val]) => {
      if (val !== null && typeof val !== 'string' && typeof val !== 'number' && typeof val !== 'boolean') {
        errors.push({ path: key, message: window.t ? window.t('relation.object.error_invalid_json') : 'Not a valid JSON primitive' });
      }
    });
  }
  return errors;
}

export {
  validateUniqueInRelation,
  validateUniqueInMultiple,
  validateCandidateKeys,
  validateRegex,
  runRowValidations,
  getNumberConfig,
  isNumberContinuousDefault,
  isNumberContinuous,
  getActiveNumberSeparators,
  getDecimalSeparatorLabel,
  formatDecimalParseError,
  normalizeNumberStr,
  parseBaseNumber,
  parseComplexNumber,
  parseNumberInput,
  formatNumberValue,
  validateNumberValue,
  formatValidationError,
  getNumberAutoincrement,
  isNumberAttColumn,
  getObjectConfig,
  validateObjectValue
};
