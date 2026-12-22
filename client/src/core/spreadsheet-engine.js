/**
 * @module core/spreadsheet-engine
 * @description Excel-style formula engine for the Relation Builder "Folha de Cálculo"
 * (Spreadsheet) view.
 *
 * Wraps {@link https://github.com/LesterLyu/fast-formula-parser fast-formula-parser}
 * (MIT, framework-agnostic) which parses A1/$A$1 references + ranges and ships the
 * full Excel function catalogue (IF, SUM, VLOOKUP, XLOOKUP, ...). We own the
 * address space: `onCell`/`onRange` resolve a reference against the relation's
 * CURRENT SORT ORDER, so the grid the user sees and the formula address space stay
 * aligned. Cross-relation lookups (VLOOKUP into another table) resolve other
 * relations by sheet name.
 *
 * Two reference notations are supported in authored formulas:
 *   - A1 / $A$1  — standard, relative rows auto-shift when a per-column formula is
 *     propagated down (authored for the first data row, filled down like Excel).
 *   - L1C3       — Portuguese Linha/Coluna (R1C1-style). `L3C2` is an ABSOLUTE cell
 *     (row 3, column 2). `L[dr]C[dc]` is RELATIVE to the current cell. Both are
 *     converted to A1 before parsing.
 *
 * Per-column formulas are stored on the att's derived config (`mode:'spreadsheet'`,
 * `formula:'=A1*B1'`) so they flow through the unified read-only derived path
 * ({@link module:core/derived}); the derived engine delegates `mode:'spreadsheet'`
 * cells here. Computed cells are therefore always read-only, in every view.
 *
 * Dependencies are injected ({@link setSpreadsheetEngineDeps}) to avoid a circular
 * import with core/derived.js (which calls back into this module).
 */

import FormulaParser from 'fast-formula-parser';

/** @private Injected dependency container. */
let _deps = {};

/**
 * Injects external dependencies. Called once during bootstrap.
 * Expected shape: { getSortedIndices, getVisibleColumnIndices, getGroupByColumns,
 *   resolveDerivedCell, getAllEntities }.
 * @param {Object} deps
 */
export function setSpreadsheetEngineDeps(deps) {
  _deps = { ..._deps, ...(deps || {}) };
}

// ---------------------------------------------------------------------------
// Locale-tolerant function names. fast-formula-parser only knows the English
// (Excel) function names, so a localized name written by a pt/es/fr/it/de user
// is normalized to its canonical English name before parsing.
// ---------------------------------------------------------------------------

/**
 * Localized spreadsheet function name -> canonical English name. Keys are
 * upper-cased; only names that differ from English need an entry.
 */
export const LOCALIZED_FUNCTION_NAMES = {
  // pt
  'SOMA': 'SUM', 'MÉDIA': 'AVERAGE', 'MEDIA': 'AVERAGE', 'CONT.NÚM': 'COUNT',
  'CONT.NUM': 'COUNT', 'CONT.VALORES': 'COUNTA', 'CONT.SE': 'COUNTIF',
  'SOMASE': 'SUMIF', 'SE': 'IF', 'SEERRO': 'IFERROR', 'MÁXIMO': 'MAX',
  'MAXIMO': 'MAX', 'MÍNIMO': 'MIN', 'MINIMO': 'MIN', 'ARRED': 'ROUND',
  'ABS': 'ABS', 'CONCATENAR': 'CONCATENATE', 'ESQUERDA': 'LEFT',
  'DIREITA': 'RIGHT', 'NÚM.CARACT': 'LEN', 'NUM.CARACT': 'LEN', 'HOJE': 'TODAY',
  'AGORA': 'NOW', 'E': 'AND', 'OU': 'OR', 'NÃO': 'NOT', 'NAO': 'NOT',
  'PROCV': 'VLOOKUP',
  // es
  'PROMEDIO': 'AVERAGE', 'CONTAR': 'COUNT', 'CONTARA': 'COUNTA',
  'CONTAR.SI': 'COUNTIF', 'SUMAR.SI': 'SUMIF', 'SI': 'IF', 'SI.ERROR': 'IFERROR',
  'REDONDEAR': 'ROUND', 'CONCATENAR': 'CONCATENATE', 'IZQUIERDA': 'LEFT',
  'DERECHA': 'RIGHT', 'LARGO': 'LEN', 'HOY': 'TODAY', 'AHORA': 'NOW',
  'Y': 'AND', 'O': 'OR', 'NO': 'NOT', 'BUSCARV': 'VLOOKUP',
  // fr
  'SOMME': 'SUM', 'MOYENNE': 'AVERAGE', 'NB': 'COUNT', 'NBVAL': 'COUNTA',
  'NB.SI': 'COUNTIF', 'SOMME.SI': 'SUMIF', 'SIERREUR': 'IFERROR',
  'ARRONDI': 'ROUND', 'GAUCHE': 'LEFT', 'DROITE': 'RIGHT', 'NBCAR': 'LEN',
  'AUJOURDHUI': 'TODAY', "AUJOURD'HUI": 'TODAY', 'MAINTENANT': 'NOW',
  'ET': 'AND', 'OU': 'OR', 'NON': 'NOT', 'RECHERCHEV': 'VLOOKUP', 'SI': 'IF',
  // it
  'SOMMA': 'SUM', 'CONTA.NUMERI': 'COUNT', 'CONTA.VALORI': 'COUNTA',
  'CONTA.SE': 'COUNTIF', 'SOMMA.SE': 'SUMIF', 'SE.ERRORE': 'IFERROR',
  'ARROTONDA': 'ROUND', 'SINISTRA': 'LEFT', 'DESTRA': 'RIGHT', 'LUNGHEZZA': 'LEN',
  'OGGI': 'TODAY', 'ADESSO': 'NOW', 'CERCA.VERT': 'VLOOKUP',
  // de
  'SUMME': 'SUM', 'MITTELWERT': 'AVERAGE', 'ANZAHL': 'COUNT', 'ANZAHL2': 'COUNTA',
  'ZÄHLENWENN': 'COUNTIF', 'ZAEHLENWENN': 'COUNTIF', 'SUMMEWENN': 'SUMIF',
  'WENN': 'IF', 'WENNFEHLER': 'IFERROR', 'RUNDEN': 'ROUND', 'VERKETTEN': 'CONCATENATE',
  'LINKS': 'LEFT', 'RECHTS': 'RIGHT', 'LÄNGE': 'LEN', 'LAENGE': 'LEN',
  'HEUTE': 'TODAY', 'JETZT': 'NOW', 'UND': 'AND', 'ODER': 'OR', 'NICHT': 'NOT',
  'SVERWEIS': 'VLOOKUP'
};

/**
 * Rewrites localized function names (a name token immediately followed by `(`)
 * to their canonical English equivalents, leaving string literals untouched.
 * @param {string} formula
 * @returns {string}
 */
export function normalizeFunctionNames(formula) {
  const re = /([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9_.']*)(\s*\()/g;
  return replaceOutsideStrings(formula, re, (full, name, tail) => {
    const canon = LOCALIZED_FUNCTION_NAMES[name.toUpperCase()];
    return canon ? canon + tail : full;
  });
}

// ---------------------------------------------------------------------------
// Address helpers (A1 / L#C# <-> row,col). Rows and cols are 1-based.
// ---------------------------------------------------------------------------

/**
 * Converts a 1-based column number to spreadsheet letters (1->A, 27->AA).
 * @param {number} n
 * @returns {string}
 */
export function columnNumberToLetter(n) {
  let s = '';
  let x = Math.floor(n);
  while (x > 0) {
    const rem = (x - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    x = Math.floor((x - 1) / 26);
  }
  return s || '';
}

/**
 * Converts spreadsheet column letters to a 1-based column number (A->1, AA->27).
 * @param {string} s
 * @returns {number} 0 when invalid.
 */
export function columnLetterToNumber(s) {
  if (!s || typeof s !== 'string') return 0;
  const up = s.toUpperCase();
  let n = 0;
  for (let i = 0; i < up.length; i++) {
    const c = up.charCodeAt(i) - 64;
    if (c < 1 || c > 26) return 0;
    n = n * 26 + c;
  }
  return n;
}

/**
 * Builds the A1 label for a 1-based (row, col), optionally with absolute anchors.
 * @param {number} row
 * @param {number} col
 * @param {boolean} [absRow=false]
 * @param {boolean} [absCol=false]
 * @returns {string}
 */
export function cellToA1(row, col, absRow = false, absCol = false) {
  return (absCol ? '$' : '') + columnNumberToLetter(col) + (absRow ? '$' : '') + row;
}

/**
 * Builds the L#C# (Linha/Coluna) label for a 1-based (row, col).
 * @param {number} row
 * @param {number} col
 * @returns {string}
 */
export function cellToLC(row, col) {
  return 'L' + row + 'C' + col;
}

/**
 * Parses a single A1 reference into its parts.
 * @param {string} ref
 * @returns {{col:number,row:number,absCol:boolean,absRow:boolean}|null}
 */
export function parseA1Ref(ref) {
  const m = /^(\$?)([A-Za-z]{1,3})(\$?)(\d+)$/.exec(String(ref || '').trim());
  if (!m) return null;
  return {
    absCol: m[1] === '$',
    col: columnLetterToNumber(m[2]),
    absRow: m[3] === '$',
    row: parseInt(m[4], 10)
  };
}

/**
 * @private
 * Runs a regex replacement over a formula string while leaving the contents of
 * double-quoted string literals untouched (so a ref-like token inside a string
 * is not rewritten).
 * @param {string} formula
 * @param {RegExp} regex - must be a global regex.
 * @param {function(...*):string} replacer
 * @returns {string}
 */
function replaceOutsideStrings(formula, regex, replacer) {
  let out = '';
  let i = 0;
  const s = String(formula);
  while (i < s.length) {
    const ch = s[i];
    if (ch === '"') {
      let j = i + 1;
      while (j < s.length) {
        if (s[j] === '"') {
          if (s[j + 1] === '"') { j += 2; continue; } // escaped quote
          break;
        }
        j++;
      }
      out += s.slice(i, Math.min(j + 1, s.length));
      i = j + 1;
    } else {
      let j = i;
      while (j < s.length && s[j] !== '"') j++;
      const segment = s.slice(i, j);
      out += segment.replace(regex, replacer);
      i = j;
    }
  }
  return out;
}

/**
 * @private
 * Resolves one L#C# coordinate part (`5` absolute, `[2]`/`[-1]` relative).
 * @param {string} token
 * @param {number} current - 1-based current row or col for relative resolution.
 * @returns {number}
 */
function resolveLCPart(token, current) {
  const t = String(token).trim();
  if (t[0] === '[') {
    const delta = parseInt(t.slice(1, -1), 10) || 0;
    return current + delta;
  }
  return parseInt(t, 10);
}

/**
 * Converts L#C# / L[dr]C[dc] references in a formula to absolute A1 references.
 * Absolute L#C# becomes `$X$N`; relative `L[dr]C[dc]` is resolved against the
 * current (row, col) and also emitted as an absolute A1 ref so a later relative
 * row-shift will not move it.
 * @param {string} formula
 * @param {number} curRow - 1-based current row.
 * @param {number} curCol - 1-based current col.
 * @returns {string}
 */
export function convertLCToA1(formula, curRow, curCol) {
  const re = /(?<![A-Za-z0-9_$])L(\[-?\d+\]|\d+)C(\[-?\d+\]|\d+)(?![A-Za-z0-9_])/gi;
  return replaceOutsideStrings(formula, re, (full, rowTok, colTok) => {
    const row = resolveLCPart(rowTok, curRow);
    const col = resolveLCPart(colTok, curCol);
    if (!(row >= 1) || !(col >= 1)) return full;
    return cellToA1(row, col, true, true);
  });
}

/**
 * Shifts the row component of every RELATIVE A1 reference by `deltaRows`.
 * Absolute rows (`$5`) are left untouched. Used to propagate a per-column formula
 * (authored for the first data row) down to row R by `deltaRows = R - 1`.
 * @param {string} formula
 * @param {number} deltaRows
 * @returns {string}
 */
export function adjustRelativeRows(formula, deltaRows) {
  if (!deltaRows) return formula;
  const re = /(?<![A-Za-z0-9_$])(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![A-Za-z0-9_(])/g;
  return replaceOutsideStrings(formula, re, (full, absCol, letters, absRow, digits) => {
    if (absRow === '$') return full; // absolute row, do not shift
    if (columnLetterToNumber(letters) === 0) return full; // not a real column
    const newRow = parseInt(digits, 10) + deltaRows;
    if (newRow < 1) return full;
    return absCol + letters + absRow + newRow;
  });
}

// ---------------------------------------------------------------------------
// Value resolution against the live relation in current sort order.
// ---------------------------------------------------------------------------

/**
 * @private Coerces a raw cell value into something the parser can compute with.
 */
function coerceValue(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number' || typeof v === 'boolean') return v;
  if (typeof v === 'string') {
    const t = v.trim();
    if (t === '') return null;
    if (!isNaN(Number(t)) && /^[-+]?[0-9.eE]+$/.test(t)) return Number(t);
    return v;
  }
  if (typeof v === 'object') {
    if ('value' in v && (typeof v.value === 'number' || typeof v.value === 'boolean' || typeof v.value === 'string')) {
      return coerceValue(v.value);
    }
    return null; // associations/objects are not scalar
  }
  return v;
}

/**
 * Builds the address model for a relation: the ordered row indices (current sort
 * order) and the column indices that own grid letters (visible, non-grouped).
 * @param {Object} st
 * @returns {{sheetName:string, orderedRowIdx:number[], letterCols:number[], colSig:string}}
 */
export function buildAddressModel(st) {
  const items = (st.relation && st.relation.items) || [];
  let orderedRowIdx = _deps.getSortedIndices ? _deps.getSortedIndices(st) : null;
  if (!Array.isArray(orderedRowIdx) || orderedRowIdx.length === 0) {
    orderedRowIdx = items.map((_, i) => i);
  }
  const grouped = _deps.getGroupByColumns ? (_deps.getGroupByColumns(st) || []) : [];
  let vis = _deps.getVisibleColumnIndices ? _deps.getVisibleColumnIndices(st) : null;
  if (!Array.isArray(vis)) vis = (st.columnNames || []).map((_, i) => i);
  const letterCols = vis.filter((ci) => !grouped.includes(ci));
  return {
    sheetName: (st.relation && st.relation.name) || 'Sheet1',
    orderedRowIdx,
    letterCols,
    colSig: letterCols.join(',')
  };
}

/**
 * @private Reads a local cell value (derived-aware) with a re-entrancy guard so
 * mutually-referencing formula columns cannot infinite-loop.
 */
function localCellValue(st, relRowIdx, relColIdx) {
  if (relRowIdx == null || relColIdx == null) return null;
  const stack = st._ssEvalStack || (st._ssEvalStack = new Set());
  const key = relColIdx + ':' + relRowIdx;
  if (stack.has(key)) return null; // cycle — treat as blank
  stack.add(key);
  try {
    if (_deps.resolveDerivedCell) {
      const d = _deps.resolveDerivedCell(st, relRowIdx, relColIdx);
      if (d) return d.error ? null : coerceValue(d.value);
    }
    const row = (st.relation.items || [])[relRowIdx];
    return coerceValue(row ? row[relColIdx] : null);
  } finally {
    stack.delete(key);
  }
}

/**
 * @private Resolves a single cell reference (local or cross-sheet) to a value.
 */
function resolveCell(st, model, sheet, row, col) {
  if (!sheet || sheet === model.sheetName) {
    const relRowIdx = model.orderedRowIdx[row - 1];
    const relColIdx = model.letterCols[col - 1];
    if (relRowIdx === undefined || relColIdx === undefined) return null;
    return localCellValue(st, relRowIdx, relColIdx);
  }
  const all = _deps.getAllEntities ? (_deps.getAllEntities() || {}) : {};
  const e = all[sheet];
  if (!e) return null;
  const item = (e.items || [])[row - 1];
  if (!item) return null;
  return coerceValue(item[col - 1]);
}

/**
 * @private Modern Excel functions that fast-formula-parser does NOT ship
 * (XLOOKUP/XMATCH/MATCH/SWITCH/TEXTJOIN). Registered as custom functions so
 * spreadsheet formulas match user expectations. Built once and memoized.
 */
let _customFns = null;
function getCustomFunctions() {
  if (_customFns) return _customFns;
  const H = FormulaParser.FormulaHelpers;
  const Types = FormulaParser.Types;
  const Err = FormulaParser.FormulaError;

  const flatten = (a) => {
    const out = [];
    (Array.isArray(a) ? a : [[a]]).forEach((row) => {
      (Array.isArray(row) ? row : [row]).forEach((v) => out.push(v));
    });
    return out;
  };
  const acceptArray = (arg) => {
    try {
      return flatten(H.accept(arg, Types.ARRAY, undefined, false));
    } catch (e) {
      return [H.accept(arg)];
    }
  };

  // Shared exact/approximate finder for XLOOKUP & XMATCH.
  // mode: 0 exact, -1 exact-or-next-smaller, 1 exact-or-next-larger.
  // search: 1 first-to-last, -1 last-to-first. Returns 0-based index or -1.
  const lookupIndex = (lv, lookup, mode, search) => {
    const order = [];
    for (let i = 0; i < lookup.length; i++) order.push(i);
    if (search === -1) order.reverse();
    let nextSmaller = -1, nextSmallerVal = -Infinity;
    let nextLarger = -1, nextLargerVal = Infinity;
    for (const i of order) {
      const cur = lookup[i];
      if (cur === lv) return i;
      if (typeof cur === 'number' && typeof lv === 'number') {
        if (mode === -1 && cur < lv && cur > nextSmallerVal) { nextSmallerVal = cur; nextSmaller = i; }
        if (mode === 1 && cur > lv && cur < nextLargerVal) { nextLargerVal = cur; nextLarger = i; }
      }
    }
    if (mode === -1) return nextSmaller;
    if (mode === 1) return nextLarger;
    return -1;
  };

  _customFns = {
    XLOOKUP: (lookupValue, lookupArray, returnArray, ifNotFound, matchMode, searchMode) => {
      const lv = H.accept(lookupValue);
      const lookup = acceptArray(lookupArray);
      const ret = acceptArray(returnArray);
      if (lookup.length === 0 || lookup.length !== ret.length) throw Err.NA;
      const mode = matchMode === undefined ? 0 : H.accept(matchMode, Types.NUMBER);
      const search = searchMode === undefined ? 1 : H.accept(searchMode, Types.NUMBER);
      const idx = lookupIndex(lv, lookup, mode, search);
      if (idx === -1) {
        if (ifNotFound !== undefined) return H.accept(ifNotFound);
        throw Err.NA;
      }
      return ret[idx];
    },
    XMATCH: (lookupValue, lookupArray, matchMode, searchMode) => {
      const lv = H.accept(lookupValue);
      const lookup = acceptArray(lookupArray);
      const mode = matchMode === undefined ? 0 : H.accept(matchMode, Types.NUMBER);
      const search = searchMode === undefined ? 1 : H.accept(searchMode, Types.NUMBER);
      const idx = lookupIndex(lv, lookup, mode, search);
      if (idx === -1) throw Err.NA;
      return idx + 1;
    },
    MATCH: (lookupValue, lookupArray, matchType) => {
      const lv = H.accept(lookupValue);
      const lookup = acceptArray(lookupArray);
      const mt = matchType === undefined ? 1 : H.accept(matchType, Types.NUMBER);
      if (mt === 0) {
        const i = lookup.indexOf(lv);
        if (i === -1) throw Err.NA;
        return i + 1;
      }
      let best = -1;
      for (let i = 0; i < lookup.length; i++) {
        const cur = lookup[i];
        if (cur === lv) return i + 1;
        if (typeof cur === 'number' && typeof lv === 'number') {
          if (mt === 1 && cur <= lv) best = i;
          else if (mt === -1 && cur >= lv) best = i;
        }
      }
      if (best === -1) throw Err.NA;
      return best + 1;
    },
    SWITCH: (...args) => {
      if (args.length < 3) throw Err.VALUE;
      const expr = H.accept(args[0]);
      let i = 1;
      for (; i + 1 < args.length; i += 2) {
        if (H.accept(args[i]) === expr) return H.accept(args[i + 1]);
      }
      if (i < args.length) return H.accept(args[i]); // trailing default
      throw Err.NA;
    },
    TEXTJOIN: (delimiter, ignoreEmpty, ...texts) => {
      const delim = H.accept(delimiter, Types.STRING);
      const ignore = H.accept(ignoreEmpty, Types.BOOLEAN, true);
      const parts = [];
      texts.forEach((arg) => {
        acceptArray(arg).forEach((v) => {
          if (v === null || v === undefined || v === '') { if (!ignore) parts.push(''); }
          else parts.push(String(v));
        });
      });
      return parts.join(delim);
    }
  };
  return _customFns;
}

/**
 * @private Builds (and caches per address-model) a FormulaParser bound to `st`.
 */
function getParser(st) {
  const model = buildAddressModel(st);
  const cache = st._ssParserCache;
  if (cache && cache.idxRef === model.orderedRowIdx && cache.colSig === model.colSig) {
    cache.model = model;
    return { parser: cache.parser, model };
  }
  const parser = new FormulaParser({
    functions: getCustomFunctions(),
    onCell: (ref) => {
      const m = (st._ssParserCache && st._ssParserCache.model) || model;
      const v = resolveCell(st, m, ref.sheet, ref.row, ref.col);
      return v === null ? null : v;
    },
    onRange: (ref) => {
      const m = (st._ssParserCache && st._ssParserCache.model) || model;
      const out = [];
      for (let r = ref.from.row; r <= ref.to.row; r++) {
        const line = [];
        for (let c = ref.from.col; c <= ref.to.col; c++) {
          const v = resolveCell(st, m, ref.sheet, r, c);
          line.push(v === null ? null : v);
        }
        out.push(line);
      }
      return out;
    }
  });
  st._ssParserCache = { idxRef: model.orderedRowIdx, colSig: model.colSig, parser, model };
  return { parser, model };
}

/**
 * @private Detects a fast-formula-parser FormulaError return value.
 */
function isFormulaError(v) {
  return v !== null && typeof v === 'object' && typeof v._error === 'string';
}

/**
 * Evaluates a per-column spreadsheet formula for one cell. Called by the unified
 * derived resolver for `mode:'spreadsheet'` columns, so the result renders the
 * same way in the Table and Spreadsheet views (always read-only).
 *
 * @param {Object} st - Relation state.
 * @param {number} rowIdx - Relation row index (NOT the spreadsheet row number).
 * @param {number} colIdx - Relation column index.
 * @param {Object} cfg - Derived config: { formula, type, options }.
 * @returns {{ value:*, type:string, options:Object, error:(string|null) }}
 */
export function evaluateSpreadsheet(st, rowIdx, colIdx, cfg) {
  const type = (cfg && cfg.type) || 'number';
  const options = (cfg && cfg.options && typeof cfg.options === 'object') ? cfg.options : {};
  const raw = String((cfg && cfg.formula) || '').trim();
  if (!raw) return { value: null, type, options, error: 'empty' };

  const { parser, model } = getParser(st);
  const R = model.orderedRowIdx.indexOf(rowIdx) + 1;
  let C = model.letterCols.indexOf(colIdx) + 1;
  if (C < 1) C = (model.letterCols.length || 0) + 1; // formula col not in grid letters
  if (R < 1) return { value: null, type, options, error: '#REF!' };

  let f = raw[0] === '=' ? raw.slice(1) : raw;
  try {
    f = normalizeFunctionNames(f);
    f = convertLCToA1(f, R, C);
    f = adjustRelativeRows(f, R - 1);
    let val = parser.parse(f, { sheet: model.sheetName, row: R, col: C });
    if (isFormulaError(val)) return { value: val._error, type, options, error: null };
    if (val && typeof val === 'object' && 'result' in val) val = val.result;
    return { value: val, type, options, error: null };
  } catch (e) {
    return { value: null, type, options, error: (e && e.message) ? e.message : String(e) };
  }
}

/**
 * Returns the display addresses (A1 + L#C#) for a relation cell, using the cell's
 * position in the current sort order and the grid column letters.
 * @param {Object} st
 * @param {number} rowIdx - Relation row index.
 * @param {number} colIdx - Relation column index.
 * @returns {{a1:string, lc:string, row:number, col:number}|null}
 */
export function getCellAddress(st, rowIdx, colIdx) {
  const model = buildAddressModel(st);
  const R = model.orderedRowIdx.indexOf(rowIdx) + 1;
  const C = model.letterCols.indexOf(colIdx) + 1;
  if (R < 1 || C < 1) return null;
  return { a1: cellToA1(R, C), lc: cellToLC(R, C), row: R, col: C };
}

/**
 * Reads the raw (derived-aware) value of a relation cell by its relation row/column
 * indices. Used by the spreadsheet view to apply number formatting on top of the
 * value already rendered by the reused Table renderer.
 * @param {Object} st
 * @param {number} rowIdx - Relation row index.
 * @param {number} colIdx - Relation column index.
 * @returns {*} The coerced cell value (number/string/boolean) or null.
 */
export function getCellValue(st, rowIdx, colIdx) {
  return localCellValue(st, rowIdx, colIdx);
}

/**
 * Row-number offset (0-based) for the first row of the current page, used to
 * keep A1/L#C# addresses aligned with the visible page. Tolerates a non-numeric
 * page size (e.g. the "all" option) by treating it as a single unpaged page,
 * so the offset is 0 and row numbers start at 1.
 * @param {number|string} pageSize
 * @param {number} currentPage - 1-based.
 * @returns {number}
 */
export function pageRowOffset(pageSize, currentPage) {
  const n = (typeof pageSize === 'number' && isFinite(pageSize)) ? pageSize : 0;
  return n > 0 ? (Math.max(1, currentPage) - 1) * n : 0;
}
