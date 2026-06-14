/**
 * Tests for the printed form's per-column width + width-unit controls in
 * client/src/ui/row-operations.js (Paper Form config panel):
 *
 *   - The `.pf-col-width` change handler (persistColWidth) stores a positive
 *     numeric width under `col_widths[colName].widths[headerIdx]` and deletes
 *     the entry for that header when the value is cleared or invalid.
 *   - The `.pf-width-unit` change handler (persistColWidthUnit) stores
 *     `unit: 'mm'` for the mm preset and removes the unit for the relative
 *     (default) preset.
 *   - The shared cleanup-empty-entry logic (cleanupColWidthEntry): a column's
 *     `col_widths[colName]` entry is removed entirely once it has no widths and
 *     its unit is not mm, but is kept while it still has widths OR unit === 'mm'.
 *
 * These controls only render for sub-table fields (multi-cardinality
 * association / pointer attributes), so the getAtt dep stub returns an
 * association att whose config yields two header columns. Events are driven
 * with jsdom, mirroring tests/paper-form-field-config.test.js.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

import { JSDOM } from 'jsdom';

import {
  renderPaperFormConfig,
  getPaperFormConfiguredColWidths,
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
// a no-op so the change handlers' page re-render stays synchronous and never
// measures (0-height) detached layout after a test finishes.
global.requestAnimationFrame = () => 0;
dom.window.requestAnimationFrame = () => 0;
window.t = (k) => k;
window.tf = (k) => k;

/**
 * The "items" column (index 1) is a multi-cardinality association with one
 * counterpart that exposes two display attributes, so its sub-table renders two
 * data header columns (header indices 0 and 1). Every other column has no att.
 */
const ASSOC_ATT = {
  attribute_kind: ['association'],
  association: {
    cardinality_min: 0,
    cardinality_max: null,
    counterparts: [
      { counterpart_entity: 'Person', counterpart_display_atts: ['firstName', 'lastName'] },
    ],
    filters: {},
  },
};

setRowOpsDeps({
  getAtt: (st, colIdx) => (st.columnNames[colIdx] === 'items' ? ASSOC_ATT : null),
});
// Re-assert this file's module singletons before every test so another file's
// top-level setRowOpsDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setRowOpsDeps({
    getAtt: (st, colIdx) => (st.columnNames[colIdx] === 'items' ? ASSOC_ATT : null),
  });
});

/** A relation state: an id, a sub-table association field, and a plain field. */
function makeSt(rel_options = {}) {
  return {
    columnNames: ['id', 'items', 'note'],
    columnTypes: ['id', 'association', 'string'],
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

/** The persisted per-column width config object (or undefined). */
function colWidths(st) {
  return st.rel_options.paper_form && st.rel_options.paper_form.col_widths;
}

/* ------------------------- sanity: controls render ----------------------- */

test('render: a sub-table field emits a width-unit select + one width input per header', () => {
  const st = makeSt();
  const { configEl } = renderInto(st);

  // "items" is column 1 with two headers (indices 0, 1).
  assert.ok(configEl.querySelector('[data-testid="select-paper-width-unit-1"]'));
  assert.ok(configEl.querySelector('[data-testid="input-paper-col-width-1-0"]'));
  assert.ok(configEl.querySelector('[data-testid="input-paper-col-width-1-1"]'));

  // The plain "note" column (index 2) has no sub-table controls.
  assert.equal(configEl.querySelector('[data-testid="select-paper-width-unit-2"]'), null);
  assert.equal(configEl.querySelector('[data-testid="input-paper-col-width-2-0"]'), null);
});

/* ----------------------------- column width ------------------------------ */

test('width: setting a numeric width persists it under col_widths[col].widths[headerIdx]', () => {
  const st = makeSt();
  const { configEl } = renderInto(st);

  const input = configEl.querySelector('[data-testid="input-paper-col-width-1-0"]');
  input.value = '42';
  fire(input, 'change');

  assert.equal(colWidths(st).items.widths[0], 42);
  // Resolved config reflects the stored width too.
  assert.equal(getPaperFormConfiguredColWidths(st, 1).widths[0], 42);
});

test('width: a fractional width is stored as a parsed float', () => {
  const st = makeSt();
  const { configEl } = renderInto(st);

  const input = configEl.querySelector('[data-testid="input-paper-col-width-1-1"]');
  input.value = '12.5';
  fire(input, 'change');

  assert.equal(colWidths(st).items.widths[1], 12.5);
});

test('width: each header index is persisted independently', () => {
  const st = makeSt();
  const { configEl } = renderInto(st);

  const a = configEl.querySelector('[data-testid="input-paper-col-width-1-0"]');
  a.value = '20';
  fire(a, 'change');
  const b = configEl.querySelector('[data-testid="input-paper-col-width-1-1"]');
  b.value = '30';
  fire(b, 'change');

  assert.deepEqual(colWidths(st).items.widths, { 0: 20, 1: 30 });
});

test('width: clearing a previously set width deletes just that header entry', () => {
  const st = makeSt({ paper_form: { col_widths: { items: { widths: { 0: 20, 1: 30 } } } } });
  const { configEl } = renderInto(st);

  const a = configEl.querySelector('[data-testid="input-paper-col-width-1-0"]');
  a.value = '';
  fire(a, 'change');

  // Header 0 removed, header 1 retained, entry kept (still has widths).
  assert.deepEqual(colWidths(st).items.widths, { 1: 30 });
});

test('width: clearing the only width removes the whole column entry (relative unit)', () => {
  const st = makeSt({ paper_form: { col_widths: { items: { widths: { 0: 20 } } } } });
  const { configEl } = renderInto(st);

  const a = configEl.querySelector('[data-testid="input-paper-col-width-1-0"]');
  a.value = '';
  fire(a, 'change');

  // No widths left and unit !== 'mm' -> cleanup deletes the entry entirely.
  assert.equal(colWidths(st).items, undefined);
});

test('width: a non-positive / non-numeric value is treated as cleared (entry removed)', () => {
  const zero = makeSt({ paper_form: { col_widths: { items: { widths: { 0: 20 } } } } });
  let configEl = renderInto(zero).configEl;
  let input = configEl.querySelector('[data-testid="input-paper-col-width-1-0"]');
  input.value = '0';
  fire(input, 'change');
  assert.equal(colWidths(zero).items, undefined);

  const neg = makeSt({ paper_form: { col_widths: { items: { widths: { 0: 20 } } } } });
  configEl = renderInto(neg).configEl;
  input = configEl.querySelector('[data-testid="input-paper-col-width-1-0"]');
  input.value = '-5';
  fire(input, 'change');
  assert.equal(colWidths(neg).items, undefined);
});

/* ------------------------------ width unit ------------------------------- */

test('unit: switching to mm persists unit=mm on the column entry', () => {
  const st = makeSt();
  const { configEl } = renderInto(st);

  const select = configEl.querySelector('[data-testid="select-paper-width-unit-1"]');
  select.value = 'mm';
  fire(select, 'change');

  assert.equal(colWidths(st).items.unit, 'mm');
  assert.equal(getPaperFormConfiguredColWidths(st, 1).unit, 'mm');
});

test('unit: switching back to relative removes the unit and (when empty) the entry', () => {
  const st = makeSt({ paper_form: { col_widths: { items: { unit: 'mm' } } } });
  const { configEl } = renderInto(st);

  const select = configEl.querySelector('[data-testid="select-paper-width-unit-1"]');
  select.value = 'relative';
  fire(select, 'change');

  // unit dropped and no widths -> entry cleaned up entirely.
  assert.equal(colWidths(st).items, undefined);
});

test('unit: relative is removed but the entry survives while widths remain', () => {
  const st = makeSt({ paper_form: { col_widths: { items: { unit: 'mm', widths: { 0: 25 } } } } });
  const { configEl } = renderInto(st);

  const select = configEl.querySelector('[data-testid="select-paper-width-unit-1"]');
  select.value = 'relative';
  fire(select, 'change');

  const entry = colWidths(st).items;
  assert.ok(entry, 'entry kept because it still has widths');
  assert.equal('unit' in entry, false);
  assert.deepEqual(entry.widths, { 0: 25 });
});

test('unit: an mm entry with no widths is retained (unit alone keeps it alive)', () => {
  const st = makeSt({ paper_form: { col_widths: { items: { widths: { 0: 25 } } } } });
  const { configEl } = renderInto(st);

  // First switch to mm...
  const select = configEl.querySelector('[data-testid="select-paper-width-unit-1"]');
  select.value = 'mm';
  fire(select, 'change');
  // ...then clear the only width: entry must survive because unit === 'mm'.
  const input = configEl.querySelector('[data-testid="input-paper-col-width-1-0"]');
  input.value = '';
  fire(input, 'change');

  const entry = colWidths(st).items;
  assert.ok(entry, 'mm unit keeps the entry even with no widths');
  assert.equal(entry.unit, 'mm');
  assert.ok(!entry.widths || Object.keys(entry.widths).length === 0);
});
