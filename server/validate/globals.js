/**
 * @file server/validate/globals.js — Browser-global shim for server-side reuse.
 *
 * The Integrity Check (`client/src/data/integrity.js`) and the translation
 * dictionary (`client/src/relation-translations.js`) were written for the
 * browser: they reference the bare globals `t`, `tf` and `window._rb`.
 *
 * To reuse that exact logic on the server (no rule duplication) we make
 * `globalThis.window` point at `globalThis` itself. After this runs:
 *   - `window.t = ...`        (set by relation-translations.js) === `globalThis.t`
 *   - `window.tf = ...`       === `globalThis.tf`
 *   - `window._rb`            === `globalThis._rb`
 * so the bare-global references inside the client modules resolve correctly.
 *
 * IMPORTANT: this module MUST be imported (for its side effect) BEFORE any
 * client module that touches `window` at load time. In `harness.js` it is the
 * first import so its side effect runs first.
 */

if (typeof globalThis.window === 'undefined') {
  globalThis.window = globalThis;
}

if (typeof globalThis.window.currentLang === 'undefined') {
  globalThis.window.currentLang = 'pt';
}
