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

/**
 * Indexes a catalog array of entity definitions into `target` by their `name`.
 * Earlier catalogs win: an entry is only added if its name is not already taken,
 * so the precedence order in {@link getBuiltinEntities} is honored.
 *
 * @param {Object<string, Object>} target - The map being populated.
 * @param {Object[]} catalog - Array of entity definitions.
 */
function indexCatalog(target, catalog) {
  if (!Array.isArray(catalog)) return;
  for (const ent of catalog) {
    if (ent && typeof ent === 'object' && typeof ent.name === 'string' && ent.name && !(ent.name in target)) {
      target[ent.name] = ent;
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
  const map = {};
  indexCatalog(map, ENTITIES_AS_JSON);
  indexCatalog(map, ALL_CDM_ENTITIES);
  indexCatalog(map, ALL_SCHEMA_ENTITIES);
  _cache = map;
  return map;
}
