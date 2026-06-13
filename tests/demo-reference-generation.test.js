/**
 * Unit tests for the pointer/association ("reference") path of the demo data
 * generator in client/src/core/demo.js
 * (generateReferenceCellValue, collectReferenceCandidates, pickReferenceCount,
 * referenceHasResolvableTargets).
 *
 * These lock in how reference cells are built:
 *   - a reference is generated only when its configured target/counterpart entity
 *     has loaded records; otherwise the cell is left explicitly null,
 *   - the number of generated links honors the configured cardinality_min /
 *     cardinality_max bounds, clamped to the number of resolvable candidates,
 *   - links are distinct (sampled without replacement) and every foreign key
 *     points at a real loaded record id,
 *   - pointer cells use positive auto-increment ids while association cells use
 *     the negative-id (local/unsaved) convention.
 *
 * Three entry points exercise the same reference helpers:
 *   - Top-level pointer columns flow through `generateDemoDataForEntity` directly
 *     (resolveColumnKind keeps `pointer` as its own kind).
 *   - Association columns resolve to the internal `relation` kind via ATT_KIND_MAP,
 *     so a *top-level* association column never resolves to the literal
 *     `association`. The demo generator detects it structurally instead, via
 *     `resolveReferenceKind` (kind `relation` + `isAssociationAtt(att)` →
 *     `association`), so top-level association columns are generated as references
 *     just like pointers.
 *   - The same association branch is also reachable through a bundle member, whose
 *     kind is read straight from `attribute_kind` (no structural detection needed).
 *
 * The reference resolution deps (`getPointerConfig`, `getAssociationConfig`,
 * `isAssociationAtt`, `all_entities`) are injected via `setDemoDeps`, mirroring the
 * pattern in tests/demo-bundle-generation.test.js, so the same dependency path the
 * Relation Builder uses at runtime is exercised here.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  setDemoDeps,
  generateDemoDataForEntity,
  getColumnGenerationInfo
} from '../client/src/core/demo.js';

import {
  resolveColumnKind,
  isAttObject,
  getAtt,
  isMultiType,
  getMultiBaseType
} from '../client/src/core/column-introspection.js';

/** Base introspection deps shared by every test (no reference resolution wired). */
const BASE_DEPS = {
  resolveColumnKind,
  isAttObject,
  getAtt,
  isMultiType,
  getMultiBaseType,
  isAuditAtt: () => false,
  getAuditKind: () => null,
  getColumnOptions: () => ({}),
  // Mirrors core/associations.js isAssociationAtt and the runtime setDemoDeps
  // wiring, so a top-level association column (resolved kind `relation`) is
  // detected structurally and generated as a reference instead of skipped.
  isAssociationAtt: (att) =>
    !!(att && Array.isArray(att.attribute_kind) && att.attribute_kind.includes('association'))
};

/** Installs the base deps plus any reference-resolution overrides for one test. */
function withDeps(overrides) {
  setDemoDeps(Object.assign({}, BASE_DEPS, overrides));
}

/** Restores the deps to the baseline (no reference resolution). */
function restoreBaseDeps() {
  setDemoDeps(BASE_DEPS);
}

/** Builds a loaded-entity registry value whose records carry `ids` (id is column 0). */
function entityWithIds(ids) {
  return {
    columns: { id: 'id', name: 'string' },
    items: ids.map((id) => [String(id), 'name-' + id])
  };
}

/* =========================== pointer (top-level) ========================== */

/** Builds a relation state with an id column plus one pointer column named `ref`. */
function makePointerState() {
  const att = { attribute_kind: ['pointer'] };
  return {
    relation: { columns: { id: 'id', ref: att }, items: [] },
    columnAtts: [null, att]
  };
}

/** Generate one row and return its pointer cell (column index 1). */
function generatePointerCell() {
  const rows = generateDemoDataForEntity(makePointerState(), 1);
  assert.equal(rows.length, 1, 'one row generated');
  return rows[0][1];
}

test('pointer column is populated when target entity has loaded records', () => {
  withDeps({
    all_entities: { Company: entityWithIds(['7', '9']) },
    getPointerConfig: () => ({ cardinality_min: 1, cardinality_max: 1, targets: [{ target_entity: 'Company' }] })
  });
  try {
    const cell = generatePointerCell();
    assert.ok(cell && typeof cell === 'object', 'pointer cell is a nested relation object');
    assert.ok(Array.isArray(cell.items) && cell.items.length >= 1, 'has at least one reference');
    const [, entity, fk] = cell.items[0];
    assert.equal(entity, 'Company', 'reference points at the configured entity');
    assert.ok(['7', '9'].includes(fk), 'foreign key is a real loaded id');
  } finally {
    restoreBaseDeps();
  }
});

test('pointer column is null when target entity has no loaded records', () => {
  withDeps({
    all_entities: { Company: entityWithIds([]) },
    getPointerConfig: () => ({ cardinality_min: 0, cardinality_max: 1, targets: [{ target_entity: 'Company' }] })
  });
  try {
    assert.equal(generatePointerCell(), null, 'no records → cell left null');
  } finally {
    restoreBaseDeps();
  }
});

test('pointer column is null when the target entity is not loaded at all', () => {
  withDeps({
    all_entities: {},
    getPointerConfig: () => ({ cardinality_min: 1, cardinality_max: 1, targets: [{ target_entity: 'Missing' }] })
  });
  try {
    assert.equal(generatePointerCell(), null, 'absent entity → cell left null');
  } finally {
    restoreBaseDeps();
  }
});

test('pointer column is null when no pointer config is available', () => {
  withDeps({
    all_entities: { Company: entityWithIds(['1']) },
    getPointerConfig: () => null
  });
  try {
    assert.equal(generatePointerCell(), null, 'no config → cell left null');
  } finally {
    restoreBaseDeps();
  }
});

test('pointer reference count stays within cardinality_min/cardinality_max bounds', () => {
  withDeps({
    all_entities: { Company: entityWithIds(['1', '2', '3', '4', '5']) },
    getPointerConfig: () => ({ cardinality_min: 2, cardinality_max: 3, targets: [{ target_entity: 'Company' }] })
  });
  try {
    const rows = generateDemoDataForEntity(makePointerState(), 60);
    for (const row of rows) {
      const cell = row[1];
      assert.ok(cell && Array.isArray(cell.items), 'each cell is a populated relation');
      assert.ok(cell.items.length >= 2 && cell.items.length <= 3,
        `count ${cell.items.length} within [2,3]`);
    }
  } finally {
    restoreBaseDeps();
  }
});

test('pointer cardinality_min is clamped down to the available candidate count', () => {
  withDeps({
    all_entities: { Company: entityWithIds(['1', '2']) },
    getPointerConfig: () => ({ cardinality_min: 5, cardinality_max: 5, targets: [{ target_entity: 'Company' }] })
  });
  try {
    const rows = generateDemoDataForEntity(makePointerState(), 30);
    for (const row of rows) {
      assert.equal(row[1].items.length, 2, 'count clamped to the 2 available candidates');
    }
  } finally {
    restoreBaseDeps();
  }
});

test('pointer unbounded cardinality_max defaults to at most 3 links', () => {
  withDeps({
    all_entities: { Company: entityWithIds(['1', '2', '3', '4', '5', '6']) },
    getPointerConfig: () => ({ cardinality_min: 1, cardinality_max: null, targets: [{ target_entity: 'Company' }] })
  });
  try {
    const rows = generateDemoDataForEntity(makePointerState(), 60);
    for (const row of rows) {
      const len = row[1].items.length;
      assert.ok(len >= 1 && len <= 3, `unbounded count ${len} within [1,3]`);
    }
  } finally {
    restoreBaseDeps();
  }
});

test('pointer references are distinct real loaded ids (no duplicate links per cell)', () => {
  withDeps({
    all_entities: { Company: entityWithIds(['1', '2', '3', '4', '5']) },
    getPointerConfig: () => ({ cardinality_min: 3, cardinality_max: 3, targets: [{ target_entity: 'Company' }] })
  });
  try {
    const rows = generateDemoDataForEntity(makePointerState(), 40);
    for (const row of rows) {
      const fks = row[1].items.map((it) => it[2]);
      assert.equal(new Set(fks).size, fks.length, 'no duplicate foreign keys in a cell');
      for (const fk of fks) assert.ok(['1', '2', '3', '4', '5'].includes(fk), 'fk is a real loaded id');
    }
  } finally {
    restoreBaseDeps();
  }
});

test('pointer items use positive auto-increment ids', () => {
  withDeps({
    all_entities: { Company: entityWithIds(['10', '20', '30']) },
    getPointerConfig: () => ({ cardinality_min: 3, cardinality_max: 3, targets: [{ target_entity: 'Company' }] })
  });
  try {
    for (const it of generatePointerCell().items) assert.ok(Number(it[0]) > 0, 'pointer row id is positive');
  } finally {
    restoreBaseDeps();
  }
});

test('a pointer column with multiple targets pulls foreign keys from every loaded entity', () => {
  withDeps({
    all_entities: { Company: entityWithIds(['1']), Vendor: entityWithIds(['2']) },
    getPointerConfig: () => ({
      cardinality_min: 2,
      cardinality_max: 2,
      targets: [{ target_entity: 'Company' }, { target_entity: 'Vendor' }]
    })
  });
  try {
    const cell = generatePointerCell();
    const entities = new Set(cell.items.map((it) => it[1]));
    assert.deepEqual([...entities].sort(), ['Company', 'Vendor'],
      'both configured target entities are referenced');
  } finally {
    restoreBaseDeps();
  }
});

/* ===================== association (bundle-member route) ================== */
/*
 * `association` resolves to the internal `relation` kind. Through a bundle member
 * its kind is read straight from attribute_kind (no structural detection), so
 * these tests exercise the association branch via that route. The top-level
 * association route (structural detection via isAssociationAtt) is covered further
 * below.
 */

/** Builds a relation state with a bundle column `profile` holding one association member. */
function makeAssocBundleState() {
  const member = { name: 'owner', attribute_kind: ['association'] };
  const att = { attribute_kind: ['bundle'], bundle: { members: [member] } };
  return {
    relation: { columns: { id: 'id', profile: att }, items: [] },
    columnAtts: [null, att]
  };
}

/** Generate one row and return its association member cell. */
function generateAssocCell() {
  const rows = generateDemoDataForEntity(makeAssocBundleState(), 1);
  assert.equal(rows.length, 1, 'one row generated');
  return rows[0][1].owner;
}

test('association member is populated when counterpart entity has loaded records', () => {
  withDeps({
    all_entities: { Person: entityWithIds(['3']) },
    getAssociationConfig: () => ({
      cardinality_min: 1,
      cardinality_max: 1,
      counterparts: [{ counterpart_entity: 'Person', counterpart_association_att: 'projects' }]
    })
  });
  try {
    const cell = generateAssocCell();
    assert.ok(cell && typeof cell === 'object', 'association cell is a nested relation object');
    assert.ok(Array.isArray(cell.items) && cell.items.length >= 1, 'has at least one reference');
    const row = cell.items[0];
    assert.ok(row.includes('Person'), 'reference points at the configured entity');
    assert.ok(row.includes('3'), 'foreign key is a real loaded id');
  } finally {
    restoreBaseDeps();
  }
});

test('association member is null when the counterpart entity has no loaded records', () => {
  withDeps({
    all_entities: { Person: entityWithIds([]) },
    getAssociationConfig: () => ({
      cardinality_min: 0,
      cardinality_max: 1,
      counterparts: [{ counterpart_entity: 'Person', counterpart_association_att: 'projects' }]
    })
  });
  try {
    assert.equal(generateAssocCell(), null, 'no records → member left null');
  } finally {
    restoreBaseDeps();
  }
});

test('association member is null when no counterpart config is available', () => {
  withDeps({
    all_entities: { Person: entityWithIds(['3']) },
    getAssociationConfig: () => null
  });
  try {
    assert.equal(generateAssocCell(), null, 'no config → member left null');
  } finally {
    restoreBaseDeps();
  }
});

test('association reference count stays within cardinality_min/cardinality_max bounds', () => {
  withDeps({
    all_entities: { Person: entityWithIds(['1', '2', '3', '4', '5']) },
    getAssociationConfig: () => ({
      cardinality_min: 2,
      cardinality_max: 3,
      counterparts: [{ counterpart_entity: 'Person', counterpart_association_att: 'projects' }]
    })
  });
  try {
    const rows = generateDemoDataForEntity(makeAssocBundleState(), 60);
    for (const row of rows) {
      const cell = row[1].owner;
      assert.ok(cell && Array.isArray(cell.items), 'each member is a populated relation');
      assert.ok(cell.items.length >= 2 && cell.items.length <= 3,
        `count ${cell.items.length} within [2,3]`);
    }
  } finally {
    restoreBaseDeps();
  }
});

test('association items use the negative-id (local/unsaved) convention and the counterpart fk', () => {
  withDeps({
    all_entities: { Person: entityWithIds(['1', '2', '3']) },
    getAssociationConfig: () => ({
      cardinality_min: 3,
      cardinality_max: 3,
      counterparts: [{ counterpart_entity: 'Person', counterpart_association_att: 'projects' }]
    })
  });
  try {
    const cell = generateAssocCell();
    for (const it of cell.items) {
      assert.ok(Number(it[0]) < 0, 'association row id is negative');
      assert.ok(['1', '2', '3'].includes(it[2]), 'fk is a real loaded id');
    }
  } finally {
    restoreBaseDeps();
  }
});

/* ===================== classification (getColumnGenerationInfo) =========== */

test('getColumnGenerationInfo generates a resolvable pointer column', () => {
  withDeps({
    all_entities: { Company: entityWithIds(['7']) },
    getPointerConfig: () => ({ cardinality_min: 1, cardinality_max: 1, targets: [{ target_entity: 'Company' }] })
  });
  try {
    const info = getColumnGenerationInfo(makePointerState());
    const ref = info.generate.find((c) => c.name === 'ref');
    assert.ok(ref && ref.reference === true, 'resolvable pointer is classified generate/reference');
    assert.ok(!info.skip.some((c) => c.name === 'ref'), 'not also marked skip');
  } finally {
    restoreBaseDeps();
  }
});

test('getColumnGenerationInfo skips a pointer column with no loaded targets', () => {
  withDeps({
    all_entities: { Company: entityWithIds([]) },
    getPointerConfig: () => ({ cardinality_min: 0, cardinality_max: 1, targets: [{ target_entity: 'Company' }] })
  });
  try {
    const info = getColumnGenerationInfo(makePointerState());
    const skipped = info.skip.find((c) => c.name === 'ref');
    assert.ok(skipped && skipped.reason === 'reference', 'unresolvable pointer classified skip/reference');
    assert.ok(!info.generate.some((c) => c.name === 'ref'), 'not also marked generate');
  } finally {
    restoreBaseDeps();
  }
});

test('getColumnGenerationInfo generates a resolvable top-level association column', () => {
  // association → relation via ATT_KIND_MAP, so it is detected structurally
  // (isAssociationAtt) and classified generate/reference, just like a pointer.
  withDeps({
    all_entities: { Person: entityWithIds(['3']) },
    getAssociationConfig: () => ({
      cardinality_min: 1,
      cardinality_max: 1,
      counterparts: [{ counterpart_entity: 'Person', counterpart_association_att: 'projects' }]
    })
  });
  try {
    const info = getColumnGenerationInfo(makeTopLevelAssocState());
    const ref = info.generate.find((c) => c.name === 'ref');
    assert.ok(ref && ref.reference === true, 'resolvable top-level association is classified generate/reference');
    assert.ok(!info.skip.some((c) => c.name === 'ref'), 'not also marked skip');
  } finally {
    restoreBaseDeps();
  }
});

test('getColumnGenerationInfo skips a top-level association column with no loaded targets', () => {
  withDeps({
    all_entities: { Person: entityWithIds([]) },
    getAssociationConfig: () => ({
      cardinality_min: 0,
      cardinality_max: 1,
      counterparts: [{ counterpart_entity: 'Person', counterpart_association_att: 'projects' }]
    })
  });
  try {
    const info = getColumnGenerationInfo(makeTopLevelAssocState());
    const skipped = info.skip.find((c) => c.name === 'ref');
    assert.ok(skipped && skipped.reason === 'reference', 'unresolvable top-level association classified skip/reference');
    assert.ok(!info.generate.some((c) => c.name === 'ref'), 'not also marked generate');
  } finally {
    restoreBaseDeps();
  }
});

/* ===================== association (top-level route) ====================== */
/*
 * A top-level association column resolves to the internal `relation` kind, so the
 * demo generator detects it structurally (resolveReferenceKind: relation +
 * isAssociationAtt → association) and generates it as a reference. These tests
 * lock in that top-level association columns now get sample links — the bug fixed
 * here was that they were previously skipped, leaving the cells empty.
 */

/** Builds a relation state with an id column plus one top-level association column `ref`. */
function makeTopLevelAssocState() {
  const att = { attribute_kind: ['association'] };
  return {
    relation: { columns: { id: 'id', ref: att }, items: [] },
    columnAtts: [null, att]
  };
}

/** Generate one row and return its top-level association cell (column index 1). */
function generateTopLevelAssocCell() {
  const rows = generateDemoDataForEntity(makeTopLevelAssocState(), 1);
  assert.equal(rows.length, 1, 'one row generated');
  return rows[0][1];
}

test('top-level association column is populated when counterpart entity has loaded records', () => {
  withDeps({
    all_entities: { Person: entityWithIds(['3']) },
    getAssociationConfig: () => ({
      cardinality_min: 1,
      cardinality_max: 1,
      counterparts: [{ counterpart_entity: 'Person', counterpart_association_att: 'projects' }]
    })
  });
  try {
    const cell = generateTopLevelAssocCell();
    assert.ok(cell && typeof cell === 'object', 'association cell is a nested relation object');
    assert.ok(Array.isArray(cell.items) && cell.items.length >= 1, 'has at least one reference');
    const row = cell.items[0];
    assert.ok(row.includes('Person'), 'reference points at the configured entity');
    assert.ok(row.includes('3'), 'foreign key is a real loaded id');
  } finally {
    restoreBaseDeps();
  }
});

test('top-level association column is null when the counterpart entity has no loaded records', () => {
  withDeps({
    all_entities: { Person: entityWithIds([]) },
    getAssociationConfig: () => ({
      cardinality_min: 0,
      cardinality_max: 1,
      counterparts: [{ counterpart_entity: 'Person', counterpart_association_att: 'projects' }]
    })
  });
  try {
    assert.equal(generateTopLevelAssocCell(), null, 'no records → cell left null');
  } finally {
    restoreBaseDeps();
  }
});

test('top-level association column is null when no counterpart config is available', () => {
  withDeps({
    all_entities: { Person: entityWithIds(['3']) },
    getAssociationConfig: () => null
  });
  try {
    assert.equal(generateTopLevelAssocCell(), null, 'no config → cell left null');
  } finally {
    restoreBaseDeps();
  }
});

test('top-level association reference count stays within cardinality_min/cardinality_max bounds', () => {
  withDeps({
    all_entities: { Person: entityWithIds(['1', '2', '3', '4', '5']) },
    getAssociationConfig: () => ({
      cardinality_min: 2,
      cardinality_max: 3,
      counterparts: [{ counterpart_entity: 'Person', counterpart_association_att: 'projects' }]
    })
  });
  try {
    const rows = generateDemoDataForEntity(makeTopLevelAssocState(), 60);
    for (const row of rows) {
      const cell = row[1];
      assert.ok(cell && Array.isArray(cell.items), 'each cell is a populated relation');
      assert.ok(cell.items.length >= 2 && cell.items.length <= 3,
        `count ${cell.items.length} within [2,3]`);
    }
  } finally {
    restoreBaseDeps();
  }
});

test('top-level association items use the negative-id convention and a real counterpart fk', () => {
  withDeps({
    all_entities: { Person: entityWithIds(['1', '2', '3']) },
    getAssociationConfig: () => ({
      cardinality_min: 3,
      cardinality_max: 3,
      counterparts: [{ counterpart_entity: 'Person', counterpart_association_att: 'projects' }]
    })
  });
  try {
    const cell = generateTopLevelAssocCell();
    for (const it of cell.items) {
      assert.ok(Number(it[0]) < 0, 'association row id is negative');
      assert.ok(['1', '2', '3'].includes(it[2]), 'fk is a real loaded id');
    }
  } finally {
    restoreBaseDeps();
  }
});
