import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  installFakeDocument,
  installFakeLocalStorage,
  installFakeFetch
} from './helpers/fake-dom.js';

// Install DOM / storage / network doubles BEFORE importing the module: its
// top-level pulls in state.js and resetMyProgress re-renders the panel and
// fires a server reset, so `document`, `localStorage`, and `fetch` must already
// be global at import time.
installFakeDocument();
installFakeLocalStorage();
const fakeFetch = installFakeFetch();

const {
  resetMyProgress,
  setLessonPanelDeps
} = await import('../client/src/ui/lesson-panel.js');

function score() {
  const v = globalThis.localStorage.getItem('interface_score');
  return v ? parseInt(v, 10) : 0;
}

/* ---------------------------------------------------------------------------
 * Seed the same three localStorage keys the completion flow writes
 * (completed actions, completed lessons, score), then exercise the reset path.
 * ------------------------------------------------------------------------- */

function seedProgress() {
  globalThis.localStorage.setItem('lesson_completed_actions', JSON.stringify({ A1: 'iso-1', A2: 'iso-2' }));
  globalThis.localStorage.setItem('lesson_completed_lessons', JSON.stringify({ L1: { date: 'iso', points: 50 } }));
  globalThis.localStorage.setItem('interface_score', '80');
}

function freshEnv() {
  globalThis.localStorage.clear();
  globalThis.window = globalThis.window || {};
  globalThis.window.currentUser = 'tester';
  fakeFetch.calls.length = 0;
  // No toast dependency wired: resetMyProgress must not require it.
  setLessonPanelDeps({});
}

test('resetMyProgress: clears completed actions, completed lessons, and zeroes the score', () => {
  freshEnv();
  seedProgress();

  // Sanity: the seed really is present before the reset.
  assert.ok(globalThis.localStorage.getItem('lesson_completed_actions'), 'actions seeded');
  assert.ok(globalThis.localStorage.getItem('lesson_completed_lessons'), 'lessons seeded');
  assert.equal(score(), 80, 'score seeded');

  resetMyProgress(null, {});

  assert.equal(globalThis.localStorage.getItem('lesson_completed_actions'), null, 'completed actions cleared');
  assert.equal(globalThis.localStorage.getItem('lesson_completed_lessons'), null, 'completed lessons cleared');
  assert.equal(score(), 0, 'score returns to 0');
});

test('resetMyProgress: calls the per-user server reset endpoint exactly once', () => {
  freshEnv();
  seedProgress();

  resetMyProgress(null, {});

  const resetCalls = fakeFetch.calls.filter(c => c.url === '/api/progress/_reset');
  assert.equal(resetCalls.length, 1, 'server reset endpoint hit exactly once');

  const call = resetCalls[0];
  assert.equal(call.opts.method, 'POST', 'reset uses POST');
  assert.deepEqual(JSON.parse(call.opts.body), { username: 'tester' }, 'reset is scoped to the current user');
});

/* ---------------------------------------------------------------------------
 * Undo path: the reset toast's onAction restores the pre-reset snapshot to the
 * local cache and re-pushes it to the server. The snapshot is private to
 * resetMyProgress, so we capture the Undo callback through a showToast double
 * (the same seam the production toast uses) rather than calling the private
 * restoreProgressSnapshot directly.
 * ------------------------------------------------------------------------- */

function freshEnvWithToast() {
  globalThis.localStorage.clear();
  globalThis.window = globalThis.window || {};
  globalThis.window.currentUser = 'tester';
  fakeFetch.calls.length = 0;
  let captured = null;
  setLessonPanelDeps({
    showToast: (_msg, _type, _dur, opts) => {
      // The reset toast carries the Undo callback; keep the first one.
      if (opts && opts.onAction && !captured) captured = opts.onAction;
    }
  });
  return () => captured;
}

test('undo (restoreProgressSnapshot): restores completed actions, lessons, and score to pre-reset values', () => {
  const getUndo = freshEnvWithToast();
  seedProgress();

  resetMyProgress(null, {});

  // After the reset the cache is wiped — the precondition for a meaningful undo.
  assert.equal(globalThis.localStorage.getItem('lesson_completed_actions'), null, 'actions cleared by reset');
  assert.equal(globalThis.localStorage.getItem('lesson_completed_lessons'), null, 'lessons cleared by reset');
  assert.equal(score(), 0, 'score zeroed by reset');

  const undo = getUndo();
  assert.equal(typeof undo, 'function', 'reset toast exposed an Undo action');

  undo();

  assert.deepEqual(
    JSON.parse(globalThis.localStorage.getItem('lesson_completed_actions')),
    { A1: 'iso-1', A2: 'iso-2' },
    'completed actions restored'
  );
  assert.deepEqual(
    JSON.parse(globalThis.localStorage.getItem('lesson_completed_lessons')),
    { L1: { date: 'iso', points: 50 } },
    'completed lessons restored'
  );
  assert.equal(score(), 80, 'score restored to pre-reset value');
});

test('undo (restoreProgressSnapshot): re-pushes the snapshot to /api/progress to rebuild the wiped server record', () => {
  const getUndo = freshEnvWithToast();
  seedProgress();

  resetMyProgress(null, {});

  // Ignore network traffic from the reset itself; only the undo push matters here.
  fakeFetch.calls.length = 0;

  getUndo()();

  const pushCalls = fakeFetch.calls.filter(c => c.url === '/api/progress');
  assert.equal(pushCalls.length, 1, 'progress push endpoint hit exactly once on undo');

  const call = pushCalls[0];
  assert.equal(call.opts.method, 'POST', 'push uses POST');

  const body = JSON.parse(call.opts.body);
  assert.equal(body.username, 'tester', 'push is scoped to the current user');
  assert.equal(body.score, 80, 'pushed score matches the restored value');
  assert.deepEqual(body.completedActions, { A1: 'iso-1', A2: 'iso-2' }, 'pushed actions match the restored cache');
  assert.deepEqual(body.completedLessons, { L1: { date: 'iso', points: 50 } }, 'pushed lessons match the restored cache');
});
