/**
 * jsdom DOM test for the "remember a column's distribution mix" behavior in the
 * demo-data configuration dialog (`showDemoDataDialog` in
 * client/src/ui/advanced-search.js).
 *
 * Task #331 added two pieces of UI wiring on top of the read side already
 * covered by demo-distribution-default-recall.test.js:
 *   1. PRE-FILL — when a numeric column already has a saved mix
 *      (att.demo_data_distributions), reopening the dialog seeds one distribution
 *      row per saved entry, with its type, weight, and params restored.
 *   2. WRITE-BACK — ticking "remember as column default" and confirming local insertion
 *      persists the current rows back onto att.demo_data_distributions; an empty
 *      mix clears the saved default (stores null).
 *   3. RBAC GATE — the write-back only happens when
 *      checkPermission('relation', name, 'update', user) allows a structure edit.
 *
 * These tests drive the REAL dialog code (not a copy): they open the dialog, read
 * the rendered rows, toggle the remember checkbox, click Generate, and inspect
 * the attribute object the dialog mutates. The introspection + translation layers
 * are loaded for real; only the side-effecting generate/render/toast helpers are
 * stubbed, and checkPermission is made controllable per-test.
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
// column, read its min/max bounds, and surface its saved mix as it does at runtime.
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

// Controllable RBAC gate: tests flip this to assert the write-back is skipped
// when a structure edit is denied.
let permissionGranted = true;

// Real demo helpers wired into the advanced-search dialog. The side-effecting
// generate/render/toast helpers are stubbed so confirming local insertion is harmless.
adv.setAdvancedSearchDeps({
  t: window.t,
  tf: window.tf,
  getColumnGenerationInfo: demo.getColumnGenerationInfo,
  getDistributionNames: demo.getDistributionNames,
  getDistributionParams: demo.getDistributionParams,
  getDistributionRangeWarning: demo.getDistributionRangeWarning,
  getAtt: intro.getAtt,
  generateDemoDataForEntity: demo.generateDemoDataForEntity,
  getActiveItems: (st) => (st.relation ? st.relation.items : []),
  renderTable: () => {},
  showToast: () => {},
  checkPermission: (resourceType, resourceId, action, username) => permissionGranted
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
    suggestWidenedBounds: demo.suggestWidenedBounds,
    getAtt: intro.getAtt,
    generateDemoDataForEntity: demo.generateDemoDataForEntity,
    getActiveItems: (st) => (st.relation ? st.relation.items : []),
    renderTable: () => {},
    showToast: () => {},
    checkPermission: (resourceType, resourceId, action, username) => permissionGranted
  });
});

/* ------------------------------------------------------------------ *
 * Helpers
 * ------------------------------------------------------------------ */

/**
 * A relation with a single numeric column `score`, optionally carrying a saved
 * distribution mix on att.demo_data_distributions. The att is also the entry in
 * columnAtts[0], so the dialog's getAtt(st, colIndex=0) write-back lands on it.
 */
function makeState(distributions) {
  const att = { attribute_kind: ['number'], number: { min: 0, max: 100 } };
  if (distributions !== undefined) att.demo_data_distributions = distributions;
  return {
    relation: { name: 'R', columns: { score: att }, items: [] },
    columnAtts: [att],
    _att: att
  };
}

/** Fires a jsdom event of `type` directly at `node`. */
function fire(node, type) {
  node.dispatchEvent(new dom.window.Event(type, { bubbles: true }));
}

/**
 * Reads the rendered distribution rows for the (single) numeric column. Each row
 * is described by { select, weightInput, paramInputs } where paramInputs maps a
 * spec key to its input element (in rendered order for the selected type).
 */
function readRows() {
  const selects = Array.from(document.querySelectorAll('select'));
  return selects.map((select) => {
    const topLine = select.parentElement;
    const weightInput = topLine.querySelector('input[type="number"]');
    const rowDiv = topLine.parentElement;
    const paramsBox = rowDiv.children[1];
    const inputEls = Array.from(paramsBox.querySelectorAll('input'));
    const specs = demo.getDistributionParams(select.value);
    const paramInputs = {};
    specs.forEach((spec, i) => { if (inputEls[i]) paramInputs[spec.key] = inputEls[i]; });
    return { select, weightInput, paramInputs, rowDiv };
  });
}

/** Locates the "remember as column default" checkbox by its label text. */
function rememberBox() {
  const wanted = window.t('relation.demo.remember_default');
  for (const lbl of document.querySelectorAll('label')) {
    if (lbl.textContent.includes(wanted)) return lbl.querySelector('input[type="checkbox"]');
  }
  return null;
}

/** Locates the Generate button by its label text. */
function generateButton() {
  const wanted = window.t('relation.demo.generate');
  for (const btn of document.querySelectorAll('button')) {
    if (btn.textContent === wanted) return btn;
  }
  return null;
}

/* ------------------------------------------------------------------ *
 * Tests
 * ------------------------------------------------------------------ */

test('reopening pre-fills one row per saved distribution with type, weight and params', () => {
  document.body.innerHTML = '';
  const mix = [
    { type: 'normal', params: { mean: 50, stddev: 10 }, weight: 2 },
    { type: 'uniform', params: { min: 5, max: 95 }, weight: 3 }
  ];
  adv.showDemoDataDialog(makeState(mix));

  const rows = readRows();
  assert.equal(rows.length, 2, 'one distribution row per saved entry');

  // Row 1 — normal(mean=50, stddev=10), weight 2.
  assert.equal(rows[0].select.value, 'normal', 'first row restores the saved type');
  assert.equal(rows[0].weightInput.value, '2', 'first row restores the saved weight');
  assert.equal(rows[0].paramInputs.mean.value, '50', 'mean param is seeded from the saved mix');
  assert.equal(rows[0].paramInputs.stddev.value, '10', 'stddev param is seeded from the saved mix');

  // Row 2 — uniform(min=5, max=95), weight 3.
  assert.equal(rows[1].select.value, 'uniform', 'second row restores the saved type');
  assert.equal(rows[1].weightInput.value, '3', 'second row restores the saved weight');
  assert.equal(rows[1].paramInputs.min.value, '5', 'min param is seeded from the saved mix');
  assert.equal(rows[1].paramInputs.max.value, '95', 'max param is seeded from the saved mix');
});

test('a column with no saved mix opens a single empty distribution row', () => {
  document.body.innerHTML = '';
  adv.showDemoDataDialog(makeState());

  const rows = readRows();
  assert.equal(rows.length, 1, 'falls back to a single row');
  assert.equal(rows[0].select.value, '', 'the lone row starts on the empty/default option');
});

test('ticking "remember" and confirming local insertion writes the current mix back onto the attribute', () => {
  document.body.innerHTML = '';
  permissionGranted = true;
  const st = makeState();
  adv.showDemoDataDialog(st);

  // Configure the lone row as a normal(mean=42, stddev=7), weight 4.
  const [row] = readRows();
  row.select.value = 'normal';
  fire(row.select, 'change');
  row.weightInput.value = '4';
  const after = readRows()[0];
  after.paramInputs.mean.value = '42';
  fire(after.paramInputs.mean, 'input');
  after.paramInputs.stddev.value = '7';
  fire(after.paramInputs.stddev, 'input');

  rememberBox().checked = true;
  const before = structuredClone(st.relation);
  generateButton().click();
  assert.deepEqual(st.relation, before);
  assert.ok(document.querySelector('.demo-confirm').disabled);
  document.querySelector('.demo-local').click();
  document.querySelector('.demo-confirm').click();

  const saved = st._att.demo_data_distributions;
  assert.ok(Array.isArray(saved), 'mix persisted as an array');
  assert.equal(saved.length, 1, 'one distribution remembered');
  assert.equal(saved[0].type, 'normal', 'type written back');
  assert.equal(saved[0].weight, 4, 'weight written back');
  assert.equal(saved[0].params.mean, 42, 'mean param written back');
  assert.equal(saved[0].params.stddev, 7, 'stddev param written back');
});

test('remembering an empty mix clears the saved default (stores null)', () => {
  document.body.innerHTML = '';
  permissionGranted = true;
  // Start with a saved mix so we can prove it gets cleared.
  const st = makeState([{ type: 'uniform', params: { min: 0, max: 100 }, weight: 1 }]);
  adv.showDemoDataDialog(st);

  // Blank out the (single) pre-filled row so its getConfig() yields nothing.
  const [row] = readRows();
  row.select.value = '';
  fire(row.select, 'change');

  rememberBox().checked = true;
  const before = structuredClone(st.relation);
  generateButton().click();
  assert.deepEqual(st.relation, before);
  assert.ok(document.querySelector('.demo-confirm').disabled);
  document.querySelector('.demo-local').click();
  document.querySelector('.demo-confirm').click();

  assert.equal(st._att.demo_data_distributions, null,
    'an empty remembered mix clears the attribute default to null');
});

test('leaving "remember" unchecked does not touch the saved default', () => {
  document.body.innerHTML = '';
  permissionGranted = true;
  const original = [{ type: 'uniform', params: { min: 0, max: 100 }, weight: 1 }];
  const st = makeState(original);
  adv.showDemoDataDialog(st);

  // Change the row but DON'T tick remember.
  const [row] = readRows();
  row.weightInput.value = '9';

  const before = structuredClone(st.relation);
  generateButton().click();
  assert.deepEqual(st.relation, before);
  assert.ok(document.querySelector('.demo-confirm').disabled);
  document.querySelector('.demo-local').click();
  document.querySelector('.demo-confirm').click();

  assert.equal(st._att.demo_data_distributions, original,
    'the saved mix is left untouched when remember is unchecked');
});

test('write-back is skipped when structure-edit permission is denied', () => {
  document.body.innerHTML = '';
  permissionGranted = false;
  const original = [{ type: 'uniform', params: { min: 0, max: 100 }, weight: 1 }];
  const st = makeState(original);
  adv.showDemoDataDialog(st);

  // Reconfigure and ask to remember — but permission says no.
  const [row] = readRows();
  row.select.value = 'normal';
  fire(row.select, 'change');
  rememberBox().checked = true;
  const before = structuredClone(st.relation);
  generateButton().click();
  assert.deepEqual(st.relation, before);
  assert.ok(document.querySelector('.demo-confirm').disabled);
  document.querySelector('.demo-local').click();
  document.querySelector('.demo-confirm').click();

  assert.equal(st._att.demo_data_distributions, original,
    'denied structure edit leaves the saved default unchanged');

  permissionGranted = true; // restore for any later tests
});

test('widen and remember are temporary until insertion, including when the preview is discarded', () => {
  document.body.innerHTML = '';
  const st = makeState([{type:'uniform',params:{min:-10,max:140},weight:1}]);
  st.columnAtts = structuredClone(st.columnAtts);
  const before = structuredClone(st);
  for (const insert of [false,true]) {
    adv.showDemoDataDialog(st);
    document.querySelector('.distribution-widen-range').click();
    rememberBox().checked = true;
    generateButton().click();
    assert.deepEqual(st,before);
    assert.equal(document.querySelectorAll('table tr').length,11);
    if (!insert) {
      document.querySelector('.demo-local').dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
      assert.equal(document.querySelector('.demo-confirm'),null);
      assert.deepEqual(st,before);
    } else {
      document.querySelector('.demo-local').click();
      document.querySelector('.demo-confirm').click();
      assert.equal(st.relation.items.length,10);
      const suggested = demo.suggestWidenedBounds('uniform',{min:-10,max:140},0,100);
      assert.equal(st.relation.columns.score.number.max,suggested.max);
      assert.equal(st.columnAtts[0].number.min,suggested.min);
    }
  }
});

test('shorthand numeric columns still preview and insert if remember is checked', () => {
  for (const kind of ['int','float']) {
    document.body.innerHTML = '';
    const st = {relation:{name:'R',columns:{score:kind},items:[]},columnAtts:[kind]};
    adv.showDemoDataDialog(st);
    assert.ok(rememberBox().disabled);
    rememberBox().checked = true; // Simulate a stale UI selection.
    generateButton().click();
    assert.equal(st.relation.items.length,0);
    assert.equal(document.querySelectorAll('table tr').length,11);
    document.querySelector('.demo-local').click();
    document.querySelector('.demo-confirm').click();
    assert.equal(st.relation.items.length,10);
    assert.equal(st.relation.columns.score,kind);
  }
});
