/**
 * DOM tests for the *language-switch* read-path of slide images in
 * client/src/material/deck-engine.js.
 *
 * material-deck-image-render.test.js locks in what a slide image renders in the
 * default (pt) language. Decks are bilingual (pt/en) and the engine resolves alt
 * and caption through L(value, lang), re-rendering the whole slide whenever the
 * Material language changes (its onLangChange subscription calls renderSlide()).
 *
 * This file guards that bilingual read-path: it mounts a slide whose image has
 * distinct pt/en alt + caption, flips the language via setLang(), and asserts the
 * rendered <img> alt and <figcaption> text swap to the en strings (and back),
 * i.e. the figure re-renders rather than keeping the stale-language text.
 *
 * As with the sibling file, a jsdom window + localStorage double are installed
 * before importing the engine (it renders into document.body and the completion
 * store reads localStorage).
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
const { setLang } = await import('../client/src/material/i18n.js');

/** The currently mounted slide stage. */
function stage() {
  return document.querySelector('[data-testid="deck-stage"]');
}

/* --------------------------------------- raster image alt + caption follow lang */

test('switching the language re-renders a raster image alt and caption in en', () => {
  setLang('pt');
  const viewer = mountDeck({
    id: 'd-img-lang',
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

  // Starts in pt.
  let img = stage().querySelector('img.mat-slide__image');
  let cap = stage().querySelector('figure.mat-slide__figure figcaption');
  assert.equal(img.getAttribute('alt'), 'um gráfico', 'alt starts in pt');
  assert.equal(cap.textContent, 'Fonte: X', 'caption starts in pt');

  // Flip to en — the engine's onLangChange must re-render the slide.
  setLang('en');

  img = stage().querySelector('img.mat-slide__image');
  cap = stage().querySelector('figure.mat-slide__figure figcaption');
  assert.equal(img.getAttribute('alt'), 'a chart', 'alt switches to en');
  assert.equal(cap.textContent, 'Source: X', 'caption switches to en');
  assert.equal(img.getAttribute('src'), 'https://x/y.png', 'src is unchanged by the language switch');

  // And back to pt — no stale en text left behind.
  setLang('pt');

  img = stage().querySelector('img.mat-slide__image');
  cap = stage().querySelector('figure.mat-slide__figure figcaption');
  assert.equal(img.getAttribute('alt'), 'um gráfico', 'alt switches back to pt');
  assert.equal(cap.textContent, 'Fonte: X', 'caption switches back to pt');

  viewer.destroy();
  setLang('pt');
});

/* ----------------------------------------- svg alt (aria-label) follows the lang */

test('switching the language re-renders an svg image aria-label in en', () => {
  setLang('pt');
  const viewer = mountDeck({
    id: 'd-svg-lang',
    title: { pt: 'D', en: 'D' },
    slides: [{
      title: { pt: 'S', en: 'S' },
      image: { svg: '<svg><circle/></svg>', alt: { pt: 'forma', en: 'shape' } },
    }],
  });

  let svgWrap = stage().querySelector('.mat-slide__svg');
  assert.equal(svgWrap.getAttribute('aria-label'), 'forma', 'aria-label starts in pt');

  setLang('en');

  svgWrap = stage().querySelector('.mat-slide__svg');
  assert.equal(svgWrap.getAttribute('aria-label'), 'shape', 'aria-label switches to en');

  viewer.destroy();
  setLang('pt');
});

/* ------------------------------ stale language does not survive after destroy() */

test('a destroyed viewer stops following language changes', () => {
  setLang('pt');
  const viewer = mountDeck({
    id: 'd-img-detach',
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

  // Capture the live stage before tearing the viewer down.
  const liveStage = stage();
  viewer.destroy();

  // After destroy the detached stage must not react to later language changes.
  setLang('en');
  const cap = liveStage.querySelector('figure.mat-slide__figure figcaption');
  assert.ok(cap == null || cap.textContent === 'Fonte: X', 'detached caption is not re-rendered to en');

  setLang('pt');
});
