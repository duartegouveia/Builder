/**
 * DOM-level (jsdom) test for the include + reorder controls of the Paper Form
 * configuration panel in client/src/ui/row-operations.js
 * (`renderPaperFormConfig`).
 *
 * Task #410 locked in the nested sub-table row-count / row-height controls
 * (see paper-form-config-render.test.js). This test covers the *other*
 * interactive controls in the same panel that were only exercised at the data
 * level before: the per-field include checkbox (.pf-include) and the up/down
 * reorder buttons (.pf-up / .pf-down). It asserts that actually clicking those
 * controls in the rendered panel re-renders the panel, persists the new field
 * order into st.rel_options.paper_form.fields, updates the printed pages, and
 * respects the disabled state of the reorder buttons at the ends of the list.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

/* ------------------------------------------------------------------ *
 * Boot a real (jsdom) DOM and expose the globals the module reads
 * directly (window, document, requestAnimationFrame, t). This must be
 * done before importing the module under test so escapeHtml and the
 * paginator have a working DOM.
 * ------------------------------------------------------------------ */
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.navigator = dom.window.navigator;
globalThis.Event = dom.window.Event;
globalThis.requestAnimationFrame = dom.window.requestAnimationFrame
  || ((cb) => setTimeout(() => cb(Date.now()), 0));
globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame || ((id) => clearTimeout(id));
globalThis.getComputedStyle = dom.window.getComputedStyle;
// Translation shortcut used by the module returns the key as-is.
dom.window.t = (k) => k;

const {
  setRowOpsDeps,
  renderPaperFormConfig,
  getPaperFormFieldOrder,
} = await import('../client/src/ui/row-operations.js');

/* ------------------------------------------------------------------ *
 * Dependency injection: the paper-form helpers only need getAtt and
 * getAttFullName from the host module.
 * ------------------------------------------------------------------ */
setRowOpsDeps({
  getAtt: (st, colIdx) => st._atts[colIdx] || null,
  getAttFullName: (st, colIdx) => {
    const att = st._atts[colIdx];
    if (att && att.label) return att.label;
    return st.columnNames[colIdx];
  },
});
// Re-assert this file's module singletons before every test so another file's
// top-level setRowOpsDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setRowOpsDeps({
    getAtt: (st, colIdx) => st._atts[colIdx] || null,
    getAttFullName: (st, colIdx) => {
      const att = st._atts[colIdx];
      if (att && att.label) return att.label;
      return st.columnNames[colIdx];
    },
  });
});

function makeSt(columns) {
  const names = columns.map((c) => c.name);
  const types = columns.map((c) => {
    const att = c.att;
    if (att && Array.isArray(att.attribute_kind)) {
      return att._active_kind || att.attribute_kind[0];
    }
    return c.type || 'string';
  });
  const atts = columns.map((c) => c.att || null);
  return {
    columnNames: names,
    columnTypes: types,
    _atts: atts,
    rel_options: {},
  };
}

function field(name, extra = {}) {
  return { name, type: 'string', att: { attribute_kind: ['string'], ...extra } };
}

/* A relation with three plain top-level fields. */
function makeFlatSt() {
  return makeSt([
    field('alpha', { label: 'Alpha' }),
    field('beta', { label: 'Beta' }),
    field('gamma', { label: 'Gamma' }),
  ]);
}

function mount(st) {
  document.body.innerHTML = '<div id="cfg"></div><div id="pages"></div>';
  const configEl = document.getElementById('cfg');
  const pagesEl = document.getElementById('pages');
  renderPaperFormConfig(st, configEl, pagesEl, 'My Relation');
  return { configEl, pagesEl };
}

function names(st) {
  return getPaperFormFieldOrder(st).map((i) => st.columnNames[i]);
}

/* ------------------------------------------------------------------ *
 * Include checkbox
 * ------------------------------------------------------------------ */

test('all top-level fields start included and checked', () => {
  const st = makeFlatSt();
  const { configEl } = mount(st);
  assert.deepEqual(names(st), ['alpha', 'beta', 'gamma']);
  const checks = configEl.querySelectorAll('.pf-include');
  assert.equal(checks.length, 3);
  checks.forEach((cb) => assert.equal(cb.checked, true));
});

test('unchecking a .pf-include removes the field from the order and persists', () => {
  const st = makeFlatSt();
  const { configEl, pagesEl } = mount(st);

  // Uncheck "beta" (column index 1).
  const betaCb = configEl.querySelector('.pf-include[data-col="1"]');
  betaCb.checked = false;
  betaCb.dispatchEvent(new window.Event('change'));

  // beta dropped out of the included order; the persisted config reflects it.
  assert.deepEqual(names(st), ['alpha', 'gamma']);
  assert.ok(st.rel_options.paper_form, 'paper_form config should exist after edit');
  assert.deepEqual(st.rel_options.paper_form.fields, ['alpha', 'gamma']);
  // Pages were re-rendered.
  assert.ok(pagesEl.innerHTML.length > 0);

  // After re-render the excluded field sinks to the bottom and is unchecked,
  // with its reorder buttons disabled.
  const betaCb2 = configEl.querySelector('.pf-include[data-col="1"]');
  assert.equal(betaCb2.checked, false);
  assert.equal(configEl.querySelector('.pf-up[data-col="1"]').disabled, true);
  assert.equal(configEl.querySelector('.pf-down[data-col="1"]').disabled, true);
});

test('re-checking a .pf-include adds the field back to the end of the order', () => {
  const st = makeFlatSt();
  const { configEl } = mount(st);

  const betaCb = configEl.querySelector('.pf-include[data-col="1"]');
  betaCb.checked = false;
  betaCb.dispatchEvent(new window.Event('change'));
  assert.deepEqual(names(st), ['alpha', 'gamma']);

  const betaCb2 = configEl.querySelector('.pf-include[data-col="1"]');
  betaCb2.checked = true;
  betaCb2.dispatchEvent(new window.Event('change'));

  // beta is appended to the end of the included order.
  assert.deepEqual(names(st), ['alpha', 'gamma', 'beta']);
  assert.deepEqual(st.rel_options.paper_form.fields, ['alpha', 'gamma', 'beta']);
});

/* ------------------------------------------------------------------ *
 * Reorder buttons
 * ------------------------------------------------------------------ */

test('reorder buttons are disabled at the ends of the included list', () => {
  const st = makeFlatSt();
  const { configEl } = mount(st);
  // First field: up disabled, down enabled.
  assert.equal(configEl.querySelector('.pf-up[data-col="0"]').disabled, true);
  assert.equal(configEl.querySelector('.pf-down[data-col="0"]').disabled, false);
  // Last field: down disabled, up enabled.
  assert.equal(configEl.querySelector('.pf-down[data-col="2"]').disabled, true);
  assert.equal(configEl.querySelector('.pf-up[data-col="2"]').disabled, false);
  // Middle field: both enabled.
  assert.equal(configEl.querySelector('.pf-up[data-col="1"]').disabled, false);
  assert.equal(configEl.querySelector('.pf-down[data-col="1"]').disabled, false);
});

test('clicking .pf-down moves a field later and persists the new order', () => {
  const st = makeFlatSt();
  const { configEl, pagesEl } = mount(st);

  // Move "alpha" (col 0) down one slot.
  configEl.querySelector('.pf-down[data-col="0"]').dispatchEvent(new window.Event('click'));

  assert.deepEqual(names(st), ['beta', 'alpha', 'gamma']);
  assert.deepEqual(st.rel_options.paper_form.fields, ['beta', 'alpha', 'gamma']);
  assert.ok(pagesEl.innerHTML.length > 0);
});

test('clicking .pf-up moves a field earlier and persists the new order', () => {
  const st = makeFlatSt();
  const { configEl } = mount(st);

  // Move "gamma" (col 2) up one slot.
  configEl.querySelector('.pf-up[data-col="2"]').dispatchEvent(new window.Event('click'));

  assert.deepEqual(names(st), ['alpha', 'gamma', 'beta']);
  assert.deepEqual(st.rel_options.paper_form.fields, ['alpha', 'gamma', 'beta']);
});

test('clicking a disabled reorder button is a no-op', () => {
  const st = makeFlatSt();
  const { configEl } = mount(st);

  // The first field's up button is disabled; clicking it must not change order
  // nor persist a config.
  configEl.querySelector('.pf-up[data-col="0"]').dispatchEvent(new window.Event('click'));

  assert.deepEqual(names(st), ['alpha', 'beta', 'gamma']);
  assert.equal(st.rel_options.paper_form, undefined);
});

test('reorder survives a full round-trip across re-render', () => {
  const st = makeFlatSt();
  const { configEl } = mount(st);

  // alpha -> down, then the (re-rendered) gamma -> up: alpha,gamma,beta -> ...
  configEl.querySelector('.pf-down[data-col="0"]').dispatchEvent(new window.Event('click'));
  assert.deepEqual(names(st), ['beta', 'alpha', 'gamma']);

  // After re-render, move alpha (still col 1) up again, back to the front.
  configEl.querySelector('.pf-up[data-col="0"]').dispatchEvent(new window.Event('click'));
  assert.deepEqual(names(st), ['alpha', 'beta', 'gamma']);
});
