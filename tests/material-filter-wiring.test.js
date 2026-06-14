/**
 * DOM-wiring tests for the Material hub's completion filter buttons in
 * client/src/material.js (renderFilter + renderHub).
 *
 * The pure filter logic (applyFilter/loadFilter/saveFilter) is already covered
 * by tests/material-filter.test.js. What is exercised here is the wiring those
 * unit tests cannot see: clicking an "all / to-do / done" button must
 *   - mark the clicked button active (aria-pressed="true" + .is-active) and the
 *     others inactive,
 *   - persist the choice to localStorage,
 *   - re-render the hub so the right deck cards show or hide, including the
 *     "no decks match this filter" empty state.
 *
 * material.js imports CSS (`./styles.css`, `./css/material.css`), so it cannot
 * be loaded directly under `node --test`. We register a module-resolution hook
 * that stubs CSS imports, install a jsdom document + localStorage + a no-network
 * fetch, then import the real module and drive it through DOMContentLoaded and
 * real button clicks — testing the actual hub, not a re-implementation.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

// Stub `*.css` imports before material.js is dynamically imported below.
register('./helpers/css-stub-loader.mjs', import.meta.url);

const { JSDOM } = await import('jsdom');
const dom = new JSDOM(
  '<!DOCTYPE html><html><body>' +
    '<div id="material-lenses"></div>' +
    '<div id="material-filter"></div>' +
    '<div id="material-progress"></div>' +
    '<div id="material-groups"></div>' +
    '</body></html>',
  { url: 'http://localhost/' },
);

registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.navigator = dom.window.navigator;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.FileReader = dom.window.FileReader;
globalThis.localStorage = dom.window.localStorage;
// material.js calls syncCustomDecksFromServer() on load; keep it off the network.
globalThis.fetch = () => Promise.reject(new Error('no network in test'));

// Start from a clean slate so the initial filter is "all" and nothing is marked
// completed before the module captures its initial state.
localStorage.clear();

const { setCompleted, isCompleted } = await import('../client/src/material/completion.js');
const { groupByLens } = await import('../client/src/material/content-registry.js');

// Import the real hub and boot it the way the page does.
await import('../client/src/material.js');
document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));

const FILTER_STORAGE_KEY = 'relbuilder_material_filter_v1';

function filterBtn(name) {
  return document.querySelector('[data-testid="filter-' + name + '"]');
}

function clickFilter(name) {
  const btn = filterBtn(name);
  assert.ok(btn, 'filter button "' + name + '" should be rendered');
  btn.click();
}

function isPressed(name) {
  const btn = filterBtn(name);
  return btn.getAttribute('aria-pressed') === 'true' && btn.classList.contains('is-active');
}

function visibleCardIds() {
  return [...document.querySelectorAll('[data-testid^="deck-card-"]')]
    .map((c) => c.getAttribute('data-testid').replace('deck-card-', ''));
}

// The decks visible in the active lens, as the hub itself groups them. Using the
// same source the hub uses keeps the assertions robust to the deck registry
// changing over time.
function allLensDeckIds() {
  const ids = new Set();
  groupByLens('interface').forEach((g) => g.decks.forEach((d) => ids.add(d.id)));
  return [...ids];
}

const lensDeckIds = allLensDeckIds();

function resetAllCompletion() {
  lensDeckIds.forEach((id) => { if (isCompleted(id)) setCompleted(id, false); });
}

test('the three filter buttons render and "all" starts active', () => {
  assert.ok(filterBtn('all') && filterBtn('todo') && filterBtn('done'));
  assert.ok(isPressed('all'), '"all" should be the initial active filter');
  assert.equal(isPressed('todo'), false);
  assert.equal(isPressed('done'), false);
});

test('the hub has decks to filter (sanity for the rest of the suite)', () => {
  assert.ok(lensDeckIds.length >= 2, 'need at least two decks to test show/hide');
});

test('clicking "todo" makes only that button active and persists the choice', () => {
  clickFilter('todo');
  assert.ok(isPressed('todo'));
  assert.equal(isPressed('all'), false);
  assert.equal(isPressed('done'), false);
  assert.equal(localStorage.getItem(FILTER_STORAGE_KEY), 'todo');
});

test('clicking "done" moves the active state and persists the new choice', () => {
  clickFilter('done');
  assert.ok(isPressed('done'));
  assert.equal(isPressed('todo'), false);
  assert.equal(localStorage.getItem(FILTER_STORAGE_KEY), 'done');
});

test('with nothing completed, "done" shows no cards and the empty-filter notice', () => {
  resetAllCompletion();
  clickFilter('all');           // re-render baseline
  clickFilter('done');
  assert.equal(visibleCardIds().length, 0, '"done" should hide every card when nothing is done');
  const empty = document.querySelector('.mat-empty');
  assert.ok(empty, 'an empty-state message should be shown');
  assert.match(empty.textContent, /filtro|filter/i);
});

test('"all" re-renders the hub with every deck visible', () => {
  resetAllCompletion();
  clickFilter('all');
  const ids = visibleCardIds();
  lensDeckIds.forEach((id) => {
    assert.ok(ids.includes(id), 'deck ' + id + ' should be visible under "all"');
  });
});

test('marking one deck done then clicking "done" shows exactly that deck', () => {
  resetAllCompletion();
  const target = lensDeckIds[0];
  setCompleted(target, true);   // fires onCompletionChange → hub re-renders
  clickFilter('done');
  const ids = visibleCardIds();
  assert.deepEqual(ids, [target], '"done" should show only the completed deck');
  setCompleted(target, false);
});

test('clicking "todo" hides the completed deck and shows the rest', () => {
  resetAllCompletion();
  const target = lensDeckIds[0];
  setCompleted(target, true);
  clickFilter('all');           // ensure a re-render baseline before switching
  clickFilter('todo');
  const ids = visibleCardIds();
  assert.ok(!ids.includes(target), 'the completed deck should be hidden under "todo"');
  assert.equal(ids.length, lensDeckIds.length - 1, 'every other deck should still show');
  setCompleted(target, false);
});

test('re-clicking the already-active filter is a no-op and stays active', () => {
  clickFilter('all');
  assert.ok(isPressed('all'));
  clickFilter('all');
  assert.ok(isPressed('all'));
  assert.equal(localStorage.getItem(FILTER_STORAGE_KEY), 'all');
});
