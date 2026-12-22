/**
 * Comprehensive tests for preserving real attribute kinds/types in Structure view
 * (Task 948: Preservar tipo real em Estrutura).
 *
 * Covers:
 *   1. Single canonical options source (`getStructureKindOptions`) distinguishing
 *      original id, resolved internal type, and translated label across contexts
 *      ('row', 'detail', 'variants').
 *   2. `qtd` (`attribute_kind: ['number']`, `number.min`, `number.max`, `items`)
 *      showing `'number'` in both row and detail selectors before and after
 *      saving & reopening.
 *   3. Protected mode for audit and unknown kinds with translated explanations in
 *      all 6 supported languages (pt, en, es, fr, it, de), never falling back to
 *      the first option ('id').
 *   4. 31-case representative kind/type matrix: opening and closing each case
 *      produces zero pending changes, zero discard prompts, and zero data/schema
 *      mutations.
 *   5. Non-destructive save: editing only `description` on `qtd` modifies
 *      exclusively `description` in the final JSON, preserving `attribute_kind`,
 *      multi-kind variants, `number.min`, `number.max`, `items`, and unknown
 *      properties.
 *   6. Controlled conversion: selecting a new kind shows impact preview without
 *      mutating data; declining confirmation leaves schema & data untouched;
 *      confirming applies the conversion.
 */
import { test } from 'node:test';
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

await import('../client/src/relation-translations.js');
window.currentLang = 'pt';
global.t = window.t;
global.tf = window.tf;
window.requestAnimationFrame = () => 0;
window.cancelAnimationFrame = () => {};
global.requestAnimationFrame = window.requestAnimationFrame;
global.cancelAnimationFrame = window.cancelAnimationFrame;

const { DEFAULT_ATT, DEFAULT_REL_OPTIONS, canonicalizeRecommendedAttribute } = await import('../client/src/core/constants.js');
const { isAttObject, resolveColumnKind } = await import('../client/src/core/column-introspection.js');
const { translateKind } = await import('../client/src/core/attribute-display.js');
const { setClusteringDeps } = await import('../client/src/views/clustering.js');
const {
  setStructureDeps,
  renderStructure,
  getStructureKindOptions,
  getProtectedKindReason,
  buildStructureColumnRows,
} = await import('../client/src/views/structure.js');

function resolveAttColumns(columns) {
  const names = [];
  const types = [];
  const atts = [];
  for (const key of Object.keys(columns || {})) {
    const val = columns[key];
    names.push(key);
    if (isAttObject(val)) {
      const kind = resolveColumnKind(val);
      types.push(kind);
      atts.push({ ...DEFAULT_ATT, ...canonicalizeRecommendedAttribute(val) });
    } else {
      types.push(val);
      atts.push(val);
    }
  }
  return { names, types, atts };
}

const noop = () => {};
setStructureDeps({
  el: (sel) => document.querySelector(sel),
  elMain: (sel) => document.querySelector(sel),
  getAtt: (st, i) => (st.columnAtts && typeof st.columnAtts[i] === 'object' ? st.columnAtts[i] : null),
  isAttObject,
  getAttDisplayName: (st, i) => st.columnNames[i],
  translateKind,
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

// Wire clustering deps so reinitRelationFromStructure works during full DOM save+reopen tests.
setClusteringDeps({
  relationInstances: new Map(),
  unregisterRelation: noop,
  initRelationInstance: (container, relationData) => {
    const structurePanel = document.createElement('div');
    structurePanel.className = 'structure-panel';
    container.appendChild(structurePanel);
    const resolved = resolveAttColumns(relationData.columns);
    return {
      uid: 'reinit',
      container,
      relation: relationData,
      columnNames: resolved.names,
      columnTypes: resolved.types,
      columnAtts: resolved.atts,
      rel_options: { ...JSON.parse(JSON.stringify(DEFAULT_REL_OPTIONS)), editable: true },
    };
  },
  switchViewForInstance: (newSt, view) => {
    if (view === 'structure') renderStructure(newSt);
  },
});

function mountStructure(columns, items = []) {
  document.body.innerHTML = '';
  const container = document.createElement('div');
  const structurePanel = document.createElement('div');
  structurePanel.className = 'structure-panel';
  container.appendChild(structurePanel);
  document.body.appendChild(container);

  const resolved = resolveAttColumns(columns);
  const st = {
    uid: 'test-1',
    container,
    relation: { columns, items },
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    rel_options: { ...JSON.parse(JSON.stringify(DEFAULT_REL_OPTIONS)), editable: true },
  };

  renderStructure(st);
  return { st, container, getPanel: () => container.querySelector('.structure-panel') };
}

function openRowDetail(structurePanel, rowIdx) {
  const rows = structurePanel.querySelectorAll('.structure-columns-table tbody tr');
  const btn = rows[rowIdx].querySelector('.structure-row-detail');
  btn.dispatchEvent(new dom.window.Event('click', { bubbles: true, cancelable: true }));
}

function getRowKindSelect(structurePanel, rowIdx) {
  const rows = structurePanel.querySelectorAll('.structure-columns-table tbody tr');
  return rows[rowIdx].querySelector('.struct-col-kind select');
}

function getDetailKindSelect(structurePanel) {
  const editor = structurePanel.querySelector('.structure-att-editor');
  return editor ? editor.querySelector('.structure-field-kind select') : null;
}

/* ------------------------------------------------------------------ *
 * 1. Single canonical options source by context
 * ------------------------------------------------------------------ */

test('getStructureKindOptions distinguishes id, internalType and translated label across contexts', () => {
  window.currentLang = 'pt';
  const rowOpts = getStructureKindOptions('row');
  const detailOpts = getStructureKindOptions('detail');
  const variantOpts = getStructureKindOptions('variants');

  assert.deepEqual(
    rowOpts.map(o => o.id),
    detailOpts.map(o => o.id),
    'row and detail contexts must expose the exact same canonical options'
  );

  // 'number' must be present in all three contexts
  for (const [ctxName, opts] of [['row', rowOpts], ['detail', detailOpts], ['variants', variantOpts]]) {
    const numOpt = opts.find(o => o.id === 'number');
    assert.ok(numOpt, `'number' must be present in ${ctxName}`);
    assert.equal(numOpt.id, 'number');
    assert.equal(numOpt.internalType, 'number');
    assert.equal(numOpt.label, 'Número');
  }

  // Aliases keep original id distinct from internalType
  const textOpt = detailOpts.find(o => o.id === 'text');
  assert.ok(textOpt);
  assert.equal(textOpt.id, 'text');
  assert.equal(textOpt.internalType, 'string');
  assert.notEqual(textOpt.label, 'relation.kind.text');

  const checkboxOpt = detailOpts.find(o => o.id === 'checkbox');
  assert.ok(checkboxOpt);
  assert.equal(checkboxOpt.id, 'checkbox');
  assert.equal(checkboxOpt.internalType, 'boolean');

  const assocOpt = detailOpts.find(o => o.id === 'association');
  assert.ok(assocOpt);
  assert.equal(assocOpt.id, 'association');
  assert.equal(assocOpt.internalType, 'relation');

  // Audit kinds excluded from all contexts
  for (const auditKind of ['created_by', 'last_modified_by', 'created_when', 'last_modified_when']) {
    assert.equal(rowOpts.some(o => o.id === auditKind), false, `${auditKind} excluded from row`);
    assert.equal(detailOpts.some(o => o.id === auditKind), false, `${auditKind} excluded from detail`);
    assert.equal(variantOpts.some(o => o.id === auditKind), false, `${auditKind} excluded from variants`);
  }

  // Containers, button, lookup, derived included in row/detail but excluded from variants
  for (const nonVar of ['group', 'tabsheet', 'accordion', 'button', 'lookup', 'derived']) {
    assert.equal(detailOpts.some(o => o.id === nonVar), true, `${nonVar} included in detail`);
    assert.equal(variantOpts.some(o => o.id === nonVar), false, `${nonVar} excluded from variants`);
  }
  assert.equal(variantOpts.some(o => o.id === 'id'), false, `'id' excluded from variants`);
});

/* ------------------------------------------------------------------ *
 * 2. qtd shows 'number' in both row and detail selectors
 * ------------------------------------------------------------------ */

test('qtd (attribute_kind: ["number"]) shows "number" in both row selector and detail selector', () => {
  window.currentLang = 'pt';
  const columns = {
    id: 'id',
    qtd: {
      attribute_kind: ['number'],
      number: { min: 1, max: 100 },
      custom_unknown_prop: { foo: 'bar' },
    },
  };
  const items = [
    [1, { input: '10', value: 10, error: null }],
    [2, { input: '25', value: 25, error: null }],
  ];

  const { getPanel } = mountStructure(columns, items);
  openRowDetail(getPanel(), 1);

  const rowKindSelect = getRowKindSelect(getPanel(), 1);
  assert.ok(rowKindSelect, 'row kind selector should be rendered');
  assert.equal(rowKindSelect.value, 'number', 'row kind selector must show "number"');

  const detailKindSelect = getDetailKindSelect(getPanel());
  assert.ok(detailKindSelect, 'detail kind selector should be rendered');
  assert.equal(detailKindSelect.value, 'number', 'detail kind selector must show "number", not fall back to "id"');

  // Verify translated label is rendered in detail selector (not raw identifier)
  const selectedOpt = detailKindSelect.options[detailKindSelect.selectedIndex];
  assert.equal(selectedOpt.value, 'number');
  assert.equal(selectedOpt.textContent, 'Número');
  assert.equal(selectedOpt.dataset.internalType, 'number');
});

/* ------------------------------------------------------------------ *
 * 3. Protected mode across all 6 languages
 * ------------------------------------------------------------------ */

test('audit and unknown kinds render in protected mode with translated explanations in all 6 languages', () => {
  const langs = ['pt', 'en', 'es', 'fr', 'it', 'de'];
  for (const lang of langs) {
    window.currentLang = lang;
    const auditReason = getProtectedKindReason('created_by', 'detail');
    assert.ok(auditReason && !auditReason.includes('relation.structure.'), `audit reason translated in ${lang}`);
    const unknownReason = getProtectedKindReason('custom_legacy_kind', 'detail');
    assert.ok(unknownReason && !unknownReason.includes('relation.structure.'), `unknown reason translated in ${lang}`);
    assert.ok(unknownReason.includes('custom_legacy_kind'), `unknown reason names key in ${lang}`);
    const readonlyReason = getProtectedKindReason('group', 'variants');
    assert.ok(readonlyReason && !readonlyReason.includes('relation.structure.'), `readonly reason translated in ${lang}`);
  }
  window.currentLang = 'pt';

  const columns = {
    id: 'id',
    audit_col: { attribute_kind: ['created_by'] },
    unknown_col: { attribute_kind: ['custom_legacy_kind'] },
  };
  const { getPanel } = mountStructure(columns, [[1, 'alice', 'raw-val']]);

  for (const [rowIdx, expectedKind] of [[1, 'created_by'], [2, 'custom_legacy_kind']]) {
    openRowDetail(getPanel(), rowIdx);
    const panel = getPanel();
    const rowSel = getRowKindSelect(panel, rowIdx);
    const detailSel = getDetailKindSelect(panel);

    assert.equal(rowSel.value, expectedKind, `row select preserves ${expectedKind}`);
    assert.equal(rowSel.disabled, true, `row select is disabled for protected ${expectedKind}`);
    assert.equal(rowSel.getAttribute('data-protected-kind'), 'true');

    assert.equal(detailSel.value, expectedKind, `detail select preserves ${expectedKind}`);
    assert.equal(detailSel.disabled, true, `detail select is disabled for protected ${expectedKind}`);
    assert.equal(detailSel.getAttribute('data-protected-kind'), 'true');

    const note = panel.querySelector('.structure-att-editor .structure-kind-protected-note');
    assert.ok(note && note.textContent.trim().length > 0, `protected note visible for ${expectedKind}`);

    // Close detail without prompting
    const cancelBtn = panel.querySelector('.structure-att-editor .structure-btn-cancel');
    cancelBtn.click();
  }
});

/* ------------------------------------------------------------------ *
 * 4. 31-case representative kind/type matrix: open & close safely
 * ------------------------------------------------------------------ */

test('31 representative kind/type cases open and close with zero pending changes and zero conversions', () => {
  window.currentLang = 'pt';
  const cases = [
    // Simple base column types (8)
    { colName: 'c01_id', def: 'id', expectedKind: 'id', val: 1 },
    { colName: 'c02_string', def: 'string', expectedKind: 'string', val: 'hello' },
    { colName: 'c03_int', def: 'int', expectedKind: 'int', val: 42 },
    { colName: 'c04_float', def: 'float', expectedKind: 'float', val: 3.14 },
    { colName: 'c05_boolean', def: 'boolean', expectedKind: 'boolean', val: true },
    { colName: 'c06_date', def: 'date', expectedKind: 'date', val: '2026-01-01' },
    { colName: 'c07_datetime', def: 'datetime', expectedKind: 'datetime', val: '2026-01-01 10:00:00' },
    { colName: 'c08_radio', def: 'radio', expectedKind: 'radio', val: 'a' },
    // Aliases & core att kinds (7)
    { colName: 'c09_number', def: { attribute_kind: ['number'], number: { min: 1, max: 100 } }, expectedKind: 'number', val: { input: '10', value: 10, error: null } },
    { colName: 'c10_text', def: { attribute_kind: ['text'] }, expectedKind: 'text', val: 'abc' },
    { colName: 'c11_checkbox', def: { attribute_kind: ['checkbox'] }, expectedKind: 'checkbox', val: false },
    { colName: 'c12_radio_btn', def: { attribute_kind: ['radio_button'] }, expectedKind: 'radio_button', val: 'opt1' },
    { colName: 'c13_media', def: { attribute_kind: ['media'] }, expectedKind: 'media', val: null },
    { colName: 'c14_assoc', def: { attribute_kind: ['association'] }, expectedKind: 'association', val: null },
    { colName: 'c15_select', def: { attribute_kind: ['select'] }, expectedKind: 'select', val: 's1' },
    // Specialized, composite & multi (6)
    { colName: 'c16_guid', def: { attribute_kind: ['guid'] }, expectedKind: 'guid', val: '550e8400-e29b-41d4-a716-446655440000' },
    { colName: 'c17_credit_card', def: { attribute_kind: ['credit_card'] }, expectedKind: 'credit_card', val: null },
    { colName: 'c18_bank_account', def: { attribute_kind: ['bank_account'] }, expectedKind: 'bank_account', val: null },
    { colName: 'c19_code', def: { attribute_kind: ['code'] }, expectedKind: 'code', val: 'return 1;' },
    { colName: 'c20_bundle', def: { attribute_kind: ['bundle'], bundle: { members: [] } }, expectedKind: 'bundle', val: {} },
    { colName: 'c21_multi_int', def: { attribute_kind: ['multi_int'] }, expectedKind: 'multi_int', val: [1, 2] },
    // Containers & UI (3)
    { colName: 'c22_group', def: { attribute_kind: ['group'] }, expectedKind: 'group', val: null },
    { colName: 'c23_tabsheet', def: { attribute_kind: ['tabsheet'] }, expectedKind: 'tabsheet', val: null },
    { colName: 'c24_button', def: { attribute_kind: ['button'] }, expectedKind: 'button', val: null },
    // Audit (2)
    { colName: 'c25_created_by', def: { attribute_kind: ['created_by'] }, expectedKind: 'created_by', val: 'alice' },
    { colName: 'c26_mod_when', def: { attribute_kind: ['last_modified_when'] }, expectedKind: 'last_modified_when', val: '2026-01-01T00:00:00Z' },
    // Derived / Computed (2)
    { colName: 'c27_lookup', def: { attribute_kind: ['lookup'], lookup: { path: 'rel.field' } }, expectedKind: 'lookup', val: null },
    { colName: 'c28_derived', def: { attribute_kind: ['derived'], derived: { mode: 'spreadsheet', type: 'number', formula: '=1+1' } }, expectedKind: 'derived', val: null },
    // Multi-kind (1)
    { colName: 'c29_multikind', def: { attribute_kind: ['number', 'text'], _active_kind: 'number', number: { min: 0, max: 50 } }, expectedKind: 'number', val: { input: '5', value: 5, error: null } },
    // Unknown (2)
    { colName: 'c30_unknown_att', def: { attribute_kind: ['custom_unknown_kind'], unknown_meta: { keep: true } }, expectedKind: 'custom_unknown_kind', val: 'raw' },
    { colName: 'c31_unknown_simple', def: 'legacy_unknown_simple', expectedKind: 'legacy_unknown_simple', val: 'raw2' },
  ];

  assert.equal(cases.length, 31, 'matrix must cover exactly 31 representative cases');

  const columns = {};
  const rowVals = [];
  for (const c of cases) {
    columns[c.colName] = c.def;
    rowVals.push(c.val);
  }
  const { st, getPanel } = mountStructure(columns, [rowVals]);
  const initialJson = JSON.stringify(st.relation);

  let confirmCalls = 0;
  const origConfirm = window.confirm;
  window.confirm = () => { confirmCalls++; return false; };
  try {
    for (let i = 0; i < cases.length; i++) {
      const c = cases[i];
      openRowDetail(getPanel(), i);
      const panel = getPanel();

      const rowSel = getRowKindSelect(panel, i);
      const detailSel = getDetailKindSelect(panel);
      assert.ok(rowSel, `row selector present for ${c.colName}`);
      assert.ok(detailSel, `detail selector present for ${c.colName}`);
      assert.equal(rowSel.value, c.expectedKind, `row selector preserves "${c.expectedKind}" for ${c.colName}`);
      assert.equal(detailSel.value, c.expectedKind, `detail selector preserves "${c.expectedKind}" for ${c.colName}`);

      // Toolbar must NOT show "Apply All Changes" (no pending changes on open)
      const applyAllInToolbar = panel.querySelector('.structure-toolbar .structure-btn-apply');
      assert.equal(applyAllInToolbar, null, `no pending changes on open for ${c.colName}`);

      // Close detail via Cancel button — must not prompt confirm
      const cancelBtn = panel.querySelector('.structure-att-editor .structure-btn-cancel');
      assert.ok(cancelBtn, `cancel button present for ${c.colName}`);
      cancelBtn.click();
    }

    assert.equal(confirmCalls, 0, 'opening and closing all 31 cases must never trigger unsaved-edits confirm');
    assert.equal(JSON.stringify(st.relation), initialJson, 'schema and items must be byte-for-byte identical after opening and closing all 31 cases');
  } finally {
    window.confirm = origConfirm;
  }
});

/* ------------------------------------------------------------------ *
 * 5. Saving only description on qtd preserves everything else + reopen
 * ------------------------------------------------------------------ */

test('saving only description on qtd changes exclusively description in JSON and keeps "number" on reopen', () => {
  window.currentLang = 'pt';
  const columns = {
    id: 'id',
    qtd: {
      attribute_kind: ['number', 'text'],
      _active_kind: 'number',
      number: { min: 1, max: 100 },
      custom_unknown_prop: { nested: [1, 2, 3], flag: true },
    },
  };
  const items = [
    [1, { input: '10', value: 10, error: null }],
    [2, { input: '25', value: 25, error: null }],
  ];

  const { st, getPanel } = mountStructure(columns, items);
  const before = JSON.parse(JSON.stringify(st.relation));

  let confirmCalls = 0;
  const origConfirm = window.confirm;
  window.confirm = () => { confirmCalls++; return true; };

  try {
    openRowDetail(getPanel(), 1);
    const panel = getPanel();
    const editor = panel.querySelector('.structure-att-editor');

    // Find the Description i18n field by label
    const descLabel = window.t('relation.structure.fld_description');
    const fields = [...editor.querySelectorAll('.structure-field')];
    const descField = fields.find(f => f.querySelector('label')?.textContent === descLabel);
    assert.ok(descField, 'description field should be present');
    const ptInput = descField.querySelector('.structure-i18n-input[placeholder="pt"]');
    assert.ok(ptInput, 'pt description input should be present');

    ptInput.value = 'Quantidade em stock';
    ptInput.dispatchEvent(new dom.window.Event('input', { bubbles: true }));

    // Save via panel Save button
    const saveBtn = editor.querySelector('.structure-att-panel-actions .structure-btn-apply');
    assert.ok(saveBtn, 'panel save button should be present');
    saveBtn.click();

    assert.equal(confirmCalls, 0, 'editing only description must NOT trigger type-change confirmation');

    // Exact JSON diff check: ONLY columns.qtd.description changed!
    const expected = JSON.parse(JSON.stringify(before));
    expected.columns.qtd.description = { pt: 'Quantidade em stock' };
    assert.deepEqual(st.relation, expected, 'only qtd.description may differ in final JSON');

    // Reopen qtd in the re-rendered structure panel and verify BOTH selectors still show 'number'
    openRowDetail(getPanel(), 1);
    const reopenedPanel = getPanel();
    assert.equal(getRowKindSelect(reopenedPanel, 1).value, 'number', 'row selector keeps "number" after save & reopen');
    assert.equal(getDetailKindSelect(reopenedPanel).value, 'number', 'detail selector keeps "number" after save & reopen');
  } finally {
    window.confirm = origConfirm;
  }
});

/* ------------------------------------------------------------------ *
 * 6. Controlled conversion only after selection + preview + confirm
 * ------------------------------------------------------------------ */

test('kind conversion occurs only after explicit selection, impact preview, and user confirmation', () => {
  window.currentLang = 'pt';
  const columns = {
    id: 'id',
    qtd: {
      attribute_kind: ['number'],
      number: { min: 1, max: 100 },
      custom_unknown_prop: { keep: 'yes' },
    },
  };
  const items = [
    [1, { input: '10', value: 10, error: null }],
    [2, { input: '25', value: 25, error: null }],
  ];

  const { st, getPanel } = mountStructure(columns, items);
  const beforeJson = JSON.stringify(st.relation);

  openRowDetail(getPanel(), 1);

  // Explicitly choose a new kind ('int') in detail selector
  const detailSel = getDetailKindSelect(getPanel());
  detailSel.value = 'int';
  detailSel.dispatchEvent(new dom.window.Event('change', { bubbles: true }));

  // Impact preview must be rendered, and NO data/schema mutation yet
  const panelAfterSelect = getPanel();
  const previewBanner = panelAfterSelect.querySelector('.structure-att-editor .structure-conversion-info');
  assert.ok(previewBanner && previewBanner.textContent.trim().length > 0, 'conversion impact preview must be shown');
  assert.equal(JSON.stringify(st.relation), beforeJson, 'selecting a new kind must not mutate schema or items before confirmation');

  // Decline confirmation -> still untouched
  let confirmMessages = [];
  const origConfirm = window.confirm;
  window.confirm = (msg) => { confirmMessages.push(msg); return false; };
  try {
    panelAfterSelect.querySelector('.structure-att-panel-actions .structure-btn-apply').click();
    assert.equal(confirmMessages.length, 1, 'confirmation dialog must be shown');
    assert.match(confirmMessages[0], /qtd: number → int/);
    assert.equal(JSON.stringify(st.relation), beforeJson, 'declining confirmation must leave schema and items untouched');

    // Accept confirmation -> now conversion applies
    window.confirm = (msg) => { confirmMessages.push(msg); return true; };
    getPanel().querySelector('.structure-att-panel-actions .structure-btn-apply').click();
    assert.equal(confirmMessages.length, 2);
    assert.deepEqual(st.relation.columns.qtd.attribute_kind, ['int']);
    assert.deepEqual(st.relation.columns.qtd.custom_unknown_prop, { keep: 'yes' });
    assert.deepEqual(st.relation.items, [[1, 10], [2, 25]]);
  } finally {
    window.confirm = origConfirm;
  }
});

test('buildStructureColumnRows keeps originalKind, internalType and kindLabel distinct', () => {
  window.currentLang = 'pt';
  const columns = {
    a: { attribute_kind: ['checkbox'] },
    b: { attribute_kind: ['created_by'] },
    c: { attribute_kind: ['number'], number: { min: 0, max: 10 } },
    d: 'int',
  };
  const resolved = resolveAttColumns(columns);
  const st = {
    relation: { columns, items: [] },
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
  };
  const rows = buildStructureColumnRows(st);
  assert.equal(rows[0].kind, 'checkbox');
  assert.equal(rows[0].internalType, 'boolean');
  assert.equal(rows[0].kindLabel, 'Booleano');

  assert.equal(rows[1].kind, 'created_by');
  assert.equal(rows[1].internalType, 'string');
  assert.equal(rows[1].kindLabel, 'Criado por');

  assert.equal(rows[2].kind, 'number');
  assert.equal(rows[2].internalType, 'number');
  assert.equal(rows[2].kindLabel, 'Número');

  assert.equal(rows[3].kind, 'int');
  assert.equal(rows[3].internalType, 'int');
  assert.equal(rows[3].kindLabel, 'Inteiro');
});
