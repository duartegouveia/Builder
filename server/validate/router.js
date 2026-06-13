/**
 * @file server/validate/router.js — HTTP endpoint for model validation.
 *
 * Exposes POST /api/validate which runs the existing Integrity Check against a
 * submitted model (one or many relations) and returns a structured Portuguese
 * report. No validation rule is duplicated here — all rules live in
 * `client/src/data/integrity.js` and are reused via the harness.
 */

import { Router } from 'express';
import { validateModel } from './validator.js';

/**
 * Builds the validation router.
 * @returns {import('express').Router}
 */
export function createValidateRouter() {
  const router = Router();

  router.post('/', (req, res) => {
    try {
      const result = validateModel(req.body);
      res.json(result);
    } catch (err) {
      res.status(500).json({
        valido: false,
        erro: 'Falha ao validar o modelo.',
        detalhe: err && err.message ? err.message : String(err),
      });
    }
  });

  return router;
}
