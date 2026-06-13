/**
 * Unit tests for normalizeBundleMember in client/src/views/structure.js, the
 * pure normalization that backs the guided bundle-members editor.
 *
 * These guard the round-trip integrity of bundle member descriptors so that
 * editing a member through the form never silently drops member metadata that
 * the form doesn't surface (e.g. `options` for select members), and that name/
 * kind canonicalization plus nested-bundle recursion behave correctly.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { normalizeBundleMember } from '../client/src/views/structure.js';

test('preserves member properties the form does not surface (select options)', () => {
  const original = {
    name: 'status',
    attribute_kind: 'select',
    options: { open: 'Open', closed: 'Closed' },
  };
  const out = normalizeBundleMember(original);
  assert.deepEqual(out.options, { open: 'Open', closed: 'Closed' });
  assert.equal(out.name, 'status');
  assert.equal(out.attribute_kind, 'select');
});

test('preserves arbitrary extra keys across normalization', () => {
  const out = normalizeBundleMember({
    name: 'amount',
    attribute_kind: 'float',
    min: 0,
    max: 100,
    custom_meta: { foo: 'bar' },
  });
  assert.equal(out.min, 0);
  assert.equal(out.max, 100);
  assert.deepEqual(out.custom_meta, { foo: 'bar' });
});

test('does not mutate the original member object', () => {
  const original = { name: 'x', attribute_kind: 'select', options: { a: 'A' } };
  const out = normalizeBundleMember(original);
  out.options.a = 'CHANGED';
  out.name = 'y';
  assert.equal(original.options.a, 'A');
  assert.equal(original.name, 'x');
});

test('string members become { name, attribute_kind: "string" }', () => {
  assert.deepEqual(normalizeBundleMember('label'), { name: 'label', attribute_kind: 'string' });
});

test('canonicalizes name from key and kind from kind/type aliases', () => {
  const out = normalizeBundleMember({ key: 'qty', kind: 'int', options: { keep: 'me' } });
  assert.equal(out.name, 'qty');
  assert.equal(out.attribute_kind, 'int');
  assert.equal(out.key, undefined);
  assert.equal(out.kind, undefined);
  assert.equal(out.type, undefined);
  assert.deepEqual(out.options, { keep: 'me' });
});

test('array attribute_kind collapses to its first token', () => {
  const out = normalizeBundleMember({ name: 'n', attribute_kind: ['date', 'datetime'] });
  assert.equal(out.attribute_kind, 'date');
});

test('defaults missing kind to string', () => {
  assert.equal(normalizeBundleMember({ name: 'n' }).attribute_kind, 'string');
});

test('recurses into nested bundle members and preserves their metadata', () => {
  const out = normalizeBundleMember({
    name: 'address',
    attribute_kind: 'bundle',
    members: [
      { name: 'country', attribute_kind: 'select', options: { pt: 'Portugal' } },
      'city',
    ],
  });
  assert.equal(out.attribute_kind, 'bundle');
  assert.equal(out.members.length, 2);
  assert.deepEqual(out.members[0].options, { pt: 'Portugal' });
  assert.deepEqual(out.members[1], { name: 'city', attribute_kind: 'string' });
});

test('nested bundle reads legacy "properties" and rewrites to "members"', () => {
  const out = normalizeBundleMember({
    name: 'geo',
    kind: 'bundle',
    properties: [{ name: 'lat', kind: 'float' }],
  });
  assert.equal(out.attribute_kind, 'bundle');
  assert.equal(out.properties, undefined);
  assert.equal(out.members.length, 1);
  assert.equal(out.members[0].name, 'lat');
  assert.equal(out.members[0].attribute_kind, 'float');
});

test('preserves omit_label_in_composite and label when present', () => {
  const out = normalizeBundleMember({
    name: 'n',
    attribute_kind: 'string',
    omit_label_in_composite: true,
    label: { pt: 'Nome', en: 'Name' },
  });
  assert.equal(out.omit_label_in_composite, true);
  assert.deepEqual(out.label, { pt: 'Nome', en: 'Name' });
});
