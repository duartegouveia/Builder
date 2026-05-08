/**
 * @file server/sync/router.js — Express router for the Sincronizar feature.
 *
 * Mounted at `/api/sync` from `server/routes.js`. Kept fully isolated from
 * the existing API surface so a future Drizzle/Postgres swap (or extraction
 * to a sub-process) only needs to touch this folder.
 */

import express from 'express';
import { ingestBatch, getStateSummary, listRelations, resetSyncStorage } from './storage.js';

export function createSyncRouter() {
  const router = express.Router();

  router.get('/relations', (_req, res) => {
    res.json({ relations: listRelations() });
  });

  router.get('/relations/:name/state', (req, res) => {
    res.json(getStateSummary(req.params.name));
  });

  router.post('/relations/:name/ops', (req, res) => {
    const relName = req.params.name;
    const payload = req.body || {};
    if (!relName) return res.status(400).json({ error: 'relation name required' });
    try {
      const result = ingestBatch(relName, payload);
      res.json({ ok: true, ...result });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message || 'sync failed' });
    }
  });

  router.post('/_reset', (_req, res) => {
    resetSyncStorage();
    res.json({ ok: true });
  });

  return router;
}
