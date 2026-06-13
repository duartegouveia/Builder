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

import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createServer } from 'node:http';

import { createDecksRouter } from '../server/decks/router.js';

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
