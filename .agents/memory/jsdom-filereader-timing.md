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

**Best fix — deterministic stub (preferred over polling):** install a fake
FileReader whose `readAsText` reads through `Blob.text()`, which resolves on the
**microtask** queue only. The whole read then completes before the next
macrotask, so a single `flush()` (one `setTimeout(0)`) always observes the
result regardless of CPU load. No polling, no max-turns guess.

```js
class DeterministicFileReader {
  readAsText(file) {
    Promise.resolve().then(() => file.text()).then(
      (text) => { this.result = text; if (this.onload) this.onload({ target: this }); },
      (err)  => { this.error = err;   if (this.onerror) this.onerror({ target: this }); },
    );
  }
}
// in mount helper: globalThis.FileReader = DeterministicFileReader;  then: await flush();
```

**Fallback — poll** (if you must keep the real jsdom FileReader): never gate on a
single flush(); poll for the observable result:

```js
async function flushUntil(predicate, max = 50) {
  for (let i = 0; i < max; i++) { if (predicate()) return; await new Promise(r => setTimeout(r, 0)); }
}
```

Tests that **stub** FileReader (e.g. `onerror` via `queueMicrotask`) are fine
with a plain flush() — this only bites the real jsdom FileReader.

**Same hazard for `file.text()`-driven uploads:** the import dialog flow
(`processFile` → `await file.text()` → render mapping/confirm UI) settles over a
few async turns too. Don't wait a fixed count of `setTimeout(0)` ticks after
firing the file-input `change` event; poll `flushUntil(() => !!q('.import-confirm'))`
for the rendered confirm button. Fixed-tick waits pass solo but can race under
the CPU contention of a parallel `node --test tests/` run.
