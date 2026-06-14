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
import { decks, deckFavorites, deckFavoriteSeen, users } from "../../shared/schema.js";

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
 * deck they also receive `_favoriteRoster`: the sorted list of teachers who
 * starred it, so the owner can see *who* (not just how many) favorited their
 * material. Each roster entry is `{username, displayName}` — `displayName` is the
 * teacher's friendly name when they've set one, otherwise it falls back to the
 * raw username, so the UI can show friendly names while keeping the stable
 * username for identity. The roster is owner-only — a colleague never learns who
 * else starred a shared deck. The favorite fields are runtime-only projections of
 * the `deck_favorites` table, never persisted into `data`.
 *
 * When the viewer owns the deck they also receive `_favoriteNew`: how many
 * colleague favorites have arrived since they last opened the roster (a passive
 * "new" signal). It is computed against the owner's `deck_favorite_seen` marker
 * and clears once they look — see {@link markFavoritesSeen}.
 * @param {{data: object, owner: string}} rec
 * @param {string} viewer
 * @param {{count?: number, mine?: boolean, users?: Array<{username:string, displayName:string}>, newCount?: number}} [fav]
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
  // Privacy: only the deck's owner sees the roster of who favorited it, and the
  // owner-only "new since last seen" signal.
  if (owned) {
    deck._favoriteRoster = (fav && fav.users) ? fav.users.slice() : [];
    deck._favoriteNew = (fav && fav.newCount) || 0;
  } else {
    // Defensive: these are owner-only signals. Strip any value that may have
    // leaked into the persisted record so colleagues never receive them.
    delete deck._favoriteRoster;
    delete deck._favoriteNew;
  }
  return deck;
}

/**
 * Resolves a set of usernames to their chosen display names. Returns a Map of
 * `username -> displayName` containing only the users who have a non-empty
 * display name set; callers fall back to the raw username for everyone else.
 * @param {string[]} usernames
 * @returns {Promise<Map<string, string>>}
 */
async function displayNamesFor(usernames) {
  const names = new Map();
  const unique = Array.from(
    new Set(usernames.filter((u) => typeof u === 'string' && u)),
  );
  if (!unique.length) return names;
  const rows = await db
    .select({ username: users.username, displayName: users.displayName })
    .from(users)
    .where(inArray(users.username, unique));
  for (const r of rows) {
    const dn = typeof r.displayName === 'string' ? r.displayName.trim() : '';
    if (dn) names.set(r.username, dn);
  }
  return names;
}

/**
 * Aggregates the favorites for a set of deck ids into a lookup of
 * `{ count, mine, users, newCount }` per id, where `mine` is whether `viewer`
 * favorited it, `users` is the sorted roster of every teacher who did, and
 * `newCount` is how many *colleague* favorites (i.e. not the viewer's own) were
 * created after the viewer last opened that deck's roster. Each roster entry is
 * `{username, displayName}` so a friendly name can be shown while the username
 * stays available as a stable identifier; `displayName` falls back to the
 * username when the teacher hasn't set one. `seenByDeck` maps a deck id to the
 * viewer's `seenAt` epoch (0/absent = never looked, so every colleague favorite
 * is new). `newCount` is only meaningful for decks the viewer owns; callers
 * that don't care may omit `seenByDeck`.
 * @param {string[]} ids
 * @param {string} viewer
 * @param {Map<string, number>} [seenByDeck]
 * @returns {Promise<Map<string, {count:number, mine:boolean, users:Array<{username:string, displayName:string}>, newCount:number}>>}
 */
async function favoritesFor(ids, viewer, seenByDeck) {
  const byId = new Map();
  if (!ids.length) return byId;
  const favRows = await db
    .select()
    .from(deckFavorites)
    .where(inArray(deckFavorites.deckId, ids));
  if (!favRows.length) return byId;

  // One lookup resolves every favoriter's friendly name so the owner-facing
  // roster can read as names, not raw usernames.
  const names = await displayNamesFor(favRows.map((f) => f.username));

  for (const f of favRows) {
    const entry = byId.get(f.deckId) || { count: 0, mine: false, users: [], newCount: 0, _rows: [] };
    entry.count += 1;
    entry.users.push({
      username: f.username,
      displayName: names.get(f.username) || f.username,
    });
    entry._rows.push(f);
    if (f.username === viewer) entry.mine = true;
    byId.set(f.deckId, entry);
  }
  for (const [id, entry] of byId.entries()) {
    // Stable roster ordered by the shown name (then username) so the owner-facing
    // list is deterministic.
    entry.users.sort(
      (a, b) =>
        a.displayName.localeCompare(b.displayName) ||
        a.username.localeCompare(b.username),
    );
    const seenAt = (seenByDeck && seenByDeck.get(id)) || 0;
    entry.newCount = entry._rows.filter(
      (f) => f.username !== viewer && (Number(f.createdAt) || 0) > seenAt,
    ).length;
    delete entry._rows;
  }
  return byId;
}

/**
 * Reads the viewer's "seen" markers for a set of deck ids into a `{deckId →
 * seenAt}` map. A missing entry means the viewer has never opened that deck's
 * favorite roster, so every favorite counts as new.
 * @param {string[]} ids
 * @param {string} viewer
 * @returns {Promise<Map<string, number>>}
 */
async function seenFor(ids, viewer) {
  const byId = new Map();
  if (!ids.length || !viewer) return byId;
  const rows = await db
    .select()
    .from(deckFavoriteSeen)
    .where(and(inArray(deckFavoriteSeen.deckId, ids), eq(deckFavoriteSeen.username, viewer)));
  for (const r of rows) byId.set(r.deckId, Number(r.seenAt) || 0);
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
  const ids = visible.map((r) => r.id);
  const seen = await seenFor(ids, viewer);
  const favs = await favoritesFor(ids, viewer, seen);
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
      .values({ deckId: id, username: user, createdAt: Date.now() })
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
  delete stored._favoriteNew; // runtime-only, owner-only "new since last seen" signal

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
    // The deck is gone — drop the orphaned favorites and the owner's "seen"
    // marker so a re-created id never inherits a stale count or signal.
    await db.delete(deckFavorites).where(eq(deckFavorites.deckId, id));
    await db.delete(deckFavoriteSeen).where(eq(deckFavoriteSeen.deckId, id));
  }
  return removed.length > 0;
}

/**
 * Records that the owner of deck `id` has just looked at its favorite roster,
 * clearing the "new" signal for any favorites that arrived before now. Only the
 * deck's owner may mark it seen. Idempotent — it upserts the marker to the
 * current time.
 * @param {string} username
 * @param {string} id
 * @returns {Promise<{ok:boolean, error?:string}>}
 */
export async function markFavoritesSeen(username, id) {
  const user = normalizeUsername(username);
  if (!user) return { ok: false, error: 'no_user' };
  if (typeof id !== 'string' || !id) return { ok: false, error: 'no_deck' };

  const rows = await db.select().from(decks).where(eq(decks.id, id));
  const rec = rows[0];
  if (!rec || rec.owner !== user) return { ok: false, error: 'not_owner' };

  const now = Date.now();
  await db
    .insert(deckFavoriteSeen)
    .values({ deckId: id, username: user, seenAt: now })
    .onConflictDoUpdate({
      target: [deckFavoriteSeen.deckId, deckFavoriteSeen.username],
      set: { seenAt: now },
    });
  return { ok: true };
}

/** Test/debug helper: wipes all deck state. Refused in production. */
export async function resetDecksStorage() {
  if (process.env.NODE_ENV === 'production') return;
  await db.delete(decks);
  await db.delete(deckFavorites);
  await db.delete(deckFavoriteSeen);
}

export { SCHEMA_VERSION };
