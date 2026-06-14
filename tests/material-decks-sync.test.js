/**
 * Unit tests for the server-sync layer added to
 * client/src/material/custom-decks.js (durable, shareable teacher decks).
 *
 * The pure normalise/CRUD behaviour is covered in material-custom-decks.test.js.
 * Here we install an in-memory localStorage AND a fetch double so we can assert:
 *  - getCustomDecks() stays synchronous and reads the cache;
 *  - saveCustomDeck / deleteCustomDeck / setDeckShared push to /api/decks;
 *  - syncCustomDecksFromServer() merges the server copy into the cache so a
 *    cleared browser recovers decks (and sees shared decks from other teachers);
 *  - the `_shared` / `_owned` flags survive the normalise round-trip.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const store = new Map();
registerGlobalsTeardown();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: (k) => { store.delete(k); },
  clear: () => { store.clear(); },
};

// Capture every fetch call; default response is an empty deck list.
let fetchCalls = [];
let nextResponse = { ok: true, json: async () => ({ decks: [] }) };
globalThis.fetch = (url, opts) => {
  fetchCalls.push({ url, opts });
  return Promise.resolve(nextResponse);
};

const {
  getCustomDecks,
  saveCustomDeck,
  deleteCustomDeck,
  setDeckShared,
  syncCustomDecksFromServer,
  mergeServerDecksIntoCache,
} = await import('../client/src/material/custom-decks.js');

function reset() {
  store.clear();
  fetchCalls = [];
  nextResponse = { ok: true, json: async () => ({ decks: [] }) };
}

test('saveCustomDeck pushes the deck to /api/decks (POST)', () => {
  reset();
  const res = saveCustomDeck({ title: 'My deck', slides: [{ title: 'Intro' }] });
  assert.equal(res.ok, true);
  const post = fetchCalls.find((c) => c.opts && c.opts.method === 'POST');
  assert.ok(post, 'expected a POST to the server');
  assert.match(post.url, /\/api\/decks$/);
  const body = JSON.parse(post.opts.body);
  assert.equal(body.deck.id, res.deck.id);
});

test('deleteCustomDeck asks the server to delete (DELETE)', () => {
  reset();
  const a = saveCustomDeck({ title: 'A', slides: [{ title: 'S' }] });
  fetchCalls = [];
  assert.equal(deleteCustomDeck(a.deck.id), true);
  const del = fetchCalls.find((c) => c.opts && c.opts.method === 'DELETE');
  assert.ok(del, 'expected a DELETE to the server');
  assert.ok(del.url.includes(encodeURIComponent(a.deck.id)));
});

test('setDeckShared flips the flag, persists it, and re-pushes', () => {
  reset();
  const a = saveCustomDeck({ title: 'A', slides: [{ title: 'S' }] });
  fetchCalls = [];
  const updated = setDeckShared(a.deck.id, true);
  assert.equal(updated._shared, true);
  // Reload from the cache: the shared flag survives the normalise round-trip.
  assert.equal(getCustomDecks()[0]._shared, true);
  const post = fetchCalls.find((c) => c.opts && c.opts.method === 'POST');
  assert.ok(post);
  assert.equal(JSON.parse(post.opts.body).deck._shared, true);

  setDeckShared(a.deck.id, false);
  assert.equal('_shared' in getCustomDecks()[0], false);
});

test('syncCustomDecksFromServer merges server decks into a cleared cache', async () => {
  reset();
  // Simulate a freshly-cleared browser: cache empty, server has the teacher's deck.
  nextResponse = {
    ok: true,
    json: async () => ({
      decks: [{
        id: 'srv-1',
        _custom: true,
        _owned: true,
        title: { pt: 'Recuperado', en: 'Recovered' },
        slides: [{ id: 'slide-1', title: { pt: 'S', en: 'S' } }],
      }],
    }),
  };
  const changed = await syncCustomDecksFromServer();
  assert.equal(changed, true);
  const decks = getCustomDecks();
  assert.equal(decks.length, 1);
  assert.equal(decks[0].id, 'srv-1');
  assert.equal(decks[0].title.en, 'Recovered');
});

test('mergeServerDecksIntoCache preserves a not-owned shared deck flag', () => {
  reset();
  mergeServerDecksIntoCache([{
    id: 'shared-1',
    _custom: true,
    _owned: false,
    _shared: true,
    title: { pt: 'De outra pessoa', en: 'Someone else' },
    slides: [{ id: 'slide-1', title: { pt: 'S', en: 'S' } }],
  }]);
  const deck = getCustomDecks().find((d) => d.id === 'shared-1');
  assert.ok(deck);
  assert.equal(deck._owned, false);
  assert.equal(deck._shared, true);
});

test('a locally-created deck not on the server is re-pushed on merge', () => {
  reset();
  const a = saveCustomDeck({ title: 'Local only', slides: [{ title: 'S' }] });
  fetchCalls = [];
  // Server returns an unrelated deck; ours should be re-pushed so it is not lost.
  mergeServerDecksIntoCache([{
    id: 'other',
    _custom: true,
    _owned: true,
    title: { pt: 'Outro', en: 'Other' },
    slides: [{ id: 'slide-1', title: { pt: 'S', en: 'S' } }],
  }]);
  const repush = fetchCalls.find((c) => c.opts && c.opts.method === 'POST' && JSON.parse(c.opts.body).deck.id === a.deck.id);
  assert.ok(repush, 'expected the local-only deck to be re-pushed');
});
