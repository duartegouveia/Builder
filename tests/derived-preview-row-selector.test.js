/**
 * DOM tests for the calculated-column live-preview ROW SELECTOR, extracted to
 * module scope as buildDerivedPreviewRow in client/src/views/structure.js.
 *
 * The authoring UI for a derived (calculated) column shows a live preview that
 * the author can step through row by row: a "prev" button, a 1-based number
 * input, a "next" button, an "x of N" caption, and an output slot that renders
 * the computed value with the same cell renderer the table uses
 * (createInputForType).
 *
 * The engine (previewDerivedCell, core/derived.js) is 0-based; the number input
 * shown to the author is 1-based. These tests lock in:
 *   - the preview re-runs previewDerivedCell against the SELECTED row index, and
 *     reflects the live (by-reference) config when runPreview() is called again,
 *   - the number input is 1-based while the engine is 0-based (typing "2" shows
 *     the second row's value),
 *   - prev/next step the selection and DISABLE at the first/last row,
 *   - out-of-range row numbers CLAMP to the first/last row,
 *   - with no rows the whole selector is hidden and the empty-state hint shows.
 *
 * Uses jsdom as the ambient DOM (mirroring tests/table-render.test.js et al.).
 * The real previewDerivedCell and createInputForType run unchanged; we feed a
 * tiny relation whose first column `n` is 10, 20, 30 across three rows so the
 * preview output is a row-distinguishing value.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
global.window = dom.window;
global.document = dom.window.document;

// Runtime translation globals the structure module reaches for. tf echoes the
// row caption's numbers so "x of N" can be asserted; everything else is the key.
window.t = (k) => k;
window.tf = (k, p) => {
  if (k === 'relation.structure.dv_preview_row' && p) return `${p.current} of ${p.total}`;
  return k;
};

const { buildDerivedPreviewRow } = await import('../client/src/views/structure.js');
const { setCellEditorDeps } = await import('../client/src/ui/cell-editors.js');

// createInputForType only needs these for select/radio/pointer columns; the
// preview renders a plain 'string' value, so safe no-op stubs suffice.
setCellEditorDeps({ getAtt: () => null, getColumnOptions: () => ({}) });

/**
 * Builds a relation state with `rowCount` rows. Column `n` holds 10, 20, 30...
 * so the derived expression `n` yields a distinct value per row; column `label`
 * exists only to make the rows realistic two-column tuples.
 */
function makeState(rowCount) {
  const items = [];
  for (let i = 0; i < rowCount; i++) items.push([(i + 1) * 10, 'row' + (i + 1)]);
  return {
    relation: { name: 'T', columns: { n: 'int', label: 'string' }, items },
    columnNames: ['n', 'label'],
  };
}

/** A working derived config: expression mode, formula `n`, rendered as a string. */
function makeCfg(expression = 'n') {
  return { mode: 'expression', expression, type: 'string' };
}

/** A working derived config: function mode, a JS body evaluated against ctx. */
function makeFnCfg(fn = 'return ctx.record.n * 2;') {
  return { mode: 'function', fn, type: 'string' };
}

/** Renders the preview panel into a fresh parent and returns handles to its parts. */
function render(rowCount, cfg = makeCfg()) {
  const st = makeState(rowCount);
  const parent = document.createElement('div');
  const api = buildDerivedPreviewRow(parent, st, 0, cfg);
  const navBtns = parent.querySelectorAll('.structure-dv-preview-navbtn');
  return {
    st,
    cfg,
    api,
    parent,
    nav: parent.querySelector('.structure-dv-preview-nav'),
    prevBtn: navBtns[0],
    nextBtn: navBtns[1],
    rowInput: parent.querySelector('.structure-dv-preview-rowinput'),
    rowOf: parent.querySelector('.structure-dv-preview-rowof'),
    out: parent.querySelector('.structure-dv-preview-out'),
  };
}

/** Fires an 'input' event on the row number input (after setting its value). */
function typeRow(rowInput, value) {
  rowInput.value = String(value);
  rowInput.dispatchEvent(new dom.window.Event('input'));
}

/* =========================================================================
 * Default render: first row, 1-based caption, prev disabled.
 * ===================================================================== */

test('defaults to the first row and renders its computed value', () => {
  const r = render(3);
  assert.equal(r.out.textContent, '10', 'first row (n=10) is previewed by default');
  assert.equal(r.rowInput.value, '1', 'the number input is 1-based (row 1, not 0)');
  assert.equal(r.rowInput.max, '3', 'max is the row count');
  assert.equal(r.rowOf.textContent, '1 of 3', 'the "x of N" caption reflects row 1 of 3');
  assert.ok(r.out.classList.contains('structure-dv-preview-ok'), 'output is flagged ok');
  assert.equal(r.prevBtn.disabled, true, 'prev is disabled on the first row');
  assert.equal(r.nextBtn.disabled, false, 'next is enabled when more rows follow');
});

/* =========================================================================
 * 1-based input → 0-based engine.
 * ===================================================================== */

test('typing a 1-based row number previews the matching 0-based engine row', () => {
  const r = render(3);
  typeRow(r.rowInput, 2);
  assert.equal(r.out.textContent, '20', 'typing "2" shows the SECOND row (engine index 1)');
  assert.equal(r.rowInput.value, '2', 'the input stays 1-based');
  assert.equal(r.rowOf.textContent, '2 of 3');

  typeRow(r.rowInput, 3);
  assert.equal(r.out.textContent, '30', 'typing "3" shows the third row (engine index 2)');
});

/* =========================================================================
 * prev / next stepping.
 * ===================================================================== */

test('next advances one row and prev steps back', () => {
  const r = render(3);
  r.nextBtn.click();
  assert.equal(r.out.textContent, '20', 'next moved to row 2');
  assert.equal(r.rowInput.value, '2');
  assert.equal(r.rowOf.textContent, '2 of 3');
  assert.equal(r.prevBtn.disabled, false, 'prev becomes enabled once off the first row');

  r.prevBtn.click();
  assert.equal(r.out.textContent, '10', 'prev moved back to row 1');
  assert.equal(r.rowInput.value, '1');
  assert.equal(r.prevBtn.disabled, true, 'prev disables again at the first row');
});

/* =========================================================================
 * Disable at the ends.
 * ===================================================================== */

test('next is disabled on the last row and prev on the first', () => {
  const r = render(3);
  typeRow(r.rowInput, 3);
  assert.equal(r.nextBtn.disabled, true, 'next disables on the last row');
  assert.equal(r.prevBtn.disabled, false, 'prev is enabled on the last row');

  typeRow(r.rowInput, 1);
  assert.equal(r.prevBtn.disabled, true, 'prev disables on the first row');
  assert.equal(r.nextBtn.disabled, false, 'next is enabled on the first row');
});

test('a single-row relation disables both prev and next', () => {
  const r = render(1);
  assert.equal(r.nav.style.display, '', 'the selector is shown for one row');
  assert.equal(r.prevBtn.disabled, true);
  assert.equal(r.nextBtn.disabled, true);
  assert.equal(r.rowOf.textContent, '1 of 1');
  assert.equal(r.out.textContent, '10');
});

/* =========================================================================
 * Clamping out-of-range numbers.
 * ===================================================================== */

test('a too-large row number clamps to the last row', () => {
  const r = render(3);
  typeRow(r.rowInput, 99);
  assert.equal(r.rowInput.value, '3', 'the input snaps back to the last valid row');
  assert.equal(r.out.textContent, '30', 'the last row is previewed');
  assert.equal(r.rowOf.textContent, '3 of 3');
  assert.equal(r.nextBtn.disabled, true);
});

test('a zero / below-range row number clamps to the first row', () => {
  const r = render(3);
  typeRow(r.rowInput, 3);
  assert.equal(r.out.textContent, '30');
  typeRow(r.rowInput, 0);
  assert.equal(r.rowInput.value, '1', 'the input snaps up to the first valid row');
  assert.equal(r.out.textContent, '10', 'the first row is previewed');
  assert.equal(r.prevBtn.disabled, true);
});

/* =========================================================================
 * Empty table: selector hidden, empty-state hint shown.
 * ===================================================================== */

test('with no rows the selector is hidden and the empty-state hint shows', () => {
  const r = render(0);
  assert.equal(r.nav.style.display, 'none', 'the row selector is hidden');
  assert.ok(r.out.classList.contains('structure-dv-preview-empty'), 'output is flagged empty');
  assert.equal(r.out.textContent, 'relation.structure.dv_preview_empty', 'the empty-state hint is shown');
  assert.ok(
    !r.out.classList.contains('structure-dv-preview-ok'),
    'no computed value is rendered for an empty table'
  );
});

/* =========================================================================
 * Live re-run against the (by-reference) config.
 * ===================================================================== */

test('runPreview re-runs against the current row using live edits to the config', () => {
  const cfg = makeCfg('n');
  const r = render(3, cfg);
  typeRow(r.rowInput, 2);
  assert.equal(r.out.textContent, '20', 'row 2 with formula n');

  // Edit the SAME config object the panel holds by reference, then re-run.
  cfg.expression = 'n * 2';
  r.api.runPreview();
  assert.equal(r.out.textContent, '40', 'the preview re-runs the edited formula against the still-selected row 2');
  assert.equal(r.rowInput.value, '2', 'the selected row is preserved across a re-run');
});

test('an invalid formula surfaces an error without throwing', () => {
  const cfg = makeCfg('n +');
  const r = render(3, cfg);
  assert.ok(r.out.classList.contains('structure-dv-preview-error'), 'output is flagged as an error');
  assert.equal(r.nextBtn.disabled, false, 'the selector still works while the formula is broken');
});

/* =========================================================================
 * Function mode: a JS function body evaluated against ctx/context.
 * ===================================================================== */

test('function mode previews the computed value and steps across rows', () => {
  const r = render(3, makeFnCfg('return ctx.record.n * 2;'));
  assert.equal(r.out.textContent, '20', 'first row (n=10) doubles to 20 in function mode');
  assert.equal(r.rowInput.value, '1', 'the number input is 1-based');
  assert.equal(r.rowOf.textContent, '1 of 3');
  assert.ok(r.out.classList.contains('structure-dv-preview-ok'), 'output is flagged ok');

  typeRow(r.rowInput, 2);
  assert.equal(r.out.textContent, '40', 'typing "2" shows the second row (n=20) doubled to 40');
  assert.equal(r.rowOf.textContent, '2 of 3');

  r.nextBtn.click();
  assert.equal(r.out.textContent, '60', 'next advances to the third row (n=30) doubled to 60');
  assert.equal(r.rowInput.value, '3');
  assert.equal(r.nextBtn.disabled, true, 'next disables on the last row');
});

test('function mode re-runs against the current row using live edits to the config', () => {
  const cfg = makeFnCfg('return ctx.record.n * 2;');
  const r = render(3, cfg);
  typeRow(r.rowInput, 2);
  assert.equal(r.out.textContent, '40', 'row 2 doubled');

  // Edit the SAME config object the panel holds by reference, then re-run.
  cfg.fn = 'return ctx.record.n + 5;';
  r.api.runPreview();
  assert.equal(r.out.textContent, '25', 'the edited function (n + 5) re-runs against the still-selected row 2');
  assert.equal(r.rowInput.value, '2', 'the selected row is preserved across a re-run');
});

test('an empty function body surfaces an error without throwing', () => {
  const r = render(3, makeFnCfg(''));
  assert.ok(r.out.classList.contains('structure-dv-preview-error'), 'an empty function body is flagged as an error');
  assert.equal(r.nextBtn.disabled, false, 'the selector still works while the function body is empty');
});
