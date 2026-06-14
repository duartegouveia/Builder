/**
 * Unit tests for the per-deck completion tracker in
 * client/src/material/completion.js, which backs the Material hub's
 * "X / Y completed" header and per-group counts.
 *
 * Covers:
 *  - countCompleted(decks) over deck-id strings, deck objects, mixed and
 *    invalid/empty input (the pure counting logic).
 *  - The live-update contract: onCompletionChange fires when a deck is
 *    toggled, so the header/group counts re-render with a fresh count
 *    (and stays quiet on no-op writes / after unsubscribe).
 *
 * A minimal in-memory localStorage is installed on the global before the
 * module is imported, mirroring how the rest of the Material tests run.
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

const {
  countCompleted,
  setCompleted,
  toggleCompleted,
  isCompleted,
  onCompletionChange,
} = await import('../client/src/material/completion.js');

// The module keeps a single in-memory completion set, so clear any decks we
// touched between tests to keep them independent.
function resetCompletion(ids) {
  ids.forEach((id) => setCompleted(id, false));
}

/* ------------------------------------------------------------ countCompleted */

test('countCompleted: empty and invalid input → 0', () => {
  assert.equal(countCompleted([]), 0);
  assert.equal(countCompleted(null), 0);
  assert.equal(countCompleted(undefined), 0);
  assert.equal(countCompleted('not-an-array'), 0);
  assert.equal(countCompleted(42), 0);
  assert.equal(countCompleted({}), 0);
});

test('countCompleted: counts completed deck-id strings', () => {
  setCompleted('a', true);
  setCompleted('b', true);
  assert.equal(countCompleted(['a', 'b', 'c']), 2);
  resetCompletion(['a', 'b']);
});

test('countCompleted: counts completed deck objects by id', () => {
  setCompleted('d1', true);
  const decks = [{ id: 'd1' }, { id: 'd2' }, { id: 'd3' }];
  assert.equal(countCompleted(decks), 1);
  resetCompletion(['d1']);
});

test('countCompleted: handles a mix of ids and deck objects', () => {
  setCompleted('s1', true);
  setCompleted('o1', true);
  const mixed = ['s1', { id: 'o1' }, 's2', { id: 'o2' }];
  assert.equal(countCompleted(mixed), 2);
  resetCompletion(['s1', 'o1']);
});

test('countCompleted: ignores unknown ids and entries without an id', () => {
  setCompleted('known', true);
  const decks = ['known', 'unknown', { id: 'also-unknown' }, { title: 'no id' }, null, {}];
  assert.equal(countCompleted(decks), 1);
  resetCompletion(['known']);
});

test('countCompleted: reflects toggling a deck off again', () => {
  setCompleted('toggle-me', true);
  assert.equal(countCompleted(['toggle-me']), 1);
  setCompleted('toggle-me', false);
  assert.equal(countCompleted(['toggle-me']), 0);
});

/* --------------------------------------------------- live update / re-render */

test('toggling a deck fires onCompletionChange so counts re-render', () => {
  const decks = [{ id: 'live-1' }, { id: 'live-2' }, { id: 'live-3' }];

  // Stand in for renderHeaderProgress/renderHub: recompute the count whenever
  // completion changes and record the freshly rendered value.
  const rendered = { count: countCompleted(decks), calls: 0 };
  const unsubscribe = onCompletionChange(() => {
    rendered.calls += 1;
    rendered.count = countCompleted(decks);
  });

  assert.equal(rendered.count, 0);

  toggleCompleted('live-1');
  assert.equal(rendered.calls, 1, 'listener fires on toggle');
  assert.equal(rendered.count, 1, 'count re-renders to 1');

  toggleCompleted('live-2');
  assert.equal(rendered.calls, 2);
  assert.equal(rendered.count, 2, 'count re-renders to 2');

  toggleCompleted('live-1');
  assert.equal(rendered.calls, 3);
  assert.equal(rendered.count, 1, 'untoggling drops the count back to 1');

  unsubscribe();
  resetCompletion(['live-1', 'live-2', 'live-3']);
});

test('no-op completion writes do not fire onCompletionChange', () => {
  let calls = 0;
  const unsubscribe = onCompletionChange(() => { calls += 1; });

  setCompleted('noop', false); // already not completed → no change
  assert.equal(calls, 0);

  setCompleted('noop', true);  // real change
  assert.equal(calls, 1);
  setCompleted('noop', true);  // already completed → no change
  assert.equal(calls, 1);

  unsubscribe();
  resetCompletion(['noop']);
});

test('onCompletionChange unsubscribe stops further notifications', () => {
  let calls = 0;
  const unsubscribe = onCompletionChange(() => { calls += 1; });

  toggleCompleted('unsub');
  assert.equal(calls, 1);

  unsubscribe();
  toggleCompleted('unsub');
  assert.equal(calls, 1, 'no further calls after unsubscribe');

  assert.equal(isCompleted('unsub'), false);
  resetCompletion(['unsub']);
});
