import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!doctype html><html><body></body></html>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.CustomEvent = dom.window.CustomEvent;
globalThis.requestAnimationFrame = () => 0;

window.currentLang = 'pt';
await import('../client/src/relation-translations.js');
globalThis.t = window.t;
globalThis.tf = window.tf;

const { setTableDeps } = await import('../client/src/views/table.js');
const { setDerivedCellDeps, appendDerivedCellInput } = await import('../client/src/views/derived-cell.js');
const { setSpreadsheetDeps, renderSpreadsheet } = await import('../client/src/views/spreadsheet.js');
const {
  setDerivedDeps,
  resolveDerivedCell,
  isDerivedColumn,
  clearDerivedCache,
  getDerivedConfig,
  DERIVED_OVERRIDES_SCHEMA_VERSION,
  getDerivedRecordOverride,
  setDerivedRecordOverride,
  removeDerivedRecordOverride,
  copyDerivedOverrides,
  restoreDerivedOverrides,
  cleanupDerivedOverrides,
  listDerivedRecordOverrides
} = await import('../client/src/core/derived.js');
const {
  setSpreadsheetEngineDeps,
  evaluateSpreadsheet,
  validateSpreadsheetFormula,
  lowerSameRowReferencesToAttributeKeys,
  projectFormulaToDisplayNotation
} = await import('../client/src/core/spreadsheet-engine.js');
const { setStructureDeps, buildDerivedSectionImpl } = await import('../client/src/views/structure.js');
const { cleanColumnsCompact, cleanColumnsFull } = await import('../client/src/data/schema.js');
const { setCellEditorDeps, createInputForType } = await import('../client/src/ui/cell-editors.js');
const {
  setCurrentView,
  getSortedIndices,
  setSortedIndices,
  setSortCriteria,
  setFilteredIndices,
  getColumnsVisible,
  setColumnsVisible
} = await import('../client/src/core/state.js');
const { DEFAULT_ATT, DEFAULT_REL_OPTIONS } = await import('../client/src/core/constants.js');

const noop = () => {};
let toasts = [];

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

function wireDeps() {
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
    getAttDisplayName: (st, colIdx) => st.columnNames[colIdx],
    resolveDerivedCell,
    isDerivedColumn,
    clearDerivedCache,
    showToast: (msg, type) => toasts.push({ msg, type }),
    showRowEditDialog: noop,
    addFormulaColumn: noop,
    canAuthorDerived: () => true,
    buildColumnDependencies: noop,
    outputRelationState: noop,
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
    renderTable: noop,
    showToast: (msg, type) => toasts.push({ msg, type }),
    clearDerivedCache,
    outputRelationState: noop
  });
}

function makeFixture(columns, items) {
  wireDeps();
  toasts = [];
  document.body.innerHTML = '';
  const container = document.createElement('div');
  container.innerHTML = `
    <div class="view-spreadsheet">
      <div class="spreadsheet-toolbar"></div>
      <div class="spreadsheet-table-container"></div>
    </div>
  `;
  document.body.appendChild(container);
  const resolved = resolveColumns(columns);
  const st = {
    uid: 'rel-overrides-' + Math.random().toString(36).slice(2),
    container,
    relation: {
      name: 'precos',
      columns,
      items: items.map((r) => r.slice()),
      rel_options: { ...DEFAULT_REL_OPTIONS, editable: true },
      log: []
    },
    rel_options: { ...DEFAULT_REL_OPTIONS, editable: true },
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts
  };
  const indices = items.map((_, i) => i);
  setFilteredIndices(st, indices);
  setSortedIndices(st, indices);
  setColumnsVisible(st, Object.fromEntries(resolved.names.map((n) => [n, 0])));
  setCurrentView(st, 'spreadsheet');
  return st;
}

test('core scenario: A=10 / B=20 double rule -> triple override on B -> sort, hide/move price, insert X -> restore inheritance', () => {
  const st = makeFixture(
    {
      id: 'id',
      item: 'string',
      preco: 'number',
      total: {
        attribute_kind: ['derived'],
        derived: { mode: 'spreadsheet', formula: '=preco*2', type: 'number', options: {} }
      }
    },
    [
      [1, 'A', 10, null],
      [2, 'B', 20, null]
    ]
  );

  renderSpreadsheet(st);
  const totalIdx = st.columnNames.indexOf('total');

  // Initially both inherit double rule: A=20, B=40.
  assert.equal(resolveDerivedCell(st, 0, totalIdx).value, 20);
  assert.equal(resolveDerivedCell(st, 1, totalIdx).value, 40);

  // Select B's total cell (rowIdx=1, colIdx=3) -> grid row 2, col D.
  const bCell = st.container.querySelector(`tr[data-row-idx="1"] td.ss-cell[data-col="${totalIdx}"]`);
  bCell.dispatchEvent(new dom.window.MouseEvent('mousedown', { bubbles: true }));

  const scopeSel = st.container.querySelector('[data-testid="select-ss-formula-scope"]');
  const input = st.container.querySelector('[data-testid="input-ss-formula"]');
  const inheritBtn = st.container.querySelector('[data-testid="button-ss-formula-inherit"]');

  // Formula bar shows current grid letter C2 as representation of `preco` on row 2.
  assert.equal(input.value, '=C2*2');
  assert.equal(scopeSel.value, 'column');
  assert.ok(inheritBtn.classList.contains('ss-hidden'));

  // Switch scope to «Só este registo» and enter triple using grid letter C2.
  scopeSel.value = 'record';
  scopeSel.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  input.value = '=C2*3';
  input.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

  // Stored override is keyed by stable ID "2" and attribute "total", lowered to `=preco*3` with version 1.
  const ovBlock = st.relation.columns.total.derived.options.record_overrides;
  assert.equal(ovBlock.version, DERIVED_OVERRIDES_SCHEMA_VERSION);
  assert.equal(ovBlock.entries['2'].formula, '=preco*3');
  assert.equal(ovBlock.entries['2'].attribute, 'total');
  // Column rule remains untouched!
  assert.equal(st.relation.columns.total.derived.formula, '=preco*2');

  // Expect A=20 and B=60.
  assert.equal(resolveDerivedCell(st, 0, totalIdx).value, 20);
  assert.equal(resolveDerivedCell(st, 1, totalIdx).value, 60);
  assert.equal(resolveDerivedCell(st, 1, totalIdx).isOverride, true);
  assert.equal(resolveDerivedCell(st, 0, totalIdx).isOverride, false);

  // 1) Sort B before A via real sortCriteria (item descending).
  setSortCriteria(st, [{ column: 1, direction: 'desc' }]);
  renderSpreadsheet(st);
  assert.deepEqual(getSortedIndices(st), [1, 0], 'real sort engine puts B before A');
  assert.equal(resolveDerivedCell(st, 1, totalIdx).value, 60, 'B stays 60 when sorted first');
  assert.equal(resolveDerivedCell(st, 0, totalIdx).value, 20, 'A stays 20 when sorted second');

  // 2) Move `preco` column before `item` (id, preco, item, total) -> preco is now letter B!
  setColumnsVisible(st, { id: 0, preco: 0, item: 0, total: 0 });
  renderSpreadsheet(st);
  assert.equal(resolveDerivedCell(st, 1, totalIdx).value, 60, 'B stays 60 after moving preco');
  assert.equal(resolveDerivedCell(st, 0, totalIdx).value, 20, 'A stays 20 after moving preco');
  const bCellMoved = st.container.querySelector(`tr[data-row-idx="1"] td.ss-cell[data-col="${totalIdx}"]`);
  bCellMoved.dispatchEvent(new dom.window.MouseEvent('mousedown', { bubbles: true }));
  assert.equal(st.container.querySelector('[data-testid="input-ss-formula"]').value, '=B1*3', 'formula bar projects preco to new letter B on row 1');

  // 3) Hide `preco` column completely -> values still compute via stable attribute key!
  setColumnsVisible(st, { id: 0, item: 0, total: 0 });
  renderSpreadsheet(st);
  assert.equal(resolveDerivedCell(st, 1, totalIdx).value, 60, 'B stays 60 when preco is hidden');
  assert.equal(resolveDerivedCell(st, 0, totalIdx).value, 20, 'A stays 20 when preco is hidden');
  const bCellHidden = st.container.querySelector(`tr[data-row-idx="1"] td.ss-cell[data-col="${totalIdx}"]`);
  bCellHidden.dispatchEvent(new dom.window.MouseEvent('mousedown', { bubbles: true }));
  assert.equal(st.container.querySelector('[data-testid="input-ss-formula"]').value, '=preco*3', 'hidden column stays readable by attribute key');

  // 4) Insert X (id=3, price=15) at index 0, shifting all row indices!
  st.relation.items.unshift([3, 'X', 15, null]);
  // Now items: [0]=X(id 3), [1]=A(id 1), [2]=B(id 2). Keep B before A before X.
  setFilteredIndices(st, [2, 1, 0]);
  setSortedIndices(st, [2, 1, 0]);
  renderSpreadsheet(st);
  assert.equal(resolveDerivedCell(st, 2, totalIdx).value, 60, 'B stays 60 after inserting X');
  assert.equal(resolveDerivedCell(st, 1, totalIdx).value, 20, 'A stays 20 after inserting X');
  assert.equal(resolveDerivedCell(st, 0, totalIdx).value, 30, 'X inherits double rule -> 30');

  // 5) Restore inheritance («Voltar a herdar») on B -> B becomes 40!
  const bCellAfterInsert = st.container.querySelector(`tr[data-row-idx="2"] td.ss-cell[data-col="${totalIdx}"]`);
  bCellAfterInsert.dispatchEvent(new dom.window.MouseEvent('mousedown', { bubbles: true }));
  const inheritBtnNow = st.container.querySelector('[data-testid="button-ss-formula-inherit"]');
  assert.ok(!inheritBtnNow.classList.contains('ss-hidden'), 'inherit button visible for overridden record');
  inheritBtnNow.click();

  assert.equal(resolveDerivedCell(st, 2, totalIdx).value, 40, 'B returns to 40 after restoring inheritance');
  assert.equal(resolveDerivedCell(st, 2, totalIdx).isOverride, false);
  assert.equal(getDerivedRecordOverride(getDerivedConfig(st.columnAtts[totalIdx]), '2', 'total'), null);
});

test('lexer-based lowering never alters string literals, absolute refs, other-row refs, or legacy L1C1', () => {
  const st = makeFixture(
    {
      id: 'id',
      preco: 'number',
      total: {
        attribute_kind: ['derived'],
        derived: { mode: 'spreadsheet', formula: '=B1*2', type: 'number', options: {} }
      }
    },
    [
      [1, 10, null],
      [2, 20, null]
    ]
  );

  // String literal containing "B1" must stay untouched while real B1 lowers to `preco`.
  assert.equal(
    lowerSameRowReferencesToAttributeKeys('=IF(B1>5, "B1", B1*2)', st, { anchorRow: 1 }),
    '=IF(preco>5, "B1", preco*2)'
  );
  // Display projection also never alters "preco" inside a string literal.
  assert.equal(
    projectFormulaToDisplayNotation('=IF(preco>5, "preco", preco*2)', st, { row: 2, notation: 'a1' }),
    '=IF(B2>5, "preco", B2*2)'
  );
  // Intentional absolute & cross-row positional refs stay positional.
  assert.equal(
    lowerSameRowReferencesToAttributeKeys('=$B$1 + B2 + B1', st, { anchorRow: 1 }),
    '=$B$1 + B2 + preco'
  );
  // Legacy A1 and L1C1 definitions reopen and evaluate cleanly as-is.
  const totalIdx = st.columnNames.indexOf('total');
  assert.equal(evaluateSpreadsheet(st, 0, totalIdx, { mode: 'spreadsheet', formula: '=B1*2', type: 'number' }).value, 20);
  assert.equal(evaluateSpreadsheet(st, 1, totalIdx, { mode: 'spreadsheet', formula: '=B1*2', type: 'number' }).value, 40);
  assert.equal(evaluateSpreadsheet(st, 1, totalIdx, { mode: 'spreadsheet', formula: '=$B$1*2', type: 'number' }).value, 20);
  assert.equal(evaluateSpreadsheet(st, 1, totalIdx, { mode: 'spreadsheet', formula: '=L1C2*2', type: 'number' }).value, 20);
  assert.equal(evaluateSpreadsheet(st, 1, totalIdx, { mode: 'spreadsheet', formula: '=L[0]C[-1]*2', type: 'number' }).value, 40);

  // Under a filter hiding row 0: attribute-key rule still computes row 0; positional ref returns #REF!.
  setFilteredIndices(st, [1]);
  setSortedIndices(st, [1]);
  assert.equal(evaluateSpreadsheet(st, 0, totalIdx, { mode: 'spreadsheet', formula: '=preco*2', type: 'number' }).value, 20);
  assert.equal(evaluateSpreadsheet(st, 0, totalIdx, { mode: 'spreadsheet', formula: '=B1*2', type: 'number' }).error, '#REF!');
});

test('guards reject overriding ID columns, implicitly converting normal columns, or missing record IDs', () => {
  const st = makeFixture(
    {
      id: 'id',
      preco: 'number',
      total: {
        attribute_kind: ['derived'],
        derived: { mode: 'spreadsheet', formula: '=preco*2', type: 'number', options: {} }
      }
    },
    [
      [1, 10, null],
      [null, 20, null]
    ]
  );

  // Programmatic API guards.
  assert.equal(setDerivedRecordOverride(st, 0, 0, { formula: '=100' }).code, 'id_column');
  assert.equal(setDerivedRecordOverride(st, 1, 0, { formula: '=preco*2' }).code, 'not_derived');
  assert.equal(setDerivedRecordOverride(st, 2, 1, { formula: '=preco*3' }).code, 'missing_record_id');

  // Formula bar refuses to implicitly convert normal column `preco` into calculated column.
  renderSpreadsheet(st);
  const precoCell = st.container.querySelector('tr[data-row-idx="0"] td.ss-cell[data-col="1"]');
  precoCell.dispatchEvent(new dom.window.MouseEvent('mousedown', { bubbles: true }));
  const input = st.container.querySelector('[data-testid="input-ss-formula"]');
  input.value = '=B1*2';
  input.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  assert.equal(st.relation.columns.preco, 'number', 'normal column must NOT be converted to derived');
  assert.equal(st.relation.items[0][1], 10, 'normal cell value must stay untouched');
  assert.ok(toasts.some((x) => x.type === 'error'), 'error toast shown for implicit conversion attempt');
});

test('chained dependency invalidation, cycle detection, and missing references never reuse stale cached results', () => {
  const st = makeFixture(
    {
      id: 'id',
      preco: 'number',
      dobro: {
        attribute_kind: ['derived'],
        derived: {
          mode: 'spreadsheet',
          formula: '=preco*2',
          type: 'number',
          cache: true,
          dependencies: { atts: ['preco'], relations: [] },
          options: {}
        }
      },
      quadruplo: {
        attribute_kind: ['derived'],
        derived: {
          mode: 'spreadsheet',
          formula: '=dobro*2',
          type: 'number',
          cache: true,
          dependencies: { atts: ['dobro'], relations: [] },
          options: {}
        }
      }
    },
    [
      [1, 10, null, null],
      [2, 20, null, null]
    ]
  );

  const dobroIdx = 2;
  const quadIdx = 3;

  // Initial chained computation: 10 -> 20 -> 40.
  assert.equal(resolveDerivedCell(st, 0, dobroIdx).value, 20);
  assert.equal(resolveDerivedCell(st, 0, quadIdx).value, 40);

  // Edit source `preco` + clearDerivedCache -> chained `quadruplo` invalidates and recomputes to 60.
  st.relation.items[0][1] = 15;
  clearDerivedCache(st);
  assert.equal(resolveDerivedCell(st, 0, dobroIdx).value, 30);
  assert.equal(resolveDerivedCell(st, 0, quadIdx).value, 60);

  // Introduce a runtime cycle (`dobro` references `quadruplo`): local #CYCLE! error, NEVER stale 30/60.
  st.columnAtts[dobroIdx].derived.formula = '=quadruplo+1';
  clearDerivedCache(st);
  const cyc1 = resolveDerivedCell(st, 0, dobroIdx);
  const cyc2 = resolveDerivedCell(st, 0, quadIdx);
  assert.equal(cyc1.value, null);
  assert.ok(cyc1.error && cyc1.error.includes('#CYCLE!'), 'dobro reports #CYCLE! locally');
  assert.equal(cyc2.value, null);
  assert.ok(cyc2.error && cyc2.error.includes('#CYCLE!'), 'quadruplo reports #CYCLE! locally');

  // Introduce a missing reference (`dobro` references deleted field): local #REF! error, NEVER stale result.
  st.columnAtts[dobroIdx].derived.formula = '=campo_removido*2';
  clearDerivedCache(st);
  const miss1 = resolveDerivedCell(st, 0, dobroIdx);
  const miss2 = resolveDerivedCell(st, 0, quadIdx);
  assert.equal(miss1.value, null);
  assert.ok(miss1.error && miss1.error.includes('#REF!'), 'dobro reports #REF! locally');
  assert.equal(miss2.value, null);
  assert.ok(miss2.error && miss2.error.includes('#REF!'), 'chained dependent propagates #REF! without stale value');
});

test('versioned override copy, restore, orphan cleanup, Structure UI, and schema serialization round-trip', () => {
  const st = makeFixture(
    {
      id: 'id',
      preco: 'number',
      total: {
        attribute_kind: ['derived'],
        derived: { mode: 'spreadsheet', formula: '=preco*2', type: 'number', options: {} }
      }
    },
    [
      [1, 10, null],
      [2, 20, null]
    ]
  );

  const totalIdx = 2;
  setDerivedRecordOverride(st, totalIdx, 1, { formula: '=preco*3' });

  // Copy & restore helpers preserve version: 1 and attribute key.
  const snapshot = copyDerivedOverrides(st.columnAtts[totalIdx].derived);
  assert.equal(snapshot.version, 1);
  assert.equal(snapshot.entries['2'].formula, '=preco*3');
  assert.equal(snapshot.entries['2'].attribute, 'total');

  // Schema compact & full serialization preserve versioned overrides.
  const compact = cleanColumnsCompact(st.relation.columns);
  assert.equal(compact.total.derived.options.record_overrides.version, 1);
  assert.equal(compact.total.derived.options.record_overrides.entries['2'].formula, '=preco*3');
  const full = cleanColumnsFull(st.relation.columns);
  assert.equal(full.total.derived.options.record_overrides.version, 1);

  // Simulate deleting record 2 -> orphan cleanup removes entry "2".
  st.relation.items.splice(1, 1);
  const cleaned = cleanupDerivedOverrides(st, totalIdx);
  assert.equal(cleaned.removedCount, 1);
  assert.deepEqual(listDerivedRecordOverrides(st.columnAtts[totalIdx].derived), []);

  // Restore record 2 and restore overrides snapshot!
  st.relation.items.push([2, 20, null]);
  restoreDerivedOverrides(st.columnAtts[totalIdx].derived, snapshot, 'total');
  restoreDerivedOverrides(st.relation.columns.total.derived, snapshot, 'total');
  clearDerivedCache(st);
  assert.equal(resolveDerivedCell(st, 1, totalIdx).value, 60);

  // Structure UI displays overrides and supports copy / clear / restore.
  const host = document.createElement('div');
  const pending = {};
  const ensure = () => {
    if (!pending[totalIdx]) pending[totalIdx] = { att: JSON.parse(JSON.stringify(st.columnAtts[totalIdx])) };
  };
  const makeSection = (_title, _open, buildFn) => {
    const sec = document.createElement('div');
    buildFn(sec);
    return sec;
  };
  const makeField = (parent, _label, kind, val, onChange) => {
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
  buildDerivedSectionImpl(host, st.columnAtts[totalIdx], totalIdx, pending, ensure, noop, { st, makeSection, makeField });

  assert.ok(host.querySelector('[data-testid="panel-structure-derived-overrides"]'));
  assert.ok(host.querySelector('[data-testid="button-structure-override-inherit-2"]'));
  host.querySelector('[data-testid="button-structure-overrides-copy"]').click();
  host.querySelector('[data-testid="button-structure-overrides-clear-all"]').click();
  assert.equal(listDerivedRecordOverrides(pending[totalIdx].att.derived).length, 0);
  host.querySelector('[data-testid="button-structure-overrides-restore"]').click();
  assert.equal(listDerivedRecordOverrides(pending[totalIdx].att.derived).length, 1);
  assert.equal(pending[totalIdx].att.derived.options.record_overrides.entries['2'].formula, '=preco*3');
});

test('L#C# notation formula-bar round-trip on row > 1 preserves stable attribute-key column rule', () => {
  const st = makeFixture(
    {
      id: 'id',
      item: 'string',
      preco: 'number',
      total: {
        attribute_kind: ['derived'],
        derived: { mode: 'spreadsheet', formula: '=preco*2', type: 'number', options: {} }
      }
    },
    [
      [1, 'A', 10, null],
      [2, 'B', 20, null]
    ]
  );

  st._ssNotation = 'lc';
  renderSpreadsheet(st);
  const totalIdx = st.columnNames.indexOf('total');

  // Select row 2 (B, rowIdx=1) in L#C# mode.
  const bCell = st.container.querySelector(`tr[data-row-idx="1"] td.ss-cell[data-col="${totalIdx}"]`);
  bCell.dispatchEvent(new dom.window.MouseEvent('mousedown', { bubbles: true }));

  const input = st.container.querySelector('[data-testid="input-ss-formula"]');
  // Displays relative same-row L[0]C[-1], never absolute L2C3.
  assert.equal(input.value, '=L[0]C[-1]*2');

  // Commit edited L#C# expression -> lowers back to stable attribute key `=preco*4`!
  input.value = '=L[0]C[-1]*4';
  input.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  assert.equal(st.relation.columns.total.derived.formula, '=preco*4');
  // Both rows evaluate their own `preco`, NOT pinned to row 2.
  assert.equal(resolveDerivedCell(st, 0, totalIdx).value, 40);
  assert.equal(resolveDerivedCell(st, 1, totalIdx).value, 80);

  // Intentional absolute L2C3 stays untouched by lowering.
  assert.equal(
    lowerSameRowReferencesToAttributeKeys('=L2C3 + L[0]C[-1] + "L[0]C[-1]"', st, { anchorRow: 2, anchorCol: 4 }),
    '=L2C3 + preco + "L[0]C[-1]"'
  );
});

test('copying overrides from column A and restoring onto column B rebinds attribute key and evaluates on column B', () => {
  const st = makeFixture(
    {
      id: 'id',
      preco: 'number',
      subtotal: {
        attribute_kind: ['derived'],
        derived: { mode: 'spreadsheet', formula: '=preco*2', type: 'number', options: {} }
      },
      total: {
        attribute_kind: ['derived'],
        derived: { mode: 'spreadsheet', formula: '=preco*2', type: 'number', options: {} }
      }
    },
    [
      [1, 10, null, null],
      [2, 20, null, null]
    ]
  );

  const subIdx = st.columnNames.indexOf('subtotal');
  const totIdx = st.columnNames.indexOf('total');

  // Create override on record 2 in `subtotal`.
  setDerivedRecordOverride(st, subIdx, 1, { formula: '=preco*5' });
  assert.equal(resolveDerivedCell(st, 1, subIdx).value, 100);
  assert.equal(resolveDerivedCell(st, 1, totIdx).value, 40);

  // Copy from `subtotal` and restore onto `total`.
  const snapshot = copyDerivedOverrides(st.columnAtts[subIdx].derived);
  assert.equal(snapshot.entries['2'].attribute, 'subtotal');
  restoreDerivedOverrides(st.columnAtts[totIdx].derived, snapshot, 'total');
  restoreDerivedOverrides(st.relation.columns.total.derived, snapshot, 'total');
  clearDerivedCache(st);

  // Rebound to `total` and actively evaluated on column `total`.
  assert.equal(st.columnAtts[totIdx].derived.options.record_overrides.entries['2'].attribute, 'total');
  assert.equal(resolveDerivedCell(st, 1, totIdx).value, 100);
  assert.equal(resolveDerivedCell(st, 1, totIdx).isOverride, true);
  assert.equal(resolveDerivedCell(st, 0, totIdx).value, 20);
});
