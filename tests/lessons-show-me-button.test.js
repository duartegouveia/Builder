/**
 * UI-path test for the lesson panel's "Show me" demo button
 * (client/src/ui/lesson-panel.js).
 *
 * The demo LOGIC (enterDemoMode + the phantom-cursor playback) lives outside
 * this module and is injected through the _deps.enterDemoMode seam. What is NOT
 * otherwise covered is the actual button wiring: the rendered "Show me" button
 * (class .lesson-show-me-btn, data-testid="show-me-<actionId>") shown on the
 * current action must, on click, call enterDemoMode with the RIGHT action row,
 * the action column map, the current lesson id and the live state object — and
 * it must disarm the armed milestone FIRST so the same step the demo is about
 * to perform can't also silently auto-complete the action. Like the reset
 * button (Task #454) and the restart button (Task #553), a regression in this
 * wiring (wrong action passed, demo never started, milestone left armed) would
 * ship silently. These tests drive the production
 * showLessonPanel/openLessonPanelOnLesson -> attachPanelEvents path exactly as
 * the app does.
 *
 * The button is produced via the panel's innerHTML render, so this file uses a
 * real jsdom DOM (which parses innerHTML into queryable nodes) rather than the
 * fake-dom el() helper (whose innerHTML is an opaque string).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

// jsdom gives us a real DOM (innerHTML parsing + querySelector) plus a working
// localStorage. fetch is not provided by jsdom, so we install a no-op double.
// All of this must be global BEFORE importing the panel module: its top-level
// pulls in state.js and opening the panel renders + syncs progress.
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost/' });
global.window = dom.window;
global.document = dom.window.document;
global.localStorage = dom.window.localStorage;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;

global.fetch = function () {
  return Promise.resolve({ ok: false, json() { return Promise.resolve(null); } });
};

const {
  showLessonPanel,
  openLessonPanelOnLesson,
  closeLessonPanel,
  setLessonPanelDeps
} = await import('../client/src/ui/lesson-panel.js');

/* A minimal lesson dataset so the panel renders a lesson detail with one
 * current action. The action's Guide carries a real, usable milestone (an `on`
 * list + a target) so the panel actually ARMS it on open — that is what lets us
 * prove the "Show me" handler disarms it before starting the demo. The `columns`
 * object shape (key order -> column index) is what the panel's
 * getLessonColumns / getActionColumns understand. */
const MILESTONE = { on: ['click'], target: '.demo-trigger' };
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
        ['A1', 'L1', 0, { milestone: MILESTONE, demo: { steps: [] } }, { pt: 'passo 1', en: 'step 1' }]
      ]
    },
    interface_class_action_user: { name: 'interface_class_action_user', columns: {}, items: [] },
    interface_class_user: { name: 'interface_class_user', columns: {}, items: [] }
  };
}

/* A sentinel state object so a test can assert the SAME reference is threaded
 * through to enterDemoMode (not a fresh/empty object). */
function makeState() {
  return { tag: 'LIVE_STATE' };
}

/* Opens a fresh panel directly on lesson L1 (its detail view, where the current
 * action's "Show me" button lives) with a capturing enterDemoMode. Returns the
 * captured demo invocations and the state object that was threaded in. */
function openLessonWithDemoCapture() {
  closeLessonPanel();            // reset panel-open + armed state from a prior test
  global.localStorage.clear();
  global.window.currentUser = 'tester';

  const demoCalls = [];
  setLessonPanelDeps({
    all_entities: makeEntities(),
    enterDemoMode(action, actionCols, lessonId, st) {
      demoCalls.push({ action, actionCols, lessonId, st });
    }
  });

  const st = makeState();
  openLessonPanelOnLesson('L1', st);
  return { demoCalls, st };
}

function showMeButton() {
  return global.document.querySelector('.lesson-show-me-btn');
}

function fireClick(el) {
  el.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
}

function completedActions() {
  const v = global.localStorage.getItem('lesson_completed_actions');
  return v ? JSON.parse(v) : {};
}

/* Fires the event the armed milestone is listening for (a click on a
 * .demo-trigger element). The detector is a capture-phase listener on document,
 * so the event must originate from a node attached to the live document. */
function fireMilestoneEvent() {
  const trigger = global.document.createElement('div');
  trigger.className = 'demo-trigger';
  global.document.body.appendChild(trigger);
  trigger.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
  trigger.remove();
}

/* ---------------------------------------------------------------------------
 * The button is rendered on the current action.
 * ------------------------------------------------------------------------- */

test('show-me button: the current action renders a "Show me" button with the action-scoped testid', () => {
  openLessonWithDemoCapture();

  const btn = showMeButton();
  assert.ok(btn, 'a "Show me" button is rendered on the current action');
  assert.equal(btn.dataset.testid, 'show-me-A1', 'the testid is scoped to the action id');
  assert.equal(btn.dataset.actionIdx, '0', 'the button carries the action index');
});

/* ---------------------------------------------------------------------------
 * Clicking starts the demo for the correct action.
 * ------------------------------------------------------------------------- */

test('show-me button: clicking invokes enterDemoMode with the action, action columns, and lesson id', () => {
  const { demoCalls, st } = openLessonWithDemoCapture();

  fireClick(showMeButton());

  assert.equal(demoCalls.length, 1, 'enterDemoMode is called exactly once');
  const call = demoCalls[0];

  // The exact action row for the current action is handed to the demo.
  assert.deepEqual(call.action, makeEntities().interface_class_action.items[0], 'the current action row is passed');
  assert.equal(call.action[0], 'A1', 'the passed action is the current action (A1)');

  // The action column map lets the demo read the action's fields by name.
  assert.deepEqual(call.actionCols, { ID: 0, Class: 1, Order: 2, Guide: 3, Context: 4 }, 'the action column map is passed');

  // The lesson id and the live state object are threaded through unchanged.
  assert.equal(call.lessonId, 'L1', 'the current lesson id is passed');
  assert.equal(call.st, st, 'the live state object is threaded through to the demo');
});

/* ---------------------------------------------------------------------------
 * Sanity control: the milestone really is armed on open, so the disarm test
 * below is meaningful. Firing the milestone event WITHOUT starting the demo
 * auto-completes the action.
 * ------------------------------------------------------------------------- */

test('show-me button: control — the current action milestone is armed on open', () => {
  openLessonWithDemoCapture();

  assert.equal(completedActions()['L1:A1'], undefined, 'action starts not completed');
  fireMilestoneEvent();
  assert.ok(completedActions()['L1:A1'], 'firing the armed milestone auto-completes the action');
});

/* ---------------------------------------------------------------------------
 * Clicking "Show me" must disarm the milestone FIRST, so the very step the demo
 * is about to perform can't also fire the milestone and silently mark the
 * action done behind the demo's back.
 * ------------------------------------------------------------------------- */

test('show-me button: starting the demo disarms the milestone so the step cannot also auto-complete', () => {
  openLessonWithDemoCapture();

  fireClick(showMeButton());
  assert.equal(completedActions()['L1:A1'], undefined, 'starting the demo does not itself complete the action');

  // The step the demo would replay would otherwise satisfy the milestone; since
  // the handler disarmed it first, firing that event must NOT complete the action.
  fireMilestoneEvent();
  assert.equal(completedActions()['L1:A1'], undefined, 'milestone was disarmed before the demo, so no silent auto-completion');
});

/* ---------------------------------------------------------------------------
 * Defensive: a missing enterDemoMode dep must not throw (the button is inert
 * rather than crashing the panel).
 * ------------------------------------------------------------------------- */

test('show-me button: with no enterDemoMode dep wired, clicking is a safe no-op', () => {
  closeLessonPanel();
  global.localStorage.clear();
  global.window.currentUser = 'tester';
  setLessonPanelDeps({ all_entities: makeEntities() }); // no enterDemoMode

  openLessonPanelOnLesson('L1', makeState());

  assert.doesNotThrow(() => fireClick(showMeButton()), 'clicking without a demo dep does not throw');
});
