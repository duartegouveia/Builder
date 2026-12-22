import test, { beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { setTimeout as wait } from 'node:timers/promises';
import {
  INTERFACE_CLASS_JSON as lessons,
  INTERFACE_CLASS_ACTION_JSON as actions,
} from '../client/src/entities_as_json.js';
const dom = new JSDOM('<body></body>', { url: 'https://example.org/' });
const { window } = dom;
Object.assign(globalThis, { window, document: window.document, localStorage: window.localStorage });
await import('../client/src/relation-translations.js');
const {
  openLessonPanelOnLesson: open,
  showLessonPanel,
  closeLessonPanel: close,
  setLessonPanelDeps,
} = await import('../client/src/ui/lesson-panel.js');
const { enterDemoMode, isDemoActive } = await import('../client/src/ui/demo-mode.js');
const q = (s) => document.querySelector(s);
const click = (s) => {
  assert.ok(q(s), s);
  q(s).click();
};
const attempt = () => click('.lesson-try');
const done = () => JSON.parse(localStorage.lesson_completed_actions || '{}');
let currentLesson;
const completed = (id) => !!done()[`${currentLesson}:${id}`];
const input = (s, value, type = 'input') => {
  q(s).value = value;
  q(s).dispatchEvent(new window.Event(type, { bubbles: true }));
};
const key = (s, key) =>
  q(s).dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
const next = () => wait(20);
const source = { relation: { items: [[42, 'Original']] } };
let requests;
beforeEach(async () => {
  close();
  await next();
  document.body.innerHTML = '<button id="origin">Aulas</button><input class="foreign">';
  localStorage.clear();
  localStorage.interface_score = '1000';
  requests = [];
  global.fetch = async (url, opts) => {
    requests.push([url, opts?.body]);
    return { ok: false };
  };
  setLessonPanelDeps({
    all_entities: { interface_class: lessons, interface_class_action: actions },
    enterDemoMode,
    isDemoActive,
  });
  q('#origin').focus();
});
after(() => {
  close();
  dom.window.close();
});
function start(lesson, id) {
  currentLesson = lesson;
  const rows = actions.items.filter((a) => a[1].items[0][2] === String(lesson));
  const row = rows.find((a) => a[0] == id);
  localStorage.lesson_completed_actions = JSON.stringify(
    Object.fromEntries(rows.filter((a) => a[4] < row[4]).map((a) => [`${lesson}:${a[0]}`, '2026-10-10T12:00:00Z'])),
  );
  open(String(lesson), source);
  assert.equal(q('.current').dataset.actionId, String(id));
}
function isolated() {
  assert.deepEqual(source, { relation: { items: [[42, 'Original']] } });
  assert.ok(requests.every(([u]) => u.startsWith('/api/progress')));
  assert.doesNotMatch(
    JSON.stringify([requests, { ...localStorage }]),
    /Sol Azul|Luna|Nova|treino.csv|My draft/,
  );
}

test('list survives progress sync, back, exit and reopen with focus and expansion', async () => {
  let resolve;
  global.fetch = () => new Promise((r) => (resolve = r));
  showLessonPanel(source);
  const group = '.lesson-item[data-lesson-id="11"]',
    leaf = '.lesson-item[data-lesson-id="13"]';
  click(group);
  q(leaf).focus();
  q('.lesson-panel').scrollTop = 120;
  resolve({ ok: true, json: async () => ({ completedActions: { foo: 'iso' } }) });
  await next();
  assert.equal(document.activeElement, q(leaf));
  key(leaf, 'Enter');
  assert.equal(document.activeElement, q('.lesson-try'));
  click('.lesson-back-btn');
  assert.equal(q(group).getAttribute('aria-expanded'), 'true');
  assert.equal(q('.lesson-panel').scrollTop, 120);
  assert.equal(document.activeElement, q(leaf));
  click('.lesson-panel-close');
  assert.equal(document.activeElement, q('#origin'));
  showLessonPanel(source);
  assert.equal(q('.lesson-panel').scrollTop, 120);
  assert.equal(document.activeElement, q(leaf));
});
test('first lesson: demo, repeat and cancel never complete; child click needs a result', async () => {
  start(2, -100);
  click('.lesson-show-me-btn');
  assert.ok(isDemoActive());
  click('.practice-goal span');
  await wait(1850);
  assert.deepEqual(done(), {});
  assert.equal(q('.lesson-show-me-btn').textContent, 'Repetir');
  click('.lesson-show-me-btn');
  click('.lesson-cancel');
  assert.equal(isDemoActive(), false);
  assert.deepEqual(done(), {});
  attempt();
  q('.practice-goal').addEventListener('click', (e) => e.stopImmediatePropagation(), {
    capture: true,
    once: true,
  });
  click('.practice-goal span');
  await next();
  assert.deepEqual(done(), {});
  click('.practice-goal span');
  click('.practice-goal span');
  await next();
  assert.ok(completed(-100));
  assert.equal(q('.current').dataset.actionId, '-1');
  attempt();
  click('.row-select-checkbox');
  await next();
  attempt();
  click('[data-view=cards] span');
  await next();
  assert.equal(localStorage.interface_score, '1001');
  click('.lesson-restart-btn');
  assert.ok(completed(-100));
  assert.equal(localStorage.interface_score, '1001');
  isolated();
});
test('search requires three matches, not a nonempty input or three rendered rows; reset ignores pending success', async () => {
  start(13, -25);
  attempt();
  const field = '.lesson-practice input';
  input('.foreign', 'Sol');
  for (const [term, count] of [
    ['x', 0],
    ['Lua', 1],
    ['a', 4],
    ['', 6],
  ]) {
    input(field, term);
    assert.equal(q('output').textContent, `${count} / 6`);
    await wait(430);
    assert.ok(!completed(-25));
  }
  input(field, 'Sol');
  click('.lesson-repose');
  await wait(430);
  assert.ok(!completed(-25));
  assert.ok(completed(-24));
  attempt();
  input(field, 'Sol');
  q('tbody').lastChild.remove();
  await wait(430);
  assert.ok(completed(-25));
  attempt();
  click('.quick-search-clear');
  await next();
  assert.ok(completed(-26));
  isolated();
});
test('new record requires a new id; empty, cancelled and stale saves never award credit', async () => {
  start(16, -34);
  attempt();
  input('.practice-field', '  ');
  click('.save-record');
  await next();
  assert.ok(!completed(-34));
  input('.practice-field', 'My draft');
  click('.practice-cancel');
  assert.ok(!completed(-34));
  attempt();
  click('.save-record span');
  assert.equal(q('tbody').lastChild.cells[0].textContent, '7');
  click('.lesson-cancel');
  await next();
  assert.ok(!completed(-34));
  attempt();
  click('.save-record');
  await next();
  assert.ok(completed(-34));
  isolated();
});
test('edit requires changed saved value and Enter; unrelated keys and cancel do not count', async () => {
  start(17, -37);
  attempt();
  key('.practice-field', 'Tab');
  click('.practice-cancel');
  await next();
  assert.ok(!completed(-37));
  attempt();
  input('.practice-field', 'My draft');
  key('.practice-field', 'Enter');
  await next();
  assert.ok(completed(-37));
  isolated();
});
test('single and bulk deletion need confirmation; resetting restores only sample records', async () => {
  for (const [l, id] of [
    [18, -129],
    [51, -91],
  ]) {
    start(l, id);
    attempt();
    if (l === 51) click('[data-action=delete-selected]');
    click('.practice-cancel');
    await next();
    assert.ok(!completed(id));
    attempt();
    if (l === 51) click('[data-action=delete-selected]');
    click('.practice-confirm');
    assert.equal(q('tbody').rows.length, 5);
    click('.lesson-repose');
    attempt();
    assert.equal(q('tbody').rows.length, 6);
    if (l === 51) click('[data-action=delete-selected]');
    click('.practice-confirm');
    await next();
    assert.ok(completed(id));
    isolated();
  }
});
test('sample file selection, mapping and import are local', async () => {
  start(55, -105);
  attempt();
  click('[data-action=import]');
  await next();
  attempt();
  input('.import-file-input', 'treino.csv', 'change');
  await next();
  attempt();
  input('.import-mapping-dest', 'Nome', 'change');
  await next();
  attempt();
  click('.btn-import-execute');
  assert.equal(q('tbody').rows.length, 8);
  await next();
  assert.ok(completed(-108));
  isolated();
});
test('Escape and Tab only count inside the active exercise; sort completion is deferred', async () => {
  start(22, -55);
  attempt();
  key('.lesson-try', 'Escape');
  assert.ok(!completed(-55));
  attempt();
  key('.practice-help', 'Escape');
  await next();
  assert.ok(completed(-55));
  attempt();
  key('.lesson-try', 'Tab');
  await next();
  assert.ok(!completed(-56));
  key('.practice-nav input', 'Tab');
  await next();
  assert.ok(completed(-56));
  start(31, -59);
  attempt();
  click('.practice-clear');
  assert.ok(!completed(-59));
  await wait(65);
  assert.ok(completed(-59));
});
test('a missing target reports the prerequisite and supports retry without progress', async () => {
  start(35, -73);
  attempt();
  assert.match(q('.lesson-status').textContent, /Primeiro/);
  click('.lesson-repose');
  click('.lesson-show-me-btn');
  assert.ok(!isDemoActive());
  assert.ok(!completed(-73));
});

test('each training step has a reachable demonstration and an explicit attempt after resume', () => {
  for (const [id, ref, , guide] of actions.items) {
    if (!guide.practice) continue;
    const lesson = ref.items[0][2];
    start(lesson, id);
    click('.lesson-show-me-btn');
    assert.ok(isDemoActive(), id);
    assert.ok(q('.lesson-cue'), id);
    attempt();
    assert.equal(isDemoActive(), false);
    assert.equal(q('.lesson-status').textContent, 'Treino · Dados fictícios', id);
    assert.ok(!completed(id));
    close();
  }
  isolated();
});
test('sort follows the chosen column through all three steps and rejects cancelled checks', async () => {
  start(14, -27);
  const header = '.relation-th-sortable[data-col="1"] span';
  attempt();
  click(header);
  click('.lesson-repose');
  await wait(65);
  assert.ok(!completed(-27));
  for (const id of [-27, -28, -29]) {
    attempt();
    click(header);
    await wait(65);
    assert.ok(completed(id), String(id));
  }
});
test('inactive relation clicks and child clicks without a view change cannot credit Pivot', async () => {
  const container = document.createElement('div');
  container.className = 'relation-container';
  container.innerHTML = '<button class="view-tab" data-view="pivot"><span>Pivot</span></button>';
  document.body.append(container, container.cloneNode(true));
  start(35, -70);
  attempt();
  const tabs = document.querySelectorAll('.view-tab');
  tabs[1].classList.add('active');
  tabs[1].click();
  tabs[0].firstChild.click();
  await next();
  assert.ok(!completed(-70));
  tabs[0].onclick = () => tabs[0].classList.add('active');
  tabs[0].firstChild.click();
  await next();
  assert.ok(completed(-70));
});

test('body-mounted row menu and print dialog are observable without crediting another relation', async () => {
  const active = document.createElement('div');
  active.className = 'relation-container relation-instance';
  active.innerHTML = '<button class="btn-row-ops">Menu</button>';
  const other = active.cloneNode(true);
  other.innerHTML = '<button data-action="print-row">Other</button>';
  document.body.append(active, other);
  start(24, -46);
  attempt();
  const menu = document.createElement('section');
  menu.className = 'row-ops-menu';
  menu.innerHTML = '<button data-action="print-row"><span>Print</span></button>';
  q('.btn-row-ops').onclick = () => document.body.append(menu);
  click('.btn-row-ops');
  await next();
  assert.ok(completed(-46));
  click('.lesson-show-me-btn');
  assert.ok(menu.querySelector('.lesson-focus-target'));
  attempt();
  other.firstChild.onclick = () => other.firstChild.setAttribute('disabled', '');
  other.firstChild.click();
  await next();
  assert.ok(!completed(-47));
  menu.firstChild.onclick = () => {
    menu.remove();
    document.body.insertAdjacentHTML('beforeend','<section class="nested-relation-overlay"><button class="print-record">Print</button></section>');
  };
  click('.row-ops-menu span');
  await next();
  assert.ok(completed(-47));
  attempt();
  q('.print-record').onclick = () => q('.nested-relation-overlay').remove();
  click('.print-record');
  await next();
  assert.ok(completed(-128));
});

test('restarting a partial lesson credits new steps but does not rewrite prior steps', async () => {
  start(2, -1);
  const stamp = done()['2:-100'];
  click('.lesson-restart-btn');
  for (const selector of ['.practice-goal', '.row-select-checkbox', '[data-view=cards]']) {
    attempt();
    click(selector);
    await next();
  }
  assert.equal(done()['2:-100'], stamp);
  assert.ok(completed(-1) && completed(-2));
  assert.equal(localStorage.interface_score,'1001');
  close();
  open('2',source);
  assert.equal(q('.current'), null);
  assert.equal(localStorage.interface_score,'1001');
});

test('document focus is ignored during search practice', async () => {
  start(13, -24);
  attempt();
  const errors=[];
  const listener=e=>errors.push(e.error);
  window.addEventListener('error',listener);
  document.dispatchEvent(new window.FocusEvent('focus'));
  window.removeEventListener('error',listener);
  await next();
  assert.deepEqual(errors,[]);
  assert.ok(!completed(-24));
  q('.quick-search-input').focus();
  await next();
  assert.ok(completed(-24));
});
