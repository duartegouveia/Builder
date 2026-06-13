/**
 * Unit tests for the APP-WIDE composite (bundle) storage default in
 * client/src/data/bundle-storage.js.
 *
 * Users pick a global composite storage style in Preferences. It is persisted
 * under BUNDLE_STORAGE_PREF_KEY and read at startup via
 * initBundleStorageModeFromStorage(). These tests lock in the precedence logic
 * that is the heart of the feature:
 *   - the global default applies to relations with no per-relation override
 *     (missing or the 'default' sentinel);
 *   - a per-relation override ('object'/'relational') beats the global default;
 *   - initBundleStorageModeFromStorage() reads the persisted localStorage value
 *     and falls back to 'object' on a missing or invalid value.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BUNDLE_STORAGE_PREF_KEY,
  getBundleStorageMode,
  setBundleStorageMode,
  resolveBundleStorageMode,
  initBundleStorageModeFromStorage,
} from '../client/src/data/bundle-storage.js';

/** Minimal in-memory localStorage stand-in for the module's init path. */
function installLocalStorage(initial) {
  const store = new Map(Object.entries(initial || {}));
  globalThis.localStorage = {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
  };
}

function clearLocalStorage() {
  delete globalThis.localStorage;
}

/* ----------------- global default applies without an override ------------- */

test('resolveBundleStorageMode: global default applies when no override is set', () => {
  setBundleStorageMode('relational');
  assert.equal(resolveBundleStorageMode({}), 'relational');
  assert.equal(resolveBundleStorageMode(undefined), 'relational');
  assert.equal(resolveBundleStorageMode(null), 'relational');

  setBundleStorageMode('object');
  assert.equal(resolveBundleStorageMode({}), 'object');

  setBundleStorageMode('object');
});

test("resolveBundleStorageMode: the 'default' sentinel uses the global default", () => {
  setBundleStorageMode('relational');
  assert.equal(resolveBundleStorageMode({ composite_storage_mode: 'default' }), 'relational');

  setBundleStorageMode('object');
  assert.equal(resolveBundleStorageMode({ composite_storage_mode: 'default' }), 'object');

  setBundleStorageMode('object');
});

/* --------------------- per-relation override beats the default ------------ */

test('resolveBundleStorageMode: a per-relation override beats the global default', () => {
  setBundleStorageMode('object');
  assert.equal(resolveBundleStorageMode({ composite_storage_mode: 'relational' }), 'relational');

  setBundleStorageMode('relational');
  assert.equal(resolveBundleStorageMode({ composite_storage_mode: 'object' }), 'object');

  setBundleStorageMode('object');
});

/* --------------------- startup init reads from localStorage --------------- */

test('initBundleStorageModeFromStorage: reads the persisted value from localStorage', () => {
  setBundleStorageMode('object');
  installLocalStorage({ [BUNDLE_STORAGE_PREF_KEY]: 'relational' });
  try {
    assert.equal(initBundleStorageModeFromStorage(), 'relational');
    assert.equal(getBundleStorageMode(), 'relational');
    // The newly-read global default now drives override-less relations.
    assert.equal(resolveBundleStorageMode({}), 'relational');
  } finally {
    clearLocalStorage();
  }

  setBundleStorageMode('object');
  installLocalStorage({ [BUNDLE_STORAGE_PREF_KEY]: 'object' });
  try {
    assert.equal(initBundleStorageModeFromStorage(), 'object');
    assert.equal(getBundleStorageMode(), 'object');
  } finally {
    clearLocalStorage();
  }

  setBundleStorageMode('object');
});

test('initBundleStorageModeFromStorage: falls back to object on a missing value', () => {
  setBundleStorageMode('object');
  installLocalStorage({});
  try {
    assert.equal(initBundleStorageModeFromStorage(), 'object');
    assert.equal(getBundleStorageMode(), 'object');
  } finally {
    clearLocalStorage();
  }
});

test('initBundleStorageModeFromStorage: an invalid persisted value leaves the prior mode intact', () => {
  // A bogus stored value must not corrupt the active mode; it stays as it was.
  setBundleStorageMode('object');
  installLocalStorage({ [BUNDLE_STORAGE_PREF_KEY]: 'bogus' });
  try {
    assert.equal(initBundleStorageModeFromStorage(), 'object');
    assert.equal(getBundleStorageMode(), 'object');
  } finally {
    clearLocalStorage();
  }

  setBundleStorageMode('object');
});

test('initBundleStorageModeFromStorage: no localStorage available keeps the default', () => {
  clearLocalStorage();
  setBundleStorageMode('object');
  assert.equal(initBundleStorageModeFromStorage(), 'object');
  assert.equal(getBundleStorageMode(), 'object');
});
