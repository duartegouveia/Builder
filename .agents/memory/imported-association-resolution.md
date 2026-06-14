---
name: Imported association resolution
description: How the data-import path turns picked counterpart ids into first-class association objects, and the ordering constraint that makes it work.
---

# Imported association resolution

The regular import path converts an association column's picked/typed counterpart
id (a plain string) into a proper association relation object via
`buildImportedAssociation(att, fk)` in `core/associations.js`, producing the same
3-tuple shape the edit form makes: `[localId, counterpartEntity, fk]`.

**Ordering constraint (why conversion happens at commit, not convert time):**
- Validation runs on the **raw id string** (the import dropdown value validates
  the same path a typed id does), so conversion must happen **after**
  `validateImportedRow`.
- Bidirectional counterpart sync needs the committed **row id**, which is only
  assigned at append time — so conversion + sync happen right after id assignment.

`resolveImportAssociationCells(st, row)` mutates the row in place and returns
per-column metadata; `syncImportedAssociations(...)` then calls the injected
`syncCounterpartAssociation` once per link (mirrors the new-row save path in
`ui/row-operations.js`). The sync hook is optional/DI so pure tests can skip it.

**Dual-path reminder:** like the rest of import, this lives in TWO places that
must both be touched — the pure `importRowsIntoRelation` and the dialog's
`buildRegularFlow.commit` (see [import-dual-path](import-dual-path.md)). The
dialog path pulls the sync hook from `_rb('syncCounterpartAssociation')`.

**Counterpart resolution:** single counterpart → use it (matches the edit form,
which always uses `counterparts[0]`). Multiple counterparts → pick the entity
whose items actually contain the id (import id carries no entity), falling back
to the first counterpart.

**Join/virtual path (now covered too):** the join import routes rows through
`createVirtualRecord` in `core/virtual-relations.js`, which does the same
id→association conversion (`convertImportedAssociationValue`) and a post-append
bidirectional sync (`syncImportedVirtualAssociations`, hook injected via
`setVirtualRelationsDeps({syncCounterpartAssociation})`). Conversion happens at
write-time (not before passing the row) so match/upsert diffing still compares
raw imported strings.

**The non-obvious gating:** association columns resolve to the read-only
`relation` kind, so they are NOT inline-editable in a virtual view and would be
filtered out of the join import everywhere (mapping dropdown, `computeJoinFields`,
the `createVirtualRecord` copy loops). To let an imported counterpart id through
WITHOUT making associations freely editable, `columnEditability` tags them
`importable:true` (editable stays false). Every import gate must check
`editable || importable`; every inline-edit/write-back gate stays `editable`-only.
Aggregated columns clear importable along with editable.
