// ─── GUID Utilities ───────────────────────────────────────────────────
// File: kinds/guid.js (24 lines)
// Purpose: UUID v4 generation, validation, and display formatting.
// Pattern: Pure utility functions with no dependencies or side effects.
// Inspection notes:
//   - generateGuid: Correctly sets version nibble (0x40) and variant bits (0x80).
//     Uses crypto.getRandomValues for cryptographic randomness — correct for UUID v4.
//   - validateGuid: Case-insensitive regex covers standard 8-4-4-4-12 format.
//     Does NOT validate version/variant bits — accepts any hex in those positions.
//     This is acceptable for permissive validation (accepts v1–v5 UUIDs as well).
//   - formatGuidValue: Strips non-hex chars, re-inserts dashes if exactly 32 hex digits.
//     Returns lowercase. Falls back to lowercase of original string if not 32 hex.
//     No error thrown on invalid input — returns empty string for falsy values.
// No issues found. All functions are correct and handle edge cases gracefully.

/** Generates a random UUID v4 string.
 * Uses Web Crypto API for secure random bytes, then sets version (4) and variant (RFC 4122) bits.
 * @returns {string} UUID in 8-4-4-4-12 lowercase hex format */
export function generateGuid() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}

/** Validates a GUID/UUID string format (case-insensitive, any version).
 * Checks 8-4-4-4-12 hex pattern but does not enforce version/variant bits.
 * @param {string} value - The string to validate
 * @returns {boolean} True if value matches UUID format */
export function validateGuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

/** Formats a GUID value for display (lowercase with dashes).
 * Strips non-hex characters, re-formats if exactly 32 hex digits remain.
 * Returns empty string for falsy input; returns lowercase original if not 32 hex digits.
 * @param {string} value - Raw GUID string
 * @returns {string} Formatted lowercase UUID or empty string */
export function formatGuidValue(value) {
  if (!value) return '';
  const clean = String(value).replace(/[^0-9a-fA-F]/g, '').toLowerCase();
  if (clean.length === 32) {
    return `${clean.slice(0,8)}-${clean.slice(8,12)}-${clean.slice(12,16)}-${clean.slice(16,20)}-${clean.slice(20)}`;
  }
  return String(value).toLowerCase();
}
