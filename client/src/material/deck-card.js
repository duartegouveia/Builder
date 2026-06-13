/**
 * @file deck-card.js — Pure DOM builders for a deck card's first-slide preview.
 *
 * Extracted from material.js so the thumbnail/start-index wiring can be unit
 * tested without pulling in the hub's CSS imports. material.js imports these
 * back under their original names, so call sites are unchanged.
 *
 * @module material/deck-card
 */

import { L, tUI } from './i18n.js';
import { mountDeck } from './deck-engine.js';

/** Tiny DOM helper, mirroring the per-module pattern used across material/. */
function el(tag, className, attrs) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (attrs) {
    Object.keys(attrs).forEach((k) => {
      if (k === 'text') node.textContent = attrs[k];
      else if (k === 'html') node.innerHTML = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
  }
  return node;
}

/**
 * Finds the first slide that actually carries an image and reports its index.
 * @param {Array<object>} slides
 * @returns {{image: object, index: number}|null}
 */
export function firstSlideImage(slides) {
  for (let i = 0; i < slides.length; i += 1) {
    const img = slides[i] && slides[i].image;
    if (img && (img.svg || img.src)) return { image: img, index: i };
  }
  return null;
}

/**
 * Extracts a short, plain-text "hook" from the first slide so presenters can peek at
 * what a deck opens with before entering full presentation mode.
 * @param {object} slide - The first slide of a deck.
 * @param {string} lang
 * @returns {string} A single-line hook, or '' if none can be derived.
 */
export function firstSlideHook(slide, lang) {
  if (!slide) return '';
  if (slide.subtitle) return L(slide.subtitle, lang);
  const body = slide.body;
  if (Array.isArray(body) && body.length) return L(body[0], lang);
  if (body) return L(body, lang);
  return '';
}

/**
 * Builds a compact first-slide preview block for a deck card.
 *
 * When the deck has an image, a clickable thumbnail button is rendered that
 * launches the presentation jumped to the slide carrying that image (via the
 * engine's `startIndex` option). Decks with no image render no thumbnail button.
 * @param {object} deck
 * @param {string} lang
 * @returns {HTMLElement|null}
 */
export function buildDeckPreview(deck, lang) {
  const slides = Array.isArray(deck.slides) ? deck.slides : [];
  const first = slides[0];
  if (!first) return null;

  const preview = el('div', 'mat-card__preview', { 'data-testid': 'deck-preview-' + deck.id });

  const found = firstSlideImage(slides);
  if (found) preview.classList.add('mat-card__preview--has-thumb');

  if (found) {
    const image = found.image;
    const startIndex = found.index;
    const altText = L(image.alt, lang) || L(first.title, lang) || '';
    const labelText = altText
      ? tUI('material.card.preview_open_image') + ': ' + altText
      : tUI('material.card.preview_open_image');

    const btn = el('button', 'mat-card__preview-thumb-btn', {
      type: 'button',
      'data-testid': 'button-deck-preview-thumb-' + deck.id,
      'aria-label': labelText,
      title: labelText,
    });

    if (image.svg) {
      const markup = typeof image.svg === 'function' ? image.svg() : image.svg;
      const wrapAttrs = { html: markup, 'data-testid': 'deck-preview-thumb-' + deck.id, 'aria-hidden': 'true' };
      btn.append(el('span', 'mat-card__preview-thumb mat-card__preview-thumb--svg', wrapAttrs));
    } else {
      btn.append(el('img', 'mat-card__preview-thumb', {
        src: image.src,
        alt: '',
        loading: 'lazy',
        'data-testid': 'deck-preview-thumb-' + deck.id,
        'aria-hidden': 'true',
      }));
    }

    btn.addEventListener('click', () => mountDeck(deck, { startIndex: startIndex }));
    preview.append(btn);
  }

  const text = el('div', 'mat-card__preview-text');
  text.append(el('span', 'mat-card__preview-label', { text: tUI('material.card.preview') }));
  text.append(el('p', 'mat-card__preview-title', { text: L(first.title, lang) }));

  const hook = firstSlideHook(first, lang);
  if (hook) text.append(el('p', 'mat-card__preview-hook', { text: hook }));

  preview.append(text);

  return preview;
}
