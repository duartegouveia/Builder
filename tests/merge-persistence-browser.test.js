/**
 * Real-browser verification of Merge ("Fundir") and Undo ("Anular") local
 * persistence in IndexedDB (`relbuilder_offline` -> `relations` -> `all_product`)
 * using independent disposable Chromium user-data profiles.
 *
 * Scenarios verified:
 *  1. Profile 1 (Confirm returning to A = 10 + Cancel first confirmation):
 *     Create RBTEST4-A (price 10, VAT 6, minQty 0, active false, notes null) and
 *     RBTEST4-B (price 20, VAT 23, minQty 5, active true, notes "Nota B"), wait
 *     for both in IndexedDB, switch fields to B and back to A, cancel the first
 *     confirmation (both rows intact in DOM and IDB), confirm the second, wait
 *     for IDB save (1 row), reload -> only A (price 10, 0/false/null) remains.
 *  2. Profile 2 (Confirm choosing B as last source = 20):
 *     Create A (10) and B (20), open Fundir, pick B's price (20) as last source,
 *     confirm, wait for IDB save, reload -> only A with price 20 remains.
 *  3. Profile 3 (Undo after 1-row IDB save within toast window):
 *     Create A (10) and B (20), merge picking B's price (20), wait until IDB
 *     persists the 1-row merge, click "Anular" before the 5s toast closes,
 *     verify IDs, order, selection and operation history (merge + undo_merge),
 *     wait for IDB save (2 rows), reload -> A (10) and B (20) recovered in order.
 *  4. Profile 4 (Immediate Undo — debounced save coalescing):
 *     Create A (10) and B (20), merge picking B's price (20), click "Anular"
 *     immediately before the 600ms debounce fires, wait for IDB save, reload ->
 *     A (10) and B (20) recovered in initial order.
 *  5. Profile 5 (Non-first destination + null/0/false fields — undo and confirm):
 *     Create X (pos 0, price 30, minQty 5, active true, notes "Nota X"),
 *     M (pos 1, price 15, minQty 2, active true, notes "Nota M"),
 *     T (pos 2, price 0, minQty 0, active false, notes null).
 *     Select T first then X so destination is at index 2 (non-first). Verify both
 *     undo and confirmed merge persist across reload with exact IDs, order, and
 *     null/0/false values.
 *
 * Across all profiles:
 *  - Assert 0 external write requests (no POST/PUT/PATCH/DELETE or /api/sync/).
 *  - Assert UI pending badge matches the local sync queue (`relbuilder_sync_v1`).
 *  - Record observed IDs and prices after each transaction via test diagnostics.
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

// all_product column indices (from client/src/entities_as_json.js)
const COL = {
  ID: 0,
  NAME: 4,
  PRICE: 6,
  IVA: 9,
  MIN_QTY: 10,
  PACK_SIZE: 12,
  IS_ACTIVE: 16,
};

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
  const dir = mkdtempSync(join(tmpdir(), `relbuilder-merge-${tag}-`));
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

function attachNetworkGuard(page) {
  const externalWrites = [];
  page.on('request', (req) => {
    const method = req.method().toUpperCase();
    const url = req.url();
    const isWriteMethod = !['GET', 'HEAD', 'OPTIONS'].includes(method);
    const isSyncApi = url.includes('/api/sync/');
    if (isWriteMethod || isSyncApi) {
      externalWrites.push({ method, url });
    }
  });
  return externalWrites;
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
  await page.waitForSelector('.relation-main-instance [data-testid="button-new-quick"]', { timeout: 15000 });
}

async function createProduct(page, spec) {
  const beforeCount = await getDomRowCount(page);
  await page.click('.relation-main-instance [data-testid="button-new-quick"]');
  await page.waitForSelector('.save-record', { timeout: 10000 });
  await page.evaluate(({ spec, COL }) => {
    const findControl = (col) => {
      const host = document.querySelector(`.detail-panel-body [data-col="${col}"]`) ||
        document.querySelector(`.nested-relation-dialog [data-col="${col}"]`);
      if (!host) throw new Error(`Missing form control for col ${col}`);
      return host.matches('input,textarea,select') ? host : host.querySelector('input,textarea,select');
    };
    const setText = (col, val) => {
      const input = findControl(col);
      input.value = val === null || val === undefined ? '' : String(val);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const setBool = (col, val) => {
      const input = findControl(col);
      input.checked = Boolean(val);
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };

    if (spec.name !== undefined) setText(COL.NAME, spec.name);
    if (spec.price !== undefined) setText(COL.PRICE, spec.price);
    if (spec.iva !== undefined) setText(COL.IVA, spec.iva);
    if (spec.minQty !== undefined) setText(COL.MIN_QTY, spec.minQty);
    if (spec.packSize !== undefined) setText(COL.PACK_SIZE, spec.packSize);
    if (spec.isActive !== undefined) setBool(COL.IS_ACTIVE, spec.isActive);
  }, { spec, COL });
  await page.click('.save-record');
  await page.waitForFunction(
    (expected) => !document.querySelector('.save-record') &&
      document.querySelectorAll('.relation-main-instance tbody tr[data-row-idx], .relation-main-instance tbody tr.data-row').length >= expected,
    { timeout: 10000 },
    beforeCount + 1
  );
}

async function getDomRowCount(page) {
  return page.evaluate(() =>
    document.querySelectorAll('.relation-main-instance tbody tr[data-row-idx], .relation-main-instance tbody tr.data-row').length
  );
}

async function getSelectedDomRowIndices(page) {
  return page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('.relation-main-instance tbody tr[data-row-idx], .relation-main-instance tbody tr.data-row'));
    return rows
      .map((tr, idx) => ({ idx, checked: Boolean(tr.querySelector('.row-select-checkbox')?.checked) }))
      .filter((r) => r.checked)
      .map((r) => r.idx);
  });
}

async function selectRowsInOrder(page, rowIndices) {
  for (const idx of rowIndices) {
    await page.evaluate((targetIdx) => {
      const boxes = document.querySelectorAll('.relation-main-instance .row-select-checkbox');
      const cb = boxes[targetIdx];
      if (!cb) throw new Error(`Missing checkbox at row index ${targetIdx}`);
      if (!cb.checked) cb.click();
    }, idx);
  }
}

async function openMergeFromSelection(page) {
  await page.click('.relation-main-instance .checked-actions-trigger');
  await page.waitForSelector('.relation-main-instance .checked-actions-menu.open [data-action="merge"]', { timeout: 5000 });
  await page.click('.relation-main-instance .checked-actions-menu [data-action="merge"]');
  await page.waitForSelector('.merge-execute', { timeout: 10000 });
}

async function pickMergeRadio(page, panelIdx, colIdx) {
  await page.evaluate(({ panelIdx, colIdx }) => {
    const radio = document.querySelector(`.multi-panel[data-panel="${panelIdx}"] .merge-field-radio[data-col="${colIdx}"]`);
    if (!radio) throw new Error(`Missing merge radio for panel ${panelIdx} col ${colIdx}`);
    radio.checked = true;
    radio.dispatchEvent(new Event('change', { bubbles: true }));
  }, { panelIdx, colIdx });
}

async function clickMergeAndCancel(page) {
  await page.click('.merge-execute');
  await page.waitForSelector('.confirm-dialog-overlay .btn-outline', { timeout: 5000 });
  await page.click('.confirm-dialog-overlay .btn-outline');
  await page.waitForFunction(() => !document.querySelector('.confirm-dialog-overlay'), { timeout: 5000 });
}

async function clickMergeAndConfirm(page) {
  await page.click('.merge-execute');
  await page.waitForSelector('.confirm-dialog-overlay .btn-danger', { timeout: 5000 });
  await page.click('.confirm-dialog-overlay .btn-danger');
  await page.waitForFunction(() => !document.querySelector('.confirm-dialog-overlay'), { timeout: 5000 });
}

async function readIdbSnapshot(page) {
  return page.evaluate((COL) => new Promise((resolve) => {
    try {
      const req = indexedDB.open('relbuilder_offline', 1);
      req.onerror = () => resolve(null);
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('relations')) { db.close(); resolve(null); return; }
        const g = db.transaction('relations', 'readonly').objectStore('relations').get('all_product');
        g.onerror = () => { db.close(); resolve(null); };
        g.onsuccess = () => {
          const rec = g.result;
          db.close();
          if (!rec || !rec.data || !Array.isArray(rec.data.items)) {
            resolve(null);
            return;
          }
          resolve({
            savedAt: rec.savedAt,
            count: rec.data.items.length,
            rows: rec.data.items.map((r) => ({
              id: r[COL.ID],
              name: r[COL.NAME],
              price: r[COL.PRICE],
              iva: r[COL.IVA],
              minQty: r[COL.MIN_QTY],
              packSize: r[COL.PACK_SIZE],
              isActive: r[COL.IS_ACTIVE],
            })),
            logOps: Array.isArray(rec.data.log) ? rec.data.log.map((e) => e.op) : [],
          });
        };
      };
    } catch {
      resolve(null);
    }
  }), COL);
}

async function waitForIdbCondition(page, predicateFn, arg, timeout = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const snap = await readIdbSnapshot(page);
    if (snap && predicateFn(snap, arg)) return snap;
    await new Promise((r) => setTimeout(r, 120));
  }
  const last = await readIdbSnapshot(page);
  throw new Error(`Timed out waiting for IDB condition. Last snapshot: ${JSON.stringify(last)}`);
}

async function readPendingConsistency(page) {
  return page.evaluate(() => {
    const indicator = document.getElementById('relation-persistence-status');
    const badges = indicator
      ? Array.from(indicator.querySelectorAll('.persistence-pill')).map((p) => ({
          status: p.dataset.status,
          text: p.textContent,
        }))
      : [];
    let queueLen = 0;
    let queueKinds = [];
    try {
      const raw = localStorage.getItem('relbuilder_sync_v1');
      const parsed = raw ? JSON.parse(raw) : {};
      const entry = parsed.all_product;
      if (entry && Array.isArray(entry.queue)) {
        queueLen = entry.queue.length;
        queueKinds = entry.queue.map((op) => op.kind);
      }
    } catch { /* ignore */ }
    return {
      origin: indicator ? indicator.dataset.origin : null,
      sync: indicator ? indicator.dataset.sync : null,
      badges,
      queueLen,
      queueKinds,
    };
  });
}

function assertPendingMatchesQueue(pending, label) {
  if (pending.queueLen > 0) {
    assert.equal(pending.sync, 'pending', `${label}: indicator sync should be pending when queue has ${pending.queueLen} ops`);
    assert.ok(
      pending.badges.some((b) => b.status === 'pending'),
      `${label}: pending badge should be visible`
    );
    assert.equal(
      pending.badges.some((b) => b.status === 'synced'),
      false,
      `${label}: synced badge must not appear while queue is non-empty`
    );
  } else {
    assert.notEqual(pending.sync, 'pending', `${label}: indicator must not show pending when queue is empty`);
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

test('Profile 1: cancel keeps both rows intact; confirm returning to A (price 10, 0/false/null) persists across reload', { skip: SKIP, timeout: 90000 }, async (t) => {
  const trace = [];
  const profileDir = createDisposableProfileDir('confirm-a');
  const browser = await launchWithProfile(profileDir);
  try {
    const page = await browser.newPage();
    const externalWrites = attachNetworkGuard(page);
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await openAllProducts(page);

    await createProduct(page, { name: 'RBTEST4-A', price: 10, iva: 6, minQty: 0, isActive: false, packSize: null });
    await createProduct(page, { name: 'RBTEST4-B', price: 20, iva: 23, minQty: 5, isActive: true, packSize: 12 });

    const createdIdb = await waitForIdbCondition(page, (s) => s.count === 2);
    trace.push({ step: 'after_create', rows: createdIdb.rows.map((r) => ({ id: r.id, price: r.price })) });

    await selectRowsInOrder(page, [0, 1]);
    await openMergeFromSelection(page);

    // Switch price, minQty, isActive, packSize to B and return all to A
    for (const colIdx of [COL.PRICE, COL.MIN_QTY, COL.IS_ACTIVE, COL.PACK_SIZE]) {
      await pickMergeRadio(page, 1, colIdx);
      await pickMergeRadio(page, 0, colIdx);
    }

    // Cancel first confirmation -> both rows unchanged in DOM and IDB
    await clickMergeAndCancel(page);
    assert.equal(await getDomRowCount(page), 2, 'cancel keeps 2 rows in DOM');
    await new Promise((r) => setTimeout(r, 800));
    const afterCancelIdb = await readIdbSnapshot(page);
    assert.equal(afterCancelIdb.count, 2, 'cancel keeps 2 rows in IDB');
    assert.equal(afterCancelIdb.savedAt, createdIdb.savedAt, 'cancel does not rewrite IDB');
    assert.deepEqual(afterCancelIdb.rows.map((r) => ({ id: r.id, price: r.price })), [
      { id: -1, price: 10 },
      { id: -2, price: 20 },
    ]);
    trace.push({ step: 'after_cancel', rows: afterCancelIdb.rows.map((r) => ({ id: r.id, price: r.price })) });

    // Second click -> confirm merge
    await clickMergeAndConfirm(page);
    assert.equal(await getDomRowCount(page), 1, 'DOM shows 1 row after confirm');

    const mergedIdb = await waitForIdbCondition(
      page,
      (s, prevSavedAt) => s.count === 1 && s.savedAt > prevSavedAt,
      createdIdb.savedAt
    );
    trace.push({ step: 'after_confirm_idb', rows: mergedIdb.rows.map((r) => ({ id: r.id, price: r.price })) });
    assert.equal(mergedIdb.rows[0].id, -1);
    assert.equal(mergedIdb.rows[0].name, 'RBTEST4-A');
    assert.equal(mergedIdb.rows[0].price, 10);
    assert.equal(mergedIdb.rows[0].iva, 6);
    assert.strictEqual(mergedIdb.rows[0].minQty, 0);
    assert.strictEqual(mergedIdb.rows[0].isActive, false);
    assert.strictEqual(mergedIdb.rows[0].packSize, null);

    const pendingBeforeReload = await readPendingConsistency(page);
    assertPendingMatchesQueue(pendingBeforeReload, 'profile1_before_reload');

    // Reload and verify recovery from IndexedDB
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await openAllProducts(page);
    assert.equal(await getDomRowCount(page), 1, 'DOM recovers 1 merged row after reload');
    const reloadedIdb = await readIdbSnapshot(page);
    trace.push({ step: 'after_reload', rows: reloadedIdb.rows.map((r) => ({ id: r.id, price: r.price })) });
    assert.equal(reloadedIdb.count, 1);
    assert.equal(reloadedIdb.rows[0].id, -1);
    assert.equal(reloadedIdb.rows[0].name, 'RBTEST4-A');
    assert.equal(reloadedIdb.rows[0].price, 10);
    assert.equal(reloadedIdb.rows[0].iva, 6);
    assert.strictEqual(reloadedIdb.rows[0].minQty, 0);
    assert.strictEqual(reloadedIdb.rows[0].isActive, false);
    assert.strictEqual(reloadedIdb.rows[0].packSize, null);

    const pendingAfterReload = await readPendingConsistency(page);
    assertPendingMatchesQueue(pendingAfterReload, 'profile1_after_reload');
    assert.equal(externalWrites.length, 0, `unexpected external writes: ${JSON.stringify(externalWrites)}`);
    t.diagnostic(JSON.stringify(trace));
  } finally {
    await browser.close();
  }
});

test('Profile 2: confirm choosing B as last source persists A with price 20 across reload', { skip: SKIP, timeout: 90000 }, async (t) => {
  const trace = [];
  const profileDir = createDisposableProfileDir('confirm-b');
  const browser = await launchWithProfile(profileDir);
  try {
    const page = await browser.newPage();
    const externalWrites = attachNetworkGuard(page);
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await openAllProducts(page);

    await createProduct(page, { name: 'RBTEST4-A', price: 10, iva: 6 });
    await createProduct(page, { name: 'RBTEST4-B', price: 20, iva: 23 });
    const createdIdb = await waitForIdbCondition(page, (s) => s.count === 2);
    trace.push({ step: 'after_create', rows: createdIdb.rows.map((r) => ({ id: r.id, price: r.price })) });

    await selectRowsInOrder(page, [0, 1]);
    await openMergeFromSelection(page);
    await pickMergeRadio(page, 1, COL.PRICE);
    await pickMergeRadio(page, 0, COL.PRICE);
    await pickMergeRadio(page, 1, COL.PRICE);
    await clickMergeAndConfirm(page);

    const mergedIdb = await waitForIdbCondition(
      page,
      (s, prevSavedAt) => s.count === 1 && s.savedAt > prevSavedAt,
      createdIdb.savedAt
    );
    trace.push({ step: 'after_confirm_idb', rows: mergedIdb.rows.map((r) => ({ id: r.id, price: r.price })) });
    assert.equal(mergedIdb.rows[0].id, -1);
    assert.equal(mergedIdb.rows[0].name, 'RBTEST4-A');
    assert.equal(mergedIdb.rows[0].price, 20);
    assert.equal(mergedIdb.rows[0].iva, 6);

    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await openAllProducts(page);
    assert.equal(await getDomRowCount(page), 1);
    const reloadedIdb = await readIdbSnapshot(page);
    trace.push({ step: 'after_reload', rows: reloadedIdb.rows.map((r) => ({ id: r.id, price: r.price })) });
    assert.equal(reloadedIdb.count, 1);
    assert.equal(reloadedIdb.rows[0].id, -1);
    assert.equal(reloadedIdb.rows[0].price, 20);
    assert.equal(reloadedIdb.rows[0].iva, 6);

    assertPendingMatchesQueue(await readPendingConsistency(page), 'profile2_after_reload');
    assert.equal(externalWrites.length, 0);
    t.diagnostic(JSON.stringify(trace));
  } finally {
    await browser.close();
  }
});

test('Profile 3: undo after 1-row IDB save within toast window restores A(10) and B(20), IDs, order, selection, and history across reload', { skip: SKIP, timeout: 90000 }, async (t) => {
  const trace = [];
  const profileDir = createDisposableProfileDir('undo-after-save');
  const browser = await launchWithProfile(profileDir);
  try {
    const page = await browser.newPage();
    const externalWrites = attachNetworkGuard(page);
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await openAllProducts(page);

    await createProduct(page, { name: 'RBTEST4-A', price: 10, iva: 6 });
    await createProduct(page, { name: 'RBTEST4-B', price: 20, iva: 23 });
    const createdIdb = await waitForIdbCondition(page, (s) => s.count === 2);
    trace.push({ step: 'after_create', rows: createdIdb.rows.map((r) => ({ id: r.id, price: r.price })) });

    await selectRowsInOrder(page, [0, 1]);
    await openMergeFromSelection(page);
    await pickMergeRadio(page, 1, COL.PRICE);
    await clickMergeAndConfirm(page);

    // Wait for the 1-row merge to be persisted to IDB (~600ms) while the 5s undo toast is still active
    const mergedIdb = await waitForIdbCondition(
      page,
      (s, prevSavedAt) => s.count === 1 && s.savedAt > prevSavedAt,
      createdIdb.savedAt,
      4000
    );
    trace.push({ step: 'after_merge_idb_1row', rows: mergedIdb.rows.map((r) => ({ id: r.id, price: r.price })) });
    assert.equal(mergedIdb.rows[0].price, 20);

    // Click "Anular" inside the toast
    await page.waitForSelector('.toast-container .toast .toast-action', { timeout: 2000 });
    await page.evaluate(() => document.querySelector('.toast-container .toast .toast-action')?.click());

    assert.equal(await getDomRowCount(page), 2, 'undo immediately restores 2 rows in DOM');
    assert.deepEqual(await getSelectedDomRowIndices(page), [0, 1], 'undo restores original row selection');

    const undoneIdb = await waitForIdbCondition(
      page,
      (s, prevSavedAt) => s.count === 2 && s.savedAt > prevSavedAt,
      mergedIdb.savedAt
    );
    trace.push({ step: 'after_undo_idb', rows: undoneIdb.rows.map((r) => ({ id: r.id, price: r.price })), logOps: undoneIdb.logOps });
    assert.deepEqual(undoneIdb.rows.map((r) => ({ id: r.id, name: r.name, price: r.price, iva: r.iva })), [
      { id: -1, name: 'RBTEST4-A', price: 10, iva: 6 },
      { id: -2, name: 'RBTEST4-B', price: 20, iva: 23 },
    ]);
    assert.ok(undoneIdb.logOps.includes('merge'), 'operation history includes merge');
    assert.ok(undoneIdb.logOps.includes('undo_merge'), 'operation history includes undo_merge');

    // Reload and verify full recovery
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await openAllProducts(page);
    assert.equal(await getDomRowCount(page), 2);
    const reloadedIdb = await readIdbSnapshot(page);
    trace.push({ step: 'after_reload', rows: reloadedIdb.rows.map((r) => ({ id: r.id, price: r.price })), logOps: reloadedIdb.logOps });
    assert.deepEqual(reloadedIdb.rows.map((r) => ({ id: r.id, name: r.name, price: r.price, iva: r.iva })), [
      { id: -1, name: 'RBTEST4-A', price: 10, iva: 6 },
      { id: -2, name: 'RBTEST4-B', price: 20, iva: 23 },
    ]);
    assert.ok(reloadedIdb.logOps.includes('merge'));
    assert.ok(reloadedIdb.logOps.includes('undo_merge'));

    assertPendingMatchesQueue(await readPendingConsistency(page), 'profile3_after_reload');
    assert.equal(externalWrites.length, 0);
    t.diagnostic(JSON.stringify(trace));
  } finally {
    await browser.close();
  }
});

test('Profile 4: immediate undo before 600ms debounce fires coalesces save and recovers A(10) and B(20) after reload', { skip: SKIP, timeout: 90000 }, async (t) => {
  const trace = [];
  const profileDir = createDisposableProfileDir('undo-immediate');
  const browser = await launchWithProfile(profileDir);
  try {
    const page = await browser.newPage();
    const externalWrites = attachNetworkGuard(page);
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await openAllProducts(page);

    await createProduct(page, { name: 'RBTEST4-A', price: 10, iva: 6 });
    await createProduct(page, { name: 'RBTEST4-B', price: 20, iva: 23 });
    const createdIdb = await waitForIdbCondition(page, (s) => s.count === 2);
    trace.push({ step: 'after_create', rows: createdIdb.rows.map((r) => ({ id: r.id, price: r.price })) });

    await selectRowsInOrder(page, [0, 1]);
    await openMergeFromSelection(page);
    await pickMergeRadio(page, 1, COL.PRICE);
    await clickMergeAndConfirm(page);

    // Click "Anular" immediately (before the 600ms debounced save timer fires)
    await page.waitForSelector('.toast-container .toast .toast-action', { timeout: 2000 });
    await page.evaluate(() => document.querySelector('.toast-container .toast .toast-action')?.click());

    assert.equal(await getDomRowCount(page), 2);
    assert.deepEqual(await getSelectedDomRowIndices(page), [0, 1]);

    // Wait for the coalesced debounced save to flush to IDB
    const undoneIdb = await waitForIdbCondition(
      page,
      (s, prevSavedAt) => s.count === 2 && s.savedAt > prevSavedAt && s.logOps.includes('undo_merge'),
      createdIdb.savedAt
    );
    trace.push({ step: 'after_immediate_undo_idb', rows: undoneIdb.rows.map((r) => ({ id: r.id, price: r.price })), logOps: undoneIdb.logOps });

    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await openAllProducts(page);
    assert.equal(await getDomRowCount(page), 2);
    const reloadedIdb = await readIdbSnapshot(page);
    trace.push({ step: 'after_reload', rows: reloadedIdb.rows.map((r) => ({ id: r.id, price: r.price })) });
    assert.deepEqual(reloadedIdb.rows.map((r) => ({ id: r.id, name: r.name, price: r.price, iva: r.iva })), [
      { id: -1, name: 'RBTEST4-A', price: 10, iva: 6 },
      { id: -2, name: 'RBTEST4-B', price: 20, iva: 23 },
    ]);

    assertPendingMatchesQueue(await readPendingConsistency(page), 'profile4_after_reload');
    assert.equal(externalWrites.length, 0);
    t.diagnostic(JSON.stringify(trace));
  } finally {
    await browser.close();
  }
});

test('Profile 5: non-first destination with null/0/false fields persists undo and confirmed merge across reload', { skip: SKIP, timeout: 120000 }, async (t) => {
  const trace = [];
  const profileDir = createDisposableProfileDir('nonfirst-dest');
  const browser = await launchWithProfile(profileDir);
  try {
    const page = await browser.newPage();
    const externalWrites = attachNetworkGuard(page);
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await openAllProducts(page);

    await createProduct(page, { name: 'RBTEST4-X', price: 30, iva: 23, minQty: 5, isActive: true, packSize: 12 });
    await createProduct(page, { name: 'RBTEST4-M', price: 15, iva: 13, minQty: 2, isActive: true, packSize: 6 });
    await createProduct(page, { name: 'RBTEST4-T', price: 0, iva: 6, minQty: 0, isActive: false, packSize: null });

    const createdIdb = await waitForIdbCondition(page, (s) => s.count === 3);
    trace.push({ step: 'after_create', rows: createdIdb.rows.map((r) => ({ id: r.id, price: r.price })) });

    // Select index 2 (RBTEST4-T) FIRST so it becomes the destination in panel 0, then index 0 (RBTEST4-X)
    await selectRowsInOrder(page, [2, 0]);
    await openMergeFromSelection(page);
    const panel0RowIdx = await page.evaluate(() => Number(document.querySelector('.multi-panel[data-panel="0"]')?.dataset.rowIdx));
    assert.equal(panel0RowIdx, 2, 'destination must be row index 2 (non-first position)');

    // Switch fields to X (panel 1) and back to T (panel 0) to preserve 0/false/null
    for (const colIdx of [COL.PRICE, COL.MIN_QTY, COL.IS_ACTIVE, COL.PACK_SIZE]) {
      await pickMergeRadio(page, 1, colIdx);
      await pickMergeRadio(page, 0, colIdx);
    }

    // 1) Confirm merge, wait for 2-row IDB save, then Undo and reload -> all 3 rows restored in original order
    await clickMergeAndConfirm(page);
    const mergedForUndoIdb = await waitForIdbCondition(
      page,
      (s, prevSavedAt) => s.count === 2 && s.savedAt > prevSavedAt,
      createdIdb.savedAt,
      4000
    );
    trace.push({ step: 'after_first_merge_idb', rows: mergedForUndoIdb.rows.map((r) => ({ id: r.id, price: r.price })) });

    await page.waitForSelector('.toast-container .toast .toast-action', { timeout: 2000 });
    await page.evaluate(() => document.querySelector('.toast-container .toast .toast-action')?.click());
    assert.deepEqual(await getSelectedDomRowIndices(page), [0, 2], 'undo restores selection of rows 0 and 2');

    const undoneIdb = await waitForIdbCondition(
      page,
      (s, prevSavedAt) => s.count === 3 && s.savedAt > prevSavedAt,
      mergedForUndoIdb.savedAt
    );
    trace.push({ step: 'after_undo_idb', rows: undoneIdb.rows.map((r) => ({ id: r.id, price: r.price })) });

    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await openAllProducts(page);
    assert.equal(await getDomRowCount(page), 3);
    const reloadedAfterUndo = await readIdbSnapshot(page);
    assert.deepEqual(reloadedAfterUndo.rows.map((r) => ({
      id: r.id, name: r.name, price: r.price, minQty: r.minQty, isActive: r.isActive, packSize: r.packSize,
    })), [
      { id: -1, name: 'RBTEST4-X', price: 30, minQty: 5, isActive: true, packSize: 12 },
      { id: -2, name: 'RBTEST4-M', price: 15, minQty: 2, isActive: true, packSize: 6 },
      { id: -3, name: 'RBTEST4-T', price: 0, minQty: 0, isActive: false, packSize: null },
    ]);

    // 2) Now confirm merge with non-first destination T again and reload -> 2 rows [M, T] with 0/false/null persisted
    await selectRowsInOrder(page, [2, 0]);
    await openMergeFromSelection(page);
    for (const colIdx of [COL.PRICE, COL.MIN_QTY, COL.IS_ACTIVE, COL.PACK_SIZE]) {
      await pickMergeRadio(page, 1, colIdx);
      await pickMergeRadio(page, 0, colIdx);
    }
    await clickMergeAndConfirm(page);

    const finalMergedIdb = await waitForIdbCondition(
      page,
      (s, prevSavedAt) => s.count === 2 && s.savedAt > prevSavedAt,
      reloadedAfterUndo.savedAt
    );
    trace.push({ step: 'after_final_merge_idb', rows: finalMergedIdb.rows.map((r) => ({ id: r.id, price: r.price })) });

    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await openAllProducts(page);
    assert.equal(await getDomRowCount(page), 2);
    const reloadedAfterFinalMerge = await readIdbSnapshot(page);
    trace.push({ step: 'after_final_reload', rows: reloadedAfterFinalMerge.rows.map((r) => ({ id: r.id, price: r.price })) });
    assert.deepEqual(reloadedAfterFinalMerge.rows.map((r) => ({
      id: r.id, name: r.name, price: r.price, minQty: r.minQty, isActive: r.isActive, packSize: r.packSize,
    })), [
      { id: -2, name: 'RBTEST4-M', price: 15, minQty: 2, isActive: true, packSize: 6 },
      { id: -3, name: 'RBTEST4-T', price: 0, minQty: 0, isActive: false, packSize: null },
    ]);

    assertPendingMatchesQueue(await readPendingConsistency(page), 'profile5_after_final_reload');
    assert.equal(externalWrites.length, 0);
    t.diagnostic(JSON.stringify(trace));
  } finally {
    await browser.close();
  }
});
