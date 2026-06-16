/**
 * Unit tests for the non-eager execution modes (slice 7) in
 * client/src/data/actionpot.js — see docs/actionpot-engine-master-plan.md and
 * .local/tasks/task-763.md.
 *
 * Scope mirrors the slice's "done looks like":
 *   - lazy: runs only when its result is demanded (`demandResult`), then behaves
 *     like eager; a demand raised before the instance is ready still triggers a
 *     run once params are satisfied;
 *   - at_will: sits in a priority-ordered pending pool and runs when the
 *     injectable "slack"/convenience signal is given to `serviceScheduler`;
 *   - scheduled: starts deferred and is promoted (lazy → eager) once its wait
 *     exceeds the predicted execution time (mean + 2×stddev of the actionpot's
 *     `executionHistory`), and has priority over lazy/at_will;
 *   - an injectable/simulable clock + tick (`serviceScheduler`) drive the modes.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  INSTANCE_STATES,
  EXECUTION_MODES,
  STRATEGY_KINDS,
  createActionpotRegistry,
  setClock,
  registerActionpot,
  createInstance,
  addStrategy,
  setInstanceParam,
  recordExecutionDuration,
  runInstance,
  getResults,
  demandResult,
  serviceScheduler,
  predictedExecutionTime,
  setInstancePriority,
  getPendingInstances
} from '../client/src/data/actionpot.js';

// A strategy that synchronously emits a fixed (or param-derived) value.
function emitStrategy(id, value) {
  return {
    id, version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => {
      ctx.emit(typeof value === 'function' ? value(params) : value);
    }
  };
}

// ─── lazy ──────────────────────────────────────────────────────────────────

test('lazy: stays ready until the result is demanded, then runs eagerly', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, {
    name: 'LazySquare', defaultMode: EXECUTION_MODES.LAZY,
    params: [{ name: 'n', required: true }]
  });
  addStrategy(def, emitStrategy('sq', p => p.n * p.n));
  const inst = createInstance(reg, def.id);
  setInstanceParam(reg, inst.id, 'n', 7);

  // Resting in `ready` — no auto-run for lazy.
  assert.equal(inst.state, INSTANCE_STATES.READY);
  assert.equal(inst.runPromise, null);

  const p = demandResult(reg, inst.id);
  assert.ok(p && typeof p.then === 'function', 'demandResult returns the run promise');
  assert.equal(inst.demanded, true);
  assert.equal(inst.state, INSTANCE_STATES.RUNNING); // synchronous guard transition
  await p;
  assert.equal(inst.state, INSTANCE_STATES.DONE);
  assert.deepEqual(getResults(inst).map(r => r.value), [49]);
});

test('lazy: a demand raised before ready triggers the run once params are satisfied', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, {
    name: 'LazyNeedy', defaultMode: EXECUTION_MODES.LAZY,
    params: [{ name: 'a', required: true }]
  });
  addStrategy(def, emitStrategy('s', () => 'ok'));
  const inst = createInstance(reg, def.id);
  assert.equal(inst.state, INSTANCE_STATES.CREATED);

  // Demand while still collecting params → recorded, nothing to run yet.
  const eager = demandResult(reg, inst.id);
  assert.equal(eager, null);
  assert.equal(inst.demanded, true);
  assert.notEqual(inst.state, INSTANCE_STATES.RUNNING);

  // Satisfying the required param now auto-runs because demand was recorded.
  setInstanceParam(reg, inst.id, 'a', 1);
  assert.ok(inst.runPromise, 'becomes a live run once ready + demanded');
  await inst.runPromise;
  assert.equal(inst.state, INSTANCE_STATES.DONE);
  assert.deepEqual(getResults(inst).map(r => r.value), ['ok']);
});

test('lazy: never joins the pending pool', () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Lz', defaultMode: EXECUTION_MODES.LAZY });
  addStrategy(def, emitStrategy('s', 1));
  createInstance(reg, def.id);
  assert.deepEqual(getPendingInstances(reg), []);
});

// ─── at_will ─────────────────────────────────────────────────────────────────

test('at_will: enqueues into the pooled waiting state and runs only on slack', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'AW', defaultMode: EXECUTION_MODES.AT_WILL });
  addStrategy(def, emitStrategy('s', 'done'));
  const inst = createInstance(reg, def.id);

  // No required params → ready → pooled, in the pending pool.
  assert.equal(inst.state, INSTANCE_STATES.POOLED);
  assert.deepEqual(getPendingInstances(reg).map(i => i.id), [inst.id]);

  // Tick without slack: nothing runs.
  let started = serviceScheduler(reg, { slack: false });
  assert.deepEqual(started, []);
  assert.equal(inst.state, INSTANCE_STATES.POOLED);

  // Tick with slack: it runs and leaves the pool.
  started = serviceScheduler(reg, { slack: true });
  assert.deepEqual(started.map(i => i.id), [inst.id]);
  await inst.runPromise;
  assert.equal(inst.state, INSTANCE_STATES.DONE);
  assert.deepEqual(getPendingInstances(reg), []);
});

test('at_will: slack signal may be a function', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'AWfn', defaultMode: EXECUTION_MODES.AT_WILL });
  addStrategy(def, emitStrategy('s', 1));
  const inst = createInstance(reg, def.id);

  let hasSlack = false;
  let started = serviceScheduler(reg, { slack: () => hasSlack });
  assert.deepEqual(started, []);
  hasSlack = true;
  started = serviceScheduler(reg, { slack: () => hasSlack });
  assert.deepEqual(started.map(i => i.id), [inst.id]);
  await inst.runPromise;
});

test('at_will: runs in priority order, capped by max', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'AWp', defaultMode: EXECUTION_MODES.AT_WILL });
  addStrategy(def, emitStrategy('s', 1));
  const low = createInstance(reg, def.id);
  const high = createInstance(reg, def.id);
  const mid = createInstance(reg, def.id);
  setInstancePriority(reg, low.id, 1);
  setInstancePriority(reg, high.id, 10);
  setInstancePriority(reg, mid.id, 5);

  // Only one slot of slack → the highest-priority instance runs first.
  let started = serviceScheduler(reg, { slack: true, max: 1 });
  assert.deepEqual(started.map(i => i.id), [high.id]);
  await high.runPromise;

  // Next tick drains the rest in priority order.
  started = serviceScheduler(reg, { slack: true });
  assert.deepEqual(started.map(i => i.id), [mid.id, low.id]);
  await Promise.all([mid.runPromise, low.runPromise]);
});

test('at_will: demand raises effective priority within the pool', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'AWd', defaultMode: EXECUTION_MODES.AT_WILL });
  addStrategy(def, emitStrategy('s', 1));
  const a = createInstance(reg, def.id);
  const b = createInstance(reg, def.id);
  // Equal priorities; demanding `b` makes it sort ahead of `a`.
  const demanded = demandResult(reg, b.id);
  assert.equal(demanded, null, 'pooled demand does not start a run immediately');
  assert.equal(b.state, INSTANCE_STATES.POOLED);

  const started = serviceScheduler(reg, { slack: true, max: 1 });
  assert.deepEqual(started.map(i => i.id), [b.id]);
  await b.runPromise;
});

// ─── scheduled ───────────────────────────────────────────────────────────────

test('scheduled: deferred until wait exceeds mean + 2×stddev, then promoted to eager', async () => {
  let now = 0;
  const reg = createActionpotRegistry({ clock: () => now });
  const def = registerActionpot(reg, { name: 'Sch', defaultMode: EXECUTION_MODES.SCHEDULED });
  addStrategy(def, emitStrategy('s', 'ran'));
  // History [10,10,10] → mean 10, stddev 0 → threshold 10.
  recordExecutionDuration(def, 10);
  recordExecutionDuration(def, 10);
  recordExecutionDuration(def, 10);

  const inst = createInstance(reg, def.id);
  assert.equal(inst.state, INSTANCE_STATES.DEFERRED);
  assert.equal(inst.enqueuedAt, 0);

  // Before the threshold: no promotion even though there is no explicit slack.
  now = 9;
  let started = serviceScheduler(reg);
  assert.deepEqual(started, []);
  assert.equal(inst.state, INSTANCE_STATES.DEFERRED);

  // Once the wait reaches the predicted duration it is promoted and run.
  now = 10;
  started = serviceScheduler(reg);
  assert.deepEqual(started.map(i => i.id), [inst.id]);
  await inst.runPromise;
  assert.equal(inst.state, INSTANCE_STATES.DONE);
  assert.deepEqual(getResults(inst).map(r => r.value), ['ran']);
});

test('scheduled: with no history it is never time-promoted, but still drains under slack', async () => {
  let now = 0;
  const reg = createActionpotRegistry({ clock: () => now });
  const def = registerActionpot(reg, { name: 'SchNoHist', defaultMode: EXECUTION_MODES.SCHEDULED });
  addStrategy(def, emitStrategy('s', 1));
  const inst = createInstance(reg, def.id);

  now = 9999;
  let started = serviceScheduler(reg); // no slack, no prediction → nothing
  assert.deepEqual(started, []);
  assert.equal(inst.state, INSTANCE_STATES.DEFERRED);

  started = serviceScheduler(reg, { slack: true });
  assert.deepEqual(started.map(i => i.id), [inst.id]);
  await inst.runPromise;
});

test('scheduled: has priority over at_will when draining under slack', async () => {
  const reg = createActionpotRegistry();
  const awDef = registerActionpot(reg, { name: 'AWx', defaultMode: EXECUTION_MODES.AT_WILL });
  const schDef = registerActionpot(reg, { name: 'Schx', defaultMode: EXECUTION_MODES.SCHEDULED });
  addStrategy(awDef, emitStrategy('s', 1));
  addStrategy(schDef, emitStrategy('s', 2));
  const aw = createInstance(reg, awDef.id);   // pooled
  const sch = createInstance(reg, schDef.id); // deferred
  // Give at_will a high priority to prove scheduled still wins the slot.
  setInstancePriority(reg, aw.id, 100);

  const started = serviceScheduler(reg, { slack: true, max: 1 });
  assert.deepEqual(started.map(i => i.id), [sch.id]);
  await sch.runPromise;
});

// ─── predictedExecutionTime ──────────────────────────────────────────────────

test('predictedExecutionTime: mean + 2×population-stddev, null for no history', () => {
  assert.equal(predictedExecutionTime({ executionHistory: [] }), null);
  assert.equal(predictedExecutionTime({}), null);
  // [10,10,10] → mean 10, stddev 0.
  assert.equal(predictedExecutionTime({ executionHistory: [10, 10, 10] }), 10);
  // [2,4] → mean 3, variance 1, stddev 1 → 3 + 2 = 5.
  assert.equal(predictedExecutionTime({ executionHistory: [2, 4] }), 5);
});

// ─── helpers / guards ────────────────────────────────────────────────────────

test('setInstancePriority: validates input and rejects terminal/running instances', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'P', defaultMode: EXECUTION_MODES.LAZY });
  addStrategy(def, emitStrategy('s', 1));
  const inst = createInstance(reg, def.id);
  assert.throws(() => setInstancePriority(reg, inst.id, NaN), /finite number/);
  setInstancePriority(reg, inst.id, 3);
  assert.equal(inst.priority, 3);

  await runInstance(reg, inst.id);
  assert.equal(inst.state, INSTANCE_STATES.DONE);
  assert.throws(() => setInstancePriority(reg, inst.id, 1), /cannot change priority/);
});

test('setClock: swaps the registry time source used for enqueue timing', () => {
  const reg = createActionpotRegistry();
  let now = 42;
  setClock(reg, () => now);
  const def = registerActionpot(reg, { name: 'C', defaultMode: EXECUTION_MODES.AT_WILL });
  addStrategy(def, emitStrategy('s', 1));
  const inst = createInstance(reg, def.id);
  assert.equal(inst.enqueuedAt, 42);
});

test('serviceScheduler: prunes stale (cancelled) entries from the pool', () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Stale', defaultMode: EXECUTION_MODES.AT_WILL });
  addStrategy(def, emitStrategy('s', 1));
  const inst = createInstance(reg, def.id);
  assert.equal(getPendingInstances(reg).length, 1);

  // Force the pooled instance into a terminal state behind the pool's back.
  inst.state = INSTANCE_STATES.CANCELLED;
  const started = serviceScheduler(reg, { slack: true });
  assert.deepEqual(started, []);
  assert.deepEqual(getPendingInstances(reg), []);
});
