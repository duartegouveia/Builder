/**
 * Tests that the printed sub-table's configured column widths actually shape
 * the rendered <colgroup> in client/src/ui/row-operations.js (Task #585,
 * follows the per-column width persistence of Task #492):
 *
 *   - getPaperFormConfiguredColWidths: resolves {unit, widths} from
 *     `st.rel_options.paper_form.col_widths[colName]`, defaulting the unit to
 *     `relative`, and returns null when nothing is configured.
 *   - buildPaperFormColgroupHtml: with an `mm` unit emits absolute mm <col>
 *     widths; with a `relative` unit emits proportional percentage widths
 *     (unset weights defaulting to 1); and emits an empty string when no
 *     positive width is configured so the table keeps its automatic layout.
 *
 * Mirrors the jsdom-style escapeHtml setup of the other paper-form test files,
 * though these two builders do not actually need escapeHtml.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

import {
  getPaperFormConfiguredColWidths,
  buildPaperFormColgroupHtml,
} from '../client/src/ui/row-operations.js';

/* ------------------------------------------------------------------ *
 * Minimal globals so any escapeHtml (document.createElement) usage in
 * the module works under Node, matching tests/paper-form-row-config.test.js.
 * ------------------------------------------------------------------ */
registerGlobalsTeardown();
globalThis.window = {};
globalThis.document = {
  createElement() {
    return {
      set textContent(v) { this._t = String(v); },
      get textContent() { return this._t; },
      get innerHTML() {
        return String(this._t == null ? '' : this._t)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
      },
    };
  },
};

function makeSt(rel_options = {}) {
  return {
    columnNames: ['id', 'items', 'note'],
    rel_options,
  };
}

/** Extracts the inline style of every data <col> (skipping the leading # col). */
function dataColStyles(html) {
  // Match <col> / <col ...> but NOT the wrapping <colgroup> tag.
  const cols = html.match(/<col(\s[^>]*)?>/g) || [];
  // First <col> is the fixed narrow "#" numbered column; drop it.
  return cols.slice(1).map((c) => {
    const m = c.match(/style="([^"]*)"/);
    return m ? m[1] : '';
  });
}

/* ----------------------- getPaperFormConfiguredColWidths ----------------- */

test('config: returns null when nothing is configured', () => {
  assert.equal(getPaperFormConfiguredColWidths(makeSt(), 1), null);
});

test('config: resolves widths and defaults the unit to relative', () => {
  const st = makeSt({ paper_form: { col_widths: { items: { widths: { 0: 20, 1: 30 } } } } });
  const cfg = getPaperFormConfiguredColWidths(st, 1);
  assert.equal(cfg.unit, 'relative');
  assert.deepEqual(cfg.widths, { 0: 20, 1: 30 });
});

test('config: keeps an explicit mm unit', () => {
  const st = makeSt({ paper_form: { col_widths: { items: { unit: 'mm', widths: { 0: 40 } } } } });
  assert.equal(getPaperFormConfiguredColWidths(st, 1).unit, 'mm');
});

test('config: a config on another column does not leak into this one', () => {
  const st = makeSt({ paper_form: { col_widths: { note: { widths: { 0: 50 } } } } });
  assert.equal(getPaperFormConfiguredColWidths(st, 1), null);
});

/* ----------------------- buildPaperFormColgroupHtml: mm ------------------ */

test('mm: emits absolute mm widths for each configured data column', () => {
  const html = buildPaperFormColgroupHtml(['First', 'Last'], { unit: 'mm', widths: { 0: 40, 1: 25 } });
  assert.ok(html.startsWith('<colgroup>'));
  assert.ok(html.endsWith('</colgroup>'));
  // Leading fixed numbered column is present.
  assert.match(html, /<col class="paper-form-subtable-num-col">/);
  assert.deepEqual(dataColStyles(html), ['width:40mm;', 'width:25mm;']);
});

test('mm: a column with no positive width becomes a plain auto <col>', () => {
  const html = buildPaperFormColgroupHtml(['A', 'B'], { unit: 'mm', widths: { 0: 18 } });
  // header 0 sized in mm, header 1 left to automatic layout.
  assert.deepEqual(dataColStyles(html), ['width:18mm;', '']);
});

/* -------------------- buildPaperFormColgroupHtml: relative ---------------- */

test('relative: emits proportional percentage widths that sum to 100%', () => {
  const html = buildPaperFormColgroupHtml(['A', 'B', 'C'], {
    unit: 'relative',
    widths: { 0: 1, 1: 2, 2: 1 },
  });
  // weights 1:2:1 over total 4 -> 25% / 50% / 25%.
  assert.deepEqual(dataColStyles(html), ['width:25.00%;', 'width:50.00%;', 'width:25.00%;']);
});

test('relative: an unset weight defaults to 1', () => {
  const html = buildPaperFormColgroupHtml(['A', 'B'], { unit: 'relative', widths: { 0: 3 } });
  // header 1 has no weight -> defaults to 1; total = 4 -> 75% / 25%.
  assert.deepEqual(dataColStyles(html), ['width:75.00%;', 'width:25.00%;']);
});

test('relative: a missing unit is treated as relative (proportional output)', () => {
  const html = buildPaperFormColgroupHtml(['A', 'B'], { widths: { 0: 1, 1: 1 } });
  assert.deepEqual(dataColStyles(html), ['width:50.00%;', 'width:50.00%;']);
});

/* ------------------- buildPaperFormColgroupHtml: empty cases -------------- */

test('empty: no config object yields no colgroup (automatic layout)', () => {
  assert.equal(buildPaperFormColgroupHtml(['A', 'B'], null), '');
});

test('empty: a config with no positive widths yields no colgroup', () => {
  assert.equal(buildPaperFormColgroupHtml(['A', 'B'], { unit: 'mm', widths: {} }), '');
  assert.equal(
    buildPaperFormColgroupHtml(['A', 'B'], { unit: 'relative', widths: { 0: 0, 1: -3 } }),
    '',
  );
});
