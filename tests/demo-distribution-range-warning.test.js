/**
 * Unit tests for `getDistributionRangeWarning` in client/src/core/demo.js.
 *
 * This advisory helper tells the demo UI how much generated data a distribution's
 * configured params would lose to the column's own `att.number` min/max clamping.
 * It estimates the actual share of values that would be clamped using each
 * distribution's closed-form CDF and only fires when that share is large enough
 * to matter. It returns a descriptor
 * `{belowMin, aboveMax, colMin, colMax, belowFraction, aboveFraction, fraction, percent}`
 * or `null` when too little (or nothing) would be clamped.
 *
 * Behaviour locked in here:
 *  - The clamped share is computed from each distribution's CDF: below =
 *    P(X < colMin), above = P(X > colMax) = 1 − cdf(colMax).
 *  - The warning only fires when the total clamped share reaches 5%; a single
 *    side is only reported when it reaches 1%.
 *  - `percent` is the rounded total clamped percentage, for display.
 *  - Every distribution with a closed-form CDF is covered, including the
 *    heavy-tailed `cauchy` and `pareto` (their clamped share is now exact).
 *  - Only `polynomial` produces no warning (its generator rescales to the bounds).
 *  - When the column declares no bounds (both colMin and colMax null), null.
 *  - Discrete distributions (poisson, binomial, zipf) use the integer-aware
 *    below = P(X ≤ ⌈colMin⌉ − 1).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { getDistributionRangeWarning } from '../client/src/core/demo.js';

// --- Explicit-range distributions (uniform / triangular) -------------------

test('uniform aboveMax only: most of the range sits past colMax', () => {
  const w = getDistributionRangeWarning('uniform', { min: 10, max: 200 }, 0, 100);
  assert.equal(w.belowMin, false);
  assert.equal(w.aboveMax, true);
  assert.equal(w.colMin, 0);
  assert.equal(w.colMax, 100);
  // (200-100)/(200-10) ≈ 52.6%
  assert.equal(w.percent, 53);
});

test('uniform belowMin only', () => {
  const w = getDistributionRangeWarning('uniform', { min: -50, max: 80 }, 0, 100);
  assert.equal(w.belowMin, true);
  assert.equal(w.aboveMax, false);
  assert.equal(w.percent, 38);
});

test('uniform both: straddles both column bounds', () => {
  const w = getDistributionRangeWarning('uniform', { min: -10, max: 250 }, 0, 100);
  assert.equal(w.belowMin, true);
  assert.equal(w.aboveMax, true);
  // below ≈ 3.8% (≥ 1% side epsilon), above ≈ 57.7%; total ≈ 61.5%
  assert.equal(w.percent, 62);
});

test('uniform fully in-range returns null', () => {
  assert.equal(getDistributionRangeWarning('uniform', { min: 10, max: 90 }, 0, 100), null);
});

test('uniform exactly at the column bounds returns null', () => {
  assert.equal(getDistributionRangeWarning('uniform', { min: 0, max: 100 }, 0, 100), null);
});

test('no column bounds (both null) returns null', () => {
  assert.equal(getDistributionRangeWarning('uniform', { min: -10, max: 250 }, null, null), null);
});

test('no column bounds (both undefined) returns null', () => {
  assert.equal(getDistributionRangeWarning('uniform', { min: -10, max: 250 }, undefined, undefined), null);
});

test('only colMax defined: belowMin can never fire', () => {
  const w = getDistributionRangeWarning('uniform', { min: -50, max: 250 }, null, 100);
  assert.equal(w.belowMin, false);
  assert.equal(w.aboveMax, true);
  assert.equal(w.colMin, null);
  assert.equal(w.colMax, 100);
});

test('only colMin defined: aboveMax can never fire', () => {
  const w = getDistributionRangeWarning('uniform', { min: -50, max: 250 }, 0, null);
  assert.equal(w.belowMin, true);
  assert.equal(w.aboveMax, false);
  assert.equal(w.colMin, 0);
  assert.equal(w.colMax, null);
});

test('uniform with absent params falls back to the column bounds (no clamping)', () => {
  // Generator uses colMin/colMax when uniform.min/max are absent, so nothing clamps.
  assert.equal(getDistributionRangeWarning('uniform', {}, 0, 100), null);
});

test('missing params object returns null (defaults stay within bounds)', () => {
  assert.equal(getDistributionRangeWarning('uniform', null, 0, 100), null);
  assert.equal(getDistributionRangeWarning('uniform', undefined, 0, 100), null);
});

test('triangular belowMin: symmetric triangle centred below colMin', () => {
  const w = getDistributionRangeWarning('triangular', { min: -50, max: 50, mode: 0 }, 0, 100);
  assert.equal(w.belowMin, true);
  assert.equal(w.aboveMax, false);
  assert.equal(w.percent, 50);
});

test('triangular aboveMax', () => {
  const w = getDistributionRangeWarning('triangular', { min: 10, max: 150, mode: 80 }, 0, 100);
  assert.equal(w.belowMin, false);
  assert.equal(w.aboveMax, true);
  assert.equal(w.percent, 26);
});

test('triangular fully in-range returns null', () => {
  assert.equal(getDistributionRangeWarning('triangular', { min: 10, max: 90, mode: 50 }, 0, 100), null);
});

test('triangular tiny tail below threshold returns null', () => {
  // Only ~1.8% of mass falls below colMin → under the 5% warning threshold.
  assert.equal(getDistributionRangeWarning('triangular', { min: -5, max: 50, mode: 20 }, 0, 100), null);
});

// --- Statistical distributions (CDF-based clamp share) ---------------------

test('normal: mean far above colMax → ~100% clamped above', () => {
  const w = getDistributionRangeWarning('normal', { mean: 500, stddev: 50 }, 0, 100);
  assert.equal(w.belowMin, false);
  assert.equal(w.aboveMax, true);
  assert.equal(w.percent, 100);
});

test('normal: comfortably inside → null (tiny tails under threshold)', () => {
  // ±5σ tails are far under 5%, so the old ±3σ heuristic over-warning is gone.
  assert.equal(getDistributionRangeWarning('normal', { mean: 50, stddev: 10 }, 0, 100), null);
});

test('normal: low mean clamps ~31% below colMin', () => {
  const w = getDistributionRangeWarning('normal', { mean: 10, stddev: 20 }, 0, 100);
  assert.equal(w.belowMin, true);
  assert.equal(w.aboveMax, false);
  assert.equal(w.percent, 31);
});

test('lognormal: long right tail just clears the 5% threshold', () => {
  const w = getDistributionRangeWarning('lognormal', { mu: 0, sigma: 1 }, 0, 5);
  assert.equal(w.aboveMax, true);
  assert.equal(w.percent, 5);
});

test('exponential: ~13.5% above a tight colMax', () => {
  const w = getDistributionRangeWarning('exponential', { lambda: 1 }, 0, 2);
  assert.equal(w.aboveMax, true);
  assert.equal(w.percent, 14);
});

test('gamma: ~41% above colMax', () => {
  const w = getDistributionRangeWarning('gamma', { shape: 2, scale: 50 }, 0, 100);
  assert.equal(w.aboveMax, true);
  assert.equal(w.percent, 41);
});

test('chi_squared: upper tail above colMax', () => {
  const w = getDistributionRangeWarning('chi_squared', { k: 4 }, 0, 5);
  assert.equal(w.aboveMax, true);
  assert.ok(w.percent >= 5);
});

test('student_t: symmetric heavy tails clamp on both sides', () => {
  const w = getDistributionRangeWarning('student_t', { nu: 5 }, -2, 2);
  assert.equal(w.belowMin, true);
  assert.equal(w.aboveMax, true);
});

test('binomial (discrete): large share above colMax', () => {
  const w = getDistributionRangeWarning('binomial', { n: 10, p: 0.5 }, 0, 3);
  assert.equal(w.aboveMax, true);
  assert.ok(w.percent > 50);
});

test('poisson (discrete): tail above colMax', () => {
  const w = getDistributionRangeWarning('poisson', { lambda: 3 }, 0, 5);
  assert.equal(w.aboveMax, true);
  assert.ok(w.percent >= 5);
});

test('zipf (discrete): mass beyond colMax', () => {
  const w = getDistributionRangeWarning('zipf', { s: 1, N: 100 }, 1, 10);
  assert.equal(w.aboveMax, true);
});

// --- Heavy-tailed distributions now get exact clamp shares -----------------

test('cauchy: clamped share computed from its CDF (both sides)', () => {
  const w = getDistributionRangeWarning('cauchy', { location: 0, scale: 1 }, 0, 1);
  assert.equal(w.belowMin, true);
  assert.equal(w.aboveMax, true);
  // 50% below 0 + 25% above 1 = 75%
  assert.equal(w.percent, 75);
});

test('pareto: clamped share above colMax', () => {
  const w = getDistributionRangeWarning('pareto', { alpha: 1, xmin: 1 }, 0, 5);
  assert.equal(w.aboveMax, true);
  assert.equal(w.percent, 20);
});

// --- No-warning paths ------------------------------------------------------

test('polynomial produces no warning (range tracks column bounds)', () => {
  assert.equal(getDistributionRangeWarning('polynomial', { coefficients: [0, 1] }, 0, 100), null);
});

test('unknown distribution returns null', () => {
  assert.equal(getDistributionRangeWarning('not_a_distribution', {}, 0, 100), null);
});

test('statistical distribution with no column bounds returns null', () => {
  assert.equal(getDistributionRangeWarning('normal', { mean: 500, stddev: 50 }, null, null), null);
});

test('fraction and percent stay consistent', () => {
  const w = getDistributionRangeWarning('normal', { mean: 10, stddev: 20 }, 0, 100);
  assert.equal(w.percent, Math.round(w.fraction * 100));
  assert.ok(Math.abs(w.fraction - (w.belowFraction + w.aboveFraction)) < 1e-9);
});
