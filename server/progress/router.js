/**
 * @file server/progress/router.js — Express router for lesson progress.
 *
 * Mounted at `/api/progress` from `server/routes.js`. Kept isolated from the
 * existing API surface so a future Drizzle/Postgres swap (or extraction to a
 * sub-process) only needs to touch this folder.
 */

import express from 'express';
import { getProgress, saveProgress, resetProgressStorage } from './storage.js';

export function createProgressRouter() {
  const router = express.Router();

  router.get('/', (req, res) => {
    const username = (req.query && req.query.username) || '';
    res.json(getProgress(username));
  });

  router.post('/', (req, res) => {
    try {
      const body = req.body || {};
      const username = typeof body.username === 'string' ? body.username : '';
      const merged = saveProgress(username, body);
      res.json({ ok: true, progress: merged });
    } catch (err) {
      res.status(400).json({ ok: false, error: err.message || 'invalid progress' });
    }
  });

  router.post('/_reset', (_req, res) => {
    resetProgressStorage();
    res.json({ ok: true });
  });

  return router;
}
