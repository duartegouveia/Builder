/**
 * Meta-guard: any test file that talks to the server database MUST close the
 * shared connection pool when it finishes.
 *
 * Background: `server/db.js` creates a module-singleton `@neondatabase/serverless`
 * `Pool` over a WebSocket. Each `tests/*.test.js` runs as its own child process,
 * and a test that transitively imports `server/db.js` AND performs a query opens
 * a pooled connection whose idle socket + keepalive timer keeps the child alive
 * after the suite summary prints — silently hanging `node --test tests/` forever.
 *
 * The canonical fix is a teardown hook in each DB-touching test file:
 *   import test, { after } from 'node:test';
 *   import { pool } from '../server/db.js';
 *   after(async () => { await pool.end(); });
 *
 * This file statically walks the local import graph of every sibling test file.
 * If a test transitively reaches `server/db.js`, it MUST also contain a
 * `pool.end()` teardown call. A new DB-backed test added without that cleanup
 * fails THIS guard fast (with a clear message), instead of intermittently
 * freezing the whole run for whoever rediscovers it.
 *
 * The guard is purely static (reads source, follows relative imports) — it does
 * not import the server modules itself, so it never opens a pool of its own.
 *
 * @see .agents/memory/test-suite-neon-pool-hang.md — full diagnosis
 * @see server/db.js — the singleton pool being guarded
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TESTS_DIR = __dirname;
const PROJECT_ROOT = path.resolve(__dirname, '..');
const DB_MODULE = path.resolve(PROJECT_ROOT, 'server/db.js');

// Matches the specifier in static `import`/`export ... from` statements as well
// as dynamic `import('...')` calls. We only follow relative/absolute paths;
// bare package specifiers (e.g. 'express') are ignored — they can't reach our
// own server/db.js.
const IMPORT_RE =
  /(?:import\s+[^'"]*?from\s*|export\s+[^'"]*?from\s*|import\s*|import\s*\(\s*)['"]([^'"]+)['"]/g;

/** Resolve a relative module specifier to an on-disk file, or null. */
function resolveSpecifier(spec, fromFile) {
  if (!spec.startsWith('.') && !spec.startsWith('/')) return null;
  const base = path.resolve(path.dirname(fromFile), spec);
  const candidates = [
    base,
    base + '.js',
    base + '.ts',
    path.join(base, 'index.js'),
    path.join(base, 'index.ts'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

/** Local (relative) module files imported directly by `file`. */
function directDeps(file) {
  let src;
  try {
    src = fs.readFileSync(file, 'utf8');
  } catch {
    return [];
  }
  const out = [];
  IMPORT_RE.lastIndex = 0;
  let m;
  while ((m = IMPORT_RE.exec(src))) {
    const resolved = resolveSpecifier(m[1], file);
    if (resolved) out.push(resolved);
  }
  return out;
}

/** Does `entry` transitively import server/db.js through local modules? */
function reachesDbModule(entry) {
  const seen = new Set();
  const stack = [entry];
  while (stack.length) {
    const current = stack.pop();
    if (seen.has(current)) continue;
    seen.add(current);
    if (current === DB_MODULE) return true;
    for (const dep of directDeps(current)) stack.push(dep);
  }
  return false;
}

/** Heuristic: a `pool.end()` teardown is present somewhere in the file. */
function hasPoolCleanup(file) {
  const src = fs.readFileSync(file, 'utf8');
  return /pool\s*\.\s*end\s*\(/.test(src);
}

const testFiles = fs
  .readdirSync(TESTS_DIR)
  .filter((f) => f.endsWith('.test.js'))
  .filter((f) => f !== path.basename(fileURLToPath(import.meta.url)));

test('every DB-touching test file closes the shared connection pool', () => {
  const offenders = [];
  for (const name of testFiles) {
    const full = path.join(TESTS_DIR, name);
    if (reachesDbModule(full) && !hasPoolCleanup(full)) {
      offenders.push(name);
    }
  }

  assert.equal(
    offenders.length,
    0,
    `These test files transitively import server/db.js but never call pool.end(), ` +
      `which leaves the neon connection pool open and hangs \`node --test tests/\` ` +
      `at the end of the run:\n` +
      offenders.map((f) => `  - tests/${f}`).join('\n') +
      `\n\nAdd a teardown to each:\n` +
      `  import test, { after } from 'node:test';\n` +
      `  import { pool } from '../server/db.js';\n` +
      `  after(async () => { await pool.end(); });\n`,
  );
});
