import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

registerGlobalsTeardown();
const dom = new JSDOM('<!doctype html><html><body></body></html>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
window.t = (key) => key;
window.tf = (key) => key;

import {
  canonicalizeRecommendedAttribute,
} from '../client/src/core/constants.js';
import {
  expandAttToFull,
  filterAttDefaults,
} from '../client/src/data/schema.js';
import {
  getDeclaredUniqueColumnIndices,
  getNewFastColumnIndices,
  handleRowOperation,
  showRowCopyDialog,
  showRowNewDialog,
  showRowOperationsMenu,
  setRowOpsDeps,
} from '../client/src/ui/row-operations.js';
import {
  handleAlwaysVisibleAction,
  setAdvancedSearchDeps,
} from '../client/src/ui/advanced-search.js';
import {
  _setRbacDeps,
  invalidateRbacCache,
} from '../client/src/core/rbac.js';
await import('../client/src/relation-translations.js');
const RELATION_TRANSLATIONS = window.RELATION_TRANSLATIONS;
window.t = (key) => key;
window.tf = (key) => key;

function makeState(columns, items = [], relOptions = {}) {
  return {
    columnNames: columns.map((column) => column.name),
    columnTypes: columns.map((column) => column.type || 'string'),
    _atts: columns.map((column) => column.att || null),
    relation: { items, rel_options: relOptions },
  };
}

function setAttributeLookup() {
  setRowOpsDeps({ getAtt: (st, index) => st._atts[index] || null });
}

function installUiDeps(toasts = [], extra = {}) {
  setRowOpsDeps({
    closeAllMenus() {},
    getAtt: (st, index) => st._atts[index] || null,
    getAttFullName: (st, index) => st.columnNames[index],
    getAttDisplayName: (st, index) => st.columnNames[index],
    createEditInputHtml(type, value, colIdx) {
      return `<input class="row-edit-input" data-col="${colIdx}" value="${String(value ?? '').replaceAll('&', '&amp;').replaceAll('"', '&quot;')}">`;
    },
    showToast(message, type) { toasts.push({ message, type }); },
    renderTable() {},
    updateJsonOutput() {},
    outputRelationState() {},
    updateSelectSupplementaryOnSave() {},
    getColumnOptions() { return {}; },
    isMultiBehavior() { return false; },
    ...extra,
  });
}

function uiState(columns, items = []) {
  const defs = Object.fromEntries(columns.map((column) => [
    column.name,
    column.att || column.type || 'string',
  ]));
  const atts = columns.map((column) => column.att || null);
  const relOptions = { single_item_mode: 'dialog', show_id: true, label_field_top_down: true };
  return {
    relation: { pot: 'relation', name: 'Fictitious', columns: defs, items, rel_options: relOptions, options: {}, log: [] },
    rel_options: relOptions,
    columnNames: columns.map((column) => column.name),
    columnTypes: columns.map((column) => column.type || 'string'),
    columnAtts: atts,
    _atts: atts,
  };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test('recommended property is canonicalized in schema reads and writes', () => {
  const legacy = { attribute_kind: ['text'], recomended: true };
  assert.equal(canonicalizeRecommendedAttribute(legacy).recommended, true);
  const expanded = expandAttToFull(legacy);
  assert.equal(expanded.recommended, true);
  assert.equal(Object.hasOwn(expanded, 'recomended'), false);
  const compact = filterAttDefaults(legacy);
  assert.equal(compact.recommended, true);
  assert.equal(Object.hasOwn(compact, 'recomended'), false);
});

test('New Fast selects mandatory and recommended fields including primitive columns', () => {
  setAttributeLookup();
  const st = makeState([
    { name: 'id', type: 'id' },
    { name: 'required', att: { mandatory: true } },
    { name: 'suggested', att: { recommended: true } },
    { name: 'ordinary' },
    { name: 'readonly', att: { recommended: true, readonly: true } },
  ]);
  assert.deepEqual([...getNewFastColumnIndices(st)], [1, 2]);

  const manyColumns = [
    { name: 'id', type: 'id' },
    { name: 'displayName', att: { mandatory: true } },
    { name: 'email', att: { recommended: true } },
    ...Array.from({ length: 36 }, (_, index) => ({ name: `extra_${index}` })),
  ];
  assert.equal(manyColumns.length, 39);
  assert.deepEqual([...getNewFastColumnIndices(makeState(manyColumns))], [1, 2]);
});

test('New Fast falls back to editable identity and description fields', () => {
  setAttributeLookup();
  const st = makeState([
    { name: 'id', type: 'id' },
    { name: 'name' },
    { name: 'shortDescription' },
    { name: 'notes' },
    { name: 'private_description', att: { readonly: true } },
  ]);
  assert.deepEqual([...getNewFastColumnIndices(st)], [1, 2]);
});

test('copy collision fields follow declared uniqueness only', () => {
  setAttributeLookup();
  const st = makeState([
    { name: 'id', type: 'id' },
    { name: 'code', att: { unique_in_relation: true } },
    { name: 'StandardCode' },
    { name: 'locale' },
    { name: 'key' },
  ], [[1, 'X1', 'STD', 'pt', 'alpha']], {
    unique_candidate_keys: [['locale', 'key']],
  });

  assert.deepEqual(
    [...getDeclaredUniqueColumnIndices(st, [2, 'X1', 'STD', 'pt', 'alpha'])].sort(),
    [1, 3, 4],
  );
  assert.deepEqual(
    [...getDeclaredUniqueColumnIndices(st, [3, 'X2', 'STD', 'pt', 'beta'])],
    [],
    'StandardCode is not presumed unique',
  );
});

test('New Fast validates hidden fields, resets defaults, and saves one row per click', async () => {
  const toasts = [];
  installUiDeps(toasts);
  const st = uiState([
    { name: 'id', type: 'id' },
    { name: 'name', att: { attribute_kind: ['text'], mandatory: true } },
    { name: 'details', att: { attribute_kind: ['text'], default_value: 'starter' } },
    { name: 'hidden_required', att: { attribute_kind: ['text'], validations: [{ type: 'required' }] } },
  ]);

  showRowNewDialog(st, -1, 'new-fast');
  await tick();
  const content = document.querySelector('.content-dialog') ||
    document.querySelector('[id^="content-dialog-"] .popup-content-body');
  assert.ok(content);
  const name = content.querySelector('[data-col="1"]');
  const detailsField = content.querySelector('[data-field-col="2"]');
  const hiddenRequiredField = content.querySelector('[data-field-col="3"]');
  assert.equal(detailsField.classList.contains('new-fast-field-hidden'), true);
  assert.equal(hiddenRequiredField.classList.contains('new-fast-field-hidden'), true);

  const footer = document.querySelector('.filter-dialog-footer');
  const toggle = footer.querySelector('.toggle-new-fast-fields');
  toggle.click();
  assert.equal(detailsField.classList.contains('new-fast-field-hidden'), false, 'Show all reveals every field');
  toggle.click();
  assert.equal(detailsField.classList.contains('new-fast-field-hidden'), true, 'Show fewer returns to the quick selection');

  name.value = 'A';
  footer.querySelector('.save-and-new').click();
  assert.equal(st.relation.items.length, 0, 'a hidden required field blocks insertion');
  assert.equal(hiddenRequiredField.classList.contains('new-fast-field-hidden'), false, 'failed validation expands fields');
  assert.equal(document.activeElement, content.querySelector('[data-col="3"]'), 'the first hidden validation error receives focus');
  assert.ok(toasts.some((toast) => toast.type === 'error'));

  content.querySelector('[data-col="3"]').value = 'valid';
  footer.querySelector('.clear-form').click();
  assert.equal(st.relation.items.length, 0, 'clear does not insert a row');
  assert.equal(content.querySelector('[data-col="2"]').value, 'starter', 'clear restores the configured default');
  assert.equal(content.querySelector('[data-field-col="2"]').classList.contains('new-fast-field-hidden'), true, 'clear restores the compact quick form');

  content.querySelector('[data-col="1"]').value = 'A';
  content.querySelector('[data-col="3"]').value = 'valid A';
  footer.querySelector('.save-and-new').click();
  assert.equal(st.relation.items.length, 1);
  assert.equal(content.querySelector('[data-col="2"]').value, 'starter');
  content.querySelector('[data-col="1"]').value = 'B';
  content.querySelector('[data-col="3"]').value = 'valid B';
  footer.querySelector('.save-record').click();
  assert.equal(st.relation.items.length, 2);
  assert.deepEqual(st.relation.items.map((row) => row[1]), ['A', 'B']);
  document.querySelectorAll('[id^="content-dialog-"], .nested-relation-overlay').forEach((el) => el.remove());
});

test('New renders primitive columns and cancelling does not create a record', async () => {
  installUiDeps();
  const st = uiState([
    { name: 'id', type: 'id' },
    { name: 'plain_string', type: 'string' },
    { name: 'plain_int', type: 'int' },
  ]);
  showRowNewDialog(st, -1, 'new');
  await tick();
  const content = document.querySelector('[id^="content-dialog-"] .popup-content-body');
  assert.ok(content.querySelector('[data-col="1"]'));
  assert.ok(content.querySelector('[data-col="2"]'));
  assert.equal(content.querySelectorAll('.new-fast-field-hidden').length, 0);
  document.querySelector('.close-popup').click();
  assert.equal(st.relation.items.length, 0);
});

test('duplicate unique code marks the conflicting field and blocks creation', async () => {
  const toasts = [];
  installUiDeps(toasts);
  const st = uiState([
    { name: 'id', type: 'id' },
    { name: 'code', att: { attribute_kind: ['text'], unique_in_relation: true } },
  ], [[1, 'EXISTING']]);
  showRowNewDialog(st, -1, 'new');
  await tick();

  const content = document.querySelector('[id^="content-dialog-"] .popup-content-body');
  const footer = document.querySelector('.filter-dialog-footer');
  content.querySelector('[data-col="1"]').value = 'EXISTING';
  footer.querySelector('.save-record').click();

  assert.equal(st.relation.items.length, 1, 'a duplicate prevents insertion');
  assert.equal(content.querySelector('[data-field-col="1"]').classList.contains('row-field-validation-error'), true);
  assert.ok(toasts.some((toast) => toast.type === 'error'));
  document.querySelectorAll('[id^="content-dialog-"], .nested-relation-overlay').forEach((el) => el.remove());
});

test('copy asks for a replacement for declared unique values, not StandardCode', async () => {
  const toasts = [];
  installUiDeps(toasts);
  const st = uiState([
    { name: 'id', type: 'id' },
    { name: 'code', att: { attribute_kind: ['text'], unique_in_relation: true } },
    { name: 'StandardCode' },
  ], [[10, 'A1', 'SHARED']]);

  showRowCopyDialog(st, 0);
  await tick();
  const footer = document.querySelector('.filter-dialog-footer');
  footer.querySelector('.generate-copies').click();
  const replacement = document.querySelector('.copy-unique-replacement-input');
  assert.ok(replacement, 'the unique code collision asks for a replacement');
  assert.equal(document.querySelectorAll('.copy-unique-replacement-input').length, 1, 'non-unique StandardCode is not requested');
  replacement.value = 'A2';
  footer.querySelector('.generate-copies').click();

  assert.equal(st.relation.items.length, 2);
  assert.equal(st.relation.items[1][0], -1, 'the copy gets a new ID');
  assert.equal(st.relation.items[1][1], 'A2');
  assert.equal(st.relation.items[1][2], 'SHARED', 'undeclared StandardCode uniqueness is not inferred');
  document.querySelectorAll('[id^="content-dialog-"], .nested-relation-overlay').forEach((el) => el.remove());
});

test('copy asks for replacement values when a declared composite key collides', async () => {
  installUiDeps();
  const st = uiState([
    { name: 'id', type: 'id' },
    { name: 'locale' },
    { name: 'key' },
    { name: 'StandardCode' },
  ], [[10, 'pt', 'record', 'SHARED']]);
  st.relation.rel_options.unique_candidate_keys = [['locale', 'key']];

  showRowCopyDialog(st, 0);
  await tick();
  const footer = document.querySelector('.filter-dialog-footer');
  footer.querySelector('.generate-copies').click();
  const replacements = [...document.querySelectorAll('.copy-unique-replacement-input')];
  assert.equal(replacements.length, 2);
  replacements[0].value = 'en';
  replacements[1].value = 'copy-record';
  footer.querySelector('.generate-copies').click();

  assert.equal(st.relation.items.length, 2);
  assert.deepEqual(st.relation.items[1], [-1, 'en', 'copy-record', 'SHARED']);
  document.querySelectorAll('[id^="content-dialog-"], .nested-relation-overlay').forEach((el) => el.remove());
});

const waitFocus = () => new Promise((resolve) => setTimeout(resolve, 65));

test('New Fast fallback selects up to two editable scalar columns (preferring first plain-text) and excludes non-scalar/readonly/hidden/audit/derived/container/non-editable-lookup columns', () => {
  setAttributeLookup();
  const st = makeState([
    { name: 'id', type: 'id' },
    { name: 'calc', type: 'derived' },
    { name: 'ro_col', type: 'string', att: { readonly: true } },
    { name: 'hidden_col', type: 'string', att: { visible_in_new: false } },
    { name: 'audit_col', type: 'created_by' },
    { name: 'grp', type: 'group' },
    { name: 'lkp_ro', type: 'lookup', att: { attribute_kind: ['lookup'], lookup: { path: 'a.b', editable: false } } },
    { name: 'rel_col', type: 'relation' },
    { name: 'file_col', type: 'file' },
    { name: 'bundle_col', type: 'bundle' },
    { name: 'multi_col', type: 'multi_string' },
    { name: 'num1', type: 'int' },
    { name: 'date1', type: 'date' },
    { name: 'string1', type: 'string' },
    { name: 'bool1', type: 'boolean' },
    { name: 'float1', type: 'float' },
  ]);
  // First plain-text is index 13 (string1), plus first other editable scalar: 11 (num1).
  assert.deepEqual([...getNewFastColumnIndices(st)].sort((a, b) => a - b), [11, 13]);

  // Relation with only non-text editable scalars picks up to 2 editable scalars.
  const scalarsOnly = makeState([
    { name: 'id', type: 'id' },
    { name: 'n1', type: 'int' },
    { name: 'd1', type: 'date' },
    { name: 'b1', type: 'boolean' },
    { name: 'f1', type: 'float' },
  ]);
  assert.deepEqual([...getNewFastColumnIndices(scalarsOnly)], [1, 2]);

  // Relation with zero eligible quick-entry fields returns empty set.
  const noneEligible = makeState([
    { name: 'id', type: 'id' },
    { name: 'attachments', type: 'file' },
    { name: 'links', type: 'relation' },
    { name: 'computed', type: 'derived' },
    { name: 'locked', type: 'string', att: { readonly: true } },
  ]);
  assert.deepEqual([...getNewFastColumnIndices(noneEligible)], []);
});

test('New Fast shows inline notice and Open Full Form button when no quick fields are eligible and syncs footer toggle', async () => {
  const toasts = [];
  installUiDeps(toasts);
  const st = uiState([
    { name: 'id', type: 'id' },
    { name: 'attachments', type: 'file' },
    { name: 'links', type: 'relation' },
  ]);

  showRowNewDialog(st, -1, 'new-fast');
  await waitFocus();

  const content = document.querySelector('[id^="content-dialog-"] .popup-content-body');
  const footer = document.querySelector('.filter-dialog-footer');
  const notice = content.querySelector('[data-testid="new-fast-empty-notice"]');
  const openFullBtn = content.querySelector('[data-testid="button-new-fast-open-full-form"]');
  const toggleBtn = footer.querySelector('.toggle-new-fast-fields');

  assert.ok(notice, 'inline notice is rendered when 0 quick fields are eligible');
  assert.ok(openFullBtn, 'Open full form button is rendered inside notice');
  assert.equal(toggleBtn.textContent, 'relation.dialog.show_all_fields');
  assert.equal(document.activeElement, openFullBtn, 'initial focus lands on Open full form button');

  openFullBtn.click();
  assert.equal(content.querySelector('[data-testid="new-fast-empty-notice"]'), null, 'notice is removed after expanding');
  assert.equal(content.querySelectorAll('.new-fast-field-hidden').length, 0, 'all fields are revealed');
  assert.equal(toggleBtn.textContent, 'relation.dialog.show_fewer_fields', 'footer toggle stays synchronized');

  toggleBtn.click();
  assert.ok(content.querySelector('[data-testid="new-fast-empty-notice"]'), 'notice returns when collapsed back');
  assert.equal(toggleBtn.textContent, 'relation.dialog.show_all_fields');

  document.querySelectorAll('[id^="content-dialog-"], .nested-relation-overlay').forEach((el) => el.remove());
});

test('New Fast blocks accidental empty-row creation on Guardar and Gravar e Novo with error toast and focuses first visible input', async () => {
  const toasts = [];
  installUiDeps(toasts);
  const st = uiState([
    { name: 'id', type: 'id' },
    { name: 'string1', type: 'string' },
    { name: 'int1', type: 'int' },
  ]);

  showRowNewDialog(st, -1, 'new-fast');
  await waitFocus();

  const content = document.querySelector('[id^="content-dialog-"] .popup-content-body');
  const footer = document.querySelector('.filter-dialog-footer');
  const stringInput = content.querySelector('[data-col="1"]');

  footer.querySelector('.save-record').click();
  assert.equal(st.relation.items.length, 0, 'Guardar blocks empty row in new-fast');
  assert.equal(toasts.filter((item) => item.type === 'error' && item.message === 'relation.dialog.new_fast_empty_error').length, 1);
  assert.equal(document.activeElement, stringInput, 'first visible editable input receives focus');

  footer.querySelector('.save-and-new').click();
  assert.equal(st.relation.items.length, 0, 'Gravar e Novo blocks empty row in new-fast');
  assert.equal(toasts.filter((item) => item.type === 'error' && item.message === 'relation.dialog.new_fast_empty_error').length, 2);
  assert.equal(document.activeElement, stringInput);

  stringInput.value = 'Filled';
  footer.querySelector('.save-record').click();
  assert.equal(st.relation.items.length, 1, 'non-empty value allows saving');
  assert.equal(st.relation.items[0][1], 'Filled');
  document.querySelectorAll('[id^="content-dialog-"], .nested-relation-overlay').forEach((el) => el.remove());
});

test('New Fast preserves edits and manages focus on initial open, Show all, and Show fewer', async () => {
  const toasts = [];
  installUiDeps(toasts);
  const st = uiState([
    { name: 'id', type: 'id' },
    { name: 'hidden_first', type: 'string' },
    { name: 'name', type: 'string', att: { attribute_kind: ['text'], mandatory: true } },
    { name: 'extra_note', type: 'string' },
  ]);

  showRowNewDialog(st, -1, 'new-fast');
  await waitFocus();

  const content = document.querySelector('[id^="content-dialog-"] .popup-content-body');
  const footer = document.querySelector('.filter-dialog-footer');
  const hiddenFirstInput = content.querySelector('[data-col="1"]');
  const nameInput = content.querySelector('[data-col="2"]');
  const toggleBtn = footer.querySelector('.toggle-new-fast-fields');

  assert.equal(content.querySelector('[data-field-col="1"]').classList.contains('new-fast-field-hidden'), true);
  assert.equal(document.activeElement, nameInput, 'initial focus skips .new-fast-field-hidden fields');

  nameInput.value = 'Preserved Name';
  toggleBtn.click();
  assert.equal(nameInput.value, 'Preserved Name', 'Show all preserves entered edits');
  assert.equal(document.activeElement, hiddenFirstInput, 'Show all moves focus to first newly revealed editable field');

  hiddenFirstInput.value = 'Extra Edit';
  toggleBtn.click();
  assert.equal(nameInput.value, 'Preserved Name', 'Show fewer preserves edits on visible field');
  assert.equal(hiddenFirstInput.value, 'Extra Edit', 'Show fewer preserves edits on hidden field');
  assert.equal(document.activeElement, nameInput, 'collapsing moves focus back to a visible field when focused field becomes hidden');

  document.querySelectorAll('[id^="content-dialog-"], .nested-relation-overlay').forEach((el) => el.remove());
});

test('id column renders read-only (no editable input) in New Fast for both vertical and horizontal label layouts', async () => {
  installUiDeps();
  for (const topDown of [true, false]) {
    const st = uiState([
      { name: 'id', type: 'id' },
      { name: 'string1', type: 'string' },
    ]);
    st.rel_options.label_field_top_down = topDown;
    st.relation.rel_options.label_field_top_down = topDown;

    showRowNewDialog(st, -1, 'new-fast');
    await waitFocus();

    const content = document.querySelector('[id^="content-dialog-"] .popup-content-body');
    const idField = content.querySelector('[data-field-col="0"]');
    assert.ok(idField, `id field renders in ${topDown ? 'vertical' : 'horizontal'} layout`);
    assert.equal(idField.querySelector('input, textarea, select'), null, `id has no editable input in ${topDown ? 'vertical' : 'horizontal'} layout`);
    assert.ok(idField.querySelector('.row-field-value-id'), `id renders read-only value span in ${topDown ? 'vertical' : 'horizontal'} layout`);

    document.querySelectorAll('[id^="content-dialog-"], .nested-relation-overlay').forEach((el) => el.remove());
  }
});

test('T1-shaped schema (string1) opens Novo Rápido from global menu (0 and 2 rows) and first row line menu with Guardar, Gravar e Novo, and Fechar', async () => {
  const prevT = window.t;
  const prevTf = window.tf;
  const ptT = (key) => RELATION_TRANSLATIONS[key]?.pt || key;
  window.t = ptT;
  window.tf = ptT;

  try {
    const toasts = [];
    installUiDeps(toasts, {
      isCardinalityMaxReached: () => false,
      getHighlightedRow: () => null,
      getSelectedRows: () => new Set(),
    });
    setAdvancedSearchDeps({
      t: ptT,
      tf: ptT,
      handleRowOperation,
      isCardinalityMaxReached: () => false,
      getHighlightedRow: () => null,
    });

    const makeT1 = (items) => {
      const st = uiState([
        { name: 'id', type: 'id' },
        { name: 'string1', type: 'string', att: { attribute_kind: ['string'], mandatory: true } },
      ], items);
      st.relation.name = 'T1';
      st.rel_options.general_line_options = ['New', 'New Fast'];
      st.rel_options.general_always_visible_options = ['New', 'New Fast'];
      return st;
    };

    const verifyDialog = (label) => {
      const content = document.querySelector('[id^="content-dialog-"] .popup-content-body');
      const footer = document.querySelector('.filter-dialog-footer');
      assert.ok(content, `${label}: dialog body rendered`);
      const string1Field = content.querySelector('[data-field-col="1"]');
      assert.ok(string1Field, `${label}: string1 field exists`);
      assert.equal(string1Field.classList.contains('new-fast-field-hidden'), false, `${label}: string1 is visible`);
      const string1Input = string1Field.querySelector('input[data-col="1"]');
      assert.ok(string1Input, `${label}: string1 input is editable`);
      assert.equal(footer.querySelector('.save-record')?.textContent.trim(), 'Guardar', `${label}: Guardar button`);
      assert.equal(footer.querySelector('.save-and-new')?.textContent.trim(), 'Gravar e Novo', `${label}: Gravar e Novo button`);
      assert.equal(footer.querySelector('.close-popup')?.textContent.trim(), 'Fechar', `${label}: Fechar button`);
      document.querySelectorAll('[id^="content-dialog-"], .nested-relation-overlay').forEach((el) => el.remove());
    };

    // 1) Global menu with 0 rows
    const stEmpty = makeT1([]);
    handleAlwaysVisibleAction(stEmpty, 'new-fast-row');
    await waitFocus();
    verifyDialog('global menu (0 rows)');

    // 2) Global menu with 2 rows
    const stTwo = makeT1([[1, 'alpha'], [2, 'beta']]);
    handleAlwaysVisibleAction(stTwo, 'new-fast-row');
    await waitFocus();
    verifyDialog('global menu (2 rows)');

    // 3) First row's line menu
    showRowOperationsMenu(0, 10, 10, stTwo);
    const menuItem = document.querySelector('.row-ops-menu [data-action="new-fast-row"]');
    assert.ok(menuItem, 'first row menu includes new-fast-row');
    menuItem.click();
    await waitFocus();
    verifyDialog('first row line menu');
  } finally {
    window.t = prevT;
    window.tf = prevTf;
  }
});

test('all new Novo Rápido translation keys exist in all six languages', () => {
  const langs = ['pt', 'en', 'es', 'fr', 'it', 'de'];
  for (const key of [
    'relation.dialog.new_fast_no_fields',
    'relation.dialog.open_full_form',
    'relation.dialog.new_fast_empty_error',
  ]) {
    assert.ok(RELATION_TRANSLATIONS[key], `${key} exists`);
    for (const lang of langs) {
      assert.ok(typeof RELATION_TRANSLATIONS[key][lang] === 'string' && RELATION_TRANSLATIONS[key][lang].trim().length > 0, `${key}.${lang} is non-empty`);
    }
  }
});

test('REG-01: unmarked string1/string2 relation works in A1 (0 & 2 rows) and A2, preserves values on expand, blocks empty save, cancels cleanly, and appends preserving origin rows', async () => {
  const toasts = [];
  installUiDeps(toasts, {
    isCardinalityMaxReached: () => false,
    getHighlightedRow: () => null,
    getSelectedRows: () => new Set(),
  });
  setAdvancedSearchDeps({
    t: window.t,
    tf: window.tf,
    handleRowOperation,
    isCardinalityMaxReached: () => false,
    getHighlightedRow: () => null,
  });

  const makeUnmarked = (items) => {
    const st = uiState([
      { name: 'id', type: 'id' },
      { name: 'string1', type: 'string' },
      { name: 'string2', type: 'string' },
      { name: 'extra', type: 'string' },
    ], items);
    st.relation.name = 'UnmarkedRel';
    st.rel_options.general_line_options = ['New', 'New Fast'];
    st.rel_options.general_always_visible_options = ['New', 'New Fast'];
    return st;
  };

  // 1) A1 with 0 rows: opens with string1 and string2 visible, extra hidden
  const stEmpty = makeUnmarked([]);
  handleAlwaysVisibleAction(stEmpty, 'new-fast-row');
  await waitFocus();
  let content = document.querySelector('[id^="content-dialog-"] .popup-content-body');
  let footer = document.querySelector('.filter-dialog-footer');
  assert.ok(content, '0-row A1 opens dialog');
  assert.equal(content.querySelector('[data-field-col="1"]').classList.contains('new-fast-field-hidden'), false, 'string1 visible');
  assert.equal(content.querySelector('[data-field-col="2"]').classList.contains('new-fast-field-hidden'), false, 'string2 visible');
  assert.equal(content.querySelector('[data-field-col="3"]').classList.contains('new-fast-field-hidden'), true, 'extra hidden');

  // Empty save is blocked with error toast
  footer.querySelector('.save-record').click();
  assert.equal(stEmpty.relation.items.length, 0, 'empty save blocked');
  assert.ok(toasts.some((item) => item.type === 'error' && item.message === 'relation.dialog.new_fast_empty_error'));

  // Preserves typed values when expanding to all fields
  content.querySelector('[data-col="1"]').value = 'typed-one';
  footer.querySelector('.toggle-new-fast-fields').click();
  assert.equal(content.querySelector('[data-field-col="3"]').classList.contains('new-fast-field-hidden'), false, 'expand reveals extra');
  assert.equal(content.querySelector('[data-col="1"]').value, 'typed-one', 'expand preserves typed value');
  footer.querySelector('.close-popup').click();
  assert.equal(stEmpty.relation.items.length, 0, 'cancel leaves 0-row relation unchanged');

  // 2) A1 with 2 rows: cancel does not mutate origin rows
  const originRows = [
    [1, 'alpha', 'a2', 'a3'],
    [2, 'beta', 'b2', 'b3'],
  ];
  const stTwo = makeUnmarked(originRows.map((r) => [...r]));
  handleAlwaysVisibleAction(stTwo, 'new-fast-row');
  await waitFocus();
  content = document.querySelector('[id^="content-dialog-"] .popup-content-body');
  footer = document.querySelector('.filter-dialog-footer');
  content.querySelector('[data-col="1"]').value = 'discarded';
  footer.querySelector('.close-popup').click();
  assert.deepEqual(stTwo.relation.items, originRows, 'cancel keeps existing 2 rows intact');

  // 3) A2 row context menu on 2-row relation: save appends a new row preserving origin rows
  showRowOperationsMenu(0, 10, 10, stTwo);
  const menuItem = document.querySelector('.row-ops-menu [data-action="new-fast-row"]');
  assert.ok(menuItem, 'A2 row menu shows new-fast-row for unmarked relation');
  menuItem.click();
  await waitFocus();
  content = document.querySelector('[id^="content-dialog-"] .popup-content-body');
  footer = document.querySelector('.filter-dialog-footer');
  content.querySelector('[data-col="1"]').value = 'gamma';
  content.querySelector('[data-col="2"]').value = 'g2';
  footer.querySelector('.save-record').click();
  assert.equal(stTwo.relation.items.length, 3, 'save appends one new row');
  assert.deepEqual(stTwo.relation.items[0], originRows[0], 'first origin row preserved');
  assert.deepEqual(stTwo.relation.items[1], originRows[1], 'second origin row preserved');
  assert.equal(stTwo.relation.items[2][1], 'gamma');
  assert.equal(stTwo.relation.items[2][2], 'g2');

  // 4) Marked mandatory field focuses on that mandatory field
  const stMandatory = uiState([
    { name: 'id', type: 'id' },
    { name: 'string1', type: 'string' },
    { name: 'string2', type: 'string', att: { attribute_kind: ['string'], mandatory: true } },
    { name: 'extra', type: 'string' },
  ], []);
  stMandatory.relation.name = 'MandatoryRel';
  handleAlwaysVisibleAction(stMandatory, 'new-fast-row');
  await waitFocus();
  content = document.querySelector('[id^="content-dialog-"] .popup-content-body');
  assert.equal(content.querySelector('[data-field-col="1"]').classList.contains('new-fast-field-hidden'), true, 'unmarked string1 hidden');
  assert.equal(content.querySelector('[data-field-col="2"]').classList.contains('new-fast-field-hidden'), false, 'mandatory string2 visible');
  document.querySelectorAll('[id^="content-dialog-"], .nested-relation-overlay').forEach((el) => el.remove());

  // 5) RBAC create deny hides A2 menu item and blocks A1 dispatch
  const prevUser = window.currentUser;
  window.currentUser = 'viewer_user';
  _setRbacDeps({
    allEntities: {
      roles: { name: 'roles', columns: { id: 'id', name: 'string' }, items: [['r1', 'viewer']] },
      actors: { name: 'actors', columns: { id: 'id', usernames: 'string', roles: 'string' }, items: [['a1', 'viewer_user', 'viewer']] },
      permissions: {
        name: 'permissions',
        columns: { id: 'id', role: 'string', resource_type: 'string', resource_id: 'string', action: 'string', effect: 'string' },
        items: [['p1', 'viewer', 'relation', 'UnmarkedRel', 'create', 'deny']],
      },
    },
  });
  invalidateRbacCache();
  try {
    document.body.innerHTML = '';
    showRowOperationsMenu(0, 10, 10, stTwo);
    assert.equal(document.querySelector('.row-ops-menu [data-action="new-fast-row"]'), null, 'RBAC deny hides new-fast-row in A2');
    document.body.innerHTML = '';
    handleAlwaysVisibleAction(stTwo, 'new-fast-row');
    assert.equal(document.querySelector('[id^="content-dialog-"]'), null, 'RBAC deny blocks A1 new-fast-row dispatch');
  } finally {
    window.currentUser = prevUser;
    _setRbacDeps({ allEntities: {} });
    invalidateRbacCache();
  }
  await new Promise((r) => setTimeout(r, 15));
});
