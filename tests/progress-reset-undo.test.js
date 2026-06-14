/**
 * HTTP-level tests for the progress reset-and-undo flow
 * (server/progress/router.js + server/progress/storage.js).
 *
 * The "start over" / undo feature relies on a precise server contract that is
 * otherwise only verified by hand:
 *
 *  - POST /api/progress/_reset with a username blanks that user's record;
 *  - re-POSTing a previously captured snapshot to POST /api/progress restores
 *    score + completedActions + completedLessons in full (the undo);
 *  - the save path is a union-merge with a max-score policy, so a snapshot can
 *    rebuild a wiped record without lowering anything or dropping entries.
 *
 * A real Express app (mirroring server/index.ts's json middleware) is mounted on
 * an ephemeral port and driven with the global fetch, so the actual route
 * handlers, body parsing and in-memory store all run end to end. The store is a
 * module-level singleton, so each test wipes it first via the no-username reset.
 */

import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createServer } from 'node:http';

import { createProgressRouter } from '../server/progress/router.js';
import { pool } from '../server/db.js';

// The progress store talks to Postgres through the shared neon connection pool,
// whose idle socket + keepalive timer would otherwise keep this child process
// alive after the suite finishes, hanging `node --test`. Close it on teardown.
after(async () => {
  await pool.end();
});

/** Starts a throwaway server with the progress router mounted at /api/progress. */
function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use('/api/progress', createProgressRouter());
  const server = createServer(app);
  return new Promise((resolve) => {
    server.listen(0, () => {
      const { port } = server.address();
      resolve({ server, base: `http://127.0.0.1:${port}` });
    });
  });
}

function stopServer(server) {
  return new Promise((resolve) => server.close(resolve));
}

function getProgress(base, username) {
  const q = encodeURIComponent(username);
  return fetch(`${base}/api/progress?username=${q}`).then((r) => r.json());
}

function postProgress(base, body) {
  return fetch(`${base}/api/progress`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).then((r) => r.json());
}

function resetProgress(base, body) {
  return fetch(`${base}/api/progress/_reset`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).then((r) => r.json());
}

/** A representative learner snapshot: some score, actions and lessons. */
function makeSnapshot(username) {
  return {
    username,
    version: 2,
    score: 130,
    completedActions: { A1: 'stamp-A1', A2: 'stamp-A2' },
    completedLessons: {
      L1: { date: '2026-06-13', points: 50 },
      L2: { date: '2026-06-13', points: 80 },
    },
  };
}

/* ---------------------------------------------------------------------------
 * Reset-then-restore: the core undo contract over HTTP.
 * ------------------------------------------------------------------------- */

test('POST /_reset blanks a user, then POST with the snapshot fully restores it', async () => {
  const { server, base } = await startServer();
  try {
    const user = 'undo-tester';
    const snapshot = makeSnapshot(user);

    // Seed the user's progress.
    const saved = await postProgress(base, snapshot);
    assert.equal(saved.ok, true);
    assert.equal(saved.progress.score, 130);
    assert.deepEqual(saved.progress.completedActions, snapshot.completedActions);
    assert.deepEqual(saved.progress.completedLessons, snapshot.completedLessons);

    // Reset (the "start over" action) blanks the record.
    const reset = await resetProgress(base, { username: user });
    assert.equal(reset.ok, true);
    assert.equal(reset.progress.score, 0);
    assert.deepEqual(reset.progress.completedActions, {});
    assert.deepEqual(reset.progress.completedLessons, {});

    // A GET confirms the blank state is persisted (not resurrected).
    const afterReset = await getProgress(base, user);
    assert.equal(afterReset.score, 0);
    assert.deepEqual(afterReset.completedActions, {});
    assert.deepEqual(afterReset.completedLessons, {});

    // Undo: re-push the captured snapshot via the normal save path.
    const restored = await postProgress(base, snapshot);
    assert.equal(restored.ok, true);
    assert.equal(restored.progress.score, 130, 'score restored');
    assert.deepEqual(restored.progress.completedActions, snapshot.completedActions,
      'completedActions restored');
    assert.deepEqual(restored.progress.completedLessons, snapshot.completedLessons,
      'completedLessons restored');

    // And a fresh GET reflects the fully restored record.
    const afterUndo = await getProgress(base, user);
    assert.equal(afterUndo.score, 130);
    assert.deepEqual(afterUndo.completedActions, snapshot.completedActions);
    assert.deepEqual(afterUndo.completedLessons, snapshot.completedLessons);
  } finally {
    await stopServer(server);
  }
});

test('per-user _reset only blanks the named user, leaving others intact', async () => {
  const { server, base } = await startServer();
  try {
    await resetProgress(base, {}); // full wipe for isolation

    const alice = makeSnapshot('alice');
    const bob = makeSnapshot('bob');
    bob.score = 42;
    await postProgress(base, alice);
    await postProgress(base, bob);

    await resetProgress(base, { username: 'alice' });

    const aliceAfter = await getProgress(base, 'alice');
    assert.equal(aliceAfter.score, 0, "alice's record is blanked");
    assert.deepEqual(aliceAfter.completedLessons, {});

    const bobAfter = await getProgress(base, 'bob');
    assert.equal(bobAfter.score, 42, "bob's record is untouched");
    assert.deepEqual(bobAfter.completedLessons, bob.completedLessons);
  } finally {
    await stopServer(server);
  }
});

/* ---------------------------------------------------------------------------
 * Union-merge + max-score: a snapshot rebuilds a wiped record.
 * ------------------------------------------------------------------------- */

test('union-merge rebuilds a wiped record from a snapshot without losing entries', async () => {
  const { server, base } = await startServer();
  try {
    const user = 'merge-tester';
    const snapshot = makeSnapshot(user);

    await postProgress(base, snapshot);
    await resetProgress(base, { username: user });

    // Pushing the snapshot back onto a blank record reproduces it exactly: the
    // union of the (empty) current set with the snapshot is the snapshot, and
    // max(0, score) is the snapshot's score.
    const merged = await postProgress(base, snapshot);
    assert.equal(merged.progress.score, snapshot.score);
    assert.deepEqual(
      Object.keys(merged.progress.completedActions).sort(),
      Object.keys(snapshot.completedActions).sort());
    assert.deepEqual(
      Object.keys(merged.progress.completedLessons).sort(),
      Object.keys(snapshot.completedLessons).sort());
  } finally {
    await stopServer(server);
  }
});

test('max-score policy never lowers a higher stored score on restore', async () => {
  const { server, base } = await startServer();
  try {
    const user = 'maxscore-tester';

    // Current record already has a high score from a later session.
    await postProgress(base, {
      username: user,
      score: 200,
      completedActions: { A9: 'stamp-A9' },
      completedLessons: { L9: { date: '2026-06-13', points: 200 } },
    });

    // Restoring an older, lower-score snapshot must not drop the score, and the
    // union keeps both the snapshot's and the current entries.
    const snapshot = makeSnapshot(user); // score 130
    const merged = await postProgress(base, snapshot);

    assert.equal(merged.progress.score, 200, 'max-score keeps the higher value');
    assert.deepEqual(
      Object.keys(merged.progress.completedActions).sort(),
      ['A1', 'A2', 'A9'], 'actions are unioned, not replaced');
    assert.deepEqual(
      Object.keys(merged.progress.completedLessons).sort(),
      ['L1', 'L2', 'L9'], 'lessons are unioned, not replaced');
  } finally {
    await stopServer(server);
  }
});

test('union-merge preserves the original timestamp on an already-completed entry', async () => {
  const { server, base } = await startServer();
  try {
    const user = 'stamp-tester';

    await postProgress(base, {
      username: user,
      score: 50,
      completedActions: { A1: 'original-stamp' },
      completedLessons: { L1: { date: 'original', points: 50 } },
    });

    // A later push that carries a different value for the same key must not
    // overwrite the existing entry (union only adds new keys).
    const merged = await postProgress(base, {
      username: user,
      score: 50,
      completedActions: { A1: 'newer-stamp', A2: 'stamp-A2' },
      completedLessons: { L1: { date: 'newer', points: 999 }, L2: { date: 'd', points: 30 } },
    });

    assert.equal(merged.progress.completedActions.A1, 'original-stamp',
      'existing action timestamp is preserved');
    assert.equal(merged.progress.completedActions.A2, 'stamp-A2',
      'new action is added');
    assert.equal(merged.progress.completedLessons.L1.date, 'original',
      'existing lesson record is preserved');
    assert.equal(merged.progress.completedLessons.L2.points, 30,
      'new lesson is added');
  } finally {
    await stopServer(server);
  }
});
