/**
 * Unit tests for the bundle (composite) path of the demo data generator in
 * client/src/core/demo.js.
 *
 * These lock in the shape and per-member typing of `generateDemoDataForEntity`
 * for bundle columns: a uniform nested object keyed by member name, number/int/
 * float members emitted as RAW scalars (not the wrapped {input,value,error}
 * object the number generator otherwise returns — the regression that motivated
 * this suite), string/textarea members as strings, booleans as booleans, nested
 * bundles recursing into their own nested objects, and per-column `skip`
 * overrides leaving the cell explicitly empty (null).
 *
 * The real introspection helpers (`resolveColumnKind`, `isAttObject`, `getAtt`)
 * are wired in via `setDemoDeps` so the test exercises the same dependency path
 * the Relation Builder uses at runtime.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  setDemoDeps,
  generateDemoDataForEntity
} from '../client/src/core/demo.js';

import {
  resolveColumnKind,
  isAttObject,
  getAtt,
  isMultiType,
  getMultiBaseType
} from '../client/src/core/column-introspection.js';

setDemoDeps({
  resolveColumnKind,
  isAttObject,
  getAtt,
  isMultiType,
  getMultiBaseType,
  isAuditAtt: () => false,
  getAuditKind: () => null,
  getColumnOptions: () => ({})
});

/** Builds a bundle attribute object from a list of member descriptors. */
function bundleAtt(members) {
  return { attribute_kind: ['bundle'], bundle: { members } };
}

/** Builds a member descriptor for a leaf (scalar) bundle member. */
function member(name, kind) {
  return { name, attribute_kind: [kind] };
}

/**
 * Builds a relation state with an id column plus one bundle column named
 * `profile`. `columnAtts` mirrors `columns` by index so `getAtt` resolves the
 * att object the same way the Relation Builder does.
 */
function makeState(members) {
  const att = bundleAtt(members);
  return {
    relation: {
      columns: { id: 'id', profile: att },
      items: []
    },
    columnAtts: [null, att]
  };
}

/** Convenience: generate one row and return its bundle cell (column index 1). */
function generateBundleCell(members, columnConfig) {
  const st = makeState(members);
  const rows = generateDemoDataForEntity(st, 1, columnConfig);
  assert.equal(rows.length, 1, 'one row generated');
  return rows[0][1];
}

/* --------------------- uniform nested object shape ------------------------ */

test('bundle cell is a plain object keyed by member name', () => {
  const members = [
    member('first', 'string'),
    member('age', 'int'),
    member('active', 'boolean')
  ];
  const cell = generateBundleCell(members);

  assert.ok(cell && typeof cell === 'object' && !Array.isArray(cell),
    'cell is a non-array object');
  assert.deepEqual(Object.keys(cell).sort(), ['active', 'age', 'first'],
    'keys exactly match member names');
});

test('every generated row carries the same bundle key set', () => {
  const members = [
    member('label', 'string'),
    member('count', 'number')
  ];
  const st = makeState(members);
  const rows = generateDemoDataForEntity(st, 5);

  assert.equal(rows.length, 5);
  for (const row of rows) {
    const cell = row[1];
    assert.ok(cell && typeof cell === 'object' && !Array.isArray(cell));
    assert.deepEqual(Object.keys(cell).sort(), ['count', 'label']);
  }
});

/* --------------------- per-member scalar typing --------------------------- */

test('number/int/float members are raw scalars, not wrapped objects', () => {
  const members = [
    member('qty', 'number'),
    member('whole', 'int'),
    member('precise', 'float')
  ];
  const cell = generateBundleCell(members);

  for (const key of ['qty', 'whole', 'precise']) {
    assert.equal(typeof cell[key], 'number', `${key} is a raw number`);
    assert.ok(!Number.isNaN(cell[key]), `${key} is not NaN`);
    assert.ok(cell[key] === null || typeof cell[key] !== 'object',
      `${key} is not a wrapped {input,value,error} object`);
  }
});

test('string and textarea members are strings', () => {
  const members = [
    member('title', 'string'),
    member('notes', 'textarea')
  ];
  const cell = generateBundleCell(members);

  assert.equal(typeof cell.title, 'string');
  assert.ok(cell.title.length > 0, 'string member is non-empty');
  assert.equal(typeof cell.notes, 'string');
  assert.ok(cell.notes.length > 0, 'textarea member is non-empty');
});

test('boolean members are booleans', () => {
  const members = [member('enabled', 'boolean')];
  // Generate several to guard against a single coincidental type match.
  const st = makeState(members);
  const rows = generateDemoDataForEntity(st, 10);
  for (const row of rows) {
    assert.equal(typeof row[1].enabled, 'boolean');
  }
});

/* --------------------- nested bundle recursion ---------------------------- */

test('nested bundle members recurse into their own nested object', () => {
  const members = [
    member('name', 'string'),
    {
      name: 'address',
      attribute_kind: ['bundle'],
      members: [
        member('street', 'string'),
        member('zip', 'int')
      ]
    }
  ];
  const cell = generateBundleCell(members);

  assert.equal(typeof cell.name, 'string');
  assert.ok(cell.address && typeof cell.address === 'object' && !Array.isArray(cell.address),
    'nested bundle is a nested object');
  assert.deepEqual(Object.keys(cell.address).sort(), ['street', 'zip'],
    'nested bundle keyed by its own member names');
  assert.equal(typeof cell.address.street, 'string');
  assert.equal(typeof cell.address.zip, 'number',
    'nested int member is a raw scalar');
});

test('deeply nested bundles recurse to all levels', () => {
  const members = [
    {
      name: 'level1',
      attribute_kind: ['bundle'],
      members: [
        {
          name: 'level2',
          attribute_kind: ['bundle'],
          members: [member('leaf', 'number')]
        }
      ]
    }
  ];
  const cell = generateBundleCell(members);

  assert.ok(cell.level1 && typeof cell.level1 === 'object');
  assert.ok(cell.level1.level2 && typeof cell.level1.level2 === 'object');
  assert.equal(typeof cell.level1.level2.leaf, 'number',
    'deepest leaf number member is a raw scalar');
});

/* --------------------- per-column skip override -------------------------- */

test('per-column skip override leaves the bundle cell empty', () => {
  const members = [
    member('first', 'string'),
    member('age', 'int')
  ];
  const cell = generateBundleCell(members, { profile: { skip: true } });
  assert.equal(cell, null, 'skipped bundle column is null');
});

test('without a skip override the bundle cell is populated', () => {
  const members = [member('first', 'string')];
  const cell = generateBundleCell(members, { profile: {} });
  assert.ok(cell && typeof cell === 'object',
    'unskipped bundle column is generated');
});

/* --------------- pointer/association members resolve refs ---------------- */

/** Base deps shared by the reference tests (no reference resolution wired). */
const BASE_DEPS = {
  resolveColumnKind,
  isAttObject,
  getAtt,
  isMultiType,
  getMultiBaseType,
  isAuditAtt: () => false,
  getAuditKind: () => null,
  getColumnOptions: () => ({})
};

/** Restores the module deps to the baseline used by the rest of this suite. */
function restoreBaseDeps() {
  setDemoDeps(BASE_DEPS);
}

test('pointer member resolves to a real loaded record when available', () => {
  setDemoDeps(Object.assign({}, BASE_DEPS, {
    all_entities: {
      Company: {
        columns: { id: 'id', name: 'string' },
        items: [['7', 'Acme'], ['9', 'Globex']]
      }
    },
    getPointerConfig: () => ({
      cardinality_min: 1,
      cardinality_max: 1,
      targets: [{ target_entity: 'Company' }]
    })
  }));

  try {
    const members = [
      member('label', 'string'),
      { name: 'company', attribute_kind: ['pointer'] }
    ];
    const cell = generateBundleCell(members);

    assert.ok(cell.company && typeof cell.company === 'object',
      'pointer member is a nested relation object');
    assert.ok(Array.isArray(cell.company.items) && cell.company.items.length >= 1,
      'pointer member references at least one record');
    const [, entity, fk] = cell.company.items[0];
    assert.equal(entity, 'Company', 'reference points at the configured entity');
    assert.ok(['7', '9'].includes(fk), 'reference foreign key is a real loaded id');
  } finally {
    restoreBaseDeps();
  }
});

test('association member resolves to a real loaded record when available', () => {
  setDemoDeps(Object.assign({}, BASE_DEPS, {
    all_entities: {
      Person: {
        columns: { id: 'id', name: 'string' },
        items: [['3', 'Ana']]
      }
    },
    getAssociationConfig: () => ({
      cardinality_min: 1,
      cardinality_max: 1,
      counterparts: [{ counterpart_entity: 'Person', counterpart_association_att: 'projects' }]
    })
  }));

  try {
    const members = [{ name: 'owner', attribute_kind: ['association'] }];
    const cell = generateBundleCell(members);

    assert.ok(cell.owner && typeof cell.owner === 'object',
      'association member is a nested relation object');
    assert.ok(Array.isArray(cell.owner.items) && cell.owner.items.length >= 1,
      'association member references at least one record');
    const row = cell.owner.items[0];
    assert.ok(row.includes('Person'), 'reference points at the configured entity');
    assert.ok(row.includes('3'), 'reference foreign key is a real loaded id');
  } finally {
    restoreBaseDeps();
  }
});

test('pointer member falls back to empty when no records are resolvable', () => {
  setDemoDeps(Object.assign({}, BASE_DEPS, {
    all_entities: {
      Company: { columns: { id: 'id', name: 'string' }, items: [] }
    },
    getPointerConfig: () => ({
      cardinality_min: 0,
      cardinality_max: 1,
      targets: [{ target_entity: 'Company' }]
    })
  }));

  try {
    const members = [
      member('label', 'string'),
      { name: 'company', attribute_kind: ['pointer'] }
    ];
    const cell = generateBundleCell(members);

    assert.equal(cell.company, null,
      'pointer member is empty when no target records exist');
    assert.equal(typeof cell.label, 'string',
      'sibling scalar members still generate normally');
  } finally {
    restoreBaseDeps();
  }
});
