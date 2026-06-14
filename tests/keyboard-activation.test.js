/**
 * Tests for `activateOnKeyboard` (client/src/core/utils.js) — the helper that
 * makes custom button-styled chips (role="button" + tabindex="0") operable from
 * the keyboard.
 *
 * The table header carries several such chips that previously only handled mouse
 * click: the filter icon, the bin-info badge, the hierarchy help badge (and the
 * already-fixed broken-reference badge). They now route their click callback
 * through this helper so Enter and Space activate them like a click, with Space
 * preventing the default page scroll. These tests lock in that contract on a
 * representative role="button" span.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
global.window = dom.window;
global.document = dom.window.document;

const { activateOnKeyboard } = await import('../client/src/core/utils.js');

/** A focusable, button-styled chip mirroring the header chips we fixed. */
function makeChip() {
  const el = document.createElement('span');
  el.setAttribute('role', 'button');
  el.setAttribute('tabindex', '0');
  document.body.appendChild(el);
  return el;
}

function press(el, key) {
  const ev = new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  el.dispatchEvent(ev);
  return ev;
}

test('Enter activates the handler', () => {
  const el = makeChip();
  let calls = 0;
  activateOnKeyboard(el, () => { calls++; });
  press(el, 'Enter');
  assert.equal(calls, 1, 'Enter invokes the handler once');
});

test('Space activates the handler and prevents default scroll', () => {
  const el = makeChip();
  let calls = 0;
  activateOnKeyboard(el, () => { calls++; });
  const ev = press(el, ' ');
  assert.equal(calls, 1, 'Space invokes the handler once');
  assert.ok(ev.defaultPrevented, 'Space is preventDefault-ed so the page does not scroll');
});

test('legacy "Spacebar" key value also activates', () => {
  const el = makeChip();
  let calls = 0;
  activateOnKeyboard(el, () => { calls++; });
  const ev = press(el, 'Spacebar');
  assert.equal(calls, 1, 'Spacebar invokes the handler once');
  assert.ok(ev.defaultPrevented, 'Spacebar is preventDefault-ed too');
});

test('other keys do nothing', () => {
  const el = makeChip();
  let calls = 0;
  activateOnKeyboard(el, () => { calls++; });
  for (const key of ['Tab', 'a', 'ArrowDown', 'Escape']) press(el, key);
  assert.equal(calls, 0, 'non-activation keys never invoke the handler');
});

test('the handler receives the keyboard event', () => {
  const el = makeChip();
  let received = null;
  activateOnKeyboard(el, (e) => { received = e; });
  press(el, 'Enter');
  assert.ok(received, 'handler is called with the event');
  assert.equal(received.type, 'keydown', 'the event passed through is the keydown event');
});

test('is a no-op when given no element', () => {
  assert.doesNotThrow(() => activateOnKeyboard(null, () => {}));
});
