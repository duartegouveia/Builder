/**
 * jsdom unit test for the shared distribution-rows editor
 * (client/src/ui/distribution-rows.js).
 *
 * This is the UI factored out of the demo-data "Generate data" dialog so the
 * column structure editor can reuse it to add/remove distribution rows and edit
 * each row's type, weight, and params inline. The test drives the REAL module:
 *   - PRE-FILL: presets seed one row per saved entry (type, weight, params).
 *   - EMPTY: with no presets a single blank row is shown and getDistributions()
 *     returns [] until a type is chosen.
 *   - ADD/REMOVE: the add button appends a row; remove drops it (but the last
 *     row can't be removed).
 *   - EDIT + onChange: changing a type/weight/param fires onChange and is
 *     reflected in getDistributions().
 *   - DISABLE: setDisabled(true) locks the selects and the add button.
 *
 * Real demo metadata (getDistributionParams / range warning) and real
 * translations are wired in; nothing about the editor itself is stubbed.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><body></body>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;

await import('../client/src/relation-translations.js');
window.currentLang = 'en';

const demo = await import('../client/src/core/demo.js');
const { createDistributionRowsEditor } = await import('../client/src/ui/distribution-rows.js');

const distNames = demo.getDistributionNames();

function makeEditor(overrides = {}) {
  return createDistributionRowsEditor(Object.assign({
    distNames,
    getDistributionParams: demo.getDistributionParams,
    getDistributionRangeWarning: demo.getDistributionRangeWarning,
    t: window.t,
    tf: window.tf,
  }, overrides));
}

function selects(editor) {
  return editor.element.querySelectorAll('select');
}

// The add button is the only direct <button> child of the container; row remove
// buttons live nested inside each row's top line.
function addButton(editor) {
  return [...editor.element.children].find((el) => el.tagName === 'BUTTON');
}

test('no presets renders a single blank row with an empty mix', () => {
  const editor = makeEditor();
  assert.equal(selects(editor).length, 1, 'one distribution row');
  assert.deepEqual(editor.getDistributions(), [], 'no type chosen yet → empty mix');
});

test('presets seed one row per saved entry with type/weight/params', () => {
  const editor = makeEditor({
    presets: [
      { type: 'normal', weight: 2, params: { mean: 50, stddev: 10 } },
      { type: 'uniform', weight: 1 },
    ],
  });
  const sels = selects(editor);
  assert.equal(sels.length, 2, 'two rows for two presets');
  assert.equal(sels[0].value, 'normal');
  assert.equal(sels[1].value, 'uniform');

  const out = editor.getDistributions();
  assert.equal(out.length, 2);
  assert.equal(out[0].type, 'normal');
  assert.equal(out[0].weight, 2);
  assert.equal(out[0].params.mean, 50);
  assert.equal(out[0].params.stddev, 10);
  assert.equal(out[1].type, 'uniform');
});

test('the add button appends a new blank row', () => {
  const editor = makeEditor({ presets: [{ type: 'normal' }] });
  assert.equal(selects(editor).length, 1);
  addButton(editor).click();
  assert.equal(selects(editor).length, 2, 'a row was added');
});

test('remove drops a row but the last remaining row is protected', () => {
  const editor = makeEditor({ presets: [{ type: 'normal' }, { type: 'uniform' }] });
  // Each row's remove button is the third button in its top line.
  const removeButtons = editor.element.querySelectorAll('div > div > button');
  assert.ok(removeButtons.length >= 2);
  removeButtons[0].click();
  assert.equal(selects(editor).length, 1, 'one row removed');

  // The sole remaining row's remove button is hidden / refuses to remove.
  const lastRemove = editor.element.querySelector('div > div > button');
  lastRemove.click();
  assert.equal(selects(editor).length, 1, 'last row cannot be removed');
});

test('editing a type fires onChange and is reflected in getDistributions', () => {
  let changes = 0;
  const editor = makeEditor({ onChange: () => { changes++; } });
  const sel = selects(editor)[0];
  sel.value = 'uniform';
  sel.dispatchEvent(new window.Event('change'));
  assert.ok(changes >= 1, 'onChange fired on type change');
  const out = editor.getDistributions();
  assert.equal(out.length, 1);
  assert.equal(out[0].type, 'uniform');
});

test('editing a weight fires onChange and updates the mix', () => {
  let changes = 0;
  const editor = makeEditor({
    presets: [{ type: 'normal' }],
    onChange: () => { changes++; },
  });
  const weightInp = editor.element.querySelector('input[type="number"]');
  weightInp.value = '3';
  weightInp.dispatchEvent(new window.Event('input'));
  assert.ok(changes >= 1, 'onChange fired on weight change');
  assert.equal(editor.getDistributions()[0].weight, 3);
});

test('setDisabled(true) locks selects and the add button', () => {
  const editor = makeEditor({ presets: [{ type: 'normal' }] });
  editor.setDisabled(true);
  assert.equal(selects(editor)[0].disabled, true, 'type selector disabled');
  assert.equal(addButton(editor).disabled, true, 'add button disabled');
  editor.setDisabled(false);
  assert.equal(selects(editor)[0].disabled, false, 're-enabled');
});

// Inline hints for a row with no distribution type chosen. They only appear
// once there is more than one row, so the sole "default" blank row stays quiet.
function rowHints(editor) {
  return [...editor.element.querySelectorAll('div')].filter(
    (el) => el.textContent.startsWith('ⓘ') && el.style.display !== 'none'
  );
}

function mixWarning(editor) {
  return [...editor.element.querySelectorAll('div')].find(
    (el) => el.textContent.startsWith('⚠') &&
      el.textContent.includes('weight') && el.style.display !== 'none'
  );
}

test('a lone blank row shows no "no type" hint', () => {
  const editor = makeEditor();
  assert.equal(rowHints(editor).length, 0, 'default row stays quiet');
});

test('an empty row alongside a typed row shows an inline hint', () => {
  const editor = makeEditor({ presets: [{ type: 'normal' }] });
  addButton(editor).click();
  // Two rows now; the second has no type chosen.
  assert.equal(rowHints(editor).length, 1, 'one empty row flagged');
  assert.deepEqual(editor.getDistributions().map((d) => d.type), ['normal']);

  // Choosing a type clears the hint.
  const sel = selects(editor)[1];
  sel.value = 'uniform';
  sel.dispatchEvent(new window.Event('change'));
  assert.equal(rowHints(editor).length, 0, 'hint cleared once a type is chosen');
});

test('a mix whose weights all resolve to zero is flagged', () => {
  const editor = makeEditor({
    presets: [
      { type: 'normal', weight: 0 },
      { type: 'uniform', weight: 0 },
    ],
  });
  assert.ok(mixWarning(editor), 'all-zero mix is flagged on open');
  assert.equal(editor.getValidation().valid, false);
  assert.equal(editor.getValidation().allWeightsZero, true);

  // Raising any weight above zero clears the warning.
  const weightInp = editor.element.querySelector('input[type="number"]');
  weightInp.value = '2';
  weightInp.dispatchEvent(new window.Event('input'));
  assert.equal(mixWarning(editor), undefined, 'warning cleared');
  assert.equal(editor.getValidation().valid, true);
});

test('a blank weight is treated as 1, not zero', () => {
  const editor = makeEditor({ presets: [{ type: 'normal' }] });
  const weightInp = editor.element.querySelector('input[type="number"]');
  weightInp.value = '';
  weightInp.dispatchEvent(new window.Event('input'));
  assert.equal(editor.getValidation().allWeightsZero, false, 'blank weight is not zero');
  assert.equal(mixWarning(editor), undefined, 'no all-zero warning for a blank weight');
});

function widenButton(editor) {
  return editor.element.querySelector('button.distribution-widen-range');
}

test('range advisory grows a widen button only when onWidenRange is wired', () => {
  // No onWidenRange → advisory text but no quick-fix button.
  const plain = makeEditor({
    numberMin: 0,
    numberMax: 100,
    presets: [{ type: 'uniform', params: { min: 10, max: 200 } }],
  });
  assert.equal(widenButton(plain), null, 'no button without onWidenRange');

  // With onWidenRange → the clamping row exposes the quick-fix button.
  const editor = makeEditor({
    numberMin: 0,
    numberMax: 100,
    presets: [{ type: 'uniform', params: { min: 10, max: 200 } }],
    onWidenRange: () => {},
  });
  assert.ok(widenButton(editor), 'widen button present when range clamps');
});

test('clicking the widen button reports the row context to onWidenRange', () => {
  let ctx = null;
  const editor = makeEditor({
    numberMin: 0,
    numberMax: 100,
    presets: [{ type: 'uniform', params: { min: 10, max: 200 } }],
    onWidenRange: (c) => { ctx = c; },
  });
  widenButton(editor).dispatchEvent(new window.Event('click'));
  assert.ok(ctx, 'onWidenRange called');
  assert.equal(ctx.dist, 'uniform');
  assert.equal(ctx.colMin, 0);
  assert.equal(ctx.colMax, 100);
});

test('setBounds() re-evaluates the advisory: widening hides it, restoring re-shows it', () => {
  const editor = makeEditor({
    numberMin: 0,
    numberMax: 100,
    presets: [{ type: 'uniform', params: { min: 10, max: 200 } }],
    onWidenRange: () => {},
  });
  assert.ok(widenButton(editor), 'advisory visible at the narrow bounds');

  // Simulate the caller applying a widened range; the advisory should clear.
  editor.setBounds(0, 250);
  assert.equal(widenButton(editor), null, 'advisory hidden after widening');

  // Simulate Undo restoring the original bounds; the advisory should return.
  editor.setBounds(0, 100);
  assert.ok(widenButton(editor), 'advisory re-shown after restore');
});
