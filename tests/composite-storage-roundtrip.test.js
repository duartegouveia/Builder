/**
 * Unit tests for per-relation composite (bundle) storage round-trips in
 * client/src/data/bundle-storage.js.
 *
 * The per-relation override `rel_options.composite_storage_mode` drives both
 * export (`applyBundleStorageToOutput`) and load (`applyBundleStorageFromInput`)
 * through `resolveBundleStorageMode`. These tests lock in that:
 *   - the override beats the global mode when valid, and falls back to the
 *     global mode for the 'default' sentinel or a missing value;
 *   - a relation flagged 'relational' exports flat dot-path bundle cells even
 *     while the global mode is 'object'; and
 *   - the export→import round-trip restores the original uniform nested object.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  resolveBundleStorageMode,
  setBundleStorageMode,
  getBundleStorageMode,
  applyBundleStorageToOutput,
  applyBundleStorageFromInput,
  flattenBundle,
  nestBundle,
} from '../client/src/data/bundle-storage.js';

/** A relation shape with one scalar column and one bundle column. */
function makeRelation(bundleValue) {
  return {
    columns: {
      name: { attribute_kind: 'text' },
      address: { attribute_kind: 'bundle' },
    },
    items: [['Alice', bundleValue]],
  };
}

/** A representative nested bundle object (with a nested sub-bundle). */
function sampleBundle() {
  return {
    street: '123 Main St',
    city: 'Lisbon',
    geo: { lat: 38.72, lon: -9.13 },
  };
}

/* --------------------------- resolveBundleStorageMode --------------------- */

test('resolveBundleStorageMode: a valid override beats the global mode', () => {
  setBundleStorageMode('object');
  assert.equal(resolveBundleStorageMode({ composite_storage_mode: 'relational' }), 'relational');

  setBundleStorageMode('relational');
  assert.equal(resolveBundleStorageMode({ composite_storage_mode: 'object' }), 'object');

  setBundleStorageMode('object');
});

test("resolveBundleStorageMode: 'default' sentinel falls back to the global mode", () => {
  setBundleStorageMode('relational');
  assert.equal(resolveBundleStorageMode({ composite_storage_mode: 'default' }), 'relational');

  setBundleStorageMode('object');
  assert.equal(resolveBundleStorageMode({ composite_storage_mode: 'default' }), 'object');
});

test('resolveBundleStorageMode: a missing override falls back to the global mode', () => {
  setBundleStorageMode('relational');
  assert.equal(resolveBundleStorageMode({}), 'relational');
  assert.equal(resolveBundleStorageMode(undefined), 'relational');
  assert.equal(resolveBundleStorageMode(null), 'relational');

  setBundleStorageMode('object');
  assert.equal(resolveBundleStorageMode({}), 'object');

  // An invalid override value also falls back to the global mode.
  setBundleStorageMode('relational');
  assert.equal(resolveBundleStorageMode({ composite_storage_mode: 'bogus' }), 'relational');

  setBundleStorageMode('object');
});

/* --------------------------- per-relation export override ----------------- */

test('applyBundleStorageToOutput: a relational override flattens while global is object', () => {
  setBundleStorageMode('object');
  assert.equal(getBundleStorageMode(), 'object');

  const out = makeRelation(sampleBundle());
  const relOptions = { composite_storage_mode: 'relational' };

  applyBundleStorageToOutput(out, resolveBundleStorageMode(relOptions));

  // The bundle cell is now a flat dot-path map, not a nested object.
  const cell = out.items[0][1];
  assert.deepEqual(cell, {
    street: '123 Main St',
    city: 'Lisbon',
    'geo.lat': 38.72,
    'geo.lon': -9.13,
  });
  assert.equal(cell.geo, undefined, 'no nested geo object remains');

  // The scalar column is untouched.
  assert.equal(out.items[0][0], 'Alice');

  setBundleStorageMode('object');
});

test('applyBundleStorageToOutput: global object mode leaves a default-mode relation nested', () => {
  setBundleStorageMode('object');

  const out = makeRelation(sampleBundle());
  const relOptions = { composite_storage_mode: 'default' };

  applyBundleStorageToOutput(out, resolveBundleStorageMode(relOptions));

  // Default + global object → no flattening.
  assert.deepEqual(out.items[0][1], sampleBundle());
});

/* --------------------------- export → import round-trip ------------------- */

test('round-trip: relational export then import restores the nested bundle object', () => {
  setBundleStorageMode('object');

  const original = sampleBundle();
  const relOptions = { composite_storage_mode: 'relational' };
  const mode = resolveBundleStorageMode(relOptions);

  // Export under the per-relation override.
  const exported = makeRelation(original);
  applyBundleStorageToOutput(exported, mode);
  assert.deepEqual(exported.items[0][1], {
    street: '123 Main St',
    city: 'Lisbon',
    'geo.lat': 38.72,
    'geo.lon': -9.13,
  });

  // Re-import the exported (flattened) shape under the same override.
  const reimported = {
    columns: exported.columns,
    items: [exported.items[0].slice()],
  };
  applyBundleStorageFromInput(reimported, mode);

  // The uniform nested object the UI expects is fully restored.
  assert.deepEqual(reimported.items[0][1], original);

  setBundleStorageMode('object');
});

test('round-trip: object mode is a no-op both directions', () => {
  setBundleStorageMode('object');

  const original = sampleBundle();
  const relOptions = {}; // no override → global object
  const mode = resolveBundleStorageMode(relOptions);

  const out = makeRelation(original);
  applyBundleStorageToOutput(out, mode);
  assert.deepEqual(out.items[0][1], original, 'export leaves nested object intact');

  applyBundleStorageFromInput(out, mode);
  assert.deepEqual(out.items[0][1], original, 'import leaves nested object intact');
});

/* --------------------------- array-valued bundle members ------------------ */

test('round-trip: an array-valued bundle member stays a leaf (relational mode)', () => {
  setBundleStorageMode('object');

  const original = {
    label: 'Article',
    tags: ['a', 'b', 'c'],
    meta: { authors: ['Alice', 'Bob'] },
  };
  const mode = resolveBundleStorageMode({ composite_storage_mode: 'relational' });

  // Flatten must treat arrays as leaves — no indexed dot-path keys like 'tags.0'.
  const exported = makeRelation(original);
  applyBundleStorageToOutput(exported, mode);
  const flat = exported.items[0][1];
  assert.deepEqual(flat, {
    label: 'Article',
    tags: ['a', 'b', 'c'],
    'meta.authors': ['Alice', 'Bob'],
  });
  assert.ok(Array.isArray(flat.tags), 'tags remains an array leaf');
  assert.equal(flat['tags.0'], undefined, 'array is not split into indexed keys');
  assert.ok(Array.isArray(flat['meta.authors']), 'nested array remains an array leaf');

  // Re-import restores the original nested object with arrays intact.
  const reimported = { columns: exported.columns, items: [exported.items[0].slice()] };
  applyBundleStorageFromInput(reimported, mode);
  assert.deepEqual(reimported.items[0][1], original);
});

/* --------------------------- deeply nested bundles ------------------------ */

test('round-trip: a bundle nested 3+ levels deep round-trips unchanged', () => {
  setBundleStorageMode('object');

  const original = {
    a: {
      b: {
        c: {
          d: 'deep value',
          e: 42,
        },
      },
    },
    top: 'shallow',
  };
  const mode = resolveBundleStorageMode({ composite_storage_mode: 'relational' });

  const exported = makeRelation(original);
  applyBundleStorageToOutput(exported, mode);
  assert.deepEqual(exported.items[0][1], {
    'a.b.c.d': 'deep value',
    'a.b.c.e': 42,
    top: 'shallow',
  });

  const reimported = { columns: exported.columns, items: [exported.items[0].slice()] };
  applyBundleStorageFromInput(reimported, mode);
  assert.deepEqual(reimported.items[0][1], original);
});

/* --------------------------- empty / null / undefined edge cases ---------- */

test('flatten/nest: an empty bundle object round-trips to an empty object', () => {
  assert.deepEqual(flattenBundle({}), {});
  assert.deepEqual(nestBundle({}), {});

  const mode = resolveBundleStorageMode({ composite_storage_mode: 'relational' });
  const exported = makeRelation({});
  applyBundleStorageToOutput(exported, mode);
  assert.deepEqual(exported.items[0][1], {});

  const reimported = { columns: exported.columns, items: [exported.items[0].slice()] };
  applyBundleStorageFromInput(reimported, mode);
  assert.deepEqual(reimported.items[0][1], {});
});

test('flatten/nest: null and undefined are handled without throwing', () => {
  // The flatten/nest helpers tolerate null/undefined inputs.
  assert.deepEqual(flattenBundle(null), {});
  assert.deepEqual(flattenBundle(undefined), {});
  assert.deepEqual(nestBundle(null), {});
  assert.deepEqual(nestBundle(undefined), {});

  // null/undefined bundle cells are left untouched by the in-place appliers
  // (the guard requires a non-array object), so a save with empty cells
  // never throws.
  const mode = resolveBundleStorageMode({ composite_storage_mode: 'relational' });

  const outNull = makeRelation(null);
  assert.doesNotThrow(() => applyBundleStorageToOutput(outNull, mode));
  assert.equal(outNull.items[0][1], null);
  assert.doesNotThrow(() => applyBundleStorageFromInput(outNull, mode));
  assert.equal(outNull.items[0][1], null);

  const outUndef = makeRelation(undefined);
  assert.doesNotThrow(() => applyBundleStorageToOutput(outUndef, mode));
  assert.equal(outUndef.items[0][1], undefined);
  assert.doesNotThrow(() => applyBundleStorageFromInput(outUndef, mode));
  assert.equal(outUndef.items[0][1], undefined);
});
