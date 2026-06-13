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

import { buildLookupEligibilityEditor } from '../client/src/views/structure.js';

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
