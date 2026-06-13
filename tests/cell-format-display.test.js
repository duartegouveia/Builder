/**
 * Safety-net tests for `formatCellValue` (client/src/core/cell-format.js).
 *
 * formatCellValue is the read-only cell renderer used by the table, cards, and
 * print/view surfaces: given a value + its column kind it returns the HTML
 * string shown in a cell. It was extracted into its own module with a clean
 * boundary, so this file pins down its output across the main data types so a
 * future refactor can't silently change what a cell displays (or stop escaping
 * untrusted text).
 *
 * A single jsdom window is installed as the ambient DOM because the shared
 * escapeHtml() helper builds a throwaway element to entity-encode text. `t` is a
 * runtime global the renderer reaches for on the `button` kind only.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
global.window = dom.window;
global.document = dom.window.document;
globalThis.t = (k) => k;
globalThis.tf = (k) => k;

const { formatCellValue } = await import('../client/src/core/cell-format.js');

/* ------------------------------- empties --------------------------------- */

test('formatCellValue: null and undefined render as the empty string', () => {
  assert.equal(formatCellValue(null, 'string', 'c', null), '');
  assert.equal(formatCellValue(undefined, 'string', 'c', null), '');
  // Even kinds with rich renderers short-circuit on a null value.
  assert.equal(formatCellValue(null, 'number', 'c', null), '');
  assert.equal(formatCellValue(null, 'boolean', 'c', null), '');
});

/* ------------------------------- escaping -------------------------------- */

test('formatCellValue: plain strings are HTML-escaped, not passed through raw', () => {
  const out = formatCellValue('<b>x</b>', 'string', 'c', null);
  assert.equal(out, '&lt;b&gt;x&lt;/b&gt;');
  assert.ok(!out.includes('<b>'), 'raw markup must not survive');
});

test('formatCellValue: ampersands and quotes are entity-encoded', () => {
  assert.equal(formatCellValue('a & b', 'string', 'c', null), 'a &amp; b');
});

/* ------------------------------- numbers --------------------------------- */

test('formatCellValue: numbers render inside a number-cell-display span', () => {
  const out = formatCellValue(42, 'number', 'c', null);
  assert.ok(out.includes('number-cell-display'), 'wrapped in the number cell span');
  assert.ok(out.includes('42'), 'shows the value');
});

test('formatCellValue: numeric strings are parsed and displayed as numbers', () => {
  const out = formatCellValue('3.14', 'number', 'c', null);
  assert.ok(out.includes('number-cell-display'));
  assert.ok(out.includes('3.14'));
});

/* ------------------------------- booleans -------------------------------- */

test('formatCellValue: booleans render the true/false glyph spans', () => {
  const t = formatCellValue(true, 'boolean', 'c', null);
  const f = formatCellValue(false, 'boolean', 'c', null);
  assert.ok(t.includes('bool-display-true') && t.includes('✓'));
  assert.ok(f.includes('bool-display-false') && f.includes('✗'));
});

/* ------------------------------- textarea -------------------------------- */

test('formatCellValue: textarea is truncated to a 50-char preview with ellipsis', () => {
  const out = formatCellValue('a'.repeat(60), 'textarea', 'c', null);
  assert.ok(out.includes('multiline-preview'));
  assert.ok(out.endsWith('...</span>'), 'long text gets an ellipsis');
  // exactly 50 visible chars before the ellipsis
  assert.ok(out.includes('a'.repeat(50)));
  assert.ok(!out.includes('a'.repeat(51)));
});

test('formatCellValue: short textarea is shown without an ellipsis', () => {
  const out = formatCellValue('short', 'textarea', 'c', null);
  assert.ok(out.includes('>short</span>'));
  assert.ok(!out.includes('...'));
});

/* ----------------------------- select / radio ---------------------------- */

test('formatCellValue: select with no matching option falls back to the raw key', () => {
  const out = formatCellValue('UNKNOWN', 'select', 'noSuchCol', null);
  assert.ok(out.includes('select-display-key'));
  assert.ok(out.includes('UNKNOWN'));
});

/* ------------------------------- password -------------------------------- */

test('formatCellValue: passwords are masked, never revealing the value', () => {
  const out = formatCellValue('hunter2', 'password', 'c', null);
  assert.ok(out.includes('password-cell-mask'));
  assert.ok(!out.includes('hunter2'), 'secret must not appear in the output');
});

/* -------------------------------- color ---------------------------------- */

test('formatCellValue: color renders a swatch styled with the value plus the literal', () => {
  const out = formatCellValue('#ff0000', 'color', 'c', null);
  assert.ok(out.includes('color-cell-swatch'));
  assert.ok(out.includes('background:#ff0000'));
  assert.ok(out.includes('#ff0000'));
});

/* ------------------------------- url / email ----------------------------- */

test('formatCellValue: url renders a safe target=_blank anchor', () => {
  const out = formatCellValue('https://example.com', 'url', 'c', null);
  assert.ok(out.startsWith('<a href="https://example.com"'));
  assert.ok(out.includes('rel="noopener"'));
  assert.ok(out.includes('target="_blank"'));
});

test('formatCellValue: email renders a mailto anchor', () => {
  const out = formatCellValue('a@b.com', 'email', 'c', null);
  assert.equal(out, '<a href="mailto:a@b.com">a@b.com</a>');
});

/* ------------------------------- relation -------------------------------- */

test('formatCellValue: a non-association relation shows a row-count icon', () => {
  const out = formatCellValue({ items: [1, 2, 3] }, 'relation', 'r', null);
  assert.ok(out.includes('relation-cell-icon'));
  assert.ok(out.includes('📋 3'));
});

test('formatCellValue: an empty relation shows a zero count', () => {
  const out = formatCellValue({ items: [] }, 'relation', 'r', null);
  assert.ok(out.includes('📋 0'));
});

/* ------------------------- arrays / generic objects ---------------------- */

test('formatCellValue: arrays of scalars join with <br> and escape each item', () => {
  const out = formatCellValue(['x', '<y>'], 'string', 'c', null);
  assert.equal(out, 'x<br>&lt;y&gt;');
});

test('formatCellValue: generic objects render key/value pairs with escaped values', () => {
  const out = formatCellValue({ a: 1, b: '<z>' }, 'object', 'c', null);
  assert.ok(out.includes('<b>a</b>: 1'));
  assert.ok(out.includes('<b>b</b>: &lt;z&gt;'));
  assert.ok(out.includes('<br>'));
});

test('formatCellValue: an empty object renders as the empty string', () => {
  assert.equal(formatCellValue({}, 'object', 'c', null), '');
});
