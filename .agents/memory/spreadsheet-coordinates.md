---
name: Spreadsheet ss-row/ss-col coordinate model
description: How the Folha de Cálculo view numbers rows/cols and the pagination trap when computing selections.
---

# Spreadsheet (Folha de Cálculo) coordinate model

In `client/src/views/spreadsheet.js` each data cell carries `data-ss-row` (R) and
`data-ss-col` (C):

- **`ss-col` is 1-based per visible column** (1..N), stable across pages.
- **`ss-row` is the ABSOLUTE row number = page offset + position** (`start + i + 1`).
  So on page 2 with pageSize 50 the rows in the DOM are 51..100, NOT 1..50.

**Why this matters / how to apply:** any helper that builds a selection range
(`st._ssSel = {r1,c1,r2,c2}`) or moves the active cell must use the real on-page
absolute row range, not a 1-based count. Whole-column selection and arrow-key
navigation must clamp to `rowMin..rowMax` read from the DOM, and set the active
cell at `rowMin`/the absolute target — using `1..rowCount` silently breaks on
page 2+ because those `ss-row` values don't exist in the DOM and
`cellNodeAt(R,C)` returns null. `gridBounds()` therefore returns
`{rowMin, rowMax, cols}`, not a row count.

Columns are never paginated, so `1..cols` is always valid for row selection.
