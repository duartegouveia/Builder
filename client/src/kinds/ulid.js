// ─── ULID Utilities ───────────────────────────────────────────────────
export const ULID_CHARS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
/** Generates a ULID (Universally Unique Lexicographically Sortable Identifier). @returns {string} 26-char Crockford Base32 string */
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
/** Validates a ULID string format. @param {string} value @returns {boolean} */
export function validateUlid(value) {
  return /^[0-9A-HJKMNP-TV-Z]{26}$/i.test(value);
}
/** Formats a ULID value for display (uppercase). @param {string} value @returns {string} */
export function formatUlidValue(value) {
  return value ? String(value).toUpperCase() : '';
}
/** Extracts the timestamp from a ULID. @param {string} ulid @returns {Date|null} */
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

