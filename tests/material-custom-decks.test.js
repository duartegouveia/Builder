/**
 * Unit tests for the pure custom-deck store in
 * client/src/material/custom-decks.js (teacher-authored Material decks).
 *
 * Exercises bilingual coercion, deck normalisation/validation (the import path),
 * body bullet handling, and the localStorage-backed CRUD round-trip. A minimal
 * in-memory localStorage is installed on the global before importing the module.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

// Minimal localStorage double — installed before importing the module under test.
const store = new Map();
registerGlobalsTeardown();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: (k) => { store.delete(k); },
  clear: () => { store.clear(); },
};

const {
  toBilingual,
  normalizeDeck,
  getCustomDecks,
  saveCustomDeck,
  deleteCustomDeck,
  setDeckFavorite,
} = await import('../client/src/material/custom-decks.js');

function reset() { store.clear(); }

/* ---------------------------------------------------------------- coercion */

test('toBilingual: string fills both languages', () => {
  assert.deepEqual(toBilingual('hi'), { pt: 'hi', en: 'hi' });
});

test('toBilingual: fills missing side from the present one', () => {
  assert.deepEqual(toBilingual({ pt: 'olá' }), { pt: 'olá', en: 'olá' });
  assert.deepEqual(toBilingual({ en: 'hello' }), { pt: 'hello', en: 'hello' });
});

test('toBilingual: null → empty strings', () => {
  assert.deepEqual(toBilingual(null), { pt: '', en: '' });
});

/* --------------------------------------------------------------- normalise */

test('normalizeDeck: rejects non-objects', () => {
  assert.equal(normalizeDeck(null).ok, false);
  assert.equal(normalizeDeck([]).ok, false);
  assert.deepEqual(normalizeDeck('x').errors, ['not_an_object']);
});

test('normalizeDeck: requires a title and at least one titled slide', () => {
  const r1 = normalizeDeck({ slides: [{ title: 'A' }] });
  assert.equal(r1.ok, false);
  assert.ok(r1.errors.includes('missing_title'));

  const r2 = normalizeDeck({ title: 'Deck' });
  assert.equal(r2.ok, false);
  assert.ok(r2.errors.includes('no_slides'));
});

test('normalizeDeck: untitled slides are dropped, valid ones kept', () => {
  const r = normalizeDeck({
    title: 'Deck',
    slides: [{ title: '' }, { title: 'Real' }, { body: 'no title' }],
  });
  assert.equal(r.ok, true);
  assert.equal(r.deck.slides.length, 1);
  assert.deepEqual(r.deck.slides[0].title, { pt: 'Real', en: 'Real' });
});

test('normalizeDeck: defaults interface/level and coerces features', () => {
  const r = normalizeDeck({ title: 'D', slides: [{ title: 'S' }], interface: 'bogus', level: 'bogus', features: ['table', 5, ''] });
  assert.equal(r.deck.interface, 'relation');
  assert.equal(r.deck.level, 'iniciacao');
  assert.deepEqual(r.deck.features, ['table']);
  assert.equal(r.deck._custom, true);
  assert.ok(r.deck.id.startsWith('custom-'));
});

test('normalizeDeck: preserves a valid interface/level', () => {
  const r = normalizeDeck({ title: 'D', slides: [{ title: 'S' }], interface: 'agenda', level: 'avancado' });
  assert.equal(r.deck.interface, 'agenda');
  assert.equal(r.deck.level, 'avancado');
});

test('normalizeDeck: body as bullet array drops empties', () => {
  const r = normalizeDeck({
    title: 'D',
    slides: [{ title: 'S', body: ['one', '', { pt: 'dois', en: 'two' }] }],
  });
  const body = r.deck.slides[0].body;
  assert.ok(Array.isArray(body));
  assert.equal(body.length, 2);
  assert.deepEqual(body[1], { pt: 'dois', en: 'two' });
});

test('normalizeDeck: numeric fields coerced and invalid ones dropped', () => {
  const r = normalizeDeck({ title: 'D', estimatedMinutes: '12', slides: [{ title: 'S', seconds: '30' }] });
  assert.equal(r.deck.estimatedMinutes, 12);
  assert.equal(r.deck.slides[0].seconds, 30);

  const r2 = normalizeDeck({ title: 'D', estimatedMinutes: -3, slides: [{ title: 'S', seconds: 0 }] });
  assert.equal('estimatedMinutes' in r2.deck, false);
  assert.equal('seconds' in r2.deck.slides[0], false);
});

test('normalizeDeck: example href is kept, label optional', () => {
  const r = normalizeDeck({
    title: 'D',
    slides: [{ title: 'S' }],
    example: { label: 'Open', href: '/relation.html' },
  });
  assert.equal(r.deck.example.href, '/relation.html');
  assert.deepEqual(r.deck.example.label, { pt: 'Open', en: 'Open' });

  const r2 = normalizeDeck({ title: 'D', slides: [{ title: 'S' }], example: { label: 'x' } });
  assert.equal('example' in r2.deck, false);
});

test('normalizeDeck: slide image src round-trips with bilingual alt + caption', () => {
  const r = normalizeDeck({
    title: 'D',
    slides: [{
      title: 'S',
      image: {
        src: '  https://x/y.png  ',
        alt: { pt: 'um gráfico', en: 'a chart' },
        caption: 'Fonte: X',
      },
    }],
  });
  const img = r.deck.slides[0].image;
  assert.equal(img.src, 'https://x/y.png');
  assert.deepEqual(img.alt, { pt: 'um gráfico', en: 'a chart' });
  assert.deepEqual(img.caption, { pt: 'Fonte: X', en: 'Fonte: X' });
});

test('normalizeDeck: svg-only image is dropped (no raster src)', () => {
  const r = normalizeDeck({
    title: 'D',
    slides: [{ title: 'S', image: { svg: '<svg></svg>', alt: 'shape' } }],
  });
  assert.equal('image' in r.deck.slides[0], false);
});

test('normalizeDeck: image with no usable source is dropped', () => {
  const r = normalizeDeck({
    title: 'D',
    slides: [{ title: 'S', image: { alt: 'orphan caption only' } }],
  });
  assert.equal('image' in r.deck.slides[0], false);
});

test('normalizeDeck: src kept, sibling svg stripped, empty alt/caption omitted', () => {
  const r = normalizeDeck({
    title: 'D',
    slides: [{ title: 'S', image: { src: 'a.png', svg: '<svg/>', alt: '', caption: '   ' } }],
  });
  const img = r.deck.slides[0].image;
  assert.equal(img.src, 'a.png');
  assert.equal('svg' in img, false);
  assert.equal('alt' in img, false);
  assert.equal('caption' in img, false);
});

test('normalizeDeck: malicious svg payload from imported JSON never survives', () => {
  // Imported deck JSON is untrusted; raw svg/html must be dropped so it can never
  // reach an innerHTML sink (stored-XSS guard). Only a raster src is preserved.
  const r = normalizeDeck({
    title: 'D',
    slides: [{
      title: 'S',
      image: {
        svg: '<svg onload="alert(1)"><script>alert(2)</script></svg>',
        src: 'safe.png',
        alt: 'a',
      },
    }],
  });
  const img = r.deck.slides[0].image;
  assert.equal(img.src, 'safe.png');
  assert.equal('svg' in img, false);
  assert.equal(JSON.stringify(img).includes('<script'), false);
  assert.equal(JSON.stringify(img).includes('onload'), false);
});

test('saveCustomDeck: slide image survives the localStorage round-trip', () => {
  reset();
  const res = saveCustomDeck({
    title: 'Pics',
    slides: [{ title: 'S', image: { src: 'pic.png', alt: { pt: 'a', en: 'b' } } }],
  });
  assert.equal(res.ok, true);
  const all = getCustomDecks();
  assert.equal(all[0].slides[0].image.src, 'pic.png');
  assert.deepEqual(all[0].slides[0].image.alt, { pt: 'a', en: 'b' });
});

/* ------------------------------------------------------------------- CRUD */

test('saveCustomDeck + getCustomDecks: round-trip persists', () => {
  reset();
  const res = saveCustomDeck({ title: 'My deck', slides: [{ title: 'Intro' }] });
  assert.equal(res.ok, true);
  const all = getCustomDecks();
  assert.equal(all.length, 1);
  assert.equal(all[0].title.pt, 'My deck');
});

test('saveCustomDeck: update by id replaces, does not duplicate', () => {
  reset();
  const first = saveCustomDeck({ title: 'V1', slides: [{ title: 'S' }] });
  const id = first.deck.id;
  saveCustomDeck({ id, title: 'V2', slides: [{ title: 'S' }] });
  const all = getCustomDecks();
  assert.equal(all.length, 1);
  assert.equal(all[0].id, id);
  assert.equal(all[0].title.pt, 'V2');
});

test('saveCustomDeck: invalid draft is not persisted', () => {
  reset();
  const res = saveCustomDeck({ slides: [] });
  assert.equal(res.ok, false);
  assert.equal(getCustomDecks().length, 0);
});

test('deleteCustomDeck: removes by id', () => {
  reset();
  const a = saveCustomDeck({ title: 'A', slides: [{ title: 'S' }] });
  saveCustomDeck({ title: 'B', slides: [{ title: 'S' }] });
  assert.equal(getCustomDecks().length, 2);
  assert.equal(deleteCustomDeck(a.deck.id), true);
  assert.equal(getCustomDecks().length, 1);
  assert.equal(deleteCustomDeck('nope'), false);
});

test('normalizeDeck: preserves favorite count and viewer favorite flag', () => {
  const r = normalizeDeck({
    id: 'd1', title: 'A', slides: [{ title: 'S' }],
    _favoriteCount: 4, _favorited: true,
  });
  assert.equal(r.ok, true);
  assert.equal(r.deck._favoriteCount, 4);
  assert.equal(r.deck._favorited, true);

  // Zero / false favorites are dropped (kept tidy, treated as absent).
  const r2 = normalizeDeck({ id: 'd2', title: 'B', slides: [{ title: 'S' }], _favoriteCount: 0 });
  assert.equal('_favoriteCount' in r2.deck, false);
  assert.equal('_favorited' in r2.deck, false);
});

test('setDeckFavorite: optimistically toggles the star and nudges the count', () => {
  reset();
  // A colleague's shared deck already favorited by one other teacher.
  localStorage.setItem('relbuilder_material_custom_decks_v1', JSON.stringify([
    { id: 'c1', title: 'Shared', slides: [{ title: 'S' }], _owned: false, _owner: 'Ana', _shared: true, _favoriteCount: 1 },
  ]));

  const on = setDeckFavorite('c1', true);
  assert.equal(on._favorited, true);
  assert.equal(on._favoriteCount, 2, 'my star bumps the count');
  assert.equal(getCustomDecks()[0]._favoriteCount, 2, 'persisted to the cache');

  const off = setDeckFavorite('c1', false);
  assert.equal(off._favorited, undefined, 'un-favorited flag dropped');
  assert.equal(off._favoriteCount, 1, 'count drops back');
});

test('setDeckFavorite: unknown id is a no-op', () => {
  reset();
  assert.equal(setDeckFavorite('nope', true), null);
});

test('getCustomDecks: drops corrupt entries gracefully', () => {
  reset();
  localStorage.setItem('relbuilder_material_custom_decks_v1', JSON.stringify([
    { title: 'Good', slides: [{ title: 'S' }] },
    { nope: true },
    42,
  ]));
  const all = getCustomDecks();
  assert.equal(all.length, 1);
  assert.equal(all[0].title.pt, 'Good');
});
