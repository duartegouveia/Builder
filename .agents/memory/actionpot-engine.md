---
name: Actionpot engine
description: How the in-memory actionpot engine (client/src/data/actionpot.js) executes strategies and delivers results by subscription.
---

# Actionpot engine — execution & subscriptions

The actionpot engine is a sliced, in-memory module (`client/src/data/actionpot.js`)
that sits on top of the DataPot primitives (reuses `createNegativeIdAllocator`).
Built across tasks: foundation → state machine/params → eager exec + subscriptions
→ (planned) effects/accept/undo → datasets → modes → AI → sync → UI.

## Execution model (eager slice)
- `runInstance(registry, instanceOrId)` is **async**, returns a promise resolving
  to the instance. It transitions `ready → running` **synchronously before any
  await**, so a re-entrant call sees `running` and is rejected — this is the
  double-run guard. Don't move that transition inside the async IIFE.
- Strategy is invoked `implementation(params, ctx)` where `ctx.emit(value, meta?)`
  produces 0..N results over time. Strategies **return nothing meaningful**; they
  emit. `meta.error` is the precision/error margin (finite number, smaller=better).
- A throwing strategy still finalises: duration recorded, state → `done`, error
  captured on `instance.runError`, and the returned promise rejects.
- Eager auto-start: when `def.defaultMode === 'eager'` and an instance reaches
  `ready` with a runnable **js** preferred strategy, `maybeEagerStart` fires
  `runInstance` fire-and-forget. The promise is stored on `instance.runPromise`
  (tests await it) and its rejection is swallowed (error already on `runError`).
  No js strategy → stays `ready`, no run.

## Results & subscriptions
- Every emitted result is appended to `instance.results` (the durable log). This
  log is the source of truth and what powers **replay**.
- `subscribe(registry, inst, options|callback, callback?)` replays all
  already-produced matching results **synchronously on subscribe** (late
  subscribers, even after `done`, get the backlog), then receives live ones.
- Criteria: `{ count }` delivers every result, closes after N deliveries;
  `{ errorMargin }` delivers **only** results with `error <= margin`, closes after
  the first match; both → close after N matches; neither → never auto-closes.
- A result with no `error` never matches an `errorMargin` subscriber.
- Closing splices the sub out of `instance.subscribers`; notify/replay iterate a
  `.slice()` snapshot so closing mid-walk is safe. A throwing subscriber callback
  is swallowed so it can't starve peers.

**Why:** the master plan (`docs/actionpot-engine-master-plan.md`) fixes
subscriber-notification (not single return) with increasing precision, so the
results array + replay + per-sub criteria are the contract, not the strategy's
return value.

## Simulated effects + accept + undo (effects slice)
- Execution is a **simulation**: `ctx.effect({relation,record,attribute,value,
  btime|executionTime,attributeFlags,actor})` only **buffers** onto
  `instance.effects`; the live DataPot op-log is untouched until accept. `effect`
  throws unless the instance is `running` (mirrors `emit`).
- The engine reads/writes a DataPot registry **bound** via
  `bindDatapotRegistry(apReg, dpReg)` (stored on `registry.datapotRegistry`);
  accept/undo also accept `options.datapotRegistry` per call. Previous value is
  captured **at declaration** via `getLatestValue` (undefined ⇒ no bound reg or
  no prior set ⇒ `hadPreviousValue:false`).
- `acceptEffects` emits one `setOp` per pending effect with the effect's btime;
  it's **idempotent** (skips `applied`). Effect attributeFlags default to
  `{datapot_temporal:true}` because effects always carry a btime (setOp rejects
  btime unless temporal).
- `undoEffect(apReg, inst, effectId)` emits a **new** `set` with the previous
  value at the **same btime** (not a rollback); clears to `null` when
  `!hadPreviousValue`. Rejects unknown/unaccepted/already-undone effects.
- Effect ids are negative (`--EFFECT_SEQ`), matching the unsynced-id convention.
**Why:** master plan fixes effects as simulated-until-accepted, materialised as
`set` ops, undo by re-set at same btime — never transactional rollback.

## Temporal datasets (datasets slice)
- `addDataset(apReg, inst, {entity, atime?, btime?, name?, perspective?})` binds a
  read-only dataset onto `instance.datasets` (negative id). `atime`=as_of time
  travel (which op-log version is visible), `btime`=validity instant the scalar
  value is read at. Both optional; name defaults to entity, unique per instance.
- Reader is built on DataPot `getTimeBlocks` (NOT `get` — `get` ignores
  `as_of_atime`). `.get()` reconstructs blocks as_of atime then picks the block
  covering the btime instant; btime=null ⇒ last block (the +∞/open-ended validity
  block, which always has until=null). `.getTimeBlocks()` forwards raw blocks.
- Exposed to strategy via `ctx.dataset(name)` / `ctx.readDataset(name,rec,attr)`.
  Datasets are inputs (frozen once running/done, like params) — bind before run.
- Reader requires a bound/passed datapot registry (reuses resolveDatapotRegistry).
- **Test gotcha:** op atime is system-assigned at insert; patch `op.atime` after
  `setOp` to make as_of_atime time-travel deterministic (same trick as the
  datapot timeline tests).

## Strategy selection + race + AI generate-only (slice 6)
- `runInstance(reg, inst, options)` gained an optional 3rd arg (backward
  compatible — old no-arg calls still do automatic preferred selection):
  `options.strategy={id,version}` runs one exact variant; `options.strategies=[refs]`
  or `options.race===true` runs a parallel race. Selection is resolved & validated
  **synchronously before** the ready→running transition, so a bad selection never
  half-starts the instance.
- Race semantics: all racers share **one ctx** (so every subscriber sees all
  results); waits for **all** to settle (not just first) so a slow racer can keep
  emitting while still `running`; `instance.raceWinner={id,version,durationMs}` =
  first to **fulfill**; rejects only if **every** racer throws (surfaces the first
  error). Non-js (pseudocode/generated) strategies are **silently filtered out** of
  a race; explicit single/automatic still throw on non-js.
- New kind `STRATEGY_KINDS.GENERATED='generated'` (text impl, like pseudocode).
  `generateStrategyFromPseudocode(reg, defOrId, sourceRef, {ask?,version?,language?,context?,model?})`
  is async: source must be `pseudocode`; calls injectable `options.ask` (mock in
  tests; default POSTs `/api/ai/analyze`), extracts code via `extractGeneratedCode`
  (string | `.code` | `.text`, strips one ``` fence), registers a new variant
  `version=String(srcVer)+'+ai'` with `generated:true`+`generatedFrom`. **Generate-only:**
  generated strategies are NEVER executed (runInstance only runs kind `js`).
