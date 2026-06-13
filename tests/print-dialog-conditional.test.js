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

/* ------------------------------------------------------------------ *
 * Container (group / tabsheet / accordion) hidden-section coverage.
 *
 * The print flow doesn't just hide scalar fields — whole layout
 * containers are tagged with the same `data-field-col` /
 * `.row-field-conditionally-hidden` mechanism. When a container's
 * showhide rule isn't met, applyConditionalVisibility marks the entire
 * wrapper hidden, and the clone-and-strip pass must remove the section
 * along with every member field nested inside it.
 *
 * The relation has a `section` container governed by a showhide rule
 * keyed on `type` (is_show:true → visible only when type === 'advanced').
 * The `member` field lives *inside* the container (in_group: 'section')
 * so it is only ever rendered within the section, never top-level.
 * ------------------------------------------------------------------ */
function makeContainerState(kind, typeValue) {
  const sectionAtt = {
    attribute_kind: [kind],
    label: 'Section',
    show_label: true,
    showhide: { is_show: true, conditions_and: [{ column: 'type', value: ['advanced'] }] },
  };
  sectionAtt[kind] = { dynamic_items: ['member'] };

  return {
    columnNames: ['name', 'member', 'section', 'type'],
    columnTypes: ['string', 'string', kind, 'string'],
    columnAtts: [
      { attribute_kind: ['string'], label: 'Name' },
      { attribute_kind: ['string'], label: 'Member', in_group: 'section' },
      sectionAtt,
      { attribute_kind: ['string'], label: 'Type' },
    ],
    rel_options: { show_id: false, single_item_mode: 'dialog', label_field_top_down: true },
    options: {},
    relation: {
      name: 'People',
      items: [['Acme', 'MEMBER-SECRET-VALUE', null, typeValue]],
    },
  };
}

for (const kind of ['group', 'tabsheet', 'accordion']) {
  test(`a rule-hidden ${kind} container (and its members) is excluded from the print HTML`, async () => {
    // type !== 'advanced' → the whole `section` container is hidden.
    const st = makeContainerState(kind, 'basic');
    const { printedHtml, dialog } = await runPrint(st);

    assert.match(printedHtml, /Acme/, 'a visible top-level field still prints');
    assert.doesNotMatch(
      printedHtml,
      /MEMBER-SECRET-VALUE/,
      `a member nested in a hidden ${kind} container must NOT print`,
    );
    assert.doesNotMatch(
      printedHtml,
      /row-field-conditionally-hidden/,
      'no conditionally-hidden wrappers survive into the print HTML',
    );

    // Sanity: the live dialog DID render and hide the container, proving the
    // section was present and explicitly stripped (not merely never rendered).
    const hiddenWrapper = dialog.querySelector('.row-field-conditionally-hidden');
    assert.ok(hiddenWrapper, `the live dialog marked the ${kind} container hidden`);
    assert.match(
      dialog.querySelector('.row-operation-content').innerHTML,
      /MEMBER-SECRET-VALUE/,
      'the member value is still present in the live (un-stripped) dialog',
    );
  });

  test(`a ${kind} container whose rule is met prints with its members`, async () => {
    // type === 'advanced' → the `section` container is visible and prints.
    const st = makeContainerState(kind, 'advanced');
    const { printedHtml } = await runPrint(st);

    assert.match(printedHtml, /Acme/);
    assert.match(
      printedHtml,
      /MEMBER-SECRET-VALUE/,
      `a member nested in a visible ${kind} container prints`,
    );
  });
}
