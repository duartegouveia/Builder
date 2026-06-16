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
