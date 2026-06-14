/**
 * Durability test for the teacher-authored deck store (server/decks/storage.js).
 *
 * The deck store was moved from an in-memory Map to PostgreSQL (Drizzle) so decks
 * survive a server restart/redeploy. The HTTP-level tests in
 * tests/material-decks-server.test.js exercise the router contract within a single
 * process — they would have passed against the old in-memory store too, because
 * the writing and reading both touch the same module singleton.
 *
 * This test instead proves real durability: it writes a deck through one import of
 * the storage module, then reads it back through a SEPARATE, cache-busted import of
 * the same module. The second import shares no in-memory state with the first, so
 * the only way the deck can come back is from the durable Postgres row. That stands
 * in for a server restart, where a fresh process re-imports the module from scratch.
 *
 * The deck it creates uses a unique id and is deleted in a finally block so it does
 * not pollute the dev DB.
 */

import test, { after } from 'node:test';
import assert from 'node:assert/strict';

import { saveDeck, deleteDeck } from '../server/decks/storage.js';
import { pool } from '../server/db.js';

// The deck store talks to Postgres through the shared neon connection pool,
// whose idle socket + keepalive timer would otherwise keep this child process
// alive after the suite finishes, hanging `node --test`. Close it on teardown.
after(async () => {
  await pool.end();
});

function makeDeck(id) {
  return {
    id,
    _custom: true,
    title: { pt: 'Deck Durável ' + id, en: 'Durable Deck ' + id },
    slides: [{ id: 'slide-1', title: { pt: 'Intro', en: 'Intro' } }],
  };
}

test('decks store: a saved deck is read back from a fresh import (survives restart)', async () => {
  const owner = 'durability-test-user';
  const id = 'durability-' + Date.now() + '-' + Math.random().toString(36).slice(2);

  try {
    // 1) Write the deck through the first import of the module.
    const saved = await saveDeck(owner, makeDeck(id));
    assert.equal(saved.ok, true, 'saveDeck should succeed');
    assert.equal(saved.deck.id, id);

    // 2) Re-import the module with a cache-busting query string. ESM caches by
    //    specifier, so this gives a brand-new module instance that shares no
    //    in-memory state with the import above — the only place the deck can come
    //    from is the durable Postgres row. This mimics a fresh process after a
    //    server restart.
    const fresh = await import('../server/decks/storage.js?fresh=' + Date.now());
    const decks = await fresh.listDecks(owner);

    const found = decks.find((d) => d.id === id);
    assert.ok(found, 'the saved deck should be returned by a fresh module import');
    assert.equal(found.title.pt, 'Deck Durável ' + id);
    assert.equal(found._owned, true);
  } finally {
    // Clean up the row so the dev DB is not polluted by repeated test runs.
    await deleteDeck(owner, id);
  }
});
