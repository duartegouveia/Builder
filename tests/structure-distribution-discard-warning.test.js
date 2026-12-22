/**
 * jsdom integration tests for the "warn before discarding unsaved column-editor
 * edits" guard in client/src/views/structure.js.
 *
 * A numeric column's demo distribution mix is edited inline inside the column
 * detail editor. Those edits stage onto pendingChanges and only persist via the
 * structure save path. Before this guard, closing or switching the column editor
 * silently threw the staged edits away. Now any path that would discard them
 * (switching rows by click, switching by the detail ▶ button, or the editor's
 * Cancel button) first confirms with the user; declining keeps the editor open
 * with the pending edits intact.
 *
 * These tests drive the real rendered structure panel: open a float column's
 * detail editor, stage a distribution edit, then attempt to switch away with
 * window.confirm stubbed to decline / accept and assert the editor stays / goes.
 */
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
  pretendToBeVisual: true,
  url: 'http://localhost/',
});
global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;
global.navigator = dom.window.navigator;
window.t = (k) => k;
window.tf = (k) => k;
global.t = window.t;
global.tf = window.tf;
window.requestAnimationFrame = () => 0;
window.cancelAnimationFrame = () => {};
global.requestAnimationFrame = window.requestAnimationFrame;
global.cancelAnimationFrame = window.cancelAnimationFrame;

/** Builds the {names,types,atts} triple from a columns map. */
function resolveAttColumns(columns) {
  const names = Object.keys(columns || {});
  const types = names.map((n) => (columns[n] && typeof columns[n] === 'object'
    ? (columns[n].attribute_kind && columns[n].attribute_kind[0]) || 'string'
    : columns[n] || 'string'));
  const atts = names.map((n) => (columns[n] && typeof columns[n] === 'object' ? columns[n] : null));
  return { names, types, atts };
}

const noop = () => {};
const { DEFAULT_REL_OPTIONS } = await import('../client/src/core/constants.js');
const { isAttObject } = await import('../client/src/core/column-introspection.js');
const { setStructureDeps, renderStructure } = await import('../client/src/views/structure.js');
setStructureDeps({
  el: (sel) => document.querySelector(sel),
  elMain: (sel) => document.querySelector(sel),
  getAtt: (st, i) => st.columnAtts[i] || { attribute_kind: [st.columnTypes[i] || 'string'] },
  isAttObject,
  getAttDisplayName: (st, i) => st.columnNames[i],
  translateKind: (k) => k,
  resolveAttColumns,
  buildColumnDependencies: noop,
  updateJsonOutput: noop,
  renderTable: noop,
  showToast: noop,
  showConfirmDialog: (m, cb) => cb && cb(),
  buildObjectEditor: () => document.createElement('div'),
  all_entities: {},
  isAssociationAtt: () => false,
  getAssociationConfig: () => null,
  getColumnOptions: () => ({}),
  isLookupAtt: () => false,
});

/**
 * Renders a structure panel with a float column (carrying a demo distribution
 * section) plus two plain columns to switch between. Returns DOM accessors.
 */
function buildScene() {
  document.body.innerHTML = '';
  const container = document.createElement('div');
  const structurePanel = document.createElement('div');
  structurePanel.className = 'structure-panel';
  container.appendChild(structurePanel);
  document.body.appendChild(container);

  const columns = {
    id: 'id',
    score: { attribute_kind: ['float'], number: { min: 0, max: 100 } },
    label: 'string',
  };
  const resolved = resolveAttColumns(columns);
  const st = {
    container,
    relation: { columns, items: [] },
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    rel_options: { ...JSON.parse(JSON.stringify(DEFAULT_REL_OPTIONS)), editable: true },
  };

  renderStructure(st);

  const rows = () => structurePanel.querySelectorAll('.structure-columns-table tbody tr');
  const editor = () => structurePanel.querySelector('.structure-att-editor');
  const distSelect = () => structurePanel.querySelector('.structure-demo-dist select');

  /** Clicks a structure row body (not a button) to select/edit it. */
  function clickRow(idx) {
    const tr = rows()[idx];
    const cell = tr.querySelector('.struct-col-name') || tr;
    const ev = new dom.window.Event('click', { bubbles: true, cancelable: true });
    Object.defineProperty(ev, 'target', { value: cell, enumerable: true });
    tr.dispatchEvent(ev);
  }

  /** Opens the detail (column) editor for the currently-editing row via its ▶ button. */
  function openDetail(idx) {
    const tr = rows()[idx];
    const btn = tr.querySelector('.structure-row-detail');
    btn.dispatchEvent(new dom.window.Event('click', { bubbles: true, cancelable: true }));
  }

  return { st, structurePanel, rows, editor, distSelect, clickRow, openDetail };
}

/** Stages a distribution edit in the open column editor by choosing a dist type. */
function stageDistributionEdit(scene) {
  const sel = scene.distSelect();
  assert.ok(sel, 'the demo distribution section should be rendered for a float column');
  // Pick the first real distribution option (index 0 is the empty default).
  sel.value = sel.options[1].value;
  sel.dispatchEvent(new dom.window.Event('change', { bubbles: true, cancelable: true }));
  return sel.value;
}

test('declining the confirm keeps the column editor open with the staged edit', () => {
  const scene = buildScene();
  scene.clickRow(1);        // select the float column
  scene.openDetail(1);      // open its column editor
  const chosen = stageDistributionEdit(scene);

  let confirmCount = 0;
  const restore = global.confirm;
  global.confirm = () => { confirmCount++; return false; };
  try {
    scene.clickRow(2);      // attempt to switch to the 'label' column
  } finally {
    global.confirm = restore;
  }

  assert.equal(confirmCount, 1, 'switching with unsaved edits must ask for confirmation');
  assert.ok(scene.editor(), 'the column editor stays open when the user declines');
  assert.equal(scene.distSelect().value, chosen, 'the staged distribution edit is preserved');
});

test('accepting the confirm switches away and discards the staged edit', () => {
  const scene = buildScene();
  scene.clickRow(1);
  scene.openDetail(1);
  stageDistributionEdit(scene);

  let confirmCount = 0;
  const restore = global.confirm;
  global.confirm = () => { confirmCount++; return true; };
  try {
    scene.clickRow(2);
  } finally {
    global.confirm = restore;
  }

  assert.equal(confirmCount, 1, 'switching with unsaved edits must ask for confirmation');
  // After accepting, the float column's editor is no longer the open one. Reopen
  // the float column and confirm the staged distribution was discarded (the
  // select falls back to its empty default).
  scene.clickRow(1);
  scene.openDetail(1);
  assert.equal(scene.distSelect().value, '', 'accepting discards the staged distribution edit');
});

test('switching away from an untouched column editor does not prompt', () => {
  const scene = buildScene();
  scene.clickRow(1);
  scene.openDetail(1);      // open but make no edits

  let confirmCount = 0;
  const restore = global.confirm;
  global.confirm = () => { confirmCount++; return false; };
  try {
    scene.clickRow(2);
  } finally {
    global.confirm = restore;
  }

  assert.equal(confirmCount, 0, 'an untouched editor must not nag on switch');
});

test('the Cancel button confirms before discarding staged edits', () => {
  const scene = buildScene();
  scene.clickRow(1);
  scene.openDetail(1);
  const chosen = stageDistributionEdit(scene);

  const cancelBtn = scene.structurePanel.querySelector('.structure-att-editor .structure-panel-cancel')
    || [...scene.structurePanel.querySelectorAll('.structure-att-editor button')]
      .find((b) => /cancel/i.test(b.className) || b.textContent.includes('cancel'));
  assert.ok(cancelBtn, 'the column editor exposes a Cancel button');

  let confirmCount = 0;
  const restore = global.confirm;
  global.confirm = () => { confirmCount++; return false; };
  try {
    cancelBtn.dispatchEvent(new dom.window.Event('click', { bubbles: true, cancelable: true }));
  } finally {
    global.confirm = restore;
  }

  assert.equal(confirmCount, 1, 'Cancel with unsaved edits must ask for confirmation');
  assert.ok(scene.editor(), 'declining Cancel keeps the editor open');
  assert.equal(scene.distSelect().value, chosen, 'the staged edit is preserved');
});
