/**
 * jsdom DOM test for the inline clamping advisory in the demo-data
 * configuration dialog (`showDemoDataDialog` in client/src/ui/advanced-search.js).
 *
 * `getDistributionRangeWarning` (client/src/core/demo.js) computes whether the
 * params a user enters for a numeric column's distribution would produce values
 * that fall outside the column's min/max and therefore get clamped. The dialog
 * is supposed to SURFACE that advisory inline, next to the offending row, with a
 * message that names the bound (min/max) that would be clamped.
 *
 * These tests drive the REAL dialog code (not a copy): they open
 * `showDemoDataDialog` against a relation with a bounded numeric column, pick a
 * distribution, type out-of-range params, and assert the warning box appears
 * with the correct localized message. They guard against a regression that
 * silently stops rendering the advisory or wires it to the wrong bound.
 *
 * The translation layer (window.t/tf + RELATION_TRANSLATIONS) and the demo
 * introspection helpers are loaded for real so the message text and the
 * distribution param specs match what the Relation Builder uses at runtime.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

/* ------------------------------------------------------------------ *
 * jsdom bootstrap. Globals must exist BEFORE the modules that touch
 * `window` at import time, so everything below is dynamically imported.
 * ------------------------------------------------------------------ */
const dom = new JSDOM('<!DOCTYPE html><body></body>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;

// Real translations populate window.t / window.tf / window.RELATION_TRANSLATIONS.
await import('../client/src/relation-translations.js');
window.currentLang = 'en';

const demo = await import('../client/src/core/demo.js');
const intro = await import('../client/src/core/column-introspection.js');
const adv = await import('../client/src/ui/advanced-search.js');

// Real demo introspection: lets getColumnGenerationInfo classify the numeric
// column and read its min/max bounds exactly as the runtime does.
demo.setDemoDeps({
  resolveColumnKind: intro.resolveColumnKind,
  isAttObject: intro.isAttObject,
  getAtt: intro.getAtt,
  isMultiType: intro.isMultiType,
  getMultiBaseType: intro.getMultiBaseType,
  isAuditAtt: () => false,
  getAuditKind: () => null,
  getColumnOptions: () => ({})
});

// Real demo helpers wired into the advanced-search dialog. t/tf use the real
// translation dictionary so we assert the user-visible English message.
adv.setAdvancedSearchDeps({
  t: window.t,
  tf: window.tf,
  getColumnGenerationInfo: demo.getColumnGenerationInfo,
  getDistributionNames: demo.getDistributionNames,
  getDistributionParams: demo.getDistributionParams,
  getDistributionRangeWarning: demo.getDistributionRangeWarning,
  getAtt: intro.getAtt,
  checkPermission: () => true
});
// Re-assert this file's module singletons before every test so another file's
// top-level setDemoDeps / setAdvancedSearchDeps cannot bleed in when isolation
// is off.
beforeEach(() => {
  demo.setDemoDeps({
    resolveColumnKind: intro.resolveColumnKind,
    isAttObject: intro.isAttObject,
    getAtt: intro.getAtt,
    isMultiType: intro.isMultiType,
    getMultiBaseType: intro.getMultiBaseType,
    isAuditAtt: () => false,
    getAuditKind: () => null,
    getColumnOptions: () => ({})
  });
  adv.setAdvancedSearchDeps({
    t: window.t,
    tf: window.tf,
    getColumnGenerationInfo: demo.getColumnGenerationInfo,
    getDistributionNames: demo.getDistributionNames,
    getDistributionParams: demo.getDistributionParams,
    getDistributionRangeWarning: demo.getDistributionRangeWarning,
    getAtt: intro.getAtt,
    checkPermission: () => true
  });
});

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */

/** A relation with a single bounded numeric column named `score`. */
function makeState(number) {
  const att = { attribute_kind: ['number'], number };
  return {
    relation: { name: 'R', columns: { score: att }, items: [] },
    columnAtts: [att]
  };
}

/** Fires a jsdom event of `type` directly at `node`. */
function fire(node, type) {
  node.dispatchEvent(new dom.window.Event(type, { bubbles: true }));
}

/**
 * Opens the demo dialog for a `[min, max]`-bounded column, selects the given
 * range-based distribution, and types `params` into its inputs. Returns the
 * distribution row's `{ select, paramsBox, warnBox }`.
 */
function openAndConfigure(colMin, colMax, distribution, params) {
  document.body.innerHTML = '';
  adv.showDemoDataDialog(makeState({ min: colMin, max: colMax }));

  // Exactly one numeric column ⇒ exactly one distribution row ⇒ one select.
  const select = document.querySelector('select');
  assert.ok(select, 'distribution selector is rendered');

  select.value = distribution;
  fire(select, 'change');

  const rowDiv = select.parentElement.parentElement;
  const paramsBox = rowDiv.children[1];
  const warnBox = rowDiv.children[2];

  // Param inputs are rendered in spec order; for uniform/triangular that's
  // min, max (, mode). Map by the rendered order to the requested keys.
  const inputs = paramsBox.querySelectorAll('input');
  const specs = demo.getDistributionParams(distribution);
  specs.forEach((spec, i) => {
    if (params[spec.key] != null && inputs[i]) {
      inputs[i].value = String(params[spec.key]);
      fire(inputs[i], 'input');
    }
  });

  return { select, paramsBox, warnBox };
}

/* ------------------------------------------------------------------ *
 * Tests
 * ------------------------------------------------------------------ */

test('warning surfaces when uniform params exceed the column maximum', () => {
  const { warnBox } = openAndConfigure(0, 100, 'uniform', { min: 10, max: 250 });
  assert.equal(warnBox.style.display, 'block', 'warning box is visible');
  assert.ok(warnBox.textContent.startsWith('⚠'), 'warning carries the ⚠ marker');
  // Names the MAX bound (100) and the clamp action; must not mention a min bound.
  assert.match(warnBox.textContent, /maximum \(100\)/, 'message names the column max');
  assert.match(warnBox.textContent, /clamped to 100/, 'message states the clamp target');
});

test('warning surfaces when uniform params fall below the column minimum', () => {
  const { warnBox } = openAndConfigure(0, 100, 'uniform', { min: -50, max: 80 });
  assert.equal(warnBox.style.display, 'block', 'warning box is visible');
  assert.match(warnBox.textContent, /minimum \(0\)/, 'message names the column min');
  assert.match(warnBox.textContent, /clamped to 0/, 'message states the clamp target');
});

test('warning names BOTH bounds when uniform params straddle the column range', () => {
  const { warnBox } = openAndConfigure(0, 100, 'uniform', { min: -50, max: 250 });
  assert.equal(warnBox.style.display, 'block', 'warning box is visible');
  // The "both" message names the full range and the clamp action.
  assert.match(warnBox.textContent, /range \(0–100\)/, 'message names the full column range');
  assert.match(warnBox.textContent, /clamped/, 'message states values are clamped');
});

test('no warning when uniform params stay within the column bounds', () => {
  const { warnBox } = openAndConfigure(0, 100, 'uniform', { min: 10, max: 90 });
  assert.equal(warnBox.style.display, 'none', 'warning box stays hidden');
  assert.equal(warnBox.textContent, '', 'no warning text is rendered');
});

test('triangular distribution also surfaces the clamp warning', () => {
  const { warnBox } = openAndConfigure(0, 100, 'triangular', { min: 10, max: 150, mode: 80 });
  assert.equal(warnBox.style.display, 'block', 'warning box is visible');
  assert.match(warnBox.textContent, /maximum \(100\)/, 'message names the column max');
});

test('estimated-spread distribution (normal) surfaces an estimated clamp warning', () => {
  // mean far above the column max ⇒ the estimated spread crosses the bound.
  const { warnBox } = openAndConfigure(0, 100, 'normal', { mean: 500, stddev: 50 });
  assert.equal(warnBox.style.display, 'block', 'warning box is visible');
  assert.match(warnBox.textContent, /maximum \(100\)/, 'message names the column max bound');
  assert.match(warnBox.textContent, /clamped to 100/, 'message states the clamp target');
});

test('warning clears when params are corrected back into range', () => {
  document.body.innerHTML = '';
  adv.showDemoDataDialog(makeState({ min: 0, max: 100 }));
  const select = document.querySelector('select');
  select.value = 'uniform';
  fire(select, 'change');

  const rowDiv = select.parentElement.parentElement;
  const paramsBox = rowDiv.children[1];
  const warnBox = rowDiv.children[2];
  const inputs = paramsBox.querySelectorAll('input');

  // Push max out of range → warning shows.
  inputs[1].value = '250';
  fire(inputs[1], 'input');
  assert.equal(warnBox.style.display, 'block', 'warning shows while out of range');

  // Bring it back within range → warning disappears.
  inputs[1].value = '90';
  fire(inputs[1], 'input');
  assert.equal(warnBox.style.display, 'none', 'warning clears once back in range');
  assert.equal(warnBox.textContent, '', 'warning text is cleared');
});
