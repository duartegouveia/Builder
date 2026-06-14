/**
 * Tests for the printed form's field include / reorder controls in
 * client/src/ui/row-operations.js (Paper Form config panel, Task #398):
 *
 *   - renderPaperFormConfig renders one config row per candidate field with an
 *     include checkbox and up/down reorder buttons.
 *   - The `.pf-include` checkbox change handler adds the field name to
 *     `st.rel_options.paper_form.fields` when checked and removes it when
 *     unchecked, then persists + re-renders (live refresh).
 *   - The `.pf-up` / `.pf-down` click handlers move a field one step within the
 *     included order, persist the new order, and keep it valid + deduplicated.
 *
 * Events are driven with jsdom, mirroring tests/datapot-timeline.test.js.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

import {
  renderPaperFormConfig,
  getPaperFormFieldOrder,
  setRowOpsDeps,
} from '../client/src/ui/row-operations.js';

/* ------------------------------------------------------------------ *
 * jsdom globals so the module's DOM + escapeHtml work under Node.
 * ------------------------------------------------------------------ */
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;
// renderPaperFormPages schedules pagination via requestAnimationFrame; make it
// a no-op so the live refresh stays synchronous and never measures (0-height)
// detached layout after a test finishes.
global.requestAnimationFrame = () => 0;
dom.window.requestAnimationFrame = () => 0;
window.t = (k) => k;
window.tf = (k) => k;

// Plain columns: getAtt → null means no containers/sub-tables, so every
// non-id column is a simple top-level candidate field.
setRowOpsDeps({ getAtt: () => null });
// Re-assert this file's module singletons before every test so another file's
// top-level setRowOpsDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setRowOpsDeps({ getAtt: () => null });
});

/** A relation state with three simple string fields (plus an id). */
function makeSt(rel_options = {}) {
  return {
    columnNames: ['id', 'name', 'email', 'phone'],
    columnTypes: ['id', 'string', 'string', 'string'],
    rel_options,
  };
}

/** Renders the config panel into fresh attached config + pages containers. */
function renderInto(st) {
  const configEl = document.createElement('div');
  const pagesEl = document.createElement('div');
  document.body.appendChild(configEl);
  document.body.appendChild(pagesEl);
  renderPaperFormConfig(st, configEl, pagesEl, 'Test Relation');
  return { configEl, pagesEl };
}

function fire(el, type) {
  el.dispatchEvent(new dom.window.Event(type, { bubbles: true, cancelable: true }));
}

function click(el) {
  el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
}

/** The persisted included field names, in order. */
function persistedFields(st) {
  return st.rel_options.paper_form && st.rel_options.paper_form.fields;
}

/** The included order resolved as names (what the form actually prints). */
function orderNames(st) {
  return getPaperFormFieldOrder(st).map(i => st.columnNames[i]);
}

/* --------------------------- panel rendering ----------------------------- */

test('render: emits an include checkbox + up/down buttons per candidate field', () => {
  const st = makeSt();
  const { configEl } = renderInto(st);

  // id (col 0) is excluded; name/email/phone are cols 1,2,3.
  assert.ok(configEl.querySelector('[data-testid="checkbox-paper-field-1"]'));
  assert.ok(configEl.querySelector('[data-testid="checkbox-paper-field-2"]'));
  assert.ok(configEl.querySelector('[data-testid="checkbox-paper-field-3"]'));
  assert.equal(configEl.querySelector('[data-testid="checkbox-paper-field-0"]'), null);

  assert.equal(configEl.querySelectorAll('.pf-include').length, 3);
  assert.equal(configEl.querySelectorAll('.pf-up').length, 3);
  assert.equal(configEl.querySelectorAll('.pf-down').length, 3);
});

test('render: all candidates start included (checked) when unconfigured', () => {
  const st = makeSt();
  const { configEl } = renderInto(st);
  configEl.querySelectorAll('.pf-include').forEach(cb => assert.equal(cb.checked, true));
});

/* --------------------------- include checkbox ---------------------------- */

test('include: unchecking a field removes it from the persisted order', () => {
  const st = makeSt();
  const { configEl } = renderInto(st);

  const cb = configEl.querySelector('[data-testid="checkbox-paper-field-2"]'); // email
  cb.checked = false;
  fire(cb, 'change');

  assert.deepEqual(persistedFields(st), ['name', 'phone']);
  assert.deepEqual(orderNames(st), ['name', 'phone']);
});

test('include: re-checking a field appends it back to the order', () => {
  const st = makeSt({ paper_form: { fields: ['name', 'phone'] } });
  const { configEl } = renderInto(st);

  // email (col 2) is currently excluded -> its checkbox is unchecked.
  const cb = configEl.querySelector('[data-testid="checkbox-paper-field-2"]');
  assert.equal(cb.checked, false);
  cb.checked = true;
  fire(cb, 'change');

  assert.deepEqual(persistedFields(st), ['name', 'phone', 'email']);
});

test('include: unchecking every field persists an empty order', () => {
  const st = makeSt();
  const { configEl } = renderInto(st);

  // Re-query each checkbox after every change since refresh() re-renders.
  ['checkbox-paper-field-1', 'checkbox-paper-field-2', 'checkbox-paper-field-3'].forEach(id => {
    const cb = configEl.querySelector(`[data-testid="${id}"]`);
    cb.checked = false;
    fire(cb, 'change');
  });

  assert.deepEqual(persistedFields(st), []);
  assert.deepEqual(orderNames(st), []);
});

test('include: an excluded field is offered after the included ones, unchecked', () => {
  const st = makeSt({ paper_form: { fields: ['phone', 'name'] } });
  const { configEl } = renderInto(st);

  const rows = Array.from(configEl.querySelectorAll('.paper-form-config-row'));
  const order = rows.map(r => parseInt(r.dataset.col, 10));
  // Included (in saved order) first: phone(3), name(1); then excluded email(2).
  assert.deepEqual(order, [3, 1, 2]);

  const emailCb = configEl.querySelector('[data-testid="checkbox-paper-field-2"]');
  assert.equal(emailCb.checked, false);
});

/* ----------------------------- reorder up/down --------------------------- */

test('reorder: moving a field up swaps it with the previous included field', () => {
  const st = makeSt();
  const { configEl } = renderInto(st);

  // Move email (col 2) up: name, email, phone -> email, name, phone.
  click(configEl.querySelector('[data-testid="button-paper-up-2"]'));

  assert.deepEqual(persistedFields(st), ['email', 'name', 'phone']);
  assert.deepEqual(orderNames(st), ['email', 'name', 'phone']);
});

test('reorder: moving a field down swaps it with the next included field', () => {
  const st = makeSt();
  const { configEl } = renderInto(st);

  // Move name (col 1) down: name, email, phone -> email, name, phone.
  click(configEl.querySelector('[data-testid="button-paper-down-1"]'));

  assert.deepEqual(persistedFields(st), ['email', 'name', 'phone']);
});

test('reorder: the first field cannot move up (button disabled, order unchanged)', () => {
  const st = makeSt();
  const { configEl } = renderInto(st);

  const upFirst = configEl.querySelector('[data-testid="button-paper-up-1"]'); // name
  assert.equal(upFirst.disabled, true);
  click(upFirst);
  // No fields key persisted because no handler ran (disabled).
  assert.deepEqual(orderNames(st), ['name', 'email', 'phone']);
});

test('reorder: the last field cannot move down (button disabled, order unchanged)', () => {
  const st = makeSt();
  const { configEl } = renderInto(st);

  const downLast = configEl.querySelector('[data-testid="button-paper-down-3"]'); // phone
  assert.equal(downLast.disabled, true);
  click(downLast);
  assert.deepEqual(orderNames(st), ['name', 'email', 'phone']);
});

test('reorder: up then down returns to the original order (round-trip)', () => {
  const st = makeSt();
  const { configEl } = renderInto(st);

  // email up -> email, name, phone
  click(configEl.querySelector('[data-testid="button-paper-up-2"]'));
  assert.deepEqual(orderNames(st), ['email', 'name', 'phone']);
  // email down again (re-query after refresh) -> name, email, phone
  click(configEl.querySelector('[data-testid="button-paper-down-2"]'));
  assert.deepEqual(orderNames(st), ['name', 'email', 'phone']);
});

test('reorder: a reorder keeps the order deduplicated (no field appears twice)', () => {
  const st = makeSt();
  const { configEl } = renderInto(st);

  click(configEl.querySelector('[data-testid="button-paper-down-1"]'));
  const fields = persistedFields(st);
  assert.equal(new Set(fields).size, fields.length);
  assert.deepEqual([...fields].sort(), ['email', 'name', 'phone']);
});

test('reorder: an excluded field cannot be reordered (its buttons are disabled)', () => {
  const st = makeSt({ paper_form: { fields: ['name', 'phone'] } });
  const { configEl } = renderInto(st);

  // email (col 2) is excluded -> both up and down are disabled.
  assert.equal(configEl.querySelector('[data-testid="button-paper-up-2"]').disabled, true);
  assert.equal(configEl.querySelector('[data-testid="button-paper-down-2"]').disabled, true);
});
