/**
 * @file source-filter.js — Source selector ("All / Mine / Shared by colleagues")
 * for the Material hub.
 *
 * Extracted from material.js so the selector rendering, its visibility rule
 * (only shown when ≥1 colleague deck is present) and the persisted selection can
 * be unit tested without pulling in the hub's CSS imports. material.js imports
 * these back under their original names, so call sites are unchanged.
 *
 * The pure source classification/filtering lives in {@link module:material/deck-source};
 * this module owns the *stateful* hub wiring around it: the active selection, its
 * localStorage persistence, and the DOM control.
 *
 * @module material/source-filter
 */

import { tUI } from './i18n.js';
import { SOURCES, filterBySource, countColleagueDecks, sortByFavorites } from './deck-source.js';

/** localStorage key holding the persisted source selection. */
const SOURCE_STORAGE_KEY = 'relbuilder_material_source_v1';

/**
 * Reads the persisted source selection, falling back to "all" for a missing or
 * invalid value.
 * @returns {'all'|'mine'|'colleagues'}
 */
export function loadSource() {
  try {
    const v = localStorage.getItem(SOURCE_STORAGE_KEY);
    return SOURCES.indexOf(v) >= 0 ? v : 'all';
  } catch (_) {
    return 'all';
  }
}

/**
 * Persists the source selection. Invalid values are ignored.
 * @param {string} value
 */
export function saveSource(value) {
  try { localStorage.setItem(SOURCE_STORAGE_KEY, value); } catch (_) { /* ignore */ }
}

let activeSource = loadSource();

/** Returns the in-memory active source selection. */
export function getActiveSource() {
  return activeSource;
}

/**
 * Sets the active source selection (and persists it) when given a known value.
 * @param {string} value
 */
export function setActiveSource(value) {
  if (SOURCES.indexOf(value) >= 0) {
    activeSource = value;
    saveSource(value);
  }
}

/**
 * Filters a list of decks by the active source selection. When the viewer is
 * looking at decks "Shared by colleagues", the result is ordered by favorite
 * count (most-favorited first) so the most-valued shared decks surface at the
 * top; every other source keeps the decks' natural order.
 * @param {object[]} decks
 * @returns {object[]}
 */
export function applySourceFilter(decks) {
  const filtered = filterBySource(decks, activeSource);
  return activeSource === 'colleagues' ? sortByFavorites(filtered) : filtered;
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
 * Renders the deck-source selector (All / Mine / Shared by colleagues) into the
 * given host, but only when at least one colleague-shared deck is present —
 * there is nothing to disambiguate in the common solo case, so the control
 * stays out of the way.
 *
 * When no colleague decks exist, any stale non-"all" selection is reset to "all"
 * so a leftover "colleagues" choice can never hide everything.
 *
 * @param {HTMLElement} host - Container the selector is appended to.
 * @param {object[]} decks - The full deck list used to count colleague decks.
 * @param {() => void} [onChange] - Called after the selection changes.
 */
export function renderSourceFilter(host, decks, onChange) {
  const colleagueCount = countColleagueDecks(decks);
  if (!colleagueCount) {
    if (activeSource !== 'all') { activeSource = 'all'; saveSource('all'); }
    return;
  }

  host.append(el('span', 'mat-filter__label', { text: tUI('material.source.label') + ':' }));
  const group = el('div', 'mat-filter__group', { role: 'group', 'aria-label': tUI('material.source.label') });
  SOURCES.forEach((source) => {
    const active = source === activeSource;
    const label = source === 'colleagues'
      ? tUI('material.source.colleagues') + ' (' + colleagueCount + ')'
      : tUI('material.source.' + source);
    const btn = el('button', 'mat-filter__btn' + (active ? ' is-active' : ''), {
      type: 'button',
      'data-testid': 'source-' + source,
      'aria-pressed': active ? 'true' : 'false',
      text: label,
    });
    btn.addEventListener('click', () => {
      if (activeSource === source) return;
      activeSource = source;
      saveSource(source);
      if (typeof onChange === 'function') onChange();
    });
    group.append(btn);
  });
  host.append(group);
}
