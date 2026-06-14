/**
 * Round-trip tests for the Set Value rules WIRING in the structure (column)
 * editor — client/src/views/structure.js.
 *
 * tests/set-value-rules-editor.test.js already covers the rule-card layer
 * (buildSetValueRulesEditorImpl) in isolation, but it stubs the persistence
 * callback, so it proves the rule list reads/writes correctly but NOT that the
 * surrounding editor actually round-trips it. The untested wiring is the
 * setvalue section closure (buildSetValueSectionImpl): it re-hydrates the rule
 * list from `att.setvalue` when the column is (re)opened, and funnels every
 * edit into `pendingChanges[idx].att.setvalue`, which only lands on the
 * attribute when the editor SAVES.
 *
 * These tests drive that closure against the REAL save path
 * (applyValidatedRowChanges → applyAllStructureChanges → applySingleStructureChange,
 * the same code the editor's save button runs) and assert that:
 *   - added/edited rules are written to the attribute on save and re-appear when
 *     the column editor is reopened (re-render from the saved att), and
 *   - an emptied rule list clears `att.setvalue` (stays undefined) through the
 *     real save path, not just the stubbed callback.
 *
 * The section is built by buildSetValueSectionImpl (extracted from the
 * renderColumnEditor closure so its hydrate→edit→persist wiring can be exercised
 * directly). `installElDocument()` makes `document.createElement` produce `el()`
 * nodes; a small `makeSection` stand-in supplies the editor-scope helper the
 * section receives via ctx.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildSetValueSectionImpl,
  applyValidatedRowChanges,
  setStructureDeps,
} from '../client/src/views/structure.js';
import { isAttObject } from '../client/src/core/column-introspection.js';
import { el, fireEvent, fireClick, installElDocument } from './helpers/fake-dom.js';

/* ------------------------------------------------------------------ *
 * Dependency injection. The write path (applyAllStructureChanges →
 * applySingleStructureChange) needs isAttObject to recognize the existing
 * column as a rich attribute, plus resolveAttColumns / buildColumnDependencies
 * which only run after a successful write (their results aren't asserted here).
 * ------------------------------------------------------------------ */
setStructureDeps({
  isAttObject,
  resolveAttColumns: (columns) => ({ names: Object.keys(columns), types: [], atts: [] }),
  buildColumnDependencies: () => {},
});

/* ------------------------------------------------------------------ *
 * Harness
 * ------------------------------------------------------------------ */

// A minimal stand-in for the editor-scope makeSection helper: it just builds the
// body inline (the collapsible chrome is irrelevant to the rule wiring).
function makeSection(label, collapsed, buildBody) {
  const section = el('div', { class: 'structure-section' });
  const body = el('div', { class: 'structure-section-body' });
  buildBody(body);
  section.appendChild(body);
  return section;
}

// Builds the ctx the section receives: column names + option lookup + makeSection.
function makeCtx(columns, optionMap = {}) {
  return {
    allColumnNames: columns,
    getValueOptionsForColumn(colName) {
      return Object.prototype.hasOwnProperty.call(optionMap, colName)
        ? optionMap[colName]
        : null;
    },
    makeSection,
  };
}

// Renders the setvalue section for `att` into a fresh editor and returns the
// editor element plus the pending-changes buffer the section persists into (the
// same buffer the editor commits on save).
function renderSection(att, ctx, idx = 0) {
  const editor = el('div');
  const pending = {};
  const ensure = () => {
    if (!pending[idx]) pending[idx] = {};
    if (!pending[idx].att) pending[idx].att = {};
  };
  buildSetValueSectionImpl(editor, att, idx, pending, ensure, ctx);
  return { editor, pending };
}

function ruleCards(editor) {
  return editor.querySelectorAll('.conditional-rule-card');
}
function addRuleBtn(editor) {
  return editor.querySelector('.conditional-add-rule');
}

// A relation state mirroring what the editor would hand the save path: a plain
// open-ended `notes` column plus an option-backed `color` column.
function makeState() {
  return {
    relation: {
      columns: {
        notes: { attribute_kind: ['string'], name: 'Notes' },
        color: { attribute_kind: ['select'], name: 'Color', options: { red: 'Red', green: 'Green' } },
      },
      items: [],
    },
  };
}

const STRUCTURE_ROWS = [
  { name: 'notes', originalKind: 'string' },
  { name: 'color', originalKind: 'select' },
];

/* ================================================================== *
 * Adding rules survives a real save and reopen
 * ================================================================== */

test('rules added in the editor are written to the attribute on save and reappear on reopen', () => {
  const fake = installElDocument();
  try {
    const ctx = makeCtx(['notes', 'color'], { color: [
      { value: 'red', label: 'Red' },
      { value: 'green', label: 'Green' },
    ] });
    const st = makeState();

    // Open the column editor for `notes` (no setvalue yet) and add two rules.
    const { editor, pending } = renderSection(st.relation.columns.notes, ctx, 0);
    assert.equal(ruleCards(editor).length, 0, 'no rules before the author adds any');

    fireClick(addRuleBtn(editor));
    fireClick(addRuleBtn(editor));
    assert.equal(ruleCards(editor).length, 2, 'two rule cards now rendered');

    // The edits live only in the pending buffer until the editor saves.
    assert.ok(Array.isArray(pending[0].att.setvalue), 'rules buffered in pendingChanges');
    assert.equal(pending[0].att.setvalue.length, 2);
    assert.equal(st.relation.columns.notes.setvalue, undefined, 'attribute untouched before save');

    // Commit through the real save path the editor's save button runs.
    const result = applyValidatedRowChanges(st, STRUCTURE_ROWS, 0, pending[0]);
    assert.equal(result.applied, true);
    assert.ok(Array.isArray(st.relation.columns.notes.setvalue), 'rules written to the attribute on save');
    assert.equal(st.relation.columns.notes.setvalue.length, 2);

    // Reopen the column editor (re-render from the saved attribute): the rules
    // re-hydrate and both cards reappear.
    const reopened = renderSection(st.relation.columns.notes, ctx, 0);
    assert.equal(ruleCards(reopened.editor).length, 2, 'saved rules reappear when the column is reopened');
  } finally {
    fake.restore();
  }
});

/* ================================================================== *
 * Edited rule CONTENT survives a real save and reopen
 * ================================================================== */

test('an edited action value survives the real save path and re-hydrates on reopen', () => {
  const fake = installElDocument();
  try {
    const ctx = makeCtx(['notes'], {});
    const st = makeState();
    // Pre-seed the column with one authored rule (an action targeting `notes`).
    st.relation.columns.notes.setvalue = [
      { conditions_and: [], conditions_or: [], actions: [{ target: 'notes', action: 'set', value: 'original' }] },
    ];

    // Open the editor: the existing rule re-hydrates into one card.
    const { editor, pending } = renderSection(st.relation.columns.notes, ctx, 0);
    assert.equal(ruleCards(editor).length, 1, 'the authored rule re-hydrates into a card');
    const actVal = editor.querySelector('.conditional-action-val');
    assert.equal(actVal.value, 'original', 'the action value re-hydrates into its control');

    // Edit the action value, then commit through the real save path.
    fireEvent(actVal, { value: 'changed' });
    const result = applyValidatedRowChanges(st, STRUCTURE_ROWS, 0, pending[0]);
    assert.equal(result.applied, true);
    assert.deepEqual(
      st.relation.columns.notes.setvalue[0].actions,
      [{ target: 'notes', action: 'set', value: 'changed' }],
      'the edited action lands on the attribute on save'
    );

    // Reopen: the saved (changed) value re-hydrates into the control.
    const reopened = renderSection(st.relation.columns.notes, ctx, 0);
    const reopenedVal = reopened.editor.querySelector('.conditional-action-val');
    assert.equal(reopenedVal.value, 'changed', 'the saved value re-hydrates when the column is reopened');
  } finally {
    fake.restore();
  }
});

/* ================================================================== *
 * Emptying the rule list clears att.setvalue through the real save path
 * ================================================================== */

test('emptying the rule list clears att.setvalue (stays undefined) through the real save path', () => {
  const fake = installElDocument();
  try {
    const ctx = makeCtx(['notes'], {});
    const st = makeState();
    st.relation.columns.notes.setvalue = [
      { conditions_and: [], conditions_or: [], actions: [{ target: 'notes', action: 'set', value: 'x' }] },
    ];

    // Open the editor and delete the only rule.
    const { editor, pending } = renderSection(st.relation.columns.notes, ctx, 0);
    assert.equal(ruleCards(editor).length, 1);
    fireClick(editor.querySelector('.conditional-rule-del'));
    assert.equal(ruleCards(editor).length, 0, 'no cards remain after delete');
    assert.equal(pending[0].att.setvalue, undefined, 'emptying buffers undefined, not an empty array');

    // Commit: the attribute's setvalue is cleared (stays undefined) on save.
    const result = applyValidatedRowChanges(st, STRUCTURE_ROWS, 0, pending[0]);
    assert.equal(result.applied, true);
    assert.equal(st.relation.columns.notes.setvalue, undefined, 'save clears att.setvalue to undefined');

    // Reopen: no rule cards render for the cleared attribute.
    const reopened = renderSection(st.relation.columns.notes, ctx, 0);
    assert.equal(ruleCards(reopened.editor).length, 0, 'no rules reappear after the list was cleared');
  } finally {
    fake.restore();
  }
});
