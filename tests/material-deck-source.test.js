/**
 * Unit tests for the deck-source filter helpers in
 * client/src/material/deck-source.js, which back the Material hub's
 * "All / Mine / Shared by colleagues" source selector.
 *
 * Decks shared by another teacher are decorated by the server with
 * `_owned === false`; everything else (built-in + the viewer's own custom
 * decks) is treated as "mine". These helpers are pure, so no DOM is needed.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

const {
  SOURCES,
  isColleagueDeck,
  filterBySource,
  countColleagueDecks,
  getFavoriteCount,
  sortByFavorites,
  topFavoritedColleagueDeckId,
} = await import('../client/src/material/deck-source.js');

const builtin = { id: 'b1' };                       // built-in deck (no flags)
const mineOwned = { id: 'm1', _custom: true, _owned: true };
const mineDefault = { id: 'm2', _custom: true };    // _owned undefined → mine
const colleagueA = { id: 'c1', _custom: true, _owned: false, _shared: true };
const colleagueB = { id: 'c2', _custom: true, _owned: false, _shared: true };

const all = [builtin, mineOwned, mineDefault, colleagueA, colleagueB];

test('SOURCES lists the three selectors in display order', () => {
  assert.deepEqual(SOURCES, ['all', 'mine', 'colleagues']);
});

test('isColleagueDeck: true only when _owned === false', () => {
  assert.equal(isColleagueDeck(colleagueA), true);
  assert.equal(isColleagueDeck(mineOwned), false);
  assert.equal(isColleagueDeck(mineDefault), false);
  assert.equal(isColleagueDeck(builtin), false);
  assert.equal(isColleagueDeck(null), false);
  assert.equal(isColleagueDeck(undefined), false);
});

test('filterBySource: "all" returns every deck unchanged', () => {
  assert.deepEqual(filterBySource(all, 'all'), all);
});

test('filterBySource: "colleagues" keeps only decks shared by other teachers', () => {
  assert.deepEqual(filterBySource(all, 'colleagues'), [colleagueA, colleagueB]);
});

test('filterBySource: "mine" keeps built-in and own decks, drops colleague decks', () => {
  assert.deepEqual(filterBySource(all, 'mine'), [builtin, mineOwned, mineDefault]);
});

test('filterBySource: unknown source falls back to returning all', () => {
  assert.deepEqual(filterBySource(all, 'bogus'), all);
});

test('filterBySource: non-array input yields an empty array', () => {
  assert.deepEqual(filterBySource(null, 'colleagues'), []);
  assert.deepEqual(filterBySource(undefined, 'mine'), []);
  assert.deepEqual(filterBySource('nope', 'all'), []);
});

test('countColleagueDecks: counts only _owned === false decks', () => {
  assert.equal(countColleagueDecks(all), 2);
  assert.equal(countColleagueDecks([builtin, mineOwned]), 0);
  assert.equal(countColleagueDecks([]), 0);
  assert.equal(countColleagueDecks(null), 0);
});

test('getFavoriteCount: reads a non-negative integer, 0 when missing/invalid', () => {
  assert.equal(getFavoriteCount({ _favoriteCount: 5 }), 5);
  assert.equal(getFavoriteCount({ _favoriteCount: 2.6 }), 3); // rounded
  assert.equal(getFavoriteCount({ _favoriteCount: 0 }), 0);
  assert.equal(getFavoriteCount({ _favoriteCount: -4 }), 0); // clamped to 0
  assert.equal(getFavoriteCount({ _favoriteCount: 'x' }), 0);
  assert.equal(getFavoriteCount({}), 0);
  assert.equal(getFavoriteCount(null), 0);
});

test('sortByFavorites: orders decks most-favorited first', () => {
  const d0 = { id: 'd0', _favoriteCount: 0 };
  const d1 = { id: 'd1', _favoriteCount: 3 };
  const d2 = { id: 'd2', _favoriteCount: 7 };
  const sorted = sortByFavorites([d0, d1, d2]);
  assert.deepEqual(sorted.map((d) => d.id), ['d2', 'd1', 'd0']);
});

test('sortByFavorites: ties keep their original order (stable)', () => {
  const a = { id: 'a', _favoriteCount: 2 };
  const b = { id: 'b', _favoriteCount: 2 };
  const c = { id: 'c' }; // no count → 0
  const d = { id: 'd' }; // no count → 0
  assert.deepEqual(sortByFavorites([a, b, c, d]).map((x) => x.id), ['a', 'b', 'c', 'd']);
});

test('sortByFavorites: does not mutate the input and tolerates non-arrays', () => {
  const input = [{ id: 'x', _favoriteCount: 1 }, { id: 'y', _favoriteCount: 9 }];
  const before = input.slice();
  sortByFavorites(input);
  assert.deepEqual(input, before, 'input array left untouched');
  assert.deepEqual(sortByFavorites(null), []);
  assert.deepEqual(sortByFavorites(undefined), []);
});

test('topFavoritedColleagueDeckId: picks the most-favorited colleague deck', () => {
  const decks = [
    { id: 'b', _favoriteCount: 9 },                                  // built-in, ignored
    { id: 'm', _custom: true, _owned: true, _favoriteCount: 8 },     // mine, ignored
    { id: 'c1', _custom: true, _owned: false, _favoriteCount: 3 },
    { id: 'c2', _custom: true, _owned: false, _favoriteCount: 7 },
  ];
  assert.equal(topFavoritedColleagueDeckId(decks), 'c2');
});

test('topFavoritedColleagueDeckId: returns null when no colleague deck has favorites', () => {
  const decks = [
    { id: 'b', _favoriteCount: 9 },
    { id: 'c1', _custom: true, _owned: false, _favoriteCount: 0 },
    { id: 'c2', _custom: true, _owned: false },
  ];
  assert.equal(topFavoritedColleagueDeckId(decks), null);
  assert.equal(topFavoritedColleagueDeckId([]), null);
  assert.equal(topFavoritedColleagueDeckId(null), null);
});

test('topFavoritedColleagueDeckId: ties resolve deterministically by lowest id', () => {
  const ordered = [
    { id: 'z', _custom: true, _owned: false, _favoriteCount: 4 },
    { id: 'a', _custom: true, _owned: false, _favoriteCount: 4 },
  ];
  assert.equal(topFavoritedColleagueDeckId(ordered), 'a');
  // Reversing the input does not change the winner.
  assert.equal(topFavoritedColleagueDeckId(ordered.slice().reverse()), 'a');
});
