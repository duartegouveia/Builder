// ─── Structurepot — Engine (sets / dimensions / edges + temporal) ──────────
// In-memory engine for the structurepots
// (.local/tasks/task-767.md, docs/structurepot-engine-master-plan.md).
//
// A structurepot generalises the mathematical notion of a relation: instead of
// linking elements of two sets with a fixed cardinality, it declares which
// *sets* participate (whole relations/entities OR a specific text_options/
// color_options set) and which *dimensions* (edge classes) connect them, with
// "from"/"to" allowed sets, a symmetry flag and min/max cardinality per side.
// Concrete edges are stored as rows of an ordinary relation through two
// from/to pointer attributes; their endpoints are read with the association/
// pointer tuple accessors (never by fixed index). Because nodes and edges are
// relations, they inherit the DataPot temporal layer, and the creation/deletion
// of edge rows yields a structural time axis that lets the structure be
// reconstructed and animated ("film").
//
// This module is the engine ONLY (pure data + logic). It depends on the
// existing primitives (associations/pointers/options/DataPot) and does NOT
// duplicate them. Visualisation lives in client/src/views/structurepot-view.js.
//
// Persistence stays in memory: negative ids for everything not yet synced,
// reusing datapot.js's createNegativeIdAllocator.

import { createNegativeIdAllocator } from './datapot.js';
import {
  isAssociationAtt,
  getAssociationColumnIndices,
} from '../core/associations.js';
import { isPointerAtt } from '../core/pointers.js';
import { SEVERITY } from '../core/field-validation.js';

// ─── Dependency injection ──────────────────────────────────────────────────

let _deps = {};

/**
 * Injects external dependencies so the engine can resolve set elements without
 * importing the global state directly (and so it stays testable under node).
 *
 * @param {Object} deps
 * @param {Object} [deps.all_entities]   Map entity name → entity JSON definition.
 * @param {Function} [deps.getResolvedOptions]  (att) → { key: label } map.
 * @param {Function} [deps.loadOptionsFromSource] (att) → { options, colors }.
 */
export function setStructurepotDeps(deps) {
  _deps = deps || {};
}

/** @returns {Object} Injected entity registry (empty object when absent). */
function getAllEntities() {
  return _deps.all_entities || {};
}

// ─── Constants ─────────────────────────────────────────────────────────────

/**
 * @constant {Object} SET_KINDS
 * The two kinds of node-set a structurepot can declare:
 *   - `relation` : a whole entity/relation; its elements are the records.
 *   - `options`  : a specific text_options/color_options set; its elements are
 *                  the option keys.
 */
export const SET_KINDS = Object.freeze({
  RELATION: 'relation',
  OPTIONS: 'options',
});

/** @constant {Set<string>} Set view of SET_KINDS for membership checks. */
export const SET_KIND_VALUES = new Set(Object.values(SET_KINDS));

/**
 * @constant {Object} EDGE_SIDES
 * The two sides of a dimension: the origin ("from"/"de") and the destination
 * ("to"/"para").
 */
export const EDGE_SIDES = Object.freeze({ FROM: 'from', TO: 'to' });

/**
 * @constant {Object} STRUCTUREPOT_ISSUE_CODES
 * Stable codes for constraint-violation issues (paired with a SEVERITY and an
 * i18n message key by callers).
 */
export const STRUCTUREPOT_ISSUE_CODES = Object.freeze({
  FROM_NOT_IN_SET: 'from_not_in_set',
  TO_NOT_IN_SET: 'to_not_in_set',
  FROM_CARD_MIN: 'from_card_min',
  FROM_CARD_MAX: 'from_card_max',
  TO_CARD_MIN: 'to_card_min',
  TO_CARD_MAX: 'to_card_max',
  FROM_MUST_BE_EMPTY: 'from_must_be_empty',
  TO_MUST_BE_EMPTY: 'to_must_be_empty',
});

// ─── Sets ──────────────────────────────────────────────────────────────────

/**
 * Builds a stable string key identifying a set, used for de-duplication within a
 * structurepot and for dimension "from"/"to" references.
 *
 * @param {Object} set A set spec/object (kind + entity / source / options).
 * @returns {string}
 */
export function setKey(set) {
  if (!set || typeof set !== 'object') return '';
  if (set.kind === SET_KINDS.RELATION) {
    return 'relation\u0000' + String(set.entity);
  }
  if (set.kind === SET_KINDS.OPTIONS) {
    if (set.source && set.source.entity != null && set.source.name != null) {
      return 'options\u0000' + String(set.source.entity) + '\u0000' + String(set.source.name);
    }
    return 'options\u0000inline\u0000' + String(set.name || '');
  }
  return String(set.kind);
}

/**
 * Validates and normalises a set spec. A set is either a whole relation/entity
 * (`{ kind:'relation', entity }`) or a specific options set
 * (`{ kind:'options', source:{ entity, name } }` or
 * `{ kind:'options', name, options:{…} }` for an inline set).
 *
 * @param {Object} spec
 * @returns {Object} Normalised set object (id is `null` until registered).
 */
export function createSet(spec) {
  if (!spec || typeof spec !== 'object') {
    throw new Error('createSet: spec required');
  }
  if (!SET_KIND_VALUES.has(spec.kind)) {
    throw new Error('createSet: unknown set kind "' + spec.kind + '"');
  }
  if (spec.kind === SET_KINDS.RELATION) {
    if (spec.entity == null || spec.entity === '') {
      throw new Error('createSet: a relation set requires an entity');
    }
    return {
      id: null,
      kind: SET_KINDS.RELATION,
      entity: String(spec.entity),
      label: spec.label == null ? String(spec.entity) : String(spec.label),
    };
  }
  // options
  const hasSource = spec.source && spec.source.entity != null && spec.source.name != null;
  const hasInline = spec.options && typeof spec.options === 'object';
  if (!hasSource && !hasInline) {
    throw new Error('createSet: an options set requires a source {entity,name} or inline options');
  }
  const out = {
    id: null,
    kind: SET_KINDS.OPTIONS,
    name: spec.name == null ? (hasSource ? String(spec.source.name) : '') : String(spec.name),
    source: hasSource ? { entity: String(spec.source.entity), name: String(spec.source.name) } : null,
    options: hasInline ? { ...spec.options } : null,
    label: spec.label == null ? '' : String(spec.label),
  };
  if (!out.label) out.label = out.name || (hasSource ? out.source.name : '');
  return out;
}

/**
 * Resolves the elements (nodes) of a set as `{ id, label }` pairs.
 *   - relation sets → one element per record (id from the entity's id column).
 *   - options sets  → one element per option key (id = key, label = display).
 * Returns an empty array when the set cannot be resolved (unknown entity, etc.).
 *
 * @param {Object} set A normalised set object.
 * @returns {{id:(string|number), label:string}[]}
 */
export function resolveSetElements(set) {
  if (!set || typeof set !== 'object') return [];
  if (set.kind === SET_KINDS.RELATION) {
    const entityJson = getAllEntities()[set.entity];
    if (!entityJson || !entityJson.columns || !Array.isArray(entityJson.items)) return [];
    const colNames = Object.keys(entityJson.columns);
    const idIdx = findIdColumnIndex(entityJson);
    if (idIdx < 0) return [];
    const labelIdx = findLabelColumnIndex(entityJson, idIdx);
    return entityJson.items
      .map((row) => {
        const id = row[idIdx];
        if (id == null || String(id) === '') return null;
        let label = labelIdx >= 0 && row[labelIdx] != null ? String(row[labelIdx]) : String(id);
        return { id, label };
      })
      .filter(Boolean);
  }
  if (set.kind === SET_KINDS.OPTIONS) {
    const opts = resolveSetOptions(set);
    return Object.keys(opts).map((key) => ({
      id: key,
      label: opts[key] != null && String(opts[key]) !== '' ? String(opts[key]) : key,
    }));
  }
  return [];
}

/**
 * Resolves an options set to a `{ key: label }` map, reusing the options
 * mechanism (source-backed via injected `loadOptionsFromSource`, or inline).
 *
 * @param {Object} set An options set object.
 * @returns {Object} `{ key: label }`.
 */
export function resolveSetOptions(set) {
  if (!set || set.kind !== SET_KINDS.OPTIONS) return {};
  if (set.source && typeof _deps.loadOptionsFromSource === 'function') {
    const att = { options_source: { entity: set.source.entity, name: set.source.name } };
    const loaded = _deps.loadOptionsFromSource(att);
    if (loaded && loaded.options) return loaded.options;
  }
  if (set.options && typeof set.options === 'object') {
    if (typeof _deps.getResolvedOptions === 'function') {
      return _deps.getResolvedOptions({ options: set.options }) || {};
    }
    return { ...set.options };
  }
  return {};
}

/**
 * Checks whether an element id belongs to a given set.
 *
 * @param {Object} set A normalised set object.
 * @param {(string|number)} elementId The candidate element id (record id / key).
 * @returns {boolean}
 */
export function setContainsElement(set, elementId) {
  if (!set) return false;
  const wanted = String(elementId);
  return resolveSetElements(set).some((e) => String(e.id) === wanted);
}

/** Finds the id column index of an entity JSON (supports `'id'` and att-objects). */
function findIdColumnIndex(entityJson) {
  if (!entityJson || !entityJson.columns) return -1;
  const colNames = Object.keys(entityJson.columns);
  return colNames.findIndex((n) => {
    const ct = entityJson.columns[n];
    return (
      ct === 'id' ||
      (ct && typeof ct === 'object' &&
        (ct.kind === 'id' || (Array.isArray(ct.attribute_kind) && ct.attribute_kind.includes('id'))))
    );
  });
}

/** Picks a reasonable display column for a relation set (first string-ish, not id). */
function findLabelColumnIndex(entityJson, idIdx) {
  if (!entityJson || !entityJson.columns) return -1;
  const colNames = Object.keys(entityJson.columns);
  const preferred = ['name', 'title', 'label', 'nome', 'titulo'];
  for (const p of preferred) {
    const i = colNames.indexOf(p);
    if (i >= 0 && i !== idIdx) return i;
  }
  for (let i = 0; i < colNames.length; i++) {
    if (i === idIdx) continue;
    const ct = entityJson.columns[colNames[i]];
    const kind = typeof ct === 'string' ? ct : (ct && (ct.kind || (Array.isArray(ct.attribute_kind) && ct.attribute_kind[0])));
    if (kind === 'string' || kind === 'text') return i;
  }
  return -1;
}

// ─── Dimensions ────────────────────────────────────────────────────────────

/**
 * Normalises a cardinality `{ min, max }` for one side of a dimension.
 * `min` defaults to 0; `max` defaults to `null` (no limit). When `forceZero` is
 * set (no sets on that side) both collapse to 0.
 *
 * @param {Object} [card]
 * @param {boolean} forceZero
 * @returns {{min:number, max:(number|null)}}
 */
function normaliseCardinality(card, forceZero) {
  if (forceZero) return { min: 0, max: 0 };
  const c = card || {};
  const min = c.min == null ? 0 : Number(c.min);
  const max = c.max == null ? null : Number(c.max);
  if (!Number.isFinite(min) || min < 0) {
    throw new Error('createDimension: cardinality min must be a non-negative number');
  }
  if (max !== null && (!Number.isFinite(max) || max < 0)) {
    throw new Error('createDimension: cardinality max must be a non-negative number or null');
  }
  if (max !== null && max < min) {
    throw new Error('createDimension: cardinality max must be >= min');
  }
  return { min, max };
}

/**
 * Normalises a list of set references (set objects or set keys) into set keys.
 *
 * @param {Array} refs
 * @returns {string[]}
 */
function normaliseSetRefs(refs) {
  if (!Array.isArray(refs)) return [];
  const out = [];
  const seen = new Set();
  for (const r of refs) {
    const key = typeof r === 'string' ? r : setKey(r);
    if (!key) continue;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

/**
 * Builds a validated dimension (edge class). At least one of `fromSets`/`toSets`
 * must be non-empty (never both empty). A side with no sets forces its
 * cardinality to `{ min:0, max:0 }`.
 *
 * @param {Object} spec
 * @param {string} spec.name              Human-readable name (required).
 * @param {Array}  [spec.fromSets=[]]     Allowed origin sets (objects or keys).
 * @param {Array}  [spec.toSets=[]]       Allowed destination sets.
 * @param {boolean}[spec.symmetric=false] Whether A→B implies B→A.
 * @param {Object} [spec.fromCard]        `{ min, max }` for the origin side.
 * @param {Object} [spec.toCard]          `{ min, max }` for the destination side.
 * @returns {Object} The dimension (id is `null` until registered).
 */
export function createDimension(spec) {
  if (!spec || typeof spec !== 'object') {
    throw new Error('createDimension: spec required');
  }
  if (spec.name == null || spec.name === '') {
    throw new Error('createDimension: name is required');
  }
  const fromSets = normaliseSetRefs(spec.fromSets);
  const toSets = normaliseSetRefs(spec.toSets);
  if (fromSets.length === 0 && toSets.length === 0) {
    throw new Error('createDimension: a dimension must have a "from" or a "to" set (never both empty)');
  }
  return {
    id: null,
    name: String(spec.name),
    description: spec.description == null ? '' : String(spec.description),
    fromSets,
    toSets,
    symmetric: spec.symmetric === true,
    fromCard: normaliseCardinality(spec.fromCard, fromSets.length === 0),
    toCard: normaliseCardinality(spec.toCard, toSets.length === 0),
    repository: null,
  };
}

/**
 * Binds a dimension to a repository relation that stores its edge rows through
 * two attributes (`fromAttr`/`toAttr`). The single-`association` optimisation
 * (one endpoint instead of `association 1:N`) is only allowed when that side's
 * maximum cardinality is 1.
 *
 * @param {Object} dim   A registered dimension (mutated in place).
 * @param {Object} spec
 * @param {(string|Object)} spec.repository  Repository relation name or object.
 * @param {string} [spec.fromAttr]           Attribute carrying the origin endpoints.
 * @param {string} [spec.toAttr]             Attribute carrying the destination endpoints.
 * @param {boolean}[spec.fromOptimized=false] Single-association optimisation on "from".
 * @param {boolean}[spec.toOptimized=false]   Single-association optimisation on "to".
 * @returns {Object} The binding stored on `dim.repository`.
 */
export function bindDimensionRepository(dim, spec) {
  if (!dim || typeof dim !== 'object' || !dim.fromCard || !dim.toCard) {
    throw new Error('bindDimensionRepository: invalid dimension');
  }
  if (!spec || typeof spec !== 'object') {
    throw new Error('bindDimensionRepository: spec required');
  }
  if (spec.repository == null || spec.repository === '') {
    throw new Error('bindDimensionRepository: a repository relation is required');
  }
  const fromOptimized = spec.fromOptimized === true;
  const toOptimized = spec.toOptimized === true;
  if (fromOptimized && dim.fromCard.max !== 1) {
    throw new Error('bindDimensionRepository: fromOptimized requires fromCard.max === 1');
  }
  if (toOptimized && dim.toCard.max !== 1) {
    throw new Error('bindDimensionRepository: toOptimized requires toCard.max === 1');
  }
  if (dim.fromSets.length > 0 && (spec.fromAttr == null || spec.fromAttr === '')) {
    throw new Error('bindDimensionRepository: fromAttr is required when the dimension has "from" sets');
  }
  if (dim.toSets.length > 0 && (spec.toAttr == null || spec.toAttr === '')) {
    throw new Error('bindDimensionRepository: toAttr is required when the dimension has "to" sets');
  }
  dim.repository = {
    repository: spec.repository,
    fromAttr: spec.fromAttr == null ? null : String(spec.fromAttr),
    toAttr: spec.toAttr == null ? null : String(spec.toAttr),
    fromOptimized,
    toOptimized,
  };
  return dim.repository;
}

// ─── Structurepot container + registry ─────────────────────────────────────

/**
 * Creates an empty structurepot: a named container of sets and dimensions, each
 * with its own negative-id allocator. The structurepot itself receives an id
 * when registered in a registry.
 *
 * @param {Object} spec
 * @param {string} spec.name           Human-readable name (required).
 * @param {string} [spec.description]  Free-text description.
 * @returns {Object}
 */
export function createStructurepot(spec) {
  if (!spec || typeof spec !== 'object') {
    throw new Error('createStructurepot: spec required');
  }
  if (spec.name == null || spec.name === '') {
    throw new Error('createStructurepot: name is required');
  }
  return {
    id: null,
    name: String(spec.name),
    description: spec.description == null ? '' : String(spec.description),
    sets: [],
    setIndex: new Map(),
    dimensions: [],
    dimIndex: new Map(),
    setIdAlloc: createNegativeIdAllocator(),
    dimIdAlloc: createNegativeIdAllocator(),
  };
}

/**
 * Registers a set in a structurepot, allocating a negative id and de-duplicating
 * by `setKey`. Returns the existing set when the key is already present.
 *
 * @param {Object} sp        Structurepot from `createStructurepot`.
 * @param {Object} setOrSpec A set object (from `createSet`) or a set spec.
 * @returns {Object} The registered set (carrying a negative id).
 */
export function registerSet(sp, setOrSpec) {
  if (!sp || !(sp.setIndex instanceof Map)) {
    throw new Error('registerSet: invalid structurepot');
  }
  const set = (setOrSpec && SET_KIND_VALUES.has(setOrSpec.kind) && 'id' in setOrSpec)
    ? setOrSpec
    : createSet(setOrSpec);
  const key = setKey(set);
  if (sp.setIndex.has(key)) return sp.setIndex.get(key);
  if (set.id == null) set.id = sp.setIdAlloc.next();
  sp.sets.push(set);
  sp.setIndex.set(key, set);
  return set;
}

/**
 * Returns a registered set by its key, or `undefined`.
 *
 * @param {Object} sp
 * @param {string} key A set key (from `setKey`).
 * @returns {(Object|undefined)}
 */
export function getSet(sp, key) {
  if (!sp || !(sp.setIndex instanceof Map)) return undefined;
  return sp.setIndex.get(key);
}

/**
 * Registers a dimension in a structurepot, validating that every set it
 * references on either side has been registered first. Allocates a negative id.
 *
 * @param {Object} sp        Structurepot from `createStructurepot`.
 * @param {Object} dimOrSpec A dimension (from `createDimension`) or a dim spec.
 * @returns {Object} The registered dimension (carrying a negative id).
 */
export function registerDimension(sp, dimOrSpec) {
  if (!sp || !(sp.dimIndex instanceof Map)) {
    throw new Error('registerDimension: invalid structurepot');
  }
  const dim = (dimOrSpec && Array.isArray(dimOrSpec.fromSets) && dimOrSpec.fromCard)
    ? dimOrSpec
    : createDimension(dimOrSpec);
  const refs = [...dim.fromSets, ...dim.toSets];
  for (const ref of refs) {
    if (!sp.setIndex.has(ref)) {
      throw new Error('registerDimension: dimension references unregistered set "' + ref + '"');
    }
  }
  if (dim.id == null) dim.id = sp.dimIdAlloc.next();
  sp.dimensions.push(dim);
  sp.dimIndex.set(dim.id, dim);
  return dim;
}

/** Returns a registered dimension by id, or `undefined`. */
export function getDimension(sp, id) {
  if (!sp || !(sp.dimIndex instanceof Map)) return undefined;
  return sp.dimIndex.get(id);
}

/** Creates an empty global registry of structurepots with a negative-id allocator. */
export function createStructurepotRegistry() {
  return {
    structurepots: new Map(),
    idAlloc: createNegativeIdAllocator(),
  };
}

/**
 * Registers a structurepot in the registry, allocating a negative id.
 *
 * @param {Object} registry  Registry from `createStructurepotRegistry`.
 * @param {Object} spOrSpec  A structurepot or a structurepot spec.
 * @returns {Object} The registered structurepot (carrying a negative id).
 */
export function registerStructurepot(registry, spOrSpec) {
  if (!registry || !(registry.structurepots instanceof Map)) {
    throw new Error('registerStructurepot: invalid registry');
  }
  const sp = (spOrSpec && spOrSpec.setIndex instanceof Map && spOrSpec.dimIndex instanceof Map)
    ? spOrSpec
    : createStructurepot(spOrSpec);
  if (sp.id != null) {
    throw new Error('registerStructurepot: structurepot already has an id');
  }
  sp.id = registry.idAlloc.next();
  registry.structurepots.set(sp.id, sp);
  return sp;
}

/** Returns a registered structurepot by id, or `undefined`. */
export function getStructurepot(registry, id) {
  if (!registry || !(registry.structurepots instanceof Map)) return undefined;
  return registry.structurepots.get(id);
}

// ─── Edge instances over relations ─────────────────────────────────────────

/**
 * Extracts the endpoints (`{ entity, id }`) from a single edge-attribute cell
 * value, regardless of shape:
 *   - an association/pointer cell value (a nested relation with `columns` +
 *     `items`) → one endpoint per tuple, via the tuple accessors (3/4 columns);
 *   - a plain array of `{ entity, id }` / ids → passed through;
 *   - a single id / `{ entity, id }` → a one-element list.
 * Returns `[]` for empty/absent values.
 *
 * @param {*} cellValue        The stored attribute value.
 * @param {string} [setEntity] Default entity for bare-id values (single-set side).
 * @returns {{entity:(string|undefined), id:(string|number)}[]}
 */
export function extractEndpoints(cellValue, setEntity) {
  if (cellValue == null || cellValue === '') return [];
  // Association/pointer nested-relation shape.
  if (typeof cellValue === 'object' && Array.isArray(cellValue.items) && cellValue.columns) {
    const idx = getAssociationColumnIndices(cellValue);
    return cellValue.items
      .map((row) => {
        if (!Array.isArray(row)) return null;
        const id = idx.foreignKey >= 0 ? row[idx.foreignKey] : row[row.length - 1];
        const entity = idx.entity >= 0 ? row[idx.entity] : (setEntity != null ? setEntity : undefined);
        if (id == null || String(id) === '') return null;
        return { entity: entity == null ? undefined : entity, id };
      })
      .filter(Boolean);
  }
  // Plain array of endpoints.
  if (Array.isArray(cellValue)) {
    return cellValue
      .map((e) => normaliseEndpoint(e, setEntity))
      .filter(Boolean);
  }
  // Single endpoint (object or bare id).
  const one = normaliseEndpoint(cellValue, setEntity);
  return one ? [one] : [];
}

/** Normalises a single endpoint value into `{ entity, id }` or null. */
function normaliseEndpoint(value, setEntity) {
  if (value == null || value === '') return null;
  if (typeof value === 'object') {
    const id = value.id != null ? value.id : value.foreign_key;
    if (id == null || String(id) === '') return null;
    return { entity: value.entity == null ? (setEntity == null ? undefined : setEntity) : value.entity, id };
  }
  return { entity: setEntity == null ? undefined : setEntity, id: value };
}

/**
 * Reads the concrete edges of a dimension from its bound repository relation.
 * Each row becomes `{ rowId, from:[…endpoints], to:[…endpoints], created_atime,
 * deleted_atime, btime }`, with endpoints read via {@link extractEndpoints}.
 * Temporal metadata (when present on a row at the configured attribute names) is
 * carried through for time-travel reconstruction.
 *
 * @param {Object} dim          A dimension bound via `bindDimensionRepository`.
 * @param {Object} repoRelation The repository relation ({ columns, items }).
 * @param {Object} [opts]
 * @param {string} [opts.createdAttr='created_atime']
 * @param {string} [opts.deletedAttr='deleted_atime']
 * @param {string} [opts.btimeAttr='btime']
 * @returns {Object[]} The list of edges.
 */
export function readEdges(dim, repoRelation, opts) {
  if (!dim || !dim.repository) {
    throw new Error('readEdges: dimension has no bound repository');
  }
  if (!repoRelation || !repoRelation.columns || !Array.isArray(repoRelation.items)) return [];
  const o = opts || {};
  const colNames = Object.keys(repoRelation.columns);
  const idIdx = findIdColumnIndex(repoRelation);
  const fromIdx = dim.repository.fromAttr ? colNames.indexOf(dim.repository.fromAttr) : -1;
  const toIdx = dim.repository.toAttr ? colNames.indexOf(dim.repository.toAttr) : -1;
  const createdIdx = colNames.indexOf(o.createdAttr || 'created_atime');
  const deletedIdx = colNames.indexOf(o.deletedAttr || 'deleted_atime');
  const btimeIdx = colNames.indexOf(o.btimeAttr || 'btime');
  const fromEntity = singleSetEntity(dim.fromSets);
  const toEntity = singleSetEntity(dim.toSets);

  const out = [];
  repoRelation.items.forEach((row, rowPos) => {
    if (!Array.isArray(row)) return;
    const rowId = idIdx >= 0 ? row[idIdx] : rowPos;
    const from = fromIdx >= 0 ? extractEndpoints(row[fromIdx], fromEntity) : [];
    const to = toIdx >= 0 ? extractEndpoints(row[toIdx], toEntity) : [];
    out.push({
      rowId,
      dimId: dim.id,
      from,
      to,
      created_atime: createdIdx >= 0 ? row[createdIdx] || null : null,
      deleted_atime: deletedIdx >= 0 ? row[deletedIdx] || null : null,
      btime: btimeIdx >= 0 ? row[btimeIdx] || null : null,
    });
  });
  return out;
}

/** Returns the entity of a single relation set ref, else undefined. */
function singleSetEntity(setRefs) {
  if (!Array.isArray(setRefs) || setRefs.length !== 1) return undefined;
  const parts = String(setRefs[0]).split('\u0000');
  return parts[0] === 'relation' ? parts[1] : undefined;
}

/**
 * Applies dimension symmetry to a directed edge: when the dimension is
 * symmetric, A→B yields the reverse B→A so long as the swapped endpoints are
 * legal on both sides (every "from" endpoint must belong to a `toSets` set and
 * every "to" endpoint to a `fromSets` set). Returns the list of directed edges
 * to materialise (always the original; plus the reverse when applicable).
 *
 * @param {Object} sp   The structurepot (for set membership checks).
 * @param {Object} dim  The dimension.
 * @param {Object} edge `{ from:[endpoints], to:[endpoints] }`.
 * @returns {Object[]} `[{from,to}, …]`.
 */
export function applySymmetry(sp, dim, edge) {
  const original = { from: edge.from || [], to: edge.to || [] };
  if (!dim.symmetric) return [original];
  // Reverse only when the swap is legal on both sides.
  const reverseFromOk = original.to.every((e) => endpointInSets(sp, dim.fromSets, e));
  const reverseToOk = original.from.every((e) => endpointInSets(sp, dim.toSets, e));
  if (!reverseFromOk || !reverseToOk) return [original];
  const reverse = { from: original.to, to: original.from };
  if (edgesEqual(original, reverse)) return [original];
  return [original, reverse];
}

/** True when two directed edges have the same endpoint multisets. */
function edgesEqual(a, b) {
  return endpointSetKey(a.from) === endpointSetKey(b.from) && endpointSetKey(a.to) === endpointSetKey(b.to);
}

/** Stable key for a list of endpoints (order-independent). */
function endpointSetKey(endpoints) {
  return (endpoints || [])
    .map((e) => String(e.entity == null ? '' : e.entity) + ':' + String(e.id))
    .sort()
    .join('|');
}

/** True when endpoint belongs to one of the given (relation/options) sets. */
function endpointInSets(sp, setRefs, endpoint) {
  if (!Array.isArray(setRefs) || setRefs.length === 0) return false;
  for (const ref of setRefs) {
    const set = getSet(sp, ref);
    if (!set) continue;
    if (set.kind === SET_KINDS.RELATION) {
      // If the endpoint carries an entity, it must match this set's entity.
      if (endpoint.entity != null && String(endpoint.entity) !== String(set.entity)) continue;
      if (setContainsElement(set, endpoint.id)) return true;
    } else if (setContainsElement(set, endpoint.id)) {
      return true;
    }
  }
  return false;
}

// ─── Constraint validation ─────────────────────────────────────────────────

/**
 * Validates a single edge against its dimension's constraints, returning a list
 * of SEVERITY-tagged issues (empty when valid):
 *   - membership: every "from"/"to" endpoint must belong to an allowed set;
 *   - cardinality: distinct endpoints per side within `[min, max]`;
 *   - structural: a side with no sets must carry no endpoints.
 *
 * @param {Object} sp   The structurepot (for set membership).
 * @param {Object} dim  The dimension.
 * @param {Object} edge `{ from:[endpoints], to:[endpoints], rowId? }`.
 * @returns {{severity:string, code:string, side:string, rowId:*, value?:*}[]}
 */
export function validateEdge(sp, dim, edge) {
  const issues = [];
  const from = dedupeEndpoints(edge.from || []);
  const to = dedupeEndpoints(edge.to || []);
  const rowId = edge.rowId != null ? edge.rowId : null;

  // Structural: a side with no sets must be empty.
  if (dim.fromSets.length === 0 && from.length > 0) {
    issues.push({ severity: SEVERITY.ERROR, code: STRUCTUREPOT_ISSUE_CODES.FROM_MUST_BE_EMPTY, side: EDGE_SIDES.FROM, rowId });
  }
  if (dim.toSets.length === 0 && to.length > 0) {
    issues.push({ severity: SEVERITY.ERROR, code: STRUCTUREPOT_ISSUE_CODES.TO_MUST_BE_EMPTY, side: EDGE_SIDES.TO, rowId });
  }

  // Membership.
  if (dim.fromSets.length > 0) {
    for (const e of from) {
      if (!endpointInSets(sp, dim.fromSets, e)) {
        issues.push({ severity: SEVERITY.ERROR, code: STRUCTUREPOT_ISSUE_CODES.FROM_NOT_IN_SET, side: EDGE_SIDES.FROM, rowId, value: e });
      }
    }
  }
  if (dim.toSets.length > 0) {
    for (const e of to) {
      if (!endpointInSets(sp, dim.toSets, e)) {
        issues.push({ severity: SEVERITY.ERROR, code: STRUCTUREPOT_ISSUE_CODES.TO_NOT_IN_SET, side: EDGE_SIDES.TO, rowId, value: e });
      }
    }
  }

  // Cardinality.
  if (from.length < dim.fromCard.min) {
    issues.push({ severity: SEVERITY.ERROR, code: STRUCTUREPOT_ISSUE_CODES.FROM_CARD_MIN, side: EDGE_SIDES.FROM, rowId, value: from.length });
  }
  if (dim.fromCard.max !== null && from.length > dim.fromCard.max) {
    issues.push({ severity: SEVERITY.ERROR, code: STRUCTUREPOT_ISSUE_CODES.FROM_CARD_MAX, side: EDGE_SIDES.FROM, rowId, value: from.length });
  }
  if (to.length < dim.toCard.min) {
    issues.push({ severity: SEVERITY.ERROR, code: STRUCTUREPOT_ISSUE_CODES.TO_CARD_MIN, side: EDGE_SIDES.TO, rowId, value: to.length });
  }
  if (dim.toCard.max !== null && to.length > dim.toCard.max) {
    issues.push({ severity: SEVERITY.ERROR, code: STRUCTUREPOT_ISSUE_CODES.TO_CARD_MAX, side: EDGE_SIDES.TO, rowId, value: to.length });
  }
  return issues;
}

/** De-duplicates endpoints by (entity, id). */
function dedupeEndpoints(endpoints) {
  const seen = new Set();
  const out = [];
  for (const e of endpoints || []) {
    const key = String(e.entity == null ? '' : e.entity) + ':' + String(e.id);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(e);
  }
  return out;
}

/**
 * Validates every edge of a dimension against its constraints.
 *
 * @param {Object} sp     The structurepot.
 * @param {Object} dim    The dimension.
 * @param {Object[]} edges Edges (from `readEdges`).
 * @returns {Object[]} Flat list of SEVERITY-tagged issues.
 */
export function validateDimensionEdges(sp, dim, edges) {
  const out = [];
  for (const edge of edges || []) {
    for (const issue of validateEdge(sp, dim, edge)) out.push({ ...issue, dimId: dim.id });
  }
  return out;
}

// ─── Temporal reconstruction / "film" ──────────────────────────────────────

/** Parses an ISO instant to ms; returns null for absent/invalid. */
function ms(value) {
  if (value == null || value === '') return null;
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : t;
}

/** True when `instant` falls within a btime `{since, until}` (half-open). */
function btimeContains(btime, instant) {
  if (!btime) return true;
  if (instant == null) return true;
  const since = ms(btime.since);
  const until = ms(btime.until);
  if (since != null && instant < since) return false;
  if (until != null && instant >= until) return false;
  return true;
}

/**
 * Decides whether an edge is present given a reconstruction point:
 *   - `asOf` (recording time / atime): the edge must have been created at or
 *     before `asOf` and not yet deleted as of `asOf`;
 *   - `instant` (validity time / btime): the edge's `btime` (when present) must
 *     contain `instant`.
 * Both are optional; absent metadata means "always present" for that axis.
 *
 * @param {Object} edge
 * @param {Object} [point] `{ asOf, instant }` as ISO strings.
 * @returns {boolean}
 */
export function isEdgePresent(edge, point) {
  const p = point || {};
  const asOf = ms(p.asOf);
  if (asOf != null) {
    const created = ms(edge.created_atime);
    if (created != null && created > asOf) return false;
    const deleted = ms(edge.deleted_atime);
    if (deleted != null && deleted <= asOf) return false;
  }
  if (p.instant !== undefined) {
    if (!btimeContains(edge.btime, ms(p.instant))) return false;
  }
  return true;
}

/**
 * Reconstructs the structure at a given point in time. Returns the present edges
 * plus the set of node ids that are touched by them (so the view can hide
 * orphan nodes during the "film" if desired).
 *
 * @param {Object[]} edges  All edges across the dimensions.
 * @param {Object} [point]  `{ asOf, instant }` ISO strings.
 * @returns {{edges:Object[], nodeKeys:Set<string>}}
 */
export function reconstructStructureAsOf(edges, point) {
  const present = [];
  const nodeKeys = new Set();
  for (const edge of edges || []) {
    if (!isEdgePresent(edge, point)) continue;
    present.push(edge);
    for (const e of [...(edge.from || []), ...(edge.to || [])]) {
      nodeKeys.add(String(e.entity == null ? '' : e.entity) + ':' + String(e.id));
    }
  }
  return { edges: present, nodeKeys };
}

/**
 * Collects the distinct structural event instants (edge creations, deletions and
 * btime boundaries) in ascending order. These drive the frames of the temporal
 * "film".
 *
 * @param {Object[]} edges
 * @returns {string[]} Sorted ISO instants.
 */
export function collectStructureTimeline(edges) {
  const seen = new Set();
  for (const edge of edges || []) {
    for (const v of [edge.created_atime, edge.deleted_atime, edge.btime && edge.btime.since, edge.btime && edge.btime.until]) {
      if (v != null && v !== '' && ms(v) != null) seen.add(v);
    }
  }
  return [...seen].sort((a, b) => ms(a) - ms(b));
}

// ─── Repository helpers (attribute introspection) ──────────────────────────

/**
 * Reports whether a repository attribute can serve as an edge endpoint holder
 * and whether the single-`association` optimisation is in effect. An endpoint
 * attribute must be an association or a pointer; the optimisation is recognised
 * when the attribute's cardinality max is 1.
 *
 * @param {Object} att A repository attribute definition.
 * @returns {{ ok:boolean, optimized:boolean, kind:(string|null) }}
 */
export function describeEndpointAttribute(att) {
  if (isAssociationAtt(att)) {
    const cfg = att.association || {};
    return { ok: true, optimized: cfg.cardinality_max === 1, kind: 'association' };
  }
  if (isPointerAtt(att)) {
    const cfg = att.pointer || {};
    return { ok: true, optimized: (cfg.cardinality_max ?? 1) === 1, kind: 'pointer' };
  }
  return { ok: false, optimized: false, kind: null };
}
