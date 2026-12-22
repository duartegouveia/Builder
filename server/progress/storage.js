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
 * push (only added), and the score covers unique credits. This keeps two devices /
 * tabs from clobbering each other and lets a cleared client recover everything.
 */

import { eq } from "drizzle-orm";
import { db } from "../db.js";
import { progress } from "../../shared/schema.js";

import { SCHEMA_VERSION, migrateProgress, mergeProgress } from '../../client/src/core/lesson-progress.js';

function blank() {
  return migrateProgress();
}

function normalizeUsername(username) {
  return typeof username === 'string' ? username : '';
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
  if (rows[0] && rows[0].data) return migrateProgress(rows[0].data);
  return blank();
}

/**
 * Merges an incoming progress payload into the stored record (union of completed
 * sets, unique lesson credits and highest unlocked level) and returns the merged result.
 * @param {string} username
 * @param {object} incoming
 * @returns {Promise<object>}
 */
export async function saveProgress(username, incoming) {
  const u = normalizeUsername(username);
  // Lock even a first-time save: concurrent devices must merge against the
  // latest committed union, not overwrite it with two stale read snapshots.
  return db.transaction(async tx => {
    await tx.insert(progress).values({ username: u, data: blank(), updatedAt: Date.now() })
      .onConflictDoNothing();
    const [row] = await tx.select().from(progress).where(eq(progress.username, u)).for('update');
    const merged = mergeProgress(row.data, incoming);
    await tx.update(progress).set({ data: merged, updatedAt: Date.now() }).where(eq(progress.username, u));
    return merged;
  });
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
