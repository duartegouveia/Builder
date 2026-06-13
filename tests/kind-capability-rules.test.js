/**
 * Tests that lock in the shared kind capability rules in
 * client/src/core/kind-registry.js — the single source of truth for what a
 * kind can do (render / edit / validate / calculate) plus the kind <-> type
 * resolution helpers.
 *
 * Why these exist: many views (cell renderers, editors, validation, demo
 * generation, derived fields) read their behaviour from this layer. A silent
 * change here would drift behaviour across all of them, so these tests pin the
 * contracts:
 *   - getKindCapabilities() for representative kinds (container, button, audit,
 *     expression, lookup/derived, registered-validate, plain string/number,
 *     unknown).
 *   - getKindFromType() reverse mapping + self-map fallback.
 *   - isContainerKind(), getAllKinds().
 *   - resolveColumnKind() (column-introspection) delegating to resolveKindType.
 *
 * These run under the existing `node --test tests/` harness with no DOM; the
 * capability layer is pure and does not touch window.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getKindCapabilities,
  getKindFromType,
  isContainerKind,
  getAllKinds,
  resolveKindType,
} from '../client/src/core/kind-registry.js';

import { resolveColumnKind } from '../client/src/core/column-introspection.js';

import {
  ATT_KIND_MAP,
  CONTAINER_KINDS,
  NUMERIC_EXPRESSION_KINDS,
  PROPOSITION_KINDS,
  SET_KINDS,
} from '../client/src/core/constants.js';

/* ------------------------------------------------------------------ *
 * getKindCapabilities — representative kinds
 * ------------------------------------------------------------------ */

test('getKindCapabilities: container kinds render but are not editable/validatable/computable', () => {
  for (const kind of CONTAINER_KINDS) {
    const caps = getKindCapabilities(kind);
    assert.equal(caps.kind, kind);
    assert.equal(caps.known, true, `${kind} should be a known kind`);
    assert.equal(caps.render, true, `${kind} should render`);
    assert.equal(caps.edit, false, `${kind} should not be editable`);
    assert.equal(caps.validate, false, `${kind} should not validate`);
    assert.equal(caps.calculate, false, `${kind} should not calculate`);
  }
});

test('getKindCapabilities: button renders but is not editable/validatable/computable', () => {
  const caps = getKindCapabilities('button');
  assert.deepEqual(
    { known: caps.known, render: caps.render, edit: caps.edit, validate: caps.validate, calculate: caps.calculate },
    { known: true, render: true, edit: false, validate: false, calculate: false },
  );
});

test('getKindCapabilities: audit kinds resolve to string, render, but are not editable', () => {
  for (const kind of ['created_by', 'last_modified_by', 'created_when', 'last_modified_when']) {
    const caps = getKindCapabilities(kind);
    assert.equal(caps.type, 'string', `${kind} resolves to internal string type`);
    assert.equal(caps.known, true);
    assert.equal(caps.render, true);
    assert.equal(caps.edit, false, `${kind} is system-written, not editable`);
    assert.equal(caps.validate, false);
    assert.equal(caps.calculate, false);
  }
});

test('getKindCapabilities: expression kinds are editable and computable', () => {
  const samples = ['addition', 'sine', 'and', 'union_set'];
  for (const kind of samples) {
    const caps = getKindCapabilities(kind);
    assert.equal(caps.known, true, `${kind} should be known`);
    assert.equal(caps.render, true);
    assert.equal(caps.edit, true, `${kind} should be editable`);
    assert.equal(caps.calculate, true, `${kind} should calculate`);
  }
  // Sanity: the samples really do belong to the expression kind sets.
  assert.ok(NUMERIC_EXPRESSION_KINDS.has('addition'));
  assert.ok(NUMERIC_EXPRESSION_KINDS.has('sine'));
  assert.ok(PROPOSITION_KINDS.has('and'));
  assert.ok(SET_KINDS.has('union_set'));
});

test('getKindCapabilities: lookup and derived calculate but are not editable', () => {
  for (const kind of ['lookup', 'derived']) {
    const caps = getKindCapabilities(kind);
    assert.equal(caps.known, true);
    assert.equal(caps.render, true);
    assert.equal(caps.edit, false, `${kind} is read-only`);
    assert.equal(caps.calculate, true, `${kind} is computed`);
    assert.equal(caps.validate, false);
  }
});

test('getKindCapabilities: plain string (text) is editable, not validatable/computable', () => {
  const caps = getKindCapabilities('text');
  assert.equal(caps.type, 'string');
  assert.equal(caps.known, true);
  assert.equal(caps.render, true);
  assert.equal(caps.edit, true);
  assert.equal(caps.validate, false);
  assert.equal(caps.calculate, false);
});

test('getKindCapabilities: number is editable and validatable via internal type', () => {
  const caps = getKindCapabilities('number');
  assert.equal(caps.type, 'number');
  assert.equal(caps.edit, true);
  assert.equal(caps.validate, true, 'number carries built-in value validation');
  assert.equal(caps.calculate, false);
});

test('getKindCapabilities: validatable internal types advertise validate', () => {
  for (const kind of ['email', 'tel', 'url', 'i18n', 'object', 'bundle']) {
    const caps = getKindCapabilities(kind);
    assert.equal(caps.validate, true, `${kind} should advertise validate`);
  }
});

test('getKindCapabilities: registered-validate kinds advertise validate', () => {
  // These kinds register a validate method in the KIND_REGISTRY.
  for (const kind of ['guid', 'ulid', 'credit_card', 'bank_account', 'isbn', 'regular_expression', 'fid']) {
    const caps = getKindCapabilities(kind);
    assert.equal(caps.validate, true, `${kind} has a registered validate method`);
    assert.equal(caps.edit, true, `${kind} is editable`);
  }
});

test('getKindCapabilities: unknown kind has no capabilities', () => {
  const caps = getKindCapabilities('definitely_not_a_kind');
  assert.deepEqual(caps, {
    kind: 'definitely_not_a_kind',
    type: 'definitely_not_a_kind',
    known: false,
    render: false,
    edit: false,
    validate: false,
    calculate: false,
  });
});

/* ------------------------------------------------------------------ *
 * getKindFromType — reverse mapping + self-map fallback
 * ------------------------------------------------------------------ */

test('getKindFromType: reverse-maps internal type tokens to the first matching kind', () => {
  // 'text' is the first ATT_KIND_MAP entry that maps to 'string'.
  assert.equal(getKindFromType('string'), 'text');
  assert.equal(getKindFromType('boolean'), 'checkbox');
  assert.equal(getKindFromType('relation'), 'association');
});

test('getKindFromType: self-mapping kinds round-trip', () => {
  // 'group' maps to 'group', so the reverse lookup returns it unchanged.
  assert.equal(getKindFromType('group'), 'group');
  assert.equal(getKindFromType('date'), 'date');
});

test('getKindFromType: unknown type falls back to itself', () => {
  assert.equal(getKindFromType('no_such_type'), 'no_such_type');
});

test('getKindFromType: composes with resolveKindType for self-mapping kinds', () => {
  // For a kind whose type token is unique to it, type->kind->type round-trips.
  const kind = 'gps';
  const type = resolveKindType(kind);
  assert.equal(getKindFromType(type), kind);
});

/* ------------------------------------------------------------------ *
 * isContainerKind
 * ------------------------------------------------------------------ */

test('isContainerKind: true only for layout containers', () => {
  for (const kind of CONTAINER_KINDS) {
    assert.equal(isContainerKind(kind), true, `${kind} is a container`);
  }
  for (const kind of ['text', 'number', 'button', 'lookup', 'addition', 'made_up']) {
    assert.equal(isContainerKind(kind), false, `${kind} is not a container`);
  }
});

/* ------------------------------------------------------------------ *
 * getAllKinds
 * ------------------------------------------------------------------ */

test('getAllKinds: returns the full ATT_KIND_MAP enumeration', () => {
  const all = getAllKinds();
  assert.ok(Array.isArray(all));
  assert.equal(all.length, Object.keys(ATT_KIND_MAP).length);
  // A few canonical members must be present.
  for (const kind of ['text', 'number', 'group', 'lookup', 'derived', 'guid', 'addition']) {
    assert.ok(all.includes(kind), `getAllKinds should include ${kind}`);
  }
  // Every returned key is a real ATT_KIND_MAP key.
  for (const kind of all) {
    assert.ok(Object.prototype.hasOwnProperty.call(ATT_KIND_MAP, kind));
  }
});

/* ------------------------------------------------------------------ *
 * resolveColumnKind — delegation to the capability layer
 * ------------------------------------------------------------------ */

test('resolveColumnKind: string column passes through unchanged', () => {
  assert.equal(resolveColumnKind('int'), 'int');
  assert.equal(resolveColumnKind('string'), 'string');
});

test('resolveColumnKind: attribute object resolves active kind via resolveKindType', () => {
  // First attribute_kind is used when no _active_kind is set, and is resolved
  // through the canonical capability layer ('checkbox' -> 'boolean').
  assert.equal(resolveColumnKind({ attribute_kind: ['checkbox'] }), 'boolean');
  assert.equal(resolveColumnKind({ attribute_kind: ['association'] }), 'relation');
});

test('resolveColumnKind: _active_kind overrides the first attribute_kind', () => {
  const col = { attribute_kind: ['text', 'checkbox'], _active_kind: 'checkbox' };
  assert.equal(resolveColumnKind(col), 'boolean');
});

test('resolveColumnKind: empty/invalid input defaults to string', () => {
  assert.equal(resolveColumnKind(null), 'string');
  assert.equal(resolveColumnKind({}), 'string');
  assert.equal(resolveColumnKind({ attribute_kind: [] }), 'string');
});
