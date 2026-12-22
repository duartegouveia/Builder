/**
 * Responsive width and containment verification for popup dialogs (Task #926).
 *
 * Verifies across narrow phone (320px, 375px), intermediate/tablet/split-screen
 * (480px, 600px, 768px), and desktop (1280px, 1440px) viewports that:
 *  1. Base CSS rules for primary and auxiliary popup dialogs never impose a
 *     fixed `min-width` > 0, always use `box-sizing: border-box`, and clamp
 *     their effective width to the available viewport width (`<= vw - 16px`).
 *  2. Internal popup bodies, headers (including close button), footers, and
 *     horizontal row fields contain wide content without pushing the popup
 *     outside the viewport.
 *  3. Intermediate responsive rules (`@media (max-width: 768px)`) cover the
 *     481px–768px gap that previously only had mobile rules below 480px.
 *  4. JavaScript popup builders (`showContentInPopup`, `showSortPanelDialog`,
 *     `showCounterpartPicker`, `showHelpPopup`, `showSaveSearchDialog`) never
 *     set inline fixed `min-width` values and keep close/action controls inside
 *     the dialog.
 */

import { registerGlobalsTeardown } from './helpers/test-isolation.js';
registerGlobalsTeardown();

import test, { after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const VIEWPORTS = [320, 375, 480, 600, 768, 1280, 1440];

// Set up JSDOM and dynamic imports BEFORE registering any `test()` so
// `registerGlobalsTeardown()`'s root `after()` runs once after all tests.
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost/' });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Node = dom.window.Node;
globalThis.Event = dom.window.Event;
globalThis.CustomEvent = dom.window.CustomEvent;
globalThis.getComputedStyle = dom.window.getComputedStyle;
globalThis.t = (k) => k;
globalThis.tf = (k) => k;
dom.window.t = globalThis.t;
dom.window.tf = globalThis.tf;
dom.window.currentLang = 'pt';

const { showContentInPopup } = await import('../client/src/ui/row-operations.js');
const { showSortPanelDialog, setSortingDeps } = await import('../client/src/core/sorting.js');
const { showCounterpartPicker } = await import('../client/src/ui/cell-renderers.js');
const { showHelpPopup, showSaveSearchDialog } = await import('../client/src/ui/advanced-search.js');

setSortingDeps({
  closeAllMenus: () => {},
  renderTable: () => {},
  renderPagination: () => {},
  updateSelectAllCheckbox: () => {},
  logOperation: () => {},
  getColumnDisplayName: (_st, name) => name,
});

beforeEach(() => {
  document.body.innerHTML = '';
});

after(async () => {
  await new Promise((r) => setTimeout(r, 60));
  dom.window.close();
});

// --- Minimal CSS rule parser & length evaluator ------------------------------

function readCss(relPath) {
  return readFileSync(new URL(`../client/src/css/${relPath}`, import.meta.url), 'utf8');
}

/**
 * Strip CSS comments and return top-level rule blocks `{ selector, decls }`
 * outside `@media` blocks.
 */
function parseTopLevelRules(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  let i = 0;
  while (i < clean.length) {
    while (i < clean.length && /\s/.test(clean[i])) i++;
    if (i >= clean.length) break;

    if (clean[i] === '@') {
      // Skip @media / @keyframes blocks completely
      const braceStart = clean.indexOf('{', i);
      const semi = clean.indexOf(';', i);
      if (semi !== -1 && (braceStart === -1 || semi < braceStart)) {
        i = semi + 1;
        continue;
      }
      if (braceStart === -1) break;
      let depth = 1;
      let j = braceStart + 1;
      while (j < clean.length && depth > 0) {
        if (clean[j] === '{') depth++;
        else if (clean[j] === '}') depth--;
        j++;
      }
      i = j;
      continue;
    }

    const braceStart = clean.indexOf('{', i);
    if (braceStart === -1) break;
    const selector = clean.slice(i, braceStart).trim();
    const braceEnd = clean.indexOf('}', braceStart + 1);
    if (braceEnd === -1) break;
    const body = clean.slice(braceStart + 1, braceEnd);
    rules.push({ selector, decls: parseDeclarations(body) });
    i = braceEnd + 1;
  }
  return rules;
}

/**
 * Extract the inner CSS of a `@media (...)` block matching `querySubstring`.
 */
function extractMediaBlock(css, querySubstring) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const idx = clean.indexOf(querySubstring);
  if (idx === -1) return null;
  const braceStart = clean.indexOf('{', idx);
  if (braceStart === -1) return null;
  let depth = 1;
  let j = braceStart + 1;
  while (j < clean.length && depth > 0) {
    if (clean[j] === '{') depth++;
    else if (clean[j] === '}') depth--;
    j++;
  }
  return clean.slice(braceStart + 1, j - 1);
}

function parseDeclarations(body) {
  const decls = {};
  for (const part of body.split(';')) {
    const colon = part.indexOf(':');
    if (colon === -1) continue;
    const prop = part.slice(0, colon).trim().toLowerCase();
    const val = part.slice(colon + 1).trim();
    if (prop) decls[prop] = val;
  }
  return decls;
}

function getMergedDecls(rules, exactSelector) {
  const merged = {};
  for (const r of rules) {
    const selectors = r.selector.split(',').map((s) => s.trim());
    if (selectors.includes(exactSelector)) {
      Object.assign(merged, r.decls);
    }
  }
  return merged;
}

/**
 * Evaluates a CSS horizontal length expression (`px`, `vw`, `%`, `0`,
 * `calc(a - b)`, `min(a, b)`) for a given viewport width in pixels.
 */
function evalCssWidth(expr, vw) {
  if (!expr) return null;
  const s = expr.trim();
  if (s === '0' || s === '0px' || s === 'none' || s === 'auto' || s === 'unset') {
    return s === '0' || s === '0px' ? 0 : null;
  }

  // min(arg1, arg2, ...)
  if (s.startsWith('min(') && s.endsWith(')')) {
    const inner = s.slice(4, -1);
    const args = splitTopLevelCommas(inner);
    const vals = args.map((a) => evalCssWidth(a, vw));
    assert.ok(vals.every((v) => typeof v === 'number' && !Number.isNaN(v)), `Could not evaluate min() args in "${expr}"`);
    return Math.min(...vals);
  }

  // calc(a - b) or calc(a + b)
  if (s.startsWith('calc(') && s.endsWith(')')) {
    const inner = s.slice(5, -1).trim();
    const subMatch = inner.match(/^(.+?)\s+-\s+(.+)$/);
    if (subMatch) {
      return evalCssWidth(subMatch[1], vw) - evalCssWidth(subMatch[2], vw);
    }
    const addMatch = inner.match(/^(.+?)\s+\+\s+(.+)$/);
    if (addMatch) {
      return evalCssWidth(addMatch[1], vw) + evalCssWidth(addMatch[2], vw);
    }
    return evalCssWidth(inner, vw);
  }

  const px = s.match(/^(-?\d+(?:\.\d+)?)px$/);
  if (px) return parseFloat(px[1]);

  const vwMatch = s.match(/^(-?\d+(?:\.\d+)?)vw$/);
  if (vwMatch) return (parseFloat(vwMatch[1]) / 100) * vw;

  const pct = s.match(/^(-?\d+(?:\.\d+)?)%$/);
  if (pct) return (parseFloat(pct[1]) / 100) * vw;

  throw new Error(`Unsupported CSS width expression: "${expr}"`);
}

function splitTopLevelCommas(str) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < str.length; i++) {
    if (str[i] === '(') depth++;
    else if (str[i] === ')') depth--;
    else if (str[i] === ',' && depth === 0) {
      parts.push(str.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(str.slice(start).trim());
  return parts;
}

/**
 * Computes effective rendered width given CSS `width`, `min-width`, `max-width`
 * following CSS box-sizing clamping: `max(minWidth, min(width, maxWidth))`.
 */
function computeEffectiveWidth(decls, vw) {
  const minW = evalCssWidth(decls['min-width'], vw) ?? 0;
  const maxW = evalCssWidth(decls['max-width'], vw) ?? vw;
  const baseW = evalCssWidth(decls['width'], vw) ?? maxW;
  return Math.max(minW, Math.min(baseW, maxW));
}

// --- 1. CSS Rule Width & Containment Tests -----------------------------------

test('primary and auxiliary popup CSS rules fit every viewport width without fixed min-width overflow', () => {
  const files = {
    rowOps: parseTopLevelRules(readCss('relation-row-ops.css')),
    help: parseTopLevelRules(readCss('relation-help.css')),
    colMenu: parseTopLevelRules(readCss('relation-column-menu.css')),
    views: parseTopLevelRules(readCss('relation-views.css')),
  };

  const dialogs = [
    { name: '.nested-relation-dialog', rules: files.rowOps },
    { name: '.group-cols-dialog', rules: files.rowOps },
    { name: '.selection-dialog', rules: files.help },
    { name: '.choose-many-dialog', rules: files.help },
    { name: '.confirm-dialog', rules: files.help },
    { name: '.export-dialog', rules: files.help },
    { name: '.import-dialog', rules: files.help },
    { name: '.assoc-select-dialog', rules: files.help },
    { name: '.integrity-check-dialog', rules: files.help },
    { name: '.hierarchy-help-dialog', rules: files.help },
    { name: '.icon-set-dialog', rules: files.help },
    { name: '.pivot-chart-options-dialog', rules: files.help },
    { name: '.filter-dialog', rules: files.colMenu },
    { name: '.bin-intervals-popup', rules: files.colMenu },
    { name: '.binning-help-dialog', rules: files.colMenu },
    { name: '.diagram-popup', rules: files.views },
    { name: '.color-palette-dialog', rules: files.views },
  ];

  for (const { name, rules } of dialogs) {
    const decls = getMergedDecls(rules, name);
    assert.ok(Object.keys(decls).length > 0, `${name} rule must exist`);
    assert.equal(decls['box-sizing'], 'border-box', `${name} must use box-sizing: border-box`);
    assert.ok(decls['max-width'], `${name} must define max-width`);

    for (const vw of VIEWPORTS) {
      const minW = evalCssWidth(decls['min-width'], vw) ?? 0;
      const maxW = evalCssWidth(decls['max-width'], vw);
      const effectiveW = computeEffectiveWidth(decls, vw);

      assert.equal(minW, 0, `${name} must not have a fixed positive min-width (got ${decls['min-width']})`);
      assert.ok(maxW <= vw - 16, `${name} max-width at ${vw}px must be <= ${vw - 16}px (got ${maxW}px)`);
      assert.ok(effectiveW <= vw - 16, `${name} effective width at ${vw}px must be <= ${vw - 16}px (got ${effectiveW}px)`);
      assert.ok(effectiveW > 0, `${name} effective width at ${vw}px must be positive`);
    }
  }
});

test('popup body, header, close button, footer, and internal fields contain wide content', () => {
  const tableRules = parseTopLevelRules(readCss('relation-table.css'));
  const rowOpsRules = parseTopLevelRules(readCss('relation-row-ops.css'));
  const colMenuRules = parseTopLevelRules(readCss('relation-column-menu.css'));
  const helpRules = parseTopLevelRules(readCss('relation-help.css'));
  const rbacRules = parseTopLevelRules(readCss('relation-rbac.css'));

  const popupBody = getMergedDecls(tableRules, '.popup-content-body');
  assert.equal(popupBody['overflow-x'], 'auto');
  assert.equal(popupBody['min-width'], '0');
  assert.equal(popupBody['max-width'], '100%');
  assert.equal(popupBody['box-sizing'], 'border-box');

  const nestedContent = getMergedDecls(rowOpsRules, '.nested-relation-content');
  assert.equal(nestedContent['overflow'], 'auto');
  assert.equal(nestedContent['min-width'], '0');
  assert.equal(nestedContent['box-sizing'], 'border-box');

  const rowOpContent = getMergedDecls(rowOpsRules, '.row-operation-content');
  assert.equal(rowOpContent['max-width'], '100%');
  assert.equal(rowOpContent['min-width'], '0');
  assert.equal(rowOpContent['box-sizing'], 'border-box');

  const paperPlaceholder = getMergedDecls(rowOpsRules, '.paper-form-input-placeholder');
  assert.equal(paperPlaceholder['min-width'], '0');

  const header = getMergedDecls(colMenuRules, '.filter-dialog-header');
  assert.equal(header['min-width'], '0');
  const headerTitle = getMergedDecls(colMenuRules, '.filter-dialog-header > span');
  assert.equal(headerTitle['min-width'], '0');
  assert.equal(headerTitle['overflow-wrap'], 'anywhere');

  const closeBtn = getMergedDecls(colMenuRules, '.btn-close-dialog');
  assert.equal(closeBtn['flex-shrink'], '0');

  const footer = getMergedDecls(colMenuRules, '.filter-dialog-footer');
  assert.equal(footer['flex-wrap'], 'wrap');
  assert.equal(footer['box-sizing'], 'border-box');

  const confirmButtons = getMergedDecls(helpRules, '.confirm-dialog-buttons');
  assert.equal(confirmButtons['flex-wrap'], 'wrap');

  const rbacPanel = getMergedDecls(rbacRules, '.rbac-admin-panel');
  assert.equal(rbacPanel['min-width'], '0');
});

test('intermediate breakpoint (@media max-width: 768px) covers popups and stacks horizontal row fields', () => {
  const mobileCss = readCss('relation-mobile.css');
  const tabletBlock = extractMediaBlock(mobileCss, '@media (max-width: 768px)');
  assert.ok(tabletBlock, 'relation-mobile.css must define @media (max-width: 768px)');

  const tabletRules = parseTopLevelRules(tabletBlock);

  for (const sel of [
    '.nested-relation-dialog',
    '.selection-dialog',
    '.choose-many-dialog',
    '.group-cols-dialog',
    '.filter-dialog',
    '.confirm-dialog',
    '.export-dialog',
    '.import-dialog',
    '.assoc-select-dialog',
    '.integrity-check-dialog',
  ]) {
    const decls = getMergedDecls(tabletRules, sel);
    assert.equal(decls['min-width'], '0', `${sel} at <=768px must have min-width: 0`);
    assert.equal(decls['box-sizing'], 'border-box', `${sel} at <=768px must have box-sizing: border-box`);
    for (const vw of [481, 600, 768]) {
      const maxW = evalCssWidth(decls['max-width'], vw);
      assert.ok(maxW !== null && maxW <= vw - 16, `${sel} at ${vw}px must clamp max-width <= ${vw - 16}px (got ${decls['max-width']})`);
    }
  }

  const horizontalField = getMergedDecls(tabletRules, '.row-field-horizontal');
  assert.equal(horizontalField['flex-direction'], 'column');
  const horizontalLabel = getMergedDecls(tabletRules, '.row-field-horizontal .row-field-label-wrapper');
  assert.equal(horizontalLabel['min-width'], '0');
});

// --- 2. JavaScript Popup Builder DOM Verification ----------------------------

function assertInlineResponsive(el, label) {
  const minW = el.style.minWidth;
  assert.ok(
    !minW || minW === '0' || minW === '0px',
    `${label} must not set a positive inline minWidth (got "${minW}")`,
  );
  for (const vw of VIEWPORTS) {
    if (el.style.maxWidth) {
      const maxPx = evalCssWidth(el.style.maxWidth, vw);
      assert.ok(maxPx <= vw - 16, `${label} inline maxWidth at ${vw}px must be <= ${vw - 16}px (got ${maxPx}px)`);
    }
    if (el.style.width) {
      const wPx = evalCssWidth(el.style.width, vw);
      assert.ok(wPx <= vw - 16, `${label} inline width at ${vw}px must be <= ${vw - 16}px (got ${wPx}px)`);
    }
  }
}

test('showContentInPopup creates a responsive dialog with header close button and footer actions', () => {
  const close = showContentInPopup(
    (body) => {
      const wideTable = document.createElement('table');
      wideTable.style.width = '1200px';
      body.appendChild(wideTable);
    },
    'Editar Registo com Título Muito Longo',
    '<button class="btn btn-primary">Guardar</button>',
    { skipFocus: true },
  );

  const dialog = document.querySelector('.nested-relation-dialog');
  assert.ok(dialog, 'dialog should be mounted');
  assertInlineResponsive(dialog, 'showContentInPopup dialog');

  const closeHeaderBtn = dialog.querySelector('.filter-dialog-header .btn-close-dialog');
  const footer = dialog.querySelector('.filter-dialog-footer');
  const closeFooterBtn = footer?.querySelector('.close-popup');
  const saveBtn = footer?.querySelector('.btn-primary');

  assert.ok(closeHeaderBtn, 'header close button must be inside dialog');
  assert.ok(closeFooterBtn, 'footer close button must be inside dialog');
  assert.ok(saveBtn, 'footer action button must be inside dialog');

  close();
  assert.equal(document.querySelector('.nested-relation-dialog'), null);
});

test('showSortPanelDialog removes fixed 500px min-width and stays within viewport bounds', () => {
  const st = {
    columnNames: ['id', 'nome'],
    columnTypes: ['id', 'string'],
    rel_options: { show_id: true, show_column_kind: false },
    relation: { items: [[1, 'Ana']] },
    sortCriteria: [],
  };

  showSortPanelDialog(st);

  const dialog = document.querySelector('.export-dialog');
  assert.ok(dialog, 'sort panel dialog should be mounted');
  assertInlineResponsive(dialog, 'showSortPanelDialog');
  assert.ok(dialog.querySelector('.export-close'), 'sort panel close button must be present');
  assert.ok(dialog.querySelector('.sort-panel-apply'), 'sort panel apply button must be present');
});

test('showCounterpartPicker removes fixed 260px min-width and stays within viewport bounds', () => {
  showCounterpartPicker(['Clientes', 'Fornecedores'], () => {});

  const dialog = document.querySelector('.counterpart-picker-dialog');
  assert.ok(dialog, 'counterpart picker dialog should be mounted');
  assertInlineResponsive(dialog, 'showCounterpartPicker');
  assert.ok(dialog.querySelector('.btn-close-dialog'), 'counterpart picker close button must be present');
});

test('advanced-search showHelpPopup and showSaveSearchDialog stay within viewport bounds', () => {
  showHelpPopup('Ajuda', 'Descrição de teste');
  const helpOverlay = document.querySelector('.adv-help-overlay');
  assert.ok(helpOverlay?.firstElementChild, 'help dialog should be mounted');
  assertInlineResponsive(helpOverlay.firstElementChild, 'showHelpPopup');

  document.body.innerHTML = '';

  showSaveSearchDialog([], () => {});
  const saveOverlay = document.querySelector('.nested-relation-overlay');
  assert.ok(saveOverlay?.firstElementChild, 'save search dialog should be mounted');
  assertInlineResponsive(saveOverlay.firstElementChild, 'showSaveSearchDialog');
});
