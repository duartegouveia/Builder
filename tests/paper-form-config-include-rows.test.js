/**
 * DOM-level (jsdom) test for the Paper Form configuration panel's interactive
 * wiring in client/src/ui/row-operations.js (`renderPaperFormConfig`).
 *
 * Sibling tests already cover parts of this panel:
 *   - paper-form-field-config.test.js / paper-form-config-controls.test.js
 *     drive the top-level include checkbox (.pf-include) and the reorder
 *     buttons (.pf-up / .pf-down).
 *   - paper-form-col-width-config.test.js drives the per-column width controls.
 *   - paper-form-config-render.test.js renders a NESTED sub-table's row-count /
 *     row-height controls and the nested include checkbox.
 *
 * This file fills the remaining panel-level gaps so the whole config panel is
 * verified end-to-end (click/change -> persist -> re-render):
 *   1. The nested include checkbox (.pf-include-nested) *toggle* behaviour:
 *      unchecking a container member persists its name into
 *      st.rel_options.paper_form.excluded, re-checking removes it, and the
 *      checkbox is disabled while its container is itself excluded.
 *   2. The blank-row-count (.pf-rows) and row-height (.pf-row-height) controls
 *      on a TOP-LEVEL sub-table field (the existing render test only exercised
 *      a nested one), including reset-to-default removing the override and the
 *      controls being disabled when the field is excluded.
 * A couple of include / reorder assertions are kept for a quick panel-level
 * smoke check across all four control groups named in the task.
 *
 * Mirrors the jsdom + setRowOpsDeps setup of paper-form-col-width-config.test.js
 * and paper-form-config-render.test.js.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import {
  renderPaperFormConfig,
  getPaperFormFieldOrder,
  isPaperFormFieldExcluded,
  getPaperFormConfiguredRowCount,
  getPaperFormConfiguredRowHeight,
  setRowOpsDeps,
} from '../client/src/ui/row-operations.js';

/* ------------------------------------------------------------------ *
 * jsdom globals so the module's DOM + escapeHtml work under Node.
 * renderPaperFormPages schedules pagination via requestAnimationFrame;
 * make it a no-op so the change/click handlers' re-render stays
 * synchronous and never measures (0-height) detached layout.
 * ------------------------------------------------------------------ */
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
global.window = dom.window;
global.document = dom.window.document;
global.navigator = dom.window.navigator;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;
global.Event = dom.window.Event;
global.requestAnimationFrame = () => 0;
dom.window.requestAnimationFrame = () => 0;
global.getComputedStyle = dom.window.getComputedStyle;
window.t = (k) => k;
window.tf = (k) => k;

/* ------------------------------------------------------------------ *
 * Dependency injection: the paper-form helpers read getAtt (and
 * getAttFullName for the labels) from the host module.
 * ------------------------------------------------------------------ */
setRowOpsDeps({
  getAtt: (st, colIdx) => st._atts[colIdx] || null,
  getAttFullName: (st, colIdx) => {
    const att = st._atts[colIdx];
    if (att && att.label) return att.label;
    return st.columnNames[colIdx];
  },
});

/* ------------------------------------------------------------------ *
 * Column / state builders (mirrors paper-form-config-render.test.js).
 * ------------------------------------------------------------------ */
function makeSt(columns, rel_options = {}) {
  const names = columns.map((c) => c.name);
  const types = columns.map((c) => {
    const att = c.att;
    if (att && Array.isArray(att.attribute_kind)) {
      return att._active_kind || att.attribute_kind[0];
    }
    return c.type || 'string';
  });
  const atts = columns.map((c) => c.att || null);
  return { columnNames: names, columnTypes: types, _atts: atts, rel_options };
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

function mount(st) {
  document.body.innerHTML = '<div id="cfg"></div><div id="pages"></div>';
  const configEl = document.getElementById('cfg');
  const pagesEl = document.getElementById('pages');
  renderPaperFormConfig(st, configEl, pagesEl, 'My Relation');
  return { configEl, pagesEl };
}

function fire(el, type) {
  el.dispatchEvent(new dom.window.Event(type, { bubbles: true, cancelable: true }));
}
function click(el) {
  el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
}

/** Included field order resolved as names (what the form actually prints). */
function orderNames(st) {
  return getPaperFormFieldOrder(st).map((i) => st.columnNames[i]);
}

/* A relation with three plain top-level fields. */
function makeFlatSt(rel_options = {}) {
  return makeSt([
    field('alpha', { label: 'Alpha' }),
    field('beta', { label: 'Beta' }),
    field('gamma', { label: 'Gamma' }),
  ], rel_options);
}

/* A relation with a top-level multi-value association sub-table ("items"),
 * plus a plain field, so its .pf-rows / .pf-row-height controls render at the
 * top level (col index 1). */
function makeTopSubTableSt(rel_options = {}) {
  return makeSt([
    field('name', { label: 'Name' }),
    assoc('items', { label: 'Items' }),
    field('note', { label: 'Note' }),
  ], rel_options);
}

/* A relation with a group container ("addr") holding a plain nested field
 * ("street") and a nested multi-value association ("tags"), plus a top-level
 * field. Mirrors paper-form-config-render.test.js. */
function makeContainerSt(rel_options = {}) {
  return makeSt([
    field('name', { label: 'Name' }),
    group('addr', ['street', 'tags'], { label: 'Address' }),
    field('street', { in_group: 'addr', label: 'Street' }),
    assoc('tags', { in_group: 'addr', label: 'Tags' }),
  ], rel_options);
}

/* ================================================================== *
 * 1. Include checkbox (.pf-include) — top-level panel smoke check
 * ================================================================== */

test('include: unchecking a top-level field removes it from the persisted order', () => {
  const st = makeFlatSt();
  const { configEl, pagesEl } = mount(st);

  const beta = configEl.querySelector('.pf-include[data-col="1"]');
  beta.checked = false;
  fire(beta, 'change');

  assert.deepEqual(orderNames(st), ['alpha', 'gamma']);
  assert.deepEqual(st.rel_options.paper_form.fields, ['alpha', 'gamma']);
  assert.ok(pagesEl.innerHTML.length > 0, 'printed pages were re-rendered');
});

test('include: re-checking a top-level field appends it back to the order', () => {
  const st = makeFlatSt({ paper_form: { fields: ['alpha', 'gamma'] } });
  const { configEl } = mount(st);

  const beta = configEl.querySelector('.pf-include[data-col="1"]');
  assert.equal(beta.checked, false);
  beta.checked = true;
  fire(beta, 'change');

  assert.deepEqual(orderNames(st), ['alpha', 'gamma', 'beta']);
  assert.deepEqual(st.rel_options.paper_form.fields, ['alpha', 'gamma', 'beta']);
});

/* ================================================================== *
 * 2. Reorder (.pf-up / .pf-down) — top-level panel smoke check
 * ================================================================== */

test('reorder: clicking .pf-down moves a field later and persists the order', () => {
  const st = makeFlatSt();
  const { configEl } = mount(st);

  click(configEl.querySelector('.pf-down[data-col="0"]')); // alpha down

  assert.deepEqual(orderNames(st), ['beta', 'alpha', 'gamma']);
  assert.deepEqual(st.rel_options.paper_form.fields, ['beta', 'alpha', 'gamma']);
});

test('reorder: buttons are disabled at the ends of the included list', () => {
  const st = makeFlatSt();
  const { configEl } = mount(st);

  assert.equal(configEl.querySelector('.pf-up[data-col="0"]').disabled, true);
  assert.equal(configEl.querySelector('.pf-down[data-col="0"]').disabled, false);
  assert.equal(configEl.querySelector('.pf-down[data-col="2"]').disabled, true);
  assert.equal(configEl.querySelector('.pf-up[data-col="2"]').disabled, false);
});

test('reorder: an excluded field cannot be reordered (its buttons are disabled)', () => {
  const st = makeFlatSt({ paper_form: { fields: ['alpha', 'gamma'] } });
  const { configEl } = mount(st);

  // beta (col 1) is excluded -> both reorder buttons disabled.
  assert.equal(configEl.querySelector('.pf-up[data-col="1"]').disabled, true);
  assert.equal(configEl.querySelector('.pf-down[data-col="1"]').disabled, true);
});

/* ================================================================== *
 * 3. Top-level sub-table row-count (.pf-rows) + row-height (.pf-row-height)
 * ================================================================== */

test('render: a top-level multi-value association exposes .pf-rows + .pf-row-height', () => {
  const st = makeTopSubTableSt();
  const { configEl } = mount(st);

  const rows = configEl.querySelector('[data-testid="input-paper-rows-1"]');
  const height = configEl.querySelector('[data-testid="select-paper-row-height-1"]');
  assert.ok(rows, 'expected a .pf-rows input for the top-level sub-table');
  assert.ok(height, 'expected a .pf-row-height select for the top-level sub-table');
  assert.ok(rows.classList.contains('pf-rows'));
  assert.ok(height.classList.contains('pf-row-height'));

  // The plain "note" field (col 2) gets no sub-table controls.
  assert.equal(configEl.querySelector('[data-testid="input-paper-rows-2"]'), null);
  assert.equal(configEl.querySelector('[data-testid="select-paper-row-height-2"]'), null);
});

test('row-count: changing .pf-rows on a top-level sub-table persists by column name', () => {
  const st = makeTopSubTableSt();
  const { configEl, pagesEl } = mount(st);

  const input = configEl.querySelector('[data-testid="input-paper-rows-1"]');
  input.value = '9';
  fire(input, 'change');

  assert.deepEqual(st.rel_options.paper_form.row_counts, { items: 9 });
  // The resolver reflects the stored override.
  assert.equal(getPaperFormConfiguredRowCount(st, 1, { min: 0, max: null }), 9);
  assert.ok(pagesEl.innerHTML.length > 0, 'printed pages were re-rendered');
});

test('row-count: an out-of-range value clears the override rather than storing it', () => {
  const st = makeTopSubTableSt({ paper_form: { row_counts: { items: 9 } } });
  const { configEl } = mount(st);

  const input = configEl.querySelector('[data-testid="input-paper-rows-1"]');
  input.value = '0';
  fire(input, 'change');

  assert.equal(st.rel_options.paper_form.row_counts.items, undefined);
});

test('row-count: a value above 100 is clamped to 100', () => {
  const st = makeTopSubTableSt();
  const { configEl } = mount(st);

  const input = configEl.querySelector('[data-testid="input-paper-rows-1"]');
  input.value = '500';
  fire(input, 'change');

  assert.equal(st.rel_options.paper_form.row_counts.items, 100);
});

test('row-height: changing .pf-row-height on a top-level sub-table persists by column name', () => {
  const st = makeTopSubTableSt();
  const { configEl } = mount(st);

  const select = configEl.querySelector('[data-testid="select-paper-row-height-1"]');
  select.value = 'large';
  fire(select, 'change');

  assert.deepEqual(st.rel_options.paper_form.row_heights, { items: 'large' });
  assert.equal(getPaperFormConfiguredRowHeight(st, 1), 'large');
});

test('row-height: resetting back to the default (medium) removes the override', () => {
  const st = makeTopSubTableSt({ paper_form: { row_heights: { items: 'large' } } });
  const { configEl } = mount(st);

  const select = configEl.querySelector('[data-testid="select-paper-row-height-1"]');
  // The persisted value is reflected into the select.
  assert.equal(select.value, 'large');

  select.value = 'medium';
  fire(select, 'change');

  assert.equal(st.rel_options.paper_form.row_heights.items, undefined);
});

test('row controls: a sub-table field excluded from printing has its controls disabled', () => {
  // Exclude "items" by including only the two plain fields.
  const st = makeTopSubTableSt({ paper_form: { fields: ['name', 'note'] } });
  const { configEl } = mount(st);

  assert.equal(configEl.querySelector('[data-testid="input-paper-rows-1"]').disabled, true);
  assert.equal(configEl.querySelector('[data-testid="select-paper-row-height-1"]').disabled, true);
});

/* ================================================================== *
 * 4. Nested include checkbox (.pf-include-nested) toggle behaviour
 * ================================================================== */

test('nested include: a nested member starts included (checked) and not excluded', () => {
  const st = makeContainerSt();
  const { configEl } = mount(st);

  // street (col 2) and tags (col 3) are nested inside addr (col 1).
  const street = configEl.querySelector('[data-testid="checkbox-paper-nested-field-2"]');
  const tags = configEl.querySelector('[data-testid="checkbox-paper-nested-field-3"]');
  assert.ok(street && tags, 'expected nested include checkboxes for both members');
  assert.equal(street.checked, true);
  assert.equal(tags.checked, true);
  assert.ok(street.classList.contains('pf-include-nested'));
});

test('nested include: unchecking a member persists its name into paper_form.excluded', () => {
  const st = makeContainerSt();
  const { configEl, pagesEl } = mount(st);

  const street = configEl.querySelector('[data-testid="checkbox-paper-nested-field-2"]');
  street.checked = false;
  fire(street, 'change');

  assert.deepEqual(st.rel_options.paper_form.excluded, ['street']);
  assert.equal(isPaperFormFieldExcluded(st, 'street'), true);
  assert.ok(pagesEl.innerHTML.length > 0, 'printed pages were re-rendered');

  // After the re-render the checkbox reflects the excluded state.
  const street2 = configEl.querySelector('[data-testid="checkbox-paper-nested-field-2"]');
  assert.equal(street2.checked, false);
});

test('nested include: re-checking a member removes it from the exclusion list (and drops the empty key)', () => {
  const st = makeContainerSt({ paper_form: { excluded: ['street'] } });
  const { configEl } = mount(st);

  const street = configEl.querySelector('[data-testid="checkbox-paper-nested-field-2"]');
  assert.equal(street.checked, false);
  street.checked = true;
  fire(street, 'change');

  assert.equal(isPaperFormFieldExcluded(st, 'street'), false);
  // The list is removed entirely once empty so unconfigured relations stay clean.
  assert.equal(st.rel_options.paper_form.excluded, undefined);
});

test('nested include: excluding one member leaves its siblings included', () => {
  const st = makeContainerSt();
  const { configEl } = mount(st);

  const tags = configEl.querySelector('[data-testid="checkbox-paper-nested-field-3"]');
  tags.checked = false;
  fire(tags, 'change');

  assert.deepEqual(st.rel_options.paper_form.excluded, ['tags']);
  assert.equal(isPaperFormFieldExcluded(st, 'street'), false);
  assert.equal(isPaperFormFieldExcluded(st, 'tags'), true);
});

test('nested include: members are disabled while their container is excluded from printing', () => {
  // Exclude the addr container itself by including only the top-level "name".
  const st = makeContainerSt({ paper_form: { fields: ['name'] } });
  const { configEl } = mount(st);

  const street = configEl.querySelector('[data-testid="checkbox-paper-nested-field-2"]');
  const tags = configEl.querySelector('[data-testid="checkbox-paper-nested-field-3"]');
  assert.equal(street.disabled, true);
  assert.equal(tags.disabled, true);
});

test('nested row controls: changing a nested sub-table member persists by its column name', () => {
  const st = makeContainerSt();
  const { configEl } = mount(st);

  // tags (col 3) is a nested multi-value association -> carries row controls.
  const input = configEl.querySelector('.paper-form-config-subrow[data-col="3"] input.pf-rows');
  assert.ok(input, 'expected a .pf-rows input on the nested sub-table member');
  input.value = '4';
  fire(input, 'change');

  assert.deepEqual(st.rel_options.paper_form.row_counts, { tags: 4 });
});
