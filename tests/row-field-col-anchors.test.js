/**
 * Node-level (jsdom) guard for the `data-field-col` markers stamped by
 * `generateRowFormattedContent` in client/src/ui/row-operations.js.
 *
 * The record view dialog tags every rendered field with a `data-field-col`
 * attribute carrying that field's own column index. DataPot value-history
 * timelines, the show/hide conditional engine, and the epistemic-history caret
 * all locate their field by this marker, so each field — top-level *and* nested
 * inside a group / tabsheet / accordion container — must carry exactly one
 * marker holding its *own* index.
 *
 * A past regression double-tagged a container's first nested member: a string
 * `.replace('class="row-field', …)` over the container HTML hit the nested
 * member instead of the container, giving that member both its own index and
 * the container's. That was fixed; this test fails fast if it ever returns.
 *
 * This is a pure render-string check (no live timeline UI); it complements the
 * browser-level timeline-interaction tests.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

import {
  setRowOpsDeps,
  generateRowFormattedContent,
} from '../client/src/ui/row-operations.js';

/* ------------------------------------------------------------------ *
 * jsdom bootstrap + the globals/deps row-operations needs.
 * ------------------------------------------------------------------ */
const dom = new JSDOM('<!DOCTYPE html><body></body>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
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

const DATAPOT = { datapot_temporal: true, datapot_objective: true };

/* ------------------------------------------------------------------ *
 * A relation with a plain top-level field plus a DataPot field nested
 * inside each of the three container kinds (group / tabsheet / accordion).
 * Container members carry `in_group` so the top-level loop skips them and
 * lets the container renderer place (and stamp) them instead.
 *
 *   idx  name     role
 *   0    name     top-level plain string
 *   1    grp      group container         → member grpField
 *   2    grpField datapot string (in grp)
 *   3    tabs     tabsheet container      → member tabField
 *   4    tabField datapot string (in tabs)
 *   5    acc      accordion container     → member accField
 *   6    accField datapot string (in acc)
 * ------------------------------------------------------------------ */
function makeState() {
  return {
    columnNames: ['name', 'grp', 'grpField', 'tabs', 'tabField', 'acc', 'accField'],
    columnTypes: ['string', 'group', 'string', 'tabsheet', 'string', 'accordion', 'string'],
    columnAtts: [
      { attribute_kind: ['string'], label: 'Name' },
      {
        attribute_kind: ['group'],
        label: 'Group',
        group: { orientation: 'horizontal', dynamic_items: ['grpField'] },
      },
      { attribute_kind: ['string'], label: 'Grouped Field', in_group: 'grp', ...DATAPOT },
      {
        attribute_kind: ['tabsheet'],
        label: 'Tabs',
        tabsheet: { position: 'top', dynamic_items: ['tabField'] },
      },
      { attribute_kind: ['string'], label: 'Tabbed Field', in_group: 'tabs', ...DATAPOT },
      {
        attribute_kind: ['accordion'],
        label: 'Accordion',
        accordion: { collapsed: false, dynamic_items: ['accField'] },
      },
      { attribute_kind: ['string'], label: 'Accordion Field', in_group: 'acc', ...DATAPOT },
    ],
    rel_options: { show_id: false, single_item_mode: 'dialog', label_field_top_down: true },
    options: {},
    relation: {
      name: 'Anchors',
      items: [['Acme', null, 'g-val', null, 't-val', null, 'a-val']],
    },
  };
}

/** Renders the record and returns both the raw HTML and a parsed root element. */
function render(mode) {
  const st = makeState();
  const html = generateRowFormattedContent(st, st.relation.items[0], mode);
  const root = dom.window.document.createElement('div');
  root.innerHTML = html;
  return { html, root };
}

/** Map of column index → number of elements carrying that data-field-col. */
function fieldColCounts(root) {
  const counts = new Map();
  root.querySelectorAll('[data-field-col]').forEach((el) => {
    const idx = el.getAttribute('data-field-col');
    counts.set(idx, (counts.get(idx) || 0) + 1);
  });
  return counts;
}

/**
 * Scans the raw HTML for any single opening tag that contains the
 * `data-field-col=` token more than once — the exact shape of the
 * double-tagging regression (the parser would otherwise silently dedupe it).
 */
function tagsWithDuplicateMarker(html) {
  const offenders = [];
  const tagRe = /<[^>]*>/g;
  let m;
  while ((m = tagRe.exec(html)) !== null) {
    const tag = m[0];
    const occurrences = tag.split('data-field-col=').length - 1;
    if (occurrences > 1) offenders.push(tag);
  }
  return offenders;
}

/* ------------------------------------------------------------------ *
 * The columns that must each surface exactly one marker holding their
 * own index: top-level plain field (0), the three containers (1/3/5),
 * and the three nested members (2/4/6).
 * ------------------------------------------------------------------ */
const EXPECTED_FIELD_COLS = ['0', '1', '2', '3', '4', '5', '6'];

/* ------------------------------------------------------------------ *
 * A relation whose only data field is buried two container levels deep:
 *
 *   accordion (acc) → tabsheet (tabs) → group (grp) → deepField
 *
 * Each intermediate container is itself a member of its parent, so it
 * carries `in_group` pointing at that parent (the top-level loop skips
 * it and lets the parent renderer place it). The shared `visited` set
 * threads through `generateContainerMemberHtml` at every level. This
 * guards the deeper rungs of the recursion that the single-level state
 * above never exercises.
 *
 *   idx  name       role
 *   0    name       top-level plain string
 *   1    acc        accordion container          → member tabs
 *   2    tabs       tabsheet container (in acc)  → member grp
 *   3    grp        group container (in tabs)    → member deepField
 *   4    deepField  datapot string (in grp)
 * ------------------------------------------------------------------ */
function makeDeepState() {
  return {
    columnNames: ['name', 'acc', 'tabs', 'grp', 'deepField'],
    columnTypes: ['string', 'accordion', 'tabsheet', 'group', 'string'],
    columnAtts: [
      { attribute_kind: ['string'], label: 'Name' },
      {
        attribute_kind: ['accordion'],
        label: 'Accordion',
        accordion: { collapsed: false, dynamic_items: ['tabs'] },
      },
      {
        attribute_kind: ['tabsheet'],
        label: 'Tabs',
        in_group: 'acc',
        tabsheet: { position: 'top', dynamic_items: ['grp'] },
      },
      {
        attribute_kind: ['group'],
        label: 'Group',
        in_group: 'tabs',
        group: { orientation: 'horizontal', dynamic_items: ['deepField'] },
      },
      { attribute_kind: ['string'], label: 'Deep Field', in_group: 'grp', ...DATAPOT },
    ],
    rel_options: { show_id: false, single_item_mode: 'dialog', label_field_top_down: true },
    options: {},
    relation: {
      name: 'DeepAnchors',
      items: [['Acme', null, null, null, 'd-val']],
    },
  };
}

/** Renders the deep-nesting record and returns the raw HTML + parsed root. */
function renderDeep(mode) {
  const st = makeDeepState();
  const html = generateRowFormattedContent(st, st.relation.items[0], mode);
  const root = dom.window.document.createElement('div');
  root.innerHTML = html;
  return { html, root };
}

const EXPECTED_DEEP_FIELD_COLS = ['0', '1', '2', '3', '4'];

for (const mode of ['view', 'edit']) {
  test(`generateRowFormattedContent (${mode}): deeply nested field & every intermediate container carry exactly one data-field-col with its own index`, () => {
    const { root } = renderDeep(mode);
    const counts = fieldColCounts(root);

    assert.deepEqual(
      [...counts.keys()].sort(),
      EXPECTED_DEEP_FIELD_COLS,
      'top-level field, every nested container, and the deep field are each anchored once'
    );

    for (const [idx, n] of counts) {
      assert.equal(n, 1, `column ${idx} is anchored by exactly one element`);
    }
  });

  test(`generateRowFormattedContent (${mode}): the deepest member is stamped with its own index through the full container chain`, () => {
    const { root } = renderDeep(mode);

    // accordion(1) ⊃ tabsheet(2) ⊃ group(3) ⊃ deepField(4)
    const acc = root.querySelector('.att-accordion-container');
    assert.ok(acc, 'accordion container rendered');
    assert.equal(acc.getAttribute('data-field-col'), '1', 'accordion keeps its own index 1');

    const tabs = acc.querySelector('.att-tabsheet-container');
    assert.ok(tabs, 'tabsheet nested inside accordion');
    assert.equal(tabs.getAttribute('data-field-col'), '2', 'tabsheet keeps its own index 2');

    const grp = tabs.querySelector('.att-composite-group');
    assert.ok(grp, 'group nested inside tabsheet');
    assert.equal(grp.getAttribute('data-field-col'), '3', 'group keeps its own index 3');

    const deep = grp.querySelector('[data-field-col="4"]');
    assert.ok(deep, 'deep field anchored inside the group');

    // No container in the chain is mis-stamped with one of its descendants'
    // indices, and the deep field is not re-stamped with any ancestor index.
    for (const ancestorIdx of ['1', '2', '3']) {
      const owner = root.querySelector(`[data-field-col="${ancestorIdx}"]`);
      assert.equal(
        owner.querySelectorAll(`[data-field-col="${ancestorIdx}"]`).length,
        0,
        `no descendant repeats the ancestor index ${ancestorIdx}`
      );
    }
    assert.equal(
      deep.getAttribute('data-field-col'),
      '4',
      'deep field carries only its own index 4'
    );
  });

  test(`generateRowFormattedContent (${mode}): no element receives a duplicate data-field-col attribute (deep nesting)`, () => {
    const { html } = renderDeep(mode);
    const offenders = tagsWithDuplicateMarker(html);
    assert.deepEqual(
      offenders,
      [],
      'no rendered tag carries more than one data-field-col attribute'
    );
  });
}

/* ================================================================== *
 * Cross-depth reconfiguration.
 *
 * The single-level / fixed-deep states above prove a *static* layout is
 * stamped correctly. These helpers prove a *reconfigured* layout is too:
 * moving a field across container depths (top-level → deep chain) and
 * moving a whole intermediate container (carrying its own member) from one
 * parent to another. A regression here would silently misroute a field's
 * DataPot value-history / show-hide rules to the wrong column after a
 * layout edit — the kind of break a sibling-only move test never catches.
 * ================================================================== */

/**
 * A field that can be re-parented from the top level into a deep
 * accordion → tabsheet → group chain.
 *
 *   idx  name     role
 *   0    name     top-level plain string
 *   1    target   datapot string — top-level when !parented, else in `grp`
 *   2    acc      accordion container          → member tabs
 *   3    tabs     tabsheet container (in acc)  → member grp
 *   4    grp      group container (in tabs)    → member target when parented
 *
 * @param {boolean} parented When true, `target` is moved into `grp` (the
 *   deepest container); otherwise it renders at the top level.
 */
function makeReparentState(parented) {
  const grpItems = parented ? ['target'] : [];
  return {
    columnNames: ['name', 'target', 'acc', 'tabs', 'grp'],
    columnTypes: ['string', 'string', 'accordion', 'tabsheet', 'group'],
    columnAtts: [
      { attribute_kind: ['string'], label: 'Name' },
      {
        attribute_kind: ['string'],
        label: 'Target',
        ...(parented ? { in_group: 'grp' } : {}),
        ...DATAPOT,
      },
      {
        attribute_kind: ['accordion'],
        label: 'Accordion',
        accordion: { collapsed: false, dynamic_items: ['tabs'] },
      },
      {
        attribute_kind: ['tabsheet'],
        label: 'Tabs',
        in_group: 'acc',
        tabsheet: { position: 'top', dynamic_items: ['grp'] },
      },
      {
        attribute_kind: ['group'],
        label: 'Group',
        in_group: 'tabs',
        group: { orientation: 'horizontal', dynamic_items: grpItems },
      },
    ],
    rel_options: { show_id: false, single_item_mode: 'dialog', label_field_top_down: true },
    options: {},
    relation: {
      name: 'Reparent',
      items: [['Acme', 't-val', null, null, null]],
    },
  };
}

function renderReparent(parented, mode) {
  const st = makeReparentState(parented);
  const html = generateRowFormattedContent(st, st.relation.items[0], mode);
  const root = dom.window.document.createElement('div');
  root.innerHTML = html;
  return { html, root };
}

const REPARENT_FIELD_COLS = ['0', '1', '2', '3', '4'];

/**
 * An intermediate group container (carrying its own member) that can be
 * moved between two accordion parents.
 *
 *   idx  name      role
 *   0    name      top-level plain string
 *   1    accA      accordion parent A   → member grp when !moved
 *   2    accB      accordion parent B   → member grp when moved
 *   3    grp       group container (in accA or accB) → member grpField
 *   4    grpField  datapot string (in grp)
 *
 * @param {boolean} moved When true, `grp` is re-parented from `accA` to `accB`.
 */
function makeContainerMoveState(moved) {
  const parent = moved ? 'accB' : 'accA';
  return {
    columnNames: ['name', 'accA', 'accB', 'grp', 'grpField'],
    columnTypes: ['string', 'accordion', 'accordion', 'group', 'string'],
    columnAtts: [
      { attribute_kind: ['string'], label: 'Name' },
      {
        attribute_kind: ['accordion'],
        label: 'Accordion A',
        accordion: { collapsed: false, dynamic_items: moved ? [] : ['grp'] },
      },
      {
        attribute_kind: ['accordion'],
        label: 'Accordion B',
        accordion: { collapsed: false, dynamic_items: moved ? ['grp'] : [] },
      },
      {
        attribute_kind: ['group'],
        label: 'Group',
        in_group: parent,
        group: { orientation: 'horizontal', dynamic_items: ['grpField'] },
      },
      { attribute_kind: ['string'], label: 'Group Field', in_group: 'grp', ...DATAPOT },
    ],
    rel_options: { show_id: false, single_item_mode: 'dialog', label_field_top_down: true },
    options: {},
    relation: {
      name: 'ContainerMove',
      items: [['Acme', null, null, null, 'g-val']],
    },
  };
}

function renderContainerMove(moved, mode) {
  const st = makeContainerMoveState(moved);
  const html = generateRowFormattedContent(st, st.relation.items[0], mode);
  const root = dom.window.document.createElement('div');
  root.innerHTML = html;
  return { html, root };
}

const CONTAINER_MOVE_FIELD_COLS = ['0', '1', '2', '3', '4'];

for (const mode of ['view', 'edit']) {
  test(`generateRowFormattedContent (${mode}): re-parenting a field into a deep container chain keeps it anchored once with its own index`, () => {
    // Before: the field lives at the top level, stamped once, outside every
    // container.
    const before = renderReparent(false, mode);
    const beforeCounts = fieldColCounts(before.root);
    assert.deepEqual(
      [...beforeCounts.keys()].sort(),
      REPARENT_FIELD_COLS,
      'before move: every field/container anchored once'
    );
    for (const [idx, n] of beforeCounts) {
      assert.equal(n, 1, `before move: column ${idx} anchored by exactly one element`);
    }
    const beforeTarget = before.root.querySelector('[data-field-col="1"]');
    assert.ok(beforeTarget, 'before move: target field rendered');
    assert.equal(
      beforeTarget.closest('.att-accordion-container, .att-tabsheet-container, .att-composite-group'),
      null,
      'before move: target sits at the top level, inside no container'
    );

    // After: the field is moved into the deepest group, which nests inside
    // tabsheet inside accordion. It must surface exactly once, with its own
    // index, anchored inside its new deepest container.
    const after = renderReparent(true, mode);
    const afterCounts = fieldColCounts(after.root);
    assert.deepEqual(
      [...afterCounts.keys()].sort(),
      REPARENT_FIELD_COLS,
      'after move: same set of fields/containers, still anchored once each'
    );
    for (const [idx, n] of afterCounts) {
      assert.equal(n, 1, `after move: column ${idx} anchored by exactly one element`);
    }

    const acc = after.root.querySelector('.att-accordion-container');
    assert.ok(acc, 'after move: accordion rendered');
    assert.equal(acc.getAttribute('data-field-col'), '2', 'after move: accordion keeps index 2');
    const tabs = acc.querySelector('.att-tabsheet-container');
    assert.ok(tabs, 'after move: tabsheet nested inside accordion');
    assert.equal(tabs.getAttribute('data-field-col'), '3', 'after move: tabsheet keeps index 3');
    const grp = tabs.querySelector('.att-composite-group');
    assert.ok(grp, 'after move: group nested inside tabsheet');
    assert.equal(grp.getAttribute('data-field-col'), '4', 'after move: group keeps index 4');

    const movedTarget = grp.querySelector('[data-field-col="1"]');
    assert.ok(movedTarget, 'after move: target anchored inside its new deepest group');
    assert.equal(
      movedTarget.getAttribute('data-field-col'),
      '1',
      'after move: target carries only its own index 1'
    );
    // It is not also stamped anywhere outside the deepest group.
    assert.equal(
      after.root.querySelectorAll('[data-field-col="1"]').length,
      1,
      'after move: target is not duplicated outside the group'
    );

    // No tag double-tags after the reconfiguration.
    assert.deepEqual(
      tagsWithDuplicateMarker(after.html),
      [],
      'after move: no rendered tag carries more than one data-field-col attribute'
    );
  });

  test(`generateRowFormattedContent (${mode}): moving an intermediate container to a new parent keeps every member anchored once`, () => {
    // Before: the group (with its member) lives under accordion A.
    const before = renderContainerMove(false, mode);
    const beforeCounts = fieldColCounts(before.root);
    assert.deepEqual(
      [...beforeCounts.keys()].sort(),
      CONTAINER_MOVE_FIELD_COLS,
      'before move: every field/container anchored once'
    );
    for (const [idx, n] of beforeCounts) {
      assert.equal(n, 1, `before move: column ${idx} anchored by exactly one element`);
    }
    const accAbefore = before.root.querySelector('[data-field-col="1"]');
    assert.ok(accAbefore.querySelector('[data-field-col="3"]'), 'before move: group lives under accordion A');
    assert.equal(
      before.root.querySelector('[data-field-col="2"]').querySelector('[data-field-col="3"]'),
      null,
      'before move: group is not under accordion B'
    );

    // After: the whole group (carrying grpField) is re-parented to
    // accordion B. Both the moved container and its member must keep their
    // own indices, anchored exactly once, with no duplicates.
    const after = renderContainerMove(true, mode);
    const afterCounts = fieldColCounts(after.root);
    assert.deepEqual(
      [...afterCounts.keys()].sort(),
      CONTAINER_MOVE_FIELD_COLS,
      'after move: same set of fields/containers, still anchored once each'
    );
    for (const [idx, n] of afterCounts) {
      assert.equal(n, 1, `after move: column ${idx} anchored by exactly one element`);
    }

    const accB = after.root.querySelector('[data-field-col="2"]');
    assert.ok(accB, 'after move: accordion B rendered');
    const grp = accB.querySelector('.att-composite-group');
    assert.ok(grp, 'after move: group now nested inside accordion B');
    assert.equal(grp.getAttribute('data-field-col'), '3', 'after move: group keeps its own index 3');

    const member = grp.querySelector('[data-field-col="4"]');
    assert.ok(member, 'after move: group member carried along into the new parent');
    assert.equal(member.getAttribute('data-field-col'), '4', 'after move: member keeps its own index 4');

    // The group is no longer under accordion A.
    const accA = after.root.querySelector('[data-field-col="1"]');
    assert.equal(
      accA.querySelector('[data-field-col="3"]'),
      null,
      'after move: group no longer nested inside accordion A'
    );
    // Member is not mis-stamped with the group index, nor duplicated.
    assert.equal(
      grp.querySelectorAll('[data-field-col="3"]').length,
      0,
      'after move: no descendant of the group repeats the group index 3'
    );
    assert.equal(
      after.root.querySelectorAll('[data-field-col="4"]').length,
      1,
      'after move: member is not duplicated'
    );

    assert.deepEqual(
      tagsWithDuplicateMarker(after.html),
      [],
      'after move: no rendered tag carries more than one data-field-col attribute'
    );
  });
}

for (const mode of ['view', 'edit']) {
  test(`generateRowFormattedContent (${mode}): every field carries exactly one data-field-col with its own index`, () => {
    const { root } = render(mode);
    const counts = fieldColCounts(root);

    // Exactly the expected set of indices, no more, no fewer.
    assert.deepEqual(
      [...counts.keys()].sort(),
      EXPECTED_FIELD_COLS,
      'each field (top-level, container, and nested member) is anchored once'
    );

    // Each index appears on exactly one element (no duplicates).
    for (const [idx, n] of counts) {
      assert.equal(n, 1, `column ${idx} is anchored by exactly one element`);
    }
  });

  test(`generateRowFormattedContent (${mode}): a nested member is stamped with its own index, not its container's`, () => {
    const { root } = render(mode);

    // The grouped field's value 'g-val' lives inside the group container; its
    // wrapper must carry data-field-col="2" (the member), never "1" (the group).
    const nested = [
      { col: '2', containerCol: '1', containerSel: '.att-composite-group' },
      { col: '4', containerCol: '3', containerSel: '.att-tabsheet-container' },
      { col: '6', containerCol: '5', containerSel: '.att-accordion-container' },
    ];

    for (const { col, containerCol, containerSel } of nested) {
      const container = root.querySelector(containerSel);
      assert.ok(container, `${containerSel} rendered`);
      assert.equal(
        container.getAttribute('data-field-col'),
        containerCol,
        `${containerSel} keeps its own index ${containerCol}`
      );

      const member = container.querySelector(`[data-field-col="${col}"]`);
      assert.ok(member, `member ${col} is anchored inside ${containerSel}`);
      // The member must NOT also be tagged with the container's index.
      assert.equal(
        container.querySelectorAll(`[data-field-col="${containerCol}"]`).length,
        0,
        `no descendant of ${containerSel} is mis-stamped with the container index ${containerCol}`
      );
    }
  });

  test(`generateRowFormattedContent (${mode}): no element receives a duplicate data-field-col attribute`, () => {
    const { html } = render(mode);
    const offenders = tagsWithDuplicateMarker(html);
    assert.deepEqual(
      offenders,
      [],
      'no rendered tag carries more than one data-field-col attribute'
    );
  });
}
