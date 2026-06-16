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
// What is intentionally NOT here yet:
//   * No effects/undo (slice 4): strategies only produce results, they do not
//     mutate data.
//   * No temporal datasets, lazy/at-will/scheduled modes, AI generation (later
//     slices).
//   * No UI / i18n.
//   * No server/Postgres persistence (stays in memory, like the DataPots).

import { createNegativeIdAllocator } from './datapot.js';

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
 */
export const STRATEGY_KINDS = Object.freeze({
  JS: 'js',
  PSEUDOCODE: 'pseudocode'
});

/**
 * @constant {Set<string>} STRATEGY_KIND_VALUES
 * Set view of `STRATEGY_KINDS` for fast membership checks.
 */
export const STRATEGY_KIND_VALUES = new Set(Object.values(STRATEGY_KINDS));

/**
 * @constant {Object} INSTANCE_STATES
 * Instance lifecycle states (slice 2 — explicit state machine).
 *   - `created`           : freshly created, no params collected yet.
 *   - `collecting_params` : accumulating params, minimum not yet satisfied.
 *   - `ready`             : minimal/required params satisfied, can start.
 *   - `running`           : strategy is executing (reserved for slice 3).
 *   - `done`              : execution finished (terminal; reserved for slice 3).
 *   - `cancelled`         : abandoned (terminal).
 * The waiting states for non-eager execution modes are intentionally left for
 * the execution-modes slice.
 */
export const INSTANCE_STATES = Object.freeze({
  CREATED: 'created',
  COLLECTING_PARAMS: 'collecting_params',
  READY: 'ready',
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
 * @constant {Object} INSTANCE_TRANSITIONS
 * Adjacency map of allowed state transitions. A state mapping to an empty array
 * is terminal. Self-transitions are not listed (they are no-ops, never errors,
 * handled by the auto-state refresh which only transitions on an actual change).
 *
 * Allowed edges:
 *   created            → collecting_params | ready | cancelled
 *   collecting_params  → ready | cancelled
 *   ready              → collecting_params | running | cancelled
 *   running            → done | cancelled
 *   done               → (terminal)
 *   cancelled          → (terminal)
 *
 * `created → ready` covers actionpots with no required params (minimums are
 * already satisfied at creation). `ready → collecting_params` covers a required
 * param being cleared after the instance was already ready. `ready → running`
 * is reserved for the execution slice.
 */
export const INSTANCE_TRANSITIONS = Object.freeze({
  created: ['collecting_params', 'ready', 'cancelled'],
  collecting_params: ['ready', 'cancelled'],
  ready: ['collecting_params', 'running', 'cancelled'],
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
    throw new Error('addStrategy: a "pseudocode" strategy requires a non-empty string implementation');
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
    createdAt: new Date().toISOString()
  };
}

/**
 * Creates an empty global registry holding all actionpot definitions and all
 * instances, each with its own negative-id allocator (mirroring the DataPots'
 * unsynced-id convention). The registry is what the rest of the engine
 * interacts with.
 *
 * @returns {Object} `{ actionpots, instances, actionpotIdAlloc, instanceIdAlloc }`.
 */
export function createActionpotRegistry() {
  return {
    actionpots: new Map(),
    instances: new Map(),
    actionpotIdAlloc: createNegativeIdAllocator(),
    instanceIdAlloc: createNegativeIdAllocator()
  };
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
    maybeEagerStart(registry, def, instance);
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
      maybeEagerStart(registry, def, instance);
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
function makeExecutionContext(instance) {
  return {
    params: getInstanceParams(instance),
    emit(value, meta) { return emitResult(instance, value, meta); }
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
 * @param {Object} registry
 * @param {(Object|number)} instanceOrId
 * @returns {Promise<Object>} Resolves to the instance once `done`; rejects (and
 *          records `instance.runError`) if the strategy throws.
 */
export function runInstance(registry, instanceOrId) {
  const { instance, def } = resolveInstanceAndDef(registry, instanceOrId);
  if (instance.state !== INSTANCE_STATES.READY) {
    throw new Error('runInstance: instance must be "ready" to run (is "' + instance.state + '")');
  }
  const strategy = getPreferredStrategy(registry, instance);
  if (!strategy) {
    throw new Error('runInstance: no eligible strategy to run');
  }
  if (strategy.kind !== STRATEGY_KINDS.JS) {
    throw new Error('runInstance: only "js" strategies execute (preferred strategy is "' + strategy.kind + '")');
  }

  // Synchronous guard transition so a re-entrant call cannot double-run.
  transitionInstance(instance, INSTANCE_STATES.RUNNING);
  instance.runError = null;
  const start = nowMs();
  const ctx = makeExecutionContext(instance);

  const promise = (async () => {
    let error = null;
    try {
      await strategy.implementation(ctx.params, ctx);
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
 * Auto-starts an instance when its actionpot's `defaultMode` is `eager` and it
 * is `ready` with a runnable `js` strategy. Used by `createInstance` and the
 * param-change refresh so eager actionpots execute as soon as their minimal
 * params are satisfied. The run is fire-and-forget from the caller's point of
 * view (the promise is stored on `instance.runPromise`); a rejection is captured
 * on `instance.runError` rather than surfacing as an unhandled rejection.
 *
 * @param {Object} registry
 * @param {Object} def
 * @param {Object} instance
 * @returns {boolean} Whether a run was started.
 */
function maybeEagerStart(registry, def, instance) {
  if (def.defaultMode !== EXECUTION_MODES.EAGER) return false;
  if (instance.state !== INSTANCE_STATES.READY) return false;
  const strategy = getPreferredStrategy(registry, instance);
  if (!strategy || strategy.kind !== STRATEGY_KINDS.JS) return false;
  const promise = runInstance(registry, instance);
  // Swallow rejections here; the error is already recorded on instance.runError
  // and remains awaitable via instance.runPromise for callers that care.
  promise.catch(() => {});
  return true;
}
