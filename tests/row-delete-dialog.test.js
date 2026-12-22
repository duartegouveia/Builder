/**
 * Node harness for the UI wiring of the delete-with-parent-cleanup flow in
 * client/src/ui/row-operations.js.
 *
 * The data layer (cascadeDelete / countLinkedAncestorRows in core/inheritance.js)
 * is covered by inheritance-cascade-delete.test.js. This harness covers the part
 * that file cannot: the dialog wiring. It proves that
 *   - showRowDeleteDialog actually OFFERS the three-way choice when the row is
 *     linked to ancestor rows (and falls back to the plain confirm otherwise),
 *   - each button ("delete only", "delete parents too", "keep parents/unlink",
 *     "cancel") invokes cascadeDelete with the RIGHT mode (or not at all), and
 *   - after the click the deleted row + the linked ancestor rows end up in the
 *     expected state.
 * It also exercises the multi-row "delete-selected" path in handleRowOperation.
 *
 * Strategy: import the REAL cascadeDelete / countLinkedAncestorRows from
 * inheritance.js (so the end-state assertions are meaningful), but inject them
 * into row-operations via a thin recording wrapper so we can also assert which
 * mode each button triggered. The DOM is a small el()-backed document stub.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { installElDocument, fireClick } from './helpers/fake-dom.js';
import {
  setRowOpsDeps,
  showRowDeleteDialog,
  handleRowOperation,
} from '../client/src/ui/row-operations.js';
import {
  setInheritanceDeps,
  countLinkedAncestorRows,
  cascadeDelete,
  cascadeRestore,
} from '../client/src/core/inheritance.js';
import { setRowSelectionDeps, removeSelectedRows } from '../client/src/views/row-selection.js';
import { getSelectedRows } from '../client/src/core/state.js';

/* ----------------------------- world building ---------------------------- */

/** Builds an entity entry of the `{ relation: {...} }` shape the engine expects. */
function entity(name, columns, items, relOptions = {}) {
  return { relation: { name, columns, items, rel_options: relOptions } };
}
function col(extra = {}) { return { attribute_kind: ['string'], ...extra }; }

/**
 * Student is_a Person is_a Agent. The "Alice" record is mirrored into Person and
 * Agent (all sharing instance id `iid-1`); Person/Agent also carry standalone
 * rows that must survive any cleanup. Returns the `entities` map.
 */
function makeWorld() {
  const entities = {
    Agent: entity('Agent',
      { id: col(), name: col(), _instance_id: col() },
      [[-10, 'Alice', 'iid-1'], [-11, 'Standalone', null]],
      {}),
    Person: entity('Person',
      { id: col(), name: col(), is_a: col({ default_value: 'Agent' }), _instance_id: col() },
      [[-20, 'Alice', 'Agent', 'iid-1'], [-21, 'BasePerson', 'Agent', null]],
      { show_is_a: true, is_a_column: 'is_a' }),
    Student: entity('Student',
      { id: col(), name: col(), is_a: col({ default_value: 'Person' }), _instance_id: col() },
      [[-30, 'Alice', 'Person', 'iid-1']],
      { show_is_a: true, is_a_column: 'is_a' }),
  };
  setInheritanceDeps({ all_entities: entities });
  return entities;
}

/** Wraps the Student entity in the `st` shape row-operations expects. */
function makeStudentState(entities) {
  const st = entities.Student.relation_state || (entities.Student.relation_state = {
    relation: entities.Student.relation,
    rel_options: entities.Student.relation.rel_options,
    columnNames: ['id', 'name', 'is_a', '_instance_id'],
    columnTypes: ['id', 'string', 'string', 'string'],
  });
  // Fresh selection/index state each run.
  st.rel_options.uiState = undefined;
  return st;
}

/**
 * Installs a recording set of row-operation deps. `cascadeDelete` is the REAL
 * implementation wrapped so we can read back the mode it was called with.
 */
function installDeps() {
  const calls = { cascade: [], toasts: [], confirm: [], renders: 0, menusClosed: 0 };
  setRowOpsDeps({
    closeAllMenus() { calls.menusClosed++; },
    renderTable() { calls.renders++; },
    outputRelationState() {},
    showToast(msg, type, duration, options) { calls.toasts.push({ msg, type, duration, options }); },
    showConfirmDialog(message, onConfirm) { calls.confirm.push({ message, onConfirm }); },
    countLinkedAncestorRows,
    cascadeDelete(st, iid, name, mode) {
      calls.cascade.push({ iid, name, mode });
      return cascadeDelete(st, iid, name, mode);
    },
    cascadeRestore,
  });
  return calls;
}

/* ---- shared assertions about the ancestor world -------------------------- */

function ancestorInstanceIds(entities) {
  return {
    person: entities.Person.relation.items.map(r => r[3]),
    agent: entities.Agent.relation.items.map(r => r[2]),
  };
}

/* =============================== the dialog ============================== */

test('showRowDeleteDialog: offers the three-way choice when the row is linked to ancestors', () => {
  const dom = installElDocument();
  try {
    const entities = makeWorld();
    installDeps();
    const st = makeStudentState(entities);

    showRowDeleteDialog(st, 0);

    // The choice dialog (not the plain confirm) is what appeared.
    assert.ok(dom.query('[data-testid="button-isa-delete-only"]'), 'delete-only button present');
    assert.ok(dom.query('[data-testid="button-isa-delete-cascade"]'), 'cascade button present');
    assert.ok(dom.query('[data-testid="button-isa-delete-detach"]'), 'detach button present');
    assert.ok(dom.query('[data-testid="button-isa-delete-cancel"]'), 'cancel button present');
  } finally {
    dom.restore();
  }
});

test('delete-only button: removes just the record, leaves ancestor rows linked', () => {
  const dom = installElDocument();
  try {
    const entities = makeWorld();
    const calls = installDeps();
    const st = makeStudentState(entities);

    showRowDeleteDialog(st, 0);
    fireClick(dom.query('[data-testid="button-isa-delete-only"]'));

    // cascadeDelete was NOT invoked.
    assert.equal(calls.cascade.length, 0);
    // Student row is gone.
    assert.equal(entities.Student.relation.items.length, 0);
    // Ancestor rows untouched — still linked by iid-1.
    const ids = ancestorInstanceIds(entities);
    assert.ok(ids.person.includes('iid-1'), 'Person still linked');
    assert.ok(ids.agent.includes('iid-1'), 'Agent still linked');
    assert.equal(countLinkedAncestorRows('iid-1', 'Student').total, 2);
    // The dialog closed (overlay removed from body).
    assert.equal(dom.query('[data-testid="button-isa-delete-only"]'), null);
  } finally {
    dom.restore();
  }
});

test('delete-parents button: calls cascadeDelete in "delete" mode and removes ancestor rows', () => {
  const dom = installElDocument();
  try {
    const entities = makeWorld();
    const calls = installDeps();
    const st = makeStudentState(entities);

    showRowDeleteDialog(st, 0);
    fireClick(dom.query('[data-testid="button-isa-delete-cascade"]'));

    assert.equal(calls.cascade.length, 1);
    assert.equal(calls.cascade[0].mode, 'delete');
    assert.equal(calls.cascade[0].iid, 'iid-1');
    // Student row removed AND linked ancestor rows removed; standalones survive.
    assert.equal(entities.Student.relation.items.length, 0);
    assert.equal(entities.Person.relation.items.length, 1);
    assert.equal(entities.Agent.relation.items.length, 1);
    assert.equal(countLinkedAncestorRows('iid-1', 'Student').total, 0);
  } finally {
    dom.restore();
  }
});

test('keep-parents (detach) button: calls cascadeDelete in "detach" mode and unlinks ancestor rows', () => {
  const dom = installElDocument();
  try {
    const entities = makeWorld();
    const calls = installDeps();
    const st = makeStudentState(entities);

    showRowDeleteDialog(st, 0);
    fireClick(dom.query('[data-testid="button-isa-delete-detach"]'));

    assert.equal(calls.cascade.length, 1);
    assert.equal(calls.cascade[0].mode, 'detach');
    // Student row removed, but ancestor rows kept (just unlinked).
    assert.equal(entities.Student.relation.items.length, 0);
    assert.equal(entities.Person.relation.items.length, 2);
    assert.equal(entities.Agent.relation.items.length, 2);
    assert.equal(countLinkedAncestorRows('iid-1', 'Student').total, 0);
  } finally {
    dom.restore();
  }
});

test('cancel button: removes the dialog without deleting anything', () => {
  const dom = installElDocument();
  try {
    const entities = makeWorld();
    const calls = installDeps();
    const st = makeStudentState(entities);

    showRowDeleteDialog(st, 0);
    fireClick(dom.query('[data-testid="button-isa-delete-cancel"]'));

    assert.equal(calls.cascade.length, 0);
    assert.equal(entities.Student.relation.items.length, 1, 'record kept');
    assert.equal(countLinkedAncestorRows('iid-1', 'Student').total, 2, 'ancestors kept');
    assert.equal(dom.query('[data-testid="button-isa-delete-cancel"]'), null, 'dialog closed');
  } finally {
    dom.restore();
  }
});

test('showRowDeleteDialog: falls back to the plain confirm when the row has no linked ancestors', () => {
  const dom = installElDocument();
  try {
    const entities = makeWorld();
    // Give the (only) Student row a blank instance id → no ancestor link.
    entities.Student.relation.items[0][3] = '';
    const calls = installDeps();
    const st = makeStudentState(entities);

    showRowDeleteDialog(st, 0);

    // No IS-A choice dialog; the plain showConfirmDialog path was taken instead.
    assert.equal(dom.query('[data-testid="button-isa-delete-cascade"]'), null);
    assert.equal(calls.confirm.length, 1);
    // Confirming actually deletes the row.
    calls.confirm[0].onConfirm();
    assert.equal(entities.Student.relation.items.length, 0);
    assert.equal(calls.cascade.length, 0);
  } finally {
    dom.restore();
  }
});

/* ===================== multi-row "delete-selected" ====================== */

test('delete-selected: cascades each selected record\'s ancestor rows in "delete" mode', () => {
  const dom = installElDocument();
  const prevConfirm = globalThis.confirm;
  globalThis.confirm = () => true;
  try {
    const entities = makeWorld();
    const calls = installDeps();
    const st = makeStudentState(entities);
    // Select the single Student row (getSelectedRows lazily builds uiState).
    getSelectedRows(st).add(0);

    handleRowOperation(st, 0, 'delete-selected');

    // Selected record spliced, ancestor cleanup ran in delete mode.
    assert.equal(entities.Student.relation.items.length, 0);
    assert.equal(calls.cascade.length, 1);
    assert.equal(calls.cascade[0].mode, 'delete');
    assert.equal(countLinkedAncestorRows('iid-1', 'Student').total, 0);
    assert.equal(entities.Person.relation.items.length, 1);
    assert.equal(entities.Agent.relation.items.length, 1);

    // Undo restores the primary row AND the cascaded ancestor rows.
    const undoToast = calls.toasts.find((item) => typeof item.options?.onAction === 'function');
    assert.ok(undoToast, 'undo toast emitted for delete-selected');
    undoToast.options.onAction();
    assert.equal(entities.Student.relation.items.length, 1);
    assert.equal(entities.Person.relation.items.length, 2);
    assert.equal(entities.Agent.relation.items.length, 2);
    assert.equal(countLinkedAncestorRows('iid-1', 'Student').total, 2);
  } finally {
    globalThis.confirm = prevConfirm;
    dom.restore();
  }
});

test('removeSelectedRows (collective menu): cascades IS-A ancestor delete and restores on undo', () => {
  const dom = installElDocument();
  const prevConfirm = globalThis.confirm;
  globalThis.confirm = () => true;
  try {
    const entities = makeWorld();
    const toasts = [];
    const cascadeCalls = [];
    setRowSelectionDeps({
      renderTable() {},
      outputRelationState() {},
      showToast(msg, type, duration, options) { toasts.push({ msg, type, duration, options }); },
      cascadeDelete(st, iid, name, mode) {
        cascadeCalls.push({ iid, name, mode });
        return cascadeDelete(st, iid, name, mode);
      },
      cascadeRestore,
    });
    const st = makeStudentState(entities);
    getSelectedRows(st).add(0);

    removeSelectedRows(st);

    assert.equal(entities.Student.relation.items.length, 0);
    assert.equal(cascadeCalls.length, 1);
    assert.equal(cascadeCalls[0].mode, 'delete');
    assert.equal(entities.Person.relation.items.length, 1);
    assert.equal(entities.Agent.relation.items.length, 1);

    const undoToast = toasts.find((item) => typeof item.options?.onAction === 'function');
    assert.ok(undoToast, 'undo toast emitted for removeSelectedRows');
    undoToast.options.onAction();
    assert.equal(entities.Student.relation.items.length, 1);
    assert.equal(entities.Person.relation.items.length, 2);
    assert.equal(entities.Agent.relation.items.length, 2);
    assert.equal(countLinkedAncestorRows('iid-1', 'Student').total, 2);
  } finally {
    globalThis.confirm = prevConfirm;
    dom.restore();
  }
});
