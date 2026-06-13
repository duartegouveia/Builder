/**
 * Tests for `getLookupErrorRowIndices` (client/src/views/table.js) — the helper
 * that powers the clickable broken-reference header badge.
 *
 * Clicking the badge filters the table down to just the rows whose lookup
 * reference can't be resolved at the 'error'/'warning' severity (the same rows
 * the badge counts). This locks in that the helper returns exactly those row
 * indices: deleted targets (warning) and misconfigured paths (error) are
 * included, while a healthy row or a row with no related record selected (info)
 * are excluded.
 *
 * Setup mirrors lookup-resolution-errors.test.js: real association/introspection
 * helpers are fed to lookups.js via setLookupDeps, with a tiny hand-built entity
 * registry. A jsdom window is installed before importing table.js so the module
 * (which reaches for window/document at load) imports cleanly.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
global.window = dom.window;
global.document = dom.window.document;
global.requestAnimationFrame = () => 0;
globalThis.t = (k) => k;
globalThis.tf = (k) => k;

import { setLookupDeps } from '../client/src/core/lookups.js';
import { isAssociationAtt, getAssociationConfig } from '../client/src/core/associations.js';
import { resolveColumnKind, isAttObject } from '../client/src/core/column-introspection.js';

const { getLookupErrorRowIndices } = await import('../client/src/views/table.js');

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

function withDeps(all_entities, fn) {
  setLookupDeps({ all_entities, isAssociationAtt, getAssociationConfig, resolveColumnKind, isAttObject });
  try {
    return fn();
  } finally {
    setLookupDeps({});
  }
}

test('getLookupErrorRowIndices returns only the rows with a deleted target', () => {
  const all_entities = {
    Supplier: { name: 'Supplier', columns: { id: 'id', city: 'string' }, items: [[10, 'Lisbon']] }
  };
  const st = {
    relation: {
      name: 'Order',
      columns: { id: 'id', supplier: assocAtt('Supplier') },
      items: [
        [1, assocCell('Supplier', 10)],   // healthy
        [2, assocCell('Supplier', 999)],  // deleted target → warning
        [3, emptyAssocCell()],            // no record selected → info (excluded)
        [4, assocCell('Supplier', 998)],  // deleted target → warning
      ]
    }
  };
  withDeps(all_entities, () => {
    assert.deepEqual(getLookupErrorRowIndices(st, 'supplier.city'), [1, 3]);
  });
});

test('getLookupErrorRowIndices is empty when every reference resolves', () => {
  const all_entities = {
    Supplier: { name: 'Supplier', columns: { id: 'id', city: 'string' }, items: [[10, 'Lisbon']] }
  };
  const st = {
    relation: {
      name: 'Order',
      columns: { id: 'id', supplier: assocAtt('Supplier') },
      items: [[1, assocCell('Supplier', 10)], [2, emptyAssocCell()]]
    }
  };
  withDeps(all_entities, () => {
    assert.deepEqual(getLookupErrorRowIndices(st, 'supplier.city'), []);
  });
});

test('getLookupErrorRowIndices returns [] defensively when path/state is absent', () => {
  withDeps({}, () => {
    assert.deepEqual(getLookupErrorRowIndices({ relation: { items: [] } }, ''), []);
    assert.deepEqual(getLookupErrorRowIndices({}, 'supplier.city'), []);
  });
});
