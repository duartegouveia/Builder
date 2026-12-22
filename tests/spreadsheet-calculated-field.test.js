import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.CustomEvent = dom.window.CustomEvent;
globalThis.requestAnimationFrame = () => 0;

// Load real Portuguese translations so localized messages are exercised too.
window.currentLang = 'pt';
await import('../client/src/relation-translations.js');
globalThis.t = window.t;
globalThis.tf = window.tf;

const { setTableDeps, renderTable } = await import('../client/src/views/table.js');
const { setDerivedCellDeps, appendDerivedCellInput } = await import('../client/src/views/derived-cell.js');
const { setSpreadsheetDeps, renderSpreadsheet } = await import('../client/src/views/spreadsheet.js');
const { setDerivedDeps, resolveDerivedCell, isDerivedColumn, clearDerivedCache, getDerivedConfig } = await import('../client/src/core/derived.js');
const { setSpreadsheetEngineDeps, evaluateSpreadsheet, validateSpreadsheetFormula } = await import('../client/src/core/spreadsheet-engine.js');
const { setStructureDeps, buildDerivedSectionImpl, applyValidatedRowChanges } = await import('../client/src/views/structure.js');
const { setRowOpsDeps, generateRowFormattedContent, showRowEditDialog, showRowNewDialog } = await import('../client/src/ui/row-operations.js');
const { setMultiOpsDeps, showMultiEditDialog, showGroupEditDialog } = await import('../client/src/ui/multi-operations.js');
const { setCellEditorDeps, createInputForType } = await import('../client/src/ui/cell-editors.js');
const { setCurrentView, getSortedIndices, setSortedIndices, setFilteredIndices, setSelectedRows, getSelectedRows, getColumnsVisible, setColumnsVisible } = await import('../client/src/core/state.js');
const { DEFAULT_ATT, DEFAULT_REL_OPTIONS } = await import('../client/src/core/constants.js');
const { escapeHtml, logOperation, getRowId, buildRowRecord } = await import('../client/src/core/utils.js');

const noop = () => {};
let toasts = [];
let cacheClears = 0;
let consumerUpdates = 0;
let addFormulaCalls = 0;

function getAtt(st, colIdx) {
  const a = st.columnAtts && st.columnAtts[colIdx];
  return (a && typeof a === 'object') ? a : null;
}

function getVisibleColumnIndices(st) {
  const cv = getColumnsVisible(st);
  if (cv && Object.keys(cv).length > 0) {
    return Object.keys(cv)
      .map((name) => st.columnNames.indexOf(name))
      .filter((i) => i >= 0);
  }
  return st.columnNames.map((_, i) => i);
}

function resolveColumns(columns) {
  const names = [];
  const types = [];
  const atts = [];
  for (const [k, v] of Object.entries(columns)) {
    names.push(k);
    if (v && typeof v === 'object') {
      const kind = Array.isArray(v.attribute_kind) ? v.attribute_kind[0] : 'string';
      types.push(kind);
      atts.push({ ...DEFAULT_ATT, ...v });
    } else {
      types.push(v);
      atts.push(v);
    }
  }
  return { names, types, atts };
}

function addFormulaColumnHost(st, spec) {
  addFormulaCalls += 1;
  const name = spec.name;
  st.relation.columns[name] = {
    name: { pt: spec.title, en: spec.title },
    attribute_kind: ['derived'],
    derived: { mode: 'spreadsheet', formula: spec.formula, type: spec.type || 'number', options: {} },
    editable: false
  };
  st.relation.items.forEach((row) => row.push(null));
  const resolved = resolveColumns(st.relation.columns);
  st.columnNames = resolved.names;
  st.columnTypes = resolved.types;
  st.columnAtts = resolved.atts;

  const cv = { ...(getColumnsVisible(st) || Object.fromEntries(st.columnNames.filter((c) => c !== name).map((c) => [c, 0]))) };
  const entries = Object.entries(cv).filter(([k]) => k !== name);
  if (spec.position === '__start__') {
    entries.unshift([name, 0]);
  } else if (spec.position && spec.position !== '__end__') {
    const idx = entries.findIndex(([k]) => k === spec.position);
    if (idx >= 0) entries.splice(idx + 1, 0, [name, 0]);
    else entries.push([name, 0]);
  } else {
    entries.push([name, 0]);
  }
  setColumnsVisible(st, Object.fromEntries(entries));
  clearDerivedCache(st);
  cacheClears += 1;
  logOperation(st, { op: 'spreadsheet_add_formula_column', column_created: name });
  consumerUpdates += 1;
  return st.columnNames.indexOf(name);
}

function wireAllDeps() {
  setDerivedDeps({
    all_entities: {},
    getAtt,
    isLookupAtt: () => false,
    evaluateSpreadsheet,
    validateSpreadsheetFormula,
    checkPermission: () => true
  });
  setSpreadsheetEngineDeps({
    getSortedIndices,
    getVisibleColumnIndices,
    getGroupByColumns: () => [],
    resolveDerivedCell,
    getAllEntities: () => ({})
  });
  setCellEditorDeps({
    getAtt,
    getColumnOptions: () => ({}),
    resolveOptionsForDisplay: (o) => o,
    applyAttInputProps: noop,
    wrapWithAttProps: (w) => w
  });
  setDerivedCellDeps({
    resolveDerivedCell,
    createInputForType,
    applyConditionalFormatting: noop,
    setHighlightedRow: noop,
    handleRowOperation: noop
  });
  setTableDeps({
    appendDerivedCellInput,
    applyConditionalFormatting: noop,
    attachTableEventListeners: noop,
    el: (sel, st) => st.container.querySelector(sel),
    getColumnWidth: () => 0,
    getCurrentPageIndices: (st) => getSortedIndices(st),
    getSortIndicator: () => '',
    getVisibleColumnIndices,
    renderGroupByPanel: noop,
    renderPagination: noop,
    reorderRowByDragDrop: noop,
    setupResizeHandle: noop,
    shouldShowHierarchy: () => false,
    syncFooterColumnWidths: noop,
    updateHeaderCheckbox: noop,
    renderGridAfterSearchClear: noop
  });
  setSpreadsheetDeps({
    getVisibleColumnIndices,
    getAtt,
    getAttDisplayName: (st, colIdx) => {
      const a = getAtt(st, colIdx);
      if (a && a.name && typeof a.name === 'object') return a.name.pt || a.name.en || st.columnNames[colIdx];
      return st.columnNames[colIdx];
    },
    resolveDerivedCell,
    isDerivedColumn,
    clearDerivedCache: (st) => { cacheClears += 1; clearDerivedCache(st); },
    showToast: (msg, type) => toasts.push({ msg, type }),
    showRowEditDialog: noop,
    addFormulaColumn: addFormulaColumnHost,
    canAuthorDerived: () => true,
    buildColumnDependencies: noop,
    outputRelationState: () => { consumerUpdates += 1; },
    updateJsonOutput: noop
  });
  setStructureDeps({
    el: (sel, st) => st.container.querySelector(sel),
    elMain: (sel, st) => st.container.querySelector(sel),
    getAtt,
    isAttObject: (v) => !!(v && typeof v === 'object'),
    getAttDisplayName: (st, colIdx) => st.columnNames[colIdx],
    translateKind: (k) => k,
    resolveAttColumns: resolveColumns,
    buildColumnDependencies: noop,
    updateJsonOutput: noop,
    renderTable: () => { consumerUpdates += 1; },
    showToast: (msg, type) => toasts.push({ msg, type }),
    clearDerivedCache: (st) => { cacheClears += 1; clearDerivedCache(st); },
    outputRelationState: () => { consumerUpdates += 1; }
  });
  setRowOpsDeps({
    el: (sel, st) => st.container.querySelector(sel),
    getAtt,
    getAttFullName: (st, colIdx) => st.columnNames[colIdx],
    getAttDisplayName: (st, colIdx) => st.columnNames[colIdx],
    getI18nText: (v) => (typeof v === 'string' ? v : (v?.pt || v?.en || '')),
    renderTable: () => { consumerUpdates += 1; },
    renderSpreadsheet: (st) => { consumerUpdates += 1; renderSpreadsheet(st); },
    getCurrentView: () => 'spreadsheet',
    showToast: (msg, type) => toasts.push({ msg, type }),
    closeAllMenus: noop,
    closeChildDialogs: noop,
    createEditInputHtml: (type, val, colIdx) => `<input type="text" data-col="${colIdx}" value="${val == null ? '' : escapeHtml(String(val))}" />`,
    createInputForType,
    getColumnOptions: () => ({}),
    getMultiBaseType: (tp) => tp,
    isMultiBehavior: () => false,
    outputRelationState: () => { consumerUpdates += 1; },
    updateJsonOutput: noop,
    initLookupDependencyListeners: noop,
    updateSelectSupplementaryOnSave: noop,
    syncCounterpartAssociation: noop,
    showContentBasedOnMode: (st, renderFn, _title, footerHtml) => {
      const wrap = document.createElement('div');
      wrap.className = 'detail-panel-content';
      const body = document.createElement('div');
      body.className = 'detail-panel-body';
      const footer = document.createElement('div');
      footer.className = 'detail-panel-footer';
      footer.innerHTML = footerHtml || '';
      wrap.appendChild(body);
      wrap.appendChild(footer);
      document.body.appendChild(wrap);
      renderFn(body);
      return () => wrap.remove();
    }
  });
  setMultiOpsDeps({
    t: window.t,
    tf: window.tf,
    escapeHtml,
    getAtt,
    getAttDisplayName: (st, colIdx) => st.columnNames[colIdx],
    resolveDerivedCell,
    clearDerivedCache: (st) => { cacheClears += 1; clearDerivedCache(st); },
    renderTable: (st) => { consumerUpdates += 1; renderSpreadsheet(st); },
    showToast: (msg, type) => toasts.push({ msg, type }),
    getSelectedRows,
    getSortedIndices,
    generateRowFormattedContent,
    initRelationFieldsInContainer: noop,
    initFileFieldsInContainer: noop,
    createEditInputHtml: (type, val, colIdx) => `<input type="text" data-col="${colIdx}" value="${val == null ? '' : escapeHtml(String(val))}" />`,
    initAccordionSelectsInContainer: noop,
    initColorEditorsInContainer: noop,
    isMultiBehavior: () => false,
    outputRelationState: () => { consumerUpdates += 1; },
    logOperation,
    getRowId,
    buildRowRecord,
    showContentBasedOnMode: (st, renderFn, _title, footerHtml) => {
      const wrap = document.createElement('div');
      wrap.className = 'detail-panel-content';
      const body = document.createElement('div');
      body.className = 'detail-panel-body';
      const footer = document.createElement('div');
      footer.className = 'detail-panel-footer';
      footer.innerHTML = footerHtml || '';
      wrap.appendChild(body);
      wrap.appendChild(footer);
      document.body.appendChild(wrap);
      renderFn(body);
      return () => wrap.remove();
    }
  });
}

function createFixtureState() {
  document.body.innerHTML = `
    <div id="host">
      <div class="view-spreadsheet">
        <div class="spreadsheet-toolbar"></div>
        <div class="spreadsheet-table-container"></div>
      </div>
      <div class="view-table">
        <div class="table-container"></div>
      </div>
    </div>
  `;
  const container = document.getElementById('host');
  const columns = {
    id: 'id',
    produto: 'string',
    preco: 'number',
    quantidade: 'number'
  };
  const resolved = resolveColumns(columns);
  const st = {
    uid: 'ss-calc-test',
    container,
    relation: {
      name: 'Encomendas',
      columns,
      items: [
        [1, 'Caderno', 10, 2],
        [2, 'Lápis', 2, 0],
        [3, 'Mochila', 30, 3],
        [4, 'Régua', 5, 4]
      ],
      rel_options: { ...DEFAULT_REL_OPTIONS, editable: true }
    },
    rel_options: { ...DEFAULT_REL_OPTIONS, editable: true },
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    operationLog: [],
    options: {}
  };
  setFilteredIndices(st, [0, 1, 2, 3]);
  setSortedIndices(st, [0, 1, 2, 3]);
  setColumnsVisible(st, { id: 0, produto: 0, preco: 0, quantidade: 0 });
  setCurrentView(st, 'spreadsheet');
  return st;
}

beforeEach(() => {
  toasts = [];
  cacheClears = 0;
  consumerUpdates = 0;
  addFormulaCalls = 0;
  wireAllDeps();
});

test('clicking ƒ + opens "Novo campo calculado" with fields by name and up to 3-row preview; Cancel leaves state untouched', () => {
  const st = createFixtureState();
  renderSpreadsheet(st);

  const beforeCols = JSON.stringify(st.relation.columns);
  const beforeItems = JSON.stringify(st.relation.items);
  const beforeVis = JSON.stringify(getColumnsVisible(st));
  const beforeLog = JSON.stringify(st.operationLog);

  const addBtn = st.container.querySelector('[data-testid="button-ss-add-formula"]');
  addBtn.click();

  const dialog = document.querySelector('[data-testid="dialog-ss-new-calc"]');
  assert.ok(dialog, 'dialog should open');
  assert.equal(dialog.querySelector('.ss-calc-dialog-title').textContent, 'Novo campo calculado');
  assert.equal(dialog.querySelector('[data-testid="input-ss-calc-name"]').value, 'formula');
  assert.ok(dialog.querySelector('[data-testid="chip-ss-field-preco"]'), 'available field chip for preco');
  assert.ok(dialog.querySelector('[data-testid="chip-ss-field-quantidade"]'), 'available field chip for quantidade');

  // Click field chips to compose formula and check 3-row preview (out of 4 records).
  const formulaInput = dialog.querySelector('[data-testid="input-ss-calc-formula"]');
  dialog.querySelector('[data-testid="chip-ss-field-preco"]').click();
  formulaInput.value += '*';
  dialog.querySelector('[data-testid="chip-ss-field-quantidade"]').click();
  assert.equal(formulaInput.value, '=preco*quantidade');

  const previewRows = dialog.querySelectorAll('.ss-calc-preview-row');
  assert.equal(previewRows.length, 3, 'preview is capped at 3 records');
  assert.equal(previewRows[0].querySelector('.ss-calc-preview-val').textContent, '20');
  assert.equal(previewRows[1].querySelector('.ss-calc-preview-val').textContent, '0');
  assert.equal(previewRows[2].querySelector('.ss-calc-preview-val').textContent, '90');

  // Cancel -> zero mutations anywhere.
  dialog.querySelector('[data-testid="button-ss-calc-cancel"]').click();
  assert.equal(document.querySelector('[data-testid="dialog-ss-new-calc"]'), null);
  assert.equal(addFormulaCalls, 0);
  assert.equal(JSON.stringify(st.relation.columns), beforeCols);
  assert.equal(JSON.stringify(st.relation.items), beforeItems);
  assert.equal(JSON.stringify(getColumnsVisible(st)), beforeVis);
  assert.equal(JSON.stringify(st.operationLog), beforeLog);
});

test('invalid formulas (empty, unknown ref, cycle, duplicate name, row #DIV/0!) are blocked before saving', () => {
  const st = createFixtureState();
  renderSpreadsheet(st);

  st.container.querySelector('[data-testid="button-ss-add-formula"]').click();
  const dialog = document.querySelector('[data-testid="dialog-ss-new-calc"]');
  const nameInput = dialog.querySelector('[data-testid="input-ss-calc-name"]');
  const titleInput = dialog.querySelector('[data-testid="input-ss-calc-title"]');
  const formulaInput = dialog.querySelector('[data-testid="input-ss-calc-formula"]');
  const confirmBtn = dialog.querySelector('[data-testid="button-ss-calc-confirm"]');
  const errBox = dialog.querySelector('[data-testid="text-ss-calc-errors"]');

  // 1. Empty formula rejected.
  confirmBtn.click();
  assert.equal(addFormulaCalls, 0);
  assert.ok(!errBox.classList.contains('ss-hidden'));

  // 2. Nonexistent field rejected.
  formulaInput.value = '=campo_nao_existe*2';
  formulaInput.dispatchEvent(new dom.window.Event('input'));
  confirmBtn.click();
  assert.equal(addFormulaCalls, 0);
  assert.match(errBox.textContent, /campo_nao_existe/);

  // 3. Direct self-cycle rejected.
  nameInput.value = 'total';
  formulaInput.value = '=total+1';
  formulaInput.dispatchEvent(new dom.window.Event('input'));
  confirmBtn.click();
  assert.equal(addFormulaCalls, 0);
  assert.match(errBox.textContent, /circular/i);

  // 4. Duplicate technical name rejected.
  nameInput.value = 'preco';
  formulaInput.value = '=quantidade*2';
  formulaInput.dispatchEvent(new dom.window.Event('input'));
  confirmBtn.click();
  assert.equal(addFormulaCalls, 0);
  assert.match(errBox.textContent, /preco/);

  // 5. Per-row calculation error (#DIV/0! on record #2) identifies record and field.
  nameInput.value = 'razao';
  titleInput.value = 'Razão';
  formulaInput.value = '=preco/quantidade';
  formulaInput.dispatchEvent(new dom.window.Event('input'));
  confirmBtn.click();
  assert.equal(addFormulaCalls, 0);
  assert.match(errBox.textContent, /#2/);
  assert.match(errBox.textContent, /Razão/);
  assert.match(errBox.textContent, /#DIV\/0!/);

  // Still untouched.
  assert.equal(st.columnNames.length, 4);
  assert.equal(st.operationLog.length, 0);
  dialog.querySelector('[data-testid="button-ss-calc-cancel"]').click();
});

test('confirming creates attribute_kind:["derived"] + mode:"spreadsheet" once, keeps row data null, and updates dynamically', () => {
  const st = createFixtureState();
  renderSpreadsheet(st);

  st.container.querySelector('[data-testid="button-ss-add-formula"]').click();
  const dialog = document.querySelector('[data-testid="dialog-ss-new-calc"]');
  dialog.querySelector('[data-testid="input-ss-calc-name"]').value = 'subtotal';
  dialog.querySelector('[data-testid="input-ss-calc-title"]').value = 'Subtotal';
  dialog.querySelector('[data-testid="select-ss-calc-type"]').value = 'number';
  dialog.querySelector('[data-testid="select-ss-calc-position"]').value = 'preco';
  const formulaInput = dialog.querySelector('[data-testid="input-ss-calc-formula"]');
  formulaInput.value = '=preco*quantidade';
  formulaInput.dispatchEvent(new dom.window.Event('input'));
  dialog.querySelector('[data-testid="button-ss-calc-confirm"]').click();

  assert.equal(addFormulaCalls, 1, 'created exactly once');
  assert.equal(document.querySelector('[data-testid="dialog-ss-new-calc"]'), null);

  const def = st.relation.columns.subtotal;
  assert.deepEqual(def.attribute_kind, ['derived']);
  assert.equal(def.derived.mode, 'spreadsheet');
  assert.equal(def.derived.formula, '=preco*quantidade');
  assert.equal(def.derived.type, 'number');

  // Position: inserted right after `preco`.
  assert.deepEqual(Object.keys(getColumnsVisible(st)), ['id', 'produto', 'preco', 'subtotal', 'quantidade']);

  // Computed results are NOT copied into row data!
  const subIdx = st.columnNames.indexOf('subtotal');
  assert.deepEqual(st.relation.items.map((r) => r[subIdx]), [null, null, null, null]);

  // Dynamic calculation via resolveDerivedCell.
  assert.equal(resolveDerivedCell(st, 0, subIdx).value, 20);
  assert.equal(resolveDerivedCell(st, 1, subIdx).value, 0);
  assert.equal(resolveDerivedCell(st, 2, subIdx).value, 90);
  assert.equal(resolveDerivedCell(st, 3, subIdx).value, 20);

  // Mutating a source value recomputes dynamically without touching stored derived slot.
  st.relation.items[1][3] = 5; // quantidade = 5 for Lápis (preco=2) -> 10
  clearDerivedCache(st);
  assert.equal(resolveDerivedCell(st, 1, subIdx).value, 10);
  assert.equal(st.relation.items[1][subIdx], null);
});

test('formula bar shows scope warning, rejects invalid edit, and commits valid edit with cache clear', () => {
  const st = createFixtureState();
  addFormulaColumnHost(st, { name: 'subtotal', title: 'Subtotal', type: 'number', formula: '=preco*quantidade', position: '__end__' });
  renderSpreadsheet(st);

  const subIdx = st.columnNames.indexOf('subtotal');
  const cell = st.container.querySelector(`td.ss-cell[data-col="${subIdx}"]`);
  cell.dispatchEvent(new dom.window.MouseEvent('mousedown', { bubbles: true }));

  const scopeEl = st.container.querySelector('[data-testid="text-ss-formula-scope"]');
  const input = st.container.querySelector('[data-testid="input-ss-formula"]');
  assert.ok(!scopeEl.classList.contains('ss-hidden'), 'scope warning visible on formula column');
  // Formula bar displays current grid letters as representation while the model keeps attribute keys.
  assert.equal(input.value, '=C1*D1');
  assert.equal(st.relation.columns.subtotal.derived.formula, '=preco*quantidade');

  // Invalid formula in bar is rejected without mutating.
  input.value = '=nao_existe+1';
  input.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  assert.equal(st.relation.columns.subtotal.derived.formula, '=preco*quantidade');
  assert.equal(input.getAttribute('aria-invalid'), 'true');

  // Valid formula in bar updates column definition, clears caches, and recomputes.
  const clearsBefore = cacheClears;
  input.value = '=preco*quantidade+1';
  input.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  assert.equal(st.relation.columns.subtotal.derived.formula, '=preco*quantidade+1');
  assert.ok(cacheClears > clearsBefore);
  assert.equal(resolveDerivedCell(st, 0, subIdx).value, 21);
});

test('Structure editor preserves spreadsheet formula, shows scope warning, validates on save, and keeps expression/function intact', () => {
  const st = createFixtureState();
  addFormulaColumnHost(st, { name: 'subtotal', title: 'Subtotal', type: 'number', formula: '=preco*quantidade', position: '__end__' });
  const subIdx = st.columnNames.indexOf('subtotal');

  const editorHost = document.createElement('div');
  const pending = {};
  const ensure = () => {
    if (!pending[subIdx]) pending[subIdx] = { att: JSON.parse(JSON.stringify(st.columnAtts[subIdx])) };
  };
  const makeSection = (title, _open, buildFn) => {
    const sec = document.createElement('div');
    buildFn(sec);
    return sec;
  };
  const makeField = (parent, label, kind, val, onChange) => {
    const wrap = document.createElement('div');
    if (kind === 'select') {
      const sel = document.createElement('select');
      const [cur, opts] = val;
      opts.forEach((o) => {
        const opt = document.createElement('option');
        opt.value = o;
        opt.textContent = o;
        if (o === cur) opt.selected = true;
        sel.appendChild(opt);
      });
      sel.addEventListener('change', () => onChange(sel.value));
      wrap.appendChild(sel);
    } else if (kind === 'checkbox') {
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!val;
      cb.addEventListener('change', () => onChange(cb.checked));
      wrap.appendChild(cb);
    }
    parent.appendChild(wrap);
  };

  buildDerivedSectionImpl(editorHost, st.columnAtts[subIdx], subIdx, pending, ensure, noop, { st, makeSection, makeField });

  // Scope warning is rendered.
  assert.ok(editorHost.querySelector('[data-testid="text-structure-derived-scope"]'));
  // Textarea contains the existing spreadsheet formula.
  const ta = editorHost.querySelector('textarea');
  assert.equal(ta.value, '=preco*quantidade');

  // Edit formula to an invalid one -> blocked by applyValidatedRowChanges.
  ta.value = '=fantasma*2';
  ta.dispatchEvent(new dom.window.Event('input'));
  assert.equal(pending[subIdx].att.derived.formula, '=fantasma*2');
  const structureRows = st.columnNames.map((name, i) => ({ name, att: st.columnAtts[i] }));
  const blocked = applyValidatedRowChanges(st, structureRows, subIdx, pending[subIdx]);
  assert.equal(blocked.applied, false);
  assert.equal(st.relation.columns.subtotal.derived.formula, '=preco*quantidade');

  // Edit formula to a valid one -> saved and preserved!
  ta.value = '=preco*quantidade*2';
  ta.dispatchEvent(new dom.window.Event('input'));
  const saved = applyValidatedRowChanges(st, structureRows, subIdx, pending[subIdx]);
  assert.equal(saved.applied, true);
  assert.equal(st.relation.columns.subtotal.derived.formula, '=preco*quantidade*2');
  assert.equal(resolveDerivedCell(st, 0, subIdx).value, 40);
});

test('row forms and batch editing block editing derived values and clear caches on valid source edits', async () => {
  const st = createFixtureState();
  addFormulaColumnHost(st, { name: 'subtotal', title: 'Subtotal', type: 'number', formula: '=preco*quantidade', position: '__end__' });
  const subIdx = st.columnNames.indexOf('subtotal');

  // 1. generateRowFormattedContent in edit mode renders derived field as read-only (no input[data-col]).
  const editHtml = generateRowFormattedContent(st, st.relation.items[0], 'edit');
  const tmp = document.createElement('div');
  tmp.innerHTML = editHtml;
  assert.equal(tmp.querySelector(`input[data-col="${subIdx}"]`), null, 'derived column has no editable input');
  const derivedBox = tmp.querySelector(`[data-derived-col="${subIdx}"]`);
  assert.ok(derivedBox, 'derived column renders read-only container');
  assert.match(derivedBox.textContent, /20/);

  // 2. showRowEditDialog: tampering a derived input in DOM is rejected at save time; valid source edit clears cache.
  showRowEditDialog(st, 0);
  await new Promise((r) => setTimeout(r, 10));
  const panel = document.querySelector('.detail-panel-content, .nested-relation-dialog');
  assert.ok(panel, 'row edit dialog rendered');
  const panelBody = panel.querySelector('.detail-panel-body, .popup-content-body, .filter-dialog-body') || panel;
  const fakeInput = document.createElement('input');
  fakeInput.dataset.col = String(subIdx);
  fakeInput.value = '999';
  panelBody.appendChild(fakeInput);
  panel.querySelector('.save-record').click();
  assert.equal(st.relation.items[0][subIdx], null, 'tampered derived value is rejected');
  assert.ok(toasts.some((x) => x.type === 'error'));

  // Remove tampered input, edit `preco` from 10 -> 15, save.
  fakeInput.remove();
  const precoInput = panel.querySelector('input[data-col="2"]');
  precoInput.value = '15';
  panel.querySelector('.save-record').click();
  assert.equal(st.relation.items[0][2], '15');
  assert.equal(st.relation.items[0][subIdx], null, 'derived slot remains null');
  assert.equal(resolveDerivedCell(st, 0, subIdx).value, 30, 'recomputed dynamically to 15*2');

  // 3. showGroupEditDialog: derived column has no .ge-field-mode selector, and tampered mode is blocked at save.
  document.querySelectorAll('.detail-panel-content, .nested-relation-dialog').forEach((n) => n.remove());
  setSelectedRows(st, new Set([0, 2]));
  showGroupEditDialog(st);
  await new Promise((r) => setTimeout(r, 10));
  const gePanel = document.querySelector('.detail-panel-content');
  assert.equal(gePanel.querySelector(`.ge-field-mode[data-col="${subIdx}"]`), null, 'group edit does not expose mode selector for derived column');
  // Histogram displays dynamic computed values (30 and 90), not (null).
  const hist = gePanel.querySelector(`.ge-field-histogram[data-col="${subIdx}"]`);
  assert.match(hist.textContent, /30/);
  assert.match(hist.textContent, /90/);

  // Tamper a .ge-field-mode for derived col -> save-time guard rejects it.
  const tamperedMode = document.createElement('select');
  tamperedMode.className = 'ge-field-mode';
  tamperedMode.dataset.col = String(subIdx);
  tamperedMode.innerHTML = '<option value="set" selected>set</option>';
  gePanel.querySelector('.detail-panel-body').appendChild(tamperedMode);
  gePanel.querySelector('.ge-save-all').click();
  assert.equal(st.relation.items[0][subIdx], null);
  assert.equal(st.relation.items[2][subIdx], null);
  gePanel.remove();
});
