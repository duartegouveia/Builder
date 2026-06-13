/**
 * @file server/validate/validator.js — Model validation built on the Integrity Check.
 *
 * Accepts one relation or a set of interlinked relations, runs the EXISTING
 * `checkRelationIntegrity` engine against each (with an entities map built from
 * the whole submitted set so cross-relation associations and IS-A inheritance
 * resolve), and returns a structured report localized to the author's language
 * (via the i18n dictionary), defaulting to Portuguese.
 */

import { configureIntegrityGlobals, setValidationLang, checkRelationIntegrity } from './harness.js';
import { getBuiltinEntities, getBuiltinSourceLabel } from './builtin-entities.js';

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
 * Reads the author's preferred report language from the payload. Accepts the
 * `language` field (or its Portuguese alias `idioma`). Bare-array payloads have
 * no place for options, so they fall back to the default (Portuguese) handled
 * downstream by {@link resolveLang}.
 *
 * @param {*} payload - The raw request body.
 * @returns {string|undefined} The requested language code, if any.
 */
function readLanguage(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return undefined;
  if (typeof payload.language === 'string') return payload.language;
  if (typeof payload.idioma === 'string') return payload.idioma;
  return undefined;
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
 * Collects the names of every other entity a relation references through an
 * association counterpart or IS-A inheritance (parent / can_be children). Used
 * to detect when a reference resolved against a shared built-in entity rather
 * than one of the submitted relations.
 *
 * @param {Object} rel - A relation definition.
 * @returns {Set<string>} The set of referenced entity names.
 */
function collectReferencedEntities(rel) {
  const refs = new Set();
  if (!rel || typeof rel !== 'object') return refs;

  const columns = (rel.columns && typeof rel.columns === 'object' && !Array.isArray(rel.columns)) ? rel.columns : {};
  for (const colDef of Object.values(columns)) {
    if (!colDef || typeof colDef !== 'object' || !Array.isArray(colDef.attribute_kind)) continue;
    if (!colDef.attribute_kind.includes('association')) continue;
    const counterparts = colDef.association && Array.isArray(colDef.association.counterparts)
      ? colDef.association.counterparts
      : [];
    for (const cp of counterparts) {
      if (cp && typeof cp.counterpart_entity === 'string' && cp.counterpart_entity) {
        refs.add(cp.counterpart_entity);
      }
    }
  }

  const ro = (rel.rel_options && typeof rel.rel_options === 'object') ? rel.rel_options : {};
  if (typeof ro.is_a_parent === 'string' && ro.is_a_parent) {
    refs.add(ro.is_a_parent);
  } else {
    const isAColName = (typeof ro.is_a_column === 'string' && ro.is_a_column) ? ro.is_a_column : 'is_a';
    const isADef = columns[isAColName];
    if (isADef && typeof isADef === 'object' && !Array.isArray(isADef) && typeof isADef.default_value === 'string' && isADef.default_value) {
      refs.add(isADef.default_value);
    }
  }
  if (Array.isArray(ro.can_be_children)) {
    for (const child of ro.can_be_children) {
      if (typeof child === 'string' && child) refs.add(child);
    }
  }

  return refs;
}

/**
 * Builds `info`-level notes for each reference that resolved against a shared
 * built-in entity (CDM, demo seed, or schema.org) instead of one of the
 * submitted relations. This makes the resolution transparent — an author who
 * accidentally collided with a built-in name (e.g. a typo'd `account`/`Person`)
 * can see their association did not point at one of their own relations.
 *
 * Purely informational: never adds errors or warnings and never affects
 * `valido`. Each referenced built-in is reported at most once per relation.
 *
 * @param {Object} rel - The relation being reported on.
 * @param {Set<string>} submittedNames - Names of all submitted relations.
 * @param {Object<string, Object>} builtinMap - The built-in entity catalog.
 * @returns {{caminho: string, mensagem: string}[]} Info entries to append.
 */
function builtinReferenceNotes(rel, submittedNames, builtinMap) {
  const notes = [];
  const refs = collectReferencedEntities(rel);
  for (const name of refs) {
    if (submittedNames.has(name)) continue;
    if (!(name in builtinMap)) continue;
    const source = getBuiltinSourceLabel(name) || 'CDM, exemplos ou schema.org';
    notes.push({
      caminho: 'root',
      mensagem: globalThis.window.tf('relation.validate.builtin_reference_note', { name, source }),
    });
  }
  return notes;
}

/**
 * Validates a model (one or several relations) and returns a report localized
 * to the author's language (payload `language`/`idioma`), defaulting to Portuguese.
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
  setValidationLang(readLanguage(payload));

  if (relations.length === 0) {
    return {
      valido: false,
      resumo: { relacoes: 0, erros: 0, avisos: 0, informacoes: 0 },
      relacoes: [],
      mensagem: globalThis.window.t('relation.validate.no_relations'),
    };
  }

  const includeBuiltins = shouldIncludeBuiltins(payload);
  const entities = buildEntitiesMap(relations, includeBuiltins);
  configureIntegrityGlobals(entities, readLanguage(payload));

  const submittedNames = new Set(
    relations
      .filter(r => r && typeof r === 'object' && typeof r.name === 'string' && r.name)
      .map(r => r.name)
  );
  const builtinMap = includeBuiltins ? getBuiltinEntities() : {};

  const mapEntry = (e) => ({ caminho: e.path, mensagem: e.msg });

  let totalErros = 0;
  let totalAvisos = 0;
  let totalInfo = 0;

  const relReports = relations.map((rel, idx) => {
    const result = checkRelationIntegrity(rel);
    const informacoes = result.info.map(mapEntry);
    if (includeBuiltins) {
      informacoes.push(...builtinReferenceNotes(rel, submittedNames, builtinMap));
    }
    totalErros += result.issues.length;
    totalAvisos += result.warnings.length;
    totalInfo += informacoes.length;
    return {
      nome: (rel && typeof rel === 'object' && rel.name) ? rel.name : `(relation #${idx + 1})`,
      valido: result.issues.length === 0,
      erros: result.issues.map(mapEntry),
      avisos: result.warnings.map(mapEntry),
      informacoes,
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
