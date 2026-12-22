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

**Delete rule (shared-record protection):** `deleteVirtualRecord` removes a source
record only when NO other virtual row still references it — for EVERY segment,
including the base (segment 0). Shared records (base or related) are disassociated
(kept), so surviving rows never dangle. (The old "segment 0 always deleted" rule was
dropped because it left other rows pointing at a deleted base record.)

**Editability/provenance rules:** id, derived/expression, complex-type, and
source-readonly columns are read-only; any group-by op marks the WHOLE virtual
relation read-only (provenance lost). Unmatched (left/right join) cells are
read-only because they have no source record. Shared-record edits mirror across
all virtual rows referencing that record and warn with the affected count.

**Create new vs use-existing (unified third param):** `createVirtualRecord(rel,
virtualRow, segmentChoices)` resolves each segment per `segmentChoices[segmentId]`:
`{ mode:'existing', recordId }` links to a record chosen in the new-record form;
`{ mode:'match', matchColIdx, update? }` (or a bare number = link-only) matches an
existing record by that source column's imported value (file import) — a miss/empty
value creates. Missing entry = create new. The link step never mutates existing
records (join column written only on the newly-created side). With `update:true`
(upsert) the matched record's OTHER mapped editable cols are overwritten from the
imported row (skips id + the match key; only non-null values, so unmapped cols stay
intact), then stamped + logged as `virtual_update` so diff-based sync picks it up;
result carries `updatedCount` and per-created `updated` flag. `created[]` is built in segment order, so
`created[segmentId]` (not relationName lookup) keys linking + composite assembly —
handles self-joins. `created[]` carry `existing` (true for either existing path)
and `matched` (true only for column-match) flags; return adds newCount/
existingCount/matchedCount. UI: new-record form gets a per-segment chooser panel
(`buildVirtualSegmentChoicePanel` in row-operations, "use existing" disables that
segment's fields via `data-field-col`); import dialog builds per-segment match
selectors from `_virtual.colProv` editable cols.

**UI hooks:** open button lives in advanced-search action row; inline edit
(`updateRelationFromInput`), edit dialog save, new dialog `saveRecord`, and
delete dialog in `row-operations.js` all branch on `isVirtualRelation`. File
import (`data/import.js` confirm handler) also branches: for join relations it
routes each mapped row through `createVirtualRecord` instead of pushing to
`items`, and `buildMapping` hides read-only columns + annotates options with the
source entity name. Both reach the write-back via `window._rb` (service-locator),
not direct imports.

**Join-key consistency on edit:** editing a cell the join was built on used to
desync the linked record (FK column left stale → join silently stops matching).
`writeBackVirtualCell` now cascades the new value into the paired join column on
every linked counterpart record (`getVirtualJoinKeyLinks` maps a vcol to its
paired vcol; join `onColumns` left = a virtual col idx directly, right = a SOURCE
col idx looked up in colProv). Cascade is symmetric (either side keeps the join
valid) but renames the counterpart, so surface it. If the paired col isn't
editable (id/derived/readonly) it can't cascade → result `joinKeyBroke:true` and
UI warns. Opts `{cascadeJoinKeys:false}` suppresses. `describeVirtualJoinKeyEdit`
is the pure pre-write inspector. Cascade logs `virtual_writeback` with
`joinKeyCascade:true`.

**Confirm-before-cascade (UX gate):** a join-key edit must ASK first, not silently
cascade. Both write paths in row-operations (`updateRelationFromInput` inline, and
the edit-dialog save) call `describeVirtualJoinKeyEdit` and, when `isJoinKey`, open
`showJoinKeyEditChoiceDialog` (3-way: cascade / proceed-without-cascading=break /
cancel; break-only + cancel when `cascadable:false`). The dialog defers the actual
write behind its callbacks; cancel must restore (inline: re-render; dialog: restore
originalRow + lookupRestores then re-render). The dialog save consolidates several
changed join-key cols into one prompt via `combineJoinKeyInfos`. **Gotcha for tests:**
number cells round-trip through a typed-cell `{error,input,value}` object, so a
non-join-key write-back assertion must unwrap `.value`.

**Overwrite warning (import upsert):** `previewVirtualUpdate(rel, virtualRow,
segmentChoices)` is a pure, no-mutation twin of the `{mode:'match',update:true}`
branch — same skip rules (id, match key, null/unmapped, equal values) — returning
`[{relationName, recordId, changes:[{column,old,new}]}]`. Import's join flow exposes
`previewUpdates(prepared)` (de-dupes by relationName+recordId); `finalizeImport`
gates `commitImport` behind a per-field diff confirm dialog when updates exist. Keep
the two branches' skip rules in lockstep or the preview will mis-count.

**ID-less record identity:** source relations without an id column would collapse
every record to `recordId=null`, so deselecting one in the overwrite dialog spared
them all. `recordOverwriteId(idIdx,row,rowIdx)` is the single identity source for the
allowlist — id value when present, else `'@idx:'+sourceItemsIndex`. previewVirtualUpdate
and createVirtualRecord's upsert branch BOTH call it (both now use `findIndex` to get
the index), so preview and write-back agree. The index is stable across a batch
because import only mutates-in-place + appends (never reorders/deletes). The `@idx:`
prefix is NUL-free (survives the dialog's data-testid/innerHTML round-trip) and only
used when there's no id column at all (no collision with real ids).

**Advanced search vs virtual results:** Keep the left schema throughout a search, even after matching or HAVING. Only virtual joins accumulate fields. **Why:** the requested semantics select original rows (plus union working rows), not SQL projections. **How to apply:** validate new steps against the result they actually consume; never give a union-only row the base record's write-back identity.
