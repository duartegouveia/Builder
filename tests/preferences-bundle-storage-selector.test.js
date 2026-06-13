/**
 * jsdom tests for the Preferences composite (bundle) storage selector wiring in
 * client/src/app-init.js (`wireBundleStorageSelector`).
 *
 * The pure mode logic (resolve/init/get/set + BUNDLE_STORAGE_PREF_KEY) is covered
 * in tests/composite-storage-global-default.test.js. This suite covers the UI
 * wiring that connects the on-screen <select> to that logic, which was previously
 * untested:
 *
 *   - on startup the dropdown's displayed value reflects the persisted/active mode
 *     (getBundleStorageMode());
 *   - changing the dropdown persists the choice under BUNDLE_STORAGE_PREF_KEY and
 *     applies it via setBundleStorageMode();
 *   - an unknown selected value falls back to 'object'.
 *
 * If the selector stopped persisting or stopped reflecting the saved value, users
 * would silently lose their setting — these tests catch that regression.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import { wireBundleStorageSelector } from '../client/src/app-init.js';
import {
  BUNDLE_STORAGE_PREF_KEY,
  getBundleStorageMode,
  setBundleStorageMode,
} from '../client/src/data/bundle-storage.js';

/* ------------------------------------------------------------------ *
 * jsdom bootstrap. The production HTML markup for the selector is
 * mirrored here (see client/relation.html). A minimal in-memory
 * localStorage stand-in is installed on the global so both the module's
 * init read and the change-listener write hit the same store.
 * ------------------------------------------------------------------ */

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
    _store: store,
  };
  return store;
}

function mountSelector() {
  const dom = new JSDOM(`<!DOCTYPE html><html><body>
    <select id="bundle-storage-selector" data-testid="select-bundle-storage">
      <option value="object">Nested object</option>
      <option value="relational">Flat columns</option>
    </select>
  </body></html>`);
  return dom;
}

function getSelect(dom) {
  return dom.window.document.getElementById('bundle-storage-selector');
}

function fireChange(dom, selectEl) {
  selectEl.dispatchEvent(new dom.window.Event('change'));
}

function cleanup() {
  setBundleStorageMode('object');
  delete globalThis.localStorage;
}

/* -------------------- startup reflects active/persisted mode -------------------- */

test('on startup the dropdown reflects the persisted mode (relational)', () => {
  installLocalStorage({ [BUNDLE_STORAGE_PREF_KEY]: 'relational' });
  const dom = mountSelector();
  try {
    wireBundleStorageSelector(dom.window.document);
    // init read pulled the persisted value into the active mode...
    assert.equal(getBundleStorageMode(), 'relational');
    // ...and the dropdown displays it.
    assert.equal(getSelect(dom).value, 'relational');
  } finally {
    cleanup();
  }
});

test('on startup the dropdown reflects the active mode (object) when nothing persisted', () => {
  installLocalStorage({});
  setBundleStorageMode('object');
  const dom = mountSelector();
  try {
    wireBundleStorageSelector(dom.window.document);
    assert.equal(getBundleStorageMode(), 'object');
    assert.equal(getSelect(dom).value, 'object');
  } finally {
    cleanup();
  }
});

/* -------------------- change persists + applies the choice -------------------- */

test('changing the dropdown to relational persists and applies the choice', () => {
  const store = installLocalStorage({});
  setBundleStorageMode('object');
  const dom = mountSelector();
  try {
    wireBundleStorageSelector(dom.window.document);
    const select = getSelect(dom);

    select.value = 'relational';
    fireChange(dom, select);

    assert.equal(getBundleStorageMode(), 'relational');
    assert.equal(store.get(BUNDLE_STORAGE_PREF_KEY), 'relational');
  } finally {
    cleanup();
  }
});

test('changing the dropdown back to object persists and applies the choice', () => {
  const store = installLocalStorage({ [BUNDLE_STORAGE_PREF_KEY]: 'relational' });
  const dom = mountSelector();
  try {
    wireBundleStorageSelector(dom.window.document);
    const select = getSelect(dom);
    assert.equal(select.value, 'relational');

    select.value = 'object';
    fireChange(dom, select);

    assert.equal(getBundleStorageMode(), 'object');
    assert.equal(store.get(BUNDLE_STORAGE_PREF_KEY), 'object');
  } finally {
    cleanup();
  }
});

test('an unknown selected value falls back to object', () => {
  const store = installLocalStorage({});
  setBundleStorageMode('relational');
  const dom = mountSelector();
  try {
    wireBundleStorageSelector(dom.window.document);
    const select = getSelect(dom);

    // Add and select an option the wiring does not recognise.
    const opt = dom.window.document.createElement('option');
    opt.value = 'bogus';
    select.appendChild(opt);
    select.value = 'bogus';
    fireChange(dom, select);

    assert.equal(getBundleStorageMode(), 'object');
    assert.equal(store.get(BUNDLE_STORAGE_PREF_KEY), 'object');
  } finally {
    cleanup();
  }
});
