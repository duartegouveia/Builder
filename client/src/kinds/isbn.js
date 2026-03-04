// ─── ISBN Utilities ────────────────────────────────────────────
// Provides validation, conversion, and formatting for ISBN-10 and ISBN-13
// international book identifiers, plus bookstore URL generation.
// Pattern: Pure utility functions — no side effects, no state, no DOM.

/**
 * Validates an ISBN-10 checksum using the modulus-11 weighted sum algorithm.
 * Each digit (positions 1–9) is multiplied by its weight (10 down to 2), summed,
 * then added to the check digit (position 10, which may be 'X' representing 10).
 * A valid ISBN-10 has a total sum divisible by 11.
 *
 * Strips hyphens and spaces before validation.
 *
 * @param {string} isbn - The ISBN-10 string, optionally containing hyphens or spaces
 * @returns {boolean} True if the ISBN-10 checksum is valid
 *
 * Note: Does not validate the registration group or registrant ranges — only the
 * mathematical checksum. An ISBN could pass validation but not be a real assigned ISBN.
 */
export function validateISBN10(isbn) {
  const d = isbn.replace(/[-\s]/g, '');
  if (d.length !== 10) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    if (d[i] < '0' || d[i] > '9') return false;
    sum += parseInt(d[i], 10) * (10 - i);
  }
  const check = d[9].toUpperCase();
  sum += check === 'X' ? 10 : parseInt(check, 10);
  if (isNaN(sum)) return false;
  return sum % 11 === 0;
}

/**
 * Validates an ISBN-13 checksum using the modulus-10 alternating weight algorithm.
 * Digits at even positions (0-indexed) are multiplied by 1, odd positions by 3.
 * The check digit (position 13) must equal `(10 - (sum % 10)) % 10`.
 *
 * Strips hyphens and spaces before validation.
 *
 * @param {string} isbn - The ISBN-13 string, optionally containing hyphens or spaces
 * @returns {boolean} True if the ISBN-13 checksum is valid
 *
 * Note: ISBN-13 uses the same algorithm as EAN-13 barcodes. Valid prefixes are
 * 978 and 979, but this function does not enforce the prefix — it only checks the checksum.
 */
export function validateISBN13(isbn) {
  const d = isbn.replace(/[-\s]/g, '');
  if (d.length !== 13) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    if (d[i] < '0' || d[i] > '9') return false;
    sum += parseInt(d[i], 10) * (i % 2 === 0 ? 1 : 3);
  }
  const check = (10 - (sum % 10)) % 10;
  return parseInt(d[12], 10) === check;
}

/**
 * Validates an ISBN of either format (10 or 13 digits).
 * Detects the format by digit count after stripping hyphens/spaces,
 * then delegates to the appropriate validator.
 *
 * @param {string} isbn - The ISBN string (10 or 13 digits, with optional hyphens/spaces)
 * @returns {boolean} True if the ISBN is valid in either format; false if null/empty/wrong length
 */
export function validateISBN(isbn) {
  if (!isbn) return false;
  const d = isbn.replace(/[-\s]/g, '');
  if (d.length === 10) return validateISBN10(isbn);
  if (d.length === 13) return validateISBN13(isbn);
  return false;
}

/**
 * Converts an ISBN-10 to ISBN-13 by prepending '978' and recalculating the check digit.
 * Uses the ISBN-13 modulus-10 algorithm on the resulting 12-digit body.
 *
 * @param {string} isbn10 - A 10-digit ISBN string (hyphens/spaces allowed)
 * @returns {string|null} The 13-digit ISBN string (unhyphenated), or null if input is not 10 digits
 *
 * Note: Only produces 978-prefixed ISBN-13s. ISBN-10 cannot map to 979-prefix ISBNs
 * since 979 was introduced after ISBN-10 was phased out.
 */
export function isbn10to13(isbn10) {
  const d = isbn10.replace(/[-\s]/g, '');
  if (d.length !== 10) return null;
  const body = '978' + d.substring(0, 9);
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += parseInt(body[i], 10) * (i % 2 === 0 ? 1 : 3);
  const check = (10 - (sum % 10)) % 10;
  return body + check;
}

/**
 * Converts an ISBN-13 to ISBN-10 by removing the '978' prefix and recalculating
 * the check digit using the ISBN-10 modulus-11 algorithm.
 *
 * @param {string} isbn13 - A 13-digit ISBN string starting with '978' (hyphens/spaces allowed)
 * @returns {string|null} The 10-digit ISBN string (unhyphenated), or null if input is not
 *   13 digits or does not start with '978' (979-prefix ISBNs have no ISBN-10 equivalent)
 *
 * Note: The check digit may be 'X' (representing 10 in modulus-11 arithmetic).
 */
export function isbn13to10(isbn13) {
  const d = isbn13.replace(/[-\s]/g, '');
  if (d.length !== 13 || !d.startsWith('978')) return null;
  const body = d.substring(3, 12);
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(body[i], 10) * (10 - i);
  const check = (11 - (sum % 11)) % 11;
  return body + (check === 10 ? 'X' : String(check));
}

/**
 * Formats an ISBN with dashes for display purposes.
 * Uses a simplified regex-based grouping — not aware of actual registration group
 * or registrant ranges, so the dash placement is approximate rather than
 * conforming to the official ISBN hyphenation rules (which vary by range).
 *
 * For ISBN-13: splits as `XXX-X-...-X` (prefix-group-body-check).
 * For ISBN-10: splits as `X-...-X` (group-body-check).
 *
 * @param {string} isbn - The ISBN string to format
 * @returns {string} The formatted ISBN with dashes, or empty string if input is falsy
 *
 * Issue: The regex patterns produce a basic grouping that may not match the official
 * ISBN hyphenation for all registration groups. For production use, a range-table
 * lookup (from isbn-international.org) would be needed for correct hyphenation.
 */
export function formatISBN(isbn) {
  if (!isbn) return '';
  const d = isbn.replace(/[-\s]/g, '');
  if (d.length === 13) return d.replace(/(\d{3})(\d{1})(\d+)(\d{1})/, '$1-$2-$3-$4');
  if (d.length === 10) return d.replace(/(\d{1})(\d+)([\dX])/, '$1-$2-$3');
  return isbn;
}

/**
 * Default bookstore lookup sites for ISBN resolution.
 * Each entry maps a site name to a URL template where `$isbn$` is replaced
 * with the stripped (no hyphens/spaces) ISBN.
 * @type {Object.<string, string>}
 */
export var DEFAULT_ISBN_SITES = {
  "Amazon": "https://www.amazon.com/dp/$isbn$",
  "Google Books": "https://books.google.com/books?vid=ISBN$isbn$",
  "OpenLibrary": "https://openlibrary.org/isbn/$isbn$",
  "WorldCat": "https://search.worldcat.org/search?q=bn:$isbn$"
};

/**
 * Generates bookstore search URLs for a given ISBN by substituting `$isbn$`
 * in each site's URL template. Uses the attribute's custom `isbn_sites` config
 * if available, otherwise falls back to `DEFAULT_ISBN_SITES`.
 *
 * @param {string} isbn - The ISBN string (hyphens/spaces will be stripped)
 * @param {Object} att - The attribute configuration object
 * @param {Object} [att.isbn_sites] - Optional custom site map overriding defaults
 * @returns {Object.<string, string>} Map of site name → fully resolved URL
 *
 * Note: Uses `$isbn$` (with dollar-sign delimiters) as the placeholder token
 * in URL templates, replaced globally via regex.
 */
export function getISBNBookstoreLinks(isbn, att) {
  const d = isbn.replace(/[-\s]/g, '');
  const sites = (att && att.isbn_sites && typeof att.isbn_sites === 'object') ? att.isbn_sites : DEFAULT_ISBN_SITES;
  const result = {};
  Object.entries(sites).forEach(([name, urlTemplate]) => {
    result[name] = urlTemplate.replace(/\$isbn\$/g, d);
  });
  return result;
}
