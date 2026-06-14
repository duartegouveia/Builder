/**
 * Unit tests for the actionpot engine foundation (slice 1) in
 * client/src/data/actionpot.js — see docs/actionpot-engine-master-plan.md.
 *
 * Scope mirrors the slice's "done looks like": creating actionpot definitions
 * (params, required/minimal params, default mode, execution history),
 * registering strategies (metadata + js/pseudocode pairing + (id+version)
 * uniqueness), and creating instances (skeleton slots + negative-id allocation
 * via the global registry). No execution, no UI.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  EXECUTION_MODES,
  STRATEGY_KINDS,
  INSTANCE_STATES,
  createActionpotDefinition,
  getRequiredParamNames,
  addStrategy,
  getStrategy,
  recordExecutionDuration,
  createInstanceSkeleton,
  createActionpotRegistry,
  registerActionpot,
  getActionpot,
  createInstance,
  getInstance,
  instancesForActionpot
} from '../client/src/data/actionpot.js';

test('createActionpotDefinition: defaults, params and required-param extraction', () => {
  const def = createActionpotDefinition({
    name: 'Fibonacci',
    description: 'nth Fibonacci number',
    params: [
      { name: 'n', required: true, description: 'index' },
      'precision'
    ]
  });
  assert.equal(def.id, null);
  assert.equal(def.name, 'Fibonacci');
  assert.equal(def.defaultMode, EXECUTION_MODES.LAZY);
  assert.deepEqual(def.strategies, []);
  assert.deepEqual(def.executionHistory, []);
  assert.equal(def.params.length, 2);
  assert.deepEqual(def.params[1], { name: 'precision', description: '', required: false });
  assert.deepEqual(getRequiredParamNames(def), ['n']);
});

test('createActionpotDefinition: validates name, defaultMode and duplicate params', () => {
  assert.throws(() => createActionpotDefinition({}), /name is required/);
  assert.throws(
    () => createActionpotDefinition({ name: 'X', defaultMode: 'turbo' }),
    /unknown defaultMode/
  );
  assert.throws(
    () => createActionpotDefinition({ name: 'X', params: ['a', 'a'] }),
    /duplicate param name/
  );
  const eager = createActionpotDefinition({ name: 'X', defaultMode: EXECUTION_MODES.EAGER });
  assert.equal(eager.defaultMode, 'eager');
});

test('addStrategy: stores js + pseudocode strategies with metadata', () => {
  const def = createActionpotDefinition({ name: 'Sort' });
  const fn = (arr) => arr;
  const js = addStrategy(def, {
    id: 'quick', version: '1', paradigm: 'imperative', language: 'js',
    kind: STRATEGY_KINDS.JS, implementation: fn, selectionHint: { maxLen: 1000 }
  });
  assert.equal(js.kind, 'js');
  assert.equal(js.implementation, fn);
  assert.deepEqual(js.selectionHint, { maxLen: 1000 });

  const pseudo = addStrategy(def, {
    id: 'merge', version: '1', kind: STRATEGY_KINDS.PSEUDOCODE,
    implementation: 'split; sort halves; merge'
  });
  assert.equal(pseudo.kind, 'pseudocode');
  assert.equal(pseudo.paradigm, '');
  assert.equal(pseudo.selectionHint, null);
  assert.equal(def.strategies.length, 2);
  assert.equal(getStrategy(def, 'quick', '1'), js);
});

test('addStrategy: enforces kind/implementation pairing', () => {
  const def = createActionpotDefinition({ name: 'X' });
  assert.throws(
    () => addStrategy(def, { id: 'a', version: '1', kind: STRATEGY_KINDS.JS, implementation: 'text' }),
    /requires a function/
  );
  assert.throws(
    () => addStrategy(def, { id: 'a', version: '1', kind: STRATEGY_KINDS.PSEUDOCODE, implementation: '' }),
    /non-empty string/
  );
  assert.throws(
    () => addStrategy(def, { id: 'a', version: '1', kind: 'wasm', implementation: 'x' }),
    /unknown strategy kind/
  );
  assert.throws(
    () => addStrategy(def, { version: '1', kind: STRATEGY_KINDS.PSEUDOCODE, implementation: 'x' }),
    /strategy id is required/
  );
});

test('addStrategy: (id + version) must be unique per actionpot', () => {
  const def = createActionpotDefinition({ name: 'X' });
  addStrategy(def, { id: 'a', version: '1', kind: STRATEGY_KINDS.PSEUDOCODE, implementation: 'v1' });
  // same id, different version is allowed
  addStrategy(def, { id: 'a', version: '2', kind: STRATEGY_KINDS.PSEUDOCODE, implementation: 'v2' });
  assert.equal(def.strategies.length, 2);
  assert.throws(
    () => addStrategy(def, { id: 'a', version: '1', kind: STRATEGY_KINDS.PSEUDOCODE, implementation: 'dup' }),
    /duplicate strategy/
  );
});

test('recordExecutionDuration: appends valid durations, rejects bad ones', () => {
  const def = createActionpotDefinition({ name: 'X' });
  recordExecutionDuration(def, 12);
  recordExecutionDuration(def, 0);
  assert.deepEqual(def.executionHistory, [12, 0]);
  assert.throws(() => recordExecutionDuration(def, -1), /non-negative/);
  assert.throws(() => recordExecutionDuration(def, NaN), /non-negative finite/);
});

test('createInstanceSkeleton: empty slots + initial state, requires registered def', () => {
  const def = createActionpotDefinition({ name: 'X' });
  assert.throws(() => createInstanceSkeleton(def), /must be registered/);
  def.id = -5;
  const inst = createInstanceSkeleton(def);
  assert.equal(inst.id, null);
  assert.equal(inst.actionpot_id, -5);
  assert.equal(inst.state, INSTANCE_STATES.CREATED);
  assert.deepEqual(inst.params, {});
  assert.deepEqual(inst.datasets, []);
  assert.deepEqual(inst.effects, []);
  assert.deepEqual(inst.results, []);
  assert.deepEqual(inst.subscribers, []);
  assert.equal(typeof inst.createdAt, 'string');
});

test('registry: actionpots and instances get distinct negative ids', () => {
  const reg = createActionpotRegistry();
  const a = registerActionpot(reg, { name: 'A' });
  const b = registerActionpot(reg, createActionpotDefinition({ name: 'B' }));
  assert.equal(a.id, -1);
  assert.equal(b.id, -2);
  assert.equal(getActionpot(reg, -1), a);

  const i1 = createInstance(reg, a.id);
  const i2 = createInstance(reg, a.id);
  const i3 = createInstance(reg, b.id);
  // instance allocator is independent from the actionpot allocator
  assert.equal(i1.id, -1);
  assert.equal(i2.id, -2);
  assert.equal(i3.id, -3);
  assert.equal(getInstance(reg, i1.id), i1);
  assert.deepEqual(instancesForActionpot(reg, a.id).map(i => i.id), [-1, -2]);
  assert.deepEqual(instancesForActionpot(reg, b.id).map(i => i.id), [-3]);
});

test('registry: rejects double registration and unknown actionpot on instance creation', () => {
  const reg = createActionpotRegistry();
  const a = registerActionpot(reg, { name: 'A' });
  assert.throws(() => registerActionpot(reg, a), /already has an id/);
  assert.throws(() => createInstance(reg, -999), /no registered actionpot/);
});
