---
name: Server store durability (Postgres swap)
description: How the isolated server/* stores move from in-memory to Drizzle/Postgres, and why sync resists the swap.
---

# Isolated server stores → Drizzle/Postgres

The `server/{decks,progress,feedback,sync}/` folders are deliberately isolated so
the persistence backend only touches one folder at a time. `decks`, `progress`
and `feedback` are durable (Drizzle/Postgres via `server/db.js`); `sync` is still
in-memory.

**The swap recipe** (decks is the template): add a table in `shared/schema.js`,
rewrite the store's functions to `async` Drizzle queries (upsert via
`.onConflictDoUpdate`, auto-id via `integer().generatedAlwaysAsIdentity()` +
`.returning()`), and make the matching `router.js` handlers `async`/`await` with
try/catch → 500. Test-helper resets (`reset*Storage`) must `if (process.env.NODE_ENV === 'production') return;` before `db.delete()`. After editing the schema run `npm run db:push`.

**Why sync stayed in-memory:**
1. `tests/demo-reciprocal-sync-pending.test.js` calls `ingestBatch()` and
   `resetSyncStorage()` **synchronously** and reads the return value directly —
   making them async breaks that contract.
2. Per `replit.md`, pending-sync state is recomputed client-side by diffing each
   open relation against the last successful-sync snapshot in `localStorage`. The
   server op-log is a recomputable mirror, not authoritative user data — so its
   durability value is low compared to lesson progress (genuinely user data).

**How to apply:** if asked to make sync durable, you must also convert ingestBatch
to async and update that demo test to await, or use a load-at-startup +
async write-through scheme that keeps ingestBatch synchronous.

**Test baseline (June 2026):** the full suite has 4 unrelated pre-existing
failures — `demo-distribution-range-warning-ui`, `import-flow-warnings` (×2),
`validate-page-render`. Don't chase these when validating storage work.
