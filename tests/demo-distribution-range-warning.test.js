/**
 * Unit tests for `getDistributionRangeWarning` in client/src/core/demo.js.
 *
 * This advisory helper tells the demo UI when a distribution's configured params
 * would produce values outside the column's own `att.number` min/max bounds —
 * i.e. when generated values would be clamped. It returns a descriptor
 * `{belowMin, aboveMax, colMin, colMax, estimated}` or `null` when nothing
 * would be clamped.
 *
 * Behaviour locked in here:
 *  - Explicit-range distributions (`uniform`, `triangular`) are checked against
 *    their entered `min`/`max` params; descriptors carry `estimated: false`.
 *  - Statistical distributions without explicit min/max (e.g. `normal`,
 *    `lognormal`, `exponential`, `gamma`) are checked against a practical spread
 *    estimated from their moments (mean ± 3·stddev); descriptors carry
 *    `estimated: true`.
 *  - Heavy-tailed / undefined-moment distributions (`cauchy`, `pareto`) and
 *    `polynomial` produce no warning (return null).
 *  - When the column declares no bounds (both colMin and colMax null), null.
 *  - belowMin fires when the low end < colMin; aboveMax when the high end > colMax.
 *  - Fully in-range params return null.
 *  - Non-finite / missing params are ignored.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { getDistributionRangeWarning } from '../client/src/core/demo.js';

test('aboveMax only: params.max exceeds colMax', () => {
  const w = getDistributionRangeWarning('uniform', { min: 10, max: 200 }, 0, 100);
  assert.deepEqual(w, { belowMin: false, aboveMax: true, colMin: 0, colMax: 100, estimated: false });
});

test('belowMin only: params.min below colMin', () => {
  const w = getDistributionRangeWarning('uniform', { min: -50, max: 80 }, 0, 100);
  assert.deepEqual(w, { belowMin: true, aboveMax: false, colMin: 0, colMax: 100, estimated: false });
});

test('both: params straddle both column bounds', () => {
  const w = getDistributionRangeWarning('uniform', { min: -10, max: 250 }, 0, 100);
  assert.deepEqual(w, { belowMin: true, aboveMax: true, colMin: 0, colMax: 100, estimated: false });
});

test('fully in-range params return null', () => {
  assert.equal(getDistributionRangeWarning('uniform', { min: 10, max: 90 }, 0, 100), null);
});

test('params equal to the column bounds are not flagged (strict inequality)', () => {
  assert.equal(getDistributionRangeWarning('uniform', { min: 0, max: 100 }, 0, 100), null);
});

test('no column bounds (both null) returns null', () => {
  assert.equal(getDistributionRangeWarning('uniform', { min: -10, max: 250 }, null, null), null);
});

test('no column bounds (both undefined) returns null', () => {
  assert.equal(getDistributionRangeWarning('uniform', { min: -10, max: 250 }, undefined, undefined), null);
});

test('triangular respects min/max handling like uniform', () => {
  const below = getDistributionRangeWarning('triangular', { min: -5, max: 50, mode: 20 }, 0, 100);
  assert.deepEqual(below, { belowMin: true, aboveMax: false, colMin: 0, colMax: 100, estimated: false });

  const above = getDistributionRangeWarning('triangular', { min: 10, max: 150, mode: 80 }, 0, 100);
  assert.deepEqual(above, { belowMin: false, aboveMax: true, colMin: 0, colMax: 100, estimated: false });

  const inRange = getDistributionRangeWarning('triangular', { min: 10, max: 90, mode: 50 }, 0, 100);
  assert.equal(inRange, null);
});

test('only colMax defined: belowMin can never fire', () => {
  const w = getDistributionRangeWarning('uniform', { min: -50, max: 250 }, null, 100);
  assert.deepEqual(w, { belowMin: false, aboveMax: true, colMin: null, colMax: 100, estimated: false });
});

test('only colMin defined: aboveMax can never fire', () => {
  const w = getDistributionRangeWarning('uniform', { min: -50, max: 250 }, 0, null);
  assert.deepEqual(w, { belowMin: true, aboveMax: false, colMin: 0, colMax: null, estimated: false });
});

test('missing params object returns null', () => {
  assert.equal(getDistributionRangeWarning('uniform', null, 0, 100), null);
  assert.equal(getDistributionRangeWarning('uniform', undefined, 0, 100), null);
});

test('non-finite params are ignored', () => {
  assert.equal(getDistributionRangeWarning('uniform', { min: NaN, max: Infinity }, 0, 100), null);
});

test('one finite param out of range still warns; non-finite sibling ignored', () => {
  const w = getDistributionRangeWarning('uniform', { min: NaN, max: 250 }, 0, 100);
  assert.deepEqual(w, { belowMin: false, aboveMax: true, colMin: 0, colMax: 100, estimated: false });
});

// --- Estimated-spread warnings for statistical distributions ---------------

test('normal: mean far above colMax warns with estimated:true', () => {
  // spread ≈ 500 ± 3·50 = [350, 650]; 650 > 100 → aboveMax
  const w = getDistributionRangeWarning('normal', { mean: 500, stddev: 50 }, 0, 100);
  assert.deepEqual(w, { belowMin: false, aboveMax: true, colMin: 0, colMax: 100, estimated: true });
});

test('normal: comfortably inside ±3σ window returns null', () => {
  // spread = 50 ± 3·10 = [20, 80], fully inside [0, 100]
  assert.equal(getDistributionRangeWarning('normal', { mean: 50, stddev: 10 }, 0, 100), null);
});

test('normal: low mean straddles colMin', () => {
  // spread = 10 ± 3·20 = [-50, 70]; -50 < 0 → belowMin
  const w = getDistributionRangeWarning('normal', { mean: 10, stddev: 20 }, 0, 100);
  assert.deepEqual(w, { belowMin: true, aboveMax: false, colMin: 0, colMax: 100, estimated: true });
});

test('lognormal: long right tail warns above colMax', () => {
  // hi = exp(0 + 3·1) ≈ 20.1 > 5 → aboveMax; lo = exp(-3) ≈ 0.05 ≥ 0
  const w = getDistributionRangeWarning('lognormal', { mu: 0, sigma: 1 }, 0, 5);
  assert.deepEqual(w, { belowMin: false, aboveMax: true, colMin: 0, colMax: 5, estimated: true });
});

test('exponential: spread reaches above a tight colMax', () => {
  // mean = 1, spread hi = 1 + 3·1 = 4 > 2 → aboveMax; lo clamped to 0
  const w = getDistributionRangeWarning('exponential', { lambda: 1 }, 0, 2);
  assert.deepEqual(w, { belowMin: false, aboveMax: true, colMin: 0, colMax: 2, estimated: true });
});

test('gamma: mean·scale spread exceeds colMax', () => {
  // mean = 2·50 = 100, sd = sqrt(2)·50 ≈ 70.7, hi ≈ 312 > 100 → aboveMax
  const w = getDistributionRangeWarning('gamma', { shape: 2, scale: 50 }, 0, 100);
  assert.deepEqual(w, { belowMin: false, aboveMax: true, colMin: 0, colMax: 100, estimated: true });
});

test('heavy-tailed distributions (cauchy) produce no warning', () => {
  assert.equal(getDistributionRangeWarning('cauchy', { location: 0, scale: 1 }, 0, 1), null);
});

test('polynomial produces no warning (range tracks column bounds)', () => {
  assert.equal(getDistributionRangeWarning('polynomial', { coefficients: [0, 1] }, 0, 100), null);
});

test('statistical distribution with no column bounds returns null', () => {
  assert.equal(getDistributionRangeWarning('normal', { mean: 500, stddev: 50 }, null, null), null);
});
