/**
 * @file server/progress/storage.js — Durable (Postgres/Drizzle) store for
 * lesson progress.
 *
 * Kept isolated (like server/decks/, server/feedback/ and server/sync/) so the
 * persistence backend only ever touches this folder. Each user is one row in
 * the `progress` table (shared/schema.js): the normalised progress object
 * (`data` = version/score/completedActions/completedLessons) and when it was
 * last touched. Lesson progress — real user data — now survives a server
 * restart/redeploy, not just a cleared browser. The client still treats
 * localStorage as a cache and this store as the durable source of truth, so
 * progress survives a localStorage clear (the client re-pulls on next open).
 *
 * Merge policy is union-based: completed actions/lessons are never removed by a
 * push (only added), and the score takes the maximum. This keeps two devices /
 * tabs from clobbering each other and lets a cleared client recover everything.
 */

import { eq } from "drizzle-orm";
import { db } from "../db.js";
import { progress } from "../../shared/schema.js";

const SCHEMA_VERSION = 2;

function blank() {
  return {
    version: SCHEMA_VERSION,
    score: 0,
    completedActions: {},
    completedLessons: {}
  };
}

function normalizeUsername(username) {
  return typeof username === 'string' ? username : '';
}

/**
 * Upgrades an incoming progress payload to the current schema shape.
 * Migration is keyed by schema version only — never by specific record ids.
 * @param {object} data
 * @returns {{version:number, score:number, completedActions:object, completedLessons:object}}
 */
function migrate(data) {
  const src = (data && typeof data === 'object') ? data : {};
  const out = blank();
  out.score = typeof src.score === 'number' && isFinite(src.score) ? src.score : 0;
  if (src.completedActions && typeof src.completedActions === 'object') {
    out.completedActions = Object.assign({}, src.completedActions);
  }
  if (src.completedLessons && typeof src.completedLessons === 'object') {
    out.completedLessons = Object.assign({}, src.completedLessons);
  }
  // version < 2 had no server-backed store; structure above already normalizes
  // every prior shape, so no per-version branching is required yet.
  out.version = SCHEMA_VERSION;
  return out;
}

/**
 * Returns the stored progress for a user, or a fresh blank record when the user
 * has none yet. Reads never write — a blank record is only persisted by an
 * explicit save or reset, so a GET can't resurrect data after a reset race.
 * @param {string} username
 * @returns {Promise<object>}
 */
export async function getProgress(username) {
  const u = normalizeUsername(username);
  const rows = await db.select().from(progress).where(eq(progress.username, u));
  if (rows[0] && rows[0].data) return migrate(rows[0].data);
  return blank();
}

/**
 * Merges an incoming progress payload into the stored record (union of completed
 * sets, max score) and returns the merged result.
 * @param {string} username
 * @param {object} incoming
 * @returns {Promise<object>}
 */
export async function saveProgress(username, incoming) {
  const u = normalizeUsername(username);
  const cur = await getProgress(u);
  const next = migrate(incoming);

  const mergedActions = Object.assign({}, cur.completedActions);
  Object.keys(next.completedActions).forEach(k => {
    if (!mergedActions[k]) mergedActions[k] = next.completedActions[k];
  });

  const mergedLessons = Object.assign({}, cur.completedLessons);
  Object.keys(next.completedLessons).forEach(k => {
    if (!mergedLessons[k]) mergedLessons[k] = next.completedLessons[k];
  });

  const merged = {
    version: SCHEMA_VERSION,
    score: Math.max(cur.score || 0, next.score || 0),
    completedActions: mergedActions,
    completedLessons: mergedLessons
  };

  const now = Date.now();
  await db
    .insert(progress)
    .values({ username: u, data: merged, updatedAt: now })
    .onConflictDoUpdate({
      target: progress.username,
      set: { data: merged, updatedAt: now },
    });

  return merged;
}

/**
 * Clears the stored progress for a single user, returning a fresh blank record.
 * The blank record is persisted so a subsequent GET reflects the reset (rather
 * than resurrecting the old data from a stale client push race).
 * @param {string} username
 * @returns {Promise<object>}
 */
export async function resetProgress(username) {
  const u = normalizeUsername(username);
  const fresh = blank();
  const now = Date.now();
  await db
    .insert(progress)
    .values({ username: u, data: fresh, updatedAt: now })
    .onConflictDoUpdate({
      target: progress.username,
      set: { data: fresh, updatedAt: now },
    });
  return fresh;
}

/**
 * Test/debug helper: wipes all progress state. Refused in production.
 */
export async function resetProgressStorage() {
  if (process.env.NODE_ENV === 'production') return;
  await db.delete(progress);
}

export { SCHEMA_VERSION };
