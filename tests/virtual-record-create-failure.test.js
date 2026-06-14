/**
 * jsdom harness for the VIRTUAL (editable join) branch of the New-record save
 * flow in client/src/ui/row-operations.js (`saveRecord` → `createVirtualRecord`).
 *
 * It proves the create-failure toast surfaces a READABLE, reason-specific
 * message. `createVirtualRecord` returns a machine reason (e.g. 'provenance_lost'),
 * which the dialog maps to `relation.virtual.err_create_<reason>`. Because the
 * translator `t()` echoes the key back when a translation is missing, the
 * fallback to the generic `relation.virtual.err_create` must detect that
 * "missing key echoes itself" case (the same way the delete branch does) instead
 * of relying on a broken `t(specific) || t(generic)` OR — which never triggers.
 *
 * Strategy: drive the REAL showRowNewDialog through jsdom with single-item-mode
 * 'dialog' (so showContentInPopup builds the dialog + footer in document.body),
 * force `createVirtualRecord` down an ok:false path via a provenance-lost virtual
 * relation, click the real "Save" button, and read back the error toast.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import { setRowOpsDeps, showRowNewDialog } from '../client/src/ui/row-operations.js';
import { setVirtualRelationsDeps } from '../client/src/core/virtual-relations.js';

/* ------------------------------------------------------------------ *
 * jsdom bootstrap.
 * ------------------------------------------------------------------ */
const dom = new JSDOM('<!DOCTYPE html><body></body>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;

/**
 * A reason-specific translator: returns a DISTINCT, human-readable string for the
 * `provenance_lost` create key and echoes every other key back (mirroring the
 * real `t()` "missing key returns the key" behaviour).
 */
const SPECIFIC_MSG = 'Cannot create: the join has aggregated/derived columns.';
window.t = (k) => (k === 'relation.virtual.err_create_provenance_lost' ? SPECIFIC_MSG : k);
window.tf = (k) => k;

/* ------------------------------------------------------------------ *
 * A minimal virtual (join) relation. `provenanceLost: true` forces
 * createVirtualRecord to return { ok:false, reason:'provenance_lost' }
 * before it touches any source data.
 * ------------------------------------------------------------------ */
function idCol() { return { attribute_kind: ['id'] }; }
function strCol() { return { attribute_kind: ['string'] }; }

function makeVirtualState(provenanceLost = true) {
  const atts = [idCol(), strCol(), strCol()];
  const rel = {
    pot: 'relation',
    name: 'Book ⋈ Author',
    columns: { id: idCol(), title: strCol(), author_name: strCol() },
    items: [],
    log: [],
    rel_options: { single_item_mode: 'dialog' },
    options: {},
    _virtual: {
      base: 'Book',
      segments: [
        { id: 0, relationName: 'Book', idColIdx: 0 },
        { id: 1, relationName: 'Author', idColIdx: 0 },
      ],
      colProv: [],
      rowProv: [],
      joinKeys: [],
      provenanceLost,
    },
  };
  return {
    relation: rel,
    rel_options: rel.rel_options,
    options: {},
    columnNames: ['id', 'title', 'author_name'],
    columnTypes: ['id', 'string', 'string'],
    _columnAtts: atts,
  };
}

/** Installs row-op deps; captures every toast (msg, type). */
function installDeps() {
  const calls = { toasts: [] };
  setRowOpsDeps({
    closeAllMenus() {},
    renderTable() {},
    outputRelationState() {},
    updateJsonOutput() {},
    showToast(msg, type) { calls.toasts.push({ msg, type }); },
    getAtt: (st, i) => st._columnAtts[i] || null,
    getAttFullName: (st, i) => st.columnNames[i],
    getAttDisplayName: (st, i) => st.columnNames[i],
  });
  // createVirtualRecord short-circuits on provenanceLost; entities never read.
  setVirtualRelationsDeps({ getAllEntities: () => ({}), resolveAttColumns: () => ({ names: [], types: [], atts: [] }) });
  return calls;
}

/* =============================== the test ============================== */

test('virtual create FAILURE: shows the reason-specific message (provenance_lost)', async () => {
  const calls = installDeps();
  const st = makeVirtualState(true);

  showRowNewDialog(st, -1, 'new');

  // The footer "Save" wiring runs inside a setTimeout(0); let it flush.
  await new Promise((r) => setTimeout(r, 0));

  const saveBtn = document.querySelector('.nested-relation-dialog .save-record');
  assert.ok(saveBtn, 'Save button rendered in the new-record dialog');
  saveBtn.click();

  const error = calls.toasts.find((t) => t.type === 'error');
  assert.ok(error, 'an error toast was shown on create failure');
  // The readable, reason-specific message is shown...
  assert.equal(error.msg, SPECIFIC_MSG);
  // ...NOT the raw key, and NOT the generic fallback key.
  assert.notEqual(error.msg, 'relation.virtual.err_create_provenance_lost');
  assert.notEqual(error.msg, 'relation.virtual.err_create');

  // Nothing was created.
  assert.equal(st.relation.items.length, 0);

  document.querySelectorAll('[id^="content-dialog-"], .nested-relation-overlay').forEach((el) => el.remove());
});

test('virtual create FAILURE: falls back to the generic message when no specific key exists', async () => {
  // Translator echoes EVERY key (no specific translation exists) AND provides a
  // readable generic message — proving the fallback fires instead of leaking the
  // raw reason key.
  const GENERIC_MSG = 'Could not create the record.';
  window.t = (k) => (k === 'relation.virtual.err_create' ? GENERIC_MSG : k);

  const calls = installDeps();
  const st = makeVirtualState(true);

  showRowNewDialog(st, -1, 'new');
  await new Promise((r) => setTimeout(r, 0));

  document.querySelector('.nested-relation-dialog .save-record').click();

  const error = calls.toasts.find((t) => t.type === 'error');
  assert.ok(error, 'an error toast was shown');
  assert.equal(error.msg, GENERIC_MSG, 'generic message shown when the specific key is missing');
  assert.notEqual(error.msg, 'relation.virtual.err_create_provenance_lost');

  document.querySelectorAll('[id^="content-dialog-"], .nested-relation-overlay').forEach((el) => el.remove());

  // Restore the reason-specific translator for any later tests.
  window.t = (k) => (k === 'relation.virtual.err_create_provenance_lost' ? SPECIFIC_MSG : k);
});
