/**
 * HTTP-level tests for the teacher-authored deck router (server/decks/router.js)
 * and its in-memory store (server/decks/storage.js).
 *
 * These guard the durability + sharing contract behind the Material hub:
 *  - a posted deck is persisted and returned on a later GET (survives a cleared
 *    client because the server is the source of truth);
 *  - decks are scoped per owner (username) — one teacher's private decks are not
 *    visible to another;
 *  - a deck marked `_shared` IS visible to other teachers, with `_owned:false`;
 *  - only the owner may update or delete a deck;
 *  - malformed deck payloads are rejected without poisoning the store.
 *
 * A real Express app (mirroring server/index.ts's json middleware) is mounted on
 * an ephemeral port and driven with the global fetch, so the actual route
 * handlers and body parsing run.
 */

import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createServer } from 'node:http';

import { createDecksRouter } from '../server/decks/router.js';
import { db, pool } from '../server/db.js';
import { users } from '../shared/schema.js';
import { inArray } from 'drizzle-orm';

// The deck store talks to Postgres through the shared neon connection pool,
// whose idle socket + keepalive timer would otherwise keep this child process
// alive after the suite finishes, hanging `node --test`. Close it on teardown.
after(async () => {
  await pool.end();
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use('/api/decks', createDecksRouter());
  const server = createServer(app);
  const ready = await new Promise((resolve) => {
    server.listen(0, () => {
      const { port } = server.address();
      resolve({ server, base: `http://127.0.0.1:${port}` });
    });
  });
  // The in-memory store is a module singleton shared across cases — wipe it so
  // each test starts from a clean slate.
  await fetch(ready.base + '/api/decks/_reset', { method: 'POST' });
  return ready;
}

function stopServer(server) {
  return new Promise((resolve) => server.close(resolve));
}

function makeDeck(id, extra) {
  return Object.assign({
    id,
    _custom: true,
    title: { pt: 'Deck ' + id, en: 'Deck ' + id },
    slides: [{ id: 'slide-1', title: { pt: 'Intro', en: 'Intro' } }],
  }, extra || {});
}

async function post(base, username, deck) {
  const res = await fetch(base + '/api/decks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, deck }),
  });
  return { status: res.status, body: await res.json() };
}

async function list(base, username) {
  const res = await fetch(base + '/api/decks?username=' + encodeURIComponent(username));
  const body = await res.json();
  return body.decks;
}

async function del(base, username, id) {
  const res = await fetch(base + '/api/decks/' + encodeURIComponent(id) + '?username=' + encodeURIComponent(username), {
    method: 'DELETE',
  });
  return res.json();
}

async function favorite(base, username, id, fav) {
  const res = await fetch(base + '/api/decks/' + encodeURIComponent(id) + '/favorite', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, favorite: fav }),
  });
  return { status: res.status, body: await res.json() };
}

async function markSeen(base, username, id) {
  const res = await fetch(base + '/api/decks/' + encodeURIComponent(id) + '/favorites/seen', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username }),
  });
  return { status: res.status, body: await res.json() };
}

test('decks router: posted deck is persisted and returned on a later GET', async () => {
  const { server, base } = await startServer();
  try {
    const { status, body } = await post(base, 'ana', makeDeck('d1'));
    assert.equal(status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.deck.id, 'd1');
    assert.equal(body.deck._owned, true);

    const decks = await list(base, 'ana');
    assert.equal(decks.length, 1);
    assert.equal(decks[0].id, 'd1');
    assert.equal(decks[0].title.pt, 'Deck d1');
  } finally {
    await stopServer(server);
  }
});

test('decks router: decks are scoped per owner (private by default)', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('priv'));
    const anaDecks = await list(base, 'ana');
    const beoDecks = await list(base, 'beo');
    assert.equal(anaDecks.length, 1);
    assert.equal(beoDecks.length, 0);
  } finally {
    await stopServer(server);
  }
});

test('decks router: a shared deck is visible to other teachers as not-owned', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    const beoDecks = await list(base, 'beo');
    assert.equal(beoDecks.length, 1);
    assert.equal(beoDecks[0].id, 'shared1');
    assert.equal(beoDecks[0]._shared, true);
    assert.equal(beoDecks[0]._owned, false);

    // The owner still sees it as owned.
    const anaDecks = await list(base, 'ana');
    assert.equal(anaDecks[0]._owned, true);
  } finally {
    await stopServer(server);
  }
});

test('decks router: only the owner may update a deck', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    // Another teacher tries to overwrite it.
    const attempt = await post(base, 'beo', makeDeck('shared1', { _shared: true, title: { pt: 'Hacked', en: 'Hacked' } }));
    assert.equal(attempt.status, 400);
    assert.equal(attempt.body.ok, false);
    assert.equal(attempt.body.error, 'not_owner');

    const anaDecks = await list(base, 'ana');
    assert.equal(anaDecks[0].title.pt, 'Deck shared1');
  } finally {
    await stopServer(server);
  }
});

test('decks router: only the owner may delete a deck', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    const otherDelete = await del(base, 'beo', 'shared1');
    assert.equal(otherDelete.removed, false);
    assert.equal((await list(base, 'ana')).length, 1);

    const ownerDelete = await del(base, 'ana', 'shared1');
    assert.equal(ownerDelete.removed, true);
    assert.equal((await list(base, 'ana')).length, 0);
  } finally {
    await stopServer(server);
  }
});

test('decks router: an update by the owner replaces, does not duplicate', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('d1', { title: { pt: 'V1', en: 'V1' } }));
    await post(base, 'ana', makeDeck('d1', { title: { pt: 'V2', en: 'V2' } }));
    const decks = await list(base, 'ana');
    assert.equal(decks.length, 1);
    assert.equal(decks[0].title.pt, 'V2');
  } finally {
    await stopServer(server);
  }
});

test('decks router: malformed deck payloads are rejected', async () => {
  const { server, base } = await startServer();
  try {
    const noId = await post(base, 'ana', { title: { pt: 'x', en: 'x' }, slides: [{ title: {} }] });
    assert.equal(noId.status, 400);
    const noSlides = await post(base, 'ana', { id: 'd1', title: { pt: 'x', en: 'x' }, slides: [] });
    assert.equal(noSlides.status, 400);
    assert.equal((await list(base, 'ana')).length, 0);
  } finally {
    await stopServer(server);
  }
});

test('favorites: a colleague can favorite a shared deck and the owner sees the count', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));

    // Beo favorites Ana's shared deck.
    const fav = await favorite(base, 'beo', 'shared1', true);
    assert.equal(fav.status, 200);
    assert.equal(fav.body.ok, true);
    assert.equal(fav.body.count, 1);
    assert.equal(fav.body.favorited, true);

    // The owner sees the aggregate count but is not herself a favoriter.
    const anaDecks = await list(base, 'ana');
    assert.equal(anaDecks[0]._favoriteCount, 1);
    assert.equal(anaDecks[0]._favorited, false);

    // Beo sees his own star reflected.
    const beoDecks = await list(base, 'beo');
    assert.equal(beoDecks[0]._favoriteCount, 1);
    assert.equal(beoDecks[0]._favorited, true);
  } finally {
    await stopServer(server);
  }
});

test('favorites: favoriting is idempotent and counts distinct teachers', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));

    await favorite(base, 'beo', 'shared1', true);
    const again = await favorite(base, 'beo', 'shared1', true); // same teacher again
    assert.equal(again.body.count, 1, 'a repeat star does not double-count');

    const cyd = await favorite(base, 'cyd', 'shared1', true); // a second teacher
    assert.equal(cyd.body.count, 2);
  } finally {
    await stopServer(server);
  }
});

test('favorites: un-favoriting removes the star and decrements the count', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    await favorite(base, 'beo', 'shared1', true);
    await favorite(base, 'cyd', 'shared1', true);

    const off = await favorite(base, 'beo', 'shared1', false);
    assert.equal(off.body.count, 1);
    assert.equal(off.body.favorited, false);

    const anaDecks = await list(base, 'ana');
    assert.equal(anaDecks[0]._favoriteCount, 1);
  } finally {
    await stopServer(server);
  }
});

test('favorites: a deck not visible to the user cannot be favorited', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('priv')); // private, not shared
    const fav = await favorite(base, 'beo', 'priv', true);
    assert.equal(fav.status, 400);
    assert.equal(fav.body.ok, false);
    assert.equal(fav.body.error, 'not_found');
  } finally {
    await stopServer(server);
  }
});

test('favorites: deleting a deck clears its favorites (no stale count on re-create)', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    await favorite(base, 'beo', 'shared1', true);
    await del(base, 'ana', 'shared1');

    // Re-create the same id; the old favorite must not survive.
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    const anaDecks = await list(base, 'ana');
    assert.equal(anaDecks[0]._favoriteCount, 0);
  } finally {
    await stopServer(server);
  }
});

test('favorites: the owner sees the roster of who favorited, colleagues do not', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    await favorite(base, 'cyd', 'shared1', true);
    await favorite(base, 'beo', 'shared1', true);

    // The owner gets the alphabetically-sorted roster of who starred it. With no
    // display names set, each entry's displayName falls back to the username.
    const anaDecks = await list(base, 'ana');
    assert.deepEqual(anaDecks[0]._favoriteRoster, [
      { username: 'beo', displayName: 'beo' },
      { username: 'cyd', displayName: 'cyd' },
    ]);

    // A colleague who can see the shared deck never receives the roster.
    const beoDecks = await list(base, 'beo');
    assert.equal(beoDecks[0]._favoriteRoster, undefined, 'colleagues never see who else starred');
  } finally {
    await stopServer(server);
  }
});

test('favorites: an owner with no stars yet sees an empty roster', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    const anaDecks = await list(base, 'ana');
    assert.deepEqual(anaDecks[0]._favoriteRoster, [], 'owner roster present but empty');
  } finally {
    await stopServer(server);
  }
});

test('favorites: the roster shows display names, falling back to username', async () => {
  const { server, base } = await startServer();
  // Seed display names for some — but not all — of the favoriters.
  await db
    .insert(users)
    .values([
      { username: 'beo', password: 'x', displayName: 'Beatriz Office' },
      { username: 'cyd', password: 'x', displayName: '  ' }, // blank → falls back
    ])
    .onConflictDoNothing();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    await favorite(base, 'cyd', 'shared1', true);
    await favorite(base, 'beo', 'shared1', true);

    const anaDecks = await list(base, 'ana');
    // Sorted by the shown name: "Beatriz Office" before "cyd".
    assert.deepEqual(anaDecks[0]._favoriteRoster, [
      { username: 'beo', displayName: 'Beatriz Office' },
      { username: 'cyd', displayName: 'cyd' },
    ]);
  } finally {
    await db.delete(users).where(inArray(users.username, ['beo', 'cyd']));
    await stopServer(server);
  }
});

test('favorites: an owner re-saving the deck preserves existing stars', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    await favorite(base, 'beo', 'shared1', true);

    // Owner edits/re-saves the deck.
    await post(base, 'ana', makeDeck('shared1', { _shared: true, title: { pt: 'V2', en: 'V2' } }));
    const anaDecks = await list(base, 'ana');
    assert.equal(anaDecks[0].title.pt, 'V2');
    assert.equal(anaDecks[0]._favoriteCount, 1, 'stars survive a re-save');
  } finally {
    await stopServer(server);
  }
});

test('favorites: the owner sees a "new" signal for colleague favorites until they look', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    await favorite(base, 'beo', 'shared1', true);
    await favorite(base, 'cyd', 'shared1', true);

    // Both colleague stars are new to the owner who has never opened the roster.
    let anaDecks = await list(base, 'ana');
    assert.equal(anaDecks[0]._favoriteNew, 2, 'all colleague favorites are new at first');

    // The owner looks at the roster — the signal clears.
    const seen = await markSeen(base, 'ana', 'shared1');
    assert.equal(seen.status, 200);
    assert.equal(seen.body.ok, true);
    anaDecks = await list(base, 'ana');
    assert.equal(anaDecks[0]._favoriteNew, 0, 'signal clears once seen');
    assert.equal(anaDecks[0]._favoriteCount, 2, 'the count itself is unchanged');
  } finally {
    await stopServer(server);
  }
});

test('favorites: a star arriving after the owner looked is flagged new again', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    await favorite(base, 'beo', 'shared1', true);
    await markSeen(base, 'ana', 'shared1');

    // Time passes; markSeen stamps "now", so a later star must read as new. Guard
    // against same-millisecond flakiness by spacing the next favorite a tick out.
    await new Promise((r) => setTimeout(r, 5));
    await favorite(base, 'cyd', 'shared1', true);

    const anaDecks = await list(base, 'ana');
    assert.equal(anaDecks[0]._favoriteNew, 1, 'only the star after the last look is new');
  } finally {
    await stopServer(server);
  }
});

test('favorites: the owner\'s own star never counts as a new signal', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    await favorite(base, 'ana', 'shared1', true); // owner stars her own deck
    const anaDecks = await list(base, 'ana');
    assert.equal(anaDecks[0]._favoriteNew, 0, 'your own star is not a notification');
  } finally {
    await stopServer(server);
  }
});

test('favorites: colleagues never receive the new signal, only the owner', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    await favorite(base, 'cyd', 'shared1', true);
    const beoDecks = await list(base, 'beo');
    assert.equal(beoDecks[0]._favoriteNew, undefined, 'colleagues get no new-favorites signal');
  } finally {
    await stopServer(server);
  }
});

test('favorites: only the owner may mark the roster seen', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    await favorite(base, 'beo', 'shared1', true);

    const attempt = await markSeen(base, 'beo', 'shared1');
    assert.equal(attempt.status, 400);
    assert.equal(attempt.body.ok, false);
    assert.equal(attempt.body.error, 'not_owner');

    // The owner's signal is untouched by the rejected attempt.
    const anaDecks = await list(base, 'ana');
    assert.equal(anaDecks[0]._favoriteNew, 1);
  } finally {
    await stopServer(server);
  }
});

test('favorites: re-saving a deck with the owner-only signal present never leaks it to colleagues', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    await favorite(base, 'beo', 'shared1', true);

    // Simulate an owner whose client cache carries the runtime-only owner signals,
    // then re-saves the deck (e.g. an edit). These must be stripped on persist.
    await post(base, 'ana', makeDeck('shared1', {
      _shared: true,
      _favoriteNew: 5,
      _favoriteRoster: ['beo'],
    }));

    const cydDecks = await list(base, 'cyd');
    assert.equal(cydDecks[0]._favoriteNew, undefined, 'colleague never receives the new-favorites signal');
    assert.equal(cydDecks[0]._favoriteRoster, undefined, 'colleague never receives the favorite roster');
  } finally {
    await stopServer(server);
  }
});

test('favorites: deleting a deck clears the seen marker (no stale signal on re-create)', async () => {
  const { server, base } = await startServer();
  try {
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    await favorite(base, 'beo', 'shared1', true);
    await markSeen(base, 'ana', 'shared1');
    await del(base, 'ana', 'shared1');

    // Re-create the same id and a fresh star; it must read as new (the old seen
    // marker must not survive to suppress it).
    await post(base, 'ana', makeDeck('shared1', { _shared: true }));
    await favorite(base, 'cyd', 'shared1', true);
    const anaDecks = await list(base, 'ana');
    assert.equal(anaDecks[0]._favoriteNew, 1, 'a re-created deck starts with no stale seen marker');
  } finally {
    await stopServer(server);
  }
});
