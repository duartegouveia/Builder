/**
 * @file core/attribute-display.js — Attribute naming & i18n display helpers
 *
 * Cohesive group of read-only helpers for resolving the human-facing
 * display text of a relation's columns and values: localized column
 * titles, short/full names, generic i18n-object resolution, kind label
 * translation, and named-color lookup. Extracted from the Relation
 * Builder God object.
 *
 * These functions depend only on:
 * - `getAtt` (column-introspection)
 * - `NAMED_COLORS_RELATION` (constants)
 * - the global `window.t` translation function and `window.currentLang`
 *
 * so they need no dependency injection.
 */

import { getAtt } from './column-introspection.js';
import { NAMED_COLORS_RELATION } from './constants.js';
import { resolveKindType } from './kind-registry.js';

/** Translation shim resolving against the global i18n table. */
function t(k) { return (typeof window !== 'undefined' && window.t ? window.t : function (x) { return x; })(k); }

/**
 * Gets the internationalized title for a column, trying localized att.name, then att.title,
 * then string att.name, then att.short_name with language fallback (current → en → pt).
 * Falls back to the raw column name.
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {string} The localized column title
 */
export function getAttI18nTitle(st, colIdx) {
  const att = getAtt(st, colIdx);
  if (att) {
    const name = att.name;
    if (name && typeof name === 'object') {
      const resolved = getI18nText(name);
      if (resolved) return resolved;
    }
    const title = att.title;
    if (title) {
      const resolved = getI18nText(title);
      if (resolved) return resolved;
    }
    if (name && typeof name === 'string') return name;
    const shortName = att.short_name;
    if (shortName) {
      const resolved = getI18nText(shortName);
      if (resolved) return resolved;
    }
  }
  return st.columnNames[colIdx];
}

/**
 * Gets the display name for a column, preferring short_name, then localized name,
 * then localized title, then string name.
 * Uses getI18nText for localization resolution.
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {string} The display name
 */
export function getAttDisplayName(st, colIdx) {
  const att = getAtt(st, colIdx);
  if (att) {
    const shortName = att.short_name;
    if (shortName) {
      const resolved = getI18nText(shortName);
      if (resolved) return resolved;
    }
    const name = att.name;
    if (name && typeof name === 'object') {
      const resolved = getI18nText(name);
      if (resolved) return resolved;
    }
    const title = att.title;
    if (title) {
      const resolved = getI18nText(title);
      if (resolved) return resolved;
    }
    if (name && typeof name === 'string') return name;
  }
  return st.columnNames[colIdx];
}

/**
 * Gets the full (non-abbreviated) name for a column, preferring localized att.name,
 * then att.title, then string att.name.
 * Falls back to raw column name from st.columnNames.
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {string} The full column name
 */
export function getAttFullName(st, colIdx) {
  const att = getAtt(st, colIdx);
  if (att) {
    const name = att.name;
    if (name && typeof name === 'object') {
      const resolved = getI18nText(name);
      if (resolved) return resolved;
    }
    const title = att.title;
    if (title) {
      const resolved = getI18nText(title);
      if (resolved) return resolved;
    }
    if (name && typeof name === 'string') return name;
  }
  return st.columnNames[colIdx];
}

/**
 * Resolves an internationalized text value. Supports strings, i18n objects ({pt:'...', en:'...'}),
 * and falls back to first value or String coercion.
 * @param {string|object|*} value - The text or i18n object
 * @param {string} [lang] - Language code override; defaults to window.currentLang or 'pt'
 * @returns {string} The resolved text
 */
export function getI18nText(value, lang) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    const l = lang || window.currentLang || 'pt';
    return value[l] || value.en || value.pt || Object.values(value)[0] || '';
  }
  return String(value);
}

/**
 * Looks up a translation for a single kind token, treating empty strings or
 * raw-key echoes (`'relation.kind.' + token`) as missing translations.
 * @param {string} token - Kind identifier token
 * @returns {string|null} Translated label or null if missing
 */
function lookupKindTranslation(token) {
  if (!token) return null;
  var translated = t('relation.kind.' + token);
  if (typeof translated === 'string' && translated.trim() !== '' && translated !== 'relation.kind.' + token) {
    return translated;
  }
  return null;
}

/**
 * Translates a column kind into a human-readable label using the i18n system.
 * Handles 'lookup:target' and 'derived:target' compound kinds recursively.
 * Fallback order: direct translation -> normalized kind (`resolveKindType`)
 * translation -> raw technical kind name without any `relation.kind.` prefix.
 * Direct lookup runs before normalization so distinct labels (e.g. `media` vs `file`)
 * are preserved.
 * @param {string} kind - The kind string (e.g., 'string', 'text', 'lookup:text')
 * @returns {string} Translated label or the technical kind name if no translation found
 */
export function translateKind(kind) {
  if (!kind) return '';
  if (kind.indexOf('lookup:') === 0) {
    var lookupTarget = kind.substring(7);
    var translatedLookup = lookupKindTranslation('lookup') || 'Lookup';
    var translatedTarget = lookupTarget ? translateKind(lookupTarget) : '';
    return translatedLookup + ':' + translatedTarget;
  }
  if (kind.indexOf('derived:') === 0) {
    var derivedTarget = kind.substring(8);
    var translatedDerived = lookupKindTranslation('derived') || 'Derived';
    var translatedDerivedTarget = derivedTarget ? translateKind(derivedTarget) : '';
    return translatedDerived + ':' + translatedDerivedTarget;
  }
  var direct = lookupKindTranslation(kind);
  if (direct) return direct;
  var normalized = resolveKindType(kind);
  if (normalized && normalized !== kind) {
    var normalizedLabel = lookupKindTranslation(normalized);
    if (normalizedLabel) return normalizedLabel;
  }
  return kind;
}

/**
 * Looks up a human-readable color name from a hex value using the NAMED_COLORS_RELATION.
 * Performs case-insensitive hex comparison and resolves i18n color names.
 * @param {string} hex - Hex color string (e.g., '#FF0000')
 * @returns {string|null} Localized color name or null if not found
 */
export function getNamedColorName(hex) {
  if (!hex) return null;
  const h = hex.toUpperCase();
  const colNames = Object.keys(NAMED_COLORS_RELATION.columns);
  const hexIdx = colNames.indexOf('hex');
  const nameIdx = colNames.indexOf('name');
  for (let i = 0; i < NAMED_COLORS_RELATION.items.length; i++) {
    if (NAMED_COLORS_RELATION.items[i][hexIdx].toUpperCase() === h) {
      const nameVal = NAMED_COLORS_RELATION.items[i][nameIdx];
      if (nameVal && typeof nameVal === 'object') {
        const lang = window.currentLang || 'pt';
        return nameVal[lang] || nameVal.en || nameVal.pt || null;
      }
      return String(nameVal || '');
    }
  }
  return null;
}
