/**
 * Tests for the Material hub's source-selector wiring in
 * client/src/material/source-filter.js — the stateful layer around the pure
 * deck-source helpers (covered separately by material-deck-source.test.js).
 *
 * The selector lets a teacher narrow the listing to "All / Mine / Shared by
 * colleagues". It is only shown when ≥1 colleague-shared deck (`_owned === false`)
 * is present, the choice is persisted in localStorage, and selecting
 * "colleagues" narrows the grid to only colleague decks.
 *
 * The colleague attribution / read-only block on a card is built by
 * material/deck-card.js (importable); this file asserts its rendered TEXT
 * (the "From a colleague" badge, the "Shared by {owner}" line, and the
 * read-only note), complementing material-deck-card.test.js which checks the
 * presence/absence of the controls.
 *
 * A jsdom document + an in-memory localStorage are installed before import,
 * mirroring the rest of the Material DOM tests. The source module reads
 * localStorage at import time, so persistence-across-reloads is exercised by
 * re-importing the module cache-busted after writing the store.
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

const SOURCE_STORAGE_KEY = 'relbuilder_material_source_v1';

const sourceMod = await import('../client/src/material/source-filter.js');
const {
  renderSourceFilter,
  applySourceFilter,
  getActiveSource,
  setActiveSource,
} = sourceMod;
const { buildDeckCard } = await import('../client/src/material/deck-card.js');
const { setLang } = await import('../client/src/material/i18n.js');

/* ----------------------------------------------------------------- fixtures */

const mineA = { id: 'm1', _custom: true, _owned: true };
const mineB = { id: 'm2', _custom: true };           // _owned undefined → mine
const builtin = { id: 'b1' };
const colleagueA = { id: 'c1', _custom: true, _owned: false, _owner: 'Ana' };
const colleagueB = { id: 'c2', _custom: true, _owned: false, _owner: 'Rui' };

function resetState() {
  store.clear();
  setActiveSource('all');
  store.delete(SOURCE_STORAGE_KEY);
}

/** Returns a fresh host element to render the selector into. */
function host() {
  const h = document.createElement('div');
  document.body.append(h);
  return h;
}

/* -------------------------------------------------- visibility of selector */

test('source selector stays hidden when no colleague deck is present', () => {
  resetState();
  const h = host();
  renderSourceFilter(h, [mineA, mineB, builtin]);
  assert.equal(h.querySelector('[data-testid="source-all"]'), null, 'no "all" button');
  assert.equal(h.querySelector('[data-testid="source-colleagues"]'), null, 'no "colleagues" button');
  assert.equal(h.children.length, 0, 'selector renders nothing at all');
});

test('source selector appears once at least one colleague deck exists', () => {
  resetState();
  const h = host();
  renderSourceFilter(h, [mineA, builtin, colleagueA]);
  assert.ok(h.querySelector('[data-testid="source-all"]'), '"all" button rendered');
  assert.ok(h.querySelector('[data-testid="source-mine"]'), '"mine" button rendered');
  const colleagues = h.querySelector('[data-testid="source-colleagues"]');
  assert.ok(colleagues, '"colleagues" button rendered');
  // The colleagues button shows the count of colleague decks.
  assert.match(colleagues.textContent, /\(1\)/, 'colleague count shown');
});

test('a stale "colleagues" selection is reset to "all" when none are present', () => {
  resetState();
  setActiveSource('colleagues');
  assert.equal(getActiveSource(), 'colleagues');
  const h = host();
  renderSourceFilter(h, [mineA, mineB]);
  assert.equal(getActiveSource(), 'all', 'selection reset so nothing is hidden');
  assert.equal(localStorage.getItem(SOURCE_STORAGE_KEY), 'all', 'reset persisted');
});

/* --------------------------------------------------- filtering + persistence */

test('selecting "Shared by colleagues" narrows the grid to only colleague decks', () => {
  resetState();
  const all = [mineA, mineB, builtin, colleagueA, colleagueB];
  const h = host();
  let renders = 0;
  renderSourceFilter(h, all, () => { renders += 1; });

  // Before selecting, "all" shows everything.
  assert.deepEqual(applySourceFilter(all), all);

  h.querySelector('[data-testid="source-colleagues"]').click();

  assert.equal(getActiveSource(), 'colleagues', 'selection moved to colleagues');
  assert.equal(renders, 1, 'onChange fired once to re-render the hub');
  assert.deepEqual(applySourceFilter(all), [colleagueA, colleagueB], 'only colleague decks pass');
});

test('the colleague view surfaces the most-favorited decks first', () => {
  resetState();
  const c1 = { id: 'c1', _custom: true, _owned: false, _favoriteCount: 1 };
  const c2 = { id: 'c2', _custom: true, _owned: false, _favoriteCount: 9 };
  const c3 = { id: 'c3', _custom: true, _owned: false }; // no count → 0
  const all = [mineA, c1, c2, c3];

  setActiveSource('colleagues');
  assert.deepEqual(
    applySourceFilter(all).map((d) => d.id),
    ['c2', 'c1', 'c3'],
    'colleague decks ordered by favorite count, most first',
  );

  // Other sources keep the natural order (no favorite-based reordering).
  setActiveSource('all');
  assert.deepEqual(applySourceFilter(all).map((d) => d.id), ['m1', 'c1', 'c2', 'c3']);
});

test('clicking the already-active source is a no-op (no onChange)', () => {
  resetState();
  const h = host();
  let renders = 0;
  renderSourceFilter(h, [mineA, colleagueA], () => { renders += 1; });
  h.querySelector('[data-testid="source-all"]').click(); // "all" is already active
  assert.equal(renders, 0, 'no re-render for an unchanged selection');
  assert.equal(getActiveSource(), 'all');
});

test('the "Shared by colleagues" selection persists across a reload', async () => {
  resetState();
  const h = host();
  renderSourceFilter(h, [mineA, colleagueA], () => {});
  h.querySelector('[data-testid="source-colleagues"]').click();
  assert.equal(localStorage.getItem(SOURCE_STORAGE_KEY), 'colleagues', 'choice written to storage');

  // Simulate a page reload: a fresh import reads the persisted choice at load.
  const reloaded = await import('../client/src/material/source-filter.js?reload=1');
  assert.equal(reloaded.getActiveSource(), 'colleagues', 'reloaded module restores the choice');

  // ...and the freshly-loaded selector marks "colleagues" as the active button.
  const h2 = host();
  reloaded.renderSourceFilter(h2, [mineA, colleagueA], () => {});
  const active = h2.querySelector('[data-testid="source-colleagues"]');
  assert.equal(active.getAttribute('aria-pressed'), 'true', 'colleagues button pre-selected');
  assert.ok(active.className.includes('is-active'), 'colleagues button styled active');
});

/* --------------------------------------- colleague attribution on the card */

test('a colleague deck card renders the colleague badge, attribution and read-only note', () => {
  const deck = {
    id: 'deck-shared',
    title: { pt: 'Partilhado', en: 'Shared' },
    level: 'avancado',
    estimatedMinutes: 10,
    _custom: true,
    _owned: false,
    _owner: 'Ana',
    slides: [{ id: 's0', title: { pt: 'Um', en: 'One' } }],
  };
  const card = buildDeckCard(deck);

  // "From a colleague" badge (pt label, since getLang() defaults to pt).
  const badge = card.querySelector('[data-testid="badge-colleague-deck-shared"]');
  assert.ok(badge, 'colleague badge present');
  assert.equal(badge.textContent, 'De um colega');

  // Attribution names the owner and carries the read-only note.
  const attrib = card.querySelector('[data-testid="attribution-deck-shared"]');
  assert.ok(attrib, 'attribution block present');
  assert.equal(attrib.querySelector('.mat-card__attribution-who').textContent, 'Partilhado por Ana');
  assert.equal(
    attrib.querySelector('.mat-card__attribution-note').textContent,
    'Só leitura — pode apresentar e usar, mas não editar.',
  );

  // No edit/delete/share controls for a deck owned by someone else.
  assert.equal(card.querySelector('[data-testid="button-edit-deck-shared"]'), null);
  assert.equal(card.querySelector('[data-testid="button-delete-deck-shared"]'), null);
  assert.equal(card.querySelector('[data-testid="button-share-deck-shared"]'), null);
});

test('a colleague deck with no named owner falls back to a generic attribution', () => {
  const deck = {
    id: 'deck-anon',
    title: { pt: 'Anónimo', en: 'Anon' },
    level: 'iniciacao',
    estimatedMinutes: 4,
    _custom: true,
    _owned: false,
    slides: [{ id: 's0', title: { pt: 'Um', en: 'One' } }],
  };
  const card = buildDeckCard(deck);
  const who = card.querySelector('[data-testid="attribution-deck-anon"] .mat-card__attribution-who');
  assert.ok(who, 'attribution still rendered without an owner name');
  assert.equal(who.textContent, 'Partilhado por outro professor');
});

/* ----------------------------------------------- English (language switching) */

test('the source selector renders its English labels after switching to en', () => {
  resetState();
  try {
    setLang('en');
    const h = host();
    renderSourceFilter(h, [mineA, builtin, colleagueA, colleagueB]);

    assert.equal(
      h.querySelector('.mat-filter__label').textContent,
      'Source:',
      'label localized to English',
    );
    assert.equal(h.querySelector('[data-testid="source-all"]').textContent, 'All');
    assert.equal(h.querySelector('[data-testid="source-mine"]').textContent, 'Mine');
    // The colleagues button keeps its (count) suffix, with the English text.
    assert.equal(
      h.querySelector('[data-testid="source-colleagues"]').textContent,
      'Shared by colleagues (2)',
    );
  } finally {
    setLang('pt');
  }
});

test('a colleague deck card renders its English badge, attribution and read-only note', () => {
  try {
    setLang('en');
    const deck = {
      id: 'deck-shared-en',
      title: { pt: 'Partilhado', en: 'Shared' },
      level: 'avancado',
      estimatedMinutes: 10,
      _custom: true,
      _owned: false,
      _owner: 'Ana',
      slides: [{ id: 's0', title: { pt: 'Um', en: 'One' } }],
    };
    const card = buildDeckCard(deck);

    const badge = card.querySelector('[data-testid="badge-colleague-deck-shared-en"]');
    assert.ok(badge, 'colleague badge present');
    assert.equal(badge.textContent, 'From a colleague');

    const attrib = card.querySelector('[data-testid="attribution-deck-shared-en"]');
    assert.ok(attrib, 'attribution block present');
    assert.equal(attrib.querySelector('.mat-card__attribution-who').textContent, 'Shared by Ana');
    assert.equal(
      attrib.querySelector('.mat-card__attribution-note').textContent,
      'Read-only — you can present and use it, but not edit.',
    );
  } finally {
    setLang('pt');
  }
});

test('a colleague deck with no named owner uses the English generic attribution', () => {
  try {
    setLang('en');
    const deck = {
      id: 'deck-anon-en',
      title: { pt: 'Anónimo', en: 'Anon' },
      level: 'iniciacao',
      estimatedMinutes: 4,
      _custom: true,
      _owned: false,
      slides: [{ id: 's0', title: { pt: 'Um', en: 'One' } }],
    };
    const card = buildDeckCard(deck);
    const who = card.querySelector('[data-testid="attribution-deck-anon-en"] .mat-card__attribution-who');
    assert.ok(who, 'attribution still rendered without an owner name');
    assert.equal(who.textContent, 'Shared by another teacher');
  } finally {
    setLang('pt');
  }
});
