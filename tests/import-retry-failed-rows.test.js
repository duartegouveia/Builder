/**
 * Tests for retrying failed rows of a JOIN (virtual relation) import —
 * client/src/data/import.js (processJoinRow / importRowsIntoJoin) routing rows
 * back to their source relations via the REAL write-back machinery
 * (client/src/core/virtual-relations.js createVirtualRecord).
 *
 * The import dialog's per-row retry works by keeping the raw `srcRow` of every
 * failed row, letting the user edit its values, and then re-running ONLY the
 * failed subset through the same convert → validate → createVirtualRecord
 * pipeline. The pipeline never mutates a source relation when a row fails
 * (conversion or validation happens before any write-back), so a fixed row can
 * be safely reprocessed and a still-broken row can be re-surfaced.
 *
 * The behaviours locked down here mirror "retry only the failed rows":
 *   - a row that failed conversion then PASSES once its value is edited leaves
 *     the failure list and is written exactly once;
 *   - a row that still fails after editing stays a failure, and its reason is
 *     refreshed (e.g. conversion_error → validation_error) on the retry pass;
 *   - successful retries never duplicate the rows that already imported in the
 *     first pass — the source relations grow by exactly the number of rows that
 *     actually succeeded;
 *   - the running success total across the initial pass and the retry pass is
 *     exact.
 *
 * These use the real createVirtualRecord so the "no duplicate records" claim is
 * asserted against the actual source-relation item counts, not a stub.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

// field-validation.js reads `window.t`/`window.tf` at call time, falling back to
// the message key when absent — provide an inert window so it never throws.
registerGlobalsTeardown();
globalThis.window = globalThis.window || {};

import {
  setVirtualRelationsDeps,
  buildVirtualRelationFromPipeline,
  createVirtualRecord,
} from '../client/src/core/virtual-relations.js';
import { importRowsIntoJoin, processJoinRow } from '../client/src/data/import.js';

// ─── Test fixtures ─────────────────────────────────────────────────────

/** Minimal resolveAttColumns: column def is either a kind string or an att obj. */
function resolveAttColumns(cols) {
  const names = Object.keys(cols || {});
  const types = names.map((n) => {
    const def = cols[n];
    if (typeof def === 'string') return def;
    if (def && def.attribute_kind) return def.attribute_kind[0];
    return 'string';
  });
  const atts = names.map((n) => (cols[n] && typeof cols[n] === 'object' ? cols[n] : null));
  return { names, types, atts };
}

/**
 * Creates a fresh Customer ⋈ Order virtual relation (Customer.name ==
 * Order.customer) with its own source data and wires the module deps to those
 * entities. Returns { rel, entities }.
 *
 * Virtual columns (built): 0 Customer.id (id), 1 Customer.name (string),
 * 2 Order.id (id), 3 Order.customer (string), 4 Order.total (number).
 */
function makeWorld() {
  const Customer = {
    pot: 'relation',
    name: 'Customer',
    columns: { id: 'id', name: 'string' },
    items: [[1, 'Alice'], [2, 'Bob']],
    log: [],
  };
  const Order = {
    pot: 'relation',
    name: 'Order',
    columns: { id: 'id', customer: 'string', total: 'number' },
    items: [[10, 'Alice', 100], [20, 'Bob', 200]],
    log: [],
  };
  const entities = { Customer, Order };

  setVirtualRelationsDeps({ getAllEntities: () => entities, resolveAttColumns });

  const base = { relation: Customer, columnNames: ['id', 'name'], columnTypes: ['id', 'string'], columnAtts: [null, null] };
  const pipeline = [{ type: 'join', joinType: 'inner', withRelation: 'Order', onColumns: [{ left: 1, right: 1 }] }];
  const built = buildVirtualRelationFromPipeline(base, pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

/**
 * Builds the relation state the import flow expects for a virtual relation. The
 * `atts` override lets a test attach `att.validations` to a virtual column so
 * validation (not just conversion) can fail. Defaults to no extra validations.
 */
function makeJoinState(rel, atts) {
  const names = Object.keys(rel.columns);
  const types = names.map((n) => {
    const def = rel.columns[n];
    if (typeof def === 'string') return def;
    return (def.attribute_kind && def.attribute_kind[0]) || 'string';
  });
  return {
    relation: rel,
    columnNames: names,
    columnTypes: types,
    columnAtts: atts || names.map(() => null),
  };
}

/**
 * Maps the imported file's three source columns to the editable virtual columns:
 *   srcIdx 0 → Customer.name (destIdx 1), srcIdx 1 → Order.customer (destIdx 3),
 *   srcIdx 2 → Order.total (destIdx 4, number).
 */
const JOIN_FIELDS = [
  { srcIdx: 0, destCol: 'name', destIdx: 1, kind: 'string' },
  { srcIdx: 1, destCol: 'customer', destIdx: 3, kind: 'string' },
  { srcIdx: 2, destCol: 'total', destIdx: 4, kind: 'number' },
];

/** Converts `total` to a number, throwing on a non-numeric value (others pass through). */
function convertValue(v, kind) {
  if (kind === 'number') {
    const n = parseFloat(v);
    if (isNaN(n)) throw new Error('bad number');
    return n;
  }
  return v;
}

// ─── Tests ─────────────────────────────────────────────────────────────

test('retry: a row fixed after a conversion error leaves the failure list and is written once', () => {
  const { rel, entities } = makeWorld();
  const st = makeJoinState(rel);
  const deps = { convertValue, createVirtualRecord };
  const custBefore = entities.Customer.items.length;
  const ordBefore = entities.Order.items.length;

  // First pass: one clean row imports, one row fails to convert `total`.
  const table = { rows: [
    ['Carol', 'Carol', '100'], // good → routed to a new Customer + Order
    ['Dave', 'Dave', 'oops'],  // total is not a number → conversion_error
  ] };
  const pass1 = importRowsIntoJoin(st, table, JOIN_FIELDS, {}, deps);

  assert.equal(pass1.imported, 1);
  assert.equal(pass1.failures.length, 1);
  assert.equal(pass1.failures[0].reason, 'conversion_error');
  assert.equal(pass1.failures[0].detail, 'total');
  assert.equal(pass1.failures[0].index, 2); // 1-based source row number
  // Only the good row created records; the failed row touched nothing.
  assert.equal(entities.Customer.items.length, custBefore + 1);
  assert.equal(entities.Order.items.length, ordBefore + 1);

  // Retry: edit the failed row's value and re-run ONLY the failed subset.
  const failed = pass1.failures[0];
  failed.srcRow[2] = '200';
  const pass2 = importRowsIntoJoin(st, { rows: [failed.srcRow] }, JOIN_FIELDS, {}, deps);

  assert.equal(pass2.imported, 1);
  assert.equal(pass2.failures.length, 0); // the fixed row left the failure list

  // No duplication: the row already imported in pass 1 is NOT re-created — the
  // source relations grew by exactly two (one per successful pass).
  assert.equal(entities.Customer.items.length, custBefore + 2);
  assert.equal(entities.Order.items.length, ordBefore + 2);

  // Running success total across both passes is exact.
  assert.equal(pass1.imported + pass2.imported, 2);
});

test('retry: a row that still fails stays a failure and gets an updated reason', () => {
  const { rel, entities } = makeWorld();
  // Make Customer.name (virtual col 1) required so a blank name is an ERROR.
  const atts = [null, { attribute_kind: ['string'], validations: [{ type: 'required' }] }, null, null, null];
  const st = makeJoinState(rel, atts);
  const deps = { convertValue, createVirtualRecord };
  const custBefore = entities.Customer.items.length;
  const ordBefore = entities.Order.items.length;

  // First pass: the row fails to convert `total` (conversion happens before
  // validation, so the reason is conversion_error).
  const pass1 = importRowsIntoJoin(st, { rows: [['Eve', 'Eve', 'oops']] }, JOIN_FIELDS, {}, deps);
  assert.equal(pass1.imported, 0);
  assert.equal(pass1.failures.length, 1);
  assert.equal(pass1.failures[0].reason, 'conversion_error');

  // Retry: fix the number but blank the (now required) name → still fails, but
  // the reason is refreshed from conversion_error to validation_error.
  const failed = pass1.failures[0];
  failed.srcRow[2] = '50'; // total now valid
  failed.srcRow[0] = '';   // name now empty → required validation fails
  const retry = processJoinRow(st, failed.srcRow, JOIN_FIELDS, {}, deps);

  assert.equal(retry.ok, false);
  assert.equal(retry.reason, 'validation_error');
  assert.notEqual(retry.reason, pass1.failures[0].reason); // reason was updated

  // Still failing → nothing was ever written to either source relation.
  assert.equal(entities.Customer.items.length, custBefore);
  assert.equal(entities.Order.items.length, ordBefore);
});

test('retry: a partial fix imports only the corrected rows without duplicating earlier successes', () => {
  const { rel, entities } = makeWorld();
  const st = makeJoinState(rel);
  const deps = { convertValue, createVirtualRecord };
  const custBefore = entities.Customer.items.length;
  const ordBefore = entities.Order.items.length;

  // First pass: two good rows import, two rows fail conversion.
  const table = { rows: [
    ['G1', 'G1', '10'],   // good
    ['B1', 'B1', 'bad'],  // conversion_error
    ['G2', 'G2', '20'],   // good
    ['B2', 'B2', 'nope'], // conversion_error
  ] };
  const pass1 = importRowsIntoJoin(st, table, JOIN_FIELDS, {}, deps);

  assert.equal(pass1.imported, 2);
  assert.equal(pass1.failures.length, 2);
  assert.equal(entities.Customer.items.length, custBefore + 2);
  assert.equal(entities.Order.items.length, ordBefore + 2);

  // Retry only the failed subset: fix B1, leave B2 still broken.
  pass1.failures[0].srcRow[2] = '30'; // B1 fixed
  // pass1.failures[1] (B2) intentionally left as 'nope'
  const retryTable = { rows: pass1.failures.map((f) => f.srcRow) };
  const pass2 = importRowsIntoJoin(st, retryTable, JOIN_FIELDS, {}, deps);

  assert.equal(pass2.imported, 1);            // only B1 succeeded
  assert.equal(pass2.failures.length, 1);     // B2 is still a failure
  assert.equal(pass2.failures[0].reason, 'conversion_error');

  // Running success total and exact source growth: the two pass-1 successes are
  // not re-created — total new records is 2 + 1 = 3 per source relation.
  assert.equal(pass1.imported + pass2.imported, 3);
  assert.equal(entities.Customer.items.length, custBefore + 3);
  assert.equal(entities.Order.items.length, ordBefore + 3);
});
