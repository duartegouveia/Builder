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

**How to apply:** Every field tags **itself** with `data-field-col="${colIdx}"`:
scalar/relation/lookup fields stamp the outer `.row-field` wrapper inside
`generateSingleFieldHtml` (first-occurrence `.replace('class="row-field', …)`),
and group/tabsheet/accordion containers stamp their own outer div via
`buildCompositeShell` / their template. This means **nested members carry their
own column index** — a datapot attribute inside a group/tabsheet/accordion is
findable at the member, not the container. To find a column's host, query
`[data-field-col="N"], [data-col="N"], [data-lookup-col="N"]` then
`.closest('.row-field')`.

**Gotcha (fixed):** `generateRowFormattedContent` used to ALSO run
`.replace('class="row-field', …)` over each field's HTML. For a container field
that first `class="row-field"` is the *nested member*, so the member got a
**second** `data-field-col` carrying the container's index (browsers keep the
first attr, so it mostly "worked" by luck). That re-stamp was removed — per-field
stamping above is the single source of truth. Do not re-introduce a string
`.replace` over container HTML.
