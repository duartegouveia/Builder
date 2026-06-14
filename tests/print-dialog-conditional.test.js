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

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

import {
  setRowOpsDeps,
  showRowPrintDialog,
} from '../client/src/ui/row-operations.js';

/* ------------------------------------------------------------------ *
 * jsdom bootstrap + shared globals the row-operations module needs.
 * ------------------------------------------------------------------ */
const dom = new JSDOM('<!DOCTYPE html><body></body>');
registerGlobalsTeardown();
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
// Re-assert this file's module singletons before every test so another file's
// top-level setRowOpsDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setRowOpsDeps({
    getAtt: (st, i) => st.columnAtts[i] || null,
    getAttFullName: (st, i) => (st.columnAtts[i] && st.columnAtts[i].label) || st.columnNames[i],
  });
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

/* ------------------------------------------------------------------ *
 * Accordion visual-collapse vs. showhide-rule coverage.
 *
 * An accordion can be visually *collapsed* (`accordion.collapsed: true`),
 * which renders its body with `style="display:none;"`. This is purely a
 * UI collapse state, NOT a showhide rule — the members are still
 * rule-visible and must survive into the print HTML. The clone-and-strip
 * pass only removes `.row-field-conditionally-hidden` nodes, so a
 * collapsed-but-rule-visible accordion must still print its members.
 *
 * The accordion here has NO showhide rule, so its visibility is governed
 * solely by the collapse state. We assert that whether collapsed or
 * expanded, the member field always prints.
 * ------------------------------------------------------------------ */
function makeCollapsibleAccordionState(collapsed) {
  const sectionAtt = {
    attribute_kind: ['accordion'],
    label: 'Section',
    show_label: true,
    accordion: { collapsed, dynamic_items: ['member'] },
  };

  return {
    columnNames: ['name', 'member', 'section'],
    columnTypes: ['string', 'string', 'accordion'],
    columnAtts: [
      { attribute_kind: ['string'], label: 'Name' },
      { attribute_kind: ['string'], label: 'Member', in_group: 'section' },
      sectionAtt,
    ],
    rel_options: { show_id: false, single_item_mode: 'dialog', label_field_top_down: true },
    options: {},
    relation: {
      name: 'People',
      items: [['Acme', 'MEMBER-SECRET-VALUE', null]],
    },
  };
}

test('a collapsed accordion (no rule) still prints its hidden members', async () => {
  // accordion.collapsed: true → body has display:none, but there is no
  // showhide rule, so the member is rule-visible and must print.
  const st = makeCollapsibleAccordionState(true);
  const { printedHtml, dialog } = await runPrint(st);

  assert.match(printedHtml, /Acme/, 'a visible top-level field still prints');
  assert.match(
    printedHtml,
    /MEMBER-SECRET-VALUE/,
    'a member inside a collapsed-but-rule-visible accordion must still print',
  );
  assert.doesNotMatch(
    printedHtml,
    /row-field-conditionally-hidden/,
    'no conditionally-hidden wrappers survive into the print HTML',
  );

  // Sanity: the live dialog rendered the accordion in the collapsed state
  // (body display:none) yet was never marked conditionally hidden — proving
  // the visual collapse is not confused with a hide rule.
  const accordion = dialog.querySelector('.att-accordion-container.collapsed');
  assert.ok(accordion, 'the live dialog rendered the accordion as collapsed');
  assert.equal(
    accordion.classList.contains('row-field-conditionally-hidden'),
    false,
    'a collapsed accordion is NOT tagged as conditionally hidden',
  );
  const body = accordion.querySelector('.att-accordion-body');
  assert.equal(body.style.display, 'none', 'the collapsed body is visually display:none');

  // The print clone, however, must force the collapsed body open so its
  // contents actually render on paper.
  const printDom = new JSDOM(printedHtml);
  const printedAccordion = printDom.window.document.querySelector('.att-accordion-container');
  assert.ok(printedAccordion, 'the accordion survives into the print HTML');
  assert.equal(
    printedAccordion.classList.contains('collapsed'),
    false,
    'the print clone drops the collapsed class so the body is shown',
  );
  const printedBody = printedAccordion.querySelector('.att-accordion-body');
  assert.ok(printedBody, 'the accordion body survives into the print HTML');
  assert.notEqual(
    printedBody.style.display,
    'none',
    'the printed clone\'s collapsed accordion body is no longer display:none',
  );
});

test('an expanded accordion (no rule) prints its members identically', async () => {
  // accordion.collapsed: false → body is visible; member prints as above.
  const st = makeCollapsibleAccordionState(false);
  const { printedHtml, dialog } = await runPrint(st);

  assert.match(printedHtml, /Acme/, 'a visible top-level field still prints');
  assert.match(
    printedHtml,
    /MEMBER-SECRET-VALUE/,
    'a member inside an expanded accordion prints',
  );
  assert.doesNotMatch(
    printedHtml,
    /row-field-conditionally-hidden/,
    'no conditionally-hidden wrappers survive into the print HTML',
  );

  const accordion = dialog.querySelector('.att-accordion-container.expanded');
  assert.ok(accordion, 'the live dialog rendered the accordion as expanded');
});

/* ------------------------------------------------------------------ *
 * Nested-container hidden-section coverage.
 *
 * Containers can nest: a container member may itself be another
 * container (`generateContainerMemberHtml` delegates group/tabsheet/
 * accordion members back to their own renderers). The risk this guards
 * against is a strip pass that only removes the *directly* rule-tagged
 * wrapper and leaks the nested content underneath it.
 *
 * Layout: an OUTER container holds an INNER container, and the INNER
 * container holds the `member` field. The outer container's showhide rule
 * is keyed on `type` (visible only when type === 'advanced'). The inner
 * container has its OWN showhide rule keyed on `flag` that is always met
 * (flag === 'on'), so on its own the inner section would always show —
 * yet when the outer section is hidden the inner section and its member
 * must still disappear from the printout because the whole subtree under
 * the hidden outer wrapper is stripped.
 * ------------------------------------------------------------------ */
function makeNestedContainerState(outerKind, innerKind, typeValue) {
  const outerAtt = {
    attribute_kind: [outerKind],
    label: 'Outer',
    show_label: true,
    showhide: { is_show: true, conditions_and: [{ column: 'type', value: ['advanced'] }] },
  };
  outerAtt[outerKind] = { dynamic_items: ['inner'] };

  const innerAtt = {
    attribute_kind: [innerKind],
    label: 'Inner',
    show_label: true,
    in_group: 'outer',
    // Inner's own rule is independently MET (flag === 'on'), so without the
    // outer wrapper the inner section would render.
    showhide: { is_show: true, conditions_and: [{ column: 'flag', value: ['on'] }] },
  };
  innerAtt[innerKind] = { dynamic_items: ['member'] };

  return {
    columnNames: ['name', 'member', 'inner', 'outer', 'type', 'flag'],
    columnTypes: ['string', 'string', innerKind, outerKind, 'string', 'string'],
    columnAtts: [
      { attribute_kind: ['string'], label: 'Name' },
      { attribute_kind: ['string'], label: 'Member', in_group: 'inner' },
      innerAtt,
      outerAtt,
      { attribute_kind: ['string'], label: 'Type' },
      { attribute_kind: ['string'], label: 'Flag' },
    ],
    rel_options: { show_id: false, single_item_mode: 'dialog', label_field_top_down: true },
    options: {},
    relation: {
      name: 'People',
      items: [['Acme', 'NESTED-MEMBER-VALUE', null, null, typeValue, 'on']],
    },
  };
}

for (const [outerKind, innerKind] of [
  ['group', 'accordion'],
  ['tabsheet', 'group'],
  ['accordion', 'tabsheet'],
]) {
  test(`a hidden ${outerKind} hides a nested visible ${innerKind} child in the print HTML`, async () => {
    // type !== 'advanced' → the OUTER container is hidden. The inner child's
    // own rule is met, but it must still vanish from the printout.
    const st = makeNestedContainerState(outerKind, innerKind, 'basic');
    const { printedHtml, dialog } = await runPrint(st);

    assert.match(printedHtml, /Acme/, 'a visible top-level field still prints');
    assert.doesNotMatch(
      printedHtml,
      /NESTED-MEMBER-VALUE/,
      `a member nested in a hidden ${outerKind} > ${innerKind} subtree must NOT print`,
    );
    assert.doesNotMatch(
      printedHtml,
      /row-field-conditionally-hidden/,
      'no conditionally-hidden wrappers survive into the print HTML',
    );

    // Sanity: the live dialog hid the OUTER container, but the INNER child was
    // NOT independently tagged hidden (its own rule was met) — proving the
    // inner content was stripped only because it lived under the hidden outer.
    const outerWrapper = dialog.querySelector(`[data-field-col="3"]`);
    assert.ok(outerWrapper, 'the outer container is present in the live dialog');
    assert.ok(
      outerWrapper.classList.contains('row-field-conditionally-hidden'),
      `the live dialog marked the ${outerKind} outer container hidden`,
    );
    const innerWrapper = dialog.querySelector(`[data-field-col="2"]`);
    assert.ok(innerWrapper, 'the inner container is present in the live dialog');
    assert.ok(
      !innerWrapper.classList.contains('row-field-conditionally-hidden'),
      `the inner ${innerKind} child's own rule was met (it was NOT tagged hidden)`,
    );
    assert.match(
      dialog.querySelector('.row-operation-content').innerHTML,
      /NESTED-MEMBER-VALUE/,
      'the nested member value is still present in the live (un-stripped) dialog',
    );
  });

  test(`a visible ${outerKind} prints its nested ${innerKind} child`, async () => {
    // type === 'advanced' → the OUTER container is visible, so the inner child
    // (whose own rule is also met) and its member print.
    const st = makeNestedContainerState(outerKind, innerKind, 'advanced');
    const { printedHtml } = await runPrint(st);

    assert.match(printedHtml, /Acme/);
    assert.match(
      printedHtml,
      /NESTED-MEMBER-VALUE/,
      `a member nested in a visible ${outerKind} > ${innerKind} subtree prints`,
    );
  });
}

/* ------------------------------------------------------------------ *
 * A field whose showhide rule depends on a column INSIDE a hidden
 * section.
 *
 * Layout:
 *   - `trigger` (column A) lives inside a `section` container governed
 *     by its own rule keyed on `type` (visible only when
 *     type === 'advanced'). So when type !== 'advanced' the whole
 *     section — and the only rendered control for `trigger` — is hidden.
 *   - `secret` (field B) is a top-level field whose own rule keys off
 *     `trigger` (visible only when trigger === 'yes').
 *
 * DOCUMENTED / INTENDED BEHAVIOR: a field's showhide rule evaluates
 * against the *value* of its source column, independent of whether that
 * source column is itself visible. `makeDomResolver` reads `trigger`'s
 * control straight out of the DOM — the control still exists even when
 * its containing section is rule-hidden — so B's visibility tracks A's
 * underlying value, NOT A's on-screen visibility.
 *
 * Concretely, with trigger === 'yes':
 *   - type === 'advanced' (A's section shown):  A prints, B prints.
 *   - type !== 'advanced' (A's section hidden): A does NOT print, yet B
 *     STILL prints, because the resolver read trigger === 'yes' from the
 *     hidden control.
 * And with trigger === 'no', B is hidden in BOTH cases — proving the
 * decision is value-driven, not visibility-driven.
 *
 * These assertions lock in that contract so a future change to value
 * resolution (e.g. treating a value inside a hidden section as absent)
 * cannot silently flip B's print visibility unnoticed.
 * ------------------------------------------------------------------ */
function makeDependsOnHiddenSectionState(typeValue, triggerValue) {
  const sectionAtt = {
    attribute_kind: ['group'],
    label: 'Section',
    show_label: true,
    showhide: { is_show: true, conditions_and: [{ column: 'type', value: ['advanced'] }] },
  };
  sectionAtt.group = { dynamic_items: ['trigger'] };

  return {
    columnNames: ['name', 'trigger', 'section', 'secret', 'type'],
    columnTypes: ['string', 'string', 'group', 'string', 'string'],
    columnAtts: [
      { attribute_kind: ['string'], label: 'Name' },
      // Column A: only ever rendered inside the (possibly hidden) section.
      { attribute_kind: ['string'], label: 'Trigger', in_group: 'section' },
      sectionAtt,
      // Field B: top-level, rule keyed on the in-section column A.
      {
        attribute_kind: ['string'],
        label: 'Secret',
        showhide: { is_show: true, conditions_and: [{ column: 'trigger', value: ['yes'] }] },
      },
      { attribute_kind: ['string'], label: 'Type' },
    ],
    rel_options: { show_id: false, single_item_mode: 'dialog', label_field_top_down: true },
    options: {},
    relation: {
      name: 'People',
      items: [['Acme', triggerValue, null, 'B-SECRET-VALUE', typeValue]],
    },
  };
}

test('B prints when its source A is visible and A === the matching value', async () => {
  // type === 'advanced' → A's section is shown; trigger === 'yes' → B shows.
  const st = makeDependsOnHiddenSectionState('advanced', 'yes');
  const { printedHtml, dialog } = await runPrint(st);

  assert.match(printedHtml, /Acme/, 'a visible top-level field still prints');
  assert.match(printedHtml, /Trigger/, 'the source column A is in a shown section, so it prints');
  assert.match(
    printedHtml,
    /B-SECRET-VALUE/,
    'B is visible because its source A === "yes"',
  );

  // The section was shown, so nothing is conditionally hidden.
  assert.equal(
    dialog.querySelector('.row-field-conditionally-hidden'),
    null,
    'no field is conditionally hidden when both the section and B are visible',
  );
});

test('B STILL prints when A === the matching value but A lives in a HIDDEN section', async () => {
  // type !== 'advanced' → A's section is hidden (A does not print), but the
  // resolver still reads trigger === 'yes' from the hidden control, so B shows.
  const st = makeDependsOnHiddenSectionState('basic', 'yes');
  const { printedHtml, dialog } = await runPrint(st);

  assert.match(printedHtml, /Acme/, 'a visible top-level field still prints');
  assert.doesNotMatch(
    printedHtml,
    /Trigger/,
    'the source column A lives in a hidden section, so A itself does NOT print',
  );
  assert.match(
    printedHtml,
    /B-SECRET-VALUE/,
    'B STILL prints: its rule reads A\'s underlying value, not A\'s visibility',
  );
  assert.doesNotMatch(
    printedHtml,
    /row-field-conditionally-hidden/,
    'no conditionally-hidden wrappers survive into the print HTML',
  );

  // Sanity: the live dialog hid the section (proving A was rendered then hidden),
  // but B was NOT marked hidden — its rule was satisfied by A's hidden value.
  const hiddenWrapper = dialog.querySelector('.row-field-conditionally-hidden');
  assert.ok(hiddenWrapper, 'the live dialog marked A\'s section conditionally hidden');
  const bWrapper = dialog.querySelector('[data-field-col="3"]');
  assert.ok(bWrapper, 'field B is present in the live dialog');
  assert.equal(
    bWrapper.classList.contains('row-field-conditionally-hidden'),
    false,
    'field B is NOT conditionally hidden — its source value satisfied the rule',
  );
});

test('B is hidden in BOTH cases when A !== the matching value (value-driven, not visibility-driven)', async () => {
  // trigger === 'no' → B's rule fails regardless of A's section visibility.
  for (const typeValue of ['advanced', 'basic']) {
    const st = makeDependsOnHiddenSectionState(typeValue, 'no');
    const { printedHtml } = await runPrint(st);

    assert.match(printedHtml, /Acme/, `top-level field prints (type=${typeValue})`);
    assert.doesNotMatch(
      printedHtml,
      /B-SECRET-VALUE/,
      `B must NOT print when its source A === "no" (type=${typeValue})`,
    );
  }
});
