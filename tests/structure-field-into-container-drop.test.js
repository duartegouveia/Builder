/**
 * Unit tests for the field-into-container drop flow in
 * client/src/views/structure.js.
 *
 * The structure view's `performColumnDrop` (shared by pointer and touch drag)
 * is a DOM-bound inner function, but its decision logic is built entirely from
 * the exported pure helpers:
 *  - getColContainerKind: is the drop target a container?
 *  - getColInGroup: what container does the target belong to?
 *  - wouldCreateInGroupCycle: would the move nest a container in itself?
 *  - setColInGroup: assign/clear membership (promoting plain cols to atts)
 *  - lastMemberOf + rebuildColumnsOrder: place the moved column in order
 *
 * These tests replicate that exact composition (mirroring performColumnDrop)
 * and assert the observable outcomes for the three drop targets:
 *  1. drop onto a container -> join it, inserted after its last member
 *  2. drop onto a top-level field -> move out (membership cleared)
 *  3. drop that would create a cycle -> blocked, nothing changes
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  setStructureDeps,
  getColContainerKind,
  getColInGroup,
  wouldCreateInGroupCycle,
  setColInGroup,
  rebuildColumnsOrder,
  lastMemberOf,
} from '../client/src/views/structure.js';

setStructureDeps({
  isAttObject: (v) => !!v && typeof v === 'object' && Array.isArray(v.attribute_kind),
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

/**
 * Pure replica of performColumnDrop's logic (without DOM/render side-effects).
 * Returns { blocked, membershipChanged } and mutates `st` in place.
 */
function simulateDrop(st, fromName, toName) {
  const targetContainerKind = getColContainerKind(st, toName);
  let newInGroup;
  let dropIntoContainer;
  if (targetContainerKind) {
    newInGroup = toName;
    dropIntoContainer = true;
  } else {
    newInGroup = getColInGroup(st, toName);
    dropIntoContainer = false;
  }

  if (wouldCreateInGroupCycle(st, fromName, newInGroup)) {
    return { blocked: true, membershipChanged: false };
  }

  const membershipChanged = setColInGroup(st, fromName, newInGroup);

  const reordered = Object.keys(st.relation.columns).filter((n) => n !== fromName);
  let insertAt;
  if (dropIntoContainer) {
    const anchor = lastMemberOf(st, toName, fromName);
    const anchorPos = reordered.indexOf(anchor);
    insertAt = anchorPos >= 0 ? anchorPos + 1 : reordered.indexOf(toName) + 1;
  } else {
    const toPos = reordered.indexOf(toName);
    insertAt = toPos >= 0 ? toPos : reordered.length;
  }
  if (insertAt < 0) insertAt = reordered.length;
  reordered.splice(insertAt, 0, fromName);
  rebuildColumnsOrder(st, reordered);

  return { blocked: false, membershipChanged };
}

test('drop onto an empty container joins it and places the field right after the container', () => {
  const st = makeSt({
    grp: container('group'),
    other: attField(),
    free: attField(),
  });
  const res = simulateDrop(st, 'free', 'grp');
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
  const res = simulateDrop(st, 'tail', 'grp');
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
  const res = simulateDrop(st, 'free', 'm1');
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
  const res = simulateDrop(st, 'member', 'toplevel');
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
  const res = simulateDrop(st, 'c', 'a');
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
  const res = simulateDrop(st, 'outer', 'inner');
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
  const res = simulateDrop(st, 'outer', 'leaf');
  assert.equal(res.blocked, true);
  assert.equal(getColInGroup(st, 'outer'), '');
});

test('a container can be moved into a sibling container (no cycle)', () => {
  const st = makeSt({
    boxA: container('tabsheet'),
    boxB: container('accordion'),
    field: attField('boxB'),
  });
  const res = simulateDrop(st, 'boxA', 'boxB');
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
  const res = simulateDrop(st, 'plain', 'grp');
  assert.equal(res.blocked, false);
  assert.equal(res.membershipChanged, true);
  const promoted = st.relation.columns.plain;
  assert.equal(typeof promoted, 'object');
  assert.equal(promoted.attribute_kind[0], 'int');
  assert.equal(promoted.in_group, 'grp');
  assert.deepEqual(Object.keys(st.relation.columns), ['grp', 'plain']);
});
