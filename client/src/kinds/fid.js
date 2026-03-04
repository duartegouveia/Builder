/**
 * @file FID (Friendly Identifier / Formatted ID) Utilities
 *
 * Provides segmented identifier generation, parsing, and validation for
 * the `fid` attribute kind. A FID is composed of configurable segments:
 * - `literal`: fixed text (e.g., "ID-", "/")
 * - `sequence`: auto-incrementing number with zero-padding
 * - `date`: formatted date component (YYYY, MM, DD)
 * - `reference`: value pulled from another column in the same row
 *
 * Sequences are scoped (global or per-entity) via `att.fid.scope`.
 *
 * Architecture notes:
 * - Uses `window._rb` dependency injection pattern for accessing relation-builder functions
 * - Sequence counters are stored in module-level `_fidSequenceCounters` (in-memory, not persisted)
 * - Re-initialization from existing data is required after page reload
 *
 * Potential issues:
 * - Sequence counters are volatile (module-level variable) — lost on page refresh unless
 *   `initFidSequenceFromRelation` is called at startup
 * - `generateFid` date replacement is order-sensitive: 'YYYY' must be replaced before 'YY'
 *   to avoid double-replacement; current order is correct but fragile if reordered
 * - `parseFidValue` uses indexOf on the segments array inside the loop, which is O(n²);
 *   acceptable for small segment counts (typically 2-5)
 * - No concurrency protection on sequence counters — two simultaneous `generateFid` calls
 *   could theoretically produce duplicates in async contexts (unlikely in single-threaded JS)
 */

function _rb(name) { return window._rb && window._rb[name]; }

/**
 * NATO phonetic alphabet mapping for FID readability.
 * Maps uppercase letters (A-Z) and digits (0-9) to their NATO phonetic equivalents.
 * Used by `fidToNatoPhonetic` to produce human-readable spoken representations of FIDs.
 * @type {Object.<string, string>}
 */
export const NATO_PHONETIC = {
  'A': 'Alpha', 'B': 'Bravo', 'C': 'Charlie', 'D': 'Delta', 'E': 'Echo',
  'F': 'Foxtrot', 'G': 'Golf', 'H': 'Hotel', 'I': 'India', 'J': 'Juliet',
  'K': 'Kilo', 'L': 'Lima', 'M': 'Mike', 'N': 'November', 'O': 'Oscar',
  'P': 'Papa', 'Q': 'Quebec', 'R': 'Romeo', 'S': 'Sierra', 'T': 'Tango',
  'U': 'Uniform', 'V': 'Victor', 'W': 'Whiskey', 'X': 'X-ray', 'Y': 'Yankee',
  'Z': 'Zulu', '0': 'Zero', '1': 'One', '2': 'Two', '3': 'Three', '4': 'Four',
  '5': 'Five', '6': 'Six', '7': 'Seven', '8': 'Eight', '9': 'Niner'
};

/**
 * Converts a FID string to its NATO phonetic alphabet representation.
 * Each character is mapped individually; unmapped characters (e.g., hyphens, spaces)
 * are passed through as-is. Useful for reading FIDs aloud unambiguously.
 *
 * @param {string} fid - The FID string to convert
 * @returns {string} Space-separated NATO phonetic words (e.g., "India Delta" for "ID")
 *
 * @example fidToNatoPhonetic("ID-001") // "India Delta - Zero Zero One"
 */
export function fidToNatoPhonetic(fid) {
  if (!fid) return '';
  return Array.from(String(fid)).map(ch => {
    const upper = ch.toUpperCase();
    return NATO_PHONETIC[upper] || ch;
  }).join(' ');
}

/**
 * Module-level sequence counters keyed by scope name.
 * Volatile — reset on page reload. Must be re-initialized via `initFidSequenceFromRelation`.
 * @type {Object.<string, number>}
 */
export const _fidSequenceCounters = {};

/**
 * Returns the next sequence number for a given FID scope, incrementing the counter.
 * If the scope has never been used, initializes it at 0 then increments to 1.
 * Uses `'__global__'` as the default scope when none is specified.
 *
 * @param {string} scope - The scope identifier (e.g., entity name or `'__global__'`)
 * @returns {number} The next sequence number (1-based)
 *
 * Note: No upper-bound or overflow protection. For very long-running sessions,
 * the counter grows unboundedly (unlikely to be an issue in practice).
 */
export function getNextFidSequence(scope) {
  const key = scope || '__global__';
  if (!_fidSequenceCounters[key]) _fidSequenceCounters[key] = 0;
  _fidSequenceCounters[key]++;
  return _fidSequenceCounters[key];
}

/**
 * Resets the sequence counter for a given FID scope back to 0.
 * The next call to `getNextFidSequence` for this scope will return 1.
 *
 * @param {string} scope - The scope identifier to reset (defaults to `'__global__'`)
 */
export function resetFidSequence(scope) {
  const key = scope || '__global__';
  _fidSequenceCounters[key] = 0;
}

/**
 * Initializes FID sequence counters by scanning existing relation data to find the
 * maximum sequence value already in use. This prevents duplicate FIDs after a page reload.
 *
 * Pattern: Iterates all rows, parses each FID value using `parseFidValue`, extracts
 * numeric values from `sequence`-type segments, and sets the counter to the max found.
 *
 * @param {Object} st - The relation state object containing `relation.items` and column metadata
 * @param {number} colIdx - The column index of the FID attribute
 *
 * Dependencies: Uses `_rb('getAtt')` to access attribute configuration.
 *
 * Potential issue: If `parseFidValue` fails to parse a row's FID (returns null or
 * incorrect parts), the max sequence may be underestimated, leading to potential
 * duplicate FIDs. The `parseInt` call handles non-numeric gracefully via `isNaN` check.
 */
export function initFidSequenceFromRelation(st, colIdx) {
  const att = _rb('getAtt')(st, colIdx);
  if (!att || !att.fid) return;
  const segments = att.fid.segments || [];
  let maxSeq = 0;
  st.relation.items.forEach(row => {
    const val = row[colIdx];
    if (!val) return;
    segments.forEach((seg, sIdx) => {
      if (seg.type === 'sequence') {
        const parts = parseFidValue(val, segments);
        if (parts && parts[sIdx]) {
          const num = parseInt(parts[sIdx], 10);
          if (!isNaN(num) && num > maxSeq) maxSeq = num;
        }
      }
    });
  });
  const scope = att.fid.scope || '__global__';
  _fidSequenceCounters[scope] = maxSeq;
}

/**
 * Parses a FID value string back into its constituent segment parts.
 * Uses a positional cursor to walk through the FID string, extracting each
 * segment's value based on its type and expected format.
 *
 * Parsing strategy by segment type:
 * - `literal`: exact match at current position; advances by literal length
 * - `sequence`: greedy digit extraction (all consecutive digits)
 * - `date`: fixed-length extraction based on format string length
 * - `reference`: greedy extraction until the next literal segment is found (lookahead)
 *
 * @param {string} fid - The FID string to parse
 * @param {Array<Object>} segments - The segment configuration array from `att.fid.segments`
 * @returns {Array<string>|null} Array of extracted segment values (parallel to segments), or null if inputs invalid
 *
 * Potential issues:
 * - Uses `segments.indexOf(seg)` inside the loop to find the next segment for reference
 *   lookahead — this is O(n) per iteration but segments arrays are typically small (2-5 items)
 * - If a literal doesn't match at the expected position, an empty string is pushed but
 *   the cursor `pos` is NOT advanced, which could cause subsequent segments to misalign
 * - Reference segment parsing relies on the next segment being a literal for boundary
 *   detection; if the next segment is non-literal, it consumes the rest of the string
 */
export function parseFidValue(fid, segments) {
  if (!fid || !segments || !segments.length) return null;
  const parts = [];
  let pos = 0;
  const fidStr = String(fid);
  for (const seg of segments) {
    if (seg.type === 'literal') {
      const lit = seg.value || '';
      if (fidStr.substring(pos, pos + lit.length) === lit) {
        parts.push(lit);
        pos += lit.length;
      } else {
        parts.push('');
      }
    } else if (seg.type === 'sequence') {
      const pad = seg.padding || 1;
      let numStr = '';
      while (pos < fidStr.length && /\d/.test(fidStr[pos])) {
        numStr += fidStr[pos];
        pos++;
      }
      parts.push(numStr);
    } else if (seg.type === 'date') {
      const fmt = seg.format || 'YYYY';
      const len = fmt.length;
      parts.push(fidStr.substring(pos, pos + len));
      pos += len;
    } else if (seg.type === 'reference') {
      let refStr = '';
      const nextSeg = segments[segments.indexOf(seg) + 1];
      const nextLit = nextSeg && nextSeg.type === 'literal' ? (nextSeg.value || '') : null;
      while (pos < fidStr.length) {
        if (nextLit && fidStr.substring(pos, pos + nextLit.length) === nextLit) break;
        refStr += fidStr[pos];
        pos++;
      }
      parts.push(refStr);
    } else {
      parts.push('');
    }
  }
  return parts;
}

/**
 * Generates a new FID string based on the attribute's segment configuration.
 * Builds the FID by concatenating each segment's computed value:
 * - `literal`: appends the fixed text
 * - `sequence`: increments and appends the scoped counter (zero-padded)
 * - `date`: formats current date using the segment's format string
 * - `reference`: pulls a value from another column in the same row (truncated to max_length)
 *
 * @param {Object} st - The relation state object
 * @param {number} colIdx - The column index of the FID attribute
 * @param {Array} row - The data row (used for reference segments)
 * @returns {string} The generated FID string, or empty string if configuration is missing
 *
 * Dependencies: Uses `_rb('getAtt')` for attribute config, `getNextFidSequence` for counters.
 *
 * Potential issues:
 * - Date replacement is order-sensitive: 'YYYY' is replaced before 'YY'. If 'YY' were
 *   replaced first, it would corrupt the 'YYYY' replacement. Current order is correct.
 * - `seg.padding` defaults to 3 in generation but to 1 in parsing (`parseFidValue`) —
 *   inconsistent defaults, though parsing is greedy so it still works
 * - Reference segments with `max_length` truncate silently — no warning if value is clipped
 * - No validation that reference column exists; returns empty string for missing columns
 */
export function generateFid(st, colIdx, row) {
  const att = _rb('getAtt')(st, colIdx);
  if (!att || !att.fid || !att.fid.segments) return '';
  const segments = att.fid.segments;
  const scope = att.fid.scope || '__global__';
  let result = '';
  for (const seg of segments) {
    if (seg.type === 'literal') {
      result += seg.value || '';
    } else if (seg.type === 'sequence') {
      const num = getNextFidSequence(scope);
      const pad = seg.padding || 3;
      result += String(num).padStart(pad, '0');
    } else if (seg.type === 'date') {
      const now = new Date();
      const fmt = seg.format || 'YYYY';
      let dateStr = fmt;
      dateStr = dateStr.replace('YYYY', now.getFullYear());
      dateStr = dateStr.replace('YY', String(now.getFullYear()).slice(-2));
      dateStr = dateStr.replace('MM', String(now.getMonth() + 1).padStart(2, '0'));
      dateStr = dateStr.replace('DD', String(now.getDate()).padStart(2, '0'));
      result += dateStr;
    } else if (seg.type === 'reference') {
      const refCol = seg.column;
      if (refCol && row) {
        const refIdx = st.columnNames.indexOf(refCol);
        if (refIdx >= 0) {
          const refVal = row[refIdx];
          const maxLen = seg.max_length || 10;
          result += String(refVal || '').substring(0, maxLen);
        }
      }
    }
  }
  return result;
}

/**
 * Validates a FID value — checks that it is a non-empty string.
 * This is a minimal validation; it does not verify segment structure or format compliance.
 *
 * @param {string} value - The FID value to validate
 * @returns {boolean} True if value is a non-empty string
 *
 * Note: Could be extended to validate against the segment configuration (e.g., regex match),
 * but currently only checks for presence.
 */
export function validateFid(value) {
  return typeof value === 'string' && value.length > 0;
}

/**
 * Returns the default FID segment configuration for new FID attributes.
 * Default configuration generates IDs like "ID-0001", "ID-0002", etc.
 *
 * @returns {{ segments: Array<Object>, scope: string }} Default config with a literal "ID-"
 *   prefix and a 4-digit zero-padded sequence, using global scope
 */
export function getDefaultFidConfig() {
  return {
    segments: [
      { type: 'literal', value: 'ID-' },
      { type: 'sequence', padding: 4 }
    ],
    scope: '__global__'
  };
}

/**
 * Resets the FID sequence for a relation column and regenerates all FID values.
 * Clears the scope's counter, then iterates all rows and assigns new FIDs in order.
 * This effectively renumbers all FIDs sequentially starting from 1.
 *
 * @param {Object} st - The relation state object
 * @param {number} colIdx - The column index of the FID attribute
 *
 * Dependencies: Uses `_rb('getAtt')`, `resetFidSequence`, `generateFid`.
 *
 * Side effects: Mutates all rows in `st.relation.items` at position `colIdx`.
 *
 * Note: If reference segments depend on other column values, those values must already
 * be populated in the rows for correct FID generation. Order of row iteration matches
 * array order (not sort order), which may produce different numbering than expected
 * if the user has sorted the table.
 */
export function resetFidSequences(st, colIdx) {
  const att = _rb('getAtt')(st, colIdx);
  if (!att || !att.fid) return;
  const scope = att.fid.scope || '__global__';
  resetFidSequence(scope);
  const items = st.relation.items;
  items.forEach(row => {
    row[colIdx] = generateFid(st, colIdx, row);
  });
}
