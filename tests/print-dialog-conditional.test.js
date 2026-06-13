/**
 * Tests for the print dialog's conditional show/hide handling in
 * client/src/ui/row-operations.js (`showRowPrintDialog`).
 *
 * The print flow renders the record in view mode, applies the same showhide
 * rules used by the view/edit/new/copy dialogs (so a field hidden by a rule is
 * marked `.row-field-conditionally-hidden`), and on print clones the
 * `.row-operation-content` and strips those hidden nodes before writing them
 * into the print window. These tests lock in:
 *
 *   1. A rule-hidden field is excluded from the generated print HTML.
 *   2. A field that should remain visible still appears in the print HTML.
 *   3. The visible dialog is NOT mutated — the clone-and-strip leaves the
 *      hidden node in place in the on-screen dialog.
 *
 * The whole flow runs against a real DOM (jsdom) with `window.open` stubbed so
 * the print window's written HTML can be inspected.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import {
  setRowOpsDeps,
  showRowPrintDialog,
} from '../client/src/ui/row-operations.js';

/* ------------------------------------------------------------------ *
 * jsdom bootstrap + shared globals the row-operations module needs.
 * ------------------------------------------------------------------ */
const dom = new JSDOM('<!DOCTYPE html><body></body>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Event = dom.window.Event;
globalThis.Node = dom.window.Node;
window.t = (k) => k;
window.tf = (k) => k;

setRowOpsDeps({
  getAtt: (st, i) => st.columnAtts[i] || null,
  getAttFullName: (st, i) => (st.columnAtts[i] && st.columnAtts[i].label) || st.columnNames[i],
});

/* ------------------------------------------------------------------ *
 * A relation with three string columns where `secret` is governed by a
 * showhide rule keyed on `type` (is_show:true → visible only when
 * type === 'advanced').
 * ------------------------------------------------------------------ */
function makeState(typeValue) {
  return {
    columnNames: ['name', 'secret', 'type'],
    columnTypes: ['string', 'string', 'string'],
    columnAtts: [
      { attribute_kind: ['string'], label: 'Name' },
      {
        attribute_kind: ['string'],
        label: 'Secret',
        showhide: { is_show: true, conditions_and: [{ column: 'type', value: ['advanced'] }] },
      },
      { attribute_kind: ['string'], label: 'Type' },
    ],
    rel_options: { show_id: false, single_item_mode: 'dialog', label_field_top_down: true },
    options: {},
    relation: { name: 'People', items: [['Acme', 'TOP-SECRET-VALUE', typeValue]] },
  };
}

/**
 * Drives showRowPrintDialog to completion: renders the dialog, waits for the
 * deferred print-button wiring, clicks Print with window.open stubbed, and
 * returns both the captured print HTML and the still-open dialog body.
 */
async function runPrint(st) {
  // Clean any prior dialog and capture the print window's written HTML.
  document.body.innerHTML = '';
  let printedHtml = '';
  window.open = () => ({
    document: {
      write(html) { printedHtml += html; },
      close() {},
    },
    print() {},
  });

  showRowPrintDialog(st, 0);

  // The print button handler is attached on a setTimeout(0); let it run.
  await new Promise((resolve) => setTimeout(resolve, 0));

  const dialog = document.querySelector('.nested-relation-dialog');
  const printBtn = dialog.querySelector('.print-record');
  printBtn.dispatchEvent(new Event('click', { bubbles: true }));

  return { printedHtml, dialog };
}

/* ------------------------------------------------------------------ *
 * Tests
 * ------------------------------------------------------------------ */

test('rule-hidden field is excluded from the generated print HTML', async () => {
  // type !== 'advanced' → `secret` is hidden by the showhide rule.
  const st = makeState('basic');
  const { printedHtml } = await runPrint(st);

  assert.match(printedHtml, /Acme/, 'visible field renders into print HTML');
  assert.doesNotMatch(
    printedHtml,
    /TOP-SECRET-VALUE/,
    'rule-hidden field must NOT appear in the print HTML',
  );
  assert.doesNotMatch(
    printedHtml,
    /row-field-conditionally-hidden/,
    'no conditionally-hidden wrappers survive into the print HTML',
  );
});

test('a field that should show still appears in the print HTML', async () => {
  // type === 'advanced' → `secret` is visible and prints.
  const st = makeState('advanced');
  const { printedHtml } = await runPrint(st);

  assert.match(printedHtml, /Acme/);
  assert.match(printedHtml, /TOP-SECRET-VALUE/, 'visible rule-governed field prints');
});

test('the visible dialog is not mutated (clone-and-strip behavior)', async () => {
  const st = makeState('basic');
  const { dialog } = await runPrint(st);

  // On-screen, applyConditionalVisibility marked the secret field hidden but it
  // is still in the DOM — the strip happened on a clone, not the live dialog.
  const hiddenWrapper = dialog.querySelector('.row-field-conditionally-hidden');
  assert.ok(hiddenWrapper, 'the live dialog still contains the conditionally-hidden wrapper');
  assert.match(
    dialog.querySelector('.row-operation-content').innerHTML,
    /TOP-SECRET-VALUE/,
    'the secret value is still present in the live (un-stripped) dialog',
  );
});
