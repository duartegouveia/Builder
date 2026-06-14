---
name: Deck owner-only runtime fields must be stripped on both paths
description: Runtime-only/owner-only deck signals leak to colleagues unless deleted in BOTH saveDeck persist and decorate's non-owner branch.
---

Deck records (`server/decks/storage.js`) carry runtime-only projections on
`rec.data`-derived objects: `_favoriteCount`, `_favorited`, `_favoriteRoster`
(owner-only), `_favoriteNew` (owner-only "new since last seen" signal).

**Rule:** every owner-only runtime field needs guarding in TWO places, or it
leaks:
1. `saveDeck()` must `delete stored._field` before persisting — a client cache
   can round-trip the field back into `data` on an edit/re-save.
2. `decorate()` only *adds* owner fields inside `if (owned)`. It must also
   explicitly `delete` them in the `else` (non-owner) branch, because it starts
   from `rec.data` and any persisted leak would otherwise pass straight through
   to colleagues.

**Why:** code review caught that adding `_favoriteNew` to the owner branch alone
left a privacy hole — a deck saved while the field was present would serve it to
every colleague listing the deck.

**How to apply:** whenever you add a new owner-only/viewer-specific deck signal,
add it to the saveDeck delete-list AND the decorate non-owner delete branch, and
write a test that re-saves a deck with the signal present then lists as a
colleague expecting `undefined`.
