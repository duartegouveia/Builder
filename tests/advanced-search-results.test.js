import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { setAdvancedSearchDeps, executeAdvancedSearchPreview as preview, validatePipeline,
  executePipelineOp, saveAdvancedSearch, applyAdvancedSearchToState, loadAdvancedSearch, showAdvancedSearchPanel,
  pipelineFromPortable, pipelineToPortable } from '../client/src/ui/advanced-search.js';
import { setVirtualRelationsDeps, buildVirtualRelationFromPipeline as virtual } from '../client/src/core/virtual-relations.js';
import { applyFilters } from '../client/src/core/filtering.js';
import { setCellRendererDeps } from '../client/src/ui/cell-renderers.js';
import { createRelationState, getUiState } from '../client/src/core/state.js';
import { showContentInPopup } from '../client/src/ui/row-operations.js';

const resolveAttColumns = columns => ({ names: Object.keys(columns), types: Object.values(columns), atts: [] });
const join = (joinType = 'inner') => ({ type:'join', joinType, withRelation:'R', onColumns: joinType === 'cross' ? [] : [{left:0,right:0}] });
const set = setOp => ({ type:'set', setOp, withRelation:'R' });
const group = { type:'groupby', groupColumns:[0], aggregations:[{col:1, fn:'sum', as:'key'}],
  having:{ logic:'and', criteria:[{col:'key', op:'gt', value:100}] } };
function fixture(left = 'ABCDEF', right = 'CG', kind = 'string', extra = {}) {
  const st = createRelationState();
  const relation = (name, values) => ({ name, columns:{ key:kind }, items:Array.from(values, v => [v]) });
  st.relation = relation('L', left);
  st.columnNames = ['key'];
  st.columnTypes = [kind];
  const entities = { R:relation('R',right), L:st.relation };
  setAdvancedSearchDeps({ all_entities:entities, resolveAttColumns, getUiState, ...extra });
  setVirtualRelationsDeps({ getAllEntities:()=>entities, resolveAttColumns, executePipelineOp });
  return {st, entities};
}

test('A–F and C/G: search selects left rows, union only extends working copies, even before virtual joins', () => {
  const { st, entities } = fixture();
  const original = structuredClone(entities);
  for (const [op, expected] of [[set('intersection'),'C'],[set('difference'),'ABDEF'],[set('union'),'ABCDEFG'],[join(),'C']]) {
    const {indices,items,counts} = preview(st,[op]);
    assert.equal(indices.map(i=>items[i][0]).join(''),expected);
    assert.deepEqual(counts,[{input:6,output:expected.length,matches:expected.length}]);
  }
  for (let run=0;run<2;run++) {
    const result = virtual(st,[set('union'),join()]).relation;
    assert.deepEqual(result.items,[['C','C'],['G','G']]);
    assert.equal(result._virtual.rowProv[1][0],null);
    assert.deepEqual(entities,original);
  }
  assert.deepEqual(preview(st,[join(),set('difference')],'additive').counts[1],{input:6,matches:5,output:6});
  assert.deepEqual(preview(st,[join(),set('difference')]).counts[1],{input:1,matches:0,output:0});
});

test('duplicates on right never duplicate search rows; cross emits 2×3 virtual pairs without keys', () => {
  const { st } = fixture('AC','CCG');
  for (const type of ['inner','right']) assert.deepEqual(preview(st,[join(type)]).indices,[1]);
  for (const type of ['left','cross']) assert.deepEqual(preview(st,[join(type)]).indices,[0,1]);
  assert.equal(virtual(st,[join()]).relation.items.length,2);
  assert.equal(virtual(st,[join('cross')]).relation.items.length,6);
});

test('typed zero, blank and null are separate in set, join, grouping and virtual comparisons', () => {
  const values = [{value:0,input:'0'},'',null];
  const {st,entities} = fixture(values,[0,'',null],'number');
  for (const type of ['inner','left','right']) assert.equal(virtual(st,[join(type)]).relation.items.length,3);
  for (const [idx,v] of [0,'',null].entries()) {
    entities.R.items = [[v]];
    for (const op of [set('intersection'),join()]) assert.deepEqual(preview(st,[op]).indices,[idx]);
  }
  const count = { ...group, aggregations:[{col:0,fn:'count',as:'key'}],having:{criteria:[{col:'key',op:'eq',value:1}]}};
  assert.deepEqual(preview(st,[count]).indices,[0,1,2]);
});

test('HAVING sum > 100 keeps both rows of 60+50 only; aliases colliding with column names survive reload', () => {
  const {st} = fixture();
  st.columnNames.push('amount'); st.columnTypes.push('number');
  st.relation.items = [['A',{value:60}],['A',50],['B',60],['B',40]];
  const pipeline = pipelineFromPortable(pipelineToPortable([group],st),st);
  assert.equal(pipeline[0].having.criteria[0].col,'key');
  assert.deepEqual(preview(st,pipeline).indices,[0,1]);
  assert.equal(virtual(st,[group,join('cross')]).relation._virtual.provenanceLost,true);
  for (const change of [{value:''},{value:'10oops'},{col:'missing'},{op:'between'},{op:'other'}]) {
    const bad = structuredClone(group);
    Object.assign(bad.having.criteria[0],change);
    assert.equal(validatePipeline(st,[bad]).valid,false);
  }
});

test('reject missing targets, incomplete keys, incompatible types and invalid groups without replacing valid searches', () => {
  const {st,entities} = fixture();
  entities.M = {columns:{key:'int'},items:[]};
  entities.N = {columns:{other:'string'},items:[]};
  const ui = getUiState(st);
  assert.equal(applyAdvancedSearchToState(st,[join()],'subtractive').ok,true);
  const previous = ui.advancedSearchApplied;
  ui.advancedSearch = previous;
  for (const op of [{...join(),withRelation:''},{...join(),withRelation:'missing'}, {...join(),withRelation:'M'},
    {...set('union'),withRelation:'N'},{...set('difference'),withRelation:'M'}, {...group,aggregations:[{col:0,fn:'sum'}]},
    ...[[],[{left:0}],[{left:0,right:0},{left:0,right:null}],[{left:3,right:0}],[{left:'key.bad',right:0}]].map(onColumns=>({...join(),onColumns}))]) {
    assert.equal(preview(st,[op]).ok,false);
    assert.equal(applyAdvancedSearchToState(st,[op]).ok,false);
    st.rel_options.savedSearches = [{name:'Bad',scope:'everyone',pipeline:[op]}];
    assert.equal(loadAdvancedSearch(st,'Bad'),null);
    assert.equal(ui.advancedSearchApplied,previous);
    assert.equal(ui.advancedSearch,previous);
    if (op.type === 'join') assert.equal(virtual(st,[op]).ok,false);
  }
});

test('separate search popups retain independent counts, labels, errors and controls', async t => {
  const dom = new JSDOM('<body></body>');
  const prev = [global.window,global.document];
  global.window = dom.window; global.document = window.document;
  t.after(()=>{dom.window.close(); [global.window,global.document]=prev;});
  await import('../client/src/relation-translations.js');
  const {st,entities} = fixture('AC','CCG','string',{
    showContentBasedOnMode: (_,build,title,footer,opts)=>showContentInPopup(build,title,footer,{...opts,skipFocus:true}),
    getAttDisplayName: (s,i)=>s.columnNames[i]
  });
  entities.City = {columns:{id:'id',name:'string'},items:[[0,'Lisboa']]};
  setCellRendererDeps({all_entities:entities});
  st.columnNames.push('city'); st.columnTypes.push('relation');
  st.columnAtts = [null,{attribute_kind:['association'],association:{counterparts:[{counterpart_entity:'City',counterpart_display_atts:['name']}]}}];
  st.relation.items[1].push({items:[[1,'City','role',0]]});
  getUiState(st).advancedSearch = {pipeline:[join()]};
  showAdvancedSearchPanel(st);
  const parent = document.querySelector('.adv-search-panel');
  const control = (root,id)=>root.querySelector(`[data-testid="adv-${id}"]`);
  control(parent,'execute').click();
  assert.match(parent.querySelector('tbody').textContent,/Lisboa/);
  assert.match(parent.querySelector('.adv-step-count').textContent,/Entrada: 2 → Saída: 1/);
  assert.match(parent.textContent,/altera a origem/);
  const child = createRelationState(); child.relation = entities.R; child.columnNames=['key']; child.columnTypes=['string'];
  showAdvancedSearchPanel(child);
  const second = document.querySelectorAll('.adv-search-panel')[1];
  control(second,'add-join').click();
  assert.ok(control(second,'execute').disabled && control(second,'apply').disabled && second.querySelector('.adv-step-error').textContent);
  second.closest('.nested-relation-dialog').querySelector('.close-popup').click();
  assert.ok(parent.isConnected && !second.isConnected);
  assert.equal(parent.querySelectorAll('tbody tr').length,1);
  const type = parent.querySelector('select'); type.value='cross'; type.dispatchEvent(new window.Event('change'));
  assert.equal(parent.querySelector('.adv-step-count').textContent,'');
  assert.equal(parent.querySelector('tbody'),null);
  control(parent,'execute').click();
  assert.equal(parent.querySelectorAll('tbody tr').length,2);
  assert.equal(getUiState(child).advancedSearch.pipeline[0].joinType,'inner');
});

test('a removed target blocks saved reuse and redraw without discarding the previous valid selection', () => {
  const {st,entities} = fixture('ABCDEF','CG','string',{applyFilters});
  st.rel_options.show_hierarchy = false;
  saveAdvancedSearch(st,'Common',[join()],'subtractive');
  const loaded = loadAdvancedSearch(st,'Common');
  applyAdvancedSearchToState(st,loaded.pipeline,loaded.mode);
  const ui = getUiState(st);
  assert.deepEqual(ui.filteredIndices,[2]);
  const saved = structuredClone(st.rel_options.savedSearches);
  const target = entities.R;
  delete entities.R;
  assert.equal(saveAdvancedSearch(st,'Common',[join('right')],'subtractive'),false);
  assert.deepEqual(st.rel_options.savedSearches,saved);
  assert.equal(loadAdvancedSearch(st,'Common'),null);
  applyFilters(st);
  assert.ok(st._advancedSearchError);
  assert.deepEqual(ui.filteredIndices,[2]);
  entities.R = target;
  target.items.push(['F']);
  applyFilters(st);
  assert.deepEqual(ui.filteredIndices,[2,5]);
  assert.equal(st._advancedSearchError,undefined);
});
