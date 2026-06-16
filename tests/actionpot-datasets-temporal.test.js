/**
 * Unit tests for temporal datasets (slice 5) in client/src/data/actionpot.js —
 * see docs/actionpot-engine-master-plan.md and
 * .local/tasks/actionpot-05-datasets-temporal.md.
 *
 * Scope mirrors the slice's "done looks like":
 *   - an instance binds datasets (entities) with a temporal reference
 *     (`atime` / `btime`);
 *   - during execution the strategy reads those datasets through a reader that
 *     applies the reference, reusing the DataPot `getTimeBlocks` primitive
 *     (`as_of_atime` time travel + `btime` validity);
 *   - the read reflects the data as of the requested reference (read-time time
 *     travel) — a past `atime` yields a different value than the present.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createActionpotRegistry,
  bindDatapotRegistry,
  registerActionpot,
  createInstance,
  addStrategy,
  addDataset,
  getDatasets,
  getDataset,
  makeDatasetReader,
  getDatasetReader,
  readDataset,
  runInstance,
  STRATEGY_KINDS
} from '../client/src/data/actionpot.js';

import {
  createDatapotRegistry,
  getOrCreateRelationLog,
  setOp,
  makeDatapotRef
} from '../client/src/data/datapot.js';

const TEMPORAL = { datapot_temporal: true };

// Writes a `set` op with an explicit atime so the slice-3 time-travel
// (`as_of_atime`) reconstruction is deterministic. The op-log assigns atime at
// insert time, so we patch it afterwards (the timeline test in datapot does the
// same thing).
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

// ─── Dataset binding ───────────────────────────────────────────────────────

test('addDataset binds an entity with a temporal reference', () => {
  const apReg = createActionpotRegistry();
  bindDatapotRegistry(apReg, createDatapotRegistry());
  const def = registerActionpot(apReg, { name: 'Report' });
  const inst = createInstance(apReg, def.id);

  const ds = addDataset(apReg, inst.id, {
    name: 'sales',
    entity: 'orders',
    atime: '2026-06-15T00:00:00.000Z',
    btime: '2026-06-15T00:00:00.000Z'
  });
  assert.equal(ds.name, 'sales');
  assert.equal(ds.entity, 'orders');
  assert.equal(ds.atime, '2026-06-15T00:00:00.000Z');
  assert.equal(ds.btime, '2026-06-15T00:00:00.000Z');
  assert.equal(ds.perspective, 'combined');
  assert.ok(ds.id < 0);
  assert.equal(ds.instance_id, inst.id);

  const all = getDatasets(inst);
  assert.equal(all.length, 1);
  assert.equal(getDataset(inst, 'sales').entity, 'orders');
});

test('dataset name defaults to the entity and must be unique', () => {
  const apReg = createActionpotRegistry();
  bindDatapotRegistry(apReg, createDatapotRegistry());
  const def = registerActionpot(apReg, { name: 'Report' });
  const inst = createInstance(apReg, def.id);

  const ds = addDataset(apReg, inst.id, { entity: 'orders' });
  assert.equal(ds.name, 'orders');
  assert.throws(() => addDataset(apReg, inst.id, { entity: 'orders' }), /duplicate dataset name/);
});

test('addDataset validates its spec and temporal instants', () => {
  const apReg = createActionpotRegistry();
  bindDatapotRegistry(apReg, createDatapotRegistry());
  const def = registerActionpot(apReg, { name: 'Report' });
  const inst = createInstance(apReg, def.id);

  assert.throws(() => addDataset(apReg, inst.id, {}), /entity is required/);
  assert.throws(() => addDataset(apReg, inst.id, { entity: 'orders', atime: 'not-a-date' }), /atime must be a valid ISO/);
  assert.throws(() => addDataset(apReg, inst.id, { entity: 'orders', btime: 'nope' }), /btime must be a valid ISO/);

  // Date and epoch ms are accepted and normalised to ISO.
  const ds = addDataset(apReg, inst.id, {
    name: 'byDate', entity: 'orders',
    atime: new Date('2026-06-15T00:00:00.000Z'),
    btime: Date.parse('2026-06-15T00:00:00.000Z')
  });
  assert.equal(ds.atime, '2026-06-15T00:00:00.000Z');
  assert.equal(ds.btime, '2026-06-15T00:00:00.000Z');
});

test('datasets cannot be bound once the instance is running/terminal', async () => {
  const apReg = createActionpotRegistry();
  bindDatapotRegistry(apReg, createDatapotRegistry());
  const def = registerActionpot(apReg, { name: 'Report' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: () => {}
  });
  const inst = createInstance(apReg, def.id);
  await runInstance(apReg, inst.id);
  assert.throws(() => addDataset(apReg, inst.id, { entity: 'orders' }), /cannot bind datasets while instance is "done"/);
});

// ─── Read-time time travel: past atime vs present ──────────────────────────

test('reading a dataset at a past atime yields a different value than the present', async () => {
  const apReg = createActionpotRegistry();
  const dpReg = createDatapotRegistry();
  bindDatapotRegistry(apReg, dpReg);

  // Two writes to the SAME (record, attribute), at different atimes, both valid
  // from the same btime onward. The later write supersedes the earlier one only
  // once its atime has passed.
  setAt(dpReg, 'orders', 1, 'total', 100, '2026-06-15T00:00:00.000Z', { since: '2026-01-01T00:00:00.000Z', until: null });
  setAt(dpReg, 'orders', 1, 'total', 250, '2026-06-16T00:00:00.000Z', { since: '2026-01-01T00:00:00.000Z', until: null });

  const def = registerActionpot(apReg, { name: 'Report' });
  const inst = createInstance(apReg, def.id);

  // "Yesterday's data": as of 2026-06-15 the second write is not yet visible.
  addDataset(apReg, inst.id, { name: 'yesterday', entity: 'orders', atime: '2026-06-15T12:00:00.000Z' });
  // "Present": no atime → the whole op-log is visible.
  addDataset(apReg, inst.id, { name: 'present', entity: 'orders' });

  const yesterday = makeDatasetReader(apReg, getDataset(inst, 'yesterday'));
  const present = makeDatasetReader(apReg, getDataset(inst, 'present'));

  assert.equal(yesterday.get(1, 'total'), 100);
  assert.equal(present.get(1, 'total'), 250);

  // readDataset convenience wrapper agrees.
  assert.equal(readDataset(apReg, inst.id, 'yesterday', 1, 'total'), 100);
  assert.equal(readDataset(apReg, inst.id, 'present', 1, 'total'), 250);
});

test('the executing strategy reads datasets through ctx.dataset / ctx.readDataset', async () => {
  const apReg = createActionpotRegistry();
  const dpReg = createDatapotRegistry();
  bindDatapotRegistry(apReg, dpReg);

  setAt(dpReg, 'orders', 1, 'total', 100, '2026-06-15T00:00:00.000Z', { since: '2026-01-01T00:00:00.000Z', until: null });
  setAt(dpReg, 'orders', 1, 'total', 250, '2026-06-16T00:00:00.000Z', { since: '2026-01-01T00:00:00.000Z', until: null });

  const def = registerActionpot(apReg, { name: 'Report' });
  addStrategy(def, {
    id: 's', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => {
      const past = ctx.dataset('yesterday').get(1, 'total');
      const now = ctx.readDataset('present', 1, 'total');
      ctx.emit({ past, now });
    }
  });
  const inst = createInstance(apReg, def.id);
  addDataset(apReg, inst.id, { name: 'yesterday', entity: 'orders', atime: '2026-06-15T12:00:00.000Z' });
  addDataset(apReg, inst.id, { name: 'present', entity: 'orders' });

  await runInstance(apReg, inst.id);
  assert.equal(inst.results.length, 1);
  assert.deepEqual(inst.results[0].value, { past: 100, now: 250 });
});

// ─── btime validity reference ──────────────────────────────────────────────

test('the btime reference picks the value valid at that instant', () => {
  const apReg = createActionpotRegistry();
  const dpReg = createDatapotRegistry();
  bindDatapotRegistry(apReg, dpReg);

  // One attribute with two non-overlapping validity intervals.
  setAt(dpReg, 'prices', 7, 'rate', 'old', '2026-06-01T00:00:00.000Z',
    { since: '2026-01-01T00:00:00.000Z', until: '2026-06-01T00:00:00.000Z' });
  setAt(dpReg, 'prices', 7, 'rate', 'new', '2026-06-02T00:00:00.000Z',
    { since: '2026-06-01T00:00:00.000Z', until: null });

  const def = registerActionpot(apReg, { name: 'Pricing' });
  const inst = createInstance(apReg, def.id);
  addDataset(apReg, inst.id, { name: 'prices', entity: 'prices' });

  const reader = getDatasetReader(apReg, inst.id, 'prices');
  // Validity instant in the first interval.
  assert.equal(reader.get(7, 'rate', { btime: '2026-03-01T00:00:00.000Z' }), 'old');
  // Validity instant in the second interval.
  assert.equal(reader.get(7, 'rate', { btime: '2026-09-01T00:00:00.000Z' }), 'new');
  // No btime → latest validity block.
  assert.equal(reader.get(7, 'rate'), 'new');
});

test('reader.getTimeBlocks forwards the dataset atime as as_of_atime', () => {
  const apReg = createActionpotRegistry();
  const dpReg = createDatapotRegistry();
  bindDatapotRegistry(apReg, dpReg);

  setAt(dpReg, 'orders', 1, 'total', 100, '2026-06-15T00:00:00.000Z', { since: '2026-01-01T00:00:00.000Z', until: null });
  setAt(dpReg, 'orders', 1, 'total', 250, '2026-06-16T00:00:00.000Z', { since: '2026-01-01T00:00:00.000Z', until: null });

  const def = registerActionpot(apReg, { name: 'Report' });
  const inst = createInstance(apReg, def.id);
  addDataset(apReg, inst.id, { name: 'yesterday', entity: 'orders', atime: '2026-06-15T12:00:00.000Z' });

  const reader = getDatasetReader(apReg, inst.id, 'yesterday');
  const blocks = reader.getTimeBlocks(1, 'total');
  // As of 2026-06-15, only the first write exists: the valid block carries 100.
  const valid = blocks.filter(b => b.value !== undefined);
  assert.equal(valid.length, 1);
  assert.equal(valid[0].value, 100);
});

test('reading an unknown dataset / empty entity is handled', () => {
  const apReg = createActionpotRegistry();
  const dpReg = createDatapotRegistry();
  bindDatapotRegistry(apReg, dpReg);
  const def = registerActionpot(apReg, { name: 'Report' });
  const inst = createInstance(apReg, def.id);

  assert.throws(() => getDatasetReader(apReg, inst.id, 'missing'), /no dataset named "missing"/);

  // A dataset over an entity that has no op-log yet reads as undefined (no crash).
  addDataset(apReg, inst.id, { name: 'empty', entity: 'nothing-here' });
  assert.equal(readDataset(apReg, inst.id, 'empty', 1, 'x'), undefined);
});

test('makeDatasetReader requires a datapot registry', () => {
  const apReg = createActionpotRegistry(); // not bound
  const def = registerActionpot(apReg, { name: 'Report' });
  const inst = createInstance(apReg, def.id);
  addDataset(apReg, inst.id, { name: 'orders', entity: 'orders' });
  assert.throws(() => getDatasetReader(apReg, inst.id, 'orders'), /datapot registry is required/);
});
