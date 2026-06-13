/**
 * DOM-level tests for the rule-card layer of the Set Value rules editor in
 * client/src/views/structure.js (buildSetValueRulesEditorImpl).
 *
 * The Set Value editor lets an author stack multiple rules. Each rule card owns
 * its own AND/OR condition lists plus an action list, and the section exposes a
 * "+ Add rule" button and a per-card "✕" delete button. Every edit re-persists
 * the whole rule list back to `att.setvalue` via the onChange callback. The
 * persisted value is the rule array when non-empty, or `undefined` when the
 * list is empty (so emptying the rules clears the attribute rather than leaving
 * a stale empty array).
 *
 * These tests exercise that rule-list layer: adding, deleting, and stacking
 * multiple rules, and confirming each rule reads back its own conditions and
 * actions. The per-action value control and the per-condition value control are
 * covered separately (tests/action-list-editor.test.js,
 * tests/condition-list-editor.test.js); here the focus is the rule-card render
 * loop and how it persists.
 *
 * Whether a column is option-backed is decided by getValueOptionsForColumn,
 * which the editor receives via its `ctx`. These tests inject a small stub for
 * it (returning options for some columns, null for open-ended ones), mirroring
 * the harness in the action/condition editor tests. `installElDocument()` makes
 * `document.createElement` produce `el()` nodes and provides window.t.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSetValueRulesEditorImpl } from '../client/src/views/structure.js';
import { el, fireEvent, fireClick, installElDocument } from './helpers/fake-dom.js';

/* ------------------------------------------------------------------ *
 * Harness
 * ------------------------------------------------------------------ */

// Builds a ctx whose getValueOptionsForColumn returns the given option list for
// any column present in `optionMap`, and null (open-ended → free text) for the
// rest.
function makeCtx(columns, optionMap) {
  return {
    ctx: {
      allColumnNames: columns,
      getValueOptionsForColumn(colName) {
        return Object.prototype.hasOwnProperty.call(optionMap, colName)
          ? optionMap[colName]
          : null;
      }
    }
  };
}

// Renders the editor into a fresh parent and returns the parent plus the most
// recent value passed to onChange (the persisted setvalue: an array or undefined).
function renderEditor(rules, ctx) {
  const parent = el('div');
  let last;
  let called = 0;
  const onChange = (val) => { last = val; called++; };
  buildSetValueRulesEditorImpl(parent, rules, onChange, ctx);
  return { parent, getLast: () => last, getCalled: () => called };
}

const colorOptions = [
  { value: 'red', label: 'Red' },
  { value: 'green', label: 'Green' },
  { value: 'blue', label: 'Blue' }
];

function ruleCards(parent) {
  return parent.querySelectorAll('.conditional-rule-card');
}
function addRuleBtn(parent) {
  return parent.querySelector('.conditional-add-rule');
}

/* ================================================================== *
 * Initial render
 * ================================================================== */

test('an empty rule list renders no cards but exposes the add-rule button', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['notes'], {});
    const { parent, getCalled } = renderEditor([], ctx);

    assert.equal(ruleCards(parent).length, 0, 'no rule cards rendered for an empty list');
    assert.ok(addRuleBtn(parent), 'the add-rule button is present');
    assert.equal(getCalled(), 0, 'no persistence happens on initial render');
  } finally {
    fake.restore();
  }
});

test('pre-existing rules each render a card', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['notes', 'color'], { color: colorOptions });
    const { parent } = renderEditor([
      { conditions_and: [], conditions_or: [], actions: [{ target: 'notes', action: 'set', value: 'a' }] },
      { conditions_and: [], conditions_or: [], actions: [{ target: 'color', action: 'set', value: 'red' }] }
    ], ctx);

    assert.equal(ruleCards(parent).length, 2, 'one card per pre-existing rule');
  } finally {
    fake.restore();
  }
});

/* ================================================================== *
 * Adding rules
 * ================================================================== */

test('clicking add-rule appends a new empty rule card and persists it', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['notes'], {});
    const { parent, getLast } = renderEditor([], ctx);

    fireClick(addRuleBtn(parent));

    assert.equal(ruleCards(parent).length, 1, 'a new rule card was appended');
    const persisted = getLast();
    assert.ok(Array.isArray(persisted), 'persisted value is an array');
    assert.equal(persisted.length, 1, 'one rule persisted');
    assert.deepEqual(
      persisted[0],
      { conditions_and: [], conditions_or: [], actions: [] },
      'the new rule starts empty'
    );
  } finally {
    fake.restore();
  }
});

test('adding multiple rules stacks multiple cards', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['notes'], {});
    const { parent, getLast } = renderEditor([], ctx);

    fireClick(addRuleBtn(parent));
    fireClick(addRuleBtn(parent));
    fireClick(addRuleBtn(parent));

    assert.equal(ruleCards(parent).length, 3, 'three rule cards stacked');
    assert.equal(getLast().length, 3, 'three rules persisted');
  } finally {
    fake.restore();
  }
});

/* ================================================================== *
 * Deleting rules
 * ================================================================== */

test('deleting a rule removes its card and updates the persisted array', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['notes', 'color'], { color: colorOptions });
    const { parent, getLast } = renderEditor([
      { conditions_and: [], conditions_or: [], actions: [{ target: 'notes', action: 'set', value: 'keep' }] },
      { conditions_and: [], conditions_or: [], actions: [{ target: 'notes', action: 'set', value: 'drop' }] }
    ], ctx);

    assert.equal(ruleCards(parent).length, 2);

    // Delete the second card.
    const dels = parent.querySelectorAll('.conditional-rule-del');
    fireClick(dels[1]);

    assert.equal(ruleCards(parent).length, 1, 'one card remains after delete');
    const persisted = getLast();
    assert.equal(persisted.length, 1, 'one rule persisted after delete');
    assert.deepEqual(
      persisted[0].actions,
      [{ target: 'notes', action: 'set', value: 'keep' }],
      'the surviving rule is the one that was not deleted'
    );
  } finally {
    fake.restore();
  }
});

test('deleting the last remaining rule persists undefined (not an empty array)', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['notes'], {});
    const { parent, getLast } = renderEditor([
      { conditions_and: [], conditions_or: [], actions: [{ target: 'notes', action: 'set', value: 'x' }] }
    ], ctx);

    fireClick(parent.querySelector('.conditional-rule-del'));

    assert.equal(ruleCards(parent).length, 0, 'no cards remain');
    assert.equal(getLast(), undefined, 'an empty rule list clears the attribute (undefined, not [])');
  } finally {
    fake.restore();
  }
});

/* ================================================================== *
 * Multiple rules coexist and read back independently
 * ================================================================== */

test('multiple rules each read back their own conditions and actions', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['notes', 'color'], { color: colorOptions });
    // Each rule starts with one condition row and one action row so the
    // existing controls can be edited (empty lists render no rows, just an
    // "add" button — the per-row controls are covered by the dedicated editor
    // tests).
    const { parent, getLast } = renderEditor([
      {
        conditions_and: [{ column: 'notes', value: [] }],
        conditions_or: [],
        actions: [{ target: 'color', action: 'set', value: 'red' }]
      },
      {
        conditions_and: [],
        conditions_or: [],
        actions: [{ target: 'notes', action: 'set', value: '' }]
      }
    ], ctx);

    const cards = ruleCards(parent);

    // Edit rule 1's AND condition value (column is already 'notes').
    const card1Val = cards[0].querySelector('.conditional-cond-val');
    fireEvent(card1Val, { value: 'foo, bar' });

    // Edit rule 1's action value (target is already the option-backed 'color').
    const card1ActVal = cards[0].querySelector('.conditional-action-val');
    fireEvent(card1ActVal, { value: 'green' });

    // Edit rule 2's action value (target is the open-ended 'notes').
    const card2ActVal = cards[1].querySelector('.conditional-action-val');
    fireEvent(card2ActVal, { value: 'hello' });

    const persisted = getLast();
    assert.equal(persisted.length, 2, 'both rules persisted');

    // Rule 1 carries its own condition + action.
    assert.deepEqual(persisted[0].conditions_and, [{ column: 'notes', value: ['foo', 'bar'] }]);
    assert.deepEqual(persisted[0].actions, [{ target: 'color', action: 'set', value: 'green' }]);

    // Rule 2 carries only its own action; no conditions.
    assert.deepEqual(persisted[1].conditions_and, []);
    assert.deepEqual(persisted[1].actions, [{ target: 'notes', action: 'set', value: 'hello' }]);
  } finally {
    fake.restore();
  }
});

test('editing one rule does not disturb a sibling rule', () => {
  const fake = installElDocument();
  try {
    const { ctx } = makeCtx(['notes'], {});
    const { parent, getLast } = renderEditor([
      { conditions_and: [], conditions_or: [], actions: [{ target: 'notes', action: 'set', value: 'original' }] },
      { conditions_and: [], conditions_or: [], actions: [{ target: 'notes', action: 'set', value: 'sibling' }] }
    ], ctx);

    const cards = ruleCards(parent);
    // Change rule 1's action value only.
    const card1ActVal = cards[0].querySelector('.conditional-action-val');
    fireEvent(card1ActVal, { value: 'changed' });

    const persisted = getLast();
    assert.deepEqual(persisted[0].actions, [{ target: 'notes', action: 'set', value: 'changed' }]);
    assert.deepEqual(
      persisted[1].actions,
      [{ target: 'notes', action: 'set', value: 'sibling' }],
      'the untouched sibling rule keeps its action'
    );
  } finally {
    fake.restore();
  }
});
