---
name: DataPot timeline DOM tests
description: How to write jsdom-based DOM tests for the node:test suite, plus two non-obvious gotchas hit when testing renderDatapotTimeline.
---

The node:test suite can run DOM tests: `jsdom` is a devDependency. Pattern: build one
`new JSDOM(...)`, assign `global.window/document/Node/HTMLElement`, render into a fresh
detached-then-appended `div` per test so view state never leaks. Dispatch events with
`new dom.window.Event(type, {bubbles, cancelable})`; `el.click()` works on plain divs.

**Gotcha 1 — testid key sanitization.** UI code derives data-testids by replacing
`/[^a-z0-9]+/gi` with `-`. So the objective layer key `__objective__` becomes
`-objective-` (leading/trailing dashes), NOT `__objective__`. Don't hardcode the raw
key in a selector — run the same replace, or assert on a stable class like
`.datapot-tl-row-objective` instead.
**Why:** silent selector mismatch makes a true-state assertion fail confusingly.

**Gotcha 2 — atime is system-assigned, so the time-travel slider often won't render.**
Every op's `atime` is `new Date().toISOString()` at insert (caller-supplied atime is
rejected). Ops inserted in the same ms share one atime → `atimeMin === atimeMax` → the
timeline suppresses the slider. To test time travel, record the ops then mutate
`op.atime` on the returned ops (via `opsForDatapot`) to distinct values before rendering.
**How to apply:** any test that needs distinct atimes (slider, as_of cuts, validity over
time) must patch atime post-insert; you cannot pass it in.

**Gotcha 3 — renderDatapotTimeline persists its view state to localStorage now.**
The zoom window / hidden-layer set / time-travel instant are saved (keyed by
`relation\u0000record\u0000attribute`, ctx.relation defaults to `'relation'`) on every
render and restored on the next open. For DOM tests this means: (a) construct JSDOM with
`{ url: 'http://localhost/' }` or localStorage throws `SecurityError: opaque origin`, set
`global.localStorage = dom.window.localStorage`; (b) add a `beforeEach(localStorage.clear)`
or persisted state from one test leaks into the next that reuses the same record+attribute
(silently restores a stale zoom and drops segments out of view).
