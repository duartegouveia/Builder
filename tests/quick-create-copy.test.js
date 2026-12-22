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
  showRowCopyDialog,
  showRowNewDialog,
  setRowOpsDeps,
} from '../client/src/ui/row-operations.js';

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

function installUiDeps(toasts = []) {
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
