---
name: View-state decoupling (uiState vs persisted default)
description: How live view state relates to the persisted default in Relation Builder, and how "save view as default" works.
---

# Live view vs persisted default view

The five view-defining fields — `sortCriteria`, `filters`, `formatting`,
`groupByColumns`, `columns_visible` — live in TWO places with DISTINCT roles:

- **Live view** = `rel_options.uiState.*` — the single source of truth for the
  view the user is currently looking at. Getters (`getSortCriteria`, etc.) read
  ONLY here. Setters write ONLY here. `uiState` is transient: serialization
  (`data/schema.js`) always excludes it.
- **Persisted default** = top-level `rel_options.*` (on both the instance
  `st.rel_options` and the persisted `st.relation.rel_options`). This is what
  serialization writes out, and what `initializeUiState` seeds `uiState` from on
  load. So a relation opens with its saved default view.

**Rule:** changing the view (sort/filter/format/group/columns) writes only to
`uiState`. It does NOT touch the persisted default. To make the current view the
new default you must call `saveCurrentViewAsDefault(st)` (state.js), which copies
the five fields uiState → both top-level channels. The user triggers this via the
"Save View as Default" always-visible toolbar action (added centrally in
`initRelationInstance` for non-nested relations; rendered through advanced-search
`getOperationsMap`/`handleAlwaysVisibleAction`).

**Why:** the old setters did a "triple-write" (uiState + both top-level copies),
silently baking every ephemeral view change into the persisted definition and
risking desync. Decoupling makes view persistence explicit. The single allowed
visible behavior change: view is no longer auto-saved on every change.

**How to apply / gotchas:**
- Never read the top-level `rel_options.<field>` as a LIVE value — use the
  getters / `uiState`. Top-level is the default only.
- Build-time code that sets defaults on a fresh relation DATA object (e.g.
  `core/associations.js` build of association/display relations) writes top-level;
  `initializeUiState` then seeds it into uiState (only when uiState lacks it).
- Live rebuilds of a display relation (e.g. `syncAssociationDisplay`) must write
  `columns_visible` into `nestedSt.rel_options.uiState` (the live channel), not
  just top-level, or the live view won't reflect it.
- `views/ai.js` history reset operates on `clonedData.rel_options.uiState`.
