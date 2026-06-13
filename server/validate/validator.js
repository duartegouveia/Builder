/**
 * @file server/validate/validator.js — Model validation built on the Integrity Check.
 *
 * Accepts one relation or a set of interlinked relations, runs the EXISTING
 * `checkRelationIntegrity` engine against each (with an entities map built from
 * the whole submitted set so cross-relation associations and IS-A inheritance
 * resolve), and returns a structured, Portuguese-language report.
 */

import { configureIntegrityGlobals, checkRelationIntegrity } from './harness.js';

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
 * Builds the `all_entities` map keyed by relation name from the submitted set.
 * This lets the integrity engine resolve association counterparts and IS-A
 * parents that point at other relations in the same model.
 *
 * @param {Object[]} relations - The relations to index.
 * @returns {Object<string, Object>} Map of relation name → relation.
 */
function buildEntitiesMap(relations) {
  const map = {};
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

  const entities = buildEntitiesMap(relations);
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
