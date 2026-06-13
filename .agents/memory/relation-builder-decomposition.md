---
name: Relation Builder decomposition
description: How to safely keep splitting the giant client/src/relation-builder.js entry module into smaller modules.
---

# Relation Builder decomposition

`client/src/relation-builder.js` is the **entry module** — it has no `export`s; every
other module gets shared helpers through `setXxxDeps({...})` injection blocks, not by
importing from relation-builder.

**Safe extraction recipe (zero call-site churn):**
1. Move a cohesive group of functions into a new module under `core/`, `ui/`, or `views/`.
2. Re-import them back into relation-builder with the **identical names**.
3. Because names are unchanged, every existing call site *and* every `setXxxDeps` block
   that passes the function keeps working untouched — they now reference the imported binding.

**Dependency tiers:**
- Pure DOM / no state → no injection (e.g. `ui/dialogs.js`).
- Needs only importable helpers (`getAtt`, `escapeHtml`, constants, `window.t`/`window.currentLang`)
  → import directly, still no injection (e.g. `core/attribute-display.js`).
- Needs host-owned helpers that live in relation-builder (e.g. `elMain`) → add a small
  `setXxxDeps` and a wrapper, same as `views/agenda.js` (`elMain`, `numericToGregorianDisplay`).

**Why:** automated tests are disabled this session, so byte-identical moves + `vite build`
(catches import/bundle errors across the whole graph) + clean console load are the verification.

**Value (non-function) deps need a different injection shape.** Wrapper functions
(`function f(...a){return _deps.f(...a);}`) only work for callable deps. For host-owned
*objects* that the body reads as bare identifiers (e.g. `all_entities`, `VIEW_TAB_ICONS`,
`VIEW_DISPLAY_NAMES`), declare module-level `let name;` and assign them inside the
`setXxxDeps` body (`name = d.name;`). Safe **only** because these are `const` objects
mutated in place — never reassigned — so the captured reference stays current. If a host
value is a reassignable `let` (e.g. lazy-loaded), injecting its reference would go stale;
check for reassignment first.

**`vite build` does NOT catch missing injected deps** (they fail only at runtime). Verify
each extraction with: build + `npm test` (117) + app screenshot/console + a property-aware
static audit (regex `(?<![.\w$?])IDENT\s*\(` over the new module, subtracting imports /
injected names / locals / globals) — remaining hits are always comment/string words, never
real free calls. The naive `\bIDENT\b` audit yields false positives from property accesses
(`mod.ALL_SCHEMA_ENTITIES`) and JSDoc/template-string words; always exclude `.`-prefixed.

**Extracted so far (this line of work):** `formatCellValue`→`core/cell-format.js`;
`renderTable`→`views/table.js` (15 injected fns); `initRelationInstance` +
`initInstanceEventListeners` (kept unexported, internal-only) + `switchViewForInstance`
→`views/relation-instance.js` (13 fns + 3 value objects); `init()`→`app-init.js`
(6 fns + `all_entities`; placed at `client/src/` root so the ~30 import paths stay
identical). Table event/pagination group (`renderPagination`, `syncFooterColumnWidths`,
`addLongPressSupport` + its `longPressJustTriggered` flag, `attachTableEventListeners`)
→`views/table-events.js` (10 injected host deps via `setTableEventsDeps`; rest imported
directly). Note: `addLongPressSupport`'s module-level flag moved with it — re-export an
`isLongPressJustTriggered()` getter and import it back for the `setColumnMenuDeps` wiring.
relation-builder.js: ~7.4k → ~3.5k lines.

**Tip:** extract *contiguous* cohesive blocks. Re-grep `^function NAME`/next-top-level-decl
before each cut — top-level `setXxxDeps({...})` statements are interleaved between function
defs, so a range can silently include them and pollute the dep classification.
