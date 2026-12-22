/**
 * Real-browser verification for Spreadsheet inline editing in `/sheet-training.html#61`.
 *
 * Ensures that delegated Table `change` listeners ignore events originating inside
 * `.ss-inline-editor`, preventing double-editing, comma-decimal truncation (`12,50` -> `12`),
 * and unintended commits on `Escape` or validation failure.
 *
 * Serves the compiled `dist/public` bundle over an ephemeral local HTTP server and drives
 * a clean headless Chromium instance with real keyboard input (`F2`, select-all, typing,
 * `Enter`/`Tab`/`Escape`) using a fresh page per scenario.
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
} else if (!fs.existsSync(path.join(PUBLIC_DIR, 'sheet-training.html'))) {
  skipReason = 'compiled dist/public/sheet-training.html not found (run `npm run build` first)';
} else {
  try {
    puppeteer = (await import('puppeteer-core')).default;
  } catch {
    skipReason = 'puppeteer-core is not installed';
  }
}

const SKIP = skipReason || false;

let server = null;
let baseUrl = '';
let browser = null;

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
  baseUrl = `http://127.0.0.1:${port}/sheet-training.html#61`;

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

async function openTrainingPage({ withFormulaColumn = false } = {}) {
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await page.goto(baseUrl, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.spreadsheet-table tbody tr[data-row-idx="0"] td[data-col="2"]');

  if (withFormulaColumn) {
    await page.click('.ss-add-formula-col');
    await page.waitForSelector('.ss-calc-name');
    await page.type('.ss-calc-name', 'Quadruplo');
    await page.type('.ss-calc-title', 'Quadruplo');
    await page.type('.ss-calc-formula', '=C1*4');
    await page.click('.ss-calc-confirm');
    await page.waitForSelector('.spreadsheet-table tbody tr[data-row-idx="0"] td[data-col="6"]');
  }

  return { page, pageErrors };
}

async function readSheetState(page, colIdx, formulaColIdx = null) {
  return page.evaluate(
    (col, fCol) => {
      const td = document.querySelector(`.spreadsheet-table tbody tr[data-row-idx="0"] td[data-col="${col}"]`);
      const formulaTd =
        fCol != null
          ? document.querySelector(`.spreadsheet-table tbody tr[data-row-idx="0"] td[data-col="${fCol}"]`)
          : null;
      const editorInput = document.querySelector('.ss-inline-editor input, .ss-inline-editor textarea, .ss-inline-editor select');
      const toast = document.querySelector('.toast, .relation-toast, [role="alert"]');
      const instances = window._rb?.relationInstances ? [...window._rb.relationInstances.values()] : [];
      const st = instances[0] || null;
      const inlineEditLogs = st
        ? (st.relation.log || []).filter((entry) => entry.op === 'inline_edit')
        : [];
      return {
        cellText: td ? td.textContent.trim() : null,
        formulaText: formulaTd ? formulaTd.textContent.trim() : null,
        rawValue: st ? st.relation.items[0][col] : undefined,
        inlineEditCount: inlineEditLogs.length,
        inlineEditLogs: inlineEditLogs.map(({ op, id, column, old: oldVal, new: newVal }) => ({
          op,
          id,
          column,
          old: oldVal,
          new: newVal,
        })),
        editorOpen: !!editorInput,
        ariaInvalid: editorInput ? editorInput.getAttribute('aria-invalid') : null,
        activeIsEditor: !!editorInput && document.activeElement === editorInput,
        toastText: toast ? toast.textContent.trim() : null,
      };
    },
    colIdx,
    formulaColIdx,
  );
}

async function keyboardEditCell(page, colIdx, text, finishKey) {
  const selector = `.spreadsheet-table tbody tr[data-row-idx="0"] td[data-col="${colIdx}"]`;
  await page.click(selector);
  await page.keyboard.press('F2');
  await page.waitForSelector('.ss-inline-editor input');
  await page.keyboard.down('Control');
  await page.keyboard.press('KeyA');
  await page.keyboard.up('Control');
  await page.keyboard.type(text);
  await page.keyboard.press(finishKey);
  await new Promise((r) => setTimeout(r, 80));
}

test('1. C1: 12,50 + Enter saves 12.5, updates calculated column, and logs exactly one edit', { skip: SKIP }, async () => {
  const { page, pageErrors } = await openTrainingPage({ withFormulaColumn: true });
  try {
    const beforeState = await readSheetState(page, 2, 6);
    assert.equal(beforeState.rawValue, 10);
    assert.equal(beforeState.formulaText, '40');
    assert.equal(beforeState.inlineEditCount, 0);

    await keyboardEditCell(page, 2, '12,50', 'Enter');
    const afterState = await readSheetState(page, 2, 6);

    assert.equal(afterState.rawValue, 12.5);
    assert.equal(afterState.cellText, '12.5');
    assert.equal(afterState.formulaText, '50');
    assert.equal(afterState.editorOpen, false);
    assert.equal(afterState.inlineEditCount, 1);
    assert.deepEqual(afterState.inlineEditLogs[0], {
      op: 'inline_edit',
      id: 1,
      column: 'Preço',
      old: 10,
      new: 12.5,
    });
    assert.deepEqual(pageErrors, []);
  } finally {
    await page.close();
  }
});

test('2. C1: 15,25 + Tab saves 15.25, updates calculated column, and logs exactly one edit', { skip: SKIP }, async () => {
  const { page, pageErrors } = await openTrainingPage({ withFormulaColumn: true });
  try {
    await keyboardEditCell(page, 2, '15,25', 'Tab');
    const afterState = await readSheetState(page, 2, 6);

    assert.equal(afterState.rawValue, 15.25);
    assert.equal(afterState.cellText, '15.25');
    assert.equal(afterState.formulaText, '61');
    assert.equal(afterState.editorOpen, false);
    assert.equal(afterState.inlineEditCount, 1);
    assert.equal(afterState.inlineEditLogs[0].new, 15.25);
    assert.deepEqual(pageErrors, []);
  } finally {
    await page.close();
  }
});

test('3. C1: 22 + Enter saves 22, updates calculated column, and logs exactly one edit', { skip: SKIP }, async () => {
  const { page, pageErrors } = await openTrainingPage({ withFormulaColumn: true });
  try {
    await keyboardEditCell(page, 2, '22', 'Enter');
    const afterState = await readSheetState(page, 2, 6);

    assert.equal(afterState.rawValue, 22);
    assert.equal(afterState.cellText, '22');
    assert.equal(afterState.formulaText, '88');
    assert.equal(afterState.editorOpen, false);
    assert.equal(afterState.inlineEditCount, 1);
    assert.equal(afterState.inlineEditLogs[0].new, 22);
    assert.deepEqual(pageErrors, []);
  } finally {
    await page.close();
  }
});

test('4. C1: 37 + Escape keeps 10, preserves calculated column, and logs zero edits', { skip: SKIP }, async () => {
  const { page, pageErrors } = await openTrainingPage({ withFormulaColumn: true });
  try {
    await keyboardEditCell(page, 2, '37', 'Escape');
    const afterState = await readSheetState(page, 2, 6);

    assert.equal(afterState.rawValue, 10);
    assert.equal(afterState.cellText, '10');
    assert.equal(afterState.formulaText, '40');
    assert.equal(afterState.editorOpen, false);
    assert.equal(afterState.inlineEditCount, 0);
    assert.deepEqual(pageErrors, []);
  } finally {
    await page.close();
  }
});

test('5. D1: 2,5 + Enter shows error and keeps focus, then Escape keeps 6 and logs zero edits', { skip: SKIP }, async () => {
  const { page, pageErrors } = await openTrainingPage({ withFormulaColumn: true });
  try {
    await keyboardEditCell(page, 3, '2,5', 'Enter');
    const afterEnter = await readSheetState(page, 3, 6);

    assert.equal(afterEnter.editorOpen, true, 'editor stays open on validation error');
    assert.equal(afterEnter.ariaInvalid, 'true');
    assert.equal(afterEnter.activeIsEditor, true, 'focus stays inside editor');
    assert.ok(afterEnter.toastText, 'validation error toast is displayed');
    assert.equal(afterEnter.rawValue, 6, 'invalid value is not written');
    assert.equal(afterEnter.formulaText, '40', 'calculated column remains stable');
    assert.equal(afterEnter.inlineEditCount, 0);

    await page.keyboard.press('Escape');
    await new Promise((r) => setTimeout(r, 80));
    const afterEsc = await readSheetState(page, 3, 6);

    assert.equal(afterEsc.editorOpen, false);
    assert.equal(afterEsc.rawValue, 6);
    assert.equal(afterEsc.cellText, '6');
    assert.equal(afterEsc.formulaText, '40');
    assert.equal(afterEsc.inlineEditCount, 0);
    assert.deepEqual(pageErrors, []);
  } finally {
    await page.close();
  }
});

test('6. F1: xyz + Escape keeps empty text and logs zero edits', { skip: SKIP }, async () => {
  const { page, pageErrors } = await openTrainingPage({ withFormulaColumn: true });
  try {
    await keyboardEditCell(page, 5, 'xyz', 'Escape');
    const afterState = await readSheetState(page, 5, 6);

    assert.equal(afterState.rawValue, '');
    assert.equal(afterState.cellText, '');
    assert.equal(afterState.formulaText, '40');
    assert.equal(afterState.editorOpen, false);
    assert.equal(afterState.inlineEditCount, 0);
    assert.deepEqual(pageErrors, []);
  } finally {
    await page.close();
  }
});

test('7. F1: 0012 + Enter preserves leading zeroes as text and logs exactly one edit', { skip: SKIP }, async () => {
  const { page, pageErrors } = await openTrainingPage({ withFormulaColumn: true });
  try {
    await keyboardEditCell(page, 5, '0012', 'Enter');
    const afterState = await readSheetState(page, 5, 6);

    assert.equal(afterState.rawValue, '0012');
    assert.equal(afterState.cellText, '0012');
    assert.equal(afterState.formulaText, '40');
    assert.equal(afterState.editorOpen, false);
    assert.equal(afterState.inlineEditCount, 1);
    assert.deepEqual(afterState.inlineEditLogs[0], {
      op: 'inline_edit',
      id: 1,
      column: 'Código',
      old: '',
      new: '0012',
    });
    assert.deepEqual(pageErrors, []);
  } finally {
    await page.close();
  }
});
