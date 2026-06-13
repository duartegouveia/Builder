/**
 * @file server/validate/builtin-entities.js — Built-in entity catalog for validation.
 *
 * The model validator only knows about the relations the author submits in the
 * request. When a submitted relation associates to (or inherits from) a shared
 * built-in entity that was NOT included in the payload — a CDM applicationCommon
 * entity (e.g. `account`, `contact`), a demo/seed entity (e.g. `product`), or a
 * schema.org entity (e.g. `Person`) — the integrity engine would emit a spurious
 * "entidade não encontrada" warning.
 *
 * This module aggregates every built-in entity definition the application ships
 * with into a single name → relation map so the validator can resolve those
 * references without forcing the author to re-send shared entities.
 *
 * The map is built lazily (on first request) and memoized: the underlying
 * catalogs (especially the ~900-entity schema.org registry) are large, so we
 * only pay the cost when validation actually runs.
 */

import { ENTITIES_AS_JSON } from '../../client/src/entities_as_json.js';
import { ALL_CDM_ENTITIES } from '../../client/src/cdm/cdm-entities.js';
import { ALL_SCHEMA_ENTITIES } from '../../client/src/schema/schema-registry.js';

let _cache = null;
let _sourceCache = null;

/**
 * Human-readable catalog labels, keyed by the symbolic source id used in code.
 * These strings are what authors see in the validator's info notes.
 */
export const BUILTIN_SOURCE_LABELS = {
  demo: 'exemplos (demo seed)',
  cdm: 'CDM applicationCommon',
  schema: 'schema.org',
};

/**
 * Indexes a catalog array of entity definitions into `target` by their `name`,
 * recording which catalog each name came from in `sources`.
 * Earlier catalogs win: an entry is only added if its name is not already taken,
 * so the precedence order in {@link getBuiltinEntities} is honored.
 *
 * @param {Object<string, Object>} target - The entity map being populated.
 * @param {Object<string, string>} sources - The name → source-id map being populated.
 * @param {Object[]} catalog - Array of entity definitions.
 * @param {string} sourceId - Symbolic id of this catalog (key of {@link BUILTIN_SOURCE_LABELS}).
 */
function indexCatalog(target, sources, catalog, sourceId) {
  if (!Array.isArray(catalog)) return;
  for (const ent of catalog) {
    if (ent && typeof ent === 'object' && typeof ent.name === 'string' && ent.name && !(ent.name in target)) {
      target[ent.name] = ent;
      sources[ent.name] = sourceId;
    }
  }
}

/**
 * Returns the memoized map of all built-in entities keyed by `name`.
 *
 * Precedence when the same name appears in more than one catalog: demo/seed
 * entities (`ENTITIES_AS_JSON`) first, then CDM applicationCommon entities,
 * then schema.org entities. (These namespaces rarely collide; the order just
 * makes the result deterministic.)
 *
 * @returns {Object<string, Object>} Map of entity name → entity definition.
 */
export function getBuiltinEntities() {
  if (_cache) return _cache;
  build();
  return _cache;
}

/**
 * Returns the memoized map of built-in entity name → source-id, where the
 * source-id is a key of {@link BUILTIN_SOURCE_LABELS} (`demo`, `cdm`, or
 * `schema`). Reflects the same precedence as {@link getBuiltinEntities}: the
 * first catalog to claim a name owns it.
 *
 * @returns {Object<string, string>} Map of entity name → source id.
 */
export function getBuiltinEntitySources() {
  if (_sourceCache) return _sourceCache;
  build();
  return _sourceCache;
}

/**
 * Resolves the human-readable catalog label for a built-in entity name, or
 * `null` if the name is not a known built-in.
 *
 * @param {string} name - The entity name to look up.
 * @returns {string|null} The catalog label (see {@link BUILTIN_SOURCE_LABELS}).
 */
export function getBuiltinSourceLabel(name) {
  const id = getBuiltinEntitySources()[name];
  return id ? (BUILTIN_SOURCE_LABELS[id] || id) : null;
}

/**
 * Populates and memoizes both the entity map and the name → source-id map in a
 * single pass so the two never drift apart.
 */
function build() {
  const map = {};
  const sources = {};
  indexCatalog(map, sources, ENTITIES_AS_JSON, 'demo');
  indexCatalog(map, sources, ALL_CDM_ENTITIES, 'cdm');
  indexCatalog(map, sources, ALL_SCHEMA_ENTITIES, 'schema');
  _cache = map;
  _sourceCache = sources;
}
