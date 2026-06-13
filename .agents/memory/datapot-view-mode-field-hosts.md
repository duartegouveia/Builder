---
name: View-mode per-column field hosts
description: How to locate the DOM element for a given column inside the read-only record view dialog (row-operations.js)
---

# Locating a column's field element in the record VIEW dialog

When injecting per-attribute UI (e.g. the DataPot timeline) into the read-only
view dialog (`showRowViewDialog` → `generateRowFormattedContent`), you cannot
rely on `data-col` for most fields.

**Why:** In view mode only relation/lookup/file/pointer fields emit a
`data-col` (on their inner `*-container`) or `data-lookup-col` (on the
`.row-field`). Plain scalar fields (string/int/float/date/select/boolean/…)
render their value as a bare `<span class="row-field-value">` with **no**
column marker at all, so a `[data-col="N"]` lookup silently finds nothing for
the common case.

**How to apply:** `generateRowFormattedContent` now tags every field wrapper
with `data-field-col="${colIdx}"` (injected at the single call site via a
first-occurrence `.replace('class="row-field', …)` on each
`generateSingleFieldHtml` result). To find a column's host in the view dialog,
query `[data-field-col="N"], [data-col="N"], [data-lookup-col="N"]` then
`.closest('.row-field')`. Note the marker lands on the **outer** wrapper only —
members nested inside a group/tabsheet/accordion container are NOT individually
tagged, so nested datapot attributes resolve to the container, not the member.
