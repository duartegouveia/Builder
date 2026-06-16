// ─── Actionpot — Engine Foundation (Slice 1) ───────────────────────────────
// In-memory foundation for the actionpot engine
// (.local/tasks/task-757.md, docs/actionpot-engine-master-plan.md).
//
// An actionpot is an evolved form of a function: where a plain function runs at
// full effort immediately and returns a single value, an actionpot is
// configured like a class describing a desired capability, with several
// versioned implementations (strategies), instances driven by a state machine,
// execution modes (eager / lazy / at-will / scheduled), results delivered by
// subscription, simulated side effects (only applied when accepted) and undo.
//
// This slice fixes the model and lays down only the in-memory structures of the
// foundation. There is no execution and no UI here.
//
// What is in scope here:
//   * Actionpot definition: id, name, description, parameter spec (which params
//     are minimal/required to start), default execution mode, and the execution
//     duration history of its instances (basis for the `scheduled` mode).
//   * Strategy registry per actionpot: each strategy carries
//     { id, version, paradigm, language, kind: 'js'|'pseudocode',
//       implementation, selectionHint }. A `js` strategy stores a function; a
//     `pseudocode` strategy stores text. (id + version) is unique per actionpot.
//   * Instance skeleton: an object referencing the actionpot, an initial state
//     and empty slots for params, datasets, effects, results and subscribers
//     (behaviour implemented in later slices).
//   * Global registry of actionpots and instances, with a negative-id allocator
//     (same convention as the DataPots, reused from datapot.js).
//
// Slice 2 adds, on top of the foundation:
//   * An explicit instance state machine (created → collecting_params → ready →
//     running → done, plus cancelled) with validated transitions.
//   * Incremental parameter passing (single + batch), accumulated and validated
//     against the actionpot's param spec.
//   * Automatic "minimal params satisfied" detection driving the transition to
//     `ready`.
//   * A strategy-reselection hook: the preferred strategy/version is recomputed
//     from `selectionHint` whenever the params change (selection only; actual
//     execution is slice 3).
//
// Slice 3 adds, on top of slices 1–2:
//   * An eager executor (`runInstance`): when an instance is `ready` it runs the
//     chosen JavaScript strategy, driving `ready → running → done`. Actionpots
//     whose `defaultMode` is `eager` start automatically as soon as they become
//     `ready` (at creation or after the minimal params land).
//   * A result channel: the strategy is invoked with the params and an `emit`
//     channel so it can produce zero, one or many results over time (instead of
//     a single return value), each optionally carrying an `error` margin
//     (precision). Every result is stored on the instance.
//   * Subscriber-notification delivery: any number of subscribers register and
//     are notified of each result. Late subscribers (even after `done`) receive
//     the results already produced (replay).
//   * Subscription criteria: a subscriber may ask for an `errorMargin`
//     (precision) and/or a `count` of results; results matching the criterion
//     notify and may close the subscription.
//   * The execution duration is appended to the actionpot's `executionHistory`
//     (feeds the future `scheduled` mode).
//
// Slice 4 adds, on top of slices 1–3:
//   * A per-instance effects buffer: instead of mutating data, a running
//     strategy declares simulated side effects via `ctx.effect(...)`. Each
//     effect records its target (relation, record, attribute), the new value,
//     the desired execution `btime` and the previous live value (so it can be
//     undone). The live DataPot op-log is NOT touched during execution.
//   * `acceptEffects(...)`: materialises the pending effects as `set` ops on the
//     DataPot op-log (via the existing `setOp` primitive) with the execution
//     `btime`. Effects are applied at most once (accept is idempotent).
//   * `undoEffect(...)`: reverts an applied effect by emitting a NEW `set` op
//     carrying the previous value at the SAME `btime` (not a transactional
//     rollback), per the fixed direction.
//   * `bindDatapotRegistry(...)`: binds the DataPot registry the engine reads
//     previous values from (at declaration) and writes `set` ops to (on accept
//     / undo). It can also be passed per call to accept/undo.
//
// Slice 5 adds, on top of slices 1–4:
//   * Temporal datasets: an instance can declare datasets (entities) it will
//     read during execution, each pinned to a temporal reference (`atime` and/or
//     `btime`). `addDataset(...)` binds `{ entity, atime?, btime?, perspective? }`
//     onto the instance; `atime` time-travels the read (reconstruct the op-log as
//     it was visible at that instant) and `btime` picks the validity instant the
//     value is read at.
//   * A temporal reader (`ctx.dataset(name)` / `ctx.readDataset(...)`) the
//     executing strategy uses to read those datasets. The reader forwards to the
//     DataPot `getTimeBlocks` primitive applying the dataset's `as_of_atime`
//     (time travel) and resolves a scalar value at the dataset's `btime`
//     reference — pure reads, the op-log is never mutated.
//
// Slice 6 adds, on top of slices 1–5:
//   * Run-time strategy selection in `runInstance(registry, instance, options)`:
//     explicit single (`options.strategy = { id, version }`), automatic (no
//     options → the `selectionHint`-preferred strategy, unchanged), or a
//     multi-strategy parallel race (`options.strategies = [...]` /
//     `options.race = true`). The race runs several `js` strategies against one
//     shared result channel (so every subscriber sees all results), records the
//     first to finish on `instance.raceWinner`, ignores non-`js` (conceptual)
//     strategies, and only rejects if every racer throws.
//   * Pseudocode → AI generate-only: `generateStrategyFromPseudocode(...)` sends
//     a `pseudocode` strategy (plus context) to the AI (via the existing
//     `/api/ai/analyze` route, or an injectable `options.ask` mock) and registers
//     the returned code as a NEW `generated` strategy variant marked
//     `generated:true`. Per the fixed direction it is GENERATE-ONLY — a
//     `generated` strategy is stored but NEVER executed (only `js` runs).
//
// Slice 7 adds, on top of slices 1–6, the remaining execution modes (eager was
// already done in slice 3). Time is read exclusively through an injectable
// `registry.clock` and the modes are advanced through the simulable tick
// `serviceScheduler(...)`, so tests can drive scheduling deterministically:
//   * lazy: the instance rests in `ready` and only runs when its result is
//     demanded via `demandResult(...)`, after which it behaves exactly like an
//     eager run. A demand raised before the instance is ready is recorded and
//     triggers the run as soon as the minimal params land.
//   * at_will: the instance moves to the `pooled` waiting state and joins the
//     registry's pending pool, ordered by `priority` (and by recorded demand).
//     `serviceScheduler(registry, { slack })` runs pooled instances only when
//     told the system has slack (the injectable convenience signal).
//   * scheduled: the instance moves to the `deferred` waiting state. On each
//     tick `serviceScheduler` promotes a deferred instance to an eager run once
//     its wait (`clock() - enqueuedAt`) reaches the actionpot's predicted
//     execution time — mean + 2×stddev of its `executionHistory`
//     (`predictedExecutionTime(...)`) — regardless of slack; under slack it also
//     drains ahead of at_will (scheduled has priority over lazy and at_will).
//
// What is intentionally NOT here:
//   * No execution of generated/AI code or non-js strategies.
//   * No writing into datasets (that is the effects domain, slice 4).
//   * No UI / i18n for effects review/acceptance or scheduling.
//   * No server/Postgres persistence (stays in memory, like the DataPots).
//   * No real wall-clock scheduler/timer loop — `serviceScheduler` is an
//     explicit tick the host calls (or a test drives) with an injectable clock.

import {
  createNegativeIdAllocator,
  getOrCreateRelationLog,
  getRelationLog,
  getLatestValue,
  getTimeBlocks,
  makeDatapotRef,
  setOp
} from './datapot.js';

/**
 * @constant {Object} EXECUTION_MODES
 * Enumeration of the supported execution modes for an actionpot.
 *   - `eager`     : starts immediately (optional default).
 *   - `lazy`      : only runs when a result is requested.
 *   - `at_will`   : pool with priorities; the engine decides when to run.
 *   - `scheduled` : starts lazy, promotes to eager based on the predicted
 *                   duration (mean + 2×stddev of the execution history).
 * Behaviour for each mode arrives in later slices; this slice only records the
 * configured default mode on a definition.
 */
export const EXECUTION_MODES = Object.freeze({
  EAGER: 'eager',
  LAZY: 'lazy',
  AT_WILL: 'at_will',
  SCHEDULED: 'scheduled'
});

/**
 * @constant {Set<string>} EXECUTION_MODE_VALUES
 * Set view of `EXECUTION_MODES` for fast membership checks.
 */
export const EXECUTION_MODE_VALUES = new Set(Object.values(EXECUTION_MODES));

/**
 * @constant {Object} STRATEGY_KINDS
 * The two kinds of strategy implementation a slice-1 actionpot can register:
 *   - `js`         : `implementation` is a JavaScript function (the only kind
 *                    that actually runs, in later slices).
 *   - `pseudocode` : `implementation` is free text (conceptual; may later feed
 *                    AI generation, never executes).
 *   - `generated`  : `implementation` is code text produced by the AI from a
 *                    `pseudocode` strategy (`pseudocode → AI`). It is registered
 *                    as a new variant marked `generated:true` but, per the fixed
 *                    direction, it is NEVER executed in this version — only `js`
 *                    strategies run.
 */
export const STRATEGY_KINDS = Object.freeze({
  JS: 'js',
  PSEUDOCODE: 'pseudocode',
  GENERATED: 'generated'
});

/**
 * @constant {Set<string>} STRATEGY_KIND_VALUES
 * Set view of `STRATEGY_KINDS` for fast membership checks.
 */
export const STRATEGY_KIND_VALUES = new Set(Object.values(STRATEGY_KINDS));

/**
 * @constant {Object} INSTANCE_STATES
 * Instance lifecycle states (slice 2 — explicit state machine; the waiting
 * states `pooled` / `deferred` are added by the execution-modes slice 7).
 *   - `created`           : freshly created, no params collected yet.
 *   - `collecting_params` : accumulating params, minimum not yet satisfied.
 *   - `ready`             : minimal/required params satisfied, can start. For a
 *                           `lazy` actionpot this doubles as the "waiting for a
 *                           result to be demanded" resting state: the instance
 *                           stays here until `demandResult(...)` requests it.
 *   - `pooled`            : waiting state of an `at_will` instance — it sits in
 *                           the pending pool (ordered by priority) until the
 *                           system has slack and the scheduler runs it.
 *   - `deferred`          : waiting state of a `scheduled` instance — it starts
 *                           deferred and is promoted to eager (run) once it has
 *                           waited longer than the predicted execution time
 *                           (mean + 2×stddev of the actionpot's history), or is
 *                           drained under slack with priority over `at_will`.
 *   - `running`           : strategy is executing.
 *   - `done`              : execution finished (terminal).
 *   - `cancelled`         : abandoned (terminal).
 * The `pooled` / `deferred` waiting states are linked to the non-eager
 * execution modes; `lazy` reuses `ready` as its wait-for-demand state.
 */
export const INSTANCE_STATES = Object.freeze({
  CREATED: 'created',
  COLLECTING_PARAMS: 'collecting_params',
  READY: 'ready',
  POOLED: 'pooled',
  DEFERRED: 'deferred',
  RUNNING: 'running',
  DONE: 'done',
  CANCELLED: 'cancelled'
});

/**
 * @constant {Set<string>} INSTANCE_STATE_VALUES
 * Set view of `INSTANCE_STATES` for fast membership checks.
 */
export const INSTANCE_STATE_VALUES = new Set(Object.values(INSTANCE_STATES));

/**
 * @constant {Set<string>} RUNNABLE_START_STATES
 * The states an instance may be run from: `ready` (eager / on-demand) plus the
 * two waiting states `pooled` (at_will) and `deferred` (scheduled), from which
 * the scheduler drives the run.
 */
export const RUNNABLE_START_STATES = new Set([
  INSTANCE_STATES.READY,
  INSTANCE_STATES.POOLED,
  INSTANCE_STATES.DEFERRED
]);

/**
 * @constant {Object} INSTANCE_TRANSITIONS
 * Adjacency map of allowed state transitions. A state mapping to an empty array
 * is terminal. Self-transitions are not listed (they are no-ops, never errors,
 * handled by the auto-state refresh which only transitions on an actual change).
 *
 * Allowed edges:
 *   created            → collecting_params | ready | cancelled
 *   collecting_params  → ready | cancelled
 *   ready              → collecting_params | pooled | deferred | running | cancelled
 *   pooled             → running | ready | cancelled
 *   deferred           → running | ready | cancelled
 *   running            → done | cancelled
 *   done               → (terminal)
 *   cancelled          → (terminal)
 *
 * `created → ready` covers actionpots with no required params (minimums are
 * already satisfied at creation). `ready → collecting_params` covers a required
 * param being cleared after the instance was already ready. `ready → running`
 * is the eager / on-demand path. `ready → pooled` (at_will) and `ready →
 * deferred` (scheduled) are the deferred execution-mode paths; from either
 * waiting state the scheduler drives `→ running` (when run) or `→ ready` (if it
 * is taken back out of the pool).
 */
export const INSTANCE_TRANSITIONS = Object.freeze({
  created: ['collecting_params', 'ready', 'cancelled'],
  collecting_params: ['ready', 'cancelled'],
  ready: ['collecting_params', 'pooled', 'deferred', 'running', 'cancelled'],
  pooled: ['running', 'ready', 'cancelled'],
  deferred: ['running', 'ready', 'cancelled'],
  running: ['done', 'cancelled'],
  done: [],
  cancelled: []
});

/**
 * Normalises a single parameter descriptor for an actionpot definition.
 * A parameter is `{ name, description, required }`. `required=true` marks the
 * parameter as **minimal / mandatory** for an instance to be able to start
 * (enforced by slice 2).
 *
 * @param {Object|string} spec Either a `{ name, description?, required? }`
 *                             object or a bare string name.
 * @returns {{name:string, description:string, required:boolean}}
 */
function normaliseParam(spec) {
  if (typeof spec === 'string') {
    return { name: spec, description: '', required: false };
  }
  if (!spec || typeof spec !== 'object') {
    throw new Error('createActionpotDefinition: each param must be a string or object');
  }
  if (spec.name == null || spec.name === '') {
    throw new Error('createActionpotDefinition: each param requires a non-empty name');
  }
  return {
    name: String(spec.name),
    description: spec.description == null ? '' : String(spec.description),
    required: spec.required === true
  };
}

/**
 * Builds a validated actionpot definition (the "class"). The definition is a
 * plain object so later slices can extend it freely. It does **not** carry an
 * id on its own; the id is allocated when it is registered in a registry via
 * `registerActionpot`.
 *
 * @param {Object} spec
 * @param {string} spec.name                 Human-readable name (required).
 * @param {string} [spec.description='']      Free-text description.
 * @param {Array<Object|string>} [spec.params=[]]
 *        Parameter spec; each entry `{ name, description?, required? }` or a
 *        bare name string. Param names must be unique within a definition.
 * @param {string} [spec.defaultMode='lazy']  One of `EXECUTION_MODES`.
 * @returns {Object} The actionpot definition (id is `null` until registered).
 */
export function createActionpotDefinition(spec) {
  if (!spec || typeof spec !== 'object') {
    throw new Error('createActionpotDefinition: spec required');
  }
  if (spec.name == null || spec.name === '') {
    throw new Error('createActionpotDefinition: name is required');
  }
  const params = Array.isArray(spec.params) ? spec.params.map(normaliseParam) : [];
  const seen = new Set();
  for (const p of params) {
    if (seen.has(p.name)) {
      throw new Error('createActionpotDefinition: duplicate param name "' + p.name + '"');
    }
    seen.add(p.name);
  }
  const defaultMode = spec.defaultMode === undefined ? EXECUTION_MODES.LAZY : spec.defaultMode;
  if (!EXECUTION_MODE_VALUES.has(defaultMode)) {
    throw new Error('createActionpotDefinition: unknown defaultMode "' + defaultMode + '"');
  }
  return {
    id: null,
    name: String(spec.name),
    description: spec.description == null ? '' : String(spec.description),
    params,
    defaultMode,
    strategies: [],
    strategyIndex: new Map(),
    executionHistory: []
  };
}

/**
 * Returns the names of the parameters that are minimal/required to start an
 * instance of the given definition.
 *
 * @param {Object} def Actionpot definition.
 * @returns {string[]}
 */
export function getRequiredParamNames(def) {
  if (!def || !Array.isArray(def.params)) return [];
  return def.params.filter(p => p.required).map(p => p.name);
}

/**
 * Stable string key for a (strategy id, version) pair, used to enforce
 * uniqueness within an actionpot's strategy registry.
 *
 * @param {string|number} id
 * @param {string|number} version
 * @returns {string}
 */
export function strategyKey(id, version) {
  return String(id) + '\u0000' + String(version);
}

/**
 * Adds a strategy to an actionpot definition. Validates required metadata, the
 * `kind`/`implementation` pairing and the uniqueness of (id + version) within
 * the definition.
 *
 * @param {Object} def Actionpot definition (mutated in place).
 * @param {Object} spec
 * @param {string|number} spec.id               Strategy family id (required).
 * @param {string|number} spec.version          Strategy version (required).
 * @param {string} [spec.paradigm='']           Conceptual paradigm.
 * @param {string} [spec.language='']           Conceptual language.
 * @param {string} spec.kind                    One of `STRATEGY_KINDS`.
 * @param {(Function|string)} spec.implementation
 *        A function when `kind==='js'`; a string when `kind==='pseudocode'`.
 * @param {*} [spec.selectionHint=null]         Declarative selection hint.
 * @returns {Object} The stored strategy object.
 */
export function addStrategy(def, spec) {
  if (!def || !Array.isArray(def.strategies) || !(def.strategyIndex instanceof Map)) {
    throw new Error('addStrategy: invalid actionpot definition');
  }
  if (!spec || typeof spec !== 'object') {
    throw new Error('addStrategy: spec required');
  }
  if (spec.id == null || spec.id === '') {
    throw new Error('addStrategy: strategy id is required');
  }
  if (spec.version == null || spec.version === '') {
    throw new Error('addStrategy: strategy version is required');
  }
  if (!STRATEGY_KIND_VALUES.has(spec.kind)) {
    throw new Error('addStrategy: unknown strategy kind "' + spec.kind + '"');
  }
  if (spec.kind === STRATEGY_KINDS.JS) {
    if (typeof spec.implementation !== 'function') {
      throw new Error('addStrategy: a "js" strategy requires a function implementation');
    }
  } else if (typeof spec.implementation !== 'string' || spec.implementation === '') {
    throw new Error('addStrategy: a "' + spec.kind + '" strategy requires a non-empty string implementation');
  }
  const key = strategyKey(spec.id, spec.version);
  if (def.strategyIndex.has(key)) {
    throw new Error(
      'addStrategy: duplicate strategy (id "' + spec.id + '", version "' + spec.version + '")'
    );
  }
  const strategy = {
    id: spec.id,
    version: spec.version,
    paradigm: spec.paradigm == null ? '' : String(spec.paradigm),
    language: spec.language == null ? '' : String(spec.language),
    kind: spec.kind,
    implementation: spec.implementation,
    selectionHint: spec.selectionHint === undefined ? null : spec.selectionHint
  };
  def.strategies.push(strategy);
  def.strategyIndex.set(key, strategy);
  return strategy;
}

/**
 * Looks up a strategy on a definition by its (id, version) pair.
 *
 * @param {Object} def
 * @param {string|number} id
 * @param {string|number} version
 * @returns {(Object|undefined)}
 */
export function getStrategy(def, id, version) {
  if (!def || !(def.strategyIndex instanceof Map)) return undefined;
  return def.strategyIndex.get(strategyKey(id, version));
}

/**
 * Appends an execution duration (milliseconds) to a definition's history.
 * The history feeds the future `scheduled` mode (mean + 2×stddev). This slice
 * only records; nothing consumes it yet.
 *
 * @param {Object} def        Actionpot definition (mutated in place).
 * @param {number} durationMs Non-negative finite duration in milliseconds.
 * @returns {number[]} The execution history array.
 */
export function recordExecutionDuration(def, durationMs) {
  if (!def || !Array.isArray(def.executionHistory)) {
    throw new Error('recordExecutionDuration: invalid actionpot definition');
  }
  if (typeof durationMs !== 'number' || !Number.isFinite(durationMs) || durationMs < 0) {
    throw new Error('recordExecutionDuration: durationMs must be a non-negative finite number');
  }
  def.executionHistory.push(durationMs);
  return def.executionHistory;
}

/**
 * Builds the skeleton of an actionpot instance: a reference to its definition,
 * the initial state and empty slots for params, datasets, effects, results and
 * subscribers. The behaviour that fills these slots arrives in later slices.
 * The instance does **not** carry an id on its own; the id is allocated when it
 * is registered via `createInstance`.
 *
 * @param {Object} def Actionpot definition (must already be registered, i.e.
 *                     carry a non-null id).
 * @returns {Object} The instance skeleton (id is `null` until registered).
 */
export function createInstanceSkeleton(def) {
  if (!def || typeof def !== 'object') {
    throw new Error('createInstanceSkeleton: definition required');
  }
  if (def.id == null) {
    throw new Error('createInstanceSkeleton: definition must be registered (have an id) first');
  }
  return {
    id: null,
    actionpot_id: def.id,
    state: INSTANCE_STATES.CREATED,
    params: {},
    preferredStrategy: null,
    datasets: [],
    effects: [],
    results: [],
    subscribers: [],
    runPromise: null,
    runError: null,
    lastRunDuration: null,
    // Execution-mode bookkeeping (slice 7):
    //   - priority   : ranking used to order the at_will pending pool (higher
    //                  runs first); also a tie-break across modes under slack.
    //   - demanded   : a result has been requested (`demandResult`). For lazy it
    //                  triggers an eager run once ready; for pooled/scheduled it
    //                  raises the instance's effective priority in the pool.
    //   - enqueuedAt : the clock time the instance entered a waiting state
    //                  (pooled/deferred), used by the scheduled mode to decide
    //                  when the wait has exceeded mean + 2×stddev.
    priority: 0,
    demanded: false,
    enqueuedAt: null,
    createdAt: new Date().toISOString()
  };
}

/**
 * Creates an empty global registry holding all actionpot definitions and all
 * instances, each with its own negative-id allocator (mirroring the DataPots'
 * unsynced-id convention). The registry is what the rest of the engine
 * interacts with.
 *
 * @param {Object} [options]
 * @param {Function} [options.clock] Injectable `() => number` returning the
 *        current time in milliseconds. Defaults to {@link nowMs}. The clock is
 *        the single time source for the deferred execution modes (when a
 *        `pooled`/`deferred` instance was enqueued and whether a `scheduled`
 *        instance has waited past its predicted duration), so tests can drive
 *        scheduling deterministically by injecting a controllable clock.
 * @returns {Object} `{ actionpots, instances, actionpotIdAlloc, instanceIdAlloc,
 *         datapotRegistry, pending, clock }`.
 */
export function createActionpotRegistry(options) {
  const clock = (options && typeof options.clock === 'function') ? options.clock : nowMs;
  return {
    actionpots: new Map(),
    instances: new Map(),
    actionpotIdAlloc: createNegativeIdAllocator(),
    instanceIdAlloc: createNegativeIdAllocator(),
    // DataPot registry the engine reads previous values from (when a strategy
    // declares an effect) and writes `set` ops to (on accept / undo). Bound
    // lazily via `bindDatapotRegistry`; may also be passed per call. `null`
    // until bound (effects can still be declared, but previous values are then
    // unknown and accept/undo require a registry passed explicitly).
    datapotRegistry: null,
    // The pending pool (slice 7): instances of `at_will` (pooled) and
    // `scheduled` (deferred) actionpots waiting to be run by `serviceScheduler`.
    pending: [],
    // The time source for deferred execution modes (injectable for tests).
    clock
  };
}

/**
 * Replaces the registry's time source (the `clock` used by the deferred
 * execution modes). Mainly a convenience for tests that want to swap in a
 * controllable clock after the registry has been created.
 *
 * @param {Object} registry
 * @param {Function} clock `() => number` returning the current time in ms.
 * @returns {Object} The registry.
 */
export function setClock(registry, clock) {
  if (!registry || !(registry.actionpots instanceof Map)) {
    throw new Error('setClock: invalid actionpot registry');
  }
  if (typeof clock !== 'function') {
    throw new Error('setClock: clock must be a function returning a number');
  }
  registry.clock = clock;
  return registry;
}

/**
 * Binds the DataPot registry the engine uses for simulated effects: it is read
 * (latest value) when a strategy declares an effect so the previous value can
 * be captured for undo, and written to (as `set` ops) when effects are accepted
 * or undone. Passing a registry to `acceptEffects` / `undoEffect` overrides the
 * bound one for that call.
 *
 * @param {Object} registry         Actionpot registry.
 * @param {Object} datapotRegistry  A DataPot registry (`createDatapotRegistry`).
 * @returns {Object} The actionpot registry.
 */
export function bindDatapotRegistry(registry, datapotRegistry) {
  if (!registry || !(registry.actionpots instanceof Map)) {
    throw new Error('bindDatapotRegistry: invalid actionpot registry');
  }
  if (!datapotRegistry || !(datapotRegistry.logs instanceof Map)) {
    throw new Error('bindDatapotRegistry: invalid datapot registry');
  }
  registry.datapotRegistry = datapotRegistry;
  return registry;
}

/**
 * Registers an actionpot definition in the registry, allocating a negative id
 * and storing it. Accepts either a ready-made definition (from
 * `createActionpotDefinition`) or a raw spec, which is built into a definition.
 *
 * @param {Object} registry Registry from `createActionpotRegistry`.
 * @param {Object} defOrSpec A definition or a definition spec.
 * @returns {Object} The registered definition (now carrying a negative id).
 */
export function registerActionpot(registry, defOrSpec) {
  if (!registry || !(registry.actionpots instanceof Map)) {
    throw new Error('registerActionpot: invalid registry');
  }
  const def = (defOrSpec && Array.isArray(defOrSpec.strategies) && defOrSpec.strategyIndex instanceof Map)
    ? defOrSpec
    : createActionpotDefinition(defOrSpec);
  if (def.id != null) {
    throw new Error('registerActionpot: definition already has an id');
  }
  def.id = registry.actionpotIdAlloc.next();
  registry.actionpots.set(def.id, def);
  return def;
}

/**
 * Returns a registered actionpot definition by id, or `undefined`.
 *
 * @param {Object} registry
 * @param {number} id
 * @returns {(Object|undefined)}
 */
export function getActionpot(registry, id) {
  if (!registry || !(registry.actionpots instanceof Map)) return undefined;
  return registry.actionpots.get(id);
}

/**
 * Creates an instance of a registered actionpot, allocating a negative id,
 * building its skeleton and storing it in the registry.
 *
 * The preferred strategy is computed from the (empty) starting params, and the
 * instance auto-transitions to `ready` when the actionpot declares no required
 * params (minimums are already satisfied at creation). Otherwise it stays in
 * `created` until params are collected.
 *
 * @param {Object} registry        Registry from `createActionpotRegistry`.
 * @param {number} actionpotId     Id of a registered definition.
 * @returns {Object} The registered instance (carrying a negative id).
 */
export function createInstance(registry, actionpotId) {
  if (!registry || !(registry.instances instanceof Map)) {
    throw new Error('createInstance: invalid registry');
  }
  const def = getActionpot(registry, actionpotId);
  if (!def) {
    throw new Error('createInstance: no registered actionpot with id ' + actionpotId);
  }
  const instance = createInstanceSkeleton(def);
  instance.id = registry.instanceIdAlloc.next();
  registry.instances.set(instance.id, instance);
  recomputePreferredStrategy(def, instance);
  if (hasMinimumParams(def, instance)) {
    transitionInstance(instance, INSTANCE_STATES.READY);
    maybeAutoStart(registry, def, instance);
  }
  return instance;
}

/**
 * Returns a registered instance by id, or `undefined`.
 *
 * @param {Object} registry
 * @param {number} id
 * @returns {(Object|undefined)}
 */
export function getInstance(registry, id) {
  if (!registry || !(registry.instances instanceof Map)) return undefined;
  return registry.instances.get(id);
}

/**
 * Returns every registered instance whose `actionpot_id` matches, in
 * insertion order.
 *
 * @param {Object} registry
 * @param {number} actionpotId
 * @returns {Object[]}
 */
export function instancesForActionpot(registry, actionpotId) {
  if (!registry || !(registry.instances instanceof Map)) return [];
  const out = [];
  for (const inst of registry.instances.values()) {
    if (inst.actionpot_id === actionpotId) out.push(inst);
  }
  return out;
}

// ─── State machine (slice 2) ───────────────────────────────────────────────

/**
 * Reports whether a transition between two instance states is permitted by
 * `INSTANCE_TRANSITIONS`. Self-transitions (`from === to`) are not considered
 * permitted edges here; the auto-state refresh avoids them by only transitioning
 * when the target state actually differs from the current one.
 *
 * @param {string} from Current state.
 * @param {string} to   Target state.
 * @returns {boolean}
 */
export function canTransition(from, to) {
  const allowed = INSTANCE_TRANSITIONS[from];
  return Array.isArray(allowed) && allowed.includes(to);
}

/**
 * Drives an instance from its current state to `toState`, enforcing the
 * transition table. Invalid targets and illegal transitions throw a clear
 * error. Self-transitions (`toState === instance.state`) are NOT valid edges
 * and are rejected when requested directly through this API; the internal
 * auto-state refresh sidesteps them by only transitioning on an actual change.
 * Mutates and returns the instance.
 *
 * @param {Object} instance An actionpot instance.
 * @param {string} toState  One of `INSTANCE_STATES`.
 * @returns {Object} The same instance, now in `toState`.
 */
export function transitionInstance(instance, toState) {
  if (!instance || typeof instance !== 'object' || instance.state == null) {
    throw new Error('transitionInstance: invalid instance');
  }
  if (!INSTANCE_STATE_VALUES.has(toState)) {
    throw new Error('transitionInstance: unknown target state "' + toState + '"');
  }
  if (!canTransition(instance.state, toState)) {
    throw new Error(
      'transitionInstance: invalid transition "' + instance.state + '" → "' + toState + '"'
    );
  }
  instance.state = toState;
  return instance;
}

/**
 * Cancels an instance from any non-terminal state. Convenience wrapper over
 * `transitionInstance(instance, CANCELLED)`.
 *
 * @param {Object} instance
 * @returns {Object}
 */
export function cancelInstance(instance) {
  return transitionInstance(instance, INSTANCE_STATES.CANCELLED);
}

// ─── Parameter passing (slice 2) ───────────────────────────────────────────

/**
 * Resolves an `(registry, instanceOrId)` pair to both the live instance object
 * and its actionpot definition, validating the registry and the references.
 *
 * @param {Object} registry
 * @param {(Object|number)} instanceOrId An instance object or its id.
 * @returns {{ instance: Object, def: Object }}
 */
function resolveInstanceAndDef(registry, instanceOrId) {
  if (!registry || !(registry.instances instanceof Map)) {
    throw new Error('resolveInstance: invalid registry');
  }
  const instance = (instanceOrId && typeof instanceOrId === 'object')
    ? instanceOrId
    : getInstance(registry, instanceOrId);
  if (!instance) {
    throw new Error('resolveInstance: no such instance "' + instanceOrId + '"');
  }
  const def = getActionpot(registry, instance.actionpot_id);
  if (!def) {
    throw new Error('resolveInstance: instance references unknown actionpot ' + instance.actionpot_id);
  }
  return { instance, def };
}

/**
 * Returns the param descriptor for `name` on a definition, or `undefined`.
 *
 * @param {Object} def
 * @param {string} name
 * @returns {(Object|undefined)}
 */
function paramSpec(def, name) {
  if (!def || !Array.isArray(def.params)) return undefined;
  return def.params.find(p => p.name === name);
}

/**
 * A param counts as "provided" when its key exists on the instance and its
 * value is not `undefined`. (Setting a param to `undefined` clears it; `null`
 * counts as a provided value.)
 *
 * @param {Object} instance
 * @param {string} name
 * @returns {boolean}
 */
function isParamProvided(instance, name) {
  return Object.prototype.hasOwnProperty.call(instance.params, name)
    && instance.params[name] !== undefined;
}

/**
 * Throws unless the instance is in a state where parameters may still be
 * collected/changed (created / collecting_params / ready). Once an instance is
 * running or terminal, its params are frozen.
 *
 * @param {Object} instance
 */
function assertParamsMutable(instance) {
  const s = instance.state;
  if (s !== INSTANCE_STATES.CREATED
    && s !== INSTANCE_STATES.COLLECTING_PARAMS
    && s !== INSTANCE_STATES.READY) {
    throw new Error('setInstanceParam: cannot change params while instance is "' + s + '"');
  }
}

/**
 * Returns the names of the required params that are still missing on an
 * instance.
 *
 * @param {Object} def
 * @param {Object} instance
 * @returns {string[]}
 */
export function getMissingRequiredParams(def, instance) {
  if (!instance || typeof instance.params !== 'object') return getRequiredParamNames(def);
  return getRequiredParamNames(def).filter(name => !isParamProvided(instance, name));
}

/**
 * Reports whether every required (minimal) param of the definition has been
 * provided on the instance.
 *
 * @param {Object} def
 * @param {Object} instance
 * @returns {boolean}
 */
export function hasMinimumParams(def, instance) {
  return getMissingRequiredParams(def, instance).length === 0;
}

/**
 * Recomputes the preferred strategy and the auto-driven state after the params
 * of an instance have changed. Shared by the single and batch setters. When the
 * change brings an `eager` instance to `ready`, the eager executor is kicked off
 * automatically.
 *
 * @param {Object} registry
 * @param {Object} def
 * @param {Object} instance
 */
function refreshAfterParamChange(registry, def, instance) {
  recomputePreferredStrategy(def, instance);
  // Auto-state: only when the instance is still in a param-collecting state.
  const s = instance.state;
  if (s === INSTANCE_STATES.CREATED
    || s === INSTANCE_STATES.COLLECTING_PARAMS
    || s === INSTANCE_STATES.READY) {
    const desired = hasMinimumParams(def, instance)
      ? INSTANCE_STATES.READY
      : INSTANCE_STATES.COLLECTING_PARAMS;
    if (desired !== s) transitionInstance(instance, desired);
    if (instance.state === INSTANCE_STATES.READY) {
      maybeAutoStart(registry, def, instance);
    }
  }
}

/**
 * Sets a single parameter on an instance, validating the name against the
 * actionpot's param spec, then recomputing the preferred strategy and the
 * auto-driven state. Passing `value === undefined` clears the param.
 *
 * @param {Object} registry
 * @param {(Object|number)} instanceOrId
 * @param {string} name  A param name declared by the actionpot.
 * @param {*} value      The param value; `undefined` clears it.
 * @returns {Object} The instance.
 */
export function setInstanceParam(registry, instanceOrId, name, value) {
  const { instance, def } = resolveInstanceAndDef(registry, instanceOrId);
  assertParamsMutable(instance);
  if (typeof name !== 'string' || name === '') {
    throw new Error('setInstanceParam: param name must be a non-empty string');
  }
  if (!paramSpec(def, name)) {
    throw new Error('setInstanceParam: unknown parameter "' + name + '" for actionpot "' + def.name + '"');
  }
  if (value === undefined) {
    delete instance.params[name];
  } else {
    instance.params[name] = value;
  }
  refreshAfterParamChange(registry, def, instance);
  return instance;
}

/**
 * Sets several parameters at once (batch). All names are validated against the
 * spec before any value is applied, so an unknown name rejects the whole batch
 * (no partial mutation). A value of `undefined` clears that param. The preferred
 * strategy and auto-driven state are refreshed once, after all values land.
 *
 * @param {Object} registry
 * @param {(Object|number)} instanceOrId
 * @param {Object} paramsObj Map of param name → value.
 * @returns {Object} The instance.
 */
export function setInstanceParams(registry, instanceOrId, paramsObj) {
  const { instance, def } = resolveInstanceAndDef(registry, instanceOrId);
  assertParamsMutable(instance);
  if (!paramsObj || typeof paramsObj !== 'object' || Array.isArray(paramsObj)) {
    throw new Error('setInstanceParams: params must be a plain object');
  }
  const names = Object.keys(paramsObj);
  for (const name of names) {
    if (!paramSpec(def, name)) {
      throw new Error('setInstanceParams: unknown parameter "' + name + '" for actionpot "' + def.name + '"');
    }
  }
  for (const name of names) {
    const value = paramsObj[name];
    if (value === undefined) {
      delete instance.params[name];
    } else {
      instance.params[name] = value;
    }
  }
  refreshAfterParamChange(registry, def, instance);
  return instance;
}

/**
 * Returns a shallow copy of an instance's currently provided params.
 *
 * @param {Object} instance
 * @returns {Object}
 */
export function getInstanceParams(instance) {
  if (!instance || typeof instance.params !== 'object') return {};
  return { ...instance.params };
}

// ─── Strategy reselection (slice 2) ────────────────────────────────────────

/**
 * Scores a single strategy against the currently known params. Returns a
 * numeric score (higher is preferred) or `null` when the strategy is ineligible
 * for the given params.
 *
 * A strategy's `selectionHint` (from slice 1, stored verbatim) is interpreted
 * declaratively here:
 *   - `null`/absent      : eligible, neutral score `0`.
 *   - a **function**     : called with the params; returns a number (score),
 *                          `true` (eligible, score `0`), or `false`/`null`
 *                          (ineligible). A thrown error or non-finite number is
 *                          treated as ineligible.
 *   - an **object**      : `{ requires?: string[], priority?: number,
 *                          score?: (params)=>number }`. Every name in `requires`
 *                          must be a provided param or the strategy is
 *                          ineligible; `priority` and `score(params)` are summed.
 *
 * @param {Object} strategy
 * @param {Object} params  Provided params (name → value).
 * @returns {(number|null)}
 */
function scoreStrategy(strategy, params) {
  const hint = strategy.selectionHint;
  if (hint == null) return 0;
  if (typeof hint === 'function') {
    let r;
    try { r = hint(params); } catch { return null; }
    if (r === false || r == null) return null;
    if (r === true) return 0;
    if (typeof r === 'number') return Number.isFinite(r) ? r : null;
    return 0;
  }
  if (typeof hint === 'object') {
    if (Array.isArray(hint.requires)) {
      for (const n of hint.requires) {
        if (!(n in params)) return null;
      }
    }
    let score = 0;
    if (typeof hint.priority === 'number' && Number.isFinite(hint.priority)) {
      score += hint.priority;
    }
    if (typeof hint.score === 'function') {
      let s;
      try { s = hint.score(params); } catch { return null; }
      if (typeof s === 'number' && Number.isFinite(s)) score += s;
    }
    return score;
  }
  return 0;
}

/**
 * Computes the preferred strategy for a definition given a set of params,
 * without touching any instance. The eligible strategy with the highest score
 * wins; ties are broken by registration order (the first-registered strategy
 * among equal scores wins). Returns the strategy object, or `null` when no
 * strategy is eligible (or the definition has none).
 *
 * @param {Object} def
 * @param {Object} [params={}]
 * @returns {(Object|null)}
 */
export function computePreferredStrategy(def, params = {}) {
  if (!def || !Array.isArray(def.strategies) || def.strategies.length === 0) return null;
  let best = null;
  let bestScore = -Infinity;
  for (const strat of def.strategies) {
    const score = scoreStrategy(strat, params);
    if (score == null) continue;
    if (score > bestScore) { bestScore = score; best = strat; }
  }
  return best;
}

/**
 * Recomputes and stores the preferred strategy on an instance (as a
 * `{ id, version }` reference, or `null`). Internal helper invoked on every
 * param change; also returns the chosen strategy object for convenience.
 *
 * @param {Object} def
 * @param {Object} instance
 * @returns {(Object|null)}
 */
function recomputePreferredStrategy(def, instance) {
  const strat = computePreferredStrategy(def, instance.params);
  instance.preferredStrategy = strat ? { id: strat.id, version: strat.version } : null;
  return strat;
}

/**
 * Public entry point to (re)select the preferred strategy of a registered
 * instance from its current params. Stores the `{ id, version }` reference on
 * `instance.preferredStrategy` and returns the chosen strategy object (or
 * `null`).
 *
 * @param {Object} registry
 * @param {(Object|number)} instanceOrId
 * @returns {(Object|null)}
 */
export function selectPreferredStrategy(registry, instanceOrId) {
  const { instance, def } = resolveInstanceAndDef(registry, instanceOrId);
  return recomputePreferredStrategy(def, instance);
}

/**
 * Resolves an instance's stored `preferredStrategy` reference back to the live
 * strategy object on its definition, or `null`.
 *
 * @param {Object} registry
 * @param {(Object|number)} instanceOrId
 * @returns {(Object|null)}
 */
export function getPreferredStrategy(registry, instanceOrId) {
  const { instance, def } = resolveInstanceAndDef(registry, instanceOrId);
  const ref = instance.preferredStrategy;
  if (!ref) return null;
  return getStrategy(def, ref.id, ref.version) || null;
}

// ─── Eager execution + results by subscription (slice 3) ───────────────────

/**
 * Module-level monotonic counter handing out unique subscription handle ids.
 * Subscriptions are per-instance, but a globally-unique id keeps handles easy
 * to identify and compare.
 */
let SUBSCRIBER_SEQ = 0;

/**
 * Returns a high-resolution-ish current timestamp in milliseconds, preferring
 * `performance.now()` (fractional, monotonic) and falling back to `Date.now()`.
 * Used to time executions; a single source keeps start/end comparable.
 *
 * @returns {number}
 */
function nowMs() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

/**
 * Reports whether a result satisfies a subscriber's criterion.
 *   - `errorMargin` set : the result must carry a finite `error` no greater than
 *                         the margin (precision reached).
 *   - no `errorMargin`  : every result matches (the `count` criterion, or no
 *                         criterion at all, governs delivery/closing instead).
 *
 * @param {Object} sub    A subscription record.
 * @param {Object} result A result record.
 * @returns {boolean}
 */
function resultMatches(sub, result) {
  if (sub.errorMargin != null) {
    return typeof result.error === 'number'
      && Number.isFinite(result.error)
      && result.error <= sub.errorMargin;
  }
  return true;
}

/**
 * Closes a subscription: marks it closed and removes it from its instance's
 * subscriber list so it is no longer notified. Idempotent.
 *
 * @param {Object} sub A subscription record.
 */
function closeSubscription(sub) {
  if (sub.closed) return;
  sub.closed = true;
  const arr = sub.instance.subscribers;
  const i = arr.indexOf(sub);
  if (i >= 0) arr.splice(i, 1);
}

/**
 * Delivers a single result to a subscriber when it matches the subscriber's
 * criterion, then closes the subscription if the criterion is now satisfied:
 *   - `count` set       : close after that many deliveries.
 *   - only `errorMargin`: close after the first matching (precise-enough)
 *                         result.
 *   - neither           : never auto-closes.
 * A throwing callback does not break delivery to other subscribers and does not
 * leave the subscription half-open.
 *
 * @param {Object} sub    A subscription record.
 * @param {Object} result A result record.
 */
function deliverToSubscriber(sub, result) {
  if (sub.closed) return;
  if (!resultMatches(sub, result)) return;
  try {
    sub.callback(result, sub.handle);
  } catch {
    // A subscriber's own error must not corrupt the engine or starve peers.
  }
  sub.delivered += 1;
  if (sub.count != null) {
    if (sub.delivered >= sub.count) closeSubscription(sub);
  } else if (sub.errorMargin != null) {
    closeSubscription(sub);
  }
}

/**
 * Fan-out a freshly produced result to all current subscribers. Iterates over a
 * snapshot so a subscriber that closes (or unsubscribes) during delivery does
 * not disturb the walk.
 *
 * @param {Object} instance
 * @param {Object} result
 */
function notifySubscribers(instance, result) {
  for (const sub of instance.subscribers.slice()) {
    deliverToSubscriber(sub, result);
  }
}

/**
 * Records a result emitted by a running strategy: appends it to the instance's
 * `results` (the durable log that powers replay for late subscribers) and
 * notifies the current subscribers. Only callable while the instance is
 * `running` (i.e. from within the executing strategy).
 *
 * @param {Object} instance        A running instance.
 * @param {*} value                The produced value.
 * @param {Object} [meta={}]       Optional metadata; `meta.error` is the error
 *                                 margin / precision of this result (a finite
 *                                 number, smaller is more precise).
 * @returns {Object} The stored result record
 *                   `{ index, value, error, atime }`.
 */
function emitResult(instance, value, meta = {}) {
  if (instance.state !== INSTANCE_STATES.RUNNING) {
    throw new Error('emit: results can only be emitted while the instance is running');
  }
  const error = (meta && typeof meta.error === 'number' && Number.isFinite(meta.error))
    ? meta.error
    : null;
  const result = {
    index: instance.results.length,
    value,
    error,
    atime: Date.now()
  };
  instance.results.push(result);
  notifySubscribers(instance, result);
  return result;
}

/**
 * Subscribes to an instance's results using the subscriber-notification
 * pattern. The subscriber is notified of each future matching result and is
 * **replayed** every already-produced matching result on subscription, so a
 * late subscriber (even one that subscribes after the instance is `done`) still
 * receives the results produced before it arrived.
 *
 * The criterion shapes delivery and closing:
 *   - `{ count }`       : deliver every result; close after `count` deliveries.
 *   - `{ errorMargin }` : deliver only results whose `error` is ≤ the margin
 *                         (precision reached); close after the first such result.
 *   - both              : deliver only matching results; close after `count` of
 *                         them.
 *   - neither           : deliver every result; stay open.
 *
 * @param {Object} registry
 * @param {(Object|number)} instanceOrId
 * @param {(Object|Function)} [options={}] Criterion `{ errorMargin?, count? }`,
 *        or the callback itself (shorthand for no criterion).
 * @param {Function} [callback] `(result, handle) => void`.
 * @returns {{ id:number, unsubscribe:Function, closed:boolean,
 *            delivered:number }} A subscription handle.
 */
export function subscribe(registry, instanceOrId, options = {}, callback) {
  const { instance } = resolveInstanceAndDef(registry, instanceOrId);
  if (typeof options === 'function') {
    callback = options;
    options = {};
  }
  if (typeof callback !== 'function') {
    throw new Error('subscribe: a callback function is required');
  }
  if (options == null || typeof options !== 'object') {
    throw new Error('subscribe: options must be an object');
  }
  let errorMargin = null;
  if (options.errorMargin != null) {
    if (typeof options.errorMargin !== 'number' || !Number.isFinite(options.errorMargin)) {
      throw new Error('subscribe: errorMargin must be a finite number');
    }
    errorMargin = options.errorMargin;
  }
  let count = null;
  if (options.count != null) {
    if (typeof options.count !== 'number' || !Number.isInteger(options.count) || options.count < 1) {
      throw new Error('subscribe: count must be a positive integer');
    }
    count = options.count;
  }

  const sub = {
    id: ++SUBSCRIBER_SEQ,
    instance,
    callback,
    errorMargin,
    count,
    delivered: 0,
    closed: false,
    handle: null
  };
  const handle = {
    id: sub.id,
    unsubscribe() { closeSubscription(sub); },
    get closed() { return sub.closed; },
    get delivered() { return sub.delivered; }
  };
  sub.handle = handle;
  instance.subscribers.push(sub);

  // Replay the results already produced (late subscription). Walk a snapshot so
  // closing mid-replay is safe.
  for (const result of instance.results.slice()) {
    if (sub.closed) break;
    deliverToSubscriber(sub, result);
  }
  return handle;
}

/**
 * Returns a shallow copy of the results an instance has produced so far, in
 * emission order.
 *
 * @param {Object} instance
 * @returns {Object[]}
 */
export function getResults(instance) {
  if (!instance || !Array.isArray(instance.results)) return [];
  return instance.results.slice();
}

/**
 * Builds the execution context handed to a JavaScript strategy. The strategy is
 * invoked as `implementation(params, ctx)` and uses `ctx.emit(value, meta?)` to
 * produce zero, one or many results over time instead of returning a single
 * value. `ctx.params` mirrors the params for convenience.
 *
 * @param {Object} instance A running instance.
 * @returns {{ params:Object, emit:Function }}
 */
function makeExecutionContext(registry, instance) {
  return {
    params: getInstanceParams(instance),
    emit(value, meta) { return emitResult(instance, value, meta); },
    effect(spec) { return declareEffect(registry, instance, spec); },
    dataset(name, options) { return getDatasetReader(registry, instance, name, options); },
    readDataset(name, record, attribute, options) {
      return getDatasetReader(registry, instance, name, options).get(record, attribute, options);
    }
  };
}

/**
 * Eager executor: runs the instance's chosen JavaScript strategy, driving
 * `ready → running → done`. The strategy receives the params and an `emit`
 * channel; it may emit any number of results (delivered to subscribers) and may
 * return a promise, which is awaited before the instance is finalised. The
 * execution duration is appended to the actionpot's `executionHistory`.
 *
 * Only an instance in the `ready` state can be run, and only a `js` preferred
 * strategy actually executes. The transition to `running` happens synchronously
 * before any awaiting, so a concurrent second call sees `running` and is
 * rejected (no double execution).
 *
 * ── Run-time strategy selection (slice 6) ──────────────────────────────────
 * The optional `options` argument chooses HOW the instance executes:
 *   - automatic (default): no options (or none of the fields below) → the
 *     `selectionHint`-preferred strategy is used, exactly as before;
 *   - explicit single: `options.strategy = { id, version }` → that exact
 *     strategy variant runs (bypassing the preferred-selection scoring);
 *   - multi-strategy parallel race: `options.strategies = [{ id, version }, …]`
 *     or `options.race = true` → several JS strategies run in parallel, their
 *     results are all routed to the same subscribers, and the first one to
 *     finish is recorded on `instance.raceWinner`. Non-JS (conceptual/generated)
 *     strategies are silently ignored in a race.
 * Single explicit/automatic selection still requires a `js` strategy and throws
 * for anything else. A generated/pseudocode strategy never executes.
 *
 * @param {Object} registry
 * @param {(Object|number)} instanceOrId
 * @param {Object} [options]
 * @param {{id:(string|number),version:(string|number)}} [options.strategy]
 *        Explicit single strategy to run.
 * @param {Array<{id:(string|number),version:(string|number)}>} [options.strategies]
 *        Explicit set of strategies to race in parallel.
 * @param {boolean} [options.race] When true (and no explicit `strategies`), races
 *        every JS strategy registered on the definition.
 * @returns {Promise<Object>} Resolves to the instance once `done`; rejects (and
 *          records `instance.runError`) if the strategy throws.
 */
export function runInstance(registry, instanceOrId, options) {
  const { instance, def } = resolveInstanceAndDef(registry, instanceOrId);
  // An instance runs from `ready` (eager / on-demand) or from a waiting state
  // (`pooled`/`deferred`) when the scheduler decides to run it.
  if (!RUNNABLE_START_STATES.has(instance.state)) {
    throw new Error('runInstance: instance must be "ready" to run (is "' + instance.state + '")');
  }

  const opts = options || {};
  const isRace = opts.strategies != null || opts.race === true;
  let strategies = resolveRunStrategies(registry, instance, def, opts, isRace);

  // Leaving any pending pool: an instance that starts running is no longer
  // waiting. Idempotent for instances that were never pooled (eager/on-demand).
  removeFromPending(registry, instance);
  // Synchronous guard transition so a re-entrant call cannot double-run.
  transitionInstance(instance, INSTANCE_STATES.RUNNING);
  instance.runError = null;
  instance.raceWinner = null;
  instance.runStrategies = strategies.map(s => ({ id: s.id, version: s.version }));
  const start = nowMs();
  const ctx = makeExecutionContext(registry, instance);

  const promise = (async () => {
    let error = null;
    try {
      if (isRace) {
        await runStrategyRace(instance, strategies, ctx, start);
      } else {
        await strategies[0].implementation(ctx.params, ctx);
      }
    } catch (e) {
      error = e;
    } finally {
      const duration = nowMs() - start;
      instance.lastRunDuration = duration;
      recordExecutionDuration(def, duration);
      transitionInstance(instance, INSTANCE_STATES.DONE);
    }
    if (error) {
      instance.runError = error;
      throw error;
    }
    return instance;
  })();

  instance.runPromise = promise;
  return promise;
}

/**
 * Resolves which strategy/strategies a `runInstance` call should execute, based
 * on the selection options. Throws synchronously (before any state transition)
 * when the request cannot be satisfied, so a rejected selection never leaves the
 * instance half-started.
 *
 * @param {Object} registry
 * @param {Object} instance
 * @param {Object} def
 * @param {Object} opts
 * @param {boolean} isRace
 * @returns {Object[]} One strategy (single/automatic) or many (race).
 */
function resolveRunStrategies(registry, instance, def, opts, isRace) {
  if (isRace) {
    let candidates;
    if (opts.strategies != null) {
      if (!Array.isArray(opts.strategies) || opts.strategies.length === 0) {
        throw new Error('runInstance: options.strategies must be a non-empty array of { id, version }');
      }
      candidates = opts.strategies.map(ref => {
        const s = getStrategy(def, ref.id, ref.version);
        if (!s) {
          throw new Error('runInstance: no strategy (id "' + ref.id + '", version "' + ref.version + '")');
        }
        return s;
      });
    } else {
      candidates = def.strategies.slice();
    }
    // Conceptual (pseudocode/generated) strategies are ignored in a race.
    const runnable = candidates.filter(s => s.kind === STRATEGY_KINDS.JS);
    if (runnable.length === 0) {
      throw new Error('runInstance: no "js" strategies to race');
    }
    return runnable;
  }

  let strategy;
  if (opts.strategy != null) {
    const ref = opts.strategy;
    strategy = getStrategy(def, ref.id, ref.version);
    if (!strategy) {
      throw new Error('runInstance: no strategy (id "' + ref.id + '", version "' + ref.version + '")');
    }
  } else {
    strategy = getPreferredStrategy(registry, instance);
    if (!strategy) {
      throw new Error('runInstance: no eligible strategy to run');
    }
  }
  if (strategy.kind !== STRATEGY_KINDS.JS) {
    throw new Error('runInstance: only "js" strategies execute (strategy is "' + strategy.kind + '")');
  }
  return [strategy];
}

/**
 * Runs several JS strategies in parallel against one shared execution context,
 * so every result they emit flows to the same subscribers. Records the first
 * strategy to FINISH SUCCESSFULLY on `instance.raceWinner`. It waits for ALL
 * strategies to settle (not just the winner) so a slower strategy can keep
 * emitting while the instance is still `running` — finalisation happens once in
 * the caller's `finally`. The run only rejects if EVERY strategy throws, in
 * which case the first rejection is surfaced.
 *
 * @param {Object} instance
 * @param {Object[]} strategies
 * @param {Object} ctx Shared execution context (params + emit channel).
 * @param {number} start Run start time (ms) for the winner's duration.
 * @returns {Promise<void>}
 */
function runStrategyRace(instance, strategies, ctx, start) {
  const settled = strategies.map(strategy =>
    Promise.resolve()
      .then(() => strategy.implementation(ctx.params, ctx))
      .then(
        () => {
          if (!instance.raceWinner) {
            instance.raceWinner = {
              id: strategy.id,
              version: strategy.version,
              durationMs: nowMs() - start
            };
          }
          return { ok: true };
        },
        (reason) => ({ ok: false, reason })
      )
  );
  return Promise.all(settled).then(results => {
    if (!results.some(r => r.ok)) {
      throw results.find(r => !r.ok).reason;
    }
  });
}

/**
 * Starts an instance eagerly, fire-and-forget. The run promise is stored on
 * `instance.runPromise`; a rejection is captured on `instance.runError` rather
 * than surfacing as an unhandled rejection.
 *
 * @param {Object} registry
 * @param {Object} instance
 * @returns {Promise<Object>} The run promise (already `.catch`-guarded).
 */
function startEagerRun(registry, instance) {
  const promise = runInstance(registry, instance);
  // Swallow rejections here; the error is already recorded on instance.runError
  // and remains awaitable via instance.runPromise for callers that care.
  promise.catch(() => {});
  return promise;
}

/**
 * Routes a freshly-`ready` instance according to its actionpot's `defaultMode`.
 * Called by `createInstance` and the param-change refresh so an instance enters
 * the right execution path as soon as its minimal params are satisfied:
 *
 *   - `eager`     : run immediately (fire-and-forget).
 *   - `lazy`      : stay `ready` (the wait-for-demand resting state). Only runs
 *                   when {@link demandResult} requests it — except that a demand
 *                   raised *before* the instance was ready (recorded on
 *                   `instance.demanded`) triggers the run here.
 *   - `at_will`   : move to the `pooled` waiting state and join the pending pool;
 *                   the scheduler runs it when the system has slack.
 *   - `scheduled` : move to the `deferred` waiting state and join the pending
 *                   pool; the scheduler promotes it to eager once its wait
 *                   exceeds the predicted execution time, or runs it (ahead of
 *                   at_will) under slack.
 *
 * Entering a waiting state (or running eagerly) requires a runnable `js`
 * preferred strategy; without one the instance simply stays `ready`.
 *
 * @param {Object} registry
 * @param {Object} def
 * @param {Object} instance
 * @returns {boolean} Whether the instance was started or enqueued.
 */
function maybeAutoStart(registry, def, instance) {
  if (instance.state !== INSTANCE_STATES.READY) return false;
  const strategy = getPreferredStrategy(registry, instance);
  const runnable = !!strategy && strategy.kind === STRATEGY_KINDS.JS;
  if (!runnable) return false;

  switch (def.defaultMode) {
    case EXECUTION_MODES.EAGER:
      startEagerRun(registry, instance);
      return true;
    case EXECUTION_MODES.LAZY:
      // Lazy waits in `ready` until demanded; honour a demand made earlier.
      if (instance.demanded) {
        startEagerRun(registry, instance);
        return true;
      }
      return false;
    case EXECUTION_MODES.AT_WILL:
      enqueuePending(registry, instance, INSTANCE_STATES.POOLED);
      return true;
    case EXECUTION_MODES.SCHEDULED:
      enqueuePending(registry, instance, INSTANCE_STATES.DEFERRED);
      return true;
    default:
      return false;
  }
}

// ─── Execution modes: lazy / at_will / scheduled (slice 7) ─────────────────
//
// `eager` runs as soon as it is ready (handled by maybeAutoStart). The other
// three modes defer execution and are driven through this section:
//
//   - lazy      : stays in `ready`; runs only when its result is demanded via
//                 `demandResult`, after which it behaves exactly like eager.
//   - at_will   : sits in the `pooled` pending pool ranked by priority; runs
//                 when `serviceScheduler` is told the system has `slack`.
//   - scheduled : sits in the `deferred` pending pool; `serviceScheduler`
//                 promotes it to an eager run once it has waited longer than the
//                 predicted execution time (mean + 2×stddev of the actionpot's
//                 `executionHistory`), and otherwise drains ahead of at_will
//                 under slack.
//
// Time is read exclusively through `registry.clock` so tests can simulate the
// passage of time, and `serviceScheduler` is the injectable "tick".

/**
 * Adds an instance to the pending pool and moves it into the given waiting
 * state (`pooled` for at_will, `deferred` for scheduled). Records the enqueue
 * time from `registry.clock` so the scheduled mode can measure how long it has
 * waited. Idempotent: an instance already in the pool is not duplicated.
 *
 * @param {Object} registry
 * @param {Object} instance
 * @param {string} waitState `INSTANCE_STATES.POOLED` or `.DEFERRED`.
 * @returns {Object} The instance.
 */
function enqueuePending(registry, instance, waitState) {
  transitionInstance(instance, waitState);
  instance.enqueuedAt = registry.clock();
  if (!registry.pending.includes(instance)) {
    registry.pending.push(instance);
  }
  return instance;
}

/**
 * Removes an instance from the pending pool, if present. Idempotent and safe to
 * call for instances that were never pooled (eager / on-demand runs).
 *
 * @param {Object} registry
 * @param {Object} instance
 * @returns {boolean} Whether the instance was in the pool.
 */
function removeFromPending(registry, instance) {
  if (!registry || !Array.isArray(registry.pending)) return false;
  const i = registry.pending.indexOf(instance);
  if (i < 0) return false;
  registry.pending.splice(i, 1);
  return true;
}

/**
 * Returns a snapshot (shallow copy) of the registry's pending pool — the
 * `pooled` (at_will) and `deferred` (scheduled) instances waiting to run.
 *
 * @param {Object} registry
 * @returns {Object[]} A copy of the pending instances.
 */
export function getPendingInstances(registry) {
  if (!registry || !Array.isArray(registry.pending)) return [];
  return registry.pending.slice();
}

/**
 * Predicted execution time for an actionpot, in the same units as its recorded
 * `executionHistory` durations: the mean plus two population standard
 * deviations (mean + 2×stddev). Used by the `scheduled` mode as the threshold
 * past which a waiting instance is promoted to an eager run.
 *
 * @param {Object} def The actionpot definition.
 * @returns {number|null} The predicted duration, or `null` when there is no
 *          history to predict from.
 */
export function predictedExecutionTime(def) {
  const history = (def && Array.isArray(def.executionHistory)) ? def.executionHistory : [];
  if (history.length === 0) return null;
  const n = history.length;
  const mean = history.reduce((a, b) => a + b, 0) / n;
  const variance = history.reduce((a, b) => a + (b - mean) * (b - mean), 0) / n;
  const stddev = Math.sqrt(variance);
  return mean + 2 * stddev;
}

/**
 * Sets the scheduling priority of an instance (higher runs first within the
 * at_will pool and as a cross-mode tie-break under slack). Valid while the
 * instance is still waiting or ready; throws once it is running or terminal.
 *
 * @param {Object} registry
 * @param {(Object|number)} instanceOrId
 * @param {number} priority A finite number.
 * @returns {Object} The instance.
 */
export function setInstancePriority(registry, instanceOrId, priority) {
  const { instance } = resolveInstanceAndDef(registry, instanceOrId);
  if (typeof priority !== 'number' || !Number.isFinite(priority)) {
    throw new Error('setInstancePriority: priority must be a finite number');
  }
  if (instance.state === INSTANCE_STATES.RUNNING ||
      instance.state === INSTANCE_STATES.DONE ||
      instance.state === INSTANCE_STATES.CANCELLED) {
    throw new Error('setInstancePriority: cannot change priority of a "' + instance.state + '" instance');
  }
  instance.priority = priority;
  return instance;
}

/**
 * Declares that some entity needs an instance's result. This is the trigger for
 * the `lazy` mode and a priority boost for the deferred modes:
 *
 *   - `lazy` + `ready`            : runs the instance immediately (eager) and
 *                                   returns the run promise.
 *   - `lazy` not yet ready        : records the demand so the instance runs as
 *                                   soon as its params are satisfied.
 *   - `pooled` / `deferred`       : records the demand, which raises the
 *                                   instance's effective priority in the pool
 *                                   (it does not bypass the scheduler).
 *   - `running` / `done`          : returns the existing run promise / result.
 *
 * @param {Object} registry
 * @param {(Object|number)} instanceOrId
 * @returns {Promise<Object>|null} The run promise when a run is in flight or was
 *          started, otherwise `null` (the demand is recorded for later).
 */
export function demandResult(registry, instanceOrId) {
  const { instance, def } = resolveInstanceAndDef(registry, instanceOrId);
  instance.demanded = true;

  switch (instance.state) {
    case INSTANCE_STATES.DONE:
      return instance.runPromise || Promise.resolve(instance);
    case INSTANCE_STATES.RUNNING:
      return instance.runPromise;
    case INSTANCE_STATES.READY: {
      // Lazy (and any ready instance still awaiting a result) runs on demand.
      const strategy = getPreferredStrategy(registry, instance);
      if (!strategy || strategy.kind !== STRATEGY_KINDS.JS) return null;
      // eager actionpots would already be running; for the rest, run now.
      if (def.defaultMode === EXECUTION_MODES.EAGER) return instance.runPromise;
      return startEagerRun(registry, instance);
    }
    case INSTANCE_STATES.POOLED:
    case INSTANCE_STATES.DEFERRED:
      // Demand noted; the scheduler will favour this instance via its raised
      // effective priority. No immediate run.
      return instance.runPromise;
    default:
      // created / collecting_params: demand recorded; runs once ready.
      return null;
  }
}

/**
 * Comparator ordering the pending pool for slack-based draining. Lower sorts
 * first (runs sooner):
 *   1. mode rank — `deferred` (scheduled) before `pooled` (at_will);
 *   2. demanded instances before non-demanded;
 *   3. higher `priority` first;
 *   4. earlier `enqueuedAt` first (FIFO tie-break).
 *
 * @param {Object} a
 * @param {Object} b
 * @returns {number}
 */
function comparePendingPriority(a, b) {
  const rank = inst => (inst.state === INSTANCE_STATES.DEFERRED ? 0 : 1);
  if (rank(a) !== rank(b)) return rank(a) - rank(b);
  if (a.demanded !== b.demanded) return a.demanded ? -1 : 1;
  if (a.priority !== b.priority) return b.priority - a.priority;
  return (a.enqueuedAt || 0) - (b.enqueuedAt || 0);
}

/**
 * The scheduler "tick": services the pending pool. Two phases:
 *
 *   1. Time-based promotion (always, slack-independent): every `deferred`
 *      (scheduled) instance whose wait (`now - enqueuedAt`) has reached its
 *      actionpot's predicted execution time (mean + 2×stddev) is promoted to an
 *      eager run.
 *   2. Slack-based draining: when `options.slack` is truthy, the remaining
 *      pending instances are run in priority order (scheduled ahead of at_will)
 *      up to `options.max` runs.
 *
 * The pool is pruned of any entries that are no longer waiting (e.g. cancelled).
 *
 * @param {Object} registry
 * @param {Object} [options]
 * @param {(boolean|Function)} [options.slack=false] Whether the system has spare
 *        capacity (the injectable convenience signal). May be a function.
 * @param {number} [options.now] Override for the current time; defaults to
 *        `registry.clock()`.
 * @param {number} [options.max=Infinity] Maximum number of instances to start.
 * @returns {Object[]} The instances started by this tick (promotions first).
 */
export function serviceScheduler(registry, options) {
  if (!registry || !Array.isArray(registry.pending)) {
    throw new Error('serviceScheduler: invalid actionpot registry');
  }
  const opts = options || {};
  const now = (opts.now != null) ? opts.now : registry.clock();
  const max = (typeof opts.max === 'number' && opts.max >= 0) ? opts.max : Infinity;
  const slack = (typeof opts.slack === 'function') ? !!opts.slack() : !!opts.slack;

  // Prune stale entries: only genuinely-waiting instances belong in the pool.
  registry.pending = registry.pending.filter(
    inst => inst.state === INSTANCE_STATES.POOLED || inst.state === INSTANCE_STATES.DEFERRED
  );

  const started = [];

  // Phase 1 — time-based promotion of scheduled (deferred) instances.
  for (const instance of registry.pending.slice()) {
    if (started.length >= max) break;
    if (instance.state !== INSTANCE_STATES.DEFERRED) continue;
    const def = registry.actionpots.get(instance.actionpot_id);
    if (!def) continue;
    const threshold = predictedExecutionTime(def);
    if (threshold == null) continue;
    if ((now - (instance.enqueuedAt || 0)) >= threshold) {
      startEagerRun(registry, instance); // removeFromPending happens inside runInstance
      started.push(instance);
    }
  }

  // Phase 2 — slack-based draining in priority order.
  if (slack) {
    const ordered = registry.pending.slice().sort(comparePendingPriority);
    for (const instance of ordered) {
      if (started.length >= max) break;
      startEagerRun(registry, instance);
      started.push(instance);
    }
  }

  return started;
}

// ─── Simulated effects + accept + undo (slice 4) ───────────────────────────

/**
 * Module-level monotonic counter handing out unique effect ids across all
 * instances. Effects live on `instance.effects`, but a globally-unique id keeps
 * them easy to reference (e.g. when undoing a specific effect).
 */
let EFFECT_SEQ = 0;

/**
 * Normalises an effect's execution `btime` into the `{ since, until }` shape the
 * DataPot `setOp` primitive expects. Accepts, in order of precedence:
 *   - `spec.btime`         : a ready `{ since, until }` object (used verbatim);
 *   - `spec.executionTime` : an ISO datetime string, a `Date`, or epoch ms —
 *                            interpreted as the moment the effect becomes valid,
 *                            i.e. `{ since: <ISO>, until: null }` (valid from
 *                            the execution time onward);
 *   - neither              : defaults to "now" (`{ since: <ISO now>, until:
 *                            null }`).
 * The resolved object is stored on the effect and reused unchanged by both
 * accept and undo, guaranteeing undo lands on the SAME btime.
 *
 * @param {Object} spec
 * @returns {{ since: (string|null), until: (string|null) }}
 */
function resolveEffectBtime(spec) {
  if (spec && spec.btime != null) {
    if (typeof spec.btime !== 'object' || Array.isArray(spec.btime)) {
      throw new Error('effect: btime must be an object { since, until }');
    }
    return spec.btime;
  }
  let iso;
  const t = spec ? spec.executionTime : undefined;
  if (t == null) {
    iso = new Date().toISOString();
  } else if (t instanceof Date) {
    iso = t.toISOString();
  } else if (typeof t === 'number' && Number.isFinite(t)) {
    iso = new Date(t).toISOString();
  } else if (typeof t === 'string' && t !== '') {
    iso = t;
  } else {
    throw new Error('effect: executionTime must be an ISO string, a Date or epoch ms');
  }
  return { since: iso, until: null };
}

/**
 * Declares a simulated side effect from within a running strategy (exposed as
 * `ctx.effect(spec)`). The effect is **buffered, not applied**: the live DataPot
 * op-log is not touched until {@link acceptEffects}. The current live value is
 * read from the bound DataPot registry (if any) and stored as `previousValue`
 * so the effect can later be undone.
 *
 * @param {Object} registry  Actionpot registry (for the bound DataPot registry).
 * @param {Object} instance  The running instance.
 * @param {Object} spec
 * @param {string|number} spec.relation   Target relation.
 * @param {string|number} spec.record     Target record.
 * @param {string} spec.attribute         Target attribute.
 * @param {*} spec.value                  The new value (required key; `null` is
 *                                        an explicit value, `undefined` is not).
 * @param {Object} [spec.btime]           `{ since, until }` execution btime.
 * @param {(string|Date|number)} [spec.executionTime] Alternative to `btime`.
 * @param {Object} [spec.attributeFlags={datapot_temporal:true}] Flag bag passed
 *        to `setOp`; must enable a temporal `set` because effects carry a btime.
 * @param {*} [spec.actor=null]           Actor recorded on the eventual op.
 * @returns {Object} The buffered effect record.
 */
function declareEffect(registry, instance, spec) {
  if (instance.state !== INSTANCE_STATES.RUNNING) {
    throw new Error('effect: side effects can only be declared while the instance is running');
  }
  if (!spec || typeof spec !== 'object') {
    throw new Error('effect: spec required');
  }
  if (spec.relation == null || spec.relation === '') {
    throw new Error('effect: spec.relation is required');
  }
  if (spec.record == null || spec.record === '') {
    throw new Error('effect: spec.record is required');
  }
  if (spec.attribute == null || spec.attribute === '') {
    throw new Error('effect: spec.attribute is required');
  }
  if (!('value' in spec)) {
    throw new Error('effect: spec.value is required (use null to set explicitly to null)');
  }
  const btime = resolveEffectBtime(spec);
  const attributeFlags = (spec.attributeFlags && typeof spec.attributeFlags === 'object')
    ? spec.attributeFlags
    : { datapot_temporal: true };

  // Capture the previous live value (a READ; the simulation must not write).
  // `undefined` means either no DataPot registry is bound or the datapot has no
  // prior `set` — both surface as "no previous value" (undo then clears to null).
  let previousValue;
  const dpReg = registry ? registry.datapotRegistry : null;
  if (dpReg && dpReg.logs instanceof Map) {
    const log = getRelationLog(dpReg, spec.relation);
    previousValue = log ? getLatestValue(log, spec.record, spec.attribute) : undefined;
  }

  const effect = {
    id: --EFFECT_SEQ,
    instance_id: instance.id,
    relation: spec.relation,
    record: spec.record,
    attribute: spec.attribute,
    value: spec.value,
    previousValue,
    hadPreviousValue: previousValue !== undefined,
    btime,
    attributeFlags,
    actor: spec.actor === undefined ? null : spec.actor,
    applied: false,
    appliedOpId: null,
    undone: false,
    undoOpId: null
  };
  instance.effects.push(effect);
  return effect;
}

/**
 * Returns a shallow copy of the effects buffered on an instance, in declaration
 * order.
 *
 * @param {Object} instance
 * @returns {Object[]}
 */
export function getEffects(instance) {
  if (!instance || !Array.isArray(instance.effects)) return [];
  return instance.effects.slice();
}

/**
 * Returns the effects on an instance that have not yet been applied (accepted).
 *
 * @param {Object} instance
 * @returns {Object[]}
 */
export function getPendingEffects(instance) {
  if (!instance || !Array.isArray(instance.effects)) return [];
  return instance.effects.filter(e => !e.applied);
}

/**
 * Resolves the DataPot registry to use for a write (accept/undo): an explicitly
 * passed one takes precedence over the registry bound via
 * {@link bindDatapotRegistry}.
 *
 * @param {Object} registry
 * @param {Object} [options]
 * @param {string} verb For the error message (e.g. "acceptEffects").
 * @returns {Object}
 */
function resolveDatapotRegistry(registry, options, verb) {
  const dpReg = (options && options.datapotRegistry) || (registry && registry.datapotRegistry);
  if (!dpReg || !(dpReg.logs instanceof Map)) {
    throw new Error(verb + ': a datapot registry is required (bind one or pass options.datapotRegistry)');
  }
  return dpReg;
}

/**
 * Accepts an instance's pending effects, materialising each as a `set` op on the
 * DataPot op-log (via the existing `setOp` primitive) with the effect's
 * execution `btime`. Effects already applied are skipped, so accept is
 * idempotent (calling it again applies only effects declared since). The live
 * op-log is only ever touched here — never during execution.
 *
 * @param {Object} registry            Actionpot registry.
 * @param {(Object|number)} instanceOrId
 * @param {Object} [options]
 * @param {Object} [options.datapotRegistry] Overrides the bound registry.
 * @returns {Object[]} The effects applied by this call (each now carries
 *          `applied:true` and its `appliedOpId`).
 */
export function acceptEffects(registry, instanceOrId, options) {
  const { instance } = resolveInstanceAndDef(registry, instanceOrId);
  const dpReg = resolveDatapotRegistry(registry, options, 'acceptEffects');
  const applied = [];
  for (const effect of instance.effects) {
    if (effect.applied) continue;
    const log = getOrCreateRelationLog(dpReg, effect.relation);
    const op = setOp(log, {
      datapot_ref: makeDatapotRef(effect.relation, effect.record, effect.attribute),
      attributeFlags: effect.attributeFlags,
      btime: effect.btime,
      value: effect.value,
      actor: effect.actor
    });
    effect.applied = true;
    effect.appliedOpId = op.id;
    applied.push(effect);
  }
  return applied;
}

/**
 * Undoes a previously applied effect by emitting a NEW `set` op carrying the
 * effect's `previousValue` at the SAME `btime` (not a transactional rollback),
 * per the fixed direction. When the effect had no previous value (no DataPot
 * registry at declaration, or the datapot had no prior `set`) the undo clears
 * the value to `null`.
 *
 * @param {Object} registry            Actionpot registry.
 * @param {(Object|number)} instanceOrId
 * @param {number} effectId            The id of an applied effect on the instance.
 * @param {Object} [options]
 * @param {Object} [options.datapotRegistry] Overrides the bound registry.
 * @returns {Object} The undo `set` op recorded on the DataPot op-log.
 */
export function undoEffect(registry, instanceOrId, effectId, options) {
  const { instance } = resolveInstanceAndDef(registry, instanceOrId);
  const effect = Array.isArray(instance.effects)
    ? instance.effects.find(e => e.id === effectId)
    : undefined;
  if (!effect) {
    throw new Error('undoEffect: no effect with id ' + effectId + ' on this instance');
  }
  if (!effect.applied) {
    throw new Error('undoEffect: cannot undo an effect that has not been accepted');
  }
  if (effect.undone) {
    throw new Error('undoEffect: effect ' + effectId + ' has already been undone');
  }
  const dpReg = resolveDatapotRegistry(registry, options, 'undoEffect');
  const log = getOrCreateRelationLog(dpReg, effect.relation);
  const op = setOp(log, {
    datapot_ref: makeDatapotRef(effect.relation, effect.record, effect.attribute),
    attributeFlags: effect.attributeFlags,
    btime: effect.btime,
    value: effect.hadPreviousValue ? effect.previousValue : null,
    actor: effect.actor
  });
  effect.undone = true;
  effect.undoOpId = op.id;
  return op;
}

// ─── Temporal datasets (slice 5) ───────────────────────────────────────────

/**
 * Module-level monotonic counter handing out unique dataset ids across all
 * instances. Datasets live on `instance.datasets`, but a globally-unique
 * (negative) id keeps them easy to reference and mirrors the unsynced-id
 * convention used elsewhere.
 */
let DATASET_SEQ = 0;

/**
 * Normalises a temporal reference instant into an ISO datetime string (or
 * `null`). Accepts an ISO string, a `Date`, epoch milliseconds, or
 * `null`/`undefined` (meaning "no reference" — the present / unbounded side).
 *
 * @param {(string|Date|number|null|undefined)} t
 * @param {string} field  Field name, used in error messages.
 * @returns {(string|null)}
 */
function normaliseTemporalInstant(t, field) {
  if (t == null) return null;
  if (t instanceof Date) {
    if (Number.isNaN(t.getTime())) {
      throw new Error('addDataset: ' + field + ' is an invalid Date');
    }
    return t.toISOString();
  }
  if (typeof t === 'number' && Number.isFinite(t)) {
    return new Date(t).toISOString();
  }
  if (typeof t === 'string' && t !== '') {
    if (Number.isNaN(Date.parse(t))) {
      throw new Error('addDataset: ' + field + ' must be a valid ISO datetime string');
    }
    return t;
  }
  throw new Error('addDataset: ' + field + ' must be an ISO string, a Date, epoch ms or null');
}

/**
 * Resolves the scalar value of a `time_block` list at a single validity
 * (`btime`) instant. Blocks are half-open `[since, until)` intervals carrying a
 * value; a `null` endpoint denotes the unbounded side. When `btimeInstant` is
 * `null`/`undefined`, the value of the latest validity block (the one whose
 * `until` is unbounded, i.e. the last block) is returned — the "current"
 * validity. Returns `undefined` when no block covers the instant.
 *
 * @param {{ since:(string|null), until:(string|null), value:* }[]} blocks
 * @param {(string|null)} btimeInstant
 * @returns {*}
 */
function valueAtBtimeInstant(blocks, btimeInstant) {
  if (!Array.isArray(blocks) || blocks.length === 0) return undefined;
  if (btimeInstant == null) {
    return blocks[blocks.length - 1].value;
  }
  const t = Date.parse(btimeInstant);
  for (const b of blocks) {
    const since = b.since == null ? -Infinity : Date.parse(b.since);
    const until = b.until == null ? Infinity : Date.parse(b.until);
    if (t >= since && t < until) return b.value;
  }
  return undefined;
}

/**
 * Throws unless an instance is in a state where datasets may still be bound
 * (created / collecting_params / ready). Datasets are execution *inputs* (like
 * params): once an instance is running or terminal, its dataset bindings are
 * frozen.
 *
 * @param {Object} instance
 */
function assertDatasetsMutable(instance) {
  const s = instance.state;
  if (s !== INSTANCE_STATES.CREATED
    && s !== INSTANCE_STATES.COLLECTING_PARAMS
    && s !== INSTANCE_STATES.READY) {
    throw new Error('addDataset: cannot bind datasets while instance is "' + s + '"');
  }
}

/**
 * Binds a temporal dataset to an instance. A dataset names an **entity**
 * (relation) the strategy will read during execution, pinned to a **temporal
 * reference**:
 *   - `atime` : an ISO instant (or `Date` / epoch ms / `null`). The read
 *               time-travels — the op-log is reconstructed as it was visible at
 *               that `atime` (DataPot `as_of_atime`). `null` reads the present.
 *   - `btime` : an ISO instant (or `Date` / epoch ms / `null`). The validity
 *               instant the scalar value is read at. `null` reads the latest
 *               validity ("now").
 * Dataset names are unique per instance; an absent/empty `name` defaults to the
 * entity name. Returns the stored dataset record (carrying a negative id).
 *
 * @param {Object} registry              Actionpot registry.
 * @param {(Object|number)} instanceOrId
 * @param {Object} spec
 * @param {string|number} spec.entity    Target relation (required).
 * @param {(string|Date|number|null)} [spec.atime]  As-of read instant.
 * @param {(string|Date|number|null)} [spec.btime]  Validity read instant.
 * @param {string} [spec.name]           Friendly name (defaults to entity).
 * @param {string} [spec.perspective='combined'] DataPot read perspective.
 * @returns {Object} The bound dataset record.
 */
export function addDataset(registry, instanceOrId, spec) {
  const { instance } = resolveInstanceAndDef(registry, instanceOrId);
  assertDatasetsMutable(instance);
  if (!spec || typeof spec !== 'object') {
    throw new Error('addDataset: spec required');
  }
  if (spec.entity == null || spec.entity === '') {
    throw new Error('addDataset: spec.entity is required');
  }
  const atime = normaliseTemporalInstant(spec.atime, 'atime');
  const btime = normaliseTemporalInstant(spec.btime, 'btime');
  const perspective = spec.perspective == null ? 'combined' : String(spec.perspective);
  const name = (spec.name == null || spec.name === '') ? String(spec.entity) : String(spec.name);
  if (instance.datasets.some(d => d.name === name)) {
    throw new Error('addDataset: duplicate dataset name "' + name + '" on this instance');
  }
  const dataset = {
    id: --DATASET_SEQ,
    instance_id: instance.id,
    name,
    entity: spec.entity,
    atime,
    btime,
    perspective
  };
  instance.datasets.push(dataset);
  return dataset;
}

/**
 * Returns a shallow copy of the datasets bound to an instance, in binding
 * order.
 *
 * @param {Object} instance
 * @returns {Object[]}
 */
export function getDatasets(instance) {
  if (!instance || !Array.isArray(instance.datasets)) return [];
  return instance.datasets.slice();
}

/**
 * Returns the dataset bound to an instance under `name`, or `undefined`.
 *
 * @param {Object} instance
 * @param {string} name
 * @returns {(Object|undefined)}
 */
export function getDataset(instance, name) {
  if (!instance || !Array.isArray(instance.datasets)) return undefined;
  return instance.datasets.find(d => d.name === name);
}

/**
 * Builds a temporal reader over a single dataset binding. The reader forwards
 * to the DataPot `getTimeBlocks` primitive applying the dataset's `atime` as
 * `as_of_atime` (time travel of the read), and resolves a scalar value at the
 * dataset's `btime` validity instant. All operations are **pure reads**; the
 * op-log is never mutated.
 *
 * The reader exposes:
 *   - `.get(record, attribute, options?)` — the scalar value at the temporal
 *     reference. `options.btime` overrides the dataset's `btime`;
 *     `options.perspective` overrides the dataset's perspective. For a
 *     `by_actor_believing` perspective, returns `{ objective, layers }` of
 *     scalar values.
 *   - `.getTimeBlocks(record, attribute, options?)` — the raw block list as of
 *     the dataset's `atime` (DataPot shape), with optional `atimeRange` /
 *     `btimeRange` / `perspective` overrides.
 *   - `.entity`, `.name`, `.atime`, `.btime`, `.perspective` — the binding.
 *
 * @param {Object} registry  Actionpot registry (for the bound DataPot registry).
 * @param {Object} dataset   A dataset record (from `addDataset`).
 * @param {Object} [options]
 * @param {Object} [options.datapotRegistry] Overrides the bound DataPot registry.
 * @returns {Object} The reader.
 */
export function makeDatasetReader(registry, dataset, options) {
  const dpReg = resolveDatapotRegistry(registry, options, 'makeDatasetReader');
  const log = getRelationLog(dpReg, dataset.entity) || null;
  const asOf = dataset.atime == null ? undefined : dataset.atime;
  return {
    entity: dataset.entity,
    name: dataset.name,
    atime: dataset.atime,
    btime: dataset.btime,
    perspective: dataset.perspective,
    getTimeBlocks(record, attribute, opts) {
      const o = opts || {};
      return getTimeBlocks(log, record, attribute, {
        as_of_atime: asOf,
        perspective: o.perspective || dataset.perspective,
        atimeRange: o.atimeRange,
        btimeRange: o.btimeRange
      });
    },
    get(record, attribute, opts) {
      const o = opts || {};
      const perspective = o.perspective || dataset.perspective;
      const blocks = getTimeBlocks(log, record, attribute, {
        as_of_atime: asOf,
        perspective
      });
      const btimeRef = ('btime' in o)
        ? normaliseTemporalInstant(o.btime, 'btime')
        : dataset.btime;
      if (perspective === 'by_actor_believing') {
        const out = { objective: valueAtBtimeInstant(blocks.objective, btimeRef), layers: {} };
        for (const actor of Object.keys(blocks.layers || {})) {
          out.layers[actor] = valueAtBtimeInstant(blocks.layers[actor], btimeRef);
        }
        return out;
      }
      return valueAtBtimeInstant(blocks, btimeRef);
    }
  };
}

/**
 * Resolves an instance's dataset by name into a temporal reader. Used both by
 * the execution context (`ctx.dataset(name)`) and externally
 * ({@link readDataset}). Throws when the named dataset is not bound.
 *
 * @param {Object} registry
 * @param {(Object|number)} instanceOrId
 * @param {string} name
 * @param {Object} [options]
 * @returns {Object} The reader.
 */
export function getDatasetReader(registry, instanceOrId, name, options) {
  const { instance } = resolveInstanceAndDef(registry, instanceOrId);
  const dataset = getDataset(instance, name);
  if (!dataset) {
    throw new Error('dataset: no dataset named "' + name + '" bound to this instance');
  }
  return makeDatasetReader(registry, dataset, options);
}

/**
 * Convenience read of a single (record, attribute) value from an instance's
 * named dataset at its temporal reference. Equivalent to
 * `getDatasetReader(...).get(record, attribute, options)`.
 *
 * @param {Object} registry
 * @param {(Object|number)} instanceOrId
 * @param {string} name
 * @param {string|number} record
 * @param {string} attribute
 * @param {Object} [options]
 * @returns {*}
 */
export function readDataset(registry, instanceOrId, name, record, attribute, options) {
  return getDatasetReader(registry, instanceOrId, name, options).get(record, attribute, options);
}

// ─── Pseudocode → AI strategy generation (slice 6, generate-only) ───────────

/**
 * Builds the natural-language prompt sent to the AI when generating code from a
 * pseudocode strategy. Combines the pseudocode text with the actionpot's name,
 * the strategy's target language/paradigm and any free-form caller context.
 *
 * @param {Object} def Actionpot definition (for its name + params).
 * @param {Object} source The pseudocode strategy whose text drives generation.
 * @param {Object} [context] Free-form extra context merged into the prompt.
 * @returns {string}
 */
export function buildPseudocodePrompt(def, source, context) {
  const lines = [];
  lines.push('Generate a ' + (source.language || 'JavaScript') + ' implementation for the following pseudocode.');
  if (def && def.name) lines.push('Actionpot: ' + def.name);
  if (source.paradigm) lines.push('Paradigm: ' + source.paradigm);
  if (Array.isArray(def && def.params) && def.params.length) {
    lines.push('Parameters: ' + def.params.map(p => (typeof p === 'string' ? p : p.name)).join(', '));
  }
  lines.push('Pseudocode:');
  lines.push(String(source.implementation));
  if (context && typeof context === 'object') {
    const extra = context.notes || context.description;
    if (extra) lines.push('Notes: ' + String(extra));
  }
  return lines.join('\n');
}

/**
 * Extracts the generated source code from whatever the AI caller returned.
 * Accepts a raw string, or the `/api/ai/analyze` answer shape
 * (`{ type:'answer', text }`), or a `{ code }` object. Strips a single fenced
 * code block (```lang … ```) when present so only the code body is stored.
 *
 * @param {*} aiResult
 * @returns {string}
 */
export function extractGeneratedCode(aiResult) {
  let raw;
  if (aiResult == null) {
    throw new Error('generateStrategyFromPseudocode: AI returned no result');
  } else if (typeof aiResult === 'string') {
    raw = aiResult;
  } else if (typeof aiResult.code === 'string') {
    raw = aiResult.code;
  } else if (typeof aiResult.text === 'string') {
    raw = aiResult.text;
  } else {
    throw new Error('generateStrategyFromPseudocode: could not extract code from the AI result');
  }
  raw = raw.trim();
  const fenced = raw.match(/^```[^\n]*\n([\s\S]*?)\n```$/);
  if (fenced) raw = fenced[1].trim();
  if (raw === '') {
    throw new Error('generateStrategyFromPseudocode: AI returned empty code');
  }
  return raw;
}

/**
 * Default AI caller: POSTs the prompt to the existing `/api/ai/analyze` route and
 * returns the parsed JSON answer. Kept separate (and injectable via
 * `options.ask`) so unit tests can mock the AI entirely without a network call.
 *
 * @param {Object} payload `{ question, relation, model }`.
 * @returns {Promise<Object>}
 */
async function defaultAiAsk(payload) {
  const response = await fetch('/api/ai/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question: payload.question,
      // The route requires a relation; pass the caller's or a minimal stub.
      relation: payload.relation || { columns: {}, items: [] },
      model: payload.model
    })
  });
  if (!response.ok) {
    throw new Error('generateStrategyFromPseudocode: AI request failed (' + response.status + ')');
  }
  return response.json();
}

/**
 * Sends a pseudocode strategy (plus context) to the AI and registers the code it
 * returns as a NEW strategy variant marked `generated:true`. Per the fixed
 * direction this is GENERATE-ONLY: the generated strategy is stored but NEVER
 * executed by `runInstance` (only `js` strategies run). The AI call is made
 * through `options.ask` when provided (so tests can mock it) and otherwise via
 * the `/api/ai/analyze` route.
 *
 * @param {Object} registry
 * @param {(Object|number)} actionpotOrId The definition (object) or its id.
 * @param {{id:(string|number),version:(string|number)}} sourceRef The pseudocode
 *        strategy to generate from.
 * @param {Object} [options]
 * @param {Function} [options.ask] Async AI caller `(payload) => Promise<result>`;
 *        defaults to a `/api/ai/analyze` fetch. Mock this in tests.
 * @param {(string|number)} [options.version] Version for the generated variant
 *        (defaults to `"<sourceVersion>+ai"`).
 * @param {string} [options.language] Override the generated strategy's language.
 * @param {Object} [options.context] Extra context folded into the prompt.
 * @param {string} [options.model] AI model id forwarded to the caller.
 * @returns {Promise<Object>} The newly-registered generated strategy.
 */
export async function generateStrategyFromPseudocode(registry, actionpotOrId, sourceRef, options) {
  const def = (actionpotOrId && typeof actionpotOrId === 'object' && Array.isArray(actionpotOrId.strategies))
    ? actionpotOrId
    : getActionpot(registry, actionpotOrId);
  if (!def) {
    throw new Error('generateStrategyFromPseudocode: unknown actionpot');
  }
  if (!sourceRef || sourceRef.id == null || sourceRef.version == null) {
    throw new Error('generateStrategyFromPseudocode: sourceRef { id, version } is required');
  }
  const source = getStrategy(def, sourceRef.id, sourceRef.version);
  if (!source) {
    throw new Error('generateStrategyFromPseudocode: no strategy (id "' + sourceRef.id + '", version "' + sourceRef.version + '")');
  }
  if (source.kind !== STRATEGY_KINDS.PSEUDOCODE) {
    throw new Error('generateStrategyFromPseudocode: source must be a "pseudocode" strategy (is "' + source.kind + '")');
  }

  const opts = options || {};
  const ask = typeof opts.ask === 'function' ? opts.ask : defaultAiAsk;
  const question = buildPseudocodePrompt(def, source, opts.context);
  const aiResult = await ask({ question, relation: opts.relation, model: opts.model });
  const code = extractGeneratedCode(aiResult);

  const version = opts.version == null ? String(source.version) + '+ai' : opts.version;
  const strategy = addStrategy(def, {
    id: source.id,
    version,
    paradigm: source.paradigm,
    language: opts.language == null ? (source.language || 'js') : opts.language,
    kind: STRATEGY_KINDS.GENERATED,
    implementation: code,
    selectionHint: null
  });
  strategy.generated = true;
  strategy.generatedFrom = { id: source.id, version: source.version };
  return strategy;
}
