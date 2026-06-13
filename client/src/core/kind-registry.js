import { ATT_KIND_MAP, CONTAINER_KINDS, NUMERIC_EXPRESSION_KINDS, PROPOSITION_KINDS, SET_KINDS } from './constants.js';
import { generateGuid, validateGuid, formatGuidValue } from '../kinds/guid.js';
import { generateUlid, validateUlid, formatUlidValue, ulidTimestamp } from '../kinds/ulid.js';
import { detectCardNetwork, validateLuhn, formatCardNumber, maskCardNumber, parseCreditCardValue } from '../kinds/credit-card.js';
import { validateIBAN, formatIBAN, getIBANCountry, validateBIC, parseBIC, deriveBankName, parseBankAccountValue } from '../kinds/bank-account.js';
import { validateISBN, isbn10to13, isbn13to10, formatISBN, getISBNBookstoreLinks } from '../kinds/isbn.js';
import { validateRegExpPattern, testRegExpPattern } from '../kinds/regexp.js';
import { generateFid, validateFid, parseFidValue, getDefaultFidConfig } from '../kinds/fid.js';

/**
 * Central registry mapping kind names to their operation definitions.
 * Uses the Service Locator pattern: kinds register themselves at module load time,
 * and consumers look up kind-specific operations (validate, format, parse, generate, etc.)
 * by name at runtime.
 *
 * Note: Only specialized kinds with custom logic are registered here (guid, ulid,
 * credit_card, bank_account, isbn, regular_expression, fid). Standard kinds like
 * 'string', 'number', 'date', etc. are handled directly by rendering/validation code
 * and do not appear in this registry.
 *
 * @type {Object.<string, Object>}
 */
const KIND_REGISTRY = {};

/**
 * Registers a kind definition in the registry.
 *
 * Each definition is a plain object whose keys are method names (e.g. validate,
 * format, parse, generate, render) and values are the corresponding functions.
 * If a kind with the same name is registered twice, the later registration
 * silently overwrites the earlier one — no warning is emitted.
 *
 * @param {string} name - Kind identifier (e.g. 'guid', 'credit_card').
 * @param {Object} definition - Map of operation names to functions.
 *   Typical keys: validate, format, parse, generate, detect, mask, test, getDefaultConfig.
 */
function registerKind(name, definition) {
  KIND_REGISTRY[name] = definition;
}

/**
 * Returns the full kind definition object for a given kind name, or null if the
 * kind is not registered.
 *
 * Callers should null-check before accessing methods on the returned object.
 *
 * @param {string} name - Kind identifier.
 * @returns {Object|null} The kind definition, or null if not found.
 */
function getKind(name) {
  return KIND_REGISTRY[name] || null;
}

/**
 * Returns a specific method from a kind's definition, or null if the kind is
 * not registered or the method does not exist on it.
 *
 * Provides a safe one-step lookup that avoids the need for callers to
 * null-check both the kind and the method separately.
 *
 * @param {string} name - Kind identifier (e.g. 'isbn').
 * @param {string} method - Method name (e.g. 'validate', 'format').
 * @returns {Function|null} The requested function, or null.
 */
function getKindMethod(name, method) {
  const kind = KIND_REGISTRY[name];
  return kind && kind[method] ? kind[method] : null;
}

registerKind('guid', {
  validate: validateGuid,
  format: formatGuidValue,
  generate: generateGuid,
});

registerKind('ulid', {
  validate: validateUlid,
  format: formatUlidValue,
  generate: generateUlid,
  parse: (value) => ({ value, timestamp: ulidTimestamp(value) }),
});

registerKind('credit_card', {
  validate: (value) => {
    const parsed = parseCreditCardValue(value);
    if (!parsed || !parsed.pan) return false;
    return validateLuhn(parsed.pan);
  },
  format: formatCardNumber,
  parse: parseCreditCardValue,
  detect: detectCardNetwork,
  mask: maskCardNumber,
});

registerKind('bank_account', {
  validate: (value) => {
    const parsed = parseBankAccountValue(value);
    if (!parsed) return false;
    if (parsed.iban) return validateIBAN(parsed.iban);
    return true;
  },
  format: (value) => {
    const parsed = parseBankAccountValue(value);
    if (parsed && parsed.iban) return formatIBAN(parsed.iban);
    return String(value);
  },
  parse: parseBankAccountValue,
});

registerKind('isbn', {
  validate: validateISBN,
  format: formatISBN,
  convert10to13: isbn10to13,
  convert13to10: isbn13to10,
  getBookstoreLinks: getISBNBookstoreLinks,
});

registerKind('regular_expression', {
  validate: validateRegExpPattern,
  test: testRegExpPattern,
});

registerKind('fid', {
  validate: validateFid,
  generate: generateFid,
  parse: parseFidValue,
  getDefaultConfig: getDefaultFidConfig,
});

/**
 * @constant {Set<string>} AUDIT_KINDS
 * Audit kinds whose values are written by the system, never edited by the user.
 */
const AUDIT_KINDS = new Set(['created_by', 'last_modified_by', 'created_when', 'last_modified_when']);

/**
 * @constant {Set<string>} NON_EDITABLE_KINDS
 * Kinds that are rendered but never produce a directly-editable data input:
 * layout containers (group/tabsheet/accordion), action buttons, and audit fields.
 */
const NON_EDITABLE_KINDS = new Set([...CONTAINER_KINDS, 'button', ...AUDIT_KINDS, 'lookup', 'derived']);

/**
 * @constant {Set<string>} EXPRESSION_KINDS
 * Union of all kinds that represent a computable expression tree (numeric, logical,
 * set-theoretic). These advertise the `calculate` capability.
 */
const EXPRESSION_KINDS = new Set([...NUMERIC_EXPRESSION_KINDS, ...PROPOSITION_KINDS, ...SET_KINDS]);

/**
 * @constant {Set<string>} VALIDATABLE_TYPES
 * Internal type tokens (resolved via ATT_KIND_MAP) that carry built-in value validation
 * beyond what a registered kind definition provides (see core/validation.js and
 * core/field-validation.js).
 */
const VALIDATABLE_TYPES = new Set(['number', 'email', 'tel', 'url', 'i18n', 'object', 'bundle']);

/**
 * Returns the full list of registered kind identifiers (the canonical kind enumeration).
 * @returns {string[]} All kind keys from ATT_KIND_MAP.
 */
function getAllKinds() {
  return Object.keys(ATT_KIND_MAP);
}

/**
 * Resolves a kind identifier to its internal type token.
 * Unknown kinds resolve to themselves so callers always get a usable string.
 * @param {string} kind - Kind identifier (e.g. 'text', 'checkbox', 'association').
 * @returns {string} Internal type token (e.g. 'string', 'boolean', 'relation').
 */
function resolveKindType(kind) {
  return ATT_KIND_MAP[kind] || kind;
}

/**
 * Reverse-resolves an internal type token back to the first kind that maps to it.
 * Falls back to returning the type itself when no kind maps to it, making it safe
 * for self-mapping kinds (e.g. 'string', 'int') and unknown tokens.
 * @param {string} type - Internal type token (e.g. 'string', 'relation').
 * @returns {string} The matching kind key, or the type unchanged.
 */
function getKindFromType(type) {
  for (const [kind, mapped] of Object.entries(ATT_KIND_MAP)) {
    if (mapped === type) return kind;
  }
  return type;
}

/**
 * Reports whether a kind is a layout container (group / tabsheet / accordion),
 * i.e. it hosts member fields rather than holding its own editable value.
 * @param {string} kind - Kind identifier.
 * @returns {boolean} True if the kind is a container kind.
 */
function isContainerKind(kind) {
  return CONTAINER_KINDS.includes(kind);
}

/**
 * Reports the capabilities of a kind in a single canonical place, so every consumer
 * agrees on whether a kind renders, edits, validates, or calculates.
 *
 * @param {string} kind - Kind identifier.
 * @returns {{kind:string, type:string, known:boolean, render:boolean, edit:boolean, validate:boolean, calculate:boolean}}
 *   - `known`: whether the kind exists in ATT_KIND_MAP.
 *   - `render`: every known kind produces a cell/field rendering.
 *   - `edit`: kind yields a user-editable data input (false for containers, buttons, audit).
 *   - `validate`: kind has value-level validation (registered validate method or a
 *     validatable internal type such as number/email/tel/url/i18n/object).
 *   - `calculate`: kind is a computable expression, or a derived `lookup`.
 */
function getKindCapabilities(kind) {
  const type = resolveKindType(kind);
  const known = Object.prototype.hasOwnProperty.call(ATT_KIND_MAP, kind);
  const hasValidateMethod = !!getKindMethod(kind, 'validate');
  return {
    kind,
    type,
    known,
    render: known,
    edit: known && !NON_EDITABLE_KINDS.has(kind),
    validate: hasValidateMethod || VALIDATABLE_TYPES.has(type),
    calculate: EXPRESSION_KINDS.has(kind) || kind === 'lookup' || kind === 'derived',
  };
}

export {
  KIND_REGISTRY,
  registerKind,
  getKind,
  getKindMethod,
  getAllKinds,
  resolveKindType,
  getKindFromType,
  isContainerKind,
  getKindCapabilities,
};
