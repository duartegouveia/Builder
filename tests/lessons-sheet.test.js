import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { JSDOM } from 'jsdom';
register('./helpers/css-stub-loader.mjs', import.meta.url);
const { window } = new JSDOM('<html data-sheet-training><body></body></html>', {
  url: 'https://training.test',
  pretendToBeVisual: true,
});
for (const k of [
  'window',
  'document',
  'localStorage',
  'sessionStorage',
  'MutationObserver',
  'HTMLElement',
  'Element',
  'Node',
  'getComputedStyle',
  'CustomEvent',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'HTMLInputElement',
  'HTMLSelectElement',
  'HTMLTextAreaElement',
  'Event',
])
  globalThis[k] = window[k];
const calls = [];
globalThis.fetch = window.fetch = (...args) => {
  calls.push(args);
  throw Error('Network blocked');
};
window.HTMLElement.prototype.scrollIntoView = () => {};
await import('../client/src/relation-translations.js');
Object.assign(globalThis, { t: window.t, tf: window.tf });
await import('../client/src/relation-builder.js');
window.decimalSeparator = ',';
window.thousandsSeparator = '.';
const { startSheetSession } = await import('../client/src/lessons/sheet-session.js');
const q = (s) => document.querySelector(s);
function start(n) {
  document.body.innerHTML = '<div id="commands"></div><main class="relation-container"></main>';
  const events = [];
  const session = startSheetSession(String(60 + n), (event) => events.push(event));
  assert.equal(events.at(-1).help, '');
  return { ...session, events };
}
for (let n = 1; n <= 9; n++)
  test('direct start ' + n, () => {
    const s = start(n);
    assert.equal(s.st.relation.items.length, n === 6 ? 5 : n === 9 ? 3 : 6);
    assert.equal(calls.length, 0);
    s.dispose();
  });
const wait = () => new Promise((r) => setTimeout(r, 15));
const click = async (sel) => {
  assert.ok(q(sel), sel);
  q(sel).click();
  await wait();
};
const key = (el, key, opts = {}) =>
  el.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...opts }));
const fill = (sel, value, type = 'input') => {
  const el = q(sel);
  assert.ok(el, sel);
  el.value = value;
  el.dispatchEvent(new window.Event(type, { bubbles: true }));
};
const select = (sel, value) => fill(sel, value, 'change');
function focus(id, col) {
  const td = q(`[data-product="${id}"] td[data-col="${col}"]`);
  assert.ok(td, `product ${id} col ${col}`);
  td.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true }));
  td.dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true }));
  return td;
}
const edit = async (col, value) => {
  key(focus(1, col), 'F2');
  const input = q('.ss-inline-editor input') || q('.ss-inline-editor');
  assert.ok(input, 'inline editor');
  input.value = value;
  key(input, 'Enter');
  await wait();
};
function expectStep(s, count, wrong = false) {
  assert.equal(s.events.filter((e) => e.success).length, count, JSON.stringify(s.events));
  if (wrong) assert.ok(s.events.at(-1).help);
  else assert.equal(s.events.at(-1).help, '');
  assert.equal(calls.length, 0);
}
test('keyboard edits retain numeric price and text zeros', async () => {
  const s = start(1);
  await wait();
  assert.equal(q('.ss-letter-row').textContent, 'ABCDEF');
  await edit(2, '13');
  expectStep(s, 0, true);
  await edit(2, '12,50');
  expectStep(s, 1);
  await edit(5, '12');
  expectStep(s, 1, true);
  await edit(5, '0012');
  expectStep(s, 2);
  s.dispose();
});
async function insert(s, name) {
  focus(2, 1);
  await click('[data-testid="button-ss-insert-below"]');
  fill('.nested-relation-dialog input[data-col="1"]', name);
  fill('.nested-relation-dialog input[data-col="2"]', '15');
  await click('.save-record');
}
test('anchored insert, numeric sort, manual order and undo', async () => {
  let s = start(2);
  await insert(s, 'Y');
  expectStep(s, 0, true);
  s.dispose();
  s = start(2);
  await insert(s, 'X');
  expectStep(s, 1);
  const price = '.relation-th-sortable[data-col="2"]';
  await click('.relation-th-sortable[data-col="3"]');
  expectStep(s, 1, true);
  await click(price);
  expectStep(s, 2);
  await click(price);
  expectStep(s, 2);
  await click(price);
  expectStep(s, 3);
  key(focus(2, 1), 'z', { ctrlKey: true });
  await wait();
  expectStep(s, 4);
  s.dispose();
});
async function create(formula) {
  await click('.ss-add-formula-col');
  fill('.ss-calc-name', 'Dobro');
  fill('.ss-calc-title', 'Dobro');
  fill('.ss-calc-formula', formula);
  await click('.ss-calc-confirm');
}
test('calculated values and single B exception', async () => {
  let s = start(3);
  await create('=25');
  expectStep(s, 0, true);
  s.dispose();
  s = start(3);
  await create('=C1*2');
  expectStep(s, 1);
  for (const value of ['=55', '=60']) {
    focus(2, 6);
    select('.ss-formula-scope-select', 'record');
    fill('.ss-formula-input', value);
    key(q('.ss-formula-input'), 'Enter');
    await wait();
    expectStep(s, value === '=55' ? 1 : 2, value === '=55');
  }
  s.dispose();
});
const mark = (id) => click(`[data-product="${id}"] .row-select-checkbox`);
test('two pages, parallel and shared edits', async () => {
  const s = start(4);
  await mark(2);
  expectStep(s, 0, true);
  await mark(2);
  await mark(1);
  expectStep(s, 1);
  await click('.btn-next');
  expectStep(s, 2);
  await mark(6);
  expectStep(s, 3);
  await click('#common');
  await click('.ge-save-all');
  expectStep(s, 3, true);
  await click('#parallel');
  fill('.multi-panel[data-row-idx="0"] input[data-col="2"]', '11');
  fill('.multi-panel[data-row-idx="5"] input[data-col="2"]', '61');
  await click('.mp-save-all');
  expectStep(s, 4);
  await click('#common');
  select('.ge-field-mode[data-col="3"]', 'set');
  fill('.ge-field-edit input[data-col="3"]', '13');
  await click('.ge-save-all');
  expectStep(s, 5);
  s.dispose();
});
test('search, prediction, cancel and confirmed removal', async () => {
  const s = start(5);
  fill('.quick-search-input', 'EUR');
  await wait();
  expectStep(s, 0, true);
  fill('.quick-search-input', 'USD');
  await wait();
  expectStep(s, 1);
  await mark(3);
  expectStep(s, 2);
  select('#predict', 'C');
  await wait();
  expectStep(s, 2, true);
  assert.ok(q('#remove').disabled);
  select('#predict', 'D');
  await wait();
  expectStep(s, 3);
  await click('#remove');
  await click('.confirm-dialog .btn-outline');
  expectStep(s, 3);
  await click('#remove');
  await click('.confirm-dialog .btn-danger');
  expectStep(s, 4);
  s.dispose();
});
test('snapshot restores every original row and value', async () => {
  const s = start(6);
  assert.equal(s.st.relation.items[0][2], 99);
  await click('#format');
  expectStep(s, 0, true);
  await click('#restore');
  expectStep(s, 1);
  s.dispose();
});
window.HTMLCanvasElement.prototype.getContext = () =>
  new Proxy({ measureText: () => ({ width: 10 }) }, { get: (o, k) => o[k] || (() => {}) });
test('Pivot rejects count and renders both currency sums', async () => {
  const s = start(7);
  select('.pivot-rows', '4');
  select('.pivot-value-col', '2');
  await click('.btn-generate-pivot');
  expectStep(s, 0, true);
  select('.pivot-value-agg', 'sum');
  select('.pivot-rows', '3');
  await click('.btn-generate-pivot');
  expectStep(s, 0, true);
  select('.pivot-rows', '4');
  await click('.btn-generate-pivot');
  expectStep(s, 1);
  assert.match(q('.pivot-table-container').textContent, /EUR.*142,50.*USD.*70,00/s);
  s.dispose();
});
test('Pearson requires the correct method and actual pair', async () => {
  const s = start(8);
  select('.corr-col-x', '2');
  select('.corr-col-y', '6');
  select('.corr-method', 'spearman');
  await click('.btn-calculate-corr');
  expectStep(s, 0, true);
  select('.corr-method', 'pearson');
  select('.corr-col-y', '0');
  await click('.btn-calculate-corr');
  expectStep(s, 0, true);
  select('.corr-col-y', '6');
  await click('.btn-calculate-corr');
  expectStep(s, 1);
  assert.match(q('.correlation-result').textContent, /1\.0000/);
  s.dispose();
});

test('no credit for a cancelled edit, a missing demo target or a late event', async () => {
  const s = start(1);
  key(focus(1, 2), 'F2');
  key(q('.ss-inline-editor input'), 'Escape');
  await wait();
  expectStep(s, 0);
  const td = q('td[data-col="2"]');
  td.remove();
  s.showDemo();
  expectStep(s, 0, true);
  s.dispose();
  const another = start(1);
  const pending = edit(2, '12,50');
  another.dispose();
  await pending;
  expectStep(another, 0);
});

test('a demonstration and its return preserve the current step and edited price', async () => {
  const s = start(1);
  await edit(2, '12,50');
  expectStep(s, 1);
  const original = globalThis.setTimeout;
  try {
    globalThis.setTimeout = (fn, ms, ...args) => original(fn, 0, ...args);
    s.showDemo();
    for (let n = 0; n < 50 && !q('.demo-continue-btn'); n++) await wait();
    assert.ok(q('.demo-repeat-btn'));
    await click('.demo-continue-btn');
    expectStep(s, 1);
    assert.equal(s.st.relation.items[0][2], 12.5);
    await edit(5, '0012');
    expectStep(s, 2);
  } finally {
    globalThis.setTimeout = original;
    s.dispose();
  }
});

test('unified credit, restart, exit, old level, stale frames and project isolation', async () => {
  const panel = await import('../client/src/ui/lesson-panel.js');
  const { INTERFACE_CLASS_JSON, INTERFACE_CLASS_ACTION_JSON } = await import('../client/src/entities_as_json.js');
  const { lessonCatalog, progression } = await import('../client/src/core/lesson-progress.js');
  const entities = [INTERFACE_CLASS_JSON, INTERFACE_CLASS_ACTION_JSON];
  panel.setLessonPanelDeps({ all_entities: entities });
  document.body.innerHTML = '';
  localStorage.clear();
  const prevFetch = globalThis.fetch;
  const panelCalls = [];
  globalThis.fetch = window.fetch = async (...args) => {
    panelCalls.push(args);
    return { ok: false };
  };
  try {
    window.currentUser = 'local learner';
    const course = lessonCatalog(...entities);
    const training = lessonCatalog(...entities, 'training');
    assert.equal(course.leaves.length, 48);
    assert.equal(progression({}, course).total, 599);
    assert.equal(training.leaves.length, 9);
    assert.equal(progression({}, training).total, 45);
    const origin = {
      relation: { items: [[1, 'original']], log: [{ op: 'old' }] },
      _ssUndoStack: ['old'],
      selectedRows: new Set([1]),
    };
    const original = structuredClone(origin);
    const event = (frame, id) =>
      frame.dispatchEvent(new CustomEvent('sheet-step', { detail: { id, success: true } }));
    for (const lesson of training.leaves.toReversed()) {
      panel.openLessonPanelOnLesson(lesson.id, origin);
      const old = q('iframe');
      assert.ok(old.src.endsWith('#' + lesson.id));
      q('.lesson-restart-btn').click();
      event(old, lesson.actions[0]);
      assert.equal(q('.lesson-action-item.current').dataset.actionId, lesson.actions[0]);
      for (const action of lesson.actions) event(q('iframe'), action);
      assert.equal(panel.getLessonStatus(lesson.id), 'completed');
      assert.ok(panel.getLessonCompletionDate(lesson.id));
      const stamp = localStorage.getItem('lesson_completed_lessons');
      const scoreBeforeRepeat = localStorage.getItem('interface_score');
      q('.lesson-restart-btn').click();
      for (const action of lesson.actions) event(q('iframe'), action);
      assert.equal(localStorage.getItem('lesson_completed_lessons'), stamp);
      assert.equal(localStorage.getItem('interface_score'), scoreBeforeRepeat);
      panel.closeLessonPanel();
      assert.equal(q('iframe'), null);
    }
    assert.ok(panelCalls.length > 0 && panelCalls.every(([url]) => String(url).startsWith('/api/progress')));
    assert.equal(localStorage.getItem('sheet-training:local learner'), null);
    assert.equal(localStorage.getItem('interface_score'), '45');
    assert.equal(Object.keys(JSON.parse(localStorage.getItem('lesson_completed_lessons'))).length, 9);
    localStorage.lesson_max_level = '10';
    panel.openLessonPanelOnLesson('68', origin);
    assert.match(q('.lesson-panel-points').textContent, /45 \/ 599/);
    q('.lesson-back-btn').click();
    assert.equal(q('iframe'), null);
    assert.equal(localStorage.lesson_max_level, '10');
    assert.deepEqual(origin, original);
    // Resetting clears sheet completions and score, and undo restores them.
    let undo;
    panel.setLessonPanelDeps({ all_entities: entities, showToast: (_m, _t, _d, opts) => { undo = opts?.onAction; } });
    panel.resetMyProgress(null, origin);
    assert.equal(localStorage.getItem('interface_score'), '0');
    assert.equal(panel.getLessonStatus('68'), 'not_started');
    // A stale frame opened under one user cannot credit after switching user.
    panel.openLessonPanelOnLesson('68', origin);
    const frame68 = q('iframe');
    window.currentUser = 'another learner';
    for (const action of training.byId.get('68').actions) event(frame68, action);
    assert.equal(panel.getLessonStatus('68'), 'not_started');
    assert.equal(localStorage.getItem('interface_score'), '0');
    undo();
    assert.equal(localStorage.getItem('interface_score'), '45');
    assert.equal(panel.getLessonStatus('68'), 'completed');
    panel.closeLessonPanel();
  } finally {
    globalThis.fetch = window.fetch = prevFetch;
  }
});

test('step failure feedback reports the observed value and omits already-satisfied instructions', async () => {
  // Lesson 62: price 15 is already right, only name Y is wrong
  const s2 = start(2);
  await insert(s2, 'Y');
  const e2 = s2.events.at(-1);
  assert.equal(e2.success, false);
  assert.match(e2.help, /^Lido: /);
  assert.match(e2.observed, /"Y"/);
  assert.match(e2.observed, /15/);
  assert.match(e2.help, /nome X/i);
  assert.doesNotMatch(e2.help, /falta definir Preço/i);
  s2.dispose();

  // Lesson 67: Moeda in rows and Preço in values are already set; only aggregation is count
  const s7 = start(7);
  select('.pivot-rows', '4');
  select('.pivot-value-col', '2');
  await click('.btn-generate-pivot');
  const e7 = s7.events.at(-1);
  assert.equal(e7.success, false);
  assert.match(e7.help, /^Lido: /);
  assert.match(e7.observed, /Moeda/);
  assert.match(e7.observed, /count/);
  assert.match(e7.help, /soma/i);
  assert.doesNotMatch(e7.help, /selecione Moeda em linhas/i);
  assert.doesNotMatch(e7.help, /escolha Preço nos valores/i);
  s7.dispose();
});

function findStructureMaxInput() {
  const fields = [...document.querySelectorAll('.structure-att-editor .structure-field')];
  const maxField = fields.find((f) => f.querySelector('label')?.textContent.trim() === 'Max');
  return maxField?.querySelector('input[type="number"]') || null;
}

test('lesson 69: safe attribute change enforces real model/validation checks and rejects invalid attempts', async () => {
  const s = start(9);
  await wait();
  const initialMax = s.getState().relation.columns.qtd.number.max;
  assert.notEqual(initialMax, 10);
  assert.equal(initialMax, 100);

  // Step 1 invalid: opening only Structure tab or opening another attribute (artigo) must not advance
  await click('.view-tab[data-view="structure"]');
  expectStep(s, 0, true);
  assert.match(s.events.at(-1).observed, /nenhum/);
  await click('[data-att-name="artigo"] .structure-row-detail');
  expectStep(s, 0, true);
  assert.match(s.events.at(-1).observed, /artigo/);

  // Step 1 valid: open qtd detail editor
  await click('[data-att-name="qtd"] .structure-row-detail');
  expectStep(s, 1);
  assert.ok(q('.structure-att-editor'));

  // Step 2 invalid: wrong kind (int)
  select('#att-kind', 'int');
  await wait();
  expectStep(s, 1, true);
  assert.match(s.events.at(-1).observed, /"int"/);

  // Step 2 valid: real kind (number)
  select('#att-kind', 'number');
  await wait();
  expectStep(s, 2);

  // Step 3 invalid: clicking Apply with no actual change must not advance
  await click('.structure-att-panel-actions .structure-btn-apply');
  expectStep(s, 2, true);
  assert.match(s.events.at(-1).observed, /100/);
  assert.equal(s.getState().relation.columns.qtd.number.max, 100);

  // Clicking only Structure tab without changing model must not advance
  await click('.view-tab[data-view="structure"]');
  expectStep(s, 2, true);
  assert.match(s.events.at(-1).observed, /100/);

  // Reopen qtd, set Max to 20 (wrong value) and apply -> rejected
  await click('[data-att-name="qtd"] .structure-row-detail');
  const maxInputWrong = findStructureMaxInput();
  assert.ok(maxInputWrong, 'Max input in qtd editor');
  maxInputWrong.value = '20';
  maxInputWrong.dispatchEvent(new window.Event('input', { bubbles: true }));
  await click('.structure-att-panel-actions .structure-btn-apply');
  expectStep(s, 2, true);
  assert.match(s.events.at(-1).observed, /20/);
  assert.equal(s.getState().relation.columns.qtd.number.max, 20);

  // Step 3 valid: reopen qtd, set Max to 10 and apply
  await click('[data-att-name="qtd"] .structure-row-detail');
  const maxInput = findStructureMaxInput();
  assert.ok(maxInput, 'Max input in qtd editor');
  maxInput.value = '10';
  maxInput.dispatchEvent(new window.Event('input', { bubbles: true }));
  await click('.structure-att-panel-actions .structure-btn-apply');
  expectStep(s, 3);
  assert.equal(s.getState().relation.columns.qtd.number.max, 10);

  // Step 4 invalid: if 11 were accepted (e.g. max tampered to 20), step must fail
  s.getState().relation.columns.qtd.number.max = 20;
  await click('#test-data');
  fill('.nested-relation-dialog input[data-col="2"]', '11');
  await click('.save-record');
  expectStep(s, 3, true);
  assert.match(s.events.at(-1).observed, /11 aceite/i);

  // Restore max = 10 and row 0 back to 4 before testing real rejection of 11
  s.getState().relation.columns.qtd.number.max = 10;
  s.getState().relation.items[0][2] = { input: '4', value: 4, error: null };

  // Step 4 invalid: testing 9 instead of 11
  await click('#test-data');
  fill('.nested-relation-dialog input[data-col="2"]', '9');
  await click('.save-record');
  expectStep(s, 3, true);
  assert.match(s.events.at(-1).observed, /9/);

  // Step 4 valid: 11 is refused by real validation and row is unchanged
  await click('#test-data');
  const beforeRow0 = structuredClone(s.getState().relation.items[0]);
  fill('.nested-relation-dialog input[data-col="2"]', '11');
  await click('.save-record');
  expectStep(s, 4);
  assert.deepEqual(s.getState().relation.items[0], beforeRow0);
  assert.ok(q('.nested-relation-dialog'), 'dialog stays open after validation error');

  // Step 5 valid: 10 is accepted and saved to the model
  fill('.nested-relation-dialog input[data-col="2"]', '10');
  await click('.save-record');
  expectStep(s, 5);
  assert.equal(Number(s.getState().relation.items[0][2]?.value ?? s.getState().relation.items[0][2]), 10);

  // Step 6 invalid: incomplete restore (only records restored, structure still max = 10)
  const realOnClick = q('#restore-copy').onclick;
  q('#restore-copy').onclick = () => {
    s.getState().relation.items = [
      [1, 'Caderno', { input: '4', value: 4, error: null }],
      [2, 'Caneta', { input: '8', value: 8, error: null }],
      [3, 'Lápis', { input: '6', value: 6, error: null }],
    ];
  };
  await click('#restore-copy');
  expectStep(s, 5, true);
  assert.match(s.events.at(-1).help, /incompleta/i);

  // Step 6 invalid: incomplete restore (only structure restored, records still modified)
  s.getState().relation.items[0][2] = '10';
  q('#restore-copy').onclick = () => {
    s.getState().relation.columns.qtd.number.max = 100;
  };
  await click('#restore-copy');
  expectStep(s, 5, true);
  assert.match(s.events.at(-1).help, /incompleta/i);

  // Step 6 valid: full restore restores both structure (max = 100) and original items
  s.getState().relation.columns.qtd.number.max = 10;
  q('#restore-copy').onclick = realOnClick;
  await click('#restore-copy');
  expectStep(s, 6);
  assert.equal(s.getState().relation.columns.qtd.number.max, 100);
  assert.deepEqual(
    s.getState().relation.items.map((r) => [r[0], r[1], r[2].value]),
    [
      [1, 'Caderno', 4],
      [2, 'Caneta', 8],
      [3, 'Lápis', 6],
    ],
  );
  assert.equal(calls.length, 0);
  s.dispose();
});

test('lesson 69: Escape exits cleanly without interfering with open dialogs/editors, and supports hints, abandon & repeat', async () => {
  // 1. Training context Escape: ignored when structure editor or dialog is open; fires onExit when clean
  document.body.innerHTML = '<div id="commands"></div><main class="relation-container"></main>';
  let exits = 0;
  const s = startSheetSession('69', () => {}, { onExit: () => exits++ });
  await wait();
  // Open structure attribute editor -> Escape must NOT exit
  await click('[data-att-name="qtd"] .structure-row-detail');
  assert.ok(q('.structure-att-editor'));
  key(document.body, 'Escape');
  assert.equal(exits, 0);
  // Close structure editor via its cancel button
  await click('.structure-att-panel-actions .structure-btn-cancel');
  assert.equal(q('.structure-att-editor'), null);
  // Open record edit dialog -> Escape must NOT exit
  await click('#test-data');
  assert.ok(q('.nested-relation-dialog'));
  key(document.body, 'Escape');
  assert.equal(exits, 0);
  const closeDlg = q('.nested-relation-dialog .btn-close-dialog, .nested-relation-dialog .filter-dialog-close');
  if (closeDlg) closeDlg.click();
  else q('.nested-relation-dialog').closest('.detail-panel-overlay, .nested-relation-overlay')?.remove() || q('.nested-relation-dialog').remove();
  await wait();
  // No overlay open -> Escape fires onExit cleanly
  key(document.body, 'Escape');
  assert.equal(exits, 1);
  s.dispose();

  // 2. Panel integration: hints & explanations, abandon mid-way, repeat before & after completion, panel Escape & isolation
  const panel = await import('../client/src/ui/lesson-panel.js');
  const { INTERFACE_CLASS_JSON, INTERFACE_CLASS_ACTION_JSON } = await import('../client/src/entities_as_json.js');
  const { lessonCatalog } = await import('../client/src/core/lesson-progress.js');
  const entities = [INTERFACE_CLASS_JSON, INTERFACE_CLASS_ACTION_JSON];
  panel.setLessonPanelDeps({ all_entities: entities });
  document.body.innerHTML = '';
  localStorage.clear();
  const prevFetch = globalThis.fetch;
  globalThis.fetch = window.fetch = async () => ({ ok: false });
  try {
    window.currentUser = 'attr learner';
    const workRelation = {
      relation: {
        name: 'work_orders',
        columns: { id: 'id', qtd: { attribute_kind: ['number'], number: { max: 50 } } },
        items: [[1, { input: '25', value: 25, error: null }]],
        log: [],
      },
    };
    const workSnapshot = structuredClone(workRelation);
    const actions69 = lessonCatalog(...entities).byId.get('69').actions;
    const stepEvent = (frame, id) =>
      frame.dispatchEvent(new CustomEvent('sheet-step', { detail: { id, success: true } }));

    // Open lesson 69 -> hints & pedagogical explanation rendered
    panel.openLessonPanelOnLesson('69', workRelation);
    assert.ok(q('[data-testid="lesson-step-hint"]'));
    assert.ok(q('[data-testid="lesson-step-explanation"]'));

    // Abandon mid-way via Escape on panel (after 2 steps) -> no completion, 0 points
    stepEvent(q('iframe'), actions69[0]);
    stepEvent(q('iframe'), actions69[1]);
    key(q('.lesson-panel'), 'Escape');
    assert.equal(q('iframe'), null);
    assert.equal(panel.getLessonStatus('69'), 'not_started');
    assert.equal(localStorage.getItem('interface_score'), '0');

    // Reopen, repeat BEFORE completion (restart after 3 steps), then finish -> +5 points once
    panel.openLessonPanelOnLesson('69', workRelation);
    stepEvent(q('iframe'), actions69[0]);
    stepEvent(q('iframe'), actions69[1]);
    stepEvent(q('iframe'), actions69[2]);
    q('.lesson-restart-btn').click();
    assert.equal(q('.lesson-action-item.current').dataset.actionId, actions69[0]);
    for (const act of actions69) stepEvent(q('iframe'), act);
    assert.equal(panel.getLessonStatus('69'), 'completed');
    assert.equal(localStorage.getItem('interface_score'), '5');
    const savedLessons = localStorage.getItem('lesson_completed_lessons');

    // Repeat AFTER completion -> no duplicate credit
    q('.lesson-restart-btn').click();
    for (const act of actions69) stepEvent(q('iframe'), act);
    assert.equal(localStorage.getItem('interface_score'), '5');
    assert.equal(localStorage.getItem('lesson_completed_lessons'), savedLessons);

    // Exiting via sheet-exit event from iframe returns to list cleanly
    q('iframe').dispatchEvent(new CustomEvent('sheet-exit', { bubbles: true }));
    assert.equal(q('iframe'), null);
    assert.deepEqual(workRelation, workSnapshot);
    panel.closeLessonPanel();
  } finally {
    globalThis.fetch = window.fetch = prevFetch;
  }
});
