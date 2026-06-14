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

/* ====== 1b. single-row undo after later rows are REMOVED (clamp) ======== */

test('single-row delete: undo clamps to end when rows were removed before pressing Undo', () => {
  const dom = installElDocument();
  try {
    const rowA = [-1, 'Ann'];
    const rowB = [-2, 'Bob'];
    const rowC = [-3, 'Cara'];
    const rowD = [-4, 'Dan'];
    const st = makeState([rowA, rowB, rowC, rowD]);
    const calls = installRowDeps();

    showRowDeleteDialog(st, 3); // delete the LAST row (Dan), original idx 3
    assert.equal(calls.confirm.length, 1, 'plain confirm dialog used');
    calls.confirm[0].onConfirm();

    assert.deepEqual(st.relation.items, [rowA, rowB, rowC]);

    // The user then removes two more rows, so items.length (1) is now well
    // below Dan's captured index (3) — the re-insert position must clamp.
    st.relation.items.splice(2, 1); // drop Cara → [A, B]
    st.relation.items.splice(1, 1); // drop Bob  → [A]
    assert.deepEqual(st.relation.items, [rowA]);

    const toast = calls.toasts[calls.toasts.length - 1];
    assert.ok(toast.options && typeof toast.options.onAction === 'function', 'undo action present');

    toast.options.onAction(); // press Undo

    // Dan comes back, clamped to the current end; no throw, exactly one copy.
    assert.equal(st.relation.items.length, 2);
    assert.strictEqual(st.relation.items[0], rowA);
    assert.strictEqual(st.relation.items[1], rowD);
    assert.equal(st.relation.items.filter((r) => r === rowD).length, 1, 'Dan not duplicated');
  } finally {
    dom.restore();
  }
});

/* ====== 1c. single-row undo after a row is ADDED (shifts position) ====== */

test('single-row delete: undo still lands at the captured index when a row was added', () => {
  const dom = installElDocument();
  try {
    const rowA = [-1, 'Ann'];
    const rowB = [-2, 'Bob'];
    const rowC = [-3, 'Cara'];
    const st = makeState([rowA, rowB, rowC]);
    const calls = installRowDeps();

    showRowDeleteDialog(st, 1); // delete the middle row (Bob), original idx 1
    calls.confirm[0].onConfirm();
    assert.deepEqual(st.relation.items, [rowA, rowC]);

    // The user appends a new row before pressing Undo; items grows past idx.
    const rowE = [-5, 'Eve'];
    st.relation.items.push(rowE); // [A, C, E]

    const toast = calls.toasts[calls.toasts.length - 1];
    toast.options.onAction(); // press Undo

    // Math.min(1, 3) === 1 → Bob re-inserts at its captured index, others shift.
    assert.equal(st.relation.items.length, 4);
    assert.strictEqual(st.relation.items[0], rowA);
    assert.strictEqual(st.relation.items[1], rowB);
    assert.strictEqual(st.relation.items[2], rowC);
    assert.strictEqual(st.relation.items[3], rowE);
    assert.equal(st.relation.items.filter((r) => r === rowB).length, 1, 'Bob not duplicated');
  } finally {
    dom.restore();
  }
});

/* ==== 2b. bulk undo after the items array shifts (clamp, no duplicate) === */

test('delete-selected: undo clamps each row when the array shrank before Undo', () => {
  const dom = installElDocument();
  const prevConfirm = globalThis.confirm;
  globalThis.confirm = () => true;
  try {
    const rowA = [-1, 'Ann'];
    const rowB = [-2, 'Bob'];
    const rowC = [-3, 'Cara'];
    const rowD = [-4, 'Dan'];
    const rowE = [-5, 'Eve'];
    const st = makeState([rowA, rowB, rowC, rowD, rowE]);
    const calls = installRowDeps();

    // Select two non-adjacent rows (Cara @2 and Eve @4).
    getSelectedRows(st).add(2);
    getSelectedRows(st).add(4);

    handleRowOperation(st, 0, 'delete-selected');
    assert.deepEqual(st.relation.items, [rowA, rowB, rowD]);

    // The user removes another row, dropping length below the captured indices.
    st.relation.items.splice(0, 1); // drop Ann → [B, D], length 2
    assert.deepEqual(st.relation.items, [rowB, rowD]);

    const toast = calls.toasts[calls.toasts.length - 1];
    assert.ok(toast.options && typeof toast.options.onAction === 'function', 'undo action present');

    toast.options.onAction(); // press Undo

    // Restore is ascending: Cara(idx2)→Math.min(2,2)=2, then Eve(idx4)→Math.min(4,3)=3.
    assert.equal(st.relation.items.length, 4);
    assert.strictEqual(st.relation.items[0], rowB);
    assert.strictEqual(st.relation.items[1], rowD);
    assert.strictEqual(st.relation.items[2], rowC);
    assert.strictEqual(st.relation.items[3], rowE);
    // Neither restored row is duplicated.
    assert.equal(st.relation.items.filter((r) => r === rowC).length, 1, 'Cara not duplicated');
    assert.equal(st.relation.items.filter((r) => r === rowE).length, 1, 'Eve not duplicated');
  } finally {
    globalThis.confirm = prevConfirm;
    dom.restore();
  }
});

/* ==== 2c. bulk undo after a row is ADDED (indices still resolve) ======== */

test('delete-selected: undo re-inserts in ascending order when a row was added before Undo', () => {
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

    // Select Bob @1 and Dan @3.
    getSelectedRows(st).add(1);
    getSelectedRows(st).add(3);

    handleRowOperation(st, 0, 'delete-selected');
    assert.deepEqual(st.relation.items, [rowA, rowC]);

    // The user adds a row before pressing Undo; the array grows.
    const rowF = [-6, 'Fay'];
    st.relation.items.push(rowF); // [A, C, F]

    const toast = calls.toasts[calls.toasts.length - 1];
    toast.options.onAction(); // press Undo

    // Bob(idx1)→Math.min(1,3)=1, then Dan(idx3)→Math.min(3,4)=3.
    assert.equal(st.relation.items.length, 5);
    assert.strictEqual(st.relation.items[0], rowA);
    assert.strictEqual(st.relation.items[1], rowB);
    assert.strictEqual(st.relation.items[2], rowC);
    assert.strictEqual(st.relation.items[3], rowD);
    assert.strictEqual(st.relation.items[4], rowF);
    assert.equal(st.relation.items.filter((r) => r === rowB).length, 1, 'Bob not duplicated');
    assert.equal(st.relation.items.filter((r) => r === rowD).length, 1, 'Dan not duplicated');
  } finally {
    globalThis.confirm = prevConfirm;
    dom.restore();
  }
});

/* ===== 1d. single-row CASCADE delete + undo after the items array shifts === */

/** Builds an IS-A relation `st` whose rows carry an `_instance_id` (col 2). */
function makeIsAState(rows) {
  return {
    uid: 'Dog',
    relation: {
      name: 'Dog',
      columns: {
        id: { attribute_kind: ['id'] },
        name: { attribute_kind: ['string'] },
        _instance_id: { attribute_kind: ['string'] },
      },
      items: rows,
      rel_options: {},
    },
    rel_options: { show_is_a: true },
    columnNames: ['id', 'name', '_instance_id'],
    columnTypes: ['id', 'string', 'string'],
  };
}

test('single-row cascade delete: undo restores the primary row (clamped) AND the cascaded ancestor rows', () => {
  const dom = installElDocument();
  try {
    // Primary (child) relation rows. The middle one is IS-A linked (_instance_id "I9").
    const dogA = [-1, 'Rex', 'I1'];
    const dogB = [-2, 'Fido', 'I9'];
    const dogC = [-3, 'Spot', 'I3'];
    const st = makeIsAState([dogA, dogB, dogC]);

    // Two separate ancestor/mixin relations whose rows share instance "I9".
    const animalRow = [-10, 'AnimalFido', 'I9'];
    const animal = { name: 'Animal', items: [[-9, 'AnimalRex', 'I1'], animalRow] };
    const petRow = [-20, 'PetFido', 'I9'];
    const pet = { name: 'Pet', items: [petRow] };

    const calls = { toasts: [], cascadeDeleteArgs: [], cascadeRestoreArgs: [] };
    setRowOpsDeps({
      closeAllMenus() {},
      renderTable() {},
      outputRelationState() {},
      showToast(msg, type, duration, options) {
        calls.toasts.push({ msg, type, duration, options });
      },
      showConfirmDialog(message, onConfirm) { onConfirm(); },
      // getIsADeleteInfo needs one of these + cascadeDelete to engage the IS-A path.
      countLinkedTypeRows(instanceId, selfName) {
        const byEntity = [];
        if (instanceId === 'I9') {
          byEntity.push({ entity: 'Animal', count: 1 }, { entity: 'Pet', count: 1 });
        }
        return { total: byEntity.reduce((n, e) => n + e.count, 0), byEntity };
      },
      // The single-row cascade path calls cascadeDelete('delete') and forwards
      // its `restore` payload into performDelete → restoreDeletedRows.
      cascadeDelete(state, instanceId, selfName, mode) {
        calls.cascadeDeleteArgs.push({ instanceId, selfName, mode });
        const restore = [];
        let deleted = 0;
        [animal, pet].forEach((rel) => {
          for (let i = rel.items.length - 1; i >= 0; i--) {
            if (rel.items[i][2] === instanceId) {
              restore.push({ relation: rel, idx: i, row: rel.items[i] });
              rel.items.splice(i, 1);
              deleted++;
            }
          }
        });
        // Ascending index order is what cascadeRestore expects to re-insert with.
        restore.sort((a, b) => a.idx - b.idx);
        return { deleted, restore };
      },
      cascadeRestore(restoreData) {
        calls.cascadeRestoreArgs.push(restoreData);
        restoreData.forEach(({ relation, idx, row }) => {
          const pos = Math.min(idx, relation.items.length);
          relation.items.splice(pos, 0, row);
        });
      },
    });

    showRowDeleteDialog(st, 1); // delete the linked middle row (Fido @ idx 1)

    // The IS-A choice dialog was shown; press "delete the parents too" (cascade).
    const cascadeBtn = dom.query('[data-testid="button-isa-delete-cascade"]');
    assert.ok(cascadeBtn, 'IS-A cascade choice button rendered');
    fireClick(cascadeBtn);

    // Primary row gone; cascadeDelete removed the linked ancestor + mixin rows.
    assert.deepEqual(st.relation.items, [dogA, dogC]);
    assert.equal(calls.cascadeDeleteArgs.length, 1);
    assert.equal(calls.cascadeDeleteArgs[0].mode, 'delete');
    assert.deepEqual(animal.items, [[-9, 'AnimalRex', 'I1']]);
    assert.deepEqual(pet.items, []);

    // Now mutate the items arrays so positions SHIFT before Undo is pressed:
    //  - primary shrinks below Fido's captured index (1) → re-insert must clamp.
    //  - the ancestor relation grows, so a naive splice could land Animal wrong.
    st.relation.items.splice(0, 1); // drop Rex → [Spot], length 1
    assert.deepEqual(st.relation.items, [dogC]);
    animal.items.push([-99, 'AnimalLate', 'I7']); // → [AnimalRex, AnimalLate]

    // The cascade path also emits an info "N parents deleted" toast, so locate
    // the success toast that actually carries the Undo action.
    const toast = calls.toasts.find((tt) => tt.options && typeof tt.options.onAction === 'function');
    assert.ok(toast, 'undo action present');
    assert.equal(toast.type, 'success');

    toast.options.onAction(); // press Undo

    // Primary row comes back, clamped to the current end, exactly once.
    assert.equal(st.relation.items.length, 2);
    assert.strictEqual(st.relation.items[0], dogC);
    assert.strictEqual(st.relation.items[1], dogB);
    assert.equal(st.relation.items.filter((r) => r === dogB).length, 1, 'Fido not duplicated');

    // The cascade was reversed: ancestor + mixin rows restored, each exactly once.
    assert.equal(calls.cascadeRestoreArgs.length, 1, 'cascadeRestore invoked once');
    assert.ok(animal.items.includes(animalRow), 'ancestor Animal row restored');
    assert.equal(animal.items.filter((r) => r === animalRow).length, 1, 'Animal row not duplicated');
    assert.ok(pet.items.includes(petRow), 'mixin Pet row restored');
    assert.equal(pet.items.filter((r) => r === petRow).length, 1, 'Pet row not duplicated');
  } finally {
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
