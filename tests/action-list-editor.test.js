/**
 * DOM-level tests for the rule builder's per-action value control in
 * client/src/views/structure.js (buildActionListEditorImpl).
 *
 * The Set Value rules editor lets an author add actions, each of which writes a
 * value to a target column. Each action row pairs a target-column <select> with
 * an action-mode <select> (set/clear) and a value control whose type depends on
 * the target column:
 *   - option-backed target columns (boolean / select / radio / lookup) → a
 *     <select> dropdown of that column's known values
 *     (`.conditional-action-val` is a SELECT);
 *   - open-ended target columns (free text) → a free-text input
 *     (`.conditional-action-val` is an INPUT).
 * Changing the action's target column rebuilds the value control to match the
 * new column, and `readActions()` (exercised here via the onChange callback)
 * reads each row back into a {target, action, value?} array (value is only
 * emitted for "set" actions).
 *
 * Whether a column is option-backed is decided by getValueOptionsForColumn,
 * which the editor receives via its `ctx`. These tests inject a small stub for
 * it (returning options for some columns, null for open-ended ones) so the
 * switching logic is exercised without standing up the full options engine
 * (that resolver is covered separately).
 *
 * The tests follow the DOM-wiring style of tests/condition-list-editor.test.js,
 * using the `el()` / `fireEvent()` doubles plus `installElDocument()` (which
 * makes `document.createElement` produce `el()` nodes and provides window.t).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { buildActionListEditorImpl } from '../client/src/views/structure.js';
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
// recent value passed to onChange (readActions()'s output).
function renderEditor(actions, ctx) {
  const parent = el('div');
  let last = null;
  const onChange = (arr) => { last = arr; };
  buildActionListEditorImpl(parent, actions, onChange, ctx);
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

// The value control of the (single) action row, regardless of its type.
function valOf(parent) {
  return parent.querySelector('.conditional-action-val');
}

/* ================================================================== *
 * Control type per target column kind
 * ================================================================== */

test('option-backed target renders a value dropdown of that column values', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['flag', 'notes'], { flag: boolOptions });
    const { parent } = renderEditor([{ target: 'flag', action: 'set', value: '' }], ctx);

    const valEl = valOf(parent);
    assert.ok(valEl, 'a value control was rendered');
    assert.equal(valEl.tagName, 'SELECT', 'option-backed → dropdown');
    // Empty placeholder + one option per column value.
    const opts = valEl.querySelectorAll('option');
    assert.equal(opts.length, boolOptions.length + 1, 'dropdown lists every column value (plus the empty placeholder)');
    const labels = opts.map(o => o.textContent);
    assert.ok(labels.includes('Yes') && labels.includes('No'), 'dropdown shows the column option labels');
  } finally {
    fake.restore();
  }
});

test('open-ended target renders a free-text value input', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['flag', 'notes'], { flag: boolOptions });
    const { parent } = renderEditor([{ target: 'notes', action: 'set', value: '' }], ctx);

    const valEl = valOf(parent);
    assert.ok(valEl, 'a value control was rendered');
    assert.equal(valEl.tagName, 'INPUT', 'open-ended → free-text input');
    assert.equal(valEl.querySelector('option'), null, 'no dropdown options in free-text mode');
  } finally {
    fake.restore();
  }
});

test('a pre-existing value on an option-backed target preselects that option', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['color'], { color: colorOptions });
    const { parent } = renderEditor([{ target: 'color', action: 'set', value: 'green' }], ctx);

    const valEl = valOf(parent);
    assert.equal(valEl.tagName, 'SELECT');
    assert.equal(valEl.value, 'green', 'the saved value is selected in the dropdown');
  } finally {
    fake.restore();
  }
});

test('a saved value not among the column options is preserved as an extra option', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['color'], { color: colorOptions });
    const { parent } = renderEditor([{ target: 'color', action: 'set', value: 'mauve' }], ctx);

    const valEl = valOf(parent);
    assert.equal(valEl.value, 'mauve', 'the unknown saved value stays selected');
    const labels = valEl.querySelectorAll('option').map(o => o.textContent);
    assert.ok(labels.some(l => l.includes('mauve')), 'an extra option carries the unknown value');
  } finally {
    fake.restore();
  }
});

test('a pre-existing value on an open-ended target fills the free-text input', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['notes'], {});
    const { parent } = renderEditor([{ target: 'notes', action: 'set', value: 'hello world' }], ctx);

    const valEl = valOf(parent);
    assert.equal(valEl.tagName, 'INPUT');
    assert.equal(valEl.value, 'hello world', 'the saved value is editable in the text input');
  } finally {
    fake.restore();
  }
});

/* ================================================================== *
 * readActions() round-trips both modes
 * ================================================================== */

test('readActions: typing into the free-text value returns {target, action, value}', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['notes'], {});
    const { parent, getLast } = renderEditor([{ target: 'notes', action: 'set', value: '' }], ctx);

    fireEvent(valOf(parent), { value: 'typed text' });

    assert.deepEqual(getLast(), [{ target: 'notes', action: 'set', value: 'typed text' }]);
  } finally {
    fake.restore();
  }
});

test('readActions: choosing from the value dropdown returns {target, action, value}', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['color'], { color: colorOptions });
    const { parent, getLast } = renderEditor([{ target: 'color', action: 'set', value: '' }], ctx);

    fireEvent(valOf(parent), { value: 'blue' });

    assert.deepEqual(getLast(), [{ target: 'color', action: 'set', value: 'blue' }]);
  } finally {
    fake.restore();
  }
});

test('readActions: a "clear" action omits the value entirely', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['color'], { color: colorOptions });
    const { parent, getLast } = renderEditor([{ target: 'color', action: 'set', value: 'red' }], ctx);

    // Switch the mode to "clear"; the value control is preserved but disabled.
    const modeSel = parent.querySelector('.conditional-action-mode');
    fireEvent(modeSel, { value: 'clear' });

    assert.deepEqual(getLast(), [{ target: 'color', action: 'clear' }], 'clear actions carry no value');
    assert.equal(valOf(parent).disabled, true, 'the value control is disabled while clearing');
  } finally {
    fake.restore();
  }
});

/* ================================================================== *
 * Changing the target column rebuilds the value control
 * ================================================================== */

test('changing the target from open-ended to option-backed rebuilds to a dropdown', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['notes', 'flag'], { flag: boolOptions });
    const { parent, getLast } = renderEditor([{ target: 'notes', action: 'set', value: 'typed' }], ctx);

    // Starts as free text for the open-ended 'notes' column.
    assert.equal(valOf(parent).tagName, 'INPUT');

    // Switch the target to the option-backed 'flag'.
    const targetSel = parent.querySelector('.conditional-action-target');
    fireEvent(targetSel, { value: 'flag' });

    const valEl = valOf(parent);
    assert.equal(valEl.tagName, 'SELECT', 'rebuilt as a dropdown for the new column');
    assert.ok(valEl.querySelector('option'), 'the dropdown lists the new column options');
    // The old free-text value is dropped (values are column-specific).
    assert.deepEqual(getLast(), [{ target: 'flag', action: 'set', value: '' }], 'value reset on target change');
  } finally {
    fake.restore();
  }
});

test('changing the target from option-backed to open-ended rebuilds to free text', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['flag', 'notes'], { flag: boolOptions });
    const { parent, getLast } = renderEditor([{ target: 'flag', action: 'set', value: 'true' }], ctx);

    assert.equal(valOf(parent).tagName, 'SELECT');

    const targetSel = parent.querySelector('.conditional-action-target');
    fireEvent(targetSel, { value: 'notes' });

    const valEl = valOf(parent);
    assert.equal(valEl.tagName, 'INPUT', 'rebuilt as a free-text input');
    assert.equal(valEl.value, '', 'value reset on target change');
    assert.deepEqual(getLast(), [{ target: 'notes', action: 'set', value: '' }], 'value reset on target change');
  } finally {
    fake.restore();
  }
});

test('changing the target re-queries the value options for the newly chosen column', () => {
  const fake = installElDocument();
  try {
    const built = makeCtx(['flag', 'color'], { flag: boolOptions, color: colorOptions });
    const { parent } = renderEditor([{ target: 'flag', action: 'set', value: '' }], built.ctx);

    built.queried.length = 0; // ignore the initial render's queries
    const targetSel = parent.querySelector('.conditional-action-target');
    fireEvent(targetSel, { value: 'color' });

    assert.ok(built.queried.includes('color'), 'the new column was queried for its options');
  } finally {
    fake.restore();
  }
});

/* ================================================================== *
 * Empty target is treated as "no action"
 * ================================================================== */

test('readActions: a row with no target column is dropped', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['notes'], {});
    const { parent, getLast } = renderEditor([{ target: 'notes', action: 'set', value: 'x' }], ctx);

    // Clear the target back to the empty placeholder.
    const targetSel = parent.querySelector('.conditional-action-target');
    fireEvent(targetSel, { value: '' });

    assert.deepEqual(getLast(), [], 'a targetless action is not emitted');
  } finally {
    fake.restore();
  }
});
