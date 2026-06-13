---
name: NUL-separated keys must not round-trip through HTML attributes
description: Why import overwrite allowlist keys broke when stored in a data-* attribute, and the rule to avoid it.
---

# NUL-separated composite keys vs. HTML attributes

`overwriteKey(relationName, recordId, columnName)` (client/src/core/virtual-relations.js)
joins its parts with `\u0000` (NUL). The import overwrite-confirm dialog
(`showOverwriteConfirm` in client/src/data/import.js) used to embed that key in a
`data-key` attribute built via an innerHTML template string, then read it back with
`getAttribute('data-key')` to build the allow `Set` passed to `createVirtualRecord`.

**Bug:** the HTML parser rewrites NUL (`\u0000`) to U+FFFD (replacement char, 65533)
when a string carrying it is parsed as markup. So the key read back never equaled the
real `overwriteKey(...)` used at write-back time, the allowlist `.has()` always missed,
and EVERY confirmed overwrite was silently skipped. This affects real browsers, not just
jsdom.

**Rule / how to apply:** never serialize a composite key containing control chars
(NUL/`\u0000`, etc.) into an HTML attribute and read it back. Either (a) rebuild the key
in JS at use-time from the in-memory source data using plain numeric indices stored in
`data-*` (the chosen fix: `data-rec` + `data-ci` → look up `updates[ri].changes[ci]`),
or (b) use a delimiter that survives HTML attribute round-tripping.

**Why it matters here:** caught by tests/import-overwrite-confirm-dialog.test.js
("Confirm writes the batch"); the matched record was never updated until the keys were
rebuilt in JS.
