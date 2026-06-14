---
name: Test cross-file globals teardown
description: How tests/helpers/test-isolation.js works and the two node:test timing gotchas that shaped it (after() vs top-level await; orphaned async vs deleted globals).
---

# Cross-file test isolation helper

`tests/helpers/test-isolation.js` lets a test file restore the globals it stubs
(`window`, `document`, `t`, jsdom bits, timer/fetch stubs, …) after its run, so
`node --test` stays order-independent if per-file process isolation is ever off.

API:
- `registerGlobalsTeardown(extraKeys?)` — snapshot pristine globals now + register
  an `after()` restore. Use this for the common case: call it ONCE at top level,
  before the first global mutation.
- `snapshotGlobals(extraKeys?)` + `restoreGlobalsAfter(snapshot)` — split form for
  the await-split case below.
- Module-singleton injectors (`setXxxDeps(...)`) are NOT globals; re-assert them in
  a `beforeEach` (keep the original top-level call too) so another file's
  top-level injector can't bleed in.

## Gotcha 1 — root `after()` runs BETWEEN pre-await and post-await tests
**Why:** A test file that defines `test()`s, then has a top-level `await`
(e.g. `const {x} = await import(...)`), then defines MORE `test()`s, makes
node:test run the root `after()` hook right after the pre-await tests finish —
BEFORE the post-await tests run. If that `after()` deleted `window`/`document`,
the later tests die with `document is not defined`. (Files where all tests come
after all awaits are fine — `after()` then runs last.)
**How to apply:** For such interleaved files (rare — scan: any top-level `await`
with `test(` lines both before and after it), DON'T use `registerGlobalsTeardown()`.
Instead `const snap = snapshotGlobals();` at the top (pristine) and
`restoreGlobalsAfter(snap);` as the LAST statement of the file, after every test is
registered, so the restore hook runs once at the true end.

## Gotcha 2 — orphaned deferred callbacks crash when globals are deleted
**Why:** Tests that schedule `setTimeout(0)`/`requestAnimationFrame` (e.g. a
debounced persist) without awaiting leave the callback pending after the test
ends. While globals lived forever (no teardown) the callback ran harmlessly; once
teardown deletes `window`, the late callback throws `window is not defined` and
node turns "asynchronous activity after the test ended" into an uncaughtException
failure.
**How to apply:** `restoreGlobalsAfter`'s hook is `async` and `await`s one
macrotask (`setTimeout(0)`) BEFORE restoring, so orphaned 0ms timers fire while
the stubs are still installed. Keep that flush; don't make the teardown synchronous.

## Verifying order-independence on Node 20
`--test-isolation=none` isn't available on Node 20.20, so you cannot truly test
shared-process order-independence. A naive `import a; import b` combined-process
harness is MISLEADING: it merges every file's root hooks into one context (so
unrelated files' beforeEach/after run for each other's tests) — more pessimistic
than real isolation=none, which scopes hooks per file. Don't chase its failures.
Acceptance = the real `node --test tests/` stays green + the prescribed pattern
(teardown for globals, per-test re-assert for singletons) is applied.
