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
