import { generateGuid, validateGuid, formatGuidValue } from '../kinds/guid.js';
import { generateUlid, validateUlid, formatUlidValue, ulidTimestamp } from '../kinds/ulid.js';
import { detectCardNetwork, validateLuhn, formatCardNumber, maskCardNumber, parseCreditCardValue } from '../kinds/credit-card.js';
import { validateIBAN, formatIBAN, getIBANCountry, validateBIC, parseBIC, deriveBankName, parseBankAccountValue } from '../kinds/bank-account.js';
import { validateISBN, isbn10to13, isbn13to10, formatISBN, getISBNBookstoreLinks } from '../kinds/isbn.js';
import { validateRegExpPattern, testRegExpPattern } from '../kinds/regexp.js';
import { generateFid, validateFid, parseFidValue, getDefaultFidConfig } from '../kinds/fid.js';

const KIND_REGISTRY = {};

/** Registers a kind definition in the registry. @param {string} name - kind identifier @param {Object} definition - {validate, format, parse, generate, render} */
function registerKind(name, definition) {
  KIND_REGISTRY[name] = definition;
}

/** Returns the full kind definition or null. @param {string} name @returns {Object|null} */
function getKind(name) {
  return KIND_REGISTRY[name] || null;
}

/** Returns the full kind definition or null. @param {string} name @returns {Object|null} */
/** Returns a specific method from a kind, or null. @param {string} name - kind identifier @param {string} method - method name @returns {Function|null} */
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
