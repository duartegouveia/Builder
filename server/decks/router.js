/**
 * @file server/decks/router.js — Express router for teacher-authored Material decks.
 *
 * Mounted at `/api/decks` from `server/routes.js`. Kept isolated from the existing
 * API surface so a future Drizzle/Postgres swap (or extraction to a sub-process)
 * only needs to touch this folder. The client uses localStorage as a cache and
 * this endpoint as the durable, shareable source of truth.
 */

import express from 'express';
import { listDecks, saveDeck, deleteDeck, resetDecksStorage } from './storage.js';

export function createDecksRouter() {
  const router = express.Router();

  router.get('/', (req, res) => {
    const username = (req.query && req.query.username) || '';
    res.json({ decks: listDecks(username) });
  });

  router.post('/', (req, res) => {
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    const username = typeof body.username === 'string' ? body.username : '';
    const result = saveDeck(username, body.deck);
    if (!result.ok) {
      return res.status(400).json({ ok: false, error: result.error || 'invalid deck' });
    }
    res.json({ ok: true, deck: result.deck });
  });

  router.delete('/:id', (req, res) => {
    const username = (req.query && req.query.username) || '';
    const removed = deleteDeck(username, req.params.id);
    res.json({ ok: true, removed });
  });

  router.post('/_reset', (_req, res) => {
    resetDecksStorage();
    res.json({ ok: true });
  });

  return router;
}
