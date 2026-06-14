/**
 * DOM tests for the *language-switch* read-path of slide *text* in
 * client/src/material/deck-engine.js.
 *
 * material-deck-image-lang.test.js already guards that a slide image's alt and
 * caption swap to the right language when the presenter flips pt/en
 * mid-presentation. The same bilingual re-render path (the engine's onLangChange
 * subscription calls renderSlide()) also drives every textual surface of a slide:
 * the title, subtitle, body bullets/paragraph, speaker notes, the method line and
 * the deck title shown in the chrome.
 *
 * This file locks in that those text nodes follow the language too: it mounts a
 * deck/slide whose every text field carries distinct pt/en strings, flips the
 * language via setLang(), and asserts each rendered text node swaps to the en
 * string (and back to pt) — i.e. the slide re-renders rather than keeping the
 * stale-language text.
 *
 * As with the sibling file, a jsdom window + localStorage double are installed
 * before importing the engine (it renders into document.body and the completion
 * store reads localStorage).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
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
/** The currently mounted speaker-notes panel. */
function notes() {
  return document.querySelector('[data-testid="deck-notes"]');
}
/** The deck title shown in the top chrome. */
function deckTitle() {
  return document.querySelector('[data-testid="deck-title"]');
}

/* ----- title / subtitle / array body / notes / method / deck title follow lang */

test('switching the language re-renders all slide text (bullets body) in en and back', () => {
  setLang('pt');
  const viewer = mountDeck({
    id: 'd-text-lang',
    title: { pt: 'Apresentação', en: 'Presentation' },
    slides: [{
      title: { pt: 'Olá', en: 'Hello' },
      subtitle: { pt: 'Subtítulo', en: 'Subtitle' },
      body: [
        { pt: 'Primeiro ponto', en: 'First point' },
        { pt: 'Segundo ponto', en: 'Second point' },
      ],
      notes: { pt: 'Nota do orador', en: 'Speaker note' },
      method: { pt: 'Trabalho em pares', en: 'Pair work' },
    }],
  });

  // Starts in pt.
  let s = stage();
  assert.equal(s.querySelector('.mat-slide__title').textContent, 'Olá', 'title starts in pt');
  assert.equal(s.querySelector('.mat-slide__subtitle').textContent, 'Subtítulo', 'subtitle starts in pt');
  let bullets = Array.from(s.querySelectorAll('.mat-slide__bullets li')).map((li) => li.textContent);
  assert.deepEqual(bullets, ['Primeiro ponto', 'Segundo ponto'], 'bullets start in pt');
  assert.equal(notes().querySelector('.mat-deck__notes-body').textContent, 'Nota do orador', 'notes start in pt');
  assert.equal(s.querySelector('[data-testid="slide-method"] span:last-child').textContent, 'Trabalho em pares', 'method starts in pt');
  assert.equal(deckTitle().textContent, 'Apresentação', 'deck title starts in pt');

  // Flip to en — the engine's onLangChange must re-render the slide.
  setLang('en');

  s = stage();
  assert.equal(s.querySelector('.mat-slide__title').textContent, 'Hello', 'title switches to en');
  assert.equal(s.querySelector('.mat-slide__subtitle').textContent, 'Subtitle', 'subtitle switches to en');
  bullets = Array.from(s.querySelectorAll('.mat-slide__bullets li')).map((li) => li.textContent);
  assert.deepEqual(bullets, ['First point', 'Second point'], 'bullets switch to en');
  assert.equal(notes().querySelector('.mat-deck__notes-body').textContent, 'Speaker note', 'notes switch to en');
  assert.equal(s.querySelector('[data-testid="slide-method"] span:last-child').textContent, 'Pair work', 'method switches to en');
  assert.equal(deckTitle().textContent, 'Presentation', 'deck title switches to en');

  // And back to pt — no stale en text left behind.
  setLang('pt');

  s = stage();
  assert.equal(s.querySelector('.mat-slide__title').textContent, 'Olá', 'title switches back to pt');
  assert.equal(s.querySelector('.mat-slide__subtitle').textContent, 'Subtítulo', 'subtitle switches back to pt');
  bullets = Array.from(s.querySelectorAll('.mat-slide__bullets li')).map((li) => li.textContent);
  assert.deepEqual(bullets, ['Primeiro ponto', 'Segundo ponto'], 'bullets switch back to pt');
  assert.equal(notes().querySelector('.mat-deck__notes-body').textContent, 'Nota do orador', 'notes switch back to pt');
  assert.equal(s.querySelector('[data-testid="slide-method"] span:last-child').textContent, 'Trabalho em pares', 'method switches back to pt');
  assert.equal(deckTitle().textContent, 'Apresentação', 'deck title switches back to pt');

  viewer.destroy();
  setLang('pt');
});

/* ------------------------ a paragraph (non-array) body also follows the language */

test('switching the language re-renders a paragraph body in en and back', () => {
  setLang('pt');
  const viewer = mountDeck({
    id: 'd-para-lang',
    title: { pt: 'D', en: 'D' },
    slides: [{
      title: { pt: 'S', en: 'S' },
      body: { pt: 'Um parágrafo inteiro.', en: 'A whole paragraph.' },
    }],
  });

  let para = stage().querySelector('.mat-slide__para');
  assert.equal(para.textContent, 'Um parágrafo inteiro.', 'paragraph starts in pt');

  setLang('en');
  para = stage().querySelector('.mat-slide__para');
  assert.equal(para.textContent, 'A whole paragraph.', 'paragraph switches to en');

  setLang('pt');
  para = stage().querySelector('.mat-slide__para');
  assert.equal(para.textContent, 'Um parágrafo inteiro.', 'paragraph switches back to pt');

  viewer.destroy();
  setLang('pt');
});
