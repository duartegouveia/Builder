/**
 * Unit tests for the per-column MULTI-distribution path of the demo data
 * generator in client/src/core/demo.js.
 *
 * Task #238 let a single numeric demo column carry several weighted statistical
 * distributions (e.g. 70% normal + 30% uniform). At generation time the
 * per-column override block in `generateDemoDataForEntity` flows that config
 * through `generateNumberWithDistributions` →
 * `generateNumberFromDistributions`, which does the weighted selection. These
 * tests lock in that behaviour end-to-end (config → generated cell), guarding
 * against a regression that silently breaks the blend.
 *
 * What is asserted:
 *  - A `{ distributions: [...] }` column config produces values drawn from BOTH
 *    configured modes, in roughly the configured weight split.
 *  - The legacy single `{ distribution, params }` column config still works.
 *  - Unknown distribution types are filtered out: a mix keeps only the known
 *    ones, and an all-unknown list falls back to the column's default generator.
 *  - Generated values respect the column's min/max bounds and decimal rounding.
 *
 * The real introspection helpers (`resolveColumnKind`, `getAtt`, ...) are wired
 * via `setDemoDeps` so the test exercises the same dependency path the Relation
 * Builder uses at runtime, mirroring tests/demo-bundle-generation.test.js.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  setDemoDeps,
  generateDemoDataForEntity
} from '../client/src/core/demo.js';

import {
  resolveColumnKind,
  isAttObject,
  getAtt,
  isMultiType,
  getMultiBaseType
} from '../client/src/core/column-introspection.js';

setDemoDeps({
  resolveColumnKind,
  isAttObject,
  getAtt,
  isMultiType,
  getMultiBaseType,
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
    isMultiType,
    getMultiBaseType,
    isAuditAtt: () => false,
    getAuditKind: () => null,
    getColumnOptions: () => ({})
  });
});

/**
 * Builds a relation state with an id column plus one numeric column named
 * `score`. `kind` is the numeric attribute kind ('number', 'int', 'float',
 * 'range') and `number` is the column's `att.number` config (min/max/decimals).
 */
function makeState(kind, number) {
  const att = { attribute_kind: [kind], number: number || {} };
  return {
    relation: {
      columns: { id: 'id', score: att },
      items: []
    },
    columnAtts: [null, att]
  };
}

/** Unwraps the numeric value from a generated cell (number kind wraps it). */
function numValue(cell) {
  return (cell && typeof cell === 'object' && 'value' in cell) ? cell.value : cell;
}

/** Generates `count` rows and returns the numeric value of the score column. */
function generateScores(kind, number, columnConfig, count) {
  const st = makeState(kind, number);
  const rows = generateDemoDataForEntity(st, count, columnConfig);
  assert.equal(rows.length, count, `${count} rows generated`);
  return rows.map(row => numValue(row[1]));
}

/* --------------------- weighted blend across two modes ------------------- */

test('multi-distribution config draws from both modes in ~configured split', () => {
  // Two non-overlapping uniform windows so each draw is unambiguously
  // attributable to one mode. 70% low [0,10], 30% high [1000,1010].
  const config = {
    score: {
      distributions: [
        { type: 'uniform', params: { min: 0, max: 10 }, weight: 70 },
        { type: 'uniform', params: { min: 1000, max: 1010 }, weight: 30 }
      ]
    }
  };
  const N = 4000;
  const values = generateScores('int', {}, config, N);

  let low = 0, high = 0;
  for (const v of values) {
    assert.ok(Number.isFinite(v), `value ${v} is finite`);
    if (v <= 500) low++;
    else high++;
  }

  // Both modes must actually appear — the blend is not collapsing to one.
  assert.ok(low > 0, 'low-mode draws appear');
  assert.ok(high > 0, 'high-mode draws appear');

  const lowFrac = low / N;
  // Expect ~0.70; allow generous slack for randomness while still proving the
  // weighting is honoured (a broken blend would be ~0.5 or all-or-nothing).
  assert.ok(lowFrac > 0.6 && lowFrac < 0.8,
    `low-mode fraction ${lowFrac.toFixed(3)} is near the configured 0.70`);
});

test('a heavily skewed weight split is honoured', () => {
  // 95% low, 5% high — the rare mode should still surface but stay rare.
  const config = {
    score: {
      distributions: [
        { type: 'uniform', params: { min: 0, max: 10 }, weight: 95 },
        { type: 'uniform', params: { min: 1000, max: 1010 }, weight: 5 }
      ]
    }
  };
  const N = 4000;
  const values = generateScores('int', {}, config, N);
  const high = values.filter(v => v > 500).length;
  const highFrac = high / N;
  assert.ok(highFrac > 0.01 && highFrac < 0.12,
    `high-mode fraction ${highFrac.toFixed(3)} is near the configured 0.05`);
});

/* --------------------------- legacy single config ------------------------ */

test('legacy single { distribution, params } config still generates values', () => {
  const config = {
    score: { distribution: 'uniform', params: { min: 100, max: 110 } }
  };
  const values = generateScores('int', {}, config, 500);
  for (const v of values) {
    assert.ok(Number.isFinite(v), `value ${v} is finite`);
    assert.ok(v >= 100 && v <= 110,
      `legacy-config value ${v} stays in the configured [100, 110] window`);
  }
});

/* --------------------- unknown distribution filtering -------------------- */

test('unknown distribution types are filtered out of a mixed list', () => {
  // Only the known `uniform` entry should survive; the bogus one is dropped, so
  // every value falls inside the uniform window (no fall-through to defaults).
  const config = {
    score: {
      distributions: [
        { type: 'not_a_real_distribution', params: { min: 0, max: 1 }, weight: 50 },
        { type: 'uniform', params: { min: 500, max: 510 }, weight: 50 }
      ]
    }
  };
  const values = generateScores('int', {}, config, 1000);
  for (const v of values) {
    assert.ok(v >= 500 && v <= 510,
      `value ${v} came from the surviving known distribution only`);
  }
});

test('an all-unknown distribution list falls back to the default generator', () => {
  // With nothing left after filtering, the override block is skipped and the
  // column's default numeric generator runs (bounded by att.number). The bound
  // proves we left the override path rather than crashing on an empty list.
  const config = {
    score: {
      distributions: [
        { type: 'bogus_one', params: {}, weight: 1 },
        { type: 'bogus_two', params: {}, weight: 1 }
      ]
    }
  };
  const values = generateScores('int', { min: 20, max: 40 }, config, 500);
  let min = Infinity, max = -Infinity;
  for (const v of values) {
    assert.ok(Number.isFinite(v), `fallback value ${v} is finite`);
    assert.ok(v >= 20 && v <= 40,
      `fallback value ${v} respects the column bounds`);
    min = Math.min(min, v);
    max = Math.max(max, v);
  }
  assert.ok(max - min > 1, 'fallback draws vary (not a frozen constant)');
});

/* ----------------------- bounds & decimal rounding ----------------------- */

test('multi-distribution values are clamped to the column min/max', () => {
  // Both modes deliberately sit outside the narrow [200, 300] column window, so
  // every draw must be clamped back into range on one side or the other.
  const config = {
    score: {
      distributions: [
        { type: 'uniform', params: { min: 0, max: 10 }, weight: 50 },
        { type: 'uniform', params: { min: 1000, max: 1010 }, weight: 50 }
      ]
    }
  };
  const values = generateScores('number', { min: 200, max: 300 }, config, 1000);
  for (const v of values) {
    assert.ok(v >= 200 && v <= 300,
      `value ${v} clamped into the configured [200, 300] bounds`);
  }
});

test('multi-distribution values respect decimal_units rounding', () => {
  for (const decimals of [0, 1, 2]) {
    const config = {
      score: {
        distributions: [
          { type: 'uniform', params: { min: 0, max: 50 }, weight: 50 },
          { type: 'uniform', params: { min: 50, max: 100 }, weight: 50 }
        ]
      }
    };
    const values = generateScores(
      'number',
      { min: 0, max: 100, decimal_units: decimals },
      config,
      400
    );
    for (const v of values) {
      assert.equal(v, parseFloat(v.toFixed(decimals)),
        `value ${v} rounded to ${decimals} decimals`);
    }
  }
});

test('number-kind multi-distribution cells keep the {input,value,error} shape', () => {
  const config = {
    score: {
      distributions: [
        { type: 'uniform', params: { min: 0, max: 10 }, weight: 50 },
        { type: 'uniform', params: { min: 90, max: 100 }, weight: 50 }
      ]
    }
  };
  const st = makeState('number', { min: 0, max: 100 });
  const rows = generateDemoDataForEntity(st, 1, config);
  const cell = rows[0][1];
  assert.ok(cell && typeof cell === 'object', 'number cell is an object');
  assert.equal(typeof cell.value, 'number');
  assert.equal(cell.input, String(cell.value));
  assert.equal(cell.error, null);
});
