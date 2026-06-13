import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  installElDocument,
  installFakeLocalStorage,
  installFakeFetch
} from './helpers/fake-dom.js';

/* ---------------------------------------------------------------------------
 * These tests verify the completion-date helpers are actually wired into the
 * panel markup, not just unit-tested in isolation (see
 * lessons-completion-date.test.js for the helpers themselves). We render the
 * panel through its real public entry points and assert the formatted date is
 * present (completed lesson) or absent (in-progress lesson) in the produced
 * markup, covering both call sites: the lesson tree node and the lesson detail.
 *
 * The doubles must be global BEFORE importing the module: its top-level pulls
 * in state.js and the render path creates elements, reads localStorage, and
 * fires a fire-and-forget progress fetch.
 *
 * The panel builds its markup as an HTML string assigned to panel.innerHTML.
 * The el() document stores that string verbatim (it does not parse it into
 * child nodes), so we assert against the stored innerHTML string rather than
 * querying for the date element. `tf()` performs the real {date} substitution,
 * so we supply the genuine pt template carrying the {date} placeholder — the
 * formatted date only reaches the markup if that wiring works end to end.
 * ------------------------------------------------------------------------- */

const COMPLETED_ON_TEMPLATE = 'Concluída em {date}';

function translate(key) {
  if (key === 'relation.lessons.completed_on') return COMPLETED_ON_TEMPLATE;
  return key;
}

installFakeLocalStorage();
installFakeFetch();
const dom = installElDocument({ t: translate });
globalThis.window.currentLang = 'pt';

const {
  showLessonPanel,
  openLessonPanelOnLesson,
  closeLessonPanel,
  formatCompletionDate,
  setLessonPanelDeps
} = await import('../client/src/ui/lesson-panel.js');

const COMPLETED_ISO = '2026-06-13T10:30:00.000Z';

function makeEntities() {
  const interface_class = {
    name: 'interface_class',
    columns: { ID: 0, Topic: 0, Level: 0, parent: 0, Order: 0, Points: 0, Summary: 0 },
    items: [
      ['L1', { pt: 'Lição 1', en: 'Lesson 1' }, 0, null, 0, 50, { pt: 'resumo' }]
    ]
  };
  const guide = { milestone: { on: ['click'], target: '#x', match: 'self' }, demo: { steps: [] } };
  const interface_class_action = {
    name: 'interface_class_action',
    columns: { ID: 0, Class: 0, Order: 0, Guide: 0, Context: 0 },
    items: [
      ['A1', 'L1', 0, guide, { pt: 'passo 1' }]
    ]
  };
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

function freshEnv() {
  closeLessonPanel();
  globalThis.localStorage.clear();
  globalThis.window.currentLang = 'pt';
  globalThis.window.currentUser = 'tester';
  setLessonPanelDeps({ all_entities: makeEntities() });
}

function seedCompleted() {
  globalThis.localStorage.setItem(
    'lesson_completed_lessons',
    JSON.stringify({ L1: { date: COMPLETED_ISO, points: 50 } })
  );
}

function panelMarkup() {
  const panel = dom.query('.lesson-panel');
  assert.ok(panel, 'the panel element was rendered into the document');
  return panel.innerHTML;
}

/* ---------------------------------------------------------------------------
 * Tree node call site (renderNodeItem)
 * ------------------------------------------------------------------------- */

test('lesson tree node renders the completion date for a completed lesson', () => {
  freshEnv();
  seedCompleted();
  const expected = formatCompletionDate(COMPLETED_ISO);
  assert.ok(expected.length > 0, 'sanity: the fixture date formats to a non-empty string');

  showLessonPanel({});
  const html = panelMarkup();

  assert.ok(html.includes('data-testid="lesson-date-L1"'), 'the date span is emitted in the tree node');
  assert.ok(html.includes(expected), 'the formatted completion date text is present in the markup');
});

test('lesson tree node renders no date for an in-progress lesson', () => {
  freshEnv();
  // No completed-lessons seed: L1 is not completed.

  showLessonPanel({});
  const html = panelMarkup();

  assert.ok(!html.includes('data-testid="lesson-date-L1"'), 'no date span is emitted for an uncompleted lesson');
  assert.ok(!html.includes('Concluída em'), 'the completed-on label is absent');
});

/* ---------------------------------------------------------------------------
 * Lesson detail call site (renderLessonDetail)
 * ------------------------------------------------------------------------- */

test('lesson detail renders the completion date for a completed lesson', () => {
  freshEnv();
  seedCompleted();
  const expected = formatCompletionDate(COMPLETED_ISO);

  openLessonPanelOnLesson('L1', {});
  const html = panelMarkup();

  assert.ok(html.includes('data-testid="lesson-detail-date"'), 'the detail date span is emitted');
  assert.ok(html.includes(expected), 'the formatted completion date text is present in the detail markup');
});

test('lesson detail renders no date for an in-progress lesson', () => {
  freshEnv();
  // No completed-lessons seed: L1 is in progress.

  openLessonPanelOnLesson('L1', {});
  const html = panelMarkup();

  assert.ok(!html.includes('data-testid="lesson-detail-date"'), 'no detail date span for an uncompleted lesson');
  assert.ok(!html.includes('Concluída em'), 'the completed-on label is absent from the detail view');
});
