/**
 * Unit tests for the per-column custom (named) value-generator path of the demo
 * data generator in client/src/core/demo.js.
 *
 * A string-like column can be driven by a named generator from
 * DEMO_CUSTOM_FN_REGISTRY (e.g. person_name, company_name) in two ways:
 *   1. A per-column override config `{ [colName]: { fn: 'person_name' } }`.
 *   2. The attribute's own `demo_data_fn` default when no override is given.
 * An unknown `fn` name must fall through to the column's default kind generator
 * (the lorem string generator) rather than emit null or throw. These tests lock
 * in all three routes plus `getDemoGeneratorNames()` listing the registered names.
 *
 * The real introspection helpers (`resolveColumnKind`, `isAttObject`, `getAtt`)
 * are wired in via `setDemoDeps` so the test exercises the same dependency path
 * the Relation Builder uses at runtime, mirroring tests/demo-bundle-generation.js.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  setDemoDeps,
  generateDemoDataForEntity,
  getDemoGeneratorNames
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
    getColumnOptions: () => ({})
  });
});

/* Known value pools the registry generators draw from, duplicated here so the
 * tests can assert a value really came from the named generator (not lorem). */
const PERSON_FIRST = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry', 'Iris', 'Jack', 'Maria', 'Pedro', 'Ana', 'Carlos', 'Sofia', 'João', 'Miguel', 'Rita', 'Beatriz', 'José'];
const PERSON_LAST = ['Silva', 'Santos', 'Ferreira', 'Pereira', 'Oliveira', 'Costa', 'Rodrigues', 'Martins', 'Sousa', 'Fernandes', 'Gonçalves', 'Gomes', 'Lopes', 'Marques', 'Alves'];
const COMPANY_PREFIX = ['Global', 'Nova', 'Tech', 'Prime', 'Euro', 'Alpha', 'Beta', 'Delta', 'Smart', 'Next'];
const COMPANY_SUFFIX = ['Systems', 'Solutions', 'Corp', 'Industries', 'Group', 'Labs', 'Tech', 'Digital', 'Services', 'Partners'];

/** True when `value` looks like a "First Last" pair from the person_name pools. */
function isPersonName(value) {
  if (typeof value !== 'string') return false;
  const parts = value.split(' ');
  return parts.length === 2 && PERSON_FIRST.includes(parts[0]) && PERSON_LAST.includes(parts[1]);
}

/** True when `value` looks like a "Prefix Suffix" pair from the company pools. */
function isCompanyName(value) {
  if (typeof value !== 'string') return false;
  const parts = value.split(' ');
  return parts.length === 2 && COMPANY_PREFIX.includes(parts[0]) && COMPANY_SUFFIX.includes(parts[1]);
}

/**
 * Builds a relation state with an id column plus one string column named `name`.
 * `att` is the attribute object for the `name` column (carrying any
 * `demo_data_fn` default), mirrored into `columnAtts` so `getAtt` resolves it.
 */
function makeState(att) {
  const nameDef = att || 'string';
  return {
    relation: {
      columns: { id: 'id', name: nameDef },
      items: []
    },
    columnAtts: [null, nameDef]
  };
}

/** Convenience: generate `count` rows and return the `name` cell (col index 1). */
function generateNameCells(att, columnConfig, count = 20) {
  const st = makeState(att);
  const rows = generateDemoDataForEntity(st, count, columnConfig);
  assert.equal(rows.length, count, `${count} rows generated`);
  return rows.map(row => row[1]);
}

/* --------------------- per-column fn override routing --------------------- */

test('per-column { fn: "person_name" } routes through the named generator', () => {
  const cells = generateNameCells('string', { name: { fn: 'person_name' } });
  for (const cell of cells) {
    assert.ok(isPersonName(cell),
      `value "${cell}" is a person_name from the registry pools`);
  }
});

test('per-column { fn: "company_name" } routes through the named generator', () => {
  const cells = generateNameCells('string', { name: { fn: 'company_name' } });
  for (const cell of cells) {
    assert.ok(isCompanyName(cell),
      `value "${cell}" is a company_name from the registry pools`);
  }
});

/* ------------------- attribute-level demo_data_fn default ----------------- */

test('attribute demo_data_fn default applies when no per-column override is set', () => {
  const att = { attribute_kind: ['string'], demo_data_fn: 'person_name' };
  const cells = generateNameCells(att);
  for (const cell of cells) {
    assert.ok(isPersonName(cell),
      `value "${cell}" came from the attribute's demo_data_fn default`);
  }
});

test('per-column fn override wins over the attribute demo_data_fn default', () => {
  const att = { attribute_kind: ['string'], demo_data_fn: 'person_name' };
  const cells = generateNameCells(att, { name: { fn: 'company_name' } });
  for (const cell of cells) {
    assert.ok(isCompanyName(cell),
      `value "${cell}" used the per-column override, not the attribute default`);
    assert.ok(!isPersonName(cell), 'attribute default did not leak through');
  }
});

/* --------------------- unknown fn falls through to default ---------------- */

test('an unknown fn name falls through to the column default generator', () => {
  const cells = generateNameCells('string', { name: { fn: 'no_such_generator' } });
  for (const cell of cells) {
    assert.equal(typeof cell, 'string', 'still produces a string value');
    assert.ok(cell.length > 0, 'value is non-empty');
    // The default string generator emits a 3-8 word lorem phrase, never the
    // 2-token person/company pair the registry generators produce.
    assert.ok(!isPersonName(cell) && !isCompanyName(cell),
      `value "${cell}" did not route through a registry generator`);
    assert.ok(cell.split(' ').length >= 3,
      `value "${cell}" is a multi-word lorem phrase (default generator)`);
  }
});

test('an unknown attribute demo_data_fn also falls through to the default', () => {
  const att = { attribute_kind: ['string'], demo_data_fn: 'no_such_generator' };
  const cells = generateNameCells(att);
  for (const cell of cells) {
    assert.equal(typeof cell, 'string');
    assert.ok(!isPersonName(cell) && !isCompanyName(cell),
      `value "${cell}" fell through to the default generator`);
  }
});

/* --------------------- getDemoGeneratorNames() listing -------------------- */

test('getDemoGeneratorNames lists the registered generator names', () => {
  const names = getDemoGeneratorNames();
  assert.ok(Array.isArray(names), 'returns an array');
  for (const expected of ['person_name', 'company_name', 'city_name', 'country_name']) {
    assert.ok(names.includes(expected), `lists ${expected}`);
  }
});
