---
name: Import dialog CSV double-wrap bug
description: The import dialog's CSV branch double-wraps parseCSV's result, breaking CSV uploads through the dialog.
---

In `client/src/data/import.js` `processFile`, the CSV/TSV/TXT branch does
`parsedTables = [parseCSV(...)]`, but `parseCSV` (parsers.js) already returns an
**array** of table objects `[{name, headers, rows}]`. The extra `[...]` produces
a nested array, so `currentTable = parsedTables[0]` becomes the inner array and
`currentTable.rows` is `undefined` → confirming an upload throws
`Cannot read properties of undefined (reading 'forEach')` in `runImportFlow`.

JSON/XML/HTML/Excel branches assign the parser result directly (no extra wrap),
so they work. Fix is `parsedTables = parseCSV(...)` (drop the `[...]`).

**Why this matters for tests:** driving the import dialog end-to-end with a `.csv`
upload is currently impossible; use a `.json` upload instead (the review closures
showImportReview/doRevalidate/captureEdits/finalizeImport are format-agnostic).
See `tests/import-review-retry-confirm.test.js`.
