---
name: Reciprocal FK remap on create-ack
description: Two-way association back-links must have their foreign keys remapped when the source row's negative localId becomes a serverId on sync.
---

# Reciprocal back-link FK remap on create-ack

When a new/unsaved row (negative localId, manual or demo-generated) participates in a
bidirectional association, the mirrored back-link on the OTHER record stores the
source row's **negative localId** as its `foreign_key`.

On sync ack, `applyAcks` (client/src/data/sync-pending.js) remaps the source row's own
id column localId→serverId. It must ALSO scan every relation in `relationsRegistry` for
association/pointer cells whose `entity === sourceEntityName` and whose `foreign_key`
matches the old localId, and remap those FKs to the serverId — otherwise the back-link
on the target is left pointing at a stale negative id and the link is one-directional
after save.

**Why:** the remap only fixed the row's own id, never the FKs other records used to point
back at it.

**How to apply:** the remap mutates target cells in place; because the target's sync
baseline still holds the old FK, the corrected back-link re-surfaces as a pending UPDATE
and propagates to the server on the next sync. Detection is by `pot==='relation'` cell
with `entity`+`foreign_key` columns. Current scan is **top-level cells only** — associations
buried inside bundles/groups are NOT yet walked (separate concern).
