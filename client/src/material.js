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
import { DECKS, groupByLens, getAllDecks } from './material/content-registry.js';
import { onCompletionChange, countCompleted } from './material/completion.js';
import { openDeckEditor } from './material/deck-editor.js';
import { saveCustomDeck, onCustomDecksChange, syncCustomDecksFromServer } from './material/custom-decks.js';
import { buildDeckCard, setDeckCardDeps } from './material/deck-card.js';
import { openHandout } from './material/handout.js';
import { FILTERS, saveFilter, applyFilter as applyCompletionFilter, getActiveFilter, setActiveFilter } from './material/filter.js';
import { renderSourceFilter, applySourceFilter, getActiveSource } from './material/source-filter.js';
import { topFavoritedColleagueDeckId } from './material/deck-source.js';

const LENSES = ['interface', 'level', 'features'];
let activeLens = 'interface';

/**
 * Filters a list of decks by the active source selector and the active
 * completion filter (the latter owned by the shared filter module).
 */
function applyFilter(decks) {
  return applyCompletionFilter(applySourceFilter(decks));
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

/* ---------------------------------------------------------------- Deck card */

// `buildDeckCard` was extracted into material/deck-card.js so its layout can be
// unit-tested without the hub's CSS imports. The handout overlay it opens was
// likewise extracted into material/handout.js; inject it into the card builder.
setDeckCardDeps({ openHandout });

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

  // In the colleague view, highlight the single most-favorited shared deck.
  // Computed once across every visible deck so one card wins hub-wide, even when
  // the same deck appears under several lens groups.
  const topFavoritedId = getActiveSource() === 'colleagues'
    ? topFavoritedColleagueDeckId(applyFilter(getAllDecks()))
    : null;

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
    visibleDecks.forEach((deck) => cards.append(buildDeckCard(deck, {
      isMostFavorited: topFavoritedId != null && deck.id === topFavoritedId,
    })));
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
    const active = filter === getActiveFilter();
    const btn = el('button', 'mat-filter__btn' + (active ? ' is-active' : ''), {
      type: 'button',
      'data-testid': 'filter-' + filter,
      'aria-pressed': active ? 'true' : 'false',
      text: tUI('material.filter.' + filter),
    });
    btn.addEventListener('click', () => {
      if (getActiveFilter() === filter) return;
      setActiveFilter(filter);
      saveFilter(filter);
      renderFilter();
      renderHub();
    });
    group.append(btn);
  });
  host.append(group);

  renderSourceFilter(host, getAllDecks(), () => { renderFilter(); renderHub(); });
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
  const langSel = document.getElementById('lang-selector');
  if (langSel) langSel.value = lang;
}

function initLangToggle() {
  const sel = document.getElementById('lang-selector');
  if (!sel) return;
  sel.addEventListener('change', (e) => setLang(e.target.value));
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
    // Re-render the filter too: a synced colleague deck may need the source
    // selector to appear (or disappear when the last one is removed).
    renderFilter();
    renderHub();
  });

  // Pull the durable, server-stored decks and merge them into the local cache so a
  // teacher's decks survive a cleared browser / device switch and shared decks from
  // other teachers appear. The cache renders instantly above; this updates in place.
  syncCustomDecksFromServer().then((changed) => { if (changed) renderHub(); });
});
