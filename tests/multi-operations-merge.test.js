import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { setMultiOpsDeps, showMergeDialog, getMultiOperationsList } from '../client/src/ui/multi-operations.js';
import {
  setRowOpsDeps,
  generateRowFormattedContent,
  initMergeEditorsInContainer,
  readMergeFieldValue,
} from '../client/src/ui/row-operations.js';

function installDom() {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost' });
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    requestAnimationFrame: globalThis.requestAnimationFrame,
  };
  globalThis.window = dom.window;
  globalThis.window.t = (key) => key;
  globalThis.window.tf = (key, params = {}) =>
    key === 'relation.fieldval.required' ? `Required field: ${params.field}` : key;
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

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}

function makeState(rows, options = {}) {
  const columnNames = ['id', 'name', 'price', 'iva', 'active', 'nullable', 'contacts'];
  const columnTypes = ['id', 'string', 'number', 'float', 'boolean', 'string', 'relation'];
  const atts = [
    { attribute_kind: ['id'] },
    { attribute_kind: ['string'], ...(options.requiredName ? { mandatory: true } : {}) },
    { attribute_kind: ['number'], number: { group: 'R', decimal_units: 2 } },
    { attribute_kind: ['float'] },
    { attribute_kind: ['boolean'] },
    { attribute_kind: ['string'] },
    { attribute_kind: ['association'], association: { cardinality_max: null } },
  ];
  return {
    uid: 'MergeFixture',
    columnNames,
    columnTypes,
    options: {},
    columnAtts: atts,
    rel_options: { label_field_top_down: true, unique_candidate_keys: [] },
    relation: {
      name: 'MergeFixture',
      items: rows,
      rel_options: { unique_candidate_keys: [] },
      columns: Object.fromEntries(columnNames.map((name, i) => [name, atts[i]])),
    },
  };
}

function installMergeHarness(st, selected = [0, 1]) {
  const selectedRows = new Set(selected);
  const calls = { confirms: [], toasts: [], logs: [], renders: 0, outputs: 0, closed: 0 };
  let filtered = st.relation.items.map((_, idx) => idx);
  let sorted = [...filtered];
  const getAtt = (_st, colIdx) => st.columnAtts[colIdx];
  const deps = {
    t: (key) => ({
      'relation.toast.merge_success': 'Fusão concluída.',
      'relation.toast.undo': 'Anular',
      'relation.multiops.panels': 'painéis',
      'relation.multiops.merge_execute': 'Fundir',
      'relation.common.info': 'Informação',
      'relation.multiops.merge_title': 'Fusão',
      'relation.multiops.merge_desc_1': 'Destino no primeiro painel',
      'relation.multiops.merge_desc_2': 'Selecione as origens',
      'relation.multiops.merge_desc_3': 'Escolha relações',
      'relation.multiops.merge_desc_4': 'Confirme a operação',
    })[key] || key,
    tf: (key, params) => `${key} ${params?.count ?? ''}`.trim(),
    escapeHtml,
    getAtt,
    getAttDisplayName: (_st, colIdx) => st.columnNames[colIdx],
    getSelectedRows: () => selectedRows,
    getSortedIndices: () => sorted,
    getFilteredIndices: () => filtered,
    setFilteredIndices: (_st, next) => { filtered = [...next]; },
    setSortedIndices: (_st, next) => { sorted = [...next]; },
    getRowId: (_st, row) => row[0],
    buildRowRecord: (_st, row) => Object.fromEntries(st.columnNames.map((key, i) => [key, row[i]])),
    logOperation: (_st, op) => calls.logs.push(op),
    renderTable: () => { calls.renders++; },
    outputRelationState: () => { calls.outputs++; },
    showToast: (message, type, duration, options) => calls.toasts.push({ message, type, duration, options }),
    showConfirmDialog: (message, onConfirm) => calls.confirms.push({ message, onConfirm }),
    resolveDerivedCell: () => null,
    generateRowFormattedContent,
    formatValueForViewDisplay: (value, type, state, colIdx) => {
      if (type === 'number') return escapeHtml(value?.input ?? value?.value ?? '');
      return escapeHtml(value);
    },
    initRelationFieldsInContainer() {},
    initFileFieldsInContainer() {},
    initMergeEditorsInContainer,
    readMergeFieldValue,
    isCardinalityMaxReached: () => false,
    showContentBasedOnMode(_state, renderBody, _title, footerHtml) {
      const wrapper = document.createElement('div');
      wrapper.className = 'detail-panel-content';
      const body = document.createElement('div');
      body.className = 'detail-panel-body';
      body.innerHTML = '<div class="multi-panels-grid"></div>';
      const footer = document.createElement('div');
      footer.className = 'detail-panel-footer';
      footer.innerHTML = footerHtml;
      wrapper.append(body, footer);
      document.body.appendChild(wrapper);
      renderBody(body);
      return () => { calls.closed++; wrapper.remove(); };
    },
  };
  setRowOpsDeps({
    getAtt,
    getAttFullName: (_st, colIdx) => st.columnNames[colIdx],
    getAttDisplayName: (_st, colIdx) => st.columnNames[colIdx],
    getI18nText: (value) => typeof value === 'string' ? value : '',
    escapeHtml,
    isMultiBehavior: () => false,
    createEditInputHtml(type, value, colIdx) {
      if (type === 'boolean') return `<input type="checkbox" data-col="${colIdx}"${value ? ' checked' : ''}>`;
      if (type === 'number') {
        const raw = value && typeof value === 'object' ? value.input : value;
        return `<div class="number-input-wrapper" data-col="${colIdx}"><input class="number-input" type="text" data-col="${colIdx}" value="${escapeHtml(raw ?? '')}"></div>`;
      }
      if (type === 'object') return `<div class="object-editor" data-col="${colIdx}"></div>`;
      if (type === 'string') return `<input type="text" data-col="${colIdx}" value="${escapeHtml(value ?? '')}">`;
      return `<input type="text" data-col="${colIdx}" value="${escapeHtml(value ?? '')}">`;
    },
  });
  setMultiOpsDeps(deps);
  calls.deps = deps;
  return calls;
}

function openMerge(st) {
  showMergeDialog(st);
  return new Promise((resolve) => setTimeout(() => {
    const body = document.querySelector('.detail-panel-body');
    resolve({
      body,
      wrapper: body.closest('.detail-panel-content'),
      execute: body.closest('.detail-panel-content').querySelector('.merge-execute'),
    });
  }, 0));
}

function change(element) {
  element.dispatchEvent(new window.Event('change', { bubbles: true }));
}

test('merge resolves source radio separately from mounted text and decimal editors, then confirms and can undo', async () => {
  const restore = installDom();
  try {
    const rowA = [-1, 'Target name', { input: '12.50', value: 12.5, error: null }, 23.5, false, 'target note', {
      pot: 'relation', columns: [['id', 'id'], ['entity', 'string'], ['foreign_key', 'string']],
      items: [[-10, 'Contact', '1']], rel_options: {},
    }];
    const rowB = [-2, 'Source name', { input: '24.75', value: 24.75, error: null }, 16.75, true, null, {
      pot: 'relation', columns: [['id', 'id'], ['entity', 'string'], ['foreign_key', 'string']],
      items: [[-11, 'Contact', '2']], rel_options: {},
    }];
    const st = makeState([rowA, rowB]);
    const calculatedAtt = {
      attribute_kind: ['derived'],
      derived: { expression: '1' },
      readonly: true,
      mandatory: true,
      validations: [{ type: 'required' }],
    };
    st.columnNames.push('calculated');
    st.columnTypes.push('derived');
    st.columnAtts.push(calculatedAtt);
    st.relation.columns.calculated = calculatedAtt;
    st.relation.rel_options.unique_candidate_keys = [['name']];
    rowA.push(null);
    rowB.push(null);
    const configAtt = { attribute_kind: ['object'] };
    st.columnNames.push('config');
    st.columnTypes.push('object');
    st.columnAtts.push(configAtt);
    st.relation.columns.config = configAtt;
    rowA.push({ quantity: 4, active: false });
    rowB.push({ quantity: 7, active: true });
    const calls = installMergeHarness(st);
    const derivedCalls = [];
    calls.deps.resolveDerivedCell = (candidateState, rowIdx, colIdx) => {
      derivedCalls.push({ rowIdx, colIdx, rows: candidateState.relation.items.length });
      return { value: 'calculated candidate value', error: null };
    };
    const { body, execute } = await openMerge(st);

    const nameEditor = body.querySelector('[data-merge-editor="true"][data-col="1"]');
    const priceEditor = body.querySelector('.number-input[data-merge-editor="true"][data-col="2"]');
    const priceRadio = body.querySelector('.multi-panel[data-panel="0"] .merge-field-radio[data-col="2"]');
    assert.ok(priceRadio.compareDocumentPosition(priceEditor) & window.Node.DOCUMENT_POSITION_FOLLOWING,
      'source radio is mounted before the editor');
    assert.equal(priceRadio.dataset.mergeSource, 'true', 'source choice has its own marker');
    assert.notEqual(priceRadio.dataset.mergeEditor, 'true', 'source control is not tagged as an editor');
    assert.equal(nameEditor.value, 'Target name');
    const objectQuantity = body.querySelector('.multi-panel[data-panel="0"] [data-merge-editor="true"][data-col="8"] input[type="number"]');
    objectQuantity.value = '6';
    objectQuantity.dispatchEvent(new window.Event('input', { bubbles: true }));

    const sourcePriceRadio = body.querySelector('.multi-panel[data-panel="1"] .merge-field-radio[data-col="2"]');
    assert.equal(body.querySelector('.multi-panel[data-panel="1"] .merge-field-radio[data-col="1"]'), null,
      'candidate-key fields cannot be replaced by a source radio');
    sourcePriceRadio.checked = true;
    change(sourcePriceRadio);
    assert.equal(priceEditor.value, '24.75');

    const sourceBooleanRadio = body.querySelector('.multi-panel[data-panel="1"] .merge-field-radio[data-col="4"]');
    sourceBooleanRadio.checked = true;
    change(sourceBooleanRadio);
    const sourceNullRadio = body.querySelector('.multi-panel[data-panel="1"] .merge-field-radio[data-col="5"]');
    sourceNullRadio.checked = true;
    change(sourceNullRadio);
    const sourceAssociation = body.querySelector('.merge-rel-check[data-col="6"]');
    sourceAssociation.checked = true;

    execute.click();
    assert.equal(calls.confirms.length, 1, 'a confirmation is required before mutation');
    assert.match(calls.confirms[0].message, /24\.75/);
    assert.match(calls.confirms[0].message, /-2/);
    assert.equal(st.relation.items.length, 2);
    assert.strictEqual(st.relation.items[0], rowA, 'destination is not replaced before confirmation');
    assert.strictEqual(st.relation.items[1], rowB, 'source is not removed before confirmation');

    calls.confirms[0].onConfirm();
    assert.equal(st.relation.items.length, 1);
    const merged = st.relation.items[0];
    assert.equal(merged[0], -1, 'destination ID is protected');
    assert.equal(merged[1], 'Target name', 'text value stays a string and target remains selected');
    assert.deepEqual(merged[2], { input: '24.75', value: 24.75, error: null }, 'decimal number keeps its structured value');
    assert.equal(merged[3], 23.5, 'IVA decimal remains numeric and keeps the destination value');
    assert.equal(merged[4], true, 'selected boolean remains boolean');
    assert.equal(merged[5], null, 'selected null remains null');
    assert.deepEqual(merged[6].items, [[-10, 'Contact', '1'], [-11, 'Contact', '2']]);
    assert.equal(merged[7], null, 'calculated values are validated but not persisted over the protected cell');
    assert.deepEqual(merged[8], { quantity: 6, active: false }, 'the object editor keeps its typed nested values');
    assert.deepEqual(derivedCalls, [{ rowIdx: 0, colIdx: 7, rows: 1 }]);
    assert.deepEqual(rowA[6].items, [[-10, 'Contact', '1']], 'destination association source data is unchanged');
    assert.deepEqual(rowB[6].items, [[-11, 'Contact', '2']], 'source association data is unchanged');
    assert.equal(JSON.stringify(merged).includes('"on"'), false);
    assert.equal(JSON.stringify(merged).includes('NaN'), false);
    assert.equal(calls.logs[0].op, 'merge');

    const undo = calls.toasts.at(-1).options;
    assert.equal(undo.actionLabel, 'Anular');
    undo.onAction();
    assert.strictEqual(st.relation.items[0], rowA);
    assert.strictEqual(st.relation.items[1], rowB);
  } finally {
    restore();
  }
});

test('merge validation errors identify the field and leave all original rows intact', async () => {
  const restore = installDom();
  try {
    const rowA = [-1, 'Valid destination', { input: '1.00', value: 1, error: null }, 23, false, null, null];
    const rowB = [-2, '', { input: '2.00', value: 2, error: null }, 19, true, null, null];
    const st = makeState([rowA, rowB], { requiredName: true });
    const calls = installMergeHarness(st);
    const { body, execute } = await openMerge(st);
    const sourceRadio = body.querySelector('.multi-panel[data-panel="1"] .merge-field-radio[data-col="1"]');
    sourceRadio.checked = true;
    change(sourceRadio);
    execute.click();

    assert.equal(calls.confirms.length, 0, 'invalid candidate is never offered for confirmation');
    assert.equal(st.relation.items.length, 2);
    assert.strictEqual(st.relation.items[0], rowA);
    assert.strictEqual(st.relation.items[1], rowB);
    const inlineError = body.querySelector('[data-field-col="1"] .merge-field-validation');
    assert.ok(inlineError);
    assert.match(inlineError.textContent, /name/i, 'the validation message identifies the blocking field');
    assert.equal(calls.toasts.at(-1).type, 'error');
  } finally {
    restore();
  }
});

test('merge validates the destination at its post-removal row index', async () => {
  installDom();
  const source = [-3, 'Source', { input: '3.00', value: 3, error: null }, 23, false, null, null];
  const middle = [-2, 'Middle', { input: '2.00', value: 2, error: null }, 23, false, null, null];
  const target = [-1, 'Target', { input: '1.00', value: 1, error: null }, 23, false, null, null];
  const st = makeState([source, middle, target]);
  const calculatedAtt = {
    attribute_kind: ['derived'],
    derived: { expression: '1' },
    readonly: true,
    mandatory: true,
    validations: [{ type: 'required' }],
  };
  st.columnNames.push('calculated');
  st.columnTypes.push('derived');
  st.columnAtts.push(calculatedAtt);
  st.relation.columns.calculated = calculatedAtt;
  [source, middle, target].forEach((row) => row.push(null));
  const calls = installMergeHarness(st, [2, 0]);
  const derivedCalls = [];
  calls.deps.resolveDerivedCell = (candidateState, rowIdx, colIdx) => {
    derivedCalls.push({ rowIdx, colIdx, rows: candidateState.relation.items.length });
    return { value: 'computed', error: null };
  };

  const { execute } = await openMerge(st);
  execute.click();
  assert.deepEqual(derivedCalls, [{ rowIdx: 1, colIdx: 7, rows: 2 }]);
  assert.equal(calls.confirms.length, 1);
  calls.confirms[0].onConfirm();
  assert.equal(st.relation.items.length, 2);
  assert.equal(st.relation.items[1][0], -1, 'the selected destination remains the target');
});

test('cancelling merge confirmation leaves rows, selection, logs, and rendered state unchanged', async () => {
  installDom();
  const rowA = [-1, 'Target', { input: '1.00', value: 1, error: null }, 23, false, null, null];
  const rowB = [-2, 'Source', { input: '2.00', value: 2, error: null }, 19, true, null, null];
  const st = makeState([rowA, rowB]);
  const calls = installMergeHarness(st);
  const { execute } = await openMerge(st);

  execute.click();
  assert.equal(calls.confirms.length, 1, 'the preview requires explicit confirmation');
  assert.strictEqual(st.relation.items[0], rowA);
  assert.strictEqual(st.relation.items[1], rowB);
  assert.deepEqual([...calls.deps.getSelectedRows(st)], [0, 1]);
  assert.deepEqual(calls.logs, []);
  assert.equal(calls.renders, 0);
  assert.equal(calls.outputs, 0);
});

test('merge rejects an invalid number without storing NaN and disables the action below two selections', async () => {
  const restore = installDom();
  try {
    const rowA = [-1, 'Target', { input: '1.00', value: 1, error: null }, 23, false, null, null];
    const rowB = [-2, 'Source', { input: '2.00', value: 2, error: null }, 19, true, null, null];
    const st = makeState([rowA, rowB]);
    const calls = installMergeHarness(st);
    const oneSelected = new Set([0]);
    const list = getMultiOperationsList(st, 1, 2, [0, 1]);
    assert.equal(list.find((item) => item.value === 'merge').disabled, true);

    const { body, execute } = await openMerge(st);
    const input = body.querySelector('.number-input[data-merge-editor="true"][data-col="2"]');
    input.value = 'not-a-number';
    execute.click();
    assert.equal(calls.confirms.length, 0);
    assert.equal(st.relation.items[0][2].value, 1);
    assert.ok(body.querySelector('[data-field-col="2"] .merge-field-validation'));
    assert.equal(calls.toasts.at(-1).type, 'error');

    // The direct dialog entry point also refuses a one-record selection.
    setMultiOpsDeps({
      t: (key) => key,
      tf: (key) => key,
      getSelectedRows: () => oneSelected,
      showToast: (message, type) => calls.toasts.push({ message, type }),
    });
    showMergeDialog(st);
    assert.equal(calls.toasts.at(-1).type, 'warning');
  } finally {
    restore();
  }
});

test('merge source radio sequences A, B, B->A, B->A->B, B->A->B->A keep editor, confirmation, cancel, and undo consistent', async () => {
  const sequences = [
    { name: 'A', steps: ['A'], expectedInput: '12.50', expectedValue: 12.5, expectsPriceChange: false },
    { name: 'B', steps: ['B'], expectedInput: '20', expectedValue: 20, expectsPriceChange: true },
    { name: 'B->A', steps: ['B', 'A'], expectedInput: '12.50', expectedValue: 12.5, expectsPriceChange: false },
    { name: 'B->A->B', steps: ['B', 'A', 'B'], expectedInput: '20', expectedValue: 20, expectsPriceChange: true },
    { name: 'B->A->B->A', steps: ['B', 'A', 'B', 'A'], expectedInput: '12.50', expectedValue: 12.5, expectsPriceChange: false },
  ];

  for (const seq of sequences) {
    const restore = installDom();
    try {
      const rowA = [-1, 'Registo A', { input: '12.50', value: 12.5, error: null }, 6, false, null, null];
      const rowB = [-2, 'Registo B', { input: '20', value: 20, error: null }, 23, true, 'nota B', null];
      const st = makeState([rowA, rowB]);
      const calls = installMergeHarness(st);
      const { body, execute } = await openMerge(st);

      const priceEditor = body.querySelector('.number-input[data-merge-editor="true"][data-col="2"]');
      const ivaEditor = body.querySelector('[data-merge-editor="true"][data-col="3"]');
      const radioA = body.querySelector('.multi-panel[data-panel="0"] .merge-field-radio[data-col="2"]');
      const radioB = body.querySelector('.multi-panel[data-panel="1"] .merge-field-radio[data-col="2"]');

      for (const step of seq.steps) {
        const radio = step === 'A' ? radioA : radioB;
        radio.checked = true;
        change(radio);
        assert.equal(priceEditor.value, step === 'A' ? '12.50' : '20', `${seq.name}: editor updates immediately on ${step}`);
      }
      assert.equal(priceEditor.value, seq.expectedInput, `${seq.name}: final editor value`);
      assert.equal(ivaEditor.value, '6', `${seq.name}: independent IVA field stays intact`);

      // First click: cancel confirmation -> both records remain intact
      execute.click();
      assert.equal(calls.confirms.length, 1, `${seq.name}: opens confirmation`);
      const confirmMsg = calls.confirms[0].message;
      if (seq.expectsPriceChange) {
        assert.match(confirmMsg, /price:.*12\.50.*→.*20/, `${seq.name}: confirmation reports price change`);
      } else {
        assert.doesNotMatch(confirmMsg, /• price:/, `${seq.name}: confirmation does not report price change`);
        assert.match(confirmMsg, /merge_no_field_changes|Sem alterações de campos/, `${seq.name}: confirmation reports no field changes`);
      }
      assert.doesNotMatch(confirmMsg, /• iva:/, `${seq.name}: IVA is never listed as changed`);
      assert.equal(st.relation.items.length, 2, `${seq.name}: cancel keeps both rows`);
      assert.strictEqual(st.relation.items[0], rowA);
      assert.strictEqual(st.relation.items[1], rowB);

      // Confirm and verify final merged record
      calls.confirms[0].onConfirm();
      assert.equal(st.relation.items.length, 1, `${seq.name}: merged into one record`);
      assert.deepEqual(st.relation.items[0][2], {
        input: seq.expectedInput,
        value: seq.expectedValue,
        error: null,
      }, `${seq.name}: persisted price matches last chosen source`);
      assert.equal(st.relation.items[0][3], 6, `${seq.name}: persisted IVA stays 6`);
      assert.equal(st.relation.items[0][5], null, `${seq.name}: untouched null field stays null`);

      // Undo restores both original rows
      const undo = calls.toasts.at(-1).options;
      assert.equal(undo.actionLabel, 'Anular');
      undo.onAction();
      assert.equal(st.relation.items.length, 2, `${seq.name}: undo restores both rows`);
      assert.strictEqual(st.relation.items[0], rowA);
      assert.strictEqual(st.relation.items[1], rowB);
    } finally {
      restore();
    }
  }
});

test('merge returning to A restores text, boolean, 0, null, and number objects and clears prior field errors', async () => {
  const restore = installDom();
  try {
    const rowA = [-1, 'Texto A', { input: '0', value: 0, error: null }, 0, false, null, null];
    const rowB = [-2, 'Texto B', { input: '20.00', value: 20, error: null }, 23, true, 'Nota B', null];
    const st = makeState([rowA, rowB]);
    const calls = installMergeHarness(st);
    const { body, execute } = await openMerge(st);

    const pick = (panel, colIdx) => {
      const radio = body.querySelector(`.multi-panel[data-panel="${panel}"] .merge-field-radio[data-col="${colIdx}"]`);
      assert.ok(radio, `radio exists for panel ${panel} col ${colIdx}`);
      radio.checked = true;
      change(radio);
    };

    const nameEditor = body.querySelector('[data-merge-editor="true"][data-col="1"]');
    const priceEditor = body.querySelector('.number-input[data-merge-editor="true"][data-col="2"]');
    const ivaEditor = body.querySelector('[data-merge-editor="true"][data-col="3"]');
    const activeEditor = body.querySelector('[data-merge-editor="true"][data-col="4"]');
    const nullableEditor = body.querySelector('[data-merge-editor="true"][data-col="5"]');

    // Introduce an invalid numeric input error first, then switch source to B and back to A
    priceEditor.value = 'invalid-number';
    execute.click();
    assert.equal(calls.confirms.length, 0);
    assert.ok(body.querySelector('[data-field-col="2"] .merge-field-validation'));

    // Switch all scalar fields to B
    for (const colIdx of [1, 2, 3, 4, 5]) pick(1, colIdx);
    assert.equal(body.querySelector('[data-field-col="2"] .merge-field-validation'), null, 'switching source clears prior validation error');
    assert.equal(nameEditor.value, 'Texto B');
    assert.equal(priceEditor.value, '20.00');
    assert.equal(ivaEditor.value, '23');
    assert.equal(activeEditor.checked, true);
    assert.equal(nullableEditor.value, 'Nota B');

    // Return all scalar fields to A
    for (const colIdx of [1, 2, 3, 4, 5]) pick(0, colIdx);
    assert.equal(nameEditor.value, 'Texto A');
    assert.equal(priceEditor.value, '0');
    assert.equal(ivaEditor.value, '0');
    assert.equal(activeEditor.checked, false);
    assert.equal(nullableEditor.value, '');

    execute.click();
    assert.equal(calls.confirms.length, 1, 'merge succeeds after clearing error via radio selection');
    assert.match(calls.confirms[0].message, /merge_no_field_changes|Sem alterações de campos/);
    calls.confirms[0].onConfirm();

    const merged = st.relation.items[0];
    assert.equal(merged[1], 'Texto A');
    assert.deepEqual(merged[2], { input: '0', value: 0, error: null });
    assert.strictEqual(merged[3], 0);
    assert.strictEqual(merged[4], false);
    assert.strictEqual(merged[5], null);
  } finally {
    restore();
  }
});

test('merge source selection stays consistent after navigating panels and changing panel count', async () => {
  const restore = installDom();
  try {
    const rowA = [-1, 'Registo A', { input: '12.50', value: 12.5, error: null }, 6, false, null, null];
    const rowB = [-2, 'Registo B', { input: '20', value: 20, error: null }, 23, true, 'nota B', null];
    const rowC = [-3, 'Registo C', { input: '30', value: 30, error: null }, 13, false, 'nota C', null];
    const st = makeState([rowA, rowB, rowC]);
    const calls = installMergeHarness(st, [0, 1, 2]);
    const { body, wrapper, execute } = await openMerge(st);

    // Pick B's price on panel 1, then navigate panel 1 to C
    let radioB = body.querySelector('.multi-panel[data-panel="1"] .merge-field-radio[data-col="2"]');
    radioB.checked = true;
    change(radioB);
    assert.equal(body.querySelector('.number-input[data-merge-editor="true"][data-col="2"]').value, '20');

    body.querySelector('.multi-panel[data-panel="1"] .mp-next').click();
    assert.equal(Number(body.querySelector('.multi-panel[data-panel="1"]').dataset.rowIdx), 2);
    assert.equal(body.querySelector('.number-input[data-merge-editor="true"][data-col="2"]').value, '20',
      'draft value persists when source panel navigates to C');

    // Pick C's price, then return to A on panel 0
    const radioC = body.querySelector('.multi-panel[data-panel="1"] .merge-field-radio[data-col="2"]');
    radioC.checked = true;
    change(radioC);
    assert.equal(body.querySelector('.number-input[data-merge-editor="true"][data-col="2"]').value, '30');

    const radioA = body.querySelector('.multi-panel[data-panel="0"] .merge-field-radio[data-col="2"]');
    radioA.checked = true;
    change(radioA);
    assert.equal(body.querySelector('.number-input[data-merge-editor="true"][data-col="2"]').value, '12.50');

    // Change panel count from 2 to 3, pick C on panel 2, then navigate panel 0 to B
    const panelCount = wrapper.querySelector('.mp-panel-count');
    panelCount.value = '3';
    change(panelCount);
    assert.equal(body.querySelectorAll('.multi-panel').length, 3);
    const radioC3 = body.querySelector('.multi-panel[data-panel="2"] .merge-field-radio[data-col="2"]');
    radioC3.checked = true;
    change(radioC3);
    assert.equal(body.querySelector('.number-input[data-merge-editor="true"][data-col="2"]').value, '30');

    // Navigate panel 0 from A to B: B becomes the new destination with its own clean draft
    body.querySelector('.multi-panel[data-panel="0"] .mp-next').click();
    assert.equal(Number(body.querySelector('.multi-panel[data-panel="0"]').dataset.rowIdx), 1);
    assert.equal(body.querySelector('.number-input[data-merge-editor="true"][data-col="2"]').value, '20');

    // On destination B, pick C's price (30) and return to B's price (20)
    const radioCForB = body.querySelector('.multi-panel[data-panel="2"] .merge-field-radio[data-col="2"]');
    radioCForB.checked = true;
    change(radioCForB);
    assert.equal(body.querySelector('.number-input[data-merge-editor="true"][data-col="2"]').value, '30');

    const radioBTarget = body.querySelector('.multi-panel[data-panel="0"] .merge-field-radio[data-col="2"]');
    radioBTarget.checked = true;
    change(radioBTarget);
    assert.equal(body.querySelector('.number-input[data-merge-editor="true"][data-col="2"]').value, '20');

    execute.click();
    assert.equal(calls.confirms.length, 1);
    assert.match(calls.confirms[0].message, /merge_no_field_changes|Sem alterações de campos/);
    calls.confirms[0].onConfirm();
    assert.equal(st.relation.items.length, 1);
    assert.equal(st.relation.items[0][0], -2, 'B is the merged destination');
    assert.deepEqual(st.relation.items[0][2], { input: '20', value: 20, error: null });
    assert.equal(st.relation.items[0][3], 23);
  } finally {
    restore();
  }
});

test('merge confirm and undo call updateJsonOutput when provided and fall back to outputRelationState otherwise', async () => {
  // 1. With updateJsonOutput injected: calls updateJsonOutput only (never both), never on cancel.
  {
    const restore = installDom();
    try {
      const rowA = [-1, 'A', { input: '10', value: 10, error: null }, 6, false, null, null];
      const rowB = [-2, 'B', { input: '20', value: 20, error: null }, 23, true, 'nota', null];
      const st = makeState([rowA, rowB]);
      const calls = installMergeHarness(st);
      const events = [];
      calls.deps.renderTable = () => { calls.renders++; events.push('render'); };
      calls.deps.updateJsonOutput = (stateArg) => {
        assert.strictEqual(stateArg, st);
        events.push('updateJsonOutput');
      };
      calls.deps.outputRelationState = () => {
        calls.outputs++;
        events.push('outputRelationState');
      };

      const { execute } = await openMerge(st);
      execute.click();
      assert.equal(calls.confirms.length, 1);
      assert.deepEqual(events, [], 'cancelling confirmation does not persist');

      calls.confirms[0].onConfirm();
      assert.deepEqual(events, ['render', 'updateJsonOutput'], 'confirm calls renderTable then updateJsonOutput only');
      assert.equal(calls.outputs, 0, 'outputRelationState is not called directly when updateJsonOutput is present');

      const undo = calls.toasts.at(-1).options;
      undo.onAction();
      assert.deepEqual(
        events,
        ['render', 'updateJsonOutput', 'render', 'updateJsonOutput'],
        'undo calls renderTable then updateJsonOutput only'
      );
      assert.equal(calls.outputs, 0);
      assert.deepEqual([...calls.deps.getSelectedRows(st)], [0, 1], 'undo restores selection');
      assert.deepEqual(calls.logs.map((l) => l.op), ['merge', 'undo_merge']);
    } finally {
      restore();
    }
  }

  // 2. Without updateJsonOutput: falls back to outputRelationState.
  {
    const restore = installDom();
    try {
      const rowA = [-1, 'A', { input: '10', value: 10, error: null }, 6, false, null, null];
      const rowB = [-2, 'B', { input: '20', value: 20, error: null }, 23, true, 'nota', null];
      const st = makeState([rowA, rowB]);
      const calls = installMergeHarness(st);
      delete calls.deps.updateJsonOutput;

      const { execute } = await openMerge(st);
      execute.click();
      calls.confirms[0].onConfirm();
      assert.equal(calls.renders, 1);
      assert.equal(calls.outputs, 1);

      calls.toasts.at(-1).options.onAction();
      assert.equal(calls.renders, 2);
      assert.equal(calls.outputs, 2);
    } finally {
      restore();
    }
  }
});
