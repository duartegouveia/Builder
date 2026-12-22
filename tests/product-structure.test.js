import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';
import { PRODUCT_CATEGORY_JSON as category, ALL_PRODUCTS_JSON as products } from '../client/src/entities_as_json.js';

register('./helpers/css-stub-loader.mjs', import.meta.url);
registerGlobalsTeardown();
const { window } = new JSDOM('', { url: 'https://example.org/' });
globalThis.window = window;
for (const key of ['document','localStorage','sessionStorage','Node','HTMLElement','MutationObserver','CustomEvent','Element']) globalThis[key] = window[key];
globalThis.requestAnimationFrame = () => 0;
window.currentLang = 'pt';
await import('../client/src/relation-translations.js');
globalThis.t = window.t;
globalThis.tf = window.tf;
// Wire the real host dependencies without starting the application.
Object.defineProperty(document, 'readyState', { value: 'loading' });
await import('../client/src/relation-builder.js');
const { initRelationInstance, switchViewForInstance: go } = await import('../client/src/views/relation-instance.js');
const { buildStructureColumnRows } = await import('../client/src/views/structure.js');
const { switchView } = await import('../client/src/views/view-render.js');
const { state, setColumnsVisible } = await import('../client/src/core/state.js');
const { handleColumnMenuAction } = await import('../client/src/ui/column-menu.js');

const originals = JSON.stringify([category, products]);
function mount(source, root = document.body, editable = false) {
  const container = document.createElement('div');
  root.prepend(container);
  const copy = structuredClone(source);
  copy.items = [Object.keys(copy.columns).map((_,i) => i ? null : 1)];
  if (editable) copy.rel_options.editable = true;
  return initRelationInstance(container, copy, { isNested: root !== document.body });
}
for (const source of [category, products]) for (const from of ['saved','table']) {
  test(`${source.name}: ${from} → structure`, () => {
    const st = mount(source);
    go(st, from);
    go(st, 'structure');
    const panel = st.container.querySelector('.structure-panel');
    assert.equal(panel.closest('.relation-instance'), st.container);
    assert.equal(panel.closest('.view-content').style.display, 'block');
    assert.equal(st.relation.items.length, 1);
    assert.deepEqual(buildStructureColumnRows(st).map(r => r.name), Object.keys(source.columns));
    assert.deepEqual([...panel.querySelectorAll('tbody strong')].map(e => e.textContent), Object.keys(source.columns));
    assert.equal(JSON.stringify([category, products]), originals);
  });
}
test('nested panel before main panel does not receive parent rows', () => {
  const parent = mount(category);
  const nested = mount(products, parent.container.querySelector('.view-saved'));
  go(nested, 'structure');
  go(parent, 'structure');
  assert.equal(nested.container.querySelectorAll('.structure-columns-table tbody tr').length, 40);
  assert.equal(parent.container.querySelectorAll('.structure-columns-table tbody tr').length, 45);
});

test('main view recovery is local, including when the wrapper is missing', () => {
  const parent = mount(category);
  Object.assign(state, parent);
  const child = mount(products, parent.container.querySelector('.view-saved'));
  go(child, 'structure');
  const main = parent.container.querySelector('.relation-main-panel');
  for (const selector of [':scope > .view-structure > .structure-panel', ':scope > .view-structure']) {
    main.querySelector(selector).remove();
    switchView('structure');
    const view = main.querySelector(':scope > .view-structure');
    assert.match(view.textContent, /Painel de estrutura/);
    view.querySelector('button').click();
    assert.equal(view.querySelectorAll('tbody tr').length, 5);
    assert.equal(child.container.querySelectorAll('.structure-columns-table tbody tr').length, 40);
    switchView('table');
    assert.equal(view.style.display, 'none');
  }
});

test('read-only, empty schema, incompatible state and construction/display failures stay distinct', ctx => {
  const st = mount(category);
  const panel = st.container.querySelector('.structure-panel');
  go(st, 'structure');
  assert.match(panel.textContent, /só de leitura/);
  assert.equal(panel.querySelector('button,select,input,[draggable=true]'), null);
  const columns = st.relation.columns;
  st.relation.columns = {};
  go(st, 'structure');
  assert.match(panel.textContent, /definições de colunas/);
  st.relation.columns = columns;
  const types = st.columnTypes;
  st.columnTypes = null;
  go(st, 'structure');
  assert.match(panel.textContent, /metadados/);
  st.columnTypes = types;
  const errors = ctx.mock.method(console, 'error', () => {});
  const att = st.columnAtts[0];
  st.columnAtts[0] = { ...att, get short_name() { throw Error('build-test'); } };
  go(st, 'structure');
  assert.match(panel.textContent, /preparar.*build-test/);
  st.columnAtts[0] = att;
  ctx.mock.method(panel, 'replaceChildren', () => { throw Error('display-test'); }, { times: 1 });
  go(st, 'structure');
  assert.match(panel.textContent, /apresentar.*display-test/);
  assert.equal(errors.mock.callCount(), 2);
  for (const call of errors.mock.calls) assert.ok(call.arguments.at(-1).stack);
  panel.querySelector('button').click();
  assert.equal(panel.querySelectorAll('tbody tr').length, 5);
});

test('ƒ + through instance tabs → global structure with the live formula and title', () => {
  const st = mount(products);
  Object.assign(state, st);
  go(st, 'spreadsheet');
  const find = id => document.querySelector(`[data-testid="${id}"]`);
  st.container.querySelector('[data-testid="button-ss-add-formula"]').click();
  find('input-ss-calc-name').value = 'duplo';
  find('input-ss-calc-title').value = 'Preço duplo';
  const input = find('input-ss-calc-formula');
  input.value = '=NetUnitPrice*2';
  input.dispatchEvent(new window.Event('input'));
  find('button-ss-calc-confirm').click();
  assert.equal(st.columnNames.length, 41);
  switchView('structure');
  const panel = st.container.querySelector('.structure-panel');
  assert.match(panel.textContent, /duplo — Preço duplo.*calculada.*Número.*=NetUnitPrice\*2.*Dependências: NetUnitPrice/);
  assert.equal(JSON.stringify([category, products]), originals);
});

test('type and removal confirmations show direct, indirect and uncertain references before any write', ctx => {
  const derived = (formula, atts = []) => ({ attribute_kind: ['derived'], derived: { mode: 'spreadsheet', type: 'number', formula, dependencies: { atts } } });
  const st = mount({ ...category, columns: { id: 'id', price: 'float', double: derived('=price*2'), total: derived('=1', ['double']), other: derived('=missing') } }, document.body, true);
  go(st, 'structure');
  const panel = st.container.querySelector('.structure-panel');
  const snapshot = () => JSON.stringify([st.relation.columns, st.relation.items, st.operationLog]);
  const before = snapshot();
  const prompts = ctx.mock.method(window, 'confirm', () => false);
  panel.querySelectorAll('tbody tr')[1].click();
  const select = panel.querySelector('tbody select');
  select.value = 'int';
  select.dispatchEvent(new window.Event('change'));
  panel.querySelector('.structure-row-save').click();
  panel.querySelector('.structure-btn-apply').click();
  panel.querySelector('.structure-btn-delete').click();
  handleColumnMenuAction(1, 'remove-column', st);
  assert.equal(prompts.mock.callCount(), 3);
  const removal = document.querySelector('.command-confirm');
  assert.match(removal.textContent, /price[\s\S]*double, total[\s\S]*confirmar: other/);
  assert.ok(removal.querySelector('.confirm').disabled);
  removal.querySelector('.cancel').click();
  for (const call of prompts.mock.calls) assert.match(call.arguments[0], /price[\s\S]*double, total[\s\S]*confirmar: other/);
  assert.equal(snapshot(), before);
  assert.equal(JSON.stringify([category, products]), originals);
});

test('rapid main view switches leave an earlier nested view untouched', () => {
  const parent = mount(category);
  Object.assign(state, parent);
  const child = mount(products, parent.container.querySelector('.relation-main-panel'));
  go(child, 'structure');
  const body = child.container.querySelector('.structure-columns-table tbody');
  const childTable = child.container.querySelector('.relation-table-container table');
  for (const view of ['saved', 'structure', 'table', 'structure', 'spreadsheet', 'structure']) {
    switchView(view);
    assert.equal(child.container.querySelector('.structure-columns-table tbody'), body);
    assert.equal(child.container.querySelector('.relation-table-container table'), childTable);
    assert.equal(body.rows.length, 40);
    assert.equal(body.closest('.view-content').style.display, 'block');
  }
  assert.equal(parent.container.querySelectorAll('.structure-columns-table tbody tr').length, 45);
  assert.equal(JSON.stringify([category, products]), originals);
});

test('addresses follow spreadsheet order, include range interiors and flag unverified sheets', () => {
  const st = mount({ ...category, columns: {
    id: 'id', a: 'int', b: 'int', c: 'int', calc: {
      attribute_kind: ['derived'], derived: { mode: 'spreadsheet', type: 'number',
        formula: '=SUM(B1:D1)+L1C1+Unknown!A1', dependencies: { atts: ['missing'] } }
    }
  }});
  setColumnsVisible(st, { b: 0, a: 0, id: 0, c: 0, calc: 0 });
  const { calculation } = buildStructureColumnRows(st).at(-1);
  assert.deepEqual(calculation.names, ['b', 'a', 'id', 'c']);
  assert.deepEqual(calculation.unresolved, ['missing', 'Unknown']);
  assert.equal(calculation.uncertain, true);
});

test('a confirmed removal preserves formula metadata and array alignment on the copy', ctx => {
  const st = mount({ ...category, columns: { id: 'id', unwanted: 'int', price: 'float', total: {
    attribute_kind: ['derived'], derived: { mode: 'spreadsheet', type: 'number', formula: '=price*2' }
  } } }, document.body, true);
  st.relation.items[0] = [1, 5, 10, null];
  handleColumnMenuAction(1, 'remove-column', st);
  document.querySelector('.command-confirm .confirm').click();
  go(st, 'structure');
  assert.deepEqual(st.relation.items[0], [1, 10, null]);
  assert.equal(st.relation.columns.total.derived.formula, '=price*2');
  assert.match(st.container.querySelector('.structure-panel').textContent, /Dependências: price/);
  assert.equal(JSON.stringify([category, products]), originals);
});
