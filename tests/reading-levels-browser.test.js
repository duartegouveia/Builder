/**
 * Headless Chromium verification for Task 950: Consistent reading levels
 * across Relation Builder (Preferences + all 9 views) at 1420px / 390px,
 * 100% / 150% font scale, and light / dark themes.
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
      /* next */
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

const VIEWS = [
  'table',
  'spreadsheet',
  'cards',
  'agenda',
  'pivot',
  'analysis',
  'ai',
  'saved',
  'structure',
];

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
  baseUrl = `http://127.0.0.1:${port}/relation.html`;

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

async function openAtConfig(page, { width, height, scale, theme }) {
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  await page.goto(baseUrl, { waitUntil: 'networkidle0', timeout: 30000 });
  await page.evaluate(({ scale: s, theme: t }) => {
    localStorage.setItem('relation_theme', t);
    localStorage.setItem('relation_font_scale', String(s));
    localStorage.setItem('relation_visual_theme', 'default');
    localStorage.setItem('relation_visual_style', 'default');
    if (t === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    document.documentElement.removeAttribute('data-visual-theme');
    document.documentElement.removeAttribute('data-visual-style');
    document.documentElement.style.fontSize = (s / 100) + 'rem';
  }, { scale, theme });
  await page.waitForSelector('.view-tab[data-view="table"]', { visible: true, timeout: 20000 });
  await new Promise((r) => setTimeout(r, 200));
}

const CASES = [
  { width: 1420, height: 900, scale: 100, theme: 'light' },
  { width: 1420, height: 900, scale: 150, theme: 'light' },
  { width: 390, height: 844, scale: 100, theme: 'light' },
  { width: 390, height: 844, scale: 150, theme: 'dark' },
];

for (const cfg of CASES) {
  test(`Reading levels & layout at ${cfg.width}px / ${cfg.scale}% / ${cfg.theme}`, { skip: SKIP }, async () => {
    const page = await browser.newPage();
    try {
      await openAtConfig(page, cfg);

      const factor = cfg.scale / 100;
      const exp = {
        title: 20 * factor,
        section: 16 * factor,
        command: 14 * factor,
        data: 14 * factor,
        note: 12 * factor,
      };

      // Open Preferences and check hierarchy + stacking
      await page.click('[data-testid="button-preferences"]');
      await page.waitForSelector('[data-testid="dialog-preferences"]', { visible: true, timeout: 5000 });

      const prefs = await page.evaluate(() => {
        const read = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const cs = getComputedStyle(el);
          return { size: parseFloat(cs.fontSize), weight: parseInt(cs.fontWeight, 10), family: cs.fontFamily };
        };
        const dialog = document.querySelector('[data-testid="dialog-preferences"]');
        const field = document.querySelector('.preferences-field');
        return {
          title: read('.preferences-dialog-title'),
          section: read('.preferences-section-title'),
          label: read('.preferences-field-label'),
          select: read('#lang-selector'),
          input: read('#decimal-sep-input'),
          button: read('#font-increase'),
          note: read('#font-scale-display'),
          fieldFlexDir: field ? getComputedStyle(field).flexDirection : null,
          dialogOverflowX: dialog ? dialog.scrollWidth - dialog.clientWidth : 0,
        };
      });

      assert.ok(Math.abs(prefs.title.size - exp.title) < 0.6, `preferences title size ${prefs.title.size} vs ${exp.title}`);
      assert.equal(prefs.title.weight, 600);
      assert.match(prefs.title.family, /Inter/i);

      assert.ok(Math.abs(prefs.section.size - exp.section) < 0.6, `preferences section size ${prefs.section.size} vs ${exp.section}`);
      assert.equal(prefs.section.weight, 600);

      assert.ok(Math.abs(prefs.label.size - exp.command) < 0.6, `preferences label size ${prefs.label.size} vs ${exp.command}`);
      assert.equal(prefs.label.weight, 500);

      assert.ok(Math.abs(prefs.note.size - exp.note) < 0.6, `preferences note size ${prefs.note.size} vs ${exp.note}`);
      assert.equal(prefs.note.weight, 500);

      assert.match(prefs.select.family, /Inter/i);
      assert.match(prefs.input.family, /Inter/i);
      assert.match(prefs.button.family, /Inter/i);
      assert.ok(prefs.dialogOverflowX <= 2, `preferences dialog horizontal overflow ${prefs.dialogOverflowX}`);
      if (cfg.width === 390) {
        assert.equal(prefs.fieldFlexDir, 'column', 'preferences fields must stack vertically at 390px');
      }

      await page.click('[data-testid="button-preferences-close"]');

      // Check global controls, icons, and keyboard focus-visible
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');

      const globalCheck = await page.evaluate(() => {
        const read = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const cs = getComputedStyle(el);
          return { size: parseFloat(cs.fontSize), weight: parseInt(cs.fontWeight, 10), family: cs.fontFamily };
        };
        const svg = document.querySelector('.header-page-nav .btn svg');
        const svgRect = svg ? svg.getBoundingClientRect() : null;
        const active = document.activeElement;
        const activeCs = active ? getComputedStyle(active) : null;
        return {
          h1: read('.header-controls-bar h1'),
          relTitle: read('.relation .card-title, .relation h2'),
          toolbarLabel: read('.toolbar-action-label'),
          viewTab: read('.view-tab'),
          navBtn: read('.nav-btn'),
          navLabel: read('.nav-bar-label'),
          quickSearch: read('.quick-search-input'),
          svgSize: svgRect ? { w: Math.round(svgRect.width), h: Math.round(svgRect.height) } : null,
          focus: active ? {
            matches: active.matches(':focus-visible'),
            outlineStyle: activeCs.outlineStyle,
            outlineWidth: parseFloat(activeCs.outlineWidth),
          } : null,
        };
      });

      assert.ok(Math.abs(globalCheck.h1.size - exp.title) < 0.6);
      assert.equal(globalCheck.h1.weight, 600);
      assert.match(globalCheck.h1.family, /Inter/i);

      if (globalCheck.relTitle) {
        assert.ok(Math.abs(globalCheck.relTitle.size - exp.title) < 0.6);
        assert.equal(globalCheck.relTitle.weight, 600);
        assert.match(globalCheck.relTitle.family, /Inter/i);
      }

      assert.ok(Math.abs(globalCheck.toolbarLabel.size - exp.command) < 0.6);
      assert.equal(globalCheck.toolbarLabel.weight, 500);
      assert.ok(Math.abs(globalCheck.viewTab.size - exp.command) < 0.6);
      assert.equal(globalCheck.viewTab.weight, 500);
      assert.ok(Math.abs(globalCheck.navBtn.size - exp.command) < 0.6);
      assert.equal(globalCheck.navBtn.weight, 500);
      assert.ok(Math.abs(globalCheck.navLabel.size - exp.note) < 0.6);
      assert.equal(globalCheck.navLabel.weight, 500);
      assert.ok(Math.abs(globalCheck.quickSearch.size - exp.data) < 0.6);
      assert.equal(globalCheck.quickSearch.weight, 400);
      assert.deepEqual(globalCheck.svgSize, { w: 16, h: 16 }, 'SVG icon size preserved');
      assert.ok(globalCheck.focus && globalCheck.focus.matches && globalCheck.focus.outlineStyle !== 'none' && globalCheck.focus.outlineWidth >= 2, 'focus-visible outline is rendered');

      // Check all 9 views for active tab visibility and zero page-level horizontal overflow
      for (const view of VIEWS) {
        const tabSel = `.view-tab[data-view="${view}"]`;
        await page.click(tabSel);
        await new Promise((r) => setTimeout(r, 120));
        const res = await page.evaluate((v) => {
          const tab = document.querySelector(`.view-tab[data-view="${v}"]`);
          const rect = tab ? tab.getBoundingClientRect() : null;
          return {
            tabVisible: !!(rect && rect.width > 0 && rect.height > 0),
            overflowX: document.documentElement.scrollWidth - window.innerWidth,
          };
        }, view);
        assert.ok(res.tabVisible, `view ${view} tab is visible`);
        assert.ok(res.overflowX <= 2, `view ${view} page overflowX=${res.overflowX}px`);
      }
    } finally {
      await page.close();
    }
  });
}
