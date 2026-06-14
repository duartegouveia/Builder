/**
 * Tests for validation during data import — client/src/data/import.js.
 *
 * Import flows run the severity-based field-validation engine (evaluateRow) on
 * every parsed row before accepting it:
 *   - corrections (trim/uppercase/…) are auto-applied in place and the row is
 *     still imported (counted as "corrected");
 *   - rows with an ERROR-severity result are rejected and NEVER written;
 *   - the post-import summary counts (imported / corrected / rejected) are exact;
 *   - accepted rows get contiguous ids — a rejected row never burns an id.
 *
 * Both import paths are exercised:
 *   - importRowsIntoRelation: appends accepted rows to a regular relation;
 *   - importRowsIntoJoin (via processJoinRow): routes accepted rows to a virtual
 *     (join) relation's source records through an injected createVirtualRecord.
 *
 * Everything is dependency-injected (convertValue / createVirtualRecord) so the
 * orchestration is tested without a DOM or the real write-back machinery.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

// field-validation.js reads `window.t`/`window.tf` at call time, falling back to
// the message key when absent — provide an inert window so it never throws.
registerGlobalsTeardown();
globalThis.window = globalThis.window || {};

import {
  importRowsIntoRelation,
  processJoinRow,
  importRowsIntoJoin,
  validateImportedRow,
} from '../client/src/data/import.js';

// ─── Test fixtures ─────────────────────────────────────────────────────

/** trim correction (auto-fix leading/trailing whitespace). */
const TRIM = { attribute_kind: ['string'], validations: [{ type: 'trim' }] };
/** uppercase correction (auto-fix casing). */
const UPPER = { attribute_kind: ['string'], validations: [{ type: 'uppercase' }] };
/** mandatory string: empty value is an ERROR that blocks the row. */
const REQUIRED = { attribute_kind: ['string'], mandatory: true };
/** recommended string: empty value is a WARNING (suspicious but allowed). */
const RECOMMENDED = { attribute_kind: ['string'], recomended: true };

/**
 * Builds a relation state from an ordered column definition object. Derives the
 * columnNames/columnTypes/columnAtts slices that evaluateRow + getAtt expect.
 * @param {Object} columns - name → kind string or attribute object.
 * @param {Array<Array>} [items] - seed rows for the relation.
 */
function makeState(columns, items = []) {
  const names = Object.keys(columns);
  const types = names.map((n) => {
    const def = columns[n];
    if (typeof def === 'string') return def;
    return (def.attribute_kind && def.attribute_kind[0]) || 'string';
  });
  const atts = names.map((n) => (columns[n] && typeof columns[n] === 'object' ? columns[n] : null));
  return {
    relation: { name: 'T', columns, items },
    columnNames: names,
    columnTypes: types,
    columnAtts: atts,
  };
}

/** Maps source column indices straight through to same-named dest columns. */
function mapping(destNames) {
  return destNames.map((name, srcIdx) => ({ srcIdx, destSelect: { value: name } }));
}

/** Identity value converter (import passes raw cell strings through). */
const identity = (v) => v;

// ─── validateImportedRow (shared building block) ───────────────────────

test('validateImportedRow reports corrections and applies them in place', () => {
  const st = makeState({ id: 'id', name: TRIM });
  const row = ['', '  Bob  '];
  const res = validateImportedRow(st, row);
  assert.equal(res.hasErrors, false);
  assert.equal(res.corrected, true);
  assert.equal(row[1], 'Bob'); // mutated in place
});

test('validateImportedRow flags an error row without throwing', () => {
  const st = makeState({ id: 'id', status: REQUIRED });
  const res = validateImportedRow(st, ['', '']);
  assert.equal(res.hasErrors, true);
  assert.ok(res.errors.length >= 1);
});

test('validateImportedRow reports warnings without flagging an error', () => {
  const st = makeState({ id: 'id', note: RECOMMENDED });
  const res = validateImportedRow(st, ['', '']);
  assert.equal(res.hasErrors, false);
  assert.equal(res.warned, true);
  assert.ok(res.warnings.length >= 1);
});

// ─── Regular import path ───────────────────────────────────────────────

test('regular import: clean row imports, correctable row is fixed, error row is rejected', () => {
  const st = makeState({ id: 'id', name: TRIM, code: UPPER, status: REQUIRED });
  const table = {
    rows: [
      ['Alice', 'AB', 'active'],   // clean
      ['  Bob  ', 'cd', 'active'], // correctable (trim + uppercase)
      ['Carol', 'EF', ''],         // error (status required)
    ],
  };

  const summary = importRowsIntoRelation(st, table, mapping(['name', 'code', 'status']), {
    convertValue: identity,
  });

  // Summary counts are exact.
  assert.equal(summary.imported, 2);
  assert.equal(summary.corrected, 1);
  assert.equal(summary.rejected, 1);
  assert.ok(summary.sampleErrors.length >= 1);

  // Only the two valid rows were written; the error row was dropped.
  assert.equal(st.relation.items.length, 2);
  assert.equal(st.relation.items[0][1], 'Alice');

  // Correctable row was fixed in place before being stored.
  assert.equal(st.relation.items[1][1], 'Bob');
  assert.equal(st.relation.items[1][2], 'CD');
});

test('regular import: warning-bearing rows are imported and counted with a sample', () => {
  const st = makeState({ id: 'id', name: 'string', note: RECOMMENDED });
  const table = {
    rows: [
      ['Alice', 'has note'], // clean
      ['Bob', ''],           // suspicious-but-allowed (recommended note empty)
    ],
  };

  const summary = importRowsIntoRelation(st, table, mapping(['name', 'note']), {
    convertValue: identity,
  });

  // Both rows are imported — warnings never block.
  assert.equal(summary.imported, 2);
  assert.equal(summary.rejected, 0);
  assert.equal(summary.warned, 1);
  assert.ok(summary.sampleWarnings.length >= 1);
  assert.ok(summary.sampleWarnings[0].message);
  assert.equal(st.relation.items.length, 2);
});

test('regular import: ids stay contiguous — a rejected row never burns an id', () => {
  const st = makeState({ id: 'id', name: 'string', status: REQUIRED }, []);
  const table = {
    rows: [
      ['First', 'ok'],   // accepted → id 1
      ['Bad', ''],       // rejected → no id consumed
      ['Third', 'ok'],   // accepted → id 2 (no gap)
    ],
  };

  importRowsIntoRelation(st, table, mapping(['name', 'status']), { convertValue: identity });

  assert.equal(st.relation.items.length, 2);
  assert.equal(st.relation.items[0][0], '1');
  assert.equal(st.relation.items[1][0], '2');
});

test('regular import: new ids continue after the existing max id', () => {
  const st = makeState({ id: 'id', name: 'string' }, [['5', 'Existing']]);
  const table = { rows: [['New']] };

  importRowsIntoRelation(st, table, mapping(['name']), { convertValue: identity });

  assert.equal(st.relation.items.length, 2);
  assert.equal(st.relation.items[1][0], '6');
});

test('regular import: all rows rejected leaves the relation untouched', () => {
  const st = makeState({ id: 'id', status: REQUIRED }, []);
  const table = { rows: [['']], };

  const summary = importRowsIntoRelation(st, table, mapping(['status']), { convertValue: identity });

  assert.equal(summary.imported, 0);
  assert.equal(summary.rejected, 1);
  assert.equal(st.relation.items.length, 0);
});

// ─── Join (virtual relation) import path ───────────────────────────────

/** Builds a virtual relation state plus the joinFields used by the import. */
function makeJoinWorld(columns) {
  const st = makeState(columns, []);
  const names = Object.keys(columns);
  const joinFields = names.map((destCol, i) => ({
    srcIdx: i,
    destCol,
    destIdx: i,
    kind: st.columnTypes[i],
  }));
  return { st, joinFields };
}

/**
 * Fake createVirtualRecord that records each routed row and reports success.
 * `matchOn` (a dest value) makes the matching record report `matched:true`.
 */
function fakeCreate(calls, matchOn) {
  return (relation, newRow) => {
    calls.push(newRow.slice());
    const matched = matchOn != null && newRow.includes(matchOn);
    return { ok: true, created: [{ relationName: 'X', existing: matched, matched }] };
  };
}

test('join import: clean row routes, correctable row is fixed, error row is rejected', () => {
  const { st, joinFields } = makeJoinWorld({ name: TRIM, code: UPPER, status: REQUIRED });
  const calls = [];
  const table = {
    rows: [
      ['Alice', 'AB', 'active'],   // clean
      ['  Bob  ', 'cd', 'active'], // correctable
      ['Carol', 'EF', ''],         // error
    ],
  };

  const res = importRowsIntoJoin(st, table, joinFields, {}, {
    convertValue: identity,
    createVirtualRecord: fakeCreate(calls),
  });

  // Counts are exact and only valid rows were routed.
  assert.equal(res.imported, 2);
  assert.equal(res.corrected, 1);
  assert.equal(res.failures.length, 1);
  assert.equal(calls.length, 2);

  // The rejected row carries the validation reason and its 1-based index.
  assert.equal(res.failures[0].reason, 'validation_error');
  assert.equal(res.failures[0].index, 3);
  // The failure pinpoints the offending column (status was required but empty).
  assert.equal(res.failures[0].column, 'status');
  assert.ok(res.sampleErrors.length >= 1);

  // The correctable row reached createVirtualRecord already fixed.
  assert.deepEqual(calls[1], ['Bob', 'CD', 'active']);
});

test('join import: warning-bearing rows are routed and counted with a sample', () => {
  const { st, joinFields } = makeJoinWorld({ name: 'string', note: RECOMMENDED });
  const calls = [];
  const table = {
    rows: [
      ['Alice', 'has note'], // clean
      ['Bob', ''],           // suspicious-but-allowed (recommended note empty)
    ],
  };

  const res = importRowsIntoJoin(st, table, joinFields, {}, {
    convertValue: identity,
    createVirtualRecord: fakeCreate(calls),
  });

  // Both rows are routed — warnings never block.
  assert.equal(res.imported, 2);
  assert.equal(res.failures.length, 0);
  assert.equal(res.warned, 1);
  assert.ok(res.sampleWarnings.length >= 1);
  assert.ok(res.sampleWarnings[0].message);
  assert.equal(calls.length, 2);
});

test('processJoinRow surfaces warnings on a routed row', () => {
  const { st, joinFields } = makeJoinWorld({ name: 'string', note: RECOMMENDED });
  const res = processJoinRow(st, ['Bob', ''], joinFields, {}, {
    convertValue: identity,
    createVirtualRecord: () => ({ ok: true, created: [] }),
  });

  assert.equal(res.ok, true);
  assert.equal(res.warned, true);
  assert.ok(res.warnings.length >= 1);
});

test('join import: matched records are counted', () => {
  const { st, joinFields } = makeJoinWorld({ name: 'string' });
  const calls = [];
  const table = { rows: [['Alice'], ['Bob']] };

  const res = importRowsIntoJoin(st, table, joinFields, {}, {
    convertValue: identity,
    createVirtualRecord: fakeCreate(calls, 'Alice'),
  });

  assert.equal(res.imported, 2);
  assert.equal(res.matched, 1);
});

test('processJoinRow: a conversion failure rejects the row before write-back', () => {
  const { st, joinFields } = makeJoinWorld({ name: 'string', amount: 'number' });
  const calls = [];
  const convertValue = (v, kind) => {
    if (kind === 'number' && isNaN(parseFloat(v))) throw new Error('bad number');
    return v;
  };

  const res = processJoinRow(st, ['Alice', 'not-a-number'], joinFields, {}, {
    convertValue,
    createVirtualRecord: fakeCreate(calls),
  });

  assert.equal(res.ok, false);
  assert.equal(res.reason, 'conversion_error');
  assert.equal(res.detail, 'amount');
  assert.equal(res.column, 'amount'); // offending column is pinpointed
  assert.equal(calls.length, 0); // never routed
});

test('processJoinRow: a write-back failure surfaces its reason', () => {
  const { st, joinFields } = makeJoinWorld({ name: 'string' });
  const res = processJoinRow(st, ['Alice'], joinFields, {}, {
    convertValue: identity,
    createVirtualRecord: () => ({ ok: false, reason: 'record_missing' }),
  });

  assert.equal(res.ok, false);
  assert.equal(res.reason, 'record_missing');
});
