// ─── GUID Utilities ───────────────────────────────────────────────────
/** Generates a random UUID v4 string. @returns {string} UUID in 8-4-4-4-12 format */
export function generateGuid() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
/** Validates a GUID/UUID string format. @param {string} value @returns {boolean} */
export function validateGuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
/** Formats a GUID value for display (uppercase with dashes). @param {string} value @returns {string} */
export function formatGuidValue(value) {
  if (!value) return '';
  const clean = String(value).replace(/[^0-9a-fA-F]/g, '').toLowerCase();
  if (clean.length === 32) {
    return `${clean.slice(0,8)}-${clean.slice(8,12)}-${clean.slice(12,16)}-${clean.slice(16,20)}-${clean.slice(20)}`;
  }
  return String(value).toLowerCase();
}

