---
name: Virtual (editable join) relations
description: How advanced-search joins become first-class editable relations that write back to source relations.
---

# Virtual relations (editable joins)

`client/src/core/virtual-relations.js` builds a composite relation from an
advanced-search pipeline containing a join. The relation carries a `_virtual`
marker holding per-column/per-cell provenance; it stores NO own data.

**Why deps-injection (`setVirtualRelationsDeps`):** the module must reach heavy
relation-builder helpers (getAllEntities, resolveAttColumns, renderTable,
recomputeRelation, executePipelineOp) without importing relation-builder, which
would create an import cycle. It statically imports only leaves (audit, utils,
state). Keep new heavy needs going through `_deps`.

**Write-back model:** edits mutate the SOURCE relation's `items` array (looked up
by id in the entity registry). Sync is diff-based, so mutating an open source
relation's items is enough for it to be picked up. `sync-pending.recomputeRelation`
MUST early-return for `relation._virtual` or the virtual relation itself would
generate spurious pending ops (it gets registered like any open instance).

**Editability/provenance rules:** id, derived/expression, complex-type, and
source-readonly columns are read-only; any group-by op marks the WHOLE virtual
relation read-only (provenance lost). Unmatched (left/right join) cells are
read-only because they have no source record. Shared-record edits mirror across
all virtual rows referencing that record and warn with the affected count.

**UI hooks:** open button lives in advanced-search action row; inline edit
(`updateRelationFromInput`), edit dialog save, new dialog `saveRecord`, and
delete dialog in `row-operations.js` all branch on `isVirtualRelation`. File
import (`data/import.js` confirm handler) also branches: for join relations it
routes each mapped row through `createVirtualRecord` instead of pushing to
`items`, and `buildMapping` hides read-only columns + annotates options with the
source entity name. Both reach the write-back via `window._rb` (service-locator),
not direct imports.
