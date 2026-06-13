/**
 * Tests for getValueOptionsForColumn in client/src/core/options.js.
 *
 * This helper decides which value choices a column offers to the conditional
 * rule builder's value picker:
 *   - boolean columns      → fixed true/false choices
 *   - select/radio columns → their defined option keys
 *   - lookup columns       → distinct non-empty values present in the data
 *   - open-ended columns   → null (the editor falls back to free text)
 *
 * The function takes injected accessors (getAtt, isLookupAtt, t) so it stays
 * decoupled from the structure view and import cycles. We pass the real
 * getAtt from column-introspection and the real isLookupAtt from lookups so
 * the kind detection matches production behaviour.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

// getColumnOptions resolves i18n option labels through the current language,
// which options.js now reads defensively (defaulting to 'pt' when no global
// `window` exists), so this test needs neither a global window nor to mutate
// shared global state.
import { getValueOptionsForColumn } from '../client/src/core/options.js';
import { getAtt } from '../client/src/core/column-introspection.js';
import { isLookupAtt } from '../client/src/core/lookups.js';

const deps = { getAtt, isLookupAtt, t: (k) => k };

/**
 * Builds a minimal relation state. `columns` is an array of
 * { name, type, att?, options? } describing each column in order.
 * Row data is supplied as an array of value arrays.
 */
function makeState(columns, items = []) {
  const columnNames = columns.map(c => c.name);
  const columnTypes = columns.map(c => c.type || 'text');
  const columnAtts = columns.map(c => c.att || null);
  const colDefs = {};
  const stOptions = {};
  columns.forEach(c => {
    colDefs[c.name] = c.att || c.type || 'text';
    if (c.options) stOptions[c.name] = c.options;
  });
  return {
    columnNames,
    columnTypes,
    columnAtts,
    options: stOptions,
    relation: { columns: colDefs, items }
  };
}

/* ================================================================== *
 * boolean columns
 * ================================================================== */

test('boolean column yields true/false choices', () => {
  const st = makeState([{ name: 'active', type: 'boolean' }]);
  const opts = getValueOptionsForColumn(st, 'active', deps);
  assert.ok(Array.isArray(opts));
  assert.deepEqual(opts.map(o => o.value), ['true', 'false']);
});

test('boolean labels come from the injected translation function', () => {
  const st = makeState([{ name: 'active', type: 'boolean' }]);
  const opts = getValueOptionsForColumn(st, 'active', {
    ...deps,
    t: (k) => (k === 'relation.common.yes' ? 'Sim' : k === 'relation.common.no' ? 'Não' : k)
  });
  assert.deepEqual(opts, [
    { value: 'true', label: 'Sim' },
    { value: 'false', label: 'Não' }
  ]);
});

/* ================================================================== *
 * select / radio columns
 * ================================================================== */

test('select column yields its option keys (st.options source)', () => {
  const st = makeState([
    { name: 'status', type: 'select', options: { open: 'Open', closed: 'Closed' } }
  ]);
  const opts = getValueOptionsForColumn(st, 'status', deps);
  assert.deepEqual(opts.map(o => o.value), ['open', 'closed']);
  assert.deepEqual(opts, [
    { value: 'open', label: 'Open' },
    { value: 'closed', label: 'Closed' }
  ]);
});

test('radio column yields its option keys from an inline att definition', () => {
  const att = {
    attribute_kind: ['radio'],
    options: { low: 'Low', high: 'High' }
  };
  const st = makeState([{ name: 'priority', type: 'radio', att }]);
  const opts = getValueOptionsForColumn(st, 'priority', deps);
  assert.deepEqual(opts.map(o => o.value), ['low', 'high']);
});

test('option key with empty/missing label falls back to the key itself', () => {
  const st = makeState([
    { name: 'status', type: 'select', options: { open: '', pending: null } }
  ]);
  const opts = getValueOptionsForColumn(st, 'status', deps);
  assert.deepEqual(opts, [
    { value: 'open', label: 'open' },
    { value: 'pending', label: 'pending' }
  ]);
});

/* ================================================================== *
 * lookup columns
 * ================================================================== */

test('lookup column yields distinct non-empty values present in the data', () => {
  const att = { attribute_kind: ['lookup'], lookup: { path: 'supplier.city' } };
  const items = [
    ['Lisbon'],
    ['Porto'],
    ['Lisbon'],   // duplicate → collapsed
    [''],         // empty → skipped
    [null],       // null → skipped
    [undefined],  // undefined → skipped
    ['Faro']
  ];
  const st = makeState([{ name: 'city', type: 'text', att }], items);
  const opts = getValueOptionsForColumn(st, 'city', deps);
  assert.deepEqual(opts.map(o => o.value), ['Lisbon', 'Porto', 'Faro']);
  assert.deepEqual(opts[0], { value: 'Lisbon', label: 'Lisbon' });
});

test('lookup column with no usable data yields null (free text)', () => {
  const att = { attribute_kind: ['lookup'], lookup: { path: 'supplier.city' } };
  const st = makeState([{ name: 'city', type: 'text', att }], [[''], [null]]);
  assert.equal(getValueOptionsForColumn(st, 'city', deps), null);
});

test('lookup values are coerced to strings', () => {
  const att = { attribute_kind: ['lookup'], lookup: { path: 'ref.count' } };
  const st = makeState([{ name: 'count', type: 'text', att }], [[1], [2], [1]]);
  const opts = getValueOptionsForColumn(st, 'count', deps);
  assert.deepEqual(opts.map(o => o.value), ['1', '2']);
});

/* ================================================================== *
 * open-ended columns → free text
 * ================================================================== */

test('plain text column with no options yields null (free text)', () => {
  const st = makeState([{ name: 'notes', type: 'text' }]);
  assert.equal(getValueOptionsForColumn(st, 'notes', deps), null);
});

test('number column with no options yields null (free text)', () => {
  const st = makeState([{ name: 'amount', type: 'number' }]);
  assert.equal(getValueOptionsForColumn(st, 'amount', deps), null);
});

test('a non-lookup column is never treated as a lookup even with row data', () => {
  const st = makeState([{ name: 'notes', type: 'text' }], [['a'], ['b']]);
  assert.equal(getValueOptionsForColumn(st, 'notes', deps), null);
});

/* ================================================================== *
 * edge cases
 * ================================================================== */

test('unknown column name yields null', () => {
  const st = makeState([{ name: 'a', type: 'text' }]);
  assert.equal(getValueOptionsForColumn(st, 'missing', deps), null);
});

test('options take precedence over boolean only when type is not boolean', () => {
  // boolean short-circuits before option lookup
  const st = makeState([
    { name: 'flag', type: 'boolean', options: { x: 'X' } }
  ]);
  const opts = getValueOptionsForColumn(st, 'flag', deps);
  assert.deepEqual(opts.map(o => o.value), ['true', 'false']);
});
