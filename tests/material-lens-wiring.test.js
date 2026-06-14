/**
 * DOM-wiring tests for the Material hub's lens tabs in client/src/material.js
 * (renderLensTabs + renderHub).
 *
 * The pure grouping logic (groupByLens) is exercised elsewhere. What is tested
 * here is the wiring those unit tests cannot see: clicking a
 * "by interface / by level / by advanced feature" tab must
 *   - mark the clicked tab active (.is-active) and the others inactive,
 *   - re-render the hub so its group sections match groupByLens(lens) for the
 *     newly-active lens.
 *
 * material.js imports CSS (`./styles.css`, `./css/material.css`), so it cannot
 * be loaded directly under `node --test`. We register a module-resolution hook
 * that stubs CSS imports, install a jsdom document + localStorage + a no-network
 * fetch, then import the real module and drive it through DOMContentLoaded and
 * real tab clicks — testing the actual hub, not a re-implementation.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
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

// Start clean so the filter is "all" — the lens assertions below count groups by
// their full deck set, which only matches the DOM when nothing is filtered out.
localStorage.clear();

const { groupByLens } = await import('../client/src/material/content-registry.js');

// Import the real hub and boot it the way the page does.
await import('../client/src/material.js');
document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));

const LENSES = ['interface', 'level', 'features'];

function lensBtn(lens) {
  return document.querySelector('[data-testid="lens-' + lens + '"]');
}

function clickLens(lens) {
  const btn = lensBtn(lens);
  assert.ok(btn, 'lens tab "' + lens + '" should be rendered');
  btn.click();
}

function isActive(lens) {
  const btn = lensBtn(lens);
  return !!btn && btn.classList.contains('is-active');
}

// The group section data-testids the hub renders, in DOM order.
function renderedGroupKeys() {
  return [...document.querySelectorAll('[data-testid^="group-"]')].map((s) =>
    s.getAttribute('data-testid').replace('group-', ''),
  );
}

// What groupByLens says the hub should render for a lens (every group is
// non-empty, so with no completion filter active they should all appear).
function expectedGroupKeys(lens) {
  return groupByLens(lens).map((g) => g.key);
}

test('all three lens tabs render and "interface" starts active', () => {
  LENSES.forEach((lens) => assert.ok(lensBtn(lens), 'lens tab "' + lens + '" missing'));
  assert.ok(isActive('interface'), '"interface" should be the initial active lens');
  assert.equal(isActive('level'), false);
  assert.equal(isActive('features'), false);
});

test('the initial hub shows the interface-lens groups', () => {
  assert.deepEqual(renderedGroupKeys(), expectedGroupKeys('interface'));
});

test('the lenses group decks differently (sanity for the rest of the suite)', () => {
  const byInterface = expectedGroupKeys('interface');
  const byLevel = expectedGroupKeys('level');
  const byFeatures = expectedGroupKeys('features');
  assert.ok(byInterface.length >= 1 && byLevel.length >= 1 && byFeatures.length >= 1);
  // The three lenses must not all produce the same grouping, or switching would
  // be meaningless and these tests could pass trivially.
  assert.notDeepEqual(byInterface, byLevel);
});

test('clicking "level" activates only that tab and regroups the hub', () => {
  clickLens('level');
  assert.ok(isActive('level'));
  assert.equal(isActive('interface'), false);
  assert.equal(isActive('features'), false);
  assert.deepEqual(renderedGroupKeys(), expectedGroupKeys('level'));
});

test('clicking "features" moves the active tab and regroups again', () => {
  clickLens('features');
  assert.ok(isActive('features'));
  assert.equal(isActive('interface'), false);
  assert.equal(isActive('level'), false);
  assert.deepEqual(renderedGroupKeys(), expectedGroupKeys('features'));
});

test('clicking back to "interface" restores the interface grouping', () => {
  clickLens('interface');
  assert.ok(isActive('interface'));
  assert.equal(isActive('level'), false);
  assert.equal(isActive('features'), false);
  assert.deepEqual(renderedGroupKeys(), expectedGroupKeys('interface'));
});

test('exactly one lens tab is active after each switch', () => {
  LENSES.forEach((lens) => {
    clickLens(lens);
    const activeCount = LENSES.filter(isActive).length;
    assert.equal(activeCount, 1, 'exactly one lens should be active after clicking "' + lens + '"');
  });
});
