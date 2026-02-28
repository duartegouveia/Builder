// ─── ISBN Utilities ────────────────────────────────────────────
/** Validates an ISBN-10 checksum. @param {string} isbn @returns {boolean} */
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

/** Validates an ISBN-13 checksum. @param {string} isbn @returns {boolean} */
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

/** Validates an ISBN (10 or 13 digit). @param {string} isbn @returns {boolean} */
export function validateISBN(isbn) {
  if (!isbn) return false;
  const d = isbn.replace(/[-\s]/g, '');
  if (d.length === 10) return validateISBN10(isbn);
  if (d.length === 13) return validateISBN13(isbn);
  return false;
}

/** Converts ISBN-10 to ISBN-13. @param {string} isbn10 @returns {string|null} */
export function isbn10to13(isbn10) {
  const d = isbn10.replace(/[-\s]/g, '');
  if (d.length !== 10) return null;
  const body = '978' + d.substring(0, 9);
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += parseInt(body[i], 10) * (i % 2 === 0 ? 1 : 3);
  const check = (10 - (sum % 10)) % 10;
  return body + check;
}

/** Converts ISBN-13 to ISBN-10. @param {string} isbn13 @returns {string|null} */
export function isbn13to10(isbn13) {
  const d = isbn13.replace(/[-\s]/g, '');
  if (d.length !== 13 || !d.startsWith('978')) return null;
  const body = d.substring(3, 12);
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(body[i], 10) * (10 - i);
  const check = (11 - (sum % 11)) % 11;
  return body + (check === 10 ? 'X' : String(check));
}

/** Formats an ISBN with dashes. @param {string} isbn @returns {string} */
export function formatISBN(isbn) {
  if (!isbn) return '';
  const d = isbn.replace(/[-\s]/g, '');
  if (d.length === 13) return d.replace(/(\d{3})(\d{1})(\d+)(\d{1})/, '$1-$2-$3-$4');
  if (d.length === 10) return d.replace(/(\d{1})(\d+)([\dX])/, '$1-$2-$3');
  return isbn;
}

export var DEFAULT_ISBN_SITES = {
  "Amazon": "https://www.amazon.com/dp/$isbn$",
  "Google Books": "https://books.google.com/books?vid=ISBN$isbn$",
  "OpenLibrary": "https://openlibrary.org/isbn/$isbn$",
  "WorldCat": "https://search.worldcat.org/search?q=bn:$isbn$"
};

/** Returns bookstore search URLs for an ISBN. @param {string} isbn @param {Object} att @returns {Object} */
export function getISBNBookstoreLinks(isbn, att) {
  const d = isbn.replace(/[-\s]/g, '');
  const sites = (att && att.isbn_sites && typeof att.isbn_sites === 'object') ? att.isbn_sites : DEFAULT_ISBN_SITES;
  const result = {};
  Object.entries(sites).forEach(([name, urlTemplate]) => {
    result[name] = urlTemplate.replace(/\$isbn\$/g, d);
  });
  return result;
}

