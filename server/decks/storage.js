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

import { eq, and } from "drizzle-orm";
import { db } from "../db.js";
import { decks } from "../../shared/schema.js";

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
 * Returns the deck decorated with the runtime `_owned` flag for a given viewer.
 * @param {{data: object, owner: string}} rec
 * @param {string} viewer
 * @returns {object}
 */
function decorate(rec, viewer) {
  return Object.assign({}, rec.data, {
    _custom: true,
    _owned: rec.owner === viewer,
    _owner: rec.owner,
  });
}

/**
 * Lists every deck visible to a user: the ones they own plus any shared decks.
 * @param {string} username
 * @returns {Promise<object[]>}
 */
export async function listDecks(username) {
  const viewer = normalizeUsername(username);
  const rows = await db.select().from(decks);
  const out = [];
  for (const rec of rows) {
    if (rec.owner === viewer || (rec.data && rec.data._shared === true)) {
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

  const now = Date.now();
  await db
    .insert(decks)
    .values({ id: deck.id, owner, data: stored, updatedAt: now })
    .onConflictDoUpdate({
      target: decks.id,
      set: { owner, data: stored, updatedAt: now },
    });

  return { ok: true, deck: decorate({ data: stored, owner }, owner) };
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
  return removed.length > 0;
}

/** Test/debug helper: wipes all deck state. Refused in production. */
export async function resetDecksStorage() {
  if (process.env.NODE_ENV === 'production') return;
  await db.delete(decks);
}

export { SCHEMA_VERSION };
