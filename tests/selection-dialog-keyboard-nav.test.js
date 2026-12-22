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

const selectors = await import('../client/src/ui/selection-dialogs.js');
function render(st) {
  st.container.innerHTML = '<table><tbody>' + st.relation.items.map(([id, name], idx) =>
    `<tr data-row-idx="${idx}"><td>${id}</td><td>${name}</td></tr>`).join('') + '</tbody></table>';
}
function openPicker(open, callback) {
  selectors.setSelectionDeps({
    initRelationInstance(container,relation) {
      const st = {container,relation,columnNames:['code','label'],columnTypes:['id','string']};
      render(st);
      return st;
    },
    applyFilters(){},applySorting(){},renderTable:render
  });
  document.body.innerHTML = '<textarea class="output_textarea_json">untouched</textarea>';
  open({relation:{name:'Test',columns:{code:'id',label:'string'},items:[[0,'A'],['007','B']]}}, {title:'Custom',onSelect:callback});
  return document.querySelector('.selection-dialog');
}
for (const [mode, open, expected] of [
  ['select_one',selectors.openSelectOneDialog,'007'],
  ['select_many',selectors.openSelectManyDialog,['007']],
  ['choose_many',selectors.openChooseManyDialog,['007']]
]) {
  test(`${mode}: keyboard stages IDs, only explicit confirmation delivers them`, () => {
    const results=[];
    for (const action of ['Esc','cancel','close','outside','confirm']) {
      const dialog=openPicker(open,ids=>results.push(ids));
      assert.ok(dialog.textContent.includes(mode) && dialog.textContent.includes('Custom'));
      const status=dialog.querySelector('[aria-live]');
      assert.match(status.textContent,/Test.*0$/);
      const input=dialog.querySelector('.selection-search-input');
      keydown(input,'ArrowUp');keydown(input,'Enter');
      assert.match(status.textContent,/1$/);assert.deepEqual(results,[]);
      if (action==='Esc') keydown(dialog.querySelector('.confirm-selection'),'Escape');
      if (action==='cancel') dialog.querySelector('.close-selection').click();
      if (action==='close') dialog.querySelector('.btn-close-dialog').click();
      if (action==='outside') document.querySelector('.nested-relation-overlay').click();
      if (action==='confirm') dialog.querySelector('.confirm-selection').click();
      assert.equal(dialog.isConnected,false);
      assert.deepEqual(results,action==='confirm'?[expected]:[]);
      assert.equal(document.querySelector('textarea').value,'untouched');
    }
  });
  test(`${mode}: double-click only stages, JSON output preserves numeric zero`,()=>{
    const dialog=openPicker(open);
    dialog.querySelector('tr').dispatchEvent(new window.MouseEvent('dblclick',{bubbles:true}));
    assert.equal(document.querySelector('textarea').value,'untouched');
    if (mode==='choose_many') {
      const target=dialog.querySelectorAll('.selection-search-input')[1];
      keydown(target,'ArrowDown');keydown(target,'Enter');
      assert.equal(dialog.querySelector('.cm-target-count').textContent,'0');
      keydown(dialog.querySelector('.selection-search-input'),'ArrowDown');
      keydown(dialog.querySelector('.selection-search-input'),'Enter');
    }
    dialog.querySelector('.confirm-selection').click();
    assert.equal(document.querySelector('textarea').value,mode==='select_one'?'0':'[0]');
  });
}

test('association multi-picker returns the preselected and newly checked typed IDs only on confirm',async()=>{
  const cells = await import('../client/src/ui/cell-renderers.js');
  cells.setCellRendererDeps({openSelectManyDialog:selectors.openSelectManyDialog});
  openPicker(selectors.openSelectManyDialog).querySelector('.close-selection').click();
  const received=[];
  cells.openAssocSelectManyDialog({name:'Test',columns:{code:'id',label:'string'},items:[[0,'A'],['007','B']]},'Test',new Set(['007']),ids=>received.push(ids));
  const input=document.querySelector('.selection-search-input');
  keydown(input,'ArrowDown');keydown(input,'Enter');
  assert.deepEqual(received,[]);
  document.querySelector('.confirm-assoc-selection').click();
  assert.deepEqual(received,[['007',0]]);
});
