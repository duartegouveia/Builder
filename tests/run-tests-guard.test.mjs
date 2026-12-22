/**
 * Unit decision tests for `script/run-tests.js`.
 *
 * Uses exclusively fictitious URLs/credentials and an injected mock executor —
 * never opens real database connections or spawns real child processes.
 *
 * Covers:
 *  - refusal when `TEST_DATABASE_URL` is missing/blank (no fallback to `DATABASE_URL`)
 *  - refusal in production (`NODE_ENV=production`, `REPLIT_DEPLOYMENT=1`)
 *  - refusal when `TEST_DATABASE_URL` matches `PRODUCTION_DATABASE_URL`
 *  - refusal when `TEST_DATABASE_URL` matches `DATABASE_URL` (exact & canonicalized)
 *  - authorization when `TEST_DATABASE_URL` is distinct and non-production
 *  - zero credential/URL leakage in error messages or logs
 *  - independence of `unit` and `browser` modes from DB environment variables
 *  - browser capability blocking in `browser` mode vs incomplete-coverage reporting in `all` mode
 *  - recursive discovery & classification of `.test.js` / `.test.mjs` vs helper files
 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  classifyTests,
  discoverTestFiles,
  isTestFileName,
  prepareDbEnv,
  prepareNonDbEnv,
  resolveChromium,
  checkBrowserCapabilities,
  runTests,
  urlsMatch,
} from "../script/run-tests.js";

const FAKE_SECRET = "s3cr3t_fictitious_token_999";
const APP_URL = `postgresql://app_user:${FAKE_SECRET}@db.example.invalid:5432/app_db`;
const PROD_URL = `postgresql://prod_user:${FAKE_SECRET}@prod.example.invalid:5432/prod_db`;
const TEST_URL = `postgresql://test_user:${FAKE_SECRET}@test.example.invalid:5432/test_db`;

function createMockLogger() {
  const entries = { log: [], warn: [], error: [] };
  return {
    entries,
    log: (...args) => entries.log.push(args.join(" ")),
    warn: (...args) => entries.warn.push(args.join(" ")),
    error: (...args) => entries.error.push(args.join(" ")),
    allText() {
      return [...entries.log, ...entries.warn, ...entries.error].join("\n");
    },
  };
}

function createMockSpawner(status = 0) {
  const calls = [];
  const spawnFn = (command, args, options) => {
    calls.push({ command, args, options });
    return { status };
  };
  return { calls, spawnFn };
}

const SAMPLE_BUCKETS = {
  unit: ["tests/unit-a.test.js", "tests/nested/unit-b.test.mjs"],
  browser: ["tests/browser-a.test.js"],
  db: ["tests/db-a.test.js"],
};

const sampleClassify = () => ({
  unit: [...SAMPLE_BUCKETS.unit],
  browser: [...SAMPLE_BUCKETS.browser],
  db: [...SAMPLE_BUCKETS.db],
});

const browserOk = () => ({ ok: true, chromiumPath: "/fake/chromium", reasons: [], message: null });
const browserMissing = () => ({
  ok: false,
  chromiumPath: null,
  reasons: ["no Chromium binary found"],
  message: "Browser tests cannot run: no Chromium binary found.",
});

// --- DB guard rules ----------------------------------------------------------

test("db and all modes refuse to start when TEST_DATABASE_URL is missing or blank", () => {
  for (const mode of ["db", "all"]) {
    for (const testVal of [undefined, "", "   "]) {
      const logger = createMockLogger();
      const { calls, spawnFn } = createMockSpawner();
      const env = { DATABASE_URL: APP_URL, PRODUCTION_DATABASE_URL: PROD_URL };
      if (testVal !== undefined) env.TEST_DATABASE_URL = testVal;

      const res = runTests({
        mode,
        env,
        spawnFn,
        classifyFn: sampleClassify,
        checkBrowserFn: browserOk,
        logger,
      });

      assert.equal(res.status, 1, `${mode} should fail when TEST_DATABASE_URL=${JSON.stringify(testVal)}`);
      assert.equal(res.errorCode, "MISSING_TEST_DATABASE_URL");
      assert.equal(calls.length, 0, `${mode} must not spawn any test process`);
      assert.equal(logger.allText().includes(FAKE_SECRET), false, "must never leak credentials");
      assert.equal(logger.allText().includes("db.example.invalid"), false, "must never leak URLs");
    }
  }
});

test("db and all modes refuse to start in production environments even with TEST_DATABASE_URL set", () => {
  const prodEnvs = [
    { NODE_ENV: "production", TEST_DATABASE_URL: TEST_URL, DATABASE_URL: APP_URL },
    { REPLIT_DEPLOYMENT: "1", TEST_DATABASE_URL: TEST_URL, DATABASE_URL: APP_URL },
  ];

  for (const mode of ["db", "all"]) {
    for (const env of prodEnvs) {
      const logger = createMockLogger();
      const { calls, spawnFn } = createMockSpawner();

      const res = runTests({
        mode,
        env,
        spawnFn,
        classifyFn: sampleClassify,
        checkBrowserFn: browserOk,
        logger,
      });

      assert.equal(res.status, 1);
      assert.equal(res.errorCode, "PRODUCTION_ENV");
      assert.equal(calls.length, 0);
      assert.equal(logger.allText().includes(FAKE_SECRET), false);
    }
  }
});

test("db and all modes refuse when TEST_DATABASE_URL matches PRODUCTION_DATABASE_URL", () => {
  const equivalentProdUrls = [
    PROD_URL,
    `postgres://prod_user:${FAKE_SECRET}@PROD.EXAMPLE.INVALID/prod_db/`,
  ];

  for (const mode of ["db", "all"]) {
    for (const testUrl of equivalentProdUrls) {
      const logger = createMockLogger();
      const { calls, spawnFn } = createMockSpawner();

      const res = runTests({
        mode,
        env: {
          DATABASE_URL: APP_URL,
          PRODUCTION_DATABASE_URL: PROD_URL,
          TEST_DATABASE_URL: testUrl,
        },
        spawnFn,
        classifyFn: sampleClassify,
        checkBrowserFn: browserOk,
        logger,
      });

      assert.equal(res.status, 1);
      assert.equal(res.errorCode, "MATCHES_PRODUCTION_DATABASE_URL");
      assert.equal(calls.length, 0);
      assert.equal(logger.allText().includes(FAKE_SECRET), false);
      assert.equal(logger.allText().includes("prod.example.invalid"), false);
    }
  }
});

test("db and all modes refuse when TEST_DATABASE_URL matches DATABASE_URL", () => {
  const equivalentAppUrls = [
    APP_URL,
    `postgres://app_user:${FAKE_SECRET}@DB.EXAMPLE.INVALID/app_db/`,
  ];

  for (const mode of ["db", "all"]) {
    for (const testUrl of equivalentAppUrls) {
      const logger = createMockLogger();
      const { calls, spawnFn } = createMockSpawner();

      const res = runTests({
        mode,
        env: {
          DATABASE_URL: APP_URL,
          TEST_DATABASE_URL: testUrl,
        },
        spawnFn,
        classifyFn: sampleClassify,
        checkBrowserFn: browserOk,
        logger,
      });

      assert.equal(res.status, 1);
      assert.equal(res.errorCode, "MATCHES_DATABASE_URL");
      assert.equal(calls.length, 0);
      assert.equal(logger.allText().includes(FAKE_SECRET), false);
      assert.equal(logger.allText().includes("db.example.invalid"), false);
    }
  }
});

test("db and all modes authorize an explicit distinct TEST_DATABASE_URL and forward it as DATABASE_URL", () => {
  // db mode
  {
    const logger = createMockLogger();
    const { calls, spawnFn } = createMockSpawner(0);
    const res = runTests({
      mode: "db",
      env: {
        NODE_ENV: "development",
        DATABASE_URL: APP_URL,
        PRODUCTION_DATABASE_URL: PROD_URL,
        TEST_DATABASE_URL: TEST_URL,
      },
      spawnFn,
      classifyFn: sampleClassify,
      checkBrowserFn: browserOk,
      logger,
    });

    assert.equal(res.status, 0);
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0].args, ["--test", ...SAMPLE_BUCKETS.db]);
    assert.equal(calls[0].options.env.DATABASE_URL, TEST_URL);
  }

  // all mode (with browser available)
  {
    const logger = createMockLogger();
    const { calls, spawnFn } = createMockSpawner(0);
    const res = runTests({
      mode: "all",
      env: {
        NODE_ENV: "development",
        DATABASE_URL: APP_URL,
        PRODUCTION_DATABASE_URL: PROD_URL,
        TEST_DATABASE_URL: TEST_URL,
      },
      spawnFn,
      classifyFn: sampleClassify,
      checkBrowserFn: browserOk,
      logger,
    });

    assert.equal(res.status, 0);
    assert.equal(res.incompleteCoverage, false);
    assert.equal(calls.length, 3);
    assert.deepEqual(calls[0].args, ["--test", ...SAMPLE_BUCKETS.unit]);
    assert.equal(calls[0].options.env.DATABASE_URL, undefined);
    assert.deepEqual(calls[1].args, ["--test", ...SAMPLE_BUCKETS.browser]);
    assert.equal(calls[1].options.env.DATABASE_URL, undefined);
    assert.deepEqual(calls[2].args, ["--test", ...SAMPLE_BUCKETS.db]);
    assert.equal(calls[2].options.env.DATABASE_URL, TEST_URL);
  }
});

// --- Independence of unit and browser modes ----------------------------------

test("unit and browser modes run independently without DATABASE_URL or TEST_DATABASE_URL", () => {
  for (const mode of ["unit", "browser"]) {
    const logger = createMockLogger();
    const { calls, spawnFn } = createMockSpawner(0);

    const res = runTests({
      mode,
      env: { PATH: "/usr/bin" },
      spawnFn,
      classifyFn: sampleClassify,
      checkBrowserFn: browserOk,
      logger,
    });

    assert.equal(res.status, 0);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].options.env.DATABASE_URL, undefined);
    assert.equal(calls[0].options.env.TEST_DATABASE_URL, undefined);
  }

  // Also verify prepareNonDbEnv strips DB URLs when present in the parent shell
  const cleaned = prepareNonDbEnv({
    DATABASE_URL: APP_URL,
    TEST_DATABASE_URL: TEST_URL,
    OTHER_VAR: "kept",
  });
  assert.equal(cleaned.DATABASE_URL, undefined);
  assert.equal(cleaned.TEST_DATABASE_URL, undefined);
  assert.equal(cleaned.OTHER_VAR, "kept");
});

// --- Browser unavailability handling -----------------------------------------

test("browser mode blocks with clear error when Chromium/deps are unavailable", () => {
  const logger = createMockLogger();
  const { calls, spawnFn } = createMockSpawner(0);

  const res = runTests({
    mode: "browser",
    env: {},
    spawnFn,
    classifyFn: sampleClassify,
    checkBrowserFn: browserMissing,
    logger,
  });

  assert.equal(res.status, 1);
  assert.equal(res.errorCode, "BROWSER_UNAVAILABLE");
  assert.equal(calls.length, 0, "browser mode must not spawn when Chromium is missing");
  assert.match(logger.allText(), /Browser tests cannot run/i);
});

test("all mode runs unit + db and explicitly reports incomplete coverage when Chromium is unavailable", () => {
  const logger = createMockLogger();
  const { calls, spawnFn } = createMockSpawner(0);

  const res = runTests({
    mode: "all",
    env: { DATABASE_URL: APP_URL, TEST_DATABASE_URL: TEST_URL },
    spawnFn,
    classifyFn: sampleClassify,
    checkBrowserFn: browserMissing,
    logger,
  });

  assert.equal(res.status, 0);
  assert.equal(res.incompleteCoverage, true);
  assert.equal(res.skippedCategories.length, 1);
  assert.equal(res.skippedCategories[0].category, "browser");
  assert.equal(calls.length, 2, "only unit and db should execute");
  assert.deepEqual(calls[0].args, ["--test", ...SAMPLE_BUCKETS.unit]);
  assert.deepEqual(calls[1].args, ["--test", ...SAMPLE_BUCKETS.db]);
  assert.match(logger.allText(), /INCOMPLETE COVERAGE/i);
});

test("resolveChromium and checkBrowserCapabilities detect missing binary or missing packages", () => {
  const missingBin = resolveChromium({
    env: {},
    whichFn: () => null,
    existsFn: () => false,
  });
  assert.equal(missingBin.path, null);
  assert.match(missingBin.reason, /no Chromium binary found/i);

  const badExplicit = resolveChromium({
    env: { PUPPETEER_EXECUTABLE_PATH: "/nonexistent/chromium" },
    whichFn: () => "/usr/bin/chromium",
    existsFn: () => false,
  });
  assert.equal(badExplicit.path, null);
  assert.match(badExplicit.reason, /PUPPETEER_EXECUTABLE_PATH/);

  const missingPkg = checkBrowserCapabilities({
    env: { PUPPETEER_EXECUTABLE_PATH: "/fake/chromium" },
    existsFn: (p) => p === "/fake/chromium",
    canResolvePackageFn: (pkg) => pkg !== "puppeteer-core",
  });
  assert.equal(missingPkg.ok, false);
  assert.match(missingPkg.message, /puppeteer-core/);
});

// --- Recursive discovery and classification vs helpers -----------------------

test("discoverTestFiles and classifyTests find .test.js/.test.mjs recursively and exclude helpers", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "run-tests-discovery-"));
  try {
    const serverDir = path.join(tmpRoot, "server");
    const testsDir = path.join(tmpRoot, "tests");
    const helpersDir = path.join(testsDir, "helpers");
    const nestedDir = path.join(testsDir, "nested", "deep");
    fs.mkdirSync(serverDir, { recursive: true });
    fs.mkdirSync(helpersDir, { recursive: true });
    fs.mkdirSync(nestedDir, { recursive: true });

    const fakeDbModule = path.join(serverDir, "db.js");
    fs.writeFileSync(fakeDbModule, "export const pool = {};\n");
    fs.writeFileSync(
      path.join(serverDir, "store.js"),
      "import { pool } from './db.js';\nexport { pool };\n",
    );

    // Helper files that MUST be excluded from discovery
    fs.writeFileSync(path.join(helpersDir, "fake-dom.js"), "export const dom = {};\n");
    fs.writeFileSync(path.join(helpersDir, "css-stub-loader.mjs"), "export function load() {}\n");
    fs.writeFileSync(path.join(nestedDir, "fixture.mjs"), "export const data = 1;\n");
    fs.writeFileSync(path.join(testsDir, "README.md"), "# tests\n");

    // Actual test files across .test.js, .test.mjs, and nested folders
    fs.writeFileSync(
      path.join(testsDir, "alpha.test.js"),
      "import { dom } from './helpers/fake-dom.js';\n",
    );
    fs.writeFileSync(
      path.join(nestedDir, "beta.test.mjs"),
      "import { data } from './fixture.mjs';\n",
    );
    fs.writeFileSync(
      path.join(nestedDir, "gamma-browser.test.mjs"),
      "import puppeteer from 'puppeteer-core';\n",
    );
    fs.writeFileSync(
      path.join(testsDir, "nested", "delta-db.test.mjs"),
      "import { pool } from '../../server/store.js';\n",
    );

    const discovered = discoverTestFiles(testsDir, tmpRoot);
    assert.deepEqual(discovered, [
      "tests/alpha.test.js",
      "tests/nested/deep/beta.test.mjs",
      "tests/nested/deep/gamma-browser.test.mjs",
      "tests/nested/delta-db.test.mjs",
    ]);

    const buckets = classifyTests({
      testsDir,
      projectRoot: tmpRoot,
      dbModule: fakeDbModule,
    });
    assert.deepEqual(buckets.unit, [
      "tests/alpha.test.js",
      "tests/nested/deep/beta.test.mjs",
    ]);
    assert.deepEqual(buckets.browser, [
      "tests/nested/deep/gamma-browser.test.mjs",
    ]);
    assert.deepEqual(buckets.db, [
      "tests/nested/delta-db.test.mjs",
    ]);

    assert.equal(isTestFileName("foo.test.js"), true);
    assert.equal(isTestFileName("foo.test.mjs"), true);
    assert.equal(isTestFileName("css-stub-loader.mjs"), false);
    assert.equal(isTestFileName("fake-dom.js"), false);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("urlsMatch normalizes postgres/postgresql scheme, default port, host case, and query order", () => {
  assert.equal(
    urlsMatch(
      "postgres://u:p@HOST.INVALID/mydb/?b=2&a=1",
      "postgresql://u:p@host.invalid:5432/mydb?a=1&b=2",
    ),
    true,
  );
  assert.equal(
    urlsMatch(
      "postgresql://u:p@host.invalid:5432/app_db",
      "postgresql://u:p@host.invalid:5432/test_db",
    ),
    false,
  );
  const prep = prepareDbEnv({
    DATABASE_URL: APP_URL,
    TEST_DATABASE_URL: TEST_URL,
  });
  assert.equal(prep.ok, true);
  assert.equal(prep.env.DATABASE_URL, TEST_URL);
});

test("real project classification places run-tests-guard.test.mjs and db-pool-cleanup-guard.test.js in unit", () => {
  const buckets = classifyTests();
  assert.equal(buckets.unit.includes("tests/run-tests-guard.test.mjs"), true);
  assert.equal(buckets.browser.includes("tests/run-tests-guard.test.mjs"), false);
  assert.equal(buckets.db.includes("tests/run-tests-guard.test.mjs"), false);
  assert.equal(buckets.unit.includes("tests/db-pool-cleanup-guard.test.js"), true);

  const testsDir = path.dirname(fileURLToPath(import.meta.url));
  const projectRoot = path.resolve(testsDir, "..");
  const expectedBrowserTests = [];
  function walkBrowserTests(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walkBrowserTests(full);
      } else if (entry.isFile() && entry.name.endsWith("-browser.test.js")) {
        expectedBrowserTests.push(path.relative(projectRoot, full).split(path.sep).join("/"));
      }
    }
  }
  walkBrowserTests(testsDir);
  expectedBrowserTests.sort();

  assert.equal(expectedBrowserTests.includes("tests/merge-persistence-browser.test.js"), true);
  assert.equal(expectedBrowserTests.includes("tests/spreadsheet-persistence-browser.test.js"), true);
  assert.deepEqual([...buckets.browser].sort(), expectedBrowserTests);
});
