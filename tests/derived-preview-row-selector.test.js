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

import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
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
const { setCellEditorDeps, createInputForType } = await import('../client/src/ui/cell-editors.js');
const { previewDerivedCell } = await import('../client/src/core/derived.js');
const { formatNumberValue, getNumberConfig, parseNumberInput } = await import('../client/src/core/validation.js');
const { isAttDateColumn, getAttDateNumeric, numericToGregorianDisplay } = await import('../client/src/ui/cell-renderers.js');

// createInputForType needs getAtt/getColumnOptions for select/radio/pointer
// columns. It also defers date detection/formatting to injected helpers, so we
// wire the REAL ones here: that lets a date-typed preview take the same date
// rendering path the table uses (without them it would silently fall back to a
// plain String(value)). getAtt stays a null stub so number formatting reads the
// default number config exactly as a config-less column would.
setCellEditorDeps({
  getAtt: () => null,
  getColumnOptions: () => ({}),
  isAttDateColumn,
  getAttDateNumeric,
  numericToGregorianDisplay,
});
// Re-assert this file's module singletons before every test so another file's
// top-level setCellEditorDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setCellEditorDeps({
    getAtt: () => null,
    getColumnOptions: () => ({}),
    isAttDateColumn,
    getAttDateNumeric,
    numericToGregorianDisplay,
  });
});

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

/* =========================================================================
 * Non-string presentation types.
 *
 * The previous tests all preview a 'string' value, which the readonly renderer
 * sends down its generic String(value) fallback. Date, number and multi/list
 * columns take entirely different branches of createInputForType, so a
 * regression in how the preview formats one of them (a date that prints as a
 * raw Julian-day number, a number that loses its separators, a list rendered as
 * "[object Object]") would slip past the string-only coverage.
 *
 * Each test below builds a relation whose previewed column carries a non-string
 * presentation type, then asserts BOTH the concrete formatted output AND that it
 * is byte-for-byte what the table's own createInputForType produces for the same
 * computed value — i.e. the preview really does reuse the table renderer.
 * ===================================================================== */

/**
 * Builds a one-or-more-row relation whose previewed column 0 is named `colName`
 * with the given `colDef` (a kind string like 'int', or a full column-def object
 * for date columns). Each row's first cell is taken from `values[i]`; a trailing
 * `label` string column makes the rows realistic tuples.
 */
function makeTypedState(colName, colDef, values) {
  const items = values.map((v, i) => [v, 'row' + (i + 1)]);
  return {
    relation: { name: 'T', columns: { [colName]: colDef, label: 'string' }, items },
    columnNames: [colName, 'label'],
  };
}

/** Renders the preview for a prebuilt state + cfg and returns the output slot. */
function renderTyped(st, cfg) {
  const parent = document.createElement('div');
  buildDerivedPreviewRow(parent, st, 0, cfg);
  return parent.querySelector('.structure-dv-preview-out');
}

/**
 * Builds the element the TABLE would render for the preview's computed cell, by
 * calling createInputForType with exactly the arguments runPreview() passes it.
 * Returns its outerHTML so a test can prove the preview reused this renderer.
 */
function tableRenderedHTML(st, cfg, colIdx = 0, rowIdx = 0) {
  const res = previewDerivedCell(st, colIdx, cfg, rowIdx);
  const el = createInputForType(res.type || 'string', res.value, res.rowIdx, colIdx, false, st, res.options);
  return el.outerHTML;
}

test('a date-typed preview formats the value as a calendar date, like the table', () => {
  // JDN 2451545 = 2000-01-01; 2451600 = 2000-02-25. The derived value is a raw
  // numeric date that must be rendered as a Gregorian date, not the bare number.
  const st = makeTypedState(
    'jdn',
    { attribute_kind: ['date'], date: { calendar_s: ['gregorian'] } },
    [2451545, 2451600]
  );
  const cfg = { mode: 'function', fn: 'return ctx.record.jdn;', type: 'date' };
  const out = renderTyped(st, cfg);

  const dateSpan = out.querySelector('.date-value');
  assert.ok(dateSpan, 'the value renders through the date branch (date-value span)');
  assert.equal(
    dateSpan.textContent,
    numericToGregorianDisplay(getAttDateNumeric(2451545)),
    'the JDN is shown as a formatted Gregorian date, not the raw number'
  );
  assert.notEqual(dateSpan.textContent, '2451545', 'the raw Julian-day number is NOT shown');
  assert.equal(out.firstChild.outerHTML, tableRenderedHTML(st, cfg), 'preview reuses the table date renderer');
});

test('a date-typed preview steps to other rows and re-renders the date', () => {
  const st = makeTypedState(
    'jdn',
    { attribute_kind: ['date'], date: { calendar_s: ['gregorian'] } },
    [2451545, 2451600]
  );
  const cfg = { mode: 'function', fn: 'return ctx.record.jdn;', type: 'date' };
  const parent = document.createElement('div');
  buildDerivedPreviewRow(parent, st, 0, cfg);
  const out = parent.querySelector('.structure-dv-preview-out');
  const nextBtn = parent.querySelectorAll('.structure-dv-preview-navbtn')[1];

  assert.equal(out.querySelector('.date-value').textContent, numericToGregorianDisplay(2451545));
  nextBtn.click();
  assert.equal(
    out.querySelector('.date-value').textContent,
    numericToGregorianDisplay(2451600),
    'next advances the preview to the second row\'s date'
  );
});

test('a number-typed preview applies decimals and thousands separators, like the table', () => {
  // The presentation options live on cfg.options and are forwarded to the cell
  // renderer, exactly as the column will display the number.
  const st = makeTypedState('amt', 'number', [12345, 6789]);
  const cfg = {
    mode: 'function',
    fn: 'return ctx.record.amt;',
    type: 'number',
    options: { decimal_units: 2, show_thousands_separator: true },
  };
  const out = renderTyped(st, cfg);

  const numSpan = out.querySelector('.number-cell-display');
  assert.ok(numSpan, 'the value renders through the number branch (number-cell-display span)');

  const expectedCfg = { ...getNumberConfig(null), ...cfg.options };
  const expected = formatNumberValue(parseNumberInput(12345, expectedCfg), expectedCfg);
  assert.equal(numSpan.textContent, expected, 'the number is formatted by the shared number renderer');
  assert.equal(numSpan.textContent, '12,345.00', 'decimals + thousands separator are applied');
  assert.equal(out.firstChild.outerHTML, tableRenderedHTML(st, cfg), 'preview reuses the table number renderer');
});

test('a multi-value (list) preview renders each entry, like the table', () => {
  // A list of plain string values: the array branch joins entries with <br>.
  const st = makeTypedState('amt', 'string', [3, 4]);
  const cfg = {
    mode: 'function',
    fn: 'return [ctx.record.amt, ctx.record.label];',
    type: 'multi_string',
  };
  const out = renderTyped(st, cfg);

  const listSpan = out.querySelector('.relation-cell-readonly');
  assert.ok(listSpan, 'the array value renders through the list branch');
  assert.equal(listSpan.innerHTML, '3<br>row1', 'each list entry is rendered on its own line');
  assert.equal(out.firstChild.outerHTML, tableRenderedHTML(st, cfg), 'preview reuses the table list renderer');
});

test('a multi-value number list formats each numeric entry, like the table', () => {
  // A list of structured number values exercises the number-formatting path
  // INSIDE the array branch (decimals + separators per entry).
  const st = makeTypedState('amt', 'number', [1, 2]);
  const cfg = {
    mode: 'function',
    fn: 'return [{ value: 1000, error: null }, { value: 2000, error: null }];',
    type: 'multi_number',
    options: { decimal_units: 2, show_thousands_separator: true },
  };
  const out = renderTyped(st, cfg);

  const listSpan = out.querySelector('.relation-cell-readonly');
  assert.ok(listSpan, 'the numeric array renders through the list branch');
  assert.equal(listSpan.innerHTML, '1,000.00<br>2,000.00', 'each numeric entry is formatted like a number cell');
  assert.equal(out.firstChild.outerHTML, tableRenderedHTML(st, cfg), 'preview reuses the table list renderer');
});
