/**
 * Guard test: EVERY key in the whole Relation Builder dictionary
 * (`window.RELATION_TRANSLATIONS`) must have a non-empty string value for ALL
 * six supported languages (pt, en, es, fr, it, de).
 *
 * Why this exists: the dictionary's fallback chain (entry[lang] → en → pt → key)
 * means a key with no `en`/`es`/`fr`/`it`/`de` value silently renders in
 * Portuguese for every user, with no error. The narrower
 * `datapot-translation-coverage.test.js` only audits the DataPot/sync UI keys.
 * This test locks down full-language coverage across the entire app, so any new
 * key added without all six languages fails fast and names exactly what's
 * missing.
 *
 * If a key genuinely cannot be translated yet, add it to KNOWN_INCOMPLETE with a
 * reason. That list is asserted to be *shrinking*: an allowlisted key that has
 * since been completed (or removed) fails the test, forcing the entry to be
 * deleted. New gaps are never silently allowed.
 *
 * @see client/src/relation-translations.js — the dictionary + the six language codes
 * @see tests/datapot-translation-coverage.test.js — narrower DataPot/sync guard
 */

import test from 'node:test';
import assert from 'node:assert/strict';

const SUPPORTED_LANGS = ['pt', 'en', 'es', 'fr', 'it', 'de'];

/**
 * Keys that are knowingly missing one or more languages. Keep this list EMPTY
 * whenever possible. Each entry must be `key: 'reason'`. The test asserts every
 * listed key is (a) still present in the dictionary and (b) still actually
 * incomplete — so the list can only shrink, never hide a fixed/removed key.
 *
 * @type {Object<string, string>}
 */
const KNOWN_INCOMPLETE = {};

/**
 * Load the translation dictionary. relation-translations.js is a side-effecting
 * script that assigns onto `window`; provide a minimal global and import it.
 */
async function loadDictionary() {
  if (typeof globalThis.window === 'undefined') {
    globalThis.window = {};
  }
  await import('../client/src/relation-translations.js');
  return globalThis.window.RELATION_TRANSLATIONS;
}

/** A key is "complete" when every supported language has a non-empty string. */
function missingLangsFor(entry) {
  if (!entry || typeof entry !== 'object') return [...SUPPORTED_LANGS];
  return SUPPORTED_LANGS.filter((lang) => {
    const v = entry[lang];
    return typeof v !== 'string' || v.trim() === '';
  });
}

test('every translation key has a value for all six languages', async () => {
  const dict = await loadDictionary();
  assert.ok(dict && typeof dict === 'object', 'RELATION_TRANSLATIONS dictionary should load');

  const keys = Object.keys(dict);
  assert.ok(keys.length > 0, 'expected the dictionary to contain keys');

  const problems = [];

  for (const key of keys.sort()) {
    if (key in KNOWN_INCOMPLETE) continue; // audited separately below
    const missing = missingLangsFor(dict[key]);
    if (missing.length > 0) {
      problems.push(`MISSING TRANSLATIONS: "${key}" lacks [${missing.join(', ')}]`);
    }
  }

  assert.equal(
    problems.length,
    0,
    `Translation coverage gaps (each key + the languages it is missing):\n  ${problems.join('\n  ')}\n\n` +
      `Fill in the missing languages in client/src/relation-translations.js, or — only if a ` +
      `translation genuinely cannot be provided yet — add the key to KNOWN_INCOMPLETE in this test.`,
  );
});

test('KNOWN_INCOMPLETE allowlist only shrinks (no stale or fixed entries)', async () => {
  const dict = await loadDictionary();
  const stale = [];

  for (const [key, reason] of Object.entries(KNOWN_INCOMPLETE)) {
    if (typeof reason !== 'string' || reason.trim() === '') {
      stale.push(`"${key}" must have a non-empty reason explaining why it is allowlisted`);
      continue;
    }
    if (!(key in dict)) {
      stale.push(`"${key}" is no longer in the dictionary — remove it from KNOWN_INCOMPLETE`);
      continue;
    }
    if (missingLangsFor(dict[key]).length === 0) {
      stale.push(`"${key}" now has all six languages — remove it from KNOWN_INCOMPLETE`);
    }
  }

  assert.equal(
    stale.length,
    0,
    `KNOWN_INCOMPLETE allowlist has stale entries (it must only shrink):\n  ${stale.join('\n  ')}`,
  );
});
