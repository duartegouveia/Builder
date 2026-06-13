/**
 * @file server/validate/harness.js — Wires the client Integrity Check for the server.
 *
 * This module reuses the EXACT same `checkRelationIntegrity` engine the browser
 * UI uses (no rule duplication), by providing the small set of globals it
 * expects: the `window._rb` registry (defaults, calendar metadata, the active
 * entities map, and two tiny helpers) plus the Portuguese translation engine
 * (`t`/`tf`) loaded from the canonical dictionary.
 *
 * Import order matters — `./globals.js` runs first so `globalThis.window`
 * exists before the translation/integrity modules touch it at load time.
 */

import './globals.js';
import { DEFAULT_REL_OPTIONS, ATT_KIND_MAP } from '../../client/src/core/constants.js';
import { CALENDAR_DEFINITIONS, checkCalendarConsistency } from '../../client/src/calendar-engine.js';
import '../../client/src/relation-translations.js';
import { checkRelationIntegrity } from '../../client/src/data/integrity.js';

/**
 * Server-side mirror of the builder's `getActiveKind`. Returns the raw active
 * kind of an att object (its `_active_kind` or first declared `attribute_kind`),
 * with no type mapping applied — used by integrity rules that compare against
 * kind identifiers directly.
 *
 * @param {*} colValue - A column definition (string kind or att object).
 * @returns {string|null} The raw active kind, or null when not an att object.
 */
function getActiveKind(colValue) {
  if (colValue && typeof colValue === 'object' && Array.isArray(colValue.attribute_kind)) {
    return colValue._active_kind || colValue.attribute_kind[0];
  }
  return null;
}

/**
 * Server-side mirror of the builder's `resolveColumnKind`. Kept tiny and in
 * sync with `client/src/relation-builder.js` (it only reads `ATT_KIND_MAP`,
 * a canonical constant). Resolves a column definition to its concrete kind
 * token (e.g. an att object's active kind, or a bare string kind).
 *
 * @param {*} colValue - A column definition (string kind or att object).
 * @returns {string} The resolved kind token.
 */
function resolveColumnKind(colValue) {
  if (typeof colValue === 'string') return colValue;
  if (colValue && typeof colValue === 'object' && Array.isArray(colValue.attribute_kind) && colValue.attribute_kind.length > 0) {
    return ATT_KIND_MAP[getActiveKind(colValue)] || getActiveKind(colValue);
  }
  return 'string';
}

/**
 * Languages the validation report can be rendered in. Mirrors the locales
 * shipped in `client/src/relation-translations.js`. Anything outside this set
 * (or absent) falls back to Portuguese, the project default.
 */
export const SUPPORTED_LANGS = ['pt', 'en', 'es', 'fr', 'it', 'de'];

/**
 * Resolves an arbitrary language request to a supported locale, defaulting to
 * Portuguese. Keeps the report localized to the author's language while
 * preserving the existing Portuguese output as the fallback.
 *
 * @param {*} lang - Requested language code (e.g. 'en', 'fr').
 * @returns {string} A supported language code.
 */
export function resolveLang(lang) {
  return (typeof lang === 'string' && SUPPORTED_LANGS.includes(lang)) ? lang : 'pt';
}

/**
 * Sets the active language read by the `t()`/`tf()` translation engine for the
 * remainder of the current validation run. Use this before producing any
 * validator-owned message so the whole report renders in one language.
 *
 * @param {*} lang - Requested language code.
 * @returns {string} The resolved (supported) language that was applied.
 */
export function setValidationLang(lang) {
  const resolved = resolveLang(lang);
  globalThis.window.currentLang = resolved;
  return resolved;
}

/**
 * Populates the `window._rb` registry that `checkRelationIntegrity` reads from.
 * Call once per validation run with the entities map built from the submitted
 * model so that association bidirectionality and IS-A parent checks resolve
 * against the relations the specialist actually provided.
 *
 * @param {Object<string, Object>} allEntities - Map of relation name → relation.
 * @param {*} [lang] - Author's language for the report (defaults to Portuguese).
 */
export function configureIntegrityGlobals(allEntities, lang) {
  if (!globalThis.window._rb) globalThis.window._rb = {};
  Object.assign(globalThis.window._rb, {
    DEFAULT_REL_OPTIONS,
    CALENDAR_DEFINITIONS,
    all_entities: allEntities || {},
    resolveColumnKind,
    getActiveKind,
    checkCalendarConsistency,
  });
  setValidationLang(lang);
}

export { checkRelationIntegrity };
