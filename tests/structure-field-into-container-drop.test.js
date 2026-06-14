/**
 * Unit tests for the field-into-container drop flow in
 * client/src/views/structure.js.
 *
 * The structure view's `performColumnDrop` (shared by pointer and touch drag)
 * is a DOM-bound inner function, but its decision + reorder logic lives in the
 * exported, side-effect-free `computeColumnDrop`, which `performColumnDrop` calls
 * before doing its DOM/render work. It resolves the target membership, guards
 * against in-group cycles, assigns/clears membership, and reorders the columns.
 *
 * These tests call the real exported `computeColumnDrop` (the side-effect-free
 * core that `performColumnDrop` itself uses) and assert the observable outcomes
 * for the three drop targets:
 *  1. drop onto a container -> join it, inserted after its last member
 *  2. drop onto a top-level field -> move out (membership cleared)
 *  3. drop that would create a cycle -> blocked, nothing changes
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  setStructureDeps,
  computeColumnDrop,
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

test('drop onto an empty container joins it and places the field right after the container', () => {
  const st = makeSt({
    grp: container('group'),
    other: attField(),
    free: attField(),
  });
  const res = computeColumnDrop(st, 'free', 'grp');
  assert.equal(res.blocked, false);
  assert.equal(res.membershipChanged, true);
  assert.equal(getColInGroup(st, 'free'), 'grp');
  // Container had no members, so the field is inserted directly after it.
  assert.deepEqual(Object.keys(st.relation.columns), ['grp', 'free', 'other']);
});

test('drop onto a container with members inserts after the last member', () => {
  const st = makeSt({
    grp: container('group'),
    m1: attField('grp'),
    m2: attField('grp'),
    tail: attField(),
  });
  const res = computeColumnDrop(st, 'tail', 'grp');
  assert.equal(res.blocked, false);
  assert.equal(getColInGroup(st, 'tail'), 'grp');
  // Inserted after the last existing member (m2), not after the container head.
  assert.deepEqual(Object.keys(st.relation.columns), ['grp', 'm1', 'm2', 'tail']);
});

test('drop onto a member of a container joins that same container', () => {
  const st = makeSt({
    grp: container('group'),
    m1: attField('grp'),
    m2: attField('grp'),
    free: attField(),
  });
  const res = computeColumnDrop(st, 'free', 'm1');
  assert.equal(res.blocked, false);
  assert.equal(getColInGroup(st, 'free'), 'grp');
  // Dropping onto a member places the field at that member's position.
  assert.deepEqual(Object.keys(st.relation.columns), ['grp', 'free', 'm1', 'm2']);
});

test('drop onto a top-level field clears membership (moves the field out)', () => {
  const st = makeSt({
    grp: container('group'),
    member: attField('grp'),
    toplevel: attField(),
  });
  const res = computeColumnDrop(st, 'member', 'toplevel');
  assert.equal(res.blocked, false);
  assert.equal(res.membershipChanged, true);
  assert.equal(getColInGroup(st, 'member'), '');
  assert.deepEqual(Object.keys(st.relation.columns), ['grp', 'member', 'toplevel']);
});

test('dropping a plain top-level field onto another top-level field leaves it top-level', () => {
  const st = makeSt({
    a: attField(),
    b: attField(),
    c: attField(),
  });
  const res = computeColumnDrop(st, 'c', 'a');
  assert.equal(res.blocked, false);
  // Both already top-level: membership stays '' and nothing changes membership-wise.
  assert.equal(getColInGroup(st, 'c'), '');
  assert.equal(res.membershipChanged, false);
  // Reinserted at the target's position; no columns are lost.
  assert.deepEqual(Object.keys(st.relation.columns), ['c', 'a', 'b']);
});

test('cycle guard blocks nesting a container inside its own descendant', () => {
  const st = makeSt({
    outer: { attribute_kind: ['group'], group: { dynamic_items: [] } },
    inner: { attribute_kind: ['group'], group: { dynamic_items: [] }, in_group: 'outer' },
    leaf: attField('inner'),
  });
  const before = Object.keys(st.relation.columns);
  // Try to drop 'outer' into 'inner' (which is outer's own descendant).
  const res = computeColumnDrop(st, 'outer', 'inner');
  assert.equal(res.blocked, true);
  assert.equal(res.membershipChanged, false);
  // outer stays top-level and column order is untouched.
  assert.equal(getColInGroup(st, 'outer'), '');
  assert.deepEqual(Object.keys(st.relation.columns), before);
});

test('cycle guard blocks dropping a container onto a member of its own subtree', () => {
  const st = makeSt({
    outer: { attribute_kind: ['group'], group: { dynamic_items: [] } },
    inner: { attribute_kind: ['group'], group: { dynamic_items: [] }, in_group: 'outer' },
    leaf: attField('inner'),
  });
  // Dropping 'outer' onto 'leaf' resolves to newInGroup='inner' -> still a cycle.
  const res = computeColumnDrop(st, 'outer', 'leaf');
  assert.equal(res.blocked, true);
  assert.equal(getColInGroup(st, 'outer'), '');
});

test('a container can be moved into a sibling container (no cycle)', () => {
  const st = makeSt({
    boxA: container('tabsheet'),
    boxB: container('accordion'),
    field: attField('boxB'),
  });
  const res = computeColumnDrop(st, 'boxA', 'boxB');
  assert.equal(res.blocked, false);
  assert.equal(getColInGroup(st, 'boxA'), 'boxB');
  // Inserted after boxB's last existing member (field).
  assert.deepEqual(Object.keys(st.relation.columns), ['boxB', 'field', 'boxA']);
});

test('moving a plain (non-att) column into a container promotes it and assigns membership', () => {
  const st = makeSt({
    grp: container('group'),
    plain: 'int',
  });
  const res = computeColumnDrop(st, 'plain', 'grp');
  assert.equal(res.blocked, false);
  assert.equal(res.membershipChanged, true);
  const promoted = st.relation.columns.plain;
  assert.equal(typeof promoted, 'object');
  assert.equal(promoted.attribute_kind[0], 'int');
  assert.equal(promoted.in_group, 'grp');
  assert.deepEqual(Object.keys(st.relation.columns), ['grp', 'plain']);
});

test('undo of a move into a different container restores the previous in_group and order', () => {
  const st = makeSt({
    boxA: container('group'),
    member: attField('boxA'),
    boxB: container('group'),
    tail: attField(),
  });
  // Snapshot the state captured before the drop (as performColumnDrop does).
  const prevOrder = Object.keys(st.relation.columns);
  const prevInGroup = getColInGroup(st, 'member');
  assert.equal(prevInGroup, 'boxA');

  // Drag 'member' into a different container (boxB).
  const res = computeColumnDrop(st, 'member', 'boxB');
  assert.equal(res.blocked, false);
  assert.equal(res.membershipChanged, true);
  assert.equal(res.newInGroup, 'boxB');
  assert.equal(res.prevInGroup, 'boxA');
  assert.equal(getColInGroup(st, 'member'), 'boxB');
  assert.deepEqual(Object.keys(st.relation.columns), ['boxA', 'boxB', 'member', 'tail']);

  // Now perform the same restore the Undo action runs.
  setColInGroup(st, 'member', prevInGroup);
  rebuildColumnsOrder(st, prevOrder);
  assert.equal(getColInGroup(st, 'member'), 'boxA');
  assert.deepEqual(Object.keys(st.relation.columns), prevOrder);
});

test('undo of a pure reorder (no membership change) restores the previous column order', () => {
  const st = makeSt({
    a: attField(),
    b: attField(),
    c: attField(),
  });
  // Snapshot the order captured before the drop (as performColumnDrop does).
  const prevOrder = Object.keys(st.relation.columns);
  assert.deepEqual(prevOrder, ['a', 'b', 'c']);

  // Drag 'c' onto 'a': pure reorder, no membership change.
  const res = computeColumnDrop(st, 'c', 'a');
  assert.equal(res.blocked, false);
  assert.equal(res.membershipChanged, false);
  assert.deepEqual(Object.keys(st.relation.columns), ['c', 'a', 'b']);

  // Now perform the same restore the reorder Undo action runs.
  rebuildColumnsOrder(st, prevOrder);
  assert.deepEqual(Object.keys(st.relation.columns), prevOrder);
});

test('undo of a move from top-level into a container restores top-level membership', () => {
  const st = makeSt({
    grp: container('group'),
    free: attField(),
  });
  const prevOrder = Object.keys(st.relation.columns);
  const prevInGroup = getColInGroup(st, 'free');
  assert.equal(prevInGroup, '');

  const res = computeColumnDrop(st, 'free', 'grp');
  assert.equal(res.membershipChanged, true);
  assert.equal(getColInGroup(st, 'free'), 'grp');

  setColInGroup(st, 'free', prevInGroup);
  rebuildColumnsOrder(st, prevOrder);
  assert.equal(getColInGroup(st, 'free'), '');
  assert.deepEqual(Object.keys(st.relation.columns), prevOrder);
});
