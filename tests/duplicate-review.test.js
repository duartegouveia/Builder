import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';
import { detectDuplicates, applyDuplicates } from '../client/src/core/duplicates.js';
import { handleAlwaysVisibleAction, setAdvancedSearchDeps } from '../client/src/ui/advanced-search.js';
import { logOperation } from '../client/src/core/utils.js';
import { getUiState } from '../client/src/core/state.js';
registerGlobalsTeardown();
globalThis.window = new JSDOM('<body></body>').window;
globalThis.document = window.document;
await import('../client/src/relation-translations.js');

function link(id) {
  return {pot:'relation', columns:{id:'id',foreign_key:'string',counterpart_attribute:'string',entity:'string'}, items:[[1,id,'children','Copy']]};
}
function fixture() {
  const items = Array.from('ABCDEF',(s,i) => [i+1,s,null,null]);
  items[0][2] = link(2);
  const st = {relation:{name:'Copy',columns:{id:'id',name:'string',parent:'pointer',children:'relation'},items,log:[]},
    columnNames:['id','name','parent','children'], columnTypes:['id','string','pointer','relation'],rel_options:{show_id:true,editable:true}};
  const ui = getUiState(st);
  Object.assign(ui,{currentPage:2,filters:{1:{text:'A'}},sortCriteria:[{colIdx:1}],selectedRows:new Set([3]),highlightedRow:3});
  let undo, renders = 0;
  const deps = {logOperation, renderTable(){renders++;}, showToast(msg,level,ms,options){if(options) undo=options.onAction;},
    applyFilters(){ui.filteredIndices=items.flatMap((r,i)=>r[1]==='A'?[i]:[]);}, applySorting(){ui.sortedIndices=[...ui.filteredIndices].reverse();}};
  setAdvancedSearchDeps(deps);
  return {st,items,ui,deps,undo:()=>undo(),renders:()=>renders,copy(){items.push([7,'A',link(3),null]);items[2][3]=link(7);}};
}
const open = st => handleAlwaysVisibleAction(st,'remove-duplicates');
const q = s => document.querySelector(s);

test('A–F: zero, no selection and cancel preserve array identity, view and history', () => {
  const f=fixture(); const before=structuredClone(f.st);
  let msg;f.deps.showToast=m=>{msg=m;};open(f.st);
  assert.match(msg,/0/);assert.deepEqual(f.st,before);assert.equal(f.st.relation.items,f.items);
  f.copy();const copy=structuredClone(f.st);open(f.st);
  assert.match(document.body.textContent,/Manter ID 1/);assert.match(document.body.textContent,/Remover ID 7/);
  for(const n of [2,3]) assert.ok(document.body.textContent.includes(`parent: [["Copy",${n}`));
  assert.equal(q('input').checked,false);assert.ok(q('.btn-primary').disabled);q('.btn-primary').click();
  q('input').click();q('.btn-outline').click();assert.deepEqual(copy,f.st);assert.equal(f.renders(),0);
});

test('explicit removal follows ID after reorder, undo restores position and links without overwriting edits', () => {
  const f=fixture();f.copy();open(f.st);q('input').click();f.items.unshift(f.items.pop());
  const before=structuredClone(f.items);q('.btn-primary').click();
  assert.deepEqual(f.items.map(r=>r[0]),[1,2,3,4,5,6]);assert.equal(f.items[2][3].items.length,0);
  assert.deepEqual(f.ui.selectedRows,new Set([2]));assert.equal(f.ui.highlightedRow,2);assert.deepEqual(f.ui.sortedIndices,[0]);
  assert.equal(f.ui.currentPage,2);assert.deepEqual(f.ui.filters,{1:{text:'A'}});assert.deepEqual(f.ui.sortCriteria,[{colIdx:1}]);
  f.items[2][1]='edited';before[3][1]='edited';f.undo();assert.deepEqual(f.items,before);assert.deepEqual(f.ui.sortedIndices,[1,0]);
  assert.equal(f.st.relation.log.length,2);
});

test('stable object keys, distinct scalar types and no content keys', () => {
  const {st}=fixture();st.relation.items=[null,'',1,'1',false,0,{b:1,a:2},{a:2,b:1}].map((v,i)=>[i,v,null,null]);
  assert.deepEqual([...detectDuplicates(st).records.keys()],[6,7]);
  st.columnTypes[1]='relation';assert.equal(detectDuplicates(st).groups.length,0);
});

test('stale content, new links, ambiguous IDs, permission and integrity failures leave everything intact', () => {
  for (const change of [f=>f.items[0][1]='B', f=>f.items[6][2]=link(5), f=>f.items[5][2]=link(7), f=>f.items[1][0]='7',
    f=>f.deps.checkPermission=()=>false, f=>f.deps.checkRelationIntegrity=()=>({issues:['error']})]) {
    const f=fixture();f.copy();const plan=detectDuplicates(f.st);change(f);const before=structuredClone(f.st);
    assert.throws(()=>applyDuplicates(f.st,plan,[7],f.deps));assert.deepEqual(f.st,before);
  }
});

test('multi-ID removal is selective, rejects undo on conflicting edits',()=>{
  const f=fixture();f.copy();f.items.push([8,'A',null,null],[9,'A',null,null]);
  const undo=applyDuplicates(f.st,detectDuplicates(f.st),[7,9],f.deps);
  assert.deepEqual(f.items.map(r=>r[0]),[1,2,3,4,5,6,8]);
  f.items[2][3].items.push(...link(8).items);const before=structuredClone(f.items);
  assert.throws(undo);assert.deepEqual(f.items,before);
});

test('external backlinks require update access and undo preserves other fields',()=>{
  const f=fixture();f.copy();
  const target={name:'Other',columns:{id:'id',name:'string',refs:'relation'},items:[[10,'before',link(7)]]};
  f.deps.all_entities={Other:target};
  const plan=detectDuplicates(f.st,f.deps.all_entities);
  f.deps.checkPermission=(_,name,action)=>!(name==='Other'&&action==='update');
  assert.throws(()=>applyDuplicates(f.st,plan,[7],f.deps));
  assert.equal(target.items[0][2].items.length,1);
  f.deps.checkPermission=()=>true;
  const undo=applyDuplicates(f.st,plan,[7],f.deps);
  assert.equal(target.items[0][2].items.length,0);
  target.items[0][1]='after';undo();
  assert.deepEqual(target.items,[[10,'after',link(7)]]);
});

test('a required nested backlink prevents deleting its destination', () => {
  const f=fixture();f.copy();
  const owner = {name:'owner',association:{cardinality_min:1}};
  const profile = {bundle:{members:[{name:'detail',members:[owner]}]}};
  const other = {name:'Other',columns:{id:'id',profile},items:[[1,{detail:{owner:link(7)}}]]};
  f.deps.all_entities={Other:other};
  const plan=detectDuplicates(f.st,f.deps.all_entities);
  assert.throws(()=>applyDuplicates(f.st,plan,[7],f.deps));
  assert.equal(f.items.length,7);
  assert.equal(other.items[0][1].detail.owner.items.length,1);
});
