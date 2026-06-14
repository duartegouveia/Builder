/**
 * Guard test: every translation key referenced by the DataPot epistemic tools
 * and the Sincronizar (sync) panel must exist in the dictionary with a non-empty
 * value for ALL six supported languages (pt, en, es, fr, it, de).
 *
 * Without this guard, a future change can reference a `relation.datapot.*` or
 * `relation.sync.*` key in the UI that has no dictionary entry — it would
 * silently fall back to Portuguese/English instead of failing. This test scans
 * the source of the four UI modules, collects the keys they reference
 * (including the dynamic suffix patterns `validity_*`, `decision_*`,
 * `stance_*`), and asserts full coverage so a missing key/language fails fast.
 *
 * @see client/src/relation-translations.js — the dictionary + the six language codes
 * @see client/src/ui/datapot-panel.js, datapot-timeline.js, datapot-inbox.js, sync-panel.js
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const SUPPORTED_LANGS = ['pt', 'en', 'es', 'fr', 'it', 'de'];

// The UI modules whose translation key references we audit.
const UI_MODULES = [
  'client/src/ui/datapot-panel.js',
  'client/src/ui/datapot-timeline.js',
  'client/src/ui/datapot-inbox.js',
  'client/src/ui/sync-panel.js',
];

/**
 * Dynamic key families: the code builds these keys at runtime by concatenating
 * a fixed prefix with a value, e.g. `t('relation.datapot.validity_' + validity)`.
 * A plain literal scan cannot see the resolved keys, so we enumerate every
 * possible suffix the code can produce and require all of them.
 */
const DYNAMIC_KEY_FAMILIES = {
  'relation.datapot.validity_': ['valid', 'invalid', 'pending'],
  'relation.datapot.decision_': ['accepted', 'rejected', 'pending'],
  'relation.datapot.stance_': ['confirm', 'refute'],
  'relation.datapot.timeline.span_unit_': ['min', 'hours', 'days', 'weeks', 'months', 'years'],
  'relation.datapot.timeline.preset_': ['7d', '30d', '90d', 'this_year'],
};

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

/**
 * Collect every `relation.datapot.*` / `relation.sync.*` translation key
 * referenced across the UI modules.
 *
 *  - Literal keys are matched directly.
 *  - For dynamic families, the literal scan picks up the prefix as
 *    `relation.datapot.validity_` (trailing underscore); we drop those bare
 *    prefixes and expand them into their full set of concrete suffixes.
 */
function collectReferencedKeys() {
  const literal = new Set();
  const keyRegex = /relation\.(?:datapot|sync)\.[A-Za-z0-9_.]+/g;

  for (const rel of UI_MODULES) {
    const src = readFileSync(resolve(root, rel), 'utf8');
    const matches = src.match(keyRegex) || [];
    for (const m of matches) literal.add(m);
  }

  const dynamicPrefixes = new Set(Object.keys(DYNAMIC_KEY_FAMILIES));
  const keys = new Set();

  for (const k of literal) {
    // Drop the bare dynamic prefixes (e.g. "relation.datapot.validity_");
    // they are expanded below into concrete keys.
    if (dynamicPrefixes.has(k)) continue;
    keys.add(k);
  }

  // Make sure the dynamic prefixes actually still appear in the source — if a
  // family stops being used, we want to know rather than silently asserting
  // keys nobody references.
  for (const prefix of dynamicPrefixes) {
    assert.ok(
      literal.has(prefix),
      `Expected dynamic key prefix "${prefix}" to be referenced by a UI module, ` +
        `but it was not found. Update DYNAMIC_KEY_FAMILIES in this test.`,
    );
    for (const suffix of DYNAMIC_KEY_FAMILIES[prefix]) {
      keys.add(prefix + suffix);
    }
  }

  return keys;
}

test('all DataPot/sync UI translation keys exist for every language', async () => {
  const dict = await loadDictionary();
  assert.ok(dict && typeof dict === 'object', 'RELATION_TRANSLATIONS dictionary should load');

  const keys = collectReferencedKeys();
  assert.ok(keys.size > 0, 'expected to find referenced datapot/sync keys in the UI modules');

  const problems = [];

  for (const key of [...keys].sort()) {
    const entry = dict[key];
    if (!entry || typeof entry !== 'object') {
      problems.push(`MISSING KEY: "${key}" is referenced in the UI but has no dictionary entry`);
      continue;
    }
    const missingLangs = SUPPORTED_LANGS.filter((lang) => {
      const v = entry[lang];
      return typeof v !== 'string' || v.trim() === '';
    });
    if (missingLangs.length > 0) {
      problems.push(`MISSING TRANSLATIONS: "${key}" lacks [${missingLangs.join(', ')}]`);
    }
  }

  assert.equal(
    problems.length,
    0,
    `Translation coverage gaps for DataPot/sync UI keys:\n  ${problems.join('\n  ')}`,
  );
});
