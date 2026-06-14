/**
 * DOM tests for the unsaved-changes guard in
 * client/src/material/deck-editor.js (Material deck authoring).
 *
 * The editor installs a window `beforeunload` listener that cancels the unload
 * (warning the teacher) while the draft has unsaved edits, and tears it down on
 * close / save. Export marks the current draft clean so it no longer warns.
 * These tests lock that behavior in so a refactor can't silently drop the warning
 * or leave a stale listener that warns even when the draft is pristine.
 *
 * A single jsdom window is installed as the ambient `window`/`document`. Each test
 * opens a fresh editor and closes it again so its window listener never leaks into
 * the next case. `window.confirm` is stubbed to always accept so a dirty close
 * proceeds without a real prompt.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import { registerGlobalsTeardown } from './helpers/test-isolation.js';
registerGlobalsTeardown();

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost/' });
global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;
global.localStorage = dom.window.localStorage;

// The editor uses the global URL/Blob; jsdom has no createObjectURL, so stub the
// blob plumbing the export path relies on (Node's Blob is used for `new Blob`).
global.URL.createObjectURL = () => 'blob:stub';
global.URL.revokeObjectURL = () => {};

// A dirty close otherwise blocks on window.confirm — always accept.
dom.window.confirm = () => true;

const { openDeckEditor } = await import('../client/src/material/deck-editor.js');

const VALID_DECK = { title: 'D', slides: [{ title: 'S' }] };

function resetDom() {
  dom.window.document.body.innerHTML = '';
  dom.window.document.body.className = '';
}

/** Dispatches a cancelable `beforeunload` and reports whether it was canceled. */
function fireBeforeUnload() {
  const evt = new dom.window.Event('beforeunload', { cancelable: true });
  const proceeded = dom.window.dispatchEvent(evt);
  // dispatchEvent returns false when a listener canceled the event.
  return { canceled: evt.defaultPrevented, proceeded };
}

function byId(testid) {
  return dom.window.document.querySelector(`[data-testid="${testid}"]`);
}

/** Makes the open draft dirty by editing the (unsaved) minutes field. */
function makeDirty() {
  byId('input-minutes').value = '42';
}

function click(el) {
  el.dispatchEvent(new dom.window.Event('click', { bubbles: true }));
}

/* ----------------------------------------------------- warns while dirty */

test('beforeunload is canceled while the draft has unsaved changes', () => {
  resetDom();
  openDeckEditor(VALID_DECK);

  makeDirty();
  const { canceled, proceeded } = fireBeforeUnload();
  assert.equal(canceled, true, 'unload is canceled (teacher is warned)');
  assert.equal(proceeded, false, 'dispatchEvent reports the event was canceled');

  click(byId('button-editor-cancel')); // closes + removes the listener
  resetDom();
});

/* -------------------------------------------------- silent while pristine */

test('beforeunload does not warn when the draft is unchanged', () => {
  resetDom();
  openDeckEditor(VALID_DECK);

  const { canceled, proceeded } = fireBeforeUnload();
  assert.equal(canceled, false, 'a pristine draft does not cancel the unload');
  assert.equal(proceeded, true, 'unload proceeds freely');

  click(byId('button-editor-cancel'));
  resetDom();
});

/* ---------------------------------------------- listener removed on close */

test('closing the editor removes the listener (no stale warning afterwards)', () => {
  resetDom();
  openDeckEditor(VALID_DECK);

  makeDirty();
  click(byId('button-editor-cancel')); // dirty close, confirm stubbed to accept

  // The minutes field is detached but still dirty relative to baseline; if the
  // listener were still attached it would cancel here.
  const { canceled } = fireBeforeUnload();
  assert.equal(canceled, false, 'no listener remains after close');

  resetDom();
});

/* ----------------------------------------------- listener removed on save */

test('saving removes the listener (no stale warning afterwards)', () => {
  resetDom();
  openDeckEditor(VALID_DECK);

  makeDirty();
  click(byId('button-editor-save')); // valid draft → saves and closes

  assert.equal(byId('deck-editor-overlay'), null, 'editor closed after save');
  const { canceled } = fireBeforeUnload();
  assert.equal(canceled, false, 'no listener remains after save');

  resetDom();
});

/* -------------------------------------------- export marks the draft clean */

test('exporting marks the draft clean so it no longer warns', () => {
  resetDom();
  openDeckEditor(VALID_DECK);

  makeDirty();
  // Pre-condition: dirty draft would warn.
  assert.equal(fireBeforeUnload().canceled, true, 'dirty before export');

  click(byId('button-editor-export')); // export marks the current draft clean

  const { canceled } = fireBeforeUnload();
  assert.equal(canceled, false, 'no warning after export (draft is clean)');

  click(byId('button-editor-cancel')); // clean close removes the listener
  resetDom();
});
