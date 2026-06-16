/**
 * Unit tests for run-time strategy selection, multi-strategy parallel race, and
 * pseudocode → AI generate-only (slice 6) in client/src/data/actionpot.js — see
 * docs/actionpot-engine-master-plan.md and
 * .local/tasks/actionpot-06-strategy-selection-ai.md.
 *
 * Scope mirrors the slice's "done looks like":
 *   - explicit selection: runInstance picks an exact (id, version) variant;
 *   - automatic selection: with no options the selectionHint-preferred strategy
 *     runs (and explicit overrides it);
 *   - multi-strategy race: several JS strategies run in parallel, all results
 *     reach the subscribers, the first to finish is recorded, non-JS strategies
 *     are ignored, and a race only fails if every strategy throws;
 *   - generate-only: a pseudocode strategy is sent to a (mocked) AI and the
 *     returned code is registered as a `generated` variant that NEVER executes.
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
  getStrategy,
  setInstanceParam,
  runInstance,
  subscribe,
  getResults,
  generateStrategyFromPseudocode,
  extractGeneratedCode,
  buildPseudocodePrompt
} from '../client/src/data/actionpot.js';

// ─── Explicit vs automatic selection ───────────────────────────────────────

test('explicit selection: runInstance runs the requested (id, version) variant', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Pick', params: [{ name: 'n', required: true }] });
  // Higher selectionHint → would win automatic selection.
  addStrategy(def, {
    id: 'fast', version: '1', kind: STRATEGY_KINDS.JS, selectionHint: 100,
    implementation: (params, ctx) => { ctx.emit('fast-' + params.n); }
  });
  addStrategy(def, {
    id: 'slow', version: '1', kind: STRATEGY_KINDS.JS, selectionHint: 1,
    implementation: (params, ctx) => { ctx.emit('slow-' + params.n); }
  });
  const inst = createInstance(reg, def.id);
  setInstanceParam(reg, inst.id, 'n', 7);

  await runInstance(reg, inst.id, { strategy: { id: 'slow', version: '1' } });
  assert.equal(inst.state, INSTANCE_STATES.DONE);
  assert.deepEqual(getResults(inst).map(r => r.value), ['slow-7']); // explicit beat the hint
  assert.deepEqual(inst.runStrategies, [{ id: 'slow', version: '1' }]);
});

test('automatic selection: with no options the selectionHint-preferred strategy runs', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Auto', params: [{ name: 'n', required: true }] });
  addStrategy(def, {
    id: 'fast', version: '1', kind: STRATEGY_KINDS.JS, selectionHint: 100,
    implementation: (params, ctx) => { ctx.emit('fast-' + params.n); }
  });
  addStrategy(def, {
    id: 'slow', version: '1', kind: STRATEGY_KINDS.JS, selectionHint: 1,
    implementation: (params, ctx) => { ctx.emit('slow-' + params.n); }
  });
  const inst = createInstance(reg, def.id);
  setInstanceParam(reg, inst.id, 'n', 9);

  await runInstance(reg, inst.id); // automatic
  assert.deepEqual(getResults(inst).map(r => r.value), ['fast-9']); // highest hint wins
});

test('explicit selection: an unknown (id, version) is rejected before running', () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Missing' });
  addStrategy(def, { id: 's', version: '1', kind: STRATEGY_KINDS.JS, implementation: () => {} });
  const inst = createInstance(reg, def.id);

  assert.throws(
    () => runInstance(reg, inst.id, { strategy: { id: 's', version: '99' } }),
    /no strategy \(id "s", version "99"\)/
  );
  assert.equal(inst.state, INSTANCE_STATES.READY); // never transitioned
});

test('explicit selection of a non-js strategy is rejected', () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Concept' });
  addStrategy(def, { id: 'js', version: '1', kind: STRATEGY_KINDS.JS, implementation: () => {} });
  addStrategy(def, { id: 'p', version: '1', kind: STRATEGY_KINDS.PSEUDOCODE, implementation: 'do it' });
  const inst = createInstance(reg, def.id);

  assert.throws(
    () => runInstance(reg, inst.id, { strategy: { id: 'p', version: '1' } }),
    /only "js" strategies execute/
  );
  assert.equal(inst.state, INSTANCE_STATES.READY);
});

// ─── Multi-strategy parallel race ──────────────────────────────────────────

test('race: every strategy\'s results reach the subscribers', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Race' });
  addStrategy(def, {
    id: 'a', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => { ctx.emit('a1'); ctx.emit('a2'); }
  });
  addStrategy(def, {
    id: 'b', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: async (params, ctx) => {
      await new Promise(r => setTimeout(r, 2));
      ctx.emit('b1');
    }
  });
  const inst = createInstance(reg, def.id);
  const seen = [];
  subscribe(reg, inst.id, (result) => seen.push(result.value));

  await runInstance(reg, inst.id, { strategies: [{ id: 'a', version: '1' }, { id: 'b', version: '1' }] });
  assert.equal(inst.state, INSTANCE_STATES.DONE);
  // Order: synchronous emits from 'a' first, then 'b' after its delay.
  assert.deepEqual(seen, ['a1', 'a2', 'b1']);
  assert.deepEqual(getResults(inst).map(r => r.value), ['a1', 'a2', 'b1']);
});

test('race: the first strategy to finish is recorded as the winner', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Winner' });
  addStrategy(def, {
    id: 'quick', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => { ctx.emit('quick'); } // resolves first (sync)
  });
  addStrategy(def, {
    id: 'lazy', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: async (params, ctx) => { await new Promise(r => setTimeout(r, 5)); ctx.emit('lazy'); }
  });
  const inst = createInstance(reg, def.id);

  await runInstance(reg, inst.id, { race: true }); // race ALL js strategies
  assert.ok(inst.raceWinner, 'a winner is recorded');
  assert.equal(inst.raceWinner.id, 'quick');
  assert.equal(inst.raceWinner.version, '1');
  assert.equal(typeof inst.raceWinner.durationMs, 'number');
  assert.ok(inst.raceWinner.durationMs >= 0);
});

test('race: non-js (conceptual) strategies are ignored, js still runs', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Mixed' });
  addStrategy(def, { id: 'p', version: '1', kind: STRATEGY_KINDS.PSEUDOCODE, implementation: 'concept' });
  addStrategy(def, {
    id: 'real', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: (params, ctx) => { ctx.emit('real'); }
  });
  const inst = createInstance(reg, def.id);

  await runInstance(reg, inst.id, { race: true });
  assert.deepEqual(getResults(inst).map(r => r.value), ['real']);
  assert.deepEqual(inst.runStrategies, [{ id: 'real', version: '1' }]); // pseudocode filtered out
});

test('race: rejects only when EVERY strategy throws (surfaces the first error)', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'AllBoom' });
  addStrategy(def, {
    id: 'boom1', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: () => { throw new Error('boom-one'); }
  });
  addStrategy(def, {
    id: 'boom2', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: async () => { await new Promise(r => setTimeout(r, 1)); throw new Error('boom-two'); }
  });
  const inst = createInstance(reg, def.id);

  await assert.rejects(runInstance(reg, inst.id, { race: true }), /boom-one/);
  assert.equal(inst.state, INSTANCE_STATES.DONE);
  assert.match(String(inst.runError), /boom-one/);
});

test('race: one strategy failing does not fail the race when another succeeds', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'PartialBoom' });
  addStrategy(def, {
    id: 'bad', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: () => { throw new Error('ignored'); }
  });
  addStrategy(def, {
    id: 'good', version: '1', kind: STRATEGY_KINDS.JS,
    implementation: async (params, ctx) => { await new Promise(r => setTimeout(r, 1)); ctx.emit('ok'); }
  });
  const inst = createInstance(reg, def.id);

  await runInstance(reg, inst.id, { strategies: [{ id: 'bad', version: '1' }, { id: 'good', version: '1' }] });
  assert.equal(inst.state, INSTANCE_STATES.DONE);
  assert.equal(inst.runError, null);
  assert.deepEqual(getResults(inst).map(r => r.value), ['ok']);
  assert.equal(inst.raceWinner.id, 'good'); // the bad one isn't a winner
});

test('race: an empty / all-conceptual set is rejected before running', () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'NoJs' });
  addStrategy(def, { id: 'p', version: '1', kind: STRATEGY_KINDS.PSEUDOCODE, implementation: 'x' });
  const inst = createInstance(reg, def.id);

  assert.throws(() => runInstance(reg, inst.id, { race: true }), /no "js" strategies to race/);
  assert.throws(() => runInstance(reg, inst.id, { strategies: [] }), /non-empty array/);
  assert.equal(inst.state, INSTANCE_STATES.READY);
});

// ─── Pseudocode → AI generate-only (AI mocked) ─────────────────────────────

test('generate-only: a mocked AI turns pseudocode into a registered generated variant', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Sortify', params: [{ name: 'list', required: true }] });
  addStrategy(def, {
    id: 'sort', version: '1', kind: STRATEGY_KINDS.PSEUDOCODE,
    paradigm: 'functional', language: 'js',
    implementation: 'sort the list ascending and emit it'
  });

  let askedWith = null;
  const mockAsk = async (payload) => {
    askedWith = payload;
    return { type: 'answer', text: '```js\nreturn params.list.slice().sort();\n```' };
  };

  const gen = await generateStrategyFromPseudocode(reg, def, { id: 'sort', version: '1' }, { ask: mockAsk });

  // The AI was asked with the pseudocode-derived prompt.
  assert.match(askedWith.question, /sort the list ascending/);
  // The generated strategy is registered as a NEW variant.
  assert.equal(gen.kind, STRATEGY_KINDS.GENERATED);
  assert.equal(gen.generated, true);
  assert.deepEqual(gen.generatedFrom, { id: 'sort', version: '1' });
  assert.equal(gen.version, '1+ai');
  assert.equal(gen.implementation, 'return params.list.slice().sort();'); // fenced block stripped
  // It's discoverable on the definition.
  assert.equal(getStrategy(def, 'sort', '1+ai'), gen);
});

test('generate-only: the generated strategy is NEVER executed by runInstance', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'GenGuard' });
  addStrategy(def, { id: 's', version: '1', kind: STRATEGY_KINDS.PSEUDOCODE, implementation: 'do something' });
  const mockAsk = async () => ({ code: 'return 42;' });
  await generateStrategyFromPseudocode(reg, def, { id: 's', version: '1' }, { ask: mockAsk });

  const inst = createInstance(reg, def.id);
  // Explicitly trying to run the generated variant is rejected.
  assert.throws(
    () => runInstance(reg, inst.id, { strategy: { id: 's', version: '1+ai' } }),
    /only "js" strategies execute/
  );
  // Racing all strategies ignores both the pseudocode source and the generated
  // variant — leaving nothing runnable.
  assert.throws(() => runInstance(reg, inst.id, { race: true }), /no "js" strategies to race/);
});

test('generate-only: a custom version is honored and source must be pseudocode', async () => {
  const reg = createActionpotRegistry();
  const def = registerActionpot(reg, { name: 'Custom' });
  addStrategy(def, { id: 'p', version: '1', kind: STRATEGY_KINDS.PSEUDOCODE, implementation: 'pseudo' });
  addStrategy(def, { id: 'j', version: '1', kind: STRATEGY_KINDS.JS, implementation: () => {} });
  const mockAsk = async () => 'return 1;';

  const gen = await generateStrategyFromPseudocode(reg, def, { id: 'p', version: '1' }, { ask: mockAsk, version: 'v2-ai' });
  assert.equal(gen.version, 'v2-ai');

  // Generating from a non-pseudocode source is rejected.
  await assert.rejects(
    generateStrategyFromPseudocode(reg, def, { id: 'j', version: '1' }, { ask: mockAsk }),
    /source must be a "pseudocode" strategy/
  );
});

test('extractGeneratedCode: handles strings, {code}, {text}, fences and empties', () => {
  assert.equal(extractGeneratedCode('return 1;'), 'return 1;');
  assert.equal(extractGeneratedCode({ code: 'return 2;' }), 'return 2;');
  assert.equal(extractGeneratedCode({ type: 'answer', text: 'return 3;' }), 'return 3;');
  assert.equal(extractGeneratedCode('```js\nreturn 4;\n```'), 'return 4;');
  assert.throws(() => extractGeneratedCode(null), /no result/);
  assert.throws(() => extractGeneratedCode({ nope: true }), /could not extract code/);
  assert.throws(() => extractGeneratedCode('   '), /empty code/);
});

test('buildPseudocodePrompt: includes the actionpot name, params and pseudocode', () => {
  const def = { name: 'Adder', params: [{ name: 'a' }, 'b'] };
  const source = { implementation: 'add a and b', paradigm: 'imperative', language: 'js' };
  const prompt = buildPseudocodePrompt(def, source, { notes: 'be terse' });
  assert.match(prompt, /Adder/);
  assert.match(prompt, /a, b/);
  assert.match(prompt, /add a and b/);
  assert.match(prompt, /be terse/);
});
