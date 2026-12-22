/**
 * Audit guard test for complete Portuguese localization across all 12 Schema.org
 * domain files (916 entities, 4202 attributes).
 *
 * Verifies:
 *  - All 916 entities have non-empty `title.pt` and `description.pt`.
 *  - All 4202 attributes (including `id`, `is_a`, `can_be`) have non-empty
 *    `title.pt` and `description.pt`.
 *  - Every entity and attribute `title.pt` uses Portuguese Title Case (capitalized
 *    relevant words, lowercase interior prepositions/articles/conjunctions,
 *    uppercase acronyms such as ID, URL, ISBN, ISSN, API, TV, etc.) and contains
 *    zero underscores.
 *  - Technical identifiers (`entity.name`, column keys, hierarchy references)
 *    remain intact and `schema-registry.js` resolves all 916 entities.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

const SCHEMA_FILES = [
  '../client/src/schema/schema-thing.js',
  '../client/src/schema/schema-action.js',
  '../client/src/schema/schema-biochementity.js',
  '../client/src/schema/schema-creativework.js',
  '../client/src/schema/schema-event.js',
  '../client/src/schema/schema-intangible.js',
  '../client/src/schema/schema-medicalentity.js',
  '../client/src/schema/schema-organization.js',
  '../client/src/schema/schema-person.js',
  '../client/src/schema/schema-place.js',
  '../client/src/schema/schema-product.js',
  '../client/src/schema/schema-taxon.js',
];

const MINOR_WORDS = new Set([
  'a', 'as', 'o', 'os', 'ao', 'aos', 'à', 'às',
  'de', 'da', 'das', 'do', 'dos',
  'em', 'na', 'nas', 'no', 'nos',
  'por', 'pela', 'pelas', 'pelo', 'pelos',
  'para', 'com', 'sem', 'sob', 'sobre', 'entre', 'até', 'após', 'ante', 'contra', 'desde', 'perante',
  'e', 'ou', 'nem', 'mas', 'que', 'se', 'como',
  'um', 'uma', 'uns', 'umas',
  'num', 'numa', 'nuns', 'numas',
]);

const UPPERCASE_ACRONYMS = new Set([
  'id', 'url', 'urls', 'uri', 'uris', 'isbn', 'issn', 'api', 'tv', 'am', 'fm',
  'ue', 'eu', 'eua', 'ru', 'nl', 'faq', 'qa', 'wp', 'rv', 'ong', 'ngo', 'sd',
  'gtin', 'gtin8', 'gtin12', 'gtin13', 'gtin14', 'iso', 'iso6523', 'vat', 'iva',
  'duns', 'naics', 'lei', 'gln', 'isic', 'iata', 'icao', 'rsvp', 'amp', 'iptc',
  'sku', 'mpn', 'nsn', 'vin', 'gps', 'html', 'css', 'xml', 'json', 'pdf', 'http',
  'https', 'cvd', 'c19', 'gs1', 'uci', 'icu', 'co2', 'avac', 'cdcpmd', 'toc', 'v4',
  'ii', 'iii', 'iv',
]);

const SPECIAL_CASE_TOKENS = new Set(['DDx', 'InChI', 'XPath', 'RVs']);

function validatePtTitle(title) {
  const errors = [];
  if (typeof title !== 'string' || !title.trim()) {
    return ['empty title.pt'];
  }
  if (title !== title.trim() || /\s{2,}/.test(title)) {
    errors.push('extra whitespace');
  }
  if (title.includes('_')) {
    errors.push('contains underscore');
  }
  if (/\b[A-Z]\s+[A-Z]\b/.test(title)) {
    errors.push('split acronym');
  }

  const words = title.split(' ');
  words.forEach((rawWord, idx) => {
    const slashParts = rawWord.split('/');
    slashParts.forEach((sp, spIdx) => {
      const clean = sp.replace(/^[(\["'«]+|[)\]"'».,:;!?]+$/g, '');
      if (!clean) return;

      const isFirst = idx === 0 && spIdx === 0;
      const isLast = idx === words.length - 1 && spIdx === slashParts.length - 1;
      const lower = clean.toLocaleLowerCase('pt-PT');

      if (SPECIAL_CASE_TOKENS.has(clean)) return;
      if (/^\d/.test(clean)) return;

      if (UPPERCASE_ACRONYMS.has(lower)) {
        if (clean !== clean.toLocaleUpperCase('pt-PT')) {
          errors.push(`acronym "${clean}" must be uppercase`);
        }
        return;
      }

      if (clean.length >= 2 && clean === clean.toLocaleUpperCase('pt-PT') && /[A-ZÀ-Ú]/.test(clean)) {
        return;
      }

      const first = clean[0];
      const isUpper = first === first.toLocaleUpperCase('pt-PT') && first !== first.toLocaleLowerCase('pt-PT');
      const isLower = first === first.toLocaleLowerCase('pt-PT') && first !== first.toLocaleUpperCase('pt-PT');

      if (isFirst) {
        if (!isUpper) errors.push(`first word "${clean}" must start uppercase`);
      } else if (!isLast && MINOR_WORDS.has(lower)) {
        if (isUpper) errors.push(`interior minor word "${clean}" must be lowercase`);
      } else if (!MINOR_WORDS.has(lower)) {
        if (isLower) errors.push(`relevant word "${clean}" must start uppercase`);
      }
    });
  });

  return errors;
}

test('Schema.org Portuguese localization: all 916 entities and 4202 attributes have valid PT titles and descriptions', async () => {
  const entitiesByName = new Map();
  let entityCount = 0;
  let colCount = 0;
  const problems = [];

  for (const relPath of SCHEMA_FILES) {
    const mod = await import(relPath);
    for (const [exportName, entity] of Object.entries(mod)) {
      if (!entity || typeof entity !== 'object' || entity.pot !== 'relation') continue;
      entityCount++;

      assert.equal(typeof entity.name, 'string', `${exportName}: entity.name must be a string`);
      assert.ok(entity.name.length > 0 && !/\s/.test(entity.name), `${exportName}: entity.name must stay a technical identifier`);
      entitiesByName.set(entity.name, entity);

      const entTitlePt = entity.title?.pt;
      const entTitleErrors = validatePtTitle(entTitlePt);
      if (entTitleErrors.length > 0) {
        problems.push(`Entity ${entity.name} title.pt ("${entTitlePt}"): ${entTitleErrors.join(', ')}`);
      }

      const entDescPt = entity.description?.pt;
      if (typeof entDescPt !== 'string' || !entDescPt.trim()) {
        problems.push(`Entity ${entity.name}: missing description.pt`);
      }

      for (const [colKey, col] of Object.entries(entity.columns || {})) {
        colCount++;
        if (col.name !== colKey) {
          problems.push(`Entity ${entity.name}.${colKey}: technical col.name ("${col.name}") diverged from column key`);
        }

        const colTitlePt = col.title?.pt;
        const colTitleErrors = validatePtTitle(colTitlePt);
        if (colTitleErrors.length > 0) {
          problems.push(`Column ${entity.name}.${colKey} title.pt ("${colTitlePt}"): ${colTitleErrors.join(', ')}`);
        }

        const colDescPt = col.description?.pt;
        if (typeof colDescPt !== 'string' || !colDescPt.trim()) {
          problems.push(`Column ${entity.name}.${colKey}: missing description.pt`);
        }
      }
    }
  }

  assert.equal(entityCount, 916, 'Expected 916 Schema.org entities across the 12 domain files');
  assert.equal(colCount, 4202, 'Expected 4202 attributes across the 916 Schema.org entities');
  assert.equal(
    problems.length,
    0,
    `Found ${problems.length} Schema.org PT localization issue(s):\n  ${problems.slice(0, 30).join('\n  ')}`,
  );

  // Verify hierarchy integrity and schema-registry exports remain intact
  const { ALL_SCHEMA_ENTITIES, getSchemaEntity } = await import('../client/src/schema/schema-registry.js');
  assert.equal(ALL_SCHEMA_ENTITIES.length, 916, 'schema-registry should expose all 916 entities');
  for (const entity of entitiesByName.values()) {
    assert.ok(getSchemaEntity(entity.name), `getSchemaEntity("${entity.name}") should resolve`);
    for (const relCol of ['is_a', 'can_be']) {
      const counterparts = entity.columns?.[relCol]?.association?.counterparts || [];
      for (const cp of counterparts) {
        assert.ok(
          entitiesByName.has(cp.counterpart_entity),
          `${entity.name}.${relCol} counterpart "${cp.counterpart_entity}" should exist`,
        );
      }
    }
  }
});
