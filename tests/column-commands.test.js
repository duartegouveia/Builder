import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';
registerGlobalsTeardown();
const dom = new JSDOM('<body></body>');
globalThis.window = dom.window;
globalThis.document = window.document;
globalThis.requestAnimationFrame = fn => fn();
await import('../client/src/relation-translations.js');
const {createRelationState,getFilters,setFilters,getSortedIndices,setSortCriteria,getFormatting,setFormatting,setSelectedColumns} = await import('../client/src/core/state.js');
const {applyFilters} = await import('../client/src/core/filtering.js');
const {applySorting} = await import('../client/src/core/sorting.js');
const {positionPlan,outlierPlan,columnSample,binPlan,rankPlan} = await import('../client/src/core/column-commands.js');
const {showColumnMenu,setColumnMenuDeps,openFilterDialogForColumn,applyActiveFilterColor,applyColorScale} = await import('../client/src/ui/column-menu.js');
const {matchesFormattingCondition,snapshotEntry} = await import('../client/src/core/conditional-format.js');
const {evaluateSpreadsheet,setSpreadsheetEngineDeps,buildAddressModel} = await import('../client/src/core/spreadsheet-engine.js');
const {removalPlan} = await import('../client/src/core/column-removal.js');
const $ = selector => document.querySelector(selector);
const click = action => $(`[data-action="${action}"]`).click();
function fixture() {
  document.body.replaceChildren();
  const st = createRelationState();
  st.rel_options.editable=true;
  st.columnNames = ['id','amount','group'];
  st.columnTypes = ['id','int','string'];
  st.columnAtts = [...st.columnTypes];
  st.relation = {name:'Demo',columns:{id:'id',amount:'int',group:'string'},items:[10,20,20,40,null].map((v,i)=>[i+1,v,i===1?'a':'b'])};
  setFilters(st,{});
  setFormatting(st,{});
  const renderTable = s=>{applyFilters(s);applySorting(s);};
  st.messages = [];
  setColumnMenuDeps({t:window.t,tf:window.tf,renderTable,applyFilters,applySorting,showToast:(...a)=>st.messages.push(a)});
  renderTable(st);
  return st;
}
function open(st,col=1) { showColumnMenu(col,10,10,st); }

test('exact count, middle and fractional percentages; ties keep original order',()=>{
  const rows=columnSample(fixture(),1);
  const pick=(p,n,pct=false)=>positionPlan(rows,p,n,pct).selected.map(r=>r.idx);
  assert.deepEqual(pick('top',2),[3,1]);
  assert.deepEqual(pick('bottom',2),[0,1]);
  assert.deepEqual(pick('middle',2),[1,2]);
  for(const p of ['top','bottom','middle']) {
    assert.deepEqual(pick(p,0,true),[]);
    assert.equal(pick(p,25.1,true).length,2);
    assert.equal(pick(p,100,true).length,4);
  }
  for(const n of [0,-1,1.5,NaN,Infinity]) assert.ok(positionPlan(rows,'top',n,false).error);
  for(const n of [-1,100.01,NaN]) assert.ok(positionPlan(rows,'bottom',n,true).error);
});

test('menu and filter dialog preview exact positions, intersect another filter and clear tags',()=>{
  const st=fixture();
  getFilters(st)[2]={type:'values',values:['b']};
  open(st);
  $('[data-section="filter"] button').click();
  const input=$('.filter-n-input');
  input.value='1.5';click('apply-topn');
  assert.ok($('.invalid')); assert.equal(st.messages.length,0);
  input.value='2';input.dispatchEvent(new window.Event('input',{bubbles:true}));
  assert.match($('output').textContent,/40 \(#4\), 20 \(#2\)/);
  assert.match($('output').textContent,/1 filtrados/);
  click('apply-topn');assert.deepEqual(getSortedIndices(st),[3]);
  openFilterDialogForColumn(1,st);
  assert.match($('.column-filter-tags').textContent,/amount · Topo 2/);
  assert.equal($('.filter-n-input').value,'2');
  $('.filter-position-pct').value='bottom';$('.filter-pct-input').value='0';click('apply-topn-pct');
  assert.deepEqual(getSortedIndices(st),[]);
  openFilterDialogForColumn(1,st);assert.match($('.column-filter-tags').textContent,/0%/);
  $('.filter-clear').click();open(st);
  assert.doesNotMatch($('.column-filter-tags').textContent,/amount/);
});

test('IQR and population σ have distinct minima; failed apply retains previous filter',()=>{
  const st=fixture(),rows=columnSample(st,1);
  const plan=outlierPlan(rows,'iqr',1,'keep');
  assert.deepEqual([plan.low,plan.high],[10,32.5]);
  assert.deepEqual(plan.selected.map(r=>r.value),[40]);
  assert.deepEqual(outlierPlan(rows,'iqr',1,'remove').selected.map(r=>r.value),[10,20,20]);
  assert.ok(outlierPlan(rows.slice(0,3),'iqr',1,'keep').error);
  assert.ok(outlierPlan(rows.slice(0,1),'std',1,'keep').error);
  const std=outlierPlan(rows.slice(0,2),'std',1,'remove');
  assert.deepEqual([std.low,std.high,std.selected.length],[10,20,2]);
  st.relation.items.length=3;
  const prior=getFilters(st)[1]={type:'values',values:[10]};
  open(st);click('apply-outliers');assert.match($('.invalid').textContent,/3 < 4/);
  assert.equal(getFilters(st)[1],prior);assert.equal(st.messages.length,0);
});

test('bins preview the same shared boundaries and inclusive maximum as stored labels',()=>{
  const st=fixture();
  for(const method of ['equal_freq','equal_width','sturges','scott']) {
    const plan=binPlan(columnSample(st,1),3,method);
    assert.match(plan.labels.at(-1),/40\]$/);
    assert.equal(plan.assignments.get(3),plan.labels.length);
    assert.equal(plan.assignments.get(1),plan.assignments.get(2));
    assert.equal(plan.assignments.has(4),false);
  }
  open(st);$('.binning-count-input').value='3';$('[data-section="binning"] button').click();
  assert.match($('.binning-row + output').textContent,/1: \[10, 20\)/);
  click('apply-binning');assert.equal(st.columnNames[2],'amount_bin');assert.deepEqual(st.relation.items.map(r=>r[2]),[1,2,2,3,null]);
});

test('rank preview and overwrite require confirmation; close and cancel do not log',()=>{
  for(const [action,values] of [['row-number',[1,2,3,4]],['rank',[1,2,2,4]],['dense-rank',[1,2,2,3]]]) {
    const st=fixture();open(st);click(action);
    assert.ok($('.command-confirm').textContent.includes(values.join(', ')));
    $('.cancel').click();assert.equal(st.relation.log,undefined);assert.equal(st.columnNames.length,3);
    open(st);click(action);$('.confirm').click();
    assert.deepEqual(st.relation.items.map(row=>row[3]),[...values,null]);
    st.relation.items[0][3]=100;open(st);click(action);
    assert.match($('.confirm').textContent,/Substituir/);$('.btn-close-dialog').click();
    assert.equal(st.relation.items[0][3],100);assert.equal(st.relation.log.length,1);
  }
});

test('rankPlan supports descending and ascending ties with stable original-index order',()=>{
  const descRows = [10,10,8].map((value,idx)=>({value,idx,type:'int'}));
  const descPlan = rankPlan(descRows,true);
  assert.deepEqual(descPlan.map(r=>r.idx),[0,1,2]);
  assert.deepEqual(descPlan.map(r=>r['row-number']),[1,2,3]);
  assert.deepEqual(descPlan.map(r=>r.rank),[1,1,3]);
  assert.deepEqual(descPlan.map(r=>r['dense-rank']),[1,1,2]);

  const shuffled = [8,10,10].map((value,idx)=>({value,idx,type:'int'}));
  const descShuffled = rankPlan(shuffled,true);
  assert.deepEqual(descShuffled.map(r=>r.idx),[1,2,0]);
  assert.deepEqual(descShuffled.map(r=>r['row-number']),[1,2,3]);
  assert.deepEqual(descShuffled.map(r=>r.rank),[1,1,3]);
  assert.deepEqual(descShuffled.map(r=>r['dense-rank']),[1,1,2]);

  const ascPlan = rankPlan(shuffled);
  assert.deepEqual(ascPlan.map(r=>r.idx),[0,1,2]);
  assert.deepEqual(ascPlan.map(r=>r['row-number']),[1,2,3]);
  assert.deepEqual(ascPlan.map(r=>r.rank),[1,2,2]);
  assert.deepEqual(ascPlan.map(r=>r['dense-rank']),[1,2,2]);
});

test('rank dialog initializes direction from column sort, updates preview live, preserves nulls and table order, and cancels cleanly',()=>{
  const makeFixture = () => {
    const st = fixture();
    st.relation.items = [8,10,null,10].map((v,i)=>[i+1,v,`g${i}`]);
    applyFilters(st);
    applySorting(st);
    return st;
  };

  for (const [action, expectedDesc] of [
    ['row-number', [3, 1, null, 2]],
    ['rank', [3, 1, null, 1]],
    ['dense-rank', [2, 1, null, 1]]
  ]) {
    const st = makeFixture();
    const orderBefore = [...getSortedIndices(st)];
    const itemsBefore = st.relation.items.map(r => r[0]);

    open(st); click(action);
    const select = $('.rank-direction-select');
    assert.equal(select.value, 'asc');
    assert.ok($('.column-preview').textContent.includes('8, 10, 10'));
    assert.ok($('.column-preview').textContent.includes('1, 2, 2'));

    select.value = 'desc';
    select.dispatchEvent(new window.Event('change', { bubbles: true }));
    assert.ok($('.column-preview').textContent.includes('10, 10, 8'));
    assert.ok($('.column-preview').textContent.includes('1, 1, 3'));
    assert.ok($('.column-preview').textContent.includes('1, 1, 2'));

    // Cancel after toggling direction: no columns added, no log entries
    $('.cancel').click();
    assert.equal(st.columnNames.length, 3);
    assert.equal(st.relation.log, undefined);
    assert.deepEqual(getSortedIndices(st), orderBefore);

    // Pre-selected descending when active column sort is desc
    setSortCriteria(st, [{ column: 1, direction: 'desc' }]);
    applySorting(st);
    const sortedBeforeConfirm = [...getSortedIndices(st)];

    open(st); click(action);
    assert.equal($('.rank-direction-select').value, 'desc');
    assert.ok($('.column-preview').textContent.includes('10, 10, 8'));
    $('.confirm').click();

    assert.deepEqual(st.relation.items.map(r => r[3]), expectedDesc);
    assert.deepEqual(st.relation.items.map(r => r[0]), itemsBefore);
    assert.deepEqual(getSortedIndices(st), sortedBeforeConfirm);
    assert.equal(st.relation.log.length, 1);
  }
});

test('color changes after an edit but the snapshot follows record identity; reset clears both',()=>{
  const st=fixture();applyColorScale(1,st);
  const color=v=>getFormatting(st)[1].find(r=>matchesFormattingCondition(v,r.condition,'int'))?.style.backgroundColor;
  getFilters(st)[1]={type:'values',values:[10]};applyFilters(st);applySorting(st);
  applyActiveFilterColor(1,'red',st);
  const row=st.relation.items[0],before=color(row[1]);row[1]=40;st.relation.items.reverse();
  assert.notEqual(before,color(row[1]));assert.equal(color(null),undefined);
  assert.equal(snapshotEntry(st,row,'amount').color,'red');assert.equal(snapshotEntry(st,st.relation.items[0],'amount'),undefined);
  open(st);click('format-clear');assert.equal(getFormatting(st)[1],undefined);assert.equal(snapshotEntry(st,row,'amount'),undefined);
});

function formulaFixture() {
  const st=fixture();
  const att={attribute_kind:['derived'],derived:{mode:'spreadsheet',formula:'=$B$1+L1C2+L[0]C[-2]',type:'number'}};
  st.relation.columns.total=att;st.columnAtts.push(structuredClone(att));st.columnNames.push('total');st.columnTypes.push('derived');
  st.relation.items.forEach(r=>r.push(null));
  st.visible=[0,1,2,3];
  setSpreadsheetEngineDeps({getVisibleColumnIndices:s=>s.visible,getSortedIndices:()=>[3,2,1,0],getGroupByColumns:()=>[],resolveDerivedCell:()=>null});
  return st;
}
test('hidden source and preceding column preserve absolute and relative references and sorted rows',()=>{
  const st=formulaFixture();
  for(const visible of [[0,1,2,3],[1,2,3],[2,3],[0,2,3],[0,1,2,3]]) {
    st.visible=visible;
    assert.deepEqual(buildAddressModel(st).orderedRowIdx,[3,2,1,0]);
    assert.equal(evaluateSpreadsheet(st,0,3,st.columnAtts[3].derived).value,90);
  }
});
test('remove preflight blocks conflicts atomically and remaps survivors only after confirm',()=>{
  const st=formulaFixture();setSelectedColumns(st,new Set([1,2]));
  open(st);click('remove-selected-cols');assert.match($('.command-confirm').textContent,/total/);assert.ok($('.confirm').hidden);$('.cancel').click();
  assert.equal(st.relation.log,undefined);assert.equal(st.columnNames.length,4);
  st.relation.columns.total.showhide={conditions_and:[{column:'group'}]};
  assert.ok(removalPlan(st,[2]).conflicts.length);delete st.relation.columns.total.showhide;
  getFilters(st)[1]={type:'values',values:[10]};
  open(st,0);click('remove-column');$('.cancel').click();assert.equal(st.columnNames.length,4);
  setSelectedColumns(st,new Set([0,2]));open(st);click('remove-selected-cols');$('.confirm').click();
  assert.deepEqual(st.columnNames,['amount','total']);
  assert.deepEqual(getFilters(st)[0].values,[10]);
  assert.equal(st.relation.columns.total.derived.formula,'=$A$1+L1C1+L[0]C[-1]');
  assert.equal(st.columnAtts[1].derived.formula,st.relation.columns.total.derived.formula);
  assert.deepEqual(st.relation.items[0],[10,null]);
});

test('removal detects ranges, rule actions and overrides without rewriting strings or foreign cells',()=>{
  const st=formulaFixture();
  const d=st.relation.columns.total.derived;
  d.formula='=SUM(A1:C1)';
  d.options={record_overrides:{version:1,entries:{1:{attribute:'total',formula:'=group'}}}};
  st.relation.columns.amount={attribute_kind:['int'],setvalue:[{actions:[{target:'group',action:'clear'}]}]};
  const blocked=removalPlan(st,[2]);
  for(const text of ['SUM','=group','setvalue']) assert.ok(blocked.conflicts.some(c=>c.includes(text)));
  assert.equal(blocked.commit(),false);
  assert.deepEqual(st.columnNames,['id','amount','group','total']);
  d.formula='=IF(B1>0,"B1",Other!B1)';
  delete d.options.record_overrides;
  assert.equal(removalPlan(st,[0]).commit(),true);
  assert.equal(d.formula,'=IF(A1>0,"B1",Other!B1)');
});

test('snapshots without IDs follow a row when sorted; format state is isolated by relation',()=>{
  const st=fixture();
  st.columnTypes[0]='int';st.columnNames[0]='code';
  const row=st.relation.items[0];
  applyActiveFilterColor(1,'blue',st);
  row[1]=200;st.relation.items.reverse();
  assert.equal(snapshotEntry(st,row,'amount').color,'blue');
  assert.equal(snapshotEntry(st,[1,200,'b'],'amount'),undefined);
  const a=createRelationState(),b=createRelationState();
  getFormatting(a)[1]=[];assert.equal(getFormatting(b)[1],undefined);
});

test('inserting a bin before a formula source preserves its letter and relative references',()=>{
  const st=formulaFixture();
  st.columnTypes[0]='int';
  const value=()=>evaluateSpreadsheet(st,0,st.columnNames.indexOf('total'),st.relation.columns.total.derived).value;
  assert.equal(value(),90);
  open(st,0);click('apply-binning');
  st.visible=[0,1,2,3,4];
  assert.equal(st.columnNames[1],'id_bin');
  assert.equal(st.columnAtts[4].derived.formula,st.relation.columns.total.derived.formula);
  assert.equal(value(),90);
});
