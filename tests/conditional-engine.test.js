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
  initConditionalRules,
  setConditionalDeps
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

/* ================================================================== *
 * SetValue — plain-target auto-fill (writeDomValue) via initConditionalRules
 *
 * Layout: column 0 'trigger' (source <select>), column 1 'rule' (owner att
 * carrying the setvalue rules, no DOM field of its own), column 2 'output'
 * (plain text <input>, the action target). Changing the source fires the
 * listeners initConditionalRules attaches, which re-evaluate the owner's
 * rules and write into / clear the target field.
 * ================================================================== */

// A setvalue state: 'trigger' source, 'rule' owner with the given rules, and a
// plain 'output' target.
function makeSetValueState(rules) {
  return makeState([
    { name: 'trigger' },
    { name: 'rule', att: { setvalue: rules } },
    { name: 'output', att: { attribute_kind: ['string'] } }
  ]);
}

// A form whose source is a <select data-col="0"> and whose target is a plain
// <input data-col="2">, each wrapped in a `.row-field`.
function makeSetValueForm(sourceValue, targetValue) {
  const sourceSelect = el('select', { 'data-col': '0', value: sourceValue });
  const targetInput = el('input', { 'data-col': '2', type: 'text', value: targetValue });
  const form = el('div', { class: 'row-form' }, [
    el('div', { class: 'row-field' }, [sourceSelect]),
    el('div', { class: 'row-field' }, [targetInput])
  ]);
  return { form, sourceSelect, targetInput };
}

test('setvalue: a met rule sets the plain target field when the source changes', () => {
  // Ensure no lookup deps leak in from other tests: treat nothing as a lookup.
  setConditionalDeps({ isLookupAtt: () => false });

  const st = makeSetValueState([
    {
      conditions_and: [{ column: 'trigger', value: ['yes'] }],
      actions: [{ target: 'output', action: 'set', value: 'AUTO' }]
    }
  ]);
  const { form, sourceSelect, targetInput } = makeSetValueForm('no', '');

  initConditionalRules(form, st, ['no', null, '']);
  // Nothing happens until the source changes to a matching value.
  assert.equal(targetInput.value, '', 'target untouched before the rule is met');

  fireEvent(sourceSelect, { value: 'yes' });
  assert.equal(targetInput.value, 'AUTO', 'target auto-filled once the rule is met');
});

test('setvalue: a clear action empties the plain target field', () => {
  setConditionalDeps({ isLookupAtt: () => false });

  const st = makeSetValueState([
    {
      conditions_and: [{ column: 'trigger', value: ['wipe'] }],
      actions: [{ target: 'output', action: 'clear' }]
    }
  ]);
  const { form, sourceSelect, targetInput } = makeSetValueForm('keep', 'preset');

  initConditionalRules(form, st, ['keep', null, 'preset']);
  assert.equal(targetInput.value, 'preset', 'target keeps its value while the rule is unmet');

  fireEvent(sourceSelect, { value: 'wipe' });
  assert.equal(targetInput.value, '', 'target cleared once the clear rule is met');
});

test('setvalue: an unmet rule leaves the target untouched', () => {
  setConditionalDeps({ isLookupAtt: () => false });

  const st = makeSetValueState([
    {
      conditions_and: [{ column: 'trigger', value: ['yes'] }],
      actions: [{ target: 'output', action: 'set', value: 'AUTO' }]
    }
  ]);
  const { form, sourceSelect, targetInput } = makeSetValueForm('no', 'manual');

  initConditionalRules(form, st, ['no', null, 'manual']);
  // Source changes to a still-non-matching value → rule stays unmet → no write.
  fireEvent(sourceSelect, { value: 'other' });
  assert.equal(targetInput.value, 'manual', 'target preserved when no rule matches');
});

/* ================================================================== *
 * SetValue — cascading chain (A auto-fills B, B's new value auto-fills C)
 *
 * Layout: column 0 'trigger' (source <select>), column 1 'ruleA' (owner att,
 * no DOM field) whose rule fills column 2 'middle' (plain <input>) when the
 * trigger matches. 'middle' is itself the condition source for column 3
 * 'ruleB' (owner att, no DOM field), whose rule fills column 4 'final'
 * (plain <input>). Because writeDomValue dispatches input/change after writing
 * 'middle', and initConditionalRules attaches listeners to every condition
 * source (including 'middle'), a single user change to 'trigger' must cascade
 * trigger → middle → final in one go.
 * ================================================================== */

test('setvalue chain: one auto-filled field triggers another in a single action', () => {
  setConditionalDeps({ isLookupAtt: () => false });

  const st = makeState([
    { name: 'trigger' },
    {
      name: 'ruleA',
      att: {
        setvalue: [
          {
            conditions_and: [{ column: 'trigger', value: ['go'] }],
            actions: [{ target: 'middle', action: 'set', value: 'B' }]
          }
        ]
      }
    },
    { name: 'middle', att: { attribute_kind: ['string'] } },
    {
      name: 'ruleB',
      att: {
        setvalue: [
          {
            conditions_and: [{ column: 'middle', value: ['B'] }],
            actions: [{ target: 'final', action: 'set', value: 'C' }]
          }
        ]
      }
    },
    { name: 'final', att: { attribute_kind: ['string'] } }
  ]);

  const sourceSelect = el('select', { 'data-col': '0', value: 'no' });
  const middleInput = el('input', { 'data-col': '2', type: 'text', value: '' });
  const finalInput = el('input', { 'data-col': '4', type: 'text', value: '' });
  const form = el('div', { class: 'row-form' }, [
    el('div', { class: 'row-field' }, [sourceSelect]),
    el('div', { class: 'row-field' }, [middleInput]),
    el('div', { class: 'row-field' }, [finalInput])
  ]);

  initConditionalRules(form, st, ['no', null, '', null, '']);
  // Nothing fires until the trigger changes.
  assert.equal(middleInput.value, '', 'middle untouched before the chain runs');
  assert.equal(finalInput.value, '', 'final untouched before the chain runs');

  // A single user action: change the trigger to the matching value.
  fireEvent(sourceSelect, { value: 'go' });

  // First link: ruleA fills 'middle'.
  assert.equal(middleInput.value, 'B', 'middle auto-filled by ruleA');
  // Second link: the auto-fill of 'middle' satisfied ruleB, which filled 'final'.
  assert.equal(finalInput.value, 'C', 'final auto-filled by ruleB off middle\'s new value');
});

test('setvalue chain: stops when an intermediate link is not satisfied', () => {
  setConditionalDeps({ isLookupAtt: () => false });

  const st = makeState([
    { name: 'trigger' },
    {
      name: 'ruleA',
      att: {
        setvalue: [
          {
            conditions_and: [{ column: 'trigger', value: ['go'] }],
            // Fills 'middle' with a value that does NOT satisfy ruleB.
            actions: [{ target: 'middle', action: 'set', value: 'X' }]
          }
        ]
      }
    },
    { name: 'middle', att: { attribute_kind: ['string'] } },
    {
      name: 'ruleB',
      att: {
        setvalue: [
          {
            conditions_and: [{ column: 'middle', value: ['B'] }],
            actions: [{ target: 'final', action: 'set', value: 'C' }]
          }
        ]
      }
    },
    { name: 'final', att: { attribute_kind: ['string'] } }
  ]);

  const sourceSelect = el('select', { 'data-col': '0', value: 'no' });
  const middleInput = el('input', { 'data-col': '2', type: 'text', value: '' });
  const finalInput = el('input', { 'data-col': '4', type: 'text', value: '' });
  const form = el('div', { class: 'row-form' }, [
    el('div', { class: 'row-field' }, [sourceSelect]),
    el('div', { class: 'row-field' }, [middleInput]),
    el('div', { class: 'row-field' }, [finalInput])
  ]);

  initConditionalRules(form, st, ['no', null, '', null, '']);
  fireEvent(sourceSelect, { value: 'go' });

  assert.equal(middleInput.value, 'X', 'middle auto-filled by ruleA');
  assert.equal(finalInput.value, '', 'final stays empty because ruleB was not satisfied');
});

/* ================================================================== *
 * SetValue — cross-entity lookup write-back (applyLookupWriteBack)
 *
 * The target of the action is a lookup attribute. The engine routes such
 * targets through applyLookupWriteBack, which uses the injected deps
 * (isLookupAtt / getLookupConfig / resolveLookupPath / showToast) to write
 * back to the resolved record of the other entity — or to surface a warning
 * toast when the target is read-only or cannot be resolved.
 * ================================================================== */

// Builds a state whose 'rule' owner sets a value into the lookup column
// 'mirror' when 'trigger' matches. The lookup att carries a marker so the
// injected isLookupAtt can recognize it.
function makeLookupSetValueState() {
  const st = makeState([
    { name: 'trigger' },
    {
      name: 'rule',
      att: {
        setvalue: [
          {
            conditions_and: [{ column: 'trigger', value: ['go'] }],
            actions: [{ target: 'mirror', action: 'set', value: 'WRITTEN' }]
          }
        ]
      }
    },
    { name: 'mirror', att: { _isLookup: true, attribute_kind: ['lookup'] } }
  ]);
  return st;
}

// A form with a source <select data-col="0"> and a lookup field wrapper for
// column 2 (data-lookup-col="2") containing a value span and a hidden input,
// matching what applyLookupWriteBack refreshes on success.
function makeLookupForm(sourceValue) {
  const sourceSelect = el('select', { 'data-col': '0', value: sourceValue });
  const lookupValue = el('span', { class: 'row-field-value' });
  const lookupInput = el('input', { 'data-col': '2', type: 'text', value: '' });
  const lookupField = el('div', { 'data-lookup-col': '2', class: 'row-field' }, [
    lookupValue, lookupInput
  ]);
  const form = el('div', { class: 'row-form' }, [
    el('div', { class: 'row-field' }, [sourceSelect]),
    lookupField
  ]);
  return { form, sourceSelect, lookupValue, lookupInput };
}

test('setvalue lookup: editable target writes back to the resolved record and toasts info', () => {
  const toasts = [];
  // The resolved record of the other entity: a target row + column we own.
  const targetRow = ['old-value', 'name'];
  setConditionalDeps({
    isLookupAtt: (att) => !!(att && att._isLookup),
    getLookupConfig: () => ({ editable: true, path: ['assoc', 'field'] }),
    resolveLookupPath: () => ({
      targetRow,
      targetColIdx: 0,
      targetType: 'string',
      targetEntity: 'Customer'
    }),
    formatValueForViewDisplay: (v) => `[${v == null ? '' : v}]`,
    showToast: (msg, level) => toasts.push({ msg, level })
  });

  const st = makeLookupSetValueState();
  st.relation = { items: [] };
  const row = ['go', null, null];
  st.relation.items.push(row);

  const { form, sourceSelect, lookupValue, lookupInput } = makeLookupForm('no');
  initConditionalRules(form, st, row);

  fireEvent(sourceSelect, { value: 'go' });

  // The other entity's record received the written value.
  assert.equal(targetRow[0], 'WRITTEN', 'cross-entity record updated');
  // The form's lookup display was refreshed.
  assert.equal(lookupValue.innerHTML, '[WRITTEN]', 'lookup display refreshed');
  assert.equal(lookupInput.value, 'WRITTEN', 'lookup hidden input refreshed');
  // An informational toast names the affected entity.
  const info = toasts.find(t => t.level === 'info');
  assert.ok(info, 'an info toast was shown');
  assert.ok(/Customer/.test(info.msg), 'toast names the target entity');
});

test('setvalue lookup: a read-only target warns instead of writing', () => {
  const toasts = [];
  const targetRow = ['old-value'];
  setConditionalDeps({
    isLookupAtt: (att) => !!(att && att._isLookup),
    getLookupConfig: () => ({ editable: false, path: ['assoc', 'field'] }),
    resolveLookupPath: () => ({ targetRow, targetColIdx: 0, targetType: 'string' }),
    formatValueForViewDisplay: (v) => String(v),
    showToast: (msg, level) => toasts.push({ msg, level })
  });

  const st = makeLookupSetValueState();
  st.relation = { items: [] };
  const row = ['go', null, null];
  st.relation.items.push(row);

  const { form, sourceSelect } = makeLookupForm('no');
  initConditionalRules(form, st, row);

  fireEvent(sourceSelect, { value: 'go' });

  assert.equal(targetRow[0], 'old-value', 'read-only record left unchanged');
  assert.ok(toasts.length >= 1, 'a toast was shown');
  assert.ok(toasts.every(t => t.level === 'warning'), 'only warning toasts were shown');
});

test('setvalue lookup: an unresolved target warns instead of writing', () => {
  const toasts = [];
  setConditionalDeps({
    isLookupAtt: (att) => !!(att && att._isLookup),
    getLookupConfig: () => ({ editable: true, path: ['assoc', 'field'] }),
    resolveLookupPath: () => null,
    formatValueForViewDisplay: (v) => String(v),
    showToast: (msg, level) => toasts.push({ msg, level })
  });

  const st = makeLookupSetValueState();
  st.relation = { items: [] };
  const row = ['go', null, null];
  st.relation.items.push(row);

  const { form, sourceSelect } = makeLookupForm('no');
  initConditionalRules(form, st, row);

  fireEvent(sourceSelect, { value: 'go' });

  assert.ok(toasts.length >= 1, 'a toast was shown for the unresolved target');
  assert.ok(toasts.every(t => t.level === 'warning'), 'only warning toasts were shown');
});

test('setvalue lookup: missing lookup deps surface an unavailable warning', () => {
  const toasts = [];
  // The target att is recognized as a lookup (so the engine routes to the
  // lookup write-back path), but the resolver deps are unavailable, so
  // applyLookupWriteBack cannot proceed and warns instead.
  setConditionalDeps({
    isLookupAtt: (att) => !!(att && att._isLookup),
    getLookupConfig: undefined,
    resolveLookupPath: undefined,
    showToast: (msg, level) => toasts.push({ msg, level })
  });

  const st = makeLookupSetValueState();
  st.relation = { items: [] };
  const row = ['go', null, null];
  st.relation.items.push(row);

  const { form, sourceSelect } = makeLookupForm('no');
  initConditionalRules(form, st, row);

  fireEvent(sourceSelect, { value: 'go' });

  assert.ok(toasts.length >= 1, 'a toast was shown');
  assert.ok(toasts.every(t => t.level === 'warning'), 'unavailable lookup target warns');
});
