import { buildRelOptionsPanel } from '../client/src/views/structure.js';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { DEFAULT_REL_OPTIONS, DEFAULT_ATT } from '../client/src/core/constants.js';
import { buildSuperadminOptionsHtml, handleAlwaysVisibleAction, setAdvancedSearchDeps } from '../client/src/ui/advanced-search.js';
import { initBarControls } from '../client/src/ui/superadmin.js';
import { initJsonPanel, resetJsonPanel, presentRelationJson } from '../client/src/ui/json-panel.js';
import { setSchemaDeps, outputRelationState, outputRelationStateFull } from '../client/src/data/schema.js';

const dom = new JSDOM(readFileSync('client/relation.html', 'utf8'), {url:'https://test.invalid'});
globalThis.window = dom.window;
globalThis.document = window.document;
globalThis.MutationObserver = window.MutationObserver;
after(() => {
  dom.window.close();
  delete globalThis.window;
  delete globalThis.document;
  delete globalThis.MutationObserver;
});
await import('../client/src/relation-translations.js');
window.currentLang = 'pt';
const q = s => document.querySelector(s);
const main = q('.relation-main-instance');
const options = DEFAULT_REL_OPTIONS.general_superadmin_options;
const st = { relation: { pot: 'relation', name: 'QA', columns: { a: { attribute_kind: ['text'], visible: DEFAULT_ATT.visible } },
  rel_options: { show_id: DEFAULT_REL_OPTIONS.show_id }, items: [['ação 🐦']] }, columnNames: ['a'] };
let toast;
const showToast = (msg, type, ms, config) => { toast = {msg,type,config}; };
setAdvancedSearchDeps({showToast, outputRelationState: s => outputRelationState(s, 'compact'), outputRelationStateFull});
setSchemaDeps({presentRelationJson});
initJsonPanel(showToast);
initBarControls();
const run = key => handleAlwaysVisibleAction(st, key);
const render = () => { main.innerHTML = buildSuperadminOptionsHtml(options, st); };

test('only configured commands appear, in non-empty groups, with accessible reasons', () => {
  render();
  assert.deepEqual([...main.querySelectorAll('[role=group]')].map(g=>g.querySelectorAll('button').length),[4,4,3,2]);
  main.innerHTML = buildSuperadminOptionsHtml(['Output State', 'Select One', 'invented'], {relation:{items:[]}});
  assert.equal(main.querySelectorAll('[role=group]').length,2);
  assert.equal(main.querySelectorAll('[data-action]').length,2);
  assert.match(main.textContent,/JSON compacto/);
  assert.match(main.querySelector('button:disabled').textContent,/Sem registos/);
  assert.equal(buildSuperadminOptionsHtml([],st),'');
});

test('Structure and menu share all 13 localized labels in each language', () => {
  globalThis.requestAnimationFrame = () => {};
  try {
    for (const lang of ['pt','en','es','fr','it','de']) {
      window.currentLang = lang;
      render();
      const panel = buildRelOptionsPanel({ ...st, rel_options: structuredClone(DEFAULT_REL_OPTIONS) }, () => {});
      const section = [...panel.querySelectorAll('.rel-options-section')].find(sec =>
        sec.querySelector('.rel-options-section-title')?.textContent.includes(window.t('relation.structure.ro_superadmin_options')));
      const labels = [...section.querySelectorAll('.rel-options-chk-item span:first-of-type')].map(el => el.textContent);
      assert.equal(labels.length,13);
      assert.deepEqual(labels,[...main.querySelectorAll('[data-action] > span:nth-child(2)')].map(el=>el.textContent));
      assert.ok(labels.every(label=>label && !label.startsWith('relation.')));
    }
  } finally {
    window.currentLang = 'pt';
    delete globalThis.requestAnimationFrame;
  }
});

test('each bar reports visibility after redraw, focuses and collapses independently', () => {
  render();
  const ids = ['superadmin','schema','cdm','epistemic'];
  for (const id of ids) {
    const action = id+'-menu-toggle';
    const bar = q(`[data-testid="${id}-nav-menu"]`);
    const trigger = () => main.querySelector(`[data-action="${action}"]`);
    run(action);
    render();
    assert.equal(trigger().getAttribute('aria-expanded'),'false');
    run(action);
    assert.equal(trigger().getAttribute('aria-expanded'),'true');
    assert.equal(toast.config.actionLabel,'Ir para menu');
    toast.config.onAction();
    assert.equal(document.activeElement,bar);
    bar.querySelector('.sa-collapse').click();
    assert.equal(main.querySelectorAll('[aria-expanded=true]').length,3);
    run(action);
  }
});

test('explicit vs automatic JSON, UTF-8, exact copy/download, drafts, relation switch and no console output', async t => {
  const log = t.mock.method(console,'log',()=>{});
  resetJsonPanel(st.relation);
  const panel = q('.relation-json-section');
  const field = panel.querySelector('textarea');
  run('output-state');
  const compact = JSON.parse(field.value);
  assert.equal(compact.rel_options,undefined);
  assert.equal(compact.columns.a.visible,undefined);
  assert.equal(panel.style.display,'block');
  q('[data-testid="json-section-toggle"]').click();
  run('output-state-full');
  assert.equal(q('.json-section-body').style.display,'block');
  const full = JSON.parse(field.value);
  assert.deepEqual(full.items,compact.items);
  assert.equal(full.rel_options.show_id,DEFAULT_REL_OPTIONS.show_id);
  assert.equal(full.columns.a.visible,DEFAULT_ATT.visible);
  const text = field.value;
  assert.equal(parseInt(q('.json-size').textContent),Buffer.byteLength(text));
  q('.json-close').click();
  st.relation.items[0][0]='changed';
  run('relation-json-toggle');
  assert.equal(field.value,text);
  run('relation-json-toggle');
  outputRelationState(st);
  assert.equal(panel.style.display,'none');
  assert.equal(panel.dataset.mode,'full');
  assert.match(field.value,/changed/);
  run('relation-json-toggle');
  field.value='edited à\n';
  field.dispatchEvent(new window.Event('input'));
  outputRelationState(st);
  assert.equal(field.value,'edited à\n');
  let copied, blob;
  Object.defineProperty(window.navigator,'clipboard',{configurable:true,value:{writeText:async v=>{copied=v;}}});
  t.after(()=>delete window.navigator.clipboard);
  t.mock.method(URL,'createObjectURL',b=>{blob=b;return 'blob:test';});
  t.mock.method(window.HTMLAnchorElement.prototype,'click',()=>{});
  await q('.json-copy').onclick();
  assert.equal(copied,field.value);
  q('.json-download').click();
  assert.equal(await blob.text(),field.value);
  delete window.navigator.clipboard;
  await q('.json-copy').onclick();
  assert.equal(toast.type,'error');
  resetJsonPanel({name:'other'});
  outputRelationState(st);
  assert.deepEqual(JSON.parse(field.value),{name:'other'});
  assert.equal(log.mock.callCount(),0);
});

test('panel load and parse keep subsequent edits live, while sample text remains a draft', async () => {
  const field = q('.relation-json-section textarea');
  for (const selector of ['.btn-load-products', '.btn-parse-relation']) {
    const next = { relation: { name: selector, items: [['initial']] } };
    const button = q('.json-section-body .card-header ' + selector);
    button.addEventListener('click', () => resetJsonPanel(next.relation), { once: true });
    button.click();
    await Promise.resolve();
    next.relation.items[0][0] = 'updated';
    outputRelationState(next);
    assert.deepEqual(JSON.parse(field.value), next.relation);
    const sample = q('.btn-generate-demo');
    sample.addEventListener('click', () => { field.value = 'sample'; }, { once: true });
    sample.click();
    await Promise.resolve();
    outputRelationState(next);
    assert.equal(field.value, 'sample');
  }
});
