/**
 * DOM-level (jsdom) test for the Paper Form configuration panel in
 * client/src/ui/row-operations.js (`renderPaperFormConfig`, Task #410).
 *
 * The data-level helpers (collectPaperFormNestedSubTableFields,
 * persistPaperFormRowCount/Height) are covered by unit tests elsewhere. This
 * test locks in the DOM *wiring*: that renderPaperFormConfig actually mounts the
 * indented sub-row for a multi-value association nested inside a layout
 * container, that the sub-row carries the row-count input and row-height select
 * with the right data-col / data-testid, and that changing those controls
 * persists by column name into st.rel_options.paper_form.row_counts /
 * row_heights (and re-renders the printed pages).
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
function group(name, members, extra = {}) {
  return {
    name,
    att: { attribute_kind: ['group'], group: { orientation: 'vertical', dynamic_items: members }, ...extra },
  };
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

/* A relation with a group container ("addr") holding a plain field and a
 * multi-value association ("tags"), plus a top-level field. */
function makeContainerSt() {
  return makeSt([
    field('name', { label: 'Name' }),
    group('addr', ['street', 'tags'], { label: 'Address' }),
    field('street', { in_group: 'addr', label: 'Street' }),
    assoc('tags', { in_group: 'addr', label: 'Tags' }),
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
 * Rendering the nested sub-row + its controls
 * ------------------------------------------------------------------ */

test('renderPaperFormConfig mounts an indented sub-row for a nested multi-value association', () => {
  const st = makeContainerSt();
  const { configEl } = mount(st);

  // The "tags" association lives at column index 3 and is nested inside addr.
  const subRow = configEl.querySelector('.paper-form-config-subrow[data-col="3"]');
  assert.ok(subRow, 'expected an indented sub-row for the nested association');
  // It is indented (depth 1 => padding-left 24px).
  assert.match(subRow.getAttribute('style') || '', /padding-left:\s*24px/);
  // It shows the nested-field affordance (↳ marker) and the label.
  assert.match(subRow.textContent, /Tags/);

  // The row-count input and row-height select are present with the right ids.
  const rowsInput = subRow.querySelector('input.pf-rows');
  const heightSelect = subRow.querySelector('select.pf-row-height');
  assert.ok(rowsInput, 'expected a .pf-rows input in the sub-row');
  assert.ok(heightSelect, 'expected a .pf-row-height select in the sub-row');
  assert.equal(rowsInput.getAttribute('data-col'), '3');
  assert.equal(heightSelect.getAttribute('data-col'), '3');
  assert.equal(rowsInput.getAttribute('data-testid'), 'input-paper-rows-3');
  assert.equal(heightSelect.getAttribute('data-testid'), 'select-paper-row-height-3');
});

test('a plain nested field does NOT get sub-table row controls', () => {
  const st = makeContainerSt();
  const { configEl } = mount(st);
  // "street" (col 2) is a plain field nested in addr. The config panel lists
  // every nested field (so authors can include or exclude ANY of them from
  // printing, not just sub-tables), so street gets an indented sub-row carrying
  // an include/exclude checkbox — but, having no sub-table, it carries NO
  // row-count input or row-height select.
  const streetRow = configEl.querySelector('.paper-form-config-subrow[data-col="2"]');
  assert.ok(streetRow, 'expected an indented sub-row for the nested plain field');
  assert.ok(
    streetRow.querySelector('input.pf-include-nested'),
    'with an include/exclude checkbox'
  );
  assert.equal(streetRow.querySelector('input.pf-rows'), null, 'no row-count input on a plain field');
  assert.equal(streetRow.querySelector('select.pf-row-height'), null, 'no row-height select on a plain field');
});

/* ------------------------------------------------------------------ *
 * Editing the controls persists by column name + re-renders the pages
 * ------------------------------------------------------------------ */

test('changing the nested row-count input persists into rel_options by column name', () => {
  const st = makeContainerSt();
  const { configEl, pagesEl } = mount(st);
  const rowsInput = configEl.querySelector('.paper-form-config-subrow[data-col="3"] input.pf-rows');

  rowsInput.value = '7';
  rowsInput.dispatchEvent(new window.Event('change'));

  assert.ok(st.rel_options.paper_form, 'paper_form config should exist after edit');
  assert.deepEqual(st.rel_options.paper_form.row_counts, { tags: 7 });
  // The printed pages were re-rendered (non-empty content).
  assert.ok(pagesEl.innerHTML.length > 0);
});

test('changing the nested row-height select persists into rel_options by column name', () => {
  const st = makeContainerSt();
  const { configEl } = mount(st);
  const heightSelect = configEl.querySelector('.paper-form-config-subrow[data-col="3"] select.pf-row-height');

  heightSelect.value = 'large';
  heightSelect.dispatchEvent(new window.Event('change'));

  assert.deepEqual(st.rel_options.paper_form.row_heights, { tags: 'large' });
});

test('resetting the nested row-height back to the default removes the persisted override', () => {
  const st = makeContainerSt();
  st.rel_options.paper_form = { row_heights: { tags: 'large' } };
  const { configEl } = mount(st);
  const heightSelect = configEl.querySelector('.paper-form-config-subrow[data-col="3"] select.pf-row-height');
  // The persisted value is reflected back into the select.
  assert.equal(heightSelect.value, 'large');

  heightSelect.value = 'medium';
  heightSelect.dispatchEvent(new window.Event('change'));

  // medium is the default => the override is deleted rather than stored.
  assert.equal(st.rel_options.paper_form.row_heights.tags, undefined);
});
