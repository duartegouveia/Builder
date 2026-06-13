/**
 * Tests that lock in the per-cell attribute reading helpers in
 * client/src/core/column-introspection.js — getAtt and getAttProp.
 *
 * Why these exist: every column reads its configuration through these two
 * helpers on the render/edit paths. getAtt resolves the attribute object for a
 * column index (null for string types / missing entries); getAttProp reads a
 * single property with a fallback chain to an explicit fallback and then
 * DEFAULT_ATT. A silent regression here would change column behaviour app-wide,
 * so these tests pin the contracts.
 *
 * Companion to kind-capability-rules.test.js (Task #338 covered
 * isMultiType/getMultiBaseType/isMultiBehavior/isAttObject; getActiveKind /
 * resolveColumnKind are covered there too). These run under the existing
 * `node --test tests/` harness with no DOM — the helpers are pure.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { getAtt, getAttProp } from '../client/src/core/column-introspection.js';
import { DEFAULT_ATT } from '../client/src/core/constants.js';

/* ------------------------------------------------------------------ *
 * getAtt
 * ------------------------------------------------------------------ */

test('getAtt: returns null when st.columnAtts is absent', () => {
  assert.equal(getAtt({}, 0), null);
  assert.equal(getAtt({ columnAtts: undefined }, 0), null);
  assert.equal(getAtt({ columnAtts: null }, 0), null);
});

test('getAtt: returns null when the entry is a string', () => {
  const st = { columnAtts: ['int', 'string'] };
  assert.equal(getAtt(st, 0), null);
  assert.equal(getAtt(st, 1), null);
});

test('getAtt: returns null when the entry is missing', () => {
  const st = { columnAtts: [{ attribute_kind: ['text'] }] };
  // Index past the end of the array.
  assert.equal(getAtt(st, 5), null);
  // Explicitly undefined/null entries.
  assert.equal(getAtt({ columnAtts: [undefined] }, 0), null);
  assert.equal(getAtt({ columnAtts: [null] }, 0), null);
});

test('getAtt: returns the attribute object otherwise', () => {
  const att = { attribute_kind: ['number'], mandatory: true };
  const st = { columnAtts: [att] };
  assert.equal(getAtt(st, 0), att);
});

/* ------------------------------------------------------------------ *
 * getAttProp
 * ------------------------------------------------------------------ */

test('getAttProp: returns the att value when present', () => {
  const att = { attribute_kind: ['text'], mandatory: true, prefix: '$' };
  const st = { columnAtts: [att] };
  assert.equal(getAttProp(st, 0, 'mandatory'), true);
  assert.equal(getAttProp(st, 0, 'prefix'), '$');
});

test('getAttProp: an explicit falsy att value is returned, not treated as missing', () => {
  const att = { attribute_kind: ['text'], mandatory: false, prefix: '' };
  const st = { columnAtts: [att] };
  assert.equal(getAttProp(st, 0, 'mandatory', true), false);
  assert.equal(getAttProp(st, 0, 'prefix', 'X'), '');
});

test('getAttProp: falls back to the explicit fallback when the att lacks the prop', () => {
  const att = { attribute_kind: ['text'] };
  const st = { columnAtts: [att] };
  assert.equal(getAttProp(st, 0, 'no_such_prop', 'fallback'), 'fallback');
});

test('getAttProp: falls back to the explicit fallback when the att is missing', () => {
  // No columnAtts at all.
  assert.equal(getAttProp({}, 0, 'mandatory', 'fallback'), 'fallback');
  // String entry resolves to no att.
  assert.equal(getAttProp({ columnAtts: ['int'] }, 0, 'mandatory', 'fallback'), 'fallback');
});

test('getAttProp: falls back to DEFAULT_ATT[prop] when no explicit fallback is given', () => {
  const att = { attribute_kind: ['text'] };
  const st = { columnAtts: [att] };
  // att lacks the prop, no explicit fallback -> DEFAULT_ATT value.
  assert.equal(getAttProp(st, 0, 'mandatory'), DEFAULT_ATT.mandatory);
  assert.equal(getAttProp(st, 0, 'visible'), DEFAULT_ATT.visible);
  assert.equal(getAttProp(st, 0, 'save_to_database'), DEFAULT_ATT.save_to_database);
});

test('getAttProp: missing att with no explicit fallback returns DEFAULT_ATT[prop]', () => {
  assert.equal(getAttProp({}, 0, 'mandatory'), DEFAULT_ATT.mandatory);
  assert.equal(getAttProp({ columnAtts: ['int'] }, 0, 'visible'), DEFAULT_ATT.visible);
});

test('getAttProp: unknown prop with no fallback and no DEFAULT_ATT entry returns undefined', () => {
  const att = { attribute_kind: ['text'] };
  const st = { columnAtts: [att] };
  assert.equal(getAttProp(st, 0, 'totally_unknown_prop'), undefined);
});
