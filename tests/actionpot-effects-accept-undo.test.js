/**
 * Unit tests for simulated effects + accept + undo (slice 4) in
 * client/src/data/actionpot.js — see docs/actionpot-engine-master-plan.md and
 * .local/tasks/actionpot-04-effects-accept-undo.md.
 *
 * Scope mirrors the slice's "done looks like":
 *   - a strategy declares pending effects (target = relation/record/attribute,
 *     new value, execution btime, previous value) instead of writing data;
 *   - execution is a simulation: the live DataPot op-log is NOT touched until
 *     accept;
 *   - accept applies pending effects by emitting `set` ops with the execution
 *     btime;
 *   - undo emits a NEW `set` with the previous value at the SAME btime.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  INSTANCE_STATES,
  createActionpotRegistry,
  bindDatapotRegistry,
  registerActionpot,
  createInstance,
  addStrategy,
  runInstance,
  acceptEffects,
  undoEffect,
  getEffects,
  getPendingEffects,
  STRATEGY_KINDS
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

// Seeds a prior live value on a (relation, record, attribute) datapot so we have
// something to capture as the previous value and to revert to on undo.
function seed(dpReg, relation, record, attribute, value, since) {
  const log = getOrCreateRelationLog(dpReg, relation);
  return setOp(log, {
    datapot_ref: makeDatapotRef(relation, record, attribute),
    attributeFlags: TEMPORAL,
    btime: { since, until: null },
    value
  });
}

// ─── Effects captured without touching data ────────────────────────────────

test('a running strategy declares effects without touching the live op-log', async () => {
  const apReg = createActionpotRegistry();
  const dpReg = createDatapotRegistry();
  bindDatapotRegistry(apReg, dpReg);
  seed(dpReg, 'people', 1, 'status', 'old', '2026-01-01T00:00:00.000Z');

  const def = registerActionpot(apReg, { name: 'SetStatus' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => {
      ctx.effect({
        relation: 'people', record: 1, attribute: 'status',
        value: 'new', attributeFlags: { datapot_temporal: true },
        executionTime: '2026-06-16T12:00:00.000Z'
      });
    }
  });
  const inst = createInstance(apReg, def.id);
  await runInstance(apReg, inst.id);

  // The effect is buffered with target, new value, btime and previous value.
  const effects = getEffects(inst);
  assert.equal(effects.length, 1);
  const e = effects[0];
  assert.equal(e.relation, 'people');
  assert.equal(e.record, 1);
  assert.equal(e.attribute, 'status');
  assert.equal(e.value, 'new');
  assert.equal(e.previousValue, 'old');
  assert.equal(e.hadPreviousValue, true);
  assert.deepEqual(e.btime, { since: '2026-06-16T12:00:00.000Z', until: null });
  assert.equal(e.applied, false);

  // Simulation: the live op-log is untouched (still just the seed value/op).
  const log = getOrCreateRelationLog(dpReg, 'people');
  assert.equal(getLatestValue(log, 1, 'status'), 'old');
  assert.equal(opsForDatapot(log, 1, 'status').length, 1);
});

test('effects can only be declared while the instance is running', async () => {
  const apReg = createActionpotRegistry();
  bindDatapotRegistry(apReg, createDatapotRegistry());
  const def = registerActionpot(apReg, { name: 'Leak' });
  let stolen = null;
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => { stolen = ctx.effect; }
  });
  const inst = createInstance(apReg, def.id);
  await runInstance(apReg, inst.id);
  assert.equal(inst.state, INSTANCE_STATES.DONE);
  assert.throws(
    () => stolen({ relation: 'r', record: 1, attribute: 'a', value: 1 }),
    /only be declared while the instance is running/
  );
});

test('effect spec is validated (target + explicit value)', async () => {
  const apReg = createActionpotRegistry();
  bindDatapotRegistry(apReg, createDatapotRegistry());
  const def = registerActionpot(apReg, { name: 'Bad' });
  const errors = [];
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => {
      const tryIt = (spec, re) => {
        try { ctx.effect(spec); assert.fail('expected throw'); }
        catch (e) { errors.push([String(e), re]); }
      };
      tryIt({ record: 1, attribute: 'a', value: 1 }, /relation is required/);
      tryIt({ relation: 'r', attribute: 'a', value: 1 }, /record is required/);
      tryIt({ relation: 'r', record: 1, value: 1 }, /attribute is required/);
      tryIt({ relation: 'r', record: 1, attribute: 'a' }, /value is required/);
    }
  });
  const inst = createInstance(apReg, def.id);
  await runInstance(apReg, inst.id);
  assert.equal(errors.length, 4);
  for (const [msg, re] of errors) assert.match(msg, re);
});

// ─── Accept emits correct `set` ops ────────────────────────────────────────

test('acceptEffects applies pending effects as `set` ops with the execution btime', async () => {
  const apReg = createActionpotRegistry();
  const dpReg = createDatapotRegistry();
  bindDatapotRegistry(apReg, dpReg);
  seed(dpReg, 'people', 1, 'status', 'old', '2026-01-01T00:00:00.000Z');

  const def = registerActionpot(apReg, { name: 'SetStatus' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => {
      ctx.effect({
        relation: 'people', record: 1, attribute: 'status', value: 'new',
        btime: { since: '2026-06-16T12:00:00.000Z', until: null }
      });
    }
  });
  const inst = createInstance(apReg, def.id);
  await runInstance(apReg, inst.id);

  const applied = acceptEffects(apReg, inst.id);
  assert.equal(applied.length, 1);

  const log = getOrCreateRelationLog(dpReg, 'people');
  // The live value is now the effect's new value, set with the execution btime.
  assert.equal(getLatestValue(log, 1, 'status'), 'new');
  const op = getLatestSetOp(log, 1, 'status');
  assert.equal(op.op_type, 'set');
  assert.deepEqual(op.btime, { since: '2026-06-16T12:00:00.000Z', until: null });
  // The effect is now marked applied with the op id.
  const e = getEffects(inst)[0];
  assert.equal(e.applied, true);
  assert.equal(e.appliedOpId, op.id);
});

test('acceptEffects is idempotent: a second call applies only newer effects', async () => {
  const apReg = createActionpotRegistry();
  const dpReg = createDatapotRegistry();
  bindDatapotRegistry(apReg, dpReg);

  const def = registerActionpot(apReg, { name: 'Multi' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => {
      ctx.effect({ relation: 'r', record: 1, attribute: 'a', value: 'A' });
      ctx.effect({ relation: 'r', record: 2, attribute: 'a', value: 'B' });
    }
  });
  const inst = createInstance(apReg, def.id);
  await runInstance(apReg, inst.id);

  assert.equal(getPendingEffects(inst).length, 2);
  const first = acceptEffects(apReg, inst.id);
  assert.equal(first.length, 2);
  assert.equal(getPendingEffects(inst).length, 0);

  // Re-accepting does nothing (no duplicate ops).
  const second = acceptEffects(apReg, inst.id);
  assert.equal(second.length, 0);
  const log = getOrCreateRelationLog(dpReg, 'r');
  assert.equal(opsForDatapot(log, 1, 'a').length, 1);
  assert.equal(opsForDatapot(log, 2, 'a').length, 1);
});

test('acceptEffects accepts a datapot registry passed per call', async () => {
  const apReg = createActionpotRegistry(); // not bound
  const dpReg = createDatapotRegistry();
  const def = registerActionpot(apReg, { name: 'PerCall' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => {
      ctx.effect({ relation: 'r', record: 9, attribute: 'a', value: 42 });
    }
  });
  const inst = createInstance(apReg, def.id);
  await runInstance(apReg, inst.id);
  // No bound registry: previous value unknown.
  assert.equal(getEffects(inst)[0].hadPreviousValue, false);

  acceptEffects(apReg, inst.id, { datapotRegistry: dpReg });
  const log = getOrCreateRelationLog(dpReg, 'r');
  assert.equal(getLatestValue(log, 9, 'a'), 42);
});

test('acceptEffects throws without any datapot registry', async () => {
  const apReg = createActionpotRegistry();
  const def = registerActionpot(apReg, { name: 'NoReg' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => {
      ctx.effect({ relation: 'r', record: 1, attribute: 'a', value: 1 });
    }
  });
  const inst = createInstance(apReg, def.id);
  await runInstance(apReg, inst.id);
  assert.throws(() => acceptEffects(apReg, inst.id), /datapot registry is required/);
});

// ─── Undo restores the previous value at the same btime ────────────────────

test('undoEffect emits a new `set` with the previous value at the SAME btime', async () => {
  const apReg = createActionpotRegistry();
  const dpReg = createDatapotRegistry();
  bindDatapotRegistry(apReg, dpReg);
  seed(dpReg, 'people', 1, 'status', 'old', '2026-01-01T00:00:00.000Z');

  const def = registerActionpot(apReg, { name: 'SetStatus' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => {
      ctx.effect({
        relation: 'people', record: 1, attribute: 'status', value: 'new',
        btime: { since: '2026-06-16T12:00:00.000Z', until: null }
      });
    }
  });
  const inst = createInstance(apReg, def.id);
  await runInstance(apReg, inst.id);
  acceptEffects(apReg, inst.id);

  const log = getOrCreateRelationLog(dpReg, 'people');
  assert.equal(getLatestValue(log, 1, 'status'), 'new');

  const effect = getEffects(inst)[0];
  const undoOp = undoEffect(apReg, inst.id, effect.id);

  // A NEW set op (not a rollback): three ops now exist (seed + accept + undo).
  assert.equal(opsForDatapot(log, 1, 'status').length, 3);
  assert.equal(getLatestValue(log, 1, 'status'), 'old'); // previous value restored
  assert.deepEqual(undoOp.btime, { since: '2026-06-16T12:00:00.000Z', until: null }); // same btime
  assert.deepEqual(undoOp.btime, effect.btime);
  assert.equal(getEffects(inst)[0].undone, true);
  assert.equal(getEffects(inst)[0].undoOpId, undoOp.id);
});

test('undoEffect clears to null when there was no previous value', async () => {
  const apReg = createActionpotRegistry();
  const dpReg = createDatapotRegistry();
  bindDatapotRegistry(apReg, dpReg);

  const def = registerActionpot(apReg, { name: 'Fresh' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => {
      ctx.effect({ relation: 'r', record: 1, attribute: 'a', value: 'fresh' });
    }
  });
  const inst = createInstance(apReg, def.id);
  await runInstance(apReg, inst.id);
  const effect = getEffects(inst)[0];
  assert.equal(effect.hadPreviousValue, false);

  acceptEffects(apReg, inst.id);
  const log = getOrCreateRelationLog(dpReg, 'r');
  assert.equal(getLatestValue(log, 1, 'a'), 'fresh');

  undoEffect(apReg, inst.id, effect.id);
  assert.equal(getLatestValue(log, 1, 'a'), null);
});

test('undoEffect rejects unknown, unaccepted and already-undone effects', async () => {
  const apReg = createActionpotRegistry();
  const dpReg = createDatapotRegistry();
  bindDatapotRegistry(apReg, dpReg);

  const def = registerActionpot(apReg, { name: 'Guard' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => {
      ctx.effect({ relation: 'r', record: 1, attribute: 'a', value: 1 });
    }
  });
  const inst = createInstance(apReg, def.id);
  await runInstance(apReg, inst.id);
  const effect = getEffects(inst)[0];

  assert.throws(() => undoEffect(apReg, inst.id, 999999), /no effect with id/);
  assert.throws(() => undoEffect(apReg, inst.id, effect.id), /has not been accepted/);

  acceptEffects(apReg, inst.id);
  undoEffect(apReg, inst.id, effect.id);
  assert.throws(() => undoEffect(apReg, inst.id, effect.id), /already been undone/);
});

test('bindDatapotRegistry validates its arguments', () => {
  const apReg = createActionpotRegistry();
  assert.throws(() => bindDatapotRegistry(null, createDatapotRegistry()), /invalid actionpot registry/);
  assert.throws(() => bindDatapotRegistry(apReg, {}), /invalid datapot registry/);
});
