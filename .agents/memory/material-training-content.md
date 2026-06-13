---
name: Material training content architecture
description: How pedagogical decks/handouts are authored and registered for the Material hub (content-only, no engine changes).
---

# Material training content

The Material hub (`client/src/material/`) is a content-driven teaching system. The deck
engine, hub, handout system and example launcher are the **foundation** — author content
against them, do not modify them.

## Four-method pattern
Every topic is published as **four method variants** built from one shared base via
`decks/_method.js` (`METHOD_KEYS`, `METHOD_META`, `methodDeck(base, methodKey, content)`,
`buildTopicDecks(base, byMethod)`):
- `demonstrativo` (base / live demo), `expositivo` (quick overview),
  `desafio` (challenge), `grupo` (group work).
- `methodDeck` stamps the deck id as `<baseId>--<method>` and appends the method label to
  the title. This is a content helper, NOT an engine change.

## Three lenses, one deck
A deck carries `interface`, `level`, and `features` fields. The hub auto-groups the same
deck under all three lenses (`groupByLens`) with no per-lens duplication. So you never
register a deck more than once — just set the three fields correctly.

## Registration
One file per topic under `decks/`, each exporting an array of 4 decks (e.g.
`RELATION_BASICS_DECKS`). Register in `content-registry.js` by spreading every topic array
into `DECKS`, and ensure `INTERFACE_LABELS` / `FEATURE_LABELS` cover every `interface` /
`features` key used (bilingual pt/en).

## Schema invariants (validate before finishing)
Each deck needs: bilingual `title.{pt,en}`, `handout.{pt,en}` arrays, non-empty `slides`
each with bilingual `title`. Validate by importing the registry in node and checking unique
ids, schema completeness, lens coverage, and label coverage — no build step needed.

## Illustration
There is **no image asset pipeline**. "Illustrated" content = descriptive slides + curated
live-example relations launched via the example launcher (sessionStorage token →
`/relation.html`). Foundation decks use no images.
