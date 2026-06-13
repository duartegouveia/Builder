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
import { setValidationLang } from './harness.js';

/**
 * Reads the author's preferred report language from a POST body. Accepts the
 * `language` field or its Portuguese alias `idioma`. Returns undefined for
 * bare-array or non-object payloads, letting {@link setValidationLang} fall
 * back to Portuguese.
 *
 * @param {*} payload - The raw request body.
 * @returns {string|undefined} The requested language code, if any.
 */
function readBodyLang(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return undefined;
  if (typeof payload.language === 'string') return payload.language;
  if (typeof payload.idioma === 'string') return payload.idioma;
  return undefined;
}

/**
 * Reads the author's preferred language from a request query string. Accepts
 * `lang`, `language`, or the Portuguese alias `idioma`. Used by the GET
 * endpoints which carry no JSON body.
 *
 * @param {*} query - The Express `req.query` object.
 * @returns {string|undefined} The requested language code, if any.
 */
function readQueryLang(query) {
  if (!query || typeof query !== 'object') return undefined;
  if (typeof query.lang === 'string') return query.lang;
  if (typeof query.language === 'string') return query.language;
  if (typeof query.idioma === 'string') return query.idioma;
  return undefined;
}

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
      setValidationLang(readBodyLang(req.body));
      res.status(500).json({
        valido: false,
        erro: globalThis.window.t('relation.validate.error_validate_failed'),
        detalhe: err && err.message ? err.message : String(err),
      });
    }
  });

  router.get('/exemplo', (req, res) => {
    setValidationLang(readQueryLang(req.query));
    try {
      if (!fs.existsSync(examplePath)) {
        return res.status(404).json({ erro: globalThis.window.t('relation.validate.error_example_not_found') });
      }
      const raw = fs.readFileSync(examplePath, 'utf8');
      res.type('application/json').send(raw);
    } catch (err) {
      res.status(500).json({
        erro: globalThis.window.t('relation.validate.error_example_load_failed'),
        detalhe: err && err.message ? err.message : String(err),
      });
    }
  });

  return router;
}
