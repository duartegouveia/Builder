import { AUDIT_ATTRIBUTE_KINDS } from './constants.js';
import { escapeHtml } from './utils.js';

/**
 * @module core/audit
 *
 * Audit trail system for relation attributes. Provides automatic tracking of
 * record creation and modification metadata (who and when).
 *
 * Supports four audit attribute kinds: `created_by`, `created_when`,
 * `last_modified_by`, `last_modified_when` (defined in AUDIT_ATTRIBUTE_KINDS).
 *
 * Uses a dependency injection pattern (`_deps`) for accessing `getAtt` and `t`
 * functions from the main relation-builder module, avoiding circular imports.
 *
 * Patterns:
 * - Dependency injection via `setAuditDeps` for cross-module access
 * - Predicate functions for audit kind detection
 * - Index-based column resolution for O(n) scanning
 *
 * Potential issues:
 * - `stampAuditFields` uses `window.currentUser` as a global — no fallback
 *   if the global is undefined (defaults to empty string)
 * - Timestamp format (`YYYY-MM-DD HH:MM:SS`) is generated in local time via
 *   `toISOString()` then sliced, but `toISOString()` returns UTC — so the
 *   stored timestamp is UTC without timezone indicator, which may confuse
 *   users expecting local time
 * - No validation that audit columns contain the expected data types
 */

let _deps = {};

/**
 * Injects external dependencies required by this module.
 *
 * @param {Object} deps - Dependency object
 * @param {Function} [deps.getAtt] - Function(st, colIdx) → attribute config object
 * @param {Function} [deps.t] - Translation function(key) → localized string
 */
export function setAuditDeps(deps) {
  _deps = deps;
}

/**
 * Retrieves the attribute configuration for a given column index.
 * Delegates to the injected `getAtt` dependency.
 *
 * @param {Object} st - Relation state object
 * @param {number} colIdx - Zero-based column index
 * @returns {Object|null} Attribute config object, or null if dependency not set
 */
function getAtt(st, colIdx) {
  return _deps.getAtt ? _deps.getAtt(st, colIdx) : null;
}

/**
 * Translates a key using the injected translation function.
 * Falls back to returning the key itself if no translation function is set.
 *
 * @param {string} k - Translation key
 * @returns {string} Translated string or the key itself
 */
function t(k) {
  return (_deps.t || function(x) { return x; })(k);
}

/**
 * Checks whether an attribute is an audit attribute.
 * An audit attribute has at least one kind in its `attribute_kind` array
 * that matches a value in AUDIT_ATTRIBUTE_KINDS.
 *
 * @param {Object} att - Attribute configuration object
 * @returns {boolean} True if the attribute has an audit kind
 */
export function isAuditAtt(att) {
  if (!att || typeof att !== 'object') return false;
  return Array.isArray(att.attribute_kind) && att.attribute_kind.some(k => AUDIT_ATTRIBUTE_KINDS.includes(k));
}

/**
 * Returns the first audit kind found in an attribute's `attribute_kind` array.
 *
 * @param {Object} att - Attribute configuration object
 * @returns {string|null} The audit kind string (e.g. 'created_by'), or null if not an audit attribute
 */
export function getAuditKind(att) {
  if (!isAuditAtt(att)) return null;
  return att.attribute_kind.find(k => AUDIT_ATTRIBUTE_KINDS.includes(k));
}

/**
 * Checks if an attribute tracks record creation metadata.
 *
 * @param {Object} att - Attribute configuration object
 * @returns {boolean} True if the attribute kind is 'created_by' or 'created_when'
 */
export function isCreatedAudit(att) {
  const k = getAuditKind(att);
  return k === 'created_by' || k === 'created_when';
}

/**
 * Checks if an attribute tracks record modification metadata.
 *
 * @param {Object} att - Attribute configuration object
 * @returns {boolean} True if the attribute kind is 'last_modified_by' or 'last_modified_when'
 */
export function isModifiedAudit(att) {
  const k = getAuditKind(att);
  return k === 'last_modified_by' || k === 'last_modified_when';
}

/**
 * Scans all columns in a relation state and returns column indices for each
 * audit kind. Performs a single O(n) pass over all columns.
 *
 * @param {Object} st - Relation state object with `columnNames` array
 * @returns {Object} Map of audit kind → column index (-1 if not found):
 *   `{ created_by, created_when, last_modified_by, last_modified_when }`
 */
export function getAuditColumnIndices(st) {
  const result = { created_by: -1, created_when: -1, last_modified_by: -1, last_modified_when: -1 };
  for (let i = 0; i < st.columnNames.length; i++) {
    const att = getAtt(st, i);
    const kind = getAuditKind(att);
    if (kind) result[kind] = i;
  }
  return result;
}

/**
 * Checks whether a relation has any audit columns defined.
 * Short-circuits on the first audit column found.
 *
 * @param {Object} st - Relation state object with `columnNames` array
 * @returns {boolean} True if at least one audit column exists
 */
export function hasAnyAuditColumns(st) {
  for (let i = 0; i < st.columnNames.length; i++) {
    if (isAuditAtt(getAtt(st, i))) return true;
  }
  return false;
}

/**
 * Formats audit information from a data row for display.
 * Produces human-readable lines like "Created at 2024-01-15 10:30:00 by Admin".
 * All user-supplied values are HTML-escaped for safe rendering.
 *
 * @param {string} dateString - UTC date string in format "YYYY-MM-DD HH:MM:SS"
 * @returns {string} Relative time string in current language
 */
export function formatRelativeTime(dateString) {
  if (!dateString) return '';
  var d = new Date(dateString.replace(' ', 'T') + 'Z');
  var now = Date.now();
  var diffMs = now - d.getTime();
  if (isNaN(diffMs)) return String(dateString);
  var diffSec = Math.floor(diffMs / 1000);
  var diffMin = Math.floor(diffSec / 60);
  var diffHour = Math.floor(diffMin / 60);
  var diffDay = Math.floor(diffHour / 24);
  var diffMonth = Math.floor(diffDay / 30);
  var diffYear = Math.floor(diffDay / 365);

  if (diffMin < 1) return t('relation.audit.just_now');
  if (diffMin < 60) return t('relation.audit.minutes_ago').replace('{n}', diffMin);
  if (diffHour < 24) return t('relation.audit.hours_ago').replace('{n}', diffHour);
  if (diffDay < 30) return t('relation.audit.days_ago').replace('{n}', diffDay);
  if (diffMonth < 12) return t('relation.audit.months_ago').replace('{n}', diffMonth);
  return t('relation.audit.years_ago').replace('{n}', diffYear);
}

/**
 * @param {string} dateString - UTC date string
 * @returns {string} HTML span with relative time and full date tooltip
 */
function auditTimeHtml(dateString) {
  if (!dateString) return '';
  var full = escapeHtml(String(dateString));
  var relative = escapeHtml(formatRelativeTime(dateString));
  return '<span title="' + full + '" data-full-date="' + full + '">' + relative + '</span>';
}

/**
 * @param {Array} row - Data row (array of cell values indexed by column)
 * @param {Object} auditIndices - Result from `getAuditColumnIndices()` mapping
 *   audit kinds to column indices
 * @returns {string[]} Array of formatted display lines (0-2 lines:
 *   one for creation info, one for modification info)
 */
export function formatAuditDisplay(row, auditIndices) {
  const createdBy = auditIndices.created_by >= 0 ? row[auditIndices.created_by] : null;
  const createdWhen = auditIndices.created_when >= 0 ? row[auditIndices.created_when] : null;
  const modifiedBy = auditIndices.last_modified_by >= 0 ? row[auditIndices.last_modified_by] : null;
  const modifiedWhen = auditIndices.last_modified_when >= 0 ? row[auditIndices.last_modified_when] : null;

  const lines = [];

  const hasCreated = createdBy || createdWhen;
  if (hasCreated) {
    let line = t('relation.audit.created');
    if (createdWhen) line += ' ' + t('relation.audit.at') + ' ' + auditTimeHtml(String(createdWhen));
    if (createdBy) line += ' ' + t('relation.audit.by') + ' ' + escapeHtml(String(createdBy));
    lines.push(line);
  }

  const hasModified = modifiedBy || modifiedWhen;
  if (hasModified) {
    let line = t('relation.audit.last_modified');
    if (modifiedWhen) line += ' ' + t('relation.audit.at') + ' ' + auditTimeHtml(String(modifiedWhen));
    if (modifiedBy) line += ' ' + t('relation.audit.by') + ' ' + escapeHtml(String(modifiedBy));
    lines.push(line);
  }

  return lines;
}

/**
 * Stamps audit fields on a data row with the current user and timestamp.
 * For new records, sets both creation and modification fields.
 * For existing records, updates only modification fields.
 *
 * Note: Timestamp is generated as UTC via `toISOString()` and formatted as
 * `YYYY-MM-DD HH:MM:SS` (no timezone indicator). The current user is read
 * from `window.currentUser`, defaulting to empty string if not set.
 *
 * @param {Object} st - Relation state object (used to resolve audit column indices)
 * @param {Array} row - Data row to stamp (mutated in place)
 * @param {boolean} isNew - True for new record creation, false for updates
 */
export function stampAuditFields(st, row, isNew) {
  const auditIndices = getAuditColumnIndices(st);
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const user = window.currentUser || '';

  if (isNew) {
    if (auditIndices.created_by >= 0) row[auditIndices.created_by] = user;
    if (auditIndices.created_when >= 0) row[auditIndices.created_when] = now;
    if (auditIndices.last_modified_by >= 0) row[auditIndices.last_modified_by] = user;
    if (auditIndices.last_modified_when >= 0) row[auditIndices.last_modified_when] = now;
  } else {
    if (auditIndices.last_modified_by >= 0) row[auditIndices.last_modified_by] = user;
    if (auditIndices.last_modified_when >= 0) row[auditIndices.last_modified_when] = now;
  }
}
