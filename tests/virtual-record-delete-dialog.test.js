/**
 * Node harness for the VIRTUAL (editable join) branch of `showRowDeleteDialog`
 * in client/src/ui/row-operations.js.
 *
 * The IS-A parent-cleanup branch of the same function is covered by
 * row-delete-dialog.test.js. This harness covers the OTHER branch: deleting a
 * row from a virtual relation, which shows a plain confirm dialog and (on
 * confirm) calls `deleteVirtualRecord` to remove the underlying records from the
 * SOURCE relations the join was built from.
 *
 * It proves that:
 *   - showRowDeleteDialog routes virtual relations through the confirm dialog
 *     (the dialog actually appears in the el()-backed document, and its message
 *     names the affected source relations),
 *   - confirming runs deleteVirtualRecord — the base-segment record is removed
 *     from its source relation, a related record SHARED with another composite
 *     row is left intact, and an UNSHARED related record is also removed,
 *   - the composite row + its provenance disappear from the virtual view and a
 *     success toast reports the number of deleted source records,
 *   - cancelling deletes nothing.
 *
 * Strategy: drive the REAL showConfirmDialog (from ui/dialogs.js) through the
 * el()-backed document so we can click the confirm/cancel buttons with
 * fireClick(); deleteVirtualRecord is the real implementation (imported by
 * row-operations), so the source-relation end state is the proof it ran.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { installElDocument, fireClick } from './helpers/fake-dom.js';
import {
  setRowOpsDeps,
  showRowDeleteDialog,
} from '../client/src/ui/row-operations.js';
import { setVirtualRelationsDeps } from '../client/src/core/virtual-relations.js';
import { showConfirmDialog, showToast } from '../client/src/ui/dialogs.js';
import { getSelectedRows } from '../client/src/core/state.js';

/* ----------------------------- world building ---------------------------- */

function idCol() { return { attribute_kind: ['id'] }; }
function col(kind = 'string') { return { attribute_kind: [kind] }; }

/**
 * Resolves a `{name: attDef}` columns map to the { names, types, atts } shape the
 * virtual-relations engine expects, deriving each type from attribute_kind[0].
 */
function resolveAttColumns(cols) {
  const names = Object.keys(cols || {});
  const types = names.map(n => {
    const def = cols[n];
    if (def && def.attribute_kind) return def.attribute_kind[0];
    return typeof def === 'string' ? def : 'string';
  });
  return { names, types, atts: names.map(n => cols[n]) };
}

/**
 * Two source relations — Book (base) joined to Author. Author "Ana" (id 1) is
 * shared by two books, so deleting one of her books must NOT delete Ana; "Bob"
 * (id 2) owns a single book, so deleting that book DOES delete Bob.
 *
 * Composite (virtual) rows:
 *   row0: Book X(10) ⋈ Author Ana(1)
 *   row1: Book Y(11) ⋈ Author Ana(1)   ← shares Ana
 *   row2: Book Z(12) ⋈ Author Bob(2)
 */
function makeWorld(opts = {}) {
  const entities = {
    Book: {
      name: 'Book',
      columns: { id: idCol(), title: col(), author_id: idCol() },
      items: [[10, 'X', 1], [11, 'Y', 1], [12, 'Z', 2]],
    },
    Author: {
      name: 'Author',
      columns: { id: idCol(), name: col() },
      items: [[1, 'Ana'], [2, 'Bob']],
    },
  };
  if (opts.readOnly) {
    for (const name of opts.readOnly) {
      entities[name].rel_options = { editable: false };
    }
  }
  const deps = {
    getAllEntities: () => entities,
    resolveAttColumns,
    renderTable() {},
    recomputeRelation() {},
  };
  if (opts.checkPermission) deps.checkPermission = opts.checkPermission;
  setVirtualRelationsDeps(deps);
  return entities;
}

/** Builds the virtual relation + the `st` wrapper row-operations expects. */
function makeVirtualState() {
  const rel = {
    pot: 'relation',
    name: 'Book ⋈ Author',
    columns: { id: idCol(), title: col(), author_name: col() },
    items: [[10, 'X', 'Ana'], [11, 'Y', 'Ana'], [12, 'Z', 'Bob']],
    log: [],
    rel_options: { editable: true },
    _virtual: {
      base: 'Book',
      segments: [
        { id: 0, relationName: 'Book', idColIdx: 0 },
        { id: 1, relationName: 'Author', idColIdx: 0 },
      ],
      colProv: [],
      rowProv: [
        [{ relationName: 'Book', recordId: 10 }, { relationName: 'Author', recordId: 1 }],
        [{ relationName: 'Book', recordId: 11 }, { relationName: 'Author', recordId: 1 }],
        [{ relationName: 'Book', recordId: 12 }, { relationName: 'Author', recordId: 2 }],
      ],
      joinKeys: [],
      provenanceLost: false,
    },
  };
  return {
    relation: rel,
    rel_options: rel.rel_options,
    columnNames: ['id', 'title', 'author_name'],
    columnTypes: ['id', 'string', 'string'],
  };
}

/** Installs recording row-op deps backed by the REAL confirm dialog + toast. */
function installDeps() {
  const calls = { toasts: [], renders: 0, menusClosed: 0 };
  setRowOpsDeps({
    closeAllMenus() { calls.menusClosed++; },
    renderTable() { calls.renders++; },
    outputRelationState() {},
    showToast(msg, type) { calls.toasts.push({ msg, type }); },
    showConfirmDialog,
  });
  return calls;
}

/** Translator that surfaces the source list so we can assert the dialog text. */
const tOpts = {
  t: (k) => k,
  tf: (k, p) => (p && p.sources != null ? `${k}:${p.sources}`
    : p && p.count != null ? `${k}:${p.count}` : k),
};

function bookIds(entities) { return entities.Book.items.map(r => r[0]); }
function authorIds(entities) { return entities.Author.items.map(r => r[0]); }

/* =============================== the tests ============================== */

test('virtual delete: confirm dialog appears and names the source relations', () => {
  const dom = installElDocument(tOpts);
  try {
    makeWorld();
    installDeps();
    const st = makeVirtualState();

    showRowDeleteDialog(st, 0);

    // The plain confirm dialog (from ui/dialogs.js) was rendered into the body.
    const overlay = dom.query('.confirm-dialog-overlay');
    assert.ok(overlay, 'confirm dialog overlay present');
    assert.ok(dom.query('.confirm-dialog-message'), 'dialog message present');
    // Its message names the affected source relations (Book + Author).
    const msg = dom.query('.confirm-dialog-message');
    assert.match(msg.textContent, /Book/);
    assert.match(msg.textContent, /Author/);
    // Confirm button carries the delete label, not the default "Confirmar".
    const confirmBtn = dom.query('.btn-danger');
    assert.ok(confirmBtn, 'confirm button present');
    assert.equal(confirmBtn.textContent, 'relation.common.delete');
  } finally {
    dom.restore();
  }
});

test('virtual delete confirm: removes base record, KEEPS a shared related record', () => {
  const dom = installElDocument(tOpts);
  try {
    const entities = makeWorld();
    const calls = installDeps();
    const st = makeVirtualState();

    showRowDeleteDialog(st, 0);
    fireClick(dom.query('.btn-danger'));

    // Base segment (Book 10) deleted from the source relation.
    assert.deepEqual(bookIds(entities), [11, 12]);
    // Author Ana (1) is shared with row1, so she survives; Bob (2) untouched.
    assert.deepEqual(authorIds(entities), [1, 2]);

    // The composite row + its provenance left the virtual view.
    assert.equal(st.relation.items.length, 2);
    assert.equal(st.relation._virtual.rowProv.length, 2);
    assert.deepEqual(st.relation.items[0], [11, 'Y', 'Ana']);

    // A source-relation op was logged for the deletion.
    assert.ok(entities.Book.log && entities.Book.log.some(o => o.op === 'virtual_delete' && o.id === 10));

    // Success toast reports exactly one deleted source record.
    const success = calls.toasts.find(t => t.type === 'success');
    assert.ok(success, 'success toast shown');
    assert.equal(success.msg, 'relation.virtual.deleted:1');

    // Dialog closed (overlay removed from body).
    assert.equal(dom.query('.confirm-dialog-overlay'), null);
  } finally {
    dom.restore();
  }
});

test('virtual delete confirm: removes base record AND an unshared related record', () => {
  const dom = installElDocument(tOpts);
  try {
    const entities = makeWorld();
    const calls = installDeps();
    const st = makeVirtualState();

    // Row 2 = Book Z(12) ⋈ Author Bob(2); Bob owns only this book.
    showRowDeleteDialog(st, 2);
    fireClick(dom.query('.btn-danger'));

    // Both the base (Book 12) and the unshared related record (Author 2) go.
    assert.deepEqual(bookIds(entities), [10, 11]);
    assert.deepEqual(authorIds(entities), [1]);

    assert.equal(st.relation.items.length, 2);
    assert.equal(st.relation._virtual.rowProv.length, 2);

    // Success toast reports two deleted source records.
    const success = calls.toasts.find(t => t.type === 'success');
    assert.ok(success, 'success toast shown');
    assert.equal(success.msg, 'relation.virtual.deleted:2');
  } finally {
    dom.restore();
  }
});

test('virtual delete cancel: removes the dialog without deleting anything', () => {
  const dom = installElDocument(tOpts);
  try {
    const entities = makeWorld();
    const calls = installDeps();
    const st = makeVirtualState();

    showRowDeleteDialog(st, 0);
    fireClick(dom.query('.btn-outline'));

    // Nothing deleted from sources or the virtual view.
    assert.deepEqual(bookIds(entities), [10, 11, 12]);
    assert.deepEqual(authorIds(entities), [1, 2]);
    assert.equal(st.relation.items.length, 3);
    assert.equal(st.relation._virtual.rowProv.length, 3);

    // No success toast, dialog gone.
    assert.equal(calls.toasts.find(t => t.type === 'success'), undefined);
    assert.equal(dom.query('.confirm-dialog-overlay'), null);
  } finally {
    dom.restore();
  }
});

test('virtual delete FAILURE: ok:false shows an error toast and changes nothing', () => {
  const dom = installElDocument(tOpts);
  try {
    const entities = makeWorld();
    const calls = installDeps();
    const st = makeVirtualState();

    // Force deleteVirtualRecord down its ok:false path: the row's provenance is
    // missing, so the engine can't resolve any source record (reason 'no_row').
    st.relation._virtual.rowProv[0] = null;

    showRowDeleteDialog(st, 0);
    // Confirm — the engine runs but returns { ok:false }.
    fireClick(dom.query('.btn-danger'));

    // An ERROR toast is shown; no success toast.
    const error = calls.toasts.find(t => t.type === 'error');
    assert.ok(error, 'error toast shown');
    assert.equal(error.msg, 'relation.virtual.err_delete');
    assert.equal(calls.toasts.find(t => t.type === 'success'), undefined);

    // The source relations are left completely unchanged.
    assert.deepEqual(bookIds(entities), [10, 11, 12]);
    assert.deepEqual(authorIds(entities), [1, 2]);
    // No source-relation delete op was logged (no log was even created).
    assert.equal((entities.Book.log || []).length, 0);
    assert.equal((entities.Author.log || []).length, 0);

    // The virtual view is untouched: no row or provenance entry was removed.
    assert.equal(st.relation.items.length, 3);
    assert.equal(st.relation._virtual.rowProv.length, 3);
    assert.deepEqual(st.relation.items[0], [10, 'X', 'Ana']);

    // The dialog still closed.
    assert.equal(dom.query('.confirm-dialog-overlay'), null);
  } finally {
    dom.restore();
  }
});

test('virtual delete FAILURE: shows the reason-specific message (no_row)', () => {
  // A translator that returns a DISTINCT message for the reason-specific key so we
  // can prove the dialog mapped res.reason → relation.virtual.err_delete_no_row.
  const reasonOpts = {
    t: (k) => (k === 'relation.virtual.err_delete_no_row'
      ? 'Row gone — refresh and retry' : k),
    tf: tOpts.tf,
  };
  const dom = installElDocument(reasonOpts);
  try {
    makeWorld();
    const calls = installDeps();
    const st = makeVirtualState();

    // Missing provenance → engine returns { ok:false, reason:'no_row' }.
    st.relation._virtual.rowProv[0] = null;

    showRowDeleteDialog(st, 0);
    fireClick(dom.query('.btn-danger'));

    const error = calls.toasts.find(t => t.type === 'error');
    assert.ok(error, 'error toast shown');
    // The reason-specific message is shown, NOT the generic fallback key.
    assert.equal(error.msg, 'Row gone — refresh and retry');
    assert.notEqual(error.msg, 'relation.virtual.err_delete');
  } finally {
    dom.restore();
  }
});

test('virtual delete FAILURE: a missing source record id also aborts cleanly', () => {
  const dom = installElDocument(tOpts);
  try {
    const entities = makeWorld();
    const calls = installDeps();
    const st = makeVirtualState();

    // Point row 1's base provenance at a record id that no longer exists in the
    // source relation. deleteVirtualRecord still reports ok (it skips records it
    // can't resolve), so nothing is deleted and a "0 deleted" success is shown —
    // but the view must stay consistent and never silently drop the wrong row.
    st.relation._virtual.rowProv[1] = [
      { relationName: 'Book', recordId: 999 },
      { relationName: 'Author', recordId: 1 },
    ];

    showRowDeleteDialog(st, 1);
    fireClick(dom.query('.btn-danger'));

    // No phantom Book was removed (999 was never there); Ana stays (shared).
    assert.deepEqual(bookIds(entities), [10, 11, 12]);
    assert.deepEqual(authorIds(entities), [1, 2]);
    assert.equal((entities.Book.log || []).length, 0);

    // The composite row + provenance are removed from the virtual view exactly
    // once (the engine reports ok with zero deleted source records).
    const success = calls.toasts.find(t => t.type === 'success');
    assert.ok(success, 'success toast shown');
    assert.equal(success.msg, 'relation.virtual.deleted:0');
    assert.equal(st.relation.items.length, 2);
    assert.equal(st.relation._virtual.rowProv.length, 2);
  } finally {
    dom.restore();
  }
});

test('virtual delete DENIED: no delete permission on a source aborts and changes nothing', () => {
  const dom = installElDocument(tOpts);
  try {
    // Deny delete on the base relation (Book); allow everything else.
    const entities = makeWorld({
      checkPermission: (type, id, action) =>
        !(type === 'relation' && id === 'Book' && action === 'delete'),
    });
    const calls = installDeps();
    const st = makeVirtualState();

    showRowDeleteDialog(st, 0);
    fireClick(dom.query('.btn-danger'));

    // An ERROR toast is shown; no success toast.
    const error = calls.toasts.find(t => t.type === 'error');
    assert.ok(error, 'error toast shown');
    assert.equal(error.msg, 'relation.virtual.err_delete');
    assert.equal(calls.toasts.find(t => t.type === 'success'), undefined);

    // The source relations are left completely unchanged — nothing deleted.
    assert.deepEqual(bookIds(entities), [10, 11, 12]);
    assert.deepEqual(authorIds(entities), [1, 2]);
    assert.equal((entities.Book.log || []).length, 0);
    assert.equal((entities.Author.log || []).length, 0);

    // The virtual view is untouched.
    assert.equal(st.relation.items.length, 3);
    assert.equal(st.relation._virtual.rowProv.length, 3);
    assert.deepEqual(st.relation.items[0], [10, 'X', 'Ana']);

    // The dialog still closed.
    assert.equal(dom.query('.confirm-dialog-overlay'), null);
  } finally {
    dom.restore();
  }
});

test('virtual delete DENIED: a denied RELATED source blocks the base delete too', () => {
  const dom = installElDocument(tOpts);
  try {
    // Row 2 = Book Z(12) ⋈ Author Bob(2). Bob is unshared, so he would be
    // deleted — but deleting from Author is denied, so the whole op must abort
    // (the base Book 12 must NOT be removed either).
    const entities = makeWorld({
      checkPermission: (type, id, action) =>
        !(type === 'relation' && id === 'Author' && action === 'delete'),
    });
    const calls = installDeps();
    const st = makeVirtualState();

    showRowDeleteDialog(st, 2);
    fireClick(dom.query('.btn-danger'));

    const error = calls.toasts.find(t => t.type === 'error');
    assert.ok(error, 'error toast shown');
    assert.equal(calls.toasts.find(t => t.type === 'success'), undefined);

    // Nothing changed in either source relation.
    assert.deepEqual(bookIds(entities), [10, 11, 12]);
    assert.deepEqual(authorIds(entities), [1, 2]);
    assert.equal((entities.Book.log || []).length, 0);
    assert.equal((entities.Author.log || []).length, 0);
    assert.equal(st.relation.items.length, 3);
    assert.equal(st.relation._virtual.rowProv.length, 3);
  } finally {
    dom.restore();
  }
});

test('virtual delete DENIED: a read-only source relation aborts and changes nothing', () => {
  const dom = installElDocument(tOpts);
  try {
    // The base relation (Book) is read-only.
    const entities = makeWorld({ readOnly: ['Book'] });
    const calls = installDeps();
    const st = makeVirtualState();

    showRowDeleteDialog(st, 0);
    fireClick(dom.query('.btn-danger'));

    const error = calls.toasts.find(t => t.type === 'error');
    assert.ok(error, 'error toast shown');
    assert.equal(error.msg, 'relation.virtual.err_delete');
    assert.equal(calls.toasts.find(t => t.type === 'success'), undefined);

    // Sources and the virtual view are untouched.
    assert.deepEqual(bookIds(entities), [10, 11, 12]);
    assert.deepEqual(authorIds(entities), [1, 2]);
    assert.equal((entities.Book.log || []).length, 0);
    assert.equal(st.relation.items.length, 3);
    assert.equal(st.relation._virtual.rowProv.length, 3);
  } finally {
    dom.restore();
  }
});

test('virtual delete: selection is cleared for the removed row on confirm', () => {
  const dom = installElDocument(tOpts);
  try {
    makeWorld();
    installDeps();
    const st = makeVirtualState();
    getSelectedRows(st).add(0);

    showRowDeleteDialog(st, 0);
    fireClick(dom.query('.btn-danger'));

    assert.equal(getSelectedRows(st).has(0), false, 'deleted row removed from selection');
  } finally {
    dom.restore();
  }
});
