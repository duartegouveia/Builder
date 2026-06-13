/**
 * @file server/decks/storage.js — In-memory store for teacher-authored Material decks.
 *
 * Kept isolated (like server/feedback/, server/progress/ and server/sync/) so a
 * future Drizzle/Postgres swap only needs to touch this folder. Holds one record
 * per deck id: the normalised deck object, its owner username and when it was last
 * touched. The client treats localStorage as a cache and this store as the durable
 * source of truth, so a teacher's decks survive a localStorage clear or a device
 * switch (the client re-pulls on next open).
 *
 * Visibility policy: a deck is returned to a caller when the caller owns it OR the
 * deck is marked shared (`deck._shared === true`). Only the owner may update or
 * delete a deck. Returned decks carry a runtime `_owned` flag so the UI can hide
 * edit/delete controls on decks shared by other teachers.
 */

const SCHEMA_VERSION = 1;

/** @type {Map<string, {deck: object, owner: string, updatedAt: number}>} */
let _decks = new Map();

function normalizeUsername(username) {
  return typeof username === 'string' ? username : '';
}

/**
 * Shallow-validates an incoming deck payload. The client already normalises decks
 * before pushing; here we only guard the structural invariants the store relies on
 * (a stable id, a title and at least one slide) so a malformed POST can't poison
 * the store.
 * @param {*} deck
 * @returns {boolean}
 */
function isValidDeck(deck) {
  if (!deck || typeof deck !== 'object' || Array.isArray(deck)) return false;
  if (typeof deck.id !== 'string' || !deck.id) return false;
  if (!deck.title || typeof deck.title !== 'object') return false;
  if (!Array.isArray(deck.slides) || deck.slides.length === 0) return false;
  return true;
}

/**
 * Returns the deck decorated with the runtime `_owned` flag for a given viewer.
 * @param {{deck: object, owner: string}} rec
 * @param {string} viewer
 * @returns {object}
 */
function decorate(rec, viewer) {
  return Object.assign({}, rec.deck, {
    _custom: true,
    _owned: rec.owner === viewer,
  });
}

/**
 * Lists every deck visible to a user: the ones they own plus any shared decks.
 * @param {string} username
 * @returns {object[]}
 */
export function listDecks(username) {
  const viewer = normalizeUsername(username);
  const out = [];
  for (const rec of _decks.values()) {
    if (rec.owner === viewer || rec.deck._shared === true) {
      out.push(decorate(rec, viewer));
    }
  }
  return out;
}

/**
 * Inserts or updates a deck owned by `username`. A teacher may only modify decks
 * they own; an attempt to overwrite another owner's deck is rejected.
 * @param {string} username
 * @param {object} deck - A client-normalised deck object (must carry an id).
 * @returns {{ok: boolean, deck: object|null, error?: string}}
 */
export function saveDeck(username, deck) {
  const owner = normalizeUsername(username);
  if (!isValidDeck(deck)) return { ok: false, deck: null, error: 'invalid_deck' };

  const existing = _decks.get(deck.id);
  if (existing && existing.owner !== owner) {
    return { ok: false, deck: null, error: 'not_owner' };
  }

  const stored = Object.assign({}, deck, { _custom: true });
  delete stored._owned; // runtime-only hint, never persisted
  _decks.set(deck.id, { deck: stored, owner, updatedAt: Date.now() });
  return { ok: true, deck: decorate(_decks.get(deck.id), owner) };
}

/**
 * Deletes a deck by id, but only when `username` owns it.
 * @param {string} username
 * @param {string} id
 * @returns {boolean} Whether a deck owned by the user was removed.
 */
export function deleteDeck(username, id) {
  const owner = normalizeUsername(username);
  const existing = _decks.get(id);
  if (!existing || existing.owner !== owner) return false;
  _decks.delete(id);
  return true;
}

/** Test/debug helper: wipes all deck state. */
export function resetDecksStorage() {
  _decks = new Map();
}

export { SCHEMA_VERSION };
