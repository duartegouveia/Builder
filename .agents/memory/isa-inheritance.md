---
name: IS-A inheritance in Relations
description: How IS-A (inheritance/specialization) is modeled and provisioned across entity Relations
---

# IS-A inheritance design

IS-A links a child entity Relation to one or more parent entity Relations. A record that
"is a" parent gets a row in EACH ancestor entity, all sharing one hidden `_instance_id`
guid column. Editing a child shows collapsible sections (one per ancestor/mixin, excluding
the current entity which the main form already edits) whose inputs save back to each
ancestor's own row matched by `_instance_id`.

**Key conventions:**
- `_instance_id` is a hidden guid att (all `visible_*` false), provisioned lazily — created
  on the relevant relations only when an IS-A record is created/edited, never pre-baked.
  Integrity emits an *info* (not warning) when it is absent.
- The is_a parent is read in priority order: `rel_options.is_a_parent` (entity name set via
  the Structure settings UI) → is_a column's `default_value` (att object) → string column
  value. `getCanBeChildren` returns the union of `rel_options.can_be_children` (explicit list
  on the parent) + scanned children (entities whose `is_a_parent`/is_a default_value point
  back). Config lives in `rel_options`: `show_is_a`, `is_a_column`, `can_be_column`,
  `is_a_parent`, `can_be_children`.
- Settings UI (`views/structure.js` IS-A section): toggle `show_is_a`, a parent-entity
  dropdown (blank = null) bound to `is_a_parent`, and a `can_be_children` checklist — both
  populated from `getAllEntities()` excluding self. Column-name text inputs remain as advanced.
  Integrity skips the "is_a column missing" warning when `is_a_parent` is set.
- The engine is data-driven and dependency-injected: `inheritance.js` exports take all
  collaborators via `setInheritanceDeps(...)` (incl. `all_entities`, `resolveAttColumns`,
  `getNextNegativeId`, `generateGuid`). No entity ships with `show_is_a:true` — it is a
  pure runtime/user configuration, so there are no source fixtures to test against.

**Why:** Modeling each ancestor as its own row (rather than flattening columns into the
child) keeps every entity independently queryable and lets a record gain/drop types
(specialize/generalize) without schema migration.

**Cycle guard:** `wouldCreateIsACycle(childName, parentName)` (inheritance.js) returns true when
parent===child or when childName is already in `getIsAChain(parentName)`. The structure-panel
rel-options Apply handler routes BOTH IS-A surfaces through it before writing: the `is_a_parent`
dropdown (`wouldCreateIsACycle(currentEntity, newParent)`) and each newly-added `can_be_children`
entry (`wouldCreateIsACycle(child, currentEntity)`, since can_be_children writes back the child's
is_a_parent via syncIsAInheritance). On a hit it toasts and `return`s — the whole Apply is blocked,
nothing is written. The runtime visited-set guard in getIsAChain still exists as a backstop but no
longer silently truncates user-saved loops.

**Delete sync:** Deleting a child does NOT auto-remove ancestor rows unless the delete flow
calls cascade. `cascadeUpDelete` (scans ALL entities incl. mixins) exists but was never wired
in. `cascadeDelete(st, instanceId, entityName, mode)` is the scoped one — walks only the is_a
ancestor chain; `mode:'delete'` removes matching ancestor rows, `mode:'detach'` clears their
`_instance_id`. `countLinkedAncestorRows` feeds the UI choice. row-operations single-delete
offers delete-only / cascade / detach; multi-delete cascades-delete by default. Integrity only
flags child→parent orphans (child with `_instance_id` missing a parent); never flag
parent-without-child (a base instance is legitimate).

**Cascade undo:** `cascadeDelete` returns a `restore` array (per affected entity: removed rows
with their original indices for `delete`, or row refs + cleared `instanceId` for `detach`).
`cascadeRestore(restoreEntries)` reverses it (re-inserts rows at original slots / re-sets
`_instance_id`). row-operations threads that payload into the delete toast's Undo closure so
undo brings back BOTH the primary row and the cascaded ancestor/mixin rows — single-delete
passes `res.restore` into `performDelete(cascadeRestoreData)`, multi-delete accumulates each
cascade's `res.restore` and passes the merged array to `restoreDeletedRows(st, removed, cascade)`.
Restore data is captured at delete time (closures), not recomputed, so it survives item mutation.

**How to apply / test:** The data-layer functions (`getIsAChain`, `ensureInstanceColumns`,
`cascadeUpCreate`, `cascadeDelete`, `countLinkedAncestorRows`, `cascadeDownCreate`,
`buildIsAEditPanel`, `saveIsAEditPanel`) can be exercised in plain Node by importing the module,
calling `setInheritanceDeps` with fake `all_entities`, and (for the panel) a tiny
`global.document` stub — no jsdom needed. `all_entities` entries may be either the entity state
(with `.relation`) or raw JSON; always resolve via `entry.relation || entry`.
