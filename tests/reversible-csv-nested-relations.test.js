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

  // Direct API import into an empty copy
  const apiCopy = structuredClone(source);
  apiCopy.relation.items = [];
  const mapping = table.headers.map((value, srcIdx) => ({ srcIdx, destSelect: { value } }));
  const summary = importRowsIntoRelation(apiCopy, table, mapping);

  assert.equal(summary.imported, 2);
  assert.equal(summary.rejected, 0);
  assert.deepEqual(apiCopy.relation.items, expectedItems);
  assert.strictEqual(apiCopy.relation.items[0][21], null);
  assert.deepEqual(apiCopy.relation.items[1][21].items, []);
  // Non-relation columns keep literal JSON and [Relation] as plain strings
  assert.equal(typeof apiCopy.relation.items[0][12], 'string');
  assert.equal(apiCopy.relation.items[0][12], expectedItems[0][12]);
  assert.equal(apiCopy.relation.items[0][13], '[Relation]');

  // Dialog import into an empty copy
  const dialogCopy = structuredClone(source);
  dialogCopy.relation.items = [];
  dialogCopy.relation.name = 'Cópia';
  await uploadCsvInDialog(dialogCopy, csv);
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
  const summary = importRowsIntoRelation(apiCopy, table, mapping);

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
