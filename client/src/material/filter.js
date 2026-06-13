/**
 * @file filter.js — Completion filter for the Material hub.
 *
 * The Material hub lets learners narrow the deck listing by completion state:
 *   - "all"  — every deck
 *   - "todo" — only decks not yet completed
 *   - "done" — only completed decks
 *
 * The active choice is persisted to localStorage so it survives reloads. Decks
 * are filtered against the per-deck completion tracker in completion.js.
 *
 * @module material/filter
 */

import { isCompleted } from './completion.js';

/** The supported filter values, in display order. */
export const FILTERS = ['all', 'todo', 'done'];

const FILTER_STORAGE_KEY = 'relbuilder_material_filter_v1';

/**
 * Reads the persisted filter, falling back to "all" for missing or invalid values.
 * @returns {'all'|'todo'|'done'}
 */
export function loadFilter() {
  try {
    const v = localStorage.getItem(FILTER_STORAGE_KEY);
    return FILTERS.indexOf(v) >= 0 ? v : 'all';
  } catch (_) {
    return 'all';
  }
}

/**
 * Persists the given filter value.
 * @param {string} value
 */
export function saveFilter(value) {
  try { localStorage.setItem(FILTER_STORAGE_KEY, value); } catch (_) { /* ignore */ }
}

let activeFilter = loadFilter();

/** @returns {'all'|'todo'|'done'} The current in-memory filter. */
export function getActiveFilter() {
  return activeFilter;
}

/**
 * Updates the in-memory filter. Callers persist separately via saveFilter.
 * @param {string} value
 */
export function setActiveFilter(value) {
  activeFilter = value;
}

/**
 * Filters a list of decks according to the active completion filter.
 * @param {Array<{id:string}>} decks
 * @returns {Array<{id:string}>}
 */
export function applyFilter(decks) {
  if (activeFilter === 'todo') return decks.filter((d) => !isCompleted(d.id));
  if (activeFilter === 'done') return decks.filter((d) => isCompleted(d.id));
  return decks;
}
