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

  router.get('/', (req, res) => {
    const { type, state, context } = req.query || {};
    res.json({
      items: listFeedback({ type, state, context }),
      summary: getFeedbackSummary()
    });
  });

  router.post('/', (req, res) => {
    try {
      const record = addFeedback(req.body || {});
      res.status(201).json({ ok: true, item: record });
    } catch (err) {
      res.status(400).json({ ok: false, error: err.message || 'invalid feedback' });
    }
  });

  router.patch('/:id', (req, res) => {
    const { id } = req.params;
    const state = req.body && req.body.state;
    try {
      const updated = updateFeedbackState(id, state);
      if (!updated) return res.status(404).json({ ok: false, error: 'feedback not found' });
      res.json({ ok: true, item: updated });
    } catch (err) {
      res.status(400).json({ ok: false, error: err.message || 'invalid update' });
    }
  });

  router.post('/_reset', (_req, res) => {
    resetFeedbackStorage();
    res.json({ ok: true });
  });

  return router;
}
