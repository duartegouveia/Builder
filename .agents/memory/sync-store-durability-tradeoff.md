---
name: Sync op-log store durability
description: Why the relation sync op-log store stays synchronous in-memory with async write-through instead of going fully async like the other Postgres stores.
---

# Sync op-log store (server/sync/) durability

The relation sync op-log is now durable in Postgres, but unlike decks/progress/
feedback it is NOT a plain async Drizzle store. It is **synchronous in-memory
authoritative + serialized async write-through + startup hydration**.

**Why synchronous (not async):**
- Multiple sibling test files exercise the sync store (the demo-reciprocal /
  demo-bundle / demo-nested-bundle "...persists it on the server module" tests),
  and `node --test` runs test files in **separate parallel processes**.
- The old in-memory store was naturally process-isolated. Converting it to a
  shared Postgres table made one file's `resetSyncStorage()` (a full-table
  delete) wipe another file's rows mid-test → flaky cross-process failures
  ("Cannot read properties of undefined (reading 'updated')").
- Keeping the in-memory Map/Set state authoritative and process-local preserves
  that isolation: tests read memory, never the shared DB, so parallelism is safe.
  It also keeps `ingestBatch`/`resetSyncStorage` synchronous, which several tests
  and the router rely on (no `await` churn).

**Write-ordering hazard (important):** fire-and-forget upserts/deletes against
the connection pool are NOT ordered. A `resetSyncStorage` delete could resolve
*after* a later ingest's upsert and silently wipe fresh data. All persistence
(upserts AND the reset delete) is therefore funneled through a single serialized
promise chain (`enqueueWrite`); work is enqueued synchronously in call order so
it executes in that order. `serializeBucket` snapshots the bucket at call time
because the live Map keeps mutating. `flushSyncWrites()` awaits the chain (for
graceful shutdown / tests).

**Startup hydration:** `hydrateSyncStorage()` (awaited in `registerRoutes`)
reloads every bucket and restores the monotonic id sequences from the **max
persisted id** (max op `id`/`server_id`, max numeric record key) so server-
assigned ids never collide with old ones after a restart.

**Why this tradeoff is acceptable:** per replit.md the client recomputes pending
state by diffing each open relation against its localStorage snapshot, so the
server op-log is a recomputable mirror, not authoritative user data — a write
lost in a crash window is recovered on the next client sync.
