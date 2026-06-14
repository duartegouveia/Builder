---
name: jsdom FileReader onload timing in DOM tests
description: Why a single setTimeout(0) flush() races jsdom's FileReader.onload, and how to wait reliably.
---

jsdom's `FileReader.readAsText` settles `onload` over **several macrotask turns**
(empirically ~3x `setTimeout(0)` for small inputs), not on a microtask. A test
that does `uploadFile(); await flush()` where `flush = setTimeout(resolve, 0)`
can read the textarea/target **before** onload fired and see an empty string.

**Why it looked like only the "non-JSON" case failed:** identical onload timing,
but JSON vs non-JSON content + the extra awaited module imports in the mount
helper shifted how many macrotask turns had elapsed, so one path got lucky and
the other didn't. It is timing, not content.

**How to apply:** never gate a FileReader-driven assertion on a single flush().
Poll for the observable result instead:

```js
async function flushUntil(predicate, max = 50) {
  for (let i = 0; i < max; i++) { if (predicate()) return; await new Promise(r => setTimeout(r, 0)); }
}
// await flushUntil(() => document.querySelector('#json-input').value !== '');
```

Tests that **stub** FileReader (e.g. `onerror` via `queueMicrotask`) are fine
with a plain flush() — this only bites the real jsdom FileReader.

**Same hazard for `file.text()`-driven uploads:** the import dialog flow
(`processFile` → `await file.text()` → render mapping/confirm UI) settles over a
few async turns too. Don't wait a fixed count of `setTimeout(0)` ticks after
firing the file-input `change` event; poll `flushUntil(() => !!q('.import-confirm'))`
for the rendered confirm button. Fixed-tick waits pass solo but can race under
the CPU contention of a parallel `node --test tests/` run.
