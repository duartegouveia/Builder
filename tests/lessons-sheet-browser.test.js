/**
 * Real-browser Chromium integration suite for the Spreadsheet training lessons (61–68).
 *
 * Serves the local Vite build (`dist/public`) on an ephemeral 127.0.0.1 HTTP server,
 * intercepts every network request (blocking external origins and forbidding writes
 * to real services), uses isolated disposable browser contexts, and drives every
 * interaction exclusively through real clicks, keyboard typing, blur/Enter and
 * real dialogs (never direct `.value = ...` assignment).
 *
 * Auto-skips cleanly if Chromium or `puppeteer-core` is unavailable.
 */

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { INTERFACE_CLASS_JSON, INTERFACE_CLASS_ACTION_JSON } from '../client/src/entities_as_json.js';
import { lessonCatalog } from '../client/src/core/lesson-progress.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist', 'public');
const FAILURE_DIR = path.join(os.tmpdir(), 'sheet-training-failures');

// --- Capability detection -----------------------------------------------------
function resolveChromium() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) return process.env.PUPPETEER_EXECUTABLE_PATH;
  for (const bin of ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']) {
    try {
      const p = execSync(`which ${bin}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
      if (p) return p;
    } catch {
      /* try next */
    }
  }
  return null;
}

const CHROMIUM = resolveChromium();
let puppeteer = null;
let skipReason = null;

if (!CHROMIUM) {
  skipReason = 'no Chromium binary found (install `chromium` or set PUPPETEER_EXECUTABLE_PATH)';
} else {
  try {
    puppeteer = (await import('puppeteer-core')).default;
  } catch {
    skipReason = 'puppeteer-core is not installed';
  }
}
const SKIP = skipReason || false;

// --- Build freshness & ephemeral 127.0.0.1 HTTP server ------------------------
function newestMtime(dir) {
  let latest = 0;
  if (!existsSync(dir)) return latest;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      latest = Math.max(latest, newestMtime(full));
    } else {
      latest = Math.max(latest, statSync(full).mtimeMs);
    }
  }
  return latest;
}

function ensureLocalBuild() {
  const target = path.join(DIST_DIR, 'sheet-training.html');
  const relationHtml = path.join(DIST_DIR, 'relation.html');
  const needsBuild =
    !existsSync(target) ||
    !existsSync(relationHtml) ||
    statSync(target).mtimeMs <
      Math.max(
        newestMtime(path.join(ROOT, 'client', 'src')),
        statSync(path.join(ROOT, 'client', 'sheet-training.html')).mtimeMs,
        statSync(path.join(ROOT, 'client', 'relation.html')).mtimeMs,
      );
  if (needsBuild) {
    execSync('npx vite build', { cwd: ROOT, stdio: 'pipe' });
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

let server = null;
let baseUrl = '';
let browser = null;
const serverWriteViolations = [];

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      const method = (req.method || 'GET').toUpperCase();
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      if (method !== 'GET' && method !== 'HEAD') {
        if (reqUrl.pathname === '/api/progress') {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true }));
          return;
        }
        serverWriteViolations.push({ method, url: reqUrl.pathname });
        res.writeHead(405, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Writes forbidden in training integration tests' }));
        return;
      }
      if (reqUrl.pathname.startsWith('/api/')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end('{}');
        return;
      }
      const relPath = decodeURIComponent(reqUrl.pathname === '/' ? '/relation.html' : reqUrl.pathname).replace(
        /^\/+/,
        '',
      );
      const filePath = path.resolve(DIST_DIR, relPath);
      if (!filePath.startsWith(DIST_DIR) || !existsSync(filePath) || statSync(filePath).isDirectory()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      if (method === 'HEAD') {
        res.end();
        return;
      }
      res.end(readFileSync(filePath));
    });
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      resolve({ srv, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

before(async () => {
  if (SKIP) return;
  ensureLocalBuild();
  const started = await startStaticServer();
  server = started.srv;
  baseUrl = started.url;
  browser = await puppeteer.launch({
    executablePath: CHROMIUM,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
  });
});

after(async () => {
  if (browser) await browser.close();
  if (server) await new Promise((r) => server.close(r));
});

// --- Disposable context + strict network interception -------------------------
async function openDisposablePage({ allowProgressSync = false } = {}) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  const blockedExternal = [];
  const writeAttempts = [];
  const pageErrors = [];

  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const url = req.url();
    const method = req.method().toUpperCase();
    if (url.startsWith('data:') || url.startsWith('blob:')) {
      req.continue();
      return;
    }
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      blockedExternal.push({ method, url });
      req.abort('blockedbyclient');
      return;
    }
    if (parsed.origin !== baseUrl) {
      blockedExternal.push({ method, url });
      req.abort('blockedbyclient');
      return;
    }
    if (method !== 'GET' && method !== 'HEAD') {
      if (allowProgressSync && parsed.pathname === '/api/progress') {
        req.continue();
        return;
      }
      writeAttempts.push({ method, url });
      req.abort('blockedbyclient');
      return;
    }
    req.continue();
  });

  page.on('pageerror', (err) => {
    pageErrors.push(err?.message || String(err));
  });

  return {
    context,
    page,
    blockedExternal,
    writeAttempts,
    pageErrors,
    async close() {
      await context.close();
    },
  };
}

// --- Failure screenshot & diagnostic wrapper ----------------------------------
async function runWithCapture(page, meta, fn) {
  try {
    return await fn();
  } catch (err) {
    mkdirSync(FAILURE_DIR, { recursive: true });
    const safeStep = String(meta.step || 'step').replace(/[^a-z0-9_-]+/gi, '_');
    const shotPath = path.join(FAILURE_DIR, `lesson-${meta.lesson}-${safeStep}-${Date.now()}.png`);
    let observed = '';
    try {
      if (meta.getObserved) observed = (await meta.getObserved()) || '';
    } catch {
      /* best effort */
    }
    try {
      await page.screenshot({ path: shotPath, fullPage: true });
    } catch {
      /* best effort */
    }
    const detail = `Aula: ${meta.lesson} | Passo: ${meta.step} | Valor lido: ${observed || '(indisponível)'} | Captura: ${shotPath}`;
    console.error(`[sheet-browser-failure] ${detail}`);
    err.message = `${err.message}\n${detail}`;
    throw err;
  }
}

// --- Real-interaction helpers (clicks, keyboard, blur, dialogs — NO .value=) --
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

async function clearAndType(page, root, selector, text, { blurAfter = false } = {}) {
  const el = await root.waitForSelector(selector, { visible: true, timeout: 10000 });
  await el.click({ clickCount: 3 });
  await page.keyboard.press('Backspace');
  if (text) await page.keyboard.type(String(text));
  if (blurAfter) await page.keyboard.press('Tab');
}

async function editCellByKeyboard(page, root, productId, col, text) {
  const sel = `[data-product="${productId}"] td[data-col="${col}"]`;
  const cell = await root.waitForSelector(sel, { visible: true, timeout: 10000 });
  await cell.click();
  await page.keyboard.press('F2');
  const editor = await root.waitForSelector('.ss-inline-editor input, input.ss-inline-editor, textarea.ss-inline-editor', {
    visible: true,
    timeout: 10000,
  });
  await editor.click({ clickCount: 3 });
  await page.keyboard.press('Backspace');
  await page.keyboard.type(String(text));
  await page.keyboard.press('Enter');
  await delay(60);
}

async function readVisibleProducts(root) {
  return root.evaluate(() =>
    [...document.querySelectorAll('.spreadsheet-table tbody tr[data-row-idx]')].map((tr) => ({
      id: Number(tr.dataset.product),
      produto: tr.querySelector('td[data-col="1"]')?.textContent?.trim() ?? '',
      preco: tr.querySelector('td[data-col="2"]')?.textContent?.trim() ?? '',
      taxa: tr.querySelector('td[data-col="3"]')?.textContent?.trim() ?? '',
      moeda: tr.querySelector('td[data-col="4"]')?.textContent?.trim() ?? '',
      codigo: tr.querySelector('td[data-col="5"]')?.textContent?.trim() ?? '',
      col6: tr.querySelector('td[data-col="6"]')?.textContent?.trim() ?? '',
    })),
  );
}

async function waitForStepCount(getCount, expected, timeoutMs = 6000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if ((await getCount()) >= expected) return;
    await delay(30);
  }
  const actual = await getCount();
  assert.equal(actual, expected, `expected ${expected} completed steps, got ${actual}`);
}

async function waitForStatus(getStatus, predicate, label, timeoutMs = 6000) {
  const start = Date.now();
  let last = '';
  while (Date.now() - start < timeoutMs) {
    last = await getStatus();
    if (predicate(last)) return last;
    await delay(30);
  }
  assert.fail(`${label}: timed out waiting for status; last status was: ${JSON.stringify(last)}`);
}

// --- Per-lesson real-browser runners (shared between panel mode & direct mode) -
async function runLesson61(page, root, hooks, { withWrong = true } = {}) {
  const meta = { lesson: '61', step: 'init', getObserved: hooks.getObserved };
  await runWithCapture(page, meta, async () => {
    await root.waitForSelector('[data-product="1"] td[data-col="2"]', { visible: true, timeout: 10000 });
    if (withWrong) {
      meta.step = 'price-wrong';
      await editCellByKeyboard(page, root, 1, 2, '13');
      await hooks.expectWrong('13');
      assert.equal(await hooks.completedCount(), 0);
    }
    meta.step = 'price-correct';
    await editCellByKeyboard(page, root, 1, 2, '12,50');
    await waitForStepCount(hooks.completedCount, 1);

    if (withWrong) {
      meta.step = 'code-wrong';
      await editCellByKeyboard(page, root, 1, 5, '12');
      await hooks.expectWrong('12');
      assert.equal(await hooks.completedCount(), 1);
    }
    meta.step = 'code-correct';
    await editCellByKeyboard(page, root, 1, 5, '0012');
    await waitForStepCount(hooks.completedCount, 2);

    meta.step = 'verify-data';
    const rows = await readVisibleProducts(root);
    const rowA = rows.find((r) => r.id === 1);
    assert.ok(rowA, 'row A visible');
    assert.match(rowA.preco, /^12[.,]50?$/, `expected 12,50 in A Preço, got ${rowA.preco}`);
    assert.equal(rowA.codigo, '0012', `expected '0012' in A Código, got ${rowA.codigo}`);
  });
}

async function runLesson62(page, root, hooks, { withWrong = true, restartFresh = null } = {}) {
  const meta = { lesson: '62', step: 'init', getObserved: hooks.getObserved };
  await runWithCapture(page, meta, async () => {
    await root.waitForSelector('[data-product="2"] td[data-col="1"]', { visible: true, timeout: 10000 });
    const insertRow = async (name, price) => {
      await (await root.waitForSelector('[data-product="2"] td[data-col="1"]', { visible: true })).click();
      await (await root.waitForSelector('[data-testid="button-ss-insert-below"]', { visible: true })).click();
      await clearAndType(page, root, '.nested-relation-dialog input[data-col="1"]', name);
      await clearAndType(page, root, '.nested-relation-dialog input[data-col="2"]', price, { blurAfter: true });
      await (await root.waitForSelector('.nested-relation-dialog .save-record', { visible: true })).click();
      await delay(80);
    };

    if (withWrong && restartFresh) {
      meta.step = 'insert-wrong';
      await insertRow('Y', '15');
      await hooks.expectWrong('Y');
      assert.equal(await hooks.completedCount(), 0);
      root = await restartFresh();
      await root.waitForSelector('[data-product="2"] td[data-col="1"]', { visible: true, timeout: 10000 });
    }

    meta.step = 'insert-correct';
    await insertRow('X', '15');
    await waitForStepCount(hooks.completedCount, 1);
    let rows = await readVisibleProducts(root);
    assert.deepEqual(
      rows.map((r) => r.produto),
      ['A', 'B', 'X', 'C', 'D', 'E', 'F'],
      'X should be inserted directly below B',
    );

    if (withWrong) {
      meta.step = 'sort-wrong';
      await (await root.waitForSelector('.relation-th-sortable[data-col="3"]', { visible: true })).click();
      await delay(60);
      await hooks.expectWrong('Taxa');
      assert.equal(await hooks.completedCount(), 1);
      // Clear sort on Taxa by clicking twice more if needed, or click Preço directly (replaces sort)
    }

    meta.step = 'sort-correct';
    const priceHeader = '.relation-th-sortable[data-col="2"]';
    await (await root.waitForSelector(priceHeader, { visible: true })).click();
    await delay(80);
    await waitForStepCount(hooks.completedCount, 2);
    rows = await readVisibleProducts(root);
    assert.deepEqual(
      rows.map((r) => r.produto),
      ['A', 'X', 'B', 'C', 'D', 'E', 'F'],
      'ascending Preço sort places X between A and B',
    );

    meta.step = 'manual-order';
    await (await root.waitForSelector(priceHeader, { visible: true })).click(); // desc
    await delay(80);
    await (await root.waitForSelector(priceHeader, { visible: true })).click(); // manual
    await delay(80);
    await waitForStepCount(hooks.completedCount, 3);
    rows = await readVisibleProducts(root);
    assert.deepEqual(
      rows.map((r) => r.produto),
      ['A', 'B', 'X', 'C', 'D', 'E', 'F'],
      'manual order restores X after B',
    );

    meta.step = 'undo';
    await (await root.waitForSelector('[data-product="2"] td[data-col="1"]', { visible: true })).click();
    await page.keyboard.down('Control');
    await page.keyboard.press('KeyZ');
    await page.keyboard.up('Control');
    await delay(100);
    await waitForStepCount(hooks.completedCount, 4);
    rows = await readVisibleProducts(root);
    assert.deepEqual(
      rows.map((r) => r.produto),
      ['A', 'B', 'C', 'D', 'E', 'F'],
      'Ctrl+Z undoes insertion of X',
    );
  });
}

async function runLesson63(page, root, hooks, { withWrong = true, restartFresh = null } = {}) {
  const meta = { lesson: '63', step: 'init', getObserved: hooks.getObserved };
  await runWithCapture(page, meta, async () => {
    await root.waitForSelector('[data-testid="button-ss-add-formula"]', { visible: true, timeout: 10000 });
    const createFormula = async (formula) => {
      await (await root.waitForSelector('[data-testid="button-ss-add-formula"]', { visible: true })).click();
      await clearAndType(page, root, '.ss-calc-name', 'Dobro');
      await clearAndType(page, root, '.ss-calc-title', 'Dobro');
      await clearAndType(page, root, '.ss-calc-formula', formula);
      await (await root.waitForSelector('.ss-calc-confirm', { visible: true })).click();
      await delay(80);
    };

    if (withWrong && restartFresh) {
      meta.step = 'double-wrong';
      await createFormula('=25');
      await hooks.expectWrong('25');
      assert.equal(await hooks.completedCount(), 0);
      root = await restartFresh();
      await root.waitForSelector('[data-testid="button-ss-add-formula"]', { visible: true, timeout: 10000 });
    }

    meta.step = 'double-correct';
    await createFormula('=C1*2');
    await waitForStepCount(hooks.completedCount, 1);
    let rows = await readVisibleProducts(root);
    assert.match(rows.find((r) => r.id === 1).col6, /25/, 'Dobro of A should be 25');
    assert.match(rows.find((r) => r.id === 2).col6, /40/, 'Dobro of B should be 40');

    const applyOverride = async (expr) => {
      await (await root.waitForSelector('[data-product="2"] td[data-col="6"]', { visible: true })).click();
      await root.select('.ss-formula-scope-select', 'record');
      await clearAndType(page, root, '[data-testid="input-ss-formula"]', expr);
      await page.keyboard.press('Enter');
      await delay(80);
    };

    if (withWrong) {
      meta.step = 'override-wrong';
      await applyOverride('=55');
      await hooks.expectWrong('55');
      assert.equal(await hooks.completedCount(), 1);
    }

    meta.step = 'override-correct';
    await applyOverride('=60');
    await waitForStepCount(hooks.completedCount, 2);

    meta.step = 'verify-data';
    rows = await readVisibleProducts(root);
    const byId = Object.fromEntries(rows.map((r) => [r.id, r.col6]));
    assert.match(byId[1], /25/);
    assert.match(byId[2], /60/);
    assert.match(byId[3], /60/);
    assert.match(byId[4], /80/);
    assert.match(byId[5], /100/);
    assert.match(byId[6], /120/);
  });
}

async function runLesson64(page, root, hooks, { withWrong = true } = {}) {
  const meta = { lesson: '64', step: 'init', getObserved: hooks.getObserved };
  await runWithCapture(page, meta, async () => {
    await root.waitForSelector('[data-product="1"] .row-select-checkbox', { visible: true, timeout: 10000 });
    if (withWrong) {
      meta.step = 'first-wrong';
      await (await root.waitForSelector('[data-product="2"] .row-select-checkbox', { visible: true })).click();
      await delay(60);
      await hooks.expectWrong('B');
      assert.equal(await hooks.completedCount(), 0);
      await (await root.waitForSelector('[data-product="2"] .row-select-checkbox', { visible: true })).click();
      await delay(60);
    }

    meta.step = 'first-correct';
    await (await root.waitForSelector('[data-product="1"] .row-select-checkbox', { visible: true })).click();
    await waitForStepCount(hooks.completedCount, 1);

    meta.step = 'page-next';
    await (await root.waitForSelector('.btn-next', { visible: true })).click();
    await waitForStepCount(hooks.completedCount, 2);

    meta.step = 'both-select';
    await (await root.waitForSelector('[data-product="6"] .row-select-checkbox', { visible: true })).click();
    await waitForStepCount(hooks.completedCount, 3);

    if (withWrong) {
      meta.step = 'parallel-wrong';
      await (await root.waitForSelector('#common', { visible: true })).click();
      await (await root.waitForSelector('.ge-save-all', { visible: true })).click();
      await delay(80);
      await hooks.expectWrong('Alteração comum');
      assert.equal(await hooks.completedCount(), 3);
      // Close Group Edit dialog if still open before opening Parallel Edit
      const closeBtn = await root.$('.nested-relation-dialog .btn-close-dialog, .nested-relation-dialog .close-popup');
      if (closeBtn) {
        await closeBtn.click();
      } else {
        await page.keyboard.press('Escape');
      }
      await delay(80);
    }

    meta.step = 'parallel-correct';
    await (await root.waitForSelector('#parallel', { visible: true })).click();
    await root.waitForSelector('.multi-panel[data-row-idx="0"] input[data-col="2"]', { visible: true });
    await delay(100);
    await clearAndType(page, root, '.multi-panel[data-row-idx="0"] input[data-col="2"]', '11');
    await clearAndType(page, root, '.multi-panel[data-row-idx="5"] input[data-col="2"]', '61', { blurAfter: true });
    await (await root.waitForSelector('.mp-save-all', { visible: true })).click();
    await delay(80);
    await waitForStepCount(hooks.completedCount, 4);

    meta.step = 'common-correct';
    await (await root.waitForSelector('#common', { visible: true })).click();
    await root.waitForSelector('.ge-field-mode[data-col="3"]', { visible: true });
    await delay(100);
    await root.select('.ge-field-mode[data-col="3"]', 'set');
    await delay(60);
    await clearAndType(page, root, '.ge-field-edit input[data-col="3"]', '13', { blurAfter: true });
    await (await root.waitForSelector('.ge-save-all', { visible: true })).click();
    await delay(80);
    await waitForStepCount(hooks.completedCount, 5);

    meta.step = 'verify-data';
    // On page 2, verify F (id=6) has Preço 61 and Taxa 13
    let rows = await readVisibleProducts(root);
    const rowF = rows.find((r) => r.id === 6);
    assert.ok(rowF, 'row F visible on page 2');
    assert.match(rowF.preco, /61/);
    assert.equal(rowF.taxa, '13');
    // Go back to page 1, verify A (id=1) has Preço 11 and Taxa 13
    await (await root.waitForSelector('.btn-prev', { visible: true })).click();
    await delay(80);
    rows = await readVisibleProducts(root);
    const rowA = rows.find((r) => r.id === 1);
    assert.ok(rowA, 'row A visible on page 1');
    assert.match(rowA.preco, /11/);
    assert.equal(rowA.taxa, '13');
  });
}

async function runLesson65(page, root, hooks, { withWrong = true } = {}) {
  const meta = { lesson: '65', step: 'init', getObserved: hooks.getObserved };
  await runWithCapture(page, meta, async () => {
    await root.waitForSelector('[data-testid="input-quick-search"]', { visible: true, timeout: 10000 });
    if (withWrong) {
      meta.step = 'search-wrong';
      await clearAndType(page, root, '[data-testid="input-quick-search"]', 'EUR');
      await delay(80);
      await hooks.expectWrong('EUR');
      assert.equal(await hooks.completedCount(), 0);
    }

    meta.step = 'search-correct';
    await clearAndType(page, root, '[data-testid="input-quick-search"]', 'USD');
    await waitForStepCount(hooks.completedCount, 1);
    let rows = await readVisibleProducts(root);
    assert.deepEqual(
      rows.map((r) => r.produto),
      ['C', 'D'],
    );

    meta.step = 'select-C';
    await (await root.waitForSelector('[data-product="3"] .row-select-checkbox', { visible: true })).click();
    await waitForStepCount(hooks.completedCount, 2);

    if (withWrong) {
      meta.step = 'predict-wrong';
      await root.select('#predict', 'C');
      await delay(60);
      await hooks.expectWrong('C');
      const removeDisabled = await root.$eval('#remove', (el) => el.disabled);
      assert.equal(removeDisabled, true, '#remove must stay disabled on wrong prediction');
    }

    meta.step = 'predict-correct';
    await root.select('#predict', 'D');
    await waitForStepCount(hooks.completedCount, 3);

    meta.step = 'remove-cancel-first';
    await (await root.waitForSelector('#remove', { visible: true })).click();
    await (await root.waitForSelector('.confirm-dialog .btn-outline', { visible: true })).click();
    await delay(80);
    assert.equal(await hooks.completedCount(), 3, 'cancelling first removal must not complete step 4');
    rows = await readVisibleProducts(root);
    assert.deepEqual(
      rows.map((r) => r.produto),
      ['C', 'D'],
      'D must remain after cancelling removal',
    );

    meta.step = 'remove-confirm';
    await (await root.waitForSelector('#remove', { visible: true })).click();
    await (await root.waitForSelector('.confirm-dialog .btn-danger', { visible: true })).click();
    await delay(80);
    await waitForStepCount(hooks.completedCount, 4);

    meta.step = 'verify-data';
    rows = await readVisibleProducts(root);
    assert.deepEqual(
      rows.map((r) => r.produto),
      ['C'],
      'only C remains under USD search',
    );
    await clearAndType(page, root, '[data-testid="input-quick-search"]', '');
    await delay(80);
    rows = await readVisibleProducts(root);
    assert.deepEqual(
      rows.map((r) => r.produto),
      ['A', 'B', 'C', 'E', 'F'],
      'only D was removed; A, B, C, E, F are intact',
    );
  });
}

async function runLesson66(page, root, hooks, { withWrong = true } = {}) {
  const meta = { lesson: '66', step: 'init', getObserved: hooks.getObserved };
  await runWithCapture(page, meta, async () => {
    await root.waitForSelector('#restore', { visible: true, timeout: 10000 });
    let rows = await readVisibleProducts(root);
    assert.equal(rows.length, 5, 'starts with 5 rows (F missing)');
    assert.match(rows.find((r) => r.id === 1).preco, /99/);

    if (withWrong) {
      meta.step = 'restore-wrong-format';
      await (await root.waitForSelector('#format', { visible: true })).click();
      await delay(80);
      await hooks.expectWrong('formato');
      assert.equal(await hooks.completedCount(), 0);
      rows = await readVisibleProducts(root);
      assert.equal(rows.length, 5, 'format-only restore must not bring back F');
    }

    meta.step = 'restore-correct';
    await (await root.waitForSelector('#restore', { visible: true })).click();
    await delay(80);
    await waitForStepCount(hooks.completedCount, 1);

    meta.step = 'verify-data';
    rows = await readVisibleProducts(root);
    assert.deepEqual(
      rows.map((r) => r.produto),
      ['A', 'B', 'C', 'D', 'E', 'F'],
    );
    assert.match(rows.find((r) => r.id === 1).preco, /^10(?:,00)?$/);
  });
}

async function runLesson67(page, root, hooks, { withWrong = true } = {}) {
  const meta = { lesson: '67', step: 'init', getObserved: hooks.getObserved };
  await runWithCapture(page, meta, async () => {
    await root.waitForSelector('.pivot-rows', { visible: true, timeout: 10000 });
    if (withWrong) {
      meta.step = 'pivot-wrong-count';
      await root.select('.pivot-rows', '4');
      await root.select('.pivot-value-col', '2');
      await (await root.waitForSelector('.btn-generate-pivot', { visible: true })).click();
      await delay(80);
      await hooks.expectWrong('count');
      assert.equal(await hooks.completedCount(), 0);
    }

    meta.step = 'pivot-correct';
    await root.select('.pivot-rows', '4');
    await root.select('.pivot-value-col', '2');
    await root.select('.pivot-value-agg', 'sum');
    await (await root.waitForSelector('.btn-generate-pivot', { visible: true })).click();
    await delay(80);
    await waitForStepCount(hooks.completedCount, 1);

    meta.step = 'verify-data';
    const text = await root.$eval('.pivot-table-container', (el) => el.textContent);
    assert.match(text, /EUR[\s\S]*142,50/, `expected EUR 142,50 in pivot, got: ${text}`);
    assert.match(text, /USD[\s\S]*70,00/, `expected USD 70,00 in pivot, got: ${text}`);
  });
}

async function runLesson68(page, root, hooks, { withWrong = true } = {}) {
  const meta = { lesson: '68', step: 'init', getObserved: hooks.getObserved };
  await runWithCapture(page, meta, async () => {
    await root.waitForSelector('.corr-col-x', { visible: true, timeout: 10000 });
    if (withWrong) {
      meta.step = 'pearson-wrong-method';
      await root.select('.corr-col-x', '2');
      await root.select('.corr-col-y', '6');
      await root.select('.corr-method', 'spearman');
      await (await root.waitForSelector('.btn-calculate-corr', { visible: true })).click();
      await delay(80);
      await hooks.expectWrong('spearman');
      assert.equal(await hooks.completedCount(), 0);
    }

    meta.step = 'pearson-correct';
    await root.select('.corr-col-x', '2');
    await root.select('.corr-col-y', '6');
    await root.select('.corr-method', 'pearson');
    await (await root.waitForSelector('.btn-calculate-corr', { visible: true })).click();
    await delay(80);
    await waitForStepCount(hooks.completedCount, 1);

    meta.step = 'verify-data';
    const text = await root.$eval('.correlation-result', (el) => el.textContent);
    assert.match(text, /1\.0000|1,0000/, `expected r = 1 in correlation result, got: ${text}`);
    assert.match(text, /n\s*=\s*6/, `expected 6 pairs (n = 6) in correlation result, got: ${text}`);
  });
}

const RUNNERS = {
  61: runLesson61,
  62: runLesson62,
  63: runLesson63,
  64: runLesson64,
  65: runLesson65,
  66: runLesson66,
  67: runLesson67,
  68: runLesson68,
};

// --- Tests --------------------------------------------------------------------
if (SKIP) {
  test(`sheet training Chromium suite skipped: ${skipReason}`, { skip: skipReason }, () => {});
}

test('catalog preserves 151 unique action IDs and 47 published lessons', () => {
  const all = lessonCatalog(INTERFACE_CLASS_JSON, INTERFACE_CLASS_ACTION_JSON);
  const regular = lessonCatalog(INTERFACE_CLASS_JSON, INTERFACE_CLASS_ACTION_JSON, 'regular');
  const training = lessonCatalog(INTERFACE_CLASS_JSON, INTERFACE_CLASS_ACTION_JSON, 'training');
  assert.equal(all.leaves.length, 47);
  assert.equal(regular.leaves.length, 39);
  assert.equal(training.leaves.length, 8);
  assert.equal(INTERFACE_CLASS_ACTION_JSON.items.length, 151);
  const idIdx = Object.keys(INTERFACE_CLASS_ACTION_JSON.columns).indexOf('ID');
  assert.equal(new Set(INTERFACE_CLASS_ACTION_JSON.items.map((r) => String(r[idIdx]))).size, 151);
});

for (const id of [61, 62, 63, 64, 65, 66, 67, 68]) {
  test(`direct start in disposable profile: lesson ${id}`, { skip: SKIP }, async () => {
    const env = await openDisposablePage();
    try {
      await env.page.evaluateOnNewDocument(() => {
        window.__sheetEvents = [];
        window.addEventListener('sheet-step', (e) => window.__sheetEvents.push(e.detail));
      });
      await env.page.goto(`${baseUrl}/sheet-training.html#${id}`, { waitUntil: 'networkidle0' });

      const hooks = {
        completedCount: () => env.page.evaluate(() => window.__sheetEvents.filter((e) => e.success).length),
        getObserved: () =>
          env.page.evaluate(() => {
            const last = window.__sheetEvents.at(-1);
            return last?.observed || last?.help || '';
          }),
        expectWrong: async (needle) => {
          const last = await waitForStatus(
            () =>
              env.page.evaluate(() => {
                const ev = window.__sheetEvents.at(-1);
                return ev && !ev.success ? ev.help || '' : '';
              }),
            (msg) => msg.startsWith('Lido:'),
            `lesson ${id} wrong attempt feedback`,
          );
          assert.match(last, new RegExp(needle, 'i'), `expected observed value ${needle} in feedback: ${last}`);
        },
      };

      const restartFresh = async () => {
        await env.page.reload({ waitUntil: 'networkidle0' });
        return env.page;
      };

      await RUNNERS[id](env.page, env.page, hooks, { withWrong: true, restartFresh });
      assert.equal(env.writeAttempts.length, 0, `unexpected write attempts: ${JSON.stringify(env.writeAttempts)}`);
      assert.equal(env.pageErrors.length, 0, `page errors: ${JSON.stringify(env.pageErrors)}`);
    } finally {
      await env.close();
    }
  });
}

test(
  'navigation from /relation.html Aulas button through all 8 lessons, repeat without double credit, restart and unified 40/594 credit',
  { skip: SKIP },
  async () => {
    const env = await openDisposablePage({ allowProgressSync: true });
    try {
      await env.page.goto(`${baseUrl}/relation.html`, { waitUntil: 'domcontentloaded' });
      await env.page.waitForFunction(() => !document.getElementById('relation-loading-indicator'), { timeout: 20000 });
      const aulasBtn = await env.page.waitForSelector('.lesson-hint-icon', { visible: true, timeout: 15000 });
      await aulasBtn.click();

      await env.page.waitForSelector('.lesson-panel .lesson-panel-list', { visible: true, timeout: 10000 });
      // Verify Spreadsheet group (60) sits inside Initiation (1) right after Table (11) and before Cards (20)
      const initOrder = await env.page.evaluate(() => {
        const init = document.querySelector('[data-lesson-id="1"]');
        return [...init.nextElementSibling.children]
          .filter((el) => el.matches('.lesson-item'))
          .map((el) => el.dataset.lessonId);
      });
      assert.deepEqual(initOrder, ['2', '3', '4', '11', '60', '20', '21', '22']);
      // Expand Spreadsheet group (60) inside Initiation (1)
      const group60 = await env.page.waitForSelector('[data-lesson-id="60"]', { visible: true });
      const expanded60 = await group60.evaluate((el) => el.getAttribute('aria-expanded') === 'true');
      if (!expanded60) await group60.click();
      await env.page.waitForSelector('[data-lesson-id="61"]', { visible: true });
      for (const id of [61, 62, 63, 64, 65, 66, 67, 68]) {
        assert.ok(await env.page.$(`[data-lesson-id="${id}"]`), `lesson ${id} listed in panel`);
      }

      let expectedScore = 0;
      for (const id of [61, 62, 63, 64, 65, 66, 67, 68]) {
        await (await env.page.waitForSelector(`[data-lesson-id="${id}"]`, { visible: true })).click();
        const getFrame = async () => {
          const iframeEl = await env.page.waitForSelector('.lesson-panel iframe', { visible: true, timeout: 10000 });
          const src = await env.page.$eval('.lesson-panel iframe', (el) => el.getAttribute('src'));
          assert.equal(src, `/sheet-training.html#${id}`);
          const frame = await iframeEl.contentFrame();
          await frame.waitForSelector('main.relation-container', { timeout: 10000 });
          await env.page.waitForFunction(
            () => {
              const f = document.querySelector('.lesson-panel iframe');
              return !!f?.contentDocument?.querySelector('.spreadsheet-table, .pivot-rows, .corr-col-x');
            },
            { timeout: 10000 },
          );
          return frame;
        };

        const hooks = {
          completedCount: () =>
            env.page.evaluate(() => document.querySelectorAll('.lesson-panel .lesson-action-item.completed').length),
          getObserved: () =>
            env.page.evaluate(() => {
              const s = document.querySelector('.lesson-panel [role=status]');
              return s?.dataset?.observed || s?.textContent || '';
            }),
          expectWrong: async (needle) => {
            const msg = await waitForStatus(
              () => env.page.$eval('.lesson-panel [role=status]', (el) => el.textContent || ''),
              (text) => text.startsWith('Lido:'),
              `panel lesson ${id} wrong attempt feedback`,
            );
            assert.match(msg, new RegExp(needle, 'i'), `expected observed value ${needle} in panel status: ${msg}`);
            const pts = await env.page.$eval('.lesson-panel .lesson-panel-points', (el) => el.textContent);
            assert.match(pts, new RegExp(`^${expectedScore} / 594`), 'wrong attempt must not award points');
          },
        };

        const restartFresh = async () => {
          await (await env.page.waitForSelector('[data-testid="lesson-restart"]', { visible: true })).click();
          await delay(80);
          return getFrame();
        };

        // First run: wrong attempt + correct completion (+5 points)
        const frame1 = await getFrame();
        await RUNNERS[id](env.page, frame1, hooks, { withWrong: true, restartFresh });
        expectedScore += 5;
        const ptsAfterFirst = await env.page.$eval('.lesson-panel .lesson-panel-points', (el) => el.textContent);
        assert.match(ptsAfterFirst, new RegExp(`^${expectedScore} / 594`), `score after lesson ${id}`);
        const statusFirst = await env.page.$eval('.lesson-panel [role=status]', (el) => el.textContent);
        assert.match(statusFirst, /\+5/, `first completion of ${id} should show +5`);

        // Clean restart & repeat: must NOT award double points
        const frame2 = await restartFresh();
        assert.equal(await hooks.completedCount(), 0, `restart of ${id} resets completed steps to 0`);
        await RUNNERS[id](env.page, frame2, hooks, { withWrong: false });
        const ptsAfterRepeat = await env.page.$eval('.lesson-panel .lesson-panel-points', (el) => el.textContent);
        assert.match(ptsAfterRepeat, new RegExp(`^${expectedScore} / 594`), `repeat of ${id} must not double-credit`);
        const statusRepeat = await env.page.$eval('.lesson-panel [role=status]', (el) => el.textContent);
        assert.doesNotMatch(statusRepeat, /\+5/, `repeat of ${id} must not show +5 again`);

        // Return to list and verify completion tick
        await (await env.page.waitForSelector('[data-testid="lesson-back"]', { visible: true })).click();
        await env.page.waitForSelector('.lesson-panel .lesson-panel-list', { visible: true });
        // Re-expand group 60 if collapsed
        const visible61 = await env.page.$eval(`[data-lesson-id="${id}"]`, (el) => el.offsetParent !== null);
        if (!visible61) {
          await (await env.page.waitForSelector('[data-lesson-id="60"]', { visible: true })).click();
        }
        const icon = await env.page.$eval(`[data-lesson-id="${id}"] .lesson-status-icon`, (el) =>
          el.textContent.trim(),
        );
        assert.equal(icon, '✓', `lesson ${id} marked completed in panel list`);
      }

      // Verify unified 40-point credit in the main course progress with no legacy sheet-training key
      const storageAudit = await env.page.evaluate(() => {
        const trainingKey = Object.keys(localStorage).find((k) => k.startsWith('sheet-training:'));
        return {
          trainingKey,
          interfaceScore: localStorage.getItem('interface_score'),
          completedLessons: JSON.parse(localStorage.getItem('lesson_completed_lessons') || '{}'),
          completedActions: JSON.parse(localStorage.getItem('lesson_completed_actions') || '{}'),
          headerPoints: document.querySelector('.lesson-panel .lesson-panel-points')?.textContent || '',
          completedSummary: document.querySelector('[data-testid="text-completed-lessons"]')?.textContent || '',
        };
      });
      assert.equal(storageAudit.trainingKey, undefined, 'no separate sheet-training key should be written');
      assert.equal(Object.keys(storageAudit.completedLessons).length, 8);
      assert.equal(
        Object.values(storageAudit.completedLessons).reduce((s, v) => s + Number(v.points || 0), 0),
        40,
      );
      assert.equal(Number(storageAudit.interfaceScore || 0), 40, 'unified score must equal 40');
      assert.deepEqual(storageAudit.completedActions, {}, 'no regular action may be credited');
      assert.match(storageAudit.headerPoints, /\b40\b/, `main header must reflect 40 points: ${storageAudit.headerPoints}`);
      assert.match(
        storageAudit.completedSummary,
        /\b8\b/,
        `completed count must reflect 8 lessons: ${storageAudit.completedSummary}`,
      );
      assert.equal(env.writeAttempts.length, 0, `unexpected write attempts: ${JSON.stringify(env.writeAttempts)}`);
      assert.equal(serverWriteViolations.length, 0, `server write violations: ${JSON.stringify(serverWriteViolations)}`);
      assert.equal(env.pageErrors.length, 0, `page errors: ${JSON.stringify(env.pageErrors)}`);
    } finally {
      await env.close();
    }
  },
);

test(
  'cross-cutting: dynamic calculated field recalculates coherently in Spreadsheet and Correlation after inline price edit',
  { skip: SKIP },
  async () => {
    const env = await openDisposablePage();
    const meta = {
      lesson: 'cross-cutting',
      step: 'setup',
      getObserved: () =>
        env.page.evaluate(() => {
          const rows = [...document.querySelectorAll('.spreadsheet-table tbody tr[data-row-idx]')].map((tr) =>
            [...tr.querySelectorAll('td[data-col]')].map((td) => td.textContent.trim()).join('|'),
          );
          const corr = document.querySelector('.correlation-result')?.textContent?.trim() || '';
          return `rows=[${rows.join('; ')}] corr=${corr}`;
        }),
    };
    try {
      await runWithCapture(env.page, meta, async () => {
        const token = 'sheet_dynamic_calc_test';
        const rel = {
          name: 'TreinoDinamico',
          pot: 'relation',
          guid: '',
          columns: { id: 'id', Produto: 'string', Preço: 'float', Taxa: 'int', Moeda: 'string' },
          items: [
            [1, 'A', 10, 6, 'EUR'],
            [2, 'B', 20, 23, 'EUR'],
            [3, 'C', 30, 6, 'USD'],
            [4, 'D', 40, 23, 'USD'],
            [5, 'E', 50, 23, 'EUR'],
            [6, 'F', 60, 23, 'EUR'],
          ],
          log: [],
          options: {},
          rel_options: {
            editable: true,
            show_natural_order: true,
            show_id: true,
            show_multicheck: true,
            single_item_mode: 'dialog',
            show_stats: false,
            general_view_options: ['Spreadsheet', 'Analysis'],
            general_always_visible_options: [],
            show_templates: false,
            uiState: { sortCriteria: [], pageSize: 10 },
          },
        };
        await env.page.evaluateOnNewDocument(
          (tok, data) => {
            sessionStorage.setItem(tok, JSON.stringify(data));
            localStorage.setItem('relation_decimal_sep', ',');
            localStorage.setItem('relation_thousands_sep', '.');
          },
          token,
          rel,
        );

        await env.page.goto(`${baseUrl}/relation.html?open_tab_token=${token}`, { waitUntil: 'domcontentloaded' });
        await env.page.waitForFunction(() => !document.getElementById('relation-loading-indicator'), { timeout: 20000 });
        await env.page.waitForSelector('[data-testid="button-ss-add-formula"]', { visible: true, timeout: 15000 });

        // 1. Create dynamic calculated column Dobro = C1 * 2
        meta.step = 'create-dynamic-column';
        const addBtn = await env.page.waitForSelector('[data-testid="button-ss-add-formula"]', { visible: true });
        await addBtn.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await delay(50);
        await addBtn.click();
        await env.page.waitForSelector('.ss-calc-dialog-overlay .ss-calc-name', { visible: true, timeout: 10000 });
        await clearAndType(env.page, env.page, '.ss-calc-name', 'Dobro');
        await clearAndType(env.page, env.page, '.ss-calc-title', 'Dobro');
        await clearAndType(env.page, env.page, '.ss-calc-formula', '=C1*2');
        await (await env.page.waitForSelector('.ss-calc-confirm', { visible: true })).click();
        await delay(100);

        const readGridPair = () =>
          env.page.evaluate(() =>
            [...document.querySelectorAll('.spreadsheet-table tbody tr[data-row-idx]')].map((tr) => ({
              produto: tr.querySelector('td[data-col="1"]')?.textContent?.trim(),
              preco: tr.querySelector('td[data-col="2"]')?.textContent?.trim(),
              dobro: tr.querySelector('td[data-col="5"]')?.textContent?.trim(),
            })),
          );

        let grid = await readGridPair();
        assert.match(grid[0].dobro, /^20(?:,00)?$/, `initial Dobro(A) should be 20, got ${grid[0].dobro}`);
        assert.match(grid[1].dobro, /^40(?:,00)?$/, `initial Dobro(B) should be 40, got ${grid[1].dobro}`);

        // 2. Inline keyboard price change on row A (10 -> 15) and verify grid recalculates Dobro(A) to 30
        meta.step = 'inline-price-edit';
        const priceCellA = await env.page.waitForSelector(
          '.spreadsheet-table tbody tr[data-row-idx="0"] td[data-col="2"]',
          { visible: true },
        );
        await priceCellA.click();
        await env.page.keyboard.press('F2');
        const editor = await env.page.waitForSelector('.ss-inline-editor input, input.ss-inline-editor', {
          visible: true,
        });
        await editor.click({ clickCount: 3 });
        await env.page.keyboard.press('Backspace');
        await env.page.keyboard.type('15');
        await env.page.keyboard.press('Enter');
        await delay(100);

        grid = await readGridPair();
        assert.match(grid[0].preco, /^15(?:,00)?$/, `updated Preço(A) should be 15, got ${grid[0].preco}`);
        assert.match(grid[0].dobro, /^30(?:,00)?$/, `recalculated Dobro(A) should be 30, got ${grid[0].dobro}`);

        // 3. Switch to Analysis view and verify Pearson(Preço, Dobro) = 1.0000 with n = 6
        meta.step = 'analysis-pearson-perfect';
        await (await env.page.waitForSelector('.view-tab[data-view="analysis"]', { visible: true })).click();
        await env.page.waitForSelector('.corr-col-x', { visible: true });
        await env.page.select('.corr-col-x', '2');
        await env.page.select('.corr-col-y', '5');
        await env.page.select('.corr-method', 'pearson');
        await (await env.page.waitForSelector('.btn-calculate-corr', { visible: true })).click();
        await delay(100);

        let corrText = await env.page.$eval('.correlation-result', (el) => el.textContent);
        assert.match(corrText, /1\.0000|1,0000/, `expected r = 1 for dynamic Dobro = 2*Preço, got: ${corrText}`);
        assert.match(corrText, /n\s*=\s*6/, `expected n = 6, got: ${corrText}`);

        // 4. Switch back to Spreadsheet, add a record override =100 on A's Dobro, verify Analysis updates r < 1
        meta.step = 'override-and-recalculate-analysis';
        await (await env.page.waitForSelector('.view-tab[data-view="spreadsheet"]', { visible: true })).click();
        await env.page.waitForSelector('.spreadsheet-table tbody tr[data-row-idx="0"] td[data-col="5"]', {
          visible: true,
        });
        await (
          await env.page.waitForSelector('.spreadsheet-table tbody tr[data-row-idx="0"] td[data-col="5"]', {
            visible: true,
          })
        ).click();
        await env.page.select('.ss-formula-scope-select', 'record');
        await clearAndType(env.page, env.page, '[data-testid="input-ss-formula"]', '=100');
        await env.page.keyboard.press('Enter');
        await delay(100);

        grid = await readGridPair();
        assert.match(grid[0].dobro, /^100(?:,00)?$/, `overridden Dobro(A) should be 100, got ${grid[0].dobro}`);

        await (await env.page.waitForSelector('.view-tab[data-view="analysis"]', { visible: true })).click();
        await env.page.waitForSelector('.corr-col-x', { visible: true });
        await env.page.select('.corr-col-x', '2');
        await env.page.select('.corr-col-y', '5');
        await env.page.select('.corr-method', 'pearson');
        await (await env.page.waitForSelector('.btn-calculate-corr', { visible: true })).click();
        await delay(100);

        const rVal = await env.page.$eval('.correlation-result .correlation-value', (el) =>
          Number(el.textContent.trim().replace(',', '.')),
        );
        assert.ok(Number.isFinite(rVal) && rVal < 0.99, `expected r < 0.99 after breaking linearity, got ${rVal}`);
        assert.equal(env.writeAttempts.length, 0, `unexpected write attempts: ${JSON.stringify(env.writeAttempts)}`);
        assert.equal(env.pageErrors.length, 0, `page errors: ${JSON.stringify(env.pageErrors)}`);
      });
    } finally {
      await env.close();
    }
  },
);
