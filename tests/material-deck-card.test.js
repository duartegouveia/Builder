/**
 * Tests for the full deck card layout (material/deck-card.js → buildDeckCard).
 *
 * The first-slide thumbnail/startIndex wiring is covered separately by
 * material-deck-card-thumb.test.js. These tests cover the rest of the card:
 *   - a built-in deck renders its title, level badge, slide count and the
 *     Present / Handout / Mark-done action buttons (Example only when present);
 *   - clicking Present opens the deck on slide 1;
 *   - clicking Mark-done toggles the deck's completion state;
 *   - an owned custom deck renders the custom badge plus the Edit/Delete/Share
 *     owner controls;
 *   - a deck shared by another teacher (`_owned === false`) renders the
 *     colleague badge and attribution but NO Edit/Delete/Share controls.
 *
 * A jsdom document + localStorage double are installed before import because the
 * builder creates DOM nodes and the underlying engine/completion store read
 * localStorage.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.navigator = dom.window.navigator;

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: (k) => { store.delete(k); },
  clear: () => { store.clear(); },
};

const { buildDeckCard } = await import('../client/src/material/deck-card.js');
const { isCompleted, setCompleted } = await import('../client/src/material/completion.js');

/** A plain built-in deck with two slides and no example/custom flags. */
function makeBuiltInDeck() {
  return {
    id: 'deck-builtin',
    title: { pt: 'Introdução', en: 'Intro' },
    level: 'beginner',
    estimatedMinutes: 5,
    slides: [
      { id: 's0', title: { pt: 'Um', en: 'One' } },
      { id: 's1', title: { pt: 'Dois', en: 'Two' } },
    ],
  };
}

/** A deck owned by the current teacher (custom, not shared). */
function makeOwnedCustomDeck() {
  return {
    id: 'deck-mine',
    title: { pt: 'O meu', en: 'Mine' },
    level: 'intermediate',
    estimatedMinutes: 8,
    _custom: true,
    _owned: true,
    _shared: false,
    slides: [{ id: 's0', title: { pt: 'Um', en: 'One' } }],
  };
}

/** A deck shared by another teacher (custom, not owned by current user). */
function makeColleagueDeck() {
  return {
    id: 'deck-theirs',
    title: { pt: 'Partilhado', en: 'Shared' },
    level: 'advanced',
    estimatedMinutes: 12,
    _custom: true,
    _owned: false,
    _owner: 'Ana',
    slides: [{ id: 's0', title: { pt: 'Um', en: 'One' } }],
  };
}

/** Reads the mounted overlay's "n / total" counter text, or null if not mounted. */
function counterText() {
  const counter = document.querySelector('[data-testid="deck-counter"]');
  return counter ? counter.textContent : null;
}

/**
 * Closes any mounted deck overlay so tests don't leak DOM — and, crucially, so
 * the engine's destroy() clears its 1s timer interval (otherwise the test
 * process never exits).
 */
function closeOverlay() {
  const exit = document.querySelector('[data-testid="button-deck-exit"]');
  if (exit) exit.click();
  document.querySelectorAll('[data-testid="deck-viewer"], .mat-deck').forEach((n) => n.remove());
}

test('built-in deck renders title, level badge, slide count and core actions', () => {
  const deck = makeBuiltInDeck();
  setCompleted(deck.id, false);
  const card = buildDeckCard(deck);

  assert.ok(card.querySelector('[data-testid="deck-card-deck-builtin"]') || card.getAttribute('data-testid') === 'deck-card-deck-builtin');
  // getLang() defaults to pt, so the card title uses the pt label.
  assert.equal(card.querySelector('.mat-card__title').textContent, 'Introdução');

  // Level badge present, completed badge absent on an incomplete deck.
  assert.ok(card.querySelector('.mat-badge--beginner'), 'level badge should render');
  assert.equal(card.querySelector('[data-testid="badge-completed-deck-builtin"]'), null);

  // Slide count appears in the meta row.
  assert.match(card.querySelector('.mat-card__meta').textContent, /2 /);

  // Core action buttons.
  assert.ok(card.querySelector('[data-testid="button-present-deck-builtin"]'), 'Present button');
  assert.ok(card.querySelector('[data-testid="button-handout-deck-builtin"]'), 'Handout button');
  assert.ok(card.querySelector('[data-testid="button-toggle-done-deck-builtin"]'), 'Mark-done button');

  // No example button when the deck has no example; no custom/owner controls.
  assert.equal(card.querySelector('[data-testid="button-example-deck-builtin"]'), null);
  assert.equal(card.querySelector('[data-testid="button-edit-deck-builtin"]'), null);
  assert.equal(card.querySelector('.mat-card__owner'), null);
});

test('Example button renders only when the deck has an example', () => {
  const deck = makeBuiltInDeck();
  deck.example = { label: { pt: 'Exemplo', en: 'Example' } };
  const card = buildDeckCard(deck);
  assert.ok(card.querySelector('[data-testid="button-example-deck-builtin"]'), 'Example button should render');
});

test('clicking Present opens the deck on slide 1', () => {
  closeOverlay();
  const card = buildDeckCard(makeBuiltInDeck());
  card.querySelector('[data-testid="button-present-deck-builtin"]').click();
  assert.equal(counterText(), '1 / 2');
  closeOverlay();
});

test('Mark-done toggles the deck completion state', () => {
  const deck = makeBuiltInDeck();
  setCompleted(deck.id, false);
  const card = buildDeckCard(deck);
  assert.equal(isCompleted(deck.id), false);

  card.querySelector('[data-testid="button-toggle-done-deck-builtin"]').click();
  assert.equal(isCompleted(deck.id), true, 'clicking Mark-done marks the deck completed');

  // A freshly built card now shows the completed badge.
  const card2 = buildDeckCard(deck);
  assert.ok(card2.querySelector('[data-testid="badge-completed-deck-builtin"]'), 'completed badge should render');

  card2.querySelector('[data-testid="button-toggle-done-deck-builtin"]').click();
  assert.equal(isCompleted(deck.id), false, 'clicking again clears completion');
});

test('owned custom deck renders the custom badge and Edit/Delete/Share controls', () => {
  const deck = makeOwnedCustomDeck();
  const card = buildDeckCard(deck);

  assert.ok(card.classList.contains('is-custom'), 'card marked as custom');
  assert.ok(card.querySelector('[data-testid="badge-custom-deck-mine"]'), 'custom badge');
  assert.ok(card.querySelector('[data-testid="button-edit-deck-mine"]'), 'Edit control');
  assert.ok(card.querySelector('[data-testid="button-delete-deck-mine"]'), 'Delete control');
  assert.ok(card.querySelector('[data-testid="button-share-deck-mine"]'), 'Share control');

  // Not shared by someone else → no colleague badge, no attribution note.
  assert.equal(card.querySelector('[data-testid="badge-colleague-deck-mine"]'), null);
  assert.equal(card.querySelector('[data-testid="attribution-deck-mine"]'), null);
});

test('a deck shared by another teacher renders no Edit/Delete/Share controls', () => {
  const deck = makeColleagueDeck();
  const card = buildDeckCard(deck);

  assert.ok(card.classList.contains('is-colleague'), 'card marked as colleague');
  assert.ok(card.querySelector('[data-testid="badge-colleague-deck-theirs"]'), 'colleague badge');
  assert.ok(card.querySelector('[data-testid="attribution-deck-theirs"]'), 'attribution block');

  // The whole owner control row and each individual control are absent.
  assert.equal(card.querySelector('.mat-card__owner'), null, 'owner row absent');
  assert.equal(card.querySelector('[data-testid="button-edit-deck-theirs"]'), null);
  assert.equal(card.querySelector('[data-testid="button-delete-deck-theirs"]'), null);
  assert.equal(card.querySelector('[data-testid="button-share-deck-theirs"]'), null);
});

test('a colleague deck renders a favorite toggle, owned decks do not', () => {
  const colleague = makeColleagueDeck();
  colleague._favoriteCount = 3;
  const card = buildDeckCard(colleague);

  const favBtn = card.querySelector('[data-testid="button-favorite-deck-theirs"]');
  assert.ok(favBtn, 'colleague deck has a favorite toggle');
  assert.equal(favBtn.getAttribute('aria-pressed'), 'false', 'not yet favorited by me');
  // The running count appears next to the star.
  assert.equal(card.querySelector('[data-testid="favorite-count-deck-theirs"]').textContent, '3');

  // An owned (non-colleague) deck has no favorite toggle — you do not star your own.
  const mine = buildDeckCard(makeOwnedCustomDeck());
  assert.equal(mine.querySelector('[data-testid="button-favorite-deck-mine"]'), null);
});

test('a favorited colleague deck shows a pressed star', () => {
  const colleague = makeColleagueDeck();
  colleague._favorited = true;
  colleague._favoriteCount = 1;
  const card = buildDeckCard(colleague);
  const favBtn = card.querySelector('[data-testid="button-favorite-deck-theirs"]');
  assert.equal(favBtn.getAttribute('aria-pressed'), 'true');
  assert.ok(favBtn.classList.contains('is-favorited'), 'favorited style applied');
});

test('an owned shared deck shows the colleague favorite count, private decks do not', () => {
  // A shared deck I own, favorited by two colleagues.
  const shared = makeOwnedCustomDeck();
  shared._shared = true;
  shared._favoriteCount = 2;
  const card = buildDeckCard(shared);
  const summary = card.querySelector('[data-testid="favorite-summary-deck-mine"]');
  assert.ok(summary, 'owner sees the favorite summary');
  assert.match(card.querySelector('[data-testid="favorite-summary-text-deck-mine"]').textContent, /2/);

  // A private (unshared) deck shows no favorite summary.
  const priv = buildDeckCard(makeOwnedCustomDeck());
  assert.equal(priv.querySelector('[data-testid="favorite-summary-deck-mine"]'), null);
});

test('an owner can expand the favorite count to see who favorited the deck', () => {
  const shared = makeOwnedCustomDeck();
  shared._shared = true;
  shared._favoriteCount = 2;
  shared._favoriteRoster = ['beo', 'cyd'];
  const card = buildDeckCard(shared);

  // The count line becomes an expand toggle, collapsed by default.
  const toggle = card.querySelector('[data-testid="button-favorite-roster-deck-mine"]');
  assert.ok(toggle, 'roster toggle present when names are supplied');
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');

  const list = card.querySelector('[data-testid="favorite-roster-deck-mine"]');
  assert.ok(list, 'roster list present');
  assert.ok(list.hasAttribute('hidden'), 'roster hidden until expanded');
  const names = Array.from(list.querySelectorAll('li')).map((li) => li.textContent);
  assert.deepEqual(names, ['beo', 'cyd']);

  // Clicking expands it.
  toggle.dispatchEvent(new card.ownerDocument.defaultView.Event('click'));
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  assert.equal(list.hasAttribute('hidden'), false, 'roster shown after click');
});

test('a colleague deck shows the "most favorited" badge only when flagged', () => {
  const colleague = makeColleagueDeck();
  colleague._favoriteCount = 5;

  // Without the flag, no badge or highlight.
  const plain = buildDeckCard(colleague);
  assert.equal(plain.querySelector('[data-testid="badge-most-favorited-deck-theirs"]'), null);
  assert.equal(plain.classList.contains('is-most-favorited'), false);

  // With the flag, the badge renders and the card is highlighted.
  const top = buildDeckCard(colleague, { isMostFavorited: true });
  assert.ok(top.querySelector('[data-testid="badge-most-favorited-deck-theirs"]'), 'badge present');
  assert.ok(top.classList.contains('is-most-favorited'), 'card highlighted');
});

test('the "most favorited" flag never adds a badge to built-in or owned decks', () => {
  const builtin = buildDeckCard(makeBuiltInDeck(), { isMostFavorited: true });
  assert.equal(builtin.querySelector('[data-testid="badge-most-favorited-deck-builtin"]'), null);
  assert.equal(builtin.classList.contains('is-most-favorited'), false);

  const owned = buildDeckCard(makeOwnedCustomDeck(), { isMostFavorited: true });
  assert.equal(owned.querySelector('[data-testid="badge-most-favorited-deck-mine"]'), null);
  assert.equal(owned.classList.contains('is-most-favorited'), false);
});

test('an owner shared deck with new colleague favorites shows a "new" marker', () => {
  const shared = makeOwnedCustomDeck();
  shared._shared = true;
  shared._favoriteCount = 3;
  shared._favoriteRoster = ['beo', 'cyd', 'dev'];
  shared._favoriteNew = 2;
  const card = buildDeckCard(shared);

  const marker = card.querySelector('[data-testid="favorite-new-deck-mine"]');
  assert.ok(marker, 'new-favorites marker present when there are unseen stars');
  assert.match(marker.textContent, /2/, 'marker shows how many are new');
});

test('opening the roster clears the "new" marker', () => {
  const shared = makeOwnedCustomDeck();
  shared._shared = true;
  shared._favoriteCount = 2;
  shared._favoriteRoster = ['beo', 'cyd'];
  shared._favoriteNew = 2;
  const card = buildDeckCard(shared);

  const toggle = card.querySelector('[data-testid="button-favorite-roster-deck-mine"]');
  assert.ok(card.querySelector('[data-testid="favorite-new-deck-mine"]'), 'marker present before opening');

  // Expanding the roster counts as "seeing" it.
  toggle.dispatchEvent(new card.ownerDocument.defaultView.Event('click'));
  assert.equal(toggle.getAttribute('aria-expanded'), 'true', 'roster expands');
  assert.equal(card.querySelector('[data-testid="favorite-new-deck-mine"]'), null, 'marker cleared after opening');
});

test('an owner shared deck with no new favorites shows no marker', () => {
  const shared = makeOwnedCustomDeck();
  shared._shared = true;
  shared._favoriteCount = 2;
  shared._favoriteRoster = ['beo', 'cyd'];
  // No _favoriteNew → no marker.
  const card = buildDeckCard(shared);
  assert.equal(card.querySelector('[data-testid="favorite-new-deck-mine"]'), null);
});

test('an owner roster shows display names while keeping usernames for ids', () => {
  const shared = makeOwnedCustomDeck();
  shared._shared = true;
  shared._favoriteCount = 2;
  shared._favoriteRoster = [
    { username: 'beo', displayName: 'Beatriz Office' },
    { username: 'cyd', displayName: '' }, // no display name → falls back
  ];
  const card = buildDeckCard(shared);

  const list = card.querySelector('[data-testid="favorite-roster-deck-mine"]');
  assert.ok(list, 'roster list present');
  const items = Array.from(list.querySelectorAll('li'));
  // Friendly name shown; username used to fall back when none is set.
  assert.deepEqual(items.map((li) => li.textContent), ['Beatriz Office', 'cyd']);
  // The stable username still anchors each item's test id.
  assert.ok(card.querySelector('[data-testid="favorite-roster-item-deck-mine-beo"]'));
  assert.ok(card.querySelector('[data-testid="favorite-roster-item-deck-mine-cyd"]'));
});

test('an owner shared deck with no roster keeps the plain count line', () => {
  const shared = makeOwnedCustomDeck();
  shared._shared = true;
  shared._favoriteCount = 1;
  // No _favoriteRoster supplied (e.g. an older cache entry).
  const card = buildDeckCard(shared);
  assert.ok(card.querySelector('[data-testid="favorite-summary-deck-mine"]'), 'summary present');
  assert.equal(card.querySelector('[data-testid="button-favorite-roster-deck-mine"]'), null, 'no toggle without names');
});
