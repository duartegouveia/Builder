import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { setMultiOpsDeps, showMultiEditDialog, showGroupEditDialog } from '../client/src/ui/multi-operations.js';
import {
  setRowOpsDeps,
  generateRowFormattedContent,
  initRelationFieldsInContainer,
  initFileFieldsInContainer,
  initMergeEditorsInContainer,
  readMergeFieldValue,
  showRowEditDialog,
  showContentBasedOnMode,
  updateRelationFromInput,
  cleanupNestedRelationInstances,
  flushActiveEditors,
  validateSubRelationData,
  showUnsavedChangesDialog,
} from '../client/src/ui/row-operations.js';
import { relationInstances, registerRelation } from '../client/src/core/state.js';

function resolveAttColumns(columns) {
  const names = Object.keys(columns || {});
  const types = names.map((n) => {
    const c = columns[n];
    if (typeof c === 'string') return c;
    return Array.isArray(c?.attribute_kind) ? c.attribute_kind[0] : (c?.attribute_kind || c?.type || 'string');
  });
  const atts = names.map((n) => (typeof columns[n] === 'object' ? columns[n] : null));
  return { names, types, atts };
}

function installDom() {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost' });
  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    HTMLElement: globalThis.HTMLElement,
    Event: globalThis.Event,
    CustomEvent: globalThis.CustomEvent,
    requestAnimationFrame: globalThis.requestAnimationFrame,
  };
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.Node = dom.window.Node;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.Event = dom.window.Event;
  globalThis.CustomEvent = dom.window.CustomEvent;
  globalThis.requestAnimationFrame = (fn) => fn();
  globalThis.window.t = (k) => k;
  globalThis.window.tf = (k, vars = {}) =>
    Object.entries(vars).reduce((acc, [n, v]) => acc.replaceAll(`{${n}}`, String(v)), k);
  globalThis.window.currentLang = 'pt';
  return () => {
    relationInstances.clear();
    dom.window.close();
    Object.entries(prev).forEach(([k, v]) => {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    });
  };
}

function escapeHtml(val) {
  return String(val ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}

function makeSubRelation(name, rows, opts = {}) {
  return {
    pot: 'relation',
    name,
    columns: {
      id: { attribute_kind: ['id'] },
      title: { attribute_kind: ['string'], ...(opts.mandatoryTitle ? { mandatory: true } : {}) },
      qty: { attribute_kind: ['int'] },
    },
    rel_options: { editable: true },
    options: {},
    items: rows.map((r) => [...r]),
  };
}

function buildTwentyScalarPlusTwoSubRelationsFixture(opts = {}) {
  const columns = {
    id: { attribute_kind: ['id'] },
    s1: { attribute_kind: ['string'] },
    s2: { attribute_kind: ['string'] },
    s3: { attribute_kind: ['string'] },
    s4: { attribute_kind: ['string'] },
    s5: { attribute_kind: ['string'] },
    s6: { attribute_kind: ['int'] },
    s7: { attribute_kind: ['int'] },
    s8: { attribute_kind: ['int'] },
    s9: { attribute_kind: ['float'] },
    s10: { attribute_kind: ['float'] },
    s11: { attribute_kind: ['float'] },
    s12: { attribute_kind: ['boolean'] },
    s13: { attribute_kind: ['boolean'] },
    s14: { attribute_kind: ['boolean'] },
    s15: { attribute_kind: ['string'] },
    s16: { attribute_kind: ['string'] },
    s17: { attribute_kind: ['string'] },
    s18: { attribute_kind: ['int'] },
    s19: { attribute_kind: ['float'] },
    s20: { attribute_kind: ['string'] },
    relation1: { attribute_kind: ['relation'] },
    relation2: { attribute_kind: ['relation'] },
  };
  const resolved = resolveAttColumns(columns);
  const makeRow = (id, tag) => [
    id,
    `${tag}-1`, `${tag}-2`, `${tag}-3`, `${tag}-4`, `${tag}-5`,
    id * 10 + 1, id * 10 + 2, id * 10 + 3,
    id + 0.1, id + 0.2, id + 0.3,
    id % 2 === 1, id % 2 === 0, true,
    `${tag}-15`, `${tag}-16`, `${tag}-17`,
    id * 100, id + 0.5, `${tag}-20`,
    makeSubRelation(`rel1_${id}`, [
      [id * 100 + 1, `P${id}-R1-A`, 1],
      [id * 100 + 2, `P${id}-R1-B`, 2],
    ], opts),
    makeSubRelation(`rel2_${id}`, [
      [id * 200 + 1, `P${id}-R2-A`, 10],
      [id * 200 + 2, `P${id}-R2-B`, 20],
    ], opts),
  ];

  const items = [makeRow(1, 'Alpha'), makeRow(2, 'Beta')];
  if (opts.extraParent) items.push(makeRow(3, 'Gamma'));

  const relation = {
    pot: 'relation',
    name: 'ParentWithSubRelations',
    columns,
    rel_options: {
      editable: true,
      label_field_top_down: true,
      single_item_mode: opts.singleItemMode || 'right',
    },
    options: {},
    items,
  };

  const root = document.createElement('div');
  root.className = 'relation-instance';
  root.innerHTML = `
    <div class="json-section"><textarea class="relation-json"></textarea></div>
    <div class="relation-flex-wrapper">
      <div class="relation-main-panel"></div>
      <div class="relation-detail-panel"></div>
    </div>
  `;
  document.body.appendChild(root);

  const st = {
    uid: 'parent_uid_1',
    container: root,
    relation,
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    options: relation.options,
    rel_options: relation.rel_options,
  };
  return { st, root };
}

let nestedCounter = 0;

function createMockNestedRelationInstance(container, relationData, options = {}) {
  const uid = `nested_${++nestedCounter}`;
  const resolved = resolveAttColumns(relationData.columns || {});
  const inst = {
    uid,
    container,
    relation: relationData,
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    rel_options: relationData.rel_options || { editable: true },
    options: relationData.options || {},
    _initOptions: options,
  };
  relationInstances.set(uid, inst);
  registerRelation(inst);
  container.classList.add('relation-instance', `relation_${uid}`);
  container._relationInstance = inst;
  container.dataset.relationUid = uid;

  const renderNested = () => {
    const rowsHtml = (relationData.items || []).map((row, rIdx) => {
      const cellsHtml = inst.columnNames.map((colName, cIdx) => {
        const type = inst.columnTypes[cIdx];
        const val = row[cIdx];
        if (type === 'id') {
          return `<td data-col="${cIdx}">${escapeHtml(val)}</td>`;
        }
        return `<td data-col="${cIdx}"><input class="relation-input" data-row="${rIdx}" data-col="${cIdx}" data-sub-col="${colName}" value="${escapeHtml(val ?? '')}"></td>`;
      }).join('');
      return `<tr data-row-idx="${rIdx}">${cellsHtml}</tr>`;
    }).join('');
    container.innerHTML = `<div class="table-container"><table class="relation-table"><tbody>${rowsHtml}</tbody></table></div>`;
    const tableContainer = container.querySelector('.table-container');
    tableContainer.addEventListener('change', (e) => {
      if (e.target.matches('.relation-input, .relation-textarea, .relation-select')) {
        updateRelationFromInput(e.target, inst);
      }
    });
  };
  renderNested();
  return inst;
}

function wireFullHarness(st, selectedSet) {
  const calls = { renders: 0, outputs: 0, jsonUpdates: 0, toasts: [], logs: [], toastSnapshots: [] };
  const getAtt = (s, colIdx) => s.columnAtts?.[colIdx] || null;
  const getAttDisplayName = (s, colIdx) => s.columnNames?.[colIdx] || '';
  const el = (sel, s) => (s?.container || st.container)?.querySelector(sel) || null;

  const outputRelationState = (s = st) => {
    calls.outputs++;
    const ta = el('.json-section .relation-json', s);
    if (ta) ta.value = JSON.stringify(s.relation, null, 2);
  };
  const updateJsonOutput = (s = st) => {
    calls.jsonUpdates++;
    const ta = el('.json-section .relation-json', s);
    if (ta) ta.value = JSON.stringify(s.relation, null, 2);
    outputRelationState(s);
  };
  const renderTable = () => { calls.renders++; };
  const showToast = (message, type = 'info') => {
    calls.toasts.push({ message, type });
    calls.toastSnapshots.push({
      type,
      modelCopy: JSON.parse(JSON.stringify(st.relation.items)),
      jsonValue: el('.json-section .relation-json', st)?.value || '',
    });
  };

  const createEditInputHtml = (type, value, colIdx) => {
    if (type === 'boolean') {
      return `<input type="checkbox" class="edit-input" data-col="${colIdx}" ${value ? 'checked' : ''}>`;
    }
    return `<input type="text" class="edit-input" data-col="${colIdx}" value="${escapeHtml(value ?? '')}">`;
  };

  setRowOpsDeps({
    el,
    t: (k) => k,
    tf: (k, v = {}) => Object.entries(v).reduce((a, [n, val]) => a.replaceAll(`{${n}}`, String(val)), k),
    escapeHtml,
    getAtt,
    resolveAttColumns,
    getAttDisplayName,
    isAttObject: (a) => Boolean(a && typeof a === 'object'),
    getColumnOptions: () => ({}),
    getRowId: (s, row) => row?.[0],
    renderTable,
    outputRelationState,
    updateJsonOutput,
    showToast,
    closeAllMenus: () => {},
    closeChildDialogs: () => {},
    isCardinalityMaxReached: () => false,
    initRelationInstance: createMockNestedRelationInstance,
    createEditInputHtml,
    createInputForType: () => document.createElement('span'),
    clearDerivedCache: () => {},
    logOperation: (_s, entry) => calls.logs.push(entry),
    getDetailPanel: (s) => (s?.container || st.container)?.querySelector('.relation-detail-panel') || null,
    updateDetailPanelState: (s) => {
      const dp = (s?.container || st.container)?.querySelector('.relation-detail-panel');
      const wrap = (s?.container || st.container)?.querySelector('.relation-flex-wrapper');
      if (wrap && dp) wrap.classList.toggle('has-detail', dp.children.length > 0);
    },
    isMultiBehavior: () => false,
    formatValueForViewDisplay: (v) => escapeHtml(v ?? ''),
    formatCellValue: (v) => String(v ?? ''),
  });

  setMultiOpsDeps({
    state: st,
    el,
    t: (k) => k,
    tf: (k, v = {}) => Object.entries(v).reduce((a, [n, val]) => a.replaceAll(`{${n}}`, String(val)), k),
    escapeHtml,
    getAtt,
    resolveAttColumns,
    getAttDisplayName,
    getRowId: (s, row) => row?.[0],
    getSelectedRows: () => selectedSet,
    getSortedIndices: () => st.relation.items.map((_, i) => i),
    getCurrentPageIndices: () => st.relation.items.map((_, i) => i),
    isCardinalityMaxReached: () => false,
    showToast,
    showConfirmDialog: (message, onConfirm) => {
      calls.confirms = calls.confirms || [];
      calls.confirms.push({ message, onConfirm });
    },
    renderTable,
    outputRelationState,
    updateJsonOutput,
    clearDerivedCache: () => {},
    showContentBasedOnMode,
    generateRowFormattedContent,
    initRelationFieldsInContainer,
    initFileFieldsInContainer,
    initMergeEditorsInContainer,
    readMergeFieldValue,
    createEditInputHtml,
    initAccordionSelectsInContainer: () => {},
    initColorEditorsInContainer: () => {},
    isMultiBehavior: () => false,
    formatCellValue: (v) => String(v ?? ''),
    logOperation: (_s, entry) => calls.logs.push(entry),
    closeAllMenus: () => {},
    cleanupNestedRelationInstances,
    flushActiveEditors,
    validateSubRelationData,
    showUnsavedChangesDialog,
  });

  return calls;
}

function tick() {
  return new Promise((r) => setTimeout(r, 0));
}

test('Multi-Edit covers all 4 crossings (2 parents × relation1/relation2), Tab & direct Save, JSON sync, reopen, and 20 scalar columns', async () => {
  const restore = installDom();
  try {
    const { st, root } = buildTwentyScalarPlusTwoSubRelationsFixture();
    const selected = new Set([0, 1]);
    const calls = wireFullHarness(st, selected);

    const rel1Idx = st.columnNames.indexOf('relation1');
    const rel2Idx = st.columnNames.indexOf('relation2');

    showMultiEditDialog(st);
    await tick();

    const panels = [...document.querySelectorAll('.multi-panel')];
    assert.equal(panels.length, 2);

    // Edit all 20 scalar columns on parent 0 with distinct values
    for (let c = 1; c <= 20; c++) {
      const type = st.columnTypes[c];
      const inp = panels[0].querySelector(`[data-field-col="${c}"] input[data-col="${c}"]`);
      assert.ok(inp, `scalar input col ${c} (${st.columnNames[c]}) must exist`);
      if (type === 'boolean') inp.checked = !inp.checked;
      else if (type === 'int') inp.value = String(500 + c);
      else if (type === 'float') inp.value = String(100 + c + 0.25);
      else inp.value = `ScalarEdited-${c}`;
    }

    // Crossing 1: Parent 0 × relation1 (Tab / change)
    const p0r1 = panels[0].querySelector(`.row-field-relation-container[data-col="${rel1Idx}"] input[data-row="0"][data-col="1"]`);
    p0r1.value = 'P1-R1-A-TAB';
    p0r1.dispatchEvent(new window.Event('change', { bubbles: true }));
    const p0r1Qty = panels[0].querySelector(`.row-field-relation-container[data-col="${rel1Idx}"] input[data-row="1"][data-col="2"]`);
    p0r1Qty.value = '11';
    p0r1Qty.dispatchEvent(new window.Event('change', { bubbles: true }));

    // Crossing 2: Parent 0 × relation2 (Tab / change)
    const p0r2 = panels[0].querySelector(`.row-field-relation-container[data-col="${rel2Idx}"] input[data-row="0"][data-col="1"]`);
    p0r2.value = 'P1-R2-A-TAB';
    p0r2.dispatchEvent(new window.Event('change', { bubbles: true }));

    // Crossing 3: Parent 1 × relation1 (Tab / change)
    const p1r1 = panels[1].querySelector(`.row-field-relation-container[data-col="${rel1Idx}"] input[data-row="1"][data-col="1"]`);
    p1r1.value = 'P2-R1-B-TAB';
    p1r1.dispatchEvent(new window.Event('change', { bubbles: true }));

    // Crossing 4: Parent 1 × relation2 (direct click on Save WITHOUT Tab/change)
    const p1r2 = panels[1].querySelector(`.row-field-relation-container[data-col="${rel2Idx}"] input[data-row="1"][data-col="1"]`);
    p1r2.focus();
    p1r2.value = 'P2-R2-B-DIRECT-CLICK';

    document.querySelector('.mp-save-all').click();

    // Success toast emitted ONLY AFTER model & JSON were updated
    assert.equal(calls.toasts.at(-1).type, 'success');
    const toastSnap = calls.toastSnapshots.at(-1);
    assert.equal(toastSnap.modelCopy[0][rel1Idx].items[0][1], 'P1-R1-A-TAB');
    assert.equal(toastSnap.modelCopy[1][rel2Idx].items[1][1], 'P2-R2-B-DIRECT-CLICK');

    // Verify IDs, values, and row order across all 4 crossings
    assert.deepEqual(st.relation.items.map((r) => r[0]), [1, 2]);
    assert.deepEqual(st.relation.items[0][rel1Idx].items, [
      [101, 'P1-R1-A-TAB', 1],
      [102, 'P1-R1-B', 11],
    ]);
    assert.deepEqual(st.relation.items[0][rel2Idx].items, [
      [201, 'P1-R2-A-TAB', 10],
      [202, 'P1-R2-B', 20],
    ]);
    assert.deepEqual(st.relation.items[1][rel1Idx].items, [
      [201, 'P2-R1-A', 1],
      [202, 'P2-R1-B-TAB', 2],
    ]);
    assert.deepEqual(st.relation.items[1][rel2Idx].items, [
      [401, 'P2-R2-A', 10],
      [402, 'P2-R2-B-DIRECT-CLICK', 20],
    ]);

    // Verify all 20 scalar columns on parent 0 saved without regression
    for (let c = 1; c <= 20; c++) {
      const type = st.columnTypes[c];
      if (type === 'int') assert.equal(st.relation.items[0][c], 500 + c);
      else if (type === 'float') assert.equal(st.relation.items[0][c], 100 + c + 0.25);
      else if (type === 'string') assert.equal(st.relation.items[0][c], `ScalarEdited-${c}`);
      else if (type === 'boolean') assert.equal(typeof st.relation.items[0][c], 'boolean');
    }

    // Verify full JSON output matches model
    const parsedJson = JSON.parse(root.querySelector('.relation-json').value);
    assert.equal(parsedJson.items[0][rel1Idx].items[0][1], 'P1-R1-A-TAB');
    assert.equal(parsedJson.items[0][rel2Idx].items[0][1], 'P1-R2-A-TAB');
    assert.equal(parsedJson.items[1][rel1Idx].items[1][1], 'P2-R1-B-TAB');
    assert.equal(parsedJson.items[1][rel2Idx].items[1][1], 'P2-R2-B-DIRECT-CLICK');

    // No leaked nested instances after save/close
    assert.equal(relationInstances.size, 0);

    // Reopen Multi-Edit and verify updated sub-relation values appear in DOM
    showMultiEditDialog(st);
    await tick();
    const reopenedPanels = [...document.querySelectorAll('.multi-panel')];
    assert.equal(
      reopenedPanels[0].querySelector(`.row-field-relation-container[data-col="${rel1Idx}"] input[data-row="0"][data-col="1"]`).value,
      'P1-R1-A-TAB',
    );
    assert.equal(
      reopenedPanels[1].querySelector(`.row-field-relation-container[data-col="${rel2Idx}"] input[data-row="1"][data-col="1"]`).value,
      'P2-R2-B-DIRECT-CLICK',
    );
  } finally {
    restore();
  }
});

test('Multi-Edit pagination and panel-count changes preserve scalar & sub-relation drafts with zero leaked nested instances', async () => {
  const restore = installDom();
  try {
    const { st } = buildTwentyScalarPlusTwoSubRelationsFixture({ extraParent: true });
    const selected = new Set([0, 1, 2]);
    wireFullHarness(st, selected);

    const rel1Idx = st.columnNames.indexOf('relation1');
    const rel2Idx = st.columnNames.indexOf('relation2');

    showMultiEditDialog(st);
    await tick();

    // 2 panels × 2 sub-relations = 4 active nested instances
    assert.equal(relationInstances.size, 4);

    // Edit parent 0 scalar + relation1 (without firing change!)
    let panels = [...document.querySelectorAll('.multi-panel')];
    panels[0].querySelector('[data-field-col="1"] input').value = 'Alpha-Draft';
    panels[0].querySelector(`.row-field-relation-container[data-col="${rel1Idx}"] input[data-row="0"][data-col="1"]`).value = 'P1-R1-PAGINATED';

    // Switch to 1 panel
    const panelCount = document.querySelector('.mp-panel-count');
    panelCount.value = '1';
    panelCount.dispatchEvent(new window.Event('change', { bubbles: true }));
    // Only 1 panel visible -> 2 nested instances, old 4 cleaned up!
    assert.equal(relationInstances.size, 2);

    // Paginate to parent 1 and edit relation2
    document.querySelector('.mp-next').click();
    assert.equal(relationInstances.size, 2);
    panels = [...document.querySelectorAll('.multi-panel')];
    assert.equal(Number(panels[0].dataset.rowIdx), 1);
    panels[0].querySelector(`.row-field-relation-container[data-col="${rel2Idx}"] input[data-row="0"][data-col="1"]`).value = 'P2-R2-PAGINATED';

    // Paginate back to parent 0 and verify drafts persisted
    document.querySelector('.mp-prev').click();
    assert.equal(relationInstances.size, 2);
    panels = [...document.querySelectorAll('.multi-panel')];
    assert.equal(Number(panels[0].dataset.rowIdx), 0);
    assert.equal(panels[0].querySelector('[data-field-col="1"] input').value, 'Alpha-Draft');
    assert.equal(
      panels[0].querySelector(`.row-field-relation-container[data-col="${rel1Idx}"] input[data-row="0"][data-col="1"]`).value,
      'P1-R1-PAGINATED',
    );

    // Save from single-panel view -> commits BOTH parent 0 and off-screen parent 1!
    document.querySelector('.mp-save-all').click();
    assert.equal(st.relation.items[0][1], 'Alpha-Draft');
    assert.equal(st.relation.items[0][rel1Idx].items[0][1], 'P1-R1-PAGINATED');
    assert.equal(st.relation.items[1][rel2Idx].items[0][1], 'P2-R2-PAGINATED');
    assert.equal(relationInstances.size, 0);
  } finally {
    restore();
  }
});

test('Multi-Edit rejects entire batch when a sub-relation row in panel 2 is invalid, keeps original intact, and focuses invalid cell', async () => {
  const restore = installDom();
  try {
    const { st } = buildTwentyScalarPlusTwoSubRelationsFixture({ mandatoryTitle: true });
    const selected = new Set([0, 1]);
    const calls = wireFullHarness(st, selected);

    const rel1Idx = st.columnNames.indexOf('relation1');
    const rel2Idx = st.columnNames.indexOf('relation2');
    const originalSnapshot = JSON.parse(JSON.stringify(st.relation.items));

    showMultiEditDialog(st);
    await tick();

    const panels = [...document.querySelectorAll('.multi-panel')];

    // Valid edit on panel 0 relation1
    panels[0].querySelector(`.row-field-relation-container[data-col="${rel1Idx}"] input[data-row="0"][data-col="1"]`).value = 'P1-R1-VALID';

    // Invalid edit on panel 1 relation2 (empty mandatory title + invalid int qty)
    const badTitleInput = panels[1].querySelector(`.row-field-relation-container[data-col="${rel2Idx}"] input[data-row="1"][data-col="1"]`);
    badTitleInput.value = '';
    const badQtyInput = panels[1].querySelector(`.row-field-relation-container[data-col="${rel2Idx}"] input[data-row="1"][data-col="2"]`);
    badQtyInput.value = 'not-an-int';

    document.querySelector('.mp-save-all').click();

    // Dialog stays open, error toast shown (no success toast), original model 100% intact
    assert.ok(document.querySelector('.multi-panel'), 'dialog must remain open on validation error');
    assert.equal(calls.toasts.at(-1).type, 'error');
    assert.equal(calls.toasts.some((t) => t.type === 'success'), false);
    assert.deepEqual(st.relation.items, originalSnapshot);
    assert.equal(calls.renders, 0);

    // Invalid cell in panel 2 is marked and focused
    assert.ok(badQtyInput.classList.contains('sub-cell-invalid'));
    assert.equal(document.activeElement, badQtyInput);

    // Fix invalid cells in panel 2 and save -> whole batch succeeds!
    badTitleInput.value = 'P2-R2-FIXED';
    badQtyInput.value = '42';
    document.querySelector('.mp-save-all').click();

    assert.equal(calls.toasts.at(-1).type, 'success');
    assert.equal(st.relation.items[0][rel1Idx].items[0][1], 'P1-R1-VALID');
    assert.equal(st.relation.items[1][rel2Idx].items[1][1], 'P2-R2-FIXED');
    assert.equal(st.relation.items[1][rel2Idx].items[1][2], 42);
  } finally {
    restore();
  }
});

test('Simple Edit and Multi-Edit close guard offers Save, Discard, and Continue in both detail-panel and popup modes', async () => {
  const restore = installDom();
  try {
    // 1. Simple Edit in detail-panel mode: clean close shows NO prompt
    const { st } = buildTwentyScalarPlusTwoSubRelationsFixture({ singleItemMode: 'right' });
    wireFullHarness(st, new Set([0, 1]));
    const rel1Idx = st.columnNames.indexOf('relation1');

    showRowEditDialog(st, 0);
    await tick();
    assert.equal(relationInstances.size, 2);
    document.querySelector('.relation-detail-panel .close-panel').click();
    assert.equal(document.querySelector('[data-testid="unsaved-changes-overlay"]'), null, 'clean close must not prompt');
    assert.equal(relationInstances.size, 0, 'closing cleans up nested instances');

    // 2. Simple Edit in popup mode: dirty close -> Continue -> Discard (model untouched)
    st.rel_options.single_item_mode = 'dialog';
    showRowEditDialog(st, 0);
    await tick();
    const popupRelInput = document.querySelector(`.nested-relation-dialog .row-field-relation-container[data-col="${rel1Idx}"] input[data-row="0"][data-col="1"]`);
    popupRelInput.focus();
    popupRelInput.value = 'UNSAVED-POPUP-EDIT';
    // Live model must remain completely untouched before save
    assert.equal(st.relation.items[0][rel1Idx].items[0][1], 'P1-R1-A');

    // Click Close -> Continue keeps editor open
    document.querySelector('.nested-relation-dialog .close-popup').click();
    let guard = document.querySelector('[data-testid="unsaved-changes-overlay"]');
    assert.ok(guard, 'unsaved guard must appear on popup close');
    guard.querySelector('[data-testid="button-unsaved-continue"]').click();
    assert.ok(document.querySelector('.nested-relation-dialog'), 'Continue keeps dialog open');

    // Click Close -> Discard closes dialog, cleans nested instances, leaves model untouched
    document.querySelector('.nested-relation-dialog .btn-close-dialog').click();
    guard = document.querySelector('[data-testid="unsaved-changes-overlay"]');
    assert.ok(guard);
    guard.querySelector('[data-testid="button-unsaved-discard"]').click();
    assert.equal(document.querySelector('.nested-relation-dialog'), null);
    assert.equal(st.relation.items[0][rel1Idx].items[0][1], 'P1-R1-A');
    assert.equal(relationInstances.size, 0);

    // 3. Multi-Edit dirty close -> Save commits changes and closes
    st.rel_options.single_item_mode = 'right';
    showMultiEditDialog(st);
    await tick();
    const p0Rel1 = document.querySelector(`.multi-panel[data-row-idx="0"] .row-field-relation-container[data-col="${rel1Idx}"] input[data-row="0"][data-col="1"]`);
    p0Rel1.value = 'SAVED-VIA-CLOSE-GUARD';
    document.querySelector('.relation-detail-panel .close-panel').click();
    guard = document.querySelector('[data-testid="unsaved-changes-overlay"]');
    assert.ok(guard, 'Multi-Edit close guard must appear when dirty');
    guard.querySelector('[data-testid="button-unsaved-save"]').click();
    assert.equal(st.relation.items[0][rel1Idx].items[0][1], 'SAVED-VIA-CLOSE-GUARD');
    assert.equal(relationInstances.size, 0);
  } finally {
    restore();
  }
});

test('Group Edit continues to keep sub-relation columns protected', async () => {
  const restore = installDom();
  try {
    const { st } = buildTwentyScalarPlusTwoSubRelationsFixture();
    const selected = new Set([0, 1]);
    wireFullHarness(st, selected);

    const rel1Idx = st.columnNames.indexOf('relation1');
    const rel2Idx = st.columnNames.indexOf('relation2');

    showGroupEditDialog(st);
    await tick();

    assert.equal(document.querySelector(`.ge-field-mode[data-col="${rel1Idx}"]`), null, 'relation1 stays protected in Group Edit');
    assert.equal(document.querySelector(`.ge-field-mode[data-col="${rel2Idx}"]`), null, 'relation2 stays protected in Group Edit');
    assert.ok(document.querySelector('.ge-field-mode[data-col="1"]'), 'scalar columns remain editable in Group Edit');
  } finally {
    restore();
  }
});
