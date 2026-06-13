/**
 * @file material.js — Entry point for the Material section hub.
 *
 * Renders a three-lens hub (by interface / by level / by advanced feature) over the
 * deck registry, and wires up the deck viewer, the printable handout, and the example
 * launcher. Plain DOM, no framework — consistent with the project's vanilla-JS stack.
 *
 * @module material
 */

import './styles.css';
import './css/material.css';

import { getLang, setLang, onLangChange, L, tUI } from './material/i18n.js';
import { mountDeck } from './material/deck-engine.js';
import { DECKS, groupByLens, launchExample } from './material/content-registry.js';
import { isCompleted, toggleCompleted, onCompletionChange, countCompleted } from './material/completion.js';
import { openDeckEditor } from './material/deck-editor.js';
import { saveCustomDeck, deleteCustomDeck, setDeckShared, onCustomDecksChange, syncCustomDecksFromServer } from './material/custom-decks.js';

const LENSES = ['interface', 'level', 'features'];
let activeLens = 'interface';

const FILTERS = ['all', 'todo', 'done'];
const FILTER_STORAGE_KEY = 'relbuilder_material_filter_v1';

function loadFilter() {
  try {
    const v = localStorage.getItem(FILTER_STORAGE_KEY);
    return FILTERS.indexOf(v) >= 0 ? v : 'all';
  } catch (_) {
    return 'all';
  }
}

function saveFilter(value) {
  try { localStorage.setItem(FILTER_STORAGE_KEY, value); } catch (_) { /* ignore */ }
}

let activeFilter = loadFilter();

/** Filters a list of decks according to the active completion filter. */
function applyFilter(decks) {
  if (activeFilter === 'todo') return decks.filter((d) => !isCompleted(d.id));
  if (activeFilter === 'done') return decks.filter((d) => isCompleted(d.id));
  return decks;
}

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

/** Resolves a group label that may itself be a UI-string key. */
function groupLabel(label) {
  const raw = L(label);
  if (raw && raw.indexOf('material.') === 0) return tUI(raw);
  return raw;
}

/* ------------------------------------------------------------------ Handout */

/**
 * Opens a printable handout overlay for a deck.
 * @param {object} deck
 */
function openHandout(deck) {
  const lang = getLang();
  const overlay = el('div', 'mat-handout-overlay', { 'data-testid': 'handout-overlay' });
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
  overlay.append(sheet);
  document.body.appendChild(overlay);
  document.body.classList.add('mat-handout-open');

  function close() {
    overlay.remove();
    document.body.classList.remove('mat-handout-open');
    document.removeEventListener('keydown', onKey);
  }
  function onKey(e) { if (e.key === 'Escape') close(); }

  btnPrint.addEventListener('click', () => window.print());
  btnClose.addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', onKey);
}

/* ---------------------------------------------------------------- Deck card */

/**
 * Extracts a short, plain-text "hook" from the first slide so presenters can peek at
 * what a deck opens with before entering full presentation mode.
 * @param {object} slide - The first slide of a deck.
 * @param {string} lang
 * @returns {string} A single-line hook, or '' if none can be derived.
 */
function firstSlideHook(slide, lang) {
  if (!slide) return '';
  if (slide.subtitle) return L(slide.subtitle, lang);
  const body = slide.body;
  if (Array.isArray(body) && body.length) return L(body[0], lang);
  if (body) return L(body, lang);
  return '';
}

/**
 * Builds a compact first-slide preview block for a deck card.
 * @param {object} deck
 * @param {string} lang
 * @returns {HTMLElement|null}
 */
function firstSlideImage(slides) {
  for (let i = 0; i < slides.length; i += 1) {
    const img = slides[i] && slides[i].image;
    if (img && (img.svg || img.src)) return { image: img, index: i };
  }
  return null;
}

function buildDeckPreview(deck, lang) {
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

function buildDeckCard(deck) {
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
  btnHandout.addEventListener('click', () => openHandout(deck));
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
    const head2 = card.querySelector('.mat-card__badges');
    if (head2) {
      head2.append(el('span', 'mat-badge mat-badge--custom', { 'data-testid': 'badge-custom-' + deck.id, text: tUI('material.editor.custom_tag') }));
      if (deck._shared) {
        head2.append(el('span', 'mat-badge mat-badge--shared', { 'data-testid': 'badge-shared-' + deck.id, text: tUI('material.editor.shared_tag') }));
      }
    }
    // Decks shared by another teacher are read-only here: no edit/delete/share.
    if (deck._owned !== false) {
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

/* ---------------------------------------------------------------------- Hub */

/** Builds a "X / Y completed" count chip. */
function buildCountChip(done, total, testid) {
  return el('span', 'mat-count', {
    'data-testid': testid,
    text: done + ' / ' + total + ' ' + tUI('material.progress.completed'),
  });
}

/**
 * Builds a visual progress bar reflecting done/total. Fills to 100% with the
 * success color when everything in scope is complete.
 */
function buildProgressBar(done, total, testid, modifier) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const complete = total > 0 && done >= total;
  const track = el('div', 'mat-progressbar' + (modifier ? ' ' + modifier : ''), {
    'data-testid': testid,
    role: 'progressbar',
    'aria-label': tUI('material.progress.bar_label'),
    'aria-valuemin': '0',
    'aria-valuemax': String(total),
    'aria-valuenow': String(done),
    'aria-valuetext': done + ' / ' + total,
  });
  if (complete) track.classList.add('mat-progressbar--complete');
  const fill = el('div', 'mat-progressbar__fill');
  fill.style.width = pct + '%';
  track.append(fill);
  return track;
}

/** Renders the overall completed-vs-total progress in the hub header. */
function renderHeaderProgress() {
  const host = document.getElementById('material-progress');
  if (!host) return;
  host.innerHTML = '';
  const total = DECKS.length;
  const done = countCompleted(DECKS);
  const chip = buildCountChip(done, total, 'text-progress-total');
  if (total > 0 && done >= total) chip.classList.add('mat-count--complete');
  host.append(chip);
  host.append(buildProgressBar(done, total, 'bar-progress-total'));
}

function renderHub() {
  const grid = document.getElementById('material-groups');
  if (!grid) return;
  grid.innerHTML = '';

  const groups = groupByLens(activeLens);
  if (!groups.length) {
    grid.append(el('p', 'mat-empty', { text: tUI('material.empty') }));
    return;
  }

  let rendered = 0;
  groups.forEach((group) => {
    const visibleDecks = applyFilter(group.decks);
    if (!visibleDecks.length) return;
    rendered += 1;
    const section = el('section', 'mat-group', { 'data-testid': 'group-' + group.key });
    const titleRow = el('div', 'mat-group__head');
    titleRow.append(el('h2', 'mat-group__title', { text: groupLabel(group.label) }));
    const done = countCompleted(group.decks);
    const chip = buildCountChip(done, group.decks.length, 'text-progress-group-' + group.key);
    if (group.decks.length > 0 && done >= group.decks.length) chip.classList.add('mat-count--complete');
    titleRow.append(chip);
    section.append(titleRow);
    section.append(buildProgressBar(done, group.decks.length, 'bar-progress-group-' + group.key, 'mat-progressbar--group'));
    const cards = el('div', 'mat-card-grid');
    visibleDecks.forEach((deck) => cards.append(buildDeckCard(deck)));
    section.append(cards);
    grid.append(section);
  });

  if (!rendered) {
    grid.append(el('p', 'mat-empty', { text: tUI('material.empty.filter') }));
  }
}

function renderFilter() {
  const host = document.getElementById('material-filter');
  if (!host) return;
  host.innerHTML = '';
  host.append(el('span', 'mat-filter__label', { text: tUI('material.filter.label') + ':' }));
  const group = el('div', 'mat-filter__group', { role: 'group', 'aria-label': tUI('material.filter.label') });
  FILTERS.forEach((filter) => {
    const active = filter === activeFilter;
    const btn = el('button', 'mat-filter__btn' + (active ? ' is-active' : ''), {
      type: 'button',
      'data-testid': 'filter-' + filter,
      'aria-pressed': active ? 'true' : 'false',
      text: tUI('material.filter.' + filter),
    });
    btn.addEventListener('click', () => {
      if (activeFilter === filter) return;
      activeFilter = filter;
      saveFilter(filter);
      renderFilter();
      renderHub();
    });
    group.append(btn);
  });
  host.append(group);
}

function renderLensTabs() {
  const tabs = document.getElementById('material-lenses');
  if (!tabs) return;
  tabs.innerHTML = '';
  LENSES.forEach((lens) => {
    const btn = el('button', 'mat-lens' + (lens === activeLens ? ' is-active' : ''), {
      type: 'button',
      'data-testid': 'lens-' + lens,
      text: tUI('material.lens.' + lens),
    });
    btn.addEventListener('click', () => {
      activeLens = lens;
      renderLensTabs();
      renderHub();
    });
    tabs.append(btn);
  });
}

/* ------------------------------------------------------------ Author tools */

/** Reads a File as text and resolves the parsed JSON, or rejects. */
function readJsonFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try { resolve(JSON.parse(String(reader.result))); }
      catch (_) { reject(new Error('parse')); }
    };
    reader.onerror = () => reject(new Error('read'));
    reader.readAsText(file);
  });
}

function handleImportFiles(files) {
  const list = Array.from(files || []);
  if (!list.length) return;
  let imported = 0;
  let failed = 0;
  let remaining = list.length;
  list.forEach((file) => {
    readJsonFile(file)
      .then((json) => {
        const res = saveCustomDeck(json);
        if (res.ok) imported += 1; else failed += 1;
      })
      .catch(() => { failed += 1; })
      .finally(() => {
        remaining -= 1;
        if (remaining === 0 && failed) {
          window.alert(tUI('material.editor.import_failed') + (imported ? ' (' + imported + ' ok)' : ''));
        }
      });
  });
}

function renderAuthorTools() {
  const host = document.getElementById('material-author-tools');
  if (!host) return;
  host.innerHTML = '';

  const btnNew = el('button', 'btn btn-sm', { type: 'button', 'data-testid': 'button-new-deck', text: tUI('material.editor.new_deck') });
  btnNew.addEventListener('click', () => openDeckEditor());

  const btnImport = el('button', 'btn btn-outline btn-sm', { type: 'button', 'data-testid': 'button-import-deck', text: tUI('material.editor.import') });
  const fileInput = el('input', null, { type: 'file', accept: 'application/json,.json', multiple: 'multiple', style: 'display:none', 'data-testid': 'input-import-deck' });
  btnImport.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => { handleImportFiles(fileInput.files); fileInput.value = ''; });

  host.append(btnNew, btnImport, fileInput);
}

function applyChrome() {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-mat-i18n]').forEach((node) => {
    node.textContent = tUI(node.getAttribute('data-mat-i18n'), lang);
  });
  const langBtn = document.getElementById('material-lang-toggle');
  if (langBtn) langBtn.textContent = lang === 'pt' ? 'EN' : 'PT';
}

function initLangToggle() {
  const btn = document.getElementById('material-lang-toggle');
  if (!btn) return;
  btn.addEventListener('click', () => setLang(getLang() === 'pt' ? 'en' : 'pt'));
}

function initThemeToggle() {
  const btn = document.getElementById('material-theme-toggle');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const next = isDark ? 'light' : 'dark';
    if (next === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    try { localStorage.setItem('relation_theme', next); } catch (_) { /* ignore */ }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initLangToggle();
  initThemeToggle();
  applyChrome();
  renderAuthorTools();
  renderLensTabs();
  renderFilter();
  renderHeaderProgress();
  renderHub();

  onLangChange(() => {
    applyChrome();
    renderAuthorTools();
    renderLensTabs();
    renderFilter();
    renderHeaderProgress();
    renderHub();
  });

  onCompletionChange(() => {
    renderFilter();
    renderHeaderProgress();
    renderHub();
  });

  onCustomDecksChange(() => {
    renderHub();
  });

  // Pull the durable, server-stored decks and merge them into the local cache so a
  // teacher's decks survive a cleared browser / device switch and shared decks from
  // other teachers appear. The cache renders instantly above; this updates in place.
  syncCustomDecksFromServer().then((changed) => { if (changed) renderHub(); });
});
