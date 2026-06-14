/**
 * Tests for the clickable broken-reference indicator in
 * client/src/views/derived-cell.js#appendDerivedCellInput.
 *
 * When a lookup/derived cell can't resolve its reference, resolveDerivedCell
 * returns an `errorInfo`. appendDerivedCellInput then paints a small ⚠ indicator
 * that is a real button (role=button, tabindex, data-testid) and is clickable:
 * clicking it highlights + scrolls to that one broken row and opens the record
 * so the reference can be fixed one row at a time. These tests drive that real
 * branch (the table-render / relation-instance harnesses stub the whole function
 * out), pinning the button semantics, the highlight, and the configured
 * line-operation gating (Edit → edit-row, else View → view-row, else just
 * highlight).
 *
 * The module takes its host helpers through setDerivedCellDeps, so resolveDerivedCell
 * is stubbed to emit an errorInfo and setHighlightedRow / handleRowOperation are
 * spies. t/tf are runtime globals the markup reaches for. A jsdom window is the
 * ambient DOM; the indicator walks up to a real <tr>/<tbody>, so each cell is
 * built inside a table.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
globalThis.t = (k) => k;
globalThis.tf = (k) => k;

const { setDerivedCellDeps, appendDerivedCellInput } =
  await import('../client/src/views/derived-cell.js');

const noop = () => {};

/**
 * Wires the injected deps, with resolveDerivedCell returning whatever `result`
 * is passed, and capturing every setHighlightedRow / handleRowOperation call.
 */
function installDeps(result) {
  const calls = { highlighted: [], rowOps: [] };
  setDerivedCellDeps({
    resolveDerivedCell: () => result,
    createInputForType: () => document.createElement('input'),
    applyConditionalFormatting: noop,
    setHighlightedRow: (st, idx) => calls.highlighted.push(idx),
    handleRowOperation: (st, idx, action) => calls.rowOps.push({ idx, action }),
  });
  return calls;
}

/**
 * Builds a real <table> with one <tbody> row whose first cell is the target td,
 * so the indicator's closest('tr')/closest('tbody') walk resolves. Returns the
 * td plus a minimal state carrying the line-options gating.
 */
function buildCell(rowIdx, colIdx, lineOptions) {
  document.body.innerHTML = '';
  const table = document.createElement('table');
  const tbody = document.createElement('tbody');
  const tr = document.createElement('tr');
  const td = document.createElement('td');
  tr.appendChild(td);
  tbody.appendChild(tr);
  table.appendChild(tbody);
  document.body.appendChild(table);
  const st = {
    rel_options: { general_line_options: lineOptions },
    relation: { items: [] },
  };
  return { td, tr, tbody, st };
}

/** A lookup errorInfo for a deleted target (warning) / misconfigured path (error). */
function errInfo(severity = 'warning') {
  return { errorInfo: { message: 'broken ref', severity } };
}

/* ----------------------------- button semantics --------------------------- */

test('appendDerivedCellInput: lookup errorInfo paints a clickable button indicator', () => {
  installDeps(errInfo('warning'));
  const { td } = buildCell(2, 3, ['Edit']);

  const handled = appendDerivedCellInput(td, {
    rel_options: { general_line_options: ['Edit'] }, relation: { items: [] },
  }, 2, 3, false);

  assert.equal(handled, true, 'a derived/lookup cell is reported as handled');
  const span = td.querySelector('.relation-cell-lookup-error');
  assert.ok(span, 'an indicator span is rendered');
  assert.ok(span.classList.contains('relation-cell-lookup-error-clickable'), 'it is marked clickable');
  assert.equal(span.getAttribute('role'), 'button', 'it is exposed as a button');
  assert.equal(span.getAttribute('tabindex'), '0', 'it is keyboard-focusable');
  assert.equal(span.dataset.testid, 'cell-lookup-error-2-3', 'testid carries row + col');
  assert.ok(td.classList.contains('relation-cell-has-lookup-warning'), 'warning host class set');
});

test('appendDerivedCellInput: an error-severity ref uses the error host class', () => {
  installDeps(errInfo('error'));
  const { td } = buildCell(0, 1, ['Edit']);
  appendDerivedCellInput(td, { rel_options: { general_line_options: ['Edit'] }, relation: { items: [] } }, 0, 1, false);
  const span = td.querySelector('.relation-cell-lookup-error');
  assert.ok(!span.classList.contains('relation-cell-lookup-warning'), 'no warning modifier for errors');
  assert.ok(td.classList.contains('relation-cell-has-lookup-error'), 'error host class set');
});

/* ------------------------------- click → open ----------------------------- */

test('appendDerivedCellInput: clicking the indicator highlights the row and opens it for editing', () => {
  const calls = installDeps(errInfo('warning'));
  const { td, tr, st } = buildCell(5, 2, ['New', 'Edit', 'View']);

  appendDerivedCellInput(td, st, 5, 2, false);
  td.querySelector('.relation-cell-lookup-error').click();

  assert.deepEqual(calls.highlighted, [5], 'setHighlightedRow called with this row index');
  assert.ok(tr.classList.contains('row-highlighted'), 'the row gets the highlight class');
  assert.deepEqual(calls.rowOps, [{ idx: 5, action: 'edit-row' }],
    'the configured Edit action opens the edit dialog');
});

test('appendDerivedCellInput: clears any prior row-highlight before marking this row', () => {
  installDeps(errInfo('warning'));
  const { td, tr, tbody, st } = buildCell(1, 0, ['Edit']);
  // Seed a different already-highlighted row in the same body.
  const other = document.createElement('tr');
  other.className = 'row-highlighted';
  tbody.insertBefore(other, tr);

  appendDerivedCellInput(td, st, 1, 0, false);
  td.querySelector('.relation-cell-lookup-error').click();

  assert.ok(!other.classList.contains('row-highlighted'), 'the previously highlighted row is cleared');
  assert.ok(tr.classList.contains('row-highlighted'), 'only this row stays highlighted');
});

/* --------------------------- line-options gating -------------------------- */

test('appendDerivedCellInput: falls back to view-row when Edit is absent but View is allowed', () => {
  const calls = installDeps(errInfo('warning'));
  const { td, st } = buildCell(3, 1, ['View']);
  appendDerivedCellInput(td, st, 3, 1, false);
  td.querySelector('.relation-cell-lookup-error').click();
  assert.deepEqual(calls.rowOps, [{ idx: 3, action: 'view-row' }], 'view-row used as the fallback');
  assert.deepEqual(calls.highlighted, [3], 'the row is still highlighted');
});

test('appendDerivedCellInput: with neither Edit nor View, clicking only highlights (no dialog)', () => {
  const calls = installDeps(errInfo('warning'));
  const { td, tr, st } = buildCell(4, 0, []);
  appendDerivedCellInput(td, st, 4, 0, false);
  td.querySelector('.relation-cell-lookup-error').click();
  assert.deepEqual(calls.highlighted, [4], 'the row is highlighted');
  assert.ok(tr.classList.contains('row-highlighted'), 'highlight class applied');
  assert.deepEqual(calls.rowOps, [], 'no row operation is dispatched');
});

/* ------------------------------- keyboard --------------------------------- */

test('appendDerivedCellInput: Enter and Space activate the indicator like a click', () => {
  for (const key of ['Enter', ' ']) {
    const calls = installDeps(errInfo('warning'));
    const { td, st } = buildCell(7, 2, ['Edit']);
    appendDerivedCellInput(td, st, 7, 2, false);
    const span = td.querySelector('.relation-cell-lookup-error');
    let prevented = false;
    const ev = new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    span.dispatchEvent(ev);
    prevented = ev.defaultPrevented;
    assert.ok(prevented, `${key === ' ' ? 'Space' : key} default scroll/submit is prevented`);
    assert.deepEqual(calls.rowOps, [{ idx: 7, action: 'edit-row' }],
      `${key === ' ' ? 'Space' : key} opens the row`);
  }
});

test('appendDerivedCellInput: an unrelated key does nothing', () => {
  const calls = installDeps(errInfo('warning'));
  const { td, st } = buildCell(0, 0, ['Edit']);
  appendDerivedCellInput(td, st, 0, 0, false);
  const span = td.querySelector('.relation-cell-lookup-error');
  span.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'a', bubbles: true }));
  assert.deepEqual(calls.highlighted, [], 'no highlight on a non-activating key');
  assert.deepEqual(calls.rowOps, [], 'no row op on a non-activating key');
});

/* --------------------------- other result branches ------------------------ */

test('appendDerivedCellInput: a hard derived error renders a non-clickable error span', () => {
  installDeps({ error: 'bad formula' });
  const { td } = buildCell(0, 0, ['Edit']);
  const handled = appendDerivedCellInput(td, { rel_options: {}, relation: { items: [] } }, 0, 0, false);
  assert.equal(handled, true);
  assert.ok(td.querySelector('.relation-cell-derived-error'), 'derived-error span shown');
  assert.equal(td.querySelector('.relation-cell-lookup-error'), null, 'not a clickable lookup indicator');
});

test('appendDerivedCellInput: a non-derived column is left untouched (returns false)', () => {
  installDeps(null);
  const { td } = buildCell(0, 0, ['Edit']);
  const handled = appendDerivedCellInput(td, { rel_options: {}, relation: { items: [] } }, 0, 0, false);
  assert.equal(handled, false, 'a column with no derived result is not handled');
  assert.equal(td.childNodes.length, 0, 'nothing is appended');
});
