/**
 * @file server/validate/router.js — HTTP endpoint for model validation.
 *
 * Exposes POST /api/validate which runs the existing Integrity Check against a
 * submitted model (one or many relations) and returns a structured Portuguese
 * report. No validation rule is duplicated here — all rules live in
 * `client/src/data/integrity.js` and are reused via the harness.
 *
 * Also exposes GET /api/validate/exemplo which returns the bundled sample model
 * (`docs/exemplo-modelo-completo.json`) so the in-app validation page can offer
 * a "load example" button.
 */

import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { validateModel } from './validator.js';

/**
 * Builds the validation router.
 *
 * Accepts optional dependency overrides so the error branches can be exercised
 * in tests without touching the filesystem or the real validator. In production
 * the defaults are used, preserving the original behavior.
 *
 * @param {Object} [deps] - Optional overrides.
 * @param {(payload:*)=>Object} [deps.validate] - Model validator (defaults to {@link validateModel}).
 * @param {string} [deps.examplePath] - Path to the bundled example JSON.
 * @returns {import('express').Router}
 */
export function createValidateRouter(deps = {}) {
  const validate = typeof deps.validate === 'function' ? deps.validate : validateModel;
  const examplePath = typeof deps.examplePath === 'string'
    ? deps.examplePath
    : path.join(process.cwd(), 'docs', 'exemplo-modelo-completo.json');

  const router = Router();

  router.post('/', (req, res) => {
    try {
      const result = validate(req.body);
      res.json(result);
    } catch (err) {
      res.status(500).json({
        valido: false,
        erro: 'Falha ao validar o modelo.',
        detalhe: err && err.message ? err.message : String(err),
      });
    }
  });

  router.get('/exemplo', (req, res) => {
    try {
      if (!fs.existsSync(examplePath)) {
        return res.status(404).json({ erro: 'Exemplo não encontrado.' });
      }
      const raw = fs.readFileSync(examplePath, 'utf8');
      res.type('application/json').send(raw);
    } catch (err) {
      res.status(500).json({
        erro: 'Falha ao carregar o exemplo.',
        detalhe: err && err.message ? err.message : String(err),
      });
    }
  });

  return router;
}
