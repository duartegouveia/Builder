/**
 * Unit tests for `getDistributionRangeWarning` in client/src/core/demo.js.
 *
 * This advisory helper tells the demo UI when a range-based distribution's
 * entered params (`min`/`max`) fall outside the column's own `att.number`
 * min/max bounds — i.e. when generated values would be clamped. It returns a
 * descriptor `{belowMin, aboveMax, colMin, colMax}` or `null` when nothing
 * would be clamped.
 *
 * Behaviour locked in here (per the function's own header comments):
 *  - Only `uniform` and `triangular` distributions are checked (they expose
 *    explicit min/max params). All other distributions return null.
 *  - When the column declares no bounds (both colMin and colMax null), null.
 *  - belowMin fires when params.min < colMin; aboveMax when params.max > colMax.
 *  - Fully in-range params return null.
 *  - Non-finite / missing params are ignored.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { getDistributionRangeWarning } from '../client/src/core/demo.js';

test('aboveMax only: params.max exceeds colMax', () => {
  const w = getDistributionRangeWarning('uniform', { min: 10, max: 200 }, 0, 100);
  assert.deepEqual(w, { belowMin: false, aboveMax: true, colMin: 0, colMax: 100 });
});

test('belowMin only: params.min below colMin', () => {
  const w = getDistributionRangeWarning('uniform', { min: -50, max: 80 }, 0, 100);
  assert.deepEqual(w, { belowMin: true, aboveMax: false, colMin: 0, colMax: 100 });
});

test('both: params straddle both column bounds', () => {
  const w = getDistributionRangeWarning('uniform', { min: -10, max: 250 }, 0, 100);
  assert.deepEqual(w, { belowMin: true, aboveMax: true, colMin: 0, colMax: 100 });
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

test('non-range distribution (normal) returns null even when out of bounds', () => {
  assert.equal(getDistributionRangeWarning('normal', { mean: 500, stddev: 50 }, 0, 100), null);
});

test('triangular respects min/max handling like uniform', () => {
  const below = getDistributionRangeWarning('triangular', { min: -5, max: 50, mode: 20 }, 0, 100);
  assert.deepEqual(below, { belowMin: true, aboveMax: false, colMin: 0, colMax: 100 });

  const above = getDistributionRangeWarning('triangular', { min: 10, max: 150, mode: 80 }, 0, 100);
  assert.deepEqual(above, { belowMin: false, aboveMax: true, colMin: 0, colMax: 100 });

  const inRange = getDistributionRangeWarning('triangular', { min: 10, max: 90, mode: 50 }, 0, 100);
  assert.equal(inRange, null);
});

test('only colMax defined: belowMin can never fire', () => {
  const w = getDistributionRangeWarning('uniform', { min: -50, max: 250 }, null, 100);
  assert.deepEqual(w, { belowMin: false, aboveMax: true, colMin: null, colMax: 100 });
});

test('only colMin defined: aboveMax can never fire', () => {
  const w = getDistributionRangeWarning('uniform', { min: -50, max: 250 }, 0, null);
  assert.deepEqual(w, { belowMin: true, aboveMax: false, colMin: 0, colMax: null });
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
  assert.deepEqual(w, { belowMin: false, aboveMax: true, colMin: 0, colMax: 100 });
});
