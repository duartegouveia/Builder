---
name: Deck card preview testing
description: How to unit-test the Material deck card's first-slide thumbnail / startIndex wiring.
---

# Deck card preview testing

`client/src/material.js` imports `./styles.css` and `./css/material.css`, so it
cannot be imported under `node --test`. Card-preview logic that needs unit tests
was extracted into `client/src/material/deck-card.js` (no CSS imports):
`firstSlideImage`, `firstSlideHook`, `buildDeckPreview`, and the whole-card
`buildDeckCard`. material.js imports them back under the same names (import-back
pattern), so call sites are unchanged.

`buildDeckCard` pulls its deps straight from the sibling material/ modules
(completion, content-registry, deck-editor, custom-decks, deck-source) — none of
those import CSS, so they're safe in a node test. The one exception is
`openHandout`, which still lives in material.js (it renders the handout overlay);
it is dependency-injected via `setDeckCardDeps({ openHandout })` to avoid an
import cycle. `getLang()` defaults to **pt**, so card text asserts the pt label
unless you call setLang first.

**Why:** the only way to test the hub-side "which slide does the thumbnail open"
wiring without a CSS loader.

**How to apply:** import from `material/deck-card.js` directly in tests (jsdom +
localStorage double, mirroring material-deck-start-index.test.js). The thumbnail
button calls `mountDeck(deck, { startIndex })` on click; assert the mounted
overlay's `[data-testid="deck-counter"]` text. The engine
(`material/deck-engine.js`) starts a 1s `setInterval` timer cleared only by
`destroy()` — click `[data-testid="button-deck-exit"]` between cases or the test
process never exits. jsdom <button> does not synthesize a click on Enter.
