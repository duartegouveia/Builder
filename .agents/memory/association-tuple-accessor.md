---
name: Association/pointer tuple accessor
description: Always read [id,entity,foreign_key] tuple fields through the shared accessor, never by literal index
---

Association AND pointer values are both relation objects whose rows are the
tuple `[id, entity, foreign_key]` (a 4-col variant inserts `counterpart_attribute`
before `foreign_key`). Pointer relations (`createEmptyPointerRelation`) declare the
exact same `{id, entity, foreign_key}` columns as associations.

**Rule:** read those fields via the shared accessors in `core/associations.js`
(`getAssociationForeignKey(row, rel)`, `getAssociationEntity(row, rel)`,
`getAssociationColumnIndices(rel)`) — for pointers too. Never hardcode
`items[0][2]` / `items[0][1]`.

**Why:** the literal index silently breaks if a column is added/reordered (the
old `getHierarchyParentId` even documented this fragility). The accessors resolve
by column name and fall back to last-element only when names are absent.

**How to apply:** any new code that pulls a foreign key or entity out of an
association/pointer cell value should call the accessor. `core/associations.js`
only imports `schema-validation.js`, so importing these into other core/ui
modules (hierarchy, lookups, lesson-panel) introduces no import cycle.
