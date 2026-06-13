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

  router.get('/exemplo', (req, res) => {
    try {
      const filePath = path.join(process.cwd(), 'docs', 'exemplo-modelo-completo.json');
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ erro: 'Exemplo não encontrado.' });
      }
      const raw = fs.readFileSync(filePath, 'utf8');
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
