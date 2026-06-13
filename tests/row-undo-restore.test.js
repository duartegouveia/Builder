/**
 * Node harness proving the "Undo" toast actually re-inserts deleted rows at
 * their original positions, for all three delete flows that Task #357 wired an
 * undo action into:
 *   1. the single-row delete dialog (showRowDeleteDialog, plain-confirm path),
 *   2. the row-menu bulk "delete-selected" path (handleRowOperation), and
 *   3. the multi-operations panel "delete all" (showMultiDeleteDialog), which
 *      delegates to removeSelectedRows' own undo and must NOT emit a second
 *      (duplicate) toast.
 *
 * Strategy: import the REAL showRowDeleteDialog / handleRowOperation from
 * row-operations.js and drive them through a small el()-backed document. The
 * "Undo" affordance is captured from the success toast's options and invoked
 * directly, then we assert the items array is byte-for-byte (by reference) back
 * to its pre-delete state and order. The non-public restoreDeletedRows is
 * exercised through that captured onAction callback, exactly as the UI does.
 *
 * For the multi-operations panel we inject a recording removeSelectedRows and a
 * stub showContentBasedOnMode so we can fire the "delete all" button and prove
 * the dialog forwards to removeSelectedRows(st, true) (skipConfirm) and shows no
 * toast of its own.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { installElDocument, el, fireClick } from './helpers/fake-dom.js';
import {
  setRowOpsDeps,
  showRowDeleteDialog,
  handleRowOperation,
} from '../client/src/ui/row-operations.js';
import { setMultiOpsDeps, showMultiDeleteDialog } from '../client/src/ui/multi-operations.js';
import { getSelectedRows } from '../client/src/core/state.js';

/* ----------------------------- world building ---------------------------- */

/** Builds a plain (no IS-A) relation `st` with the given rows. */
function makeState(rows) {
  return {
    uid: 'People',
    relation: {
      name: 'People',
      columns: { id: { attribute_kind: ['id'] }, name: { attribute_kind: ['string'] } },
      items: rows,
      rel_options: {},
    },
    rel_options: {},
    columnNames: ['id', 'name'],
    columnTypes: ['id', 'string'],
  };
}

/**
 * Installs recording row-operation deps. `showToast` captures the full
 * (msg, type, duration, options) signature so the test can read back the
 * "Undo" action wired onto each deletion toast.
 */
function installRowDeps() {
  const calls = { toasts: [], confirm: [], renders: 0 };
  setRowOpsDeps({
    closeAllMenus() {},
    renderTable() { calls.renders++; },
    outputRelationState() {},
    showToast(msg, type, duration, options) {
      calls.toasts.push({ msg, type, duration, options });
    },
    showConfirmDialog(message, onConfirm) { calls.confirm.push({ message, onConfirm }); },
  });
  return calls;
}

/* ===================== 1. single-row delete + undo ====================== */

test('single-row delete: undo re-inserts the row at its original index', () => {
  const dom = installElDocument();
  try {
    const rowA = [-1, 'Ann'];
    const rowB = [-2, 'Bob'];
    const rowC = [-3, 'Cara'];
    const st = makeState([rowA, rowB, rowC]);
    const calls = installRowDeps();

    showRowDeleteDialog(st, 1); // delete the middle row (Bob)

    // No IS-A linkage → the plain confirm path was taken.
    assert.equal(calls.confirm.length, 1, 'plain confirm dialog used');
    calls.confirm[0].onConfirm(); // user confirms the delete

    // Bob is gone, order otherwise preserved.
    assert.deepEqual(st.relation.items, [rowA, rowC]);

    // The success toast carried an "Undo" action.
    const toast = calls.toasts[calls.toasts.length - 1];
    assert.equal(toast.type, 'success');
    assert.ok(toast.options && typeof toast.options.onAction === 'function', 'undo action present');

    toast.options.onAction(); // press Undo

    // Bob is back at index 1, and it is the SAME row object, in original order.
    assert.equal(st.relation.items.length, 3);
    assert.strictEqual(st.relation.items[0], rowA);
    assert.strictEqual(st.relation.items[1], rowB);
    assert.strictEqual(st.relation.items[2], rowC);
  } finally {
    dom.restore();
  }
});

/* ===================== 2. delete-selected + undo ======================= */

test('delete-selected: undo restores all removed rows in original order', () => {
  const dom = installElDocument();
  const prevConfirm = globalThis.confirm;
  globalThis.confirm = () => true;
  try {
    const rowA = [-1, 'Ann'];
    const rowB = [-2, 'Bob'];
    const rowC = [-3, 'Cara'];
    const rowD = [-4, 'Dan'];
    const st = makeState([rowA, rowB, rowC, rowD]);
    const calls = installRowDeps();

    // Select two non-adjacent rows (Bob and Dan).
    getSelectedRows(st).add(1);
    getSelectedRows(st).add(3);

    handleRowOperation(st, 0, 'delete-selected');

    // Both selected rows removed; the unselected ones keep their order.
    assert.deepEqual(st.relation.items, [rowA, rowC]);
    assert.equal(getSelectedRows(st).size, 0, 'selection cleared');

    // The bulk-delete success toast carried a single "Undo" action.
    const toast = calls.toasts[calls.toasts.length - 1];
    assert.equal(toast.type, 'success');
    assert.ok(toast.options && typeof toast.options.onAction === 'function', 'undo action present');

    toast.options.onAction(); // press Undo

    // All four rows are back, each at its original index, by reference.
    assert.equal(st.relation.items.length, 4);
    assert.strictEqual(st.relation.items[0], rowA);
    assert.strictEqual(st.relation.items[1], rowB);
    assert.strictEqual(st.relation.items[2], rowC);
    assert.strictEqual(st.relation.items[3], rowD);
  } finally {
    globalThis.confirm = prevConfirm;
    dom.restore();
  }
});

/* ============== 3. multi-operations panel delegates to undo ============= */

test('multi-operations delete-all: forwards to removeSelectedRows undo (no duplicate toast)', async () => {
  const dom = installElDocument();
  const prevRaf = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => {};
  try {
    const st = makeState([[-1, 'Ann'], [-2, 'Bob'], [-3, 'Cara']]);
    const calls = { removeSelected: [], toasts: [], confirm: [], closed: 0 };

    // The footer button (mp-delete-all) is hung off the dialog wrapper, the way
    // showContentBasedOnMode injects footerHtml; our stub builds that structure.
    const deleteAllBtn = el('button', { class: 'mp-delete-all' });
    const panelCount = el('select', { class: 'mp-panel-count' });

    setMultiOpsDeps({
      t: (k) => k,
      tf: (k) => k,
      getSelectedRows: () => new Set([0, 1]),
      showToast(msg, type) { calls.toasts.push({ msg, type }); },
      showConfirmDialog(message, onConfirm) {
        calls.confirm.push(message);
        onConfirm(); // user confirms "delete all"
      },
      showContentBasedOnMode(state, renderCb) {
        const container = el('div');
        const wrapper = el('div', { class: 'detail-panel-content' }, [container, panelCount, deleteAllBtn]);
        renderCb(container); // sets bodyRef; renderMultiPanelContent no-ops (no grid node)
        return () => { calls.closed++; };
      },
      removeSelectedRows(state, skipConfirm) { calls.removeSelected.push({ state, skipConfirm }); },
      renderTable() {},
      // renderMultiPanelContent deps (unused: it bails out with no grid node).
      generateRowFormattedContent: () => '',
      initRelationFieldsInContainer() {},
      initFileFieldsInContainer() {},
      injectDatapotViewUi() {},
    });

    showMultiDeleteDialog(st);

    // The delete-button wiring runs inside a setTimeout(0); let it flush.
    await new Promise((r) => setTimeout(r, 0));

    fireClick(deleteAllBtn);

    // It confirmed once, then delegated to removeSelectedRows with skipConfirm.
    assert.equal(calls.confirm.length, 1);
    assert.equal(calls.removeSelected.length, 1, 'removeSelectedRows called once');
    assert.strictEqual(calls.removeSelected[0].state, st);
    assert.equal(calls.removeSelected[0].skipConfirm, true, 'skipConfirm passed so undo toast comes from removeSelectedRows');
    // The dialog closed and emitted NO toast of its own (no duplicate of the
    // undo toast that removeSelectedRows already shows).
    assert.equal(calls.closed, 1, 'dialog closed');
    assert.equal(calls.toasts.length, 0, 'no duplicate toast from the panel');
  } finally {
    globalThis.requestAnimationFrame = prevRaf;
    dom.restore();
  }
});
