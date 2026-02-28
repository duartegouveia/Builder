// ─── FID (Friendly Identifier) Utilities ─────────────────────────────
function _rb(name) { return window._rb && window._rb[name]; }
export const NATO_PHONETIC = {
  'A': 'Alpha', 'B': 'Bravo', 'C': 'Charlie', 'D': 'Delta', 'E': 'Echo',
  'F': 'Foxtrot', 'G': 'Golf', 'H': 'Hotel', 'I': 'India', 'J': 'Juliet',
  'K': 'Kilo', 'L': 'Lima', 'M': 'Mike', 'N': 'November', 'O': 'Oscar',
  'P': 'Papa', 'Q': 'Quebec', 'R': 'Romeo', 'S': 'Sierra', 'T': 'Tango',
  'U': 'Uniform', 'V': 'Victor', 'W': 'Whiskey', 'X': 'X-ray', 'Y': 'Yankee',
  'Z': 'Zulu', '0': 'Zero', '1': 'One', '2': 'Two', '3': 'Three', '4': 'Four',
  '5': 'Five', '6': 'Six', '7': 'Seven', '8': 'Eight', '9': 'Niner'
};

/** Converts a FID string to NATO phonetic alphabet representation. @param {string} fid @returns {string} */
export function fidToNatoPhonetic(fid) {
  if (!fid) return '';
  return Array.from(String(fid)).map(ch => {
    const upper = ch.toUpperCase();
    return NATO_PHONETIC[upper] || ch;
  }).join(' ');
}

export const _fidSequenceCounters = {};

/** Gets next sequence number for a FID scope. @param {string} scope @returns {number} */
export function getNextFidSequence(scope) {
  const key = scope || '__global__';
  if (!_fidSequenceCounters[key]) _fidSequenceCounters[key] = 0;
  _fidSequenceCounters[key]++;
  return _fidSequenceCounters[key];
}

/** Resets the sequence counter for a FID scope. @param {string} scope */
export function resetFidSequence(scope) {
  const key = scope || '__global__';
  _fidSequenceCounters[key] = 0;
}

/** Initializes FID sequence counters from existing relation data. @param {Object} st - relation state @param {number} colIdx */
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

/** Parses a FID value into its segment components. @param {string} fid @param {Array} segments @returns {Object} */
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

/** Generates a new FID based on configured segments. @param {Object} st @param {number} colIdx @param {Array} row @returns {string} */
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

/** Validates a FID value (non-empty string). @param {string} value @returns {boolean} */
export function validateFid(value) {
  return typeof value === 'string' && value.length > 0;
}

/** Returns default FID segment configuration. @returns {Object} */
export function getDefaultFidConfig() {
  return {
    segments: [
      { type: 'literal', value: 'ID-' },
      { type: 'sequence', padding: 4 }
    ],
    scope: '__global__'
  };
}

/** Resets all FID sequences for a relation column. @param {Object} st @param {number} colIdx */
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

