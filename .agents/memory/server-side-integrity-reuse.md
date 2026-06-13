---
name: Server-side reuse of the browser integrity engine
description: How a Node HTTP endpoint can run the client-side checkRelationIntegrity without duplicating rules.
---

# Reusing client integrity checks on the server

`checkRelationIntegrity` (in `client/src/data/integrity.js`) is the single source of
truth for Relation validation. To expose it over HTTP **without duplicating rules**,
mount an isolated server module that loads it directly and feeds it the same globals it
expects in the browser.

**Why:** the task explicitly forbade re-implementing validation rules; any divergence
between a server validator and the real app would silently drift. Reuse keeps them in
lockstep.

**How to apply:**
- The integrity engine depends on browser-ish globals (i18n `t`/`tf`, constants like
  `CALENDAR_DEFINITIONS`, `DEFAULT_REL_OPTIONS`, the `KNOWN_*` sets). A small harness
  injects/shims these so the same function runs under Node (server is ESM via `tsx`).
- The engine builds its "universe" of entities from whatever Relations it is handed and
  keys them by each Relation's `name`. So bidirectional/association/IS-A checks only
  resolve if **all** referenced Relations are sent in one request — a standalone Relation
  that references a missing entity yields a *warning* ("entidade não encontrada"), not an
  error. Endpoint must accept multi-Relation payloads (`{relations:[...]}`, bare array,
  `{relation:{}}`, or single).
- The universe is **pre-seeded with the shipped built-in catalog** so references to
  shared entities (CDM `ALL_CDM_ENTITIES`, demo `ENTITIES_AS_JSON`, schema.org
  `ALL_SCHEMA_ENTITIES`) resolve without re-sending them. Built-ins are layered first,
  then submitted Relations overwrite same-`name` entries (submitted always wins). The
  catalog is built lazily + memoized in `server/validate/builtin-entities.js` (schema.org
  is ~900 entities). Opt out per-request with `incluirEntidadesBuiltin:false` (alias
  `includeBuiltins:false`); a bare-array body always merges (nowhere to put the flag).
- Output severities: `error` => invalid; `warning`/`info` never invalidate. `valido` is
  true iff zero errors across the whole model.

# Authoring-model gotchas surfaced while building the docs example
- `date` attribute_kind (detailed form) needs `date.calendar_s` with at least one entry
  whose `calendar` is a known id (e.g. `gregorian`) or it warns.
- `title` must be an i18n object (string => warning).
- `derived`/`expression`/`formula` are NOT in `KNOWN_ATT_KEYS` => they produce harmless
  `info`, not warnings; the calc engine reads them. Leave derived cells null in `items`.
- `mandatory` empty => error; `recomended` (single `m`) empty => warning.
- showhide/setvalue conditions and setvalue `target` must reference existing columns or
  it errors.
