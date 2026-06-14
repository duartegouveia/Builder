/**
 * @file server/decks/storage.js — Durable (Postgres/Drizzle) store for
 * teacher-authored Material decks.
 *
 * Kept isolated (like server/feedback/, server/progress/ and server/sync/) so
 * the persistence backend only ever touches this folder. Each deck is one row
 * in the `decks` table (shared/schema.js): the normalised deck object (`data`),
 * its owner username and when it was last touched. Decks now survive a server
 * restart/redeploy, not just a cleared browser. The client still treats
 * localStorage as a cache and this store as the durable source of truth, so a
 * teacher's decks survive a localStorage clear or a device switch (the client
 * re-pulls on next open).
 *
 * Visibility policy: a deck is returned to a caller when the caller owns it OR
 * the deck is marked shared (`deck._shared === true`). Only the owner may update
 * or delete a deck. Returned decks carry a runtime `_owned` flag so the UI can
 * hide edit/delete controls on decks shared by other teachers.
 */

import { eq, and, inArray } from "drizzle-orm";
import { db } from "../db.js";
import { decks, deckFavorites } from "../../shared/schema.js";

const SCHEMA_VERSION = 1;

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
 * Returns the deck decorated with the runtime flags a given viewer needs:
 * `_owned` (whether they authored it), `_owner` (the author), plus the favorite
 * signals — `_favoriteCount` (how many teachers have starred it) and
 * `_favorited` (whether this viewer has starred it). When the viewer owns the
 * deck they also receive `_favoriteRoster`: the sorted list of teacher usernames
 * who starred it, so the owner can see *who* (not just how many) favorited their
 * material. The roster is owner-only — a colleague never learns who else starred
 * a shared deck. The favorite fields are runtime-only projections of the
 * `deck_favorites` table, never persisted into `data`.
 * @param {{data: object, owner: string}} rec
 * @param {string} viewer
 * @param {{count?: number, mine?: boolean, users?: string[]}} [fav]
 * @returns {object}
 */
function decorate(rec, viewer, fav) {
  const owned = rec.owner === viewer;
  const deck = Object.assign({}, rec.data, {
    _custom: true,
    _owned: owned,
    _owner: rec.owner,
    _favoriteCount: (fav && fav.count) || 0,
    _favorited: !!(fav && fav.mine),
  });
  // Privacy: only the deck's owner sees the roster of who favorited it.
  if (owned) deck._favoriteRoster = (fav && fav.users) ? fav.users.slice() : [];
  return deck;
}

/**
 * Aggregates the favorites for a set of deck ids into a lookup of
 * `{ count, mine, users }` per id, where `mine` is whether `viewer` favorited it
 * and `users` is the sorted list of every teacher who did.
 * @param {string[]} ids
 * @param {string} viewer
 * @returns {Promise<Map<string, {count:number, mine:boolean, users:string[]}>>}
 */
async function favoritesFor(ids, viewer) {
  const byId = new Map();
  if (!ids.length) return byId;
  const favRows = await db
    .select()
    .from(deckFavorites)
    .where(inArray(deckFavorites.deckId, ids));
  for (const f of favRows) {
    const entry = byId.get(f.deckId) || { count: 0, mine: false, users: [] };
    entry.count += 1;
    entry.users.push(f.username);
    if (f.username === viewer) entry.mine = true;
    byId.set(f.deckId, entry);
  }
  // Stable, alphabetical roster so the owner-facing list is deterministic.
  for (const entry of byId.values()) {
    entry.users.sort((a, b) => a.localeCompare(b));
  }
  return byId;
}

/**
 * Lists every deck visible to a user: the ones they own plus any shared decks.
 * @param {string} username
 * @returns {Promise<object[]>}
 */
export async function listDecks(username) {
  const viewer = normalizeUsername(username);
  const rows = await db.select().from(decks);
  const visible = rows.filter(
    (rec) => rec.owner === viewer || (rec.data && rec.data._shared === true),
  );
  const favs = await favoritesFor(visible.map((r) => r.id), viewer);
  return visible.map((rec) => decorate(rec, viewer, favs.get(rec.id)));
}

/**
 * Toggles whether `username` has favorited deck `id`. A teacher may only
 * favorite a deck that is visible to them (their own or one shared by a
 * colleague); favoriting is idempotent. Returns the new aggregate count and
 * whether the caller now favorites it.
 * @param {string} username
 * @param {string} id
 * @param {boolean} favorite
 * @returns {Promise<{ok:boolean, count:number, favorited:boolean, error?:string}>}
 */
export async function setDeckFavorite(username, id, favorite) {
  const user = normalizeUsername(username);
  if (!user) return { ok: false, count: 0, favorited: false, error: 'no_user' };
  if (typeof id !== 'string' || !id) {
    return { ok: false, count: 0, favorited: false, error: 'no_deck' };
  }

  const rows = await db.select().from(decks).where(eq(decks.id, id));
  const rec = rows[0];
  const visible = rec && (rec.owner === user || (rec.data && rec.data._shared === true));
  if (!visible) return { ok: false, count: 0, favorited: false, error: 'not_found' };

  if (favorite) {
    await db
      .insert(deckFavorites)
      .values({ deckId: id, username: user })
      .onConflictDoNothing();
  } else {
    await db
      .delete(deckFavorites)
      .where(and(eq(deckFavorites.deckId, id), eq(deckFavorites.username, user)));
  }

  const favs = await favoritesFor([id], user);
  const entry = favs.get(id) || { count: 0, mine: false };
  return { ok: true, count: entry.count, favorited: entry.mine };
}

/**
 * Inserts or updates a deck owned by `username`. A teacher may only modify decks
 * they own; an attempt to overwrite another owner's deck is rejected.
 * @param {string} username
 * @param {object} deck - A client-normalised deck object (must carry an id).
 * @returns {Promise<{ok: boolean, deck: object|null, error?: string}>}
 */
export async function saveDeck(username, deck) {
  const owner = normalizeUsername(username);
  if (!isValidDeck(deck)) return { ok: false, deck: null, error: 'invalid_deck' };

  const existingRows = await db.select().from(decks).where(eq(decks.id, deck.id));
  const existing = existingRows[0];
  if (existing && existing.owner !== owner) {
    return { ok: false, deck: null, error: 'not_owner' };
  }

  const stored = Object.assign({}, deck, { _custom: true });
  delete stored._owned; // runtime-only hint, never persisted
  delete stored._owner; // runtime-only attribution, derived from the record owner
  delete stored._favoriteCount; // runtime-only projection of deck_favorites
  delete stored._favorited; // runtime-only, per-viewer favorite state
  delete stored._favoriteRoster; // runtime-only, owner-only roster projection

  const now = Date.now();
  await db
    .insert(decks)
    .values({ id: deck.id, owner, data: stored, updatedAt: now })
    .onConflictDoUpdate({
      target: decks.id,
      set: { owner, data: stored, updatedAt: now },
    });

  const favs = await favoritesFor([deck.id], owner);
  return { ok: true, deck: decorate({ data: stored, owner }, owner, favs.get(deck.id)) };
}

/**
 * Deletes a deck by id, but only when `username` owns it.
 * @param {string} username
 * @param {string} id
 * @returns {Promise<boolean>} Whether a deck owned by the user was removed.
 */
export async function deleteDeck(username, id) {
  const owner = normalizeUsername(username);
  const removed = await db
    .delete(decks)
    .where(and(eq(decks.id, id), eq(decks.owner, owner)))
    .returning({ id: decks.id });
  if (removed.length > 0) {
    // The deck is gone — drop the orphaned favorites so a re-created id never
    // inherits a stale star count.
    await db.delete(deckFavorites).where(eq(deckFavorites.deckId, id));
  }
  return removed.length > 0;
}

/** Test/debug helper: wipes all deck state. Refused in production. */
export async function resetDecksStorage() {
  if (process.env.NODE_ENV === 'production') return;
  await db.delete(decks);
  await db.delete(deckFavorites);
}

export { SCHEMA_VERSION };
