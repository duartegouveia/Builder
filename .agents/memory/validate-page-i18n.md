---
name: Validate page i18n
description: How the standalone validation page localizes and the per-window test gotcha.
---
The standalone validation page (client/validate.html + client/src/validate.js)
localizes its own UI chrome via the shared `relation.validate.*` keys in
client/src/relation-translations.js.

Key facts:
- validate.html loads relation-translations.js as a **classic <script>** before
  the validate.js module, so window.t/tf/applyTranslations exist before the
  deferred module runs.
- validate.js sets window.currentLang from localStorage `relation_lang`, calls
  window.applyTranslations() once at load (static HTML), and routes dynamic
  strings through t()/tf() helpers that fall back to the raw key if the engine
  is missing.

**Test gotcha (jsdom):** validate.js reads `window.t` at *call time*, and the
page-render tests reassign globalThis.window per test. A static/once import of
relation-translations.js would bind only to the first test's window, leaving
window.t undefined on later windows → strings degrade to raw keys.
**How to apply:** in tests/validate-page-render.test.js mountPage(), import
relation-translations.js with the **same cache-buster** as validate.js so the
engine re-runs and binds to each fresh window.
