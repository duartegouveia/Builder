---
name: Hierarchy circular-reference guard
description: Where/how circular parents are prevented in Relation Builder hierarchies, and the gap left.
---

# Hierarchy cycle prevention

The Relation Builder lets a row point at a "parent" via `rel_options.hierarchy_column`
(child stores the parent's ID in that column). Traversal code in
`client/src/core/hierarchy.js` was already cycle-*safe* (visited/seen Sets) but nothing
stopped a user from *creating* a cycle.

**Decision:** enforcement lives at the inline-edit commit path only. A reusable
`wouldCreateHierarchyCycle(st, itemId, candidateParentValue)` in `hierarchy.js`
(reuses `getAllDescendantValues`, which already includes the root id in its returned Set)
is called by a `guardHierarchyCycle` wrapper at the two inline-edit `change` handlers in
`relation-builder.js`. On a cycle it reverts the input and shows
`relation.hierarchy.cycle_error`.

**Why:** broader plan item "Atributos com variantes" calls for validation rules that
"evitar circularidades" when choosing a parent.

**Picker path now guarded too:** `cell-renderers.js` has `guardAssocHierarchyCycle(st, colIdx, row, candidateValue)`
(mirrors `guardHierarchyCycle`), wired via the new `wouldCreateHierarchyCycle` dep in `setCellRendererDeps`.
It runs only when `st.columnNames[colIdx] === rel_options.hierarchy_column`, and is called in both
`openAssociationSelect` onSelect and `performAssocAdd` ('one' mode) onSelect before `addAssociationBidirectional`.
Uses `row[0]` as the row id (consistent with how association code derives `myRowId`).

**Picker now also hides invalid options up front:** `openSelectOneDialog` accepts an `excludeIds` Set
that filters those ids out of the cloned `relCopy.items` before rendering (note relation `columns` is an
object keyed by name, not an array). `cell-renderers.js` computes the set via
`getHierarchyParentExcludeIds(st, colIdx, row)` = `getAllDescendantValues(st, row[0])` (inclusive of the
row itself), returning null when colIdx isn't the hierarchy column. Wired in both `openAssociationSelect`
and `performAssocAdd` ('one'). `guardAssocHierarchyCycle` stays as the post-select safety net.

**Still open:** Select-many association path (rebuildAssociations) is unguarded, but hierarchy parents are
cardinality_max=1 so that path doesn't apply to single-parent hierarchies.

**is_a (entity-level inheritance) picker guard now too:** distinct from hierarchy_column. `cell-renderers.js`
has `guardAssocIsACycle(st, colIdx, counterpartName)` mirroring the hierarchy guard but checking
`wouldCreateIsACycle(childEntity=st.relation.name, parentEntity=counterpartName)` (the association's
counterpart entity IS the proposed is_a parent — so the check is per-counterpart, NOT per-selected-id).
Only fires when `st.columnNames[colIdx] === (rel_options.is_a_column||'is_a')` and `rel_options.show_is_a`.
Wired into openAssociationSelect + performAssocAdd('one') onSelect, and rebuildAssociations (clears the
whole batch on a cyclic counterpart). Reuses toast key `relation.structure.is_a_cycle_parent`.
`wouldCreateIsACycle` injected as a new cell-renderer dep from inheritance.js. NOTE: getIsAChain reads the
parent from `is_a_parent`/column `default_value`, never per-row cell values — so the guard checks the two
entities' existing config, independent of which counterpart row is picked.
