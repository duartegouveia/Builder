/**
 * Tests for the "jump to the first invalid field on a failed save" behavior in
 * client/src/ui/row-operations.js.
 *
 * Both the new-record save (`saveRecord`) and the edit save flows end a failed
 * validation with the same two-step sequence:
 *
 *     renderInlineValidations(container, vr);   // mark offending fields
 *     if (vr.hasErrors) scrollFirstErrorIntoView(container);  // reveal + focus
 *
 * `scrollFirstErrorIntoView` -> `revealFieldAncestors` must expand a collapsed
 * accordion and activate an inactive tabsheet panel that hides the first error
 * field, then focus that field's editable control. These tests reproduce that
 * exact sequence (driven by the real `evaluateRow` engine, so the `vr` shape is
 * authentic) against a form whose error field is buried inside a collapsed
 * accordion (new-record flow) and inside an inactive tab (edit flow).
 *
 * DOM is built with jsdom mirroring the markup emitted by
 * `generateAccordionContainerHtml` / `generateTabsheetContainerHtml` /
 * `generateSingleFieldHtml`; the contract those functions share with the reveal
 * logic is the set of classes/attributes asserted here.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

import { evaluateRow } from '../client/src/core/field-validation.js';
import {
  setRowOpsDeps,
  renderInlineValidations,
  scrollFirstErrorIntoView,
  revealFieldAncestors,
} from '../client/src/ui/row-operations.js';

/* ------------------------------------------------------------------ *
 * jsdom globals. The reveal/scroll helpers and escapeHtml read the
 * global `document`; t/tf read the global `window`. requestAnimationFrame
 * is intentionally left undefined so scrollFirstErrorIntoView runs its
 * focus/scroll step synchronously (deterministic assertions).
 * ------------------------------------------------------------------ */
const dom = new JSDOM('<!doctype html><html><body></body></html>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.window.t = (k) => k;
globalThis.window.tf = (k) => k;

// The validation engine + inline renderer only need column attribute lookup.
setRowOpsDeps({
  getAtt: (st, colIdx) => st._atts[colIdx] || null,
  getLabel: (st, colIdx) => st.columnNames[colIdx],
  getAttDisplayName: (st, colIdx) => st.columnNames[colIdx],
  getAttFullName: (st, colIdx) => st.columnNames[colIdx],
});
// Re-assert this file's module singletons before every test so another file's
// top-level setRowOpsDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setRowOpsDeps({
    getAtt: (st, colIdx) => st._atts[colIdx] || null,
    getLabel: (st, colIdx) => st.columnNames[colIdx],
    getAttDisplayName: (st, colIdx) => st.columnNames[colIdx],
    getAttFullName: (st, colIdx) => st.columnNames[colIdx],
  });
});

/** Builds a relation state from a compact [{name,type,att}] column spec. */
function makeSt(columns) {
  return {
    columnNames: columns.map((c) => c.name),
    columnTypes: columns.map((c) => c.type || 'text'),
    _atts: columns.map((c) => c.att || null),
    relation: { items: [], rel_options: {} },
  };
}

function optsFor(excludeRowIdx) {
  return {
    excludeRowIdx,
    getAtt: (st, colIdx) => st._atts[colIdx] || null,
    getLabel: (st, colIdx) => st.columnNames[colIdx],
  };
}

/** A scalar text field element with the markup the reveal logic anchors on. */
function fieldEl(colIdx, label) {
  const div = document.createElement('div');
  div.className = 'row-field row-field-text row-field-top-down';
  div.setAttribute('data-field-col', String(colIdx));
  div.innerHTML =
    `<label class="row-field-label">${label}</label>` +
    `<div class="row-field-input-row">` +
    `<input type="text" class="row-edit-input" data-col="${colIdx}" value="">` +
    `</div>`;
  return div;
}

/** Collapsed accordion container wrapping a single member field. */
function collapsedAccordion(containerColIdx, memberColIdx, label) {
  const acc = document.createElement('div');
  acc.className = 'att-accordion-container collapsed';
  acc.setAttribute('data-field-col', String(containerColIdx));
  acc.innerHTML =
    `<button type="button" class="att-accordion-header" aria-expanded="false">` +
    `<span class="att-accordion-arrow">\u25b6</span>` +
    `<span class="att-accordion-title">Acc</span>` +
    `</button>` +
    `<div class="att-accordion-body" style="display:none;">` +
    `<div class="att-accordion-item"></div>` +
    `</div>`;
  acc.querySelector('.att-accordion-item').appendChild(fieldEl(memberColIdx, label));
  return acc;
}

/**
 * Tabsheet with two tabs: index 0 active, index 1 inactive. The member field
 * for `inactiveMemberColIdx` lives in the inactive (index-1) panel.
 */
function tabsheetWithInactiveError(containerColIdx, activeMemberColIdx, inactiveMemberColIdx) {
  const ts = document.createElement('div');
  ts.className = 'att-tabsheet-container att-tabsheet-top';
  ts.setAttribute('data-tabsheet-id', 'tabsheet-test');
  ts.setAttribute('data-field-col', String(containerColIdx));
  ts.innerHTML =
    `<div class="att-tabsheet-tabs" role="tablist">` +
    `<button type="button" class="att-tabsheet-tab active" role="tab" data-tab-index="0">T0</button>` +
    `<button type="button" class="att-tabsheet-tab" role="tab" data-tab-index="1">T1</button>` +
    `</div>` +
    `<div class="att-tabsheet-panels">` +
    `<div class="att-tabsheet-panel active" role="tabpanel" data-tab-index="0"></div>` +
    `<div class="att-tabsheet-panel" role="tabpanel" data-tab-index="1"></div>` +
    `</div>`;
  const panels = ts.querySelectorAll('.att-tabsheet-panel');
  panels[0].appendChild(fieldEl(activeMemberColIdx, 'tab0'));
  panels[1].appendChild(fieldEl(inactiveMemberColIdx, 'tab1'));
  return ts;
}

/* ================================================================== *
 * New-record save flow: error inside a collapsed accordion.
 * ================================================================== */
test('new-record save: collapsed accordion is expanded and the bad field focused', () => {
  // Columns: 0 name (ok), 1 accordion container, 2 member (required, empty).
  const columns = [
    { name: 'name', type: 'text', att: { validations: [] } },
    { name: 'details', att: { attribute_kind: ['accordion'], accordion: { collapsed: true, dynamic_items: ['code'] } } },
    { name: 'code', type: 'text', att: { validations: [{ type: 'required' }] } },
  ];
  const st = makeSt(columns);
  const newRow = ['Acme', null, '']; // code is empty -> required error

  const container = document.createElement('div');
  container.className = 'row-operation-content';
  container.appendChild(fieldEl(0, 'name'));
  const accordion = collapsedAccordion(1, 2, 'code');
  container.appendChild(accordion);
  document.body.appendChild(container);

  // --- exact failed-save sequence from saveRecord (new flow, excludeRowIdx -1)
  const vr = evaluateRow(st, newRow, optsFor(-1));
  assert.equal(vr.hasErrors, true, 'required-empty field should make the save fail');
  renderInlineValidations(container, vr);
  scrollFirstErrorIntoView(container);

  const memberField = container.querySelector('[data-field-col="2"]');
  assert.ok(
    memberField.classList.contains('row-field-validation-error'),
    'the empty required member field is flagged as an error'
  );
  // Accordion was opened.
  assert.equal(accordion.classList.contains('collapsed'), false, 'accordion no longer collapsed');
  assert.equal(accordion.classList.contains('expanded'), true, 'accordion marked expanded');
  assert.equal(
    accordion.querySelector('.att-accordion-header').getAttribute('aria-expanded'),
    'true',
    'accordion header aria-expanded flipped to true'
  );
  assert.equal(
    accordion.querySelector('.att-accordion-body').style.display,
    '',
    'accordion body display cleared'
  );
  assert.equal(accordion.querySelector('.att-accordion-arrow').textContent, '\u25bc', 'arrow flipped down');
  // The field's editable control received focus.
  assert.equal(
    document.activeElement,
    memberField.querySelector('input'),
    'focus jumped to the input inside the first error field'
  );

  container.remove();
});

/* ================================================================== *
 * Edit save flow: error inside an inactive tabsheet panel.
 * ================================================================== */
test('edit save: inactive tab is activated and the bad field focused', () => {
  // Columns: 0 tabsheet container, 1 tab0 member (ok), 2 tab1 member (required).
  const columns = [
    { name: 'tabs', att: { attribute_kind: ['tabsheet'], tabsheet: { dynamic_items: ['summary', 'note'] } } },
    { name: 'summary', type: 'text', att: { validations: [] } },
    { name: 'note', type: 'text', att: { validations: [{ type: 'required' }] } },
  ];
  const st = makeSt(columns);
  st.relation.items = [['', 'has summary', '']]; // existing row being edited
  const editedRow = st.relation.items[0]; // note (col 2) empty -> required error

  const container = document.createElement('div');
  container.className = 'row-operation-content';
  const tabsheet = tabsheetWithInactiveError(0, 1, 2);
  container.appendChild(tabsheet);
  document.body.appendChild(container);

  // --- exact failed-save sequence from the edit flow (excludeRowIdx = targetRowIdx)
  const vr = evaluateRow(st, editedRow, optsFor(0));
  assert.equal(vr.hasErrors, true, 'required-empty field should make the edit save fail');
  renderInlineValidations(container, vr);
  scrollFirstErrorIntoView(container);

  const errorField = container.querySelector('[data-field-col="2"]');
  assert.ok(
    errorField.classList.contains('row-field-validation-error'),
    'the empty required tab member is flagged as an error'
  );
  // The inactive panel (and its tab button) became active.
  const panels = tabsheet.querySelectorAll('.att-tabsheet-panel');
  const tabs = tabsheet.querySelectorAll('.att-tabsheet-tab');
  assert.equal(panels[0].classList.contains('active'), false, 'previously-active panel deactivated');
  assert.equal(panels[1].classList.contains('active'), true, 'panel holding the error is now active');
  assert.equal(tabs[0].classList.contains('active'), false, 'tab 0 deactivated');
  assert.equal(tabs[1].classList.contains('active'), true, 'tab 1 (error tab) activated');
  // Focus landed on the error field's control.
  assert.equal(
    document.activeElement,
    errorField.querySelector('input'),
    'focus jumped to the input inside the inactive-tab error field'
  );

  container.remove();
});

/* ================================================================== *
 * Direct unit coverage for the reveal helper edge cases.
 * ================================================================== */
test('revealFieldAncestors: walks through nested accordion-inside-tab', () => {
  const container = document.createElement('div');
  const ts = tabsheetWithInactiveError(0, 1, 9); // placeholder member in inactive panel
  container.appendChild(ts);
  // Replace the inactive panel content with a collapsed accordion holding the field.
  const inactivePanel = ts.querySelectorAll('.att-tabsheet-panel')[1];
  inactivePanel.innerHTML = '';
  const acc = collapsedAccordion(5, 6, 'deep');
  inactivePanel.appendChild(acc);
  document.body.appendChild(container);

  const field = container.querySelector('[data-field-col="6"]');
  revealFieldAncestors(container, field);

  assert.equal(acc.classList.contains('collapsed'), false, 'nested accordion expanded');
  assert.equal(inactivePanel.classList.contains('active'), true, 'enclosing tab activated');

  container.remove();
});

test('scrollFirstErrorIntoView: no-op when there is no error field', () => {
  const container = document.createElement('div');
  container.appendChild(fieldEl(0, 'plain'));
  document.body.appendChild(container);
  // Should neither throw nor focus anything.
  assert.doesNotThrow(() => scrollFirstErrorIntoView(container));
  container.remove();
});

test('scrollFirstErrorIntoView/revealFieldAncestors: tolerate null inputs', () => {
  assert.doesNotThrow(() => scrollFirstErrorIntoView(null));
  assert.doesNotThrow(() => revealFieldAncestors(null, null));
});

/* ================================================================== *
 * Row-level fallback: import-review rows that fail for row-level
 * reasons (uniqueness/cross-field) carry no flagged field but are
 * marked `.row-level-validation-error`. With no field-level error the
 * helper should fall back to that row and focus its first input.
 * ================================================================== */
test('scrollFirstErrorIntoView: falls back to a row-level error marker when no field is flagged', () => {
  const container = document.createElement('div');
  // A rejected import row with no offending column: no `.row-field-validation-error`,
  // but the whole row is marked `.row-level-validation-error`.
  const row = document.createElement('li');
  row.className = 'import-results-row row-level-validation-error';
  row.innerHTML =
    `<div class="import-results-rowhead"><span>Row 3</span></div>` +
    `<div class="import-retry-fields">` +
    `<label class="import-retry-field"><input type="text" class="import-retry-input" value="dup"></label>` +
    `</div>`;
  container.appendChild(row);
  document.body.appendChild(container);

  scrollFirstErrorIntoView(container);

  assert.equal(
    document.activeElement,
    row.querySelector('input'),
    'focus jumped to the first input inside the row-level error row'
  );

  container.remove();
});

test('scrollFirstErrorIntoView: prefers a field-level error over a row-level marker', () => {
  const container = document.createElement('div');
  // Row 1 is row-level only; row 2 has a flagged field. The helper must still
  // prefer the specific field so column-specific behavior stays unchanged.
  const rowLevel = document.createElement('li');
  rowLevel.className = 'import-results-row row-level-validation-error';
  rowLevel.innerHTML =
    `<div class="import-retry-fields">` +
    `<label class="import-retry-field"><input type="text" class="rowlevel-input" value=""></label>` +
    `</div>`;
  const fieldLevel = document.createElement('li');
  fieldLevel.className = 'import-results-row';
  const badField = document.createElement('label');
  badField.className = 'import-retry-field row-field-validation-error';
  badField.innerHTML = `<input type="text" class="fieldlevel-input" value="">`;
  fieldLevel.appendChild(badField);
  container.appendChild(rowLevel);
  container.appendChild(fieldLevel);
  document.body.appendChild(container);

  scrollFirstErrorIntoView(container);

  assert.equal(
    document.activeElement,
    fieldLevel.querySelector('.fieldlevel-input'),
    'focus jumped to the flagged field input, not the row-level row'
  );

  container.remove();
});
