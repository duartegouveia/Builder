---
name: Spreadsheet (Folha de Cálculo) view
description: How the Relation Builder spreadsheet view reuses the table render and the derived engine, and why its address space tracks sort order.
---

# Spreadsheet view architecture

The "Folha de Cálculo" view does NOT have its own grid renderer. `views/spreadsheet.js`
`renderSpreadsheet()` calls the table renderer into `.spreadsheet-table-container`
(via `st._gridRenderOpts`) and then *decorates* the produced DOM: column-letter row,
row numbers, per-cell `data-a1`/`data-lc`/`ss-row`/`ss-col`, selection, formula bar.

**Why it matters:** because the grid IS the table grid, conditional formatting and
field-validation markers come for free — do not reimplement them in the spreadsheet view.
Decoration relies on table.js emitting `tr.dataset.rowIdx` and `td.dataset.col`; if those
attribute names change, row-number/cell mapping silently breaks (filter yields 0 rows).

## Formulas are derived columns
A formula column is a normal derived attribute with `derived.mode === 'spreadsheet'`.
`core/derived.js` delegates that mode to `core/spreadsheet-engine.js evaluateSpreadsheet`,
so formula cells are **always read-only** and render identically in Table and Spreadsheet.
`addFormulaColumn` in relation-builder.js creates one and re-resolves via resolveAttColumns.

## Address space follows the CURRENT SORT ORDER
The engine's `buildAddressModel(st)` maps spreadsheet row number → relation row index via
`orderedRowIdx` (the live sorted indices) and column letter → relation col via `letterCols`
(hidden columns keep their slots). A1 row N is *the Nth row in current sort order*, not items[N].
A per-column formula is authored for row 1 and propagated down with `adjustRelativeRows(R-1)`
(absolute `$` rows are left fixed). `L#C#` (R1C1-style) refs convert to absolute A1 first.
Cross-relation refs use other relations as sheet names.

**Why:** the user requires hiding a source or preceding column never to retarget A1 or L#C#; row numbers must still follow sort order.

**How to apply:** keep keyboard selection and paste positions contiguous in the DOM, but use the address model for labels and formula anchors. Do not derive a formula letter from the count of visible cells.

## Formatting & row heights persist in uiState, keyed by relation index
Spreadsheet-only cell formats (bold/italic/colors/number format) and per-row heights live in the
saved *view state* (uiState), keyed by **relation rowIdx/colIdx** (never the screen row/col), so they
survive sort, paging and re-render. Formatting is deliberately **per-cell** (Excel/Sheets semantics:
a column can mix formatted and plain cells); conditional + column number formatting are inherited from
the reused table renderer, so don't reimplement them here.

**Why:** persisting by screen position would smear formats onto the wrong records after a sort.

## Paging offset must tolerate the "all" page size
Row-number/A1 offset comes from a pure helper, not inline arithmetic: a non-numeric page size (the
"all" option) must collapse to a single unpaged page (offset 0). `(page-1) * "all"` silently yields
NaN and corrupts every row number and address — keep this guarded.
