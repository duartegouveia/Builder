---
name: Testing CSS-importing entry modules
description: How to unit-test a page entry module that does top-level `import './x.css'` under node --test, without extracting its logic.
---

# Testing CSS-importing entry modules

Entry modules like `client/src/material.js` do `import './styles.css'`, so they
throw under `node --test`. Two ways to test their DOM wiring:

1. **Extract** the testable builders into a CSS-free sibling (the deck-card.js /
   filter.js pattern) and import them back. Best when the logic is self-contained.
2. **CSS-stub loader hook** (no production change) — register a module-resolution
   hook that maps `*.css` to an empty module, then dynamically import the real
   entry module under jsdom and drive it. Used by
   `tests/material-filter-wiring.test.js` + `tests/helpers/css-stub-loader.mjs`.

**Why option 2:** lets you test the *real* renderFilter/renderHub wiring (private,
non-exported functions) end-to-end without refactoring.

**How to apply option 2:**
- `import { register } from 'node:module'; register('./helpers/css-stub-loader.mjs', import.meta.url);`
  MUST run before the dynamic `await import('../client/src/material.js')`, so use
  dynamic imports for everything after register (static `import` is hoisted and
  would run first). node:test/node:assert can stay static.
- Set jsdom globals (window/document/navigator/HTMLElement/FileReader/localStorage)
  on `globalThis`, then `localStorage.clear()` BEFORE importing the module so its
  module-load-time state (e.g. filter.js `activeFilter = loadFilter()`) starts clean.
- The entry registers its work on `DOMContentLoaded`; boot it with
  `document.dispatchEvent(new window.Event('DOMContentLoaded'))` after seeding the
  required host elements (material-lenses/filter/progress/groups) into the body.
- Node 20 has a global `fetch`; the hub calls syncCustomDecksFromServer() on boot,
  so stub `globalThis.fetch = () => Promise.reject(...)` to avoid a real request.
- `node --test <dir>` runs each test file in its own process, so the register()
  hook is isolated to this file — it won't leak into other test files.
- jsdom `element.click()` fires real click listeners; setCompleted() also fires
  onCompletionChange which auto re-renders, so assert after either.
