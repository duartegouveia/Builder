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

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import {
  setRowOpsDeps,
  generateRowFormattedContent,
} from '../client/src/ui/row-operations.js';

/* ------------------------------------------------------------------ *
 * jsdom bootstrap + the globals/deps row-operations needs.
 * ------------------------------------------------------------------ */
const dom = new JSDOM('<!DOCTYPE html><body></body>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
window.t = (k) => k;
window.tf = (k) => k;

setRowOpsDeps({
  getAtt: (st, i) => st.columnAtts[i] || null,
  getAttFullName: (st, i) => (st.columnAtts[i] && st.columnAtts[i].label) || st.columnNames[i],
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
