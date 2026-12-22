/**
 * Real-browser verification of local browser recovery and persistence indicators
 * using disposable temporary Chromium user-data profiles.
 *
 * Scenarios verified (logging ONLY observed states, never record contents):
 *  1. Profile A (empty startup): open "Todos os Produtos" -> 0 rows, no local-recovery
 *     label, no "Alterações pendentes", no "Sincronizado".
 *  2. Profile A (create 7 products + wait for local IDB save): 7 rows in table,
 *     persisted in IndexedDB (`relbuilder_offline` / `relations` / `all_product`),
 *     shows "Alterações pendentes", does NOT show "Sincronizado".
 *  3. Profile A (reload): open "Todos os Produtos" -> 7 rows recovered from local
 *     IndexedDB, shows "Dados locais recuperados neste navegador" with formatted date,
 *     shows "Alterações pendentes", does NOT show "Sincronizado".
 *  4. Profile B (fresh disposable profile): open "Todos os Produtos" -> 0 rows,
 *     no local-recovery label, no "Alterações pendentes", no "Sincronizado".
 *  5. Profile C (IndexedDB unavailable): open "Todos os Produtos" -> shows
 *     "Apenas nesta sessão", creating a product keeps it in memory without erasing
 *     in-memory data and without initiating any `/api/sync/` request.
 *
 * Auto-skips cleanly if no Chromium binary or `puppeteer-core` is available.
 */

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer as createViteServer } from 'vite';

function resolveChromium() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) return process.env.PUPPETEER_EXECUTABLE_PATH;
  for (const bin of ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']) {
    try {
      const p = execSync(`which ${bin}`, { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString().trim();
      if (p) return p;
    } catch { /* try next */ }
  }
  return null;
}

const CHROMIUM = resolveChromium();
let puppeteer = null;
let skipReason = null;

if (!CHROMIUM) {
  skipReason = 'no Chromium binary found';
} else {
  try {
    puppeteer = (await import('puppeteer-core')).default;
  } catch {
    skipReason = 'puppeteer-core is not installed';
  }
}

const SKIP = skipReason || false;

let viteServer = null;
let baseUrl = null;
const tempDirs = [];

function createDisposableProfileDir(tag) {
  const dir = mkdtempSync(join(tmpdir(), `relbuilder-${tag}-`));
  tempDirs.push(dir);
  return dir;
}

async function launchWithProfile(userDataDir) {
  return puppeteer.launch({
    executablePath: CHROMIUM,
    headless: 'new',
    userDataDir,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
    ],
  });
}

async function openAllProducts(page) {
  await page.waitForSelector('[data-testid="menu-all-products"]', { timeout: 20000 });
  await page.evaluate(() => {
    const item = document.querySelector('[data-testid="menu-all-products"]');
    if (item) item.click();
  });
  await page.waitForFunction(
    () => {
      const h2 = document.getElementById('relation-title-h2');
      return h2 && /Todos os Produtos|All Products/i.test(h2.textContent || '');
    },
    { timeout: 15000 }
  );
  // Wait for relation table or empty state to finish mounting.
  await page.waitForSelector('.relation-main-instance [data-testid="button-new-quick"]', { timeout: 15000 });
}

async function readObservedState(page) {
  return page.evaluate(() => {
    const rows = document.querySelectorAll('.relation-main-instance tbody tr[data-row-idx], .relation-main-instance tbody tr.data-row');
    const indicator = document.getElementById('relation-persistence-status');
    const badges = indicator
      ? Array.from(indicator.querySelectorAll('.persistence-pill')).map((p) => ({
          status: p.dataset.status,
          text: p.textContent,
        }))
      : [];
    return {
      rowCount: rows.length,
      indicatorVisible: indicator ? !indicator.hidden : false,
      origin: indicator ? indicator.dataset.origin : null,
      sync: indicator ? indicator.dataset.sync : null,
      badges,
    };
  });
}

async function readIdbAllProductSummary(page) {
  return page.evaluate(() => new Promise((resolve) => {
    try {
      const req = indexedDB.open('relbuilder_offline', 1);
      req.onerror = () => resolve({ ok: false, count: 0, hasSavedAt: false });
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('relations')) {
          db.close();
          resolve({ ok: true, count: 0, hasSavedAt: false });
          return;
        }
        const tx = db.transaction('relations', 'readonly');
        const getReq = tx.objectStore('relations').get('all_product');
        getReq.onerror = () => {
          db.close();
          resolve({ ok: false, count: 0, hasSavedAt: false });
        };
        getReq.onsuccess = () => {
          const rec = getReq.result;
          db.close();
          resolve({
            ok: true,
            exists: !!rec,
            itemCount: rec && rec.data && Array.isArray(rec.data.items) ? rec.data.items.length : 0,
            hasSavedAt: !!(rec && Number.isFinite(rec.savedAt)),
          });
        };
      };
    } catch {
      resolve({ ok: false, count: 0, hasSavedAt: false });
    }
  }));
}

async function createProductsViaUi(page, count) {
  await page.click('.relation-main-instance [data-testid="button-new-quick"]');
  await page.waitForSelector('.save-record', { timeout: 10000 });
  for (let i = 0; i < count; i += 1) {
    const isLast = i === count - 1;
    const selector = isLast ? '.save-record' : '.save-and-new';
    await page.waitForSelector(selector, { timeout: 10000 });
    await page.click(selector);
    const expectedCount = i + 1;
    await page.waitForFunction(
      (n) => document.querySelectorAll('.relation-main-instance tbody tr[data-row-idx], .relation-main-instance tbody tr.data-row').length >= n,
      { timeout: 10000 },
      expectedCount
    );
  }
}

before(async () => {
  if (SKIP) return;
  const viteConfig = (await import('../vite.config.js')).default;
  viteServer = await createViteServer({
    ...viteConfig,
    configFile: false,
    logLevel: 'silent',
    server: {
      host: '127.0.0.1',
      port: 0,
      strictPort: false,
      hmr: false,
    },
  });
  await viteServer.listen();
  const addr = viteServer.httpServer.address();
  baseUrl = `http://127.0.0.1:${addr.port}/relation.html`;
});

after(async () => {
  if (viteServer) {
    await viteServer.close();
    viteServer = null;
  }
  for (const dir of tempDirs) {
    try { rmSync(dir, { recursive: true, force: true }); } catch { /* ignore */ }
  }
});

test('disposable browser profiles: empty start -> 7 products -> reload (7) -> fresh profile (0) -> IDB unavailable', { skip: SKIP, timeout: 120000 }, async (t) => {
  const observedStates = [];

  // ── 1-3. Profile A: empty start -> create 7 products -> wait IDB -> reload ─
  const profileA = createDisposableProfileDir('profile-a');
  let browserA = await launchWithProfile(profileA);
  try {
    const pageA = await browserA.newPage();
    await pageA.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await openAllProducts(pageA);

    const startStateA = await readObservedState(pageA);
    observedStates.push({ step: 'profileA_empty_start', ...startStateA });
    assert.equal(startStateA.rowCount, 0);
    assert.equal(startStateA.badges.some((b) => b.status === 'local-recovered'), false);
    assert.equal(startStateA.badges.some((b) => b.status === 'pending'), false);
    assert.equal(startStateA.badges.some((b) => b.status === 'synced'), false);

    // Create 7 products via real UI
    await createProductsViaUi(pageA, 7);

    // Wait for debounced IndexedDB save (600ms) to persist all 7 products
    await pageA.waitForFunction(
      () => new Promise((resolve) => {
        const req = indexedDB.open('relbuilder_offline', 1);
        req.onerror = () => resolve(false);
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('relations')) { db.close(); resolve(false); return; }
          const tx = db.transaction('relations', 'readonly');
          const g = tx.objectStore('relations').get('all_product');
          g.onerror = () => { db.close(); resolve(false); };
          g.onsuccess = () => {
            const rec = g.result;
            db.close();
            resolve(!!(rec && rec.data && Array.isArray(rec.data.items) && rec.data.items.length === 7 && Number.isFinite(rec.savedAt)));
          };
        };
      }),
      { timeout: 10000 }
    );

    const idbSummary = await readIdbAllProductSummary(pageA);
    assert.equal(idbSummary.itemCount, 7);
    assert.equal(idbSummary.hasSavedAt, true);

    const afterCreateStateA = await readObservedState(pageA);
    observedStates.push({ step: 'profileA_after_create_7', ...afterCreateStateA });
    assert.equal(afterCreateStateA.rowCount, 7);
    assert.equal(afterCreateStateA.sync, 'pending');
    assert.ok(afterCreateStateA.badges.some((b) => b.status === 'pending' && b.text === 'Alterações pendentes'));
    assert.equal(afterCreateStateA.badges.some((b) => b.status === 'synced'), false);

    // Reload in the same browser profile
    await pageA.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await openAllProducts(pageA);

    const reloadedStateA = await readObservedState(pageA);
    observedStates.push({ step: 'profileA_after_reload', ...reloadedStateA });
    assert.equal(reloadedStateA.rowCount, 7);
    assert.equal(reloadedStateA.origin, 'local-recovered');
    assert.equal(reloadedStateA.sync, 'pending');
    const recBadge = reloadedStateA.badges.find((b) => b.status === 'local-recovered');
    assert.ok(recBadge, 'expected local-recovered badge after reload');
    assert.ok(recBadge.text.includes('Dados locais recuperados neste navegador'));
    assert.ok(/\d/.test(recBadge.text), 'expected formatted saved date in local-recovered badge');
    assert.ok(reloadedStateA.badges.some((b) => b.status === 'pending' && b.text === 'Alterações pendentes'));
    assert.equal(reloadedStateA.badges.some((b) => b.status === 'synced'), false);
  } finally {
    await browserA.close();
    browserA = null;
  }

  // ── 4. Profile B: fresh disposable profile opens with 0 products ──────────
  const profileB = createDisposableProfileDir('profile-b');
  let browserB = await launchWithProfile(profileB);
  try {
    const pageB = await browserB.newPage();
    await pageB.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await openAllProducts(pageB);

    const stateB = await readObservedState(pageB);
    observedStates.push({ step: 'profileB_fresh', ...stateB });
    assert.equal(stateB.rowCount, 0);
    assert.equal(stateB.origin, 'catalog');
    assert.equal(stateB.badges.some((b) => b.status === 'local-recovered'), false);
    assert.equal(stateB.badges.some((b) => b.status === 'pending'), false);
    assert.equal(stateB.badges.some((b) => b.status === 'synced'), false);
  } finally {
    await browserB.close();
    browserB = null;
  }

  // ── 5. Profile C: IndexedDB unavailable -> "Apenas nesta sessão", no sync ─
  const profileC = createDisposableProfileDir('profile-c-no-idb');
  let browserC = await launchWithProfile(profileC);
  try {
    const pageC = await browserC.newPage();
    const syncRequests = [];
    pageC.on('request', (req) => {
      if (req.url().includes('/api/sync/')) syncRequests.push(req.url());
    });
    await pageC.evaluateOnNewDocument(() => {
      Object.defineProperty(window, 'indexedDB', {
        get() { return undefined; },
        configurable: true,
      });
    });

    await pageC.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await openAllProducts(pageC);

    const stateCBefore = await readObservedState(pageC);
    observedStates.push({ step: 'profileC_no_idb_open', ...stateCBefore, syncRequests: syncRequests.length });
    assert.equal(stateCBefore.origin, 'session-only');
    assert.ok(stateCBefore.badges.some((b) => b.status === 'session-only' && b.text === 'Apenas nesta sessão'));

    // Create 1 product in memory: must stay in memory, show "Apenas nesta sessão", and trigger 0 sync requests
    await createProductsViaUi(pageC, 1);
    const stateCAfter = await readObservedState(pageC);
    observedStates.push({ step: 'profileC_no_idb_after_create', ...stateCAfter, syncRequests: syncRequests.length });
    assert.equal(stateCAfter.rowCount, 1);
    assert.equal(stateCAfter.origin, 'session-only');
    assert.ok(stateCAfter.badges.some((b) => b.status === 'session-only' && b.text === 'Apenas nesta sessão'));
    assert.equal(syncRequests.length, 0);
  } finally {
    await browserC.close();
    browserC = null;
  }

  // Record only state summaries (no record contents).
  t.diagnostic(JSON.stringify(observedStates));
});
