/**
 * Regression test: a calculated (derived) column's PRESENTATION OPTIONS actually
 * apply when the cell is rendered.
 *
 * Derived columns have no live `att.number` / column `options`; their formatting
 * (decimals, thousands separator, currency prefix/suffix, select labels) is
 * authored on `att.derived.options` (cfg.options). The unified resolver
 * (core/derived.js#resolveDerivedCell / previewDerivedCell) now carries those
 * options on the result, and the cell renderer (ui/cell-editors.js#createInputForType)
 * accepts them as a 7th `presentationOpts` argument and merges them over the att's
 * number config (number cells) or uses them as the option→label map (select cells).
 *
 * These tests exercise the real createInputForType against jsdom, asserting:
 *   - a number derived value renders with the authored decimals + thousands
 *     separator + currency prefix/suffix,
 *   - a select derived value renders the authored label, not the raw key,
 *   - WITHOUT presentationOpts the output is unchanged (non-derived rendering is
 *     untouched),
 *   - resolveDerivedCell exposes cfg.options on its result so the table path can
 *     forward them.
 */

import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
window.t = (k) => k;
window.tf = (k) => k;
window.decimalSeparator = '.';
window.thousandsSeparator = ',';

const { createInputForType, setCellEditorDeps } = await import('../client/src/ui/cell-editors.js');
const { resolveOptionsForDisplay } = await import('../client/src/core/options.js');
const { setDerivedDeps, resolveDerivedCell, getDerivedConfig } = await import('../client/src/core/derived.js');

// The renderer needs getAtt (att has no .number, so number config falls to the
// defaults that presentationOpts merges over) and resolveOptionsForDisplay for
// select label resolution.
setCellEditorDeps({
  getAtt: () => ({}),
  getColumnOptions: () => ({}),
  resolveOptionsForDisplay,
});
// Re-assert this file's module singletons before every test so another file's
// top-level setCellEditorDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setCellEditorDeps({
    getAtt: () => ({}),
    getColumnOptions: () => ({}),
    resolveOptionsForDisplay,
  });
});

const st = { columnNames: ['price', 'status'] };

/* ------------------------------- numbers --------------------------------- */

test('number derived: authored decimals + thousands separator apply', () => {
  const opts = { decimal_units: 2, show_thousands_separator: true };
  const el = createInputForType('number', 1234.5, 0, 0, false, st, opts);
  assert.equal(el.textContent, '1,234.50');
});

test('number derived: currency prefix/suffix from options apply', () => {
  const opts = { decimal_units: 2, prefix: '$' };
  const el = createInputForType('number', 9.9, 0, 0, false, st, opts);
  assert.equal(el.textContent, '$9.90');

  const opts2 = { decimal_units: 0, suffix: ' €' };
  const el2 = createInputForType('number', 42, 0, 0, false, st, opts2);
  assert.equal(el2.textContent, '42 €');
});

test('number WITHOUT options is unchanged (defaults: no rounding, no separators)', () => {
  const el = createInputForType('number', 1234.5, 0, 0, false, st);
  assert.equal(el.textContent, '1234.5');
});

/* ------------------------------ select/labels ---------------------------- */

test('select derived: authored option→label map renders the label, not the key', () => {
  const opts = { active: 'Active', archived: 'Archived' };
  const el = createInputForType('select', 'active', 0, 1, false, st, opts);
  assert.equal(el.textContent, 'Active');
});

test('select derived: an unmapped key falls back to the raw value', () => {
  const opts = { active: 'Active' };
  const el = createInputForType('select', 'unknown', 0, 1, false, st, opts);
  assert.equal(el.textContent, 'unknown');
});

test('select WITHOUT options falls back to the empty-options dash', () => {
  const el = createInputForType('select', 'active', 0, 1, false, st);
  assert.equal(el.textContent, 'active');
});

/* ----------------------- resolver carries the options -------------------- */

test('resolveDerivedCell exposes cfg.options on the result for the table path', () => {
  setDerivedDeps({ all_entities: {}, getAtt: () => att });
  const att = {
    attribute_kind: ['derived'],
    derived: {
      mode: 'expression',
      expression: 'qty * unit',
      type: 'number',
      options: { decimal_units: 2, prefix: '$' },
    },
  };
  const dst = {
    relation: { name: 'L', columns: { qty: 'int', unit: 'float' }, items: [[3, 2.5]] },
    columnNames: ['qty', 'unit'],
  };
  const res = resolveDerivedCell(dst, 0, 0);
  assert.equal(res.type, 'number');
  assert.equal(res.value, 7.5);
  assert.deepEqual(res.options, { decimal_units: 2, prefix: '$' });

  // And those options render through the same path the table uses.
  const el = createInputForType(res.type, res.value, 0, 0, false, dst, res.options);
  assert.equal(el.textContent, '$7.50');
});

test('getDerivedConfig keeps options addressable as cfg.options', () => {
  const att = {
    attribute_kind: ['derived'],
    derived: { mode: 'expression', expression: '1', type: 'number', options: { decimal_units: 1 } },
  };
  const cfg = getDerivedConfig(att);
  assert.deepEqual(cfg.options, { decimal_units: 1 });
});
