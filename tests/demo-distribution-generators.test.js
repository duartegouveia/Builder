/**
 * Unit tests for the statistical distribution sample-data generators in
 * client/src/core/demo.js.
 *
 * The demo generator ships 16 statistical distributions (DISTRIBUTION_GENERATORS)
 * consumed by `generateNumberFromDistributions`. The file's own header comments
 * document several edge cases that this suite locks in:
 *
 *  - Drawn values are clamped to the column's `att.number` min/max bounds.
 *  - Values are rounded to `att.number.decimal_units`.
 *  - Output is ALWAYS finite — every generator, over many samples, must yield a
 *    finite, non-NaN number. (cauchy/pareto can produce extreme outliers; the
 *    NaN/Infinity guard in `generateNumberFromDistributions` catches them.)
 *  - When no distributions are configured, or a configured distribution names an
 *    unknown type, the function falls back to a uniform draw in [min, max]
 *    (default [0, 1000]).
 *  - The NaN/Infinity fallback actually fires when a generator returns a
 *    non-finite value (forced here by stubbing Math.random).
 *
 * `generateNumberFromDistributions` is self-contained (it does not read any of
 * the `setDemoDeps`-injected helpers), so no dependency wiring is needed.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  generateNumberFromDistributions,
  getDistributionNames
} from '../client/src/core/demo.js';

/** Builds a numeric attribute with the given number config + distribution list. */
function numberAtt(number, distributions) {
  return { number: number || {}, demo_data_distributions: distributions };
}

/** Builds a single-distribution config entry. */
function dist(type, params) {
  return { type, params: params || {}, weight: 1 };
}

/* ------------------------------ sanity ----------------------------------- */

test('exactly 16 distributions are registered', () => {
  const names = getDistributionNames();
  assert.equal(names.length, 16, 'there are 16 named distributions');
  // Spot-check a few documented members so the registry can't silently shrink.
  for (const expected of ['uniform', 'normal', 'cauchy', 'pareto', 'polynomial']) {
    assert.ok(names.includes(expected), `${expected} is registered`);
  }
});

test('result has the {input, value, error} number shape', () => {
  const res = generateNumberFromDistributions(numberAtt({}, [dist('normal')]));
  assert.ok(res && typeof res === 'object');
  assert.equal(typeof res.value, 'number');
  assert.equal(res.input, String(res.value));
  assert.equal(res.error, null);
});

/* --------------------- finiteness across all 16 -------------------------- */

test('every distribution yields finite, non-NaN values over many samples', () => {
  const names = getDistributionNames();
  const SAMPLES = 1500;
  for (const name of names) {
    const att = numberAtt({}, [dist(name)]);
    for (let i = 0; i < SAMPLES; i++) {
      const { value } = generateNumberFromDistributions(att);
      assert.equal(typeof value, 'number', `${name} produced a number`);
      assert.ok(Number.isFinite(value),
        `${name} sample ${i} is finite (got ${value})`);
      assert.ok(!Number.isNaN(value), `${name} sample ${i} is not NaN`);
    }
  }
});

test('heavy-tailed cauchy/pareto stay finite even with extreme params', () => {
  // Tiny alpha (pareto) and large scale (cauchy) maximise outlier magnitude;
  // the NaN/Infinity guard must still keep every draw finite.
  const configs = [
    numberAtt({}, [dist('cauchy', { location: 0, scale: 1e6 })]),
    numberAtt({}, [dist('pareto', { alpha: 0.0001, xmin: 1 })])
  ];
  for (const att of configs) {
    for (let i = 0; i < 2000; i++) {
      const { value } = generateNumberFromDistributions(att);
      assert.ok(Number.isFinite(value) && !Number.isNaN(value),
        `extreme draw ${i} is finite (got ${value})`);
    }
  }
});

/* ------------------------------ clamping --------------------------------- */

test('values are clamped to both min and max bounds', () => {
  // Wide-spread normal almost always exceeds the narrow [-5, 5] window, so the
  // clamp is exercised on both sides.
  const att = numberAtt({ min: -5, max: 5 },
    [dist('normal', { mean: 0, stddev: 1000 })]);
  for (let i = 0; i < 2000; i++) {
    const { value } = generateNumberFromDistributions(att);
    assert.ok(value >= -5, `value ${value} respects min`);
    assert.ok(value <= 5, `value ${value} respects max`);
  }
});

test('a min-only bound clamps the lower side', () => {
  const att = numberAtt({ min: 50 }, [dist('normal', { mean: 0, stddev: 100 })]);
  for (let i = 0; i < 1000; i++) {
    const { value } = generateNumberFromDistributions(att);
    assert.ok(value >= 50, `value ${value} respects min-only bound`);
  }
});

test('a max-only bound clamps the upper side', () => {
  const att = numberAtt({ max: -50 }, [dist('normal', { mean: 0, stddev: 100 })]);
  for (let i = 0; i < 1000; i++) {
    const { value } = generateNumberFromDistributions(att);
    assert.ok(value <= -50, `value ${value} respects max-only bound`);
  }
});

/* ------------------------------ rounding --------------------------------- */

test('values are rounded to decimal_units', () => {
  for (const decimals of [0, 1, 2, 3]) {
    const att = numberAtt({ min: 0, max: 1000, decimal_units: decimals },
      [dist('uniform', { min: 0, max: 1000 })]);
    for (let i = 0; i < 500; i++) {
      const { value } = generateNumberFromDistributions(att);
      assert.equal(value, parseFloat(value.toFixed(decimals)),
        `value ${value} rounded to ${decimals} decimals`);
    }
  }
});

test('decimal_units of 0 yields whole numbers', () => {
  const att = numberAtt({ min: 0, max: 1000, decimal_units: 0 },
    [dist('uniform', { min: 0, max: 1000 })]);
  for (let i = 0; i < 500; i++) {
    const { value } = generateNumberFromDistributions(att);
    assert.ok(Number.isInteger(value), `value ${value} is an integer`);
  }
});

/* --------------------------- uniform fallback ---------------------------- */

test('falls back to uniform [0, 1000] when no distributions are configured', () => {
  // null, undefined, empty array and non-array all take the fallback branch.
  for (const distributions of [null, undefined, [], 'not-an-array']) {
    const att = numberAtt({}, distributions);
    let min = Infinity, max = -Infinity;
    for (let i = 0; i < 2000; i++) {
      const { value } = generateNumberFromDistributions(att);
      assert.ok(Number.isFinite(value), 'fallback value is finite');
      assert.ok(value >= 0 && value <= 1000,
        `fallback value ${value} is within default [0, 1000]`);
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
    // The fallback is genuinely random, not a constant.
    assert.ok(max - min > 100, 'fallback draws span a wide range');
  }
});

test('empty-config fallback respects configured bounds', () => {
  const att = numberAtt({ min: 200, max: 300 }, []);
  for (let i = 0; i < 1000; i++) {
    const { value } = generateNumberFromDistributions(att);
    assert.ok(value >= 200 && value <= 300,
      `fallback value ${value} within configured bounds`);
  }
});

test('unknown distribution type falls back to a uniform draw', () => {
  const att = numberAtt({ min: 10, max: 20 },
    [dist('does_not_exist', { whatever: 1 })]);
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < 2000; i++) {
    const { value } = generateNumberFromDistributions(att);
    assert.ok(Number.isFinite(value), 'unknown-type value is finite');
    assert.ok(value >= 10 && value <= 20,
      `unknown-type value ${value} within bounds`);
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  assert.ok(max - min > 1, 'unknown-type fallback draws vary (not a constant)');
});

/* --------------------- spread / coverage --------------------------------- */

/**
 * Draws `samples` values for `att`, sorts each into one of `buckets` equal-width
 * bins spanning [min, max], and returns the count of distinct bins that received
 * at least one sample. A shaped distribution that genuinely spreads across the
 * range fills many bins; a buggy mapping that piles everything at one boundary
 * fills only one or two.
 */
function bucketCoverage(att, min, max, buckets, samples) {
  const hit = new Array(buckets).fill(false);
  const width = (max - min) / buckets;
  for (let i = 0; i < samples; i++) {
    const { value } = generateNumberFromDistributions(att);
    // Map value into a bin index, keeping the top edge inside the last bin.
    let idx = Math.floor((value - min) / width);
    if (idx < 0) idx = 0;
    if (idx >= buckets) idx = buckets - 1;
    hit[idx] = true;
  }
  return hit.reduce((n, b) => n + (b ? 1 : 0), 0);
}

test('polynomial samples spread across the range, not piled at one edge', () => {
  // Coefficients [10, 5] give evalPoly(x) = 10 + 5x, whose raw output over
  // x in [0, 1] is [10, 15] — entirely outside the [0, 1] unit interval. The
  // OLD naive mapping (lo + rawY * (hi - lo)) would send every draw far past
  // `max`, so clamping would pile 100% of samples into the single top bucket.
  // The normalised generator rescales [10, 15] back to [0, 1] first, so draws
  // must fan out across the whole [0, 100] column range.
  const att = numberAtt({ min: 0, max: 100 },
    [dist('polynomial', { coefficients: [10, 5] })]);
  const BUCKETS = 10;
  const covered = bucketCoverage(att, 0, 100, BUCKETS, 5000);
  assert.ok(covered >= 8,
    `polynomial fills most buckets (covered ${covered}/${BUCKETS})`);
});

test('a steep polynomial still spreads instead of bunching', () => {
  // A pure quadratic (coefficients [0, 0, 1]) → evalPoly(x) = x^2, raw range
  // [0, 1]. Even though it concentrates more mass toward the low end, the
  // normalised mapping must still reach across the column range, not collapse
  // onto a boundary.
  const att = numberAtt({ min: -50, max: 50 },
    [dist('polynomial', { coefficients: [0, 0, 1] })]);
  const BUCKETS = 10;
  const covered = bucketCoverage(att, -50, 50, BUCKETS, 5000);
  assert.ok(covered >= 7,
    `quadratic polynomial spreads across buckets (covered ${covered}/${BUCKETS})`);
});

test('triangular samples cover the range around the mode', () => {
  // Triangular over [min, max] should touch buckets on both sides of the mode.
  const att = numberAtt({ min: 0, max: 100 },
    [dist('triangular', { min: 0, max: 100, mode: 50 })]);
  const BUCKETS = 10;
  const covered = bucketCoverage(att, 0, 100, BUCKETS, 5000);
  assert.ok(covered >= 8,
    `triangular fills most buckets (covered ${covered}/${BUCKETS})`);
});

test('beta samples spread across its natural (0, 1) support', () => {
  // The beta generator emits values directly on (0, 1) — it does not rescale to
  // the column [min, max]. With a matching [0, 1] column, Beta(2, 2) (symmetric,
  // unimodal) should occupy the bulk of the interior buckets rather than
  // collapsing onto one bin.
  const att = numberAtt({ min: 0, max: 1 },
    [dist('beta', { alpha: 2, beta: 2 })]);
  const BUCKETS = 10;
  const covered = bucketCoverage(att, 0, 1, BUCKETS, 5000);
  assert.ok(covered >= 6,
    `beta fills several buckets (covered ${covered}/${BUCKETS})`);
});

/* -------------------- NaN/Infinity fallback fires ------------------------ */

test('non-finite generator output triggers the uniform fallback', () => {
  // Force lognormal to overflow to +Infinity by stubbing Math.random:
  //   1) weighted-selection draw (any value in [0, 1] selects the sole dist),
  //   2) randNormal's `u` — a tiny value makes sqrt(-2 ln u) large,
  //   3) randNormal's `v` — near 0 makes cos(2*pi*v) ~ 1, so z is large positive.
  // exp(large * huge sigma) overflows; with NO bounds configured, only the
  // NaN/Infinity guard (not clamping) can keep the result finite.
  const realRandom = Math.random;
  const queue = [0.5, 1e-320, 1e-6];
  let i = 0;
  Math.random = () => (i < queue.length ? queue[i++] : 0.5);
  try {
    const att = numberAtt({}, [dist('lognormal', { mu: 0, sigma: 1000 })]);
    const { value } = generateNumberFromDistributions(att);
    assert.ok(Number.isFinite(value) && !Number.isNaN(value),
      `overflowed draw replaced by finite fallback (got ${value})`);
    assert.ok(value >= 0 && value <= 1000,
      'fallback uses the default [0, 1000] range');
  } finally {
    Math.random = realRandom;
  }
});

test('the lognormal overflow scenario really would be non-finite unguarded', () => {
  // Guards the previous test: confirm the stubbed sequence does drive lognormal
  // to a non-finite value, so the fallback assertion is meaningful.
  const realRandom = Math.random;
  const queue = [1e-320, 1e-6];
  let i = 0;
  Math.random = () => (i < queue.length ? queue[i++] : 0.5);
  try {
    // Replicate randNormal(0, 1000) then exp(), mirroring the generator.
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    const raw = Math.exp(0 + z * 1000);
    assert.ok(!Number.isFinite(raw),
      `raw lognormal draw is non-finite (got ${raw})`);
  } finally {
    Math.random = realRandom;
  }
});
