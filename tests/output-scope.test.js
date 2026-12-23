import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveOutputScopes } from '../client/src/views/selection-scope.js';

test('output respects sorted results before pagination, hidden marks, origin and empty scopes', () => {
  const items = [11,22,33,44,55,66].map(id => [id]);
  const uiState = { sortedIndices:[4,2,2,1,-1,9], pageSize:1, currentPage:2, selectedRows:new Set([5,2,99,1.5]), highlightedRow:1 };
  const st = {relation:{items}, rel_options:{uiState}};
  const scopes = resolveOutputScopes(st);
  assert.deepEqual(Object.values(scopes).map(indices => indices.map(i=>items[i][0])), [[11,22,33,44,55,66],[55,33,22],[33,66],[22]]);
  assert.deepEqual(resolveOutputScopes(st,0).selected,[0]);
  uiState.sortedIndices=[];
  uiState.selectedRows.clear();
  assert.deepEqual(resolveOutputScopes(st,99), {all:[0,1,2,3,4,5],results:[],checked:[],selected:[]});
  assert.deepEqual(scopes.checked,[2,5]);
});

import { JSDOM } from 'jsdom';
import { getExportItems, exportToCSV, showExportDialog } from '../client/src/data/export.js';
import { parseCSV } from '../client/src/data/parsers.js';
import { showImportDialog, importRowsIntoRelation } from '../client/src/data/import.js';
import { showRowPaperFormDialog, setRowOpsDeps } from '../client/src/ui/row-operations.js';
import { getAtt } from '../client/src/core/column-introspection.js';
import { showFeedbackDialog, setFeedbackDeps } from '../client/src/ui/feedback-dialog.js';

const q = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
function setup(ctx) {
  const dom = new JSDOM('<!doctype html><body>');
  const frames = [];
  const globals = {
    window:dom.window, document:dom.window.document, t:k=>k, tf:k=>k,
    requestAnimationFrame: fn => frames.push(fn),
    fetch: async () => ({ json:async () => ({}) }),
  };
  const original = Object.fromEntries(Object.keys(globals).map(k=>[k,globalThis[k]]));
  Object.assign(globalThis, globals);
  ctx.after(() => {
    dom.window.close();
    setRowOpsDeps({});
    setFeedbackDeps({});
    for (const [key,value] of Object.entries(original)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  });
  window.t = t;
  window.tf = tf;
  const writes = [];
  window._rb = { showToast(){}, renderTable(){ writes.push('render'); }, logOperation(){ writes.push('log'); },
    createVirtualRecord(){ writes.push('join'); }, syncCounterpartAssociation(){ writes.push('sync'); } };
  setRowOpsDeps({getAtt});
  const columns = { ID:'id', codigo:'string', nota:'textarea', quantidade:{attribute_kind:['int']}, ativo:'boolean' };
  const items = Array.from({length:6}, (_,i) => [String(i+1), i===2 ? '0012' : 'x'+i, `Ação, "${i}";\r\nlinha\nfim`, i+3, i%2===0]);
  const st = { relation:{name:'Origem',columns,items}, columnNames:Object.keys(columns), columnTypes:['id','string','textarea','int','boolean'], columnAtts:Object.values(columns),
    rel_options:{single_item_mode:'dialog',uiState:{sortedIndices:[4,2,0],selectedRows:new Set([2,5]),highlightedRow:1,pageSize:1,currentPage:2}} };
  return {st,writes,paint:()=>frames.splice(0).forEach(fn=>fn())};
}

async function upload(st, csv) {
  showImportDialog(st);
  const file = {name:'dados.csv',size:csv.length,text:async()=>csv};
  const input = q('.import-file-input');
  Object.defineProperty(input,'files',{value:[file]});
  input.dispatchEvent(new window.Event('change'));
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.ok(q('.import-preview-table'));
}

test('export and paper review exact sets, disable empty targets, and wait for last layout', ctx => {
  const {st,paint} = setup(ctx);
  for (const [scope, ids] of Object.entries({all:['1','2','3','4','5','6'],results:['5','3','1'],checked:['3','6'],selected:['2']})) {
    assert.deepEqual(getExportItems(st,scope).items.map(row=>row[0]),ids);
  }
  st.rel_options.paper_form = {fields:['nota','codigo']};
  showRowPaperFormDialog(st,0);
  assert.deepEqual(all('.paper-scope option').slice(0,4).map(o=>o.textContent.slice(-3)),['(6)','(3)','(2)','(1)']);
  paint();
  assert.match(q('.paper-form-title').textContent,/ID 1$/);
  const select = key => {
    q('.paper-scope').value=key;
    q('.paper-scope').dispatchEvent(new window.Event('change'));
    assert.equal(q('.print-form').disabled,true);
  };
  st.rel_options.uiState.selectedRows.clear();
  select('results'); select('checked'); paint();
  assert.equal(q('.print-form').disabled,false);
  assert.deepEqual(all('.paper-form-title').map(h=>h.textContent),['Origem · ID 3','Origem · ID 6']);
  assert.match(q('.paper-form-page').textContent,/0012/);
  assert.deepEqual(all('.paper-form-label').map(l=>l.textContent),['nota','codigo','nota','codigo']);
  select('blank'); paint();
  assert.doesNotMatch(q('.paper-form-page').textContent,/0012/);
  assert.match(q('.paper-count').textContent,/records: 0 .*pages: 1/);
  st.rel_options.uiState.sortedIndices=[];
  st.rel_options.uiState.highlightedRow=null;
  showExportDialog(st);
  assert.deepEqual(all('[name=export-scope]').map(o=>o.disabled),[false,true,true,true]);
  for (const key of ['results','checked','selected']) assert.deepEqual(getExportItems(st,key).items,[]);
});

test('CSV preserves quoted headers, embedded newlines and typed values in an empty destination', async ctx => {
  const {st,writes} = setup(ctx);
  const before=structuredClone(st.relation);
  const {items,columnNames}=getExportItems(st,'checked');
  const csv=exportToCSV(items,columnNames);
  const [table]=parseCSV(csv);
  assert.deepEqual(parseCSV('\uFEFF"a;;;",b\r\n"x, ""ç""\r\ny",0012\r\n')[0],{name:'CSV',headers:['a;;;','b'],rows:[['x, "ç"\r\ny','0012']]});
  const copy=structuredClone(st);
  copy.relation.items=[];
  copy.relation.name='Cópia';
  await upload(copy,csv);
  assert.match(q('.import-confirm').textContent,/Cópia/);
  assert.equal(q('.import-confirm').disabled,true);
  const strRadio = q('[data-testid="radio-import-id-contract-string"]');
  assert.ok(strRadio && !strRadio.checked);
  strRadio.checked = true;
  strRadio.dispatchEvent(new window.Event('change'));
  assert.equal(q('.import-confirm').disabled,false);
  assert.match(q('.import-preview-table').textContent,/"0012" → "0012"/);
  assert.match(q('.import-preview-table').textContent,/"5" → 5/);
  assert.match(q('.import-preview-table').textContent,/"true" → true/);
  assert.deepEqual(writes,[]);
  q('.import-confirm').click();
  assert.deepEqual(copy.relation.items,[before.items[2],before.items[5]]);
  assert.deepEqual(writes,['log','render']);
  copy.relation.items=[];
  importRowsIntoRelation(copy,table,table.headers.map((value,srcIdx)=>({srcIdx,destSelect:{value}})),{idContract:'string'});
  assert.deepEqual(copy.relation.items,items);
  assert.deepEqual(st.relation,before);
});

test('changing mapping revalidates, cancel and stale destination never write', async ctx => {
  const {st,writes}=setup(ctx);
  const before=structuredClone(st.relation);
  const csv='codigo,extra\n0012,abc';
  await upload(st,csv);
  assert.match(q('.import-preview-table-wrap').textContent,/unknown_headers: extra .*invalid_rows: 0/);
  const mapping=all('.import-mapping-dest')[1];
  mapping.value='quantidade';
  mapping.dispatchEvent(new window.Event('change'));
  assert.match(q('.import-preview-table-wrap').textContent,/invalid_rows: 1/);
  q('.import-cancel').click();
  assert.deepEqual(st.relation,before);
  window._rb.isVirtualRelation=()=>true;
  await upload(st,csv);
  q('.import-cancel').click();
  window._rb.isVirtualRelation=()=>false;
  await upload(st,csv);
  st.relation=structuredClone(before);
  q('.import-confirm').click();
  assert.deepEqual(st.relation,before);
  assert.deepEqual(writes,[]);
});

test('feedback reviews every attachment, cancels without sending and confirms the reviewed snapshot once', async ctx => {
  const {st}=setup(ctx);
  const sent=[];
  window.currentUser='Utilizador';
  setFeedbackDeps({saveFeedback:async item=>sent.push(item)});
  for (const cancel of [true,false]) {
    showFeedbackDialog(null,st);
    q('.feedback-content').value='Texto';
    q('.feedback-submit').click();
    q('.feedback-back').click();
    assert.equal(q('.feedback-content').value,'Texto');
    q('.feedback-type').value='praise';
    q('.feedback-content').value='Novo <texto>';
    q('.feedback-submit').click();
    const details=all('.feedback-dialog dd').map(el=>el.textContent);
    assert.match(details[0],/praise/);
    assert.deepEqual(details.slice(1,4),['Novo <texto>','Utilizador','Origem / table']);
    assert.ok(Number.isFinite(Date.parse(details[4])));
    assert.deepEqual(sent,[]);
    if(cancel) { all('.feedback-cancel')[1].click(); continue; }
    q('.feedback-content').value='not reviewed';
    const confirm=q('.feedback-confirm');
    confirm.click(); confirm.click(); await Promise.resolve();
    assert.deepEqual(sent,[{username:'Utilizador',type:'praise',content:'Novo <texto>',context:'Origem / table',dateTime:details[4]}]);
  }
});

test('export uses reviewed marks, never a replacement at the same index', async ctx => {
  const {st}=setup(ctx);
  const blobs=[];
  ctx.mock.method(URL,'createObjectURL',blob=>{ blobs.push(blob); return 'blob:test'; });
  ctx.mock.method(window.HTMLAnchorElement.prototype,'click',()=>{});
  showExportDialog(st);
  q('input[name=export-scope][value=checked]').click();
  st.rel_options.uiState.selectedRows=new Set([0]);
  q('.export-confirm').click();
  assert.deepEqual(parseCSV(await blobs[0].text())[0].rows.map(r=>r[0]),['3','6']);
  showExportDialog(st);
  q('input[name=export-scope][value=checked]').click();
  st.relation.items.reverse();
  q('.export-confirm').click();
  assert.equal(blobs.length,1);
});

test('paper counts sheets separately, excludes hidden fields and supports empty selections', ctx => {
  const {st,paint}=setup(ctx);
  st.columnAtts[1]={visible_in_view:false};
  st.rel_options.uiState.sortedIndices=[];
  st.rel_options.uiState.selectedRows.clear();
  showRowPaperFormDialog(st,2);
  assert.deepEqual(all('.paper-scope option').map(o=>o.disabled),[false,true,true,false,false]);
  for (const block of all('.paper-form-field')) block.getBoundingClientRect=()=>({height:550});
  paint();
  assert.equal(all('.paper-form-page').length,3);
  assert.match(q('.paper-count').textContent,/records: 1 .*pages: 3/);
  assert.doesNotMatch(q('.paper-form-pages').textContent,/0012/);
});

test('Portuguese integer grouping and exported decimal dots remain distinct', ctx => {
  const {st}=setup(ctx);
  window.decimalSeparator=',';
  st.relation={columns:{n:'int',price:'float'},items:[]};
  st.columnAtts=['int','float'];
  const mapping=['n','price'].map((value,srcIdx)=>({srcIdx,destSelect:{value}}));
  importRowsIntoRelation(st,{rows:[['1.000',' 2.25 ']]},mapping);
  assert.deepEqual(st.relation.items,[[1000,2.25]]);
});

test('record sheets include grouped view-only fields, blank forms exclude them', ctx => {
  const {st,paint}=setup(ctx);
  st.columnNames.push('grupo');
  st.columnTypes.push('group');
  st.columnAtts.push({attribute_kind:['group'],group:{dynamic_items:['codigo']}});
  st.columnAtts[1]={in_group:'grupo',visible_in_new:false,visible_in_view:true};
  showRowPaperFormDialog(st,2);
  paint();
  assert.match(q('.paper-form-section').textContent,/0012/);
  q('.paper-scope').value='blank';
  q('.paper-scope').dispatchEvent(new window.Event('change'));
  paint();
  assert.doesNotMatch(q('.paper-form-section').textContent,/codigo/);
});

const csvHeaders = ['Código', 'Nota'];
const csvRows = [['0012', 'Primeira\nSegunda'], ['0030', 'Maçã']];

test('CSV case 35: export and read two text records without splitting the note', () => {
  const csv = exportToCSV(csvRows, csvHeaders);
  assert.equal(csv, 'Código;Nota\n0012;"Primeira\nSegunda"\n0030;Maçã');
  assert.deepEqual(parseCSV(csv), [{name: 'CSV', headers: csvHeaders, rows: csvRows}]);
  assert.deepEqual(parseCSV('\uFEFF \r\n\t\r'), []);
});

for (const eol of ['\n', '\r\n', '\r']) {
  test(`CSV preserves ${JSON.stringify(eol)} and counts physical lines before rejection`, () => {
    const headers = [`Código, "A"${eol},,`, 'Nota', 'Fim'];
    const rows = [['0012', `a${eol}${eol}b`, ''], ['0030', '\uFEFFMaçã', '']];
    const csv = '\uFEFF' + eol + exportToCSV(rows, headers);
    assert.deepEqual(parseCSV(csv), [{name: 'CSV', headers, rows}]);
    assert.throws(() => parseCSV(csv + eol + `"0040";"aberta${eol}""fim""`), /linha 8\./);
  });
}

test('CSV separator comes only from the logical header unless forced', () => {
  assert.deepEqual(parseCSV('"a;"";"";",b,\r1,;;,')[0], {
    name: 'CSV', headers: ['a;";";', 'b', ''], rows: [['1', ';;', '']],
  });
  assert.deepEqual(parseCSV('a,b,c\tb\r\t', '\t')[0], {
    name: 'CSV', headers: ['a,b,c', 'b'], rows: [['', '']],
  });
  assert.deepEqual(parseCSV('a|b\r1|2')[0].rows, [['1','2']]);
});

test('CSV dialog: incomplete replacement clears preview and cannot commit any row', async ctx => {
  const {writes} = setup(ctx);
  await import('../client/src/relation-translations.js');
  globalThis.t = window.t;
  globalThis.tf = window.tf;
  const errors = [];
  window._rb.showToast = (msg, type) => errors.push({msg,type});
  const columns = {Código:'string', Nota:'string'};
  const copy = {relation:{name:'Cópia', columns, items:[]}, columnNames:csvHeaders,
    columnTypes:Object.values(columns), columnAtts:Object.values(columns)};
  const csv = exportToCSV(csvRows, csvHeaders);
  await upload(copy, csv);
  assert.equal(q('.import-preview-table tbody').rows.length, 2);
  const confirm = q('.import-confirm');
  assert.equal(confirm.disabled, false);
  const drop = async text => {
    const event = new window.Event('drop');
    event.dataTransfer = {files:[{name:'dados.csv',size:text.length,text:async()=>text}]};
    q('.import-dropzone').dispatchEvent(event);
    await new Promise(resolve => setTimeout(resolve, 0));
  };
  await drop(csv + '\r\n0040;"aberta\r\nfim');
  assert.deepEqual(errors, [{msg:'CSV: aspas por fechar no campo iniciado na linha 5.', type:'error'}]);
  assert.equal(q('.import-preview-table'), null);
  assert.equal(confirm.disabled, true);
  confirm.click();
  assert.deepEqual(copy.relation.items, []);
  assert.deepEqual(writes, []);
  await drop(csv);
  confirm.click();
  assert.deepEqual(copy.relation.items, csvRows);
});
