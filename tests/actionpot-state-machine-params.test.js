/**
 * Unit tests for the actionpot instance state machine + incremental parameter
 * passing (slice 2) in client/src/data/actionpot.js — see
 * docs/actionpot-engine-master-plan.md and
 * .local/tasks/actionpot-02-state-machine-params.md.
 *
 * Scope mirrors the slice's "done looks like":
 *   - explicit state machine with validated transitions (and rejection of
 *     invalid ones);
 *   - passing params one-by-one or in batch, accumulated + validated against the
 *     actionpot's param spec;
 *   - automatic "minimal params satisfied" → `ready`;
 *   - strategy-reselection hook recomputing the preferred strategy when params
 *     change.
 * No strategy execution here (slice 3).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  INSTANCE_STATES,
  STRATEGY_KINDS,
  createActionpotRegistry,
  registerActionpot,
  createInstance,
  addStrategy,
  canTransition,
  transitionInstance,
  cancelInstance,
  setInstanceParam,
  setInstanceParams,
  getInstanceParams,
  getMissingRequiredParams,
  hasMinimumParams,
  computePreferredStrategy,
  selectPreferredStrategy,
  getPreferredStrategy
} from '../client/src/data/actionpot.js';

function setup(defSpec) {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, defSpec);
  const inst = createInstance(reg, def.id);
  return { reg, def, inst };
}

// ─── State machine ─────────────────────────────────────────────────────────

test('canTransition: encodes the allowed edges and terminal states', () => {
  assert.equal(canTransition('created', 'collecting_params'), true);
  assert.equal(canTransition('created', 'ready'), true);
  assert.equal(canTransition('collecting_params', 'ready'), true);
  assert.equal(canTransition('ready', 'running'), true);
  assert.equal(canTransition('ready', 'collecting_params'), true);
  assert.equal(canTransition('running', 'done'), true);
  // illegal / terminal
  assert.equal(canTransition('created', 'running'), false);
  assert.equal(canTransition('collecting_params', 'running'), false);
  assert.equal(canTransition('done', 'running'), false);
  assert.equal(canTransition('cancelled', 'ready'), false);
  assert.equal(canTransition('created', 'created'), false);
});

test('transitionInstance: applies valid transitions, rejects invalid ones', () => {
  const { inst } = setup({ name: 'X', params: [{ name: 'a', required: true }] });
  assert.equal(inst.state, INSTANCE_STATES.CREATED);

  transitionInstance(inst, INSTANCE_STATES.COLLECTING_PARAMS);
  assert.equal(inst.state, 'collecting_params');
  transitionInstance(inst, INSTANCE_STATES.READY);
  assert.equal(inst.state, 'ready');
  transitionInstance(inst, INSTANCE_STATES.RUNNING);
  assert.equal(inst.state, 'running');
  transitionInstance(inst, INSTANCE_STATES.DONE);
  assert.equal(inst.state, 'done');

  // terminal: no further transitions
  assert.throws(() => transitionInstance(inst, INSTANCE_STATES.RUNNING), /invalid transition/);
  assert.throws(() => transitionInstance(inst, 'nope'), /unknown target state/);
});

test('transitionInstance: rejects skipping straight from created to running', () => {
  const { inst } = setup({ name: 'X', params: [{ name: 'a', required: true }] });
  assert.equal(inst.state, INSTANCE_STATES.CREATED);
  assert.throws(
    () => transitionInstance(inst, INSTANCE_STATES.RUNNING),
    /invalid transition "created" → "running"/
  );
});

test('cancelInstance: works from non-terminal states, fails when terminal', () => {
  const a = setup({ name: 'A' }).inst;
  cancelInstance(a);
  assert.equal(a.state, INSTANCE_STATES.CANCELLED);
  assert.throws(() => cancelInstance(a), /invalid transition/);

  const b = setup({ name: 'B', params: ['x'] }).inst;
  transitionInstance(b, INSTANCE_STATES.COLLECTING_PARAMS);
  transitionInstance(b, INSTANCE_STATES.READY);
  transitionInstance(b, INSTANCE_STATES.RUNNING);
  transitionInstance(b, INSTANCE_STATES.DONE);
  assert.throws(() => cancelInstance(b), /invalid transition/);
});

// ─── Parameter passing + minimums ──────────────────────────────────────────

test('setInstanceParam: incremental collection drives created → collecting → ready', () => {
  const { reg, def, inst } = setup({
    name: 'Divide',
    params: [
      { name: 'dividend', required: true },
      { name: 'divisor', required: true },
      'rounding'
    ]
  });
  assert.equal(inst.state, INSTANCE_STATES.CREATED);
  assert.deepEqual(getMissingRequiredParams(def, inst), ['dividend', 'divisor']);

  setInstanceParam(reg, inst.id, 'dividend', 10);
  assert.equal(inst.state, INSTANCE_STATES.COLLECTING_PARAMS);
  assert.equal(hasMinimumParams(def, inst), false);
  assert.deepEqual(getMissingRequiredParams(def, inst), ['divisor']);

  // an optional param alone does not satisfy minimums
  setInstanceParam(reg, inst.id, 'rounding', 'half-up');
  assert.equal(inst.state, INSTANCE_STATES.COLLECTING_PARAMS);

  setInstanceParam(reg, inst.id, 'divisor', 2);
  assert.equal(inst.state, INSTANCE_STATES.READY);
  assert.equal(hasMinimumParams(def, inst), true);
  assert.deepEqual(getInstanceParams(inst), { dividend: 10, rounding: 'half-up', divisor: 2 });
});

test('setInstanceParams: batch passing satisfies minimums in one call', () => {
  const { reg, def, inst } = setup({
    name: 'Divide',
    params: [
      { name: 'dividend', required: true },
      { name: 'divisor', required: true }
    ]
  });
  setInstanceParams(reg, inst.id, { dividend: 8, divisor: 4 });
  assert.equal(inst.state, INSTANCE_STATES.READY);
  assert.equal(hasMinimumParams(def, inst), true);
});

test('no required params: instance is ready as soon as it is created', () => {
  const { reg, def, inst } = setup({ name: 'Noop', params: ['seed'] });
  assert.equal(hasMinimumParams(def, inst), true); // nothing required
  assert.equal(inst.state, INSTANCE_STATES.READY); // auto-ready at creation
  setInstanceParam(reg, inst.id, 'seed', 1); // optional param keeps it ready
  assert.equal(inst.state, INSTANCE_STATES.READY);
});

test('no params at all: instance is ready at creation', () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Bare' });
  const inst = createInstance(reg, def.id);
  assert.equal(hasMinimumParams(def, inst), true);
  assert.equal(inst.state, INSTANCE_STATES.READY);
});

test('clearing a required param drops a ready instance back to collecting', () => {
  const { reg, inst } = setup({
    name: 'X',
    params: [{ name: 'a', required: true }]
  });
  setInstanceParam(reg, inst.id, 'a', 1);
  assert.equal(inst.state, INSTANCE_STATES.READY);
  setInstanceParam(reg, inst.id, 'a', undefined); // clear it
  assert.equal(inst.state, INSTANCE_STATES.COLLECTING_PARAMS);
  assert.deepEqual(getInstanceParams(inst), {});
});

test('null is a provided value but undefined clears', () => {
  const { reg, def, inst } = setup({
    name: 'X',
    params: [{ name: 'a', required: true }]
  });
  setInstanceParam(reg, inst.id, 'a', null);
  assert.equal(hasMinimumParams(def, inst), true);
  assert.equal(inst.state, INSTANCE_STATES.READY);
});

test('param validation: unknown names rejected (single + atomic batch)', () => {
  const { reg, inst } = setup({ name: 'X', params: ['a', 'b'] });
  assert.throws(() => setInstanceParam(reg, inst.id, 'zzz', 1), /unknown parameter "zzz"/);
  assert.throws(() => setInstanceParam(reg, inst.id, '', 1), /non-empty string/);

  // batch is atomic: an unknown name rejects the whole batch, no partial writes
  assert.throws(
    () => setInstanceParams(reg, inst.id, { a: 1, zzz: 2 }),
    /unknown parameter "zzz"/
  );
  assert.deepEqual(getInstanceParams(inst), {});

  assert.throws(() => setInstanceParams(reg, inst.id, [1, 2]), /plain object/);
});

test('params are frozen once the instance is running or terminal', () => {
  const { reg, inst } = setup({ name: 'X', params: [{ name: 'a', required: true }] });
  setInstanceParam(reg, inst.id, 'a', 1);
  transitionInstance(inst, INSTANCE_STATES.RUNNING);
  assert.throws(() => setInstanceParam(reg, inst.id, 'a', 2), /cannot change params while instance is "running"/);
  cancelInstance(inst);
  assert.throws(() => setInstanceParams(reg, inst.id, { a: 3 }), /cannot change params while instance is "cancelled"/);
});

test('resolves instance by object as well as by id', () => {
  const { reg, inst } = setup({ name: 'X', params: [{ name: 'a', required: true }] });
  setInstanceParam(reg, inst, 'a', 1); // pass instance object directly
  assert.equal(inst.state, INSTANCE_STATES.READY);
  assert.throws(() => setInstanceParam(reg, -999, 'a', 1), /no such instance/);
});

// ─── Strategy reselection ──────────────────────────────────────────────────

test('computePreferredStrategy: object hints with requires + priority', () => {
  const reg = createActionpotRegistry();
  const d = registerActionpot(reg, { name: 'Sort', params: ['data', 'nearlySorted'] });
  addStrategy(d, { id: 'merge', version: '1', kind: STRATEGY_KINDS.JS, implementation: () => 0, selectionHint: { priority: 1 } });
  addStrategy(d, {
    id: 'insertion', version: '1', kind: STRATEGY_KINDS.JS, implementation: () => 0,
    selectionHint: { requires: ['nearlySorted'], priority: 5 }
  });

  // without nearlySorted, insertion is ineligible → merge wins
  assert.equal(computePreferredStrategy(d, { data: [3, 1, 2] }).id, 'merge');
  // with nearlySorted, insertion's higher priority wins
  assert.equal(computePreferredStrategy(d, { data: [1, 2, 3], nearlySorted: true }).id, 'insertion');
});

test('computePreferredStrategy: function hints and ineligibility', () => {
  const reg = createActionpotRegistry();
  const d = registerActionpot(reg, { name: 'F', params: ['n'] });
  addStrategy(d, { id: 'small', version: '1', kind: STRATEGY_KINDS.JS, implementation: () => 0,
    selectionHint: (p) => (p.n != null && p.n < 100 ? 10 : false) });
  addStrategy(d, { id: 'big', version: '1', kind: STRATEGY_KINDS.JS, implementation: () => 0,
    selectionHint: (p) => (p.n != null && p.n >= 100 ? 10 : false) });

  assert.equal(computePreferredStrategy(d, { n: 5 }).id, 'small');
  assert.equal(computePreferredStrategy(d, { n: 5000 }).id, 'big');
  // no params: both ineligible → null
  assert.equal(computePreferredStrategy(d, {}), null);
});

test('computePreferredStrategy: neutral hints, ties keep first registered, no strategies', () => {
  const reg = createActionpotRegistry();
  const empty = registerActionpot(reg, { name: 'Empty' });
  assert.equal(computePreferredStrategy(empty, {}), null);

  const d = registerActionpot(reg, { name: 'Tie' });
  const first = addStrategy(d, { id: 'a', version: '1', kind: STRATEGY_KINDS.PSEUDOCODE, implementation: 'x' });
  addStrategy(d, { id: 'b', version: '1', kind: STRATEGY_KINDS.PSEUDOCODE, implementation: 'y' });
  // both neutral (score 0) → first registered wins
  assert.equal(computePreferredStrategy(d, {}), first);
});

test('reselection hook: preferred strategy updates as params change', () => {
  const reg = createActionpotRegistry();
  const d = registerActionpot(reg, { name: 'Sort', params: ['data', 'nearlySorted'] });
  addStrategy(d, { id: 'merge', version: '1', kind: STRATEGY_KINDS.JS, implementation: () => 0, selectionHint: { priority: 1 } });
  addStrategy(d, {
    id: 'insertion', version: '2', kind: STRATEGY_KINDS.JS, implementation: () => 0,
    selectionHint: { requires: ['nearlySorted'], priority: 5 }
  });
  const inst = createInstance(reg, d.id);

  setInstanceParam(reg, inst.id, 'data', [3, 1, 2]);
  assert.deepEqual(inst.preferredStrategy, { id: 'merge', version: '1' });

  // learning a param flips the preferred strategy
  setInstanceParam(reg, inst.id, 'nearlySorted', true);
  assert.deepEqual(inst.preferredStrategy, { id: 'insertion', version: '2' });

  // resolving the reference returns the live strategy object
  assert.equal(getPreferredStrategy(reg, inst.id).id, 'insertion');

  // clearing it flips back
  setInstanceParam(reg, inst.id, 'nearlySorted', undefined);
  assert.deepEqual(inst.preferredStrategy, { id: 'merge', version: '1' });
});

test('selectPreferredStrategy: explicit recompute returns the chosen strategy', () => {
  const reg = createActionpotRegistry();
  const d = registerActionpot(reg, { name: 'X' });
  const inst = createInstance(reg, d.id);
  assert.equal(selectPreferredStrategy(reg, inst.id), null);
  assert.equal(inst.preferredStrategy, null);

  addStrategy(d, { id: 'only', version: '1', kind: STRATEGY_KINDS.PSEUDOCODE, implementation: 'x' });
  const chosen = selectPreferredStrategy(reg, inst.id);
  assert.equal(chosen.id, 'only');
  assert.deepEqual(inst.preferredStrategy, { id: 'only', version: '1' });
});
