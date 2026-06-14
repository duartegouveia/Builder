/**
 * Tests for the printed sub-table column-width logic in
 * client/src/ui/row-operations.js (added by Task #305):
 *
 *   - getPaperFormConfiguredColWidths: returns null when unset; resolves the
 *     unit (relative/mm) and the widths map when configured.
 *   - buildPaperFormColgroupHtml: empty string when no positive width;
 *     `mm` emits fixed-width <col> entries (and bare <col> for gaps);
 *     `relative` emits proportional percentages (unset weights default to 1).
 *   - buildPaperFormSubTableHtml: adds the `paper-form-subtable-fixed` class
 *     and prepends the colgroup only when widths apply.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

import {
  getPaperFormConfiguredColWidths,
  buildPaperFormColgroupHtml,
  buildPaperFormSubTableHtml,
} from '../client/src/ui/row-operations.js';

/* ------------------------------------------------------------------ *
 * Minimal globals so escapeHtml (document.createElement) used by the
 * HTML builders works under Node.
 * ------------------------------------------------------------------ */
registerGlobalsTeardown();
globalThis.window = { t: (k) => k };
globalThis.document = globalThis.document || {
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

function makeSt(columns, paperForm) {
  return {
    columnNames: columns,
    rel_options: paperForm ? { paper_form: paperForm } : {},
  };
}

/* ------------------------------------------------------------------ *
 * getPaperFormConfiguredColWidths
 * ------------------------------------------------------------------ */

test('getPaperFormConfiguredColWidths returns null when nothing is configured', () => {
  const st = makeSt(['tags']);
  assert.equal(getPaperFormConfiguredColWidths(st, 0), null);
});

test('getPaperFormConfiguredColWidths returns null when paper_form has no col_widths', () => {
  const st = makeSt(['tags'], { fields: ['tags'] });
  assert.equal(getPaperFormConfiguredColWidths(st, 0), null);
});

test('getPaperFormConfiguredColWidths returns null for a column without an entry', () => {
  const st = makeSt(['tags', 'other'], { col_widths: { other: { unit: 'mm', widths: { 0: 10 } } } });
  assert.equal(getPaperFormConfiguredColWidths(st, 0), null);
});

test('getPaperFormConfiguredColWidths resolves the mm unit and widths map', () => {
  const st = makeSt(['tags'], { col_widths: { tags: { unit: 'mm', widths: { 0: 25, 1: 40 } } } });
  const cfg = getPaperFormConfiguredColWidths(st, 0);
  assert.deepEqual(cfg, { unit: 'mm', widths: { 0: 25, 1: 40 } });
});

test('getPaperFormConfiguredColWidths defaults an unknown/absent unit to relative', () => {
  const st = makeSt(['tags'], { col_widths: { tags: { widths: { 0: 2 } } } });
  assert.deepEqual(getPaperFormConfiguredColWidths(st, 0), { unit: 'relative', widths: { 0: 2 } });

  const st2 = makeSt(['tags'], { col_widths: { tags: { unit: 'bogus', widths: { 0: 2 } } } });
  assert.equal(getPaperFormConfiguredColWidths(st2, 0).unit, 'relative');
});

test('getPaperFormConfiguredColWidths tolerates a missing widths object', () => {
  const st = makeSt(['tags'], { col_widths: { tags: { unit: 'mm' } } });
  assert.deepEqual(getPaperFormConfiguredColWidths(st, 0), { unit: 'mm', widths: {} });
});

/* ------------------------------------------------------------------ *
 * buildPaperFormColgroupHtml
 * ------------------------------------------------------------------ */

test('buildPaperFormColgroupHtml returns empty string when widths config is null', () => {
  assert.equal(buildPaperFormColgroupHtml(['a', 'b'], null), '');
});

test('buildPaperFormColgroupHtml returns empty string when no positive width is set', () => {
  assert.equal(buildPaperFormColgroupHtml(['a', 'b'], { unit: 'mm', widths: {} }), '');
  assert.equal(buildPaperFormColgroupHtml(['a', 'b'], { unit: 'mm', widths: { 0: 0, 1: -5 } }), '');
});

test('buildPaperFormColgroupHtml (mm) emits width:Xmm cols and bare <col> for gaps', () => {
  const cg = buildPaperFormColgroupHtml(['a', 'b'], { unit: 'mm', widths: { 0: 25 } });
  // leading numbered column
  assert.match(cg, /^<colgroup><col class="paper-form-subtable-num-col">/);
  // configured column gets its mm width
  assert.match(cg, /<col style="width:25mm;">/);
  // unset column falls back to a bare <col>
  assert.match(cg, /<col style="width:25mm;"><col><\/colgroup>/);
});

test('buildPaperFormColgroupHtml (relative) emits proportional percentages', () => {
  const cg = buildPaperFormColgroupHtml(['a', 'b', 'c'], { unit: 'relative', widths: { 0: 1, 1: 2, 2: 1 } });
  // weights 1:2:1 over total 4 → 25% / 50% / 25%
  assert.match(cg, /<col style="width:25.00%;"><col style="width:50.00%;"><col style="width:25.00%;">/);
});

test('buildPaperFormColgroupHtml (relative) defaults unset weights to 1', () => {
  // only middle column weighted: weights become 1:3:1 over total 5 → 20% / 60% / 20%
  const cg = buildPaperFormColgroupHtml(['a', 'b', 'c'], { unit: 'relative', widths: { 1: 3 } });
  assert.match(cg, /<col style="width:20.00%;"><col style="width:60.00%;"><col style="width:20.00%;">/);
});

test('buildPaperFormColgroupHtml treats an absent unit as relative', () => {
  const cg = buildPaperFormColgroupHtml(['a', 'b'], { widths: { 0: 1, 1: 1 } });
  assert.match(cg, /<col style="width:50.00%;"><col style="width:50.00%;">/);
});

/* ------------------------------------------------------------------ *
 * buildPaperFormSubTableHtml
 * ------------------------------------------------------------------ */

test('buildPaperFormSubTableHtml omits the colgroup and fixed class when no widths apply', () => {
  const html = buildPaperFormSubTableHtml(['a', 'b'], 2, 'medium');
  assert.doesNotMatch(html, /paper-form-subtable-fixed/);
  assert.doesNotMatch(html, /<colgroup>/);
  assert.match(html, /class="paper-form-subtable"/);
});

test('buildPaperFormSubTableHtml omits the colgroup when widths config has no positive width', () => {
  const html = buildPaperFormSubTableHtml(['a', 'b'], 2, 'medium', { unit: 'mm', widths: {} });
  assert.doesNotMatch(html, /paper-form-subtable-fixed/);
  assert.doesNotMatch(html, /<colgroup>/);
});

test('buildPaperFormSubTableHtml adds the fixed class and prepends the colgroup when widths apply', () => {
  const html = buildPaperFormSubTableHtml(['a', 'b'], 2, 'medium', { unit: 'mm', widths: { 0: 25 } });
  assert.match(html, /class="paper-form-subtable paper-form-subtable-fixed"/);
  // colgroup comes right after the opening table tag and before the thead
  assert.match(html, /<table class="paper-form-subtable paper-form-subtable-fixed"><colgroup>.*<\/colgroup><thead>/);
  assert.match(html, /<col style="width:25mm;">/);
});
