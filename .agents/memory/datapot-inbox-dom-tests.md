---
name: DataPot inbox jsdom tests
description: How to drive the pending-decisions inbox UI under node --test without hanging or false badge asserts.
---
The pending-decisions inbox (`client/src/ui/datapot-inbox.js`) reads the singleton
datapot op-log registry (via `getRelationDatapotLog`) and walks the global
`relationsRegistry`, so to test it: register a relation with a unique `uid`, seed a
subjective `set` op (actors_saying incl. the current user as a non-registrar), set
`window.currentUser`, then open the panel by clicking `#datapot-inbox-btn`.

**`initDatapotInbox` installs `setInterval(refreshBadge, 2000)`** — under `node --test`
a live interval keeps the process alive forever (suite hangs). Stub `global.setInterval`
to a no-op *before* importing/initing the module; the panel still refreshes its badge
synchronously through `afterMutation`.

**The header count badge only updates on a mutation**, not on open: `openPanel`→`renderPanel`
skips `refreshBadge`. So assert pre-action counts via the exported `getInboxCount()`, and
only assert the `.dpi-badge` text/hidden state *after* an accept/reject/belief/justified action.

**Deciding removes the item from your own inbox**: `collectInboxItems` filters out ops where
`decisions[me] !== 'pending'`, so after the current user accepts/rejects, that item disappears
on re-render regardless of others — assert it's gone (or the empty state), not a changed tally.
Belief/justification submissions are NOT decisions, so the item stays and its section re-renders.
