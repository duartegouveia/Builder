/**
 * DOM tests for PERSISTING the calculated-column preview selection between
 * visits (buildDerivedPreviewRow in client/src/views/structure.js).
 *
 * Authors pick a representative preview record (label column + record search) to
 * validate a formula against. Reopening the structure panel should restore that
 * same label column and record rather than resetting to the first row. These
 * tests lock in:
 *   - the chosen record (by stable id) and label column survive a fresh render,
 *   - a saved record that no longer exists falls back to the first row,
 *   - with no id column the selection persists by row index,
 *   - the choice is scoped per relation/column.
 *
 * Uses jsdom plus a tiny in-memory localStorage stub (the persistence layer is
 * best-effort and no-ops when localStorage is unavailable).
 */

import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;

window.t = (k) => k;
window.tf = (k, p) => {
  if (k === 'relation.structure.dv_preview_row' && p) return `${p.current} of ${p.total}`;
  return k;
};

// Minimal in-memory localStorage so the persistence helpers exercise their real
// read/write path instead of the unavailable-storage no-op branch.
function installLocalStorage() {
  const map = new Map();
  global.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); },
  };
}

const { buildDerivedPreviewRow } = await import('../client/src/views/structure.js');
const { setCellEditorDeps } = await import('../client/src/ui/cell-editors.js');
setCellEditorDeps({ getAtt: () => null, getColumnOptions: () => ({}) });

/**
 * Relation with an `id` column (kind 'id'), an `n` value column (10, 20, 30...),
 * a `label` column, and a derived `calc` column (colIdx 3) whose formula is `n`.
 */
function makeStateWithId(name = 'T', ids = [101, 102, 103]) {
  const items = ids.map((id, i) => [id, (i + 1) * 10, 'row' + (i + 1), null]);
  return {
    relation: {
      name,
      columns: { id: 'id', n: 'int', label: 'string', calc: 'int' },
      items,
    },
    columnNames: ['id', 'n', 'label', 'calc'],
    columnTypes: ['id', 'int', 'string', 'int'],
  };
}

/** Same shape but WITHOUT an id column, so persistence falls back to row index. */
function makeStateNoId(name = 'U') {
  const items = [[10, 'row1', null], [20, 'row2', null], [30, 'row3', null]];
  return {
    relation: { name, columns: { n: 'int', label: 'string', calc: 'int' }, items },
    columnNames: ['n', 'label', 'calc'],
    columnTypes: ['int', 'string', 'int'],
  };
}

function render(st) {
  const parent = document.createElement('div');
  const api = buildDerivedPreviewRow(parent, st, st.columnNames.length - 1, { mode: 'expression', expression: 'n', type: 'string' });
  return {
    st, api, parent,
    rowInput: parent.querySelector('.structure-dv-preview-rowinput'),
    labelSelect: parent.querySelector('.structure-dv-preview-labelcol'),
    out: parent.querySelector('.structure-dv-preview-out'),
  };
}

function typeRow(rowInput, value) {
  rowInput.value = String(value);
  rowInput.dispatchEvent(new dom.window.Event('input'));
}

function changeLabel(select, value) {
  select.value = String(value);
  select.dispatchEvent(new dom.window.Event('change'));
}

// Re-assert this file's module singletons before every test so another file's
// top-level setCellEditorDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setCellEditorDeps({ getAtt: () => null, getColumnOptions: () => ({}) });
  installLocalStorage();
});

test('restores the chosen record (by id) and label column on a fresh render', () => {
  const st = makeStateWithId();
  const a = render(st);
  typeRow(a.rowInput, 3);                 // select the third record (id 103)
  changeLabel(a.labelSelect, 2);          // label by the `label` column
  assert.equal(a.out.textContent, '30');

  // Reopen the panel against the same relation/column.
  const b = render(makeStateWithId());
  assert.equal(b.rowInput.value, '3', 'the previously chosen record is restored');
  assert.equal(b.out.textContent, '30', 'and its computed value is previewed');
  assert.equal(b.labelSelect.value, '2', 'the label column choice is restored');
});

test('falls back to the first row when the saved record no longer exists', () => {
  const st = makeStateWithId();
  const a = render(st);
  typeRow(a.rowInput, 3);                  // remember record id 103
  assert.equal(a.out.textContent, '30');

  // Same relation/column, but record 103 is gone now.
  const b = render(makeStateWithId('T', [101, 102]));
  assert.equal(b.rowInput.value, '1', 'a missing record falls back to row 1');
  assert.equal(b.out.textContent, '10');
});

test('persists by row index when the relation has no id column', () => {
  const a = render(makeStateNoId());
  typeRow(a.rowInput, 2);
  assert.equal(a.out.textContent, '20');

  const b = render(makeStateNoId());
  assert.equal(b.rowInput.value, '2', 'the row index is restored without an id column');
  assert.equal(b.out.textContent, '20');
});

test('the remembered selection is scoped per relation', () => {
  const a = render(makeStateWithId('Alpha'));
  typeRow(a.rowInput, 3);
  assert.equal(a.out.textContent, '30');

  // A DIFFERENT relation should not inherit Alpha's selection.
  const b = render(makeStateWithId('Beta'));
  assert.equal(b.rowInput.value, '1', 'a different relation starts at row 1');
  assert.equal(b.out.textContent, '10');
});
