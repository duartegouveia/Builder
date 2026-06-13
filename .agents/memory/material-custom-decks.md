---
name: Material custom (teacher-authored) decks
description: How user-created Material decks are stored and merged into the deck registry/hub.
---

# Material custom decks

Teachers can create/edit/import/export Material decks from the hub (no code). Custom decks
are schema-identical to built-in decks plus a `_custom: true` marker.

**Storage:** localStorage key `relbuilder_material_custom_decks_v1`, a JSON array.
`custom-decks.js` owns all CRUD + `normalizeDeck()` (the single validation/coercion gate used
for both editor saves and imports) and a change-notification pub/sub.

**Merge rule (important):** `content-registry.js` exposes `getAllDecks() = DECKS.concat(getCustomDecks())`.
`groupByLens()` and `getDeck()` must read `getAllDecks()` **at call time**, not the `DECKS` const.
**Why:** the `DECKS` const is built once at module load and is built-in only; custom decks live in
localStorage and change at runtime, so any lens grouping / id lookup must re-read them live or
custom decks won't appear (or will be stale).

**How to apply:** when adding any new way to enumerate/look up decks, go through `getAllDecks()`.
Hard validation requirements in `normalizeDeck`: a title and ≥1 titled slide; everything else is
coerced to defaults (interface→`relation`, level→`iniciacao`). Slide `body` round-trips as a single
`{pt,en}` for one line or an array of `{pt,en}` bullets for multiple (one textarea line = one bullet).

**Ownership/source flags:** a deck shared by *another* teacher arrives with `_owned === false`
(server-decorated, runtime-only — never persisted; `decorate()` also adds `_owner` = owner username
for attribution). "Mine" = built-in + own custom = `_owned !== false`. Pure source-filter helpers
live in `material/deck-source.js` (importable under Node; `material.js` is not, it imports CSS).
**Gotcha:** the hub's `onCustomDecksChange` handler must re-render the *filter bar*, not just the
hub — the "Shared by colleagues" source selector only appears when ≥1 colleague deck exists, so a
deck arriving/leaving via background sync needs `renderFilter()` to add/remove the control.
