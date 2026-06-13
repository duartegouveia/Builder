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

**Largest remaining monoliths** if continuing: `init()` (~1.5k lines, app bootstrap),
`renderTable()` (~680), `initRelationInstance()` (~700), `formatCellValue()` (~550).
