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

/**
 * Normalises an optional slide image for a teacher-authored deck.
 *
 * Only a raster `src` is accepted — a URL or an inlined data URL (which is rendered
 * through an `<img>` element, where any embedded SVG script is inert). Raw `svg`
 * markup is deliberately dropped: custom decks come from untrusted imported JSON and
 * the built-in decks inject `svg` via `innerHTML`, so allowing it here would open a
 * stored-XSS hole. Optional bilingual `alt` and `caption` are kept.
 * Returns undefined when there is no usable image source.
 * @param {*} image
 * @returns {{src:string, alt?:object, caption?:object}|undefined}
 */
function normalizeImage(image) {
  if (!image || typeof image !== 'object' || Array.isArray(image)) return undefined;
  const src = typeof image.src === 'string' ? image.src.trim() : '';
  if (!src) return undefined;
  const out = { src };
  const alt = toBilingual(image.alt);
  if (hasText(alt)) out.alt = alt;
  const caption = toBilingual(image.caption);
  if (hasText(caption)) out.caption = caption;
  return out;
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
    const image = normalizeImage(s.image);
    if (image) slide.image = image;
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

  // Sharing + ownership flags. `_shared` is durable (persisted + sent to the
  // server); `_owned` is a runtime hint (default true for locally-authored decks,
  // set false by the server for decks shared by other teachers).
  if (raw._shared === true) deck._shared = true;
  deck._owned = raw._owned === false ? false : true;
  // Attribution for decks shared by another teacher (runtime-only hint from the
  // server). Only meaningful for colleague decks; kept when it is a non-empty name.
  if (deck._owned === false && typeof raw._owner === 'string' && raw._owner.trim()) {
    deck._owner = raw._owner.trim();
  }

  // Favorite signals (runtime-only projections from the server's deck_favorites
  // table): `_favoriteCount` is how many teachers starred the deck and
  // `_favorited` is whether the current viewer has. Preserved through
  // normalisation so the cache keeps them and the card can render the count /
  // star state without a server round-trip.
  const favCount = Number(raw._favoriteCount);
  if (Number.isFinite(favCount) && favCount > 0) deck._favoriteCount = Math.round(favCount);
  if (raw._favorited === true) deck._favorited = true;
  // Owner-only "new since last seen" signal: how many colleague favorites
  // arrived since the owner last opened the roster. Preserved so the cache can
  // render the passive "new" marker without a server round-trip; cleared once
  // the owner looks (see markFavoritesSeen). Colleague decks never receive it.
  const favNew = Number(raw._favoriteNew);
  if (Number.isFinite(favNew) && favNew > 0) deck._favoriteNew = Math.round(favNew);
  // Owner-only roster of teachers who starred the deck (runtime-only projection
  // from the server). Each entry is `{username, displayName}` so the card can
  // show a friendly name while keeping the username for identity; older caches
  // may still hold bare username strings, so accept both. Kept so the cache can
  // render the "who favorited it" list without a server round-trip. Colleague
  // decks never receive it.
  if (Array.isArray(raw._favoriteRoster)) {
    const roster = raw._favoriteRoster
      .map((u) => {
        if (typeof u === 'string') {
          const name = u.trim();
          return name ? { username: name, displayName: name } : null;
        }
        if (u && typeof u.username === 'string' && u.username.trim()) {
          const username = u.username.trim();
          const displayName = typeof u.displayName === 'string' && u.displayName.trim()
            ? u.displayName.trim()
            : username;
          return { username, displayName };
        }
        return null;
      })
      .filter(Boolean);
    if (roster.length) deck._favoriteRoster = roster;
  }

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

/*
 * Persistence model: the server (`/api/decks`) is the durable, shareable source
 * of truth; localStorage is a synchronous cache so the hub renders instantly and
 * keeps working offline. `getCustomDecks()` stays synchronous (reads the cache) so
 * the registry's `getAllDecks()` callers don't have to await. On open we pull the
 * server copy and merge it into the cache; on every save/delete we update the cache
 * first (instant UI) and push to the server in the background.
 */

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
 * Persists without notifying listeners. Used when clearing the owner's passive
 * "new favorites" signal as they expand the roster: a re-render would collapse
 * the list they just opened, so we update the cache quietly and let the marker
 * disappear on the next natural render.
 * @param {object[]} decks
 */
function persistSilent(decks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
  } catch (_) { /* ignore */ }
}

/** Current user the decks belong to (mirrors the lesson-progress convention). */
function getUsername() {
  try {
    return (typeof window !== 'undefined' && window.currentUser) || '';
  } catch (_) {
    return '';
  }
}

/** True when a working `fetch` is available (browser / test with a stub). */
function canFetch() {
  return typeof fetch === 'function';
}

/** Pushes a single deck to the server (fire-and-forget). */
function pushDeckToServer(deck) {
  if (!canFetch()) return;
  try {
    fetch('/api/decks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: getUsername(), deck }),
    }).catch(() => {});
  } catch (_) { /* offline: cache still holds the truth */ }
}

/**
 * Posts a favorite toggle to the server and reconciles the cached count with the
 * authoritative response. Fire-and-forget for the network leg (the cache was
 * already updated optimistically), but when the server replies we trust its
 * count/favorited and persist it so a refresh stays consistent.
 * @param {string} id
 * @param {boolean} favorite
 */
function pushFavoriteToServer(id, favorite) {
  if (!canFetch()) return;
  try {
    fetch('/api/decks/' + encodeURIComponent(id) + '/favorite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: getUsername(), favorite }),
    })
      .then((res) => (res && res.ok) ? res.json() : null)
      .then((data) => {
        if (!data || data.ok !== true) return;
        const decks = getCustomDecks();
        const idx = decks.findIndex((d) => d.id === id);
        if (idx < 0) return;
        applyFavoriteState(decks[idx], data.count, data.favorited === true);
        persist(decks);
      })
      .catch(() => {});
  } catch (_) { /* offline: optimistic cache stands */ }
}

/**
 * Tells the server the owner has just looked at a deck's favorite roster, so the
 * "new favorites" signal clears server-side too (the cache was already cleared
 * optimistically). Fire-and-forget — offline simply leaves the marker to clear
 * on the next successful call.
 * @param {string} id
 */
function pushFavoritesSeenToServer(id) {
  if (!canFetch()) return;
  try {
    fetch('/api/decks/' + encodeURIComponent(id) + '/favorites/seen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: getUsername() }),
    }).catch(() => {});
  } catch (_) { /* offline: optimistic clear stands */ }
}

/** Writes a favorite count/flag onto a deck, dropping zero/false to stay tidy. */
function applyFavoriteState(deck, count, favorited) {
  const n = Math.max(0, Math.round(Number(count) || 0));
  if (n > 0) deck._favoriteCount = n; else delete deck._favoriteCount;
  if (favorited) deck._favorited = true; else delete deck._favorited;
}

/** Asks the server to delete a deck (fire-and-forget). */
function deleteDeckOnServer(id) {
  if (!canFetch()) return;
  try {
    fetch('/api/decks/' + encodeURIComponent(id) + '?username=' + encodeURIComponent(getUsername()), {
      method: 'DELETE',
    }).catch(() => {});
  } catch (_) { /* offline: cache already updated */ }
}

/**
 * Merges an array of server decks into the local cache. Server decks (owned or
 * shared) overwrite the cached copy with the same id; cached decks the server does
 * not know about yet are kept and re-pushed so a fresh server never loses them.
 * @param {object[]} serverDecks
 * @returns {boolean} Whether the cache changed.
 */
export function mergeServerDecksIntoCache(serverDecks) {
  if (!Array.isArray(serverDecks)) return false;
  const byId = new Map();
  getCustomDecks().forEach((d) => byId.set(d.id, d));

  const pushBack = [];
  byId.forEach((d) => {
    // Owned, locally-authored decks not yet seen by the server get re-pushed.
    if (d._owned !== false) pushBack.push(d);
  });

  let changed = false;
  serverDecks.forEach((raw) => {
    const res = normalizeDeck(raw);
    if (!res.ok) return;
    byId.set(res.deck.id, res.deck);
    changed = true;
  });

  const merged = Array.from(byId.values());
  persist(merged);

  // Re-push owned decks the server hadn't returned (e.g. created while offline).
  const serverIds = new Set(serverDecks.map((d) => d && d.id).filter(Boolean));
  pushBack.forEach((d) => { if (!serverIds.has(d.id)) pushDeckToServer(d); });

  return changed;
}

/**
 * Pulls the durable deck set from the server and merges it into the cache.
 * Resolves to whether the cache changed; never rejects (offline is non-fatal).
 * @returns {Promise<boolean>}
 */
export function syncCustomDecksFromServer() {
  if (!canFetch()) return Promise.resolve(false);
  const url = '/api/decks?username=' + encodeURIComponent(getUsername());
  return fetch(url)
    .then((res) => (res && res.ok) ? res.json() : null)
    .then((data) => mergeServerDecksIntoCache(data && data.decks))
    .catch(() => false);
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
  pushDeckToServer(res.deck);
  return res;
}

/**
 * Toggles whether a deck is shared with other teachers. Shared decks appear in
 * every user's hub. Returns the updated deck, or null when the id is unknown.
 * @param {string} id
 * @param {boolean} shared
 * @returns {object|null}
 */
export function setDeckShared(id, shared) {
  const decks = getCustomDecks();
  const idx = decks.findIndex((d) => d.id === id);
  if (idx < 0) return null;
  const deck = decks[idx];
  if (shared) deck._shared = true; else delete deck._shared;
  persist(decks);
  pushDeckToServer(deck);
  return deck;
}

/**
 * Toggles whether the current teacher has favorited ("starred") a deck. Updates
 * the local cache optimistically (so the star and count flip instantly) and
 * pushes the toggle to the server, which reconciles the authoritative count.
 *
 * The optimistic count nudge assumes the viewer's own star is reflected — it
 * bumps the count by ±1 around their toggle — and the server response then
 * corrects it to the true aggregate.
 * @param {string} id
 * @param {boolean} favorite
 * @returns {object|null} The updated cached deck, or null when the id is unknown.
 */
export function setDeckFavorite(id, favorite) {
  const decks = getCustomDecks();
  const idx = decks.findIndex((d) => d.id === id);
  if (idx < 0) return null;
  const deck = decks[idx];
  const was = deck._favorited === true;
  let count = Math.max(0, Math.round(Number(deck._favoriteCount) || 0));
  if (favorite && !was) count += 1;
  else if (!favorite && was) count = Math.max(0, count - 1);
  applyFavoriteState(deck, count, !!favorite);
  persist(decks);
  pushFavoriteToServer(id, !!favorite);
  return deck;
}

/**
 * Clears the owner's passive "new favorites" signal for a deck — called when the
 * owner opens the favorite roster. Updates the cache quietly (no re-render, so
 * the roster they just expanded stays open) and tells the server so the signal
 * doesn't reappear on the next sync.
 * @param {string} id
 * @returns {object|null} The updated cached deck, or null when the id is unknown.
 */
export function markFavoritesSeen(id) {
  const decks = getCustomDecks();
  const idx = decks.findIndex((d) => d.id === id);
  if (idx < 0) return null;
  const deck = decks[idx];
  if (!deck._favoriteNew) return deck; // nothing new to clear
  delete deck._favoriteNew;
  persistSilent(decks);
  pushFavoritesSeenToServer(id);
  return deck;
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
  deleteDeckOnServer(id);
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
