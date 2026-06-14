/**
 * Regression coverage for resilient analysis palettes: the analysis views must
 * keep series/clusters visually separable even when there are more dimensions
 * than curated palette entries, instead of cycling back to the first colour.
 *
 * `seriesColor` (pivot.js) is the exported representative of this pattern; the
 * cluster palette in clustering.js uses the identical golden-angle extension.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { seriesColor, CHART_COLORS } from '../client/src/views/pivot.js';

test('seriesColor returns the curated palette colours for the first entries', () => {
  for (let i = 0; i < CHART_COLORS.length; i++) {
    assert.equal(seriesColor(i), CHART_COLORS[i], `index ${i} should map to the curated palette`);
  }
});

test('seriesColor extends beyond the palette with generated HSL hues (no cycling back)', () => {
  const beyond = seriesColor(CHART_COLORS.length);
  assert.match(beyond, /^hsl\(/, 'colours past the palette length are generated HSL values');
  // The generated colour must not collide with the curated swatches.
  assert.ok(!CHART_COLORS.includes(beyond), 'generated colour must not reuse a curated hex colour');
});

test('seriesColor keeps a long run of series distinct (golden-angle separation)', () => {
  const N = CHART_COLORS.length + 24; // well past the palette
  const seen = new Set();
  for (let i = 0; i < N; i++) seen.add(seriesColor(i));
  // Allow for the tiny chance of an exact duplicate, but the run must stay
  // overwhelmingly distinct — a naive modulo-cycling palette would collapse to
  // CHART_COLORS.length unique colours.
  assert.ok(
    seen.size >= N - 1,
    `expected ~${N} distinct colours across a long series run, got ${seen.size}`,
  );
  assert.ok(seen.size > CHART_COLORS.length, 'a long run must produce more colours than the curated palette');
});

test('seriesColor is stable and defends against invalid indices', () => {
  assert.equal(seriesColor(3), seriesColor(3), 'same index yields the same colour');
  // Negative / non-finite indices fall back to index 0 rather than throwing.
  assert.equal(seriesColor(-5), CHART_COLORS[0]);
  assert.equal(seriesColor(NaN), CHART_COLORS[0]);
  assert.equal(seriesColor(2.9), CHART_COLORS[2], 'fractional indices floor to a palette slot');
});
