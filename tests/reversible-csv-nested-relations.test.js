/**
 * Tests for Task #965: Reversible CSV for nested relations.
 *
 * Covers:
 *  - Reversible CSV export (default) & explicit non-reimportable visual-only CSV mode
 *  - Full lossless 2 x 23 fixture round-trip (with 4 child items, Unicode, quotes,
 *    semicolons, embedded newlines, null vs empty nested relations) via both the
 *    direct API (importRowsIntoRelation) and the import dialog (showImportDialog)
 *  - Legacy [Relation] CSV rejection before commitImport with row/column/reason/remediation
 *  - Malformed nested relation JSON & structure checks (pot, columns, items, row width)
 *  - Non-relation columns never parsed as nested relation JSON
 *  - Association columns supporting counterpart IDs while rejecting [Relation]/bad JSON
 *    and accepting valid nested relation JSON
 *  - ID normalization (string vs numeric contract) & 1 vs "1" collision rejection
 *    within a batch and against existing records
 *  - Translation coverage across all 6 languages (pt, en, es, fr, it, de)
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

import { exportToCSV, showExportDialog } from '../client/src/data/export.js';
import { parseCSV } from '../client/src/data/parsers.js';
import {
  importRowsIntoRelation,
  showImportDialog,
  parseNestedRelationCell,
  validateNestedRelationValue,
  getIdColumnContract,
  normalizeImportId,
} from '../client/src/data/import.js';
import { setAssociationDeps } from '../client/src/core/associations.js';

const q = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));

function setupDom(ctx, { loadTranslations = false } = {}) {
  const dom = new JSDOM('<!doctype html><body>');
  const globals = {
    window: dom.window,
    document: dom.window.document,
    t: (k) => k,
    tf: (k) => k,
    fetch: async () => ({ json: async () => ({}) }),
  };
  const original = Object.fromEntries(Object.keys(globals).map((k) => [k, globalThis[k]]));
  Object.assign(globalThis, globals);
  window.t = globals.t;
  window.tf = globals.tf;
  const writes = [];
  const toasts = [];
  window._rb = {
    showToast(msg, type) { toasts.push({ msg, type }); },
    renderTable() { writes.push('render'); },
    logOperation() { writes.push('log'); },
    createVirtualRecord() { writes.push('join'); },
    syncCounterpartAssociation(...args) { writes.push(['sync', ...args]); },
  };
  ctx.after(() => {
    dom.window.close();
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  });
  return { writes, toasts, dom };
}

async function loadRealTranslations(lang = 'pt') {
  await import(`../client/src/relation-translations.js?v=${Date.now()}-${Math.random()}`);
  window.currentLang = lang;
  globalThis.t = window.t;
  globalThis.tf = window.tf;
}

async function uploadCsvInDialog(st, csv) {
  showImportDialog(st);
  const file = { name: 'dados.csv', size: csv.length, text: async () => csv };
  const input = q('.import-file-input');
  Object.defineProperty(input, 'files', { value: [file] });
  input.dispatchEvent(new window.Event('change'));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.ok(q('.import-preview-table'), 'preview table should render');
}

function makeAssocAtt(entity, counterpartAtt = null) {
  return {
    attribute_kind: ['association'],
    association: {
      cardinality_min: 0,
      cardinality_max: null,
      counterparts: [{ counterpart_entity: entity, counterpart_association_att: counterpartAtt }],
    },
  };
}

/**
 * Builds a 2 x 23 relation fixture with 4 nested child items total, covering
 * diverse scalar types, Unicode, quotes, semicolons, embedded newlines,
 * non-relation text containing JSON/[Relation], null vs empty nested relation,
 * and association cells.
 */
function build2x23Fixture() {
  const columns = {
    id: 'id',
    codigo: 'string',
    nome: 'string',
    descricao: 'textarea',
    quantidade: 'int',
    preco: 'float',
    ativo: 'boolean',
    data_registo: 'date',
    criado_em: 'datetime',
    hora_inicio: 'time',
    categoria: 'select',
    prioridade: 'radio',
    nota_json_texto: 'string',
    nota_marcador_texto: 'string',
    etiqueta_a: 'string',
    etiqueta_b: 'string',
    pais: 'string',
    moeda: 'string',
    desconto: 'float',
    stock: 'int',
    linhas: 'relation',
    anexos: 'relation',
    cliente: makeAssocAtt('Customer', 'orders'),
  };
  assert.equal(Object.keys(columns).length, 23);

  const childRelRow1 = {
    pot: 'relation',
    guid: '',
    name: 'linhas',
    columns: { id: 'id', produto: 'string', qtd: 'int', preco: 'float' },
    items: [
      ['1', 'Maçã; "Fuji"\nLote A', 3, 1.5],
      ['2', 'Café — 250g', 2, 4.75],
      ['3', 'Pão "Alentejano"', 1, 2.2],
    ],
  };
  const childRelRow2 = {
    pot: 'relation',
    guid: '',
    name: 'linhas',
    columns: { id: 'id', produto: 'string', qtd: 'int', preco: 'float' },
    items: [
      ['4', 'Azeite Virgem; Extra', 1, 9.95],
    ],
  };
  const emptyNestedRel = {
    pot: 'relation',
    guid: '',
    name: 'anexos',
    columns: { id: 'id', ficheiro: 'string' },
    items: [],
  };
  const assocRow1 = {
    pot: 'relation',
    guid: '',
    name: '',
    columns: { id: 'id', entity: 'string', foreign_key: 'string' },
    rel_options: { editable: false },
    items: [['-1', 'Customer', '42']],
  };
  const assocRow2 = {
    pot: 'relation',
    guid: '',
    name: '',
    columns: { id: 'id', entity: 'string', foreign_key: 'string' },
    rel_options: { editable: false },
    items: [],
  };

  const items = [
    [
      '1',
      '0012',
      'Encomenda "Norte"; €100',
      'Primeira linha\nSegunda linha; "observação"',
      10,
      125.5,
      true,
      '2026-12-22',
      '2026-12-22T10:30:00',
      '08:15:00',
      'retalho',
      'alta',
      '{"pot":"relation","columns":{"a":"string"},"items":[["literal"]]}',
      '[Relation]',
      'ação',
      'coração',
      'Portugal',
      'EUR',
      0.15,
      50,
      childRelRow1,
      null,
      assocRow1,
    ],
    [
      '2',
      '0030',
      'Encomenda Sul',
      'Sem notas especiais',
      null,
      0,
      false,
      '',
      '',
      '',
      'grosso',
      null,
      '{nao-e-json',
      'texto normal',
      'über',
      '日本語',
      'Espanha',
      'EUR',
      null,
      0,
      childRelRow2,
      emptyNestedRel,
      assocRow2,
    ],
  ];

  const colNames = Object.keys(columns);
  const colValues = Object.values(columns);
  const colTypes = colValues.map((c) => (typeof c === 'string' ? c : 'relation'));
  const st = {
    relation: { pot: 'relation', name: 'Encomendas', columns, items },
    columnNames: colNames,
    columnTypes: colTypes,
    columnAtts: colValues,
    rel_options: { uiState: { sortedIndices: [0, 1], selectedRows: new Set(), highlightedRow: null } },
  };
  return st;
}

// ─── 1. Reversible 2 x 23 CSV round-trip (API + Dialog) ─────────────────────

test('reversible CSV round-trips a 2 x 23 relation with 4 child items, null vs empty collections, Unicode and newlines identically', async (ctx) => {
  const { writes } = setupDom(ctx);
  const source = build2x23Fixture();
  const expectedItems = structuredClone(source.relation.items);
  const totalChildren = expectedItems.reduce((sum, r) => sum + r[20].items.length, 0);
  assert.equal(totalChildren, 4);

  const csv = exportToCSV(source.relation.items, source.columnNames);
  const [table] = parseCSV(csv);
  assert.equal(table.headers.length, 23);
  assert.equal(table.rows.length, 2);
  assert.notEqual(table.rows[0][20], '[Relation]', 'reversible CSV must serialize nested relation cells as JSON');
  assert.equal(table.rows[0][13], '[Relation]', 'plain string cell containing [Relation] stays intact');

  // Direct API import into an empty copy requires explicit idContract
  const apiCopy = structuredClone(source);
  apiCopy.relation.items = [];
  const mapping = table.headers.map((value, srcIdx) => ({ srcIdx, destSelect: { value } }));
  const blockedSummary = importRowsIntoRelation(apiCopy, table, mapping);
  assert.equal(blockedSummary.imported, 0);
  assert.equal(blockedSummary.needsIdContract, true);
  assert.deepEqual(apiCopy.relation.items, []);

  const summary = importRowsIntoRelation(apiCopy, table, mapping, { idContract: 'string' });

  assert.equal(summary.imported, 2);
  assert.equal(summary.rejected, 0);
  assert.deepEqual(apiCopy.relation.items, expectedItems);
  assert.strictEqual(apiCopy.relation.items[0][21], null);
  assert.deepEqual(apiCopy.relation.items[1][21].items, []);
  // Non-relation columns keep literal JSON and [Relation] as plain strings
  assert.equal(typeof apiCopy.relation.items[0][12], 'string');
  assert.equal(apiCopy.relation.items[0][12], expectedItems[0][12]);
  assert.equal(apiCopy.relation.items[0][13], '[Relation]');

  // Dialog import into an empty copy: confirm stays disabled until contract is chosen
  const dialogCopy = structuredClone(source);
  dialogCopy.relation.items = [];
  dialogCopy.relation.name = 'Cópia';
  await uploadCsvInDialog(dialogCopy, csv);
  assert.equal(q('.import-confirm').disabled, true);
  const strRadio = q('[data-testid="radio-import-id-contract-string"]');
  assert.ok(strRadio && !strRadio.checked);
  strRadio.checked = true;
  strRadio.dispatchEvent(new window.Event('change'));
  assert.equal(q('.import-confirm').disabled, false);
  assert.match(q('.import-preview-table-wrap').textContent, /invalid_rows: 0/);
  assert.deepEqual(writes, []);
  q('.import-confirm').click();
  assert.deepEqual(dialogCopy.relation.items, expectedItems);
  assert.deepEqual(writes, ['log', 'render']);
});

// ─── 2. Export dialog CSV mode: reversible default, visual clearly labeled ──

test('export dialog defaults to reversible CSV and explicitly labels visual-only mode as non-reimportable', async (ctx) => {
  setupDom(ctx);
  await loadRealTranslations('pt');
  const st = build2x23Fixture();
  const blobs = [];
  ctx.mock.method(URL, 'createObjectURL', (blob) => { blobs.push(blob); return 'blob:csv'; });
  ctx.mock.method(window.HTMLAnchorElement.prototype, 'click', () => {});

  // Default export is reversible
  showExportDialog(st);
  const revRadio = q('input[name="export-csv-mode"][value="reversible"]');
  const visRadio = q('input[name="export-csv-mode"][value="visual"]');
  assert.ok(revRadio && revRadio.checked, 'reversible CSV must be checked by default');
  assert.ok(visRadio && !visRadio.checked);
  assert.match(visRadio.parentElement.textContent, /não reimportável/i);

  // Switching format hides CSV mode section
  const xmlRadio = q('input[name="export-format"][value="xml"]');
  xmlRadio.checked = true;
  xmlRadio.dispatchEvent(new window.Event('change'));
  assert.equal(q('.export-csv-mode-section').style.display, 'none');

  const csvRadio = q('input[name="export-format"][value="csv"]');
  csvRadio.checked = true;
  csvRadio.dispatchEvent(new window.Event('change'));
  assert.equal(q('.export-csv-mode-section').style.display, '');

  q('.export-confirm').click();
  const reversibleText = await blobs[0].text();
  assert.ok(reversibleText.includes('"pot":""relation""') || reversibleText.includes('""pot"":""relation""'));

  // Explicit visual-only export emits [Relation]
  showExportDialog(st);
  q('input[name="export-csv-mode"][value="visual"]').checked = true;
  q('.export-confirm').click();
  const visualText = await blobs[1].text();
  assert.ok(visualText.includes('[Relation]'));
});

// ─── 3. Legacy [Relation] CSV rejected before commitImport ──────────────────

test('legacy [Relation] CSV fails before commitImport with row, column, reason and remediation (API + dialog)', async (ctx) => {
  const { writes } = setupDom(ctx);
  await loadRealTranslations('en');
  const source = build2x23Fixture();
  const legacyCsv = exportToCSV(source.relation.items, source.columnNames, { visualOnly: true });
  const [table] = parseCSV(legacyCsv);

  // Direct API
  const apiCopy = structuredClone(source);
  apiCopy.relation.items = [];
  const mapping = table.headers.map((value, srcIdx) => ({ srcIdx, destSelect: { value } }));
  const summary = importRowsIntoRelation(apiCopy, table, mapping, { idContract: 'string' });

  assert.equal(summary.imported, 0);
  assert.equal(summary.rejected, 2);
  assert.deepEqual(apiCopy.relation.items, []);
  assert.ok(summary.sampleErrors.length >= 2);
  const firstErr = summary.sampleErrors[0];
  assert.equal(firstErr.field, 'linhas');
  assert.match(firstErr.message, /Row 1/);
  assert.match(firstErr.message, /linhas/);
  assert.match(firstErr.message, /\[Relation\]/);
  assert.match(firstErr.message, /reversible CSV/i);

  // Dialog flow: preview flags rows, Confirm opens review instead of committing
  const dialogCopy = structuredClone(source);
  dialogCopy.relation.items = [];
  await uploadCsvInDialog(dialogCopy, legacyCsv);
  const strRadio = q('[data-testid="radio-import-id-contract-string"]');
  strRadio.checked = true;
  strRadio.dispatchEvent(new window.Event('change'));
  assert.match(q('.import-preview-table-wrap').textContent, /Invalid rows: 2/);
  q('.import-confirm').click();

  // Review opened, commitImport was NOT called
  assert.deepEqual(dialogCopy.relation.items, []);
  assert.deepEqual(writes, []);
  const failureList = q('[data-testid="list-import-failures"]');
  assert.ok(failureList, 'review screen must show failed rows');
  assert.equal(all('.import-results-row').length, 2);
  assert.match(failureList.textContent, /Row 1/);
  assert.match(failureList.textContent, /linhas/);
  assert.match(failureList.textContent, /\[Relation\]/);
  assert.match(failureList.textContent, /reversible CSV/i);

  // Even confirming from the review screen without fixing imports 0 rows
  q('[data-testid="button-import-review-confirm"]').click();
  assert.deepEqual(dialogCopy.relation.items, []);
});

// ─── 4. Malformed nested relation JSON & structure diagnostics ──────────────

test('malformed nested relation JSON and invalid structures are rejected with explicit diagnostics', () => {
  const cases = [
    { raw: '{not-valid-json', code: 'invalid_json' },
    { raw: '123', code: 'invalid_pot' },
    { raw: '[]', code: 'invalid_pot' },
    { raw: JSON.stringify({ pot: 'other', columns: {}, items: [] }), code: 'invalid_pot' },
    { raw: JSON.stringify({ pot: 'relation', columns: [], items: [] }), code: 'invalid_columns' },
    { raw: JSON.stringify({ pot: 'relation', columns: null, items: [] }), code: 'invalid_columns' },
    { raw: JSON.stringify({ pot: 'relation', columns: { a: 'string' }, items: {} }), code: 'invalid_items' },
    { raw: JSON.stringify({ pot: 'relation', columns: { a: 'string' }, items: ['bad-row'] }), code: 'invalid_items' },
    { raw: JSON.stringify({ pot: 'relation', columns: { a: 'string', b: 'int' }, items: [['only-one']] }), code: 'invalid_row_width' },
    { raw: '[Relation]', code: 'legacy_relation_placeholder' },
  ];

  for (const tc of cases) {
    const res = parseNestedRelationCell(tc.raw, { colName: 'filhos', att: null, rowNum: 3 });
    assert.equal(res.ok, false, `expected failure for ${tc.raw}`);
    assert.equal(res.code, tc.code);
    assert.match(res.message, /Row 3/);
    assert.match(res.message, /filhos/);
    assert.match(res.message, /reversible CSV/i);
  }

  // Direct object validation also enforces row width and pot
  assert.equal(validateNestedRelationValue({ pot: 'relation', columns: { a: 'string' }, items: [] }, 'filhos', 1).ok, true);
  assert.equal(validateNestedRelationValue({ pot: 'relation', columns: { a: 'string' }, items: [['x', 'y']] }, 'filhos', 2).ok, false);
});

// ─── 5. Non-relation columns untouched; association columns dual support ────

test('non-relation columns are never parsed as nested JSON; association columns accept IDs and valid JSON while rejecting [Relation] and bad JSON', () => {
  setAssociationDeps({ all_entities: {} });
  const att = makeAssocAtt('Customer', 'orders');
  const columns = { id: 'id', text: 'string', note: 'textarea', customer: att };
  const makeSt = () => ({
    relation: { name: 'Order', columns, items: [] },
    columnNames: Object.keys(columns),
    columnTypes: ['id', 'string', 'textarea', 'relation'],
    columnAtts: [null, null, null, att],
  });
  const map = ['text', 'note', 'customer'].map((value, srcIdx) => ({ srcIdx, destSelect: { value } }));

  // 1) Plain counterpart ID + non-relation columns holding literal JSON/[Relation]
  const st1 = makeSt();
  const synced = [];
  const res1 = importRowsIntoRelation(
    st1,
    { rows: [['[Relation]', '{"pot":"relation","columns":{},"items":[]}', '42']] },
    map,
    { syncCounterpartAssociation: (...args) => synced.push(args) },
  );
  assert.equal(res1.imported, 1);
  assert.equal(res1.rejected, 0);
  assert.equal(st1.relation.items[0][1], '[Relation]');
  assert.equal(st1.relation.items[0][2], '{"pot":"relation","columns":{},"items":[]}');
  assert.equal(st1.relation.items[0][3].pot, 'relation');
  assert.deepEqual(st1.relation.items[0][3].items[0], ['-1', 'Customer', '42']);
  assert.equal(synced.length, 1);

  // 2) Valid nested relation JSON on association column
  const st2 = makeSt();
  const validAssocJson = JSON.stringify({
    pot: 'relation',
    columns: { id: 'id', entity: 'string', foreign_key: 'string' },
    items: [['-1', 'Customer', '99']],
  });
  const res2 = importRowsIntoRelation(st2, { rows: [['ok', 'ok', validAssocJson]] }, map);
  assert.equal(res2.imported, 1);
  assert.deepEqual(st2.relation.items[0][3].items[0], ['-1', 'Customer', '99']);

  // 3) [Relation] and malformed JSON on association column are rejected
  const st3 = makeSt();
  const res3 = importRowsIntoRelation(
    st3,
    {
      rows: [
        ['a', 'b', '[Relation]'],
        ['a', 'b', '{"pot":"wrong","columns":{},"items":[]}'],
        ['a', 'b', '{broken'],
      ],
    },
    map,
  );
  assert.equal(res3.imported, 0);
  assert.equal(res3.rejected, 3);
  assert.deepEqual(st3.relation.items, []);
});

// ─── 6. ID normalization and 1 vs "1" collision rejection ───────────────────

test('ID normalization respects string vs numeric contracts and rejects 1 vs "1" collisions within batch and against existing items', async (ctx) => {
  setupDom(ctx);
  await loadRealTranslations('en');

  // A) String ID contract: 1 normalizes to "1"; 1 vs "1" collides within batch and against existing
  const stStr = {
    relation: { name: 'Items', columns: { id: 'id', name: 'string' }, items: [['1', 'Existing']] },
    columnNames: ['id', 'name'],
    columnTypes: ['id', 'string'],
    columnAtts: ['id', 'string'],
  };
  assert.equal(getIdColumnContract(stStr, 0), 'string');
  const map = ['id', 'name'].map((value, srcIdx) => ({ srcIdx, destSelect: { value } }));

  const resExisting = importRowsIntoRelation(stStr, { rows: [[1, 'CollidesWithExisting'], ['2', 'Fresh'], [2, 'CollidesInBatch']] }, map);
  assert.equal(resExisting.imported, 1);
  assert.equal(resExisting.rejected, 2);
  assert.deepEqual(stStr.relation.items, [['1', 'Existing'], ['2', 'Fresh']]);
  assert.match(resExisting.sampleErrors[0].message, /Row 1/);
  assert.match(resExisting.sampleErrors[0].message, /ID collision/);
  assert.match(resExisting.sampleErrors[1].message, /Row 3/);

  // B) Numeric ID contract (explicit via attribute_kind: ['id', 'int'])
  const idNumAtt = { attribute_kind: ['id', 'int'] };
  const stNum = {
    relation: { name: 'Nums', columns: { id: idNumAtt, name: 'string' }, items: [[1, 'One']] },
    columnNames: ['id', 'name'],
    columnTypes: ['id', 'string'],
    columnAtts: [idNumAtt, 'string'],
  };
  assert.equal(getIdColumnContract(stNum, 0), 'numeric');
  assert.deepEqual(normalizeImportId('42', 'numeric', 'id', 1), { ok: true, value: 42 });
  assert.equal(normalizeImportId('abc', 'numeric', 'id', 1).ok, false);

  const resNum = importRowsIntoRelation(
    stNum,
    { rows: [['1', 'DupStringAgainstNum'], ['2', 'ValidNum'], ['abc', 'InvalidNum'], ['', 'AutoNum']] },
    map,
  );
  assert.equal(resNum.imported, 2);
  assert.equal(resNum.rejected, 2);
  assert.deepEqual(stNum.relation.items, [[1, 'One'], [2, 'ValidNum'], [3, 'AutoNum']]);
  assert.equal(typeof stNum.relation.items[1][0], 'number');
  assert.equal(typeof stNum.relation.items[2][0], 'number');

  // C) Dialog flow: colliding ID in CSV opens review, never commits silently, and fixing ID allows commit
  const stDlg = {
    relation: { name: 'Items', columns: { id: 'id', name: 'string' }, items: [['1', 'Existing']] },
    columnNames: ['id', 'name'],
    columnTypes: ['id', 'string'],
    columnAtts: ['id', 'string'],
  };
  await uploadCsvInDialog(stDlg, 'id;name\n1;Dup\n');
  assert.match(q('.import-preview-table-wrap').textContent, /Invalid rows: 1/);
  q('.import-confirm').click();
  assert.equal(stDlg.relation.items.length, 1, 'colliding row must not commit');
  assert.ok(q('[data-testid="list-import-failures"]'));
  assert.match(q('[data-testid="list-import-failures"]').textContent, /ID collision/);

  // Fix ID in review and re-validate
  const idInput = q('.import-results-row .import-retry-input[data-field-idx="0"]');
  idInput.value = '2';
  q('[data-testid="button-import-revalidate"]').click();
  assert.equal(q('[data-testid="list-import-failures"]'), null);
  q('[data-testid="button-import-review-confirm"]').click();
  assert.deepEqual(stDlg.relation.items, [['1', 'Existing'], ['2', 'Dup']]);
});

// ─── 7. All 6 translation languages present & interpolated ──────────────────

test('all new export mode and import diagnostic keys exist in all 6 languages (pt, en, es, fr, it, de)', async (ctx) => {
  setupDom(ctx);
  await loadRealTranslations('pt');
  const langs = ['pt', 'en', 'es', 'fr', 'it', 'de'];
  const keys = [
    'relation.export.csv_mode',
    'relation.export.csv_mode_reversible',
    'relation.export.csv_mode_visual',
    'relation.import.relation_legacy_placeholder',
    'relation.import.relation_invalid_json',
    'relation.import.relation_invalid_pot',
    'relation.import.relation_invalid_columns',
    'relation.import.relation_invalid_items',
    'relation.import.relation_invalid_row_width',
    'relation.import.id_invalid_numeric',
    'relation.import.id_contract_required_error',
    'relation.import.id_contract_required_api',
    'relation.import.id_contract_title',
    'relation.import.id_contract_prompt',
    'relation.import.id_contract_text_label',
    'relation.import.id_contract_text_hint',
    'relation.import.id_contract_integer_label',
    'relation.import.id_contract_integer_hint',
    'relation.import.id_contract_json_hint',
    'relation.import.id_contract_required_notice',
    'relation.import.id_collision',
  ];

  for (const lang of langs) {
    window.currentLang = lang;
    for (const key of keys) {
      const entry = window.RELATION_TRANSLATIONS[key];
      assert.ok(entry, `missing key ${key}`);
      assert.ok(typeof entry[lang] === 'string' && entry[lang].trim().length > 0, `missing ${lang} for ${key}`);
      const rendered = window.tf(key, { row: 2, column: 'linhas', childRow: 1, found: 1, expected: 3, value: 'x', id: '1' });
      assert.notEqual(rendered, key);
      assert.ok(!rendered.includes('{row}') && !rendered.includes('{column}'), `unreplaced placeholder in ${lang}:${key}`);
    }
  }
});

// ─── 8. REG-03: ID contract hierarchy, strict validation, and preview choice ──

test('getIdColumnContract respects explicit model priority, homogeneous samples, and returns null for empty/heterogeneous samples', () => {
  const make = (idDef, items) => ({
    relation: { name: 'R', columns: { id: idDef, name: 'string' }, items },
    columnNames: ['id', 'name'],
    columnTypes: ['id', 'string'],
    columnAtts: [idDef, 'string'],
  });

  // Explicit model type always wins over existing data
  assert.equal(getIdColumnContract(make({ attribute_kind: ['id', 'int'] }, [['1', 'a']]), 0), 'numeric');
  assert.equal(getIdColumnContract(make({ id_type: 'integer' }, []), 0), 'numeric');
  assert.equal(getIdColumnContract(make({ numeric: true }, [['1', 'a'], [2, 'b']]), 0), 'numeric');
  assert.equal(getIdColumnContract(make({ id_type: 'string' }, [[1, 'a'], [2, 'b']]), 0), 'string');
  assert.equal(getIdColumnContract(make({ attribute_kind: ['id', 'string'] }, [[1, 'a']]), 0), 'string');

  // Without explicit model type: homogeneous samples resolve automatically
  assert.equal(getIdColumnContract(make('id', [[1, 'a'], [2, 'b']]), 0), 'numeric');
  assert.equal(getIdColumnContract(make('id', [['001', 'a'], ['A01', 'b']]), 0), 'string');

  // Without explicit model type: empty or heterogeneous/unsafe samples stay undetermined (null)
  assert.equal(getIdColumnContract(make('id', []), 0), null);
  assert.equal(getIdColumnContract(make('id', [[1, 'a'], ['2', 'b']]), 0), null);
  assert.equal(getIdColumnContract(make('id', [[1, 'a'], [1.5, 'b']]), 0), null);
  assert.equal(getIdColumnContract(make('id', [[Number.MAX_SAFE_INTEGER + 1, 'a']]), 0), null);
});

test('normalizeImportId enforces strict safe integers in numeric contract and preserves verbatim strings in text contract', () => {
  // Missing contract always fails
  assert.equal(normalizeImportId('1', null, 'id', 1).ok, false);
  assert.equal(normalizeImportId('', null, 'id', 1).ok, false);
  assert.equal(normalizeImportId('1', undefined, 'id', 1).code, 'id_contract_required');

  // Strict Integer contract
  assert.deepEqual(normalizeImportId('0', 'numeric', 'id', 1), { ok: true, value: 0 });
  assert.deepEqual(normalizeImportId('1', 'numeric', 'id', 1), { ok: true, value: 1 });
  assert.deepEqual(normalizeImportId('-42', 'numeric', 'id', 1), { ok: true, value: -42 });
  assert.deepEqual(normalizeImportId(String(Number.MAX_SAFE_INTEGER), 'numeric', 'id', 1), { ok: true, value: Number.MAX_SAFE_INTEGER });
  assert.deepEqual(normalizeImportId(2, 'numeric', 'id', 1), { ok: true, value: 2 });

  for (const bad of ['001', '01', '00', '-0', '-01', '+1', '1.5', '2.0', '1e3', '9007199254740992', '-9007199254740992', 'abc', 1.5, 9007199254740992, NaN]) {
    const res = normalizeImportId(bad, 'numeric', 'id', 1);
    assert.equal(res.ok, false, `numeric contract must reject ${JSON.stringify(bad)}`);
    assert.equal(res.code, 'invalid_numeric_id');
  }

  // Text contract preserves leading zeros, digits and alphanumeric codes verbatim
  assert.deepEqual(normalizeImportId('001', 'string', 'id', 1), { ok: true, value: '001' });
  assert.deepEqual(normalizeImportId('1', 'string', 'id', 1), { ok: true, value: '1' });
  assert.deepEqual(normalizeImportId('A01', 'string', 'id', 1), { ok: true, value: 'A01' });
  assert.deepEqual(normalizeImportId(1, 'string', 'id', 1), { ok: true, value: '1' });
});

test('REG-03: numeric IDs 1 and 2 with 4 children (2 per record), booleans, dates and newlines require choice in empty target, cancel safely, and round-trip strictly', async (ctx) => {
  const { writes } = setupDom(ctx);
  await loadRealTranslations('pt');

  const columns = {
    id: 'id',
    nome: 'string',
    ativo: 'boolean',
    data_registo: 'date',
    notas: 'textarea',
    filhos: 'relation',
  };
  const makeChild = (id, label) => [id, label];
  const sourceItems = [
    [
      1,
      'Primeiro',
      true,
      '2026-12-22',
      'Linha 1\nLinha 2',
      {
        pot: 'relation',
        guid: '',
        name: 'filhos',
        columns: { id: 'id', titulo: 'string' },
        items: [makeChild(101, 'Filho A1'), makeChild(102, 'Filho A2')],
      },
    ],
    [
      2,
      'Segundo',
      false,
      '2026-12-23',
      'Nota A\nNota B',
      {
        pot: 'relation',
        guid: '',
        name: 'filhos',
        columns: { id: 'id', titulo: 'string' },
        items: [makeChild(201, 'Filho B1'), makeChild(202, 'Filho B2')],
      },
    ],
  ];
  const colNames = Object.keys(columns);
  const csv = exportToCSV(sourceItems, colNames);
  const expected = structuredClone(sourceItems);

  const makeEmptyTarget = () => ({
    relation: { pot: 'relation', name: 'Destino', columns: structuredClone(columns), items: [] },
    columnNames: colNames.slice(),
    columnTypes: ['id', 'string', 'boolean', 'date', 'textarea', 'relation'],
    columnAtts: Object.values(columns),
  });

  // 1) Upload into empty destination: picker appears with no pre-selection, examples, warning, JSON recommendation; Confirm disabled
  const target = makeEmptyTarget();
  await uploadCsvInDialog(target, csv);

  const picker = q('[data-testid="import-id-contract-picker"]');
  assert.ok(picker, 'ID contract picker must render when destination has no safe contract');
  const strRadio = q('[data-testid="radio-import-id-contract-string"]');
  const numRadio = q('[data-testid="radio-import-id-contract-numeric"]');
  assert.equal(strRadio.checked, false, 'Text option must not be pre-selected');
  assert.equal(numRadio.checked, false, 'Integer option must not be pre-selected');
  assert.match(picker.textContent, /001/);
  assert.match(picker.textContent, /A01/);
  assert.match(picker.textContent, /1\.5/);
  assert.match(picker.textContent, /JSON/i);
  assert.ok(q('[data-testid="text-import-id-contract-required"]'));
  assert.equal(q('.import-confirm').disabled, true, 'Confirm must be disabled before choice');

  // Even a direct click attempt while disabled must not mutate destination
  q('.import-confirm').click();
  assert.deepStrictEqual(target.relation.items, []);
  assert.deepStrictEqual(writes, []);

  // 2) Cancel in preview leaves destination untouched
  q('.import-cancel').click();
  assert.equal(q('.import-dialog'), null);
  assert.deepStrictEqual(target.relation.items, []);
  assert.deepStrictEqual(writes, []);

  // 3) Re-upload and choose Integer -> strict equality for IDs 1 & 2, 4 children, booleans, dates, newlines
  await uploadCsvInDialog(target, csv);
  const numRadio2 = q('[data-testid="radio-import-id-contract-numeric"]');
  numRadio2.checked = true;
  numRadio2.dispatchEvent(new window.Event('change'));
  assert.equal(q('.import-confirm').disabled, false);
  assert.equal(q('[data-testid="text-import-id-contract-required"]'), null);
  assert.match(q('.import-preview-table').textContent, /"1" → 1/);
  assert.match(q('.import-preview-table').textContent, /"2" → 2/);

  q('.import-confirm').click();
  assert.deepStrictEqual(target.relation.items, expected);
  assert.strictEqual(typeof target.relation.items[0][0], 'number');
  assert.strictEqual(typeof target.relation.items[1][0], 'number');
  assert.strictEqual(target.relation.items[0][5].items.length + target.relation.items[1][5].items.length, 4);
  assert.strictEqual(target.relation.items[0][2], true);
  assert.strictEqual(target.relation.items[1][2], false);
  assert.strictEqual(target.relation.items[0][3], '2026-12-22');
  assert.strictEqual(target.relation.items[0][4], 'Linha 1\nLinha 2');

  // 4) Direct API also blocks without idContract and preserves strict numeric equality with idContract: 'numeric'
  const apiTarget = makeEmptyTarget();
  const [table] = parseCSV(csv);
  const map = table.headers.map((value, srcIdx) => ({ srcIdx, destSelect: { value } }));
  const blocked = importRowsIntoRelation(apiTarget, table, map);
  assert.equal(blocked.imported, 0);
  assert.equal(blocked.needsIdContract, true);
  assert.deepStrictEqual(apiTarget.relation.items, []);

  const okRes = importRowsIntoRelation(apiTarget, table, map, { idContract: 'numeric' });
  assert.equal(okRes.imported, 2);
  assert.equal(okRes.rejected, 0);
  assert.deepStrictEqual(apiTarget.relation.items, expected);
});

test('REG-03: text vs integer contracts enforce strict rejection, verbatim text, collision blocking, and reset choice on mapping/file change', async (ctx) => {
  setupDom(ctx);
  await loadRealTranslations('en');

  const makeEmpty = () => ({
    relation: { pot: 'relation', name: 'Keys', columns: { id: 'id', label: 'string' }, items: [] },
    columnNames: ['id', 'label'],
    columnTypes: ['id', 'string'],
    columnAtts: ['id', 'string'],
  });

  // A) Text contract preserves "001", "1", "A01" verbatim and blocks duplicate "001"
  const stText = makeEmpty();
  await uploadCsvInDialog(stText, 'id;label\n001;ZeroOne\n1;One\nA01;Alpha\n001;DupZeroOne\n');
  const strRadio = q('[data-testid="radio-import-id-contract-string"]');
  strRadio.checked = true;
  strRadio.dispatchEvent(new window.Event('change'));
  assert.match(q('.import-preview-table-wrap').textContent, /Invalid rows: 1/);
  q('.import-confirm').click();
  // Review opens for colliding row 4; confirm remaining 3 valid rows
  assert.ok(q('[data-testid="list-import-failures"]'));
  assert.match(q('[data-testid="list-import-failures"]').textContent, /ID collision/);
  q('[data-testid="button-import-review-confirm"]').click();
  assert.deepStrictEqual(stText.relation.items, [['001', 'ZeroOne'], ['1', 'One'], ['A01', 'Alpha']]);

  // B) Integer contract rejects "001", "1.5", "9007199254740992" and duplicate "2"; fixing in review still enforces integer contract
  const stInt = makeEmpty();
  await uploadCsvInDialog(stInt, 'id;label\n2;Two\n001;LeadZero\n1.5;Frac\n9007199254740992;TooBig\n2;DupTwo\n');
  const numRadio = q('[data-testid="radio-import-id-contract-numeric"]');
  numRadio.checked = true;
  numRadio.dispatchEvent(new window.Event('change'));
  assert.match(q('.import-preview-table-wrap').textContent, /Invalid rows: 4/);
  q('.import-confirm').click();
  assert.equal(all('.import-results-row').length, 4);

  // Fix row 2 ("001") -> "03" (still rejected as leading zero under Integer contract), then -> "3" (accepted as number 3)
  const row2Input = q('[data-testid="row-import-failure-2"] .import-retry-input[data-field-idx="0"]');
  row2Input.value = '03';
  q('[data-testid="button-import-revalidate"]').click();
  assert.equal(all('.import-results-row').length, 4, 'leading zero in review must still be rejected');

  const row2InputAgain = q('[data-testid="row-import-failure-2"] .import-retry-input[data-field-idx="0"]');
  row2InputAgain.value = '3';
  q('[data-testid="button-import-revalidate"]').click();
  assert.equal(all('.import-results-row').length, 3);

  q('[data-testid="button-import-review-confirm"]').click();
  assert.deepStrictEqual(stInt.relation.items, [[2, 'Two'], [3, 'LeadZero']]);

  // C) Changing column mapping clears chosen contract and re-blocks confirm when ID is re-mapped
  const stReset = makeEmpty();
  await uploadCsvInDialog(stReset, 'id;label\n1;One\n');
  const numRadioReset = q('[data-testid="radio-import-id-contract-numeric"]');
  numRadioReset.checked = true;
  numRadioReset.dispatchEvent(new window.Event('change'));
  assert.equal(q('.import-confirm').disabled, false);

  // Change mapping on second column -> resets chosenIdContract -> confirm disabled again
  const destSelects = all('.import-mapping-dest');
  destSelects[1].value = '';
  destSelects[1].dispatchEvent(new window.Event('change'));
  assert.equal(q('.import-confirm').disabled, true, 'changing mapping must clear ID contract choice');
  assert.equal(q('[data-testid="radio-import-id-contract-numeric"]').checked, false);

  // Unmap ID column completely -> picker disappears and confirm is enabled
  destSelects[0].value = '';
  destSelects[0].dispatchEvent(new window.Event('change'));
  destSelects[1].value = 'label';
  destSelects[1].dispatchEvent(new window.Event('change'));
  assert.equal(q('[data-testid="import-id-contract-picker"]'), null);
  assert.equal(q('.import-confirm').disabled, false);
  q('.import-cancel').click();

  // D) Homogeneous existing numeric sample skips picker automatically
  const stHomog = {
    relation: { pot: 'relation', name: 'Homog', columns: { id: 'id', label: 'string' }, items: [[10, 'Existing']] },
    columnNames: ['id', 'label'],
    columnTypes: ['id', 'string'],
    columnAtts: ['id', 'string'],
  };
  await uploadCsvInDialog(stHomog, 'id;label\n11;New\n');
  assert.equal(q('[data-testid="import-id-contract-picker"]'), null);
  assert.equal(q('.import-confirm').disabled, false);
  q('.import-confirm').click();
  assert.deepStrictEqual(stHomog.relation.items, [[10, 'Existing'], [11, 'New']]);
});
