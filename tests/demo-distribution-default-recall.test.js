/**
 * Tests that a numeric column's saved distribution mix
 * (att.demo_data_distributions) is surfaced by getColumnGenerationInfo so the
 * demo dialog can pre-populate its rows and offer "remember as default".
 *
 * The demo dialog (client/src/ui/advanced-search.js) reads two new fields off
 * each numeric "generate" entry:
 *   - `colIndex`            — index used with getAtt() to write the mix back.
 *   - `existingDistributions` — the column's persisted default mix (or null).
 *
 * Persistence itself rides on att.demo_data_distributions, which is the same
 * field generateNumberFromDistributions consumes as the per-attribute default,
 * so this suite locks in the read side of the round-trip.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  setDemoDeps,
  getColumnGenerationInfo
} from '../client/src/core/demo.js';

import {
  resolveColumnKind,
  isAttObject,
  getAtt
} from '../client/src/core/column-introspection.js';

setDemoDeps({
  resolveColumnKind,
  isAttObject,
  getAtt,
  isAuditAtt: () => false,
  getAuditKind: () => null,
  getColumnOptions: () => ({})
});
// Re-assert this file's module singletons before every test so another file's
// top-level setDemoDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setDemoDeps({
    resolveColumnKind,
    isAttObject,
    getAtt,
    isAuditAtt: () => false,
    getAuditKind: () => null,
    getColumnOptions: () => ({})
  });
});

/** Builds a numeric (float) attribute with an optional saved distribution mix. */
function numberAtt(distributions) {
  const att = { attribute_kind: ['float'], number: { min: 0, max: 100 } };
  if (distributions !== undefined) att.demo_data_distributions = distributions;
  return att;
}

/** Builds a relation state with an id column plus one numeric column. */
function makeState(att) {
  return {
    relation: { columns: { id: 'id', score: att }, items: [] },
    columnAtts: [null, att]
  };
}

/** Finds the generate-info entry for a column by name. */
function genEntry(st, name) {
  const info = getColumnGenerationInfo(st);
  return info.generate.find(c => c.name === name);
}

test('numeric column with no saved mix exposes existingDistributions = null', () => {
  const entry = genEntry(makeState(numberAtt()), 'score');
  assert.ok(entry, 'numeric column is generated');
  assert.equal(entry.numeric, true, 'flagged numeric');
  assert.equal(entry.existingDistributions, null, 'no saved mix → null');
});

test('numeric column surfaces its saved distribution mix verbatim', () => {
  const mix = [
    { type: 'normal', params: { mean: 50, stddev: 10 }, weight: 2 },
    { type: 'uniform', weight: 1 }
  ];
  const entry = genEntry(makeState(numberAtt(mix)), 'score');
  assert.ok(entry, 'numeric column is generated');
  assert.deepEqual(entry.existingDistributions, mix,
    'saved mix is passed through unchanged');
});

test('generate entry carries the column index for writing the mix back', () => {
  const entry = genEntry(makeState(numberAtt()), 'score');
  // id is index 0, score is index 1 in the columns map.
  assert.equal(entry.colIndex, 1, 'colIndex matches the columns-map position');
});

test('a non-array saved mix is normalized to null (defensive)', () => {
  // A malformed value should not be surfaced as a usable mix.
  const entry = genEntry(makeState(numberAtt('garbage')), 'score');
  assert.equal(entry.existingDistributions, null,
    'non-array demo_data_distributions degrades to null');
});
