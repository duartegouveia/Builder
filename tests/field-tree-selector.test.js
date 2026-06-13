/**
 * Unit tests for the field-reference helpers in
 * client/src/ui/field-tree-selector.js.
 *
 * A "field reference" is either a numeric column index or a portable
 * dot-path string whose head segment is a column NAME. These tests guard the
 * conversion between internal (index) refs and portable (name/path) tokens, the
 * type/value/name/label resolvers, and `firstLeafRef`. A prior bug silently
 * collapsed unresolved tokens to column 0 on reload; several cases below lock in
 * that this no longer happens.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  fieldRefToPortable,
  fieldRefFromPortable,
  getFieldRefType,
  getFieldRefValue,
  getFieldRefName,
  getFieldRefLabel,
  firstLeafRef,
  isFieldRefResolvable,
} from '../client/src/ui/field-tree-selector.js';

/** Builds a minimal relation state object. */
function makeSt({ names, types, columns }) {
  return {
    columnNames: names,
    columnTypes: types || names.map(() => 'string'),
    relation: { columns: columns || {} },
  };
}

/** A bundle (structured) column with a nested member, for path-ref tests. */
function bundleColumns() {
  return {
    license: {
      attribute_kind: 'bundle',
      bundle: {
        members: [
          { name: 'expiry', type: 'date' },
          { name: 'issuer', members: [{ name: 'country', type: 'string' }] },
        ],
      },
    },
  };
}

/* ------------------------------- fieldRefToPortable ----------------------- */

test('fieldRefToPortable: numeric ref maps to its column name', () => {
  const st = makeSt({ names: ['id', 'name', 'age', 'salary'] });
  assert.equal(fieldRefToPortable(2, st), 'age');
  assert.equal(fieldRefToPortable(0, st), 'id');
});

test('fieldRefToPortable: out-of-range numeric ref returns the number', () => {
  const st = makeSt({ names: ['id', 'name'] });
  assert.equal(fieldRefToPortable(99, st), 99);
});

test('fieldRefToPortable: path-string ref is returned unchanged (already portable)', () => {
  const st = makeSt({ names: ['license'], columns: bundleColumns() });
  assert.equal(fieldRefToPortable('license.expiry', st), 'license.expiry');
});

/* ------------------------------ fieldRefFromPortable ---------------------- */

test('fieldRefFromPortable: numeric token passes through unchanged', () => {
  const st = makeSt({ names: ['id', 'name'] });
  assert.equal(fieldRefFromPortable(1, st), 1);
});

test('fieldRefFromPortable: known column name resolves to its current index', () => {
  const st = makeSt({ names: ['id', 'name', 'age', 'salary'] });
  assert.equal(fieldRefFromPortable('age', st), 2);
  assert.equal(fieldRefFromPortable('salary', st), 3);
});

test('fieldRefFromPortable: valid bundle path (known head) is preserved as a path', () => {
  const st = makeSt({ names: ['license'], columns: bundleColumns() });
  assert.equal(fieldRefFromPortable('license.expiry', st), 'license.expiry');
});

test('fieldRefFromPortable: unresolved column name is preserved, never col 0', () => {
  const st = makeSt({ names: ['id', 'name'] });
  const out = fieldRefFromPortable('ghost', st);
  assert.equal(out, 'ghost');
  assert.notEqual(out, 0);
});

test('fieldRefFromPortable: unresolved path (unknown head) is preserved, never col 0', () => {
  const st = makeSt({ names: ['id', 'name'] });
  const out = fieldRefFromPortable('ghost.field', st);
  assert.equal(out, 'ghost.field');
  assert.notEqual(out, 0);
});

test('fieldRef portable roundtrip restores the original index after reorder', () => {
  const st1 = makeSt({ names: ['id', 'name', 'age', 'salary'] });
  // Reorder columns; the name "age" moves from index 2 to index 1.
  const st2 = makeSt({ names: ['id', 'age', 'name', 'salary'] });
  const portable = fieldRefToPortable(2, st1); // -> 'age'
  assert.equal(portable, 'age');
  assert.equal(fieldRefFromPortable(portable, st1), 2);
  assert.equal(fieldRefFromPortable(portable, st2), 1); // follows the name, not stale index
});

/* -------------------------------- getFieldRefType ------------------------- */

test('getFieldRefType: numeric ref reads columnTypes', () => {
  const st = makeSt({ names: ['id', 'age'], types: ['int', 'int'] });
  assert.equal(getFieldRefType(st, 1), 'int');
});

test('getFieldRefType: single-segment name ref reads columnTypes by index', () => {
  const st = makeSt({ names: ['id', 'salary'], types: ['int', 'number'] });
  assert.equal(getFieldRefType(st, 'salary'), 'number');
});

test('getFieldRefType: unresolved single-segment name falls back to string', () => {
  const st = makeSt({ names: ['id', 'salary'], types: ['int', 'number'] });
  assert.equal(getFieldRefType(st, 'ghost'), 'string');
});

test('getFieldRefType: bundle member path resolves the member type', () => {
  const st = makeSt({ names: ['license'], types: ['string'], columns: bundleColumns() });
  assert.equal(getFieldRefType(st, 'license.expiry'), 'date');
  assert.equal(getFieldRefType(st, 'license.issuer.country'), 'string');
});

test('getFieldRefType: unknown member path falls back to string', () => {
  const st = makeSt({ names: ['license'], columns: bundleColumns() });
  assert.equal(getFieldRefType(st, 'license.nope'), 'string');
});

test('getFieldRefType: unresolved head falls back to string', () => {
  const st = makeSt({ names: ['id'] });
  assert.equal(getFieldRefType(st, 'ghost.x'), 'string');
});

/* -------------------------------- getFieldRefValue ------------------------ */

test('getFieldRefValue: numeric ref indexes the row', () => {
  const st = makeSt({ names: ['id', 'name'] });
  assert.equal(getFieldRefValue(['r1', 'Ana'], 1, st), 'Ana');
});

test('getFieldRefValue: bundle path walks the structured value object', () => {
  const st = makeSt({ names: ['license'], columns: bundleColumns() });
  const row = [{ expiry: '2026-01-01', issuer: { country: 'PT' } }];
  assert.equal(getFieldRefValue(row, 'license.expiry', st), '2026-01-01');
  assert.equal(getFieldRefValue(row, 'license.issuer.country', st), 'PT');
});

test('getFieldRefValue: missing row yields undefined', () => {
  const st = makeSt({ names: ['id'] });
  assert.equal(getFieldRefValue(null, 0, st), undefined);
});

test('getFieldRefValue: unresolved head yields undefined', () => {
  const st = makeSt({ names: ['id'] });
  assert.equal(getFieldRefValue(['x'], 'ghost.field', st), undefined);
});

test('getFieldRefValue: walking into a non-object yields undefined', () => {
  const st = makeSt({ names: ['license'], columns: bundleColumns() });
  assert.equal(getFieldRefValue(['scalar'], 'license.expiry', st), undefined);
});

/* -------------------------------- getFieldRefName ------------------------- */

test('getFieldRefName: numeric ref returns the column name', () => {
  const st = makeSt({ names: ['id', 'name'] });
  assert.equal(getFieldRefName(st, 1), 'name');
});

test('getFieldRefName: out-of-range numeric ref returns the stringified index', () => {
  const st = makeSt({ names: ['id'] });
  assert.equal(getFieldRefName(st, 5), '5');
});

test('getFieldRefName: path ref returns the path string', () => {
  const st = makeSt({ names: ['license'], columns: bundleColumns() });
  assert.equal(getFieldRefName(st, 'license.expiry'), 'license.expiry');
});

test('getFieldRefName: null ref returns empty string', () => {
  const st = makeSt({ names: ['id'] });
  assert.equal(getFieldRefName(st, null), '');
});

/* -------------------------------- getFieldRefLabel ------------------------ */

test('getFieldRefLabel: numeric ref uses the localizer when provided', () => {
  const st = makeSt({ names: ['id', 'name'] });
  const loc = (s, idx) => 'COL#' + idx;
  assert.equal(getFieldRefLabel(st, 1, loc), 'COL#1');
});

test('getFieldRefLabel: numeric ref falls back to the column name', () => {
  const st = makeSt({ names: ['id', 'name'] });
  assert.equal(getFieldRefLabel(st, 1), 'name');
});

test('getFieldRefLabel: multi-segment path uses a breadcrumb separator', () => {
  const st = makeSt({ names: ['license'], columns: bundleColumns() });
  assert.equal(getFieldRefLabel(st, 'license.issuer.country'), 'license › issuer › country');
});

test('getFieldRefLabel: path head is localized when resolvable', () => {
  const st = makeSt({ names: ['license'], columns: bundleColumns() });
  const loc = () => 'Licença';
  assert.equal(getFieldRefLabel(st, 'license.expiry', loc), 'Licença › expiry');
});

/* ------------------------------ isFieldRefResolvable --------------------- */

test('isFieldRefResolvable: in-range numeric ref resolves', () => {
  const st = makeSt({ names: ['id', 'name', 'age'] });
  assert.equal(isFieldRefResolvable(st, 0), true);
  assert.equal(isFieldRefResolvable(st, 2), true);
});

test('isFieldRefResolvable: out-of-range numeric ref does not resolve', () => {
  const st = makeSt({ names: ['id', 'name'] });
  assert.equal(isFieldRefResolvable(st, 2), false);
  assert.equal(isFieldRefResolvable(st, 99), false);
  assert.equal(isFieldRefResolvable(st, -1), false);
});

test('isFieldRefResolvable: known column name resolves', () => {
  const st = makeSt({ names: ['id', 'name', 'age'] });
  assert.equal(isFieldRefResolvable(st, 'name'), true);
  assert.equal(isFieldRefResolvable(st, 'age'), true);
});

test('isFieldRefResolvable: unknown column name does not resolve', () => {
  const st = makeSt({ names: ['id', 'name'] });
  assert.equal(isFieldRefResolvable(st, 'ghost'), false);
});

test('isFieldRefResolvable: dot-path with a known head resolves', () => {
  const st = makeSt({ names: ['license'], columns: bundleColumns() });
  assert.equal(isFieldRefResolvable(st, 'license.expiry'), true);
  // Resolution is by HEAD only — a bogus member still resolves if the head exists.
  assert.equal(isFieldRefResolvable(st, 'license.nope'), true);
});

test('isFieldRefResolvable: dot-path with an unknown head does not resolve', () => {
  const st = makeSt({ names: ['id', 'name'] });
  assert.equal(isFieldRefResolvable(st, 'ghost.field'), false);
});

test('isFieldRefResolvable: missing columnNames or non-ref input does not resolve', () => {
  assert.equal(isFieldRefResolvable({}, 'name'), false);
  assert.equal(isFieldRefResolvable({}, 0), false);
  const st = makeSt({ names: ['id'] });
  assert.equal(isFieldRefResolvable(st, null), false);
  assert.equal(isFieldRefResolvable(st, undefined), false);
});

/* --------------------------------- firstLeafRef -------------------------- */

test('firstLeafRef: plain columns return the first column index', () => {
  const st = makeSt({ names: ['id', 'name'] });
  assert.equal(firstLeafRef(st), 0);
});

test('firstLeafRef: descends into a group container to the first member leaf', () => {
  const st = makeSt({
    names: ['grp', 'a', 'b'],
    columns: {
      grp: { attribute_kind: 'group' },
      a: { in_group: 'grp' },
      b: {},
    },
  });
  // grp(0) is a container; its first member is "a" at index 1.
  assert.equal(firstLeafRef(st), 1);
});

test('firstLeafRef: a leading bundle yields its first member as a dot-path', () => {
  const st = makeSt({ names: ['license'], columns: bundleColumns() });
  assert.equal(firstLeafRef(st), 'license.expiry');
});
