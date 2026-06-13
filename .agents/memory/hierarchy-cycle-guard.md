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

**Gap / how to apply:** the association/att-lookup parent *picker* path (openAssociationSelect /
performAssocAdd) is NOT yet guarded — only plain inline text/int/select edits of the
hierarchy column are. Any future parent-selection UI must call `wouldCreateHierarchyCycle`
before committing.
