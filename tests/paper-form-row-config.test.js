/**
 * Tests for the printed sub-table row-count and row-height settings in
 * client/src/ui/row-operations.js (Paper Form, Task #152 + Task #224):
 *
 *   - getPaperFormConfiguredRowCount: cardinality-derived default vs. the
 *     persisted `row_counts[colName]` override, clamped to 1..100, with invalid
 *     values falling back to the default.
 *   - getPaperFormConfiguredRowHeight: default "medium" vs. persisted
 *     small/large, with unknown values falling back to medium.
 *   - buildPaperFormSubTableHtml: emits the right number of body rows and the
 *     correct inline mm height per preset.
 *   - persistPaperFormRowCount / persistPaperFormRowHeight: only non-default,
 *     valid values are stored; medium / invalid / out-of-range inputs are
 *     deleted from the config.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { registerGlobalsTeardown } from './helpers/test-isolation.js';

import {
  getPaperFormConfiguredRowCount,
  getPaperFormConfiguredRowHeight,
  buildPaperFormSubTableHtml,
  persistPaperFormRowCount,
  persistPaperFormRowHeight,
} from '../client/src/ui/row-operations.js';

/* ------------------------------------------------------------------ *
 * Minimal globals so escapeHtml (document.createElement) used by the
 * HTML builder works under Node.
 * ------------------------------------------------------------------ */
registerGlobalsTeardown();
globalThis.window = {};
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

function makeSt(rel_options = {}) {
  return {
    columnNames: ['id', 'tags', 'authors'],
    rel_options,
  };
}

/* ----------------------- getPaperFormConfiguredRowCount ------------------- */

test('row count: falls back to the cardinality-derived default when unconfigured', () => {
  const st = makeSt();
  // paperFormRowCount default (no max) is 5.
  assert.equal(getPaperFormConfiguredRowCount(st, 1, { min: 0, max: null }), 5);
  // capped by max cardinality.
  assert.equal(getPaperFormConfiguredRowCount(st, 1, { min: 0, max: 3 }), 3);
});

test('row count: uses a valid persisted override', () => {
  const st = makeSt({ paper_form: { row_counts: { tags: 7 } } });
  assert.equal(getPaperFormConfiguredRowCount(st, 1, { min: 0, max: null }), 7);
});

test('row count: clamps a persisted override to the 1..100 range', () => {
  const high = makeSt({ paper_form: { row_counts: { tags: 250 } } });
  assert.equal(getPaperFormConfiguredRowCount(high, 1, { min: 0, max: null }), 100);

  const low = makeSt({ paper_form: { row_counts: { tags: 0 } } });
  // 0 is invalid -> falls through to the default (5).
  assert.equal(getPaperFormConfiguredRowCount(low, 1, { min: 0, max: null }), 5);
});

test('row count: a non-numeric persisted value falls back to the default', () => {
  const st = makeSt({ paper_form: { row_counts: { tags: 'abc' } } });
  assert.equal(getPaperFormConfiguredRowCount(st, 1, { min: 0, max: 4 }), 4);
});

test('row count: an override on another column does not affect this one', () => {
  const st = makeSt({ paper_form: { row_counts: { authors: 9 } } });
  assert.equal(getPaperFormConfiguredRowCount(st, 1, { min: 0, max: null }), 5);
});

/* ----------------------- getPaperFormConfiguredRowHeight ------------------ */

test('row height: defaults to medium when unconfigured', () => {
  assert.equal(getPaperFormConfiguredRowHeight(makeSt(), 1), 'medium');
});

test('row height: uses a valid persisted preset', () => {
  assert.equal(
    getPaperFormConfiguredRowHeight(makeSt({ paper_form: { row_heights: { tags: 'small' } } }), 1),
    'small',
  );
  assert.equal(
    getPaperFormConfiguredRowHeight(makeSt({ paper_form: { row_heights: { tags: 'large' } } }), 1),
    'large',
  );
});

test('row height: an unknown persisted preset falls back to medium', () => {
  assert.equal(
    getPaperFormConfiguredRowHeight(makeSt({ paper_form: { row_heights: { tags: 'huge' } } }), 1),
    'medium',
  );
});

/* --------------------------- buildPaperFormSubTableHtml ------------------- */

function countBodyRows(html) {
  const body = html.slice(html.indexOf('<tbody>'));
  return (body.match(/<tr>/g) || []).length;
}

test('sub-table: renders exactly the requested number of body rows', () => {
  assert.equal(countBodyRows(buildPaperFormSubTableHtml(['Ref'], 3, 'medium')), 3);
  assert.equal(countBodyRows(buildPaperFormSubTableHtml(['Ref'], 0, 'medium')), 0);
  assert.equal(countBodyRows(buildPaperFormSubTableHtml(['Ref'], 12, 'medium')), 12);
});

test('sub-table: applies the correct inline mm height per preset', () => {
  assert.match(buildPaperFormSubTableHtml(['Ref'], 1, 'small'), /height:6mm;/);
  assert.match(buildPaperFormSubTableHtml(['Ref'], 1, 'medium'), /height:9mm;/);
  assert.match(buildPaperFormSubTableHtml(['Ref'], 1, 'large'), /height:14mm;/);
});

test('sub-table: an unknown/missing preset uses the medium (9mm) height', () => {
  assert.match(buildPaperFormSubTableHtml(['Ref'], 1, 'huge'), /height:9mm;/);
  assert.match(buildPaperFormSubTableHtml(['Ref'], 1), /height:9mm;/);
});

test('sub-table: every cell in a row carries the height style', () => {
  const html = buildPaperFormSubTableHtml(['A', 'B'], 1, 'large');
  // numbered cell + 2 header columns = 3 td, all styled.
  assert.equal((html.match(/style="height:14mm;"/g) || []).length, 3);
});

/* ------------------------- persistPaperFormRowCount ----------------------- */

test('persist row count: stores a valid value', () => {
  const st = makeSt();
  persistPaperFormRowCount(st, 'tags', '8');
  assert.equal(st.rel_options.paper_form.row_counts.tags, 8);
});

test('persist row count: clamps values above 100 to 100', () => {
  const st = makeSt();
  persistPaperFormRowCount(st, 'tags', '500');
  assert.equal(st.rel_options.paper_form.row_counts.tags, 100);
});

test('persist row count: invalid/out-of-range values are deleted from config', () => {
  const st = makeSt({ paper_form: { row_counts: { tags: 8 } } });
  persistPaperFormRowCount(st, 'tags', '0');
  assert.equal(st.rel_options.paper_form.row_counts.tags, undefined);

  const st2 = makeSt({ paper_form: { row_counts: { tags: 8 } } });
  persistPaperFormRowCount(st2, 'tags', 'abc');
  assert.equal(st2.rel_options.paper_form.row_counts.tags, undefined);
});

/* ------------------------- persistPaperFormRowHeight ---------------------- */

test('persist row height: stores a valid non-default preset', () => {
  const st = makeSt();
  persistPaperFormRowHeight(st, 'tags', 'large');
  assert.equal(st.rel_options.paper_form.row_heights.tags, 'large');
});

test('persist row height: the default (medium) is deleted, not stored', () => {
  const st = makeSt({ paper_form: { row_heights: { tags: 'large' } } });
  persistPaperFormRowHeight(st, 'tags', 'medium');
  assert.equal(st.rel_options.paper_form.row_heights.tags, undefined);
});

test('persist row height: an invalid preset is deleted from config', () => {
  const st = makeSt({ paper_form: { row_heights: { tags: 'small' } } });
  persistPaperFormRowHeight(st, 'tags', 'huge');
  assert.equal(st.rel_options.paper_form.row_heights.tags, undefined);
});
