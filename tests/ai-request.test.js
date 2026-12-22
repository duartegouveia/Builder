import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

registerGlobalsTeardown();
const { window } = new JSDOM('<main></main>', { url: 'https://example.test' });
const { document, localStorage, MutationObserver, HTMLElement, Node } = window;
Object.assign(globalThis, { window, document, localStorage, MutationObserver, HTMLElement, Node, requestAnimationFrame: () => 0 });
await import('../client/src/relation-translations.js');
Object.assign(globalThis, { t: window.t, tf: window.tf });
const { setAIDeps, initAIView } = await import('../client/src/views/ai.js');
const { initRelationInstance, setRelationInstanceDeps } = await import('../client/src/views/relation-instance.js');
const { setClusteringDeps } = await import('../client/src/views/clustering.js');
const noop = () => {};
setClusteringDeps({ resolveColumnKind: v => v });
setRelationInstanceDeps({
  all_entities: {}, VIEW_DISPLAY_NAMES: {}, VIEW_TAB_ICONS: {},
  resolveAttColumns: columns => ({ names: Object.keys(columns), types: Object.values(columns), atts: Object.values(columns) }),
  buildColumnDependencies: noop, getEffectiveAlwaysVisibleOptions: () => [], isInsideNestedRelation: () => false,
  updateDetailPanelState: noop, renderPivot: noop, renderAI: initAIView,
});
const tick = () => new Promise(resolve => setImmediate(resolve));
const answer = () => Response.json({type: 'answer', text: '<p>OK</p>'});
const model = { id: 'local-test', provider: 'Local', name: 'Test' };
const catalog = (m = model) => Response.json({ grouped: { Example: [m] } });
const $ = sel => document.querySelector(sel);
function change(sel, value, event = 'change') {
  $(sel).value = value;
  $(sel).dispatchEvent(new window.Event(event));
}
const type = text => change('.ai-question', text, 'input');
const enter = () => $('.ai-question').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter' }));
const send = () => $('.btn-ai-ask').click();
const retry = () => $('.btn-ai-retry').click();
const choose = () => {
  change('.ai-data-scope', 'checked');
  $('.ai-fields label:nth-child(2) input').click();
};
async function fixture(n = 6, models = catalog) {
  localStorage.clear();
  window.currentLang = 'pt';
  document.body.innerHTML = '<main></main>';
  const api = { posts: [], reply: answer, models, starts: 0 };
  window.SpeechRecognition = class { start() { api.starts++; this.onend(); } };
  globalThis.fetch = async (url, opts) => {
    if (url === '/api/ai/models') return api.models();
    assert.equal(url, '/api/ai/analyze');
    api.posts.push(JSON.parse(opts.body));
    api.signal = opts.signal;
    return api.reply();
  };
  setAIDeps({ t: window.t, initRelationInstance: () => ({ uid: 'history' }), applyAIFilter: c => { api.applied = c; } });
  const relation = { pot: 'relation', name: 'Produtos', columns: {id: 'id', hidden: 'string', price: 'float'},
    items: Array.from({ length: n }, (_, i) => [101+i, `private-${i}`, i + 0.5]),
    rel_options: { general_view_options: ['Pivot','AI'] }, log: ['private'] };
  const st = initRelationInstance($('main'), relation);
  const ui = st.rel_options.uiState;
  ui.selectedRows = new Set([1,5]);
  ui.pageSize = 1;
  $('[data-view=ai]').click();
  await tick();
  return { api, ui, st, relation };
}

test('click sends exactly the checked rows across pages, with only the reviewed fields; prompt visibility is independent', async () => {
  const { api, relation } = await fixture();
  assert.match($('.ai-summary').textContent, /todos os registos/);
  assert.match($('.ai-destination').textContent, /Local · Test/);
  choose();
  assert.deepEqual([...document.querySelectorAll('.ai-preview td')].map(el => el.textContent), ['102','1.5','106','5.5']);
  for (const visibility of ['you','everyone']) {
    change('.ai-prompt-scope-select', visibility);
    type('Preço & ' + visibility);
    $('.btn-ai-save-prompt').click();
    type('');
    assert.ok($('.btn-ai-ask').disabled);
    $(`.ai-prompts-scope-radio[value=${visibility}]`).click();
    $('.ai-prompt-text').click();
    assert.equal($('.btn-ai-ask').disabled, false);
    assert.equal($('.ai-data-scope').value, 'checked');
  }
  assert.deepEqual(relation.ai_prompts.map(p => p.scope), ['you','everyone']);
  send(); await tick();
  assert.deepEqual(api.posts, [{question:'Preço & everyone', model:model.id, provider:model.provider,
    relation:{name:'Produtos',columns:{id:'id',price:'float'},items:[[102,1.5],[106,5.5]]}}]);
  assert.equal(relation.ai_history.items.length, 1);
});

test('Enter and click reject whitespace, no fields and empty filtered or checked sets; reopening and loading never activate voice', async () => {
  const { api, ui, st } = await fixture();
  initAIView(st);
  const button = $('.btn-ai-ask');
  assert.equal(button.title, 'Enviar pergunta');
  assert.equal(button.getAttribute('aria-label'), button.title);
  window.currentLang = 'en';
  $('.ai-input-section').dispatchEvent(new window.Event('languageChanged'));
  assert.equal(button.getAttribute('aria-label'), 'Send question');
  type('  '); send(); enter();
  type('Q');
  ui.filteredIndices = [];
  initAIView(st); send(); enter();
  ui.selectedRows.clear(); change('.ai-data-scope','checked'); send(); enter();
  ui.filteredIndices = [4,0]; change('.ai-data-scope','filtered');
  document.querySelectorAll('.ai-fields input').forEach(box => box.click());
  send(); enter(); assert.equal(api.posts.length, 0);
  $('.ai-fields input').click(); enter(); await tick();
  assert.deepEqual(api.posts[0].relation.items, [[105],[101]]);
  assert.equal(api.starts,0); $('.btn-ai-voice').click(); assert.equal(api.starts,1);
});

test('cancel, timeout, error and late responses preserve selection and draft; retry records one success', async ctx => {
  const { api, st, relation } = await fixture();
  choose(); type('Preço?');
  const late = [];
  api.reply = () => new Promise(resolve => late.push(resolve));
  let timeout;
  const realTimer = globalThis.setTimeout;
  ctx.mock.method(globalThis, 'setTimeout', (fn, ms, ...args) => {
    if (ms !== 60000) return realTimer(fn,ms,...args);
    timeout = fn;
  });
  enter(); send(); initAIView(st); enter();
  assert.equal(api.posts.length, 1);
  assert.match($('[role=status]').textContent,/analisar/);
  $('.btn-ai-cancel').click(); assert.ok(api.signal.aborted);
  assert.match($('.ai-status').textContent,/cancelado/);
  retry(); timeout(); assert.ok(api.signal.aborted);
  assert.match($('.ai-status').textContent,/Tempo limite/);
  api.reply = () => new Response('', {status:503}); retry(); await tick();
  assert.match($('.ai-status').textContent,/Não foi possível/);
  assert.equal($('.ai-question').value,'Preço?');
  assert.equal(relation.ai_history.items.length,0);
  api.reply = answer; retry(); await tick();
  for (const resolve of late) resolve(Response.json({type:'answer',text:'too late'}));
  await tick();
  assert.equal(api.posts.length,4);
  for (const post of api.posts) assert.deepEqual(post,api.posts[0]);
  assert.equal(relation.ai_history.items.length,1);
  assert.equal($('.ai-response').textContent,'OK');
});

test('catalog failure stays local, unavailable destination cannot be silently replaced', async () => {
  const { api } = await fixture(6, () => { throw Error('offline'); });
  assert.match($('.ai-status').textContent,/indisponível/);
  type('Q'); enter(); assert.equal(api.posts.length,0);
  $('[data-view=pivot]').click(); assert.equal($('.view-pivot').style.display,'block');
  $('[data-view=ai]').click(); api.models = catalog; retry(); await tick();
  api.reply = () => new Response('', {status:409}); send(); await tick();
  api.models = () => catalog({...model,id:'another'}); retry(); await tick();
  assert.equal($('.ai-model-select').value,'');
  enter(); assert.equal(api.posts.length,1);
  assert.equal($('.ai-question').value,'Q');
});

test('server receives all filtered records, preview shows first 50; filter requires confirmation', async () => {
  const { api } = await fixture(55);
  assert.match($('.ai-summary').textContent,/55/);
  assert.match($('.ai-destination').textContent,/: 50$/);
  assert.equal(document.querySelectorAll('.ai-preview tbody tr').length,50);
  const conditions = [{ column:'price',operator:'gt',value:5 }];
  api.reply = () => Response.json({ type:'filter',conditions });
  type('filter');send(); await tick();
  assert.equal(api.posts[0].relation.items.length,55);
  assert.equal(api.applied,undefined);
  $('.btn-apply-ai-filter').click(); assert.deepEqual(api.applied, conditions);
});

test('a change since preview requires another send; hidden fields and nested metadata stay local', async () => {
  const { api, relation, st } = await fixture();
  st.columnAtts[1] = { _rbac_hidden: true };
  st.columnTypes[2] = 'relation';
  relation.items[0][2] = { pot:'relation', items:[[123]], ai_prompts:['private'], ai_history:{items:[[456]]} };
  initAIView(st);
  assert.equal($('.ai-fields').children.length,2);
  type('Q'); relation.items[0][0] = 999; send();
  assert.equal(api.posts.length,0);
  assert.match($('.ai-status').textContent,/mudaram/);
  assert.equal($('.ai-preview td').textContent,'999');
  send(); await tick();
  assert.deepEqual(api.posts[0].relation.items[0],[999,{rowCount:1}]);
  assert.doesNotMatch(JSON.stringify(api.posts[0]),/private|ai_history|ai_prompts/);
});
