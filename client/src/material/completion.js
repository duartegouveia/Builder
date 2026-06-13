/**
 * @file completion.js — Per-deck completion tracking for the Material section.
 *
 * Learners can mark a training deck as "completed" either manually (a control on
 * each deck card) or automatically when they reach the end of a presentation.
 * State is a simple set of deck ids persisted to localStorage, mirroring how the
 * rest of the app stores user preferences.
 *
 * @module material/completion
 */

const STORAGE_KEY = 'relbuilder_material_completed_v1';

const listeners = new Set();

/**
 * Reads the persisted set of completed deck ids.
 * @returns {Set<string>}
 */
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : []);
  } catch (_) {
    return new Set();
  }
}

/**
 * Persists the given set of completed deck ids.
 * @param {Set<string>} set
 */
function save(set) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch (_) {
    /* ignore */
  }
}

let completed = load();

/**
 * Whether the given deck has been marked completed.
 * @param {string} id
 * @returns {boolean}
 */
export function isCompleted(id) {
  return completed.has(id);
}

/**
 * Counts how many of the given deck ids are marked completed.
 * @param {Array<{id:string}|string>} decks - Decks or deck ids.
 * @returns {number}
 */
export function countCompleted(decks) {
  if (!Array.isArray(decks)) return 0;
  let n = 0;
  decks.forEach((d) => {
    const id = typeof d === 'string' ? d : (d && d.id);
    if (id && completed.has(id)) n += 1;
  });
  return n;
}

/**
 * Sets the completion state for a deck and notifies subscribers when it changes.
 * @param {string} id
 * @param {boolean} value
 */
export function setCompleted(id, value) {
  if (!id) return;
  const has = completed.has(id);
  if (value && !has) {
    completed.add(id);
  } else if (!value && has) {
    completed.delete(id);
  } else {
    return;
  }
  save(completed);
  notify();
}

/**
 * Flips the completion state for a deck.
 * @param {string} id
 * @returns {boolean} The new state.
 */
export function toggleCompleted(id) {
  const next = !isCompleted(id);
  setCompleted(id, next);
  return next;
}

/**
 * Subscribes to completion changes. Returns an unsubscribe function.
 * @param {()=>void} fn
 * @returns {()=>void}
 */
export function onCompletionChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  listeners.forEach((fn) => {
    try { fn(); } catch (_) { /* ignore */ }
  });
}
