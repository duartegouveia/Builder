---
name: Derived (calculated) field engine
description: How lookup/hierarchy/derived columns share one read-time calc path in the Relation Builder
---

# Derived field engine

`core/derived.js` is the unified read-time calc path. `resolveDerivedCell(st,rowIdx,colIdx)`
returns `{kind,value,type,error,readonly}` or `null` for non-derived columns so callers fall
back to the normal value path. It dispatches BOTH `lookup` and generic `derived` kinds, so
render sites should route through it instead of branching on `type === 'lookup'`.

**Why:** the task required lookups, hierarchy and derived to share ONE calc/recalc path and
to reuse mathjs (not duplicate `experiment-calc.js`, which is a standalone logic.html page).

**How to apply:**
- Derived columns are ALWAYS read-only and never write back. Errors are returned in `error`
  (never thrown) and surfaced inline in the cell (`.relation-cell-derived-error`), failing
  explicitly rather than silently.
- Two modes: `expression` (mathjs `evaluate`, scalar record fields + `record`/`records` in
  scope) and `function` (JS body via `new Function`, receives `ctx`/`context` with
  `{entity, field, record, records, relations, uiState}`).
- Optional cache (`att.derived.cache:true` + declared `dependencies.atts/relations`) keyed by
  a dependency signature; it only ever affects speed, never the result.
- Authoring is RBAC-gated via `canAuthorDerived()` (resource `feature/derived_authoring`,
  action `create`) because `new Function` is a code-execution vector.
- Render wiring lives in `relation-builder.js` (`appendDerivedCellInput` helper used at the
  table body cell, parent/expanded row, and header `displayType`) and `views/cards.js`.
  Header label uses `translateKind('derived:'+type)` → i18n key `relation.kind.derived`.
- DI: `setDerivedDeps({all_entities,getAtt,resolveLookupPath,isLookupAtt,getLookupConfig,
  resolveColumnKind,checkPermission,getUiState})` is injected from relation-builder.js.

**mathjs gotcha:** `length()` is NOT a built-in mathjs function (string length throws
"Undefined function length"). Use `size()` or do it in `function` mode with `String(x).length`.

**Authoring UI decision:** the self-serve derived-column config lives in the structure
column editor (`views/structure.js` `buildDerivedSection`), rendered only inside the `isAtt`
branch (so a plain column must be "Convert to Att" first). Enable/disable toggles
`attribute_kind` via `pending.att.attribute_kind` ONLY (never `pending.kind`).
**Why:** routing through `pending.kind` triggers the kind-conversion confirm dialog +
destructive data-value conversion; `applySingleStructureChange` `Object.assign`s `changes.att`
after the kind block, so the derived config wins cleanly without that path.
