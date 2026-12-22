import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  setSpreadsheetEngineDeps,
  columnNumberToLetter,
  columnLetterToNumber,
  cellToA1,
  cellToLC,
  parseA1Ref,
  convertLCToA1,
  adjustRelativeRows,
  buildAddressModel,
  evaluateSpreadsheet,
  validateSpreadsheetFormula,
  formatSpreadsheetFormulaError,
  resolveColumnNameRefs,
  getCellAddress,
  normalizeFunctionNames,
  pageRowOffset
} from '../client/src/core/spreadsheet-engine.js';

// ---------------------------------------------------------------------------
// Pure address helpers
// ---------------------------------------------------------------------------

test('columnNumberToLetter / columnLetterToNumber round-trip', () => {
  assert.equal(columnNumberToLetter(1), 'A');
  assert.equal(columnNumberToLetter(26), 'Z');
  assert.equal(columnNumberToLetter(27), 'AA');
  assert.equal(columnNumberToLetter(28), 'AB');
  assert.equal(columnLetterToNumber('A'), 1);
  assert.equal(columnLetterToNumber('Z'), 26);
  assert.equal(columnLetterToNumber('AA'), 27);
});

test('cellToA1 / cellToLC format cells (incl absolute)', () => {
  assert.equal(cellToA1(1, 1), 'A1');
  assert.equal(cellToA1(3, 2), 'B3');
  assert.equal(cellToA1(1, 1, true, true), '$A$1');
  assert.equal(cellToA1(5, 3, false, true), '$C5');
  assert.equal(cellToLC(1, 3), 'L1C3');
  assert.equal(cellToLC(12, 4), 'L12C4');
});

test('parseA1Ref parses parts and absolute markers', () => {
  assert.deepEqual(parseA1Ref('A1'), { absCol: false, col: 1, absRow: false, row: 1 });
  assert.deepEqual(parseA1Ref('$C$5'), { absCol: true, col: 3, absRow: true, row: 5 });
  assert.equal(parseA1Ref('not-a-ref'), null);
});

test('convertLCToA1 resolves absolute and relative L#C#', () => {
  // Absolute L1C3 -> $C$1 regardless of current position.
  assert.equal(convertLCToA1('L1C3', 4, 4), '$C$1');
  // Relative against current (row=2, col=2): L[-1]C[0] -> row 1, col 2 -> $B$1.
  assert.equal(convertLCToA1('L[-1]C[0]', 2, 2), '$B$1');
  // Ref-like tokens inside a string literal are not rewritten.
  assert.equal(convertLCToA1('"L1C1"', 1, 1), '"L1C1"');
});

test('adjustRelativeRows shifts relative rows only', () => {
  assert.equal(adjustRelativeRows('A1+B1', 2), 'A3+B3');
  assert.equal(adjustRelativeRows('$A$1+B1', 2), '$A$1+B3');
  assert.equal(adjustRelativeRows('A1', 0), 'A1');
});

// ---------------------------------------------------------------------------
// Address model + evaluation against ordered rows
// ---------------------------------------------------------------------------

function makeState() {
  return {
    relation: {
      name: 'Sheet1',
      items: [
        [1, 2, null],
        [10, 20, null],
        [100, 200, null]
      ]
    },
    columnNames: ['A', 'B', 'formula'],
    columnTypes: ['number', 'number', 'derived']
  };
}

function wireDeps(order) {
  setSpreadsheetEngineDeps({
    getSortedIndices: () => order,
    getVisibleColumnIndices: () => [0, 1, 2],
    getGroupByColumns: () => [],
    resolveDerivedCell: () => null, // read raw items
    getAllEntities: () => ({})
  });
}

test('buildAddressModel reflects sort order and grid letter columns', () => {
  wireDeps([2, 0, 1]);
  const st = makeState();
  const model = buildAddressModel(st);
  assert.deepEqual(model.orderedRowIdx, [2, 0, 1]);
  assert.deepEqual(model.letterCols, [0, 1, 2]);
  assert.equal(model.sheetName, 'Sheet1');
});

test('per-column formula auto-propagates down rows in sort order', () => {
  wireDeps([0, 1, 2]);
  const st = makeState();
  const cfg = { mode: 'spreadsheet', formula: '=A1+B1', type: 'number' };
  // formula authored for row 1; engine shifts relative rows per ordered position.
  assert.equal(evaluateSpreadsheet(st, 0, 2, cfg).value, 3);   // R1: 1+2
  assert.equal(evaluateSpreadsheet(st, 1, 2, cfg).value, 30);  // R2: 10+20
  assert.equal(evaluateSpreadsheet(st, 2, 2, cfg).value, 300); // R3: 100+200
});

test('formula follows a re-sorted address space (row numbers track order)', () => {
  wireDeps([2, 1, 0]); // reverse order: row idx2 is R1, idx0 is R3
  const st = makeState();
  const cfg = { mode: 'spreadsheet', formula: '=A1+B1', type: 'number' };
  assert.equal(evaluateSpreadsheet(st, 2, 2, cfg).value, 300); // R1 -> items[2]
  assert.equal(evaluateSpreadsheet(st, 0, 2, cfg).value, 3);   // R3 -> items[0]
});

test('SUM over an A1 range computes per ordered row', () => {
  wireDeps([0, 1, 2]);
  const st = makeState();
  const cfg = { mode: 'spreadsheet', formula: '=SUM(A1:B1)', type: 'number' };
  assert.equal(evaluateSpreadsheet(st, 0, 2, cfg).value, 3);
  assert.equal(evaluateSpreadsheet(st, 1, 2, cfg).value, 30);
});

test('L#C# references evaluate in the spreadsheet engine', () => {
  wireDeps([0, 1, 2]);
  const st = makeState();
  // L[0]C[-2] from the formula column (C=3) -> column 1 (A) of the same row.
  const rel = { mode: 'spreadsheet', formula: '=L[0]C[-2]', type: 'number' };
  assert.equal(evaluateSpreadsheet(st, 0, 2, rel).value, 1);
  assert.equal(evaluateSpreadsheet(st, 1, 2, rel).value, 10);
  // Absolute L1C1 -> $A$1 -> always the first ordered row's column A.
  const abs = { mode: 'spreadsheet', formula: '=L1C1', type: 'number' };
  assert.equal(evaluateSpreadsheet(st, 0, 2, abs).value, 1);
  assert.equal(evaluateSpreadsheet(st, 1, 2, abs).value, 1);
});

test('empty formula reports an error result', () => {
  wireDeps([0, 1, 2]);
  const st = makeState();
  const r = evaluateSpreadsheet(st, 0, 2, { mode: 'spreadsheet', formula: '', type: 'number' });
  assert.equal(r.error, 'empty');
  assert.equal(r.value, null);
});

test('getCellAddress returns A1 + L#C# for a cell in sort order', () => {
  wireDeps([2, 0, 1]);
  const st = makeState();
  // rowIdx 0 is the 2nd ordered row -> R2; colIdx 1 -> B.
  assert.deepEqual(getCellAddress(st, 0, 1), { a1: 'B2', lc: 'L2C2', row: 2, col: 2 });
});

// ---------------------------------------------------------------------------
// Locale-tolerant function names
// ---------------------------------------------------------------------------

test('normalizeFunctionNames rewrites localized function names to English', () => {
  assert.equal(normalizeFunctionNames('SOMA(A1:B1)'), 'SUM(A1:B1)');       // pt
  assert.equal(normalizeFunctionNames('PROMEDIO(A1:A3)'), 'AVERAGE(A1:A3)'); // es
  assert.equal(normalizeFunctionNames('SOMME(A1:B1)'), 'SUM(A1:B1)');      // fr
  assert.equal(normalizeFunctionNames('SOMMA(A1:B1)'), 'SUM(A1:B1)');      // it
  assert.equal(normalizeFunctionNames('SUMME(A1:B1)'), 'SUM(A1:B1)');      // de
  // Case-insensitive and whitespace before paren are tolerated.
  assert.equal(normalizeFunctionNames('soma (A1:B1)'), 'SUM (A1:B1)');
  // Canonical English names are left untouched.
  assert.equal(normalizeFunctionNames('SUM(A1:B1)'), 'SUM(A1:B1)');
  // A localized name inside a string literal is NOT rewritten.
  assert.equal(normalizeFunctionNames('"SOMA(x)"'), '"SOMA(x)"');
});

test('evaluateSpreadsheet computes a localized (pt) function name', () => {
  wireDeps([0, 1, 2]);
  const st = makeState();
  const cfg = { mode: 'spreadsheet', formula: '=SOMA(A1:B1)', type: 'number' };
  assert.equal(evaluateSpreadsheet(st, 0, 2, cfg).value, 3);
  assert.equal(evaluateSpreadsheet(st, 1, 2, cfg).value, 30);
});

// ---------------------------------------------------------------------------
// Page-relative row offset (A1 mapping must stay correct under page-size "all")
// ---------------------------------------------------------------------------

test('pageRowOffset returns 0 on page 1 of a numeric page size', () => {
  assert.equal(pageRowOffset(50, 1), 0);
});

test('pageRowOffset advances by full pages for later pages', () => {
  assert.equal(pageRowOffset(50, 2), 50);
  assert.equal(pageRowOffset(25, 4), 75);
});

test('pageRowOffset is 0 (not NaN) when page size is the "all" option', () => {
  // Regression: '(page-1) * "all"' produced NaN, corrupting row numbers/A1 refs.
  assert.equal(pageRowOffset('all', 1), 0);
  assert.equal(pageRowOffset('all', 3), 0);
  assert.ok(!Number.isNaN(pageRowOffset('all', 3)));
});

test('pageRowOffset clamps page numbers below 1 to the first page', () => {
  assert.equal(pageRowOffset(50, 0), 0);
});

// ---------------------------------------------------------------------------
// Modern Excel functions not shipped by fast-formula-parser (custom-registered)
// ---------------------------------------------------------------------------

test('XLOOKUP returns the aligned value from the return range', () => {
  wireDeps([0, 1, 2]);
  const st = makeState();
  const cfg = { mode: 'spreadsheet', formula: '=XLOOKUP(100,$A$1:$A$3,$B$1:$B$3)', type: 'number' };
  assert.equal(evaluateSpreadsheet(st, 0, 2, cfg).value, 200);
});

test('XLOOKUP uses the if-not-found fallback when no match exists', () => {
  wireDeps([0, 1, 2]);
  const st = makeState();
  const cfg = { mode: 'spreadsheet', formula: '=XLOOKUP(999,$A$1:$A$3,$B$1:$B$3,"NF")', type: 'string' };
  assert.equal(evaluateSpreadsheet(st, 0, 2, cfg).value, 'NF');
});

test('XLOOKUP approximate match (next smaller) resolves with match mode -1', () => {
  wireDeps([0, 1, 2]);
  const st = makeState();
  // 50 has no exact match; next-smaller is 10 -> return 20.
  const cfg = { mode: 'spreadsheet', formula: '=XLOOKUP(50,$A$1:$A$3,$B$1:$B$3,"NF",-1)', type: 'number' };
  assert.equal(evaluateSpreadsheet(st, 0, 2, cfg).value, 20);
});

test('XMATCH returns the 1-based position of a match', () => {
  wireDeps([0, 1, 2]);
  const st = makeState();
  const cfg = { mode: 'spreadsheet', formula: '=XMATCH(10,$A$1:$A$3)', type: 'number' };
  assert.equal(evaluateSpreadsheet(st, 0, 2, cfg).value, 2);
});

test('MATCH exact (type 0) returns the 1-based position', () => {
  wireDeps([0, 1, 2]);
  const st = makeState();
  const cfg = { mode: 'spreadsheet', formula: '=MATCH(100,$A$1:$A$3,0)', type: 'number' };
  assert.equal(evaluateSpreadsheet(st, 0, 2, cfg).value, 3);
});

test('SWITCH returns the matching result, else the trailing default', () => {
  wireDeps([0, 1, 2]);
  const st = makeState();
  const hit = { mode: 'spreadsheet', formula: '=SWITCH($A$1,1,"one",10,"ten","other")', type: 'string' };
  assert.equal(evaluateSpreadsheet(st, 0, 2, hit).value, 'one');
  const def = { mode: 'spreadsheet', formula: '=SWITCH($A$3,1,"one",10,"ten","other")', type: 'string' };
  assert.equal(evaluateSpreadsheet(st, 0, 2, def).value, 'other');
});

test('TEXTJOIN concatenates a range with a delimiter', () => {
  wireDeps([0, 1, 2]);
  const st = makeState();
  const cfg = { mode: 'spreadsheet', formula: '=TEXTJOIN("-",TRUE,$A$1:$A$3)', type: 'string' };
  assert.equal(evaluateSpreadsheet(st, 0, 2, cfg).value, '1-10-100');
});

// ---------------------------------------------------------------------------
// Named field references & non-mutating formula validation
// ---------------------------------------------------------------------------

function makeProductState() {
  return {
    relation: {
      name: 'Vendas',
      columns: {
        id: 'id',
        preco: 'number',
        quantidade: 'number',
        subtotal: {
          attribute_kind: ['derived'],
          derived: { mode: 'spreadsheet', formula: '=preco*quantidade', type: 'number', options: {} },
          editable: false
        }
      },
      items: [
        [101, 10, 2, null],
        [102, 25, 0, null],
        [103, 5, 4, null],
        [104, 12, 3, null]
      ]
    },
    columnNames: ['id', 'preco', 'quantidade', 'subtotal'],
    columnTypes: ['id', 'number', 'number', 'derived'],
    columnAtts: [
      'id',
      'number',
      'number',
      {
        attribute_kind: ['derived'],
        derived: { mode: 'spreadsheet', formula: '=preco*quantidade', type: 'number', options: {} },
        editable: false
      }
    ]
  };
}

test('evaluateSpreadsheet resolves bare column technical names per row', () => {
  const st = makeProductState();
  setSpreadsheetEngineDeps({
    getSortedIndices: () => [0, 1, 2, 3],
    getVisibleColumnIndices: () => [0, 1, 2, 3],
    getGroupByColumns: () => [],
    resolveDerivedCell: () => null,
    getAllEntities: () => ({})
  });
  const cfg = { mode: 'spreadsheet', formula: '=preco*quantidade', type: 'number' };
  assert.equal(evaluateSpreadsheet(st, 0, 3, cfg).value, 20);
  assert.equal(evaluateSpreadsheet(st, 1, 3, cfg).value, 0);
  assert.equal(evaluateSpreadsheet(st, 2, 3, cfg).value, 20);
  assert.equal(evaluateSpreadsheet(st, 3, 3, cfg).value, 36);
});

test('validateSpreadsheetFormula rejects empty formula, nonexistent refs, and syntax errors', () => {
  const st = makeProductState();
  setSpreadsheetEngineDeps({
    getSortedIndices: () => [0, 1, 2, 3],
    getVisibleColumnIndices: () => [0, 1, 2, 3],
    getGroupByColumns: () => [],
    resolveDerivedCell: () => null,
    getAllEntities: () => ({})
  });

  const emptyRes = validateSpreadsheetFormula(st, { mode: 'spreadsheet', formula: '   ', type: 'number' }, { targetColName: 'novo' });
  assert.equal(emptyRes.valid, false);
  assert.equal(emptyRes.errors[0].code, 'empty');

  const badField = validateSpreadsheetFormula(st, { mode: 'spreadsheet', formula: '=desconto*2', type: 'number' }, { targetColName: 'novo' });
  assert.equal(badField.valid, false);
  assert.equal(badField.errors[0].code, 'unknown_ref');
  assert.equal(badField.errors[0].ref, 'desconto');

  const badA1 = validateSpreadsheetFormula(st, { mode: 'spreadsheet', formula: '=Z1*2', type: 'number' }, { targetColName: 'novo' });
  assert.equal(badA1.valid, false);
  assert.equal(badA1.errors[0].code, 'unknown_ref');
  assert.equal(badA1.errors[0].ref, 'Z1');

  const badLC = validateSpreadsheetFormula(st, { mode: 'spreadsheet', formula: '=L1C99', type: 'number' }, { targetColName: 'novo' });
  assert.equal(badLC.valid, false);
  assert.equal(badLC.errors[0].code, 'unknown_ref');

  const badSheet = validateSpreadsheetFormula(st, { mode: 'spreadsheet', formula: '=OutraTabela!A1', type: 'number' }, { targetColName: 'novo' });
  assert.equal(badSheet.valid, false);
  assert.equal(badSheet.errors[0].code, 'unknown_ref');
  assert.equal(badSheet.errors[0].ref, 'OutraTabela');

  const badSyntax = validateSpreadsheetFormula(st, { mode: 'spreadsheet', formula: '=preco +', type: 'number' }, { targetColName: 'novo' });
  assert.equal(badSyntax.valid, false);
  assert.equal(badSyntax.errors[0].code, 'syntax');
});

test('validateSpreadsheetFormula rejects direct and indirect circular references', () => {
  const st = makeProductState();
  setSpreadsheetEngineDeps({
    getSortedIndices: () => [0, 1, 2, 3],
    getVisibleColumnIndices: () => [0, 1, 2, 3],
    getGroupByColumns: () => [],
    resolveDerivedCell: () => null,
    getAllEntities: () => ({})
  });

  // Direct self-cycle by field name on a new draft column.
  const selfName = validateSpreadsheetFormula(
    st,
    { mode: 'spreadsheet', formula: '=total+1', type: 'number' },
    { targetColIdx: -1, targetColName: 'total', insertAfterColName: '__end__' }
  );
  assert.equal(selfName.valid, false);
  assert.equal(selfName.errors[0].code, 'cycle');

  // Direct self-cycle by A1 letter (5th visible column -> E1).
  const selfA1 = validateSpreadsheetFormula(
    st,
    { mode: 'spreadsheet', formula: '=E1+1', type: 'number' },
    { targetColIdx: -1, targetColName: 'total', insertAfterColName: '__end__' }
  );
  assert.equal(selfA1.valid, false);
  assert.equal(selfA1.errors[0].code, 'cycle');

  // Indirect cycle: editing `subtotal` (col 3) to reference a column `taxa` that references `subtotal`.
  st.relation.columns.taxa = {
    attribute_kind: ['derived'],
    derived: { mode: 'spreadsheet', formula: '=subtotal*0.23', type: 'number', options: {} },
    editable: false
  };
  st.columnNames.push('taxa');
  st.columnTypes.push('derived');
  st.columnAtts.push(st.relation.columns.taxa);
  st.relation.items.forEach((r) => r.push(null));
  setSpreadsheetEngineDeps({
    getSortedIndices: () => [0, 1, 2, 3],
    getVisibleColumnIndices: () => [0, 1, 2, 3, 4],
    getGroupByColumns: () => [],
    resolveDerivedCell: () => null,
    getAllEntities: () => ({})
  });

  const indirect = validateSpreadsheetFormula(
    st,
    { mode: 'spreadsheet', formula: '=taxa+1', type: 'number' },
    { targetColIdx: 3, targetColName: 'subtotal' }
  );
  assert.equal(indirect.valid, false);
  assert.equal(indirect.errors[0].code, 'cycle');
  assert.deepEqual(indirect.errors[0].path, ['subtotal', 'taxa', 'subtotal']);
});

test('validateSpreadsheetFormula reports per-row calculation errors with record and field, and caps preview at 3 rows', () => {
  const st = makeProductState();
  setSpreadsheetEngineDeps({
    getSortedIndices: () => [0, 1, 2, 3],
    getVisibleColumnIndices: () => [0, 1, 2, 3],
    getGroupByColumns: () => [],
    resolveDerivedCell: () => null,
    getAllEntities: () => ({})
  });

  // Valid formula -> preview limited to 3 rows (out of 4).
  const ok = validateSpreadsheetFormula(
    st,
    { mode: 'spreadsheet', formula: '=preco*quantidade', type: 'number' },
    { targetColIdx: -1, targetColName: 'total', fieldLabel: 'Total', previewLimit: 3 }
  );
  assert.equal(ok.valid, true);
  assert.equal(ok.previewRows.length, 3);
  assert.deepEqual(ok.previewRows.map((r) => r.value), [20, 0, 20]);

  // Division by zero on record #102 (row 2: quantidade=0).
  const div0 = validateSpreadsheetFormula(
    st,
    { mode: 'spreadsheet', formula: '=preco/quantidade', type: 'number' },
    { targetColIdx: -1, targetColName: 'unitario', fieldLabel: 'Preço Unitário', previewLimit: 3 }
  );
  assert.equal(div0.valid, false);
  assert.equal(div0.errors.length, 1);
  assert.equal(div0.errors[0].code, 'row_error');
  assert.equal(div0.errors[0].recordId, 102);
  assert.equal(div0.errors[0].recordNumber, 2);
  assert.equal(div0.errors[0].fieldLabel, 'Preço Unitário');
  assert.equal(div0.errors[0].error, '#DIV/0!');
  const formatted = formatSpreadsheetFormulaError(div0.errors[0]);
  assert.match(formatted, /#102/);
  assert.match(formatted, /Preço Unitário/);
  assert.match(formatted, /#DIV\/0!/);
});
