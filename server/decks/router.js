/**
 * @file server/decks/router.js — Express router for teacher-authored Material decks.
 *
 * Mounted at `/api/decks` from `server/routes.js`. Kept isolated from the existing
 * API surface so a future Drizzle/Postgres swap (or extraction to a sub-process)
 * only needs to touch this folder. The client uses localStorage as a cache and
 * this endpoint as the durable, shareable source of truth.
 */

import express from 'express';
import { listDecks, saveDeck, deleteDeck, setDeckFavorite, markFavoritesSeen, resetDecksStorage } from './storage.js';

export function createDecksRouter() {
  const router = express.Router();

  router.get('/', async (req, res) => {
    try {
      const username = (req.query && req.query.username) || '';
      res.json({ decks: await listDecks(username) });
    } catch (err) {
      res.status(500).json({ decks: [], error: 'server_error' });
    }
  });

  router.post('/', async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object') ? req.body : {};
      const username = typeof body.username === 'string' ? body.username : '';
      const result = await saveDeck(username, body.deck);
      if (!result.ok) {
        return res.status(400).json({ ok: false, error: result.error || 'invalid deck' });
      }
      res.json({ ok: true, deck: result.deck });
    } catch (err) {
      res.status(500).json({ ok: false, error: 'server_error' });
    }
  });

  router.post('/:id/favorite', async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object') ? req.body : {};
      const username = typeof body.username === 'string' ? body.username : '';
      const favorite = body.favorite !== false; // default to favoriting
      const result = await setDeckFavorite(username, req.params.id, favorite);
      if (!result.ok) {
        return res.status(400).json({ ok: false, error: result.error || 'cannot_favorite' });
      }
      res.json({ ok: true, count: result.count, favorited: result.favorited });
    } catch (err) {
      res.status(500).json({ ok: false, error: 'server_error' });
    }
  });

  router.post('/:id/favorites/seen', async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object') ? req.body : {};
      const username = typeof body.username === 'string' ? body.username : '';
      const result = await markFavoritesSeen(username, req.params.id);
      if (!result.ok) {
        return res.status(400).json({ ok: false, error: result.error || 'cannot_mark_seen' });
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: 'server_error' });
    }
  });

  router.delete('/:id', async (req, res) => {
    try {
      const username = (req.query && req.query.username) || '';
      const removed = await deleteDeck(username, req.params.id);
      res.json({ ok: true, removed });
    } catch (err) {
      res.status(500).json({ ok: false, removed: false, error: 'server_error' });
    }
  });

  router.post('/_reset', async (_req, res) => {
    try {
      await resetDecksStorage();
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: 'server_error' });
    }
  });

  return router;
}
