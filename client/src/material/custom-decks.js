/**
 * @file custom-decks.js — User-authored Material decks (teacher-created content).
 *
 * Built-in decks are JS objects under {@link module:material/decks}. This module lets
 * non-technical educators create, edit, import and export their own decks without code.
 * Custom decks follow the exact same schema as built-in decks (see
 * {@link module:material/content-registry}) plus a `_custom: true` marker so the hub can
 * surface edit / delete / export controls for them. They are persisted to localStorage,
 * mirroring how the rest of the app stores user content, and are merged into every lens
 * grouping alongside the built-in set.
 *
 * Everything here is framework-free and the validation/normalisation helpers are pure so
 * they can be unit-tested without a DOM.
 *
 * @module material/custom-decks
 */

const STORAGE_KEY = 'relbuilder_material_custom_decks_v1';

/** Allowed level keys (kept local to avoid an import cycle with content-registry). */
const LEVELS = ['iniciacao', 'intermedio', 'avancado'];
/** Allowed interface keys. */
const INTERFACES = ['relation', 'error-propagator', 'keyboard', 'agenda', 'logic'];

const listeners = new Set();

/* --------------------------------------------------------------- Coercion */

/**
 * Coerces a value into a bilingual `{pt, en}` object.
 * Accepts a plain string (used for both languages), an existing `{pt, en}` object,
 * or null/undefined (→ empty strings).
 * @param {string|{pt?:string,en?:string}|null|undefined} value
 * @returns {{pt:string, en:string}}
 */
export function toBilingual(value) {
  if (value == null) return { pt: '', en: '' };
  if (typeof value === 'string') return { pt: value, en: value };
  if (typeof value === 'object') {
    const pt = typeof value.pt === 'string' ? value.pt : (typeof value.en === 'string' ? value.en : '');
    const en = typeof value.en === 'string' ? value.en : (typeof value.pt === 'string' ? value.pt : '');
    return { pt, en };
  }
  return { pt: '', en: '' };
}

/** True when a bilingual value carries any non-empty text. */
function hasText(bil) {
  return !!(bil && ((bil.pt && bil.pt.trim()) || (bil.en && bil.en.trim())));
}

/**
 * Normalises a slide `body`, which may be a single paragraph (`{pt,en}` / string) or a
 * list of bullets (array of `{pt,en}` / strings). Empty entries are dropped.
 * @param {*} body
 * @returns {{pt:string,en:string}|Array<{pt:string,en:string}>|undefined}
 */
function normalizeBody(body) {
  if (body == null) return undefined;
  if (Array.isArray(body)) {
    const items = body.map(toBilingual).filter(hasText);
    return items.length ? items : undefined;
  }
  const single = toBilingual(body);
  return hasText(single) ? single : undefined;
}

/* --------------------------------------------------------------- Normalise */

let idCounter = 0;
/** Generates a stable, collision-resistant custom deck id. */
function newId() {
  idCounter += 1;
  return 'custom-' + Date.now().toString(36) + '-' + idCounter.toString(36) + Math.random().toString(36).slice(2, 6);
}

/**
 * Normalises arbitrary (possibly imported) data into a valid custom deck.
 *
 * Missing or malformed fields are coerced to sensible defaults; the only hard
 * requirement is that the deck carry a title and at least one slide with a title.
 *
 * @param {object} raw - Raw deck-like object (e.g. parsed JSON or editor draft).
 * @returns {{ok:boolean, deck:object|null, errors:string[]}}
 */
export function normalizeDeck(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, deck: null, errors: ['not_an_object'] };
  }

  const title = toBilingual(raw.title);
  if (!hasText(title)) errors.push('missing_title');

  const rawSlides = Array.isArray(raw.slides) ? raw.slides : [];
  const slides = [];
  rawSlides.forEach((s, i) => {
    if (!s || typeof s !== 'object') return;
    const sTitle = toBilingual(s.title);
    if (!hasText(sTitle)) return; // skip untitled slides
    const slide = {
      id: typeof s.id === 'string' && s.id ? s.id : 'slide-' + (i + 1),
      title: sTitle,
    };
    const subtitle = toBilingual(s.subtitle);
    if (hasText(subtitle)) slide.subtitle = subtitle;
    const body = normalizeBody(s.body);
    if (body) slide.body = body;
    const notes = toBilingual(s.notes);
    if (hasText(notes)) slide.notes = notes;
    const method = toBilingual(s.method);
    if (hasText(method)) slide.method = method;
    const seconds = Number(s.seconds);
    if (Number.isFinite(seconds) && seconds > 0) slide.seconds = Math.round(seconds);
    slides.push(slide);
  });
  if (!slides.length) errors.push('no_slides');

  if (errors.length) return { ok: false, deck: null, errors };

  const deck = {
    id: typeof raw.id === 'string' && raw.id ? raw.id : newId(),
    _custom: true,
    interface: INTERFACES.indexOf(raw.interface) >= 0 ? raw.interface : 'relation',
    level: LEVELS.indexOf(raw.level) >= 0 ? raw.level : 'iniciacao',
    features: Array.isArray(raw.features) ? raw.features.filter((f) => typeof f === 'string' && f) : [],
    title,
    slides,
  };

  const subtitle = toBilingual(raw.subtitle);
  if (hasText(subtitle)) deck.subtitle = subtitle;

  const estMin = Number(raw.estimatedMinutes);
  if (Number.isFinite(estMin) && estMin > 0) deck.estimatedMinutes = Math.round(estMin);

  // Optional handout bullets.
  const handout = normalizeHandout(raw.handout);
  if (handout) deck.handout = handout;

  // Optional out-of-sequence example (href form only for custom decks).
  if (raw.example && typeof raw.example === 'object') {
    const label = toBilingual(raw.example.label);
    const href = typeof raw.example.href === 'string' ? raw.example.href.trim() : '';
    if (href) {
      deck.example = { tool: deck.interface, href };
      if (hasText(label)) deck.example.label = label;
    } else if (raw.example.relation && typeof raw.example.relation === 'object') {
      // Preserve a curated relation example carried over from an imported built-in deck.
      deck.example = { tool: deck.interface, relation: raw.example.relation };
      if (hasText(label)) deck.example.label = label;
    }
  }

  return { ok: true, deck, errors: [] };
}

/**
 * Normalises a handout block: `{pt:string[], en:string[]}`. Returns undefined when empty.
 * @param {*} handout
 * @returns {{pt:string[], en:string[]}|undefined}
 */
function normalizeHandout(handout) {
  if (!handout || typeof handout !== 'object') return undefined;
  const pt = Array.isArray(handout.pt) ? handout.pt.filter((x) => typeof x === 'string' && x.trim()) : [];
  const en = Array.isArray(handout.en) ? handout.en.filter((x) => typeof x === 'string' && x.trim()) : [];
  if (!pt.length && !en.length) return undefined;
  return { pt: pt.length ? pt : en.slice(), en: en.length ? en : pt.slice() };
}

/* --------------------------------------------------------------- Storage */

/**
 * Reads and normalises the persisted custom decks.
 * @returns {object[]} Valid custom decks (invalid entries are dropped).
 */
export function getCustomDecks() {
  let raw;
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    raw = s ? JSON.parse(s) : [];
  } catch (_) {
    raw = [];
  }
  if (!Array.isArray(raw)) return [];
  const out = [];
  raw.forEach((d) => {
    const res = normalizeDeck(d);
    if (res.ok) out.push(res.deck);
  });
  return out;
}

/** Persists an array of decks (assumed already normalised). */
function persist(decks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
  } catch (_) { /* ignore */ }
  notify();
}

/**
 * Inserts or updates a custom deck (matched by id). Returns the saved, normalised deck.
 * @param {object} raw
 * @returns {{ok:boolean, deck:object|null, errors:string[]}}
 */
export function saveCustomDeck(raw) {
  const res = normalizeDeck(raw);
  if (!res.ok) return res;
  const decks = getCustomDecks();
  const idx = decks.findIndex((d) => d.id === res.deck.id);
  if (idx >= 0) decks[idx] = res.deck;
  else decks.push(res.deck);
  persist(decks);
  return res;
}

/**
 * Deletes a custom deck by id.
 * @param {string} id
 * @returns {boolean} Whether a deck was removed.
 */
export function deleteCustomDeck(id) {
  const decks = getCustomDecks();
  const next = decks.filter((d) => d.id !== id);
  if (next.length === decks.length) return false;
  persist(next);
  return true;
}

/**
 * Subscribes to custom-deck changes. Returns an unsubscribe function.
 * @param {()=>void} fn
 * @returns {()=>void}
 */
export function onCustomDecksChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  listeners.forEach((fn) => { try { fn(); } catch (_) { /* ignore */ } });
}
