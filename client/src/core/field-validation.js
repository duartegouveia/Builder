// ─── Field Validation: Severity Model + Reusable Rule Library ──────────
// Complements the existing format/kind validations in `core/validation.js` with:
//   1. A three-level severity model (correction / warning / error).
//   2. A library of small, reusable, composable validator functions.
//   3. A data-driven rule engine that interprets `att.validations` descriptors
//      so business rules and cross-field (context) rules are configurable
//      from the relation schema/JSON without code changes.
//
// Design notes:
//   - Existing working validations in `core/validation.js` are NOT rewritten.
//     They are reused here and tagged with a severity, then aggregated.
//   - "Explicit errors": an unknown rule type produces a visible error result
//     instead of being silently ignored.
//   - Corrections may carry a `correctedValue`; when `applyCorrections` is on,
//     the aggregator writes it back into the row so the fix is applied on save.

import {
  validateUniqueInRelation,
  validateUniqueInMultiple,
  validateCandidateKeys,
  validateRegex,
  getNumberConfig,
  parseNumberInput,
  validateNumberValue,
  formatValidationError,
} from './validation.js';
import { isAttributeRecommended } from './constants.js';
import { validateGuid } from '../kinds/guid.js';
import { validateUlid } from '../kinds/ulid.js';
import { validateISBN } from '../kinds/isbn.js';
import { parseCreditCardValue } from '../kinds/credit-card.js';
import { validateIBAN, validateBIC, parseBankAccountValue } from '../kinds/bank-account.js';

/**
 * @constant {Object} SEVERITY
 * The three validation severity levels.
 * - `CORRECTION`: the value was (or can be) auto-fixed; informational, never blocks save.
 * - `WARNING`: the value is suspicious but allowed; surfaced to the user, never blocks save.
 * - `ERROR`: the value is invalid; blocks save.
 */
export const SEVERITY = { CORRECTION: 'correction', WARNING: 'warning', ERROR: 'error' };

const t = (k) => (window.t ? window.t(k) : k);
const tf = (k, v) => (window.tf ? window.tf(k, v) : k);

/**
 * Resolves an i18n message which may be a plain string or a `{lang: text}` object.
 * @param {string|Object} m - The message (string or i18n object).
 * @returns {string} The resolved string for the current language, with fallbacks.
 */
function resolveI18n(m) {
  if (m === null || m === undefined) return '';
  if (typeof m === 'string') return m;
  const lang = window.currentLang || 'pt';
  return m[lang] || m.en || m.pt || Object.values(m)[0] || '';
}

/**
 * Builds a normalized validation result object.
 * @param {Object} spec
 * @param {string} spec.severity - One of SEVERITY values.
 * @param {string} [spec.messageKey] - i18n key (used with `tf`/`t`).
 * @param {Object} [spec.params] - Parameters for the i18n template.
 * @param {string|Object} [spec.message] - Literal message overriding `messageKey`.
 * @param {string} [spec.field] - Column name the result applies to.
 * @param {number} [spec.colIdx] - Column index the result applies to.
 * @param {*} [spec.correctedValue] - For corrections: the suggested fixed value.
 * @returns {{severity:string, message:string, field:?string, colIdx:?number, messageKey?:string, correctedValue?:*}}
 */
function makeResult(spec) {
  let msg;
  if (spec.message !== undefined && spec.message !== null) msg = resolveI18n(spec.message);
  else if (spec.messageKey) msg = spec.params ? tf(spec.messageKey, spec.params) : t(spec.messageKey);
  else msg = '';
  const r = {
    severity: spec.severity || SEVERITY.ERROR,
    message: msg,
    field: spec.field !== undefined ? spec.field : null,
    colIdx: spec.colIdx !== undefined ? spec.colIdx : null,
  };
  if (spec.messageKey) r.messageKey = spec.messageKey;
  if (spec.correctedValue !== undefined) r.correctedValue = spec.correctedValue;
  return r;
}

/**
 * Whether a rule carries a non-empty editor-authored custom message.
 * A custom message can be a plain string or a `{lang: text}` i18n object;
 * blank strings / empty objects are treated as absent so the default message
 * (from `messageKey`) is used.
 * @param {Object} rule
 * @returns {boolean}
 */
function hasCustomMessage(rule) {
  if (!rule || rule.message === undefined || rule.message === null) return false;
  return resolveI18n(rule.message).trim() !== '';
}

/**
 * Whether a value counts as "empty" for validation purposes.
 * @param {*} v
 * @returns {boolean}
 */
function isEmpty(v) {
  if (v === null || v === undefined) return true;
  if (typeof v === 'string') return v.trim() === '';
  if (Array.isArray(v)) return v.length === 0;
  return false;
}

/**
 * Unwraps the comparable scalar of a value. Number cells are stored as
 * `{ value, error }`; this returns the inner `value` for comparison.
 * @param {*} v
 * @returns {*}
 */
function coerceComparable(v) {
  if (v && typeof v === 'object' && 'value' in v) return v.value;
  return v;
}

/**
 * Best-effort numeric coercion. Returns `null` when not a finite number.
 * @param {*} v
 * @returns {number|null}
 */
function toNumber(v) {
  v = coerceComparable(v);
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = parseFloat(v);
    return isNaN(n) ? null : n;
  }
  return null;
}

/**
 * Resolves a column index from its name within a relation state.
 * @param {Object} st
 * @param {string} name
 * @returns {number} Index or -1.
 */
function colIndexByName(st, name) {
  if (!st || !st.columnNames) return -1;
  return st.columnNames.indexOf(name);
}

/**
 * Compares two values with the given operator, numerically when both coerce
 * to numbers, otherwise lexicographically (string comparison).
 * @param {*} a
 * @param {string} op - One of '=', '==', '!=', '>', '>=', '<', '<='.
 * @param {*} b
 * @returns {boolean}
 */
function compareValues(a, op, b) {
  const na = toNumber(a);
  const nb = toNumber(b);
  const numeric = na !== null && nb !== null;
  const sa = String(coerceComparable(a));
  const sb = String(coerceComparable(b));
  switch (op) {
    case '=':
    case '==': return numeric ? na === nb : sa === sb;
    case '!=': return numeric ? na !== nb : sa !== sb;
    case '>': return numeric ? na > nb : sa > sb;
    case '>=': return numeric ? na >= nb : sa >= sb;
    case '<': return numeric ? na < nb : sa < sb;
    case '<=': return numeric ? na <= nb : sa <= sb;
    default: return true;
  }
}

/**
 * Evaluates whether a "context" condition on another field is met.
 * @param {*} value - The other field's value.
 * @param {string} op - 'not_empty' | 'empty' | comparison operator.
 * @param {*} target - Target value for comparison operators.
 * @returns {boolean}
 */
function conditionMet(value, op, target) {
  if (op === 'not_empty' || op === undefined) return !isEmpty(value);
  if (op === 'empty') return isEmpty(value);
  return compareValues(coerceComparable(value), op, target);
}

// ─── Reusable rule validators (data-driven, composable) ────────────────
// Each validator: (value, rule, ctx) => result | null
//   ctx = { st, row, colIdx, colName, label, att }
// `rule.severity` overrides the default severity per rule (where applicable).

const RULE_VALIDATORS = {
  required(value, rule, ctx) {
    if (!isEmpty(value)) return null;
    return makeResult({
      severity: rule.severity || SEVERITY.ERROR,
      messageKey: 'relation.fieldval.required', params: { field: ctx.label },
      field: ctx.colName, colIdx: ctx.colIdx,
    });
  },

  required_if(value, rule, ctx) {
    const otherIdx = colIndexByName(ctx.st, rule.field);
    if (otherIdx < 0) return null;
    if (!conditionMet(ctx.row[otherIdx], rule.op, rule.value)) return null;
    if (!isEmpty(value)) return null;
    return makeResult({
      severity: rule.severity || SEVERITY.ERROR,
      messageKey: 'relation.fieldval.required_if', params: { field: ctx.label, other: rule.field },
      field: ctx.colName, colIdx: ctx.colIdx,
    });
  },

  length(value, rule, ctx) {
    if (isEmpty(value)) return null;
    const len = String(coerceComparable(value)).length;
    if (rule.min != null && len < rule.min) {
      return makeResult({
        severity: rule.severity || SEVERITY.ERROR,
        messageKey: 'relation.fieldval.length_min', params: { field: ctx.label, min: rule.min },
        field: ctx.colName, colIdx: ctx.colIdx,
      });
    }
    if (rule.max != null && len > rule.max) {
      return makeResult({
        severity: rule.severity || SEVERITY.ERROR,
        messageKey: 'relation.fieldval.length_max', params: { field: ctx.label, max: rule.max },
        field: ctx.colName, colIdx: ctx.colIdx,
      });
    }
    return null;
  },

  range(value, rule, ctx) {
    if (isEmpty(value)) return null;
    const n = toNumber(value);
    if (n === null) return null;
    if (rule.min != null && n < rule.min) {
      return makeResult({
        severity: rule.severity || SEVERITY.ERROR,
        messageKey: 'relation.fieldval.range_min', params: { field: ctx.label, min: rule.min },
        field: ctx.colName, colIdx: ctx.colIdx,
      });
    }
    if (rule.max != null && n > rule.max) {
      return makeResult({
        severity: rule.severity || SEVERITY.ERROR,
        messageKey: 'relation.fieldval.range_max', params: { field: ctx.label, max: rule.max },
        field: ctx.colName, colIdx: ctx.colIdx,
      });
    }
    return null;
  },

  regex(value, rule, ctx) {
    if (isEmpty(value) || !rule.pattern) return null;
    let re;
    try {
      re = new RegExp(rule.pattern, rule.flags || '');
    } catch (e) {
      return makeResult({
        severity: SEVERITY.ERROR,
        messageKey: 'relation.fieldval.regex_invalid', params: { field: ctx.label, pattern: rule.pattern },
        field: ctx.colName, colIdx: ctx.colIdx,
      });
    }
    if (re.test(String(coerceComparable(value)))) return null;
    return makeResult({
      severity: rule.severity || SEVERITY.ERROR,
      messageKey: 'relation.fieldval.regex', params: { field: ctx.label, pattern: rule.pattern },
      field: ctx.colName, colIdx: ctx.colIdx,
    });
  },

  compare_field(value, rule, ctx) {
    if (isEmpty(value)) return null;
    const otherIdx = colIndexByName(ctx.st, rule.field);
    if (otherIdx < 0) return null;
    const otherVal = ctx.row[otherIdx];
    if (isEmpty(coerceComparable(otherVal))) return null;
    if (compareValues(value, rule.op || '=', otherVal)) return null;
    return makeResult({
      severity: rule.severity || SEVERITY.ERROR,
      messageKey: 'relation.fieldval.compare_field',
      params: { field: ctx.label, op: rule.op || '=', other: rule.field },
      field: ctx.colName, colIdx: ctx.colIdx,
    });
  },

  in_list(value, rule, ctx) {
    if (isEmpty(value) || !Array.isArray(rule.values)) return null;
    const v = String(coerceComparable(value));
    if (rule.values.map(String).includes(v)) return null;
    return makeResult({
      severity: rule.severity || SEVERITY.ERROR,
      messageKey: 'relation.fieldval.in_list', params: { field: ctx.label, values: rule.values.join(', ') },
      field: ctx.colName, colIdx: ctx.colIdx,
    });
  },

  not_in_list(value, rule, ctx) {
    if (isEmpty(value) || !Array.isArray(rule.values)) return null;
    const v = String(coerceComparable(value));
    if (!rule.values.map(String).includes(v)) return null;
    return makeResult({
      severity: rule.severity || SEVERITY.ERROR,
      messageKey: 'relation.fieldval.not_in_list', params: { field: ctx.label, values: rule.values.join(', ') },
      field: ctx.colName, colIdx: ctx.colIdx,
    });
  },

  // ─── Corrections (auto-fixable; severity is always CORRECTION) ───────
  trim(value, rule, ctx) {
    if (typeof value !== 'string') return null;
    let corrected = value.trim();
    if (rule.collapse) corrected = corrected.replace(/\s+/g, ' ');
    if (corrected === value) return null;
    return makeResult({
      severity: SEVERITY.CORRECTION,
      messageKey: 'relation.fieldval.trim', params: { field: ctx.label },
      field: ctx.colName, colIdx: ctx.colIdx, correctedValue: corrected,
    });
  },

  uppercase(value, rule, ctx) {
    if (typeof value !== 'string' || isEmpty(value)) return null;
    const corrected = value.toUpperCase();
    if (corrected === value) return null;
    return makeResult({
      severity: SEVERITY.CORRECTION,
      messageKey: 'relation.fieldval.uppercase', params: { field: ctx.label },
      field: ctx.colName, colIdx: ctx.colIdx, correctedValue: corrected,
    });
  },

  lowercase(value, rule, ctx) {
    if (typeof value !== 'string' || isEmpty(value)) return null;
    const corrected = value.toLowerCase();
    if (corrected === value) return null;
    return makeResult({
      severity: SEVERITY.CORRECTION,
      messageKey: 'relation.fieldval.lowercase', params: { field: ctx.label },
      field: ctx.colName, colIdx: ctx.colIdx, correctedValue: corrected,
    });
  },
};

/**
 * Returns the list of supported configurable rule types.
 * @returns {string[]}
 */
export function getSupportedRuleTypes() {
  return Object.keys(RULE_VALIDATORS);
}

/**
 * Runs the built-in format/kind/constraint validations for a single field,
 * reusing the existing functions in `core/validation.js` and tagging each
 * outcome with a severity.
 *
 * @returns {Array} Array of result objects.
 */
function evaluateBuiltinField(st, row, colIdx, value, att, type, excludeRowIdx, label, colName) {
  const out = [];
  const push = (severity, messageKey, params) =>
    out.push(makeResult({ severity, messageKey, params, field: colName, colIdx }));

  // Mandatory / recommended (presence) — complements existing label styling.
  if (att && att.mandatory && isEmpty(value) && type !== 'id') {
    push(SEVERITY.ERROR, 'relation.fieldval.required', { field: label });
  } else if (isAttributeRecommended(att) && isEmpty(value) && type !== 'id') {
    push(SEVERITY.WARNING, 'relation.fieldval.recommended', { field: label });
  }

  // Attribute-level length bounds (enforced at save, not only via HTML attrs).
  if (att && !isEmpty(value) && typeof value === 'string') {
    if (att.length_min != null && att.length_min !== '' && value.length < Number(att.length_min)) {
      push(SEVERITY.ERROR, 'relation.fieldval.length_min', { field: label, min: att.length_min });
    }
    if (att.length_max != null && att.length_max !== '' && value.length > Number(att.length_max)) {
      push(SEVERITY.ERROR, 'relation.fieldval.length_max', { field: label, max: att.length_max });
    }
  }

  // Uniqueness constraints (reused from validation.js).
  if (att && att.unique_in_relation && !validateUniqueInRelation(st, colIdx, value, excludeRowIdx)) {
    push(SEVERITY.ERROR, 'relation.unique.duplicate_value', { col: label });
  }
  if (att && att.unique_in_multiple && Array.isArray(value) && !validateUniqueInMultiple(value)) {
    push(SEVERITY.ERROR, 'relation.unique.duplicate_multi');
  }

  // Legacy per-attribute regex (reused from validation.js).
  if (att && att.validation_regex && !validateRegex(value, att.validation_regex)) {
    push(SEVERITY.ERROR, 'relation.validation.regex_fail', { pattern: att.validation_regex });
  }

  // Kind-specific format checks.
  if (type === 'guid' && value && !validateGuid(value)) push(SEVERITY.ERROR, 'relation.guid.invalid');
  if (type === 'ulid' && value && !validateUlid(value)) push(SEVERITY.ERROR, 'relation.ulid.invalid');
  if (type === 'isbn' && value && !validateISBN(String(value))) push(SEVERITY.ERROR, 'relation.isbn.invalid');

  if (type === 'credit_card' && value && typeof value === 'object') {
    const cc = parseCreditCardValue(value);
    if (cc.last4 && cc.expiry_month && cc.expiry_year) {
      const now = new Date();
      const expDate = new Date(cc.expiry_year, cc.expiry_month, 0);
      // Expired card is suspicious but the record is still valid data → warning.
      if (expDate < now) push(SEVERITY.WARNING, 'relation.credit_card.expired');
    }
  }

  if (type === 'bank_account' && value && typeof value === 'object') {
    const ba = parseBankAccountValue(value);
    if (ba.iban && !validateIBAN(ba.iban)) push(SEVERITY.ERROR, 'relation.bank_account.invalid_iban');
    if (ba.bic_swift && !validateBIC(ba.bic_swift)) push(SEVERITY.ERROR, 'relation.bank_account.invalid_bic');
  }

  // Number group / bounds checks (reused from validation.js).
  if (type === 'number' && !isEmpty(value)) {
    const cfg = getNumberConfig(att);
    let numObj = (value && typeof value === 'object' && 'value' in value)
      ? value
      : parseNumberInput(String(value), cfg);
    if (numObj && numObj.value === null) {
      out.push(makeResult({
        severity: SEVERITY.ERROR, message: formatValidationError('value_parse_error', cfg),
        field: colName, colIdx,
      }));
    } else if (numObj) {
      validateNumberValue(numObj, cfg).forEach((e) => {
        out.push(makeResult({
          severity: SEVERITY.ERROR, message: formatValidationError(e, cfg),
          field: colName, colIdx,
        }));
      });
    }
  }

  return out;
}

/**
 * Evaluates a single column: configurable `att.validations` rules first
 * (applying any corrections in place), then the built-in checks.
 */
function evaluateColumn(st, row, colIdx, ctxBase) {
  const out = [];
  const type = st.columnTypes ? st.columnTypes[colIdx] : null;
  if (type === 'id') return out;

  const att = ctxBase.getAtt(st, colIdx);
  const colName = st.columnNames[colIdx];
  const label = ctxBase.getLabel(st, colIdx) || colName;
  let value = row[colIdx];
  const ctx = { st, row, colIdx, colName, label, att };

  const rules = att && Array.isArray(att.validations) ? att.validations : [];
  for (const rule of rules) {
    if (!rule || typeof rule !== 'object' || !rule.type) continue;
    const fn = RULE_VALIDATORS[rule.type];
    if (!fn) {
      // Explicit error for an unknown/misconfigured rule (never silently ignored).
      out.push(makeResult({
        severity: SEVERITY.ERROR,
        messageKey: 'relation.fieldval.unknown_rule', params: { type: rule.type, field: label },
        field: colName, colIdx,
      }));
      continue;
    }
    const res = fn(value, rule, ctx);
    if (!res) continue;
    // Editor-authored custom message overrides the default; blank falls back.
    if (hasCustomMessage(rule)) res.message = resolveI18n(rule.message);
    out.push(res);
    if (res.severity === SEVERITY.CORRECTION && res.correctedValue !== undefined && ctxBase.applyCorrections) {
      row[colIdx] = res.correctedValue;
      value = res.correctedValue;
    }
  }

  out.push(...evaluateBuiltinField(st, row, colIdx, value, att, type, ctxBase.excludeRowIdx, label, colName));
  return out;
}

/**
 * Evaluates a single column in isolation (its configurable `att.validations`
 * rules plus the built-in checks), for live per-field validation. Unlike
 * {@link evaluateRow} it does NOT run row-level candidate-key checks and does
 * not iterate every column, so it stays responsive on blur/change.
 *
 * @param {Object} st - Relation state.
 * @param {Array} row - The row data array (used for cross-field rule context).
 * @param {number} colIdx - Column to evaluate.
 * @param {Object} [opts]
 * @param {number} [opts.excludeRowIdx] - Row index to exclude for uniqueness checks.
 * @param {Function} [opts.getAtt] - `(st, colIdx) => att`.
 * @param {Function} [opts.getLabel] - `(st, colIdx) => string` display label.
 * @param {boolean} [opts.applyCorrections=false] - Whether to write corrected values back.
 * @returns {Array} Array of result descriptors for this column.
 */
export function evaluateSingleColumn(st, row, colIdx, opts) {
  opts = opts || {};
  if (!st || !Array.isArray(st.columnNames) || colIdx < 0 || colIdx >= st.columnNames.length) {
    return [];
  }
  const ctxBase = {
    excludeRowIdx: opts.excludeRowIdx,
    getAtt: opts.getAtt || (() => null),
    getLabel: opts.getLabel || ((s, c) => (s && s.columnNames ? s.columnNames[c] : '')),
    applyCorrections: opts.applyCorrections === true,
  };
  return evaluateColumn(st, row, colIdx, ctxBase);
}

/**
 * Aggregates results into severity buckets.
 * @param {Array} results
 * @returns {{results:Array, corrections:Array, warnings:Array, errors:Array, hasErrors:boolean}}
 */
export function summarizeResults(results) {
  const corrections = results.filter((r) => r.severity === SEVERITY.CORRECTION);
  const warnings = results.filter((r) => r.severity === SEVERITY.WARNING);
  const errors = results.filter((r) => r.severity === SEVERITY.ERROR);
  return { results, corrections, warnings, errors, hasErrors: errors.length > 0 };
}

/**
 * Evaluates a whole row across all columns plus row-level constraints
 * (composite candidate keys). Corrections are applied in place to `row`
 * unless `applyCorrections` is `false`.
 *
 * @param {Object} st - Relation state.
 * @param {Array} row - The row data array (mutated for corrections).
 * @param {Object} [opts]
 * @param {number} [opts.excludeRowIdx] - Row index to exclude for uniqueness checks.
 * @param {Function} [opts.getAtt] - `(st, colIdx) => att`.
 * @param {Function} [opts.getLabel] - `(st, colIdx) => string` display label.
 * @param {boolean} [opts.applyCorrections=true] - Whether to write corrected values back.
 * @returns {{results:Array, corrections:Array, warnings:Array, errors:Array, hasErrors:boolean}}
 */
export function evaluateRow(st, row, opts) {
  opts = opts || {};
  const ctxBase = {
    excludeRowIdx: opts.excludeRowIdx,
    getAtt: opts.getAtt || (() => null),
    getLabel: opts.getLabel || ((s, c) => (s && s.columnNames ? s.columnNames[c] : '')),
    applyCorrections: opts.applyCorrections !== false,
  };
  const results = [];
  if (st && Array.isArray(st.columnNames)) {
    for (let c = 0; c < st.columnNames.length; c++) {
      results.push(...evaluateColumn(st, row, c, ctxBase));
    }
  }
  const ck = validateCandidateKeys(st, row, ctxBase.excludeRowIdx);
  if (ck) {
    results.push(makeResult({
      severity: SEVERITY.ERROR,
      messageKey: 'relation.unique.candidate_key_violation', params: { keys: ck },
    }));
  }
  return summarizeResults(results);
}
