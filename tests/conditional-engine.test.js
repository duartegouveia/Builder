/**
 * Tests for the Conditional Visibility (ShowHide) + SetValue engine in
 * client/src/core/conditional.js.
 *
 * Two layers are covered:
 *   1. Pure evaluation — evaluateConditionGroup, isFieldHidden and
 *      buildConditionalDependencies, exercising AND/OR combinations,
 *      empty-value conditions (ignored), and is_show true/false semantics.
 *   2. DOM wiring — initConditionalRules attaches listeners to the source
 *      control and toggles a tabsheet/accordion container's `data-field-col`
 *      wrapper in real time when the source field's value changes.
 *
 * The DOM-level test uses the richer `el()` / `fireEvent()` doubles in
 * tests/helpers/fake-dom.js, which understand the attribute selectors the
 * engine relies on ([data-col], [data-field-col], descendant combinators).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateConditionGroup,
  isFieldHidden,
  buildConditionalDependencies,
  applyConditionalVisibility,
  initConditionalRules
} from '../client/src/core/conditional.js';
import { el, fireEvent } from './helpers/fake-dom.js';

/* ------------------------------------------------------------------ *
 * State helpers
 * ------------------------------------------------------------------ */

function makeState(columns) {
  // columns: [{ name, att }]
  return {
    columnNames: columns.map(c => c.name),
    columnAtts: columns.map(c => (c.att || null)),
    conditionalDependencies: null
  };
}

// A resolver backed by a plain array of column values.
const rowResolver = (values) => (colIdx) => values[colIdx];

/* ================================================================== *
 * evaluateConditionGroup
 * ================================================================== */

test('evaluateConditionGroup: null when there are no effective conditions', () => {
  const st = makeState([{ name: 'a' }]);
  // No lists at all.
  assert.equal(evaluateConditionGroup([], [], rowResolver(['x']), st), null);
  // Conditions present but all have empty value arrays → ignored → null.
  assert.equal(
    evaluateConditionGroup([{ column: 'a', value: [] }], [], rowResolver(['x']), st),
    null
  );
  // Condition referencing an unknown column → skipped → null.
  assert.equal(
    evaluateConditionGroup([{ column: 'nope', value: ['x'] }], [], rowResolver(['x']), st),
    null
  );
});

test('evaluateConditionGroup: AND requires every condition to match', () => {
  const st = makeState([{ name: 'a' }, { name: 'b' }]);
  const and = [
    { column: 'a', value: ['1'] },
    { column: 'b', value: ['2'] }
  ];
  assert.equal(evaluateConditionGroup(and, [], rowResolver(['1', '2']), st), true);
  assert.equal(evaluateConditionGroup(and, [], rowResolver(['1', 'x']), st), false);
});

test('evaluateConditionGroup: OR matches when any condition matches', () => {
  const st = makeState([{ name: 'a' }, { name: 'b' }]);
  const or = [
    { column: 'a', value: ['1'] },
    { column: 'b', value: ['2'] }
  ];
  assert.equal(evaluateConditionGroup([], or, rowResolver(['x', '2']), st), true);
  assert.equal(evaluateConditionGroup([], or, rowResolver(['x', 'y']), st), false);
});

test('evaluateConditionGroup: AND and OR combine (both groups must hold)', () => {
  const st = makeState([{ name: 'a' }, { name: 'b' }, { name: 'c' }]);
  const and = [{ column: 'a', value: ['1'] }];
  const or = [
    { column: 'b', value: ['2'] },
    { column: 'c', value: ['3'] }
  ];
  // AND holds + one OR holds → true.
  assert.equal(evaluateConditionGroup(and, or, rowResolver(['1', '2', 'x']), st), true);
  // AND holds but no OR holds → false.
  assert.equal(evaluateConditionGroup(and, or, rowResolver(['1', 'x', 'y']), st), false);
  // OR holds but AND fails → false.
  assert.equal(evaluateConditionGroup(and, or, rowResolver(['x', '2', '3']), st), false);
});

test('evaluateConditionGroup: empty-value conditions are ignored within a group', () => {
  const st = makeState([{ name: 'a' }, { name: 'b' }]);
  // The empty-value condition on b is skipped; only a counts.
  const and = [
    { column: 'a', value: ['1'] },
    { column: 'b', value: [] }
  ];
  assert.equal(evaluateConditionGroup(and, [], rowResolver(['1', 'anything']), st), true);
  assert.equal(evaluateConditionGroup(and, [], rowResolver(['nope', 'anything']), st), false);
});

test('evaluateConditionGroup: array current values match if any element matches', () => {
  const st = makeState([{ name: 'tags' }]);
  const and = [{ column: 'tags', value: ['red'] }];
  assert.equal(evaluateConditionGroup(and, [], rowResolver([['blue', 'red']]), st), true);
  assert.equal(evaluateConditionGroup(and, [], rowResolver([['blue', 'green']]), st), false);
});

/* ================================================================== *
 * isFieldHidden — is_show true / false semantics
 * ================================================================== */

test('isFieldHidden: no showhide config → never hidden', () => {
  const st = makeState([{ name: 'a', att: { attribute_kind: ['string'] } }]);
  assert.equal(isFieldHidden(st, 0, rowResolver(['x'])), false);
  // Plain (non-att) column too.
  const st2 = makeState([{ name: 'a' }]);
  assert.equal(isFieldHidden(st2, 0, rowResolver(['x'])), false);
});

test('isFieldHidden: is_show true → hidden until condition met', () => {
  const st = makeState([
    { name: 'type' },
    {
      name: 'extra',
      att: { showhide: { is_show: true, conditions_and: [{ column: 'type', value: ['advanced'] }] } }
    }
  ]);
  assert.equal(isFieldHidden(st, 1, rowResolver(['basic'])), true, 'hidden when not met');
  assert.equal(isFieldHidden(st, 1, rowResolver(['advanced'])), false, 'visible when met');
});

test('isFieldHidden: is_show false → visible until condition met, then hidden', () => {
  const st = makeState([
    { name: 'status' },
    {
      name: 'legacy',
      att: { showhide: { is_show: false, conditions_and: [{ column: 'status', value: ['archived'] }] } }
    }
  ]);
  assert.equal(isFieldHidden(st, 1, rowResolver(['active'])), false, 'visible when not met');
  assert.equal(isFieldHidden(st, 1, rowResolver(['archived'])), true, 'hidden when met');
});

test('isFieldHidden: no effective conditions → field left visible regardless of is_show', () => {
  const stShow = makeState([
    { name: 'type' },
    { name: 'extra', att: { showhide: { is_show: true, conditions_and: [{ column: 'type', value: [] }] } } }
  ]);
  assert.equal(isFieldHidden(stShow, 1, rowResolver(['anything'])), false);

  const stHide = makeState([
    { name: 'type' },
    { name: 'extra', att: { showhide: { is_show: false, conditions_and: [] } } }
  ]);
  assert.equal(isFieldHidden(stHide, 1, rowResolver(['anything'])), false);
});

test('isFieldHidden: OR group drives visibility', () => {
  const st = makeState([
    { name: 'a' },
    { name: 'b' },
    {
      name: 'extra',
      att: {
        showhide: {
          is_show: true,
          conditions_or: [
            { column: 'a', value: ['1'] },
            { column: 'b', value: ['2'] }
          ]
        }
      }
    }
  ]);
  assert.equal(isFieldHidden(st, 2, rowResolver(['x', '2'])), false, 'one OR matches → visible');
  assert.equal(isFieldHidden(st, 2, rowResolver(['x', 'y'])), true, 'no OR matches → hidden');
});

/* ================================================================== *
 * buildConditionalDependencies
 * ================================================================== */

test('buildConditionalDependencies: maps source columns to dependent showhide/setvalue indices', () => {
  const st = makeState([
    { name: 'type' },
    { name: 'region' },
    {
      name: 'extra',
      att: {
        showhide: {
          is_show: true,
          conditions_and: [{ column: 'type', value: ['advanced'] }],
          conditions_or: [{ column: 'region', value: ['EU'] }]
        }
      }
    },
    {
      name: 'computed',
      att: {
        setvalue: [
          {
            conditions_and: [{ column: 'type', value: ['advanced'] }],
            actions: [{ target: 'extra', action: 'set', value: 'x' }]
          }
        ]
      }
    }
  ]);

  buildConditionalDependencies(st);
  const deps = st.conditionalDependencies;

  // showhide of 'extra' (idx 2) depends on 'type' and 'region'.
  assert.deepEqual(deps.showhide.type, [2]);
  assert.deepEqual(deps.showhide.region, [2]);
  // setvalue rule of 'computed' (idx 3) depends on 'type'.
  assert.deepEqual(deps.setvalue.type, [3]);
  // 'region' has no setvalue dependents.
  assert.equal(deps.setvalue.region, undefined);
});

test('buildConditionalDependencies: no conditional config → empty maps', () => {
  const st = makeState([
    { name: 'a', att: { attribute_kind: ['string'] } },
    { name: 'b' }
  ]);
  buildConditionalDependencies(st);
  assert.deepEqual(st.conditionalDependencies, { showhide: {}, setvalue: {} });
});

test('buildConditionalDependencies: a source feeding two dependents lists both indices once', () => {
  const st = makeState([
    { name: 'type' },
    { name: 'one', att: { showhide: { is_show: true, conditions_and: [{ column: 'type', value: ['a'] }] } } },
    {
      name: 'two',
      att: {
        showhide: {
          is_show: true,
          conditions_and: [{ column: 'type', value: ['a'] }, { column: 'type', value: ['b'] }]
        }
      }
    }
  ]);
  buildConditionalDependencies(st);
  // 'type' drives both dependents; index 2 only appears once despite two refs.
  assert.deepEqual(st.conditionalDependencies.showhide.type, [1, 2]);
});

/* ================================================================== *
 * DOM wiring — initConditionalRules toggles a container on value change
 * ================================================================== */

function makeContainerState(containerKind) {
  // type (source, a <select>) + a container att with showhide on type.
  return makeState([
    { name: 'type' },
    {
      name: 'advancedTab',
      att: {
        attribute_kind: [containerKind],
        [containerKind]: { dynamic_items: ['notes'] },
        showhide: { is_show: true, conditions_and: [{ column: 'type', value: ['advanced'] }] }
      }
    }
  ]);
}

for (const kind of ['tabsheet', 'accordion']) {
  test(`initConditionalRules: ${kind} container toggles when the source field value changes`, () => {
    const st = makeContainerState(kind);

    // Source control: a <select data-col="0"> starting at 'basic'.
    const sourceSelect = el('select', { 'data-col': '0', value: 'basic' });
    // Container wrapper carries data-field-col="1" (as row-operations stamps it).
    const containerWrapper = el('div', { 'data-field-col': '1', class: 'att-' + kind + '-container' });
    const form = el('div', { class: 'row-form' }, [
      el('div', { class: 'row-field' }, [sourceSelect]),
      containerWrapper
    ]);

    initConditionalRules(form, st, ['basic', null]);

    // Initial pass: type='basic' → condition not met → container hidden.
    assert.equal(containerWrapper.style.display, 'none', 'hidden initially');
    assert.equal(containerWrapper.classList.contains('row-field-conditionally-hidden'), true);

    // User selects 'advanced' → listener fires → container revealed.
    fireEvent(sourceSelect, { value: 'advanced' });
    assert.equal(containerWrapper.style.display, '', 'shown after value change');
    assert.equal(containerWrapper.classList.contains('row-field-conditionally-hidden'), false);

    // Switch back to 'basic' → container hidden again.
    fireEvent(sourceSelect, { value: 'basic' });
    assert.equal(containerWrapper.style.display, 'none', 'hidden again');
    assert.equal(containerWrapper.classList.contains('row-field-conditionally-hidden'), true);
  });
}

test('applyConditionalVisibility: reads the live DOM value, not just the row', () => {
  const st = makeContainerState('tabsheet');
  const sourceSelect = el('select', { 'data-col': '0', value: 'advanced' });
  const containerWrapper = el('div', { 'data-field-col': '1' });
  const form = el('div', {}, [
    el('div', { class: 'row-field' }, [sourceSelect]),
    containerWrapper
  ]);

  // Row still says 'basic', but the DOM select says 'advanced' → DOM wins → shown.
  applyConditionalVisibility(form, st, ['basic', null]);
  assert.equal(containerWrapper.style.display, '');
});
