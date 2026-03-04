/**
 * @module core/logger
 * @description Centralized logging system for the Relation Builder application.
 * Provides leveled logging (DEBUG, INFO, WARN, ERROR) with structured log entries
 * that capture timestamp, source module, action, message, and optional contextual
 * details (user, relation UID, row ID, column, duration).
 *
 * Key features:
 * - Level-based filtering: only entries at or above the configured minimum level are recorded.
 * - Structured entries: each log entry is an object with consistent fields for programmatic consumption.
 * - Relation export: `getLogRelation()` returns all log entries formatted as a Relation Builder-compatible
 *   JSON relation, enabling the log to be rendered as a table inside the application itself.
 * - Console mirroring: WARN and ERROR entries are also printed to `console.warn`.
 *
 * Design notes / potential issues:
 * - `rbLog` returns `undefined` when the entry is below the current log level. Callers that chain
 *   (e.g., `rbLogAction`, `rbLogWithContext`) guard against this, but external callers should also
 *   check for a falsy return.
 * - `_logEntries` grows unboundedly — there is no max-size cap or rotation. For long-lived sessions
 *   with verbose logging this could consume significant memory. Consider adding a ring-buffer or
 *   periodic flush mechanism.
 * - `getLogRelation` serialises `_logEntries` via `.map()` on every call, which is O(n). Acceptable
 *   for moderate log sizes but could become expensive if called frequently with large logs.
 * - `rbLogAction` and `rbLogWithContext` duplicate the JSDoc of `rbLog` verbatim above their own
 *   doc — this is a copy-paste artefact and does not affect runtime behaviour.
 */

/** @constant {Object.<string, number>} LOG_LEVELS - Numeric severity constants keyed by name. */
const LOG_LEVELS = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3 };

/** @constant {string[]} LOG_LEVEL_NAMES - Severity names indexed by their numeric value. */
const LOG_LEVEL_NAMES = ['DEBUG', 'INFO', 'WARN', 'ERROR'];

/** @type {Object[]} Internal store of all recorded log entries. */
let _logEntries = [];

/** @type {number} Current minimum log level (entries below this are discarded). Default: INFO. */
let _logLevel = LOG_LEVELS.INFO;

/** @type {number} Auto-incrementing ID counter for log entries. */
let _nextId = 1;

/**
 * Sets the minimum log level threshold. Entries below this level are silently discarded by `rbLog`.
 *
 * Accepts either a numeric value from `LOG_LEVELS` or a case-insensitive string name
 * ("debug", "info", "warn", "error"). Falls back to INFO if the string is unrecognised.
 *
 * @param {number|string} level - The desired minimum log level.
 */
function setLogLevel(level) {
  if (typeof level === 'string') {
    _logLevel = LOG_LEVELS[level.toUpperCase()] ?? LOG_LEVELS.INFO;
  } else {
    _logLevel = level;
  }
}

/**
 * Returns the current minimum log level as a numeric value.
 *
 * @returns {number} The active log level (maps to `LOG_LEVELS`).
 */
function getLogLevel() {
  return _logLevel;
}

/**
 * Creates and records a structured log entry if `level` meets the current threshold.
 *
 * Each entry captures: sequential id, ISO timestamp, level name, source module, action,
 * message, serialised details, current user (from `window.currentUser`), and placeholders
 * for relation_uid, row_id, column, and duration_ms (populated by specialised wrappers).
 *
 * Entries at WARN or ERROR level are also forwarded to `console.warn` for browser devtools
 * visibility.
 *
 * @param {number} level - Severity constant from `LOG_LEVELS`.
 * @param {string} source - Originating module or function name (e.g. "relation-builder.renderTable").
 * @param {string} message - Human-readable description of the event.
 * @param {*} [details] - Optional additional data; objects are JSON-stringified, strings kept as-is.
 * @returns {Object|undefined} The created log entry object, or `undefined` if below threshold.
 */
function rbLog(level, source, message, details) {
  if (level < _logLevel) return;
  const entry = {
    id: _nextId++,
    timestamp: new Date().toISOString(),
    level: LOG_LEVEL_NAMES[level] || 'INFO',
    source: source || '',
    action: '',
    message: message || '',
    details: details ? (typeof details === 'string' ? details : JSON.stringify(details)) : '',
    user: (typeof window !== 'undefined' && window.currentUser) || '',
    relation_uid: '',
    row_id: null,
    column: '',
    duration_ms: null
  };
  _logEntries.push(entry);
  if (level >= LOG_LEVELS.WARN) {
    console.warn(`[${entry.source}] ${entry.message}`);
  }
  return entry;
}

/**
 * Logs a message with an explicit action label attached to the entry.
 *
 * Delegates to `rbLog` for entry creation, then sets the `.action` field on the resulting
 * entry. If `rbLog` returns `undefined` (level below threshold), no action is set.
 *
 * @param {number} level - Severity constant from `LOG_LEVELS`.
 * @param {string} source - Originating module or function name.
 * @param {string} action - Short action label (e.g. "SAVE", "DELETE", "RENDER").
 * @param {string} message - Human-readable description.
 * @param {*} [details] - Optional additional data.
 * @returns {Object|undefined} The log entry with `.action` populated, or `undefined`.
 */
function rbLogAction(level, source, action, message, details) {
  const entry = rbLog(level, source, message, details);
  if (entry) entry.action = action;
  return entry;
}

/**
 * Logs a message enriched with the UID of a relation state object.
 *
 * Delegates to `rbLog` for entry creation, then copies `st.uid` into the entry's
 * `.relation_uid` field for contextual traceability.
 *
 * @param {number} level - Severity constant from `LOG_LEVELS`.
 * @param {string} source - Originating module or function name.
 * @param {string} message - Human-readable description.
 * @param {Object} st - Relation state object (expects `.uid` property).
 * @param {*} [details] - Optional additional data.
 * @returns {Object|undefined} The log entry with `.relation_uid` populated, or `undefined`.
 */
function rbLogWithContext(level, source, message, st, details) {
  const entry = rbLog(level, source, message, details);
  if (entry && st) {
    entry.relation_uid = st.uid || '';
  }
  return entry;
}

/**
 * Clears all recorded log entries and resets the ID counter to 1.
 *
 * Useful for test isolation or when switching contexts where historical logs are no longer relevant.
 */
function clearLog() {
  _logEntries = [];
  _nextId = 1;
}

/**
 * Returns a shallow copy of all recorded log entries.
 *
 * The copy prevents external mutation of the internal array, though individual entry objects
 * are still shared references (callers should treat them as read-only).
 *
 * @returns {Object[]} Array of log entry objects.
 */
function getLogEntries() {
  return _logEntries.slice();
}

/**
 * Exports the entire log as a Relation Builder-compatible JSON relation definition.
 *
 * The returned object can be loaded directly by `initRelationInstance` to display the log
 * as an interactive table. Columns map 1-to-1 to log entry fields, with appropriate kind
 * types (id, datetime, select, string, textarea, int, float). The `level` column includes
 * conditional formatting rules that colour-code rows by severity (red for ERROR, amber for
 * WARN, blue for INFO, grey for DEBUG).
 *
 * The relation is configured as read-only (`editable: false`) with Structure and Saved views
 * available for inspection.
 *
 * @returns {Object} A complete relation JSON object with `pot`, `guid`, `name`, `columns`,
 *   `options`, `rel_options`, `items`, and `log` fields.
 */
function getLogRelation() {
  return {
    pot: 'relation',
    guid: '',
    name: 'system_log',
    columns: {
      id: 'id',
      timestamp: 'datetime',
      level: 'select',
      source: 'string',
      action: 'string',
      message: 'textarea',
      details: 'textarea',
      user: 'string',
      relation_uid: 'string',
      row_id: 'int',
      column: 'string',
      duration_ms: 'float'
    },
    options: {
      level: {
        DEBUG: 'DEBUG',
        INFO: 'INFO',
        WARN: 'WARN',
        ERROR: 'ERROR'
      }
    },
    rel_options: {
      editable: false,
      show_multicheck: false,
      show_natural_order: false,
      show_id: true,
      show_column_kind: true,
      show_stats: true,
      general_view_options: ['Table', 'Saved', 'Structure'],
      formatting: {
        level: [
          { type: 'value', operator: 'equals', value: 'ERROR', style: { backgroundColor: '#fee2e2', color: '#dc2626' } },
          { type: 'value', operator: 'equals', value: 'WARN', style: { backgroundColor: '#fef3c7', color: '#d97706' } },
          { type: 'value', operator: 'equals', value: 'INFO', style: { backgroundColor: '#dbeafe', color: '#2563eb' } },
          { type: 'value', operator: 'equals', value: 'DEBUG', style: { backgroundColor: '#f3f4f6', color: '#6b7280' } }
        ]
      }
    },
    items: _logEntries.map(e => [
      e.id, e.timestamp, e.level, e.source, e.action,
      e.message, e.details, e.user, e.relation_uid,
      e.row_id, e.column, e.duration_ms
    ]),
    log: []
  };
}

export {
  LOG_LEVELS,
  LOG_LEVEL_NAMES,
  setLogLevel,
  getLogLevel,
  rbLog,
  rbLogAction,
  rbLogWithContext,
  clearLog,
  getLogEntries,
  getLogRelation
};
