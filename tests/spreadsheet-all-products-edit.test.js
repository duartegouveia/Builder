import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.CustomEvent = dom.window.CustomEvent;
globalThis.Event = dom.window.Event;
globalThis.requestAnimationFrame = () => 0;

// Load real PT translations so assertions verify actual user-facing copy as well as codes.
const fs = await import('node:fs');
const translationsSrc = fs.readFileSync(new URL('../client/src/relation-translations.js', import.meta.url), 'utf8');
const translationsScript = new dom.window.Function(translationsSrc + '; return window.RELATION_TRANSLATIONS || {};');
const RELATION_TRANSLATIONS = translationsScript();

function installPtTranslations() {
  window.currentLang = 'pt';
  window.t = (key) => (RELATION_TRANSLATIONS[key] && RELATION_TRANSLATIONS[key].pt) || key;
  window.tf = (key, params = {}) => {
    let str = window.t(key);
    for (const [k, v] of Object.entries(params)) {
      str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v ?? ''));
    }
    return str;
  };
  globalThis.t = window.t;
  globalThis.tf = window.tf;
}
installPtTranslations();
window.decimalSeparator = ',';
window.thousandsSeparator = '.';

const { ALL_PRODUCTS_JSON } = await import('../client/src/entities_as_json.js');
const { DEFAULT_REL_OPTIONS, mergeRelOptions } = await import('../client/src/core/constants.js');
const {
  configureIntegrityGlobals,
  checkRelationIntegrity
} = await import('../server/validate/harness.js');
const { setTableDeps, renderTable } = await import('../client/src/views/table.js');
const {
  setSpreadsheetDeps,
  renderSpreadsheet,
  unmountSpreadsheet,
  evaluateSpreadsheetCellEditability
} = await import('../client/src/views/spreadsheet.js');
const { setFilteringDeps } = await import('../client/src/core/filtering.js');
const { setSortingDeps } = await import('../client/src/core/sorting.js');
const { setCellEditorDeps, createInputForType } = await import('../client/src/ui/cell-editors.js');
const {
  setRowOpsDeps,
  parseSpreadsheetCellValue,
  createSpreadsheetCellEditor
} = await import('../client/src/ui/row-operations.js');
const { evaluateRow } = await import('../client/src/core/field-validation.js');
const { isAuditAtt, setAuditDeps } = await import('../client/src/core/audit.js');
const { isAssociationAtt } = await import('../client/src/core/associations.js');
const {
  setSpreadsheetEngineDeps,
  evaluateSpreadsheet,
  clearSpreadsheetParserCache
} = await import('../client/src/core/spreadsheet-engine.js');
const {
  getSortedIndices,
  setCurrentView,
  setFilters,
  setQuickSearchText,
  setSortCriteria,
  setSortedIndices
} = await import('../client/src/core/state.js');

const noop = () => {};
let toasts = [];
let rowDialogCalls = [];
let activeCheckPermission = () => true;

function resolveColumnType(att) {
  const kinds = Array.isArray(att?.attribute_kind) ? att.attribute_kind : [att?.attribute_kind || 'string'];
  const k = kinds[0] || 'string';
  if (k === 'association') return 'relation';
  if (k === 'derived') return att?.derived?.result_type || 'float';
  return k;
}

function createDisposableAllProductsState({
  relOptionsOverride = {},
  includeExtraProtected = true,
  view = 'spreadsheet'
} = {}) {
  document.body.innerHTML = `
    <div class="relation-container">
      <div class="view-table view-content">
        <div class="relation-table-container"></div>
      </div>
      <div class="view-spreadsheet view-content">
        <div class="spreadsheet-toolbar"></div>
        <div class="spreadsheet-table-container"></div>
      </div>
    </div>
  `;

  const copy = structuredClone(ALL_PRODUCTS_JSON);
  copy.rel_options = mergeRelOptions({ ...copy.rel_options, ...relOptionsOverride });

  // Add calculated field "Dobro" (=G1*2) and optional protected columns for testing.
  copy.columns.Dobro = {
    attribute_kind: ['derived'],
    name: { pt: 'Dobro', en: 'Double' },
    derived: {
      mode: 'spreadsheet',
      formula: '=G1*2',
      result_type: 'float'
    }
  };
  if (includeExtraProtected) {
    copy.rel_options.show_audit = true;
    copy.columns.CreatedByAudit = {
      attribute_kind: ['created_by'],
      name: { pt: 'Criado por', en: 'Created by' }
    };
    copy.columns.LockedCode = {
      attribute_kind: ['string'],
      readonly: true,
      name: { pt: 'Código Bloqueado', en: 'Locked Code' }
    };
  }

  const columnNames = Object.keys(copy.columns);
  const columnAtts = columnNames.map((name) => copy.columns[name]);
  const columnTypes = columnAtts.map(resolveColumnType);

  // Build one fictitious product row with NetUnitPrice = 10.
  const row = columnNames.map((name, idx) => {
    if (name === 'ID') return 101;
    if (name === 'Name') return 'Produto Fictício';
    if (name === 'NetUnitPrice') return 10;
    if (name === 'Dobro') return null;
    if (name === 'CreatedByAudit') return 'system';
    if (name === 'LockedCode') return 'LOCKED-1';
    if (columnTypes[idx] === 'relation') return { pot: 'relation', items: [] };
    if (columnTypes[idx] === 'boolean') return false;
    return null;
  });
  copy.items = [row];
  copy.log = [];

  const container = document.querySelector('.relation-container');
  const root = container.querySelector('.view-spreadsheet');

  const st = {
    container,
    columnNames,
    columnTypes,
    columnAtts,
    _visibleColumns: columnNames.map((_, i) => i),
    relation: copy,
    rel_options: copy.rel_options,
    schemaErrorsByColumn: {}
  };

  setCurrentView(st, view);
  setFilters(st, {});
  setQuickSearchText(st, '');
  setSortCriteria(st, []);
  setSortedIndices(st, [0]);

  const evalDerived = (state, rowIdx, colIdx) => {
    const att = state.columnAtts[colIdx];
    if (!att?.derived) return null;
    return evaluateSpreadsheet(state, rowIdx, colIdx, att.derived);
  };

  setCellEditorDeps({
    getAtt: (state, colIdx) => state.columnAtts?.[colIdx] || null,
    getColumnOptions: () => ({}),
    resolveOptionsForDisplay: (opts) => opts,
    applyAttInputProps: noop,
    wrapWithAttProps: (wrapper) => wrapper
  });
  setRowOpsDeps({
    getAtt: (state, colIdx) => state.columnAtts?.[colIdx] || null,
    getAttDisplayName: (state, colIdx) => state.columnNames[colIdx],
    getColumnOptions: () => ({}),
    getAllEntities: () => ({}),
    createInputForType,
    isAttDateColumn: () => false
  });
  setAuditDeps({
    getAtt: (state, colIdx) => state.columnAtts?.[colIdx] || null,
    t: window.t
  });
  setFilteringDeps({ shouldShowHierarchy: () => false });
  setSortingDeps({
    filterByQuickSearch: (_st, indices) => indices,
    resolveDerivedCell: evalDerived
  });
  setSpreadsheetEngineDeps({
    getSortedIndices: (state) => getSortedIndices(state),
    getVisibleColumnIndices: (state) => state._visibleColumns,
    getGroupByColumns: () => [],
    resolveDerivedCell: evalDerived,
    getAllEntities: () => ({})
  });
  setTableDeps({
    appendDerivedCellInput: (cell, state, rowIdx, colIdx) => {
      const att = state.columnAtts?.[colIdx];
      if (!att?.derived) return false;
      const res = evalDerived(state, rowIdx, colIdx);
      cell.textContent = res && !res.error && res.value != null ? String(res.value) : '';
      cell.classList.add('derived-cell');
      return true;
    },
    applyConditionalFormatting: noop,
    attachTableEventListeners: noop,
    el: (selector) => container.querySelector(selector),
    getColumnWidth: () => 0,
    getCurrentPageIndices: (state) => getSortedIndices(state),
    getSortIndicator: () => '',
    getVisibleColumnIndices: (state) => state._visibleColumns,
    renderGroupByPanel: noop,
    renderPagination: noop,
    reorderRowByDragDrop: noop,
    setupResizeHandle: noop,
    shouldShowHierarchy: () => false,
    syncFooterColumnWidths: noop,
    updateHeaderCheckbox: noop
  });
  setSpreadsheetDeps({
    getVisibleColumnIndices: (state) => state._visibleColumns,
    getAtt: (state, colIdx) => state.columnAtts?.[colIdx] || null,
    getAttDisplayName: (state, colIdx) => state.columnNames[colIdx],
    resolveDerivedCell: evalDerived,
    isDerivedColumn: (state, colIdx) => !!state.columnAtts?.[colIdx]?.derived,
    isAssociationAtt,
    isAuditAtt,
    evaluateRow,
    parseSpreadsheetCellValue,
    createSpreadsheetCellEditor,
    getAllEntities: () => ({}),
    clearDerivedCache: (state) => clearSpreadsheetParserCache(state),
    stampAuditFields: noop,
    syncAssociationDraftChanges: noop,
    checkPermission: (...args) => activeCheckPermission(...args),
    showToast: (message, type) => toasts.push({ message, type }),
    showRowEditDialog: (state, rowIdx, mode) => rowDialogCalls.push({ state, rowIdx, mode })
  });

  return { st, container, root };
}

function cellByColName(st, root, colName, rowIdx = 0) {
  const colIdx = st.columnNames.indexOf(colName);
  assert.ok(colIdx >= 0, `column ${colName} exists`);
  const td = root.querySelector(`tbody tr[data-row-idx="${rowIdx}"] td[data-col="${colIdx}"]`);
  assert.ok(td, `cell rendered for ${colName}`);
  return { td, colIdx };
}

function selectCell(td) {
  td.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true }));
  return td;
}

function dblclick(target) {
  target.dispatchEvent(new window.MouseEvent('dblclick', { bubbles: true }));
}

function key(target, value, extra = {}) {
  target.dispatchEvent(new window.KeyboardEvent('keydown', { key: value, bubbles: true, ...extra }));
}

function dispatchPaste(target, text) {
  const evt = new window.Event('paste', { bubbles: true, cancelable: true });
  evt.clipboardData = {
    getData: (mime) => (mime === 'text/plain' ? text : '')
  };
  target.dispatchEvent(evt);
  return evt;
}

beforeEach(() => {
  toasts = [];
  rowDialogCalls = [];
  activeCheckPermission = () => true;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  installPtTranslations();
  window.currentUser = 'editor';
  window.decimalSeparator = ',';
  window.thousandsSeparator = '.';
});

test('effective configuration preserves DEFAULT_REL_OPTIONS and Table mode while enabling Spreadsheet inline edit on ALL_PRODUCTS_JSON', () => {
  assert.equal(DEFAULT_REL_OPTIONS.editable, false, 'global default editable remains false');
  assert.equal(DEFAULT_REL_OPTIONS.spreadsheet_editable, false, 'global default spreadsheet_editable is false');
  assert.equal(ALL_PRODUCTS_JSON.rel_options.editable, false, 'ALL_PRODUCTS_JSON editable remains false for Table view');
  assert.equal(ALL_PRODUCTS_JSON.rel_options.spreadsheet_editable, true, 'ALL_PRODUCTS_JSON enables spreadsheet_editable');

  const merged = mergeRelOptions(ALL_PRODUCTS_JSON.rel_options);
  assert.equal(merged.editable, false);
  assert.equal(merged.spreadsheet_editable, true);

  // Integrity check accepts spreadsheet_editable boolean and warns on non-boolean.
  const cleanCopy = structuredClone(ALL_PRODUCTS_JSON);
  configureIntegrityGlobals({ all_product: cleanCopy }, 'pt');
  const cleanReport = checkRelationIntegrity(cleanCopy, 'all_product');
  assert.equal(
    cleanReport.warnings.filter((w) => String(w.msg).includes('spreadsheet_editable')).length,
    0,
    'valid boolean spreadsheet_editable produces no integrity warnings'
  );

  const badCopy = structuredClone(ALL_PRODUCTS_JSON);
  badCopy.rel_options.spreadsheet_editable = 'yes';
  configureIntegrityGlobals({ all_product: badCopy }, 'pt');
  const badReport = checkRelationIntegrity(badCopy, 'all_product');
  assert.ok(
    badReport.warnings.some((w) => String(w.msg).includes('spreadsheet_editable')),
    'non-boolean spreadsheet_editable triggers an integrity warning'
  );

  // Restore jsdom globals for Table rendering check.
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  installPtTranslations();

  // Table view on ALL_PRODUCTS_JSON remains non-inline-editable.
  const { st, container } = createDisposableAllProductsState({ view: 'table', includeExtraProtected: false });
  renderTable(st);
  const priceColIdx = st.columnNames.indexOf('NetUnitPrice');
  const tablePriceTd = container.querySelector(`.view-table tbody tr[data-row-idx="0"] td[data-col="${priceColIdx}"]`);
  assert.ok(tablePriceTd, 'Table view renders NetUnitPrice cell');
  assert.equal(tablePriceTd.querySelector('input,select,textarea'), null, 'Table view does not render inline edit inputs when editable is false');
});

test('authorized profile edits G1 (NetUnitPrice) from 10 to 12,50 and recalculates Dobro to 25; Escape cancels cleanly', () => {
  window.currentUser = 'authorized_user';
  activeCheckPermission = () => true;

  const { st, root } = createDisposableAllProductsState();
  renderSpreadsheet(st);

  const { td: g1, colIdx: priceCol } = cellByColName(st, root, 'NetUnitPrice');
  const { td: dobroTd } = cellByColName(st, root, 'Dobro');
  assert.equal(g1.dataset.a1, 'G1', 'NetUnitPrice is at G1 in ALL_PRODUCTS_JSON');
  assert.equal(dobroTd.textContent, '20', 'initial Dobro is 20 for NetUnitPrice = 10');

  selectCell(g1);
  const reasonEl = root.querySelector('[data-testid="text-ss-readonly-reason"]');
  const editFormBtn = root.querySelector('[data-testid="button-ss-edit-in-form"]');
  assert.ok(reasonEl.classList.contains('ss-hidden'), 'no readonly reason for editable G1');
  assert.ok(editFormBtn.classList.contains('ss-hidden'), 'no Edit in form button when inline edit is available');

  // Edit G1 via F2: 10 -> 12,50
  key(g1, 'F2');
  const input = g1.querySelector('.ss-inline-editor input');
  assert.ok(input, 'F2 opens inline editor on G1');
  input.value = '12,50';
  key(input, 'Enter');

  assert.equal(st.relation.items[0][priceCol], 12.5, 'NetUnitPrice updated to 12.5');
  assert.equal(cellByColName(st, root, 'Dobro').td.textContent, '25', 'Dobro updated to 25');
  const logsAfterEdit = st.relation.log.length;
  assert.equal(logsAfterEdit, 1, 'one inline_edit logged');

  // Cancel an edit on G1 with Escape: price and log remain untouched.
  const g1After = selectCell(cellByColName(st, root, 'NetUnitPrice').td);
  key(g1After, 'F2');
  const cancelInput = g1After.querySelector('.ss-inline-editor input');
  assert.ok(cancelInput);
  cancelInput.value = '99,99';
  key(cancelInput, 'Escape');

  assert.equal(st.relation.items[0][priceCol], 12.5, 'Escape preserves 12.5');
  assert.equal(cellByColName(st, root, 'Dobro').td.textContent, '25', 'Dobro stays 25 after Escape');
  assert.equal(st.relation.log.length, logsAfterEdit, 'Escape creates no history entry');

  // Verify direct typing, double-click, and paste also work for authorized profile.
  const g1ForType = selectCell(cellByColName(st, root, 'NetUnitPrice').td);
  key(g1ForType, '2');
  const typeInput = g1ForType.querySelector('.ss-inline-editor input');
  assert.ok(typeInput);
  typeInput.value = '20';
  key(typeInput, 'Enter');
  assert.equal(st.relation.items[0][priceCol], 20);
  assert.equal(cellByColName(st, root, 'Dobro').td.textContent, '40');

  const g1ForDbl = selectCell(cellByColName(st, root, 'NetUnitPrice').td);
  dblclick(g1ForDbl);
  const dblInput = g1ForDbl.querySelector('.ss-inline-editor input');
  assert.ok(dblInput);
  dblInput.value = '15';
  key(dblInput, 'Enter');
  assert.equal(st.relation.items[0][priceCol], 15);
  assert.equal(cellByColName(st, root, 'Dobro').td.textContent, '30');

  const g1ForPaste = selectCell(cellByColName(st, root, 'NetUnitPrice').td);
  dispatchPaste(g1ForPaste, '12,50');
  assert.equal(st.relation.items[0][priceCol], 12.5);
  assert.equal(cellByColName(st, root, 'Dobro').td.textContent, '25');

  unmountSpreadsheet(st);
});

test('read-only RBAC profile blocks F2, typing, dblclick, and paste on G1, shows permission reason, and hides Edit in form', () => {
  window.currentUser = 'readonly_viewer';
  activeCheckPermission = (resourceType, resourceId, action) => {
    if (resourceType === 'relation' && resourceId === 'all_product' && action === 'update') return false;
    return true;
  };

  const { st, root } = createDisposableAllProductsState();
  renderSpreadsheet(st);

  const { td: g1, colIdx: priceCol } = cellByColName(st, root, 'NetUnitPrice');
  selectCell(g1);

  const formulaInput = root.querySelector('[data-testid="input-ss-formula"]');
  const reasonEl = root.querySelector('[data-testid="text-ss-readonly-reason"]');
  const editFormBtn = root.querySelector('[data-testid="button-ss-edit-in-form"]');

  assert.equal(formulaInput.disabled, true, 'formula bar is disabled for read-only profile');
  assert.equal(reasonEl.classList.contains('ss-hidden'), false, 'permission reason is visible next to formula bar');
  assert.equal(reasonEl.dataset.reasonCode, 'rbac_denied');
  assert.match(reasonEl.textContent, /Sem permissão/i);
  assert.equal(editFormBtn.classList.contains('ss-hidden'), true, 'Edit in form button is hidden for read-only profile');

  // F2
  key(g1, 'F2');
  assert.equal(g1.querySelector('.ss-inline-editor'), null);
  assert.equal(st.relation.items[0][priceCol], 10);

  // Direct typing
  key(g1, '9');
  assert.equal(g1.querySelector('.ss-inline-editor'), null);
  assert.equal(st.relation.items[0][priceCol], 10);

  // Double-click
  dblclick(g1);
  assert.equal(g1.querySelector('.ss-inline-editor'), null);
  assert.equal(st.relation.items[0][priceCol], 10);

  // Paste
  dispatchPaste(g1, '12,50');
  assert.equal(st.relation.items[0][priceCol], 10);

  assert.equal(cellByColName(st, root, 'Dobro').td.textContent, '20');
  assert.equal(rowDialogCalls.length, 0, 'read-only profile never opens row edit dialog');
  assert.equal(st.relation.log.length, 0, 'read-only profile logs no operations');

  unmountSpreadsheet(st);
});

test('protected categories (ID, audit, calculated/derived, readonly) stay non-editable and show their reason in both profiles', () => {
  const profiles = [
    { name: 'authorized', user: 'editor', perm: () => true },
    { name: 'readonly', user: 'viewer', perm: (_t, _id, action) => action !== 'update' }
  ];

  const protectedCases = [
    { colName: 'ID', expectedCode: 'id', expectedPattern: /ID/i, initial: 101 },
    { colName: 'CreatedByAudit', expectedCode: 'audit', expectedPattern: /auditoria/i, initial: 'system', isAuditCell: true },
    { colName: 'Dobro', expectedCode: 'derived', expectedPattern: /calculados/i, initial: null },
    { colName: 'LockedCode', expectedCode: 'readonly_attribute', expectedPattern: /só de leitura/i, initial: 'LOCKED-1' }
  ];

  for (const profile of profiles) {
    window.currentUser = profile.user;
    activeCheckPermission = profile.perm;
    const { st, root } = createDisposableAllProductsState();
    renderSpreadsheet(st);

    for (const c of protectedCases) {
      const colIdx = st.columnNames.indexOf(c.colName);
      assert.ok(colIdx >= 0, `column ${c.colName} exists`);

      // Verify shared evaluator directly for every protected category.
      const evalRes = evaluateSpreadsheetCellEditability(st, colIdx);
      assert.equal(evalRes.canEditInline, false, `${profile.name}/${c.colName}: evaluator blocks inline`);
      assert.equal(evalRes.canEditInForm, false, `${profile.name}/${c.colName}: evaluator blocks form edit`);
      assert.equal(evalRes.code, c.expectedCode, `${profile.name}/${c.colName}: evaluator code`);

      const td = c.isAuditCell
        ? root.querySelector('tbody tr[data-row-idx="0"] td.relation-td-audit')
        : cellByColName(st, root, c.colName).td;
      assert.ok(td, `${profile.name}/${c.colName}: cell rendered`);
      selectCell(td);

      const reasonEl = root.querySelector('[data-testid="text-ss-readonly-reason"]');
      const editFormBtn = root.querySelector('[data-testid="button-ss-edit-in-form"]');
      assert.equal(reasonEl.classList.contains('ss-hidden'), false, `${profile.name}/${c.colName}: reason visible`);
      assert.equal(reasonEl.dataset.reasonCode, c.expectedCode, `${profile.name}/${c.colName}: reason code matches`);
      assert.match(reasonEl.textContent, c.expectedPattern, `${profile.name}/${c.colName}: reason text matches`);
      assert.equal(editFormBtn.classList.contains('ss-hidden'), true, `${profile.name}/${c.colName}: Edit in form hidden`);

      key(td, 'F2');
      key(td, 'x');
      dblclick(td);
      dispatchPaste(td, '999');

      assert.equal(td.querySelector('.ss-inline-editor'), null, `${profile.name}/${c.colName}: no inline editor`);
      assert.equal(st.relation.items[0][colIdx], c.initial, `${profile.name}/${c.colName}: value unchanged`);
    }

    assert.equal(rowDialogCalls.length, 0, `${profile.name}: protected fields never open row dialog`);
    assert.equal(st.relation.log.length, 0, `${profile.name}: protected fields log no operations`);
    unmountSpreadsheet(st);
  }
});

test('inline-disabled relation shows explicit grid-disabled reason and Edit in form button for authorized user', () => {
  window.currentUser = 'authorized_user';
  activeCheckPermission = () => true;

  const { st, root } = createDisposableAllProductsState({
    relOptionsOverride: { editable: false, spreadsheet_editable: false }
  });
  renderSpreadsheet(st);

  const { td: g1, colIdx: priceCol } = cellByColName(st, root, 'NetUnitPrice');
  selectCell(g1);

  const editability = evaluateSpreadsheetCellEditability(st, priceCol);
  assert.equal(editability.canEditInline, false);
  assert.equal(editability.canEditInForm, true);
  assert.equal(editability.code, 'inline_disabled');

  const reasonEl = root.querySelector('[data-testid="text-ss-readonly-reason"]');
  const editFormBtn = root.querySelector('[data-testid="button-ss-edit-in-form"]');
  assert.equal(reasonEl.classList.contains('ss-hidden'), false);
  assert.equal(reasonEl.dataset.reasonCode, 'inline_disabled');
  assert.match(reasonEl.textContent, /Edição direta na grelha desativada/i);
  assert.doesNotMatch(reasonEl.textContent, /relação é só de leitura/i);
  assert.equal(editFormBtn.classList.contains('ss-hidden'), false, 'Edit in form button is shown');
  assert.equal(editFormBtn.textContent.trim(), 'Editar na ficha');

  // Inline interactions do not mutate the cell.
  key(g1, 'F2');
  key(g1, '5');
  dblclick(g1);
  dispatchPaste(g1, '12,50');
  assert.equal(st.relation.items[0][priceCol], 10);
  assert.equal(rowDialogCalls.length, 0);

  // Clicking "Editar na ficha" opens the record edit dialog.
  editFormBtn.click();
  assert.equal(rowDialogCalls.length, 1);
  assert.equal(rowDialogCalls[0].rowIdx, 0);
  assert.equal(rowDialogCalls[0].mode, 'edit');

  unmountSpreadsheet(st);
});
