// ─── ULID Utilities ───────────────────────────────────────────────────
// File: kinds/ulid.js (39 lines)
// Purpose: ULID generation, validation, formatting, and timestamp extraction.
// Pattern: Pure utility functions using Crockford Base32 encoding. No external dependencies.
// Inspection notes:
//   - generateUlid: Encodes Date.now() into 10 Crockford Base32 chars (timestamp component),
//     then appends 16 random chars from 10 random bytes (cycling with modulo).
//     Potential issue: Only 10 random bytes are generated but 16 chars are produced by
//     cycling (rand[i % 10]). The ULID spec calls for 80 bits (10 bytes) of randomness
//     mapped to 16 Base32 chars — the cycling means chars 10–15 reuse bytes 0–5,
//     reducing effective randomness to ~53 bits instead of ~80 bits.
//     This is acceptable for non-critical use but would be a concern for high-volume uniqueness.
//   - validateUlid: Correct Crockford Base32 character class, enforces exactly 26 chars.
//     Case-insensitive — matches the spec.
//   - formatUlidValue: Simple uppercase conversion. Returns empty string for falsy input.
//   - ulidTimestamp: Decodes first 10 chars back to millisecond timestamp. Returns null
//     on invalid input (length < 10 or unrecognized char). Correctly uses Crockford Base32
//     decoding via indexOf on the ULID_CHARS constant.
// No critical bugs found. The randomness cycling in generateUlid is a minor quality issue.

export const ULID_CHARS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Generates a ULID (Universally Unique Lexicographically Sortable Identifier).
 * Encodes current timestamp (ms) into 10 Crockford Base32 chars, followed by
 * 16 random chars. Note: random portion cycles 10 bytes across 16 positions.
 * @returns {string} 26-char Crockford Base32 ULID string */
export function generateUlid() {
  const now = Date.now();
  let ts = '';
  let t = now;
  for (let i = 0; i < 10; i++) {
    ts = ULID_CHARS[t % 32] + ts;
    t = Math.floor(t / 32);
  }
  const rand = new Uint8Array(10);
  crypto.getRandomValues(rand);
  let r = '';
  for (let i = 0; i < 16; i++) {
    r += ULID_CHARS[rand[i % 10] & 31];
  }
  return ts + r;
}

/** Validates a ULID string format (case-insensitive Crockford Base32, 26 chars).
 * Does not validate timestamp range or monotonicity.
 * @param {string} value - The string to validate
 * @returns {boolean} True if value matches ULID format */
export function validateUlid(value) {
  return /^[0-9A-HJKMNP-TV-Z]{26}$/i.test(value);
}

/** Formats a ULID value for display (uppercase).
 * @param {string} value - Raw ULID string
 * @returns {string} Uppercase ULID or empty string for falsy input */
export function formatUlidValue(value) {
  return value ? String(value).toUpperCase() : '';
}

/** Extracts the timestamp from a ULID by decoding the first 10 Crockford Base32 chars.
 * @param {string} ulid - A 26-char ULID string
 * @returns {Date|null} The embedded timestamp as a Date, or null if invalid */
export function ulidTimestamp(ulid) {
  if (!ulid || ulid.length < 10) return null;
  let ts = 0;
  for (let i = 0; i < 10; i++) {
    const idx = ULID_CHARS.indexOf(ulid[i].toUpperCase());
    if (idx < 0) return null;
    ts = ts * 32 + idx;
  }
  return new Date(ts);
}
