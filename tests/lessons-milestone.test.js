import { test } from 'node:test';
import assert from 'node:assert/strict';

import { installFakeDocument, makeEvent, STUB_EL } from './helpers/fake-dom.js';

// Install DOM doubles BEFORE importing the module under test: milestoneSyncMatch
// reads the global `document` at call time, and the module's top-level pulls in
// state.js which expects a browser-ish global to exist.
const dom = installFakeDocument();

const { milestoneEventArmed, milestoneSyncMatch, checkSortCustom } =
  await import('../client/src/ui/lesson-panel.js');

/* ---------------------------------------------------------------------------
 * milestoneEventArmed — event-type + key gating
 * ------------------------------------------------------------------------- */

test('milestoneEventArmed: matches a listed event type', () => {
  const m = { on: ['click'], target: '.x', match: 'self' };
  assert.equal(milestoneEventArmed(m, makeEvent('click')), true);
});

test('milestoneEventArmed: rejects an unlisted event type', () => {
  const m = { on: ['click'] };
  assert.equal(milestoneEventArmed(m, makeEvent('change')), false);
});

test('milestoneEventArmed: maps mouseover → mouseenter', () => {
  // The detector subscribes to the bubbling `mouseover` and treats it as the
  // `mouseenter` the guide declares (mouseenter does not delegate).
  const m = { on: ['mouseenter'] };
  assert.equal(milestoneEventArmed(m, makeEvent('mouseover')), true);
  // a plain hover event the guide didn't ask for is still rejected
  assert.equal(milestoneEventArmed({ on: ['click'] }, makeEvent('mouseover')), false);
});

test('milestoneEventArmed: key filter accepts a listed key', () => {
  const m = { on: ['keydown'], key: ['Enter', 'Tab'] };
  assert.equal(milestoneEventArmed(m, makeEvent('keydown', { key: 'Enter' })), true);
});

test('milestoneEventArmed: key filter rejects an unlisted key', () => {
  const m = { on: ['keydown'], key: ['Enter'] };
  assert.equal(milestoneEventArmed(m, makeEvent('keydown', { key: 'a' })), false);
});

test('milestoneEventArmed: keydown without a key filter accepts any key', () => {
  const m = { on: ['keydown'] };
  assert.equal(milestoneEventArmed(m, makeEvent('keydown', { key: 'q' })), true);
});

test('milestoneEventArmed: null milestone / no `on` is not armed', () => {
  assert.equal(milestoneEventArmed(null, makeEvent('click')), false);
  assert.equal(milestoneEventArmed({}, makeEvent('click')), false);
});

/* ---------------------------------------------------------------------------
 * milestoneSyncMatch — target/match self|closest, requires, outside, nonEmptyValue
 * ------------------------------------------------------------------------- */

test('target match=self: fires when the event target itself matches', () => {
  const m = { on: ['click'], target: '#theme-toggle', match: 'self' };
  const hit = makeEvent('click', { matches: ['#theme-toggle'] });
  const miss = makeEvent('click', { matches: ['#other'] });
  assert.equal(milestoneSyncMatch(m, hit), true);
  assert.equal(milestoneSyncMatch(m, miss), false);
});

test('target match=closest: fires when an ancestor matches', () => {
  const m = { on: ['click'], target: '.lesson-item.group-node', match: 'closest' };
  const hit = makeEvent('click', { closest: { '.lesson-item.group-node': STUB_EL } });
  const miss = makeEvent('click', { closest: {} });
  assert.equal(milestoneSyncMatch(m, hit), true);
  assert.equal(milestoneSyncMatch(m, miss), false);
});

test('target match=closest does not satisfy a self-only milestone', () => {
  const m = { on: ['click'], target: '#preferences-btn', match: 'self' };
  // target only present as an ancestor, not as the element itself
  const e = makeEvent('click', { matches: [], closest: { '#preferences-btn': STUB_EL } });
  assert.equal(milestoneSyncMatch(m, e), false);
});

test('nonEmptyValue: requires a non-blank value on the matched element', () => {
  const m = { on: ['change'], target: '#field', match: 'self', nonEmptyValue: true };
  const filled = makeEvent('change', { matches: ['#field'], value: 'hello' });
  const blank = makeEvent('change', { matches: ['#field'], value: '   ' });
  const empty = makeEvent('change', { matches: ['#field'], value: '' });
  assert.equal(milestoneSyncMatch(m, filled), true);
  assert.equal(milestoneSyncMatch(m, blank), false);
  assert.equal(milestoneSyncMatch(m, empty), false);
});

test('requires: target match also needs the required selector present', () => {
  dom.clear();
  const m = { on: ['click'], target: '#x', match: 'self', requires: '.menu.open' };
  const e = makeEvent('click', { matches: ['#x'] });
  assert.equal(milestoneSyncMatch(m, e), false, 'absent requirement blocks');
  dom.setPresent('.menu.open');
  assert.equal(milestoneSyncMatch(m, e), true, 'present requirement allows');
  dom.clear();
});

test('outside: fires when the click is NOT inside any listed selector', () => {
  dom.clear();
  dom.setPresent('.always-visible-menu.open');
  const m = {
    on: ['click'],
    outside: ['.always-visible-menu', '.always-visible-trigger'],
    requires: '.always-visible-menu.open'
  };
  const outsideClick = makeEvent('click', { closest: {} });
  assert.equal(milestoneSyncMatch(m, outsideClick), true);

  const insideMenu = makeEvent('click', { closest: { '.always-visible-menu': STUB_EL } });
  assert.equal(milestoneSyncMatch(m, insideMenu), false, 'click inside listed selector does not count');
  dom.clear();
});

test('outside: also respects its `requires` gate', () => {
  dom.clear();
  const m = { on: ['click'], outside: ['.menu'], requires: '.menu.open' };
  const outsideClick = makeEvent('click', { closest: {} });
  assert.equal(milestoneSyncMatch(m, outsideClick), false, 'requirement absent → no fire');
  dom.setPresent('.menu.open');
  assert.equal(milestoneSyncMatch(m, outsideClick), true);
  dom.clear();
});

test('bare requires (no target/outside): fires only when present', () => {
  dom.clear();
  const m = { on: ['click'], requires: '.something' };
  assert.equal(milestoneSyncMatch(m, makeEvent('click', {})), false);
  dom.setPresent('.something');
  assert.equal(milestoneSyncMatch(m, makeEvent('click', {})), true);
  dom.clear();
});

/* ---------------------------------------------------------------------------
 * checkSortCustom — the deferred sort predicates
 * ------------------------------------------------------------------------- */

const st = (criteria) => ({ sortCriteria: criteria });

test('sort_asc: matches an ascending criterion on the clicked column', () => {
  assert.equal(checkSortCustom('sort_asc', 2, false, st([{ column: 2, direction: 'asc' }])), true);
  assert.equal(checkSortCustom('sort_asc', 2, false, st([{ column: 2, direction: 'desc' }])), false);
  assert.equal(checkSortCustom('sort_asc', 2, false, st([])), false);
});

test('sort_desc: matches a descending criterion on the clicked column', () => {
  assert.equal(checkSortCustom('sort_desc', 1, false, st([{ column: 1, direction: 'desc' }])), true);
  assert.equal(checkSortCustom('sort_desc', 1, false, st([{ column: 1, direction: 'asc' }])), false);
});

test('sort_remove: matches when the clicked column has no criterion', () => {
  assert.equal(checkSortCustom('sort_remove', 3, false, st([{ column: 1, direction: 'asc' }])), true);
  assert.equal(checkSortCustom('sort_remove', 3, false, st([{ column: 3, direction: 'asc' }])), false);
});

test('sort_simple: a single non-shift sort on a real column', () => {
  assert.equal(checkSortCustom('sort_simple', 0, false, st([{ column: 0, direction: 'asc' }])), true);
  assert.equal(checkSortCustom('sort_simple', 0, true, st([{ column: 0, direction: 'asc' }])), false, 'shift disqualifies simple');
  assert.equal(checkSortCustom('sort_simple', NaN, false, st([{ column: 0, direction: 'asc' }])), false, 'no column disqualifies');
});

test('sort_multi: shift-click producing two or more criteria', () => {
  assert.equal(
    checkSortCustom('sort_multi', 1, true, st([{ column: 0, direction: 'asc' }, { column: 1, direction: 'asc' }])),
    true
  );
  assert.equal(checkSortCustom('sort_multi', 1, false, st([{ column: 0 }, { column: 1 }])), false, 'no shift → not multi');
  assert.equal(checkSortCustom('sort_multi', 1, true, st([{ column: 1 }])), false, 'single criterion → not multi');
});

test('sort_clear: matches when there are no sort criteria', () => {
  assert.equal(checkSortCustom('sort_clear', NaN, false, st([])), true);
  assert.equal(checkSortCustom('sort_clear', NaN, false, st([{ column: 0, direction: 'asc' }])), false);
});

test('checkSortCustom: NaN column fails directional predicates', () => {
  assert.equal(checkSortCustom('sort_asc', NaN, false, st([{ column: 2, direction: 'asc' }])), false);
});

test('checkSortCustom: missing/empty state is treated as no criteria', () => {
  assert.equal(checkSortCustom('sort_clear', NaN, false, undefined), true);
  assert.equal(checkSortCustom('sort_asc', 0, false, {}), false);
});
