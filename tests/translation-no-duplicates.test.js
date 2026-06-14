/**
 * Guard test: EVERY translation key in the Relation Builder dictionary
 * (`client/src/relation-translations.js`) must be declared exactly once.
 *
 * Why this exists: the dictionary is a plain JS object, so when a key is
 * declared twice the later declaration silently overwrites the earlier one —
 * with no error. An editor can then change the "wrong" (shadowed) copy of a key
 * and see no effect in the UI. This already caused a real wording conflict
 * (`relation.rowops.view`: the discarded copy said "Visualizar", the winner
 * "Ver").
 *
 * Because duplicates collapse the moment the object is parsed, this test scans
 * the RAW SOURCE TEXT (it cannot use the loaded object — by then the duplicates
 * are already gone). It mirrors the source-aware style of
 * tests/translation-coverage-all.test.js.
 *
 * @see client/src/relation-translations.js — the dictionary
 * @see tests/translation-coverage-all.test.js — companion full-language coverage guard
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DICT_PATH = fileURLToPath(
  new URL('../client/src/relation-translations.js', import.meta.url),
);

/**
 * Match a top-level dictionary entry line of the form:
 *   "relation.some.key": { pt: "...", en: "...", ... }
 * The trailing `{ <lang>:` anchor avoids matching language sub-keys or other
 * object literals that happen to contain colons.
 */
const ENTRY_RE = /^\s*(["'])([^"']+)\1\s*:\s*\{\s*(?:pt|en|es|fr|it|de)\s*:/;

test('every translation key is declared exactly once', () => {
  const src = readFileSync(DICT_PATH, 'utf8');
  const lines = src.split('\n');

  const occurrences = new Map(); // key -> [lineNumber, ...]
  lines.forEach((line, i) => {
    const m = line.match(ENTRY_RE);
    if (m) {
      const key = m[2];
      if (!occurrences.has(key)) occurrences.set(key, []);
      occurrences.get(key).push(i + 1);
    }
  });

  assert.ok(occurrences.size > 0, 'expected to find translation keys in the source');

  const duplicates = [...occurrences.entries()].filter(([, lineNos]) => lineNos.length > 1);

  assert.equal(
    duplicates.length,
    0,
    `Duplicate translation keys found (each is declared more than once; the later ` +
      `declaration silently wins and the earlier copy is discarded). Remove the ` +
      `shadowed copy in client/src/relation-translations.js, keeping the intended value:\n  ` +
      duplicates
        .map(([key, lineNos]) => `"${key}" declared ${lineNos.length}× on lines ${lineNos.join(', ')}`)
        .join('\n  '),
  );
});
