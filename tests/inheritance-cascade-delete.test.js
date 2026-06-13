/**
 * Node harness for the IS-A cascade-delete path in
 * client/src/core/inheritance.js.
 *
 * IS-A creation mirrors a record into every ancestor entity, all sharing a
 * hidden `_instance_id`. When the child record is deleted we must keep the
 * ancestors in sync: either remove the matching ancestor rows (cascade delete)
 * or unlink them by clearing their `_instance_id` (detach). These tests lock in
 * `countLinkedAncestorRows` (used to decide whether to offer the choice) and
 * `cascadeDelete` (the actual cleanup), and assert no orphaned ancestor rows
 * survive a cascade delete.
 *
 * The data-layer functions take all collaborators via `setInheritanceDeps`, so
 * no DOM or jsdom is needed — a fake `all_entities` map is enough.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  setInheritanceDeps,
  getIsAChain,
  countLinkedAncestorRows,
  countLinkedTypeRows,
  cascadeDelete,
  cascadeRestore,
} from '../client/src/core/inheritance.js';

/** Builds an entity entry of the `{ relation: {...} }` shape the engine expects. */
function entity(name, columns, items, relOptions = {}) {
  return { relation: { name, columns, items, rel_options: relOptions } };
}

/** A column index helper mirroring the row layout. */
function col(extra = {}) { return { attribute_kind: ['string'], ...extra }; }

/**
 * Builds a fresh world: Student is_a Person is_a Agent.
 * Student row + matching ancestor rows all share instance id `iid-1`.
 * Person also has a standalone base row (no instance id) that must survive.
 */
function makeWorld() {
  const personCols = { id: col(), name: col(), _instance_id: col() };
  const agentCols = { id: col(), name: col(), _instance_id: col() };
  const studentCols = {
    id: col(), name: col(),
    is_a: { attribute_kind: ['string'], default_value: 'Person' },
    _instance_id: col(),
  };

  const entities = {
    Agent: entity('Agent', agentCols, [
      [-10, 'Alice', 'iid-1'],
      [-11, 'Standalone', null],
    ], { /* root: no show_is_a */ }),
    Person: entity('Person', personCols, [
      [-20, 'Alice', 'iid-1'],
      [-21, 'BasePerson', null],
    ], { show_is_a: true, is_a_column: 'is_a', /* Person is_a Agent */ }),
    Student: entity('Student', studentCols, [
      [-30, 'Alice', 'Person', 'iid-1'],
    ], { show_is_a: true, is_a_column: 'is_a' }),
  };
  // Person is_a Agent — give Person an is_a column too.
  entities.Person.relation.columns = {
    id: col(), name: col(),
    is_a: { attribute_kind: ['string'], default_value: 'Agent' },
    _instance_id: col(),
  };
  // Re-shape Person rows to include the is_a column (id, name, is_a, _instance_id).
  entities.Person.relation.items = [
    [-20, 'Alice', 'Agent', 'iid-1'],
    [-21, 'BasePerson', 'Agent', null],
  ];

  setInheritanceDeps({ all_entities: entities });
  return entities;
}

/* --------------------------------- chain ---------------------------------- */

test('getIsAChain: walks Student → Person → Agent', () => {
  makeWorld();
  assert.deepEqual(getIsAChain('Student'), ['Person', 'Agent']);
});

/* -------------------------- countLinkedAncestorRows ----------------------- */

test('countLinkedAncestorRows: counts every ancestor row sharing the instance id', () => {
  makeWorld();
  const info = countLinkedAncestorRows('iid-1', 'Student');
  assert.equal(info.total, 2);
  assert.deepEqual(info.byEntity, [
    { entity: 'Person', count: 1 },
    { entity: 'Agent', count: 1 },
  ]);
});

test('countLinkedAncestorRows: returns zero for a missing/blank instance id', () => {
  makeWorld();
  assert.equal(countLinkedAncestorRows('', 'Student').total, 0);
  assert.equal(countLinkedAncestorRows('nope', 'Student').total, 0);
});

/* ------------------------------ cascadeDelete ----------------------------- */

test('cascadeDelete (delete): removes ancestor rows and leaves no orphans', () => {
  const entities = makeWorld();
  const res = cascadeDelete(null, 'iid-1', 'Student', 'delete');
  assert.equal(res.deleted, 2);
  assert.equal(res.detached, 0);

  // The linked ancestor rows are gone; the standalone/base rows survive.
  const personIds = entities.Person.relation.items.map(r => r[3]);
  const agentIds = entities.Agent.relation.items.map(r => r[2]);
  assert.ok(!personIds.includes('iid-1'), 'Person iid-1 removed');
  assert.ok(!agentIds.includes('iid-1'), 'Agent iid-1 removed');
  assert.equal(entities.Person.relation.items.length, 1);
  assert.equal(entities.Agent.relation.items.length, 1);

  // No orphaned _instance_id remains anywhere in the ancestor chain.
  assert.equal(countLinkedAncestorRows('iid-1', 'Student').total, 0);
});

test('cascadeDelete (detach): keeps ancestor rows but clears their instance id', () => {
  const entities = makeWorld();
  const res = cascadeDelete(null, 'iid-1', 'Student', 'detach');
  assert.equal(res.detached, 2);
  assert.equal(res.deleted, 0);

  // Rows are still present (none removed)...
  assert.equal(entities.Person.relation.items.length, 2);
  assert.equal(entities.Agent.relation.items.length, 2);
  // ...but their _instance_id is now null, so nothing is linked anymore.
  assert.equal(countLinkedAncestorRows('iid-1', 'Student').total, 0);
});

test('cascadeDelete: no-op for a blank instance id', () => {
  const entities = makeWorld();
  const res = cascadeDelete(null, '', 'Student', 'delete');
  assert.equal(res.deleted, 0);
  assert.equal(entities.Person.relation.items.length, 2);
  assert.equal(entities.Agent.relation.items.length, 2);
});

test('cascadeDelete: only touches the is_a ancestor chain, not unrelated entities', () => {
  const entities = makeWorld();
  // An unrelated entity that happens to reuse the same instance id must be untouched.
  entities.Unrelated = entity('Unrelated',
    { id: col(), _instance_id: col() },
    [[-99, 'iid-1']], {});
  setInheritanceDeps({ all_entities: entities });

  cascadeDelete(null, 'iid-1', 'Student', 'delete');
  assert.equal(entities.Unrelated.relation.items.length, 1, 'unrelated entity untouched');
  assert.equal(entities.Unrelated.relation.items[0][1], 'iid-1');
});

/* ------------------------------- mixin world ------------------------------ */

/**
 * Builds a world where a record can also gain a *mixin* type (can_be):
 *   Person is_a Agent, and Employee is_a Person (so Employee is a can_be
 *   descendant of Person — a valid mixin target for a Person instance).
 *
 * The Person "Alice" record (iid-1) is mirrored into its ancestor Agent and has
 * a mixin row in Employee, all sharing iid-1. Standalone/base rows (no instance
 * id) and unrelated employees must survive a cascade delete.
 */
function makeMixinWorld() {
  const entities = {
    Agent: entity('Agent',
      { id: col(), name: col(), _instance_id: col() },
      [[-10, 'Alice', 'iid-1'], [-11, 'Standalone', null]],
      { /* root: no show_is_a */ }),
    Person: entity('Person',
      {
        id: col(), name: col(),
        is_a: { attribute_kind: ['string'], default_value: 'Agent' },
        _instance_id: col(),
      },
      [[-20, 'Alice', 'Agent', 'iid-1'], [-21, 'BasePerson', 'Agent', null]],
      { show_is_a: true, is_a_column: 'is_a' }),
    Employee: entity('Employee',
      {
        id: col(), name: col(),
        is_a: { attribute_kind: ['string'], default_value: 'Person' },
        _instance_id: col(),
      },
      [[-40, 'Alice', 'Person', 'iid-1'], [-41, 'OtherEmployee', 'Person', null]],
      { show_is_a: true, is_a_column: 'is_a' }),
  };
  setInheritanceDeps({ all_entities: entities });
  return entities;
}

/* -------------------------- countLinkedTypeRows --------------------------- */

test('countLinkedTypeRows: counts ancestor AND mixin rows sharing the instance id', () => {
  makeMixinWorld();
  const info = countLinkedTypeRows('iid-1', 'Person');
  assert.equal(info.total, 2);
  assert.deepEqual(info.byEntity, [
    { entity: 'Agent', count: 1 },     // is_a ancestor
    { entity: 'Employee', count: 1 },  // can_be mixin
  ]);
});

test('countLinkedTypeRows: ancestor-only world still reports just the ancestors', () => {
  makeWorld();
  const info = countLinkedTypeRows('iid-1', 'Student');
  assert.equal(info.total, 2);
  assert.deepEqual(info.byEntity, [
    { entity: 'Person', count: 1 },
    { entity: 'Agent', count: 1 },
  ]);
});

/* ----------------------- cascadeDelete with mixins ------------------------ */

test('cascadeDelete (delete): removes mixin rows too, leaving no orphans', () => {
  const entities = makeMixinWorld();
  const res = cascadeDelete(null, 'iid-1', 'Person', 'delete');
  assert.equal(res.deleted, 2);
  assert.equal(res.detached, 0);

  // The mixin Employee row for iid-1 is gone; the unrelated employee survives.
  const employeeIds = entities.Employee.relation.items.map(r => r[3]);
  assert.ok(!employeeIds.includes('iid-1'), 'Employee mixin row removed');
  assert.equal(entities.Employee.relation.items.length, 1);

  // The ancestor Agent row is gone too; standalone survives.
  const agentIds = entities.Agent.relation.items.map(r => r[2]);
  assert.ok(!agentIds.includes('iid-1'), 'Agent ancestor row removed');
  assert.equal(entities.Agent.relation.items.length, 1);

  // No orphaned _instance_id remains in any linked (ancestor or mixin) entity.
  assert.equal(countLinkedTypeRows('iid-1', 'Person').total, 0);
});

test('cascadeDelete (detach): keeps mixin rows but clears their instance id', () => {
  const entities = makeMixinWorld();
  const res = cascadeDelete(null, 'iid-1', 'Person', 'detach');
  assert.equal(res.detached, 2);
  assert.equal(res.deleted, 0);

  // Rows are still present (none removed)...
  assert.equal(entities.Employee.relation.items.length, 2);
  assert.equal(entities.Agent.relation.items.length, 2);
  // ...but their _instance_id is now null, so nothing is linked anymore.
  assert.equal(countLinkedTypeRows('iid-1', 'Person').total, 0);
});

test('cascadeDelete: mixin cleanup ignores unrelated entities reusing the id', () => {
  const entities = makeMixinWorld();
  entities.Unrelated = entity('Unrelated',
    { id: col(), _instance_id: col() },
    [[-99, 'iid-1']], {});
  setInheritanceDeps({ all_entities: entities });

  cascadeDelete(null, 'iid-1', 'Person', 'delete');
  assert.equal(entities.Unrelated.relation.items.length, 1, 'unrelated entity untouched');
  assert.equal(entities.Unrelated.relation.items[0][1], 'iid-1');
});

/* ------------------------------ cascadeRestore ---------------------------- */

test('cascadeDelete returns a restore payload that reverses a cascade delete', () => {
  const entities = makeWorld();
  const before = {
    person: entities.Person.relation.items.map(r => [...r]),
    agent: entities.Agent.relation.items.map(r => [...r]),
  };

  const res = cascadeDelete(null, 'iid-1', 'Student', 'delete');
  assert.equal(res.deleted, 2);
  assert.ok(Array.isArray(res.restore) && res.restore.length === 2, 'restore payload present');

  // Undo: restore brings back exactly the removed ancestor rows at their slots.
  const summary = cascadeRestore(res.restore);
  assert.equal(summary.restored, 2);
  assert.equal(summary.reattached, 0);
  assert.deepEqual(entities.Person.relation.items, before.person);
  assert.deepEqual(entities.Agent.relation.items, before.agent);
  // The IS-A links are whole again.
  assert.equal(countLinkedAncestorRows('iid-1', 'Student').total, 2);
});

test('cascadeRestore re-inserts ancestor rows at their original positions', () => {
  const entities = makeWorld();
  // Put the linked row in the middle so position matters.
  entities.Person.relation.items = [
    [-19, 'First', 'Agent', null],
    [-20, 'Alice', 'Agent', 'iid-1'],
    [-21, 'BasePerson', 'Agent', null],
  ];
  setInheritanceDeps({ all_entities: entities });

  const res = cascadeDelete(null, 'iid-1', 'Student', 'delete');
  cascadeRestore(res.restore);

  // Alice lands back in the middle (index 1), not appended at the end.
  assert.equal(entities.Person.relation.items[1][1], 'Alice');
  assert.equal(entities.Person.relation.items.length, 3);
});

test('cascadeDelete (detach) returns a restore payload that re-attaches instance ids', () => {
  const entities = makeWorld();
  const res = cascadeDelete(null, 'iid-1', 'Student', 'detach');
  assert.equal(res.detached, 2);
  assert.equal(countLinkedAncestorRows('iid-1', 'Student').total, 0);

  const summary = cascadeRestore(res.restore);
  assert.equal(summary.reattached, 2);
  assert.equal(summary.restored, 0);
  // The cleared instance ids are restored, so the links are whole again.
  assert.equal(countLinkedAncestorRows('iid-1', 'Student').total, 2);
});

test('cascadeRestore restores mixin rows removed by a cascade delete', () => {
  const entities = makeMixinWorld();
  const res = cascadeDelete(null, 'iid-1', 'Person', 'delete');
  assert.equal(res.deleted, 2);

  cascadeRestore(res.restore);
  // Both the ancestor (Agent) and mixin (Employee) rows are back.
  assert.equal(countLinkedTypeRows('iid-1', 'Person').total, 2);
  assert.equal(entities.Agent.relation.items.length, 2);
  assert.equal(entities.Employee.relation.items.length, 2);
});

test('cascadeRestore is a safe no-op for empty/invalid payloads', () => {
  makeWorld();
  assert.deepEqual(cascadeRestore(undefined), { restored: 0, reattached: 0 });
  assert.deepEqual(cascadeRestore([]), { restored: 0, reattached: 0 });
  assert.deepEqual(cascadeRestore([{ entity: 'Missing', mode: 'delete', rows: [] }]),
    { restored: 0, reattached: 0 });
});
