/**
 * Coverage and display-resolution tests for Portuguese localization of
 * Principal, Superadmin (`ENTITIES_AS_JSON`, 43 relations) and Epistémico
 * (`ALL_EPISTEMIC_ENTITIES`, 3 relations), plus `att.title` resolution in
 * `client/src/core/attribute-display.js`.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { ENTITIES_AS_JSON } from '../client/src/entities_as_json.js';
import { ALL_EPISTEMIC_ENTITIES } from '../client/src/epistemic/epistemic-entities.js';
import {
  getAttDisplayName,
  getAttFullName,
  getAttI18nTitle,
} from '../client/src/core/attribute-display.js';

const ALL_TARGET_RELATIONS = [...ENTITIES_AS_JSON, ...ALL_EPISTEMIC_ENTITIES];

/**
 * Portuguese articles, prepositions, and conjunctions that remain lowercase
 * when they do not start a display name.
 */
const PT_MINOR_WORDS = new Set([
  'a', 'à', 'às', 'ao', 'aos', 'as',
  'com', 'da', 'das', 'de', 'do', 'dos',
  'e', 'em', 'na', 'nas', 'no', 'nos',
  'o', 'os', 'ou', 'para', 'por',
  'sem', 'sob', 'sobre',
  'um', 'uma', 'uns', 'umas',
]);

/**
 * Acronyms that must stay uppercase whenever they appear as standalone tokens.
 */
const PT_ACRONYMS = new Set([
  'ID', 'EAN', 'IBAN', 'URL', 'RBAC', 'GLN', 'EDI', 'MFA',
  'DUNS', 'EIN', 'SSN', 'UOM', 'VAT', 'IVA', 'HTML', 'IGTIN',
  'GTIN', 'RAW', 'CSS', 'API', 'CSV', 'JSON', 'PDF', 'UI',
]);

const PRE_ACORDO_RE = [
  /\bact(or|ores|riz|rizes)\b/i,
  /\bactual\w*/i,
  /\bactivid\w*/i,
  /\bactiv[oa]s?\b/i,
  /\brespectiv[oa]s?\b/i,
  /\bdirect[oa]s?\b/i,
  /\bacç(ão|ões)\b/i,
  /\bexact\w*/i,
];

/**
 * Validates that a Portuguese display name:
 * - is a non-empty trimmed string
 * - contains no underscores or raw technical prefix markers (`>`)
 * - uses Title Case on every relevant word (preserving minor PT words in
 *   lowercase when non-initial, and known acronyms in uppercase)
 */
function checkPtDisplayName(label, context) {
  const issues = [];
  if (typeof label !== 'string' || !label.trim()) {
    issues.push(`${context}: missing or empty Portuguese display name`);
    return issues;
  }
  if (label.includes('_')) {
    issues.push(`${context}: display name contains underscore ("${label}")`);
  }
  if (label.startsWith('>')) {
    issues.push(`${context}: display name starts with ">" ("${label}")`);
  }

  // Split on whitespace, slashes, or hyphens while ignoring wrapping punctuation like ()
  const words = label.split(/[\s/]+/).filter(Boolean);
  for (let i = 0; i < words.length; i++) {
    const clean = words[i].replace(/^[(\["']+|[)\]"'.,:;!?]+$/g, '');
    if (!clean) continue;

    // Handle hyphenated Portuguese compounds (e.g. "Palavra-Passe", "Palavra-Chave")
    const parts = clean.split('-').filter(Boolean);
    for (let p = 0; p < parts.length; p++) {
      const token = parts[p];
      const isFirstWord = i === 0 && p === 0;
      const upper = token.toUpperCase();
      const lower = token.toLowerCase();

      if (PT_ACRONYMS.has(upper)) {
        if (token !== upper) {
          issues.push(`${context}: acronym "${token}" should be "${upper}" in "${label}"`);
        }
        continue;
      }

      if (!isFirstWord && PT_MINOR_WORDS.has(lower)) {
        if (token !== lower) {
          issues.push(`${context}: minor word "${token}" should be lowercase "${lower}" in "${label}"`);
        }
        continue;
      }

      const firstChar = token[0];
      if (firstChar !== firstChar.toLocaleUpperCase('pt-PT') || firstChar === firstChar.toLocaleLowerCase('pt-PT')) {
        // Allow numeric tokens, reject lowercase letters
        if (/\p{L}/u.test(firstChar)) {
          issues.push(`${context}: relevant word "${token}" must start with uppercase in "${label}"`);
        }
      }
    }
  }
  return issues;
}

function makeState(columns) {
  const columnNames = Object.keys(columns);
  const columnAtts = columnNames.map((k) => columns[k]);
  return { columnNames, columnAtts };
}

test('attribute-display resolves localized att.title when att.name is a plain technical identifier', () => {
  const prevWindow = globalThis.window;
  globalThis.window = { currentLang: 'pt' };
  try {
    const st = makeState({
      childTaxon: {
        attribute_kind: ['association'],
        name: 'childTaxon',
        title: { pt: 'Táxon Filho', en: 'Child Taxon' },
      },
      id: {
        attribute_kind: ['id'],
        name: 'id',
        title: { en: 'ID' },
      },
      localizedNameWins: {
        attribute_kind: ['string'],
        name: { pt: 'Nome Localizado', en: 'Localized Name' },
        title: { pt: 'Título Ignorado', en: 'Ignored Title' },
      },
      shortNameWins: {
        attribute_kind: ['string'],
        name: 'tech_col',
        title: { pt: 'Título Completo', en: 'Full Title' },
        short_name: { pt: 'Curto', en: 'Short' },
      },
      plainStringNameOnly: {
        attribute_kind: ['string'],
        name: 'Plain Label',
      },
    });

    assert.equal(getAttDisplayName(st, 0), 'Táxon Filho');
    assert.equal(getAttFullName(st, 0), 'Táxon Filho');
    assert.equal(getAttI18nTitle(st, 0), 'Táxon Filho');

    // Falls back to en when pt is absent in att.title
    assert.equal(getAttDisplayName(st, 1), 'ID');
    assert.equal(getAttFullName(st, 1), 'ID');
    assert.equal(getAttI18nTitle(st, 1), 'ID');

    // Localized att.name retains precedence over att.title
    assert.equal(getAttDisplayName(st, 2), 'Nome Localizado');
    assert.equal(getAttFullName(st, 2), 'Nome Localizado');
    assert.equal(getAttI18nTitle(st, 2), 'Nome Localizado');

    // att.short_name retains precedence in getAttDisplayName, while FullName/I18nTitle use title
    assert.equal(getAttDisplayName(st, 3), 'Curto');
    assert.equal(getAttFullName(st, 3), 'Título Completo');
    assert.equal(getAttI18nTitle(st, 3), 'Título Completo');

    // Plain string name still works when title is absent
    assert.equal(getAttDisplayName(st, 4), 'Plain Label');
    assert.equal(getAttFullName(st, 4), 'Plain Label');
    assert.equal(getAttI18nTitle(st, 4), 'Plain Label');

    // Switching language to English resolves en from att.title
    globalThis.window.currentLang = 'en';
    assert.equal(getAttDisplayName(st, 0), 'Child Taxon');
    assert.equal(getAttFullName(st, 0), 'Child Taxon');
    assert.equal(getAttI18nTitle(st, 0), 'Child Taxon');
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});

test('all 43 Principal/Superadmin and 3 Epistemic relations have PT titles, descriptions, and normalized attribute names', () => {
  assert.equal(ENTITIES_AS_JSON.length, 43, 'expected 43 Principal/Superadmin entities');
  assert.equal(ALL_EPISTEMIC_ENTITIES.length, 3, 'expected 3 Epistemic entities');

  const prevWindow = globalThis.window;
  globalThis.window = { currentLang: 'pt' };
  const problems = [];

  try {
    for (const rel of ALL_TARGET_RELATIONS) {
      const entityCtx = `entity "${rel.name}"`;

      // Entity title (pt + en)
      if (!rel.title || typeof rel.title !== 'object') {
        problems.push(`${entityCtx}: missing localized title object`);
      } else {
        problems.push(...checkPtDisplayName(rel.title.pt, `${entityCtx}.title.pt`));
        if (typeof rel.title.en !== 'string' || !rel.title.en.trim()) {
          problems.push(`${entityCtx}: missing title.en`);
        }
      }

      // Entity description (pt + en)
      const desc = rel._i18n_desc;
      if (!desc || typeof desc !== 'object' || typeof desc.pt !== 'string' || !desc.pt.trim()) {
        problems.push(`${entityCtx}: missing _i18n_desc.pt`);
      } else {
        for (const re of PRE_ACORDO_RE) {
          if (re.test(desc.pt)) {
            problems.push(`${entityCtx}._i18n_desc.pt: pre-Acordo spelling in "${desc.pt}"`);
          }
        }
      }
      if (!desc || typeof desc !== 'object' || typeof desc.en !== 'string' || !desc.en.trim()) {
        problems.push(`${entityCtx}: missing _i18n_desc.en`);
      }

      // Every column (including id/ID)
      const st = makeState(rel.columns);
      const colNames = Object.keys(rel.columns);
      for (let i = 0; i < colNames.length; i++) {
        const colKey = colNames[i];
        const att = rel.columns[colKey];
        const colCtx = `${rel.name}.${colKey}`;

        if (!att || typeof att !== 'object' || !Array.isArray(att.attribute_kind)) {
          problems.push(`${colCtx}: column must be an attribute object with attribute_kind`);
          continue;
        }

        // Localized name.pt
        if (!att.name || typeof att.name !== 'object' || typeof att.name.pt !== 'string' || !att.name.pt.trim()) {
          problems.push(`${colCtx}: missing localized name.pt`);
        } else {
          problems.push(...checkPtDisplayName(att.name.pt, `${colCtx}.name.pt`));
        }

        // Localized short_name.pt when present
        if (att.short_name !== undefined) {
          if (typeof att.short_name !== 'object' || typeof att.short_name.pt !== 'string' || !att.short_name.pt.trim()) {
            problems.push(`${colCtx}: short_name must be a localized object with pt`);
          } else {
            problems.push(...checkPtDisplayName(att.short_name.pt, `${colCtx}.short_name.pt`));
          }
        }

        // Localized description.pt
        if (!att.description || typeof att.description !== 'object' || typeof att.description.pt !== 'string' || !att.description.pt.trim()) {
          problems.push(`${colCtx}: missing localized description.pt`);
        } else {
          for (const re of PRE_ACORDO_RE) {
            if (re.test(att.description.pt)) {
              problems.push(`${colCtx}.description.pt: pre-Acordo spelling in "${att.description.pt}"`);
            }
          }
        }

        // Verify live UI display helpers produce valid PT labels with zero underscores
        problems.push(...checkPtDisplayName(getAttDisplayName(st, i), `${colCtx} getAttDisplayName(pt)`));
        problems.push(...checkPtDisplayName(getAttFullName(st, i), `${colCtx} getAttFullName(pt)`));
        problems.push(...checkPtDisplayName(getAttI18nTitle(st, i), `${colCtx} getAttI18nTitle(pt)`));
      }
    }
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }

  assert.equal(
    problems.length,
    0,
    `Found ${problems.length} Portuguese localization issue(s):\n  ${problems.join('\n  ')}`,
  );
});
