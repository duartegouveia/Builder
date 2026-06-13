---
name: Demo rows use negative local ids
description: Why generated demo rows get negative ids and how that ties into sync's isLocalId.
---

Top-level demo rows from `generateDemoDataForEntity` (client/src/core/demo.js)
are assigned NEGATIVE ids (the `getNextNegativeId` convention), not positive
auto-increment ones.

**Why:** the Sincronizar diff (`recomputeRelation` in
client/src/data/sync-pending.js) folds any unseen POSITIVE-id row into its
baseline as already-server data, so positive-id demo rows never surfaced as
pending CREATE ops. Negative ids flow through the create path so generated rows
(with their forward links) sync.

**How to apply:**
- `isLocalId` only treats a NUMBER `< 0` (or null) as local — a string `"-1"`
  is NOT local. So demo row ids must be stored as numbers, not strings.
- Assign the id up front (before the column loop) so association/bundle
  reciprocal mirroring reads the correct owning-row id regardless of column order.
- `idCounter` (positive) is reserved for nested member ids inside bundle/
  nested-relation cells; don't reuse it for the top-level row id.
- The positive-id baseline-absorption branch in sync-pending.js stays — it's for
  genuine server-loaded rows.
