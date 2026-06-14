/**
 * Tests that the regular import path resolves picked/typed counterpart ids on
 * association columns into first-class association relation objects — matching
 * what the main edit form (openAssociationSelect / addAssociationBidirectional)
 * produces — instead of leaving them as plain strings.
 *
 * Covered behavior (client/src/data/import.js + client/src/core/associations.js):
 *   - buildImportedAssociation builds a 3-tuple [localId, entity, fk] relation;
 *   - importRowsIntoRelation writes that object into the association cell;
 *   - an injected syncCounterpartAssociation hook receives one add per link with
 *     the committed row id (bidirectional linking where configured);
 *   - multi-counterpart resolution picks the entity that actually owns the id;
 *   - empty association cells stay empty (no spurious link).
 *
 * Association deps (all_entities) are injected via setAssociationDeps so the
 * helper resolves counterpart entities exactly as the Relation Builder does.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

// field-validation.js reads window.t/window.tf at call time — provide an inert window.
registerGlobalsTeardown();
globalThis.window = globalThis.window || {};

import {
  importRowsIntoRelation,
  resolveImportAssociationCells,
} from '../client/src/data/import.js';

import {
  setAssociationDeps,
  buildImportedAssociation,
  isAssociationAtt,
} from '../client/src/core/associations.js';

/** Shared entity registry mutated per-test; associations read it as all_entities. */
let registry = {};
setAssociationDeps({ all_entities: new Proxy({}, { get: (_t, key) => registry[key] }) });

// Re-assert this file's module singletons before every test so another file's
// top-level setAssociationDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setAssociationDeps({ all_entities: new Proxy({}, { get: (_t, key) => registry[key] }) });
});

/** Builds a single-counterpart association attribute. */
function assocAtt(entity, counterpartAtt) {
  return {
    attribute_kind: ['association'],
    association: {
      cardinality_min: 0,
      cardinality_max: null,
      counterparts: [{ counterpart_entity: entity, counterpart_association_att: counterpartAtt || null }],
    },
  };
}

/** Builds a multi-counterpart association attribute. */
function multiAssocAtt(entities) {
  return {
    attribute_kind: ['association'],
    association: {
      cardinality_min: 0,
      cardinality_max: null,
      counterparts: entities.map(e => ({ counterpart_entity: e, counterpart_association_att: null })),
    },
  };
}

/** Builds a relation state from an ordered column map (id + arbitrary atts). */
function makeState(columns, items = []) {
  const names = Object.keys(columns);
  const types = names.map(n => {
    const def = columns[n];
    if (typeof def === 'string') return def;
    if (Array.isArray(def.attribute_kind) && def.attribute_kind.includes('association')) return 'relation';
    return (def.attribute_kind && def.attribute_kind[0]) || 'string';
  });
  const atts = names.map(n => (columns[n] && typeof columns[n] === 'object' ? columns[n] : null));
  return { relation: { name: 'Order', columns, items }, columnNames: names, columnTypes: types, columnAtts: atts };
}

function mapping(destNames) {
  return destNames.map((name, srcIdx) => ({ srcIdx, destSelect: { value: name } }));
}

const identity = v => v;

// ─── buildImportedAssociation (the core conversion) ─────────────────────

test('buildImportedAssociation builds a 3-tuple association relation for a single counterpart', () => {
  const att = assocAtt('Customer', 'orders');
  const built = buildImportedAssociation(att, '42');
  assert.ok(built);
  assert.equal(built.counterpartName, 'Customer');
  assert.equal(built.counterpartAttName, 'orders');
  assert.equal(built.foreignKey, '42');
  assert.equal(built.relation.pot, 'relation');
  assert.deepEqual(Object.keys(built.relation.columns), ['id', 'entity', 'foreign_key']);
  assert.equal(built.relation.items.length, 1);
  assert.deepEqual(built.relation.items[0], ['-1', 'Customer', '42']);
});

test('buildImportedAssociation returns null for non-associations and empty ids', () => {
  assert.equal(buildImportedAssociation({ attribute_kind: ['string'] }, '42'), null);
  assert.equal(buildImportedAssociation(assocAtt('Customer'), ''), null);
  assert.equal(buildImportedAssociation(assocAtt('Customer'), null), null);
});

test('buildImportedAssociation picks the multi-counterpart entity that owns the id', () => {
  registry = {
    Customer: { columns: { id: 'id', name: 'string' }, items: [['7', 'Acme']] },
    Supplier: { columns: { id: 'id', name: 'string' }, items: [['9', 'Globex']] },
  };
  const att = multiAssocAtt(['Customer', 'Supplier']);
  const built = buildImportedAssociation(att, '9');
  assert.equal(built.counterpartName, 'Supplier');
  assert.deepEqual(built.relation.items[0], ['-1', 'Supplier', '9']);
  registry = {};
});

// ─── importRowsIntoRelation (regular import path) ───────────────────────

test('regular import: an association cell becomes a proper association object', () => {
  const st = makeState({ id: 'id', name: 'string', customer: assocAtt('Customer', 'orders') });
  const table = { rows: [['Widget', '42']] };

  const summary = importRowsIntoRelation(st, table, mapping(['name', 'customer']), { convertValue: identity });

  assert.equal(summary.imported, 1);
  const row = st.relation.items[0];
  assert.equal(row[1], 'Widget');
  const cell = row[2];
  assert.equal(typeof cell, 'object');
  assert.equal(cell.pot, 'relation');
  assert.deepEqual(cell.items[0], ['-1', 'Customer', '42']);
});

test('regular import: empty association cell stays empty (no spurious link)', () => {
  const st = makeState({ id: 'id', name: 'string', customer: assocAtt('Customer') });
  const table = { rows: [['Widget', '']] };

  importRowsIntoRelation(st, table, mapping(['name', 'customer']), { convertValue: identity });

  assert.equal(st.relation.items[0][2], '');
});

test('regular import: bidirectional sync fires once per link with the committed row id', () => {
  const st = makeState({ id: 'id', name: 'string', customer: assocAtt('Customer', 'orders') }, [['5', 'Old', '']]);
  const table = { rows: [['Widget', '42']] };
  const calls = [];

  importRowsIntoRelation(st, table, mapping(['name', 'customer']), {
    convertValue: identity,
    syncCounterpartAssociation: (cpName, fk, myEntity, myRowId, action, cpAtt) =>
      calls.push({ cpName, fk, myEntity, myRowId, action, cpAtt }),
  });

  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], {
    cpName: 'Customer', fk: '42', myEntity: 'Order', myRowId: '6', action: 'add', cpAtt: 'orders',
  });
});

test('resolveImportAssociationCells leaves non-association columns untouched', () => {
  const st = makeState({ id: 'id', name: 'string', customer: assocAtt('Customer') });
  const row = ['1', 'Widget', '42'];
  const meta = resolveImportAssociationCells(st, row);
  assert.equal(row[1], 'Widget');
  assert.equal(typeof row[2], 'object');
  assert.equal(meta.length, 1);
  assert.equal(meta[0].colIdx, 2);
});
