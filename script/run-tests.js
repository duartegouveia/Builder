/**
 * Categorized test runner for `npm run test:unit`, `npm run test:browser`, and
 * `npm run test:db`.
 *
 * Classifies every `tests/*.test.js` file statically so newly added tests fall
 * into the right bucket without maintaining a manual list:
 *  - `db`:      transitively imports `server/db.js` (requires PostgreSQL)
 *  - `browser`: imports `puppeteer-core` / requires headless Chromium
 *  - `unit`:    everything else (pure JS / jsdom, no DB or browser required)
 *
 * Safety for `db`:
 *  - Refuses to run if `NODE_ENV=production` or `REPLIT_DEPLOYMENT=1`.
 *  - Prefers `TEST_DATABASE_URL` (forwarding it as `DATABASE_URL` to child test
 *    processes) so an isolated test database can be targeted without modifying
 *    the shell's `DATABASE_URL`.
 *  - Refuses if the target URL matches `PRODUCTION_DATABASE_URL` when set.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const TESTS_DIR = path.join(PROJECT_ROOT, "tests");
const DB_MODULE = path.resolve(PROJECT_ROOT, "server/db.js");

const STATIC_IMPORT_RE =
  /(?:^|\n)\s*(?:import\s+[^'"]*?from\s*|export\s+[^'"]*?from\s*|import\s*)['"]([^'"]+)['"]/g;
const DYNAMIC_IMPORT_RE = /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
const BROWSER_TEST_RE = /puppeteer-core|PUPPETEER_EXECUTABLE_PATH/;

function resolveSpecifier(spec, fromFile) {
  if (!spec.startsWith(".") && !spec.startsWith("/")) return null;
  const base = path.resolve(path.dirname(fromFile), spec);
  const candidates = [
    base,
    `${base}.js`,
    `${base}.ts`,
    path.join(base, "index.js"),
    path.join(base, "index.ts"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function directDeps(file) {
  let src;
  try {
    src = fs.readFileSync(file, "utf8");
  } catch {
    return [];
  }
  const deps = [];
  for (const re of [STATIC_IMPORT_RE, DYNAMIC_IMPORT_RE]) {
    re.lastIndex = 0;
    let match;
    while ((match = re.exec(src))) {
      const resolved = resolveSpecifier(match[1], file);
      if (resolved) deps.push(resolved);
    }
  }
  return deps;
}

function reachesDbModule(entry) {
  const seen = new Set();
  const stack = [entry];
  while (stack.length > 0) {
    const current = stack.pop();
    if (seen.has(current)) continue;
    seen.add(current);
    if (current === DB_MODULE) return true;
    for (const dep of directDeps(current)) stack.push(dep);
  }
  return false;
}

function isBrowserTest(file) {
  const src = fs.readFileSync(file, "utf8");
  return BROWSER_TEST_RE.test(src);
}

function classifyTests() {
  const files = fs
    .readdirSync(TESTS_DIR)
    .filter((f) => f.endsWith(".test.js"))
    .sort();

  const buckets = { unit: [], browser: [], db: [] };
  for (const name of files) {
    const full = path.join(TESTS_DIR, name);
    const rel = path.join("tests", name);
    if (reachesDbModule(full)) {
      buckets.db.push(rel);
    } else if (isBrowserTest(full)) {
      buckets.browser.push(rel);
    } else {
      buckets.unit.push(rel);
    }
  }
  return buckets;
}

function prepareDbEnv() {
  if (process.env.NODE_ENV === "production" || process.env.REPLIT_DEPLOYMENT === "1") {
    console.error(
      "Refusing to run PostgreSQL tests in a production environment (NODE_ENV=production or REPLIT_DEPLOYMENT=1). " +
        "Point TEST_DATABASE_URL at an isolated test database instead.",
    );
    process.exit(1);
  }

  const targetUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
  if (!targetUrl) {
    console.error(
      "No PostgreSQL database URL configured for DB tests.\n" +
        "Set TEST_DATABASE_URL to an isolated test database, push the schema, and rerun:\n" +
        '  DATABASE_URL="$TEST_DATABASE_URL" npm run db:push\n' +
        "  npm run test:db",
    );
    process.exit(1);
  }

  if (
    process.env.PRODUCTION_DATABASE_URL &&
    targetUrl === process.env.PRODUCTION_DATABASE_URL
  ) {
    console.error(
      "Refusing to run PostgreSQL tests: target database URL matches PRODUCTION_DATABASE_URL.",
    );
    process.exit(1);
  }

  return {
    ...process.env,
    DATABASE_URL: targetUrl,
  };
}

const mode = process.argv[2];
const extraArgs = process.argv.slice(3);

if (!mode || !["unit", "browser", "db"].includes(mode)) {
  console.error("Usage: node script/run-tests.js <unit|browser|db> [node --test args...]");
  process.exit(2);
}

const buckets = classifyTests();
const selected = buckets[mode];

if (selected.length === 0) {
  console.log(`No ${mode} test files found.`);
  process.exit(0);
}

const env = mode === "db" ? prepareDbEnv() : process.env;
const result = spawnSync(
  process.execPath,
  ["--test", ...extraArgs, ...selected],
  {
    cwd: PROJECT_ROOT,
    env,
    stdio: "inherit",
  },
);

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
