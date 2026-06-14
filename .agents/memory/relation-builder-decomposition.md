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
relation-builder.js: ~7.4k → ~3.5k lines. Then the nested-instance table group
(the legacy `*WithState` variants — `attachTableEventListenersWithState` +
`handleSortWithState`/`toggleSelectAllWithState`/`updateHeaderCheckboxWithState`/
`renderPaginationWithState`/`updateRelationFromInputWithState`/`getSortIndicatorWithState`/
`createInputForTypeWithState`/`askAIWithState` — plus `showColumnMenuForInstance`,
`showRowMenuForInstance`, `guardHierarchyCycle`, `formatValueForDisplay`) →
`views/table-instance.js` (5 injected host deps via `setTableInstanceDeps`:
`el`, `getCurrentPageIndices`, `isCardinalityMaxReached`, `shouldShowHierarchy`,
`showStatisticsPanelForInstance`; rest imported directly). `guardHierarchyCycle` +
`showRowMenuForInstance` import back so the existing `setTableEventsDeps` wiring keeps
working. Most of the `*WithState` set is legacy/near-dead (only invoked by
`attachTableEventListenersWithState`, which itself has no live caller) — extracted as a
cohesive unit, not deleted, to preserve zero behavior change. relation-builder.js: ~3.4k → ~2.8k.

Then the row-selection/bulk-removal group (`updateHeaderCheckbox`, `toggleSelectAll`,
`invertSelection`, `removeSelectedRows`, `restoreRemovedRows`, `removeUnselectedRows`,
`restoreItemsSnapshot`) → `views/row-selection.js` (3 injected host deps via
`setRowSelectionDeps`: `el`, `getCurrentPageIndices`, `updateJsonOutput`; rest imported).
And the keyboard-help tooltip group (`showKeyboardHelpTooltip`, `hideKeyboardHelpTooltip` +
its module-level `keyboardHelpTooltipEl`) → `ui/keyboard-help-tooltip.js` — fully
self-contained (only `window.t` + DOM), **no injection needed**. `t`/`tf` are `window`
globals, so extracted modules define a local `function t(key){return window.t?window.t(key):key;}`
wrapper rather than importing. relation-builder.js: ~2.8k → ~2.59k lines.

Then the global view render/dispatch group (`renderViewTabs`, `getEffectiveAlwaysVisibleOptions`,
`switchView`, and the thin per-view dispatchers `renderCards`/`renderPivot`/`renderCorrelation`/
`renderAnalysis`/`renderAI`/`renderSaved`) → `views/view-render.js` (5 injected host deps via
`setViewRenderDeps`: callables `el`/`elMain`/`elAllMain` + value objects `VIEW_DISPLAY_NAMES`/
`VIEW_TAB_ICONS`; everything else imported). Re-import `renderViewTabs`/`switchView`/
`getEffectiveAlwaysVisibleOptions`/`renderAI`/`renderAnalysis`/`renderPivot`/`renderSaved` so the
`setInitDeps` (renderViewTabs) and `setRelationInstanceDeps` (the rest + VIEW_* objects) wiring keeps
working. `renderCards`/`renderCorrelation` had NO call sites in relation-builder — left exported but
not imported back. `VIEW_DISPLAY_NAMES`/`VIEW_TAB_ICONS` stay defined in relation-builder (still passed
to relation-instance) and are injected into view-render. relation-builder.js: ~2.59k → ~2.19k lines.

**Note:** the task brief's other suggested candidate `renderGroupByPanel` was already
extracted earlier to `ui/group-by-panel.js`; don't re-extract it.
`createEditInputHtml` (~145 lines, needs many cell-editor deps) remains a future candidate.
Real `npm test` count is 1813 (grows over time). The project build is `npm run build`
(`tsx script/build.ts`); `npx vite build` works for verification but is slow on transform
(~16s) and emits harmless "can't be bundled without type=module" warnings for legacy script tags.

**Tip:** extract *contiguous* cohesive blocks. Re-grep `^function NAME`/next-top-level-decl
before each cut — top-level `setXxxDeps({...})` statements are interleaved between function
defs, so a range can silently include them and pollute the dep classification.
