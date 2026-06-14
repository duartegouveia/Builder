/**
 * Tests for the printable handout sheet (material/handout.js → buildHandoutSheet).
 *
 * The handout is a full printable summary opened from a deck card's Handout
 * button: deck title, optional subtitle, estimated-time meta, optional summary
 * bullets, and one <section> per slide (numbered title, body, raster image,
 * method note, notes note).
 *
 * These tests lock in:
 *   - the title / meta / summary chrome renders with the expected content;
 *   - exactly one section renders per slide, each with its body, method and notes;
 *   - a slide carrying only inline `svg` (no `src`) renders NO image — built-in
 *     SVG markup is deliberately never injected (a security measure), while a
 *     slide with `image.src` renders an <img> with the right src/alt/caption.
 *
 * A jsdom document + localStorage double are installed before import because the
 * builder creates DOM nodes and the i18n module reads localStorage for the lang.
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

const { buildHandoutSheet, openHandout } = await import('../client/src/material/handout.js');

/** A rich deck exercising every handout branch (subtitle, summary, slides). */
function makeRichDeck() {
  return {
    id: 'deck-rich',
    title: { pt: 'Tabelas', en: 'Tables' },
    subtitle: { pt: 'Comecemos', en: 'Lets begin' },
    estimatedMinutes: 7,
    handout: {
      pt: ['Primeiro ponto', 'Segundo ponto'],
      en: ['First point', 'Second point'],
    },
    slides: [
      {
        id: 's0',
        title: { pt: 'Introdução', en: 'Intro' },
        body: { pt: 'Texto de corpo', en: 'Body text' },
        method: { pt: 'Exposição', en: 'Lecture' },
        notes: { pt: 'Falar devagar', en: 'Speak slowly' },
      },
      {
        id: 's1',
        title: { pt: 'Pontos', en: 'Points' },
        body: [
          { pt: 'Item um', en: 'Item one' },
          { pt: 'Item dois', en: 'Item two' },
        ],
      },
    ],
  };
}

test('handout renders the title, estimated-time meta and summary bullets', () => {
  const sheet = buildHandoutSheet(makeRichDeck());

  assert.ok(sheet.querySelector('[data-testid="handout"]') || sheet.getAttribute('data-testid') === 'handout');
  // getLang() defaults to pt → pt labels.
  assert.equal(sheet.querySelector('.mat-handout__title').textContent, 'Tabelas');
  assert.equal(sheet.querySelector('.mat-handout__subtitle').textContent, 'Comecemos');

  // Estimated-time meta carries the number of minutes.
  assert.match(sheet.querySelector('.mat-handout__meta').textContent, /7/);

  // Summary heading + both bullets render.
  const summaryItems = sheet.querySelector('.mat-handout__doc > ul');
  assert.ok(summaryItems, 'summary list should render');
  const bullets = summaryItems.querySelectorAll('li');
  assert.equal(bullets.length, 2);
  assert.equal(bullets[0].textContent, 'Primeiro ponto');
  assert.equal(bullets[1].textContent, 'Segundo ponto');

  // Print / close controls present.
  assert.ok(sheet.querySelector('[data-testid="button-handout-print"]'), 'print button');
  assert.ok(sheet.querySelector('[data-testid="button-handout-close"]'), 'close button');
});

test('handout renders exactly one section per slide with body, method and notes', () => {
  const deck = makeRichDeck();
  const sheet = buildHandoutSheet(deck);

  const sections = sheet.querySelectorAll('.mat-handout__slide');
  assert.equal(sections.length, deck.slides.length, 'one section per slide');

  // First slide: numbered heading, paragraph body, method + notes annotations.
  const first = sections[0];
  assert.equal(first.querySelector('.mat-handout__h2').textContent, '1. Introdução');
  assert.equal(first.querySelector('p:not(.mat-handout__note)').textContent, 'Texto de corpo');
  const firstNotes = Array.from(first.querySelectorAll('.mat-handout__note')).map((n) => n.textContent);
  assert.ok(firstNotes.some((t) => /Exposição/.test(t)), 'method note rendered');
  assert.ok(firstNotes.some((t) => /Falar devagar/.test(t)), 'notes note rendered');

  // Second slide: numbered heading and an array body rendered as a bullet list.
  const second = sections[1];
  assert.equal(second.querySelector('.mat-handout__h2').textContent, '2. Pontos');
  const items = second.querySelectorAll('ul li');
  assert.equal(items.length, 2);
  assert.equal(items[0].textContent, 'Item um');
  assert.equal(items[1].textContent, 'Item dois');
  // No method/notes on this slide → no note paragraphs.
  assert.equal(second.querySelector('.mat-handout__note'), null);
});

test('a slide with only inline svg renders no image; a slide with image.src renders an <img>', () => {
  const deck = {
    id: 'deck-img',
    title: { pt: 'Imagens', en: 'Images' },
    estimatedMinutes: 3,
    slides: [
      // Inline SVG only — must NOT be injected (security: no innerHTML sink).
      { id: 's-svg', title: { pt: 'SVG', en: 'SVG' }, image: { svg: '<svg onload="alert(1)"></svg>' } },
      // Raster image — rendered via <img>.
      {
        id: 's-img',
        title: { pt: 'Foto', en: 'Photo' },
        image: { src: 'https://example.com/p.png', alt: { pt: 'Uma foto', en: 'A photo' }, caption: { pt: 'Legenda', en: 'Caption' } },
      },
    ],
  };
  const sheet = buildHandoutSheet(deck);
  const sections = sheet.querySelectorAll('.mat-handout__slide');

  // SVG-only slide: no figure, no img, and absolutely no inline <svg> markup.
  const svgSection = sections[0];
  assert.equal(svgSection.querySelector('.mat-handout__figure'), null, 'svg-only slide has no figure');
  assert.equal(svgSection.querySelector('img'), null, 'svg-only slide has no img');
  assert.equal(svgSection.querySelector('svg'), null, 'inline svg markup is never injected');
  assert.ok(!/<svg/i.test(svgSection.innerHTML), 'no raw svg leaked into the handout');

  // Raster slide: an <img> with the expected src/alt plus its caption.
  const imgSection = sections[1];
  const img = imgSection.querySelector('img.mat-handout__image');
  assert.ok(img, 'raster slide renders an <img>');
  assert.equal(img.getAttribute('src'), 'https://example.com/p.png');
  assert.equal(img.getAttribute('alt'), 'Uma foto');
  assert.equal(imgSection.querySelector('figcaption').textContent, 'Legenda');
});

test('openHandout mounts an overlay and Close removes it', () => {
  openHandout(makeRichDeck());
  const overlay = document.querySelector('[data-testid="handout-overlay"]');
  assert.ok(overlay, 'overlay mounted');
  assert.ok(document.body.classList.contains('mat-handout-open'), 'open class set on body');

  document.querySelector('[data-testid="button-handout-close"]').click();
  assert.equal(document.querySelector('[data-testid="handout-overlay"]'), null, 'overlay removed on close');
  assert.equal(document.body.classList.contains('mat-handout-open'), false, 'open class cleared');
});
