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
import { lex as lexSpreadsheetFormula } from 'fast-formula-parser/grammar/lexing.js';
import { getRowId } from './utils.js';

/** @private Error thrown during evaluation when a circular cell dependency is hit. */
class SpreadsheetCycleError extends Error {
  constructor(msg = '#CYCLE!') {
    super(msg);
    this.name = 'SpreadsheetCycleError';
    this.code = 'CYCLE';
  }
}

/** @private Error thrown when an upstream derived cell fails or a reference is missing. */
class SpreadsheetRefError extends Error {
  constructor(msg = '#REF!') {
    super(msg);
    this.name = 'SpreadsheetRefError';
    this.code = 'REF';
  }
}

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
export function replaceOutsideStrings(formula, regex, replacer) {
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
 * order) and the column indices that own grid letters (including hidden columns).
 * @param {Object} st
 * @returns {{sheetName:string, orderedRowIdx:number[], letterCols:number[], extraCols:number[], colSig:string}}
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
  // A visibility change is not a column move. Reserve hidden slots, including
  // when a saved view opens with hidden columns. Keep navigation DOM-relative.
  const names = st.columnNames || [];
  const ui = st.rel_options?.uiState;
  const saved = ui?.ssColumnOrder || st._ssColumnOrder || [];
  const index = new Map(names.map((name,i) => [name,i]));
  const previous = new Set(saved.filter(name => index.has(name)));
  const order = [...previous, ...names.filter(name => !previous.has(name))];
  const visible = vis.filter(i => !grouped.includes(i) && names[i] != null);
  const visibleNames = visible.map(i => names[i]);
  const visibleSet = new Set(visibleNames);
  const last = st._ssVisibleNames;
  // Only a permutation of the same set changes the order, never hiding,
  // showing, or inserting a column. A new column gets a fresh letter.
  if ((!saved.length && visible.length === names.length) ||
      (last && last.length === visible.length && last.every(name => visibleSet.has(name)) && last.some((name,i)=>visibleNames[i] !== name))) {
    let j = 0;
    order.forEach((name,i) => { if (visibleSet.has(name)) order[i] = visibleNames[j++]; });
  }
  st._ssVisibleNames = visibleNames;
  st._ssColumnOrder = order;
  if (ui) ui.ssColumnOrder = order;
  const letterCols = order.map(name => index.get(name));
  const extraCols = [];
  return {
    sheetName: (st.relation && st.relation.name) || 'Sheet1',
    orderedRowIdx,
    letterCols,
    extraCols,
    colSig: letterCols.join(',') + '|' + extraCols.join(',')
  };
}

/**
 * Clears the cached FormulaParser instance for a relation state.
 * @param {Object} st
 */
export function clearSpreadsheetParserCache(st) {
  if (st && st._ssParserCache) st._ssParserCache = null;
}

/**
 * Rewrites bare column technical names (e.g. `preco * quantidade`) outside string
 * literals to absolute A1 references for the current ordered row `R`.
 * Function calls (followed by `(`), sheet qualifiers (`Sheet!A1`), boolean
 * literals (`TRUE`/`FALSE`), and tokens not matching a column name are left untouched.
 * @param {string} formula
 * @param {string[]} columnNames
 * @param {{letterCols:number[], extraCols?:number[]}} model
 * @param {number} curRow - 1-based current ordered row.
 * @returns {string}
 */
export function resolveColumnNameRefs(formula, columnNames, model, curRow) {
  if (!Array.isArray(columnNames) || columnNames.length === 0 || !model) return formula;
  const colToGridNum = new Map();
  const letterCols = model.letterCols || [];
  const extraCols = model.extraCols || [];
  letterCols.forEach((colIdx, i) => {
    const name = columnNames[colIdx];
    if (name) colToGridNum.set(name, i + 1);
  });
  extraCols.forEach((colIdx, i) => {
    const name = columnNames[colIdx];
    if (name && !colToGridNum.has(name)) colToGridNum.set(name, letterCols.length + i + 1);
  });
  if (colToGridNum.size === 0) return formula;
  const re = /(?<![A-Za-z0-9_$!.#])([A-Za-z_À-ÿ][A-Za-z0-9_À-ÿ]*)(?!\s*\()(?![A-Za-z0-9_!])/g;
  return replaceOutsideStrings(formula, re, (full, ident) => {
    const gridCol = colToGridNum.get(ident);
    if (!gridCol) return full;
    return cellToA1(curRow, gridCol, true, true);
  });
}

/**
 * Lowers same-row relative A1 cell references in a formula to stable attribute
 * keys (column technical names) using the `fast-formula-parser` lexer so string
 * literals, cross-sheet references, ranges, absolute references (`$A$1`, `$A1`,
 * `A$1`), other-row positional references, and legacy L1C1 expressions are never
 * altered.
 *
 * @param {string} formula - Authored formula (with or without leading `=`).
 * @param {Object} st - Relation state.
 * @param {{ anchorRow?: number, model?: Object }} [opts]
 * @returns {string} Formula with same-row relative A1 refs replaced by attribute keys.
 */
export function lowerSameRowReferencesToAttributeKeys(formula, st, opts = {}) {
  const raw = String(formula || '');
  if (!raw.trim() || !st || !Array.isArray(st.columnNames)) return raw;
  const hasEq = raw.trimStart().startsWith('=');
  const eqIdx = hasEq ? raw.indexOf('=') : -1;
  const prefix = hasEq ? raw.slice(0, eqIdx + 1) : '';
  const body = hasEq ? raw.slice(eqIdx + 1) : raw;
  if (!body.trim()) return raw;

  const model = opts.model || buildAddressModel(st);
  const anchorRow = Number.isInteger(opts.anchorRow) && opts.anchorRow >= 1 ? opts.anchorRow : 1;
  const anchorCol = Number.isInteger(opts.anchorCol) && opts.anchorCol >= 1 ? opts.anchorCol : null;
  const columnNames = st.columnNames;

  let lexed;
  try {
    lexed = lexSpreadsheetFormula(body);
  } catch (_) {
    return raw;
  }
  if (!lexed || (Array.isArray(lexed.errors) && lexed.errors.length > 0) || !Array.isArray(lexed.tokens)) {
    return raw;
  }

  const tokens = lexed.tokens;
  const replacements = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const typeName = tok.tokenType && tok.tokenType.name;

    // Lower same-row relative R1C1/L1C1 token sequence `L[0]C[dc]` (never inside strings
    // because the lexer emits `String` tokens for literals; intentional absolute `L2C3`
    // and cross-row `L[-1]C[0]` remain untouched).
    if (anchorCol && typeName === 'Column' && tok.image.toUpperCase() === 'L') {
      const prevType = i > 0 && tokens[i - 1].tokenType ? tokens[i - 1].tokenType.name : '';
      if (prevType !== 'Sheet' && prevType !== 'SheetQuoted') {
        const t1 = tokens[i + 1];
        const t2 = tokens[i + 2];
        const t3 = tokens[i + 3];
        const t4 = tokens[i + 4];
        const t5 = tokens[i + 5];
        if (
          t1 && t1.tokenType?.name === 'OpenSquareParen' &&
          t2 && t2.tokenType?.name === 'Number' && parseInt(t2.image, 10) === 0 &&
          t3 && t3.tokenType?.name === 'CloseSquareParen' &&
          t4 && t4.tokenType?.name === 'Column' && t4.image.toUpperCase() === 'C' &&
          t5 && t5.tokenType?.name === 'OpenSquareParen'
        ) {
          let dc = null;
          let endIdx = -1;
          const t6 = tokens[i + 6];
          const t7 = tokens[i + 7];
          const t8 = tokens[i + 8];
          if (t6 && t6.tokenType?.name === 'Number' && t7 && t7.tokenType?.name === 'CloseSquareParen') {
            dc = parseInt(t6.image, 10);
            endIdx = i + 7;
          } else if (
            t6 && (t6.tokenType?.name === 'MinOp' || t6.tokenType?.name === 'PlusOp') &&
            t7 && t7.tokenType?.name === 'Number' &&
            t8 && t8.tokenType?.name === 'CloseSquareParen'
          ) {
            dc = (t6.tokenType.name === 'MinOp' ? -1 : 1) * parseInt(t7.image, 10);
            endIdx = i + 8;
          }
          if (dc !== null && endIdx > i) {
            const targetCol = anchorCol + dc;
            const relColIdx = targetCol >= 1 ? model.letterCols[targetCol - 1] : undefined;
            const colKey = relColIdx !== undefined ? columnNames[relColIdx] : null;
            if (colKey && /^[A-Za-z_À-ÿ][A-Za-z0-9_À-ÿ]*$/.test(colKey)) {
              replacements.push({
                start: tok.startOffset,
                end: tokens[endIdx].endOffset + 1,
                text: colKey
              });
              i = endIdx;
              continue;
            }
          }
        }
      }
    }

    if (typeName !== 'Cell') continue;

    // Never rewrite cross-sheet references (Sheet!A1 / 'Sheet Name'!A1).
    const prevType = i > 0 && tokens[i - 1].tokenType ? tokens[i - 1].tokenType.name : '';
    if (prevType === 'Sheet' || prevType === 'SheetQuoted') continue;

    // Never rewrite range endpoints (A1:C1) — ranges remain positional.
    const nextType = i + 1 < tokens.length && tokens[i + 1].tokenType ? tokens[i + 1].tokenType.name : '';
    if (prevType === 'Colon' || nextType === 'Colon') continue;

    const ref = parseA1Ref(tok.image);
    if (!ref) continue;
    // Keep intentional absolute references ($A$1, $A1, A$1) and other-row refs positional.
    if (ref.absCol || ref.absRow || ref.row !== anchorRow) continue;

    const relColIdx = model.letterCols[ref.col - 1];
    if (relColIdx === undefined) continue;
    const colKey = columnNames[relColIdx];
    if (!colKey || !/^[A-Za-z_À-ÿ][A-Za-z0-9_À-ÿ]*$/.test(colKey)) continue;

    replacements.push({
      start: tok.startOffset,
      end: tok.endOffset + 1,
      text: colKey
    });
  }

  if (replacements.length === 0) return raw;
  let out = '';
  let cursor = 0;
  for (const rep of replacements) {
    out += body.slice(cursor, rep.start) + rep.text;
    cursor = rep.end;
  }
  out += body.slice(cursor);
  return prefix + out;
}

/**
 * Projects a stored formula's stable attribute-key references into the current
 * grid notation (A1 or L#C#) for display in the formula bar, using the
 * `fast-formula-parser` lexer so string literals, function calls, and cross-sheet
 * references are never touched. Hidden columns keep their stable attribute key so
 * the displayed formula remains valid and unambiguous.
 *
 * @param {string} formula - Stored formula.
 * @param {Object} st - Relation state.
 * @param {{ row?: number, notation?: ('a1'|'lc'), model?: Object }} [opts]
 * @returns {string} Display representation of the formula.
 */
export function projectFormulaToDisplayNotation(formula, st, opts = {}) {
  const raw = String(formula || '');
  if (!raw.trim() || !st || !Array.isArray(st.columnNames)) return raw;
  const hasEq = raw.trimStart().startsWith('=');
  const eqIdx = hasEq ? raw.indexOf('=') : -1;
  const prefix = hasEq ? raw.slice(0, eqIdx + 1) : '';
  const body = hasEq ? raw.slice(eqIdx + 1) : raw;
  if (!body.trim()) return raw;

  const model = opts.model || buildAddressModel(st);
  const row = Number.isInteger(opts.row) && opts.row >= 1 ? opts.row : 1;
  const col = Number.isInteger(opts.col) && opts.col >= 1 ? opts.col : null;
  const notation = opts.notation === 'lc' ? 'lc' : 'a1';
  const columnNames = st.columnNames;

  const keyToGridCol = new Map();
  model.letterCols.forEach((relColIdx, i) => {
    const key = columnNames[relColIdx];
    if (key && (!st._ssVisibleNames || st._ssVisibleNames.includes(key))) keyToGridCol.set(key, i + 1);
  });
  if (keyToGridCol.size === 0) return raw;

  let lexed;
  try {
    lexed = lexSpreadsheetFormula(body);
  } catch (_) {
    return raw;
  }
  if (!lexed || (Array.isArray(lexed.errors) && lexed.errors.length > 0) || !Array.isArray(lexed.tokens)) {
    return raw;
  }

  const tokens = lexed.tokens;
  const replacements = [];
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const typeName = tok.tokenType && tok.tokenType.name;
    if (typeName !== 'Name') continue;
    const prevType = i > 0 && tokens[i - 1].tokenType ? tokens[i - 1].tokenType.name : '';
    if (prevType === 'Sheet' || prevType === 'SheetQuoted') continue;
    const gridCol = keyToGridCol.get(tok.image);
    if (!gridCol) continue;
    let displayRef;
    if (notation === 'lc') {
      // In R1C1/L#C# mode, emit same-row relative `L[0]C[dc]` when the active column
      // is known so round-tripping through commit never pins the rule to an absolute row.
      if (!col) continue;
      displayRef = `L[0]C[${gridCol - col}]`;
    } else {
      displayRef = cellToA1(row, gridCol);
    }
    replacements.push({
      start: tok.startOffset,
      end: tok.endOffset + 1,
      text: displayRef
    });
  }

  if (replacements.length === 0) return raw;
  let out = '';
  let cursor = 0;
  for (const rep of replacements) {
    out += body.slice(cursor, rep.start) + rep.text;
    cursor = rep.end;
  }
  out += body.slice(cursor);
  return prefix + out;
}

/**
 * @private Returns true when a formula body contains positional A1 or L#C#
 * cell/range references (outside string literals), as opposed to purely
 * attribute-keyed same-row expressions.
 */
function hasPositionalReferences(formulaBody) {
  const s = String(formulaBody || '');
  let foundLC = false;
  replaceOutsideStrings(s, /(?<![A-Za-z0-9_$!])L(\[-?\d+\]|\d+)C(\[-?\d+\]|\d+)(?![A-Za-z0-9_])/gi, (full) => {
    foundLC = true;
    return full;
  });
  if (foundLC) return true;
  try {
    const lexed = lexSpreadsheetFormula(s);
    if (lexed && Array.isArray(lexed.tokens)) {
      for (let i = 0; i < lexed.tokens.length; i++) {
        const tok = lexed.tokens[i];
        const tname = tok.tokenType && tok.tokenType.name;
        if (tname === 'Cell') {
          const prevType = i > 0 && lexed.tokens[i - 1].tokenType ? lexed.tokens[i - 1].tokenType.name : '';
          if (prevType !== 'Sheet' && prevType !== 'SheetQuoted') return true;
        }
      }
    }
  } catch (_) {
    // ignore lexer error; parser will report syntax error
  }
  return false;
}

/**
 * @private Reads a local cell value (derived-aware) with a re-entrancy guard so
 * mutually-referencing formula columns report a local `#CYCLE!` error and
 * broken upstream derived cells propagate their error rather than returning 0.
 */
function localCellValue(st, relRowIdx, relColIdx) {
  if (relRowIdx == null || relColIdx == null) return null;
  if (_deps.resolveDerivedCell) {
    const d = _deps.resolveDerivedCell(st, relRowIdx, relColIdx);
    if (d) {
      if (d.error) throw new SpreadsheetRefError(d.error);
      return coerceValue(d.value);
    }
  }
  const row = (st.relation.items || [])[relRowIdx];
  return coerceValue(row ? row[relColIdx] : null);
}

/**
 * @private Resolves a single cell reference (local or cross-sheet) to a value.
 */
function resolveCell(st, model, sheet, row, col) {
  if (!sheet || sheet === model.sheetName) {
    const relRowIdx = model.orderedRowIdx[row - 1];
    let relColIdx = model.letterCols[col - 1];
    if (relColIdx === undefined && Array.isArray(model.extraCols) && col > model.letterCols.length) {
      relColIdx = model.extraCols[col - model.letterCols.length - 1];
    }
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

  const stack = st._ssEvalStack || (st._ssEvalStack = new Set());
  const selfKey = colIdx + ':' + rowIdx;
  if (stack.has(selfKey)) {
    return { value: null, type, options, error: '#CYCLE!' };
  }

  let { parser, model } = getParser(st);
  let R = model.orderedRowIdx.indexOf(rowIdx) + 1;
  let C = model.letterCols.indexOf(colIdx) + 1;
  if (C < 1) C = (model.letterCols.length || 0) + 1; // formula col not in grid letters

  let f = raw[0] === '=' ? raw.slice(1) : raw;
  const normalizedBody = normalizeFunctionNames(f);

  // When a filter hides this row from orderedRowIdx:
  // - Attribute-keyed model rules (no positional A1/L1C1 refs) remain valid and
  //   evaluate directly against this record.
  // - Positional rules depend on the visible/sorted grid, so return #REF! locally.
  let evalModel = model;
  let evalParser = parser;
  if (R < 1) {
    const items = (st.relation && st.relation.items) || [];
    if (rowIdx >= 0 && rowIdx < items.length && !hasPositionalReferences(normalizedBody)) {
      R = 1;
      evalModel = {
        ...model,
        orderedRowIdx: [rowIdx]
      };
      evalParser = new FormulaParser({
        functions: getCustomFunctions(),
        onCell: (ref) => {
          const v = resolveCell(st, evalModel, ref.sheet, ref.row, ref.col);
          return v === null ? null : v;
        },
        onRange: (ref) => {
          const out = [];
          for (let r = ref.from.row; r <= ref.to.row; r++) {
            const line = [];
            for (let c = ref.from.col; c <= ref.to.col; c++) {
              const v = resolveCell(st, evalModel, ref.sheet, r, c);
              line.push(v === null ? null : v);
            }
            out.push(line);
          }
          return out;
        }
      });
    } else {
      return { value: null, type, options, error: '#REF!' };
    }
  }

  // Detect missing/broken references (deleted columns, out-of-bounds A1/L#C# coords,
  // unknown external sheets) locally without reusing stale results.
  const allEntities = _deps.getAllEntities ? (_deps.getAllEntities() || {}) : {};
  const { unknownRefs } = inspectFormulaReferences(
    normalizedBody, st.columnNames || [], evalModel, R, C, allEntities
  );
  if (unknownRefs.length > 0) {
    return { value: null, type, options, error: '#REF! (' + unknownRefs.join(', ') + ')' };
  }

  stack.add(selfKey);
  try {
    f = convertLCToA1(normalizedBody, R, C);
    f = adjustRelativeRows(f, (cfg && cfg._isRecordOverride) ? 0 : (R - 1));
    f = resolveColumnNameRefs(f, st.columnNames || [], evalModel, R);
    let val = evalParser.parse(f, { sheet: evalModel.sheetName, row: R, col: C });
    if (isFormulaError(val)) return { value: null, type, options, error: val._error };
    if (val && typeof val === 'object' && 'result' in val) val = val.result;
    return { value: val, type, options, error: null };
  } catch (e) {
    if (e instanceof SpreadsheetCycleError || (e && e.code === 'CYCLE')) {
      return { value: null, type, options, error: e.message || '#CYCLE!' };
    }
    if (e instanceof SpreadsheetRefError || (e && e.code === 'REF')) {
      return { value: null, type, options, error: e.message || '#REF!' };
    }
    return { value: null, type, options, error: (e && e.message) ? e.message : String(e) };
  } finally {
    stack.delete(selfKey);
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

// ---------------------------------------------------------------------------
// Non-mutating validation & preview for spreadsheet formula columns.
// ---------------------------------------------------------------------------

/** @private Builds a virtual address model for a draft or edited column without mutating `st`. */
function buildVirtualValidationContext(st, opts = {}) {
  const baseNames = Array.isArray(st?.columnNames) ? st.columnNames.slice() : [];
  const baseModel = st ? buildAddressModel(st) : {
    sheetName: 'Sheet1', orderedRowIdx: [], letterCols: [], extraCols: [], colSig: ''
  };
  const isNew = !(Number.isInteger(opts.targetColIdx) && opts.targetColIdx >= 0 && opts.targetColIdx < baseNames.length);
  const targetColIdx = isNew ? baseNames.length : opts.targetColIdx;
  const targetColName = String(opts.targetColName || (!isNew ? baseNames[targetColIdx] : '') || '').trim();
  const columnNames = isNew ? [...baseNames, targetColName || '__draft__'] : baseNames;
  const letterCols = baseModel.letterCols.slice();
  const extraCols = (baseModel.extraCols || []).slice();

  if (isNew) letterCols.push(targetColIdx);

  let targetC = letterCols.indexOf(targetColIdx) + 1;
  if (targetC < 1) targetC = letterCols.length + 1;

  return {
    isNew,
    targetColIdx,
    targetColName,
    targetC,
    columnNames,
    model: {
      sheetName: baseModel.sheetName,
      orderedRowIdx: baseModel.orderedRowIdx,
      letterCols,
      extraCols,
      colSig: letterCols.join(',') + '|' + extraCols.join(',')
    }
  };
}

/**
 * @private Extracts referenced local column indices and detects unknown references
 * (out-of-bounds A1/L#C# coords, unknown field names, unknown external sheets).
 */
export function inspectFormulaReferences(formulaBody, columnNames, model, curRow, curCol, allEntities) {
  const deps = new Set();
  const unknownRefs = [];
  const seenUnknown = new Set();
  const addUnknown = (ref) => {
    const key = String(ref);
    if (!seenUnknown.has(key)) {
      seenUnknown.add(key);
      unknownRefs.push(key);
    }
  };

  const nameToColIdx = new Map();
  columnNames.forEach((name, idx) => {
    if (name) nameToColIdx.set(name, idx);
  });

  // 1. Cross-sheet references: SheetName!Ref or 'Sheet Name'!Ref
  const sheetRe = /(?:'([^']+)'|([A-Za-z_À-ÿ][A-Za-z0-9_À-ÿ]*))!/g;
  replaceOutsideStrings(formulaBody, sheetRe, (full, quoted, bare) => {
    const sheet = quoted || bare;
    if (sheet && sheet !== model.sheetName && !(allEntities && allEntities[sheet])) {
      addUnknown(sheet);
    }
    return full;
  });

  // 2. L#C# references (absolute and relative).
  const lcRe = /(?<![A-Za-z0-9_$!])L(\[-?\d+\]|\d+)C(\[-?\d+\]|\d+)(?![A-Za-z0-9_])/gi;
  const afterLC = replaceOutsideStrings(formulaBody, lcRe, (full, rowTok, colTok) => {
    const row = resolveLCPart(rowTok, curRow);
    const col = resolveLCPart(colTok, curCol);
    if (!(row >= 1) || !(col >= 1) || col > model.letterCols.length) {
      addUnknown(full);
      return full;
    }
    deps.add(model.letterCols[col - 1]);
    return cellToA1(row, col, true, true);
  });

  // 3. A1 ranges (e.g. A1:C1) — add all columns in the span and check bounds.
  const rangeRe = /(?<![A-Za-z0-9_$!])(\$?[A-Za-z]{1,3}\$?\d+):(\$?[A-Za-z]{1,3}\$?\d+)(?![A-Za-z0-9_(])/g;
  replaceOutsideStrings(afterLC, rangeRe, (full, fromTok, toTok) => {
    const a = parseA1Ref(fromTok);
    const b = parseA1Ref(toTok);
    if (!a || !b) return full;
    const cLo = Math.min(a.col, b.col);
    const cHi = Math.max(a.col, b.col);
    const rLo = Math.min(a.row, b.row);
    if (rLo < 1 || cLo < 1 || cHi > model.letterCols.length) {
      addUnknown(full);
    } else {
      for (let c = cLo; c <= cHi; c++) deps.add(model.letterCols[c - 1]);
    }
    return full;
  });

  // 4. Individual A1 references (not cross-sheet) and bare field identifiers.
  const identRe = /(?<![A-Za-z0-9_$!.#])(\$?[A-Za-z_À-ÿ][A-Za-z0-9_$À-ÿ]*)(?!\s*\()(?![A-Za-z0-9_!])/g;
  replaceOutsideStrings(afterLC, identRe, (full, tok) => {
    if (nameToColIdx.has(tok)) {
      deps.add(nameToColIdx.get(tok));
      return full;
    }
    const upper = tok.toUpperCase();
    if (upper === 'TRUE' || upper === 'FALSE') return full;
    const a1 = parseA1Ref(tok);
    if (a1) {
      if (a1.row < 1 || a1.col < 1 || a1.col > model.letterCols.length) {
        addUnknown(tok);
      } else {
        deps.add(model.letterCols[a1.col - 1]);
      }
      return full;
    }
    addUnknown(tok);
    return full;
  });

  return { deps, unknownRefs };
}

/**
 * @private Collects direct local column dependencies for an existing derived column
 * (supports spreadsheet, expression, and function modes) for indirect cycle detection.
 */
function getExistingColumnDeps(st, colIdx, vctx, allEntities, unresolved) {
  const att = (st && Array.isArray(st.columnAtts) && st.columnAtts[colIdx]) ||
    (st?.relation?.columns && st.relation.columns[vctx.columnNames[colIdx]]) || null;
  if (!att || typeof att !== 'object') return new Set();
  const isDerived = Array.isArray(att.attribute_kind) && att.attribute_kind.includes('derived');
  if (!isDerived || !att.derived || typeof att.derived !== 'object') return new Set();
  const d = att.derived;
  const out = new Set();
  if (d.dependencies && Array.isArray(d.dependencies.atts)) {
    for (const a of d.dependencies.atts) {
      const idx = vctx.columnNames.indexOf(a);
      if (idx >= 0) out.add(idx);
      else unresolved?.add(a);
    }
  }
  if (d.mode === 'spreadsheet' && d.formula) {
    const raw = String(d.formula).trim();
    const body = normalizeFunctionNames(raw[0] === '=' ? raw.slice(1) : raw);
    let c = vctx.model.letterCols.indexOf(colIdx) + 1;
    if (c < 1) c = vctx.model.letterCols.length + 1;
    const { deps, unknownRefs } = inspectFormulaReferences(body, vctx.columnNames, vctx.model, 1, c, allEntities);
    unknownRefs.forEach(ref => unresolved?.add(ref));
    deps.forEach((i) => out.add(i));
  } else if (d.mode === 'expression' && d.expression) {
    const expr = String(d.expression);
    vctx.columnNames.forEach((name, idx) => {
      if (!name) return;
      const re = new RegExp(`(?<![A-Za-z0-9_$])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9_$])`);
      if (re.test(expr)) out.add(idx);
    });
  }
  return out;
}

/** Static inspection only: use the validation address space without executing user formulas. */
export function inspectDerivedDependencies(st, colIdx, cfg) {
  const ctx = buildVirtualValidationContext(st, { targetColIdx: colIdx });
  const unresolved = new Set();
  const deps = getExistingColumnDeps(st, colIdx, ctx, _deps.getAllEntities?.() || {}, unresolved);
  const uncertain = cfg.mode !== 'spreadsheet' || !cfg.formula ||
    /!|\b(?:INDIRECT|OFFSET)\s*\(/i.test(cfg.formula) ||
    Object.keys(cfg.options?.record_overrides?.entries || {}).length > 0;
  return { names: Array.from(deps, i => ctx.columnNames[i]), unresolved: [...unresolved], uncertain };
}

/**
 * @private Detects direct or indirect dependency cycles starting from `targetColIdx`.
 * Returns the cycle path as column names when found, or null when acyclic.
 */
function findDependencyCycle(st, targetColIdx, directDeps, vctx, allEntities) {
  const labelOf = (idx) => vctx.columnNames[idx] || ('#' + (idx + 1));
  if (directDeps.has(targetColIdx)) {
    return [labelOf(targetColIdx), labelOf(targetColIdx)];
  }
  const visited = new Set();
  const stack = [targetColIdx];

  const dfs = (curIdx) => {
    if (curIdx === targetColIdx) return stack.map(labelOf);
    if (visited.has(curIdx)) return null;
    visited.add(curIdx);
    stack.push(curIdx);
    const nextDeps = getExistingColumnDeps(st, curIdx, vctx, allEntities);
    for (const dep of nextDeps) {
      if (dep === targetColIdx) {
        return [...stack.map(labelOf), labelOf(targetColIdx)];
      }
      const found = dfs(dep);
      if (found) return found;
    }
    stack.pop();
    return null;
  };

  for (const dep of directDeps) {
    const found = dfs(dep);
    if (found) return found;
  }
  return null;
}

/**
 * Validates a spreadsheet derived formula WITHOUT mutating `st`, reusing the
 * existing fast-formula-parser engine. Rejects empty formulas, nonexistent
 * references (columns, A1/L#C# bounds, external sheets), direct/indirect cycles,
 * syntax errors, and per-row calculation errors (identifying record & field).
 * Also computes a live preview for up to `opts.previewLimit` (default 3) records.
 *
 * @param {Object|null} st - Relation state (read-only; may be null for syntax-only check).
 * @param {Object} cfg - Working derived config `{ mode:'spreadsheet', formula, type, options }`.
 * @param {Object} [opts] - `{ targetColIdx?, targetColName?, insertAfterColName?, fieldLabel?, previewLimit? }`.
 * @returns {{ valid: boolean, errors: Array<Object>, previewRows: Array<Object> }}
 */
export function validateSpreadsheetFormula(st, cfg, opts = {}) {
  const type = (cfg && cfg.type) || 'number';
  const raw = String((cfg && cfg.formula) || '').trim();
  const previewLimit = Number.isInteger(opts.previewLimit) && opts.previewLimit >= 0 ? opts.previewLimit : 3;

  if (!raw || raw === '=') {
    return { valid: false, errors: [{ code: 'empty', field: 'formula', message: 'empty' }], previewRows: [] };
  }

  const body = normalizeFunctionNames(raw[0] === '=' ? raw.slice(1) : raw);

  // Syntax-only mode when called without a relation state (e.g. standalone config validation).
  if (!st || !st.relation) {
    try {
      const dummy = new FormulaParser({
        functions: getCustomFunctions(),
        onCell: () => 1,
        onRange: () => [[1]]
      });
      const f = convertLCToA1(body, 1, 1);
      dummy.parse(f, { sheet: 'Sheet1', row: 1, col: 1 });
      return { valid: true, errors: [], previewRows: [] };
    } catch (e) {
      return {
        valid: false,
        errors: [{ code: 'syntax', field: 'formula', message: (e && e.message) ? e.message : String(e) }],
        previewRows: []
      };
    }
  }

  const allEntities = _deps.getAllEntities ? (_deps.getAllEntities() || {}) : {};
  const vctx = buildVirtualValidationContext(st, opts);
  const fieldName = vctx.targetColName || 'formula';
  const fieldLabel = opts.fieldLabel || fieldName;

  // 1. Static reference check & dependency extraction.
  const isRecordScope = opts.scope === 'record' && Number.isInteger(opts.overrideRowIdx);
  const anchorRow = isRecordScope
    ? Math.max(1, vctx.model.orderedRowIdx.indexOf(opts.overrideRowIdx) + 1)
    : 1;
  const { deps, unknownRefs } = inspectFormulaReferences(
    body, vctx.columnNames, vctx.model, anchorRow, vctx.targetC, allEntities
  );
  if (unknownRefs.length > 0) {
    return {
      valid: false,
      errors: unknownRefs.map((ref) => ({
        code: 'unknown_ref',
        field: 'formula',
        ref,
        fieldName,
        fieldLabel,
        message: ref
      })),
      previewRows: []
    };
  }

  // 2. Direct & indirect cycle check.
  const cyclePath = findDependencyCycle(st, vctx.targetColIdx, deps, vctx, allEntities);
  if (cyclePath) {
    return {
      valid: false,
      errors: [{
        code: 'cycle',
        field: 'formula',
        path: cyclePath,
        fieldName,
        fieldLabel,
        message: cyclePath.join(' → ')
      }],
      previewRows: []
    };
  }

  // 3. Parse & evaluate using the real FormulaParser against a non-mutating virtual model.
  const items = Array.isArray(st.relation.items) ? st.relation.items : [];
  const ordered = vctx.model.orderedRowIdx;
  const evalParser = new FormulaParser({
    functions: getCustomFunctions(),
    onCell: (ref) => {
      if (!ref.sheet || ref.sheet === vctx.model.sheetName) {
        const relRowIdx = ordered[ref.row - 1];
        let relColIdx = vctx.model.letterCols[ref.col - 1];
        if (relColIdx === undefined && ref.col > vctx.model.letterCols.length) {
          relColIdx = vctx.model.extraCols[ref.col - vctx.model.letterCols.length - 1];
        }
        if (relRowIdx === undefined || relColIdx === undefined) return null;
        if (relColIdx === vctx.targetColIdx) return null;
        return localCellValue(st, relRowIdx, relColIdx);
      }
      return resolveCell(st, vctx.model, ref.sheet, ref.row, ref.col);
    },
    onRange: (ref) => {
      const out = [];
      for (let r = ref.from.row; r <= ref.to.row; r++) {
        const line = [];
        for (let c = ref.from.col; c <= ref.to.col; c++) {
          let v;
          if (!ref.sheet || ref.sheet === vctx.model.sheetName) {
            const relRowIdx = ordered[r - 1];
            let relColIdx = vctx.model.letterCols[c - 1];
            if (relColIdx === undefined && c > vctx.model.letterCols.length) {
              relColIdx = vctx.model.extraCols[c - vctx.model.letterCols.length - 1];
            }
            v = (relRowIdx === undefined || relColIdx === undefined || relColIdx === vctx.targetColIdx)
              ? null
              : localCellValue(st, relRowIdx, relColIdx);
          } else {
            v = resolveCell(st, vctx.model, ref.sheet, r, c);
          }
          line.push(v === null ? null : v);
        }
        out.push(line);
      }
      return out;
    }
  });

  // Empty relation: run a syntax dry-run at (1, targetC).
  if (ordered.length === 0) {
    try {
      let f = convertLCToA1(body, 1, vctx.targetC);
      f = resolveColumnNameRefs(f, vctx.columnNames, vctx.model, 1);
      evalParser.parse(f, { sheet: vctx.model.sheetName, row: 1, col: vctx.targetC });
      return { valid: true, errors: [], previewRows: [] };
    } catch (e) {
      return {
        valid: false,
        errors: [{ code: 'syntax', field: 'formula', fieldName, fieldLabel, message: (e && e.message) ? e.message : String(e) }],
        previewRows: []
      };
    }
  }

  const errors = [];
  const previewRows = [];
  const targetIndices = isRecordScope
    ? [opts.overrideRowIdx]
    : ordered;
  for (let i = 0; i < targetIndices.length; i++) {
    const rowIdx = targetIndices[i];
    const ordPos = ordered.indexOf(rowIdx);
    const R = ordPos >= 0 ? ordPos + 1 : 1;
    const row = items[rowIdx];
    const recordId = row ? getRowId(st, row) : null;
    try {
      let f = convertLCToA1(body, R, vctx.targetC);
      f = adjustRelativeRows(f, isRecordScope ? 0 : (R - 1));
      f = resolveColumnNameRefs(f, vctx.columnNames, vctx.model, R);
      let val = evalParser.parse(f, { sheet: vctx.model.sheetName, row: R, col: vctx.targetC });
      if (isFormulaError(val)) {
        const errCode = val._error;
        errors.push({
          code: 'row_error',
          field: 'formula',
          rowIdx,
          recordNumber: R,
          recordId,
          fieldName,
          fieldLabel,
          error: errCode,
          message: errCode
        });
        if (previewRows.length < previewLimit) {
          previewRows.push({ rowIdx, recordNumber: R, recordId, value: null, error: errCode, type });
        }
        continue;
      }
      if (val && typeof val === 'object' && 'result' in val) val = val.result;
      if (previewRows.length < previewLimit) {
        previewRows.push({ rowIdx, recordNumber: R, recordId, value: val, error: null, type });
      }
    } catch (e) {
      const msg = (e && e.message) ? e.message : String(e);
      // Parse / unimplemented-function errors fail identically on every row — report once.
      if (/Error at position|not implemented|Expecting:/i.test(msg)) {
        return {
          valid: false,
          errors: [{ code: 'syntax', field: 'formula', fieldName, fieldLabel, message: msg }],
          previewRows: []
        };
      }
      errors.push({
        code: 'row_error',
        field: 'formula',
        rowIdx,
        recordNumber: R,
        recordId,
        fieldName,
        fieldLabel,
        error: msg,
        message: msg
      });
      if (previewRows.length < previewLimit) {
        previewRows.push({ rowIdx, recordNumber: R, recordId, value: null, error: msg, type });
      }
    }
  }

  return { valid: errors.length === 0, errors, previewRows };
}

/**
 * Formats a structured error from {@link validateSpreadsheetFormula} into a
 * localized, user-facing string (identifying record and field for row errors).
 * @param {Object} err
 * @param {function(string, string=):string} [tFn]
 * @param {function(string, Object, string=):string} [tfFn]
 * @returns {string}
 */
export function formatSpreadsheetFormulaError(err, tFn, tfFn) {
  const tr = tFn || ((k, fb) => {
    const fn = (typeof window !== 'undefined' && window.t) ? window.t : null;
    const v = fn ? fn(k) : null;
    return (v && v !== k) ? v : (fb || k);
  });
  const trf = tfFn || ((k, vars, fb) => {
    const fn = (typeof window !== 'undefined' && window.tf) ? window.tf : null;
    const v = fn ? fn(k, vars) : null;
    if (v && v !== k) return v;
    let out = fb || k;
    if (vars) {
      for (const [vk, vv] of Object.entries(vars)) out = out.replace(new RegExp('\\{' + vk + '\\}', 'g'), String(vv));
    }
    return out;
  });
  if (!err) return '';
  if (err.code === 'empty') {
    return tr('relation.spreadsheet.err_formula_empty', 'A fórmula não pode estar vazia');
  }
  if (err.code === 'unknown_ref') {
    return trf('relation.spreadsheet.err_unknown_ref', { ref: err.ref || err.message }, 'Referência inexistente: {ref}');
  }
  if (err.code === 'cycle') {
    return trf('relation.spreadsheet.err_cycle', { path: (err.path || []).join(' → ') || err.message }, 'Referência circular detetada: {path}');
  }
  if (err.code === 'row_error') {
    const rec = err.recordId != null ? `#${err.recordId} (L${err.recordNumber})` : `L${err.recordNumber}`;
    return trf(
      'relation.spreadsheet.err_row_calc',
      { record: rec, field: err.fieldLabel || err.fieldName || 'formula', error: err.error || err.message },
      'Erro de cálculo no registo {record}, campo {field}: {error}'
    );
  }
  return trf('relation.spreadsheet.err_formula_syntax', { msg: err.message || String(err) }, 'Fórmula inválida: {msg}');
}
