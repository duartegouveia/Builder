/**
 * Unit tests for `suggestWidenedBounds` in client/src/core/demo.js.
 *
 * This helper backs the demo "Generate data" dialog's one-click "Widen column
 * range" quick-fix (and its undo). Given a distribution + params and the column's
 * current `att.number` min/max, it returns widened bounds that push the offending
 * side(s) out far enough that `getDistributionRangeWarning` stops firing.
 *
 * Behaviour locked in here:
 *  - Only the offending side is moved; a side that already fits is left untouched.
 *  - The returned bound actually clears the warning (round-trip through
 *    getDistributionRangeWarning yields null / no clamp on that side).
 *  - Discrete distributions get integer bounds; continuous ones round outward.
 *  - Returns null when there is nothing to widen (no bounds, no CDF, already fits).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { suggestWidenedBounds, getDistributionRangeWarning } from '../client/src/core/demo.js';

test('uniform aboveMax: widens only the max outward until the warning clears', () => {
  const out = suggestWidenedBounds('uniform', { min: 10, max: 200 }, 0, 100);
  assert.ok(out, 'expected a suggestion');
  // The min side already fits (uniform starts at 10 > 0), so it is untouched.
  assert.equal(out.min, 0);
  // The max moves outward (past the original 100) far enough that the residual
  // clamped share falls under the advisory threshold — it need not cover the
  // full support, only quiet the warning.
  assert.ok(out.max > 100, `expected widened max > 100, got ${out.max}`);
  // Applying the new bounds clears the warning.
  const w = getDistributionRangeWarning('uniform', { min: 10, max: 200 }, out.min, out.max);
  assert.equal(w, null);
});

test('uniform belowMin: widens only the min outward until the warning clears', () => {
  const out = suggestWidenedBounds('uniform', { min: -50, max: 80 }, 0, 100);
  assert.ok(out, 'expected a suggestion');
  assert.ok(out.min < 0, `expected widened min < 0, got ${out.min}`);
  assert.equal(out.max, 100);
  const w = getDistributionRangeWarning('uniform', { min: -50, max: 80 }, out.min, out.max);
  assert.equal(w, null);
});

test('normal: both tails widen and the warning clears', () => {
  const out = suggestWidenedBounds('normal', { mean: 0, stddev: 50 }, -10, 10);
  assert.ok(out, 'expected a suggestion');
  assert.ok(out.min < -10, 'min should widen downward');
  assert.ok(out.max > 10, 'max should widen upward');
  const w = getDistributionRangeWarning('normal', { mean: 0, stddev: 50 }, out.min, out.max);
  assert.equal(w, null);
});

test('discrete (poisson) bounds are integers', () => {
  const out = suggestWidenedBounds('poisson', { lambda: 50 }, 0, 10);
  assert.ok(out, 'expected a suggestion');
  assert.equal(out.max, Math.floor(out.max), 'max should be an integer');
  assert.ok(out.max > 10, 'max should widen upward');
});

test('null when nothing clamps (distribution already fits the bounds)', () => {
  const out = suggestWidenedBounds('uniform', { min: 20, max: 80 }, 0, 100);
  assert.equal(out, null);
});

test('null when the column declares no bounds', () => {
  const out = suggestWidenedBounds('normal', { mean: 0, stddev: 50 }, null, null);
  assert.equal(out, null);
});

test('null for a distribution without a closed-form CDF (polynomial)', () => {
  const out = suggestWidenedBounds('polynomial', {}, 0, 100);
  assert.equal(out, null);
});
