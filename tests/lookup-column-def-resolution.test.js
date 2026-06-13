/**
 * Unit tests for the schema-only lookup resolver `resolveLookupColumnDef` in
 * client/src/core/lookups.js.
 *
 * Unlike `resolveLookupPath` (which walks a path using *row data* to fetch a
 * value), `resolveLookupColumnDef` walks the same dot-separated path purely
 * through column definitions and counterpart registrations to determine the
 * target column's kind/definition. It needs no row data — it is used for
 * rendering hints and type inference, so it must answer correctly *before any
 * data is entered*.
 *
 * On the happy path it returns { targetType, targetColDef, targetColName }.
 * Every early-return failure returns the EMPTY_DEF sentinel (all nulls):
 *
 *   - no path (null/non-string)
 *   - attribute (segment) not found on the current entity
 *   - intermediate segment is not an association
 *   - intermediate association has cardinality_max != 1
 *   - intermediate association has no counterpart
 *   - counterpart entity missing from the registry
 *
 * These tests lock the shape so a refactor can't silently break how lookup
 * columns are typed/rendered.
 *
 * Setup mirrors tests/lookup-resolution-errors.test.js: we feed lookups.js the
 * real association/introspection helpers via `setLookupDeps` and supply a tiny
 * hand-built entity registry per scenario.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  setLookupDeps,
  resolveLookupColumnDef
} from '../client/src/core/lookups.js';

import {
  isAssociationAtt,
  getAssociationConfig
} from '../client/src/core/associations.js';

import {
  resolveColumnKind,
  isAttObject
} from '../client/src/core/column-introspection.js';

/* ---------------------------------------------------------------------------
 * Builders for the minimal shapes the resolver touches.
 * ------------------------------------------------------------------------- */

/** An association attribute column definition pointing at `counterpart`. */
function assocAtt(counterpart, cardinality_max = 1) {
  return {
    attribute_kind: ['association'],
    association: { cardinality_min: 0, cardinality_max, counterparts: [counterpart] }
  };
}

/** An association attribute column definition with no counterparts at all. */
function assocAttNoCounterpart(cardinality_max = 1) {
  return {
    attribute_kind: ['association'],
    association: { cardinality_min: 0, cardinality_max, counterparts: [] }
  };
}

/** The empty sentinel that every failure path must return. */
const EMPTY_DEF = { targetType: null, targetColDef: null, targetColName: null };

/**
 * Installs the real helper deps with the given entity registry, runs `fn`,
 * then restores an empty deps map.
 */
function withDeps(all_entities, fn) {
  setLookupDeps({ all_entities, isAssociationAtt, getAssociationConfig, resolveColumnKind, isAttObject });
  try {
    return fn();
  } finally {
    setLookupDeps({});
  }
}

/* =========================================================================
 * Happy path: a fully resolvable schema path returns the target column def.
 * ===================================================================== */

test('resolves a valid path to its target column kind/def/name', () => {
  const all_entities = {
    Supplier: { name: 'Supplier', columns: { id: 'id', city: 'string' } }
  };
  const st = {
    relation: {
      name: 'Order',
      columns: { id: 'id', supplier: assocAtt('Supplier'), note: 'string' }
    }
  };
  withDeps(all_entities, () => {
    const r = resolveLookupColumnDef(st, 'supplier.city');
    assert.equal(r.targetColName, 'city');
    assert.equal(r.targetType, 'string');
    assert.equal(r.targetColDef, 'string');
  });
});

test('resolves a multi-hop path through chained associations', () => {
  const all_entities = {
    Supplier: { name: 'Supplier', columns: { id: 'id', country: assocAtt('Country') } },
    Country: { name: 'Country', columns: { id: 'id', name: 'string' } }
  };
  const st = {
    relation: {
      name: 'Order',
      columns: { id: 'id', supplier: assocAtt('Supplier') }
    }
  };
  withDeps(all_entities, () => {
    const r = resolveLookupColumnDef(st, 'supplier.country.name');
    assert.equal(r.targetColName, 'name');
    assert.equal(r.targetType, 'string');
    assert.equal(r.targetColDef, 'string');
  });
});

test('resolves a single-segment path to a local column (no association hop)', () => {
  const st = {
    relation: { name: 'Order', columns: { id: 'id', note: 'string' } }
  };
  withDeps({}, () => {
    const r = resolveLookupColumnDef(st, 'note');
    assert.equal(r.targetColName, 'note');
    assert.equal(r.targetType, 'string');
    assert.equal(r.targetColDef, 'string');
  });
});

/* =========================================================================
 * Failure paths: each early return yields the EMPTY_DEF shape (all nulls).
 * ===================================================================== */

test('no path (null) → EMPTY_DEF', () => {
  const st = { relation: { name: 'Order', columns: { id: 'id' } } };
  withDeps({}, () => {
    assert.deepEqual(resolveLookupColumnDef(st, null), EMPTY_DEF);
  });
});

test('no path (non-string) → EMPTY_DEF', () => {
  const st = { relation: { name: 'Order', columns: { id: 'id' } } };
  withDeps({}, () => {
    assert.deepEqual(resolveLookupColumnDef(st, 123), EMPTY_DEF);
  });
});

test('attribute not found on the current entity → EMPTY_DEF', () => {
  const st = {
    relation: { name: 'Order', columns: { id: 'id', note: 'string' } }
  };
  withDeps({}, () => {
    assert.deepEqual(resolveLookupColumnDef(st, 'ghost.city'), EMPTY_DEF);
  });
});

test('intermediate segment is not an association → EMPTY_DEF', () => {
  const st = {
    relation: { name: 'Order', columns: { id: 'id', note: 'string' } }
  };
  withDeps({}, () => {
    assert.deepEqual(resolveLookupColumnDef(st, 'note.city'), EMPTY_DEF);
  });
});

test('intermediate association with cardinality_max != 1 → EMPTY_DEF', () => {
  const all_entities = {
    Supplier: { name: 'Supplier', columns: { id: 'id', city: 'string' } }
  };
  const st = {
    relation: {
      name: 'Order',
      columns: { id: 'id', suppliers: assocAtt('Supplier', 2) }
    }
  };
  withDeps(all_entities, () => {
    assert.deepEqual(resolveLookupColumnDef(st, 'suppliers.city'), EMPTY_DEF);
  });
});

test('intermediate association with no counterpart → EMPTY_DEF', () => {
  const st = {
    relation: {
      name: 'Order',
      columns: { id: 'id', supplier: assocAttNoCounterpart() }
    }
  };
  withDeps({}, () => {
    assert.deepEqual(resolveLookupColumnDef(st, 'supplier.city'), EMPTY_DEF);
  });
});

test('counterpart entity missing from the registry → EMPTY_DEF', () => {
  const st = {
    relation: {
      name: 'Order',
      columns: { id: 'id', supplier: assocAtt('Ghost') }
    }
  };
  withDeps({}, () => {
    assert.deepEqual(resolveLookupColumnDef(st, 'supplier.city'), EMPTY_DEF);
  });
});
