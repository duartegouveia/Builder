/**
 * Real-browser acceptance tests for decimal separators across:
 *   1. Clean /relation.html profile (default '.' decimal, ',' thousands) in Produtos (G1):
 *      - decimal hint next to the formula bar with example 12.50 and Preferences trigger
 *      - rejecting 12,50 with clear dot-decimal + 12.50 + Preferences error (never saving 1250)
 *      - keeping focus, aria-invalid="true", and prior value; Escape cancels cleanly
 *      - accepting 12.50 (12.5) and 1,234.56 (1234.56), empty -> null, text '0012'
 *   2. Real Preferences dialog in /relation.html:
 *      - rejecting equal separators on close without corrupting prior preferences
 *      - swapping '.' and ',' without getting stuck on intermediate state
 *      - immediate refresh of the active Spreadsheet decimal hint
 *      - persistence across page reload
 *      - accepting 12,50 & 1.234,56 and rejecting 12.50 & 1,234.56 with inverted example 12,50
 *   3. Training profile (/sheet-training.html#61, explicit ',' decimal and '.' thousands):
 *      - preserving explicit comma/dot setup, hint 12,50, accepting 12,50, rejecting 12.50
 */

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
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
  skipReason = 'no Chromium binary found';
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
let origin = '';
let browser = null;

before(async () => {
  if (SKIP) return;
  server = http.createServer((req, res) => {
    const rawPath = (req.url || '/').split('?')[0].split('#')[0];
    const safeRel = path
      .normalize(rawPath === '/' ? '/index.html' : rawPath)
      .replace(/^(\.\.(\/|\\|$))+/, '');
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
  origin = `http://127.0.0.1:${port}`;

  browser = await puppeteer.launch({
    executablePath: CHROMIUM,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
  });
});

after(async () => {
  if (browser) await browser.close();
  if (server) await new Promise((resolve) => server.close(resolve));
});

async function openProductsSpreadsheet(page) {
  await page.waitForSelector('[data-testid="menu-all-products"]');
  await page.evaluate(() => document.querySelector('[data-testid="menu-all-products"]').click());
  await new Promise((r) => setTimeout(r, 200));
  await page.evaluate(() => {
    const st = [...window._rb.relationInstances.values()][0];
    if (st && st.relation.items.length === 0) {
      const row = st.columnNames.map((n, i) => {
        if (n === 'ID') return 1;
        if (n === 'Name') return 'Produto A';
        if (n === 'NetUnitPrice') return 10;
        if (st.columnTypes[i] === 'relation') return { pot: 'relation', items: [] };
        if (st.columnTypes[i] === 'boolean') return false;
        return null;
      });
      st.relation.items.push(row);
    }
  });
  await page.waitForSelector('.view-tab[data-view="spreadsheet"]');
  await page.click('.view-tab[data-view="spreadsheet"]');
  await page.waitForSelector('.spreadsheet-table tbody tr[data-row-idx="0"] td[data-a1="G1"]');
}

async function editCellByKeyboard(page, selector, text, finishKey = 'Enter') {
  await page.click(selector);
  await page.keyboard.press('F2');
  await page.waitForSelector('.ss-inline-editor input');
  await page.keyboard.down('Control');
  await page.keyboard.press('KeyA');
  await page.keyboard.up('Control');
  if (text === '') {
    await page.keyboard.press('Backspace');
  } else {
    await page.keyboard.type(text);
  }
  await page.keyboard.press(finishKey);
  await new Promise((r) => setTimeout(r, 120));
}

test('clean profile + real Preferences dialog swap + reload persistence in /relation.html Produtos', { skip: SKIP }, async () => {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  try {
    await page.goto(`${origin}/relation.html`, { waitUntil: 'networkidle0' });
    await openProductsSpreadsheet(page);

    const g1Sel = '.spreadsheet-table tbody tr[data-row-idx="0"] td[data-a1="G1"]';
    const e1Sel = '.spreadsheet-table tbody tr[data-row-idx="0"] td[data-a1="E1"]';

    // Select G1 -> decimal hint shows 12.50 and Preferences button.
    await page.click(g1Sel);
    await new Promise((r) => setTimeout(r, 80));
    const initialHint = await page.evaluate(() => {
      const hint = document.querySelector('[data-testid="text-ss-decimal-hint"]');
      const btn = document.querySelector('[data-testid="button-ss-decimal-prefs"]');
      return {
        hidden: hint?.classList.contains('ss-hidden'),
        text: hint?.textContent?.trim(),
        btnVisible: btn && !btn.classList.contains('ss-hidden'),
        dec: window.decimalSeparator,
        thous: window.thousandsSeparator,
      };
    });
    assert.equal(initialHint.dec, '.');
    assert.equal(initialHint.thous, ',');
    assert.equal(initialHint.hidden, false);
    assert.match(initialHint.text, /12\.50/);
    assert.equal(initialHint.btnVisible, true);

    // 1. Clean profile: typing 12,50 in G1 is rejected with clear dot + 12.50 + Preferences message.
    await editCellByKeyboard(page, g1Sel, '12,50', 'Enter');
    const rejectedClean = await page.evaluate(() => {
      const st = [...window._rb.relationInstances.values()][0];
      const colIdx = st.columnNames.indexOf('NetUnitPrice');
      const ed = document.querySelector('.ss-inline-editor input');
      const toasts = [...document.querySelectorAll('.toast, .relation-toast, [role="alert"]')]
        .map((el) => el.textContent.trim())
        .filter(Boolean);
      return {
        raw: st.relation.items[0][colIdx],
        editorOpen: !!ed,
        ariaInvalid: ed?.getAttribute('aria-invalid'),
        focused: !!ed && document.activeElement === ed,
        title: ed?.title || '',
        toastText: toasts[toasts.length - 1] || '',
      };
    });
    assert.equal(rejectedClean.raw, 10, '12,50 must NEVER be saved as 1250');
    assert.equal(rejectedClean.editorOpen, true);
    assert.equal(rejectedClean.ariaInvalid, 'true');
    assert.equal(rejectedClean.focused, true);
    assert.match(rejectedClean.title, /12\.50/);
    assert.match(rejectedClean.title, /Preferências|Preferences/);
    assert.doesNotMatch(rejectedClean.title, /grupo R|group R/i);

    // Escape cancels cleanly and keeps 10.
    await page.keyboard.press('Escape');
    await new Promise((r) => setTimeout(r, 80));
    const afterEsc = await page.evaluate(() => {
      const st = [...window._rb.relationInstances.values()][0];
      return {
        raw: st.relation.items[0][st.columnNames.indexOf('NetUnitPrice')],
        editorOpen: !!document.querySelector('.ss-inline-editor input'),
      };
    });
    assert.equal(afterEsc.editorOpen, false);
    assert.equal(afterEsc.raw, 10);

    // 2. Clean profile accepts 12.50 -> 12.5 and 1,234.56 -> 1234.56.
    await editCellByKeyboard(page, g1Sel, '12.50', 'Enter');
    const valDot = await page.evaluate(() => {
      const st = [...window._rb.relationInstances.values()][0];
      return st.relation.items[0][st.columnNames.indexOf('NetUnitPrice')];
    });
    assert.equal(valDot, 12.5);

    await editCellByKeyboard(page, g1Sel, '1,234.56', 'Enter');
    const valGroupedDot = await page.evaluate(() => {
      const st = [...window._rb.relationInstances.values()][0];
      return st.relation.items[0][st.columnNames.indexOf('NetUnitPrice')];
    });
    assert.equal(valGroupedDot, 1234.56);

    // Empty -> null; text '0012' preserves leading zeroes.
    await editCellByKeyboard(page, g1Sel, '', 'Enter');
    const valEmpty = await page.evaluate(() => {
      const st = [...window._rb.relationInstances.values()][0];
      return st.relation.items[0][st.columnNames.indexOf('NetUnitPrice')];
    });
    assert.equal(valEmpty, null);

    await editCellByKeyboard(page, e1Sel, '0012', 'Enter');
    const valText = await page.evaluate(() => {
      const st = [...window._rb.relationInstances.values()][0];
      return st.relation.items[0][st.columnNames.indexOf('Name')];
    });
    assert.equal(valText, '0012');

    // Re-select G1 so we can also verify the active view refreshes immediately after Preferences swap.
    await page.click(g1Sel);
    await new Promise((r) => setTimeout(r, 80));

    // 3. Open real Preferences dialog: equal separators rejected on close without corrupting prior prefs.
    await page.click('#preferences-btn');
    await page.waitForSelector('#decimal-sep-input', { visible: true });
    async function replaceSingleCharInput(selector, ch) {
      await page.click(selector);
      await page.keyboard.press('End');
      await page.keyboard.press('Backspace');
      await page.keyboard.press('Delete');
      await page.keyboard.type(ch);
    }

    await replaceSingleCharInput('#decimal-sep-input', ',');
    await page.click('#preferences-dialog-close');
    await new Promise((r) => setTimeout(r, 100));

    const equalCheck = await page.evaluate(() => {
      const overlay = document.getElementById('preferences-dialog-overlay');
      const errEl = document.getElementById('separators-error-msg');
      return {
        dialogOpen: overlay?.style.display !== 'none',
        errorText: errEl?.textContent?.trim() || '',
        dec: window.decimalSeparator,
        thous: window.thousandsSeparator,
        lsDec: localStorage.getItem('relation_decimal_sep'),
        lsThous: localStorage.getItem('relation_thousands_sep'),
      };
    });
    assert.equal(equalCheck.dialogOpen, true, 'dialog stays open when separators are equal');
    assert.ok(equalCheck.errorText.length > 0, 'translated error shown for equal separators');
    assert.equal(equalCheck.dec, '.');
    assert.equal(equalCheck.thous, ',');
    assert.notEqual(equalCheck.lsDec, ',');

    // Complete swap: change thousands to '.' and close dialog -> succeeds cleanly.
    await replaceSingleCharInput('#thousands-sep-input', '.');
    await page.click('#preferences-dialog-close');
    await new Promise((r) => setTimeout(r, 120));

    const swappedState = await page.evaluate(() => {
      const overlay = document.getElementById('preferences-dialog-overlay');
      return {
        dialogOpen: overlay?.style.display !== 'none',
        dec: window.decimalSeparator,
        thous: window.thousandsSeparator,
        lsDec: localStorage.getItem('relation_decimal_sep'),
        lsThous: localStorage.getItem('relation_thousands_sep'),
      };
    });
    assert.equal(swappedState.dialogOpen, false);
    assert.equal(swappedState.dec, ',');
    assert.equal(swappedState.thous, '.');
    assert.equal(swappedState.lsDec, ',');
    assert.equal(swappedState.lsThous, '.');

    // Active view decimal hint updates to 12,50 immediately on swap without re-clicking G1.
    const hintAfterSwap = await page.evaluate(() =>
      document.querySelector('[data-testid="text-ss-decimal-hint"]')?.textContent?.trim() || '',
    );
    assert.match(hintAfterSwap, /12,50/);

    // 4. Reload page: preferences persist and Produtos accepts 12,50 & 1.234,56, rejects 12.50 & 1,234.56.
    await page.reload({ waitUntil: 'networkidle0' });
    const afterReload = await page.evaluate(() => ({
      dec: window.decimalSeparator,
      thous: window.thousandsSeparator,
      lsDec: localStorage.getItem('relation_decimal_sep'),
      lsThous: localStorage.getItem('relation_thousands_sep'),
    }));
    assert.deepEqual(afterReload, { dec: ',', thous: '.', lsDec: ',', lsThous: '.' });

    await openProductsSpreadsheet(page);
    await editCellByKeyboard(page, g1Sel, '12,50', 'Enter');
    const commaVal = await page.evaluate(() => {
      const st = [...window._rb.relationInstances.values()][0];
      return st.relation.items[0][st.columnNames.indexOf('NetUnitPrice')];
    });
    assert.equal(commaVal, 12.5);

    await editCellByKeyboard(page, g1Sel, '1.234,56', 'Enter');
    const commaGrouped = await page.evaluate(() => {
      const st = [...window._rb.relationInstances.values()][0];
      return st.relation.items[0][st.columnNames.indexOf('NetUnitPrice')];
    });
    assert.equal(commaGrouped, 1234.56);

    // Reject 12.50 with inverted example 12,50.
    await editCellByKeyboard(page, g1Sel, '12.50', 'Enter');
    const rejectedDot = await page.evaluate(() => {
      const st = [...window._rb.relationInstances.values()][0];
      const ed = document.querySelector('.ss-inline-editor input');
      return {
        raw: st.relation.items[0][st.columnNames.indexOf('NetUnitPrice')],
        ariaInvalid: ed?.getAttribute('aria-invalid'),
        title: ed?.title || '',
      };
    });
    assert.equal(rejectedDot.raw, 1234.56);
    assert.equal(rejectedDot.ariaInvalid, 'true');
    assert.match(rejectedDot.title, /12,50/);
    await page.keyboard.press('Escape');
    await new Promise((r) => setTimeout(r, 80));

    // Reject 1,234.56 with inverted example 12,50.
    await editCellByKeyboard(page, g1Sel, '1,234.56', 'Enter');
    const rejectedGrouped = await page.evaluate(() => {
      const st = [...window._rb.relationInstances.values()][0];
      const ed = document.querySelector('.ss-inline-editor input');
      return {
        raw: st.relation.items[0][st.columnNames.indexOf('NetUnitPrice')],
        ariaInvalid: ed?.getAttribute('aria-invalid'),
        title: ed?.title || '',
      };
    });
    assert.equal(rejectedGrouped.raw, 1234.56);
    assert.equal(rejectedGrouped.ariaInvalid, 'true');
    assert.match(rejectedGrouped.title, /12,50/);

    assert.deepEqual(pageErrors, []);
  } finally {
    await page.close();
    await ctx.close();
  }
});

test('training profile (/sheet-training.html#61) keeps comma/dot config, shows 12,50 hint, accepts 12,50 and rejects 12.50', { skip: SKIP }, async () => {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  try {
    await page.goto(`${origin}/sheet-training.html#61`, { waitUntil: 'networkidle0' });
    await page.waitForSelector('.spreadsheet-table tbody tr[data-row-idx="0"] td[data-col="2"]');
    const c1Sel = '.spreadsheet-table tbody tr[data-row-idx="0"] td[data-col="2"]';

    await page.click(c1Sel);
    await new Promise((r) => setTimeout(r, 80));
    const trainingSetup = await page.evaluate(() => ({
      dec: window.decimalSeparator,
      thous: window.thousandsSeparator,
      hint: document.querySelector('[data-testid="text-ss-decimal-hint"]')?.textContent?.trim() || '',
    }));
    assert.equal(trainingSetup.dec, ',');
    assert.equal(trainingSetup.thous, '.');
    assert.match(trainingSetup.hint, /12,50/);

    // 12.50 is rejected under explicit comma/dot training config.
    await editCellByKeyboard(page, c1Sel, '12.50', 'Enter');
    const badTraining = await page.evaluate(() => {
      const st = [...window._rb.relationInstances.values()][0];
      const ed = document.querySelector('.ss-inline-editor input');
      return {
        raw: st.relation.items[0][2],
        ariaInvalid: ed?.getAttribute('aria-invalid'),
        title: ed?.title || '',
      };
    });
    assert.equal(badTraining.raw, 10);
    assert.equal(badTraining.ariaInvalid, 'true');
    assert.match(badTraining.title, /12,50/);
    await page.keyboard.press('Escape');
    await new Promise((r) => setTimeout(r, 80));

    // 12,50 is accepted as numeric 12.5.
    await editCellByKeyboard(page, c1Sel, '12,50', 'Enter');
    const okTraining = await page.evaluate(() => {
      const st = [...window._rb.relationInstances.values()][0];
      return st.relation.items[0][2];
    });
    assert.equal(okTraining, 12.5);
    assert.deepEqual(pageErrors, []);
  } finally {
    await page.close();
    await ctx.close();
  }
});
