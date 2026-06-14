/**
 * Unit tests for the container-membership helpers in
 * client/src/views/structure.js that back the drag-and-drop assignment of
 * fields into containers (group/tabsheet/accordion).
 *
 * These guard the pure logic used by the structure-view drop handler:
 *  - getColContainerKind: detect container columns
 *  - getColInGroup: read a column's current membership
 *  - wouldCreateInGroupCycle: prevent nesting a container inside itself/descendant
 *  - setColInGroup: assign membership, promoting plain columns to att objects
 *  - rebuildColumnsOrder / lastMemberOf: ordering within a container
 */

import test, { beforeEach } from 'node:test';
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

test('getColContainerKind detects all three container kinds and ignores plain fields', () => {
  const st = makeSt({
    tab: container('tabsheet'),
    acc: container('accordion'),
    grp: container('group'),
    plain: 'string',
    att: attField(),
  });
  assert.equal(getColContainerKind(st, 'tab'), 'tabsheet');
  assert.equal(getColContainerKind(st, 'acc'), 'accordion');
  assert.equal(getColContainerKind(st, 'grp'), 'group');
  assert.equal(getColContainerKind(st, 'plain'), null);
  assert.equal(getColContainerKind(st, 'att'), null);
  assert.equal(getColContainerKind(st, 'missing'), null);
});

test('getColInGroup reads membership; plain columns are always top-level', () => {
  const st = makeSt({ grp: container('group'), a: attField('grp'), p: 'string' });
  assert.equal(getColInGroup(st, 'a'), 'grp');
  assert.equal(getColInGroup(st, 'p'), '');
  assert.equal(getColInGroup(st, 'grp'), '');
});

test('wouldCreateInGroupCycle blocks self and descendant nesting', () => {
  const st = makeSt({
    outer: { attribute_kind: ['group'], group: {} },
    inner: { attribute_kind: ['group'], group: {}, in_group: 'outer' },
    leaf: attField('inner'),
  });
  assert.equal(wouldCreateInGroupCycle(st, 'outer', 'outer'), true);
  assert.equal(wouldCreateInGroupCycle(st, 'outer', 'inner'), true);
  assert.equal(wouldCreateInGroupCycle(st, 'inner', 'outer'), false);
  assert.equal(wouldCreateInGroupCycle(st, 'leaf', 'outer'), false);
});

test('setColInGroup assigns att membership and reports change', () => {
  const st = makeSt({ grp: container('group'), a: attField() });
  assert.equal(setColInGroup(st, 'a', 'grp'), true);
  assert.equal(st.relation.columns.a.in_group, 'grp');
  assert.equal(setColInGroup(st, 'a', 'grp'), false);
  assert.equal(setColInGroup(st, 'a', ''), true);
  assert.equal(st.relation.columns.a.in_group, '');
});

test('setColInGroup promotes a plain column to an att object when assigned', () => {
  const st = makeSt({ grp: container('group'), p: 'int' });
  assert.equal(setColInGroup(st, 'p', 'grp'), true);
  const promoted = st.relation.columns.p;
  assert.equal(typeof promoted, 'object');
  assert.ok(Array.isArray(promoted.attribute_kind));
  assert.equal(promoted.attribute_kind[0], 'int');
  assert.equal(promoted.in_group, 'grp');
});

test('setColInGroup leaves a plain top-level column untouched', () => {
  const st = makeSt({ p: 'string' });
  assert.equal(setColInGroup(st, 'p', ''), false);
  assert.equal(st.relation.columns.p, 'string');
});

test('lastMemberOf returns last member in order, excluding the moved column', () => {
  const st = makeSt({
    grp: container('group'),
    m1: attField('grp'),
    other: attField(),
    m2: attField('grp'),
  });
  assert.equal(lastMemberOf(st, 'grp', 'm1'), 'm2');
  assert.equal(lastMemberOf(st, 'grp', 'm2'), 'm1');
  const empty = makeSt({ grp: container('group'), x: attField() });
  assert.equal(lastMemberOf(empty, 'grp', 'x'), 'grp');
});

test('rebuildColumnsOrder reorders preserving definitions', () => {
  const st = makeSt({ a: 'string', b: 'int', c: 'boolean' });
  rebuildColumnsOrder(st, ['c', 'a', 'b']);
  assert.deepEqual(Object.keys(st.relation.columns), ['c', 'a', 'b']);
  assert.equal(st.relation.columns.b, 'int');
});
