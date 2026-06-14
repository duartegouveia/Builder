/**
 * DOM-level regression test for the "imported link shows its friendly name"
 * behavior. Task #494 proved an imported association id becomes a proper
 * association object (see import-association-resolution.test.js), but only at the
 * data level. This file closes the loop: it imports a row through the real import
 * path, then renders the resulting cell with buildAssociationCell and asserts the
 * VISIBLE text is the counterpart's friendly display label (resolved via
 * counterpart_display_atts), never the raw foreign-key id.
 *
 * Both the import helper (core/associations.js) and the renderer
 * (ui/cell-renderers.js) resolve counterparts out of the same injected
 * all_entities registry, so a single registry is wired into both via
 * setAssociationDeps + setCellRendererDeps. A jsdom window is installed because
 * buildAssociationCell builds real DOM nodes.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><body></body>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
globalThis.CustomEvent = dom.window.CustomEvent;
window.t = (k) => k;
window.tf = (k) => k;

const { importRowsIntoRelation } = await import('../client/src/data/import.js');
const { setAssociationDeps } = await import('../client/src/core/associations.js');
const { setCellRendererDeps, buildAssociationCell } = await import(
  '../client/src/ui/cell-renderers.js'
);

/** Counterpart entity whose row id "42" carries the friendly name "Acme Corp". */
const registry = {
  Customer: {
    columns: { id: 'id', name: 'string' },
    items: [
      ['42', 'Acme Corp'],
      ['43', 'Globex'],
    ],
  },
};

// The import helper and the renderer both read counterparts from all_entities.
setAssociationDeps({ all_entities: registry });
setCellRendererDeps({
  all_entities: registry,
  getAtt: (st, colIdx) => st.columnAtts[colIdx],
  renderTable: () => {},
  updateJsonOutput: () => {},
  showToast: () => {},
  logOperation: () => {},
});

// Re-assert this file's module singletons before every test so another file's
// top-level setXxxDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setAssociationDeps({ all_entities: registry });
  setCellRendererDeps({
    all_entities: registry,
    getAtt: (st, colIdx) => st.columnAtts[colIdx],
    renderTable: () => {},
    updateJsonOutput: () => {},
    showToast: () => {},
    logOperation: () => {},
  });
});

/** A single-counterpart, single-cardinality association attribute that displays
 *  the counterpart's `name` column as the friendly label. */
function customerAtt() {
  return {
    attribute_kind: ['association'],
    association: {
      cardinality_min: 0,
      cardinality_max: 1,
      counterparts: [
        {
          counterpart_entity: 'Customer',
          counterpart_association_att: null,
          counterpart_display_atts: ['name'],
        },
      ],
    },
  };
}

/** Builds a relation state mirroring what the Relation Builder hands to the
 *  import + render paths (column names/types/atts kept in lockstep). */
function makeState(items = []) {
  const att = customerAtt();
  return {
    relation: { name: 'Order', columns: { id: 'id', name: 'string', customer: att }, items },
    columnNames: ['id', 'name', 'customer'],
    columnTypes: ['id', 'string', 'relation'],
    columnAtts: [null, null, att],
  };
}

const identity = (v) => v;
const mapping = (names) => names.map((name, srcIdx) => ({ srcIdx, destSelect: { value: name } }));

test('an imported association id renders its counterpart friendly label, not the raw id', () => {
  const st = makeState();
  const table = { rows: [['Widget', '42']] };

  // Import drives the same conversion the Relation Builder uses: the raw id "42"
  // becomes a first-class association object in the cell.
  const summary = importRowsIntoRelation(st, table, mapping(['name', 'customer']), { convertValue: identity });
  assert.equal(summary.imported, 1);

  const row = st.relation.items[0];
  const cellValue = row[2];
  assert.equal(typeof cellValue, 'object', 'the imported cell is an association object, not a raw string');

  // Render the cell exactly as the table view does.
  const cell = buildAssociationCell(cellValue, 0, 2, false, st, row);
  const label = cell.querySelector('.assoc-link-label');

  assert.ok(label, 'a single-cardinality association renders an inline link label');
  assert.equal(label.textContent, 'Acme Corp', 'shows the counterpart friendly name');
  assert.ok(!cell.textContent.includes('42'), 'the raw foreign-key id is never shown as the label');
});

test('a different imported id resolves to its own counterpart name', () => {
  const st = makeState();
  const table = { rows: [['Gadget', '43']] };

  importRowsIntoRelation(st, table, mapping(['name', 'customer']), { convertValue: identity });

  const row = st.relation.items[0];
  const cell = buildAssociationCell(row[2], 0, 2, false, st, row);
  const label = cell.querySelector('.assoc-link-label');

  assert.equal(label.textContent, 'Globex', 'resolves the friendly name for the imported id');
  assert.ok(!cell.textContent.includes('43'), 'the raw id is not displayed');
});

test('an imported id with no matching counterpart row falls back to the #id form (no crash)', () => {
  const st = makeState();
  const table = { rows: [['Gizmo', '999']] };

  importRowsIntoRelation(st, table, mapping(['name', 'customer']), { convertValue: identity });

  const row = st.relation.items[0];
  const cell = buildAssociationCell(row[2], 0, 2, false, st, row);
  const label = cell.querySelector('.assoc-link-label');

  // No row 999 exists in Customer, so the renderer degrades to the "#id" form
  // rather than throwing or rendering a blank cell.
  assert.equal(label.textContent, '#999', 'unresolved id degrades to the #id fallback label');
});
