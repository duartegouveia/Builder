/**
 * Unit tests for moving fields *out* of containers in the structure view
 * (client/src/views/structure.js).
 *
 * The structure view exposes two ways to remove a field from its container:
 *  - dragging it out of the container, and
 *  - the one-click unlink button (⛌) next to the "in <container>" badge.
 * Both run through setColInGroup(st, col, '') followed by the re-resolve flow
 * (resolveAttColumns, buildColumnDependencies, resolveGroupDynamicItems).
 *
 * These tests guard that:
 *  - clearing membership sets in_group back to '' and returns true only when
 *    the membership actually changed,
 *  - the layout re-resolves so the field becomes top-level again (no longer in
 *    its former container's dynamic_items),
 *  - this works for a deeply nested member (a container inside a container).
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { resolveGroupDynamicItems } from '../client/src/core/utils.js';
import {
  setStructureDeps,
  getColInGroup,
  setColInGroup,
  rebuildColumnsOrder,
} from '../client/src/views/structure.js';

setStructureDeps({
  isAttObject: (v) => !!v && typeof v === 'object' && Array.isArray(v.attribute_kind),
});
// Re-assert this file's module singletons before every test so another file's
// top-level setStructureDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setStructureDeps({
    isAttObject: (v) => !!v && typeof v === 'object' && Array.isArray(v.attribute_kind),
  });
});

/** Builds a minimal relation state from a columns object. */
function makeSt(columns) {
  const names = Object.keys(columns);
  const types = names.map((n) => {
    const c = columns[n];
    if (c && typeof c === 'object' && Array.isArray(c.attribute_kind)) {
      return c._active_kind || c.attribute_kind[0];
    }
    return typeof c === 'string' ? c : 'string';
  });
  const atts = names.map((n) => {
    const c = columns[n];
    return (c && typeof c === 'object' && Array.isArray(c.attribute_kind)) ? c : null;
  });
  return { columnNames: names, columnTypes: types, columnAtts: atts, relation: { columns } };
}

function container(kind) {
  return { attribute_kind: [kind], [kind]: { dynamic_items: [] } };
}
function attField(inGroup) {
  const a = { attribute_kind: ['string'] };
  if (inGroup) a.in_group = inGroup;
  return a;
}
function containerIn(kind, inGroup) {
  const c = { attribute_kind: [kind], [kind]: { dynamic_items: [] } };
  if (inGroup) c.in_group = inGroup;
  return c;
}

/** Returns the resolved dynamic_items list for a container column. */
function itemsOf(st, name) {
  const def = st.relation.columns[name];
  const kind = def._active_kind || def.attribute_kind[0];
  return def[kind].dynamic_items;
}

test('clearing membership sets in_group to "" and returns true only on change', () => {
  const st = makeSt({ grp: container('group'), a: attField('grp') });
  // First clear actually changes membership.
  assert.equal(setColInGroup(st, 'a', ''), true);
  assert.equal(st.relation.columns.a.in_group, '');
  assert.equal(getColInGroup(st, 'a'), '');
  // Second clear is a no-op: already top-level, so nothing changed.
  assert.equal(setColInGroup(st, 'a', ''), false);
  assert.equal(st.relation.columns.a.in_group, '');
});

test('clearing an already top-level att member reports no change', () => {
  const st = makeSt({ grp: container('group'), a: attField() });
  assert.equal(setColInGroup(st, 'a', ''), false);
  assert.equal(getColInGroup(st, 'a'), '');
});

test('re-resolve drops the field from its former container dynamic_items', () => {
  const st = makeSt({ grp: container('group'), a: attField('grp'), b: attField('grp') });
  // Sanity: both members resolve under the container first.
  resolveGroupDynamicItems(st);
  assert.deepEqual(itemsOf(st, 'grp'), ['a', 'b']);

  // Remove 'a' from the container and re-resolve the layout.
  assert.equal(setColInGroup(st, 'a', ''), true);
  resolveGroupDynamicItems(st);

  // 'a' is now top-level; only 'b' remains a member.
  assert.deepEqual(itemsOf(st, 'grp'), ['b']);
  assert.equal(getColInGroup(st, 'a'), '');
});

test('removing the last member leaves the container with no dynamic_items', () => {
  const st = makeSt({ grp: container('group'), only: attField('grp') });
  resolveGroupDynamicItems(st);
  assert.deepEqual(itemsOf(st, 'grp'), ['only']);

  assert.equal(setColInGroup(st, 'only', ''), true);
  resolveGroupDynamicItems(st);
  assert.deepEqual(itemsOf(st, 'grp'), []);
});

test('a deeply nested member can be pulled out to top-level and re-resolves', () => {
  // outer > inner (a container) > leaf (a field inside inner)
  const st = makeSt({
    outer: container('tabsheet'),
    inner: containerIn('accordion', 'outer'),
    leaf: attField('inner'),
  });
  resolveGroupDynamicItems(st);
  assert.deepEqual(itemsOf(st, 'outer'), ['inner']);
  assert.deepEqual(itemsOf(st, 'inner'), ['leaf']);

  // Pull the deeply nested leaf out of its inner container to top-level.
  assert.equal(setColInGroup(st, 'leaf', ''), true);
  resolveGroupDynamicItems(st);

  assert.equal(getColInGroup(st, 'leaf'), '');
  assert.deepEqual(itemsOf(st, 'inner'), []);
  // The inner container stays nested under outer; only the leaf moved out.
  assert.deepEqual(itemsOf(st, 'outer'), ['inner']);
  assert.equal(getColInGroup(st, 'inner'), 'outer');
});

test('undo restores a removed field\'s in_group membership and re-resolves', () => {
  // The unlink/drag-out paths offer an Undo affordance that restores the
  // field's previous in_group. Verify the round-trip using the same primitives
  // the undo handler relies on (setColInGroup back to the captured group).
  const st = makeSt({ grp: container('group'), a: attField('grp'), b: attField('grp') });
  resolveGroupDynamicItems(st);
  assert.deepEqual(itemsOf(st, 'grp'), ['a', 'b']);

  // Capture state before removal (as the handler does), then remove 'a'.
  const prevInGroup = getColInGroup(st, 'a');
  assert.equal(setColInGroup(st, 'a', ''), true);
  resolveGroupDynamicItems(st);
  assert.deepEqual(itemsOf(st, 'grp'), ['b']);
  assert.equal(getColInGroup(st, 'a'), '');

  // Undo: restore the captured membership and re-resolve.
  setColInGroup(st, 'a', prevInGroup);
  resolveGroupDynamicItems(st);
  assert.equal(getColInGroup(st, 'a'), 'grp');
  assert.deepEqual(itemsOf(st, 'grp'), ['a', 'b']);
});

test('undo restores the column order captured before a drag-out', () => {
  // Dragging a field out of a container also reorders columns. The undo handler
  // rebuilds the captured order, so the round-trip must end at the original
  // column sequence and membership.
  const st = makeSt({
    grp: container('group'),
    a: attField('grp'),
    b: attField('grp'),
    z: attField(),
  });
  const prevOrder = Object.keys(st.relation.columns);
  const prevInGroup = getColInGroup(st, 'a');

  // Simulate drag-out: clear membership and move 'a' to the end (after 'z').
  setColInGroup(st, 'a', '');
  const reordered = Object.keys(st.relation.columns).filter((n) => n !== 'a');
  reordered.push('a');
  rebuildColumnsOrder(st, reordered);
  assert.deepEqual(Object.keys(st.relation.columns), ['grp', 'b', 'z', 'a']);
  assert.equal(getColInGroup(st, 'a'), '');

  // Undo: restore membership and the original order.
  setColInGroup(st, 'a', prevInGroup);
  rebuildColumnsOrder(st, prevOrder);
  assert.deepEqual(Object.keys(st.relation.columns), ['grp', 'a', 'b', 'z']);
  assert.equal(getColInGroup(st, 'a'), 'grp');
});

test('a nested container itself can be removed from its parent container', () => {
  const st = makeSt({
    outer: container('group'),
    inner: containerIn('group', 'outer'),
    leaf: attField('inner'),
  });
  resolveGroupDynamicItems(st);
  assert.deepEqual(itemsOf(st, 'outer'), ['inner']);

  // Move the inner container (with its own leaf) out to top-level.
  assert.equal(setColInGroup(st, 'inner', ''), true);
  resolveGroupDynamicItems(st);

  assert.equal(getColInGroup(st, 'inner'), '');
  assert.deepEqual(itemsOf(st, 'outer'), []);
  // The leaf stays inside inner, which is now a top-level container.
  assert.deepEqual(itemsOf(st, 'inner'), ['leaf']);
});
