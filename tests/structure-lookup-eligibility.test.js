/**
 * Unit tests for buildLookupEligibilityEditor in client/src/views/structure.js,
 * the structured editor that replaced the raw-JSON textarea for a lookup
 * attribute's eligibility rules.
 *
 * These guard the contract with core/lookups.js (getLookupEligibility /
 * validateLookupConstraints), which consumes
 *   att.lookup.eligibility = { prevent_cycles, exclude_self, target_filters }
 * where each target filter is { column, op, value }. They lock in:
 *
 *   - the editor persists the full { prevent_cycles, exclude_self, target_filters }
 *     shape on edits (checkbox toggles, add-filter, column/op/value changes),
 *   - operator-specific value handling: in/not_in parse a comma list into an
 *     array (the shape _matchFilter requires), and truthy/falsy render NO value
 *     input at all,
 *   - a saved config round-trips back into the rendered controls (checkbox
 *     states, selected column/op options, and value-input text).
 *
 * A tiny hand-rolled DOM (below) models exactly the element surface the editor
 * touches — no jsdom — mirroring the project's existing fake-dom approach.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildLookupEligibilityEditor,
  setStructureDeps,
  getLookupFilterValueSaveErrorsFor,
  applyValidatedRowChanges,
  applyValidatedAllChanges,
} from '../client/src/views/structure.js';
import { isAssociationAtt, getAssociationConfig } from '../client/src/core/associations.js';
import { isAttObject } from '../client/src/core/column-introspection.js';

/* ---------------------------------------------------------------------------
 * Minimal DOM. Models div/label/select/option/input/button with just the
 * properties the editor reads/writes: className, textContent, type, value,
 * checked, selected, appendChild, innerHTML='' (clear), addEventListener, and
 * querySelector(All) by tag or single class. `_fire(type)` invokes listeners.
 * ------------------------------------------------------------------------- */

function matchesSel(el, sel) {
  if (sel[0] === '.') return String(el.className).split(/\s+/).includes(sel.slice(1));
  return el.tagName === sel.toUpperCase();
}

function queryAll(root, sel) {
  const out = [];
  for (const c of root.children) {
    if (matchesSel(c, sel)) out.push(c);
    out.push(...queryAll(c, sel));
  }
  return out;
}

function makeEl(tag) {
  const listeners = {};
  const el = {
    tagName: String(tag).toUpperCase(),
    children: [],
    parentNode: null,
    className: '',
    textContent: '',
    title: '',
    type: '',
    placeholder: '',
    checked: false,
    selected: false,
    _value: '',
    get value() { return this._value; },
    set value(v) { this._value = v == null ? '' : String(v); },
    get innerHTML() { return ''; },
    set innerHTML(v) { if (String(v) === '') this.children = []; },
    appendChild(child) { this.children.push(child); child.parentNode = this; return child; },
    addEventListener(type, fn) { (listeners[type] || (listeners[type] = [])).push(fn); },
    removeEventListener(type, fn) {
      const list = listeners[type];
      if (!list) return;
      const i = list.indexOf(fn);
      if (i !== -1) list.splice(i, 1);
    },
    _fire(type) { (listeners[type] || []).forEach(fn => fn({ type, target: el })); },
    querySelector(sel) { return queryAll(el, sel)[0] || null; },
    querySelectorAll(sel) { return queryAll(el, sel); }
  };
  return el;
}

function installDom() {
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  globalThis.window = { t: (k) => k }; // identity translator → t(key) === key
  globalThis.document = { createElement: (tag) => makeEl(tag) };
  return () => { globalThis.window = prevWindow; globalThis.document = prevDocument; };
}

/** Renders the editor into a fresh parent and captures every persisted value. */
function renderEditor(curVal, { path = '', st = { relation: { columns: {} } } } = {}) {
  const parent = makeEl('div');
  const saved = [];
  buildLookupEligibilityEditor(parent, curVal, st, () => path, (elig) => saved.push(elig));
  return { parent, saved, last: () => saved[saved.length - 1] };
}

/** The two top-level checkboxes (prevent_cycles, exclude_self), in render order. */
function checkboxes(parent) {
  return queryAll(parent, 'input').filter(i => i.type === 'checkbox');
}
/** All target-filter rows currently rendered. */
function filterRows(parent) {
  return queryAll(parent, '.structure-lookup-filter-row');
}
/** Reads {column, op, hasValue, value} from a rendered filter row. */
function readRow(rowEl) {
  const colSel = queryAll(rowEl, '.structure-lookup-filter-col')[0];
  const opSel = queryAll(rowEl, '.structure-lookup-filter-op')[0];
  const valInput = queryAll(rowEl, '.structure-lookup-filter-value')[0] || null;
  const selectedOf = (sel) => (sel ? (queryAll(sel, 'option').find(o => o.selected) || null) : null);
  const colOpt = selectedOf(colSel);
  const opOpt = selectedOf(opSel);
  return {
    column: colOpt ? colOpt.value : '',
    op: opOpt ? opOpt.value : '',
    hasValue: !!valInput,
    value: valInput ? valInput.value : undefined,
    colSel, opSel, valInput
  };
}

/* =========================================================================
 * Round-trip: a saved config re-renders into matching controls.
 * ===================================================================== */

test('round-trips checkbox state from a saved config into the rendered controls', () => {
  const restore = installDom();
  try {
    const { parent } = renderEditor({ prevent_cycles: false, exclude_self: true, target_filters: [] });
    const [cyc, self] = checkboxes(parent);
    assert.equal(cyc.checked, false, 'prevent_cycles checkbox reflects saved false');
    assert.equal(self.checked, true, 'exclude_self checkbox reflects saved true');
  } finally { restore(); }
});

test('defaults both checkboxes to checked when no config is given', () => {
  const restore = installDom();
  try {
    const { parent } = renderEditor(undefined);
    const [cyc, self] = checkboxes(parent);
    assert.equal(cyc.checked, true);
    assert.equal(self.checked, true);
    assert.equal(filterRows(parent).length, 0, 'no filter rows by default');
  } finally { restore(); }
});

test('round-trips a target filter into selected column/op options and value text', () => {
  const restore = installDom();
  try {
    const { parent } = renderEditor({ target_filters: [{ column: 'status', op: 'eq', value: 'active' }] });
    const rows = filterRows(parent);
    assert.equal(rows.length, 1);
    const r = readRow(rows[0]);
    assert.equal(r.column, 'status', 'saved column is the selected option');
    assert.equal(r.op, 'eq', 'saved op is the selected option');
    assert.equal(r.hasValue, true);
    assert.equal(r.value, 'active', 'value input shows the saved scalar');
  } finally { restore(); }
});

/* =========================================================================
 * Operator-specific value handling.
 * ===================================================================== */

test('in/not_in render the saved array as a comma-joined list', () => {
  const restore = installDom();
  try {
    const { parent } = renderEditor({ target_filters: [{ column: 'tag', op: 'in', value: ['a', 'b', 'c'] }] });
    const r = readRow(filterRows(parent)[0]);
    assert.equal(r.op, 'in');
    assert.equal(r.hasValue, true);
    assert.equal(r.value, 'a, b, c', 'array is rendered comma-joined for editing');
  } finally { restore(); }
});

test('in parses a typed comma list back into a string array on persist', () => {
  const restore = installDom();
  try {
    const ed = renderEditor({ target_filters: [{ column: 'tag', op: 'in', value: ['a'] }] });
    const r = readRow(filterRows(ed.parent)[0]);
    r.valInput.value = 'x, y , z ,';
    r.valInput._fire('input');
    assert.deepEqual(ed.last().target_filters[0].value, ['x', 'y', 'z'],
      'comma list trims, drops empties, yields an array (the shape _matchFilter needs)');
  } finally { restore(); }
});

test('not_in also persists a parsed array', () => {
  const restore = installDom();
  try {
    const ed = renderEditor({ target_filters: [{ column: 'tag', op: 'not_in', value: [] }] });
    const r = readRow(filterRows(ed.parent)[0]);
    assert.equal(r.op, 'not_in');
    r.valInput.value = 'draft, archived';
    r.valInput._fire('input');
    assert.deepEqual(ed.last().target_filters[0].value, ['draft', 'archived']);
  } finally { restore(); }
});

test('truthy renders no value input', () => {
  const restore = installDom();
  try {
    const { parent } = renderEditor({ target_filters: [{ column: 'flag', op: 'truthy' }] });
    const r = readRow(filterRows(parent)[0]);
    assert.equal(r.op, 'truthy');
    assert.equal(r.hasValue, false, 'truthy filters expose no value field');
  } finally { restore(); }
});

test('falsy renders no value input', () => {
  const restore = installDom();
  try {
    const { parent } = renderEditor({ target_filters: [{ column: 'flag', op: 'falsy' }] });
    const r = readRow(filterRows(parent)[0]);
    assert.equal(r.op, 'falsy');
    assert.equal(r.hasValue, false);
  } finally { restore(); }
});

test('switching an eq filter to truthy re-renders without a value input', () => {
  const restore = installDom();
  try {
    const ed = renderEditor({ target_filters: [{ column: 'flag', op: 'eq', value: 'x' }] });
    let r = readRow(filterRows(ed.parent)[0]);
    assert.equal(r.hasValue, true, 'eq has a value input to start');
    r.opSel.value = 'truthy';
    r.opSel._fire('change');
    assert.equal(ed.last().target_filters[0].op, 'truthy', 'op change is persisted');
    r = readRow(filterRows(ed.parent)[0]);
    assert.equal(r.hasValue, false, 'after switching to truthy the value input is gone');
  } finally { restore(); }
});

/* =========================================================================
 * Operator switch normalizes the persisted value shape (no stale data).
 * ===================================================================== */

test('switching to truthy drops the stale value key', () => {
  const restore = installDom();
  try {
    const ed = renderEditor({ target_filters: [{ column: 'flag', op: 'eq', value: 'x' }] });
    const r = readRow(filterRows(ed.parent)[0]);
    r.opSel.value = 'truthy';
    r.opSel._fire('change');
    const flt = ed.last().target_filters[0];
    assert.deepEqual(Object.keys(flt).sort(), ['column', 'op'],
      'truthy filter carries no value key');
    assert.equal('value' in flt, false, 'value key is removed, not just emptied');
  } finally { restore(); }
});

test('switching to falsy drops the stale value key', () => {
  const restore = installDom();
  try {
    const ed = renderEditor({ target_filters: [{ column: 'tag', op: 'in', value: ['a', 'b'] }] });
    const r = readRow(filterRows(ed.parent)[0]);
    r.opSel.value = 'falsy';
    r.opSel._fire('change');
    const flt = ed.last().target_filters[0];
    assert.equal('value' in flt, false, 'value key is removed when switching to falsy');
  } finally { restore(); }
});

test('switching a scalar op to in coerces the value into a single-element array', () => {
  const restore = installDom();
  try {
    const ed = renderEditor({ target_filters: [{ column: 'status', op: 'eq', value: 'active' }] });
    const r = readRow(filterRows(ed.parent)[0]);
    r.opSel.value = 'in';
    r.opSel._fire('change');
    assert.deepEqual(ed.last().target_filters[0].value, ['active'],
      'scalar becomes a one-element array (the shape _matchFilter needs)');
  } finally { restore(); }
});

test('switching an empty scalar to not_in yields an empty array', () => {
  const restore = installDom();
  try {
    const ed = renderEditor({ target_filters: [{ column: 'status', op: 'eq', value: '' }] });
    const r = readRow(filterRows(ed.parent)[0]);
    r.opSel.value = 'not_in';
    r.opSel._fire('change');
    assert.deepEqual(ed.last().target_filters[0].value, [],
      'an empty scalar becomes an empty array, not [""]');
  } finally { restore(); }
});

test('switching from in back to eq coerces the array into its first scalar', () => {
  const restore = installDom();
  try {
    const ed = renderEditor({ target_filters: [{ column: 'tag', op: 'in', value: ['a', 'b', 'c'] }] });
    const r = readRow(filterRows(ed.parent)[0]);
    r.opSel.value = 'eq';
    r.opSel._fire('change');
    assert.equal(ed.last().target_filters[0].value, 'a',
      'array collapses to its first element as a string');
  } finally { restore(); }
});

test('switching from an empty in back to ne yields an empty string', () => {
  const restore = installDom();
  try {
    const ed = renderEditor({ target_filters: [{ column: 'tag', op: 'in', value: [] }] });
    const r = readRow(filterRows(ed.parent)[0]);
    r.opSel.value = 'ne';
    r.opSel._fire('change');
    assert.equal(ed.last().target_filters[0].value, '',
      'an empty array collapses to an empty string');
  } finally { restore(); }
});

test('switching from truthy (no value) to eq adds an empty string value', () => {
  const restore = installDom();
  try {
    const ed = renderEditor({ target_filters: [{ column: 'flag', op: 'truthy' }] });
    const r = readRow(filterRows(ed.parent)[0]);
    r.opSel.value = 'eq';
    r.opSel._fire('change');
    assert.equal(ed.last().target_filters[0].value, '',
      'a scalar op always has a string value, even coming from truthy');
  } finally { restore(); }
});

test('switching from truthy (no value) to in adds an empty array value', () => {
  const restore = installDom();
  try {
    const ed = renderEditor({ target_filters: [{ column: 'flag', op: 'truthy' }] });
    const r = readRow(filterRows(ed.parent)[0]);
    r.opSel.value = 'in';
    r.opSel._fire('change');
    assert.deepEqual(ed.last().target_filters[0].value, [],
      'a list op coming from truthy starts as an empty array');
  } finally { restore(); }
});

/* =========================================================================
 * Persisted shape on edits.
 * ===================================================================== */

test('toggling a checkbox persists the full eligibility shape', () => {
  const restore = installDom();
  try {
    const ed = renderEditor(undefined);
    const [cyc] = checkboxes(ed.parent);
    cyc.checked = false;
    cyc._fire('change');
    const out = ed.last();
    assert.deepEqual(Object.keys(out).sort(), ['exclude_self', 'prevent_cycles', 'target_filters']);
    assert.equal(out.prevent_cycles, false);
    assert.equal(out.exclude_self, true);
    assert.deepEqual(out.target_filters, []);
  } finally { restore(); }
});

test('the add-filter button appends a default { column, op, value } row', () => {
  const restore = installDom();
  try {
    const ed = renderEditor(undefined);
    const addBtn = queryAll(ed.parent, '.structure-fv-add')[0];
    assert.ok(addBtn, 'add button is rendered');
    addBtn._fire('click');
    assert.deepEqual(ed.last().target_filters, [{ column: '', op: 'eq', value: '' }]);
    assert.equal(filterRows(ed.parent).length, 1, 'a row appears after adding');
  } finally { restore(); }
});

test('editing a scalar value input persists the raw string', () => {
  const restore = installDom();
  try {
    const ed = renderEditor({ target_filters: [{ column: 'status', op: 'eq', value: '' }] });
    const r = readRow(filterRows(ed.parent)[0]);
    r.valInput.value = 'active';
    r.valInput._fire('input');
    assert.equal(ed.last().target_filters[0].value, 'active');
  } finally { restore(); }
});

test('a saved config is not mutated by the editor (edits clone before persist)', () => {
  const restore = installDom();
  try {
    const original = { prevent_cycles: true, exclude_self: true, target_filters: [{ column: 'a', op: 'eq', value: '1' }] };
    const snapshot = JSON.parse(JSON.stringify(original));
    const ed = renderEditor(original);
    const r = readRow(filterRows(ed.parent)[0]);
    r.valInput.value = 'CHANGED';
    r.valInput._fire('input');
    assert.deepEqual(original, snapshot, 'the passed-in config object is left untouched');
    assert.equal(ed.last().target_filters[0].value, 'CHANGED');
  } finally { restore(); }
});

/* =========================================================================
 * Dead filter columns: a saved filter that points at a column no longer on
 * the resolved target entity is flagged visibly (the column dropdown gains
 * .structure-lookup-filter-col-missing and a warning row is appended).
 * ===================================================================== */

/** An association att column definition pointing at `counterpart`. */
function assocAtt(counterpart) {
  return { attribute_kind: ['association'], association: { cardinality_min: 0, cardinality_max: 1, counterparts: [counterpart] } };
}

/** Installs structure deps that let resolveLookupTargetColumns return real columns. */
function withStructureDeps(all_entities, fn) {
  setStructureDeps({ all_entities, isAssociationAtt, getAssociationConfig });
  try { return fn(); } finally { setStructureDeps({}); }
}

/** A state whose `supplier` association resolves to a Supplier entity with id/city columns. */
const SUPPLIER_ST = { relation: { columns: { id: 'id', supplier: assocAtt('Supplier') } } };
const SUPPLIER_ENTITIES = { Supplier: { name: 'Supplier', columns: { id: 'id', city: 'string' } } };

test('flags a filter whose column is no longer on the resolved target entity', () => {
  const restore = installDom();
  try {
    withStructureDeps(SUPPLIER_ENTITIES, () => {
      const { parent } = renderEditor(
        { target_filters: [{ column: 'ghost_col', op: 'eq', value: 'x' }] },
        { path: 'supplier.city', st: SUPPLIER_ST }
      );
      const rows = filterRows(parent);
      assert.equal(rows.length, 1);
      const colSel = queryAll(rows[0], '.structure-lookup-filter-col')[0];
      assert.ok(
        String(colSel.className).split(/\s+/).includes('structure-lookup-filter-col-missing'),
        'the dead column dropdown is flagged'
      );
      const warn = queryAll(rows[0], '.structure-lookup-filter-warn')[0];
      assert.ok(warn, 'a warning element is appended for the dead column');
      // The dead column value still survives in the dropdown so it is not silently dropped.
      const opt = queryAll(colSel, 'option').find(o => o.value === 'ghost_col');
      assert.ok(opt && opt.selected, 'the stale column remains the selected option');
    });
  } finally { restore(); }
});

test('the dead-column warning offers a one-click remove action that drops the rule', () => {
  const restore = installDom();
  try {
    withStructureDeps(SUPPLIER_ENTITIES, () => {
      const ed = renderEditor(
        { target_filters: [{ column: 'city', op: 'eq', value: 'Lisbon' }, { column: 'ghost_col', op: 'eq', value: 'x' }] },
        { path: 'supplier.city', st: SUPPLIER_ST }
      );
      let rows = filterRows(ed.parent);
      assert.equal(rows.length, 2, 'both filters render to start');
      const deadRow = rows[1];
      const warn = queryAll(deadRow, '.structure-lookup-filter-warn')[0];
      assert.ok(warn, 'a warning element is appended for the dead column');
      const fix = queryAll(warn, '.structure-lookup-filter-warn-fix')[0];
      assert.ok(fix, 'the warning offers a one-click remove action');

      fix._fire('click');

      // The dead rule is dropped, persisted, and the editor re-renders.
      const persisted = ed.last().target_filters;
      assert.equal(persisted.length, 1, 'only the live filter survives after the fix');
      assert.equal(persisted[0].column, 'city', 'the live filter is the one kept');

      rows = filterRows(ed.parent);
      assert.equal(rows.length, 1, 'the editor re-renders with a single row');
      assert.equal(queryAll(ed.parent, '.structure-lookup-filter-warn').length, 0,
        'the warning clears after the dead rule is removed');
    });
  } finally { restore(); }
});

test('the dead-column warning offers a re-point picker that reassigns the column while keeping op/value', () => {
  const restore = installDom();
  try {
    withStructureDeps(SUPPLIER_ENTITIES, () => {
      const ed = renderEditor(
        { target_filters: [{ column: 'ghost_col', op: 'ne', value: 'x' }] },
        { path: 'supplier.city', st: SUPPLIER_ST }
      );
      let rows = filterRows(ed.parent);
      const deadRow = rows[0];
      const warn = queryAll(deadRow, '.structure-lookup-filter-warn')[0];
      const repoint = queryAll(warn, '.structure-lookup-filter-warn-repoint')[0];
      assert.ok(repoint, 'the warning offers a re-point picker');

      // The picker lists the live target columns (id, city) plus a placeholder.
      const pickerCols = queryAll(repoint, 'option').map(o => o.value);
      assert.ok(pickerCols.includes('id') && pickerCols.includes('city'),
        'the picker lists the live target columns');
      assert.ok(!pickerCols.includes('ghost_col'),
        'the dead column is not offered as a re-point target');

      // Choosing a valid column re-points this filter in place.
      repoint.value = 'city';
      repoint._fire('change');

      const persisted = ed.last().target_filters;
      assert.equal(persisted.length, 1, 'the rule is kept, not dropped');
      assert.equal(persisted[0].column, 'city', 'the column is re-pointed to the picked one');
      assert.equal(persisted[0].op, 'ne', 'the operator is preserved');
      assert.equal(persisted[0].value, 'x', 'the value is preserved');

      rows = filterRows(ed.parent);
      assert.equal(queryAll(ed.parent, '.structure-lookup-filter-warn').length, 0,
        'the warning clears after re-pointing to a valid column');
    });
  } finally { restore(); }
});

test('the re-point picker is not offered when no live target columns can be resolved', () => {
  const restore = installDom();
  try {
    // Unresolvable path → resolveLookupTargetColumns returns []. With no live
    // columns there is nothing to re-point to (and no warning either).
    const { parent } = renderEditor({ target_filters: [{ column: 'whatever', op: 'eq', value: 'x' }] });
    assert.equal(queryAll(parent, '.structure-lookup-filter-warn-repoint').length, 0,
      'no re-point picker when target columns are unknown');
  } finally { restore(); }
});

test('does NOT flag a filter whose column is still present on the target entity', () => {
  const restore = installDom();
  try {
    withStructureDeps(SUPPLIER_ENTITIES, () => {
      const { parent } = renderEditor(
        { target_filters: [{ column: 'city', op: 'eq', value: 'Lisbon' }] },
        { path: 'supplier.city', st: SUPPLIER_ST }
      );
      const colSel = queryAll(filterRows(parent)[0], '.structure-lookup-filter-col')[0];
      assert.ok(
        !String(colSel.className).split(/\s+/).includes('structure-lookup-filter-col-missing'),
        'a live column is not flagged'
      );
      assert.equal(queryAll(filterRows(parent)[0], '.structure-lookup-filter-warn').length, 0,
        'no warning element for a live column');
    });
  } finally { restore(); }
});

test('does NOT flag when target columns cannot be resolved (unknown is not dead)', () => {
  const restore = installDom();
  try {
    // No deps / unresolvable path → resolveLookupTargetColumns returns [].
    // We can't tell whether the column is dead, so we must not cry wolf.
    const { parent } = renderEditor({ target_filters: [{ column: 'whatever', op: 'eq', value: 'x' }] });
    const colSel = queryAll(filterRows(parent)[0], '.structure-lookup-filter-col')[0];
    assert.ok(
      !String(colSel.className).split(/\s+/).includes('structure-lookup-filter-col-missing'),
      'no flag when the target column set is unknown'
    );
  } finally { restore(); }
});

/* =========================================================================
 * Smart re-point onto an option-backed (enum/select) target column.
 *
 * When a dead filter is re-pointed to a column whose value set is fixed
 * (inline `options`), the editor must not silently keep a now-invalid value:
 * it flags the out-of-range value (.structure-lookup-filter-value-warn) and
 * offers a picker of the column's valid values (.structure-lookup-filter-value-fix).
 * Re-pointing to a scalar/free-text column keeps the value verbatim.
 * ===================================================================== */

/** Supplier whose `status` column is option-backed (active/inactive); `city` is free text. */
const STATUS_ST = { relation: { columns: { id: 'id', supplier: assocAtt('Supplier') } } };
const STATUS_ENTITIES = {
  Supplier: {
    name: 'Supplier',
    columns: {
      id: 'id',
      city: 'string',
      status: { attribute_kind: ['select'], options: { active: 'Active', inactive: 'Inactive' } }
    }
  }
};

/** Finds the value-range warning + value-fix picker inside a rendered row. */
function valueWarn(rowEl) {
  const warn = queryAll(rowEl, '.structure-lookup-filter-value-warn')[0] || null;
  const fix = warn ? (queryAll(warn, '.structure-lookup-filter-value-fix')[0] || null) : null;
  return { warn, fix };
}

test('re-pointing a dead filter onto an option-backed column flags an out-of-range value', () => {
  const restore = installDom();
  try {
    withStructureDeps(STATUS_ENTITIES, () => {
      const ed = renderEditor(
        { target_filters: [{ column: 'ghost_col', op: 'eq', value: 'x' }] },
        { path: 'supplier.status_x', st: STATUS_ST } // path resolves entity; first hop is the assoc
      );
      // Re-point the dead filter onto the option-backed `status` column.
      const deadRow = filterRows(ed.parent)[0];
      const repoint = queryAll(deadRow, '.structure-lookup-filter-warn-repoint')[0];
      assert.ok(repoint, 'a re-point picker is offered for the dead column');
      repoint.value = 'status';
      repoint._fire('change');

      // The column is re-pointed and the operator/value are preserved verbatim.
      let persisted = ed.last().target_filters;
      assert.equal(persisted[0].column, 'status', 'the column is re-pointed');
      assert.equal(persisted[0].op, 'eq', 'the operator is preserved');
      assert.equal(persisted[0].value, 'x', 'the value is preserved verbatim (not silently dropped)');

      // But because 'x' is not one of status' options, the row now warns.
      const row = filterRows(ed.parent)[0];
      const { warn, fix } = valueWarn(row);
      assert.ok(warn, 'an out-of-range value warning is shown');
      assert.ok(fix, 'the warning offers a picker of the column valid values');
      const fixOpts = queryAll(fix, 'option').map(o => o.value);
      assert.ok(fixOpts.includes('active') && fixOpts.includes('inactive'),
        'the value picker lists the column valid options');
    });
  } finally { restore(); }
});

test('picking a valid value from the range-warning picker fixes the rule and clears the warning', () => {
  const restore = installDom();
  try {
    withStructureDeps(STATUS_ENTITIES, () => {
      // Start already pointed at the option-backed column with a bad value.
      const ed = renderEditor(
        { target_filters: [{ column: 'status', op: 'eq', value: 'x' }] },
        { path: 'supplier.status_x', st: STATUS_ST }
      );
      let { warn, fix } = valueWarn(filterRows(ed.parent)[0]);
      assert.ok(warn && fix, 'a live option-backed column with a bad value warns');

      fix.value = 'active';
      fix._fire('change');

      assert.equal(ed.last().target_filters[0].value, 'active', 'the value is set to the picked option');
      const after = valueWarn(filterRows(ed.parent)[0]);
      assert.equal(after.warn, null, 'the warning clears once a valid value is chosen');
    });
  } finally { restore(); }
});

test('an in-range value on an option-backed column is NOT flagged', () => {
  const restore = installDom();
  try {
    withStructureDeps(STATUS_ENTITIES, () => {
      const { parent } = renderEditor(
        { target_filters: [{ column: 'status', op: 'eq', value: 'active' }] },
        { path: 'supplier.status_x', st: STATUS_ST }
      );
      const { warn } = valueWarn(filterRows(parent)[0]);
      assert.equal(warn, null, 'a valid option value raises no warning');
    });
  } finally { restore(); }
});

test('re-pointing onto a scalar/free-text column keeps the value verbatim with no warning', () => {
  const restore = installDom();
  try {
    withStructureDeps(STATUS_ENTITIES, () => {
      const ed = renderEditor(
        { target_filters: [{ column: 'ghost_col', op: 'eq', value: 'x' }] },
        { path: 'supplier.city', st: STATUS_ST }
      );
      const repoint = queryAll(filterRows(ed.parent)[0], '.structure-lookup-filter-warn-repoint')[0];
      repoint.value = 'city';
      repoint._fire('change');

      assert.equal(ed.last().target_filters[0].column, 'city', 'column re-pointed to the free-text column');
      assert.equal(ed.last().target_filters[0].value, 'x', 'value preserved as-is for free text');
      const { warn } = valueWarn(filterRows(ed.parent)[0]);
      assert.equal(warn, null, 'free-text columns never raise an out-of-range warning');
    });
  } finally { restore(); }
});

test('list ops flag out-of-range tokens and the picker keeps in-range ones while dropping bad ones', () => {
  const restore = installDom();
  try {
    withStructureDeps(STATUS_ENTITIES, () => {
      const ed = renderEditor(
        { target_filters: [{ column: 'status', op: 'in', value: ['active', 'bogus'] }] },
        { path: 'supplier.status_x', st: STATUS_ST }
      );
      const { warn, fix } = valueWarn(filterRows(ed.parent)[0]);
      assert.ok(warn, 'a list with an out-of-range token warns');
      assert.ok(fix, 'the warning offers a value picker for list ops too');

      fix.value = 'inactive';
      fix._fire('change');

      // The bad token is dropped, the in-range one kept, and the picked one added.
      assert.deepEqual(ed.last().target_filters[0].value, ['active', 'inactive'],
        'the in-range token survives, the bogus one is dropped, the picked one is added');
      const after = valueWarn(filterRows(ed.parent)[0]);
      assert.equal(after.warn, null, 'the warning clears once all tokens are valid');
    });
  } finally { restore(); }
});

/* =========================================================================
 * Out-of-range warning surfaces on EVERY edit path, not just the re-point
 * picker. A user can land on an option-backed column with a stale value by
 * changing the column dropdown directly or by switching the operator — both
 * must re-render and raise the same value-range warning.
 * ===================================================================== */

test('changing the column dropdown directly onto an option-backed column flags the kept value', () => {
  const restore = installDom();
  try {
    withStructureDeps(STATUS_ENTITIES, () => {
      // Start on the free-text `city` column with a value that is fine there.
      const ed = renderEditor(
        { target_filters: [{ column: 'city', op: 'eq', value: 'x' }] },
        { path: 'supplier.city', st: STATUS_ST }
      );
      assert.equal(valueWarn(filterRows(ed.parent)[0]).warn, null,
        'free-text column raises no warning to start');

      // Switch the column dropdown straight to the option-backed `status`.
      const colSel = queryAll(filterRows(ed.parent)[0], '.structure-lookup-filter-col')[0];
      colSel.value = 'status';
      colSel._fire('change');

      assert.equal(ed.last().target_filters[0].column, 'status', 'the column change persists');
      const { warn, fix } = valueWarn(filterRows(ed.parent)[0]);
      assert.ok(warn, 'switching the column dropdown re-checks the value and warns');
      assert.ok(fix, 'and offers the valid-value picker');
    });
  } finally { restore(); }
});

test('changing the column dropdown back onto a free-text column clears the warning', () => {
  const restore = installDom();
  try {
    withStructureDeps(STATUS_ENTITIES, () => {
      const ed = renderEditor(
        { target_filters: [{ column: 'status', op: 'eq', value: 'x' }] },
        { path: 'supplier.city', st: STATUS_ST }
      );
      assert.ok(valueWarn(filterRows(ed.parent)[0]).warn, 'option-backed column with a bad value warns');

      const colSel = queryAll(filterRows(ed.parent)[0], '.structure-lookup-filter-col')[0];
      colSel.value = 'city';
      colSel._fire('change');

      assert.equal(ed.last().target_filters[0].column, 'city', 'the column change persists');
      assert.equal(valueWarn(filterRows(ed.parent)[0]).warn, null,
        'moving back to a free-text column clears the value warning');
    });
  } finally { restore(); }
});

test('switching the operator on an option-backed column re-checks the value (eq -> in)', () => {
  const restore = installDom();
  try {
    withStructureDeps(STATUS_ENTITIES, () => {
      // 'active' is valid for eq; switching to `in` coerces it to ['active'] which
      // stays in range, so no warning yet.
      const ed = renderEditor(
        { target_filters: [{ column: 'status', op: 'eq', value: 'active' }] },
        { path: 'supplier.status_x', st: STATUS_ST }
      );
      assert.equal(valueWarn(filterRows(ed.parent)[0]).warn, null, 'a valid eq value is clean');

      const opSel = queryAll(filterRows(ed.parent)[0], '.structure-lookup-filter-op')[0];
      opSel.value = 'in';
      opSel._fire('change');
      assert.deepEqual(ed.last().target_filters[0].value, ['active'], 'eq value coerces to a one-element array');
      assert.equal(valueWarn(filterRows(ed.parent)[0]).warn, null,
        'the coerced value is still in range, so still no warning');
    });
  } finally { restore(); }
});

/* =========================================================================
 * Save-time gate: getLookupFilterValueSaveErrorsFor flags out-of-range lookup
 * filter values regardless of edit path, and applyValidatedRowChanges /
 * applyValidatedAllChanges refuse to write a change that carries one.
 * ===================================================================== */

/** A lookup att whose first hop is the `supplier` association, with eligibility filters. */
function lookupAtt(targetFilters, path = 'supplier.status') {
  return {
    attribute_kind: ['lookup'],
    lookup: { path, eligibility: { prevent_cycles: true, exclude_self: true, target_filters: targetFilters } }
  };
}

test('getLookupFilterValueSaveErrorsFor: flags an out-of-range value on an option-backed column', () => {
  const restore = installDom();
  try {
    withStructureDeps(STATUS_ENTITIES, () => {
      const errs = getLookupFilterValueSaveErrorsFor(
        STATUS_ST, lookupAtt([{ column: 'status', op: 'eq', value: 'x' }])
      );
      assert.equal(errs.length, 1, 'one out-of-range value is reported');
    });
  } finally { restore(); }
});

test('getLookupFilterValueSaveErrorsFor: clean for an in-range value', () => {
  const restore = installDom();
  try {
    withStructureDeps(STATUS_ENTITIES, () => {
      assert.deepEqual(
        getLookupFilterValueSaveErrorsFor(STATUS_ST, lookupAtt([{ column: 'status', op: 'eq', value: 'active' }])),
        []
      );
    });
  } finally { restore(); }
});

test('getLookupFilterValueSaveErrorsFor: free-text columns are never flagged', () => {
  const restore = installDom();
  try {
    withStructureDeps(STATUS_ENTITIES, () => {
      assert.deepEqual(
        getLookupFilterValueSaveErrorsFor(STATUS_ST, lookupAtt([{ column: 'city', op: 'eq', value: 'anything' }], 'supplier.city')),
        []
      );
    });
  } finally { restore(); }
});

test('getLookupFilterValueSaveErrorsFor: truthy/falsy carry no value and are clean', () => {
  const restore = installDom();
  try {
    withStructureDeps(STATUS_ENTITIES, () => {
      assert.deepEqual(
        getLookupFilterValueSaveErrorsFor(STATUS_ST, lookupAtt([{ column: 'status', op: 'truthy' }])),
        []
      );
    });
  } finally { restore(); }
});

test('getLookupFilterValueSaveErrorsFor: list ops flag any out-of-range token', () => {
  const restore = installDom();
  try {
    withStructureDeps(STATUS_ENTITIES, () => {
      const errs = getLookupFilterValueSaveErrorsFor(
        STATUS_ST, lookupAtt([{ column: 'status', op: 'in', value: ['active', 'bogus'] }])
      );
      assert.equal(errs.length, 1, 'the bogus token is reported');
    });
  } finally { restore(); }
});

test('getLookupFilterValueSaveErrorsFor: non-lookup atts and empty filters are clean', () => {
  const restore = installDom();
  try {
    withStructureDeps(STATUS_ENTITIES, () => {
      assert.deepEqual(getLookupFilterValueSaveErrorsFor(STATUS_ST, { attribute_kind: ['string'] }), []);
      assert.deepEqual(getLookupFilterValueSaveErrorsFor(STATUS_ST, lookupAtt([])), []);
      assert.deepEqual(getLookupFilterValueSaveErrorsFor(STATUS_ST, null), []);
    });
  } finally { restore(); }
});

test('applyValidatedRowChanges REFUSES a change with an out-of-range lookup filter value', () => {
  const restore = installDom();
  try {
    setStructureDeps({
      all_entities: STATUS_ENTITIES, isAssociationAtt, getAssociationConfig, isAttObject,
      resolveAttColumns: (cols) => ({ names: Object.keys(cols), types: [], atts: [] }),
      buildColumnDependencies: () => {}
    });
    try {
      const st = {
        relation: {
          name: 'Order',
          columns: { id: 'id', supplier: assocAtt('Supplier'), supplier_status: lookupAtt([]) },
          items: []
        }
      };
      const rows = [
        { name: 'id', originalKind: 'id' },
        { name: 'supplier', originalKind: 'association' },
        { name: 'supplier_status', originalKind: 'lookup' }
      ];
      const change = { att: lookupAtt([{ column: 'status', op: 'eq', value: 'x' }]) };
      const result = applyValidatedRowChanges(st, rows, 2, change);
      assert.equal(result.applied, false, 'the write is refused');
      assert.ok(result.errors.length > 0, 'an error message is returned');
      // Nothing was written: the column keeps its previous (empty) eligibility.
      assert.deepEqual(st.relation.columns.supplier_status.lookup.eligibility.target_filters, [],
        'the broken filter never lands on the attribute');
    } finally { setStructureDeps({}); }
  } finally { restore(); }
});

test('applyValidatedRowChanges ALLOWS a change with an in-range lookup filter value', () => {
  const restore = installDom();
  try {
    setStructureDeps({
      all_entities: STATUS_ENTITIES, isAssociationAtt, getAssociationConfig, isAttObject,
      resolveAttColumns: (cols) => ({ names: Object.keys(cols), types: [], atts: [] }),
      buildColumnDependencies: () => {}
    });
    try {
      const st = {
        relation: {
          name: 'Order',
          columns: { id: 'id', supplier: assocAtt('Supplier'), supplier_status: lookupAtt([]) },
          items: []
        }
      };
      const rows = [
        { name: 'id', originalKind: 'id' },
        { name: 'supplier', originalKind: 'association' },
        { name: 'supplier_status', originalKind: 'lookup' }
      ];
      const change = { att: lookupAtt([{ column: 'status', op: 'eq', value: 'active' }]) };
      const result = applyValidatedRowChanges(st, rows, 2, change);
      assert.equal(result.applied, true, 'a valid filter saves through');
      assert.equal(st.relation.columns.supplier_status.lookup.eligibility.target_filters[0].value, 'active',
        'the valid filter is written to the attribute');
    } finally { setStructureDeps({}); }
  } finally { restore(); }
});

test('applyValidatedAllChanges refuses the whole batch when any lookup filter value is out of range', () => {
  const restore = installDom();
  try {
    setStructureDeps({
      all_entities: STATUS_ENTITIES, isAssociationAtt, getAssociationConfig, isAttObject,
      resolveAttColumns: (cols) => ({ names: Object.keys(cols), types: [], atts: [] }),
      buildColumnDependencies: () => {}
    });
    try {
      const st = {
        relation: {
          name: 'Order',
          columns: { id: 'id', supplier: assocAtt('Supplier'), supplier_status: lookupAtt([]) },
          items: []
        }
      };
      const rows = [
        { name: 'id', originalKind: 'id' },
        { name: 'supplier', originalKind: 'association' },
        { name: 'supplier_status', originalKind: 'lookup' }
      ];
      const pending = { 2: { att: lookupAtt([{ column: 'status', op: 'eq', value: 'x' }]) } };
      const result = applyValidatedAllChanges(st, rows, pending);
      assert.equal(result.applied, false, 'the batch is refused');
      assert.ok(result.errors.length > 0, 'an error message is returned');
      assert.deepEqual(st.relation.columns.supplier_status.lookup.eligibility.target_filters, [],
        'nothing in the batch lands');
    } finally { setStructureDeps({}); }
  } finally { restore(); }
});
