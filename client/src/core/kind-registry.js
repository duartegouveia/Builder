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

export { KIND_REGISTRY, registerKind, getKind, getKindMethod };
