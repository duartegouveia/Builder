---
name: Validation report localization
description: How /api/validate renders its report in the author's language without the harness pinning Portuguese.
---

# Validation report localization

The server-side validation harness (`server/validate/harness.js`) wires the
client integrity engine and the i18n `t()`/`tf()` engine. It pins
`window.currentLang`, so the report language is process-global, not per-call.

**Rule:** the validator (`server/validate/validator.js`) must set the language
per request *before* producing any `t()`/`tf()` message — including the
no-relations early return, which runs before `configureIntegrityGlobals`. Use
`setValidationLang(readLanguage(payload))` first, then pass the same lang to
`configureIntegrityGlobals(entities, lang)`.

- Language comes from payload `language` (alias `idioma`); bare-array payloads
  have no slot, so they default. `resolveLang()` validates against
  `SUPPORTED_LANGS` (pt/en/es/fr/it/de) and falls back to `pt`.
- Client (`client/src/validate.js`) injects `language` from
  `localStorage.getItem('relation_lang')` onto object (non-array) payloads.
- Validator-owned strings live under `relation.validate.*` in
  `relation-translations.js`. `relation.validate.no_relations` contains literal
  `{...}` JSON braces, so read it with `t()` (no `tf()` — the placeholder regex
  would mangle the braces).

**Why:** integrity rules were already translatable but the report wrapper text
was hardcoded Portuguese and the harness froze currentLang to 'pt', so even the
translatable rules never localized. Setting it per-request fixes both.
