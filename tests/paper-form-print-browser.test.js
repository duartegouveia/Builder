/**
 * Real-browser print verification for the paper-form pagination (Task #607).
 *
 * The sibling suite `paper-form-pagination.test.js` proves the page-assignment
 * math (`assignPaperFormPages`) and cross-checks it against a hand-written
 * *simulator* of how a browser fragments a padded `.paper-form-page` div across
 * physical print sheets. That simulator encodes our *assumption* of the CSS
 * fragmentation rules (top padding only on the first sheet, bottom padding only
 * on the last, continuation sheets get the full height) rather than measuring a
 * real rendering engine.
 *
 * This suite closes that last gap: it renders a representative multi-sheet paper
 * form with a *real* headless Chromium — using the exact print `<style>` block
 * and `.paper-form-page` rule from `paginatePaperForm` — produces a PDF, and then
 * reads back, page by page, which physical sheet every marker actually landed on.
 * It confirms the continuation block after a tall overflow section lands on the
 * overflow's partly-filled final sheet (matching `assignPaperFormPages`), proving
 * Chromium really does drop the top padding on continuation sheets.
 *
 * It is an OPTIONAL / LOCAL-or-CI-with-browser check: it auto-skips (rather than
 * failing) when no Chromium binary, `puppeteer-core`, or `pdfjs-dist` is present,
 * so the default `npm test` run stays green in a browserless environment. Install
 * a headless browser (`chromium`) plus `puppeteer-core` and `pdfjs-dist` to make
 * it run. Heights here are expressed in millimetres; `assignPaperFormPages` is
 * scale-invariant, so feeding mm yields the same page assignment production gets
 * from its pixel measurements, while the rendered CSS uses the same mm units.
 */

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

import { assignPaperFormPages } from '../client/src/ui/row-operations.js';

// --- Capability detection: resolve a Chromium binary and the optional deps ----
function resolveChromium() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) return process.env.PUPPETEER_EXECUTABLE_PATH;
  for (const bin of ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']) {
    try {
      const p = execSync(`which ${bin}`, { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString().trim();
      if (p) return p;
    } catch { /* not found, try next */ }
  }
  return null;
}

const CHROMIUM = resolveChromium();
let puppeteer = null;
let getDocument = null;
let skipReason = null;

if (!CHROMIUM) {
  skipReason = 'no Chromium binary found (install the `chromium` system package or set PUPPETEER_EXECUTABLE_PATH)';
} else {
  try {
    puppeteer = (await import('puppeteer-core')).default;
  } catch {
    skipReason = 'puppeteer-core is not installed (optional dev dependency for the browser print check)';
  }
  if (!skipReason) {
    try {
      ({ getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs'));
    } catch {
      skipReason = 'pdfjs-dist is not installed (optional dev dependency for reading the printed PDF)';
    }
  }
}
const SKIP = skipReason || false;

// --- Pin the test to the live print template (CSS + measuring constants) ------
const SOURCE = readFileSync(
  new URL('../client/src/ui/row-operations.js', import.meta.url),
  'utf8',
);

// The print template embeds its own <style> beginning with the A4 @page rule;
// reuse it verbatim so the headless render is laid out by the exact CSS the
// product prints with (and so this check fails the moment that CSS drifts).
function extractPrintCss() {
  const m = SOURCE.match(/<style>\s*(@page \{ size: A4[\s\S]*?)<\/style>/);
  assert.ok(m, 'could not locate the print <style> block in row-operations.js');
  return m[1];
}

function jsConst(re, label) {
  const m = SOURCE.match(re);
  assert.ok(m, `could not locate ${label} in row-operations.js`);
  return m;
}
const JS_PADDING_MM = parseInt(
  jsConst(/const\s+padding\s*=\s*(\d+)\s*\*\s*MM\s*;/, 'padding')[1], 10);
const JS_SHEET_MM = parseInt(
  jsConst(/const\s+sheetHeight\s*=\s*(\d+)\s*\*\s*MM\s*;/, 'sheetHeight')[1], 10);

const SHEET = JS_SHEET_MM;          // 297 (mm)
const PAD = JS_PADDING_MM;          // 15  (mm)
const BUDGET = SHEET - 2 * PAD;     // 267 (mm)

// --- HTML builder: group blocks into page divs exactly like paginatePaperForm -
const MARKER_MM = 6;

function markerHtml(token) {
  return `<div class="pf-marker" style="height:${MARKER_MM}mm;line-height:${MARKER_MM}mm;`
    + `margin:0;padding:0;font-size:10pt">${token}</div>`;
}

// A block carries a top marker, and (when tall enough) a bottom marker pushed to
// its end by an explicit spacer, so the rendered box is exactly `height` mm tall.
function blockHtml(block, idx) {
  const cls = block.overflow ? 'paper-form-section' : 'paper-form-field';
  const top = markerHtml(`BLK${idx}TOP`);
  let inner;
  if (block.height >= 2 * MARKER_MM) {
    const spacer = block.height - 2 * MARKER_MM;
    inner = `${top}<div style="height:${spacer}mm"></div>${markerHtml(`BLK${idx}END`)}`;
  } else {
    inner = top;
  }
  return `<div class="${cls}" style="height:${block.height}mm;margin:0;padding:0;border:0;box-sizing:border-box">${inner}</div>`;
}

// Group consecutive blocks sharing a page index into one `.paper-form-page` div,
// mirroring paginatePaperForm's DOM grouping from the math's output.
function buildHtml(blocks, pageOfBlock) {
  const printCss = extractPrintCss();
  let body = '<div class="paper-form-pages">';
  let lastPage = -1;
  blocks.forEach((block, i) => {
    if (pageOfBlock[i] !== lastPage) {
      if (lastPage !== -1) body += '</div>';
      body += '<div class="paper-form-page">';
      lastPage = pageOfBlock[i];
    }
    body += blockHtml(block, i);
  });
  if (lastPage !== -1) body += '</div>';
  body += '</div>';
  return `<!doctype html><html><head><meta charset="utf-8"><style>${printCss}`
    + `\n.pf-marker{height:${MARKER_MM}mm;line-height:${MARKER_MM}mm;margin:0;padding:0;font-size:10pt}`
    + `</style></head><body>${body}</body></html>`;
}

// --- Headless render → per-physical-sheet marker text -------------------------
let browser = null;

before(async () => {
  if (SKIP) return;
  browser = await puppeteer.launch({
    executablePath: CHROMIUM,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
  });
});

after(async () => {
  if (browser) await browser.close();
});

async function renderSheets(html) {
  const page = await browser.newPage();
  let pdf;
  try {
    await page.setContent(html, { waitUntil: 'load' });
    await page.emulateMediaType('print');
    pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  } finally {
    await page.close();
  }
  const doc = await getDocument({ data: new Uint8Array(pdf) }).promise;
  const sheets = [];
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      const p = await doc.getPage(i);
      const tc = await p.getTextContent();
      sheets.push(tc.items.map(it => it.str).join(''));
      p.cleanup();
    }
  } finally {
    await doc.destroy();
  }
  return sheets;
}

// Physical sheet (0-based PDF page) a marker token landed on, or -1 if missing.
function sheetOf(sheets, token) {
  return sheets.findIndex(text => text.includes(token));
}

// --- Tests --------------------------------------------------------------------
if (SKIP) {
  test(`paper-form print verification skipped: ${skipReason}`, { skip: skipReason }, () => {});
}

test('drift guard: the print template still exposes the CSS and constants this check pins to',
  { skip: SKIP }, () => {
    const css = extractPrintCss();
    assert.match(css, /\.paper-form-page\s*\{[^}]*min-height:\s*297mm/);
    assert.match(css, /\.paper-form-page\s*\{[^}]*padding:\s*15mm/);
    // A field avoids internal breaks (must not straddle a sheet); a section may
    // break — these two behaviours are exactly what the render below exercises.
    assert.match(css, /\.paper-form-field\s*\{[^}]*page-break-inside:\s*avoid/);
    assert.match(css, /\.paper-form-section\s*\{[^}]*page-break-inside:\s*auto/);
    assert.equal(SHEET, 297);
    assert.equal(PAD, 15);
  });

test('render check: continuation after a tall overflow lands on the overflow\'s final partial sheet',
  { skip: SKIP }, async () => {
    // A 600mm section overflows across sheets and ends ~21mm into its 3rd sheet
    // (physical pos 15+600=615; 615-2*297=21). A 240mm field follows. The sheet
    // model keeps it on the SAME page div because the continuation sheet drops
    // the 15mm TOP padding, leaving room (615+240=855 < 297*3-15=876).
    const blocks = [{ height: 600, overflow: true }, { height: 240 }];
    const pageOfBlock = assignPaperFormPages([600, 240], BUDGET, SHEET, PAD);
    assert.deepEqual(pageOfBlock, [0, 0], 'sheet-model math should keep the field on the overflow page div');
    // The cruder no-sheet-model fallback would wrongly push it to a new page.
    assert.deepEqual(assignPaperFormPages([600, 240], BUDGET), [0, 1]);

    const sheets = await renderSheets(buildHtml(blocks, pageOfBlock));
    // Three physical sheets, no extra blank sheet introduced.
    assert.equal(sheets.length, 3, `expected 3 physical sheets, got ${sheets.length}`);
    // The overflow begins on sheet 0 and its tail reaches sheet 2.
    assert.equal(sheetOf(sheets, 'BLK0TOP'), 0);
    assert.equal(sheetOf(sheets, 'BLK0END'), 2);
    // The continuation field sits on that same final sheet, not a fresh one.
    assert.equal(sheetOf(sheets, 'BLK1TOP'), 2,
      'the continuation field must land on the overflow\'s final partial sheet');
  });

test('render check: a too-tall continuation is pushed to a fresh physical sheet',
  { skip: SKIP }, async () => {
    // Same 600mm overflow, but now a 265mm field. It no longer fits the partial
    // final sheet (615+265=880 > 876), so the math starts a new page div and the
    // browser puts it on a brand-new physical sheet with the TOP padding back.
    const blocks = [{ height: 600, overflow: true }, { height: 265 }];
    const pageOfBlock = assignPaperFormPages([600, 265], BUDGET, SHEET, PAD);
    assert.deepEqual(pageOfBlock, [0, 1], 'sheet-model math should push the too-tall field to a new page div');

    const sheets = await renderSheets(buildHtml(blocks, pageOfBlock));
    assert.equal(sheets.length, 4, `expected 4 physical sheets, got ${sheets.length}`);
    assert.equal(sheetOf(sheets, 'BLK0TOP'), 0);
    assert.equal(sheetOf(sheets, 'BLK0END'), 2);
    // The field now starts its own (4th) sheet, leaving the overflow's tail alone.
    assert.equal(sheetOf(sheets, 'BLK1TOP'), 3,
      'the too-tall field must start a fresh physical sheet');
  });

test('render check: a leading block forces the overflow onto its own page div, fields then continue after it',
  { skip: SKIP }, async () => {
    // Title-sized block, then a tall overflow that cannot share the first sheet,
    // then ordinary fields. Mirrors a real form: heading + nested section + fields.
    const blocks = [
      { height: 40 },                 // title
      { height: 600, overflow: true },// nested section spanning sheets
      { height: 60 },                 // field continuing after it
      { height: 60 },                 // another field
    ];
    const pageOfBlock = assignPaperFormPages([40, 600, 60, 60], BUDGET, SHEET, PAD);
    // Title on page div 0; the overflow begins a fresh page div, fields ride along.
    assert.equal(pageOfBlock[0], 0);
    assert.equal(pageOfBlock[1], 1);
    assert.equal(pageOfBlock[2], 1);
    assert.equal(pageOfBlock[3], 1);

    const sheets = await renderSheets(buildHtml(blocks, pageOfBlock));
    // sheet 0: title; sheets 1-3: the overflow page div (continuation fields on 3).
    assert.equal(sheets.length, 4, `expected 4 physical sheets, got ${sheets.length}`);
    assert.equal(sheetOf(sheets, 'BLK0TOP'), 0, 'title sits alone on the first sheet');
    assert.equal(sheetOf(sheets, 'BLK1TOP'), 1, 'overflow heading is never orphaned on the title sheet');
    assert.equal(sheetOf(sheets, 'BLK1END'), 3);
    const fieldA = sheetOf(sheets, 'BLK2TOP');
    const fieldB = sheetOf(sheets, 'BLK3TOP');
    assert.equal(fieldA, 3, 'first trailing field continues on the overflow\'s final sheet');
    assert.equal(fieldB, 3, 'second trailing field stays on the same final sheet');
  });
