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
