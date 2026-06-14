---
name: node --test hangs from unclosed neon pool
description: Why `node --test tests/` hangs at the end and the canonical fix for DB-touching test files.
---

# `node --test tests/` hangs after the summary → unclosed neon Postgres pool

**Symptom:** the suite prints its full pass/fail summary but the parent runner never
exits because one spawned child process stays alive. Intermittent and load-dependent
(heavier under CPU contention from other running workflows).

**Root cause:** `server/db.js` creates a module-singleton `@neondatabase/serverless`
`Pool` over a WebSocket (`neonConfig.webSocketConstructor = ws`). Any test that
transitively imports a server module reaching `server/db.js` (e.g. `server/decks/*`,
`server/progress/*`, `server/feedback/*` storage) AND actually performs a query opens
a pooled connection. That idle connection keeps a `TCPSocketWrap` + `Timeout` handle
alive, so the child never exits. Isolated repro: a single query without `pool.end()`
lingers ~10s with `["TCPSocketWrap","Timeout"]` then self-closes; **with**
`await pool.end()` it exits in <3s with no handles.

**Fix (canonical):** in every test file that hits the DB, close the shared pool on
teardown:
```js
import test, { after } from 'node:test';
import { pool } from '../server/db.js';
after(async () => { await pool.end(); });
```
Each `*.test.js` runs as its own child process, so ending the singleton pool there is
safe — it only affects that child.

**Automated guard:** `tests/db-pool-cleanup-guard.test.js` statically walks every
sibling test file's local import graph; any file that transitively reaches
`server/db.js` MUST contain a `pool.end()` call or the meta-test fails fast with the
offending filenames. A new DB-backed test added without the teardown is flagged
instead of silently hanging the run. Note the reach is transitive and easy to miss:
the `server/sync/storage.js` write-through (`ingestBatch`/`resetSyncStorage` → Postgres
upsert) means the demo `*-reciprocal-sync-pending` tests also open the pool even though
sync is "in-memory" — they were latent leakers (~10.8s lingering) the original
three-file fix missed.

**Also surfaces as FAILURES, not just a hang:** when `node --test tests/` schedules
files in parallel, one DB file's `after(()=>pool.end())` can close the singleton pool
while another DB file is still querying → that file's tests fail with `Cannot use a
pool after calling end on the pool` (seen across `server/decks/*` store+router and the
favorites router tests, plus `[sync] persist error … upsert` stderr from the sync
write-through). This is scheduling/ordering-dependent and flaky: the same commit can
pass all tests one run and fail ~20 DB tests the next. A test-only change to a non-DB
file can perturb scheduling enough to expose it; it is NOT caused by that change.

**Red herrings ruled out (don't waste time here again):**
- It is NOT the HTTP keep-alive / global `fetch` (undici) pool. `server.closeAllConnections()`
  did not help, and `Headers.set('Connection','close')` is silently dropped because
  `Connection` is a forbidden fetch header.
- `setTimeout(r, 0)` yields and `import-review` deferrals are not leaks; they only show
  up as a transient `Timeout` under heavy load (false positive in a contended probe run).

**How to diagnose:** a `--require` hook that, in `*.test.js` children only, arms an
UNREF'd ~12s watchdog and logs `process.getActiveResourcesInfo()` then `process.exit(0)`
if still alive. Run files standalone via `NODE_OPTIONS="--require hook.cjs" node tests/X.test.js`;
a healthy file exits in ~2s, a leaker trips the watchdog. Detached background runs of the
full suite get reaped when the bash command ends — use the platform `test` workflow
(restart_workflow) to run the whole suite reliably.
