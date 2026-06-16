---
name: Post-mutation grid re-render is view-aware
description: row-operations.js renderTable() is the single re-render hook after row create/edit/delete and must dispatch to the active view, not just the table.
---

# Post-mutation grid re-render

The `renderTable(st)` helper inside `client/src/ui/row-operations.js` is the shared
re-render call invoked from ~12 sites after a row create/edit/delete (and on dialog
cancel). Despite its name it is the post-mutation refresh for **whatever grid view
is active**, not only the Table view.

**Rule:** it must dispatch on `getCurrentView(st)` — `spreadsheet` → `renderSpreadsheet`,
`cards` → `renderCardsView`, else the table renderer. Those three renderers +
`getCurrentView` are injected through `setRowOpsDeps` in `relation-builder.js`.

**Why:** the Spreadsheet and Cards views reuse the Table renderer but point it at a
different container (`st._gridRenderOpts`). Calling the plain table renderer after an
edit re-renders the *hidden* table container, so the grid the user is actually looking
at (Spreadsheet/Cards) never updates — the classic "edited a record but the sheet
didn't change" bug.

**How to apply:** when adding a new grid-like view that reuses renderTable, extend the
dispatch in this helper instead of adding a separate refresh path, or mutations made
while that view is active will silently fail to refresh.
