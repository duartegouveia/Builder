// ─── Bank Account Utilities ────────────────────────────────────────────

/** Maps ISO 3166-1 alpha-2 country codes to their expected IBAN lengths for validation. */
export const IBAN_LENGTHS = { AL:28, AD:24, AT:20, AZ:28, BH:22, BY:28, BE:16, BA:20, BR:29, BG:22, CR:22, HR:21, CY:28, CZ:24, DK:18, DO:28, EG:29, EE:20, FO:18, FI:18, FR:27, GE:22, DE:22, GI:23, GR:27, GL:18, GT:28, HU:28, IS:26, IQ:23, IE:22, IL:23, IT:27, JO:30, KZ:20, XK:20, KW:30, LV:21, LB:28, LI:21, LT:20, LU:20, MT:31, MR:27, MU:30, MD:24, MC:27, ME:22, NL:18, MK:19, NO:15, PK:24, PS:29, PL:28, PT:25, QA:29, RO:24, LC:32, SM:27, SA:24, RS:22, SC:31, SK:24, SI:19, ES:24, SE:24, CH:21, TL:23, TN:24, TR:26, UA:29, AE:23, GB:22, VA:22, VG:24 };

/**
 * Validates an IBAN using structure and ISO 7064 mod-97 checksum verification.
 * Steps: strip whitespace, check country-specific length, rearrange (move first 4 chars to end),
 * convert letters to numbers (A=10..Z=35), and verify remainder mod 97 equals 1.
 *
 * @param {string} iban - The IBAN string (may contain spaces which are stripped).
 * @returns {boolean} True if the IBAN passes structural and checksum validation.
 */
export function validateIBAN(iban) {
  if (!iban) return false;
  const clean = iban.replace(/\s/g, '').toUpperCase();
  if (clean.length < 5) return false;
  const cc = clean.substring(0, 2);
  if (IBAN_LENGTHS[cc] && clean.length !== IBAN_LENGTHS[cc]) return false;
  const rearranged = clean.substring(4) + clean.substring(0, 4);
  let numStr = '';
  for (const ch of rearranged) {
    if (ch >= '0' && ch <= '9') numStr += ch;
    else if (ch >= 'A' && ch <= 'Z') numStr += (ch.charCodeAt(0) - 55).toString();
    else return false;
  }
  let remainder = 0;
  for (let i = 0; i < numStr.length; i++) {
    remainder = (remainder * 10 + parseInt(numStr[i], 10)) % 97;
  }
  return remainder === 1;
}

/**
 * Formats an IBAN with spaces every 4 characters for readability.
 * Strips existing whitespace and uppercases before formatting.
 *
 * @param {string} iban - The IBAN string.
 * @returns {string} The formatted IBAN (e.g., 'PT50 0002 0123 1234 5678 9015 4').
 */
export function formatIBAN(iban) {
  if (!iban) return '';
  return iban.replace(/\s/g, '').toUpperCase().replace(/(.{4})/g, '$1 ').trim();
}

/**
 * Extracts the 2-letter ISO country code from the beginning of an IBAN.
 *
 * @param {string} iban - The IBAN string.
 * @returns {string} The uppercase 2-letter country code, or empty string if invalid.
 */
export function getIBANCountry(iban) {
  if (!iban || iban.length < 2) return '';
  return iban.replace(/\s/g, '').substring(0, 2).toUpperCase();
}

/**
 * Validates a BIC/SWIFT code format against the ISO 9362 pattern.
 * Accepts 8-character (no branch) or 11-character (with branch) codes.
 * Format: 4 letters (bank) + 2 letters (country) + 2 alphanumeric (location) + optional 3 alphanumeric (branch).
 *
 * @param {string} bic - The BIC/SWIFT code.
 * @returns {boolean} True if the format matches the ISO 9362 pattern.
 */
export function validateBIC(bic) {
  if (!bic) return false;
  return /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(bic.toUpperCase());
}

/**
 * Parses a BIC/SWIFT code into its component parts per ISO 9362.
 * If no branch code is present (8-char BIC), defaults branch to 'XXX' (head office).
 *
 * @param {string} bic - The BIC/SWIFT code.
 * @returns {Object|null} Parsed components: {bank_code, country, location, branch}, or null if empty.
 */
export function parseBIC(bic) {
  if (!bic) return null;
  const b = bic.toUpperCase();
  return { bank_code: b.substring(0, 4), country: b.substring(4, 6), location: b.substring(6, 8), branch: b.length === 11 ? b.substring(8, 11) : 'XXX' };
}

/**
 * Maps known BIC prefixes to major bank names for display purposes.
 * Used by deriveBankName() for automatic bank identification.
 */
export const MAJOR_BANKS_BIC = { DEUT: 'Deutsche Bank', COBADEFF: 'Commerzbank', BNPAFRPP: 'BNP Paribas', SOGEFRPP: 'Société Générale', BSCHESMM: 'Banco Santander', BBVAESMM: 'BBVA', CGDIPTPL: 'Caixa Geral de Depósitos', BPIPPTPL: 'Banco BPI', UNICRIT: 'UniCredit', ISPB: 'Intesa Sanpaolo', BARCGB: 'Barclays', NWBKGB: 'NatWest', HSBCGB: 'HSBC', LOYDGB: 'Lloyds', INGBNL: 'ING', ABNANL: 'ABN AMRO', RABONL: 'Rabobank', KREDBEBB: 'KBC', GEBABEBB: 'BNP Paribas Fortis' };

/**
 * Attempts to derive a human-readable bank name from a BIC/SWIFT code
 * by matching the BIC prefix against the MAJOR_BANKS_BIC lookup table.
 *
 * @param {string} bic - The BIC/SWIFT code.
 * @returns {string} The bank name if a known prefix matches, or empty string otherwise.
 */
export function deriveBankName(bic) {
  if (!bic) return '';
  const b = bic.toUpperCase().replace(/\s/g, '');
  for (const [prefix, name] of Object.entries(MAJOR_BANKS_BIC)) {
    if (b.startsWith(prefix)) return name;
  }
  return '';
}

/**
 * Parses a bank account value into a normalized object structure.
 * Returns a default empty object with sensible defaults (account_type: 'current',
 * currency: 'EUR') if the input is null, undefined, or not an object.
 *
 * @param {*} val - The bank account value (expected to be an object with account fields).
 * @returns {Object} Normalized account object with: iban, bic_swift, bank_name,
 *   account_holder, account_type, currency.
 */
export function parseBankAccountValue(val) {
  if (!val || typeof val !== 'object') return { iban: '', bic_swift: '', bank_name: '', account_holder: '', account_type: 'current', currency: 'EUR' };
  return {
    iban: val.iban || '',
    bic_swift: val.bic_swift || '',
    bank_name: val.bank_name || '',
    account_holder: val.account_holder || '',
    account_type: val.account_type || 'current',
    currency: val.currency || 'EUR'
  };
}

/** Maps ISO 3166-1 alpha-2 country codes to their Unicode flag emoji characters for IBAN country display. */
export const COUNTRY_FLAGS = { AL:'🇦🇱', AD:'🇦🇩', AT:'🇦🇹', AZ:'🇦🇿', BH:'🇧🇭', BY:'🇧🇾', BE:'🇧🇪', BA:'🇧🇦', BR:'🇧🇷', BG:'🇧🇬', CR:'🇨🇷', HR:'🇭🇷', CY:'🇨🇾', CZ:'🇨🇿', DK:'🇩🇰', DO:'🇩🇴', EG:'🇪🇬', EE:'🇪🇪', FO:'🇫🇴', FI:'🇫🇮', FR:'🇫🇷', GE:'🇬🇪', DE:'🇩🇪', GI:'🇬🇮', GR:'🇬🇷', GL:'🇬🇱', GT:'🇬🇹', HU:'🇭🇺', IS:'🇮🇸', IQ:'🇮🇶', IE:'🇮🇪', IL:'🇮🇱', IT:'🇮🇹', JO:'🇯🇴', KZ:'🇰🇿', XK:'🇽🇰', KW:'🇰🇼', LV:'🇱🇻', LB:'🇱🇧', LI:'🇱🇮', LT:'🇱🇹', LU:'🇱🇺', MT:'🇲🇹', MR:'🇲🇷', MU:'🇲🇺', MD:'🇲🇩', MC:'🇲🇨', ME:'🇲🇪', NL:'🇳🇱', MK:'🇲🇰', NO:'🇳🇴', PK:'🇵🇰', PS:'🇵🇸', PL:'🇵🇱', PT:'🇵🇹', QA:'🇶🇦', RO:'🇷🇴', LC:'🇱🇨', SM:'🇸🇲', SA:'🇸🇦', RS:'🇷🇸', SC:'🇸🇨', SK:'🇸🇰', SI:'🇸🇮', ES:'🇪🇸', SE:'🇸🇪', CH:'🇨🇭', TL:'🇹🇱', TN:'🇹🇳', TR:'🇹🇷', UA:'🇺🇦', AE:'🇦🇪', GB:'🇬🇧', VA:'🇻🇦', VG:'🇻🇬' };
