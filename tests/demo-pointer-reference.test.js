/**
 * Unit tests for the single-reference (pointer) linking path in the demo data
 * generator in client/src/core/demo.js.
 *
 * Pointers are one-way references: a generated row points at an existing record in
 * a target entity via a nested pointer relation (columns id/entity/foreign_key).
 * Unlike associations, no reciprocal/back-link is mirrored into the target.
 *
 * These tests lock in the parallel pointer path that mirrors the (now tested)
 * association path:
 * - `getColumnGenerationInfo` classifies a pointer column under "generate"
 *   (reference:true) when its target entity has loaded records, and under "skip"
 *   (reason 'reference') when the target entity has none,
 * - `generateDemoDataForEntity` populates a pointer cell with a nested relation
 *   whose items carry a valid entity name + foreign key referencing real loaded
 *   records,
 * - generation falls back gracefully (empty cell, no throw) when the target has
 *   no rows.
 *
 * The real pointer + introspection helpers are wired via `setDemoDeps` so the
 * test exercises the same dependency path the Relation Builder uses at runtime.
 */

import test, { beforeEach } from 'node:test';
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

import { getPointerConfig } from '../client/src/core/pointers.js';
import { createEmptyPointerRelation } from '../client/src/ui/cell-renderers.js';

/** Shared registry mutated per-test; demo reads it as the live `all_entities`. */
let registry = {};

setDemoDeps({
  resolveColumnKind,
  isAttObject,
  getAtt,
  isMultiType,
  getMultiBaseType,
  isAuditAtt: () => false,
  getAuditKind: () => null,
  getColumnOptions: () => ({}),
  all_entities: new Proxy({}, { get: (_t, key) => registry[key] }),
  getPointerConfig,
  createEmptyPointerRelation
});
// Re-assert this file's module singletons before every test so another file's
// top-level setDemoDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setDemoDeps({
    resolveColumnKind,
    isAttObject,
    getAtt,
    isMultiType,
    getMultiBaseType,
    isAuditAtt: () => false,
    getAuditKind: () => null,
    getColumnOptions: () => ({}),
    all_entities: new Proxy({}, { get: (_t, key) => registry[key] }),
    getPointerConfig,
    createEmptyPointerRelation
  });
});

/** Builds a pointer attribute targeting a single entity. */
function pointerAtt(targetEntity, cardMin = 0, cardMax = 1) {
  return {
    attribute_kind: ['pointer'],
    pointer: {
      targets: [{ target_entity: targetEntity }],
      cardinality_min: cardMin,
      cardinality_max: cardMax
    }
  };
}

/** Builds a state for the source entity "Person" with one pointer column. */
function makePersonState(att) {
  const relation = {
    name: 'Person',
    columns: { id: 'id', company: att },
    items: []
  };
  return { relation, columnAtts: [null, att] };
}

/** Builds the target "Company" entity JSON with existing rows. */
function makeCompanyEntity(ids) {
  return {
    name: 'Company',
    columns: { id: 'id', title: 'string' },
    items: ids.map(id => [String(id), 'Acme ' + id])
  };
}

/** Reads the entity/foreign_key column indices from a pointer relation. */
function pointerIndices(rel) {
  const cols = Object.keys(rel.columns);
  return { entity: cols.indexOf('entity'), foreignKey: cols.indexOf('foreign_key') };
}

test('getColumnGenerationInfo classifies a loaded pointer column as a generatable reference', () => {
  const company = makeCompanyEntity([1, 2, 3]);
  registry = { Company: company };

  const st = makePersonState(pointerAtt('Company'));
  const info = getColumnGenerationInfo(st);

  const entry = info.generate.find(e => e.name === 'company');
  assert.ok(entry, 'pointer column appears under generate, not skip');
  assert.equal(entry.reference, true, 'flagged as a reference column');
  assert.equal(entry.kind, 'pointer', 'pointer att resolves to the "pointer" kind token');
  assert.ok(!info.skip.some(e => e.name === 'company'),
    'pointer column is not in the skip list when targets are loaded');
});

test('getColumnGenerationInfo skips a pointer column when no targets are loaded', () => {
  // Empty target entity → no resolvable candidates.
  const company = makeCompanyEntity([]);
  registry = { Company: company };

  const st = makePersonState(pointerAtt('Company'));
  const info = getColumnGenerationInfo(st);

  assert.ok(!info.generate.some(e => e.name === 'company'),
    'pointer column is not generatable without loaded targets');
  const skipped = info.skip.find(e => e.name === 'company');
  assert.ok(skipped, 'pointer column appears under skip');
  assert.equal(skipped.reason, 'reference', 'skip reason is "reference"');
});

test('generateDemoDataForEntity populates the pointer cell with valid foreign keys', () => {
  const company = makeCompanyEntity([10, 20, 30]);
  registry = { Company: company };
  const validIds = new Set(['10', '20', '30']);

  // cardinality_max 1 (single reference) → each cell links exactly one record.
  const st = makePersonState(pointerAtt('Company', 0, 1));
  const rows = generateDemoDataForEntity(st, 5);

  for (const row of rows) {
    const cell = row[1];
    assert.ok(cell && cell.pot === 'relation', 'pointer cell is a nested relation');
    assert.ok(Array.isArray(cell.items) && cell.items.length === 1,
      'single-reference pointer cell has exactly one link');
    const idx = pointerIndices(cell);
    const item = cell.items[0];
    assert.equal(item[idx.entity], 'Company', 'link points at the Company entity');
    assert.ok(validIds.has(String(item[idx.foreignKey])),
      'foreign key references a real loaded Company record');
  }
});

test('generateDemoDataForEntity draws distinct, in-bounds links for a multi-target pointer', () => {
  // Target with plenty of candidates so the cap, not the supply, bounds the count.
  const company = makeCompanyEntity([10, 20, 30, 40, 50, 60]);
  registry = { Company: company };
  const validIds = new Set(['10', '20', '30', '40', '50', '60']);

  // cardinality_min === cardinality_max === 3 → each cell links exactly three records.
  const st = makePersonState(pointerAtt('Company', 3, 3));
  const rows = generateDemoDataForEntity(st, 25);

  for (const row of rows) {
    const cell = row[1];
    assert.ok(cell && cell.pot === 'relation', 'pointer cell is a nested relation');
    assert.ok(Array.isArray(cell.items), 'pointer cell carries an items array');
    assert.equal(cell.items.length, 3,
      'multi-target pointer cell honors the fixed cardinality (3 links)');

    const idx = pointerIndices(cell);
    const fks = cell.items.map(item => String(item[idx.foreignKey]));

    for (const item of cell.items) {
      assert.equal(item[idx.entity], 'Company', 'every link points at the Company entity');
    }
    for (const fk of fks) {
      assert.ok(validIds.has(fk), 'every foreign key references a real loaded Company record');
    }
    assert.equal(new Set(fks).size, fks.length,
      'no duplicate references within a single pointer cell');
  }
});

test('generateDemoDataForEntity respects cardinality_min for a multi-target pointer', () => {
  // Enough candidates that the minimum is always satisfiable.
  const company = makeCompanyEntity([1, 2, 3, 4, 5, 6, 7, 8]);
  registry = { Company: company };

  // cardinality_min 2, cardinality_max 5 → counts vary, but never below 2.
  const st = makePersonState(pointerAtt('Company', 2, 5));
  const rows = generateDemoDataForEntity(st, 40);

  for (const row of rows) {
    const cell = row[1];
    assert.ok(cell && cell.pot === 'relation', 'pointer cell is a nested relation');
    assert.ok(cell.items.length >= 2,
      'at least cardinality_min links are generated when enough candidates exist');
    assert.ok(cell.items.length <= 5,
      'never exceeds cardinality_max');

    const idx = pointerIndices(cell);
    const fks = cell.items.map(item => String(item[idx.foreignKey]));
    assert.equal(new Set(fks).size, fks.length,
      'no duplicate references within a single pointer cell');
  }
});

test('generateDemoDataForEntity leaves the pointer cell empty when no targets exist', () => {
  // Company entity with no rows → nothing to point at.
  const company = makeCompanyEntity([]);
  registry = { Company: company };

  const st = makePersonState(pointerAtt('Company'));
  const rows = generateDemoDataForEntity(st, 3);

  for (const row of rows) {
    assert.equal(row[1], null, 'pointer cell is explicitly empty without candidates');
  }
});
