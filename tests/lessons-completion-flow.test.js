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
  // Per-user audit trail entities the completion flow appends to. The flow
  // writes positionally (id, user, ref, timestamp, completed, completedDate),
  // so the column keys are only here for shape/documentation.
  const interface_class_action_user = {
    name: 'interface_class_action_user',
    columns: { ID: 0, User: 0, Action: 0, Date: 0, Completed: 0, CompletedDate: 0 },
    items: []
  };
  const interface_class_user = {
    name: 'interface_class_user',
    columns: { ID: 0, User: 0, Class: 0, Date: 0, Completed: 0, CompletedDate: 0 },
    items: []
  };
  return { interface_class, interface_class_action, interface_class_action_user, interface_class_user };
}

// The last entities object handed to the panel via setLessonPanelDeps, so a test
// can inspect the audit-trail rows the completion flow appended in place.
let lastEntities = null;

function freshEnv() {
  globalThis.localStorage.clear();
  globalThis.window = globalThis.window || {};
  globalThis.window.currentUser = 'tester';
  lastEntities = makeEntities();
  setLessonPanelDeps({ all_entities: lastEntities });
}

/* The completion flow stores a referenced record as a tiny relation whose first
 * item is [id, entity, foreign_key]; the foreign key is the third element. */
function refKey(ref) {
  return ref && ref.items && ref.items[0] ? String(ref.items[0][2]) : undefined;
}
function actionUserRows() { return lastEntities.interface_class_action_user.items; }
function classUserRows() { return lastEntities.interface_class_user.items; }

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

/* ---------------------------------------------------------------------------
 * completeActionFlow — the per-user audit trail (learner history)
 *
 * Beyond points/score, the flow appends rows that drive a learner's history:
 *   - interface_class_action_user: one row per finished action
 *     [id, username, actionRef, date, true, date]
 *   - interface_class_user: one row per lesson, whose completed flag (col 4)
 *     and timestamp (col 5) flip once every action is done.
 * ------------------------------------------------------------------------- */

test('completeActionFlow: appends an action-user history row per finished action', () => {
  freshEnv();

  completeActionFlow('A1', 'L1', {});
  assert.equal(actionUserRows().length, 1, 'one action-user row after the first action');

  completeActionFlow('A2', 'L1', {});
  assert.equal(actionUserRows().length, 2, 'a second row after the second action');

  const [r1, r2] = actionUserRows();
  assert.equal(r1[1], 'tester', 'row carries the current username');
  assert.equal(r2[1], 'tester', 'row carries the current username');
  assert.equal(refKey(r1[2]), 'A1', 'first row references action A1');
  assert.equal(refKey(r2[2]), 'A2', 'second row references action A2');
  // Each finished-action row records the action as done (col 4) with a timestamp.
  assert.equal(r1[4], true, 'action row flagged completed');
  assert.ok(r1[3] && r1[5], 'action row carries timestamps');
});

test('completeActionFlow: creates one class-user row and flips it complete only after the final action', () => {
  freshEnv();

  completeActionFlow('A1', 'L1', {});
  assert.equal(classUserRows().length, 1, 'a single class-user row is opened for the lesson');

  let row = classUserRows()[0];
  assert.equal(row[1], 'tester', 'class row carries the current username');
  assert.equal(refKey(row[2]), 'L1', 'class row references lesson L1');
  assert.equal(row[4], false, 'lesson not marked complete while an action is pending');
  assert.equal(row[5], '', 'no completion timestamp yet');

  completeActionFlow('A2', 'L1', {});
  assert.equal(classUserRows().length, 1, 'still a single class-user row after finishing');

  row = classUserRows()[0];
  assert.equal(row[4], true, 'lesson flag flips to complete after the final action');
  assert.ok(row[5], 'a completion timestamp is stamped');
});

test('completeActionFlow: re-firing a completed lesson does not append a duplicate class-user row', () => {
  freshEnv();

  completeActionFlow('A1', 'L1', {});
  completeActionFlow('A2', 'L1', {});
  assert.equal(classUserRows().length, 1, 'one class-user row after full completion');
  const before = classUserRows()[0];

  // A duplicate completion event must not open a second history row for the lesson.
  completeActionFlow('A2', 'L1', {});
  assert.equal(classUserRows().length, 1, 'no duplicate class-user row on repeat completion');
  assert.equal(classUserRows()[0], before, 'the same row is reused, still flagged complete');
  assert.equal(classUserRows()[0][4], true, 'completed flag stays true');
});

test('completeActionFlow: re-firing a completed action does not append a duplicate action-user row', () => {
  freshEnv();

  completeActionFlow('A1', 'L1', {});
  completeActionFlow('A2', 'L1', {});
  assert.equal(actionUserRows().length, 2, 'one action-user row per finished action');
  const before = actionUserRows().slice();

  // A duplicate completion event for an already-finished action must be inert.
  completeActionFlow('A2', 'L1', {});
  assert.equal(actionUserRows().length, 2, 'no duplicate action-user row on repeat completion');
  assert.equal(actionUserRows()[1], before[1], 'the same row is reused for the repeated action');

  // Re-firing the other action likewise adds nothing.
  completeActionFlow('A1', 'L1', {});
  assert.equal(actionUserRows().length, 2, 'still no duplicate after re-firing the first action');
});

test('completeActionFlow: tolerates absent audit-trail entities (history is optional)', () => {
  freshEnv();
  delete lastEntities.interface_class_action_user;
  delete lastEntities.interface_class_user;

  // Points/score side still works even when the history entities are missing.
  completeActionFlow('A1', 'L1', {});
  completeActionFlow('A2', 'L1', {});
  assert.equal(score(), 50, 'lesson still credited without the audit entities');
});
