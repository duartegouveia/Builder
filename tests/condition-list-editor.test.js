/**
 * DOM-level tests for the rule builder's value-control switching in
 * client/src/views/structure.js (buildConditionListEditorImpl).
 *
 * The condition editor pairs a column <select> with a value control whose type
 * depends on the referenced column:
 *   - option-backed columns (boolean / select / radio / lookup) → a chip-based
 *     multi-value picker (`data-valMode="multi"`) that also exposes an "add"
 *     dropdown of the remaining options;
 *   - open-ended columns (free text) → a comma-separated free-text input
 *     (`data-valMode="text"`).
 * Changing the referenced column rebuilds the value control to match the new
 * column's options, and `readAll()` (exercised here via the onChange callback)
 * reads each row's current selection back into a {column, value[]} array.
 *
 * Whether a column is option-backed is decided by getValueOptionsForColumn,
 * which the editor receives via its `ctx`. These tests inject a small stub for
 * it (returning options for some columns, null for open-ended ones) so the
 * switching logic is exercised without standing up the full options engine
 * (that resolver is covered separately).
 *
 * The tests follow the DOM-wiring style of tests/conditional-engine.test.js,
 * using the `el()` / `fireEvent()` doubles plus `installElDocument()` (which
 * makes `document.createElement` produce `el()` nodes and provides window.t).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { buildConditionListEditorImpl } from '../client/src/views/structure.js';
import { el, fireEvent, installElDocument } from './helpers/fake-dom.js';

/* ------------------------------------------------------------------ *
 * Harness
 * ------------------------------------------------------------------ */

// Builds a ctx whose getValueOptionsForColumn returns the given option list for
// any column present in `optionMap`, and null (open-ended → free text) for the
// rest. Records the columns it was queried for so a test can assert rebuilds.
function makeCtx(columns, optionMap) {
  const queried = [];
  return {
    queried,
    ctx: {
      allColumnNames: columns,
      getValueOptionsForColumn(colName) {
        queried.push(colName);
        return Object.prototype.hasOwnProperty.call(optionMap, colName)
          ? optionMap[colName]
          : null;
      }
    }
  };
}

// Renders the editor into a fresh parent and returns the parent plus the most
// recent value passed to onChange (readAll()'s output).
function renderEditor(conditions, ctx) {
  const parent = el('div');
  let last = null;
  const onChange = (arr) => { last = arr; };
  buildConditionListEditorImpl(parent, conditions, onChange, ctx);
  return { parent, onChange, getLast: () => last };
}

const boolOptions = [
  { value: 'true', label: 'Yes' },
  { value: 'false', label: 'No' }
];
const colorOptions = [
  { value: 'red', label: 'Red' },
  { value: 'green', label: 'Green' },
  { value: 'blue', label: 'Blue' }
];

/* ================================================================== *
 * Control type per column kind
 * ================================================================== */

test('option-backed column renders a multi-value dropdown picker', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['flag', 'notes'], { flag: boolOptions });
    const { parent } = renderEditor([{ column: 'flag', value: [] }], ctx);

    const valEl = parent.querySelector('.conditional-cond-val');
    assert.ok(valEl, 'a value control was rendered');
    assert.equal(valEl.dataset.valMode, 'multi', 'option-backed → multi picker');
    // The picker exposes an adder <select> listing the column's options.
    const adder = valEl.querySelector('select');
    assert.ok(adder, 'the multi picker contains an add-value dropdown');
  } finally {
    fake.restore();
  }
});

test('open-ended column renders a free-text input', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['flag', 'notes'], { flag: boolOptions });
    const { parent } = renderEditor([{ column: 'notes', value: [] }], ctx);

    const valEl = parent.querySelector('.conditional-cond-val');
    assert.ok(valEl, 'a value control was rendered');
    assert.equal(valEl.tagName, 'INPUT', 'open-ended → free-text input');
    assert.equal(valEl.dataset.valMode, 'text', 'open-ended → text mode');
    assert.equal(valEl.querySelector('select'), null, 'no dropdown in free-text mode');
  } finally {
    fake.restore();
  }
});

/* ================================================================== *
 * Existing multi-value rules
 * ================================================================== */

test('a pre-existing multi-value rule on an open-ended column shows as comma-separated free text', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['notes'], {}); // no options → free text
    const { parent } = renderEditor([{ column: 'notes', value: ['a', 'b', 'c'] }], ctx);

    const valEl = parent.querySelector('.conditional-cond-val');
    assert.equal(valEl.dataset.valMode, 'text', 'multi-value stays free text, not a single-select');
    assert.equal(valEl.value, 'a, b, c', 'all values joined comma-separated and remain editable');
  } finally {
    fake.restore();
  }
});

test('a pre-existing multi-value rule on an option-backed column keeps every value selectable', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['color'], { color: colorOptions });
    const { parent } = renderEditor([{ column: 'color', value: ['red', 'blue'] }], ctx);

    const valEl = parent.querySelector('.conditional-cond-val');
    assert.equal(valEl.dataset.valMode, 'multi', 'option-backed multi-value → chip picker');
    // Both pre-selected values are present in the picker's serialized data.
    assert.deepEqual(JSON.parse(valEl.dataset.values), ['red', 'blue']);
    // Two chips rendered, one per selected value.
    const chips = valEl.querySelectorAll('.structure-mk-chip');
    assert.equal(chips.length, 2, 'one chip per selected value');
  } finally {
    fake.restore();
  }
});

/* ================================================================== *
 * readAll() round-trips both modes
 * ================================================================== */

test('readAll: free-text input is parsed into a trimmed value array', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['notes'], {});
    const { parent, getLast } = renderEditor([{ column: 'notes', value: [] }], ctx);

    const valEl = parent.querySelector('.conditional-cond-val');
    // User types a comma-separated list with stray whitespace and a blank entry.
    fireEvent(valEl, { value: ' x , y ,, z ' });

    assert.deepEqual(getLast(), [{ column: 'notes', value: ['x', 'y', 'z'] }]);
  } finally {
    fake.restore();
  }
});

test('readAll: choosing from the multi picker dropdown returns the selected values', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['color'], { color: colorOptions });
    const { parent, getLast } = renderEditor([{ column: 'color', value: [] }], ctx);

    // The picker's adder dropdown is the only <select> inside the value control.
    const valEl = parent.querySelector('.conditional-cond-val');
    let adder = valEl.querySelector('select');
    fireEvent(adder, { value: 'green' });

    assert.deepEqual(getLast(), [{ column: 'color', value: ['green'] }], 'first pick recorded');

    // The picker re-renders after each pick; grab the fresh adder and add another.
    adder = parent.querySelector('.conditional-cond-val select');
    fireEvent(adder, { value: 'red' });

    assert.deepEqual(
      getLast(),
      [{ column: 'color', value: ['green', 'red'] }],
      'both picks accumulate in the value array'
    );
  } finally {
    fake.restore();
  }
});

/* ================================================================== *
 * Changing the referenced column rebuilds the value control
 * ================================================================== */

test('changing the column from open-ended to option-backed rebuilds the control to a picker', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['notes', 'flag'], { flag: boolOptions });
    const { parent, getLast } = renderEditor([{ column: 'notes', value: ['typed'] }], ctx);

    // Starts as free text for the open-ended 'notes' column.
    let valEl = parent.querySelector('.conditional-cond-val');
    assert.equal(valEl.dataset.valMode, 'text');

    // Switch the referenced column to the option-backed 'flag'.
    const colSel = parent.querySelector('.conditional-cond-col');
    fireEvent(colSel, { value: 'flag' });

    valEl = parent.querySelector('.conditional-cond-val');
    assert.equal(valEl.dataset.valMode, 'multi', 'rebuilt as a chip picker for the new column');
    assert.ok(valEl.querySelector('select'), 'picker exposes the new column options dropdown');
    // The old free-text value is dropped (values are column-specific).
    assert.deepEqual(getLast(), [{ column: 'flag', value: [] }], 'value reset on column change');
  } finally {
    fake.restore();
  }
});

test('changing the column from option-backed to open-ended rebuilds the control to free text', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['flag', 'notes'], { flag: boolOptions });
    const { parent, getLast } = renderEditor([{ column: 'flag', value: ['true'] }], ctx);

    let valEl = parent.querySelector('.conditional-cond-val');
    assert.equal(valEl.dataset.valMode, 'multi');

    const colSel = parent.querySelector('.conditional-cond-col');
    fireEvent(colSel, { value: 'notes' });

    valEl = parent.querySelector('.conditional-cond-val');
    assert.equal(valEl.tagName, 'INPUT', 'rebuilt as a free-text input');
    assert.equal(valEl.dataset.valMode, 'text');
    assert.deepEqual(getLast(), [{ column: 'notes', value: [] }], 'value reset on column change');
  } finally {
    fake.restore();
  }
});

test('changing the column re-queries the value options for the newly chosen column', () => {
  const fake = installElDocument();
  try {
    const built = makeCtx(['flag', 'color'], { flag: boolOptions, color: colorOptions });
    const { parent } = renderEditor([{ column: 'flag', value: [] }], built.ctx);

    built.queried.length = 0; // ignore the initial render's queries
    const colSel = parent.querySelector('.conditional-cond-col');
    fireEvent(colSel, { value: 'color' });

    assert.ok(built.queried.includes('color'), 'the new column was queried for its options');
  } finally {
    fake.restore();
  }
});
