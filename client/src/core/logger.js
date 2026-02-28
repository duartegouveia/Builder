const LOG_LEVELS = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3 };
const LOG_LEVEL_NAMES = ['DEBUG', 'INFO', 'WARN', 'ERROR'];

let _logEntries = [];
let _logLevel = LOG_LEVELS.INFO;
let _nextId = 1;

/** Sets the minimum log level. @param {number|string} level - LOG_LEVELS value or name (DEBUG/INFO/WARN/ERROR) */
function setLogLevel(level) {
  if (typeof level === 'string') {
    _logLevel = LOG_LEVELS[level.toUpperCase()] ?? LOG_LEVELS.INFO;
  } else {
    _logLevel = level;
  }
}

/** Returns the current minimum log level. @returns {number} */
function getLogLevel() {
  return _logLevel;
}

/** Logs a message at the specified level. @param {number} level - LOG_LEVELS constant @param {string} source - module/function origin @param {string} message - human-readable description @param {*} [details] - additional data (object or string) @returns {Object} log entry */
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

/** Logs a message at the specified level. @param {number} level - LOG_LEVELS constant @param {string} source - module/function origin @param {string} message - human-readable description @param {*} [details] - additional data (object or string) @returns {Object} log entry */
/** Logs a message with an action label. @param {number} level @param {string} source @param {string} action @param {string} message @param {*} [details] @returns {Object} */
function rbLogAction(level, source, action, message, details) {
  const entry = rbLog(level, source, message, details);
  if (entry) entry.action = action;
  return entry;
}

/** Logs a message at the specified level. @param {number} level - LOG_LEVELS constant @param {string} source - module/function origin @param {string} message - human-readable description @param {*} [details] - additional data (object or string) @returns {Object} log entry */
/** Logs a message with relation context. @param {number} level @param {string} source @param {string} message @param {Object} st - relation state @param {*} [details] @returns {Object} */
function rbLogWithContext(level, source, message, st, details) {
  const entry = rbLog(level, source, message, details);
  if (entry && st) {
    entry.relation_uid = st.uid || '';
  }
  return entry;
}

/** Clears all log entries and resets the ID counter. */
function clearLog() {
  _logEntries = [];
  _nextId = 1;
}

/** Returns a copy of all log entries. @returns {Array<Object>} */
function getLogEntries() {
  return _logEntries.slice();
}

/** Returns log entries as a Relation Builder-compatible JSON relation. @returns {Object} relation JSON with columns, items, options, rel_options */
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
