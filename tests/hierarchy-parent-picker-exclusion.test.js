/*
 * Tests that the association/lookup parent picker hides choices that would
 * create a circular hierarchy reference.
 *
 * Two layers are covered:
 *   1. cell-renderers.getHierarchyParentExcludeIds — computes the set of ids to
 *      hide (the row itself + all of its descendants), and returns null when the
 *      target column is NOT the configured hierarchy column.
 *   2. selection-dialogs.openSelectOneDialog — actually removes those ids from
 *      the selectable list before instantiating the picker.
 *
 * The picker needs a DOM, so a jsdom window is installed as the ambient DOM and
 * `initRelationInstance` is stubbed to capture the (already-filtered) relation
 * clone handed to the picker.
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
window.t = (k) => k;
window.tf = (k) => k;

const { getAllDescendantValues } = await import('../client/src/core/hierarchy.js');
const { setCellRendererDeps, getHierarchyParentExcludeIds } =
  await import('../client/src/ui/cell-renderers.js');
const { setSelectionDeps, openSelectOneDialog } =
  await import('../client/src/ui/selection-dialogs.js');

setCellRendererDeps({ getAllDescendantValues });
// Re-assert this file's module singletons before every test so another file's
// top-level setCellRendererDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setCellRendererDeps({ getAllDescendantValues });
});

/* ------------------------------------------------------------------ *
 * A self-referential hierarchy keyed by the `parent` column.
 *
 *   ID  name         parent
 *   1   Root         (root)
 *   2   Child        1
 *   3   Grandchild   2
 *   4   Other        (root, unrelated branch)
 *   5   OtherChild   4
 *
 * Descendants of node 2 (inclusive) = {2, 3}. Picking either as 2's parent
 * would loop back, so they must be hidden. Nodes 1, 4 and 5 stay selectable.
 * ------------------------------------------------------------------ */
const ID_COL = 0;
const PARENT_COL = 2;
const NAME_COL = 1;

function makeState() {
  return {
    columnNames: ['ID', 'name', 'parent'],
    rel_options: { hierarchy_column: 'parent' },
    relation: {
      name: 'Nodes',
      columns: {
        ID: { type: 'id' },
        name: { type: 'string' },
        parent: { type: 'association' },
      },
      items: [
        ['1', 'Root', ''],
        ['2', 'Child', '1'],
        ['3', 'Grandchild', '2'],
        ['4', 'Other', ''],
        ['5', 'OtherChild', '4'],
      ],
    },
  };
}

const rowFor = (st, id) => st.relation.items.find((r) => r[ID_COL] === id);

/* Capture the relation clone the picker would render, via a stub instance. */
function openAndCaptureItems(st, excludeIds) {
  let captured = null;
  setSelectionDeps({
    initRelationInstance: (container, relCopy) => {
      captured = relCopy;
      return { uid: 'stub', relation: relCopy, columnNames: st.columnNames, columnTypes: [] };
    },
  });
  openSelectOneDialog(st, { excludeIds, onSelect: () => {} });
  const ids = captured.items.map((it) => it[ID_COL]);
  return ids;
}

test('getHierarchyParentExcludeIds: returns the row and all descendants for the hierarchy column', () => {
  const st = makeState();
  const exclude = getHierarchyParentExcludeIds(st, PARENT_COL, rowFor(st, '2'));
  assert.ok(exclude instanceof Set);
  assert.deepEqual([...exclude].sort(), ['2', '3']);
});

test('getHierarchyParentExcludeIds: returns null when target column is NOT the hierarchy column', () => {
  const st = makeState();
  assert.equal(getHierarchyParentExcludeIds(st, NAME_COL, rowFor(st, '2')), null);
  assert.equal(getHierarchyParentExcludeIds(st, ID_COL, rowFor(st, '2')), null);
});

test('getHierarchyParentExcludeIds: returns null when no hierarchy column is configured', () => {
  const st = makeState();
  st.rel_options = {};
  assert.equal(getHierarchyParentExcludeIds(st, PARENT_COL, rowFor(st, '2')), null);
});

test('picker hides the row itself and every descendant, keeping unrelated rows', () => {
  const st = makeState();
  const exclude = getHierarchyParentExcludeIds(st, PARENT_COL, rowFor(st, '2'));
  const ids = openAndCaptureItems(st, exclude);

  // self (2) and descendant (3) removed
  assert.ok(!ids.includes('2'), 'the row itself must not be selectable');
  assert.ok(!ids.includes('3'), 'descendants must not be selectable');
  // unrelated rows preserved
  assert.deepEqual(ids.sort(), ['1', '4', '5']);
});

test('picker keeps every row when the target column is not the hierarchy column', () => {
  const st = makeState();
  // For a non-hierarchy column the exclude set is null, so nothing is filtered.
  const exclude = getHierarchyParentExcludeIds(st, NAME_COL, rowFor(st, '2'));
  const ids = openAndCaptureItems(st, exclude || undefined);
  assert.deepEqual(ids.sort(), ['1', '2', '3', '4', '5']);
});
