/**
 * @file server/validate/validator.js — Model validation built on the Integrity Check.
 *
 * Accepts one relation or a set of interlinked relations, runs the EXISTING
 * `checkRelationIntegrity` engine against each (with an entities map built from
 * the whole submitted set so cross-relation associations and IS-A inheritance
 * resolve), and returns a structured, Portuguese-language report.
 */

import { configureIntegrityGlobals, checkRelationIntegrity } from './harness.js';
import { getBuiltinEntities } from './builtin-entities.js';

/**
 * Normalizes the request payload into a flat array of relation objects.
 * Accepts any of:
 *   - a single relation object (`{ pot: 'relation', ... }`)
 *   - `{ relation: {...} }`
 *   - `{ relations: [ {...}, ... ] }`
 *   - a bare array `[ {...}, ... ]`
 *
 * @param {*} payload - The raw request body.
 * @returns {Object[]} Array of relation objects (possibly empty).
 */
export function extractRelations(payload) {
  if (!payload || typeof payload !== 'object') return [];
  if (Array.isArray(payload)) return payload.filter(r => r && typeof r === 'object');
  if (Array.isArray(payload.relations)) return payload.relations.filter(r => r && typeof r === 'object');
  if (payload.relation && typeof payload.relation === 'object') return [payload.relation];
  if (payload.pot === 'relation' || payload.columns) return [payload];
  return [];
}

/**
 * Reads the "merge built-in entities" preference from the payload.
 *
 * Authors can opt out of merging the shipped catalog (CDM, demo seeds,
 * schema.org) by sending `{ "incluirEntidadesBuiltin": false }` (or its English
 * alias `includeBuiltins`) alongside the relations. Defaults to `true` so the
 * common case — referencing a shared entity without re-sending it — just works.
 * Bare-array payloads have no place for options, so they always merge built-ins.
 *
 * @param {*} payload - The raw request body.
 * @returns {boolean} Whether built-in entities should be merged.
 */
function shouldIncludeBuiltins(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return true;
  if (payload.incluirEntidadesBuiltin === false || payload.includeBuiltins === false) return false;
  return true;
}

/**
 * Builds the `all_entities` map keyed by relation name. Starts from the shipped
 * built-in catalog (so associations / IS-A parents that point at shared CDM,
 * demo, or schema.org entities resolve without being re-sent) and then layers
 * the submitted relations on top. Submitted relations ALWAYS win over a built-in
 * of the same name, so authors can override a shared entity by including their
 * own version in the payload.
 *
 * @param {Object[]} relations - The submitted relations to index.
 * @param {boolean} [includeBuiltins=true] - Merge the built-in catalog first.
 * @returns {Object<string, Object>} Map of relation name → relation.
 */
function buildEntitiesMap(relations, includeBuiltins = true) {
  const map = includeBuiltins ? { ...getBuiltinEntities() } : {};
  for (const rel of relations) {
    if (rel && typeof rel === 'object' && typeof rel.name === 'string' && rel.name) {
      map[rel.name] = rel;
    }
  }
  return map;
}

/**
 * Validates a model (one or several relations) and returns a Portuguese report.
 *
 * @param {*} payload - The raw request body (see {@link extractRelations}).
 * @returns {Object} Structured result:
 *   {
 *     valido: boolean,                // true when there are zero errors overall
 *     resumo: { relacoes, erros, avisos, informacoes },
 *     relacoes: [
 *       { nome, valido, erros[], avisos[], informacoes[] }
 *     ],
 *     mensagem?: string               // present when the payload had no relations
 *   }
 */
export function validateModel(payload) {
  const relations = extractRelations(payload);

  if (relations.length === 0) {
    return {
      valido: false,
      resumo: { relacoes: 0, erros: 0, avisos: 0, informacoes: 0 },
      relacoes: [],
      mensagem: 'Nenhuma relation encontrada no pedido. Envie um objeto relation, ' +
        '{ "relation": {...} }, { "relations": [...] } ou um array de relations.',
    };
  }

  const entities = buildEntitiesMap(relations, shouldIncludeBuiltins(payload));
  configureIntegrityGlobals(entities);

  const mapEntry = (e) => ({ caminho: e.path, mensagem: e.msg });

  let totalErros = 0;
  let totalAvisos = 0;
  let totalInfo = 0;

  const relReports = relations.map((rel, idx) => {
    const result = checkRelationIntegrity(rel);
    totalErros += result.issues.length;
    totalAvisos += result.warnings.length;
    totalInfo += result.info.length;
    return {
      nome: (rel && typeof rel === 'object' && rel.name) ? rel.name : `(relation #${idx + 1})`,
      valido: result.issues.length === 0,
      erros: result.issues.map(mapEntry),
      avisos: result.warnings.map(mapEntry),
      informacoes: result.info.map(mapEntry),
    };
  });

  return {
    valido: totalErros === 0,
    resumo: {
      relacoes: relations.length,
      erros: totalErros,
      avisos: totalAvisos,
      informacoes: totalInfo,
    },
    relacoes: relReports,
  };
}
