/**
 * Meta-guard: any test file that talks to the server database MUST close the
 * shared connection pool when it finishes.
 *
 * Background: `server/db.js` creates a module-singleton `@neondatabase/serverless`
 * `Pool` over a WebSocket. Each `tests/**\/*.test.{js,mjs}` runs as its own child
 * process, and a test that transitively imports `server/db.js` AND performs a
 * query opens a pooled connection whose idle socket + keepalive timer keeps the
 * child alive after the suite summary prints — silently hanging `node --test`.
 *
 * The canonical fix is a teardown hook in each DB-touching test file:
 *   import test, { after } from 'node:test';
 *   import { pool } from '../server/db.js';
 *   after(async () => { await pool.end(); });
 *
 * This file reuses `discoverTestFiles` and `reachesDbModule` from
 * `script/run-tests.js` so discovery (recursive `.test.js` and `.test.mjs`,
 * excluding helper files) stays aligned with the test runner. It is purely
 * static — it never imports `server/db.js` or opens a pool of its own.
 *
 * @see .agents/memory/test-suite-neon-pool-hang.md — full diagnosis
 * @see server/db.js — the singleton pool being guarded
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  PROJECT_ROOT,
  TESTS_DIR,
  discoverTestFiles,
  reachesDbModule,
} from '../script/run-tests.js';

const SELF_REL = path
  .relative(PROJECT_ROOT, fileURLToPath(import.meta.url))
  .split(path.sep)
  .join('/');

/** Heuristic: a `pool.end()` teardown is present somewhere in the file. */
function hasPoolCleanup(file) {
  const src = fs.readFileSync(file, 'utf8');
  return /pool\s*\.\s*end\s*\(/.test(src);
}

const testFiles = discoverTestFiles(TESTS_DIR, PROJECT_ROOT).filter(
  (rel) => rel !== SELF_REL,
);

test('every DB-touching test file closes the shared connection pool', () => {
  const offenders = [];
  for (const rel of testFiles) {
    const full = path.resolve(PROJECT_ROOT, rel);
    if (reachesDbModule(full) && !hasPoolCleanup(full)) {
      offenders.push(rel);
    }
  }

  assert.equal(
    offenders.length,
    0,
    `These test files transitively import server/db.js but never call pool.end(), ` +
      `which leaves the neon connection pool open and hangs \`node --test\` ` +
      `at the end of the run:\n` +
      offenders.map((f) => `  - ${f}`).join('\n') +
      `\n\nAdd a teardown to each:\n` +
      `  import test, { after } from 'node:test';\n` +
      `  import { pool } from '../server/db.js';\n` +
      `  after(async () => { await pool.end(); });\n`,
  );
});
