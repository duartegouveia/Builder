import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  installFakeDocument,
  installFakeLocalStorage,
  installFakeFetch
} from './helpers/fake-dom.js';

// Install DOM / storage / network doubles BEFORE importing the module: its
// top-level pulls in state.js and the completion flow re-renders the panel (it
// creates an element and pushes progress to the server), so `document`,
// `localStorage`, and `fetch` must already be global at import time.
installFakeDocument();
installFakeLocalStorage();
installFakeFetch();

const {
  completeActionFlow,
  markActionCompleted,
  markLessonCompleted,
  mergeServerProgressIntoCache,
  getLessonStatus,
  setLessonPanelDeps
} = await import('../client/src/ui/lesson-panel.js');

/* ---------------------------------------------------------------------------
 * Fixtures: a lesson "L1" with two actions, and an unrelated lesson "L2".
 * Entities use the `columns` object shape (key order → column index) that the
 * panel's getLessonColumns / getActionColumns understand.
 * ------------------------------------------------------------------------- */

function makeEntities() {
  const interface_class = {
    name: 'interface_class',
    columns: { ID: 0, Topic: 0, Level: 0, parent: 0, Order: 0, Points: 0, Summary: 0 },
    items: [
      ['L1', { pt: 'Lição 1', en: 'Lesson 1' }, 0, null, 0, 50, { pt: 'resumo' }],
      ['L2', { pt: 'Lição 2', en: 'Lesson 2' }, 0, null, 1, 30, { pt: 'resumo 2' }]
    ]
  };
  const guide = { milestone: { on: ['click'], target: '#x', match: 'self' }, demo: { steps: [] } };
  const interface_class_action = {
    name: 'interface_class_action',
    columns: { ID: 0, Class: 0, Order: 0, Guide: 0, Context: 0 },
    items: [
      ['A1', 'L1', 0, guide, { pt: 'passo 1' }],
      ['A2', 'L1', 1, guide, { pt: 'passo 2' }]
    ]
  };
  return { interface_class, interface_class_action };
}

function freshEnv() {
  globalThis.localStorage.clear();
  globalThis.window = globalThis.window || {};
  globalThis.window.currentUser = 'tester';
  setLessonPanelDeps({ all_entities: makeEntities() });
}

function score() {
  const v = globalThis.localStorage.getItem('interface_score');
  return v ? parseInt(v, 10) : 0;
}
function completedLessons() {
  const v = globalThis.localStorage.getItem('lesson_completed_lessons');
  return v ? JSON.parse(v) : {};
}
function completedActions() {
  const v = globalThis.localStorage.getItem('lesson_completed_actions');
  return v ? JSON.parse(v) : {};
}

/* ---------------------------------------------------------------------------
 * completeActionFlow — partial vs. full completion
 * ------------------------------------------------------------------------- */

test('completeActionFlow: completing one of two actions does not credit the lesson', () => {
  freshEnv();

  completeActionFlow('A1', 'L1', {});

  assert.ok(completedActions()['A1'], 'A1 is recorded as completed');
  assert.equal(completedLessons()['L1'], undefined, 'lesson not credited while an action is pending');
  assert.equal(score(), 0, 'no points awarded yet');
  assert.equal(getLessonStatus('L1'), 'started', 'status reflects partial progress');
});

test('completeActionFlow: finishing every action credits points once and marks the lesson complete', () => {
  freshEnv();

  completeActionFlow('A1', 'L1', {});
  completeActionFlow('A2', 'L1', {});

  assert.ok(completedActions()['A1'] && completedActions()['A2'], 'both actions recorded');
  assert.ok(completedLessons()['L1'], 'lesson recorded as completed');
  assert.equal(completedLessons()['L1'].points, 50, 'stored credit equals the lesson points');
  assert.equal(score(), 50, 'score incremented by the lesson points');
  assert.equal(getLessonStatus('L1'), 'completed', 'status flips to completed');
});

test('completeActionFlow: re-firing a completed action does not double-credit', () => {
  freshEnv();

  completeActionFlow('A1', 'L1', {});
  completeActionFlow('A2', 'L1', {});
  assert.equal(score(), 50, 'credited exactly once after full completion');

  // A duplicate completion event for an already-finished lesson must be inert.
  completeActionFlow('A2', 'L1', {});
  assert.equal(score(), 50, 'score unchanged on repeat completion');
  assert.equal(completedLessons()['L1'].points, 50, 'credit not re-applied');
});

/* ---------------------------------------------------------------------------
 * markActionCompleted / markLessonCompleted — idempotent primitives
 * ------------------------------------------------------------------------- */

test('markActionCompleted: records once and keeps the original timestamp', () => {
  freshEnv();

  markActionCompleted('A1');
  const firstStamp = completedActions()['A1'];
  assert.ok(firstStamp, 'action recorded');

  markActionCompleted('A1');
  assert.equal(completedActions()['A1'], firstStamp, 'timestamp unchanged on repeat');
  assert.equal(Object.keys(completedActions()).length, 1, 'no duplicate entry');
});

test('markLessonCompleted: increments the score by points exactly once', () => {
  freshEnv();

  markLessonCompleted('L2', 30);
  assert.equal(score(), 30, 'first credit adds the points');
  assert.equal(completedLessons()['L2'].points, 30, 'points stored on the lesson record');

  markLessonCompleted('L2', 30);
  assert.equal(score(), 30, 'second credit is a no-op');
});

test('markLessonCompleted: accumulates across distinct lessons', () => {
  freshEnv();

  markLessonCompleted('L1', 50);
  markLessonCompleted('L2', 30);
  assert.equal(score(), 80, 'scores add up across lessons');
});

/* ---------------------------------------------------------------------------
 * mergeServerProgressIntoCache — union semantics
 * ------------------------------------------------------------------------- */

test('mergeServerProgressIntoCache: adds server-only entries without clobbering local ones', () => {
  freshEnv();
  globalThis.localStorage.setItem('lesson_completed_actions', JSON.stringify({ A1: 'local-A1' }));
  globalThis.localStorage.setItem('lesson_completed_lessons', JSON.stringify({ L1: { date: 'local', points: 50 } }));

  const changed = mergeServerProgressIntoCache({
    completedActions: { A1: 'server-A1', A2: 'server-A2' },
    completedLessons: { L1: { date: 'server', points: 999 }, L2: { date: 'server', points: 30 } }
  });

  assert.equal(changed, true, 'merge reports a change when server adds entries');
  const acts = completedActions();
  assert.equal(acts['A1'], 'local-A1', 'existing local action is not overwritten');
  assert.equal(acts['A2'], 'server-A2', 'server-only action is added');
  const lessons = completedLessons();
  assert.equal(lessons['L1'].date, 'local', 'existing local lesson is not overwritten');
  assert.equal(lessons['L2'].points, 30, 'server-only lesson is added');
});

test('mergeServerProgressIntoCache: score takes the max and never lowers the local value', () => {
  freshEnv();
  globalThis.localStorage.setItem('interface_score', '100');

  // Higher server score wins.
  let changed = mergeServerProgressIntoCache({ score: 250 });
  assert.equal(changed, true);
  assert.equal(score(), 250, 'score raised to the server value');

  // Lower server score is ignored.
  changed = mergeServerProgressIntoCache({ score: 10 });
  assert.equal(changed, false, 'no change reported for a lower server score');
  assert.equal(score(), 250, 'local score is not lowered');
});

test('mergeServerProgressIntoCache: reports no change when server has nothing new', () => {
  freshEnv();
  globalThis.localStorage.setItem('lesson_completed_actions', JSON.stringify({ A1: 'local-A1' }));
  globalThis.localStorage.setItem('interface_score', '50');

  const changed = mergeServerProgressIntoCache({
    completedActions: { A1: 'server-A1' },
    completedLessons: {},
    score: 50
  });
  assert.equal(changed, false, 'identical/subset server state is a no-op');
});

test('mergeServerProgressIntoCache: ignores a missing or malformed payload', () => {
  freshEnv();
  assert.equal(mergeServerProgressIntoCache(null), false);
  assert.equal(mergeServerProgressIntoCache(undefined), false);
  assert.equal(mergeServerProgressIntoCache('nope'), false);
});
