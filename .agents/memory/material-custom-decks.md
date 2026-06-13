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
