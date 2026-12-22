/**
 * Headless Chromium audit & screenshot generator for Task 950:
 * Consistent reading levels across Relation Builder (Preferences + all 9 views)
 * at 390px / 1420px, 100% / 150%, light / dark themes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const BASE_URL = process.env.AUDIT_URL || 'http://127.0.0.1:5000/relation.html';
const OUT_DIR = path.resolve(process.cwd(), 'generated-artifacts/reading-levels');
fs.mkdirSync(OUT_DIR, { recursive: true });

function resolveChromium() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) return process.env.PUPPETEER_EXECUTABLE_PATH;
  for (const bin of ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']) {
    try {
      const p = execSync(`which ${bin}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
      if (p) return p;
    } catch { /* next */ }
  }
  throw new Error('Chromium binary not found');
}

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

const MATRIX = [
  { width: 1420, height: 900, scale: 100, theme: 'light' },
  { width: 1420, height: 900, scale: 150, theme: 'light' },
  { width: 1420, height: 900, scale: 100, theme: 'dark' },
  { width: 390, height: 844, scale: 100, theme: 'light' },
  { width: 390, height: 844, scale: 150, theme: 'light' },
  { width: 390, height: 844, scale: 100, theme: 'dark' },
  { width: 390, height: 844, scale: 150, theme: 'dark' },
  { width: 1420, height: 900, scale: 150, theme: 'dark' },
];

const browser = await puppeteer.launch({
  executablePath: resolveChromium(),
  headless: 'new',
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
});

const findings = [];
const issues = [];

try {
  const page = await browser.newPage();

  for (const cfg of MATRIX) {
    const label = `${cfg.width}px_${cfg.scale}pct_${cfg.theme}`;
    await page.setViewport({ width: cfg.width, height: cfg.height, deviceScaleFactor: 1 });

    await page.goto(BASE_URL, { waitUntil: 'networkidle0', timeout: 30000 });
    await page.evaluate(({ scale, theme }) => {
      localStorage.setItem('relation_theme', theme);
      localStorage.setItem('relation_font_scale', String(scale));
      localStorage.setItem('relation_visual_theme', 'default');
      localStorage.setItem('relation_visual_style', 'default');
      if (theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
      document.documentElement.removeAttribute('data-visual-theme');
      document.documentElement.removeAttribute('data-visual-style');
      document.documentElement.style.fontSize = (scale / 100) + 'rem';
    }, cfg);

    // Wait for initial relation to load (view-tabs visible)
    await page.waitForSelector('.view-tab[data-view="table"]', { visible: true, timeout: 20000 });
    await new Promise((r) => setTimeout(r, 250));

    const expected = {
      title: 20 * (cfg.scale / 100),
      section: 16 * (cfg.scale / 100),
      command: 14 * (cfg.scale / 100),
      data: 14 * (cfg.scale / 100),
      note: 12 * (cfg.scale / 100),
    };

    // 1. Check Preferences Dialog
    await page.click('[data-testid="button-preferences"]');
    await page.waitForSelector('[data-testid="dialog-preferences"]', { visible: true, timeout: 5000 });
    await new Promise((r) => setTimeout(r, 150));

    const prefsAudit = await page.evaluate((exp) => {
      const styleOf = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return {
          fontSize: parseFloat(cs.fontSize),
          fontWeight: parseInt(cs.fontWeight, 10),
          fontFamily: cs.fontFamily,
          width: Math.round(r.width),
          height: Math.round(r.height),
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
        };
      };
      const dialog = document.querySelector('[data-testid="dialog-preferences"]');
      const field = document.querySelector('.preferences-field');
      return {
        title: styleOf('.preferences-dialog-title'),
        section: styleOf('.preferences-section-title'),
        label: styleOf('.preferences-field-label'),
        select: styleOf('#lang-selector'),
        input: styleOf('#decimal-sep-input'),
        button: styleOf('#font-increase'),
        note: styleOf('#font-scale-display'),
        fieldFlexDir: field ? getComputedStyle(field).flexDirection : null,
        dialogOverflowX: dialog ? dialog.scrollWidth - dialog.clientWidth : 0,
        pageOverflowX: document.documentElement.scrollWidth - window.innerWidth,
        expected: exp,
      };
    }, expected);

    // Save preferences screenshot for key combos
    if ((cfg.width === 390 && cfg.scale === 100) || (cfg.width === 1420 && cfg.scale === 100) || (cfg.width === 390 && cfg.scale === 150 && cfg.theme === 'light')) {
      await page.screenshot({ path: path.join(OUT_DIR, `preferences_${label}.png`) });
    }

    // Close preferences
    await page.click('[data-testid="button-preferences-close"]');
    await new Promise((r) => setTimeout(r, 100));

    // Check focus-visible via real keyboard Tab
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const focusAudit = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return { focused: false };
      const cs = getComputedStyle(el);
      return {
        focused: true,
        tag: el.tagName,
        className: el.className,
        matchesFocusVisible: el.matches(':focus-visible'),
        outlineStyle: cs.outlineStyle,
        outlineWidth: parseFloat(cs.outlineWidth),
        outlineColor: cs.outlineColor,
      };
    });

    // Global header & nav audit
    const globalAudit = await page.evaluate(() => {
      const styleOf = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return {
          fontSize: parseFloat(cs.fontSize),
          fontWeight: parseInt(cs.fontWeight, 10),
          fontFamily: cs.fontFamily,
          width: Math.round(r.width),
          height: Math.round(r.height),
          visible: r.width > 0 && r.height > 0,
        };
      };
      const svg = document.querySelector('.header-page-nav .btn svg');
      const svgRect = svg ? svg.getBoundingClientRect() : null;
      return {
        h1: styleOf('.header-controls-bar h1'),
        pageNavBtn: styleOf('.header-page-nav .btn'),
        navLabel: styleOf('.nav-bar-label'),
        navBtn: styleOf('.nav-btn'),
        viewTab: styleOf('.view-tab'),
        toolbarActionLabel: styleOf('.toolbar-action-label'),
        quickSearch: styleOf('.quick-search-input'),
        svgSize: svgRect ? { w: Math.round(svgRect.width), h: Math.round(svgRect.height) } : null,
      };
    });

    // 2. Audit all 9 views
    const viewsAudit = {};
    for (const view of VIEWS) {
      const tabSel = `.view-tab[data-view="${view}"]`;
      const hasTab = await page.$(tabSel);
      if (!hasTab) {
        viewsAudit[view] = { missingTab: true };
        continue;
      }
      await page.click(tabSel);
      await new Promise((r) => setTimeout(r, 200));

      const viewData = await page.evaluate((viewKey) => {
        const root = document.querySelector(`.view-${viewKey}`);
        const styleOf = (sel) => {
          const el = (root && root.querySelector(sel)) || document.querySelector(sel);
          if (!el) return null;
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return {
            fontSize: parseFloat(cs.fontSize),
            fontWeight: parseInt(cs.fontWeight, 10),
            fontFamily: cs.fontFamily,
            visible: r.width > 0 && r.height > 0,
          };
        };
        const tab = document.querySelector(`.view-tab[data-view="${viewKey}"]`);
        const tabRect = tab ? tab.getBoundingClientRect() : null;
        return {
          activeTabVisible: !!(tabRect && tabRect.width > 0 && tabRect.height > 0),
          pageOverflowX: document.documentElement.scrollWidth - window.innerWidth,
          rootFontSize: root ? parseFloat(getComputedStyle(root).fontSize) : null,
          rootFontFamily: root ? getComputedStyle(root).fontFamily : null,
          samples: {
            tableCell: viewKey === 'table' ? styleOf('.relation-table td') : null,
            tableColType: viewKey === 'table' ? styleOf('.relation-col-type') : null,
            tablePagInfo: viewKey === 'table' ? styleOf('.pagination-info') : null,
            ssBtn: viewKey === 'spreadsheet' ? styleOf('.ss-notation-toggle') : null,
            ssFormula: viewKey === 'spreadsheet' ? styleOf('.ss-formula-input') : null,
            ssLetter: viewKey === 'spreadsheet' ? styleOf('.ss-letter-row th') : null,
            cardTitle: viewKey === 'cards' ? styleOf('.data-card-title') : null,
            cardLabel: viewKey === 'cards' ? styleOf('.data-card-label') : null,
            cardValue: viewKey === 'cards' ? styleOf('.data-card-value') : null,
            agendaTitle: viewKey === 'agenda' ? styleOf('.rel-agenda-title') : null,
            agendaBtn: viewKey === 'agenda' ? styleOf('.rel-agenda-nav-btn') : null,
            agendaWday: viewKey === 'agenda' ? styleOf('.rel-agenda-wday') : null,
            pivotLabel: viewKey === 'pivot' ? styleOf('.pivot-config-row label') : null,
            pivotSelect: viewKey === 'pivot' ? styleOf('.pivot-select') : null,
            pivotBtn: viewKey === 'pivot' ? styleOf('.btn-generate-pivot') : null,
            analysisSubTab: viewKey === 'analysis' ? styleOf('.analysis-sub-tab') : null,
            analysisHeader: viewKey === 'analysis' ? styleOf('.correlation-section-header') : null,
            aiSection: viewKey === 'ai' ? styleOf('.ai-section-label') : null,
            aiInput: viewKey === 'ai' ? styleOf('.ai-question-input') : null,
            savedInput: viewKey === 'saved' ? styleOf('.saved-name-input') : null,
            savedBtn: viewKey === 'saved' ? styleOf('.btn-save-view') : null,
            structSection: viewKey === 'structure' ? styleOf('.structure-section-header') : null,
            structTable: viewKey === 'structure' ? styleOf('.structure-columns-table') : null,
            structBadge: viewKey === 'structure' ? styleOf('.structure-kind-badge') : null,
          },
        };
      }, view);

      viewsAudit[view] = viewData;

      // Capture screenshots for each view at 1420px/100%/light, 390px/100%/light, 390px/150%/dark
      if (
        (cfg.width === 1420 && cfg.scale === 100 && cfg.theme === 'light') ||
        (cfg.width === 390 && cfg.scale === 100 && cfg.theme === 'light') ||
        (cfg.width === 390 && cfg.scale === 150 && cfg.theme === 'dark')
      ) {
        await page.screenshot({ path: path.join(OUT_DIR, `view_${view}_${label}.png`) });
      }

      if (viewData.pageOverflowX > 2) {
        issues.push(`[${label}] view=${view}: pageOverflowX=${viewData.pageOverflowX}px`);
      }
      if (!viewData.activeTabVisible) {
        issues.push(`[${label}] view=${view}: activeTabVisible=false`);
      }
    }

    // Validate expected sizes
    const checkSize = (name, obj, expSize, expWeight, expectInter = true) => {
      if (!obj) return;
      if (Math.abs(obj.fontSize - expSize) > 0.6) {
        issues.push(`[${label}] ${name}: fontSize=${obj.fontSize}px (expected ${expSize}px)`);
      }
      if (expWeight && obj.fontWeight !== expWeight) {
        issues.push(`[${label}] ${name}: fontWeight=${obj.fontWeight} (expected ${expWeight})`);
      }
      if (expectInter && !obj.fontFamily.toLowerCase().includes('inter')) {
        issues.push(`[${label}] ${name}: fontFamily="${obj.fontFamily}" (expected Inter)`);
      }
    };

    checkSize('h1', globalAudit.h1, expected.title, 600);
    checkSize('preferences-dialog-title', prefsAudit.title, expected.title, 600);
    checkSize('preferences-section-title', prefsAudit.section, expected.section, 600);
    checkSize('preferences-field-label', prefsAudit.label, expected.command, 500);
    checkSize('toolbar-action-label', globalAudit.toolbarActionLabel, expected.command, 500);
    checkSize('view-tab', globalAudit.viewTab, expected.command, 500);
    checkSize('nav-btn', globalAudit.navBtn, expected.command, 500);
    checkSize('nav-bar-label', globalAudit.navLabel, expected.note, 500);
    checkSize('quick-search-input', globalAudit.quickSearch, expected.data, 400);
    checkSize('font-scale-display', prefsAudit.note, expected.note, 500);

    if (cfg.width === 390 && prefsAudit.fieldFlexDir !== 'column') {
      issues.push(`[${label}] preferences-field flexDirection=${prefsAudit.fieldFlexDir} (expected column)`);
    }
    if (prefsAudit.dialogOverflowX > 2) {
      issues.push(`[${label}] preferences-dialog overflowX=${prefsAudit.dialogOverflowX}px`);
    }
    if (!focusAudit.focused || !focusAudit.matchesFocusVisible || focusAudit.outlineStyle === 'none' || focusAudit.outlineWidth < 2) {
      issues.push(`[${label}] focus-visible check failed: ${JSON.stringify(focusAudit)}`);
    }

    findings.push({
      config: cfg,
      label,
      expected,
      prefsAudit,
      focusAudit,
      globalAudit,
      viewsAudit,
    });
  }
} finally {
  await browser.close();
}

const reportPath = path.join(OUT_DIR, 'audit-report.json');
fs.writeFileSync(reportPath, JSON.stringify({ generatedAt: new Date().toISOString(), issues, findings }, null, 2));

console.log(`Audit complete. Report written to ${reportPath}`);
console.log(`Total configs audited: ${findings.length}`);
console.log(`Issues found: ${issues.length}`);
for (const i of issues) console.log('  ISSUE:', i);
if (issues.length > 0) process.exitCode = 1;
