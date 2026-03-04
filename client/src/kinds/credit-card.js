// ─── Credit Card Utilities ────────────────────────────────────────────

/**
 * Detects the card payment network from the Primary Account Number (PAN) prefix.
 * Uses BIN (Bank Identification Number) ranges to identify Visa, Mastercard, Amex,
 * Discover, JCB, UnionPay, Diners Club, and Maestro networks.
 *
 * Pattern: prefix-based classification using numeric range checks on the first 2, 4, or 6 digits.
 *
 * @param {string} pan - The card number (may contain non-digit characters which are stripped).
 * @returns {string} Network name: 'visa'|'mastercard'|'amex'|'discover'|'jcb'|'unionpay'|'diners'|'maestro'|'other'.
 */
export function detectCardNetwork(pan) {
  if (!pan) return 'other';
  const d = pan.replace(/\D/g, '');
  if (!d) return 'other';
  const n2 = parseInt(d.substring(0, 2), 10);
  const n4 = parseInt(d.substring(0, 4), 10);
  const n6 = parseInt(d.substring(0, 6), 10);
  if (/^4/.test(d)) return 'visa';
  if ((n2 >= 51 && n2 <= 55) || (n4 >= 2221 && n4 <= 2720)) return 'mastercard';
  if (n2 === 34 || n2 === 37) return 'amex';
  if (n4 === 6011 || (n2 >= 64 && n2 <= 65) || (n6 >= 644000 && n6 <= 649999)) return 'discover';
  if (n4 >= 3528 && n4 <= 3589) return 'jcb';
  if (/^62/.test(d)) return 'unionpay';
  if ((n4 >= 3000 && n4 <= 3059) || n2 === 36 || n2 === 38) return 'diners';
  if ([5018, 5020, 5038, 6304, 6759, 6761, 6763].includes(n4)) return 'maestro';
  return 'other';
}

/**
 * Validates a card number using the Luhn algorithm (ISO/IEC 7812-1).
 * Doubles every second digit from the right, subtracts 9 if >9, and checks if
 * the total sum is divisible by 10. Also enforces length constraints (12–19 digits).
 *
 * @param {string} pan - The card number (non-digit characters are stripped).
 * @returns {boolean} True if the card number passes the Luhn checksum and length check.
 */
export function validateLuhn(pan) {
  if (!pan) return false;
  const d = pan.replace(/\D/g, '');
  if (d.length < 12 || d.length > 19) return false;
  let sum = 0;
  let alt = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = parseInt(d[i], 10);
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

/**
 * Formats a card number with spaces for readability.
 * Uses 4-6-5 grouping for Amex cards, and 4-4-4-... grouping for all others.
 *
 * @param {string} pan - The card number (non-digit characters are stripped).
 * @returns {string} The formatted card number with spaces between digit groups.
 */
export function formatCardNumber(pan) {
  if (!pan) return '';
  const d = pan.replace(/\D/g, '');
  if (detectCardNetwork(d) === 'amex') return d.replace(/(\d{4})(\d{6})(\d{5})/, '$1 $2 $3').trim();
  return d.replace(/(\d{4})/g, '$1 ').trim();
}

/**
 * Masks a card number, replacing all digits except the last 4 with asterisks.
 * Preserves the card's display grouping format (4-6-5 for Amex, 4-4-4-... otherwise).
 *
 * @param {string} pan - The card number (non-digit characters are stripped).
 * @returns {string} The masked card number (e.g., '**** **** **** 1234').
 */
export function maskCardNumber(pan) {
  if (!pan) return '';
  const d = pan.replace(/\D/g, '');
  if (d.length < 4) return d;
  const last4 = d.slice(-4);
  const masked = '*'.repeat(d.length - 4) + last4;
  if (detectCardNetwork(d) === 'amex') return masked.replace(/(.{4})(.{6})(.{5})/, '$1 $2 $3').trim();
  return masked.replace(/(.{4})/g, '$1 ').trim();
}

/**
 * Parses a credit card value into a normalized object structure.
 * Returns a default empty object if the input is null, undefined, or not an object.
 *
 * @param {*} val - The credit card value (expected to be an object with card fields).
 * @returns {Object} Normalized card object with: masked_number, last4, cardholder_name,
 *   card_network, expiry_month, expiry_year, payment_token.
 */
export function parseCreditCardValue(val) {
  if (!val || typeof val !== 'object') return { masked_number: '', last4: '', cardholder_name: '', card_network: '', expiry_month: null, expiry_year: null, payment_token: '' };
  return {
    masked_number: val.masked_number || '',
    last4: val.last4 || '',
    cardholder_name: val.cardholder_name || '',
    card_network: val.card_network || '',
    expiry_month: val.expiry_month || null,
    expiry_year: val.expiry_year || null,
    payment_token: val.payment_token || ''
  };
}

/** Maps card network identifiers to emoji+letter display symbols for compact rendering. */
export const CARD_NETWORK_SYMBOLS = { visa: '💳V', mastercard: '💳M', amex: '💳A', discover: '💳D', jcb: '💳J', unionpay: '💳U', diners: '💳Di', maestro: '💳Ma', other: '💳' };
