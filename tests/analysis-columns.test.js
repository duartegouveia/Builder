import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { snapshotGlobals, restoreGlobalsAfter } from './helpers/test-isolation.js';
import { analysisColumns, completeCases } from '../client/src/core/analysis-columns.js';
import { getSortedIndices, setSortedIndices, getUiState } from '../client/src/core/state.js';
import { getAtt, resolveColumnKind } from '../client/src/core/column-introspection.js';
import { setDerivedDeps, resolveDerivedCell } from '../client/src/core/derived.js';
import { setSpreadsheetEngineDeps, evaluateSpreadsheet } from '../client/src/core/spreadsheet-engine.js';
import { initCorrelationConfig, calculateCorrelation, analyzeAllPairs } from '../client/src/views/correlation.js';
import { initMatrixView, initMultivariateView, setMatrixDeps, matrixToNumeric } from '../client/src/views/matrix.js';
import { mvGetNumericData, setMathAnalysisDeps, runMultivariate } from '../client/src/core/math-analysis.js';
import { escapeHtml } from '../client/src/core/utils.js';

const snapshot = snapshotGlobals();
const dom = new JSDOM('', {url:'https://example.org/'});
globalThis.window = dom.window;
globalThis.document = window.document;
globalThis.requestAnimationFrame = () => 0;
await import('../client/src/relation-translations.js');
window.currentLang = 'en';
const deps = {getAtt, getSortedIndices, getUiState, escapeHtml, runMultivariate, t:window.t};
setMatrixDeps(deps);
setMathAnalysisDeps(deps);
setDerivedDeps({getAtt, evaluateSpreadsheet, all_entities:{}});
setSpreadsheetEngineDeps({ getSortedIndices, getVisibleColumnIndices: st => st.columnNames.map((_,i)=>i),
  getGroupByColumns: () => [], resolveDerivedCell, getAllEntities: () => ({}) });
const q = s => document.querySelector(s);
const methods = 'auto pearson spearman kendall phi pointbiserial cramers eta mutual_info distance_corr polyserial polychoric tetrachoric biserial rank_biserial somers_d gamma lambda tau_c uncertainty hoeffding blomqvist chatterjee cosine_sim jaccard'.split(' ');
const options = names => names.map(id=>`<option>${id}</option>`).join('');
const formula = {attribute_kind:['derived'],derived:{mode:'spreadsheet',type:'number',formula:'=preco*2'}};
const reference = [12.5,20,30,40,50,60].map((x,i)=>[x,null,[6,23,6,23,23,23][i]]);
function mount(columns={preco:'number',dobro:formula,iva:'int'},items=reference) {
  document.body.innerHTML=`<div class="view-analysis">
    <div class="analysis-pairwise"><select class="corr-col-x"></select><select class="corr-col-y"></select>
      <select class="corr-method">${options(methods)}</select><div class="correlation-result"></div></div>
    <div class="analysis-matrix"><select class="matrix-method-select"><option>pearson</option></select>
      <button class="btn-calculate-matrix"></button><div class="matrix-result"></div></div>
    <div class="analysis-multivariate"><div class="multivariate-config"><select class="multivariate-method-select">${options(['pca','factor','canonical','manova'])}</select>
      <div class="mv-col-checkboxes"></div></div><button class="btn-run-multivariate"></button><div class="multivariate-result"></div></div></div>`;
  const st={container:document.body,relation:{columns,items}, columnNames:Object.keys(columns),
    columnTypes:Object.values(columns).map(resolveColumnKind), columnAtts:Object.values(columns),rel_options:{}};
  setSortedIndices(st,items.map((_,i)=>i));
  initCorrelationConfig(st); initMatrixView(st); initMultivariateView(st);
  return st;
}
function choose(selector,value) {
  q(selector).value = value;
  q(selector).dispatchEvent(new window.Event('change'));
}
function pair(st,y,method='pearson',x=0) {
  choose('.corr-col-x',x);choose('.corr-col-y',y);choose('.corr-method',method);
  return calculateCorrelation(st);
}
function matrix(st) {
  q('.btn-calculate-matrix').click();
  return getUiState(st).analysisResult;
}

test('real spreadsheet formula and VAT match Pearson in pairs, accordion and matrix',()=>{
  const st=mount();
  assert.match(q('.corr-col-x').textContent,/preco \(numeric\).*dobro \(numeric\)/);
  assert.match(q('.analysis-matrix .analysis-minimum').textContent,/2/);
  for(const [j,expected] of [[1,'1.0000'],[2,'0.6077']]) {
    const r=pair(st,j);
    assert.equal(r.n,6);assert.equal(r.value.toFixed(4),expected);
    assert.match(q('.correlation-result').textContent,/Normality inconclusive/);
    assert.equal(q('.correlation-value').textContent,expected);
    const m=matrix(st);
    assert.equal(m.samples[0][j].n,6);assert.equal(m.matrix[0][j],r.value);
    assert.ok(q('.matrix-heatmap tbody tr').children[j+1].textContent.includes(expected+'n = 6'));
  }
  analyzeAllPairs(st);
  assert.equal(getUiState(st).analysisResult.results.length,3);
  q('.corr-accordion-header').click();
  assert.equal(q('.pair-detail-content .correlation-value').textContent,'1.0000');
  assert.equal(pair(st,1,'auto').method,'kendall');
  assert.ok(reference.every(row=>row[1]===null));
});

test('filtered original indices, excluded once, constant diagonal, insufficient and true zero',()=>{
  const st=mount({a:'decimal',b:'number',c:'int',d:'float'},[[null,' ',1,1],[-1,1,2,null],[0,{value:0},2,null],[1,1,2,1],[9,9,9,9],[Infinity,NaN,2,null]]);
  setSortedIndices(st,[3,2,1,0,5]);
  const r=pair(st,1);
  assert.equal(r.value,0);assert.equal(r.n,3);assert.equal(r.excluded,2);
  assert.deepEqual(r.reasons,{missing:1,invalid:1});
  assert.match(q('.correlation-result').textContent,/Excluded rows: 2/);
  assert.equal(pair(st,2).issue,'relation.analysis.no_variation');
  assert.equal(pair(st,3).issue,'relation.analysis.not_enough_data');
  setSortedIndices(st,[3,2,1,5]);
  const m=matrix(st);
  assert.equal(m.matrix[0][1],0);assert.equal(m.matrix[2][2],null);assert.equal(m.matrix[3][3],null);
  assert.equal(m.samples[0][1].excluded,1);assert.equal(m.samples[0][3].n,1);
  assert.match(q('.matrix-result').textContent,/Undefined: no variation/);
  assert.match(q('.matrix-result').textContent,/Not enough data/);
  assert.deepEqual(mvGetNumericData(st).rows,[[1,1,2,1]]);
});

test('counts, malformed objects, strict numeric aliases, temporal labels, and lookup after a failed row',()=>{
  const st=mount({parent:'relation',childs:'childs',date:'date',clock:'time',stamp:'datetime',text:'email'},[[[],{items:[1,2]}],[{},[]],[null,{items:'oops'}]]);
  const cols=analysisColumns(st);
  assert.equal(cols.filter(c=>c.effectiveType==='temporal').length,3);
  assert.match(q('.corr-col-x').textContent,/parent \(Item count\).*childs \(Item count\)/);
  assert.match(q('.mv-col-checkboxes').textContent,/Item count/);
  assert.deepEqual(completeCases([0,1,2],cols.slice(0,2)).rows,[[0,2]]);
  assert.equal(cols[1].read(1).value,0);
  for(const type of ['number','decimal','int','float']) {
    for(const v of [null,undefined,'',' ',NaN,Infinity,'1bad',{},[],{value:null}]) assert.equal(matrixToNumeric(v,type),null);
    assert.equal(matrixToNumeric('0',type),0);
  }
  const [lookup]=analysisColumns(st,{isDerivedColumn:(_,i)=>i===0,resolveDerivedCell:(_,i)=>i===0?{type:'string',error:'failed'}:{type:'decimal',value:'0'}});
  assert.equal(lookup.effectiveType,'numeric');assert.equal(lookup.read(0).reason,'error');assert.equal(lookup.read(1).value,0);
});

test('method limits, translated unique categories, and every manual route',()=>{
  const st=mount({preco:'number',dobro:formula,iva:'int',flag:'boolean',other:'boolean',cat:'string'},reference.map((r,i)=>[...r,!!(i%2),i<3,'key'+i]));
  choose('.corr-method','hoeffding');assert.match(q('.analysis-minimum').textContent,/≥ 5/);
  for(const method of methods) {
    const [x,y]=({phi:[3,4],tetrachoric:[3,4],pointbiserial:[3,1],biserial:[3,1],rank_biserial:[3,1],eta:[5,1],polyserial:[2,1],polychoric:[2,2]})[method]||[0,1];
    const r=pair(st,y,method,x);
    assert.ok(Number.isFinite(r.value),method);assert.equal(r.n,6);
  }
  for(const lang of ['en','pt','es','de','it','fr']) {
    window.currentLang=lang;
    for(const method of ['lambda','eta','cramers']) {
      assert.equal(pair(st,5,method).unique,true);
      assert.equal(q('.correlation-warning').textContent,window.t('relation.analysis.unique_categories'));
      assert.doesNotMatch(q('.correlation-result').textContent,/predictive association|predicting Y/);
    }
  }
  window.currentLang='en';
});

test('complete cases in PCA, factor, canonical sets and MANOVA with a calculated grouping',()=>{
  const group={attribute_kind:['derived'],derived:{type:'string',mode:'function',fn:'return ctx.record.preco < 35 ? "a" : "b";'}};
  const st=mount({preco:'number',dobro:formula,iva:'decimal',group},reference.map((r,i)=>[r[0],null,i===0?null:r[2],null]));
  setSortedIndices(st,[5,4,3,2,1,0]);
  assert.deepEqual(mvGetNumericData(st).rows[0],[60,120,23]);
  for(const method of ['pca','factor','canonical','manova']) {
    choose('.multivariate-method-select',method);
    if(method==='canonical') { choose('.canonical-x-select',0); choose('.canonical-y-select',1); }
    if(method==='manova') q('.mv-col-cb').checked=false;
    runMultivariate(st);
    const r=getUiState(st).analysisResult;
    assert.equal(r.type,method);assert.equal(r.n,method==='canonical'?6:5);
    if(method==='canonical') assert.ok(Math.abs(r.canonCorrs[0]-1)<1e-10);
    if(method==='manova') {assert.deepEqual(r.variables,['dobro','iva']);assert.deepEqual(r.groups,['b','a']);}
  }
});
test('declared type survives a first-row formula error and complete pairs use original row indices',()=>{
  const derived = {attribute_kind:['derived'],derived:{mode:'function',type:'decimal',
    fn:'if (ctx.record.preco < 0) throw new Error("negative"); return ctx.record.preco*2;'}};
  const st=mount({preco:'float',dobro:derived},[[-1,null],[0,null],[7,null],[4,null]]);
  setSortedIndices(st,[2,0,1]);
  const r=pair(st,1);
  assert.equal(r.n,2);assert.equal(r.value,1);assert.deepEqual(r.reasons,{error:1});
  assert.match(q('.correlation-result').textContent,/calculation or lookup error: 1/);
  assert.deepEqual(mvGetNumericData(st).rows,[[7,14],[0,0]]);
  const m=matrix(st);
  assert.equal(m.samples[0][0].n,3);assert.equal(m.samples[0][1].n,2);
  assert.equal(m.samples[1][0].excluded,1);assert.equal(m.matrix[1][0],1);
  for(const method of ['chatterjee','hoeffding']) {
    const insufficient=pair(st,1,method);
    assert.equal(insufficient.issue,'relation.analysis.not_enough_data');
    assert.equal(insufficient.value,null);
  }
});

test('link counts pair empty lists as zero but reject absent or malformed containers',()=>{
  const st=mount({parent:{attribute_kind:['association']},childs:'relation'},
    [[[],{items:[]}],[[1],{items:[[1],[2]]}],[null,{}],[{items:42},[]]]);
  const r=pair(st,1);
  assert.equal(r.n,2);assert.equal(r.value,1);assert.deepEqual(r.reasons,{missing:1,invalid:1});
  assert.equal(matrix(st).matrix[0][1],1);
  assert.deepEqual(mvGetNumericData(st).rows,[[0,0],[1,2]]);
  assert.doesNotMatch(q('.view-analysis').textContent,/\[object Object\]/);
});
restoreGlobalsAfter(snapshot);
