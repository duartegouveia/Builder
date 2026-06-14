/**
 * @file deck-card.js — Pure DOM builders for a deck card's first-slide preview.
 *
 * Extracted from material.js so the thumbnail/start-index wiring can be unit
 * tested without pulling in the hub's CSS imports. material.js imports these
 * back under their original names, so call sites are unchanged.
 *
 * @module material/deck-card
 */

import { getLang, L, tUI } from './i18n.js';
import { mountDeck } from './deck-engine.js';
import { isCompleted, toggleCompleted } from './completion.js';
import { launchExample } from './content-registry.js';
import { openDeckEditor } from './deck-editor.js';
import { deleteCustomDeck, setDeckShared, setDeckFavorite, markFavoritesSeen } from './custom-decks.js';
import { isColleagueDeck } from './deck-source.js';

/**
 * `openHandout` lives in material.js (it renders the handout overlay, which is
 * part of the CSS-importing hub). It is injected here to avoid an import cycle
 * back into material.js while keeping the rest of the card builder testable.
 * @type {(deck: object) => void}
 */
let openHandoutFn = () => {};

/**
 * Injects material.js-owned dependencies the card builder needs at click time.
 * @param {{openHandout: (deck: object) => void}} deps
 */
export function setDeckCardDeps(deps) {
  if (deps && typeof deps.openHandout === 'function') openHandoutFn = deps.openHandout;
}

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

/**
 * Builds the favorite (star) toggle shown on a colleague's shared deck. Clicking
 * it flips the viewer's star and the running count optimistically, then re-renders
 * the card (custom-decks notifies its listeners after persisting).
 * @param {object} deck
 * @returns {HTMLElement}
 */
function buildFavoriteToggle(deck) {
  const favorited = deck._favorited === true;
  const count = Math.max(0, Math.round(Number(deck._favoriteCount) || 0));
  const label = favorited ? tUI('material.favorite.remove') : tUI('material.favorite.add');
  const btn = el('button', 'btn btn-outline btn-sm mat-card__favorite' + (favorited ? ' is-favorited' : ''), {
    type: 'button',
    'data-testid': 'button-favorite-' + deck.id,
    'aria-pressed': favorited ? 'true' : 'false',
    'aria-label': label,
    title: label,
  });
  btn.append(el('span', 'mat-card__favorite-star', { 'aria-hidden': 'true', text: favorited ? '★' : '☆' }));
  if (count > 0) {
    btn.append(el('span', 'mat-card__favorite-num', { 'data-testid': 'favorite-count-' + deck.id, text: String(count) }));
  }
  btn.addEventListener('click', () => setDeckFavorite(deck.id, !favorited));
  return btn;
}

/**
 * Builds the "favorited by N colleagues" block shown to a deck's owner once the
 * deck is shared and at least one colleague has starred it. When the server has
 * supplied the owner-only roster (`_favoriteRoster`), the count line becomes an
 * expandable toggle that reveals the list of teachers who starred it, shown by
 * their friendly display name (falling back to the username when none is set), so
 * the owner can see *who* (not just how many) finds their material useful. The
 * roster is owner-only — colleagues never receive it.
 * @param {object} deck
 * @returns {HTMLElement}
 */
function buildFavoriteCount(deck) {
  const count = Math.max(0, Math.round(Number(deck._favoriteCount) || 0));
  const newCount = Math.max(0, Math.round(Number(deck._favoriteNew) || 0));
  // Roster entries are `{username, displayName}`. Older cache entries may still
  // be bare username strings, so normalise both shapes defensively.
  const roster = (Array.isArray(deck._favoriteRoster) ? deck._favoriteRoster : [])
    .map((u) => (typeof u === 'string' ? { username: u, displayName: u } : u))
    .filter((u) => u && typeof u.username === 'string' && u.username.trim());
  const wrap = el('div', 'mat-card__favorite-count', { 'data-testid': 'favorite-summary-' + deck.id });
  const key = count === 1 ? 'material.favorite.count_one' : 'material.favorite.count_other';
  const summaryText = tUI(key).replace('{n}', String(count));

  // Builds the passive "new since you last looked" pill (owner-only). Returns
  // null when there is nothing new to flag.
  const buildNewMarker = () => {
    if (newCount <= 0) return null;
    const nKey = newCount === 1 ? 'material.favorite.new_one' : 'material.favorite.new_other';
    return el('span', 'mat-card__favorite-new', {
      'data-testid': 'favorite-new-' + deck.id,
      title: tUI('material.favorite.new_label'),
      'aria-label': tUI('material.favorite.new_label'),
      text: tUI(nKey).replace('{n}', String(newCount)),
    });
  };

  // No roster to show (none starred yet, or the names weren't supplied): keep the
  // plain count line.
  if (!roster.length) {
    const row = el('div', 'mat-card__favorite-count-row');
    row.append(el('span', 'mat-card__favorite-star', { 'aria-hidden': 'true', text: count > 0 ? '★' : '☆' }));
    row.append(el('span', null, {
      'data-testid': 'favorite-summary-text-' + deck.id,
      text: summaryText,
    }));
    const marker = buildNewMarker();
    if (marker) row.append(marker);
    wrap.append(row);
    return wrap;
  }

  const listId = 'favorite-roster-' + deck.id;
  const toggle = el('button', 'btn btn-link btn-sm mat-card__favorite-count-row', {
    type: 'button',
    'data-testid': 'button-favorite-roster-' + deck.id,
    'aria-expanded': 'false',
    'aria-controls': listId,
  });
  toggle.append(el('span', 'mat-card__favorite-star', { 'aria-hidden': 'true', text: '★' }));
  toggle.append(el('span', null, {
    'data-testid': 'favorite-summary-text-' + deck.id,
    text: summaryText,
  }));
  const marker = buildNewMarker();
  if (marker) toggle.append(marker);
  const caret = el('span', 'mat-card__favorite-caret', { 'aria-hidden': 'true', text: '▸' });
  toggle.append(caret);

  const list = el('ul', 'mat-card__favorite-roster', {
    id: listId,
    'data-testid': 'favorite-roster-' + deck.id,
    hidden: 'hidden',
  });
  roster.forEach(({ username, displayName }) => {
    const shown = (typeof displayName === 'string' && displayName.trim())
      ? displayName.trim()
      : username;
    list.append(el('li', 'mat-card__favorite-roster-item', {
      'data-testid': 'favorite-roster-item-' + deck.id + '-' + username,
      text: shown,
    }));
  });

  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', expanded ? 'false' : 'true');
    if (expanded) list.setAttribute('hidden', 'hidden'); else list.removeAttribute('hidden');
    caret.textContent = expanded ? '▸' : '▾';
    const label = expanded ? 'material.favorite.roster_show' : 'material.favorite.roster_hide';
    toggle.setAttribute('aria-label', tUI(label));
    // Opening the roster counts as "seeing" it: clear the passive new-favorites
    // signal (quietly, so this expanded card isn't torn down and re-collapsed).
    if (!expanded && marker) {
      marker.remove();
      markFavoritesSeen(deck.id);
    }
  });
  toggle.setAttribute('aria-label', tUI('material.favorite.roster_show'));

  wrap.append(toggle, list);
  return wrap;
}

/**
 * Builds a full deck card: title, completed/level badges, meta row (minutes and
 * slide count), the first-slide preview, the Present/Handout/Example/Mark-done
 * action buttons, and — for custom decks — the custom/colleague/shared badges
 * plus the owner-only Edit/Delete/Share controls. Decks shared by another
 * teacher (`_owned === false`) render attribution and a read-only note instead.
 *
 * When `opts.isMostFavorited` is set (computed by the hub for the single
 * most-favorited colleague deck), a subtle "most favorited" badge and a card
 * highlight are added — but only for colleague decks, never built-in or own ones.
 * @param {object} deck
 * @param {{isMostFavorited?: boolean}} [opts]
 * @returns {HTMLElement}
 */
export function buildDeckCard(deck, opts) {
  const options = opts || {};
  const lang = getLang();
  const done = isCompleted(deck.id);
  const card = el('div', 'mat-card' + (done ? ' is-completed' : ''), { 'data-testid': 'deck-card-' + deck.id });

  const head = el('div', 'mat-card__head');
  head.append(el('h3', 'mat-card__title', { text: L(deck.title, lang) }));
  const badges = el('div', 'mat-card__badges');
  if (done) {
    badges.append(el('span', 'mat-badge mat-badge--completed', { 'data-testid': 'badge-completed-' + deck.id, text: '✓ ' + tUI('material.card.completed') }));
  }
  badges.append(el('span', 'mat-badge mat-badge--' + deck.level, { text: tUI('material.level.' + deck.level) }));
  head.append(badges);
  card.append(head);

  if (deck.subtitle) card.append(el('p', 'mat-card__subtitle', { text: L(deck.subtitle, lang) }));

  const metaRow = el('div', 'mat-card__meta');
  metaRow.append(el('span', null, { text: '~' + (deck.estimatedMinutes || 0) + ' ' + tUI('material.card.minutes') }));
  metaRow.append(el('span', 'mat-dot-sep', { text: '·' }));
  metaRow.append(el('span', null, { text: (deck.slides ? deck.slides.length : 0) + ' ' + tUI('material.card.slides') }));
  card.append(metaRow);

  const preview = buildDeckPreview(deck, lang);
  if (preview) card.append(preview);

  const actions = el('div', 'mat-card__actions');
  const btnPresent = el('button', 'btn btn-sm', { type: 'button', 'data-testid': 'button-present-' + deck.id, text: tUI('material.action.present') });
  btnPresent.addEventListener('click', () => mountDeck(deck));
  actions.append(btnPresent);

  const btnHandout = el('button', 'btn btn-outline btn-sm', { type: 'button', 'data-testid': 'button-handout-' + deck.id, text: tUI('material.action.handout') });
  btnHandout.addEventListener('click', () => openHandoutFn(deck));
  actions.append(btnHandout);

  if (deck.example) {
    const exLabel = (deck.example.label && L(deck.example.label, lang)) || tUI('material.action.example');
    const btnExample = el('button', 'btn btn-outline btn-sm', { type: 'button', 'data-testid': 'button-example-' + deck.id, text: exLabel });
    btnExample.addEventListener('click', () => launchExample(deck));
    actions.append(btnExample);
  }

  const btnDone = el('button', 'btn btn-outline btn-sm mat-card__done', {
    type: 'button',
    'data-testid': 'button-toggle-done-' + deck.id,
    text: done ? tUI('material.action.mark_undone') : tUI('material.action.mark_done'),
  });
  btnDone.addEventListener('click', () => toggleCompleted(deck.id));
  actions.append(btnDone);

  card.append(actions);

  if (deck._custom) {
    card.classList.add('is-custom');
    const colleague = isColleagueDeck(deck);
    if (colleague) card.classList.add('is-colleague');
    const head2 = card.querySelector('.mat-card__badges');
    if (head2) {
      if (colleague) {
        head2.append(el('span', 'mat-badge mat-badge--colleague', { 'data-testid': 'badge-colleague-' + deck.id, text: tUI('material.editor.colleague_tag') }));
        if (options.isMostFavorited) {
          card.classList.add('is-most-favorited');
          head2.append(el('span', 'mat-badge mat-badge--most-favorited', {
            'data-testid': 'badge-most-favorited-' + deck.id,
            text: '★ ' + tUI('material.favorite.most'),
          }));
        }
      } else {
        head2.append(el('span', 'mat-badge mat-badge--custom', { 'data-testid': 'badge-custom-' + deck.id, text: tUI('material.editor.custom_tag') }));
        if (deck._shared) {
          head2.append(el('span', 'mat-badge mat-badge--shared', { 'data-testid': 'badge-shared-' + deck.id, text: tUI('material.editor.shared_tag') }));
        }
      }
    }
    // Decks shared by another teacher are read-only here: show attribution, a
    // read-only note, and a favorite (star) toggle so the viewer can signal the
    // deck is useful. The count fed back to the owner is the sum of these stars.
    if (colleague) {
      const attrib = el('div', 'mat-card__attribution', { 'data-testid': 'attribution-' + deck.id });
      const owner = typeof deck._owner === 'string' ? deck._owner.trim() : '';
      const who = owner
        ? tUI('material.editor.shared_by').replace('{owner}', owner)
        : tUI('material.editor.shared_by_unknown');
      attrib.append(el('span', 'mat-card__attribution-who', { text: who }));
      attrib.append(el('span', 'mat-card__attribution-note', { text: tUI('material.editor.readonly_note') }));
      attrib.append(buildFavoriteToggle(deck));
      card.append(attrib);
    }
    // Decks shared by another teacher are read-only here: no edit/delete/share.
    if (deck._owned !== false) {
      // A deck I shared shows how many colleagues have favorited it — the two-way
      // signal that rewards sharing. Hidden until at least one star arrives.
      if (deck._shared) card.append(buildFavoriteCount(deck));
      const ownerRow = el('div', 'mat-card__owner');
      const btnEdit = el('button', 'btn btn-outline btn-sm', { type: 'button', 'data-testid': 'button-edit-' + deck.id, text: tUI('material.editor.edit') });
      btnEdit.addEventListener('click', () => openDeckEditor(deck));
      const btnDelete = el('button', 'btn btn-outline btn-sm', { type: 'button', 'data-testid': 'button-delete-' + deck.id, text: tUI('material.editor.delete') });
      btnDelete.addEventListener('click', () => {
        if (window.confirm(tUI('material.editor.confirm_delete'))) deleteCustomDeck(deck.id);
      });
      const btnShare = el('button', 'btn btn-outline btn-sm', {
        type: 'button',
        'data-testid': 'button-share-' + deck.id,
        text: tUI(deck._shared ? 'material.editor.unshare' : 'material.editor.share'),
      });
      btnShare.addEventListener('click', () => setDeckShared(deck.id, !deck._shared));
      ownerRow.append(btnEdit, btnDelete, btnShare);
      card.append(ownerRow);
    }
  }

  return card;
}
