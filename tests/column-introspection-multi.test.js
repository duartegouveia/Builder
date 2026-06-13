/**
 * Tests for the multi-value and attribute-object detection helpers in
 * client/src/core/column-introspection.js.
 *
 * Why these exist: isMultiType, getMultiBaseType, isMultiBehavior and
 * isAttObject decide whether a column renders/edits as a multi-value field and
 * whether a column value is a rich attribute object vs a plain string type.
 * Many views read these to choose their render/edit path, so a silent
 * regression here would mis-render data across the app. resolveColumnKind is
 * already covered in kind-capability-rules.test.js; these are its untested
 * neighbours.
 *
 * These run under the existing `node --test tests/` harness with no DOM; the
 * helpers are pure and do not touch window.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isMultiType,
  getMultiBaseType,
  isMultiBehavior,
  isAttObject,
} from '../client/src/core/column-introspection.js';

/* ------------------------------------------------------------------ *
 * isMultiType — recognises the 'multi_' prefix on strings only
 * ------------------------------------------------------------------ */

test('isMultiType: true for multi_ prefixed type strings', () => {
  assert.equal(isMultiType('multi_int'), true);
  assert.equal(isMultiType('multi_string'), true);
  assert.equal(isMultiType('multi_'), true);
});

test('isMultiType: false for non-multi type strings', () => {
  assert.equal(isMultiType('int'), false);
  assert.equal(isMultiType('string'), false);
  // 'multi_' must be a prefix, not appear elsewhere.
  assert.equal(isMultiType('x_multi_int'), false);
});

test('isMultiType: false for non-string inputs', () => {
  assert.equal(isMultiType(null), false);
  assert.equal(isMultiType(undefined), false);
  assert.equal(isMultiType(123), false);
  assert.equal(isMultiType({}), false);
  assert.equal(isMultiType(['multi_int']), false);
});

/* ------------------------------------------------------------------ *
 * getMultiBaseType — strips the 'multi_' prefix, passes through the rest
 * ------------------------------------------------------------------ */

test('getMultiBaseType: strips the multi_ prefix from multi types', () => {
  assert.equal(getMultiBaseType('multi_int'), 'int');
  assert.equal(getMultiBaseType('multi_string'), 'string');
  assert.equal(getMultiBaseType('multi_'), '');
});

test('getMultiBaseType: passes non-multi types through unchanged', () => {
  assert.equal(getMultiBaseType('int'), 'int');
  assert.equal(getMultiBaseType('string'), 'string');
});

test('getMultiBaseType: passes non-string inputs through unchanged', () => {
  assert.equal(getMultiBaseType(null), null);
  assert.equal(getMultiBaseType(undefined), undefined);
  const obj = {};
  assert.equal(getMultiBaseType(obj), obj);
});

/* ------------------------------------------------------------------ *
 * isMultiBehavior — multi via type prefix OR att.multiple flag
 * ------------------------------------------------------------------ */

test('isMultiBehavior: true via the multi_ type prefix path', () => {
  assert.equal(isMultiBehavior('multi_int', null), true);
  // Type prefix wins even when att does not opt in.
  assert.equal(isMultiBehavior('multi_string', { multiple: false }), true);
});

test('isMultiBehavior: true via the att.multiple === true flag path', () => {
  assert.equal(isMultiBehavior('int', { multiple: true }), true);
  assert.equal(isMultiBehavior('string', { multiple: true }), true);
});

test('isMultiBehavior: false when neither path applies', () => {
  // With no att, the && short-circuits to the (falsy) att value itself.
  assert.ok(!isMultiBehavior('int', null));
  assert.equal(isMultiBehavior('int', {}), false);
  assert.equal(isMultiBehavior('int', { multiple: false }), false);
  // Only the strict boolean true counts, not a truthy value.
  assert.equal(isMultiBehavior('int', { multiple: 1 }), false);
});

/* ------------------------------------------------------------------ *
 * isAttObject — distinguishes rich attribute objects from string types
 * ------------------------------------------------------------------ */

test('isAttObject: true for objects carrying an attribute_kind array', () => {
  assert.equal(isAttObject({ attribute_kind: ['text'] }), true);
  // An empty attribute_kind array still marks it as an attribute object.
  assert.equal(isAttObject({ attribute_kind: [] }), true);
  assert.equal(isAttObject({ attribute_kind: ['association'], _active_kind: 'association' }), true);
});

test('isAttObject: false for plain string types', () => {
  assert.equal(isAttObject('int'), false);
  assert.equal(isAttObject('string'), false);
});

test('isAttObject: false for objects without an attribute_kind array', () => {
  assert.equal(isAttObject({}), false);
  // attribute_kind present but not an array does not count.
  assert.equal(isAttObject({ attribute_kind: 'text' }), false);
});

test('isAttObject: falsy for null/undefined inputs', () => {
  assert.ok(!isAttObject(null));
  assert.ok(!isAttObject(undefined));
});
