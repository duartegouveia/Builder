---
name: Manual row order & dual row menus
description: Dual storage for manual row order (Coluna_Order vs rel_options.manual_order) and two row-menu builders that must stay in sync
---

Manual row ordering is stored in `rel_options.order.Coluna_Order` (odd integers 1, 3, 5…) when that column exists, and otherwise in `rel_options.manual_order` (an ID sequence that `sync-pending.js` remaps on create-ack).

Row context menus are built in two places (`showRowOperationsMenu` in `client/src/ui/row-operations.js` and `showRowMenuForInstance` in `client/src/views/table-instance.js`).

**Why:** Storing `manual_order` at the top level of `rel_options` (rather than inside `rel_options.order`) avoids triggering `integrity.js`'s `order_column_missing` warning while still being preserved by `mergeRelOptions` and stripped when empty by `filterRelOptionsDefaults`. Both row-menu builders are invoked by different callers, so adding a line action to only one hides it in the other.

**How to apply:** Whenever adding or changing row-menu actions, update both menu builders (or unify them). Whenever touching manual row ordering or create-ack ID remapping, keep both storage modes (`Coluna_Order` and `manual_order`) consistent.
