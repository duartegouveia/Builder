/**
 * Behavioral tests for the keyboard navigation wiring on the main edit form's
 * single-record (linked-record) picker — client/src/ui/selection-dialogs.js
 * (`setupSelectionKeyboardNav`).
 *
 * The picker is a table-based dialog with a search input. This helper makes the
 * search input drive the table with the keyboard, mirroring the import-retry
 * combobox UX:
 *   - ArrowDown / ArrowUp move (and wrap) a highlight through the visible rows.
 *   - Enter picks the highlighted row.
 *   - With no highlight, Enter resolves an exact (case-insensitive) label typed
 *     into the search box — and, failing that, the sole visible row — so typing
 *     a label resolves a record without an explicit click.
 *   - Escape closes the dialog.
 *
 * These lock down each of those behaviors against the live DOM.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><body></body>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
window.t = (k) => k;
window.tf = (k) => k;

const { setupSelectionKeyboardNav } = await import('../client/src/ui/selection-dialogs.js');
const { getHighlightedRow } = await import('../client/src/core/state.js');

// jsdom has no layout engine; scrollIntoView is undefined on elements.
window.HTMLElement.prototype.scrollIntoView = function () {};

// Builds a dialog + table mirroring openSelectOneDialog's structure: a search
// input plus a tbody of rows carrying data-row-idx and a control (select) cell
// followed by data cells. `rows` is an array of [rowIdx, ...cellLabels].
function buildDom(rows) {
  const dialog = document.createElement('div');
  dialog.innerHTML = `
    <div class="selection-search-bar">
      <input type="text" class="selection-search-input">
    </div>
    <div class="builder"><table><tbody></tbody></table></div>
  `;
  const builderContainer = dialog.querySelector('.builder');
  const tbody = dialog.querySelector('tbody');
  rows.forEach(([rowIdx, ...labels]) => {
    const tr = document.createElement('tr');
    tr.dataset.rowIdx = String(rowIdx);
    const sel = document.createElement('td');
    sel.className = 'relation-td-select';
    sel.textContent = 'x';
    tr.appendChild(sel);
    labels.forEach((label) => {
      const td = document.createElement('td');
      td.textContent = label;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  document.body.innerHTML = '';
  document.body.appendChild(dialog);
  return { dialog, builderContainer };
}

function keydown(input, key) {
  const ev = new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  input.dispatchEvent(ev);
  return ev;
}

function wire(rows) {
  const { dialog, builderContainer } = buildDom(rows);
  const instanceSt = {};
  const picked = [];
  let closed = 0;
  setupSelectionKeyboardNav(
    dialog,
    builderContainer,
    instanceSt,
    (rowIdx) => picked.push(rowIdx),
    () => { closed += 1; },
  );
  return {
    input: dialog.querySelector('.selection-search-input'),
    builderContainer,
    instanceSt,
    picked,
    closedCount: () => closed,
  };
}

const ROWS = [
  [0, '1', 'Alpha'],
  [1, '2', 'Beta'],
  [2, '3', 'Gamma'],
];

test('ArrowDown highlights the first row then advances and wraps', () => {
  const ctx = wire(ROWS);

  keydown(ctx.input, 'ArrowDown');
  assert.equal(getHighlightedRow(ctx.instanceSt), 0, 'first ArrowDown highlights row 0');
  assert.equal(ctx.builderContainer.querySelectorAll('tr.row-highlighted').length, 1);

  keydown(ctx.input, 'ArrowDown');
  keydown(ctx.input, 'ArrowDown');
  assert.equal(getHighlightedRow(ctx.instanceSt), 2, 'advances to the last row');

  keydown(ctx.input, 'ArrowDown');
  assert.equal(getHighlightedRow(ctx.instanceSt), 0, 'wraps back to the first row');
});

test('ArrowUp from no highlight wraps to the last row', () => {
  const ctx = wire(ROWS);
  keydown(ctx.input, 'ArrowUp');
  assert.equal(getHighlightedRow(ctx.instanceSt), 2);
});

test('Enter picks the highlighted row', () => {
  const ctx = wire(ROWS);
  keydown(ctx.input, 'ArrowDown');
  keydown(ctx.input, 'ArrowDown');
  keydown(ctx.input, 'Enter');
  assert.deepEqual(ctx.picked, [1], 'Enter resolves the highlighted row index');
});

test('Enter with an exact (case-insensitive) label typed picks that row without a click', () => {
  const ctx = wire(ROWS);
  ctx.input.value = 'gamma';
  keydown(ctx.input, 'Enter');
  assert.deepEqual(ctx.picked, [2], 'typed exact label resolves the matching row');
});

test('Enter resolves the sole visible row even without an exact label', () => {
  const ctx = wire([[5, '9', 'OnlyOne']]);
  ctx.input.value = 'partial';
  keydown(ctx.input, 'Enter');
  assert.deepEqual(ctx.picked, [5], 'single visible row is picked on Enter');
});

test('Enter does nothing when there is no highlight, no exact match and many rows', () => {
  const ctx = wire(ROWS);
  ctx.input.value = 'no-such-label';
  keydown(ctx.input, 'Enter');
  assert.deepEqual(ctx.picked, [], 'ambiguous Enter must not pick anything');
});

test('Escape closes the dialog', () => {
  const ctx = wire(ROWS);
  keydown(ctx.input, 'Escape');
  assert.equal(ctx.closedCount(), 1);
});

test('typing clears a stale highlight so navigation restarts', () => {
  const ctx = wire(ROWS);
  keydown(ctx.input, 'ArrowDown');
  assert.equal(getHighlightedRow(ctx.instanceSt), 0);

  ctx.input.value = 'B';
  ctx.input.dispatchEvent(new window.Event('input', { bubbles: true }));
  assert.equal(getHighlightedRow(ctx.instanceSt), null, 'typing drops the highlight');
  assert.equal(ctx.builderContainer.querySelectorAll('tr.row-highlighted').length, 0);
});

test('navigation keys are no-ops with an empty row list', () => {
  const ctx = wire([]);
  keydown(ctx.input, 'ArrowDown');
  keydown(ctx.input, 'Enter');
  assert.equal(getHighlightedRow(ctx.instanceSt), null);
  assert.deepEqual(ctx.picked, []);
});
