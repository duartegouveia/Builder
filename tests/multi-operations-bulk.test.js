import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { resolveSelectionScopes } from '../client/src/views/selection-scope.js';
import { setRowSelectionDeps, toggleSelectAll, updateHeaderCheckbox } from '../client/src/views/row-selection.js';
import {
  getMultiOperationsList,
  handleMultiAction,
  setMultiOpsDeps,
  showMultiEditDialog,
  showGroupEditDialog,
  showMultiDeleteDialog,
} from '../client/src/ui/multi-operations.js';

function installDom() {
  const dom = new JSDOM('<!doctype html><html><body></body></html>');
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    requestAnimationFrame: globalThis.requestAnimationFrame,
  };
  globalThis.window = dom.window;
  globalThis.window.t = (key) => key;
  globalThis.window.tf = (key, vars = {}) =>
    Object.entries(vars).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), key);
  globalThis.document = dom.window.document;
  globalThis.Node = dom.window.Node;
  globalThis.requestAnimationFrame = (fn) => fn();
  return () => {
    dom.window.close();
    Object.entries(previous).forEach(([key, value]) => {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    });
  };
}

function fixture() {
  const names = ['id', 'name', 'price', 'note'];
  const types = ['id', 'string', 'number', 'string'];
  const atts = [
    { attribute_kind: ['id'] },
    { attribute_kind: ['string'] },
    { attribute_kind: ['number'] },
    { attribute_kind: ['string'] },
  ];
  const rows = ['A', 'B', 'C', 'D', 'E', 'F'].map((name, index) => [
    index + 1,
    name,
    { input: `${index + 10}.00`, value: index + 10, error: null },
    `note ${name}`,
  ]);
  const st = {
    columnNames: names,
    columnTypes: types,
    columnAtts: atts,
    options: {},
    rel_options: { label_field_top_down: true, general_multi_options: ['Invert Page', 'Invert All'] },
    relation: {
      name: 'BulkFixture',
      items: rows,
      columns: Object.fromEntries(names.map((name, index) => [name, atts[index]])),
      rel_options: {},
    },
  };
  return { st, rows, atts };
}

function installDialogHarness(st, selected) {
  const calls = { renders: 0, outputs: 0, toasts: [], closed: 0 };
  const getAtt = (_state, colIdx) => st.columnAtts[colIdx];
  const readMergeFieldValue = (container, _state, row, colIdx) => {
    const controls = [...container.querySelectorAll(`[data-merge-editor="true"][data-col="${colIdx}"]`)];
    const control = controls.find((node) => node.matches('input,select,textarea')) ||
      controls.map((node) => node.querySelector('input:not([type="radio"]),select,textarea')).find(Boolean);
    if (!control) return { value: row[colIdx] };
    if (st.columnTypes[colIdx] === 'boolean') return { value: control.checked };
    if (st.columnTypes[colIdx] === 'number') {
      const raw = control.value.trim();
      if (!raw) return { value: null };
      const number = Number(raw);
      return Number.isFinite(number)
        ? { value: { input: raw, value: number, error: null } }
        : { error: 'Invalid price' };
    }
    return { value: control.value };
  };

  const multiOpsDeps = {
    t: (key) => key,
    tf: (key, vars = {}) => key === 'relation.multiops.delete_codes_confirm'
      ? `Delete ${vars.count}: ${vars.codes}`
      : Object.entries(vars).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), key),
    escapeHtml: (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[ch]),
    getAtt,
    getAttDisplayName: (_state, colIdx) => st.columnNames[colIdx],
    getRowId: (_state, row) => row[0],
    getSelectedRows: () => selected,
    getSortedIndices: () => st.relation.items.map((_, index) => index),
    getCurrentPageIndices: () => [0, 1, 2, 3, 4],
    isCardinalityMaxReached: () => false,
    showToast: (message, type) => calls.toasts.push({ message, type }),
    showConfirmDialog: (message, onConfirm) => {
      calls.confirms ||= [];
      calls.confirms.push({ message, onConfirm });
    },
    removeSelectedRows() {},
    renderTable: () => { calls.renders++; },
    outputRelationState: () => { calls.outputs++; },
    showContentBasedOnMode(_state, renderBody, _title, footerHtml) {
      const wrapper = document.createElement('div');
      wrapper.className = 'detail-panel-content';
      const body = document.createElement('div');
      body.className = 'detail-panel-body';
      const footer = document.createElement('div');
      footer.className = 'detail-panel-footer';
      footer.innerHTML = footerHtml;
      wrapper.append(body, footer);
      document.body.appendChild(wrapper);
      renderBody(body);
      return () => { calls.closed++; wrapper.remove(); };
    },
    generateRowFormattedContent(_state, row) {
      return `<div class="row-operation-content">
        ${st.columnNames.map((name, colIdx) => `<div class="row-field" data-field-col="${colIdx}">
          <label>${name}</label>
          ${st.columnTypes[colIdx] === 'id' ? '' :
            `<input data-col="${colIdx}" value="${String(st.columnTypes[colIdx] === 'number' ? row[colIdx]?.input : row[colIdx] ?? '').replaceAll('"', '&quot;')}">`}
        </div>`).join('')}
      </div>`;
    },
    createEditInputHtml(type, value, colIdx) {
      const raw = type === 'number' ? value?.input : value;
      return `<input data-col="${colIdx}" value="${String(raw ?? '').replaceAll('"', '&quot;')}">`;
    },
    initRelationFieldsInContainer() {},
    initFileFieldsInContainer() {},
    initAccordionSelectsInContainer() {},
    initColorEditorsInContainer() {},
    initRelationFieldsInContainer() {},
    isMultiBehavior: () => false,
    readMergeFieldValue,
    formatCellValue: (value, type) => type === 'number' ? String(value?.input ?? value?.value ?? '') : String(value ?? ''),
  };
  setMultiOpsDeps(multiOpsDeps);
  calls.deps = multiOpsDeps;
  return calls;
}

function tick() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

test('A–F selection scopes keep header and page/results actions distinct', () => {
  const restore = installDom();
  try {
    const { st, rows } = fixture();
    const selected = new Set([1, 5]); // B and F
    st.rel_options.uiState = { selectedRows: selected, sortedIndices: [0, 1, 2, 3, 4, 5] };
    const all = [0, 1, 2, 3, 4, 5];
    const page = [0, 1, 2, 3, 4];
    const scopes = resolveSelectionScopes(rows, all, page, selected);
    assert.deepEqual(scopes.selectedOutsidePage, [5]);
    assert.deepEqual(scopes.selectedOutsideResults, []);

    const checkbox = document.createElement('input');
    checkbox.className = 'select-all-checkbox';
    setRowSelectionDeps({ getCurrentPageIndices: () => page, renderTable() {} });
    updateHeaderCheckbox(st, { querySelector: () => checkbox });
    assert.equal(checkbox.checked, false);
    assert.equal(checkbox.indeterminate, true, 'one checked row on the page makes the header partial');
    toggleSelectAll(st);
    assert.deepEqual([...selected].sort(), all, 'header selection selects the current page without losing F');
    toggleSelectAll(st);
    assert.deepEqual([...selected], [5], 'clearing the current page preserves the checked row on another page');
    selected.add(1);

    const actions = [];
    setMultiOpsDeps({
      t: (key) => key,
      tf: (key, vars = {}) => `${key}:${vars.count ?? ''}`,
      getSelectedRows: () => selected,
      getSortedIndices: () => all,
      getCurrentPageIndices: () => page,
      isCardinalityMaxReached: () => false,
      renderTable() {},
    });
    const listed = getMultiOperationsList(st, 2, 6, all, page);
    assert.equal(listed.find((op) => op.value === 'clear-outside-page').label, 'relation.multiops.clear_outside_page:1');
    handleMultiAction(st, 'invert-page', { pageIndices: page, renderFn: () => actions.push('render') });
    assert.deepEqual([...selected].sort(), [0, 2, 3, 4, 5]);
    handleMultiAction(st, 'invert-all', {
      allIndices: [1, 2, 3, 4, 5],
      renderFn: () => actions.push('render'),
    });
    assert.deepEqual([...selected].sort(), [0, 1], 'Invert Results leaves filtered-out A unchanged');
    selected.clear();
    selected.add(1);
    selected.add(5);
    handleMultiAction(st, 'clear-outside-page', { pageIndices: page, renderFn: () => actions.push('render') });
    assert.deepEqual([...selected], [1], 'clearing off-page marks does not delete records');
    assert.equal(actions.length, 3);
  } finally {
    restore();
  }
});

test('bulk deletion confirmation lists every selected code, including off-page records', async () => {
  const restore = installDom();
  try {
    const { st } = fixture();
    const selected = new Set([1, 5]); // B on the page, F outside it.
    st.rel_options.uiState = { selectedRows: selected };
    const calls = installDialogHarness(st, selected);
    showMultiDeleteDialog(st);
    await tick();
    document.querySelector('.mp-delete-all').click();
    assert.equal(calls.confirms.length, 1);
    assert.match(calls.confirms[0].message, /2/);
    assert.match(calls.confirms[0].message, /2,\s*6/);
    assert.equal(st.relation.items.length, 6, 'the confirmation dialog does not delete records itself');
  } finally {
    restore();
  }
});

test('parallel edits keep drafts during navigation and reject the whole batch on invalid price', async () => {
  const restore = installDom();
  try {
    const { st, rows } = fixture();
    const selected = new Set([1, 5]); // B and F
    st.rel_options.uiState = { selectedRows: selected };
    const calls = installDialogHarness(st, selected);
    showMultiEditDialog(st);
    await tick();
    const wrapper = document.querySelector('.detail-panel-content');
    const panelCount = wrapper.querySelector('.mp-panel-count');
    panelCount.value = '1';
    panelCount.dispatchEvent(new window.Event('change', { bubbles: true }));

    let panel = wrapper.querySelector('.multi-panel');
    panel.querySelector('[data-col="1"]').value = 'B unsaved';
    panel.querySelector('[data-col="2"]').value = 'invalid';
    panel.querySelector('.mp-next').click();
    panel = wrapper.querySelector('.multi-panel');
    assert.equal(Number(panel.dataset.rowIdx), 5);
    panel.querySelector('[data-col="1"]').value = 'F revised';
    panel.querySelector('[data-col="2"]').value = '42.50';
    wrapper.querySelector('.mp-save-all').click();

    assert.equal(rows[1][1], 'B');
    assert.equal(rows[5][1], 'F');
    assert.equal(calls.renders, 0, 'invalid values prevent every write and refresh');
    assert.equal(calls.toasts.at(-1).type, 'error');

    panel.querySelector('.mp-prev').click();
    panel = wrapper.querySelector('.multi-panel');
    assert.equal(panel.querySelector('[data-col="1"]').value, 'B unsaved');
    panel.querySelector('[data-col="2"]').value = '12.75';
    wrapper.querySelector('.mp-next').click();
    wrapper.querySelector('.mp-save-all').click();
    assert.equal(rows[1][1], 'B unsaved');
    assert.deepEqual(rows[1][2], { input: '12.75', value: 12.75, error: null });
    assert.equal(rows[5][1], 'F revised');
    assert.deepEqual(rows[5][2], { input: '42.50', value: 42.5, error: null });
    assert.equal(calls.renders, 1);
    assert.equal(calls.outputs, 1);
  } finally {
    restore();
  }
});

test('group edit distinguishes keep, clear, and set and validates atomically', async () => {
  const restore = installDom();
  try {
    const { st, rows } = fixture();
    const selected = new Set([1, 5]); // B and F
    st.rel_options.uiState = { selectedRows: selected };
    const calls = installDialogHarness(st, selected);
    showGroupEditDialog(st);
    await tick();
    const wrapper = document.querySelector('.detail-panel-content');
    const body = wrapper.querySelector('.detail-panel-body');
    assert.equal(body.querySelector('.ge-field-mode[data-col="1"]').value, 'keep');
    assert.ok(body.querySelector('.ge-field-edit[data-col="1"]').classList.contains('hidden'));

    const nameMode = body.querySelector('.ge-field-mode[data-col="1"]');
    nameMode.value = 'set';
    nameMode.dispatchEvent(new window.Event('change', { bubbles: true }));
    body.querySelector('.ge-field-edit[data-col="1"] input').value = 'Shared name';
    const priceMode = body.querySelector('.ge-field-mode[data-col="2"]');
    priceMode.value = 'set';
    priceMode.dispatchEvent(new window.Event('change', { bubbles: true }));
    body.querySelector('.ge-field-edit[data-col="2"] input').value = 'bad price';
    const noteMode = body.querySelector('.ge-field-mode[data-col="3"]');
    noteMode.value = 'clear';
    noteMode.dispatchEvent(new window.Event('change', { bubbles: true }));

    wrapper.querySelector('.ge-save-all').click();
    assert.equal(rows[1][1], 'B');
    assert.equal(rows[5][1], 'F');
    assert.equal(rows[1][3], 'note B');
    assert.equal(rows[5][3], 'note F');
    assert.equal(calls.renders, 0);
    assert.equal(calls.toasts.at(-1).type, 'error');

    body.querySelector('.ge-field-edit[data-col="2"] input').value = '88.00';
    assert.equal(body.querySelector('.ge-field-edit[data-col="2"] input').value, '88.00');
    wrapper.querySelector('.ge-save-all').click();
    assert.equal(rows[1][1], 'Shared name', JSON.stringify(calls.toasts));
    assert.equal(rows[5][1], 'Shared name');
    assert.deepEqual(rows[1][2], { input: '88.00', value: 88, error: null });
    assert.deepEqual(rows[5][2], { input: '88.00', value: 88, error: null });
    assert.equal(rows[1][3], null);
    assert.equal(rows[5][3], null);
    assert.equal(calls.renders, 1);
    assert.equal(calls.outputs, 1);
  } finally {
    restore();
  }
});
