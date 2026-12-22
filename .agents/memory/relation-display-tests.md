---
name: Relation Builder display-logic tests
description: How to unit-test the cell/table/instance render path (jsdom + dep-injection stubs).
---

# Testing the Relation Builder display path

The read/display modules can't run under the lightweight `tests/helpers/fake-dom.js`
because `escapeHtml` (core/utils.js) builds a real throwaway element. Use a single
ambient **jsdom** window per file instead (jsdom is a devDep, already used by other tests).

**Why:** these modules touch real DOM APIs (innerHTML parsing, classList, style,
MutationObserver, localStorage) that the el()-based fake doesn't fully emulate.

**How to apply:**
- Set `global.window/document` from jsdom. For relation-instance also set
  `Node`, `HTMLElement`, `MutationObserver`, `global.localStorage` (needs jsdom
  `url:'http://localhost/'` option), and `requestAnimationFrame=()=>0` (skips
  post-insert height calc that needs layout).
- `t`/`tf` are bare globals the markup reaches for — set `globalThis.t/tf` AND
  `window.t/tf` (clustering.js reads `window.t`).
- `table.js`: inject all 15 host fns via `setTableDeps`. Make every column/row
  visible (`getVisibleColumnIndices`/`getCurrentPageIndices` map indices),
  `shouldShowHierarchy:()=>false`, wiring fns no-op. `renderTable` swallows
  errors in try/catch, so assert on produced DOM, not throws.
- `relation-instance.js`: inject 13 fns + `VIEW_DISPLAY_NAMES/VIEW_TAB_ICONS/all_entities`
  via `setRelationInstanceDeps`. Pass `all_entities:{}` to skip schema validation.
  `initRelationInstance` calls `stripBase64FromFileColumns` (clustering.js) so also
  call `setClusteringDeps({resolveColumnKind})`. Configure views as **Table+Pivot**:
  Pivot's renderer is an injected dep (stubbable to a no-op), while Cards/Structure/
  Agenda renderers are hard imports that drag in unrelated wiring.
- Reset `document.body.innerHTML=''` between cases — duplicate ids like
  `#relation-pagination` accumulate across renders and shadow scoped lookups.
- DOM gotcha: a node has one parent; appending a wrapped child to body too moves
  it out of the wrapper.

For regressions crossing the main and instance navigation paths, simulate the main
host's shallow state copy **before** interacting with the instance.
**Why:** replacing metadata arrays (e.g. adding a formula) can leave the host
snapshot stale; copying after the edit or testing only one dispatcher hides this.
**How to apply:** mount a real instance, mirror its state once, edit through its
tabs, then navigate with the global dispatcher. Place a nested instance *before*
the owner's view so an unscoped first-match query cannot pass by accident.
