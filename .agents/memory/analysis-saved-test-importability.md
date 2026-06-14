---
name: Analysis/saved view modules are node-importable
description: Which Relation Builder view modules can be unit-tested under node --test without jsdom, and the gotchas.
---

# Analysis / saved-views unit testing

`client/src/views/saved.js`, `client/src/views/pivot.js`, and `client/src/views/clustering.js` import cleanly under plain `node --test` (no jsdom needed) for their *pure* logic:

- **pivot.js / clustering.js** are fully dependency-injected (`setPivotDeps` / `setClusteringDeps`) and import nothing at module load — `seriesColor` (exported) and `CHART_COLORS` test directly. `clusterColor` is **not exported**; it shares the identical golden-angle extension as `seriesColor`, so testing `seriesColor` covers the pattern.
- **saved.js** imports only `core/state.js` + `core/constants.js`. `constants.js` lists CSS file*names* as plain string literals (not `import './x.css'`), so it does not break node import.

**Gotchas for saved.js tests:**
- It reads `window.t` / `window.tf` *at call time* and resolves the date locale from `window.currentLang` — set a minimal `global.window = { currentLang, t, tf }` in `beforeEach`. With `window.tf` undefined, `tf()` returns the bare key, so toast assertions can match the message key directly; have `tf` echo its `vars` if you need to inspect interpolated values (e.g. the records-snapshot `{when}` timestamp).
- `restoreSavedSnapshot` needs deps via `setSavedDeps({ showToast, applyFilters, applySorting, switchView })`; with `st.container = null` it takes the `_deps.switchView` path.
- Snapshot semantics to assert: a **records** restore fires a `'warning'` toast (`relation.toast.records_snapshot_restored`, stale-data); a **format-only** restore fires an `'info'` toast (`relation.toast.format_restored`) and no warning; **log** fires `relation.toast.log_restored`. Legacy `type:'both'` entries still carry records and warn.
