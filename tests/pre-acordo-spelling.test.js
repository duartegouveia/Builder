/**
 * Guard test: no Portuguese (`pt:`) user-facing string may contain a known
 * pre-Acordo (pre-1990 Portuguese Orthographic Agreement) spelling.
 *
 * Background: we migrated old spellings (e.g. "actores" -> "atores") by hand
 * across decks, docs and translations to keep the European Portuguese copy
 * consistent with the post-Acordo orthography. Without an automated guard, the
 * old forms can creep back in through new copy. This test scans every `pt:`
 * value in the relation translation dictionary and in the Material teaching
 * decks against a small denylist of common pre-Acordo forms and fails fast on
 * any regression.
 *
 * Scope — Portuguese ONLY:
 *  - We extract ONLY `pt:` values. Spanish (`es:`) legitimately uses words such
 *    as "actores" / "actualizado" and is never read.
 *  - English prose lives under `en:` (and other lang codes) and is never read.
 *  - Code/field identifiers (e.g. `actors_saying`, `actor_believing`) are object
 *    KEYS or technical tokens, not `pt:` prose, so they are naturally ignored.
 *    The few `pt:` values that intentionally echo a code token verbatim (e.g.
 *    "actors_saying") are allow-listed below.
 *
 * To extend: add a new `{ re, modern }` entry to PRE_ACORDO. Keep it small.
 *
 * @see client/src/relation-translations.js — the translation dictionary
 * @see client/src/material/decks/ — Material deck `pt:` copy
 * @see client/src/dictionaries.js — virtual keyboard autocomplete word lists
 * @see client/src/cdm/cdm-i18n.js — CDM entity i18n (incl. common/hr/ps)
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

/**
 * Denylist of common pre-Acordo spellings. Each entry pairs a case-insensitive
 * regex matching the OLD form with the modern (post-Acordo) form to suggest.
 * The `[oa]` / `\b` anchors deliberately avoid matching legitimate English
 * technical terms reused in the app (e.g. "objective"/"objective_only").
 */
const PRE_ACORDO = [
  { re: /\bact(or|ores|riz|rizes)\b/i, modern: 'ator / atores / atriz' },
  { re: /\bactual\w*/i, modern: 'atual… (atual, atualizar, atualidade)' },
  { re: /\bactivid\w*/i, modern: 'atividade…' },
  { re: /\bactiv[oa]s?\b/i, modern: 'ativo / ativa' },
  { re: /\brespectiv[oa]s?\b/i, modern: 'respetivo / respetiva' },
  { re: /óptim\w*/i, modern: 'ótimo / ótima' },
  { re: /\bdirect[oa]s?\b/i, modern: 'direto / direta' },
  { re: /objectiv[oa]s?/i, modern: 'objetivo / objetiva' },
  { re: /\baspect[oa]s?\b/i, modern: 'aspeto / aspetos' },
  { re: /\bacç(ão|ões)\b/i, modern: 'ação / ações' },
  { re: /\bexact\w*/i, modern: 'exato… (exato, exata, exatamente, exatidão)' },
  { re: /\bafect\w*/i, modern: 'afet… (afetar, afetado, afeta)' },
  { re: /óptic\w*/i, modern: 'ótica / ótico' },
  { re: /\bbaptis\w*/i, modern: 'batis… (batismo, batizar)' },
];

/**
 * `pt:` values that intentionally contain a literal English code/field token
 * (shown verbatim as a technical label) and must NOT be flagged.
 */
const ALLOWLIST = new Set([
  'actors_saying',
  'actors_believing',
  'actors_knowing',
]);

const SUPPORTED_DECK_DIR = 'client/src/material/decks';

/**
 * Load the translation dictionary. relation-translations.js is a side-effecting
 * script that assigns onto `window`; provide a minimal global and import it.
 */
async function loadDictionary() {
  if (typeof globalThis.window === 'undefined') globalThis.window = {};
  await import('../client/src/relation-translations.js');
  return globalThis.window.RELATION_TRANSLATIONS;
}

/**
 * Recursively collect every Portuguese string under a `pt` key in `node`.
 * `pt` values may be a string or an array (of strings and/or nested objects).
 * Pushes `{ source, text }` records onto `out`.
 */
function collectPt(node, source, out) {
  if (node == null || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectPt(item, source, out);
    return;
  }
  for (const [key, value] of Object.entries(node)) {
    if (key === 'pt') {
      if (typeof value === 'string') {
        out.push({ source, text: value });
      } else if (Array.isArray(value)) {
        for (const item of value) {
          if (typeof item === 'string') out.push({ source, text: item });
          else collectPt(item, source, out);
        }
      } else {
        collectPt(value, source, out);
      }
    } else {
      collectPt(value, source, out);
    }
  }
}

/**
 * Load the virtual-keyboard autocomplete word lists (`dictionaries.js`) and the
 * CDM entity i18n (`cdm-i18n.js`, which re-exports common/hr/ps) and collect
 * their pt strings. Both are plain ES module exports.
 */
async function collectFromWordLists() {
  const out = [];
  const { dictionaries } = await import('../client/src/dictionaries.js');
  collectPt(dictionaries, 'dictionaries.js:dictionaries', out);
  const { CDM_I18N } = await import('../client/src/cdm/cdm-i18n.js');
  collectPt(CDM_I18N, 'cdm-i18n.js:CDM_I18N', out);
  return out;
}

/** Collect pt strings from the translation dictionary, tagged by their key. */
function collectFromDictionary(dict) {
  const out = [];
  for (const [key, entry] of Object.entries(dict)) {
    if (entry && typeof entry.pt === 'string') {
      out.push({ source: key, text: entry.pt });
    }
  }
  return out;
}

/** Import every deck module and collect pt strings, tagged by file:export. */
async function collectFromDecks() {
  const out = [];
  const files = readdirSync(resolve(root, SUPPORTED_DECK_DIR))
    .filter((f) => f.endsWith('.js'))
    .sort();
  for (const file of files) {
    const mod = await import(`../${SUPPORTED_DECK_DIR}/${file}`);
    for (const [exportName, value] of Object.entries(mod)) {
      collectPt(value, `${file}:${exportName}`, out);
    }
  }
  return out;
}

test('no pre-Acordo Portuguese spellings in pt: strings', async () => {
  const dict = await loadDictionary();
  assert.ok(dict && typeof dict === 'object', 'RELATION_TRANSLATIONS should load');

  const ptStrings = [
    ...collectFromDictionary(dict),
    ...await collectFromDecks(),
    ...await collectFromWordLists(),
  ];
  assert.ok(ptStrings.length > 0, 'expected to collect pt: strings to scan');

  const problems = [];
  for (const { source, text } of ptStrings) {
    if (ALLOWLIST.has(text.trim())) continue;
    for (const { re, modern } of PRE_ACORDO) {
      const m = text.match(re);
      if (m) {
        problems.push(
          `[${source}] "${m[0]}" -> use ${modern}\n      in: "${text}"`,
        );
      }
    }
  }

  assert.equal(
    problems.length,
    0,
    `Found pre-Acordo Portuguese spelling(s) in pt: strings — please use the ` +
      `post-Acordo (1990) form:\n  ${problems.join('\n  ')}`,
  );
});
