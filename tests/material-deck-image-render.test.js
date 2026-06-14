/**
 * DOM tests for the *presentation* read-path of slide images in
 * client/src/material/deck-engine.js (the code teachers and students actually see).
 *
 * The editor (authoring) side is covered in material-deck-image-editor.test.js and
 * the pure normalisation in material-custom-decks.test.js. These lock in what
 * `mountDeck` renders onto the stage:
 *   - a slide carrying an image.src renders a real <img> with the correct src/alt,
 *     and its bilingual caption text shows in a <figcaption>;
 *   - a slide with no image renders no <img> (and no <figure>) — never a broken
 *     image element;
 *   - the documented svg behaviour at render time: an svg-only image renders the
 *     inline svg in a role="img" wrapper (no raster <img> element is emitted).
 *
 * The engine renders into document.body and the completion store reads
 * localStorage, so a jsdom window + localStorage double are installed before import.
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

/** The currently mounted slide stage. */
function stage() {
  return document.querySelector('[data-testid="deck-stage"]');
}

/* ----------------------------------------------------- raster image renders */

test('a slide with a raster image renders an <img> with its src/alt and caption', () => {
  const viewer = mountDeck({
    id: 'd-img',
    title: { pt: 'D', en: 'D' },
    slides: [{
      title: { pt: 'S', en: 'S' },
      image: {
        src: 'https://x/y.png',
        alt: { pt: 'um gráfico', en: 'a chart' },
        caption: { pt: 'Fonte: X', en: 'Source: X' },
      },
    }],
  });

  const img = stage().querySelector('img.mat-slide__image');
  assert.ok(img, 'an <img> is rendered');
  assert.equal(img.getAttribute('src'), 'https://x/y.png', 'src round-trips');
  // Default language is pt; alt resolves to the pt string.
  assert.equal(img.getAttribute('alt'), 'um gráfico', 'alt text resolves');

  const cap = stage().querySelector('figure.mat-slide__figure figcaption');
  assert.ok(cap, 'a <figcaption> is rendered');
  assert.equal(cap.textContent, 'Fonte: X', 'caption text shows');

  // No svg wrapper for a raster image.
  assert.equal(stage().querySelector('.mat-slide__svg'), null, 'no svg wrapper');

  viewer.destroy();
});

/* ------------------------------------------------------ no image renders clean */

test('a slide without an image renders no <img> and no <figure>', () => {
  const viewer = mountDeck({
    id: 'd-noimg',
    title: { pt: 'D', en: 'D' },
    slides: [{ title: { pt: 'S', en: 'S' }, body: ['just text'] }],
  });

  assert.equal(stage().querySelector('img'), null, 'no <img> element at all');
  assert.equal(stage().querySelector('figure.mat-slide__figure'), null, 'no <figure>');

  viewer.destroy();
});

test('a slide whose image has no usable source renders no <img>', () => {
  // Mirrors normalizeDeck dropping a sourceless image: even if such a slide
  // reached the engine, the render guard skips it rather than emit a broken <img>.
  const viewer = mountDeck({
    id: 'd-empty-img',
    title: { pt: 'D', en: 'D' },
    slides: [{ title: { pt: 'S', en: 'S' }, image: { alt: { pt: 'orfão', en: 'orphan' } } }],
  });

  assert.equal(stage().querySelector('img'), null, 'no <img> for a sourceless image');
  assert.equal(stage().querySelector('figure.mat-slide__figure'), null, 'no <figure>');

  viewer.destroy();
});

/* ----------------------------------------------- svg behaviour at render time */

test('an svg-only image renders inline svg in a role="img" wrapper, not an <img>', () => {
  const viewer = mountDeck({
    id: 'd-svg',
    title: { pt: 'D', en: 'D' },
    slides: [{
      title: { pt: 'S', en: 'S' },
      image: { svg: '<svg><circle/></svg>', alt: { pt: 'forma', en: 'shape' } },
    }],
  });

  // The raster <img> path is dropped for svg images.
  assert.equal(stage().querySelector('img.mat-slide__image'), null, 'no raster <img>');

  const svgWrap = stage().querySelector('.mat-slide__svg');
  assert.ok(svgWrap, 'svg wrapper is rendered');
  assert.ok(svgWrap.querySelector('svg'), 'inline svg markup is present');
  assert.equal(svgWrap.getAttribute('role'), 'img', 'wrapper is exposed as an image');
  assert.equal(svgWrap.getAttribute('aria-label'), 'forma', 'alt becomes the aria-label');

  viewer.destroy();
});

test('an svg image with no alt is hidden from assistive tech', () => {
  const viewer = mountDeck({
    id: 'd-svg-noalt',
    title: { pt: 'D', en: 'D' },
    slides: [{ title: { pt: 'S', en: 'S' }, image: { svg: '<svg></svg>' } }],
  });

  const svgWrap = stage().querySelector('.mat-slide__svg');
  assert.ok(svgWrap, 'svg wrapper is rendered');
  assert.equal(svgWrap.getAttribute('aria-hidden'), 'true', 'decorative svg is aria-hidden');
  assert.equal(svgWrap.getAttribute('role'), null, 'no role when there is no alt');

  viewer.destroy();
});
