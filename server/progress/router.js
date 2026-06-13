/**
 * @file server/progress/router.js — Express router for lesson progress.
 *
 * Mounted at `/api/progress` from `server/routes.js`. Kept isolated from the
 * existing API surface so a future Drizzle/Postgres swap (or extraction to a
 * sub-process) only needs to touch this folder.
 */

import express from 'express';
import { getProgress, saveProgress, resetProgress, resetProgressStorage } from './storage.js';

export function createProgressRouter() {
  const router = express.Router();

  router.get('/', async (req, res) => {
    try {
      const username = (req.query && req.query.username) || '';
      res.json(await getProgress(username));
    } catch (err) {
      res.status(500).json({ error: 'server_error' });
    }
  });

  router.post('/', async (req, res) => {
    try {
      const body = req.body || {};
      const username = typeof body.username === 'string' ? body.username : '';
      const merged = await saveProgress(username, body);
      res.json({ ok: true, progress: merged });
    } catch (err) {
      res.status(400).json({ ok: false, error: err.message || 'invalid progress' });
    }
  });

  router.post('/_reset', async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object') ? req.body : {};
      // Per-user reset when a username is supplied (the learner "start over"
      // action); full wipe only when no username is given (test/debug helper).
      if (typeof body.username === 'string' && body.username !== '') {
        const fresh = await resetProgress(body.username);
        res.json({ ok: true, progress: fresh });
        return;
      }
      if (body.username === '') {
        // Explicit empty-username reset targets the anonymous bucket only.
        const fresh = await resetProgress('');
        res.json({ ok: true, progress: fresh });
        return;
      }
      await resetProgressStorage();
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: 'server_error' });
    }
  });

  return router;
}
