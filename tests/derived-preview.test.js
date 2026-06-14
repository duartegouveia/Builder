/**
 * jsdom tests for the LIVE PREVIEW panel of the calculated-column (derived)
 * section of the structure editor — client/src/views/structure.js.
 *
 * tests/derived-inline-validation.test.js (Task #370) covers the inline
 * formula/dependency error feedback as you type, but it renders against a state
 * with NO rows, so the preview panel always shows its empty state and is never
 * exercised. These tests render against a state that HAS rows and assert the
 * preview panel itself:
 *   - a valid expression renders a computed result (structure-dv-preview-ok),
 *   - a broken expression renders an inline error (structure-dv-preview-error),
 *   - an empty relation renders the empty state (structure-dv-preview-empty),
 *   - prev/next buttons and the 1-based number input move the previewed row and
 *     the output updates to that row's computed value.
 *
 * The panel is built by buildDerivedPreviewRow (called from
 * buildDerivedSectionImpl). It evaluates the working config against the chosen
 * sample row via previewDerivedCell and renders the value with the SAME cell
 * renderer the table uses (createInputForType). With a string presentation type
 * the rendered cell's textContent is just String(value), so the per-row computed
 * value can be read back directly.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import { buildDerivedSectionImpl } from '../client/src/views/structure.js';
import { setDerivedDeps } from '../client/src/core/derived.js';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';
import { setCellEditorDeps } from '../client/src/ui/cell-editors.js';
import { isAttDateColumn, getAttDateNumeric, numericToGregorianDisplay } from '../client/src/ui/cell-renderers.js';

/* ------------------------------------------------------------------ *
 * Ambient DOM + i18n. The section reads window.t / window.tf to localize
 * messages. tf echoes its key plus the interpolated params so an error/empty
 * message is still recognisable in textContent.
 * ------------------------------------------------------------------ */
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;
window.t = (k) => k;
window.tf = (k, p) => k + (p ? ' ' + Object.entries(p).map(([a, b]) => `${a}=${b}`).join(' ') : '');

setDerivedDeps({ all_entities: {} });
// Re-assert this file's module singletons before every test so another file's
// top-level setDerivedDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setDerivedDeps({ all_entities: {} });
});

/* ------------------------------------------------------------------ *
 * createInputForType (the cell renderer the preview reuses) defers date
 * detection/formatting to injected helpers. Wire the REAL ones so a
 * date-typed preview takes the same Gregorian-display path the table uses
 * (without them it would silently fall back to a plain String(value)).
 * getAtt stays a null stub so number formatting reads the default config
 * exactly as a config-less column would; getColumnOptions is unused here.
 * ------------------------------------------------------------------ */
const realCellDeps = {
  getAtt: () => null,
  getColumnOptions: () => ({}),
  isAttDateColumn,
  getAttDateNumeric,
  numericToGregorianDisplay,
};
setCellEditorDeps(realCellDeps);

/* ------------------------------------------------------------------ *
 * Minimal stand-ins for the editor-scope helpers passed through ctx.
 * ------------------------------------------------------------------ */
function makeSection(label, collapsed, buildBody) {
  const section = document.createElement('div');
  section.className = 'structure-section';
  const body = document.createElement('div');
  body.className = 'structure-section-body';
  buildBody(body);
  section.appendChild(body);
  return section;
}

function makeField(parent, label, type, value, onInput) {
  const field = document.createElement('div');
  field.className = 'structure-field';
  let input;
  if (type === 'checkbox') {
    input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = !!value;
    input.addEventListener('change', () => onInput(input.checked));
  } else if (type === 'select' && Array.isArray(value)) {
    input = document.createElement('select');
    (value[1] || []).forEach((opt) => {
      const o = document.createElement('option');
      o.value = opt;
      o.textContent = opt;
      if (opt === value[0]) o.selected = true;
      input.appendChild(o);
    });
    input.addEventListener('change', () => onInput(input.value));
  } else {
    input = document.createElement('input');
    input.value = value != null ? value : '';
    input.addEventListener('input', () => onInput(input.value));
  }
  field.appendChild(input);
  parent.appendChild(field);
  return field;
}

/**
 * A host relation with two int columns (qty, price) and the given rows. Rows are
 * positional arrays in column order: [qty, price].
 */
function makeState(rows) {
  return {
    relation: {
      columns: { qty: 'int', price: 'int' },
      items: rows || [],
    },
    columnNames: ['qty', 'price'],
  };
}

/** A derived att in expression mode with the given expression + presentation type. */
function derivedAtt({ expression = 'qty * price', type = 'string' } = {}) {
  return {
    attribute_kind: ['derived'],
    derived: { mode: 'expression', expression, type, dependencies: { atts: [], relations: [] } },
  };
}

/**
 * Renders the derived section for `att` against a state with `rows` and returns
 * the preview DOM handles.
 */
function renderPreview(att, rows) {
  const st = makeState(rows);
  const editor = document.createElement('div');
  document.body.appendChild(editor);

  const pending = {};
  const ensure = () => { if (!pending[0]) pending[0] = { att: {} }; };

  buildDerivedSectionImpl(editor, att, 0, pending, ensure, () => {}, { st, makeSection, makeField });

  return {
    editor,
    out: editor.querySelector('.structure-dv-preview-out'),
    nav: editor.querySelector('.structure-dv-preview-nav'),
    rowInput: editor.querySelector('.structure-dv-preview-rowinput'),
    navBtns: Array.from(editor.querySelectorAll('.structure-dv-preview-navbtn')),
    formulaTa: editor.querySelector('textarea.structure-json-textarea'),
  };
}

const hasClass = (el, c) => el.classList.contains(c);
function type(el, value) {
  el.value = value;
  el.dispatchEvent(new dom.window.Event('input', { bubbles: true, cancelable: true }));
}
function click(el) {
  el.dispatchEvent(new dom.window.Event('click', { bubbles: true, cancelable: true }));
}

/* ================================================================== *
 * Result / error / empty states
 * ================================================================== */

test('a valid expression renders the computed result for the first sample row', () => {
  const { out } = renderPreview(derivedAtt({ expression: 'qty * price' }), [[2, 3], [4, 5], [9, 11]]);
  assert.ok(hasClass(out, 'structure-dv-preview-ok'), 'preview is in the ok state');
  assert.equal(out.textContent, '6', 'first row qty*price = 2*3 = 6 is shown');
});

test('a broken expression renders the inline error state', () => {
  const { out } = renderPreview(derivedAtt({ expression: 'qty * * price' }), [[2, 3]]);
  assert.ok(hasClass(out, 'structure-dv-preview-error'), 'preview is in the error state');
  assert.ok(!hasClass(out, 'structure-dv-preview-ok'), 'not flagged as ok');
  assert.ok(out.textContent.includes('dv_preview_error'), 'an error message is shown');
});

test('a relation with no rows renders the empty state and hides the row nav', () => {
  const { out, nav } = renderPreview(derivedAtt({ expression: 'qty * price' }), []);
  assert.ok(hasClass(out, 'structure-dv-preview-empty'), 'preview is in the empty state');
  assert.equal(out.textContent, 'relation.structure.dv_preview_empty', 'empty-state hint is shown');
  assert.equal(nav.style.display, 'none', 'the row selector is hidden when there are no rows');
});

test('clearing the formula switches the preview from a result to an error', () => {
  const { out, formulaTa } = renderPreview(derivedAtt({ expression: 'qty * price' }), [[2, 3]]);
  assert.ok(hasClass(out, 'structure-dv-preview-ok'), 'starts with a result');

  type(formulaTa, '   ');
  assert.ok(hasClass(out, 'structure-dv-preview-error'), 'an empty formula has no value to preview → error');
  assert.ok(!hasClass(out, 'structure-dv-preview-ok'), 'no longer ok');
});

test('editing the formula re-runs the preview against the same row', () => {
  const { out, formulaTa } = renderPreview(derivedAtt({ expression: 'qty * price' }), [[2, 3]]);
  assert.equal(out.textContent, '6', '2*3 = 6');

  type(formulaTa, 'qty + price');
  assert.ok(hasClass(out, 'structure-dv-preview-ok'), 'still ok after editing');
  assert.equal(out.textContent, '5', '2+3 = 5 after editing the formula');
});

/* ================================================================== *
 * Row navigation
 * ================================================================== */

test('the next/prev buttons move the previewed row and update the output', () => {
  const { out, navBtns } = renderPreview(derivedAtt({ expression: 'qty * price' }), [[2, 3], [4, 5], [9, 11]]);
  const [prevBtn, nextBtn] = navBtns;

  assert.equal(out.textContent, '6', 'row 1 → 2*3 = 6');
  assert.equal(prevBtn.disabled, true, 'prev disabled at the first row');

  click(nextBtn);
  assert.equal(out.textContent, '20', 'row 2 → 4*5 = 20');

  click(nextBtn);
  assert.equal(out.textContent, '99', 'row 3 → 9*11 = 99');
  assert.equal(nextBtn.disabled, true, 'next disabled at the last row');

  click(prevBtn);
  assert.equal(out.textContent, '20', 'prev steps back to row 2');
});

test('the next button clamps at the last row', () => {
  const { out, navBtns } = renderPreview(derivedAtt({ expression: 'qty * price' }), [[2, 3], [4, 5]]);
  const nextBtn = navBtns[1];

  click(nextBtn);
  assert.equal(out.textContent, '20', 'moved to the last row');
  click(nextBtn);
  assert.equal(out.textContent, '20', 'still on the last row, not past the end');
});

test('typing a 1-based row number jumps the preview to that row', () => {
  const { out, rowInput } = renderPreview(derivedAtt({ expression: 'qty * price' }), [[2, 3], [4, 5], [9, 11]]);

  type(rowInput, '3');
  assert.equal(out.textContent, '99', 'row number 3 (0-based 2) → 9*11 = 99');

  type(rowInput, '2');
  assert.equal(out.textContent, '20', 'row number 2 (0-based 1) → 4*5 = 20');
});

test('the row-number input reflects the row reached via the nav buttons', () => {
  const { rowInput, navBtns } = renderPreview(derivedAtt({ expression: 'qty * price' }), [[2, 3], [4, 5], [9, 11]]);
  assert.equal(rowInput.value, '1', 'starts at row 1');

  click(navBtns[1]);
  assert.equal(rowInput.value, '2', 'number input follows the next button');
});

test('each sample row previews its own computed value', () => {
  const { out, rowInput } = renderPreview(derivedAtt({ expression: 'qty * price' }), [[2, 3], [4, 5], [9, 11]]);
  const expected = ['6', '20', '99'];
  for (let i = 0; i < expected.length; i++) {
    type(rowInput, String(i + 1));
    assert.equal(out.textContent, expected[i], `row ${i + 1} computes ${expected[i]}`);
  }
});

/* ================================================================== *
 * Find a record by label (label-column dropdown + searchable datalist)
 *
 * Task #468 covered prev/next/number navigation and the result/error/empty
 * states. These tests exercise the "find a record by label" jump path:
 *   - choosing/typing an exact record label moves the previewed row and
 *     updates the computed output,
 *   - switching the label-column dropdown rebuilds the searchable record list
 *     and keeps the search field in sync with the current row,
 *   - duplicate labels are disambiguated so each datalist entry maps to
 *     exactly one row.
 *
 * The label search needs a usable, NON-derived label column, so these tests
 * use a 3-column host (name, qty, calc) and put the derived column LAST so the
 * eligible label columns are the real data columns (name, qty), with the first
 * (name) chosen by default.
 * ================================================================== */

/**
 * A host relation with a text label column (name), an int column (qty), and a
 * trailing derived column (calc). Rows are positional arrays: [name, qty, calc].
 * The trailing calc value is ignored — the preview computes it from `expression`.
 */
function makeLabeledState(rows) {
  return {
    relation: {
      columns: { name: 'string', qty: 'int', calc: 'int' },
      items: rows || [],
    },
    columnNames: ['name', 'qty', 'calc'],
  };
}

/**
 * Renders the derived section for `att` at the trailing (calc) column against a
 * labeled state and returns the preview DOM handles, including the label-search
 * controls (the label-column dropdown, the search input, and its datalist).
 */
function renderLabeledPreview(att, rows) {
  const st = makeLabeledState(rows);
  const editor = document.createElement('div');
  document.body.appendChild(editor);

  const pending = {};
  const ensure = () => { if (!pending[2]) pending[2] = { att: {} }; };

  buildDerivedSectionImpl(editor, att, 2, pending, ensure, () => {}, { st, makeSection, makeField });

  return {
    editor,
    out: editor.querySelector('.structure-dv-preview-out'),
    rowInput: editor.querySelector('.structure-dv-preview-rowinput'),
    searchWrap: editor.querySelector('.structure-dv-preview-search'),
    labelColSelect: editor.querySelector('.structure-dv-preview-labelcol'),
    searchInput: editor.querySelector('.structure-dv-preview-searchinput'),
    datalist: editor.querySelector('.structure-dv-preview-search datalist'),
  };
}

const optionValues = (datalist) =>
  Array.from(datalist.querySelectorAll('option')).map((o) => o.value);

function change(el) {
  el.dispatchEvent(new dom.window.Event('change', { bubbles: true, cancelable: true }));
}

test('the label search is populated from the default (first) label column', () => {
  const { searchWrap, labelColSelect, searchInput, datalist } = renderLabeledPreview(
    derivedAtt({ expression: 'qty * 10' }),
    [['Apple', 2, 0], ['Banana', 4, 0], ['Cherry', 9, 0]],
  );
  assert.notEqual(searchWrap.style.display, 'none', 'search controls are shown when a label column exists');
  assert.equal(labelColSelect.value, '0', 'defaults to the first eligible (name) column');
  assert.deepEqual(optionValues(datalist), ['Apple', 'Banana', 'Cherry'], 'datalist lists each record by its name');
  assert.equal(searchInput.value, 'Apple', 'search field starts in sync with the first row');
});

test('typing an exact record label jumps the preview to that row', () => {
  const { out, rowInput, searchInput } = renderLabeledPreview(
    derivedAtt({ expression: 'qty * 10' }),
    [['Apple', 2, 0], ['Banana', 4, 0], ['Cherry', 9, 0]],
  );
  assert.equal(out.textContent, '20', 'starts on Apple → 2*10 = 20');

  type(searchInput, 'Cherry');
  assert.equal(out.textContent, '90', 'jumped to Cherry → 9*10 = 90');
  assert.equal(rowInput.value, '3', 'the row-number input follows the search jump');

  type(searchInput, 'Banana');
  assert.equal(out.textContent, '40', 'jumped to Banana → 4*10 = 40');
  assert.equal(rowInput.value, '2', 'row-number input tracks the new row');
});

test('a partial / non-matching label does not move the preview', () => {
  const { out, rowInput, searchInput } = renderLabeledPreview(
    derivedAtt({ expression: 'qty * 10' }),
    [['Apple', 2, 0], ['Banana', 4, 0], ['Cherry', 9, 0]],
  );
  type(searchInput, 'Ban');
  assert.equal(out.textContent, '20', 'partial text is not an exact match → still on Apple');
  assert.equal(rowInput.value, '1', 'row unchanged on a partial label');

  type(searchInput, 'Banana');
  assert.equal(out.textContent, '40', 'completing the exact label then jumps to Banana');
});

test('switching the label column rebuilds the record list and re-syncs the search field', () => {
  const { rowInput, labelColSelect, searchInput, datalist } = renderLabeledPreview(
    derivedAtt({ expression: 'qty * 10' }),
    [['Apple', 2, 0], ['Banana', 4, 0], ['Cherry', 9, 0]],
  );
  // Move off the first row so the re-sync after switching is observable.
  type(searchInput, 'Banana');
  assert.equal(rowInput.value, '2', 'on Banana (row 2)');

  // Switch the label column from name (0) to qty (1).
  labelColSelect.value = '1';
  change(labelColSelect);

  assert.deepEqual(optionValues(datalist), ['2', '4', '9'], 'datalist rebuilt from the qty column');
  assert.equal(searchInput.value, '4', "search field re-synced to the current row's qty label");
  assert.equal(rowInput.value, '2', 'switching the label column does not move the previewed row');
});

test('after switching the label column, searching by the new label still jumps', () => {
  const { out, rowInput, labelColSelect, searchInput } = renderLabeledPreview(
    derivedAtt({ expression: 'qty * 10' }),
    [['Apple', 2, 0], ['Banana', 4, 0], ['Cherry', 9, 0]],
  );
  labelColSelect.value = '1';
  change(labelColSelect);

  type(searchInput, '9');
  assert.equal(out.textContent, '90', 'searching the qty label "9" jumps to Cherry → 9*10 = 90');
  assert.equal(rowInput.value, '3', 'row-number input follows the qty-label jump');
});

test('duplicate labels are disambiguated so each datalist entry maps to one row', () => {
  const { out, rowInput, searchInput, datalist } = renderLabeledPreview(
    derivedAtt({ expression: 'qty * 10' }),
    [['Apple', 2, 0], ['Apple', 5, 0], ['Cherry', 9, 0]],
  );
  const opts = optionValues(datalist);
  assert.deepEqual(opts, ['Apple', 'Apple (#2)', 'Cherry'], 'the second "Apple" is disambiguated by its row number');
  assert.equal(new Set(opts).size, opts.length, 'every datalist entry is unique');

  // The bare "Apple" maps to the first row, the disambiguated one to the second.
  type(searchInput, 'Apple');
  assert.equal(out.textContent, '20', 'bare "Apple" → first Apple (qty 2) → 20');
  assert.equal(rowInput.value, '1', 'on the first Apple');

  type(searchInput, 'Apple (#2)');
  assert.equal(out.textContent, '50', 'disambiguated "Apple (#2)" → second Apple (qty 5) → 50');
  assert.equal(rowInput.value, '2', 'on the second Apple');
});

test('navigating by row number keeps the label search field in sync', () => {
  const { rowInput, searchInput } = renderLabeledPreview(
    derivedAtt({ expression: 'qty * 10' }),
    [['Apple', 2, 0], ['Banana', 4, 0], ['Cherry', 9, 0]],
  );
  assert.equal(searchInput.value, 'Apple', 'starts synced to row 1');

  type(rowInput, '3');
  assert.equal(searchInput.value, 'Cherry', 'search field follows the number-input jump to row 3');

  type(rowInput, '2');
  assert.equal(searchInput.value, 'Banana', 'search field follows back to row 2');
});

/* ================================================================== *
 * Hidden search + blank-label fallback edge cases
 *
 * The "find a record by label" controls only make sense when there is
 * something to search by, so rebuildRecordOptions hides the whole search
 * wrapper (searchWrap.style.display='none') in two cases:
 *   - there is NO eligible label column (e.g. the derived column is the
 *     relation's only column), and
 *   - the relation has no rows.
 * When a row's chosen label cell is blank, labelTextFor returns '' and the
 * datalist substitutes a "row N of M" caption so the entry stays usable and
 * unique, and the row remains jumpable from the search box.
 * ================================================================== */

/**
 * A host relation whose ONLY column is the derived (calc) column, so there is
 * no other column to label records by. Rows are positional arrays: [calc].
 */
function makeSingleColState(rows) {
  return {
    relation: {
      columns: { calc: 'int' },
      items: rows || [],
    },
    columnNames: ['calc'],
  };
}

/** Renders the derived section for the sole (calc) column of a single-column state. */
function renderSingleColPreview(att, rows) {
  const st = makeSingleColState(rows);
  const editor = document.createElement('div');
  document.body.appendChild(editor);

  const pending = {};
  const ensure = () => { if (!pending[0]) pending[0] = { att: {} }; };

  buildDerivedSectionImpl(editor, att, 0, pending, ensure, () => {}, { st, makeSection, makeField });

  return {
    editor,
    out: editor.querySelector('.structure-dv-preview-out'),
    searchWrap: editor.querySelector('.structure-dv-preview-search'),
    labelColSelect: editor.querySelector('.structure-dv-preview-labelcol'),
    datalist: editor.querySelector('.structure-dv-preview-search datalist'),
  };
}

test('the label search is hidden when the derived column is the relation\'s only column', () => {
  const { searchWrap, labelColSelect, datalist } = renderSingleColPreview(
    derivedAtt({ expression: '2 * 10' }),
    [[0], [0]],
  );
  assert.equal(searchWrap.style.display, 'none', 'no eligible label column → search controls hidden');
  assert.equal(labelColSelect.querySelectorAll('option').length, 0, 'no label-column options are offered');
  assert.deepEqual(optionValues(datalist), [], 'no record options when there is nothing to search by');
});

test('the label search is hidden for an empty relation even when label columns exist', () => {
  const { searchWrap, labelColSelect, datalist } = renderLabeledPreview(
    derivedAtt({ expression: 'qty * 10' }),
    [],
  );
  assert.equal(searchWrap.style.display, 'none', 'no rows to search → search controls hidden');
  // The label-column dropdown is still populated (eligible columns exist), but
  // there are no records to list and nothing to jump to.
  assert.ok(labelColSelect.querySelectorAll('option').length > 0, 'eligible label columns are still offered');
  assert.deepEqual(optionValues(datalist), [], 'no record options for an empty relation');
});

test('a row with a blank label cell falls back to a unique "row N of M" datalist entry and is jumpable', () => {
  const { out, rowInput, searchInput, datalist } = renderLabeledPreview(
    derivedAtt({ expression: 'qty * 10' }),
    [['Apple', 2, 0], [null, 5, 0], ['Cherry', 9, 0]],
  );

  const opts = optionValues(datalist);
  const fallback = 'relation.structure.dv_preview_row current=2 total=3';
  assert.deepEqual(opts, ['Apple', fallback, 'Cherry'], 'the blank-label row uses the "row N of M" fallback caption');
  assert.equal(new Set(opts).size, opts.length, 'every datalist entry stays unique');

  // The fallback caption maps back to the blank-label row and jumps to it.
  type(searchInput, fallback);
  assert.equal(out.textContent, '50', 'jumping to the fallback entry lands on the blank-label row (qty 5) → 50');
  assert.equal(rowInput.value, '2', 'the row-number input follows the fallback jump');
});

/* ================================================================== *
 * Date presentation type + renderer-fault fallback
 *
 * Earlier tests all preview a value the read-only renderer sends down its
 * generic String(value) path. A date/datetime/time presentation type takes a
 * different branch of createInputForType: when the previewed column is a
 * date-kind att, the raw numeric/date value is converted to a Gregorian
 * display (date-value span) exactly as the table cell renders it. And if the
 * renderer throws, runPreview's catch degrades the panel to the raw
 * `relation.structure.dv_preview_value` text instead of breaking. Neither was
 * covered, so a regression in date formatting or the error fallback would slip
 * through.
 * ================================================================== */

/**
 * A host relation whose previewed (authored) column `when` is a gregorian
 * date att, with a sibling int column `src` holding the raw numeric date the
 * derived expression reads. Because the authored column is the date column,
 * createInputForType takes the same date branch the table uses. Rows are
 * positional arrays: [when, src]; only `src` is read by the expression.
 */
function makeDateState(rawValues) {
  return {
    relation: {
      columns: {
        when: { attribute_kind: ['date'], date: { calendar_s: ['gregorian'] } },
        src: 'int',
      },
      items: (rawValues || []).map((v) => [null, v]),
    },
    columnNames: ['when', 'src'],
  };
}

/** Renders the derived section for `att` at `colIdx` against a prebuilt state. */
function renderPreviewWithState(att, st, colIdx = 0) {
  const editor = document.createElement('div');
  document.body.appendChild(editor);
  const pending = {};
  const ensure = () => { if (!pending[colIdx]) pending[colIdx] = { att: {} }; };
  buildDerivedSectionImpl(editor, att, colIdx, pending, ensure, () => {}, { st, makeSection, makeField });
  return { editor, out: editor.querySelector('.structure-dv-preview-out') };
}

test('a date presentation type formats the previewed value as a calendar date, like the table', () => {
  // JDN 2451545 = 2000-01-01. The expression yields a raw numeric date that the
  // preview must render through the date branch (a Gregorian display), not as
  // the bare number — the same way the table cell would.
  const att = derivedAtt({ expression: 'src', type: 'date' });
  const st = makeDateState([2451545, 2451600]);
  const { out } = renderPreviewWithState(att, st, 0);

  assert.ok(hasClass(out, 'structure-dv-preview-ok'), 'preview is in the ok state');
  const dateSpan = out.querySelector('.date-value');
  assert.ok(dateSpan, 'the value renders through the date branch (date-value span)');
  assert.equal(
    dateSpan.textContent,
    numericToGregorianDisplay(getAttDateNumeric(2451545)),
    'shown as a formatted Gregorian date, exactly as the table cell renders it',
  );
  assert.notEqual(dateSpan.textContent, '2451545', 'the raw Julian-day number is NOT shown');
});

test('when the cell renderer throws, the preview degrades to the dv_preview_value text', () => {
  // Force createInputForType to fault on the date branch (a renderer error),
  // then confirm runPreview's catch falls back to the raw value text instead of
  // leaving the output empty or letting the error escape. Deps are restored
  // afterwards so the rest of the suite keeps the real date renderer.
  setCellEditorDeps({ ...realCellDeps, getAttDateNumeric: () => { throw new Error('renderer fault'); } });
  try {
    const att = derivedAtt({ expression: 'src', type: 'date' });
    const st = makeDateState([2451545]);
    const { out } = renderPreviewWithState(att, st, 0);

    assert.ok(hasClass(out, 'structure-dv-preview-ok'), 'still the ok state — the value computed fine');
    assert.ok(!out.querySelector('.date-value'), 'no rendered date cell, because the renderer threw');
    assert.ok(out.textContent.includes('dv_preview_value'), 'falls back to the raw dv_preview_value text');
    assert.ok(out.textContent.includes('2451545'), 'the raw computed value is shown in the fallback');
  } finally {
    setCellEditorDeps(realCellDeps);
  }
});

/* ==================================================================== *
 * Restore the author's last selection on reopen (localStorage)
 *
 * The preview remembers the author's last-used label column and selected
 * record (persisted via getDvPreviewPref/setDvPreviewPref/persistPreviewPref).
 * On reopen it restores by stable record id when the relation has an id column,
 * else by index, and falls back to defaults when the saved pref is stale.
 *
 * These tests render the section, navigate/search to a non-first record, tear
 * the section down, re-render, and assert the preview reopens on the same label
 * column + record:
 *   - id-column path: the record is restored BY ID even after the rows are
 *     reordered (so its index changed),
 *   - no-id path: the record is restored BY INDEX,
 *   - a stale/invalid saved pref falls back to the defaults (first label
 *     column, first row).
 *
 * The module guards every localStorage access with `typeof localStorage ===
 * 'undefined'`, so it's a no-op unless we install a store. We install a fresh
 * in-memory shim PER TEST (and only here, after the existing tests have run) so
 * persistence is isolated and the earlier tests keep seeing localStorage as
 * absent.
 * ================================================================== */

/** Installs a fresh, isolated in-memory localStorage shim and returns it. */
function installStorage() {
  const store = new Map();
  global.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
    clear: () => { store.clear(); },
  };
  return global.localStorage;
}

/**
 * A host relation with a stable id column (kind 'id'), a text label column
 * (name), an int column (qty), and a trailing derived column (calc). Rows are
 * positional arrays: [id, name, qty, calc]. `name` makes the relation key
 * unique so reopen tests don't collide in the shared store.
 */
function makeIdState(rows, name) {
  return {
    name,
    relation: {
      name,
      columns: { id: 'id', name: 'string', qty: 'int', calc: 'int' },
      items: rows || [],
    },
    columnNames: ['id', 'name', 'qty', 'calc'],
    columnTypes: ['id', 'string', 'int', 'derived'],
  };
}

/** Renders the derived section for `att` at `colIdx` against `st`. */
function renderSection(att, st, colIdx) {
  const editor = document.createElement('div');
  document.body.appendChild(editor);
  const pending = {};
  const ensure = () => { if (!pending[colIdx]) pending[colIdx] = { att: {} }; };
  buildDerivedSectionImpl(editor, att, colIdx, pending, ensure, () => {}, { st, makeSection, makeField });
  return {
    editor,
    out: editor.querySelector('.structure-dv-preview-out'),
    rowInput: editor.querySelector('.structure-dv-preview-rowinput'),
    labelColSelect: editor.querySelector('.structure-dv-preview-labelcol'),
    searchInput: editor.querySelector('.structure-dv-preview-searchinput'),
    datalist: editor.querySelector('.structure-dv-preview-search datalist'),
  };
}

test('reopening restores the saved label column and record BY ID even after rows are reordered', () => {
  installStorage();
  const att = derivedAtt({ expression: 'qty * 10' });
  const st = makeIdState(
    [[101, 'Apple', 2, 0], [102, 'Banana', 4, 0], [103, 'Cherry', 9, 0]],
    'rel-id-path',
  );

  // First session: switch the label column to "name" and jump to Cherry (id 103).
  const first = renderSection(att, st, 3);
  first.labelColSelect.value = '1';
  change(first.labelColSelect);
  type(first.searchInput, 'Cherry');
  assert.equal(first.out.textContent, '90', 'on Cherry → 9*10 = 90 before reopening');
  assert.equal(first.rowInput.value, '3', 'Cherry is row 3 in the original order');

  // Tear the section down and reorder the rows so Cherry is now FIRST. An
  // index-based restore would land on the wrong record; an id-based restore
  // must still find Cherry.
  first.editor.remove();
  st.relation.items = [[103, 'Cherry', 9, 0], [101, 'Apple', 2, 0], [102, 'Banana', 4, 0]];

  // Second session: reopen.
  const second = renderSection(att, st, 3);
  assert.equal(second.labelColSelect.value, '1', 'reopens on the saved "name" label column');
  assert.equal(second.out.textContent, '90', 'restored to Cherry (9*10 = 90), not the new first row');
  assert.equal(second.rowInput.value, '1', "Cherry's new index (1) is found by its stable id");
  assert.equal(second.searchInput.value, 'Cherry', 'the search field reopens synced to Cherry');
});

test('reopening restores the saved label column and record BY INDEX when there is no id column', () => {
  installStorage();
  const att = derivedAtt({ expression: 'qty * 10' });
  // makeLabeledState has no columnTypes → no id column → restore falls back to index.
  const st = makeLabeledState([['Apple', 2, 0], ['Banana', 4, 0], ['Cherry', 9, 0]]);
  st.relation.name = 'rel-noid-path';

  // First session: switch the label column to "qty" and jump to Banana (row 2).
  const first = renderSection(att, st, 2);
  first.labelColSelect.value = '1';
  change(first.labelColSelect);
  type(first.searchInput, '4');
  assert.equal(first.out.textContent, '40', 'on Banana → 4*10 = 40 before reopening');
  assert.equal(first.rowInput.value, '2', 'Banana is row 2');

  first.editor.remove();

  // Second session: reopen.
  const second = renderSection(att, st, 2);
  assert.equal(second.labelColSelect.value, '1', 'reopens on the saved "qty" label column');
  assert.equal(second.rowInput.value, '2', 'restored to row 2 by index');
  assert.equal(second.out.textContent, '40', 'Banana → 4*10 = 40 after reopening');
  assert.equal(second.searchInput.value, '4', "search field reopens synced to Banana's qty label");
});

test('a stale/invalid saved pref falls back to the default label column and first row', () => {
  const storage = installStorage();
  const att = derivedAtt({ expression: 'qty * 10' });
  const st = makeLabeledState([['Apple', 2, 0], ['Banana', 4, 0], ['Cherry', 9, 0]]);
  st.relation.name = 'rel-stale-pref';

  // First render a normal session (which writes a VALID pref under the right
  // key), then corrupt that stored entry so we don't depend on the key format.
  const first = renderSection(att, st, 2);
  first.labelColSelect.value = '1';
  change(first.labelColSelect);
  type(first.searchInput, '9');
  assert.equal(first.rowInput.value, '3', 'first session moved to row 3');
  first.editor.remove();

  const map = JSON.parse(storage.getItem('relbuilder_dv_preview_v1'));
  for (const k of Object.keys(map)) {
    map[k] = { labelCol: 'no-such-column', recordIdx: 9999 };
  }
  storage.setItem('relbuilder_dv_preview_v1', JSON.stringify(map));

  // Second session: the stale label column and out-of-range index are ignored.
  const second = renderSection(att, st, 2);
  assert.equal(second.labelColSelect.value, '0', 'falls back to the first eligible (name) label column');
  assert.equal(second.rowInput.value, '1', 'falls back to the first row');
  assert.equal(second.out.textContent, '20', 'first row Apple → 2*10 = 20');
  assert.equal(second.searchInput.value, 'Apple', 'search field reopens on the first row');
});

test('a stale recordId that matches no row falls back to the first row (id-column path)', () => {
  const storage = installStorage();
  const att = derivedAtt({ expression: 'qty * 10' });
  const st = makeIdState(
    [[101, 'Apple', 2, 0], [102, 'Banana', 4, 0], [103, 'Cherry', 9, 0]],
    'rel-stale-id',
  );

  const first = renderSection(att, st, 3);
  first.labelColSelect.value = '1';
  change(first.labelColSelect);
  type(first.searchInput, 'Cherry');
  assert.equal(first.rowInput.value, '3', 'first session moved to Cherry');
  first.editor.remove();

  // Point the saved record at an id that no longer exists.
  const map = JSON.parse(storage.getItem('relbuilder_dv_preview_v1'));
  for (const k of Object.keys(map)) {
    map[k] = { labelCol: 'name', recordId: 999 };
  }
  storage.setItem('relbuilder_dv_preview_v1', JSON.stringify(map));

  const second = renderSection(att, st, 3);
  assert.equal(second.labelColSelect.value, '1', 'the still-valid "name" label column is restored');
  assert.equal(second.rowInput.value, '1', 'an unmatched recordId falls back to the first row');
  assert.equal(second.out.textContent, '20', 'first row Apple → 2*10 = 20');
});
