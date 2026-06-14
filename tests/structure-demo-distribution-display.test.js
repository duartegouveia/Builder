/**
 * Tests for surfacing a numeric column's saved demo distribution mix
 * (att.demo_data_distributions) inside the structure/attribute editor —
 * client/src/views/structure.js.
 *
 * Two things are locked in here:
 *   - formatDemoDistributionSummary(distributions): turns the persisted mix into
 *     readable, localized lines (distribution name + optional weight + params),
 *     falling back to raw tokens when a translation is missing and degrading to
 *     an empty list for null / non-array / typeless input.
 *   - The clear affordance rides the normal structure save path: writing
 *     att.demo_data_distributions = null into pendingChanges and running it
 *     through applyAllStructureChanges persists the cleared default onto the
 *     attribute, exactly like every other structure edit.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  formatDemoDistributionSummary,
  applyAllStructureChanges,
  setStructureDeps,
} from '../client/src/views/structure.js';
import { isAttObject } from '../client/src/core/column-introspection.js';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

// structure.js reads window.t for localization. Provide just the keys the
// summary builder touches; anything else echoes the key, which is exactly how
// the real t() degrades and is what lets unknown distribution/param tokens fall
// back to their raw token.
const DICT = {
  'relation.structure.demo_dist_weight': 'weight',
  'relation.demo.distribution_normal': 'Normal (Gaussian)',
  'relation.demo.distribution_uniform': 'Uniform',
  'relation.demo.distribution_polynomial': 'Polynomial',
  'relation.demo.param_mean': 'mean',
  'relation.demo.param_stddev': 'stddev',
  'relation.demo.param_coefficients': 'coefficients',
};
registerGlobalsTeardown();
globalThis.window = { t: (k) => (k in DICT ? DICT[k] : k) };
globalThis.window.tf = (k) => window.t(k);

const structureDeps = {
  isAttObject,
  resolveAttColumns: (columns) => ({ names: Object.keys(columns), types: [], atts: [] }),
  buildColumnDependencies: () => {},
};
setStructureDeps(structureDeps);
// Re-assert this file's module singletons before every test so another file's
// top-level setStructureDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setStructureDeps(structureDeps);
});

test('null / non-array / typeless input yields an empty summary', () => {
  assert.deepEqual(formatDemoDistributionSummary(null), []);
  assert.deepEqual(formatDemoDistributionSummary('garbage'), []);
  assert.deepEqual(formatDemoDistributionSummary([{ weight: 2 }]), [],
    'entries without a type are skipped');
});

test('summary shows translated name, params, and a non-default weight', () => {
  const lines = formatDemoDistributionSummary([
    { type: 'normal', params: { mean: 50, stddev: 10 }, weight: 2 },
    { type: 'uniform', weight: 1 },
  ]);
  assert.equal(lines.length, 2);
  // Normal line: translated name + weight (2 ≠ default 1) + params.
  assert.match(lines[0], /Normal/);
  assert.match(lines[0], /weight 2/);
  assert.match(lines[0], /mean=50/);
  assert.match(lines[0], /stddev=10/);
  // Uniform line: weight 1 is the implicit default and must be omitted.
  assert.match(lines[1], /Uniform/);
  assert.doesNotMatch(lines[1], /weight/);
});

test('array params render as bracketed lists', () => {
  const lines = formatDemoDistributionSummary([
    { type: 'polynomial', params: { coefficients: [0, 1, 2] } },
  ]);
  assert.match(lines[0], /\[0, 1, 2\]/);
});

test('unknown distribution / param tokens fall back to the raw token', () => {
  const lines = formatDemoDistributionSummary([
    { type: 'made_up', params: { wat: 3 } },
  ]);
  assert.equal(lines.length, 1);
  assert.match(lines[0], /made_up/);
  assert.match(lines[0], /wat=3/);
});

test('clearing the saved mix persists through the structure save path', () => {
  const att = {
    attribute_kind: ['float'],
    number: { min: 0, max: 100 },
    demo_data_distributions: [{ type: 'normal', params: { mean: 1, stddev: 1 } }],
  };
  const st = {
    relation: { columns: { id: 'id', score: att }, items: [] },
  };
  const structureRows = [
    { name: 'id', kind: 'id', isAtt: false, originalKind: 'id' },
    { name: 'score', kind: 'float', isAtt: true, originalKind: 'float' },
  ];
  // Mirrors what the editor's Clear button stages: att.demo_data_distributions = null.
  const pendingChanges = { 1: { att: { demo_data_distributions: null } } };

  applyAllStructureChanges(st, structureRows, pendingChanges);

  assert.equal(st.relation.columns.score.demo_data_distributions, null,
    'cleared default is written onto the attribute');
});
