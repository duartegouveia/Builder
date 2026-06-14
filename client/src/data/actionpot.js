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
// What is intentionally NOT here yet:
//   * No state-machine transitions (slice 2).
//   * No strategy execution (slice 3+).
//   * No effects/undo, temporal datasets, lazy/at-will/scheduled modes, AI
//     generation (later slices).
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
 * Instance lifecycle states. This slice fixes only the initial state
 * (`created`); the full state machine (transitions, running/produced/accepted,
 * etc.) is introduced in slice 2.
 */
export const INSTANCE_STATES = Object.freeze({
  CREATED: 'created'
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
    datasets: [],
    effects: [],
    results: [],
    subscribers: [],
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
