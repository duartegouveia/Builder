import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recomputeRelation } from '../client/src/data/sync-pending.js';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';
import {
  setTemplateDeps, showTemplateManageDialog, showTemplateApplyDialog,
  applyTemplate, syncItemsForMode, renderTemplateTopBar, isTemplateMode
} from '../client/src/core/templates.js';
import { buildAlwaysVisibleOptionsHtml, handleAlwaysVisibleAction, setAdvancedSearchDeps } from '../client/src/ui/advanced-search.js';

registerGlobalsTeardown();
const name = 'RBTEST_modelo';
const q = id => document.querySelector(`[data-testid="${id}"]`);
function setup() {
  globalThis.window = new JSDOM('<body></body>', { url: 'https://example.test/' }).window;
  globalThis.document = window.document;
  globalThis.localStorage = window.localStorage;
  window.t = key => key;
  window.tf = (key, vars) => `${key}:${vars.count}:${vars.entity || ''}`;
  const make = name => {
    const container = document.createElement('div');
    container.innerHTML = '<div class="view-tabs"></div><div class="cards-content"></div>';
    document.body.append(container);
    return { container, columnNames: ['id', 'text'], columnTypes: ['id', 'string'], relation: { name, items: [[1, 'original']], columns: { id: 'id', text: 'string' } },
      rel_options: { show_templates: true, uiState: { currentView: 'cards' } } };
  };
  const a = make('A'), b = make('B');
  a.container.append(b.container);
  const all_entities = { A: a.relation, B: b.relation, alias: b.relation };
  const undos = [];
  const renderTable = st => {
    st.container.querySelector('.cards-content').textContent = st.relation.items.map(r => r[1]).join(',');
  };
  setTemplateDeps({ all_entities, renderTable, relationInstances: new Map([[1, a], [2, b]]),
    showToast: (_, type, duration, options) => { if (options) undos.push(options.onAction); },
    resolveColumnKind: kind => kind, getNextNegativeId: st => -st.relation.items.length });
  setAdvancedSearchDeps({ all_entities, showTemplateManageDialog, showTemplateApplyDialog, renderActiveGrid: renderTable });
  for (const st of [a, b]) {
    const tabs = st.container.querySelector('.view-tabs');
    tabs.innerHTML = buildAlwaysVisibleOptionsHtml(['Template Manage', 'Template Enter', 'Template Exit', 'Template Apply'], st);
    tabs.onclick = e => handleAlwaysVisibleAction(st, e.target.dataset.action);
  }
  return { a, b, all_entities, undos };
}

test('empty menu, create, edit, switch view, exit: the nested instance and real rows stay independent', () => {
  const { a, b, all_entities } = setup();
  const base = a.relation;
  assert.equal(recomputeRelation(a).total, 0);
  assert.ok(q('button-av-template-exit').disabled);
  assert.ok(q('button-av-template-apply').disabled);
  assert.equal(q('button-av-template-enter').disabled, false);
  assert.match(q('button-av-template-enter').textContent, /create_new/);
  handleAlwaysVisibleAction(a, 'template-apply');
  assert.equal(q('dialog-template-apply'), null);
  q('button-av-template-manage').click();
  q('input-template-create').value = name;
  q('button-template-create').click();
  a.relation.items.push([-1, 'added', { values: [1] }]);
  a.relation.items[0][2].values.push(2);
  a.relation.items[0][1] = 'edited';
  assert.equal(recomputeRelation(a).total, 0, 'example edits are not pending real changes');
  syncItemsForMode(b);
  handleAlwaysVisibleAction(b, 'template-exit');
  assert.ok(isTemplateMode(a));
  assert.equal(b.container.querySelector('.template-top-bar'), null);
  assert.equal(all_entities.A, base);
  assert.deepEqual(base.items, [[1, 'original']]);
  assert.deepEqual(b.relation.items, base.items);
  assert.match(q('template-top-bar').textContent, /RBTEST_modelo.*examples_only/);
  assert.equal(q('button-av-template-exit').disabled, false);
  assert.equal(applyTemplate(name).totalCreated, 0);
  a.rel_options.uiState.currentView = 'structure';
  renderTemplateTopBar(a);
  assert.match(q('template-top-bar').textContent, /schema_scope/);
  a.rel_options.uiState.currentView = 'cards';
  q('button-template-exit').click();
  assert.equal(a.relation, base);
  assert.deepEqual(base.template_items[name], [[-1, 'edited', { values: [1, 2] }]]);
  assert.equal(q('template-top-bar'), null);
  assert.equal(q('button-av-template-apply').disabled, false);
  assert.equal(a.container.querySelector('.cards-content').textContent, 'original');
});

test('manager and menu show identical additions, cancel is inert and undo removes only the chosen batch', () => {
  const { a, b, undos } = setup();
  a.relation.template_items = { [name]: [[1, 'alpha']] };
  b.relation.template_items = { [name]: [[1, 'beta'], [2, 'gamma']] };
  const before = JSON.stringify([a.relation, b.relation]);
  q('button-av-template-manage').click();
  q('button-template-apply-' + name).click();
  const preview = q('dialog-template-apply').textContent;
  assert.match(preview, /A: \+1.*B: \+2.*append_summary:3/);
  q('button-template-apply-cancel').click();
  assert.equal(JSON.stringify([a.relation, b.relation]), before);
  handleAlwaysVisibleAction(a, 'template-apply');
  assert.equal(q('dialog-template-apply').textContent, preview);
  q('button-template-apply-confirm').click();
  assert.equal(b.container.querySelector('.cards-content').textContent, 'original,beta,gamma');
  showTemplateManageDialog(a);
  q('button-template-apply-' + name).click();
  q('button-template-apply-confirm').click();
  b.relation.items.push([10, 'later']);
  a.relation.items.reverse();
  undos[0]();
  assert.deepEqual(a.relation.items, [[-2, 'alpha'], [1, 'original']]);
  assert.deepEqual(b.relation.items, [[1, 'original'], [-3, 'beta'], [-4, 'gamma'], [10, 'later']]);
  undos[1]();
  assert.equal(a.container.querySelector('.cards-content').textContent, 'original');
  assert.equal(b.container.querySelector('.cards-content').textContent, 'original,later');
});

test('changed counts require another confirmation; hidden and unauthorized commands cannot dispatch', () => {
  const { a } = setup();
  a.relation.template_items = { [name]: [[1, 'alpha']] };
  showTemplateApplyDialog(a);
  a.relation.template_items[name].push([2, 'beta']);
  q('button-template-apply-confirm').click();
  assert.equal(a.relation.items.length, 1);
  assert.match(q('dialog-template-apply').textContent, /append_summary:2/);
  q('button-template-apply-cancel').click();
  a.rel_options.show_templates = false;
  handleAlwaysVisibleAction(a, 'template-manage');
  assert.equal(q('dialog-template-manage'), null);
  a.rel_options.show_templates = true;
  setAdvancedSearchDeps({ canManageTemplates: () => false, showTemplateManageDialog });
  handleAlwaysVisibleAction(a, 'template-manage');
  assert.equal(q('dialog-template-manage'), null);
});
