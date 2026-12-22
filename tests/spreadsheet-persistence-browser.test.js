/**
 * Real-browser verification of Spreadsheet inline-edit local persistence in `/relation.html`.
 *
 * Serves the compiled `dist/public` bundle over an ephemeral local HTTP server and drives
 * disposable temporary Chromium user-data profiles with real keyboard events (`F2`, select-all,
 * typing, `Enter`, `Tab`, `Escape`).
 *
 * Scenarios verified:
 *  1. Main persistence flow (Profile A):
 *     - Create product `RBTEST4-A` with price `10` in All Products (`all_product`).
 *     - Switch to Spreadsheet view, add calculated column `Dobro` (`=G1*2`).
 *     - Edit price to `12.50` + `Enter` (dot decimal separator): updates cell, `Dobro` (`25`),
 *       logs exactly 1 `inline_edit`, updates pending status without `/api/sync/` requests,
 *       and persists `12.5` by product ID in IndexedDB (`relbuilder_offline` / `relations` / `all_product`).
 *     - Switch decimal separator preference to comma (`,`) and edit price to `15,25` + `Tab`:
 *       updates cell, `Dobro` (`30.5`), logs exactly 1 more `inline_edit`, persists `15.25` by ID
 *       in IndexedDB, and reflects `15.25` in Table view too.
 *     - Reload page in the same profile and reopen in a second Chromium launch using the same
 *       profile directory: `RBTEST4-A` retains `15.25` in IndexedDB, Table, and Spreadsheet
 *       (including `Dobro`), with zero `/api/sync/` requests.
 *  2. Non-mutating attempts (Profile A):
 *     - `37` + `Escape`, invalid text (`abc` + `Enter` then `Escape`), and confirming the same
 *       number (`15,25` + `Enter`) leave the value, history log count, and IndexedDB `savedAt`
 *       unchanged.
 *  3. Isolation of protected relations & training mode (Profile A):
 *     - Protected relation (`product_category`, non-inline-editable) blocks inline editing and
 *       does not alter `all_product` in IndexedDB.
 *     - Training mode (`/sheet-training.html#61`) in the same Chromium profile edits its own
 *       in-memory sheet without altering `all_product` in IndexedDB.
 *  4. IndexedDB unavailable (Profile B):
 *     - With `window.indexedDB` unavailable, inline edit (`10` -> `12.50` + `Enter`) keeps `12.5`
 *       in memory and visible in Spreadsheet and Table, keeps the "Apenas nesta sessão" warning,
 *       and initiates zero `/api/sync/` requests.
 *
 * Auto-skips cleanly if no Chromium binary, compiled `dist/public/relation.html`, or
 * `puppeteer-core` is available.
 */

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../dist/public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

function resolveChromium() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) return process.env.PUPPETEER_EXECUTABLE_PATH;
  for (const bin of ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']) {
    try {
      const p = execSync(`which ${bin}`, { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString()
        .trim();
      if (p) return p;
    } catch {
      /* not found, try next */
    }
  }
  return null;
}

const CHROMIUM = resolveChromium();
let puppeteer = null;
let skipReason = null;

if (!CHROMIUM) {
  skipReason = 'no Chromium binary found (install chromium or set PUPPETEER_EXECUTABLE_PATH)';
} else if (!fs.existsSync(path.join(PUBLIC_DIR, 'relation.html'))) {
  skipReason = 'compiled dist/public/relation.html not found (run `npm run build` first)';
} else {
  try {
    puppeteer = (await import('puppeteer-core')).default;
  } catch {
    skipReason = 'puppeteer-core is not installed';
  }
}

const SKIP = skipReason || false;

let server = null;
let originUrl = '';
const tempDirs = [];

function createDisposableProfileDir(tag) {
  const dir = mkdtempSync(path.join(tmpdir(), `relbuilder-ss-persist-${tag}-`));
  tempDirs.push(dir);
  return dir;
}

async function launchWithProfile(userDataDir) {
  return puppeteer.launch({
    executablePath: CHROMIUM,
    headless: 'new',
    defaultViewport: { width: 1440, height: 900 },
    userDataDir,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
    ],
  });
}

function attachSyncRequestTracker(page) {
  const syncRequests = [];
  page.on('request', (req) => {
    if (req.url().includes('/api/sync/')) syncRequests.push(req.url());
  });
  return syncRequests;
}

async function openRelationFromMenu(page, menuTestId, titlePattern) {
  await page.waitForSelector(`[data-testid="${menuTestId}"]`, { timeout: 20000 });
  await page.evaluate((id) => {
    const item = document.querySelector(`[data-testid="${id}"]`);
    if (item) item.click();
  }, menuTestId);
  await page.waitForFunction(
    (pat) => {
      const h2 = document.getElementById('relation-title-h2');
      return h2 && new RegExp(pat, 'i').test(h2.textContent || '');
    },
    { timeout: 15000 },
    titlePattern,
  );
}

async function openAllProducts(page) {
  await openRelationFromMenu(page, 'menu-all-products', 'Todos os Produtos|All Products');
  await page.waitForSelector('.relation-main-instance [data-testid="button-new-quick"]', { timeout: 15000 });
}

async function switchView(page, view) {
  await page.click(`.relation-main-instance [data-testid="tab-${view}"]`);
  if (view === 'spreadsheet') {
    await page.waitForSelector('.relation-main-instance .spreadsheet-table tbody tr[data-row-idx]', { timeout: 15000 });
  } else if (view === 'table') {
    await page.waitForSelector('.relation-main-instance .view-table tbody tr[data-row-idx]', { timeout: 15000 });
  }
}

async function createProductViaUi(page, name, price) {
  const cols = await page.evaluate(() => {
    const st = [...window._rb.relationInstances.values()].find((s) => s.relation?.name === 'all_product');
    return {
      nameCol: st.columnNames.indexOf('Name'),
      priceCol: st.columnNames.indexOf('NetUnitPrice'),
    };
  });
  await page.click('.relation-main-instance [data-testid="button-new-quick"]');
  await page.waitForSelector('.save-record', { timeout: 10000 });
  await page.evaluate(({ nameCol, priceCol, nameVal, priceVal }) => {
    const dlg = document.querySelector('.row-operation-dialog, .modal-content, .dialog-body') || document;
    for (const [colIdx, val] of [[nameCol, nameVal], [priceCol, priceVal]]) {
      const inp = dlg.querySelector(`input[data-col="${colIdx}"], textarea[data-col="${colIdx}"]`);
      if (!inp) throw new Error(`Input for colIdx=${colIdx} not found in new-record dialog`);
      inp.value = String(val);
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }, { ...cols, nameVal: name, priceVal: price });
  await page.click('.save-record');
  await page.waitForFunction(
    (expectedName) => {
      const st = [...window._rb.relationInstances.values()].find((s) => s.relation?.name === 'all_product');
      if (!st) return false;
      const nameIdx = st.columnNames.indexOf('Name');
      return st.relation.items.some((r) => r[nameIdx] === expectedName);
    },
    { timeout: 10000 },
    name,
  );
  return page.evaluate((expectedName) => {
    const st = [...window._rb.relationInstances.values()].find((s) => s.relation?.name === 'all_product');
    const idIdx = st.columnNames.indexOf('ID');
    const nameIdx = st.columnNames.indexOf('Name');
    const priceIdx = st.columnNames.indexOf('NetUnitPrice');
    const rowIdx = st.relation.items.findIndex((r) => r[nameIdx] === expectedName);
    return {
      productId: st.relation.items[rowIdx][idIdx],
      rowIdx,
      priceColIdx: priceIdx,
    };
  }, name);
}

async function addDobroFormulaColumn(page) {
  await page.click('.relation-main-instance .ss-add-formula-col');
  await page.waitForSelector('.ss-calc-name', { timeout: 10000 });
  await page.click('.ss-calc-name', { clickCount: 3 });
  await page.keyboard.press('Backspace');
  await page.type('.ss-calc-name', 'Dobro');
  await page.click('.ss-calc-title', { clickCount: 3 });
  await page.keyboard.press('Backspace');
  await page.type('.ss-calc-title', 'Dobro');
  await page.select('.ss-calc-type', 'float');
  await page.click('.ss-calc-formula', { clickCount: 3 });
  await page.keyboard.press('Backspace');
  await page.type('.ss-calc-formula', '=G1*2');
  await page.click('.ss-calc-confirm');
  await page.waitForFunction(
    () => {
      const st = [...window._rb.relationInstances.values()].find((s) => s.relation?.name === 'all_product');
      return !!(st && st.columnNames.includes('Dobro'));
    },
    { timeout: 10000 },
  );
  return page.evaluate(() => {
    const st = [...window._rb.relationInstances.values()].find((s) => s.relation?.name === 'all_product');
    return st.columnNames.indexOf('Dobro');
  });
}

async function setDecimalSeparator(page, sep) {
  await page.evaluate((value) => {
    const decInp = document.getElementById('decimal-sep-input');
    if (!decInp) throw new Error('#decimal-sep-input not found');
    decInp.value = value;
    decInp.dispatchEvent(new Event('change', { bubbles: true }));
    const thouInp = document.getElementById('thousands-sep-input');
    if (thouInp) {
      thouInp.value = value === ',' ? '.' : ',';
      thouInp.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }, sep);
}

async function keyboardEditSpreadsheetCell(page, rowIdx, colIdx, text, finishKey) {
  const selector = `.relation-main-instance .spreadsheet-table tbody tr[data-row-idx="${rowIdx}"] td[data-col="${colIdx}"]`;
  await page.waitForSelector(selector, { timeout: 10000 });
  await page.evaluate((sel) => {
    const td = document.querySelector(sel);
    if (td) td.scrollIntoView({ block: 'center', inline: 'center' });
  }, selector);
  await page.click(selector);
  await page.keyboard.press('F2');
  await page.waitForSelector('.ss-inline-editor input', { timeout: 10000 });
  await page.keyboard.down('Control');
  await page.keyboard.press('KeyA');
  await page.keyboard.up('Control');
  await page.keyboard.type(text);
  await page.keyboard.press(finishKey);
  await new Promise((r) => setTimeout(r, 80));
}

async function readIdbAllProductById(page, productId) {
  return page.evaluate((targetId) => new Promise((resolve) => {
    try {
      const req = indexedDB.open('relbuilder_offline', 1);
      req.onerror = () => resolve({ ok: false, exists: false, found: false, price: undefined, savedAt: null });
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('relations')) {
          db.close();
          resolve({ ok: true, exists: false, found: false, price: undefined, savedAt: null });
          return;
        }
        const tx = db.transaction('relations', 'readonly');
        const g = tx.objectStore('relations').get('all_product');
        g.onerror = () => {
          db.close();
          resolve({ ok: false, exists: false, found: false, price: undefined, savedAt: null });
        };
        g.onsuccess = () => {
          const rec = g.result;
          db.close();
          if (!rec || !rec.data || !Array.isArray(rec.data.items)) {
            resolve({ ok: true, exists: false, found: false, price: undefined, savedAt: null });
            return;
          }
          const cols = rec.data.columns ? Object.keys(rec.data.columns) : [];
          const idIdx = cols.indexOf('ID');
          const priceIdx = cols.indexOf('NetUnitPrice');
          const row = rec.data.items.find((r) => String(r[idIdx]) === String(targetId));
          resolve({
            ok: true,
            exists: true,
            found: !!row,
            price: row ? row[priceIdx] : undefined,
            savedAt: Number.isFinite(rec.savedAt) ? rec.savedAt : null,
          });
        };
      };
    } catch {
      resolve({ ok: false, exists: false, found: false, price: undefined, savedAt: null });
    }
  }), productId);
}

/**
 * Polls IndexedDB (`relbuilder_offline` / `relations` / `all_product`) by product ID
 * until `NetUnitPrice === expectedPrice`, failing after `timeoutMs` (default 5000 ms)
 * with a detailed error showing product ID, expected price, and observed price.
 */
async function waitForIdbPriceById(page, productId, expectedPrice, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  let last = null;
  while (Date.now() < deadline) {
    last = await readIdbAllProductById(page, productId);
    if (last.ok && last.found && last.price === expectedPrice) {
      return last;
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  assert.fail(
    `IndexedDB persistence check timed out after ${timeoutMs}ms for all_product ` +
    `(ID=${JSON.stringify(productId)}, expectedPrice=${JSON.stringify(expectedPrice)}, ` +
    `observedPrice=${JSON.stringify(last?.price)}, found=${Boolean(last?.found)}, savedAt=${JSON.stringify(last?.savedAt)})`,
  );
}

async function readAllProductsUiState(page, productId) {
  return page.evaluate((targetId) => {
    const st = [...window._rb.relationInstances.values()].find((s) => s.relation?.name === 'all_product');
    if (!st) return { found: false };
    const idIdx = st.columnNames.indexOf('ID');
    const priceIdx = st.columnNames.indexOf('NetUnitPrice');
    const dobroIdx = st.columnNames.indexOf('Dobro');
    const rowIdx = st.relation.items.findIndex((r) => String(r[idIdx]) === String(targetId));
    const ssPriceTd = rowIdx >= 0
      ? document.querySelector(`.relation-main-instance .spreadsheet-table tbody tr[data-row-idx="${rowIdx}"] td[data-col="${priceIdx}"]`)
      : null;
    const ssDobroTd = rowIdx >= 0 && dobroIdx >= 0
      ? document.querySelector(`.relation-main-instance .spreadsheet-table tbody tr[data-row-idx="${rowIdx}"] td[data-col="${dobroIdx}"]`)
      : null;
    const tablePriceTd = rowIdx >= 0
      ? document.querySelector(`.relation-main-instance .view-table tbody tr[data-row-idx="${rowIdx}"] td[data-col="${priceIdx}"]`)
      : null;
    const editorInput = document.querySelector('.ss-inline-editor input, .ss-inline-editor textarea, .ss-inline-editor select');
    const indicator = document.getElementById('relation-persistence-status');
    const badges = indicator
      ? Array.from(indicator.querySelectorAll('.persistence-pill')).map((p) => ({
          status: p.dataset.status,
          text: p.textContent,
        }))
      : [];
    const inlineEditLogs = (st.relation.log || []).filter((e) => e.op === 'inline_edit');
    return {
      found: rowIdx >= 0,
      rowIdx,
      priceColIdx: priceIdx,
      dobroColIdx: dobroIdx,
      memPrice: rowIdx >= 0 ? st.relation.items[rowIdx][priceIdx] : undefined,
      ssPriceText: ssPriceTd ? ssPriceTd.textContent.trim() : null,
      ssDobroText: ssDobroTd ? ssDobroTd.textContent.trim() : null,
      tablePriceText: tablePriceTd ? tablePriceTd.textContent.trim() : null,
      inlineEditCount: inlineEditLogs.length,
      lastInlineEdit: inlineEditLogs.length ? inlineEditLogs[inlineEditLogs.length - 1] : null,
      editorOpen: !!editorInput,
      ariaInvalid: editorInput ? editorInput.getAttribute('aria-invalid') : null,
      origin: indicator ? indicator.dataset.origin : null,
      sync: indicator ? indicator.dataset.sync : null,
      badges,
    };
  }, productId);
}

before(async () => {
  if (SKIP) return;

  server = http.createServer((req, res) => {
    const rawPath = (req.url || '/').split('?')[0].split('#')[0];
    const safeRel = path.normalize(rawPath === '/' ? '/index.html' : rawPath).replace(/^(\.\.(\/|\\|$))+/, '');
    const filePath = path.join(PUBLIC_DIR, safeRel);
    if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  originUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
    server = null;
  }
  for (const dir of tempDirs) {
    try { rmSync(dir, { recursive: true, force: true }); } catch { /* ignore */ }
  }
});

test(
  'Spreadsheet inline edit persists by ID in IndexedDB across dot/Enter, comma/Tab, Dobro, Table, reload, reopen, non-mutating attempts, protected relation, and training isolation',
  { skip: SKIP, timeout: 120000 },
  async () => {
    const profileA = createDisposableProfileDir('profile-a');
    let productId = null;
    let savedAtBeforeNoOps = null;

    // ── Session 1 on Profile A ───────────────────────────────────────────────
    let browserA = await launchWithProfile(profileA);
    try {
      const page = await browserA.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      const syncRequests = attachSyncRequestTracker(page);

      await page.goto(`${originUrl}/relation.html`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await openAllProducts(page);

      // Create RBTEST4-A with price 10 and confirm initial IDB persistence by ID
      const created = await createProductViaUi(page, 'RBTEST4-A', '10');
      productId = created.productId;
      await waitForIdbPriceById(page, productId, 10, 5000);

      // Switch to Spreadsheet view and add Dobro (=G1*2)
      await switchView(page, 'spreadsheet');
      await addDobroFormulaColumn(page);

      const beforeDotEdit = await readAllProductsUiState(page, productId);
      assert.equal(beforeDotEdit.memPrice, 10);
      assert.equal(beforeDotEdit.ssDobroText, '20');
      assert.equal(beforeDotEdit.inlineEditCount, 0);

      // 1a. Dot separator: 12.50 + Enter
      await keyboardEditSpreadsheetCell(page, beforeDotEdit.rowIdx, beforeDotEdit.priceColIdx, '12.50', 'Enter');
      const afterDotEdit = await readAllProductsUiState(page, productId);
      assert.equal(afterDotEdit.memPrice, 12.5, 'in-memory NetUnitPrice updated to 12.5');
      assert.match(afterDotEdit.ssPriceText, /^12[.,]50?$/, 'Spreadsheet cell shows 12.5');
      assert.equal(afterDotEdit.ssDobroText, '25', 'Dobro formula column updated to 25');
      assert.equal(afterDotEdit.inlineEditCount, 1, 'exactly one inline_edit history entry');
      assert.equal(afterDotEdit.sync, 'pending', 'pending changes status active');
      assert.ok(afterDotEdit.badges.some((b) => b.status === 'pending' && b.text === 'Alterações pendentes'));
      assert.equal(afterDotEdit.badges.some((b) => b.status === 'synced'), false);
      assert.equal(syncRequests.length, 0, 'no automatic /api/sync/ requests');

      await waitForIdbPriceById(page, productId, 12.5, 5000);

      // 1b. Comma separator: 15,25 + Tab
      await setDecimalSeparator(page, ',');
      await keyboardEditSpreadsheetCell(page, afterDotEdit.rowIdx, afterDotEdit.priceColIdx, '15,25', 'Tab');
      const afterCommaEdit = await readAllProductsUiState(page, productId);
      assert.equal(afterCommaEdit.memPrice, 15.25, 'in-memory NetUnitPrice updated to 15.25');
      assert.match(afterCommaEdit.ssPriceText, /^15[.,]25$/, 'Spreadsheet cell shows 15.25 / 15,25');
      assert.match(afterCommaEdit.ssDobroText, /^30[.,]50?$/, 'Dobro formula column updated to 30.5');
      assert.equal(afterCommaEdit.inlineEditCount, 2, 'exactly one additional inline_edit history entry');
      assert.equal(afterCommaEdit.sync, 'pending');
      assert.equal(syncRequests.length, 0, 'still no automatic /api/sync/ requests');

      const idbAfterComma = await waitForIdbPriceById(page, productId, 15.25, 5000);
      savedAtBeforeNoOps = idbAfterComma.savedAt;

      // 1c. Verify Table view reflects 15.25
      await switchView(page, 'table');
      const tableState = await readAllProductsUiState(page, productId);
      assert.equal(tableState.memPrice, 15.25);
      assert.match(tableState.tablePriceText, /^15[.,]25$/, 'Table view shows 15.25 / 15,25');

      // 2. Non-mutating attempts: Escape (37), invalid text (abc), and same number (15,25)
      await switchView(page, 'spreadsheet');

      // 2a. 37 + Escape
      await keyboardEditSpreadsheetCell(page, tableState.rowIdx, tableState.priceColIdx, '37', 'Escape');
      await new Promise((r) => setTimeout(r, 750));
      const afterEscape = await readAllProductsUiState(page, productId);
      const idbAfterEscape = await readIdbAllProductById(page, productId);
      assert.equal(afterEscape.memPrice, 15.25, 'Escape keeps 15.25');
      assert.equal(afterEscape.inlineEditCount, 2, 'Escape logs no history entry');
      assert.equal(idbAfterEscape.price, 15.25);
      assert.equal(idbAfterEscape.savedAt, savedAtBeforeNoOps, 'Escape triggers no IDB write');

      // 2b. Invalid text (abc + Enter -> aria-invalid, then Escape)
      await keyboardEditSpreadsheetCell(page, tableState.rowIdx, tableState.priceColIdx, 'abc', 'Enter');
      const duringInvalid = await readAllProductsUiState(page, productId);
      assert.equal(duringInvalid.editorOpen, true, 'editor stays open on invalid text');
      assert.equal(duringInvalid.ariaInvalid, 'true', 'editor marks aria-invalid');
      assert.equal(duringInvalid.memPrice, 15.25, 'invalid text does not mutate model');
      assert.equal(duringInvalid.inlineEditCount, 2, 'invalid text logs no history entry');
      await page.keyboard.press('Escape');
      await new Promise((r) => setTimeout(r, 750));
      const idbAfterInvalid = await readIdbAllProductById(page, productId);
      assert.equal(idbAfterInvalid.price, 15.25);
      assert.equal(idbAfterInvalid.savedAt, savedAtBeforeNoOps, 'invalid text triggers no IDB write');

      // 2c. Same number (15,25 + Enter)
      await keyboardEditSpreadsheetCell(page, tableState.rowIdx, tableState.priceColIdx, '15,25', 'Enter');
      await new Promise((r) => setTimeout(r, 750));
      const afterSame = await readAllProductsUiState(page, productId);
      const idbAfterSame = await readIdbAllProductById(page, productId);
      assert.equal(afterSame.editorOpen, false);
      assert.equal(afterSame.memPrice, 15.25, 'confirming same number keeps 15.25');
      assert.equal(afterSame.inlineEditCount, 2, 'confirming same number logs no history entry');
      assert.equal(idbAfterSame.price, 15.25);
      assert.equal(idbAfterSame.savedAt, savedAtBeforeNoOps, 'confirming same number triggers no IDB write');

      // 3a. Reload in same Chromium profile
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
      await openAllProducts(page);
      const afterReloadTable = await readAllProductsUiState(page, productId);
      assert.equal(afterReloadTable.found, true, 'RBTEST4-A recovered by ID after reload');
      assert.equal(afterReloadTable.memPrice, 15.25, 'price remains 15.25 after reload');
      assert.match(afterReloadTable.tablePriceText, /^15[.,]25$/, 'Table view shows 15.25 after reload');
      assert.equal(afterReloadTable.origin, 'local-recovered');
      assert.equal(afterReloadTable.sync, 'pending');

      await switchView(page, 'spreadsheet');
      const afterReloadSheet = await readAllProductsUiState(page, productId);
      assert.match(afterReloadSheet.ssPriceText, /^15[.,]25$/, 'Spreadsheet shows 15.25 after reload');
      assert.match(afterReloadSheet.ssDobroText, /^30[.,]50?$/, 'Dobro shows 30.5 after reload');

      // 3b. Protected relation isolation (`product_category` has editable: false, no spreadsheet_editable)
      await openRelationFromMenu(page, 'menu-product-category', 'Categoria de Produto|Product Category');
      await switchView(page, 'spreadsheet');
      // Wait for any menu-switch flush of the previous relation to settle before capturing baseline savedAt.
      await new Promise((r) => setTimeout(r, 750));
      const savedAtBeforeProtected = (await readIdbAllProductById(page, productId)).savedAt;
      await page.click('.relation-main-instance .spreadsheet-table tbody tr[data-row-idx="0"] td[data-col="1"]');
      await page.keyboard.press('F2');
      await new Promise((r) => setTimeout(r, 150));
      const protectedEditorOpen = await page.evaluate(() => !!document.querySelector('.ss-inline-editor'));
      assert.equal(protectedEditorOpen, false, 'protected relation blocks inline editor');
      await new Promise((r) => setTimeout(r, 700));
      const idbAfterProtected = await readIdbAllProductById(page, productId);
      assert.equal(idbAfterProtected.price, 15.25, 'protected relation does not alter all_product price');
      assert.equal(idbAfterProtected.savedAt, savedAtBeforeProtected, 'protected relation does not rewrite all_product');

      // 3c. Training mode isolation in the same browser profile (same origin/IndexedDB)
      const trainingPage = await browserA.newPage();
      try {
        await trainingPage.goto(`${originUrl}/sheet-training.html#61`, { waitUntil: 'networkidle0', timeout: 30000 });
        await trainingPage.waitForSelector('.spreadsheet-table tbody tr[data-row-idx="0"] td[data-col="2"]', { timeout: 15000 });
        await trainingPage.click('.spreadsheet-table tbody tr[data-row-idx="0"] td[data-col="2"]');
        await trainingPage.keyboard.press('F2');
        await trainingPage.waitForSelector('.ss-inline-editor input', { timeout: 10000 });
        await trainingPage.keyboard.down('Control');
        await trainingPage.keyboard.press('KeyA');
        await trainingPage.keyboard.up('Control');
        await trainingPage.keyboard.type('19,75');
        await trainingPage.keyboard.press('Enter');
        await new Promise((r) => setTimeout(r, 800));
      } finally {
        await trainingPage.close();
      }
      const idbAfterTraining = await readIdbAllProductById(page, productId);
      assert.equal(idbAfterTraining.price, 15.25, 'training mode does not alter all_product price');
      assert.equal(idbAfterTraining.savedAt, savedAtBeforeProtected, 'training mode does not rewrite all_product');

      assert.equal(syncRequests.length, 0, 'zero /api/sync/ requests during session 1');
      assert.deepEqual(pageErrors, [], 'zero uncaught page errors during session 1');
    } finally {
      await browserA.close();
      browserA = null;
    }

    // ── Session 2 on Profile A (reopen browser with the same profile dir) ───
    let browserA2 = await launchWithProfile(profileA);
    try {
      const page2 = await browserA2.newPage();
      const pageErrors2 = [];
      page2.on('pageerror', (err) => pageErrors2.push(err.message));
      const syncRequests2 = attachSyncRequestTracker(page2);

      await page2.goto(`${originUrl}/relation.html`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await openAllProducts(page2);

      const idbReopen = await waitForIdbPriceById(page2, productId, 15.25, 5000);
      assert.equal(idbReopen.price, 15.25);

      const reopenTable = await readAllProductsUiState(page2, productId);
      assert.equal(reopenTable.found, true, 'RBTEST4-A present after reopening browser profile');
      assert.equal(reopenTable.memPrice, 15.25);
      assert.match(reopenTable.tablePriceText, /^15[.,]25$/);

      await switchView(page2, 'spreadsheet');
      const reopenSheet = await readAllProductsUiState(page2, productId);
      assert.match(reopenSheet.ssPriceText, /^15[.,]25$/);
      assert.match(reopenSheet.ssDobroText, /^30[.,]50?$/);

      assert.equal(syncRequests2.length, 0, 'zero /api/sync/ requests after reopen');
      assert.deepEqual(pageErrors2, [], 'zero uncaught page errors after reopen');
    } finally {
      await browserA2.close();
      browserA2 = null;
    }
  },
);

test(
  'Spreadsheet inline edit with IndexedDB unavailable keeps value in memory, shows session-only warning, and triggers no sync',
  { skip: SKIP, timeout: 60000 },
  async () => {
    const profileNoIdb = createDisposableProfileDir('profile-no-idb');
    let browser = await launchWithProfile(profileNoIdb);
    try {
      const page = await browser.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      const syncRequests = attachSyncRequestTracker(page);

      await page.evaluateOnNewDocument(() => {
        Object.defineProperty(window, 'indexedDB', {
          get() { return undefined; },
          configurable: true,
        });
      });

      await page.goto(`${originUrl}/relation.html`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await openAllProducts(page);

      const created = await createProductViaUi(page, 'RBTEST4-A', '10');
      await switchView(page, 'spreadsheet');

      await keyboardEditSpreadsheetCell(page, created.rowIdx, created.priceColIdx, '12.50', 'Enter');
      await new Promise((r) => setTimeout(r, 750));

      const sheetState = await readAllProductsUiState(page, created.productId);
      assert.equal(sheetState.memPrice, 12.5, 'edited value stays in memory when IndexedDB is unavailable');
      assert.match(sheetState.ssPriceText, /^12[.,]50?$/);
      assert.equal(sheetState.origin, 'session-only');
      assert.ok(
        sheetState.badges.some((b) => b.status === 'session-only' && b.text === 'Apenas nesta sessão'),
        'session-only warning badge remains visible',
      );
      assert.equal(sheetState.inlineEditCount, 1);

      await switchView(page, 'table');
      const tableState = await readAllProductsUiState(page, created.productId);
      assert.equal(tableState.memPrice, 12.5);
      assert.match(tableState.tablePriceText, /^12[.,]50?$/);

      assert.equal(syncRequests.length, 0, 'zero /api/sync/ requests when IndexedDB is unavailable');
      assert.deepEqual(pageErrors, [], 'zero uncaught page errors when IndexedDB is unavailable');
    } finally {
      await browser.close();
      browser = null;
    }
  },
);
