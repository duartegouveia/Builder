/**
 * @file deck-engine.js — Data-driven slide/presentation engine for the Material section.
 *
 * Renders a deck (see {@link module:material/content-registry} for the schema) as a
 * full-viewport presentation overlay with:
 *  - title / body bullets / optional image / per-slide method note
 *  - keyboard + mouse navigation
 *  - a clickable progress indicator (dots + bar)
 *  - a collapsible speaker-notes panel
 *  - fullscreen + presentation mode
 *  - a per-deck elapsed timer plus optional auto-advance driven by each slide's
 *    `seconds` (the deck's time-variant timing field)
 *
 * The engine is framework-free: plain DOM nodes, no virtual DOM, no templating lib.
 *
 * @module material/deck-engine
 */

import { getLang, onLangChange, L, tUI } from './i18n.js';
import { setCompleted } from './completion.js';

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

function formatClock(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

/**
 * Mounts a deck as a presentation overlay attached to `document.body`.
 * @param {object} deck - A deck definition.
 * @param {object} [options]
 * @param {()=>void} [options.onExit] - Called when the viewer is closed.
 * @param {number} [options.startIndex] - Slide index to open on (clamped to range).
 * @returns {{destroy:()=>void, goTo:(i:number)=>void, next:()=>void, prev:()=>void}}
 */
export function mountDeck(deck, options) {
  options = options || {};
  const onExit = typeof options.onExit === 'function' ? options.onExit : function () {};
  const slides = Array.isArray(deck.slides) ? deck.slides : [];

  let index = 0;
  if (slides.length && Number.isFinite(options.startIndex)) {
    index = Math.max(0, Math.min(slides.length - 1, Math.floor(options.startIndex)));
  }
  let notesOpen = false;
  let playing = false;
  let advanceTimer = null;
  const startedAt = Date.now();

  const overlay = el('div', 'mat-deck', { 'data-testid': 'deck-viewer', role: 'dialog', 'aria-modal': 'true' });

  // ----- Top bar -----------------------------------------------------------
  const topbar = el('div', 'mat-deck__topbar');
  const titleEl = el('div', 'mat-deck__title', { 'data-testid': 'deck-title' });
  const counterEl = el('div', 'mat-deck__counter', { 'data-testid': 'deck-counter' });
  const timerEl = el('div', 'mat-deck__timer', { 'data-testid': 'deck-timer' });

  const controls = el('div', 'mat-deck__controls');
  const btnPlay = el('button', 'btn btn-outline btn-sm', { 'data-testid': 'button-deck-play', type: 'button' });
  const btnNotes = el('button', 'btn btn-outline btn-sm', { 'data-testid': 'button-deck-notes', type: 'button' });
  const btnFull = el('button', 'btn btn-outline btn-sm', { 'data-testid': 'button-deck-fullscreen', type: 'button' });
  const btnExit = el('button', 'btn btn-sm', { 'data-testid': 'button-deck-exit', type: 'button' });
  controls.append(btnPlay, btnNotes, btnFull, btnExit);

  const topbarMeta = el('div', 'mat-deck__meta');
  topbarMeta.append(counterEl, timerEl);
  topbar.append(titleEl, topbarMeta, controls);

  // ----- Stage -------------------------------------------------------------
  const stageWrap = el('div', 'mat-deck__stagewrap');
  const navPrevZone = el('button', 'mat-deck__zone mat-deck__zone--prev', { 'data-testid': 'zone-prev', type: 'button', 'aria-label': tUI('material.deck.prev') });
  const navNextZone = el('button', 'mat-deck__zone mat-deck__zone--next', { 'data-testid': 'zone-next', type: 'button', 'aria-label': tUI('material.deck.next') });
  const stage = el('div', 'mat-deck__stage', { 'data-testid': 'deck-stage' });
  stageWrap.append(navPrevZone, stage, navNextZone);

  // ----- Notes panel -------------------------------------------------------
  const notesPanel = el('div', 'mat-deck__notes', { 'data-testid': 'deck-notes' });

  // ----- Bottom bar (progress + nav) --------------------------------------
  const bottombar = el('div', 'mat-deck__bottombar');
  const btnPrev = el('button', 'btn btn-outline btn-sm', { 'data-testid': 'button-deck-prev', type: 'button' });
  const btnNext = el('button', 'btn btn-sm', { 'data-testid': 'button-deck-next', type: 'button' });
  const progress = el('div', 'mat-deck__progress', { 'data-testid': 'deck-progress' });
  const progressBar = el('div', 'mat-deck__progressbar');
  const progressFill = el('div', 'mat-deck__progressfill');
  progressBar.append(progressFill);
  const dots = el('div', 'mat-deck__dots');
  progress.append(progressBar, dots);
  bottombar.append(btnPrev, progress, btnNext);

  overlay.append(topbar, stageWrap, notesPanel, bottombar);

  // ----- Rendering ---------------------------------------------------------
  function renderDots() {
    dots.innerHTML = '';
    slides.forEach((s, i) => {
      const d = el('button', 'mat-deck__dot' + (i === index ? ' is-active' : ''), {
        type: 'button',
        'data-testid': 'dot-slide-' + i,
        'aria-label': String(i + 1),
      });
      d.addEventListener('click', () => goTo(i));
      dots.append(d);
    });
  }

  function renderSlide() {
    const lang = getLang();
    const slide = slides[index] || {};
    stage.innerHTML = '';

    const card = el('div', 'mat-slide');
    const head = el('div', 'mat-slide__head');
    head.append(el('h2', 'mat-slide__title', { text: L(slide.title, lang) }));
    if (slide.subtitle) head.append(el('p', 'mat-slide__subtitle', { text: L(slide.subtitle, lang) }));
    card.append(head);

    const cols = el('div', 'mat-slide__cols' + (slide.image ? ' has-image' : ''));

    const bodyCol = el('div', 'mat-slide__body');
    const body = slide.body;
    if (Array.isArray(body)) {
      const ul = el('ul', 'mat-slide__bullets');
      body.forEach((b) => ul.append(el('li', null, { text: L(b, lang) })));
      bodyCol.append(ul);
    } else if (body) {
      bodyCol.append(el('p', 'mat-slide__para', { text: L(body, lang) }));
    }
    cols.append(bodyCol);

    if (slide.image && (slide.image.svg || slide.image.src)) {
      const fig = el('figure', 'mat-slide__figure');
      const altText = L(slide.image.alt, lang) || '';
      if (slide.image.svg) {
        const markup = typeof slide.image.svg === 'function' ? slide.image.svg() : slide.image.svg;
        const wrapAttrs = { html: markup };
        if (altText) { wrapAttrs.role = 'img'; wrapAttrs['aria-label'] = altText; }
        else { wrapAttrs['aria-hidden'] = 'true'; }
        fig.append(el('div', 'mat-slide__svg', wrapAttrs));
      } else {
        const img = el('img', 'mat-slide__image', { src: slide.image.src, alt: altText });
        fig.append(img);
      }
      if (slide.image.caption) fig.append(el('figcaption', null, { text: L(slide.image.caption, lang) }));
      cols.append(fig);
    }
    card.append(cols);

    if (slide.method) {
      const method = el('div', 'mat-slide__method', { 'data-testid': 'slide-method' });
      method.append(el('span', 'mat-slide__method-label', { text: tUI('material.deck.method') }));
      method.append(el('span', null, { text: L(slide.method, lang) }));
      card.append(method);
    }

    stage.append(card);

    // notes
    notesPanel.innerHTML = '';
    const notesHead = el('div', 'mat-deck__notes-head', { text: tUI('material.deck.notes') });
    notesPanel.append(notesHead);
    if (slide.notes) {
      notesPanel.append(el('p', 'mat-deck__notes-body', { text: L(slide.notes, lang) }));
    } else {
      notesPanel.append(el('p', 'mat-deck__notes-body mat-muted', { text: '—' }));
    }

    // chrome text
    titleEl.textContent = L(deck.title, lang);
    counterEl.textContent = (index + 1) + ' / ' + slides.length;
    const sec = slide.seconds || 0;
    if (sec) {
      counterEl.title = sec + 's ' + tUI('material.deck.suggested');
    }
    progressFill.style.width = slides.length > 1 ? ((index) / (slides.length - 1) * 100) + '%' : '100%';

    Array.from(dots.children).forEach((d, i) => d.classList.toggle('is-active', i === index));

    btnPrev.disabled = index === 0;
    btnNext.disabled = index === slides.length - 1 && !playing;

    if (deck.id && slides.length && index === slides.length - 1) {
      setCompleted(deck.id, true);
    }
  }

  function refreshChromeLabels() {
    const lang = getLang();
    btnPrev.textContent = tUI('material.deck.prev', lang);
    btnNext.textContent = tUI('material.deck.next', lang);
    btnExit.textContent = tUI('material.deck.exit', lang);
    btnNotes.textContent = tUI('material.deck.notes', lang);
    btnFull.textContent = tUI('material.deck.fullscreen', lang);
    btnPlay.textContent = playing ? tUI('material.deck.pause', lang) : tUI('material.deck.play', lang);
  }

  // ----- Navigation --------------------------------------------------------
  function clearAdvance() {
    if (advanceTimer) { clearTimeout(advanceTimer); advanceTimer = null; }
  }

  function scheduleAdvance() {
    clearAdvance();
    if (!playing) return;
    const sec = (slides[index] && slides[index].seconds) || 30;
    advanceTimer = setTimeout(() => {
      if (index < slides.length - 1) next();
      else setPlaying(false);
    }, sec * 1000);
  }

  function goTo(i) {
    index = Math.max(0, Math.min(slides.length - 1, i));
    renderSlide();
    scheduleAdvance();
  }
  function next() { if (index < slides.length - 1) goTo(index + 1); else if (playing) setPlaying(false); }
  function prev() { if (index > 0) goTo(index - 1); }

  function setPlaying(on) {
    playing = on;
    btnPlay.classList.toggle('is-active', playing);
    refreshChromeLabels();
    if (playing) scheduleAdvance(); else clearAdvance();
    renderSlide();
  }

  function setNotes(on) {
    notesOpen = on;
    overlay.classList.toggle('notes-open', notesOpen);
    btnNotes.classList.toggle('is-active', notesOpen);
  }

  function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) overlay.requestFullscreen();
      else document.exitFullscreen();
    } catch (_) { /* ignore */ }
  }

  // ----- Timer -------------------------------------------------------------
  const estMin = deck.estimatedMinutes || Math.round(slides.reduce((a, s) => a + (s.seconds || 0), 0) / 60);
  const timerInterval = setInterval(() => {
    const elapsed = formatClock(Date.now() - startedAt);
    timerEl.textContent = elapsed + (estMin ? ' / ~' + estMin + ':00' : '');
  }, 1000);
  timerEl.textContent = '00:00' + (estMin ? ' / ~' + estMin + ':00' : '');

  // ----- Events ------------------------------------------------------------
  function onKey(e) {
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
    else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
    else if (e.key === 'End') { e.preventDefault(); goTo(slides.length - 1); }
    else if (e.key === 'f' || e.key === 'F') { toggleFullscreen(); }
    else if (e.key === 's' || e.key === 'S') { setNotes(!notesOpen); }
    else if (e.key === 'Escape') { if (!document.fullscreenElement) destroy(); }
  }

  btnNext.addEventListener('click', next);
  btnPrev.addEventListener('click', prev);
  navNextZone.addEventListener('click', next);
  navPrevZone.addEventListener('click', prev);
  btnExit.addEventListener('click', destroy);
  btnNotes.addEventListener('click', () => setNotes(!notesOpen));
  btnFull.addEventListener('click', toggleFullscreen);
  btnPlay.addEventListener('click', () => setPlaying(!playing));
  document.addEventListener('keydown', onKey);

  const offLang = onLangChange(() => { refreshChromeLabels(); renderSlide(); });

  function destroy() {
    clearAdvance();
    clearInterval(timerInterval);
    document.removeEventListener('keydown', onKey);
    offLang();
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (_) { /* ignore */ }
    overlay.remove();
    document.body.classList.remove('mat-deck-open');
    onExit();
  }

  // ----- Init --------------------------------------------------------------
  document.body.appendChild(overlay);
  document.body.classList.add('mat-deck-open');
  renderDots();
  refreshChromeLabels();
  renderSlide();

  return { destroy, goTo, next, prev };
}
