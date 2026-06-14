/**
 * jsdom tests for live re-validation of *dependent* fields in
 * client/src/ui/row-operations.js.
 *
 * Background: live per-field validation re-runs a column's own rules as the
 * user edits it. But rules that depend on *other* fields — `required_if`,
 * `compare_field`, and non-editable lookups (whose value derives from an
 * association) — must also refresh their inline message when the field they
 * depend on changes, not wait until save.
 *
 * These tests cover:
 *   1. `buildFieldValidationDependencies` — the source → dependents map
 *      (cross-field rules + non-editable lookups, excluding editable lookups).
 *   2. `attachLiveFieldValidation` — editing a source field live re-validates
 *      the dependent column and updates its inline message DOM, and the custom
 *      `assoc-changed` event re-validates the association column + dependents.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><body></body>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
globalThis.CustomEvent = dom.window.CustomEvent;
window.t = (k) => k;
window.tf = (k) => k;

const {
  setRowOpsDeps,
  buildFieldValidationDependencies,
  attachLiveFieldValidation,
} = await import('../client/src/ui/row-operations.js');

setRowOpsDeps({
  getAtt: (st, i) => (st.columnAtts ? st.columnAtts[i] : null),
  getAttDisplayName: (st, i) => st.columnNames[i],
});
// Re-assert this file's module singletons before every test so another file's
// top-level setRowOpsDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setRowOpsDeps({
    getAtt: (st, i) => (st.columnAtts ? st.columnAtts[i] : null),
    getAttDisplayName: (st, i) => st.columnNames[i],
  });
});

/* ------------------------------------------------------------------ */

function makeState(columns) {
  return {
    columnNames: columns.map((c) => c.name),
    columnTypes: columns.map((c) => c.type || 'text'),
    columnAtts: columns.map((c) => c.att || null),
    relation: { name: 'R', items: [], columns: {}, rel_options: {} },
  };
}

/** Builds a minimal edit form: one `[data-field-col]` wrapper per column,
 *  each holding a `[data-col]` text input. */
function buildForm(st, values) {
  const container = document.createElement('div');
  st.columnNames.forEach((name, i) => {
    const field = document.createElement('div');
    field.className = 'row-field';
    field.setAttribute('data-field-col', String(i));
    const input = document.createElement('input');
    input.type = 'text';
    input.setAttribute('data-col', String(i));
    input.value = values[i] == null ? '' : String(values[i]);
    field.appendChild(input);
    container.appendChild(field);
  });
  document.body.innerHTML = '';
  document.body.appendChild(container);
  return container;
}

function fieldMessages(container, colIdx) {
  const field = container.querySelector(`[data-field-col="${colIdx}"]`);
  if (!field) return [];
  return [...field.querySelectorAll('.row-field-validation-message')].map((e) => e.textContent);
}

function fireChange(container, colIdx, newVal) {
  const input = container.querySelector(`[data-field-col="${colIdx}"] [data-col]`);
  input.value = newVal == null ? '' : String(newVal);
  input.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
}

/* ================================================================== *
 * buildFieldValidationDependencies
 * ================================================================== */

test('maps required_if / compare_field dependents back to their source column', () => {
  const columns = [
    { name: 'kind', type: 'text', att: null },
    { name: 'detail', type: 'text', att: { validations: [{ type: 'required_if', field: 'kind', op: '=', value: 'other' }] } },
    { name: 'min', type: 'number', att: null },
    { name: 'max', type: 'number', att: { validations: [{ type: 'compare_field', field: 'min', op: '>=' }] } },
  ];
  const st = makeState(columns);
  const map = buildFieldValidationDependencies(st);
  assert.deepEqual([...(map.get(0) || [])], [1], 'kind → detail');
  assert.deepEqual([...(map.get(2) || [])], [3], 'min → max');
});

test('maps a non-editable lookup back to its first-segment association, but not an editable one', () => {
  const columns = [
    { name: 'supplier', type: 'relation', att: { attribute_kind: ['association'] } },
    { name: 'city', type: 'lookup', att: { attribute_kind: ['lookup'], lookup: { path: 'supplier.city', editable: false } } },
    { name: 'note', type: 'lookup', att: { attribute_kind: ['lookup'], lookup: { path: 'supplier.note', editable: true } } },
  ];
  const st = makeState(columns);
  const map = buildFieldValidationDependencies(st);
  assert.deepEqual([...(map.get(0) || [])], [1], 'supplier → city (non-editable lookup only)');
});

test('ignores a column that depends on itself or an unknown field', () => {
  const columns = [
    { name: 'a', type: 'text', att: { validations: [{ type: 'compare_field', field: 'a', op: '=' }] } },
    { name: 'b', type: 'text', att: { validations: [{ type: 'required_if', field: 'missing' }] } },
  ];
  const st = makeState(columns);
  const map = buildFieldValidationDependencies(st);
  assert.equal(map.size, 0);
});

/* ================================================================== *
 * attachLiveFieldValidation — dependent re-validation
 * ================================================================== */

test('editing the source field live re-validates a required_if dependent', () => {
  const columns = [
    { name: 'kind', type: 'text', att: null },
    { name: 'detail', type: 'text', att: { validations: [{ type: 'required_if', field: 'kind', op: '=', value: 'other' }] } },
  ];
  const st = makeState(columns);
  const row = ['normal', ''];
  const container = buildForm(st, row);
  attachLiveFieldValidation(container, { st, excludeRowIdx: -1, getBaseRow: () => row });

  // Initially no message on detail.
  assert.equal(fieldMessages(container, 1).length, 0);

  // Change kind → 'other'; detail is empty so it now becomes required.
  fireChange(container, 0, 'other');
  assert.equal(fieldMessages(container, 1).length, 1, 'detail becomes required when kind = other');

  // Change kind back → 'normal'; detail's requirement clears.
  fireChange(container, 0, 'normal');
  assert.equal(fieldMessages(container, 1).length, 0, 'detail requirement clears when condition no longer holds');
});

test('editing one side of a compare_field pair re-validates the other side', () => {
  const columns = [
    { name: 'min', type: 'text', att: null },
    { name: 'max', type: 'text', att: { validations: [{ type: 'compare_field', field: 'min', op: '>=' }] } },
  ];
  const st = makeState(columns);
  const row = ['5', '10'];
  const container = buildForm(st, row);
  attachLiveFieldValidation(container, { st, excludeRowIdx: -1, getBaseRow: () => row });

  assert.equal(fieldMessages(container, 1).length, 0, 'max(10) >= min(5) is fine');

  // Raise min above max; max must now flag even though it wasn't edited.
  fireChange(container, 0, '20');
  assert.equal(fieldMessages(container, 1).length, 1, 'max(10) < min(20) flags the dependent column');
});

test('assoc-changed re-validates the association column and its dependents', () => {
  // A non-editable lookup deriving from an association; the association itself
  // is mandatory. Picking/clearing the association dispatches `assoc-changed`.
  const columns = [
    { name: 'supplier', type: 'relation', att: { attribute_kind: ['association'], mandatory: true } },
    { name: 'detail', type: 'text', att: { validations: [{ type: 'required_if', field: 'supplier', op: 'not_empty' }] } },
  ];
  const st = makeState(columns);
  const row = [null, ''];
  const container = buildForm(st, row);
  attachLiveFieldValidation(container, { st, excludeRowIdx: -1, getBaseRow: () => row });

  // Simulate the association now holding a value, then notify via the event.
  row[0] = { items: [{}] };
  container.querySelector('[data-field-col="0"]').dispatchEvent(
    new CustomEvent('assoc-changed', { bubbles: true, detail: { colIdx: 0 } })
  );
  assert.equal(fieldMessages(container, 1).length, 1, 'detail becomes required once supplier is set');
});
