/**
 * End-to-end integration tests for the actionpot engine
 * (client/src/data/actionpot.js) — see docs/actionpot-engine-master-plan.md and
 * .local/tasks/actionpot-08-tests-docs.md (this slice).
 *
 * Where the per-slice suites exercise each capability in isolation, these tests
 * drive the whole pipeline through one registry so the slices are shown to
 * compose:
 *
 *   1. define an actionpot with several versioned strategies;
 *   2. create an instance and feed it params INCREMENTALLY (watching the state
 *      machine climb created → collecting_params → ready);
 *   3. bind temporal datasets (read via the DataPot op-log with `atime` time
 *      travel);
 *   4. execute — both the single eager run and a multi-strategy parallel race;
 *   5. receive results by SUBSCRIPTION, including a LATE subscriber that arrives
 *      after the instance is `done` and still replays the backlog, and an
 *      error-margin subscriber that only wants the precise result;
 *   6. ACCEPT the simulated effects (they become `set` ops on the DataPot
 *      op-log) and then UNDO one (a new `set` at the same btime).
 *
 * A second block drives the lazy / at_will / scheduled modes together in one
 * combined scenario on a single registry with an injectable clock.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  INSTANCE_STATES,
  EXECUTION_MODES,
  STRATEGY_KINDS,
  createActionpotRegistry,
  bindDatapotRegistry,
  setClock,
  registerActionpot,
  createInstance,
  addStrategy,
  setInstanceParam,
  setInstanceParams,
  recordExecutionDuration,
  addDataset,
  runInstance,
  subscribe,
  getResults,
  getEffects,
  getPendingEffects,
  acceptEffects,
  undoEffect,
  demandResult,
  serviceScheduler,
  setInstancePriority,
  getPendingInstances,
  predictedExecutionTime
} from '../client/src/data/actionpot.js';

import {
  createDatapotRegistry,
  getOrCreateRelationLog,
  getLatestValue,
  getLatestSetOp,
  opsForDatapot,
  setOp,
  makeDatapotRef
} from '../client/src/data/datapot.js';

const TEMPORAL = { datapot_temporal: true };

// Writes a `set` op with an explicit atime so the slice-5 time-travel
// (`as_of_atime`) reconstruction is deterministic — the op-log assigns atime at
// insert time, so we patch it afterwards (same trick as the datasets suite).
function setAt(dpReg, relation, record, attribute, value, atime, btime) {
  const log = getOrCreateRelationLog(dpReg, relation);
  const op = setOp(log, {
    datapot_ref: makeDatapotRef(relation, record, attribute),
    attributeFlags: TEMPORAL,
    btime: btime || { since: null, until: null },
    value
  });
  op.atime = atime;
  return op;
}

// ─── Full pipeline: define → params → datasets → run → subscribe → accept/undo ─

test('end-to-end: incremental params, temporal dataset, eager run, subscriptions, accept + undo', async () => {
  const apReg = createActionpotRegistry();
  const dpReg = createDatapotRegistry();
  bindDatapotRegistry(apReg, dpReg);

  // The employee's salary was 1000 as of 2026-06-15 and bumped to 1200 the next
  // day. A dataset pinned to 2026-06-15 must NOT see the later bump.
  setAt(dpReg, 'salaries', 1, 'salary', 1000, '2026-06-15T00:00:00.000Z',
    { since: '2026-01-01T00:00:00.000Z', until: null });
  setAt(dpReg, 'salaries', 1, 'salary', 1200, '2026-06-16T00:00:00.000Z',
    { since: '2026-06-01T00:00:00.000Z', until: null });

  // 1. Define an actionpot (lazy default) with two versioned strategies. The
  //    raise strategy reads the temporal dataset, emits a rough then a precise
  //    result, and declares one simulated effect.
  const def = registerActionpot(apReg, {
    name: 'RecalcSalary',
    defaultMode: EXECUTION_MODES.LAZY,
    params: [
      { name: 'employee', required: true },
      { name: 'rate', required: true }
    ]
  });
  addStrategy(def, {
    id: 'raise', version: '1', kind: STRATEGY_KINDS.JS, selectionHint: 10,
    implementation: (params, ctx) => {
      const current = ctx.readDataset('asOf', params.employee, 'salary');
      const raised = current * (1 + params.rate);
      // Rough estimate first (rounded to the nearest 100, coarse error), then
      // the precise figure (error 0) — "increasing precision".
      ctx.emit(Math.round(raised / 100) * 100, { error: 50 });
      ctx.emit(raised, { error: 0 });
      ctx.effect({
        relation: 'salaries', record: params.employee, attribute: 'salary',
        value: raised,
        btime: { since: '2026-07-01T00:00:00.000Z', until: null }
      });
    }
  });

  // 2. Create the instance and feed params one at a time, watching the machine.
  const inst = createInstance(apReg, def.id);
  assert.equal(inst.state, INSTANCE_STATES.CREATED);
  setInstanceParam(apReg, inst.id, 'employee', 1);
  assert.equal(inst.state, INSTANCE_STATES.COLLECTING_PARAMS); // still missing rate
  setInstanceParam(apReg, inst.id, 'rate', 0.15);
  assert.equal(inst.state, INSTANCE_STATES.READY); // lazy → rests, no auto-run
  assert.equal(inst.runPromise, null);

  // 3. Bind a dataset pinned to 2026-06-15 (yesterday's view → salary 1000).
  addDataset(apReg, inst.id, {
    name: 'asOf', entity: 'salaries', atime: '2026-06-15T12:00:00.000Z'
  });

  // 4. Subscribe BEFORE the run: one collector (all results) and one that only
  //    wants the precise (errorMargin 0) result and then closes.
  const all = [];
  subscribe(apReg, inst.id, (r) => all.push(r.value));
  const precise = [];
  const preciseHandle = subscribe(apReg, inst.id, { errorMargin: 0 }, (r) => precise.push(r.value));

  // 5. Run it (the eager executor). 1000 * 1.15 = 1150; rough = 1200, precise = 1150.
  await runInstance(apReg, inst.id);
  assert.equal(inst.state, INSTANCE_STATES.DONE);
  assert.deepEqual(getResults(inst).map(r => r.value), [1200, 1150]);
  assert.deepEqual(all, [1200, 1150]);
  assert.deepEqual(precise, [1150]);          // only the error-0 result
  assert.equal(preciseHandle.closed, true);   // closed after its single match

  // 5b. A LATE subscriber (after `done`) still replays the produced backlog.
  const late = [];
  subscribe(apReg, inst.id, (r) => late.push(r.value));
  assert.deepEqual(late, [1200, 1150]);
  const latePrecise = [];
  subscribe(apReg, inst.id, { errorMargin: 0 }, (r) => latePrecise.push(r.value));
  assert.deepEqual(latePrecise, [1150]);      // replay honours the criterion too

  // The effect was simulated: the live op-log is untouched (still salary 1200).
  const log = getOrCreateRelationLog(dpReg, 'salaries');
  assert.equal(getLatestValue(log, 1, 'salary'), 1200);
  const pending = getPendingEffects(inst);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].value, 1150);
  assert.equal(pending[0].hadPreviousValue, true);
  const prevLive = getLatestValue(log, 1, 'salary');
  assert.equal(pending[0].previousValue, prevLive); // captured at declaration

  // 6. Accept → the effect materialises as a `set` op with its execution btime.
  const applied = acceptEffects(apReg, inst.id);
  assert.equal(applied.length, 1);
  assert.equal(getLatestValue(log, 1, 'salary'), 1150);
  const setOpApplied = getLatestSetOp(log, 1, 'salary');
  assert.deepEqual(setOpApplied.btime, { since: '2026-07-01T00:00:00.000Z', until: null });
  assert.equal(getEffects(inst)[0].applied, true);
  assert.equal(getPendingEffects(inst).length, 0);

  // 6b. Undo → a NEW `set` restores the previous value at the SAME btime.
  const effect = getEffects(inst)[0];
  const undoOp = undoEffect(apReg, inst.id, effect.id);
  assert.equal(getLatestValue(log, 1, 'salary'), prevLive); // back to 1200
  assert.deepEqual(undoOp.btime, effect.btime);             // same btime, not a rollback
  assert.equal(opsForDatapot(log, 1, 'salary').length, 4);  // 2 seeds + accept + undo
  assert.equal(getEffects(inst)[0].undone, true);
});

test('end-to-end: a multi-strategy race feeds one subscriber set and still accepts effects', async () => {
  const apReg = createActionpotRegistry();
  const dpReg = createDatapotRegistry();
  bindDatapotRegistry(apReg, dpReg);

  const def = registerActionpot(apReg, { name: 'Estimate', params: [{ name: 'x', required: true }] });
  // A fast approximation and a slower precise computation race in parallel; all
  // results reach every subscriber and the fast one declares the effect.
  addStrategy(def, {
    id: 'approx', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => {
      ctx.emit(params.x * 2, { error: 5 });
      ctx.effect({ relation: 'calc', record: params.x, attribute: 'result', value: params.x * 2 });
    }
  });
  addStrategy(def, {
    id: 'refine', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: async (params, ctx) => {
      await new Promise(r => setTimeout(r, 2));
      ctx.emit(params.x * 2 + 0.5, { error: 0 });
    }
  });

  const inst = createInstance(apReg, def.id);
  setInstanceParam(apReg, inst.id, 'x', 4);

  const seen = [];
  subscribe(apReg, inst.id, (r) => seen.push(r.value));

  await runInstance(apReg, inst.id, { strategies: [{ id: 'approx', version: '1' }, { id: 'refine', version: '1' }] });
  assert.equal(inst.state, INSTANCE_STATES.DONE);
  // Synchronous emit from `approx` first, then `refine` after its delay.
  assert.deepEqual(seen, [8, 8.5]);
  assert.ok(inst.raceWinner, 'a winner is recorded');
  assert.equal(inst.raceWinner.id, 'approx'); // resolved first (synchronous)

  // The single effect declared by the winner accepts onto the op-log.
  acceptEffects(apReg, inst.id);
  const log = getOrCreateRelationLog(dpReg, 'calc');
  assert.equal(getLatestValue(log, 4, 'result'), 8);
});

// ─── Combined execution-modes scenario: lazy + at_will + scheduled together ──

test('combined modes: lazy, at_will and scheduled instances coexist on one registry', async () => {
  let now = 0;
  const reg = createActionpotRegistry({ clock: () => now });

  const lazyDef = registerActionpot(reg, {
    name: 'Lz', defaultMode: EXECUTION_MODES.LAZY, params: [{ name: 'n', required: true }]
  });
  const willDef = registerActionpot(reg, { name: 'Aw', defaultMode: EXECUTION_MODES.AT_WILL });
  const schedDef = registerActionpot(reg, { name: 'Sc', defaultMode: EXECUTION_MODES.SCHEDULED });

  const emit = (id, value) => ({
    id, version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => ctx.emit(typeof value === 'function' ? value(params) : value)
  });
  addStrategy(lazyDef, emit('s', p => p.n + 1));
  addStrategy(willDef, emit('s', 'will'));
  addStrategy(schedDef, emit('s', 'sched'));

  // History [10,10,10] → mean 10, stddev 0 → predicted 10.
  recordExecutionDuration(schedDef, 10);
  recordExecutionDuration(schedDef, 10);
  recordExecutionDuration(schedDef, 10);
  assert.equal(predictedExecutionTime(schedDef), 10);

  // Create all three; observe their resting states.
  const lazy = createInstance(reg, lazyDef.id);   // created (needs n)
  const will = createInstance(reg, willDef.id);   // pooled (at_will)
  const sched = createInstance(reg, schedDef.id); // deferred (scheduled)
  assert.equal(lazy.state, INSTANCE_STATES.CREATED);
  assert.equal(will.state, INSTANCE_STATES.POOLED);
  assert.equal(sched.state, INSTANCE_STATES.DEFERRED);
  // Only the at_will instance sits in the pending pool (scheduled is tracked
  // separately by the scheduler; lazy never pools).
  assert.ok(getPendingInstances(reg).some(i => i.id === will.id));
  assert.ok(!getPendingInstances(reg).some(i => i.id === lazy.id));

  // A tick with no slack and before the scheduled threshold does nothing.
  now = 5;
  assert.deepEqual(serviceScheduler(reg), []);
  assert.equal(will.state, INSTANCE_STATES.POOLED);
  assert.equal(sched.state, INSTANCE_STATES.DEFERRED);

  // lazy: only runs when its result is demanded (after params land).
  setInstanceParam(reg, lazy.id, 'n', 41);
  assert.equal(lazy.state, INSTANCE_STATES.READY);
  const lazyRun = demandResult(reg, lazy.id);
  assert.equal(lazy.state, INSTANCE_STATES.RUNNING);
  await lazyRun;
  assert.deepEqual(getResults(lazy).map(r => r.value), [42]);

  // scheduled: time-promoted once the wait reaches the predicted duration, even
  // without slack. We promote it first (no slack) so the at_will instance — which
  // only drains under slack — is untouched and stays pooled.
  now = 10;
  const promoted = serviceScheduler(reg);
  assert.deepEqual(promoted.map(i => i.id), [sched.id]);
  assert.equal(will.state, INSTANCE_STATES.POOLED); // still waiting for slack
  await sched.runPromise;
  assert.deepEqual(getResults(sched).map(r => r.value), ['sched']);

  // at_will: drains under slack (scheduled is already done, so it's the only one).
  const drainedWill = serviceScheduler(reg, { slack: true });
  assert.ok(drainedWill.some(i => i.id === will.id));
  await will.runPromise;
  assert.deepEqual(getResults(will).map(r => r.value), ['will']);

  // Everything finished; the pool is drained.
  assert.equal(lazy.state, INSTANCE_STATES.DONE);
  assert.equal(will.state, INSTANCE_STATES.DONE);
  assert.equal(sched.state, INSTANCE_STATES.DONE);
  assert.deepEqual(getPendingInstances(reg), []);
});

test('combined modes: scheduled outranks at_will for a single slack slot', async () => {
  const reg = createActionpotRegistry();
  setClock(reg, () => 0);
  const awDef = registerActionpot(reg, { name: 'AwP', defaultMode: EXECUTION_MODES.AT_WILL });
  const schDef = registerActionpot(reg, { name: 'ScP', defaultMode: EXECUTION_MODES.SCHEDULED });
  addStrategy(awDef, { id: 's', version: '1', kind: STRATEGY_KINDS.JS, implementation: (p, c) => c.emit('aw') });
  addStrategy(schDef, { id: 's', version: '1', kind: STRATEGY_KINDS.JS, implementation: (p, c) => c.emit('sc') });

  const aw = createInstance(reg, awDef.id);
  const sch = createInstance(reg, schDef.id);
  // Even with a high at_will priority, the deferred (scheduled) instance wins
  // the single available slot.
  setInstancePriority(reg, aw.id, 100);

  const started = serviceScheduler(reg, { slack: true, max: 1 });
  assert.deepEqual(started.map(i => i.id), [sch.id]);
  await sch.runPromise;
  assert.equal(aw.state, INSTANCE_STATES.POOLED); // still waiting
});
