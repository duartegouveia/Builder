/**
 * Unit tests for eager execution + results-by-subscription (slice 3) in
 * client/src/data/actionpot.js — see docs/actionpot-engine-master-plan.md and
 * .local/tasks/actionpot-03-eager-exec-subscriptions.md.
 *
 * Scope mirrors the slice's "done looks like":
 *   - eager start: a `ready` instance runs its chosen JS strategy, driving
 *     ready → running → done;
 *   - the strategy gets the params and an `emit` channel to produce zero, one or
 *     many results over time;
 *   - subscriber-notification: many subscribers are notified of each result;
 *   - late subscription: subscribing after the fact (even after `done`) replays
 *     the results already produced;
 *   - criteria: error margin (precision) / number of results, closing the
 *     subscription when satisfied;
 *   - the execution duration is recorded on the actionpot.
 * No effects/undo here (slice 4).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  INSTANCE_STATES,
  EXECUTION_MODES,
  STRATEGY_KINDS,
  createActionpotRegistry,
  registerActionpot,
  createInstance,
  addStrategy,
  setInstanceParams,
  setInstanceParam,
  runInstance,
  subscribe,
  getResults,
  transitionInstance
} from '../client/src/data/actionpot.js';

// ─── Eager executor (explicit runInstance) ─────────────────────────────────

test('runInstance: runs the chosen JS strategy and drives ready → running → done', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Square', params: [{ name: 'n', required: true }] });
  addStrategy(def, {
    id: 'plain', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => { ctx.emit(params.n * params.n); }
  });
  const inst = createInstance(reg, def.id);
  setInstanceParam(reg, inst.id, 'n', 6);
  assert.equal(inst.state, INSTANCE_STATES.READY); // lazy default, not auto-run

  const p = runInstance(reg, inst.id);
  assert.equal(inst.state, INSTANCE_STATES.RUNNING); // synchronous guard transition
  const returned = await p;
  assert.equal(returned, inst);
  assert.equal(inst.state, INSTANCE_STATES.DONE);
  assert.deepEqual(getResults(inst).map(r => r.value), [36]);
});

test('runInstance: rejects when not ready, when no strategy, and for non-js strategies', async () => {
  const reg = createActionpotRegistry();

  // not ready
  const needy = registerActionpot(reg, { name: 'Needy', params: [{ name: 'a', required: true }] });
  addStrategy(needy, { id: 's', version: '1', kind: STRATEGY_KINDS.JS, implementation: () => {} });
  const i1 = createInstance(reg, needy.id);
  assert.equal(i1.state, INSTANCE_STATES.CREATED);
  assert.throws(() => runInstance(reg, i1.id), /must be "ready"/);

  // no strategy at all
  const bare = registerActionpot(reg, { name: 'Bare' });
  const i2 = createInstance(reg, bare.id);
  assert.equal(i2.state, INSTANCE_STATES.READY);
  assert.throws(() => runInstance(reg, i2.id), /no eligible strategy/);

  // only a pseudocode strategy → does not execute
  const pseudo = registerActionpot(reg, { name: 'Pseudo' });
  addStrategy(pseudo, { id: 'p', version: '1', kind: STRATEGY_KINDS.PSEUDOCODE, implementation: 'do stuff' });
  const i3 = createInstance(reg, pseudo.id);
  assert.throws(() => runInstance(reg, i3.id), /only "js" strategies execute/);
});

test('runInstance: a concurrent second call is rejected (no double run)', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Slow' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: async (params, ctx) => {
      await new Promise(r => setTimeout(r, 5));
      ctx.emit('done');
    }
  });
  const inst = createInstance(reg, def.id);
  const p = runInstance(reg, inst.id);
  assert.throws(() => runInstance(reg, inst.id), /must be "ready"/); // already running
  await p;
  assert.equal(inst.state, INSTANCE_STATES.DONE);
});

// ─── Eager auto-start (defaultMode: eager) ─────────────────────────────────

test('eager mode: auto-runs as soon as the minimal params are satisfied', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, {
    name: 'Sum', defaultMode: EXECUTION_MODES.EAGER,
    params: [{ name: 'a', required: true }, { name: 'b', required: true }]
  });
  addStrategy(def, {
    id: 'plain', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => { ctx.emit(params.a + params.b); }
  });
  const inst = createInstance(reg, def.id);
  assert.equal(inst.state, INSTANCE_STATES.CREATED); // still missing params

  setInstanceParams(reg, inst.id, { a: 2, b: 3 });
  assert.equal(inst.state, INSTANCE_STATES.RUNNING); // kicked off synchronously
  await inst.runPromise;
  assert.equal(inst.state, INSTANCE_STATES.DONE);
  assert.deepEqual(getResults(inst).map(r => r.value), [5]);
});

test('eager mode: auto-runs at creation when there are no required params', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Tick', defaultMode: EXECUTION_MODES.EAGER });
  addStrategy(def, {
    id: 'plain', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => { ctx.emit('tick'); }
  });
  const inst = createInstance(reg, def.id);
  assert.equal(inst.state, INSTANCE_STATES.RUNNING);
  await inst.runPromise;
  assert.equal(inst.state, INSTANCE_STATES.DONE);
  assert.deepEqual(getResults(inst).map(r => r.value), ['tick']);
});

test('eager mode: stays ready (no run) when there is no runnable js strategy', () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'NoJs', defaultMode: EXECUTION_MODES.EAGER });
  addStrategy(def, { id: 'p', version: '1', kind: STRATEGY_KINDS.PSEUDOCODE, implementation: 'x' });
  const inst = createInstance(reg, def.id);
  assert.equal(inst.state, INSTANCE_STATES.READY);
  assert.equal(inst.runPromise, null);
});

// ─── Result channel: zero / one / many ─────────────────────────────────────

test('emit: a strategy can produce zero, one or many results over time', async () => {
  const reg = createActionpotRegistry();

  const silent = registerActionpot(reg, { name: 'Silent' });
  addStrategy(silent, { id: 's', version: '1', kind: STRATEGY_KINDS.JS, implementation: () => {} });
  const i0 = createInstance(reg, silent.id);
  await runInstance(reg, i0.id);
  assert.deepEqual(getResults(i0).map(r => r.value), []);

  const many = registerActionpot(reg, { name: 'Many' });
  addStrategy(many, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: async (params, ctx) => {
      for (let k = 1; k <= 3; k++) {
        await new Promise(r => setTimeout(r, 1));
        ctx.emit(k);
      }
    }
  });
  const i1 = createInstance(reg, many.id);
  await runInstance(reg, i1.id);
  assert.deepEqual(getResults(i1).map(r => r.value), [1, 2, 3]);
  // results carry their emission index
  assert.deepEqual(getResults(i1).map(r => r.index), [0, 1, 2]);
});

test('emit: rejected once the instance is no longer running', () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Leak' });
  let stolenEmit = null;
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => { stolenEmit = ctx.emit; ctx.emit('ok'); }
  });
  const inst = createInstance(reg, def.id);
  return runInstance(reg, inst.id).then(() => {
    assert.equal(inst.state, INSTANCE_STATES.DONE);
    assert.throws(() => stolenEmit('too late'), /only be emitted while the instance is running/);
  });
});

// ─── Subscriber-notification: multiple subscribers, real-time ──────────────

test('subscribe: several subscribers are each notified of every result', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Stream' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: async (params, ctx) => {
      for (const v of ['a', 'b', 'c']) {
        await new Promise(r => setTimeout(r, 1));
        ctx.emit(v);
      }
    }
  });
  const inst = createInstance(reg, def.id);
  const seenA = [];
  const seenB = [];
  subscribe(reg, inst.id, (result) => seenA.push(result.value));
  subscribe(reg, inst.id, (result) => seenB.push(result.value));
  await runInstance(reg, inst.id);
  assert.deepEqual(seenA, ['a', 'b', 'c']);
  assert.deepEqual(seenB, ['a', 'b', 'c']);
});

test('subscribe: unsubscribing stops further notifications', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Stream' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: async (params, ctx) => {
      for (const v of [1, 2, 3, 4]) {
        await new Promise(r => setTimeout(r, 1));
        ctx.emit(v);
      }
    }
  });
  const inst = createInstance(reg, def.id);
  const seen = [];
  const handle = subscribe(reg, inst.id, (result) => {
    seen.push(result.value);
    if (result.value === 2) handle.unsubscribe();
  });
  await runInstance(reg, inst.id);
  assert.deepEqual(seen, [1, 2]);
  assert.equal(handle.closed, true);
});

// ─── Late subscription (replay) ────────────────────────────────────────────

test('late subscription: a subscriber added after done is replayed every result', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Past' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => { ctx.emit(10); ctx.emit(20); }
  });
  const inst = createInstance(reg, def.id);
  await runInstance(reg, inst.id);
  assert.equal(inst.state, INSTANCE_STATES.DONE);

  const seen = [];
  subscribe(reg, inst.id, (result) => seen.push(result.value));
  assert.deepEqual(seen, [10, 20]); // replayed synchronously on subscribe
});

test('late subscription mid-run: gets the backlog then keeps receiving', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'MidStream' });
  let inst;
  const seen = [];
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: async (params, ctx) => {
      ctx.emit(1);
      ctx.emit(2);
      // subscribe after two results already produced
      subscribe(reg, inst.id, (result) => seen.push(result.value));
      await new Promise(r => setTimeout(r, 1));
      ctx.emit(3);
    }
  });
  inst = createInstance(reg, def.id);
  await runInstance(reg, inst.id);
  assert.deepEqual(seen, [1, 2, 3]); // backlog (1,2) replayed + live (3)
});

// ─── Criteria: count + error margin ────────────────────────────────────────

test('criterion count: closes after the requested number of results', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Counter' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: async (params, ctx) => {
      for (let k = 1; k <= 5; k++) {
        await new Promise(r => setTimeout(r, 1));
        ctx.emit(k);
      }
    }
  });
  const inst = createInstance(reg, def.id);
  const seen = [];
  const handle = subscribe(reg, inst.id, { count: 2 }, (result) => seen.push(result.value));
  await runInstance(reg, inst.id);
  assert.deepEqual(seen, [1, 2]); // stopped after 2
  assert.equal(handle.closed, true);
  // but every result is still stored on the instance
  assert.deepEqual(getResults(inst).map(r => r.value), [1, 2, 3, 4, 5]);
});

test('criterion errorMargin: notified only when precision reaches the margin, then closes', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Approx' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: async (params, ctx) => {
      // results of decreasing error (increasing precision)
      const errors = [1, 0.5, 0.1, 0.02];
      for (let k = 0; k < errors.length; k++) {
        await new Promise(r => setTimeout(r, 1));
        ctx.emit('approx-' + k, { error: errors[k] });
      }
    }
  });
  const inst = createInstance(reg, def.id);
  const seen = [];
  const handle = subscribe(reg, inst.id, { errorMargin: 0.1 }, (result) => seen.push(result));
  await runInstance(reg, inst.id);
  // first result with error <= 0.1 is index 2 (error 0.1); subscription closes there
  assert.equal(seen.length, 1);
  assert.equal(seen[0].value, 'approx-2');
  assert.equal(seen[0].error, 0.1);
  assert.equal(handle.closed, true);
});

test('criterion errorMargin: late subscriber replays straight to the satisfying result', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Approx' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => {
      ctx.emit('rough', { error: 2 });
      ctx.emit('fine', { error: 0.05 });
      ctx.emit('finer', { error: 0.01 });
    }
  });
  const inst = createInstance(reg, def.id);
  await runInstance(reg, inst.id);

  const seen = [];
  const handle = subscribe(reg, inst.id, { errorMargin: 0.1 }, (result) => seen.push(result.value));
  assert.deepEqual(seen, ['fine']); // first matching result during replay
  assert.equal(handle.closed, true);
});

test('criterion errorMargin: never satisfied stays open and silent', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Coarse' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => { ctx.emit('x', { error: 5 }); ctx.emit('y'); }
  });
  const inst = createInstance(reg, def.id);
  const seen = [];
  const handle = subscribe(reg, inst.id, { errorMargin: 0.1 }, (result) => seen.push(result.value));
  await runInstance(reg, inst.id);
  assert.deepEqual(seen, []); // nothing precise enough, and an undefined-error result never matches
  assert.equal(handle.closed, false);
});

test('subscribe: validates options and callback', () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'X' });
  const inst = createInstance(reg, def.id);
  assert.throws(() => subscribe(reg, inst.id, {}), /callback function is required/);
  assert.throws(() => subscribe(reg, inst.id, { count: 0 }, () => {}), /count must be a positive integer/);
  assert.throws(() => subscribe(reg, inst.id, { count: 1.5 }, () => {}), /count must be a positive integer/);
  assert.throws(() => subscribe(reg, inst.id, { errorMargin: 'tight' }, () => {}), /errorMargin must be a finite number/);
});

// ─── Execution duration history ────────────────────────────────────────────

test('executionHistory: each run appends a non-negative duration', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Timed' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: async (params, ctx) => { await new Promise(r => setTimeout(r, 3)); ctx.emit('ok'); }
  });

  const i1 = createInstance(reg, def.id);
  await runInstance(reg, i1.id);
  const i2 = createInstance(reg, def.id);
  await runInstance(reg, i2.id);

  assert.equal(def.executionHistory.length, 2);
  for (const d of def.executionHistory) {
    assert.equal(typeof d, 'number');
    assert.ok(d >= 0);
  }
  assert.equal(typeof i1.lastRunDuration, 'number');
  assert.ok(i1.lastRunDuration >= 0);
});

test('a throwing strategy still finalises: done state, recorded duration, captured error', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Boom' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: () => { throw new Error('kaboom'); }
  });
  const inst = createInstance(reg, def.id);
  await assert.rejects(runInstance(reg, inst.id), /kaboom/);
  assert.equal(inst.state, INSTANCE_STATES.DONE);
  assert.equal(def.executionHistory.length, 1);
  assert.match(String(inst.runError), /kaboom/);
});

test('a subscriber callback that throws does not break delivery to peers', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Robust' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => { ctx.emit(1); ctx.emit(2); }
  });
  const inst = createInstance(reg, def.id);
  const good = [];
  subscribe(reg, inst.id, () => { throw new Error('bad subscriber'); });
  subscribe(reg, inst.id, (result) => good.push(result.value));
  await runInstance(reg, inst.id);
  assert.deepEqual(good, [1, 2]);
});
