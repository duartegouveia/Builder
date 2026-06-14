---
name: Cards view derived formatting
description: Why the card view needs its own derived select/number formatting separate from the table view.
---

The card view (`client/src/views/cards.js`) renders cell values via `formatCellValue`
(`client/src/core/cell-format.js`), which is NOT derived-aware: it reads `att.options`
and `att.number`, but a derived (calculated) column's presentation (select labels,
number decimals/separators/currency prefix+suffix) lives on `att.derived.options` and
is only surfaced at runtime as `resolveDerivedCell().options`.

**Why:** The table view formats derived cells through `appendDerivedCellInput`
(`client/src/views/derived-cell.js`) → `createInputForType(type, value, ..., result.options)`,
passing the derived options as `presentationOpts`. The card view does NOT use that path,
so without explicit handling a derived select shows the raw option key and a derived
number shows the unformatted value — in BOTH the visible value and the hover tooltip.

**How to apply:** When touching card-view cell rendering for derived columns, capture
`derivedResult.options` and format select via `resolveOptionsForDisplay` and number via
`formatNumberValue` over `{ ...getNumberConfig(att), ...derivedOptions }`. Keep the
visible value and the title/tooltip in lockstep. Non-derived cells stay on
`formatCellValue` / `getColumnOptions`.
