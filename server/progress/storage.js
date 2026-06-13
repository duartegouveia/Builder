/**
 * @file server/progress/storage.js — In-memory store for lesson progress.
 *
 * Kept isolated (like server/feedback/ and server/sync/) so a future
 * Drizzle/Postgres swap only needs to touch this folder. Holds one progress
 * record per username: the accumulated score, the set of completed actions and
 * the set of completed lessons. The client treats localStorage as a cache and
 * this store as the durable source of truth, so progress survives a localStorage
 * clear (the client re-pulls on next open).
 *
 * Merge policy is union-based: completed actions/lessons are never removed by a
 * push (only added), and the score takes the maximum. This keeps two devices /
 * tabs from clobbering each other and lets a cleared client recover everything.
 */

const SCHEMA_VERSION = 2;

let _byUser = {};

function blank() {
  return {
    version: SCHEMA_VERSION,
    score: 0,
    completedActions: {},
    completedLessons: {}
  };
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
 * Returns the stored progress for a user, creating a blank record on first use.
 * @param {string} username
 * @returns {object}
 */
export function getProgress(username) {
  const u = typeof username === 'string' ? username : '';
  if (!_byUser[u]) _byUser[u] = blank();
  return _byUser[u];
}

/**
 * Merges an incoming progress payload into the stored record (union of completed
 * sets, max score) and returns the merged result.
 * @param {string} username
 * @param {object} incoming
 * @returns {object}
 */
export function saveProgress(username, incoming) {
  const u = typeof username === 'string' ? username : '';
  const cur = getProgress(u);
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
  _byUser[u] = merged;
  return merged;
}

/**
 * Clears the stored progress for a single user, returning a fresh blank record.
 * The blank record is persisted so a subsequent GET reflects the reset (rather
 * than resurrecting the old data from a stale client push race).
 * @param {string} username
 * @returns {object}
 */
export function resetProgress(username) {
  const u = typeof username === 'string' ? username : '';
  const fresh = blank();
  _byUser[u] = fresh;
  return fresh;
}

/**
 * Test/debug helper: wipes all progress state.
 */
export function resetProgressStorage() {
  _byUser = {};
}

export { SCHEMA_VERSION };
