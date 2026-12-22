import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { lessonCatalog, progression, migrateProgress, mergeProgress } from '../client/src/core/lesson-progress.js';
import { INTERFACE_CLASS_JSON, INTERFACE_CLASS_ACTION_JSON } from '../client/src/entities_as_json.js';

const catalog = lessonCatalog();
const date = '2026-06-01T09:30:00Z';
const completedLessons = Object.fromEntries(catalog.leaves.map(l => [l.id, { date, points: l.points }]));

test('limits use published leaves only and opening advanced is not finishing', () => {
  assert.deepEqual(progression().totals, { 0:144, 1:125, 10:330 });
  assert.deepEqual(progression().thresholds, { 0:0, 1:90, 10:170 });
  assert.equal(progression().total, 599);
  assert.deepEqual([0,1,10].map(n => catalog.leaves.filter(l => l.level === n).length), [30,9,9]);
  for (const [score, level, target] of [[89,0,90],[90,1,170],[169,1,170],[170,10,599]]) {
    const p = progression({score});
    assert.equal(p.level, level);
    assert.equal(p.target, target);
    assert.equal(p.remaining, target-score);
    assert.ok(p.percent < 100 && !p.complete);
  }
  const partial = { ...completedLessons, 1:{date}, 2:null };
  assert.equal(progression({score:1000,completedLessons:partial}).complete, false);
  assert.equal(progression({completedLessons}).score, 599);
  assert.equal(progression({completedLessons}).complete, true);
  assert.equal(progression({completedLessons}).percent, 100);
});

test('catalogue growth raises thresholds but preserves previous unlocks on either device', () => {
  const classes = structuredClone(INTERFACE_CLASS_JSON);
  classes.items[0][6] = 500; // a group
  classes.items.push(['new', {}, 0, '1', null, 9, 20]);
  const expanded = lessonCatalog(classes);
  assert.equal(progression({}, expanded).total, 619);
  assert.deepEqual(progression({}, expanded).thresholds, { 0:0, 1:100, 10:180 });
  for (const score of [90,170]) {
    const old = migrateProgress({version:2,score});
    assert.ok(progression({score}, expanded).level < old.maxLevel);
    assert.equal(mergeProgress({}, old, expanded).maxLevel, old.maxLevel);
    assert.equal(mergeProgress(old, {}, expanded).maxLevel, old.maxLevel);
  }
  assert.equal(progression({completedLessons}, expanded).complete, false);
});

test('v2 migration resolves only same-source proof, never revisits quarantined stamps', () => {
  const legacy = { version:2,completedActions:{'-16':date,'-126':date,'-200':date} };
  const a = migrateProgress(legacy);
  assert.deepEqual(a.completedActions, {'9:-16':date});
  assert.deepEqual(a.ambiguousActions, {'-126':date,'-200':date});
  assert.deepEqual(migrateProgress(a), a);
  const later = mergeProgress(legacy, {completedLessons:{9:{date},15:{date}}});
  assert.deepEqual(later.completedActions, a.completedActions);
  assert.deepEqual(mergeProgress(later,legacy), later);
  for (const [id,key] of [[9,'9:-126'],[18,'18:-129'],[10,'10:-200'],[15,'15:-130']]) {
    const b = migrateProgress({...legacy,completedLessons:{[id]:{date}}});
    assert.deepEqual(b.completedActions, {'9:-16':date,[key]:date});
    assert.equal(b.completedLessons[id].date,date);
    assert.deepEqual(migrateProgress(b),b);
  }
});

test('separate devices can finish complementary lessons and steps exactly once', () => {
  const a = {completedLessons:{2:{date}},completedActions:{'-16':date,'-17':date}};
  const b = {version:3,completedLessons:{3:{date}},completedActions:{'9:-18':date,'9:-126':date}};
  const result = mergeProgress(a,b);
  assert.equal(result.score,9);
  assert.deepEqual(result.completedLessons['9'],{date,points:5});
  assert.deepEqual(mergeProgress(result,b),result);
  assert.deepEqual(mergeProgress(result,a),result);
});

const {window} = new JSDOM('<body></body>', {url:'https://lessons.test/'});
Object.assign(globalThis, {window,document:window.document, localStorage:window.localStorage,fetch:async()=>({ok:false})});
await import('../client/src/relation-translations.js');
const panel = await import('../client/src/ui/lesson-panel.js');
const entities = [INTERFACE_CLASS_JSON,INTERFACE_CLASS_ACTION_JSON];
panel.setLessonPanelDeps({all_entities:entities});
const query = selector => document.querySelector(selector);
function fresh(score) {
  panel.closeLessonPanel();
  localStorage.clear();
  localStorage.setItem('interface_score',score);
  panel.showLessonPanel({});
}

test('locks, direct access, action detection, header and bar agree', () => {
  for (const [score, id, locked, percent] of [[89,31,true,98],[90,31,false,52],[169,51,true,99],[170,51,false,28]]) {
    fresh(score);
    const item = query(`[data-lesson-id="${id}"]`);
    assert.equal(item.classList.contains('locked'),locked);
    assert.equal(query('.lesson-panel-progress-fill').style.width,percent+'%');
    assert.match(query('.lesson-panel-remaining').textContent, new RegExp(`: ${progression({score}).remaining}$`));
    item.click();
    assert.equal(!!query('.lesson-detail'),!locked);
    panel.openLessonPanelOnLesson(id,{});
    assert.equal(!!query('.lesson-action-item.current'), !locked);
    if (locked) {
      panel.completeActionFlow(catalog.byId.get(String(id)).actions[0], id, {});
      assert.deepEqual(JSON.parse(localStorage.lesson_completed_actions),{});
    }
  }
  fresh(0);
  const initGroup = query('[data-lesson-id="1"]');
  assert.match(initGroup.querySelector('.lesson-item-meta').textContent, /#30 · 144/);
  const initChildren = [...initGroup.nextElementSibling.children]
    .filter(el => el.matches('.lesson-item'))
    .map(el => el.dataset.lessonId);
  assert.deepEqual(initChildren, ['2', '3', '4', '11', '60', '20', '21', '22']);
  assert.match(query('[data-lesson-id="60"] .lesson-item-meta').textContent, /#9 · 45/);

  fresh(599);
  assert.doesNotMatch(query('.lesson-panel-score').textContent,/Curso concluído/);
  panel.mergeServerProgressIntoCache({completedLessons});
  panel.openLessonPanelOnLesson(9,{});
  assert.match(query('.lesson-panel-score').textContent,/Curso concluído/);
  assert.equal(query('.lesson-panel-progress-fill').style.width,'100%');
});

test('legacy sheet-training local history migrates once into unified cache without losing dates', () => {
  panel.closeLessonPanel();
  localStorage.clear();
  window.currentUser = '';
  localStorage.setItem('lesson_schema_version', '3');
  localStorage.setItem('interface_score', '85');
  localStorage.setItem('lesson_completed_lessons', JSON.stringify({ '61': { date: '2026-04-01T08:00:00Z', points: 5 } }));
  localStorage.setItem(
    'sheet-training:local',
    JSON.stringify({
      '61': { date: '2026-05-01T08:00:00Z', points: 5 },
      '62': { date: '2026-05-02T09:00:00Z', points: 5 },
    }),
  );
  panel.showLessonPanel({});
  assert.equal(localStorage.getItem('sheet-training:local'), null);
  const stored = JSON.parse(localStorage.getItem('lesson_completed_lessons'));
  assert.equal(stored['61'].date, '2026-04-01T08:00:00Z');
  assert.equal(stored['62'].date, '2026-05-02T09:00:00Z');
  assert.equal(stored['62'].points, 5);
  assert.equal(Number(localStorage.getItem('interface_score')), 90);
  assert.equal(query('[data-lesson-id="31"]').classList.contains('locked'), false);
  assert.equal(panel.getLessonStatus('62'), 'completed');
  assert.ok(panel.getLessonCompletionDate('62'));
});

test('both collision pairs stay independent across rehearsal, reopening and reset/undo', () => {
  for (const [lesson,other] of [['9','18'],['10','15']]) {
    fresh(0);
    const {actions, points} = catalog.byId.get(lesson);
    for (const action of actions) panel.completeActionFlow(action,lesson,{});
    const original = localStorage.lesson_completed_lessons;
    query('.lesson-restart-btn').click();
    assert.equal(query('.lesson-action-item.current').dataset.actionId,actions[0]);
    for (const action of actions) panel.completeActionFlow(action,lesson,{});
    panel.closeLessonPanel();
    panel.openLessonPanelOnLesson(other,{});
    assert.equal(query('.lesson-action-item.completed'),null);
    assert.equal(panel.getLessonStatus(other),'not_started');
    assert.equal(localStorage.lesson_completed_lessons,original);
    assert.equal(+localStorage.interface_score,points);
  }
  let undo;
  panel.setLessonPanelDeps({all_entities:entities,showToast:(_m,_t,_d,opts)=>{undo=opts?.onAction;}});
  panel.mergeServerProgressIntoCache({maxLevel:10,completedActions:{'-126':date}});
  panel.resetMyProgress(null,{});
  assert.equal(localStorage.getItem('lesson_max_level'),null);
  assert.equal(localStorage.getItem('lesson_ambiguous_actions'),null);
  undo();
  assert.equal(localStorage.lesson_max_level,'10');
  assert.deepEqual(JSON.parse(localStorage.lesson_ambiguous_actions),{'-126':date});
});
