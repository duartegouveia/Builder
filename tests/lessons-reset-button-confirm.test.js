/**
 * UI-path test for the lesson panel's "reset progress" button
 * (client/src/ui/lesson-panel.js).
 *
 * The reset LOGIC (resetMyProgress + the undo snapshot) is already covered by
 * tests/lessons-reset-progress.test.js and tests/progress-reset-undo.test.js,
 * which call resetMyProgress directly. What those don't exercise is the actual
 * button wiring: the rendered "reset progress" button
 * (data-testid="button-reset-progress") must show a confirmation prompt FIRST
 * and only run the reset once the user confirms. A regression in that wiring
 * (reset firing without a confirm, or the confirm callback never calling reset)
 * would slip past the logic-only tests.
 *
 * The button is produced via the panel's innerHTML render, so this file uses a
 * real jsdom DOM (which parses innerHTML into queryable nodes) rather than the
 * fake-dom el() helper (whose innerHTML is an opaque string). The panel is
 * opened through the public showLessonPanel() entry so the production
 * render -> attachPanelEvents wiring runs exactly as it does in the app. The
 * confirm dialog is the injected _deps.showConfirmDialog seam, so a test can
 * capture the confirm callback and prove the reset is deferred until it fires.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

// jsdom gives us a real DOM (innerHTML parsing + querySelector) plus a working
// localStorage. fetch is not provided by jsdom, so we install a capturing
// double. All of this must be global BEFORE importing the panel module: its
// top-level pulls in state.js and opening the panel renders + syncs progress.
import { registerGlobalsTeardown } from './helpers/test-isolation.js';
registerGlobalsTeardown();

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost/' });
global.window = dom.window;
global.document = dom.window.document;
global.localStorage = dom.window.localStorage;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;

let fetchCalls = [];
global.fetch = function (url, opts) {
  let body;
  try { body = opts && opts.body ? JSON.parse(opts.body) : undefined; } catch (_) { body = opts && opts.body; }
  fetchCalls.push({ url, method: opts && opts.method, body });
  return Promise.resolve({ ok: false, json() { return Promise.resolve(null); } });
};

const {
  showLessonPanel,
  closeLessonPanel,
  setLessonPanelDeps
} = await import('../client/src/ui/lesson-panel.js');

/* A minimal lesson dataset so the panel renders a list without errors. The
 * `columns` object shape (key order -> column index) is what the panel's
 * getLessonColumns / getActionColumns understand. */
function makeEntities() {
  return {
    interface_class: {
      name: 'interface_class',
      columns: { ID: 0, Topic: 0, Level: 0, parent: 0, Order: 0, Points: 0, Summary: 0 },
      items: [
        ['L1', { pt: 'Lição 1', en: 'Lesson 1' }, 0, null, 0, 50, { pt: 'resumo' }]
      ]
    },
    interface_class_action: {
      name: 'interface_class_action',
      columns: { ID: 0, Class: 0, Order: 0, Guide: 0, Context: 0 },
      items: [
        ['A1', 'L1', 0, { milestone: {}, demo: { steps: [] } }, { pt: 'passo 1' }]
      ]
    },
    interface_class_action_user: { name: 'interface_class_action_user', columns: {}, items: [] },
    interface_class_user: { name: 'interface_class_user', columns: {}, items: [] }
  };
}

function score() {
  const v = global.localStorage.getItem('interface_score');
  return v ? parseInt(v, 10) : 0;
}

/* Seeds the three localStorage keys the completion flow writes, so a reset has
 * something real to clear. */
function seedProgress() {
  global.localStorage.setItem('lesson_completed_actions', JSON.stringify({ A1: 'ts-A1' }));
  global.localStorage.setItem('lesson_completed_lessons', JSON.stringify({ L1: { date: 'done', points: 50 } }));
  global.localStorage.setItem('interface_score', '80');
}

/* Opens a fresh panel with a capturing showConfirmDialog. Returns the captured
 * confirm-dialog invocations so a test can inspect / fire the callback. */
function openPanelWithConfirm() {
  closeLessonPanel();           // reset panel-open state from a previous test
  global.localStorage.clear();
  global.window.currentUser = 'tester';
  fetchCalls = [];

  const confirmCalls = [];
  setLessonPanelDeps({
    all_entities: makeEntities(),
    showConfirmDialog(message, onConfirm, opts) {
      confirmCalls.push({ message, onConfirm, opts });
    }
  });

  seedProgress();
  showLessonPanel({});
  return confirmCalls;
}

function resetButton() {
  return global.document.querySelector('[data-testid="button-reset-progress"]');
}

function fireClick(el) {
  el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
}

function resetRequests() {
  return fetchCalls.filter(c => c.url === '/api/progress/_reset');
}

/* ---------------------------------------------------------------------------
 * Clicking the button must PROMPT, not reset.
 * ------------------------------------------------------------------------- */

test('reset button: clicking shows a confirm prompt and does NOT reset until confirmed', () => {
  const confirmCalls = openPanelWithConfirm();

  const btn = resetButton();
  assert.ok(btn, 'the reset button is rendered in the panel');

  fireClick(btn);

  // A confirmation was requested, with a callback to run on confirm.
  assert.equal(confirmCalls.length, 1, 'exactly one confirm prompt is shown');
  assert.equal(typeof confirmCalls[0].onConfirm, 'function', 'the prompt carries a confirm callback');

  // Crucially, nothing has been reset yet — the prompt is still pending.
  assert.equal(score(), 80, 'score is untouched while the prompt is pending');
  assert.ok(global.localStorage.getItem('lesson_completed_actions'), 'completed actions still present');
  assert.ok(global.localStorage.getItem('lesson_completed_lessons'), 'completed lessons still present');
  assert.equal(resetRequests().length, 0, 'no server reset is issued before confirmation');
});

/* ---------------------------------------------------------------------------
 * Confirming the prompt runs the reset flow.
 * ------------------------------------------------------------------------- */

test('reset button: confirming the prompt clears the cache and issues the server reset', () => {
  const confirmCalls = openPanelWithConfirm();

  fireClick(resetButton());
  assert.equal(confirmCalls.length, 1, 'the prompt was shown');

  // The user confirms.
  confirmCalls[0].onConfirm();

  // Local cache is wiped immediately so the UI reflects the reset.
  assert.equal(score(), 0, 'score cleared on confirm');
  assert.equal(global.localStorage.getItem('lesson_completed_actions'), null, 'completed actions cleared on confirm');
  assert.equal(global.localStorage.getItem('lesson_completed_lessons'), null, 'completed lessons cleared on confirm');

  // The durable server record is reset for this user.
  const resets = resetRequests();
  assert.equal(resets.length, 1, 'a single server reset is issued on confirm');
  assert.equal(resets[0].method, 'POST', 'reset uses POST');
  assert.equal(resets[0].body.username, 'tester', 'reset targets the current user');
});

/* ---------------------------------------------------------------------------
 * Fallback path: with no showConfirmDialog dep, the button uses window.confirm,
 * and still only resets when the user accepts.
 * ------------------------------------------------------------------------- */

test('reset button: window.confirm fallback declines -> no reset', () => {
  closeLessonPanel();
  global.localStorage.clear();
  global.window.currentUser = 'tester';
  fetchCalls = [];
  setLessonPanelDeps({ all_entities: makeEntities() }); // no showConfirmDialog
  seedProgress();
  showLessonPanel({});

  let confirmCount = 0;
  global.window.confirm = () => { confirmCount += 1; return false; };

  fireClick(resetButton());

  assert.equal(confirmCount, 1, 'window.confirm was used as the fallback prompt');
  assert.equal(score(), 80, 'declining the confirm leaves progress intact');
  assert.equal(resetRequests().length, 0, 'no server reset on decline');
});

test('reset button: window.confirm fallback accepts -> reset fires', () => {
  closeLessonPanel();
  global.localStorage.clear();
  global.window.currentUser = 'tester';
  fetchCalls = [];
  setLessonPanelDeps({ all_entities: makeEntities() }); // no showConfirmDialog
  seedProgress();
  showLessonPanel({});

  global.window.confirm = () => true;

  fireClick(resetButton());

  assert.equal(score(), 0, 'accepting the confirm clears the score');
  assert.equal(resetRequests().length, 1, 'accepting issues the server reset');
});
