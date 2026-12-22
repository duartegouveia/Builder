import { JSDOM } from 'jsdom';
import { previewSavedSnapshot } from '../client/src/views/saved-preview.js';
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  setSavedDeps, initSavedView, undoSavedSnapshot,
  computeSnapshotMeta,
  createSavedSnapshot,
  createSavedSnapshotMulti,
  restoreSavedSnapshot,
} from '../client/src/views/saved.js';

beforeEach(() => {
  global.window = { currentLang: 'pt', t: (k) => k, tf: (k) => k };
});

/** Minimal relation state with 3 rows, 2 columns and a 2-op log. */
function makeSt() {
  return {
    rel_options: { general_view_options: ['Table', 'Cards'] },
    relation: {
      name: 'R',
      columns: { id: { type: 'int' }, name: { type: 'string' } },
      items: [
        [1, 'Ann'],
        [2, 'Bob'],
        [3, 'Cleo'],
      ],
      log: [{ op: 'set' }, { op: 'set' }],
    },
    container: null,
  };
}

/** Installs no-op deps plus a toast collector and returns the collected list. */
function withToastDeps() {
  const toasts = [];
  setSavedDeps({
    showToast: (msg, sev) => toasts.push({ msg, sev }),
    applyFilters() {},
    applySorting() {},
    switchView() {},
  });
  return toasts;
}

test('computeSnapshotMeta counts rows, columns and log ops from a full snapshot', () => {
  const meta = computeSnapshotMeta({
    items: [[1], [2], [3]],
    columns: { a: {}, b: {} },
    log: [{}, {}, {}, {}],
  });
  assert.deepEqual(meta, { rowCount: 3, colCount: 2, logCount: 4 });
});

test('computeSnapshotMeta returns zeros for null / empty / partial snapshots', () => {
  assert.deepEqual(computeSnapshotMeta(null), { rowCount: 0, colCount: 0, logCount: 0 });
  assert.deepEqual(computeSnapshotMeta({}), { rowCount: 0, colCount: 0, logCount: 0 });
  // A format-only snapshot has columns but no records / log.
  assert.deepEqual(
    computeSnapshotMeta({ columns: { a: {}, b: {}, c: {} } }),
    { rowCount: 0, colCount: 3, logCount: 0 },
  );
});

test('createSavedSnapshotMulti deep-clones records so the snapshot is isolated from live edits', () => {
  const st = makeSt();
  const snap = createSavedSnapshotMulti(st, { records: true });

  // Editing the live relation after saving must not leak into the snapshot…
  st.relation.items[0][1] = 'CHANGED';
  st.relation.items.push([99, 'New']);
  assert.equal(snap.items[0][1], 'Ann', 'snapshot must not see live mutations');
  assert.equal(snap.items.length, 3, 'snapshot row count is frozen at save time');

  // …and editing the snapshot must not leak back into the live relation.
  snap.items[1][1] = 'X';
  assert.equal(st.relation.items[1][1], 'Bob', 'live data must not see snapshot mutations');
});

test('createSavedSnapshotMulti format-only captures columns + uiState but no records / log', () => {
  const st = makeSt();
  const snap = createSavedSnapshotMulti(st, { format: true });

  assert.ok(snap.columns, 'format snapshot has columns');
  assert.ok(snap.uiState, 'format snapshot has uiState');
  assert.equal(snap.items, undefined, 'format snapshot has no records');
  assert.equal(snap.log, undefined, 'format snapshot has no log');

  const meta = computeSnapshotMeta(snap);
  assert.equal(meta.rowCount, 0);
  assert.equal(meta.colCount, 2);
  assert.equal(meta.logCount, 0);
});

test('restoreSavedSnapshot reports a format-only restore as an info toast (no stale warning)', () => {
  const toasts = withToastDeps();

  const st = makeSt();
  const snap = createSavedSnapshotMulti(st, { format: true });
  restoreSavedSnapshot(st, {
    data: JSON.stringify(snap),
    includes: { format: true },
    datetime: new Date().toISOString(),
  });

  assert.ok(!toasts.some((x) => x.sev === 'warning'), 'format-only restore must not warn about stale data');
  const info = toasts.find((x) => x.sev === 'info');
  assert.ok(info && info.msg === 'relation.toast.format_restored', 'format restore should emit the format-applied info toast');
});

test('restoreSavedSnapshot replaces live items with an isolated copy of the snapshot', () => {
  withToastDeps();

  const st = makeSt();
  const snap = createSavedSnapshotMulti(st, { records: true });
  // The user keeps editing after the snapshot was taken.
  st.relation.items = [[5, 'Zoe']];

  restoreSavedSnapshot(st, {
    data: JSON.stringify(snap),
    includes: { records: true },
    datetime: new Date().toISOString(),
  });

  assert.equal(st.relation.items.length, 3, 'records restore brings back the 3 snapshotted rows');
  assert.equal(st.relation.items[0][1], 'Ann');
  // The restored data is an isolated clone — mutating it must not touch the snapshot.
  st.relation.items[0][1] = 'edited';
  assert.equal(snap.items[0][1], 'Ann', 'restored rows must be a clone, not the snapshot array');
});

test('legacy both: unknown version, compare by ID and nested content, no late warning', () => {
  const toasts = withToastDeps();
  const st = makeSt();
  st.relation.items[0][1] = { a: 1, b: [2] };
  const snap = createSavedSnapshot(st, 'both');
  delete snap.schema;
  const entry = { type: 'both', data: JSON.stringify(snap) };
  st.relation.items = [[3,'changed'], [1,{ b:[2], a:1 }], [8,'new']];
  const before = structuredClone(st);
  const plan = previewSavedSnapshot(st, entry);
  assert.deepEqual(st, before);
  assert.equal(plan.version, undefined);
  assert.deepEqual(plan.diff, { restore:[2], change:[3], remove:[8] });
  assert.equal(restoreSavedSnapshot(st, entry), null);
  assert.deepEqual(st.relation.items, snap.items);
  assert.ok(!toasts.some(x => x.sev === 'warning'));
  assert.equal(undoSavedSnapshot(st), true);
  assert.deepEqual(st.relation.items, before.relation.items);
  assert.equal(undoSavedSnapshot(st), false);
});

test('invalid or incompatible components never partially restore', () => {
  withToastDeps();
  const st = makeSt();
  st.relation.schemaVersion = 3;
  const snapshot = createSavedSnapshot(st, 'all');
  st.relation.log = [];
  for (const [patch, issue] of [
    [{items:[[1,'a'],['1','b']]}, 'ambiguous'], [{items:[[null,'a']]}, 'ambiguous'],
    [{items:[[1]]}, 'incompatible'], [{schema:{...snapshot.schema,version:4}}, 'incompatible'],
    [{columns:{name:'string',id:'int'}}, 'incompatible'], [{log:{}}, 'invalid'],
    [{uiState:{filters:{0:{type:'indices',indices:{}}}}}, 'invalid'], [{items:undefined}, 'invalid']
  ]) {
    const before = structuredClone(st);
    assert.equal(restoreSavedSnapshot(st,{type:'all',data:JSON.stringify({...snapshot,...patch})}), 'relation.saved.' + issue);
    assert.deepEqual(st,before);
  }
  assert.equal(restoreSavedSnapshot(st,{type:'both',data:'{' }), 'relation.saved.invalid');
});

test('format only keeps schema, edits and history, nested options and Set filters are isolated', () => {
  withToastDeps();
  const st = makeSt();
  st.rel_options.uiState = { filters:{0:{type:'indices',indices:new Set([1])}}, formatting:{1:{color:'red'}} };
  const snap = createSavedSnapshot(st,'format');
  st.rel_options.uiState.formatting[1].color = 'blue';
  st.relation.columns.name.title = 'Title';
  st.relation.items.pop();
  st.relation.log.push({op:'delete'});
  const before = structuredClone(st.relation);
  assert.equal(restoreSavedSnapshot(st,{type:'all',includes:{format:true},data:JSON.stringify(snap)}),null);
  assert.deepEqual(st.relation,before);
  assert.deepEqual(st.rel_options.uiState.filters[0].indices,new Set([1]));
  assert.equal(st.rel_options.uiState.formatting[1].color,'red');
  st.relation.items.pop();
  assert.equal(undoSavedSnapshot(st),true);
  assert.equal(st.relation.items.length,1);
  assert.equal(st.rel_options.uiState.formatting[1].color,'blue');
});

test('private snapshot: 6 → 5 → close/cancel → restore → undo; stale preview is blocked', async t => {
  const dom = new JSDOM(`<main><div class="saved-panel"><input class="saved-name-input">
    <input type="checkbox" checked class="saved-chk-records"><button class="btn-save-view"></button>
    <div class="saved-views-list"></div></div></main>`);
  const old = global.document;
  global.document = dom.window.document;
  t.after(() => { global.document = old; dom.window.close(); });
  dom.window.HTMLDialogElement.prototype.showModal = function(){ this.open = true; };
  dom.window.HTMLDialogElement.prototype.close = function(){ this.open = false; this.onclose(); };
  window.currentUser='test';
  window.tf=(key,vars)=>key+vars.count;
  withToastDeps();
  const st = makeSt();
  const q = sel => document.querySelector(sel);
  st.container=q('main');
  st.relation.items.push([4,'D'],[5,'E'],[6,'F']);
  st.rel_options.uiState = { filteredIndices:[0] };
  initSavedView(st);
  q('input').value='Teste';
  q('input').dispatchEvent(new dom.window.Event('input'));
  q('.btn-save-view').click();
  assert.deepEqual(st.relation.saved[0].includes,{format:true,records:true,log:false});
  st.relation.items.pop();
  const before=structuredClone(st.relation);
  const open=()=>q('.btn-restore-saved').click();
  q('.saved-item').dispatchEvent(new dom.window.MouseEvent('dblclick'));
  assert.match(q('dialog').textContent,/5 → 6/);
  assert.match(q('dialog').textContent,/restore_ids: 6/);
  q('dialog .btn-close-detail-panel').click();
  open(); q('dialog .btn-outline').click();
  assert.deepEqual(st.relation,before);
  assert.equal(q('.saved-undo'),null);
  open(); q('dialog .btn-primary').click();
  assert.equal(st.relation.items.length,6);
  q('.saved-undo button').click();
  assert.deepEqual(st.relation,before);
  open(); st.relation.items[0][1]='new'; q('dialog .btn-primary').click();
  assert.equal(q('[role=alert]').textContent,'relation.saved.stale');
  assert.equal(st.relation.items[0][1],'new');
  assert.equal(st.relation.items.length,5);
});

test('views, searches and all respect both scopes, including zero-record snapshots', t => {
  const old = global.document;
  const dom = new JSDOM(`<main><div class="saved-panel">
    ${['you','everyone'].map(s=>`<input type="radio" name="scope" value="${s}" class="saved-scope-radio">`).join('')}
    ${['all','views','searches'].map(s=>`<input type="radio" name="kind" value="${s}" class="saved-kind-radio">`).join('')}
    <div class="saved-views-list"></div></div></main>`);
  global.document = dom.window.document;
  t.after(()=>{ global.document = old; dom.window.close(); });
  window.currentUser='me';
  window.tf=(k,v)=>`${v.count} ${k}`;
  const st=makeSt();
  st.container=document.querySelector('main');
  const entries=[{scope:'you',user:'me'}, {scope:'you',user:'other'}, {scope:'everyone',createdBy:'other'}];
  st.relation.saved=entries.map((e,i)=>({...e,name:'view'+i,type:'records',data:'{"items":[]}',meta:{rowCount:0,colCount:2}}));
  st.rel_options.savedSearches=entries.map((e,i)=>({...e,name:'search'+i,pipeline:[]}));
  initSavedView(st);
  for (const [scope,i] of [['you',0],['everyone',2]]) {
    document.querySelector(`[value=${scope}]`).click();
    for (const [kind,expected] of [['views',['view'+i]],['searches',['search'+i]],['all',['view'+i,'search'+i]]]) {
      document.querySelector(`[value=${kind}]`).click();
      assert.deepEqual([...document.querySelectorAll('.saved-item-name')].map(n=>n.textContent),expected);
      if (kind==='views') assert.match(document.querySelector('.saved-item-meta').textContent,/photo.*0 relation.saved.rows.*2 relation.saved.cols/);
    }
  }
});

test('undo stays per relation and cannot overwrite a subsequent edit', () => {
  withToastDeps();
  const a=makeSt(), b=makeSt();
  for (const st of [a,b]) {
    const data=JSON.stringify(createSavedSnapshot(st,'records'));
    st.relation.items.pop();
    assert.equal(restoreSavedSnapshot(st,{type:'records',data}),null);
  }
  a.relation.items[0][1]='edited';
  assert.equal(undoSavedSnapshot(a),false);
  assert.equal(a.relation.items[0][1],'edited');
  assert.equal(undoSavedSnapshot(b),true);
  assert.equal(b.relation.items.length,2);
});
