/**
 * Tests for the printed-form page-assignment math in
 * client/src/ui/row-operations.js (Paper Form, Task #315):
 *
 *   assignPaperFormPages(heights, budget) returns the 0-based page index each
 *   block belongs to. A block taller than one page ("overflow") spans several
 *   physical sheets and only partially fills its final one; the following block
 *   must continue on that same sheet instead of being pushed onto a brand-new
 *   page, so the partially-filled sheet of a tall section is not left blank.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { assignPaperFormPages } from '../client/src/ui/row-operations.js';

const BUDGET = 100;

test('blocks that fit pack onto a single page', () => {
  assert.deepEqual(assignPaperFormPages([30, 30, 30], BUDGET), [0, 0, 0]);
});

test('a block that does not fit the remaining space starts a new page', () => {
  // 60 + 60 = 120 > 100, so the second block moves to page 1.
  assert.deepEqual(assignPaperFormPages([60, 60, 30], BUDGET), [0, 1, 1]);
});

test('a normal block whole-fits and is never split across pages', () => {
  // 90 fills most of page 0; 20 would overflow, so it gets its own new page.
  assert.deepEqual(assignPaperFormPages([90, 20], BUDGET), [0, 1]);
});

test('an overflow block lets the following block continue on the same page', () => {
  // 250 spans pages: it starts on page 0 and its final sheet is ~50% full
  // (250 % 100 = 50). The next 30-tall block fits in that leftover, so it stays
  // on the SAME page block (page 0) rather than wasting the partial sheet.
  assert.deepEqual(assignPaperFormPages([250, 30], BUDGET), [0, 0]);
});

test('an overflow block preceded by content starts a fresh page', () => {
  // 40 lands on page 0; the 250 overflow block cannot fit the remaining 60, so
  // it begins a fresh page (1) — its heading is never orphaned at the bottom of
  // page 0. The trailing 40 continues after the overflow on the same page (1).
  assert.deepEqual(assignPaperFormPages([40, 250, 40], BUDGET), [0, 1, 1]);
});

test('continuation after an overflow respects the carried-over fill', () => {
  // 250 % 100 = 50 used on the overflow's final sheet. A following 70-tall block
  // would push past the budget (50 + 70 = 120 > 100), so it moves to a new page.
  assert.deepEqual(assignPaperFormPages([250, 70], BUDGET), [0, 1]);
});

test('an exact-multiple overflow leaves a fresh sheet for the next block', () => {
  // 200 % 100 = 0, so the next block starts fresh within the same flow.
  assert.deepEqual(assignPaperFormPages([200, 30], BUDGET), [0, 0]);
});

test('empty input yields no pages', () => {
  assert.deepEqual(assignPaperFormPages([], BUDGET), []);
});

// --- Sheet-aware overflow residual (Task #413) -------------------------------
// When the full physical sheet height and per-side padding are supplied, the
// continuation point after an overflow block accounts for the fact that only the
// FIRST physical sheet of a page div carries the top padding; continuation sheets
// get the full sheet height (minus only the bottom padding). With S=120, P=10,
// BUDGET is S - 2*P = 100.
const SHEET = 120;
const PAD = 10;

test('sheet model frees the extra continuation-sheet height for the next block', () => {
  // Content 250 starts after the 10 top padding: physical extent 260.
  //   sheet1 holds 110 content, sheet2 holds 120, sheet3 holds 20 (ends at pos 20).
  // The continuation sheet only reserves the 10 bottom padding, so 100 of usable
  // height remains (120 - 10 - 20). A 60-tall block fits, staying on page 0.
  assert.deepEqual(assignPaperFormPages([250, 60], BUDGET, SHEET, PAD), [0, 0]);
  // Without the sheet model the cruder `250 % 100 = 50` fill is used, so 50 + 60
  // overflows the budget and the block is pushed to a fresh page.
  assert.deepEqual(assignPaperFormPages([250, 60], BUDGET), [0, 1]);
});

test('sheet model still pushes a too-tall continuation block to a new page', () => {
  // Residual position on the final sheet is 20 (see above); usable remaining is
  // 100. A 105-tall block cannot fit, so it starts a fresh page.
  assert.deepEqual(assignPaperFormPages([250, 105], BUDGET, SHEET, PAD), [0, 1]);
});

test('sheet model: overflow ending exactly on a sheet boundary gives a full continuation sheet', () => {
  // Content 110 + 10 top padding = 120 = exactly one sheet, so the next block
  // starts at the top of a fresh physical sheet within the same page div, with
  // the full (120 - 10 bottom padding) = 110 usable. A 105-tall block fits.
  assert.deepEqual(assignPaperFormPages([110, 105], BUDGET, SHEET, PAD), [0, 0]);
});

test('sheet model: overflow preceded by content still starts a fresh page', () => {
  // 40 lands on page 0; the 250 overflow cannot fit the remaining 60, so it
  // begins a fresh page (1). Its continuation residual frees room for the
  // trailing 60-tall block on the same page (1).
  assert.deepEqual(assignPaperFormPages([40, 250, 60], BUDGET, SHEET, PAD), [0, 1, 1]);
});

// --- Real-sheet rendering verification (Task #505) --------------------------
//
// The unit tests above prove the page-INDEX math in the abstract. This block
// verifies that the math's core assumption about how a real browser breaks a
// padded `.paper-form-page` div across physical print sheets actually holds, and
// that it stays pinned to the live CSS.
//
// Why a simulator instead of a headless browser: physical-sheet breaks (CSS
// fragmentation) are only realised by a print-capable engine, and none
// (Puppeteer/Playwright/Chromium) is available in this test environment; jsdom
// performs no layout at all. So we reproduce the *documented* CSS fragmentation
// rules for a padded block as an independent reference layout engine:
//
//   * A `.paper-form-page` div starts at the top of a fresh physical sheet.
//   * Its TOP padding is rendered once, only on the first physical sheet.
//   * When content overflows a sheet it continues on the next physical sheet,
//     which carries NO padding (full sheet height of usable space).
//   * Its BOTTOM padding is rendered once, only on the last physical sheet,
//     after the final piece of content.
//   * `.paper-form-field` blocks set `page-break-inside: avoid`, so a non-overflow
//     block must never straddle a physical sheet boundary; if it did, the browser
//     would shove it to the next sheet and desync from the on-screen pagination.
//
// `paginatePaperForm`'s constants (`padding = 15 * MM`, `sheetHeight = 297 * MM`,
// content width `(210 - 36)mm`) are cross-checked below against the live
// `.paper-form-page` CSS rule, so this whole section fails the moment the printed
// padding / sheet height / width drifts from the math.

const SOURCE = readFileSync(
  new URL('../client/src/ui/row-operations.js', import.meta.url),
  'utf8',
);

// Pull the constants the math uses straight from the source so the test tracks
// the real implementation rather than a hand-copied duplicate.
function jsConst(re, label) {
  const m = SOURCE.match(re);
  assert.ok(m, `could not locate ${label} in row-operations.js`);
  return m;
}
const MM = parseFloat(jsConst(/const\s+MM\s*=\s*([\d.]+)\s*;/, 'MM')[1]);
const JS_PADDING_MM = parseInt(
  jsConst(/const\s+padding\s*=\s*(\d+)\s*\*\s*MM\s*;/, 'padding')[1], 10);
const JS_SHEET_MM = parseInt(
  jsConst(/const\s+sheetHeight\s*=\s*(\d+)\s*\*\s*MM\s*;/, 'sheetHeight')[1], 10);
const widthMatch = jsConst(
  /content\.style\.width\s*=\s*\((\d+)\s*-\s*(\d+)\)\s*\+\s*'mm'/, 'measuring width');
const JS_WIDTH_MM = parseInt(widthMatch[1], 10);
const JS_HMARGIN_MM = parseInt(widthMatch[2], 10);

// Parse the actual printed `.paper-form-page` CSS rule (the source of truth for
// how the browser will lay the sheets out).
function cssPaperFormPageRule() {
  // Match the base rule only, not `.paper-form-page:last-child`.
  const m = SOURCE.match(/\.paper-form-page\s*\{([^}]*)\}/);
  assert.ok(m, 'could not locate the .paper-form-page CSS rule');
  const body = m[1];
  const width = body.match(/width:\s*(\d+)mm/);
  const minHeight = body.match(/min-height:\s*(\d+)mm/);
  const pad = body.match(/padding:\s*(\d+)mm\s+(\d+)mm/);
  assert.ok(width && minHeight && pad, 'unexpected .paper-form-page CSS shape');
  return {
    width: parseInt(width[1], 10),
    minHeight: parseInt(minHeight[1], 10),
    padV: parseInt(pad[1], 10),
    padH: parseInt(pad[2], 10),
  };
}

test('drift guard: paginatePaperForm constants match the live .paper-form-page CSS', () => {
  const css = cssPaperFormPageRule();
  // Vertical padding feeds both the budget and the first-vs-continuation sheet
  // difference; it MUST equal the printed top/bottom padding.
  assert.equal(JS_PADDING_MM, css.padV,
    `JS padding (${JS_PADDING_MM}mm) != CSS vertical padding (${css.padV}mm)`);
  // Sheet height drives the modular residual that places continuation blocks.
  assert.equal(JS_SHEET_MM, css.minHeight,
    `JS sheetHeight (${JS_SHEET_MM}mm) != CSS min-height (${css.minHeight}mm)`);
  // The measuring width (210 - 36) must equal the printable width of the sheet
  // (page width minus left+right padding), or measured block heights — and thus
  // the page breaks — won't match the printout's line wrapping.
  assert.equal(JS_WIDTH_MM, css.width,
    `JS page width (${JS_WIDTH_MM}mm) != CSS width (${css.width}mm)`);
  assert.equal(JS_HMARGIN_MM, 2 * css.padH,
    `JS horizontal margin (${JS_HMARGIN_MM}mm) != 2x CSS horizontal padding (${2 * css.padH}mm)`);
});

// Independent reference layout engine: place the math's page groups onto physical
// sheets following the documented browser fragmentation rules, and report where
// every block actually lands. This does NOT reuse assignPaperFormPages' internal
// modular arithmetic — it lays content out positionally from the top of each
// page div — so it genuinely cross-checks the math.
const EPS = 1e-6;
function physicalSheet(pos, sheetHeight) {
  return Math.floor((pos + EPS) / sheetHeight);
}

function placeOnPhysicalSheets(heights, pageOfBlock, sheetHeight, padding) {
  const budget = sheetHeight - 2 * padding;
  const placements = [];
  // Walk page-div groups (consecutive blocks sharing a page index).
  let i = 0;
  while (i < heights.length) {
    const pageIdx = pageOfBlock[i];
    let y = padding; // top padding, only on this div's first physical sheet
    let posInGroup = 0;
    while (i < heights.length && pageOfBlock[i] === pageIdx) {
      const h = heights[i];
      const start = y;
      const end = y + h;
      const startSheet = physicalSheet(start, sheetHeight);
      const endSheet = physicalSheet(end - EPS, sheetHeight);
      placements.push({
        block: i,
        pageIdx,
        posInGroup,
        height: h,
        start,
        end,
        startSheet,
        endSheet,
        straddles: endSheet > startSheet,
        overflow: h > budget,
        // Usable bottom of the physical sheet the block ends on: the bottom
        // padding is reserved only here (the last content sheet of the div).
        sheetUsableBottom: (endSheet + 1) * sheetHeight - padding,
      });
      y = end;
      posInGroup += 1;
      i += 1;
    }
  }
  return placements;
}

// Assert the universal print-correctness invariants the browser imposes: no
// `page-break-inside: avoid` block straddles a sheet boundary, overflow blocks
// only ever begin a page div, and the last block of each div fits above the
// bottom padding of its final physical sheet.
function assertRendersCleanly(heights, sheetHeight, padding) {
  const pageOfBlock = assignPaperFormPages(
    heights, sheetHeight - 2 * padding, sheetHeight, padding);
  const placements = placeOnPhysicalSheets(heights, pageOfBlock, sheetHeight, padding);
  placements.forEach(p => {
    if (!p.overflow) {
      assert.ok(!p.straddles,
        `block ${p.block} (h=${p.height}) straddles a physical sheet boundary `
        + `(start sheet ${p.startSheet}, end sheet ${p.endSheet}) — the browser `
        + `would push it down and desync from assignPaperFormPages`);
    }
    if (p.posInGroup > 0) {
      assert.ok(!p.overflow,
        `overflow block ${p.block} must begin its own page div, not continue one`);
    }
  });
  // Group → last block must clear the bottom padding of its final sheet.
  for (let k = 0; k < placements.length; k++) {
    const p = placements[k];
    const isLastInGroup = k === placements.length - 1
      || placements[k + 1].pageIdx !== p.pageIdx;
    if (isLastInGroup) {
      assert.ok(p.end <= p.sheetUsableBottom + EPS,
        `last block ${p.block} of page ${p.pageIdx} ends at ${p.end} but the `
        + `final sheet's content must stop by ${p.sheetUsableBottom} (bottom padding)`);
    }
  }
  return { pageOfBlock, placements };
}

test('render check: a tall section continuing on its partial final sheet does not straddle', () => {
  // S=120, P=10, budget=100. A 250-tall overflow block fills sheets 0,1 and ends
  // partway down sheet 2; a 60-tall block continues right after it. The math must
  // keep that 60 on the SAME page div, AND the physical layout must show it
  // sitting on the overflow's final sheet without crossing into a new sheet.
  const sheetHeight = 120, padding = 10;
  const heights = [250, 60];
  const { pageOfBlock, placements } = assertRendersCleanly(heights, sheetHeight, padding);
  assert.deepEqual(pageOfBlock, [0, 0]);
  // The continuation block lands on the overflow's final physical sheet (sheet 2).
  assert.equal(placements[0].endSheet, 2);
  assert.equal(placements[1].startSheet, 2);
  assert.equal(placements[1].endSheet, 2);
  assert.ok(!placements[1].straddles);
});

test('render check: continuation only fits because the continuation sheet drops the TOP padding', () => {
  // The whole point of the first-vs-continuation difference. With P=10, S=120:
  // the overflow ends at physical pos 260 → sheet 2, residual position 20 from the
  // sheet top. A continuation sheet reserves only the 10 bottom padding, leaving
  // 120 - 10 - 20 = 90 usable. A 90-tall block fits exactly; a 91-tall block does
  // not and must be pushed to a fresh page.
  const sheetHeight = 120, padding = 10;
  const fits = assertRendersCleanly([250, 90], sheetHeight, padding);
  assert.deepEqual(fits.pageOfBlock, [0, 0]);
  assert.equal(fits.placements[1].startSheet, 2);
  assert.ok(!fits.placements[1].straddles);

  const overflows = assertRendersCleanly([250, 91], sheetHeight, padding);
  assert.deepEqual(overflows.pageOfBlock, [0, 1]);
  // On its fresh page the 91 block starts after the full top padding again.
  assert.equal(overflows.placements[1].start, padding);

  // Cross-check against the cruder no-sheet-model fallback: it would wrongly use
  // 250 % 100 = 50 of fill, rejecting even the 90 block. The sheet model is what
  // recovers the extra TOP-padding worth of room on the continuation sheet.
  assert.deepEqual(assignPaperFormPages([250, 90], 100), [0, 1]);
});

test('render check: production A4 constants keep a multi-sheet section laid out cleanly', () => {
  // Mirror the real measuring constants exactly (15mm padding, 297mm sheet).
  const padding = JS_PADDING_MM * MM;
  const sheetHeight = JS_SHEET_MM * MM;
  const budget = sheetHeight - 2 * padding;
  // A title, a ~2.4-sheet-tall section (overflow), then several ordinary fields
  // that should flow onto the section's partly-used final sheet.
  const heights = [
    40,                // title
    budget * 2.4,      // tall nested section → overflows multiple sheets
    50, 50, 50,        // ordinary fields continuing after it
    budget * 1.6,      // another overflow section
    60,                // trailing field
  ];
  const { pageOfBlock, placements } = assertRendersCleanly(heights, sheetHeight, padding);
  // Title + the start of the first overflow share page 0; the math must not leave
  // the section's partial final sheet blank, and nothing may straddle.
  assert.equal(pageOfBlock[0], 0);
  // Each overflow section begins a fresh page div (heading never orphaned).
  const overflowStarts = placements.filter(p => p.overflow);
  assert.equal(overflowStarts.length, 2);
  overflowStarts.forEach(p => assert.equal(p.posInGroup, 0));
  // assertRendersCleanly already proved no avoid-break block straddles and every
  // group's last block clears the bottom padding of its final physical sheet.
});

test('render check: ordinary fields packed on one page never cross a sheet boundary', () => {
  const padding = JS_PADDING_MM * MM;
  const sheetHeight = JS_SHEET_MM * MM;
  const budget = sheetHeight - 2 * padding;
  // Fields that together exceed one budget force a second page; the simulator
  // confirms each lands wholly within a single physical sheet.
  const heights = [budget * 0.4, budget * 0.4, budget * 0.4, budget * 0.4];
  const { pageOfBlock } = assertRendersCleanly(heights, sheetHeight, padding);
  assert.deepEqual(pageOfBlock, [0, 0, 1, 1]);
});
