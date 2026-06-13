/**
 * @file deck-source.js — Pure helpers for filtering decks by their *source*
 * (who authored them) in the Material hub.
 *
 * Decks reach the hub from three places: the built-in set, a teacher's own
 * custom decks, and decks other teachers have shared with everyone. The server
 * marks decks shared by *another* teacher with `_owned === false` (see
 * {@link module:material/custom-decks}); everything else (built-in + my own
 * custom decks) is treated as "mine".
 *
 * These helpers are framework-free and side-effect-free so they can be unit
 * tested without a DOM (`material.js` itself imports CSS and is not importable
 * under Node).
 *
 * @module material/deck-source
 */

/** Selectable source filters, in display order. */
export const SOURCES = ['all', 'mine', 'colleagues'];

/**
 * True when a deck was shared by another teacher (read-only for this viewer).
 * @param {object} deck
 * @returns {boolean}
 */
export function isColleagueDeck(deck) {
  return !!(deck && deck._owned === false);
}

/**
 * Filters decks by the active source selector.
 * - `colleagues` → only decks shared by other teachers (`_owned === false`)
 * - `mine`       → everything else (built-in + my own custom decks)
 * - `all`        → unchanged
 * @param {object[]} decks
 * @param {'all'|'mine'|'colleagues'} source
 * @returns {object[]}
 */
export function filterBySource(decks, source) {
  if (!Array.isArray(decks)) return [];
  if (source === 'colleagues') return decks.filter(isColleagueDeck);
  if (source === 'mine') return decks.filter((d) => !isColleagueDeck(d));
  return decks;
}

/**
 * Counts how many of the given decks were shared by other teachers.
 * @param {object[]} decks
 * @returns {number}
 */
export function countColleagueDecks(decks) {
  if (!Array.isArray(decks)) return 0;
  return decks.reduce((n, d) => (isColleagueDeck(d) ? n + 1 : n), 0);
}
