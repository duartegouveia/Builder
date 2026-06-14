---
name: Spreadsheet custom Excel functions & view-default persistence
description: How to add modern Excel functions to the spreadsheet engine and persist spreadsheet view state as default.
---

# Custom Excel functions
- `fast-formula-parser` ships ~280 functions but is MISSING several modern ones: XLOOKUP, XMATCH, MATCH, SWITCH, TEXTJOIN, SUMIFS, FILTER. (VLOOKUP/HLOOKUP/INDEX/IFS/IFERROR exist.)
- Register missing ones as custom functions via the FormulaParser config: `new FormulaParser({ functions: {...}, onCell, onRange })`.
- The library exports ONLY `FormulaParser` (module.exports), but `index.js` does `Object.assign(FormulaParser, { FormulaError, ...require('./formulas/helpers') })`, so the coercion helpers are static props: `FormulaParser.FormulaHelpers` (H.accept), `FormulaParser.Types`, `FormulaParser.FormulaError`.
- Custom fn args arrive as value descriptors; coerce with `H.accept(arg)`, `H.accept(arg, Types.NUMBER)`, or `H.accept(arg, Types.ARRAY, undefined, false)` (ranges → 2D arrays, like VLOOKUP tableArray). Wrap array-accept in try/catch and fall back to a scalar accept for functions that take either.
- Implemented in `client/src/core/spreadsheet-engine.js` `getCustomFunctions()` (memoized), wired in `getParser()`.

**Why:** review rejected the task because XLOOKUP threw "Function XLOOKUP is not implemented".

# View-state persistence as default
- `saveCurrentViewAsDefault(st)` (state.js) is the ONLY uiState→persisted-default bridge. It copies a hardcoded `fields` allowlist from live uiState to `st.rel_options` (and `st.relation.rel_options`).
- Any new persisted uiState slot (e.g. spreadsheet `ssFormats`, `ssRowHeights`) MUST be added to that `fields` array or "save view as default" silently drops it — being in DEFAULT_UI_STATE / serializeUiState is not enough.
