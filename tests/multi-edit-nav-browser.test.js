/**
 * Real-browser verification of Multi-Edit ("Editar em paralelo") panel navigation
 * via `.mp-input` (Enter, Tab, Arrow keys) and sub-relation draft persistence/validation.
 *
 * Ensures changing `.mp-input` never triggers infinite recursion (`change` ->
 * `beforeNavigate` -> `collectDrafts` -> `flushActiveEditors` -> `change`) and
 * never emits `pageerror` in Chromium, while preserving sub-relation edits,
 * preventing duplicate record IDs across panels, and rejecting invalid child data
 * atomically without partial writes.
 *
 * Auto-skips cleanly if no Chromium binary or `puppeteer-core` is available.
 */

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { createServer as createViteServer } from 'vite';

function resolveChromium() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) return process.env.PUPPETEER_EXECUTABLE_PATH;
  for (const bin of ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']) {
    try {
      const p = execSync(`which ${bin}`, { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString()
        .trim();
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
let browser = null;

function makeSubRelation(name, rows) {
  return {
    pot: 'relation',
    name,
    columns: {
      id: { attribute_kind: ['id'] },
      title: { attribute_kind: ['string'], mandatory: true },
      qty: { attribute_kind: ['int'] },
    },
    rel_options: { editable: true, show_id: true },
    options: {},
    items: rows.map((r) => [...r]),
  };
}

function buildParentRelationFixture(count) {
  const items = [];
  for (let i = 1; i <= count; i++) {
    items.push([
      i,
      `Parent-${i}`,
      makeSubRelation(`children_${i}`, [
        [i * 100 + 1, `P${i}-Child-A`, i * 10],
        [i * 100 + 2, `P${i}-Child-B`, i * 10 + 1],
      ]),
    ]);
  }
  return {
    pot: 'relation',
    name: `multi_edit_nav_fixture_${count}`,
    columns: {
      id: { attribute_kind: ['id'] },
      name: { attribute_kind: ['string'], mandatory: true },
      children: { attribute_kind: ['relation'] },
    },
    rel_options: {
      editable: true,
      show_id: true,
      single_item_mode: 'right',
    },
    options: {},
    items,
  };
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

  browser = await puppeteer.launch({
    executablePath: CHROMIUM,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
    ],
  });
});

after(async () => {
  if (browser) await browser.close();
  if (viteServer) await viteServer.close();
});

async function openFixtureAndMultiEdit(count) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.stack || err.message || String(err)));

  await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('.relation-json', { timeout: 20000 });
  await page.waitForFunction(() => Boolean(window._rb && window.__relationState), { timeout: 20000 });

  const fixture = buildParentRelationFixture(count);
  await page.evaluate((rel) => {
    const ta = document.querySelector('.relation-json');
    const btn = document.querySelector('.btn-parse-relation');
    if (!ta || !btn) throw new Error('Missing .relation-json or .btn-parse-relation');
    ta.value = JSON.stringify(rel);
    btn.click();
  }, fixture);

  await page.waitForFunction(
    (expected) =>
      document.querySelectorAll('.relation-main-instance .row-select-checkbox').length === expected,
    { timeout: 15000 },
    count
  );

  // Select all rows
  await page.evaluate((n) => {
    const boxes = document.querySelectorAll('.relation-main-instance .row-select-checkbox');
    for (let i = 0; i < n; i++) {
      if (!boxes[i].checked) boxes[i].click();
    }
  }, count);

  // Open Multi-Edit ("Editar em paralelo")
  await page.evaluate(() => {
    const trigger = document.querySelector('.relation-main-instance .checked-actions-trigger');
    if (!trigger) throw new Error('Missing .checked-actions-trigger');
    trigger.click();
  });
  await page.waitForSelector('.relation-main-instance .checked-actions-menu.open [data-action="multi-edit"]', { timeout: 5000 });
  await page.evaluate(() => {
    const btn = document.querySelector('.relation-main-instance .checked-actions-menu.open [data-action="multi-edit"]');
    if (!btn) throw new Error('Missing multi-edit menu item');
    btn.click();
  });
  await page.waitForSelector('.multi-panel .mp-input', { timeout: 10000 });
  await page.waitForSelector('.multi-panel .row-field-relation-container .relation-input', { timeout: 10000 });

  // Instrument navigation counter on `.multi-panels-grid` (counts mp-input `change` events and grid rebuilds)
  await page.evaluate(() => {
    const grid = document.querySelector('.multi-panels-grid');
    window.__mpNavStats = { mpChangeEvents: 0, gridRebuilds: 0 };
    grid.addEventListener('change', (e) => {
      if (e.target && e.target.classList && e.target.classList.contains('mp-input')) {
        window.__mpNavStats.mpChangeEvents++;
      }
    }, true);
    const mo = new MutationObserver((mutations) => {
      const addedPanel = mutations.some((m) =>
        Array.from(m.addedNodes).some((n) => n.nodeType === 1 && n.classList?.contains('multi-panel'))
      );
      if (addedPanel) window.__mpNavStats.gridRebuilds++;
    });
    mo.observe(grid, { childList: true });
    window.__mpNavObserver = mo;
  });

  return { page, pageErrors };
}

async function getNavStats(page) {
  return page.evaluate(() => ({ ...window.__mpNavStats }));
}

async function getPanelState(page) {
  return page.evaluate(() => {
    const panels = Array.from(document.querySelectorAll('.multi-panel'));
    return panels.map((p) => {
      const rowIdx = Number(p.dataset.rowIdx);
      const mpInput = p.querySelector('.mp-input');
      const idRow = window.__relationState?.relation?.items?.[rowIdx];
      const titleInput = p.querySelector('.row-field-relation-container input[data-row="0"][data-col="1"]');
      const qtyInput = p.querySelector('.row-field-relation-container input[data-row="0"][data-col="2"]');
      const nameInput = p.querySelector('[data-field-col="1"] input[data-col="1"]');
      return {
        panelIdx: Number(p.dataset.panel),
        rowIdx,
        recordId: idRow ? idRow[0] : null,
        mpValue: mpInput ? Number(mpInput.value) : null,
        nameValue: nameInput ? nameInput.value : null,
        childTitle0: titleInput ? titleInput.value : null,
        childQty0: qtyInput ? qtyInput.value : null,
      };
    });
  });
}

async function editChildCell(page, panelIdx, subRowIdx, subColIdx, value) {
  const selector = `.multi-panel[data-panel="${panelIdx}"] .row-field-relation-container input[data-row="${subRowIdx}"][data-col="${subColIdx}"]`;
  await page.waitForSelector(selector, { timeout: 5000 });
  await page.click(selector, { clickCount: 3 });
  await page.keyboard.press('Backspace');
  if (value !== '') {
    await page.keyboard.type(String(value));
  }
}

async function navigateMpInput(page, panelIdx, action) {
  const selector = `.multi-panel[data-panel="${panelIdx}"] .mp-input`;
  await page.waitForSelector(selector, { timeout: 5000 });
  await page.focus(selector);
  if (action.type === 'type') {
    await page.click(selector, { clickCount: 3 });
    await page.keyboard.press('Backspace');
    await page.keyboard.type(String(action.value));
    await page.keyboard.press(action.key); // 'Enter' or 'Tab'
  } else if (action.type === 'arrow') {
    await page.keyboard.press(action.key); // 'ArrowUp' or 'ArrowDown'
    // In Chromium, ArrowUp/ArrowDown on <input type="number"> updates the value and
    // fires `input`; commit via Enter if `change` has not fired synchronously.
    const fired = await page.evaluate((prev) => window.__mpNavStats.mpChangeEvents > prev, action.prevChanges);
    if (!fired) {
      await page.keyboard.press('Enter');
    }
  }
  await new Promise((r) => setTimeout(r, 80));
}

test('2 records: .mp-input navigation with Enter, Tab, and Arrow keys causes zero pageerror, 1 nav per change, distinct IDs, and saves child edits', { skip: SKIP }, async () => {
  const { page, pageErrors } = await openFixtureAndMultiEdit(2);
  try {
    let panels = await getPanelState(page);
    assert.deepEqual(panels.map((p) => p.recordId), [1, 2]);

    // Edit child row in panel 0 (Record 1)
    await editChildCell(page, 0, 0, 1, 'P1-Child-A-Edited-2Rec');
    await editChildCell(page, 0, 0, 2, '99');

    // 1. Enter on panel 0 .mp-input trying to jump to position 2 (occupied by panel 1)
    let beforeStats = await getNavStats(page);
    await navigateMpInput(page, 0, { type: 'type', value: '2', key: 'Enter' });
    let afterStats = await getNavStats(page);
    assert.equal(pageErrors.length, 0, `Expected 0 pageerrors after Enter, got: ${pageErrors.join('\n')}`);
    assert.equal(afterStats.mpChangeEvents - beforeStats.mpChangeEvents, 1, 'Enter must trigger exactly 1 mp-input change');
    assert.equal(afterStats.gridRebuilds - beforeStats.gridRebuilds, 1, 'Enter must trigger exactly 1 panel rebuild');
    panels = await getPanelState(page);
    assert.equal(new Set(panels.map((p) => p.recordId)).size, 2, 'Panels must never show duplicate IDs');
    assert.deepEqual(panels.map((p) => p.recordId), [1, 2]);
    assert.equal(panels[0].childTitle0, 'P1-Child-A-Edited-2Rec');
    assert.equal(panels[0].childQty0, '99');

    // 2. Tab on panel 1 .mp-input trying to jump to position 1 (occupied by panel 0)
    beforeStats = await getNavStats(page);
    await navigateMpInput(page, 1, { type: 'type', value: '1', key: 'Tab' });
    afterStats = await getNavStats(page);
    assert.equal(pageErrors.length, 0, `Expected 0 pageerrors after Tab, got: ${pageErrors.join('\n')}`);
    assert.equal(afterStats.mpChangeEvents - beforeStats.mpChangeEvents, 1, 'Tab must trigger exactly 1 mp-input change');
    assert.equal(afterStats.gridRebuilds - beforeStats.gridRebuilds, 1, 'Tab must trigger exactly 1 panel rebuild');
    panels = await getPanelState(page);
    assert.deepEqual(panels.map((p) => p.recordId), [1, 2]);

    // 3. ArrowUp on panel 0 .mp-input (1 -> 2, occupied -> stays distinct)
    beforeStats = await getNavStats(page);
    await navigateMpInput(page, 0, { type: 'arrow', key: 'ArrowUp', prevChanges: beforeStats.mpChangeEvents });
    afterStats = await getNavStats(page);
    assert.equal(pageErrors.length, 0, `Expected 0 pageerrors after ArrowUp, got: ${pageErrors.join('\n')}`);
    assert.equal(afterStats.mpChangeEvents - beforeStats.mpChangeEvents, 1, 'ArrowUp must trigger exactly 1 mp-input change');
    assert.equal(afterStats.gridRebuilds - beforeStats.gridRebuilds, 1, 'ArrowUp must trigger exactly 1 panel rebuild');
    panels = await getPanelState(page);
    assert.deepEqual(panels.map((p) => p.recordId), [1, 2]);
    assert.equal(panels[0].childTitle0, 'P1-Child-A-Edited-2Rec');
    assert.equal(panels[0].childQty0, '99');

    // Save all and verify persistence in live relation state
    await page.click('.mp-save-all');
    await page.waitForFunction(() => !document.querySelector('.mp-save-all'), { timeout: 10000 });
    assert.equal(pageErrors.length, 0, `Expected 0 pageerrors on save, got: ${pageErrors.join('\n')}`);

    const saved = await page.evaluate(() => ({
      items: window.__relationState.relation.items,
      json: JSON.parse(document.querySelector('.relation-json').value),
    }));
    assert.equal(saved.items[0][2].items[0][1], 'P1-Child-A-Edited-2Rec');
    assert.equal(saved.items[0][2].items[0][2], 99);
    assert.equal(saved.json.items[0][2].items[0][1], 'P1-Child-A-Edited-2Rec');
    assert.equal(saved.json.items[0][2].items[0][2], 99);
  } finally {
    await page.close();
  }
});

test('3 records: .mp-input navigation with Enter, Tab, and Arrow keys preserves child drafts across records, keeps distinct IDs, and saves cleanly', { skip: SKIP }, async () => {
  const { page, pageErrors } = await openFixtureAndMultiEdit(3);
  try {
    let panels = await getPanelState(page);
    assert.deepEqual(panels.map((p) => p.recordId), [1, 2]);

    // Edit child row on Record 1 (panel 0)
    await editChildCell(page, 0, 0, 1, 'P1-Child-A-3Rec');
    await editChildCell(page, 0, 0, 2, '42');

    // 1. Enter: navigate panel 0 from position 1 -> 3 (Record 3)
    let beforeStats = await getNavStats(page);
    await navigateMpInput(page, 0, { type: 'type', value: '3', key: 'Enter' });
    let afterStats = await getNavStats(page);
    assert.equal(pageErrors.length, 0, `Expected 0 pageerrors after Enter, got: ${pageErrors.join('\n')}`);
    assert.equal(afterStats.mpChangeEvents - beforeStats.mpChangeEvents, 1, 'Enter must trigger exactly 1 mp-input change');
    assert.equal(afterStats.gridRebuilds - beforeStats.gridRebuilds, 1, 'Enter must trigger exactly 1 panel rebuild');
    panels = await getPanelState(page);
    assert.deepEqual(panels.map((p) => p.recordId), [3, 2], 'Panel 0 should now show Record 3 while Panel 1 keeps Record 2');

    // Edit child row on Record 3 (panel 0)
    await editChildCell(page, 0, 0, 1, 'P3-Child-A-3Rec');
    await editChildCell(page, 0, 0, 2, '77');

    // 2. Tab: navigate panel 0 back from position 3 -> 1 (Record 1)
    beforeStats = await getNavStats(page);
    await navigateMpInput(page, 0, { type: 'type', value: '1', key: 'Tab' });
    afterStats = await getNavStats(page);
    assert.equal(pageErrors.length, 0, `Expected 0 pageerrors after Tab, got: ${pageErrors.join('\n')}`);
    assert.equal(afterStats.mpChangeEvents - beforeStats.mpChangeEvents, 1, 'Tab must trigger exactly 1 mp-input change');
    assert.equal(afterStats.gridRebuilds - beforeStats.gridRebuilds, 1, 'Tab must trigger exactly 1 panel rebuild');
    panels = await getPanelState(page);
    assert.deepEqual(panels.map((p) => p.recordId), [1, 2]);
    // Verify Record 1's child draft survived navigation
    assert.equal(panels[0].childTitle0, 'P1-Child-A-3Rec');
    assert.equal(panels[0].childQty0, '42');

    // 3. ArrowUp: navigate panel 1 from position 2 -> 3 (Record 3)
    beforeStats = await getNavStats(page);
    await navigateMpInput(page, 1, { type: 'arrow', key: 'ArrowUp', prevChanges: beforeStats.mpChangeEvents });
    afterStats = await getNavStats(page);
    assert.equal(pageErrors.length, 0, `Expected 0 pageerrors after ArrowUp, got: ${pageErrors.join('\n')}`);
    assert.equal(afterStats.mpChangeEvents - beforeStats.mpChangeEvents, 1, 'ArrowUp must trigger exactly 1 mp-input change');
    assert.equal(afterStats.gridRebuilds - beforeStats.gridRebuilds, 1, 'ArrowUp must trigger exactly 1 panel rebuild');
    panels = await getPanelState(page);
    assert.deepEqual(panels.map((p) => p.recordId), [1, 3]);
    // Verify Record 3's child draft is visible in panel 1
    assert.equal(panels[1].childTitle0, 'P3-Child-A-3Rec');
    assert.equal(panels[1].childQty0, '77');

    // 4. Duplicate-ID guard: try setting panel 0 to position 3 (occupied by panel 1) -> must resolve to unoccupied position 2
    beforeStats = await getNavStats(page);
    await navigateMpInput(page, 0, { type: 'type', value: '3', key: 'Enter' });
    afterStats = await getNavStats(page);
    assert.equal(pageErrors.length, 0);
    assert.equal(afterStats.mpChangeEvents - beforeStats.mpChangeEvents, 1);
    assert.equal(afterStats.gridRebuilds - beforeStats.gridRebuilds, 1);
    panels = await getPanelState(page);
    assert.equal(new Set(panels.map((p) => p.recordId)).size, 2, 'Panels must display distinct IDs');
    assert.deepEqual(panels.map((p) => p.recordId), [2, 3]);

    // 5. ArrowDown: navigate panel 0 from position 2 -> 1 (Record 1)
    beforeStats = await getNavStats(page);
    await navigateMpInput(page, 0, { type: 'arrow', key: 'ArrowDown', prevChanges: beforeStats.mpChangeEvents });
    afterStats = await getNavStats(page);
    assert.equal(pageErrors.length, 0);
    assert.equal(afterStats.mpChangeEvents - beforeStats.mpChangeEvents, 1);
    assert.equal(afterStats.gridRebuilds - beforeStats.gridRebuilds, 1);
    panels = await getPanelState(page);
    assert.deepEqual(panels.map((p) => p.recordId), [1, 3]);
    assert.equal(panels[0].childTitle0, 'P1-Child-A-3Rec');
    assert.equal(panels[1].childTitle0, 'P3-Child-A-3Rec');

    // Save all and verify both Record 1 and Record 3 sub-relation edits persisted
    await page.click('.mp-save-all');
    await page.waitForFunction(() => !document.querySelector('.mp-save-all'), { timeout: 10000 });
    assert.equal(pageErrors.length, 0);

    const saved = await page.evaluate(() => ({
      items: window.__relationState.relation.items,
      json: JSON.parse(document.querySelector('.relation-json').value),
    }));
    assert.equal(saved.items[0][2].items[0][1], 'P1-Child-A-3Rec');
    assert.equal(saved.items[0][2].items[0][2], 42);
    assert.equal(saved.items[1][2].items[0][1], 'P2-Child-A');
    assert.equal(saved.items[2][2].items[0][1], 'P3-Child-A-3Rec');
    assert.equal(saved.items[2][2].items[0][2], 77);
    assert.equal(saved.json.items[0][2].items[0][1], 'P1-Child-A-3Rec');
    assert.equal(saved.json.items[2][2].items[0][1], 'P3-Child-A-3Rec');
  } finally {
    await page.close();
  }
});

test('3 records with invalid child data: navigation works without pageerror and Save rejects the entire batch atomically', { skip: SKIP }, async () => {
  const { page, pageErrors } = await openFixtureAndMultiEdit(3);
  try {
    const originalSnapshot = await page.evaluate(() =>
      JSON.parse(JSON.stringify(window.__relationState.relation.items))
    );

    // Valid edit on Record 1 (panel 0): both parent scalar and child cell
    const nameSel = '.multi-panel[data-panel="0"] [data-field-col="1"] input[data-col="1"]';
    await page.click(nameSel, { clickCount: 3 });
    await page.keyboard.type('Parent-1-ValidEdit');
    await editChildCell(page, 0, 0, 1, 'P1-Child-Valid');

    // Invalid edit on Record 2 (panel 1): clear mandatory `title` column on child row 0
    await editChildCell(page, 1, 0, 1, '');

    // Navigate panel 0 to Record 3 with Enter and back to Record 1 with Tab
    let beforeStats = await getNavStats(page);
    await navigateMpInput(page, 0, { type: 'type', value: '3', key: 'Enter' });
    let afterStats = await getNavStats(page);
    assert.equal(pageErrors.length, 0);
    assert.equal(afterStats.mpChangeEvents - beforeStats.mpChangeEvents, 1);
    assert.equal(afterStats.gridRebuilds - beforeStats.gridRebuilds, 1);

    beforeStats = await getNavStats(page);
    await navigateMpInput(page, 0, { type: 'type', value: '1', key: 'Tab' });
    afterStats = await getNavStats(page);
    assert.equal(pageErrors.length, 0);
    assert.equal(afterStats.mpChangeEvents - beforeStats.mpChangeEvents, 1);
    assert.equal(afterStats.gridRebuilds - beforeStats.gridRebuilds, 1);

    // Attempt to save -> must be rejected completely (mandatory child field empty)
    await page.click('.mp-save-all');
    await new Promise((r) => setTimeout(r, 150));

    assert.equal(pageErrors.length, 0, `Expected 0 pageerrors on rejected save, got: ${pageErrors.join('\n')}`);

    const afterReject = await page.evaluate(() => ({
      dialogStillOpen: Boolean(document.querySelector('.mp-save-all')),
      invalidCount: document.querySelectorAll('.batch-field-invalid, .sub-cell-invalid, .batch-field-validation').length,
      items: JSON.parse(JSON.stringify(window.__relationState.relation.items)),
    }));

    assert.equal(afterReject.dialogStillOpen, true, 'Multi-Edit dialog must stay open when a child is invalid');
    assert.ok(afterReject.invalidCount > 0, 'Validation error markers must be rendered for the invalid child');
    assert.deepEqual(
      afterReject.items,
      originalSnapshot,
      'No partial changes may be committed to any record when a child is invalid'
    );

    // Restore mandatory title on Record 2, then enter a non-integer decimal in int column `qty` -> also rejected
    await editChildCell(page, 1, 0, 1, 'P2-Child-Restored');
    await editChildCell(page, 1, 0, 2, '12.5');
    await page.click('.mp-save-all');
    await new Promise((r) => setTimeout(r, 150));
    assert.equal(pageErrors.length, 0);

    const afterDecimalReject = await page.evaluate(() => ({
      dialogStillOpen: Boolean(document.querySelector('.mp-save-all')),
      items: JSON.parse(JSON.stringify(window.__relationState.relation.items)),
    }));
    assert.equal(afterDecimalReject.dialogStillOpen, true, 'Multi-Edit dialog must stay open when child int has decimal');
    assert.deepEqual(
      afterDecimalReject.items,
      originalSnapshot,
      'No partial changes may be committed when child int parse fails'
    );
  } finally {
    await page.close();
  }
});
