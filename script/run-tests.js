/**
 * Categorized test runner for `npm test`, `npm run test:unit`,
 * `npm run test:browser`, and `npm run test:db`.
 *
 * Classifies every `tests/**\/*.test.{js,mjs}` file statically so newly added
 * tests fall into the right bucket without maintaining a manual list:
 *  - `db`:      transitively imports `server/db.js` (requires PostgreSQL)
 *  - `browser`: imports `puppeteer-core` / requires headless Chromium
 *  - `unit`:    everything else (pure JS / jsdom, no DB or browser required)
 *
 * Safety for `db` and `all`:
 *  - Refuses to run if `NODE_ENV=production` or `REPLIT_DEPLOYMENT=1`.
 *  - Requires an explicit `TEST_DATABASE_URL` (never falls back to `DATABASE_URL`).
 *  - Refuses if `TEST_DATABASE_URL` matches `PRODUCTION_DATABASE_URL` or `DATABASE_URL`.
 *  - Never prints database URLs or credentials in output or error messages.
 *
 * Browser availability:
 *  - `browser` mode blocks with a clear error when Chromium or browser test
 *    dependencies (`puppeteer-core`, `pdfjs-dist`) are unavailable.
 *  - `all` mode runs `unit` and `db` and explicitly reports incomplete coverage
 *    when browser prerequisites are unavailable.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(__dirname, "..");
export const TESTS_DIR = path.join(PROJECT_ROOT, "tests");
export const DB_MODULE = path.resolve(PROJECT_ROOT, "server/db.js");
export const VALID_MODES = ["unit", "browser", "db", "all"];

const STATIC_IMPORT_RE =
  /(?:^|\n)\s*(?:import\s+[^'"]*?from\s*|export\s+[^'"]*?from\s*|import\s*)['"]([^'"]+)['"]/g;
const DYNAMIC_IMPORT_RE = /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
const BROWSER_TEST_RE =
  /(?:^|\n)\s*import\s+[^'"\n]*?from\s*['"]puppeteer-core['"]|import\s*\(\s*['"]puppeteer-core['"]\s*\)/;
const CHROMIUM_CANDIDATES = [
  "chromium",
  "chromium-browser",
  "google-chrome",
  "google-chrome-stable",
];
const BROWSER_PACKAGES = ["puppeteer-core", "pdfjs-dist"];

export function isTestFileName(fileName) {
  return fileName.endsWith(".test.js") || fileName.endsWith(".test.mjs");
}

export function discoverTestFiles(rootDir = TESTS_DIR, projectRoot = PROJECT_ROOT) {
  const results = [];

  function walk(dir) {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && isTestFileName(entry.name)) {
        const rel = path.relative(projectRoot, full).split(path.sep).join("/");
        results.push(rel);
      }
    }
  }

  walk(rootDir);
  return results.sort();
}

export function resolveSpecifier(spec, fromFile) {
  if (!spec.startsWith(".") && !spec.startsWith("/")) return null;
  const base = path.resolve(path.dirname(fromFile), spec);
  const candidates = [
    base,
    `${base}.js`,
    `${base}.mjs`,
    `${base}.ts`,
    path.join(base, "index.js"),
    path.join(base, "index.mjs"),
    path.join(base, "index.ts"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

export function directDeps(file) {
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

export function reachesDbModule(entry, dbModule = DB_MODULE) {
  const target = path.resolve(dbModule);
  const seen = new Set();
  const stack = [path.resolve(entry)];
  while (stack.length > 0) {
    const current = stack.pop();
    if (seen.has(current)) continue;
    seen.add(current);
    if (current === target) return true;
    for (const dep of directDeps(current)) stack.push(dep);
  }
  return false;
}

export function isBrowserTest(file) {
  const src = fs.readFileSync(file, "utf8");
  return BROWSER_TEST_RE.test(src);
}

export function classifyTests({
  testsDir = TESTS_DIR,
  projectRoot = PROJECT_ROOT,
  dbModule = DB_MODULE,
} = {}) {
  const files = discoverTestFiles(testsDir, projectRoot);
  const buckets = { unit: [], browser: [], db: [] };
  for (const rel of files) {
    const full = path.resolve(projectRoot, rel);
    if (reachesDbModule(full, dbModule)) {
      buckets.db.push(rel);
    } else if (isBrowserTest(full)) {
      buckets.browser.push(rel);
    } else {
      buckets.unit.push(rel);
    }
  }
  return buckets;
}

export function canonicalizeDbUrl(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();
    const isPg = protocol === "postgres:" || protocol === "postgresql:";
    const normProtocol = isPg ? "postgresql:" : protocol;
    const port = parsed.port || (isPg ? "5432" : "");
    const pathname = parsed.pathname.replace(/\/+$/, "");
    const sortedParams = [...parsed.searchParams.entries()].sort((a, b) =>
      a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0]),
    );
    const qs = new URLSearchParams(sortedParams).toString();
    return `${normProtocol}//${parsed.username}:${parsed.password}@${parsed.hostname.toLowerCase()}:${port}${pathname}${qs ? `?${qs}` : ""}`;
  } catch {
    return trimmed;
  }
}

export function urlsMatch(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const trimA = a.trim();
  const trimB = b.trim();
  if (!trimA || !trimB) return false;
  if (trimA === trimB) return true;
  return canonicalizeDbUrl(trimA) === canonicalizeDbUrl(trimB);
}

export function prepareDbEnv(env = process.env) {
  if (env.NODE_ENV === "production" || env.REPLIT_DEPLOYMENT === "1") {
    return {
      ok: false,
      code: "PRODUCTION_ENV",
      error:
        "Refusing to run PostgreSQL tests in a production environment " +
        "(NODE_ENV=production or REPLIT_DEPLOYMENT=1). " +
        "Run against an isolated disposable database in a non-production environment instead.",
    };
  }

  const testUrl =
    typeof env.TEST_DATABASE_URL === "string" ? env.TEST_DATABASE_URL.trim() : "";
  if (!testUrl) {
    return {
      ok: false,
      code: "MISSING_TEST_DATABASE_URL",
      error:
        "Refusing to run PostgreSQL tests: TEST_DATABASE_URL is not set.\n" +
        "Database tests never fall back to DATABASE_URL to protect application data.\n" +
        "Point TEST_DATABASE_URL at a separate disposable PostgreSQL database, push the schema, and rerun:\n" +
        '  DATABASE_URL="$TEST_DATABASE_URL" npm run db:push\n' +
        "  npm run test:db\n" +
        "To run tests that do not require a database:\n" +
        "  npm run test:unit\n" +
        "  npm run test:browser",
    };
  }

  if (env.PRODUCTION_DATABASE_URL && urlsMatch(testUrl, env.PRODUCTION_DATABASE_URL)) {
    return {
      ok: false,
      code: "MATCHES_PRODUCTION_DATABASE_URL",
      error:
        "Refusing to run PostgreSQL tests: TEST_DATABASE_URL matches PRODUCTION_DATABASE_URL. " +
        "Configure a separate disposable test database.",
    };
  }

  if (env.DATABASE_URL && urlsMatch(testUrl, env.DATABASE_URL)) {
    return {
      ok: false,
      code: "MATCHES_DATABASE_URL",
      error:
        "Refusing to run PostgreSQL tests: TEST_DATABASE_URL matches DATABASE_URL. " +
        "Configure a separate disposable test database so application data cannot be modified.",
    };
  }

  return {
    ok: true,
    env: {
      ...env,
      DATABASE_URL: testUrl,
    },
  };
}

export function prepareNonDbEnv(env = process.env) {
  const next = { ...env };
  delete next.DATABASE_URL;
  delete next.TEST_DATABASE_URL;
  return next;
}

function defaultWhich(bin, env = process.env) {
  const res = spawnSync("which", [bin], {
    env,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  if (res.status === 0 && res.stdout) {
    const found = res.stdout.trim();
    if (found) return found;
  }
  return null;
}

function defaultExists(filePath) {
  try {
    return fs.existsSync(filePath) && fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function defaultCanResolvePackage(pkgName, projectRoot = PROJECT_ROOT) {
  try {
    const req = createRequire(path.join(projectRoot, "package.json"));
    req.resolve(pkgName);
    return true;
  } catch {
    return false;
  }
}

export function resolveChromium({
  env = process.env,
  whichFn = defaultWhich,
  existsFn = defaultExists,
} = {}) {
  const explicit =
    typeof env.PUPPETEER_EXECUTABLE_PATH === "string"
      ? env.PUPPETEER_EXECUTABLE_PATH.trim()
      : "";
  if (explicit) {
    if (existsFn(explicit)) {
      return { path: explicit, reason: null };
    }
    return {
      path: null,
      reason: "PUPPETEER_EXECUTABLE_PATH does not point to an existing executable",
    };
  }

  for (const bin of CHROMIUM_CANDIDATES) {
    const found = whichFn(bin, env);
    if (found) {
      return { path: found, reason: null };
    }
  }

  return {
    path: null,
    reason:
      "no Chromium binary found (install chromium or set PUPPETEER_EXECUTABLE_PATH)",
  };
}

export function checkBrowserCapabilities({
  env = process.env,
  projectRoot = PROJECT_ROOT,
  whichFn = defaultWhich,
  existsFn = defaultExists,
  canResolvePackageFn = defaultCanResolvePackage,
} = {}) {
  const reasons = [];
  const chromium = resolveChromium({ env, whichFn, existsFn });
  if (!chromium.path) {
    reasons.push(chromium.reason);
  }
  for (const pkg of BROWSER_PACKAGES) {
    if (!canResolvePackageFn(pkg, projectRoot)) {
      reasons.push(`required package '${pkg}' is not installed`);
    }
  }
  if (reasons.length > 0) {
    return {
      ok: false,
      chromiumPath: chromium.path,
      reasons,
      message: `Browser tests cannot run: ${reasons.join("; ")}.`,
    };
  }
  return {
    ok: true,
    chromiumPath: chromium.path,
    reasons: [],
    message: null,
  };
}

function invokeNodeTest({
  execPath,
  extraArgs,
  files,
  cwd,
  env,
  spawnFn,
  logger,
}) {
  const result = spawnFn(execPath, ["--test", ...extraArgs, ...files], {
    cwd,
    env,
    stdio: "inherit",
  });
  if (result && result.error) {
    logger.error(result.error);
    return 1;
  }
  return result && typeof result.status === "number" ? result.status : 1;
}

export function runTests({
  mode,
  extraArgs = [],
  env = process.env,
  cwd = PROJECT_ROOT,
  testsDir = TESTS_DIR,
  dbModule = DB_MODULE,
  execPath = process.execPath,
  spawnFn = spawnSync,
  checkBrowserFn = checkBrowserCapabilities,
  classifyFn = classifyTests,
  logger = console,
} = {}) {
  if (!mode || !VALID_MODES.includes(mode)) {
    logger.error(
      "Usage: node script/run-tests.js <unit|browser|db|all> [node --test args...]",
    );
    return { status: 2, executed: [], errorCode: "INVALID_MODE" };
  }

  const buckets = classifyFn({ testsDir, projectRoot: cwd, dbModule });

  if (mode === "unit") {
    if (buckets.unit.length === 0) {
      logger.log("No unit test files found.");
      return { status: 0, executed: [] };
    }
    const unitEnv = prepareNonDbEnv(env);
    const status = invokeNodeTest({
      execPath,
      extraArgs,
      files: buckets.unit,
      cwd,
      env: unitEnv,
      spawnFn,
      logger,
    });
    return {
      status,
      executed: [{ category: "unit", files: buckets.unit, status }],
    };
  }

  if (mode === "browser") {
    const browserCaps = checkBrowserFn({ env, projectRoot: cwd });
    if (!browserCaps.ok) {
      logger.error(browserCaps.message);
      return {
        status: 1,
        executed: [],
        errorCode: "BROWSER_UNAVAILABLE",
        error: browserCaps.message,
      };
    }
    if (buckets.browser.length === 0) {
      logger.log("No browser test files found.");
      return { status: 0, executed: [] };
    }
    const browserEnv = prepareNonDbEnv(env);
    const status = invokeNodeTest({
      execPath,
      extraArgs,
      files: buckets.browser,
      cwd,
      env: browserEnv,
      spawnFn,
      logger,
    });
    return {
      status,
      executed: [{ category: "browser", files: buckets.browser, status }],
    };
  }

  if (mode === "db") {
    const dbPrep = prepareDbEnv(env);
    if (!dbPrep.ok) {
      logger.error(dbPrep.error);
      return {
        status: 1,
        executed: [],
        errorCode: dbPrep.code,
        error: dbPrep.error,
      };
    }
    if (buckets.db.length === 0) {
      logger.log("No db test files found.");
      return { status: 0, executed: [] };
    }
    const status = invokeNodeTest({
      execPath,
      extraArgs,
      files: buckets.db,
      cwd,
      env: dbPrep.env,
      spawnFn,
      logger,
    });
    return {
      status,
      executed: [{ category: "db", files: buckets.db, status }],
    };
  }

  // Aggregate mode: "all"
  const dbPrep = prepareDbEnv(env);
  if (!dbPrep.ok) {
    logger.error(dbPrep.error);
    return {
      status: 1,
      executed: [],
      errorCode: dbPrep.code,
      error: dbPrep.error,
    };
  }

  const executed = [];
  const skippedCategories = [];
  let incompleteCoverage = false;
  let finalStatus = 0;

  if (buckets.unit.length > 0) {
    const status = invokeNodeTest({
      execPath,
      extraArgs,
      files: buckets.unit,
      cwd,
      env: prepareNonDbEnv(env),
      spawnFn,
      logger,
    });
    executed.push({ category: "unit", files: buckets.unit, status });
    if (status !== 0 && finalStatus === 0) finalStatus = status;
  }

  if (buckets.browser.length > 0) {
    const browserCaps = checkBrowserFn({ env, projectRoot: cwd });
    if (browserCaps.ok) {
      const status = invokeNodeTest({
        execPath,
        extraArgs,
        files: buckets.browser,
        cwd,
        env: prepareNonDbEnv(env),
        spawnFn,
        logger,
      });
      executed.push({ category: "browser", files: buckets.browser, status });
      if (status !== 0 && finalStatus === 0) finalStatus = status;
    } else {
      incompleteCoverage = true;
      skippedCategories.push({
        category: "browser",
        files: buckets.browser,
        reason: browserCaps.message,
      });
      logger.warn(
        `[test:all] INCOMPLETE COVERAGE: skipped ${buckets.browser.length} browser test file(s). ${browserCaps.message}`,
      );
    }
  }

  if (buckets.db.length > 0) {
    const status = invokeNodeTest({
      execPath,
      extraArgs,
      files: buckets.db,
      cwd,
      env: dbPrep.env,
      spawnFn,
      logger,
    });
    executed.push({ category: "db", files: buckets.db, status });
    if (status !== 0 && finalStatus === 0) finalStatus = status;
  }

  if (incompleteCoverage) {
    logger.warn(
      `[test:all] Summary notice: test coverage is INCOMPLETE (browser suite was skipped; run \`npm run test:browser\` in an environment with Chromium).`,
    );
  }

  return {
    status: finalStatus,
    executed,
    incompleteCoverage,
    skippedCategories,
  };
}

export function main(argv = process.argv.slice(2)) {
  const mode = argv[0];
  const extraArgs = argv.slice(1);
  const result = runTests({ mode, extraArgs });
  return result.status;
}

const isMain =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  process.exit(main(process.argv.slice(2)));
}
