/**
 * Reverse guard test: every translation key REFERENCED by the UI source must
 * exist in the dictionary (`window.RELATION_TRANSLATIONS`).
 *
 * The companion forward guards verify the keys that are *present* in the
 * dictionary:
 *   - `translation-coverage-all.test.js` — every dictionary key has all six
 *     languages.
 *   - `datapot-translation-coverage.test.js` — the DataPot/sync keys are fully
 *     covered.
 *
 * Neither catches the opposite problem: UI code that asks for a key which was
 * never added to the dictionary at all (e.g. `t('relation.foo.bar')` with no
 * matching entry). The fallback chain (entry → en → pt → key) means such a call
 * silently renders the raw key string ("relation.foo.bar") to users. This test
 * scans the source for translation lookups — `t()`/`tf()`/`tt()` calls,
 * `data-i18n*` attributes, and translation keys passed positionally through
 * key-passing helpers (e.g. `buildHelpIcon(titleKey, descKey, …)`) — collects
 * the referenced literal keys, and fails when any one is missing from the
 * dictionary, naming the key and the file.
 *
 * Dynamic keys (built at runtime by concatenating a fixed prefix with a value,
 * e.g. `t('relation.kind.' + kind)`) cannot be resolved by a literal scan. They
 * are handled in one of two ways:
 *   - DYNAMIC_KEY_FAMILIES — the suffix set is small and closed, so every
 *     concrete key is enumerated and required to exist (same pattern as
 *     datapot-translation-coverage.test.js).
 *   - DYNAMIC_PREFIX_ALLOWLIST — the suffix is open/data-driven, so the prefix
 *     is acknowledged as runtime-built and skipped.
 * Any dynamic prefix found in the source that is in NEITHER list fails the test,
 * forcing it to be classified. Allowlisted/family prefixes that no longer appear
 * in the source also fail, so the lists can only shrink.
 *
 * @see client/src/relation-translations.js — the dictionary + the six language codes
 * @see tests/translation-coverage-all.test.js — companion forward guard
 * @see tests/datapot-translation-coverage.test.js — reuses the dynamic-family pattern
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const SRC_DIR = resolve(root, 'client/src');

/**
 * Dynamic key families with a closed, enumerable suffix set. Every concrete key
 * (prefix + suffix) is required to exist in the dictionary.
 * @type {Object<string, string[]>}
 */
const DYNAMIC_KEY_FAMILIES = {
  'relation.datapot.validity_': ['valid', 'invalid', 'pending'],
  'relation.datapot.decision_': ['accepted', 'rejected', 'pending'],
  'relation.datapot.stance_': ['confirm', 'refute'],
  'relation.datapot.timeline.span_unit_': ['min', 'hours', 'days', 'weeks', 'months', 'years'],
  'relation.datapot.timeline.preset_': ['7d', '30d', '90d', 'this_year'],
};

/**
 * Dynamic prefixes whose suffix is open/data-driven (a kind name, an operator,
 * a row-operation action, a reason code, …). The resolved key cannot be checked
 * statically, so the prefix is acknowledged here and skipped. Each entry needs a
 * reason. The test asserts every listed prefix still appears in the source, so
 * this list can only shrink.
 * @type {Object<string, string>}
 */
const DYNAMIC_PREFIX_ALLOWLIST = {
  'relation.advsearch.': 'suffix is an operator/value token chosen at runtime',
  'relation.agenda.mode.': 'suffix is a calendar view-mode id',
  'relation.bank_account.type_': 'suffix is a bank-account type from data',
  'relation.color.panel_': 'suffix is a named-colors panel id',
  'relation.demo.distribution_': 'suffix is a demo distribution type',
  'relation.feedback.state_': 'suffix is a feedback state from data',
  'relation.feedback.type_': 'suffix is a feedback type from data',
  'relation.kind.': 'suffix is an attribute kind id (open set)',
  'relation.number.': 'suffix is a numeric-validation error key',
  'relation.paper_form.col_width_unit_': 'suffix is a column-width unit',
  'relation.paper_form.row_height_': 'suffix is a row-height size token',
  'relation.rowops.': 'suffix is a row-operation action slug',
  'relation.structure.fv_': 'suffix is a field-validation rule key',
  'relation.structure.fv_sev_': 'suffix is a field-validation severity',
  'relation.virtual.readonly_reason_': 'suffix is a virtual-cell read-only reason',
};

/** Recursively collect every `.js` file under client/src. */
function listJsFiles(dir) {
  const out = [];
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, ent.name);
    if (ent.isDirectory()) out.push(...listJsFiles(full));
    else if (ent.isFile() && ent.name.endsWith('.js')) out.push(full);
  }
  return out;
}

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
 * Scan the source for referenced `relation.*` keys.
 *  - `t()`/`tf()`/`tt()` calls whose first argument is a literal string.
 *  - `data-i18n`, `data-i18n-placeholder`, `data-i18n-title` attributes.
 *  - Translation keys passed positionally into key-passing helpers
 *    (`buildHelpIcon(titleKey, descKey, …)`). These keys never reach a `t()`
 *    call site literally — the helper resolves them internally — so a single-arg
 *    scan would miss them and let an undefined help-tooltip key ship silently.
 * A captured literal ending in `.` or `_` is a dynamic prefix being
 * concatenated with a value; everything else is a complete key.
 *
 * @returns {{ complete: Map<string,string>, prefixes: Map<string,string> }}
 *   complete: key → first file that referenced it
 *   prefixes: dynamic prefix → first file that referenced it
 */
function scanReferences() {
  const complete = new Map();
  const prefixes = new Map();

  // `t('key'` / `tf("key"` / `tt(`key` — first arg only, relation.* namespace.
  const callRe = /\b(?:t|tf|tt)\(\s*(['"`])(relation\.[A-Za-z0-9_.]+)\1/g;
  // data-i18n="key", data-i18n-placeholder="key", data-i18n-title="key".
  const dataI18nRe = /data-i18n(?:-placeholder|-title)?=(['"`])(relation\.[A-Za-z0-9_.]+)\1/g;
  // Single-key regexes whose only relevant key lives in capture group 2.
  const singleKeyRes = [callRe, dataI18nRe];

  // buildHelpIcon(titleKey, descKey, …) — two translation keys passed
  // positionally (capture groups 2 and 4). Add similar key-passing helpers
  // here as they appear.
  const helpIconRe =
    /\bbuildHelpIcon\(\s*(['"`])(relation\.[A-Za-z0-9_.]+)\1\s*,\s*(['"`])(relation\.[A-Za-z0-9_.]+)\3/g;

  for (const file of listJsFiles(SRC_DIR)) {
    const rel = file.slice(root.length + 1);
    const src = readFileSync(file, 'utf8');
    const record = (key) => {
      const bucket = /[._]$/.test(key) ? prefixes : complete;
      if (!bucket.has(key)) bucket.set(key, rel);
    };
    for (const re of singleKeyRes) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(src))) record(m[2]);
    }
    helpIconRe.lastIndex = 0;
    let hm;
    while ((hm = helpIconRe.exec(src))) {
      record(hm[2]);
      record(hm[4]);
    }
  }
  return { complete, prefixes };
}

test('every referenced translation key exists in the dictionary', async () => {
  const dict = await loadDictionary();
  assert.ok(dict && typeof dict === 'object', 'RELATION_TRANSLATIONS dictionary should load');

  const { complete, prefixes } = scanReferences();
  assert.ok(complete.size > 0, 'expected to find referenced translation keys in the source');

  const problems = [];

  // 1. Every complete literal key must exist.
  for (const [key, file] of [...complete].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (!dict[key] || typeof dict[key] !== 'object') {
      problems.push(`MISSING KEY: "${key}" referenced in ${file} has no dictionary entry`);
    }
  }

  // 2. Every enumerated dynamic family key must exist.
  for (const [prefix, suffixes] of Object.entries(DYNAMIC_KEY_FAMILIES)) {
    for (const suffix of suffixes) {
      const key = prefix + suffix;
      if (!dict[key] || typeof dict[key] !== 'object') {
        problems.push(`MISSING KEY: dynamic "${key}" (family "${prefix}") has no dictionary entry`);
      }
    }
  }

  assert.equal(
    problems.length,
    0,
    `Referenced-but-undefined translation keys (add them to client/src/relation-translations.js):\n  ` +
      problems.join('\n  '),
  );
});

test('every dynamic key prefix is classified (family or allowlist) and still used', async () => {
  const { prefixes } = scanReferences();
  const families = new Set(Object.keys(DYNAMIC_KEY_FAMILIES));
  const allowlisted = new Set(Object.keys(DYNAMIC_PREFIX_ALLOWLIST));

  const problems = [];

  // 1. Every dynamic prefix found in the source must be classified.
  for (const [prefix, file] of [...prefixes].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (!families.has(prefix) && !allowlisted.has(prefix)) {
      problems.push(
        `UNCLASSIFIED PREFIX: "${prefix}" (referenced in ${file}) is built at runtime. ` +
          `Add it to DYNAMIC_KEY_FAMILIES (enumerate its suffixes) or DYNAMIC_PREFIX_ALLOWLIST.`,
      );
    }
  }

  // 2. Allowlist / family entries must still be referenced (only shrink).
  for (const prefix of [...families, ...allowlisted]) {
    if (!prefixes.has(prefix)) {
      problems.push(
        `STALE PREFIX: "${prefix}" is classified but no longer referenced in the source — remove it.`,
      );
    }
  }

  // 3. Allowlist reasons must be non-empty.
  for (const [prefix, reason] of Object.entries(DYNAMIC_PREFIX_ALLOWLIST)) {
    if (typeof reason !== 'string' || reason.trim() === '') {
      problems.push(`"${prefix}" must have a non-empty reason in DYNAMIC_PREFIX_ALLOWLIST`);
    }
  }

  assert.equal(problems.length, 0, `Dynamic-prefix classification problems:\n  ${problems.join('\n  ')}`);
});
