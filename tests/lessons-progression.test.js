import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { lessonCatalog, progression, migrateProgress, mergeProgress } from '../client/src/core/lesson-progress.js';
import { INTERFACE_CLASS_JSON, INTERFACE_CLASS_ACTION_JSON } from '../client/src/entities_as_json.js';

const catalog = lessonCatalog();
const date = '2026-06-01T09:30:00Z';
const completedLessons = Object.fromEntries(catalog.leaves.map(l => [l.id, { date, points: l.points }]));

test('limits use published leaves only and opening advanced is not finishing', () => {
  assert.deepEqual(progression().totals, { 0:99, 1:125, 10:330 });
  assert.deepEqual([0,1,10].map(n => catalog.leaves.filter(l => l.level === n).length), [21,9,9]);
  for (const [score, level, target] of [[98,0,99],[99,1,224],[223,1,224],[224,10,554]]) {
    const p = progression({score});
    assert.equal(p.level, level);
    assert.equal(p.target, target);
    assert.equal(p.remaining, target-score);
    assert.ok(p.percent < 100 && !p.complete);
  }
  const partial = { ...completedLessons, 1:{date}, 2:null };
  assert.equal(progression({score:1000,completedLessons:partial}).complete, false);
  assert.equal(progression({completedLessons}).score, 554);
  assert.equal(progression({completedLessons}).complete, true);
  assert.equal(progression({completedLessons}).percent, 100);
});

test('catalogue growth raises thresholds but preserves previous unlocks on either device', () => {
  const classes = structuredClone(INTERFACE_CLASS_JSON);
  classes.items[0][6] = 500; // a group
  classes.items.push(['new', {}, 0, '1', null, 8, 10]);
  const expanded = lessonCatalog(classes);
  assert.equal(progression({}, expanded).total, 564);
  for (const score of [99,224]) {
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
  for (const [score, id, locked, percent] of [[98,31,true,98],[99,31,false,44],[223,51,true,99],[224,51,false,40]]) {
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
  fresh(554);
  assert.doesNotMatch(query('.lesson-panel-score').textContent,/Curso concluído/);
  panel.mergeServerProgressIntoCache({completedLessons});
  panel.openLessonPanelOnLesson(9,{});
  assert.match(query('.lesson-panel-score').textContent,/Curso concluído/);
  assert.equal(query('.lesson-panel-progress-fill').style.width,'100%');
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
