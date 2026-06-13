/**
 * @file server/feedback/router.js — Express router for user feedback.
 *
 * Mounted at `/api/feedback` from `server/routes.js`. Kept isolated from the
 * existing API surface so a future Drizzle/Postgres swap (or extraction to a
 * sub-process) only needs to touch this folder.
 */

import express from 'express';
import {
  addFeedback,
  listFeedback,
  updateFeedbackState,
  getFeedbackSummary,
  resetFeedbackStorage
} from './storage.js';

export function createFeedbackRouter() {
  const router = express.Router();

  router.get('/', async (req, res) => {
    try {
      const { type, state, context } = req.query || {};
      const [items, summary] = await Promise.all([
        listFeedback({ type, state, context }),
        getFeedbackSummary()
      ]);
      res.json({ items, summary });
    } catch (err) {
      res.status(500).json({ items: [], summary: { total: 0, byType: {}, byState: {} }, error: 'server_error' });
    }
  });

  router.post('/', async (req, res) => {
    try {
      const record = await addFeedback(req.body || {});
      res.status(201).json({ ok: true, item: record });
    } catch (err) {
      res.status(400).json({ ok: false, error: err.message || 'invalid feedback' });
    }
  });

  router.patch('/:id', async (req, res) => {
    const { id } = req.params;
    const state = req.body && req.body.state;
    try {
      const updated = await updateFeedbackState(id, state);
      if (!updated) return res.status(404).json({ ok: false, error: 'feedback not found' });
      res.json({ ok: true, item: updated });
    } catch (err) {
      res.status(400).json({ ok: false, error: err.message || 'invalid update' });
    }
  });

  router.post('/_reset', async (_req, res) => {
    try {
      await resetFeedbackStorage();
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: 'server_error' });
    }
  });

  return router;
}
