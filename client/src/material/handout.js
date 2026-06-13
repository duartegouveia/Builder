/**
 * @file handout.js — Pure DOM builder for a deck's printable handout sheet.
 *
 * Extracted from material.js so the handout layout can be unit tested without
 * pulling in the hub's CSS imports. material.js imports `openHandout` back under
 * its original name, so call sites are unchanged.
 *
 * Security note: the handout renders a slide's raster image only (via <img>,
 * where embedded SVG scripts are inert). Built-in `svg` markup is deliberately
 * NOT injected here so the handout has no innerHTML sink that imported deck JSON
 * could reach.
 *
 * @module material/handout
 */

import { getLang, L, tUI } from './i18n.js';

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
 * Builds the printable handout sheet element for a deck (without mounting it).
 * Exposed for unit testing; `openHandout` mounts the result with its overlay.
 * @param {object} deck
 * @returns {HTMLElement} the `.mat-handout` sheet node
 */
export function buildHandoutSheet(deck) {
  const lang = getLang();
  const sheet = el('div', 'mat-handout', { 'data-testid': 'handout' });

  const bar = el('div', 'mat-handout__bar');
  const btnPrint = el('button', 'btn btn-sm', { type: 'button', 'data-testid': 'button-handout-print', text: tUI('material.handout.print') });
  const btnClose = el('button', 'btn btn-outline btn-sm', { type: 'button', 'data-testid': 'button-handout-close', text: tUI('material.deck.exit') });
  bar.append(btnPrint, btnClose);

  const doc = el('div', 'mat-handout__doc');
  doc.append(el('h1', 'mat-handout__title', { text: L(deck.title, lang) }));
  if (deck.subtitle) doc.append(el('p', 'mat-handout__subtitle', { text: L(deck.subtitle, lang) }));

  const meta = el('p', 'mat-handout__meta');
  meta.textContent = tUI('material.handout.estimated') + ': ~' + (deck.estimatedMinutes || 0) + ' ' + tUI('material.card.minutes');
  doc.append(meta);

  // Summary bullets
  const handout = deck.handout && (deck.handout[lang] || deck.handout.pt || deck.handout.en);
  if (Array.isArray(handout) && handout.length) {
    doc.append(el('h2', 'mat-handout__h2', { text: tUI('material.handout.summary') }));
    const ul = el('ul');
    handout.forEach((b) => ul.append(el('li', null, { text: b })));
    doc.append(ul);
  }

  // Per-slide content
  (deck.slides || []).forEach((slide, i) => {
    const sec = el('section', 'mat-handout__slide');
    sec.append(el('h2', 'mat-handout__h2', { text: (i + 1) + '. ' + L(slide.title, lang) }));
    const body = slide.body;
    if (Array.isArray(body)) {
      const ul = el('ul');
      body.forEach((b) => ul.append(el('li', null, { text: L(b, lang) })));
      sec.append(ul);
    } else if (body) {
      sec.append(el('p', null, { text: L(body, lang) }));
    }
    // Render a raster image only (via <img>, where embedded SVG scripts are inert).
    // Built-in `svg` markup is not injected here to keep the handout free of any
    // innerHTML sink that imported deck JSON could reach.
    if (slide.image && slide.image.src) {
      const fig = el('figure', 'mat-handout__figure');
      const altText = L(slide.image.alt, lang) || '';
      fig.append(el('img', 'mat-handout__image', { src: slide.image.src, alt: altText }));
      if (slide.image.caption) fig.append(el('figcaption', null, { text: L(slide.image.caption, lang) }));
      sec.append(fig);
    }
    if (slide.method) {
      sec.append(el('p', 'mat-handout__note', { text: tUI('material.handout.method') + ': ' + L(slide.method, lang) }));
    }
    if (slide.notes) {
      sec.append(el('p', 'mat-handout__note', { text: tUI('material.handout.notes') + ': ' + L(slide.notes, lang) }));
    }
    doc.append(sec);
  });

  sheet.append(bar, doc);
  return sheet;
}

/**
 * Opens a printable handout overlay for a deck.
 * @param {object} deck
 */
export function openHandout(deck) {
  const overlay = el('div', 'mat-handout-overlay', { 'data-testid': 'handout-overlay' });
  const sheet = buildHandoutSheet(deck);
  const btnPrint = sheet.querySelector('[data-testid="button-handout-print"]');
  const btnClose = sheet.querySelector('[data-testid="button-handout-close"]');

  overlay.append(sheet);
  document.body.appendChild(overlay);
  document.body.classList.add('mat-handout-open');

  function close() {
    overlay.remove();
    document.body.classList.remove('mat-handout-open');
    document.removeEventListener('keydown', onKey);
  }
  function onKey(e) { if (e.key === 'Escape') close(); }

  if (btnPrint) btnPrint.addEventListener('click', () => window.print());
  if (btnClose) btnClose.addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', onKey);
}
