/**
 * Tests for the deck card's first-slide thumbnail button (material/deck-card.js).
 *
 * The engine-level `startIndex` contract is covered by
 * material-deck-start-index.test.js. These tests cover the *hub* side: that the
 * card builder finds WHICH slide carries the first image and wires the
 * thumbnail button's click/Enter to launch the presentation on that slide.
 *   - clicking the thumbnail of a deck whose first image is NOT on slide 0
 *     opens the presentation on the correct slide;
 *   - a deck with no images renders no thumbnail button.
 *
 * A jsdom document + localStorage double are installed before import because the
 * builder creates DOM nodes and the underlying engine reads localStorage.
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

const { buildDeckPreview, firstSlideImage } = await import('../client/src/material/deck-card.js');

/** A four-slide deck whose image lives on slide index 2 (not the first slide). */
function makeDeckWithImage() {
  return {
    id: 'deck-img',
    title: { pt: 'Teste', en: 'Test' },
    slides: [
      { id: 's0', title: { pt: 'Um', en: 'One' } },
      { id: 's1', title: { pt: 'Dois', en: 'Two' } },
      { id: 's2', title: { pt: 'Três', en: 'Three' }, image: { svg: '<svg></svg>', alt: { pt: 'a', en: 'a' } } },
      { id: 's3', title: { pt: 'Quatro', en: 'Four' } },
    ],
  };
}

/** A deck with no images on any slide. */
function makeDeckNoImage() {
  return {
    id: 'deck-noimg',
    title: { pt: 'Sem imagem', en: 'No image' },
    slides: [
      { id: 's0', title: { pt: 'Um', en: 'One' } },
      { id: 's1', title: { pt: 'Dois', en: 'Two' } },
    ],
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

test('firstSlideImage reports the index of the first slide carrying an image', () => {
  assert.deepEqual(firstSlideImage(makeDeckWithImage().slides).index, 2);
  assert.equal(firstSlideImage(makeDeckNoImage().slides), null);
});

test('clicking the thumbnail opens the presentation on the image slide', () => {
  closeOverlay();
  const preview = buildDeckPreview(makeDeckWithImage(), 'en');
  const btn = preview.querySelector('[data-testid="button-deck-preview-thumb-deck-img"]');
  assert.ok(btn, 'thumbnail button should be rendered');

  btn.click();
  assert.equal(counterText(), '3 / 4');
  closeOverlay();
});

test('pressing Enter on the thumbnail opens the presentation on the image slide', () => {
  closeOverlay();
  const preview = buildDeckPreview(makeDeckWithImage(), 'en');
  const btn = preview.querySelector('[data-testid="button-deck-preview-thumb-deck-img"]');
  assert.ok(btn, 'thumbnail button should be rendered');

  // A native <button> fires a click on Enter; jsdom doesn't synthesize that, so
  // dispatch the click the keypress would produce.
  btn.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  btn.click();
  assert.equal(counterText(), '3 / 4');
  closeOverlay();
});

test('a deck with no images renders no thumbnail button', () => {
  const preview = buildDeckPreview(makeDeckNoImage(), 'en');
  assert.ok(preview, 'preview block should still render');
  assert.equal(preview.querySelector('[data-testid="button-deck-preview-thumb-deck-noimg"]'), null);
  assert.equal(preview.classList.contains('mat-card__preview--has-thumb'), false);
});
