/**
 * Unit tests for runtime lookup *value resolution* in
 * client/src/core/lookups.js — specifically the structured `.error`
 * (code + severity) that `resolveLookupPath` now attaches to its EMPTY
 * result so the cell renderer can show a meaningful indicator/tooltip.
 *
 * `resolveLookupPath` walks a dot-separated path (association.…​.attribute)
 * across related entities. Each distinct way the walk can fail returns a
 * stable machine `code` and a `severity` drawn from SCHEMA_SEVERITY:
 *
 *   - misconfiguration (no path, attribute not found, segment not an
 *     association, cardinality_max != 1, counterpart entity missing,
 *     counterpart has no id column)  → severity ERROR
 *   - the row simply has no related record selected                → INFO
 *   - the referenced record is gone (deleted)                      → WARNING
 *
 * These tests lock those codes/severities in so a future refactor of the
 * resolver can't silently regress what the renderer depends on.
 *
 * Setup mirrors the deps-injection used elsewhere: we feed lookups.js the
 * real association/introspection helpers via `setLookupDeps`, and supply a
 * tiny hand-built entity registry per scenario.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  setLookupDeps,
  resolveLookupPath,
  validateLookupConstraints
} from '../client/src/core/lookups.js';

import {
  isAssociationAtt,
  getAssociationConfig
} from '../client/src/core/associations.js';

import {
  resolveColumnKind,
  isAttObject
} from '../client/src/core/column-introspection.js';

import { SCHEMA_SEVERITY } from '../client/src/core/schema-validation.js';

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

/** A populated association cell value (the nested association relation). */
function assocCell(entity, foreignKey) {
  return {
    columns: { id: 'id', entity: 'string', foreign_key: 'string' },
    items: [[-1, entity, String(foreignKey)]]
  };
}

/** An empty association cell value (no related record selected). */
function emptyAssocCell() {
  return { columns: { id: 'id', entity: 'string', foreign_key: 'string' }, items: [] };
}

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
 * Sanity: a fully resolvable path returns the value with no error.
 * ===================================================================== */

test('resolves a valid path and reports no error', () => {
  const all_entities = {
    Supplier: { name: 'Supplier', columns: { id: 'id', city: 'string' }, items: [[10, 'Lisbon']] }
  };
  const st = {
    relation: {
      name: 'Order',
      columns: { id: 'id', supplier: assocAtt('Supplier'), note: 'string' },
      items: [[1, assocCell('Supplier', 10), 'hi']]
    }
  };
  withDeps(all_entities, () => {
    const r = resolveLookupPath(st, 0, 'supplier.city');
    assert.equal(r.error, null);
    assert.equal(r.value, 'Lisbon');
    assert.equal(r.targetColName, 'city');
  });
});

/* =========================================================================
 * Misconfiguration causes → severity ERROR.
 * ===================================================================== */

test('no path → lookup_resolve_no_path (error)', () => {
  const st = { relation: { name: 'Order', columns: { id: 'id' }, items: [[1]] } };
  withDeps({}, () => {
    const r = resolveLookupPath(st, 0, null);
    assert.equal(r.error.code, 'lookup_resolve_no_path');
    assert.equal(r.error.severity, SCHEMA_SEVERITY.ERROR);
    assert.equal(r.value, '');
  });
});

test('attribute not found → lookup_resolve_attr_not_found (error)', () => {
  const st = {
    relation: { name: 'Order', columns: { id: 'id', note: 'string' }, items: [[1, 'hi']] }
  };
  withDeps({}, () => {
    const r = resolveLookupPath(st, 0, 'ghost.city');
    assert.equal(r.error.code, 'lookup_resolve_attr_not_found');
    assert.equal(r.error.severity, SCHEMA_SEVERITY.ERROR);
  });
});

test('intermediate segment not an association → lookup_resolve_not_association (error)', () => {
  const st = {
    relation: { name: 'Order', columns: { id: 'id', note: 'string' }, items: [[1, 'hi']] }
  };
  withDeps({}, () => {
    const r = resolveLookupPath(st, 0, 'note.city');
    assert.equal(r.error.code, 'lookup_resolve_not_association');
    assert.equal(r.error.severity, SCHEMA_SEVERITY.ERROR);
  });
});

test('intermediate association with cardinality_max != 1 → lookup_resolve_cardinality (error)', () => {
  const all_entities = {
    Supplier: { name: 'Supplier', columns: { id: 'id', city: 'string' }, items: [[10, 'Lisbon']] }
  };
  const st = {
    relation: {
      name: 'Order',
      columns: { id: 'id', suppliers: assocAtt('Supplier', 2) },
      items: [[1, assocCell('Supplier', 10)]]
    }
  };
  withDeps(all_entities, () => {
    const r = resolveLookupPath(st, 0, 'suppliers.city');
    assert.equal(r.error.code, 'lookup_resolve_cardinality');
    assert.equal(r.error.severity, SCHEMA_SEVERITY.ERROR);
  });
});

test('counterpart entity missing from registry → lookup_resolve_counterpart_missing (error)', () => {
  const st = {
    relation: {
      name: 'Order',
      columns: { id: 'id', supplier: assocAtt('Ghost') },
      items: [[1, assocCell('Ghost', 5)]]
    }
  };
  withDeps({}, () => {
    const r = resolveLookupPath(st, 0, 'supplier.city');
    assert.equal(r.error.code, 'lookup_resolve_counterpart_missing');
    assert.equal(r.error.severity, SCHEMA_SEVERITY.ERROR);
  });
});

test('counterpart entity has no id column → lookup_resolve_no_id (error)', () => {
  const all_entities = {
    NoId: { name: 'NoId', columns: { name: 'string' }, items: [['x']] }
  };
  const st = {
    relation: {
      name: 'Order',
      columns: { id: 'id', supplier: assocAtt('NoId') },
      items: [[1, assocCell('NoId', 1)]]
    }
  };
  withDeps(all_entities, () => {
    const r = resolveLookupPath(st, 0, 'supplier.name');
    assert.equal(r.error.code, 'lookup_resolve_no_id');
    assert.equal(r.error.severity, SCHEMA_SEVERITY.ERROR);
  });
});

/* =========================================================================
 * Row has no related record selected → severity INFO.
 * ===================================================================== */

test('empty association value → lookup_resolve_no_value (info)', () => {
  const all_entities = {
    Supplier: { name: 'Supplier', columns: { id: 'id', city: 'string' }, items: [[10, 'Lisbon']] }
  };
  const st = {
    relation: {
      name: 'Order',
      columns: { id: 'id', supplier: assocAtt('Supplier') },
      items: [[1, emptyAssocCell()]]
    }
  };
  withDeps(all_entities, () => {
    const r = resolveLookupPath(st, 0, 'supplier.city');
    assert.equal(r.error.code, 'lookup_resolve_no_value');
    assert.equal(r.error.severity, SCHEMA_SEVERITY.INFO);
  });
});

/* =========================================================================
 * Referenced record gone (deleted) → severity WARNING.
 * ===================================================================== */

test('target row missing → lookup_resolve_target_deleted (warning)', () => {
  const all_entities = {
    Supplier: { name: 'Supplier', columns: { id: 'id', city: 'string' }, items: [[10, 'Lisbon']] }
  };
  const st = {
    relation: {
      name: 'Order',
      columns: { id: 'id', supplier: assocAtt('Supplier') },
      items: [[1, assocCell('Supplier', 999)]]
    }
  };
  withDeps(all_entities, () => {
    const r = resolveLookupPath(st, 0, 'supplier.city');
    assert.equal(r.error.code, 'lookup_resolve_target_deleted');
    assert.equal(r.error.severity, SCHEMA_SEVERITY.WARNING);
  });
});

/* =========================================================================
 * Eligibility target_filters: a configured filter column that no longer
 * exists on the target entity is surfaced (not silently skipped) by
 * validateLookupConstraints. See task #287.
 * ===================================================================== */

/** A lookup att with the given eligibility target_filters and no cycle/self checks. */
function lookupAtt(path, target_filters) {
  return {
    attribute_kind: ['lookup'],
    lookup: { path, editable: false, eligibility: { prevent_cycles: false, exclude_self: false, target_filters } }
  };
}

test('validateLookupConstraints flags a filter column missing from the target entity', () => {
  const all_entities = {
    Supplier: { name: 'Supplier', columns: { id: 'id', city: 'string' }, items: [[10, 'Lisbon']] }
  };
  const st = {
    relation: {
      name: 'Order',
      columns: {
        id: 'id',
        supplier: assocAtt('Supplier'),
        supplier_city: lookupAtt('supplier.city', [{ column: 'ghost_col', op: 'eq', value: 'x' }])
      },
      items: [[1, assocCell('Supplier', 10), 'Lisbon']]
    }
  };
  withDeps(all_entities, () => {
    const errs = validateLookupConstraints(st, st.relation.items[0], 2, st.relation.columns.supplier_city);
    assert.equal(errs.length, 1, 'one descriptor for the dead filter column');
    assert.equal(errs[0].key, 'relation.lookup.filter_column_missing');
    assert.equal(errs[0].params.rule, 'ghost_col', 'names the missing column');
    assert.equal(errs[0].params.col, 'supplier_city', 'names the lookup column');
  });
});

test('validateLookupConstraints does not flag a filter column that still exists', () => {
  const all_entities = {
    Supplier: { name: 'Supplier', columns: { id: 'id', city: 'string' }, items: [[10, 'Lisbon']] }
  };
  const st = {
    relation: {
      name: 'Order',
      columns: {
        id: 'id',
        supplier: assocAtt('Supplier'),
        supplier_city: lookupAtt('supplier.city', [{ column: 'city', op: 'eq', value: 'Lisbon' }])
      },
      items: [[1, assocCell('Supplier', 10), 'Lisbon']]
    }
  };
  withDeps(all_entities, () => {
    const errs = validateLookupConstraints(st, st.relation.items[0], 2, st.relation.columns.supplier_city);
    assert.equal(errs.length, 0, 'a live, satisfied filter produces no error');
  });
});
