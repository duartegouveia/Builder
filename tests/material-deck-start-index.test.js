/**
 * Tests for the deck presentation `startIndex` option (deck-engine.js).
 *
 * Presenters can click a deck card's first-slide thumbnail to launch the
 * presentation jumped to the slide that actually carries that image. The hub
 * (material.js) computes that slide index and passes it to `mountDeck` as
 * `options.startIndex`. These tests lock in the engine's contract:
 *   - it opens on the requested slide (counter reflects it);
 *   - out-of-range / non-finite values fall back safely (clamped, default 0).
 *
 * A jsdom document + localStorage double are installed before import because the
 * engine renders into document.body and the completion store reads localStorage.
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

const { mountDeck } = await import('../client/src/material/deck-engine.js');

/** A four-slide deck whose image lives on slide index 2 (not the first slide). */
function makeDeck() {
  return {
    id: 'test-deck',
    title: { pt: 'Teste', en: 'Test' },
    slides: [
      { id: 's0', title: { pt: 'Um', en: 'One' } },
      { id: 's1', title: { pt: 'Dois', en: 'Two' } },
      { id: 's2', title: { pt: 'Três', en: 'Three' }, image: { svg: '<svg></svg>', alt: { pt: 'a', en: 'a' } } },
      { id: 's3', title: { pt: 'Quatro', en: 'Four' } },
    ],
  };
}

/** Reads the "n / total" counter text from the mounted overlay. */
function counterText() {
  return document.querySelector('[data-testid="deck-counter"]').textContent;
}

test('mountDeck opens on the requested startIndex slide', () => {
  const viewer = mountDeck(makeDeck(), { startIndex: 2 });
  assert.equal(counterText(), '3 / 4');
  viewer.destroy();
});

test('mountDeck without startIndex opens on the first slide', () => {
  const viewer = mountDeck(makeDeck());
  assert.equal(counterText(), '1 / 4');
  viewer.destroy();
});

test('mountDeck clamps an out-of-range startIndex to the last slide', () => {
  const viewer = mountDeck(makeDeck(), { startIndex: 99 });
  assert.equal(counterText(), '4 / 4');
  viewer.destroy();
});

test('mountDeck ignores a non-finite startIndex and opens on the first slide', () => {
  const viewer = mountDeck(makeDeck(), { startIndex: NaN });
  assert.equal(counterText(), '1 / 4');
  viewer.destroy();
});

test('mountDeck floors a fractional startIndex', () => {
  const viewer = mountDeck(makeDeck(), { startIndex: 2.9 });
  assert.equal(counterText(), '3 / 4');
  viewer.destroy();
});
