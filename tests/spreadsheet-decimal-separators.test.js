/**
 * Unit tests for strict, unambiguous locale numeric parsing and error formatting
 * across clean (dot decimal) and explicit comma-decimal profiles.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;

const translationsSrc = fs.readFileSync(
  new URL('../client/src/relation-translations.js', import.meta.url),
  'utf8',
);
const RELATION_TRANSLATIONS = new dom.window.Function(
  translationsSrc + '; return window.RELATION_TRANSLATIONS || {};',
)();

function setLang(lang = 'pt') {
  window.currentLang = lang;
  window.t = (key) => (RELATION_TRANSLATIONS[key] && RELATION_TRANSLATIONS[key][lang]) || key;
  window.tf = (key, params = {}) => {
    let str = window.t(key);
    for (const [k, v] of Object.entries(params)) {
      str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v ?? ''));
    }
    return str;
  };
  globalThis.t = window.t;
  globalThis.tf = window.tf;
}

setLang('pt');

const {
  normalizeNumberStr,
  parseNumberInput,
  formatNumberValue,
  validateNumberValue,
  formatValidationError,
} = await import('../client/src/core/validation.js');
const { parseSpreadsheetCellValue, setRowOpsDeps } = await import(
  '../client/src/ui/row-operations.js'
);

function makeState(columnTypes, columnAtts = []) {
  setRowOpsDeps({
    getAtt: (_st, colIdx) => columnAtts[colIdx] || null,
    getAttDisplayName: (_st, colIdx) => `col_${colIdx}`,
    getColumnOptions: () => ({}),
    getAllEntities: () => ({}),
  });
  return {
    columnNames: columnTypes.map((_, i) => `col_${i}`),
    columnTypes,
    columnAtts,
    relation: { columns: {}, items: [] },
  };
}

test('clean profile (dot decimal, comma thousands): strict parsing accepts 12.50 & 1,234.56 and rejects 12,50 & 1.234,56', () => {
  setLang('pt');
  window.decimalSeparator = '.';
  window.thousandsSeparator = ',';

  assert.equal(normalizeNumberStr('12.50'), '12.50');
  assert.equal(normalizeNumberStr('1,234.56'), '1234.56');
  assert.equal(normalizeNumberStr('-1,234,567.89'), '-1234567.89');

  // Ambiguous or wrong-locale inputs are strictly rejected (never turned into 1250).
  assert.equal(normalizeNumberStr('12,50'), null);
  assert.equal(normalizeNumberStr('1.234,56'), null);
  assert.equal(normalizeNumberStr('12,3'), null);
  assert.equal(normalizeNumberStr(',500'), null);
  assert.equal(normalizeNumberStr('1234,567'), null);
  assert.equal(normalizeNumberStr('12.34.56'), null);

  const st = makeState(['float', 'number', 'string', 'int'], [
    { attribute_kind: ['float'] },
    { attribute_kind: ['number'], number: { group: 'R', min: 0, max: 100, decimal_units: 2, show_thousands_separator: true } },
    { attribute_kind: ['string'] },
    { attribute_kind: ['int'] },
  ]);

  assert.deepEqual(parseSpreadsheetCellValue(st, 0, '12.50'), { value: 12.5 });
  assert.deepEqual(parseSpreadsheetCellValue(st, 0, '1,234.56'), { value: 1234.56 });

  const badFloat = parseSpreadsheetCellValue(st, 0, '12,50');
  assert.ok(badFloat.error, '12,50 must fail under dot decimal');
  assert.match(badFloat.error, /ponto \(\.\)/i);
  assert.match(badFloat.error, /12\.50/);
  assert.match(badFloat.error, /Preferências/);
  assert.doesNotMatch(badFloat.error, /grupo R/i);

  const badNum = parseSpreadsheetCellValue(st, 1, '12,50');
  assert.ok(badNum.error, 'number column must reject 12,50 instead of parsing as 1250');
  assert.match(badNum.error, /12\.50/);

  // Empty -> null; leading zeroes in text preserved.
  assert.deepEqual(parseSpreadsheetCellValue(st, 0, ''), { value: null });
  assert.deepEqual(parseSpreadsheetCellValue(st, 1, '   '), { value: null });
  assert.deepEqual(parseSpreadsheetCellValue(st, 2, '0012'), { value: '0012' });

  // Domain errors (min/max/integer) stay intact.
  const belowMin = parseSpreadsheetCellValue(st, 1, '-5');
  assert.match(belowMin.error, /mínimo/i);
  const aboveMax = parseSpreadsheetCellValue(st, 1, '150');
  assert.match(aboveMax.error, /máximo/i);
  const nonInt = parseSpreadsheetCellValue(st, 3, '2.5');
  assert.match(nonInt.error, /inteiro/i);
});

test('explicit comma profile (comma decimal, dot thousands): accepts 12,50 & 1.234,56 and rejects 12.50 & 1,234.56', () => {
  setLang('pt');
  window.decimalSeparator = ',';
  window.thousandsSeparator = '.';

  assert.equal(normalizeNumberStr('12,50'), '12.50');
  assert.equal(normalizeNumberStr('1.234,56'), '1234.56');
  assert.equal(normalizeNumberStr('1.000'), '1000');

  assert.equal(normalizeNumberStr('12.50'), null);
  assert.equal(normalizeNumberStr('1,234.56'), null);
  assert.equal(normalizeNumberStr('12,34,56'), null);

  const st = makeState(['float', 'number'], [
    { attribute_kind: ['float'] },
    { attribute_kind: ['number'], number: { group: 'R', decimal_units: 2, show_thousands_separator: true } },
  ]);

  assert.deepEqual(parseSpreadsheetCellValue(st, 0, '12,50'), { value: 12.5 });
  assert.deepEqual(parseSpreadsheetCellValue(st, 0, '1.234,56'), { value: 1234.56 });

  const badDot = parseSpreadsheetCellValue(st, 0, '12.50');
  assert.ok(badDot.error);
  assert.match(badDot.error, /vírgula \(,\)/i);
  assert.match(badDot.error, /12,50/);
  assert.match(badDot.error, /Preferências/);

  const badGrouped = parseSpreadsheetCellValue(st, 0, '1,234.56');
  assert.ok(badGrouped.error);
  assert.match(badGrouped.error, /12,50/);

  // Numeric value vs formatted presentation distinction.
  const cfg = { group: 'R', decimal_units: 2, show_thousands_separator: true };
  const parsed = parseNumberInput('1.234,56', cfg);
  assert.equal(parsed.value, 1234.56, 'stored numeric value is JS Number 1234.56');
  assert.equal(formatNumberValue(parsed, cfg), '1.234,56', 'presentation uses active separators');
  assert.deepEqual(validateNumberValue(parsed, cfg), []);
});

test('equal separators are rejected cleanly in parsing and error formatting', () => {
  setLang('en');
  window.decimalSeparator = ',';
  window.thousandsSeparator = ',';

  assert.equal(normalizeNumberStr('12,50'), null);
  assert.equal(normalizeNumberStr('10'), null);
  const msg = formatValidationError('value_parse_error', { group: 'R' });
  assert.match(msg, /cannot be the same/i);
});
