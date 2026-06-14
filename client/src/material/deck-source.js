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

/**
 * Reads a deck's favorite count as a non-negative integer, defaulting to 0 for
 * decks that were never starred (or have a missing/invalid `_favoriteCount`).
 * @param {object} deck
 * @returns {number}
 */
export function getFavoriteCount(deck) {
  const n = Math.round(Number(deck && deck._favoriteCount));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * Returns a new array of decks sorted by favorite count, most-favorited first,
 * so teachers see the most-valued shared decks at the top. Ties keep their
 * original relative order (stable), so equally-favorited decks are not shuffled.
 * The input array is not mutated.
 * @param {object[]} decks
 * @returns {object[]}
 */
export function sortByFavorites(decks) {
  if (!Array.isArray(decks)) return [];
  return decks
    .map((deck, index) => ({ deck, index }))
    .sort((a, b) => (getFavoriteCount(b.deck) - getFavoriteCount(a.deck)) || (a.index - b.index))
    .map((entry) => entry.deck);
}

/**
 * Finds the id of the single most-favorited colleague-shared deck so the hub can
 * mark it with a "most favorited" badge. Only colleague decks (`_owned === false`)
 * with a favorite count > 0 are eligible. Ties are broken deterministically by
 * the lowest deck id, so the same card always wins regardless of input order.
 * @param {object[]} decks
 * @returns {string|number|null} The winning deck's id, or null when none qualify.
 */
export function topFavoritedColleagueDeckId(decks) {
  if (!Array.isArray(decks)) return null;
  let best = null;
  decks.forEach((deck) => {
    if (!isColleagueDeck(deck)) return;
    const count = getFavoriteCount(deck);
    if (count <= 0) return;
    if (
      !best
      || count > best.count
      || (count === best.count && String(deck.id) < String(best.id))
    ) {
      best = { id: deck.id, count };
    }
  });
  return best ? best.id : null;
}
