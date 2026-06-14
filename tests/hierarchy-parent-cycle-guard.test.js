/*
 * Tests the second line of defense against cyclic hierarchy parents:
 * cell-renderers.guardAssocHierarchyCycle. The parent picker already hides
 * invalid choices (covered elsewhere), but when a parent selection is
 * confirmed the guard re-checks whether the choice would create a circular
 * reference and rejects it with an error toast.
 *
 * The guard delegates the actual cycle math to the injected
 * `wouldCreateHierarchyCycle` (the real hierarchy.js implementation) and shows
 * a toast via the injected `showToast`, which we stub to capture calls.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

registerGlobalsTeardown();
globalThis.window = { t: (k) => k, tf: (k) => k };

const { wouldCreateHierarchyCycle } = await import('../client/src/core/hierarchy.js');
const { setCellRendererDeps, guardAssocHierarchyCycle } =
  await import('../client/src/ui/cell-renderers.js');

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
 * would loop back, so the guard must reject them. Nodes 1, 4 and 5 are safe.
 * ------------------------------------------------------------------ */
const ID_COL = 0;
const NAME_COL = 1;
const PARENT_COL = 2;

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

/* Install the real cycle helper plus a toast stub that records each call. */
function installDeps() {
  const toasts = [];
  setCellRendererDeps({
    wouldCreateHierarchyCycle,
    showToast: (msg, type) => toasts.push({ msg, type }),
  });
  return toasts;
}

test('guardAssocHierarchyCycle: rejects choosing the row itself as its own parent', () => {
  const st = makeState();
  const toasts = installDeps();
  const allowed = guardAssocHierarchyCycle(st, PARENT_COL, rowFor(st, '2'), '2');
  assert.equal(allowed, false);
  assert.equal(toasts.length, 1);
  assert.equal(toasts[0].msg, 'relation.hierarchy.cycle_error');
  assert.equal(toasts[0].type, 'error');
});

test('guardAssocHierarchyCycle: rejects choosing a descendant as the parent', () => {
  const st = makeState();
  const toasts = installDeps();
  // 3 (Grandchild) is a descendant of 2 (Child) → picking it loops back.
  const allowed = guardAssocHierarchyCycle(st, PARENT_COL, rowFor(st, '2'), '3');
  assert.equal(allowed, false);
  assert.equal(toasts.length, 1);
  assert.equal(toasts[0].msg, 'relation.hierarchy.cycle_error');
  assert.equal(toasts[0].type, 'error');
});

test('guardAssocHierarchyCycle: allows an unrelated row as the parent', () => {
  const st = makeState();
  const toasts = installDeps();
  // 4 (Other) is on a separate branch → no cycle.
  const allowed = guardAssocHierarchyCycle(st, PARENT_COL, rowFor(st, '2'), '4');
  assert.equal(allowed, true);
  assert.equal(toasts.length, 0);
});

test('guardAssocHierarchyCycle: allows the root/empty value', () => {
  const st = makeState();
  const toasts = installDeps();
  const allowed = guardAssocHierarchyCycle(st, PARENT_COL, rowFor(st, '2'), '');
  assert.equal(allowed, true);
  assert.equal(toasts.length, 0);
});

test('guardAssocHierarchyCycle: allows the configured root value', () => {
  const st = makeState();
  st.rel_options.hierarchy_root_value = '0';
  const toasts = installDeps();
  const allowed = guardAssocHierarchyCycle(st, PARENT_COL, rowFor(st, '2'), '0');
  assert.equal(allowed, true);
  assert.equal(toasts.length, 0);
});

test('guardAssocHierarchyCycle: allows any value when the target column is NOT the hierarchy column', () => {
  const st = makeState();
  const toasts = installDeps();
  // Even though 3 is a descendant of 2, the NAME column is not the hierarchy
  // column, so the guard must not interfere.
  const allowed = guardAssocHierarchyCycle(st, NAME_COL, rowFor(st, '2'), '3');
  assert.equal(allowed, true);
  assert.equal(toasts.length, 0);
});

test('guardAssocHierarchyCycle: allows any value when no hierarchy column is configured', () => {
  const st = makeState();
  st.rel_options = {};
  const toasts = installDeps();
  const allowed = guardAssocHierarchyCycle(st, PARENT_COL, rowFor(st, '2'), '3');
  assert.equal(allowed, true);
  assert.equal(toasts.length, 0);
});
