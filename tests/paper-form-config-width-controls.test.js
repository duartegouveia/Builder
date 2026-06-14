/**
 * DOM-level (jsdom) test for the per-column width controls of the Paper Form
 * configuration panel in client/src/ui/row-operations.js
 * (`renderPaperFormConfig`).
 *
 * The include checkbox + reorder buttons are covered by
 * paper-form-config-controls.test.js and the row-count / row-height controls by
 * paper-form-config-render.test.js. This test covers the remaining interactive
 * controls in the same panel: the per-column width unit selector (.pf-width-unit)
 * and the per-header width inputs (.pf-col-width). It asserts that those controls
 * render with the right data-col / data-header / data-testid, that changing them
 * persists by column name into st.rel_options.paper_form.col_widths[name]
 * (including the cleanup logic that drops the entry when it falls back to the
 * default), and that editing them re-renders the printed pages.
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
function assoc(name, extra = {}) {
  return {
    name,
    att: {
      attribute_kind: ['association'],
      association: { cardinality_min: 0, cardinality_max: null, counterparts: [] },
      ...extra,
    },
  };
}

/* A relation with a top-level field plus a multi-value association ("tags")
 * that surfaces as a sub-table (so it carries the per-column width controls).
 * With no counterparts configured the sub-table has a single "Reference"
 * header, i.e. exactly one .pf-col-width input at header index 0. */
function makeSubTableSt() {
  return makeSt([
    field('name', { label: 'Name' }),
    assoc('tags', { label: 'Tags' }),
  ]);
}

function mount(st) {
  document.body.innerHTML = '<div id="cfg"></div><div id="pages"></div>';
  const configEl = document.getElementById('cfg');
  const pagesEl = document.getElementById('pages');
  renderPaperFormConfig(st, configEl, pagesEl, 'My Relation');
  return { configEl, pagesEl };
}

/* ------------------------------------------------------------------ *
 * Rendering the width controls
 * ------------------------------------------------------------------ */

test('renderPaperFormConfig mounts the width unit select + per-header width input for a sub-table field', () => {
  const st = makeSubTableSt();
  const { configEl } = mount(st);

  const unitSelect = configEl.querySelector('select.pf-width-unit[data-col="1"]');
  assert.ok(unitSelect, 'expected a .pf-width-unit select for the sub-table field');
  assert.equal(unitSelect.getAttribute('data-testid'), 'select-paper-width-unit-1');
  // Defaults to the relative unit.
  assert.equal(unitSelect.value, 'relative');

  const widthInput = configEl.querySelector('input.pf-col-width[data-col="1"][data-header="0"]');
  assert.ok(widthInput, 'expected a .pf-col-width input for the single Reference header');
  assert.equal(widthInput.getAttribute('data-testid'), 'input-paper-col-width-1-0');
  // No width configured yet => the input is blank.
  assert.equal(widthInput.value, '');
});

test('a plain top-level field does NOT get width controls', () => {
  const st = makeSubTableSt();
  const { configEl } = mount(st);
  assert.equal(configEl.querySelector('.pf-width-unit[data-col="0"]'), null);
  assert.equal(configEl.querySelector('.pf-col-width[data-col="0"]'), null);
});

/* ------------------------------------------------------------------ *
 * Width unit selector persistence
 * ------------------------------------------------------------------ */

test('switching the width unit to mm persists under col_widths by column name', () => {
  const st = makeSubTableSt();
  const { configEl, pagesEl } = mount(st);
  const unitSelect = configEl.querySelector('select.pf-width-unit[data-col="1"]');

  unitSelect.value = 'mm';
  unitSelect.dispatchEvent(new window.Event('change'));

  assert.ok(st.rel_options.paper_form, 'paper_form config should exist after edit');
  assert.deepEqual(st.rel_options.paper_form.col_widths, { tags: { unit: 'mm' } });
  // The printed pages were re-rendered.
  assert.ok(pagesEl.innerHTML.length > 0);
});

test('switching the width unit back to the default removes the persisted entry', () => {
  const st = makeSubTableSt();
  st.rel_options.paper_form = { col_widths: { tags: { unit: 'mm' } } };
  const { configEl } = mount(st);
  const unitSelect = configEl.querySelector('select.pf-width-unit[data-col="1"]');
  // The persisted value is reflected back into the select.
  assert.equal(unitSelect.value, 'mm');

  unitSelect.value = 'relative';
  unitSelect.dispatchEvent(new window.Event('change'));

  // relative is the default and no widths are set => the whole entry is cleaned up.
  assert.equal(st.rel_options.paper_form.col_widths.tags, undefined);
});

/* ------------------------------------------------------------------ *
 * Per-header width input persistence
 * ------------------------------------------------------------------ */

test('setting a per-header width input persists the value under col_widths[name].widths', () => {
  const st = makeSubTableSt();
  const { configEl, pagesEl } = mount(st);
  const widthInput = configEl.querySelector('input.pf-col-width[data-col="1"][data-header="0"]');

  widthInput.value = '30';
  widthInput.dispatchEvent(new window.Event('change'));

  assert.ok(st.rel_options.paper_form.col_widths, 'col_widths should exist after edit');
  assert.deepEqual(st.rel_options.paper_form.col_widths.tags.widths, { 0: 30 });
  // The printed pages were re-rendered.
  assert.ok(pagesEl.innerHTML.length > 0);
});

test('a configured width is reflected back into the input and unit on re-render', () => {
  const st = makeSubTableSt();
  st.rel_options.paper_form = { col_widths: { tags: { unit: 'mm', widths: { 0: 42 } } } };
  const { configEl } = mount(st);

  assert.equal(configEl.querySelector('select.pf-width-unit[data-col="1"]').value, 'mm');
  assert.equal(configEl.querySelector('input.pf-col-width[data-col="1"][data-header="0"]').value, '42');
});

test('clearing a per-header width input removes the width and cleans up the entry', () => {
  const st = makeSubTableSt();
  st.rel_options.paper_form = { col_widths: { tags: { widths: { 0: 30 } } } };
  const { configEl } = mount(st);
  const widthInput = configEl.querySelector('input.pf-col-width[data-col="1"][data-header="0"]');
  assert.equal(widthInput.value, '30');

  // An empty / non-positive value deletes the per-header width; with no widths
  // left and the default unit the whole col_widths entry is cleaned up.
  widthInput.value = '';
  widthInput.dispatchEvent(new window.Event('change'));

  assert.equal(st.rel_options.paper_form.col_widths.tags, undefined);
});

test('clearing a per-header width keeps a non-default unit entry alive', () => {
  const st = makeSubTableSt();
  st.rel_options.paper_form = { col_widths: { tags: { unit: 'mm', widths: { 0: 30 } } } };
  const { configEl } = mount(st);
  const widthInput = configEl.querySelector('input.pf-col-width[data-col="1"][data-header="0"]');

  widthInput.value = '0';
  widthInput.dispatchEvent(new window.Event('change'));

  // The width is gone but the mm unit keeps the entry around.
  assert.deepEqual(st.rel_options.paper_form.col_widths.tags, { unit: 'mm', widths: {} });
});
