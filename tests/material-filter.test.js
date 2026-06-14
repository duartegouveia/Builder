/**
 * Unit tests for the Material hub's completion filter in
 * client/src/material/filter.js, which backs the "all / to-do / done" filter
 * buttons over the deck listing.
 *
 * Covers:
 *  - applyFilter(decks): returns every deck for "all", only incomplete decks
 *    for "todo", and only completed decks for "done", driven by completion
 *    state from client/src/material/completion.js.
 *  - loadFilter/saveFilter persistence: valid values round-trip, while missing
 *    or invalid stored values fall back to "all".
 *
 * A minimal in-memory localStorage is installed on the global before the modules
 * are imported, mirroring how the rest of the Material tests run.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const store = new Map();
registerGlobalsTeardown();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: (k) => { store.delete(k); },
  clear: () => { store.clear(); },
};

const { setCompleted } = await import('../client/src/material/completion.js');
const {
  FILTERS,
  applyFilter,
  loadFilter,
  saveFilter,
  getActiveFilter,
  setActiveFilter,
} = await import('../client/src/material/filter.js');

// Keep tests independent: clear any completion + filter state we touched.
function resetCompletion(ids) {
  ids.forEach((id) => setCompleted(id, false));
}

/* -------------------------------------------------------------- applyFilter */

test('applyFilter: "all" returns every deck unchanged', () => {
  setActiveFilter('all');
  const decks = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  setCompleted('a', true);
  assert.deepEqual(applyFilter(decks), decks);
  resetCompletion(['a']);
});

test('applyFilter: "todo" returns only incomplete decks', () => {
  const decks = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  setCompleted('a', true);
  setCompleted('c', true);
  setActiveFilter('todo');
  assert.deepEqual(applyFilter(decks), [{ id: 'b' }]);
  resetCompletion(['a', 'c']);
});

test('applyFilter: "done" returns only completed decks', () => {
  const decks = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  setCompleted('a', true);
  setCompleted('c', true);
  setActiveFilter('done');
  assert.deepEqual(applyFilter(decks), [{ id: 'a' }, { id: 'c' }]);
  resetCompletion(['a', 'c']);
});

test('applyFilter: "todo" with everything completed returns nothing', () => {
  const decks = [{ id: 'a' }, { id: 'b' }];
  setCompleted('a', true);
  setCompleted('b', true);
  setActiveFilter('todo');
  assert.deepEqual(applyFilter(decks), []);
  resetCompletion(['a', 'b']);
});

test('applyFilter: "done" with nothing completed returns nothing', () => {
  const decks = [{ id: 'a' }, { id: 'b' }];
  setActiveFilter('done');
  assert.deepEqual(applyFilter(decks), []);
});

test('applyFilter: reflects completion toggled on after the deck was hidden', () => {
  const decks = [{ id: 'a' }, { id: 'b' }];
  setActiveFilter('done');
  assert.deepEqual(applyFilter(decks), []);
  setCompleted('b', true);
  assert.deepEqual(applyFilter(decks), [{ id: 'b' }]);
  resetCompletion(['b']);
});

test('applyFilter: empty deck list stays empty under every filter', () => {
  ['all', 'todo', 'done'].forEach((f) => {
    setActiveFilter(f);
    assert.deepEqual(applyFilter([]), []);
  });
});

/* ------------------------------------------------------- loadFilter / saveFilter */

test('saveFilter then loadFilter round-trips each valid value', () => {
  FILTERS.forEach((value) => {
    saveFilter(value);
    assert.equal(loadFilter(), value);
  });
});

test('loadFilter: missing stored value falls back to "all"', () => {
  store.clear();
  assert.equal(loadFilter(), 'all');
});

test('loadFilter: invalid stored value falls back to "all"', () => {
  saveFilter('bogus');
  assert.equal(loadFilter(), 'all');
  store.clear();
});

test('setActiveFilter / getActiveFilter track the in-memory choice', () => {
  setActiveFilter('todo');
  assert.equal(getActiveFilter(), 'todo');
  setActiveFilter('done');
  assert.equal(getActiveFilter(), 'done');
  setActiveFilter('all');
  assert.equal(getActiveFilter(), 'all');
});
