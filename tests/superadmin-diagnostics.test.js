import { buildRelOptionsPanel } from '../client/src/views/structure.js';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { DEFAULT_REL_OPTIONS, DEFAULT_ATT } from '../client/src/core/constants.js';
import { buildSuperadminOptionsHtml, handleAlwaysVisibleAction, setAdvancedSearchDeps } from '../client/src/ui/advanced-search.js';
import { initBarControls } from '../client/src/ui/superadmin.js';
import { initJsonPanel, resetJsonPanel, presentRelationJson, toggleJsonPanel } from '../client/src/ui/json-panel.js';
import { setSchemaDeps, bumpRelationRevision, outputRelationState, outputRelationStateFull } from '../client/src/data/schema.js';
import { setRowOpsDeps, showRowCopyDialog, updateRelationFromInput, handleRowOperation } from '../client/src/ui/row-operations.js';
import { setRowSelectionDeps, removeSelectedRows } from '../client/src/views/row-selection.js';
import { getSelectedRows } from '../client/src/core/state.js';
import { setTemplateDeps, showTemplateApplyDialog } from '../client/src/core/templates.js';
import { showImportDialog } from '../client/src/data/import.js';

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

test('JSON panel stays synced with table and counts on copy (2→3), template apply/undo (0→2→0), and import (2→3)', async t => {
  const prevRb = window._rb;
  const prevNode = globalThis.Node;
  const prevT = globalThis.t;
  const prevTf = globalThis.tf;
  globalThis.Node = window.Node;
  globalThis.t = window.t;
  globalThis.tf = window.tf;
  t.after(() => {
    window._rb = prevRb;
    if (prevNode === undefined) delete globalThis.Node;
    else globalThis.Node = prevNode;
    if (prevT === undefined) delete globalThis.t;
    else globalThis.t = prevT;
    if (prevTf === undefined) delete globalThis.tf;
    else globalThis.tf = prevTf;
    document.querySelectorAll('.nested-relation-overlay, .import-dialog-overlay, .confirm-dialog-overlay').forEach(el => el.remove());
  });

  const panel = q('.relation-json-section');
  const field = panel.querySelector('.relation-json');
  const sizeEl = panel.querySelector('.json-size');
  const mount = document.createElement('div');
  mount.innerHTML = '<div class="relation-table-container"><table><tbody></tbody></table><span class="record-count"></span></div>';
  main.replaceChildren(mount);

  const renderGrid = s => {
    const tbody = mount.querySelector('tbody');
    tbody.innerHTML = s.relation.items.map(r => `<tr data-id="${r[0]}"><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
    mount.querySelector('.record-count').textContent = String(s.relation.items.length);
  };

  const notifyRelationMutated = (s, opts = {}) => {
    const rev = bumpRelationRevision(s.relation);
    s.relationRevision = rev;
    if (opts.render !== false) renderGrid(s);
    outputRelationState(s, undefined, rev);
    return rev;
  };

  const makeState = (items, templateItems) => {
    const relOptions = { single_item_mode: 'dialog', show_id: true, show_templates: true, uiState: { currentView: 'table' } };
    const relation = {
      pot: 'relation',
      name: 'Items',
      columns: { id: 'id', label: 'string' },
      rel_options: relOptions,
      items: items.map(r => [...r]),
      log: [],
      ...(templateItems ? { template_items: templateItems } : {})
    };
    return {
      container: mount,
      relation,
      rel_options: relOptions,
      columnNames: ['id', 'label'],
      columnTypes: ['id', 'string'],
      columnAtts: [null, null]
    };
  };

  const assertSynced = (s, expectedCount) => {
    assert.equal(mount.querySelectorAll('tbody tr').length, expectedCount);
    assert.equal(mount.querySelector('.record-count').textContent, String(expectedCount));
    const parsed = JSON.parse(field.value);
    assert.equal(parsed.items.length, expectedCount);
    assert.equal(parseInt(sizeEl.textContent, 10), Buffer.byteLength(field.value));
    assert.equal(panel.dataset.relationRevision, String(s.relationRevision));
  };

  const flush = () => new Promise(resolve => setTimeout(resolve, 0));
  const flushUntil = async (predicate, turns = 40) => {
    for (let i = 0; i < turns; i++) {
      if (predicate()) return true;
      await flush();
    }
    return Boolean(predicate());
  };

  // 1) Copy 2 → 3 with JSON panel open
  const copySt = makeState([['1', 'Alpha'], ['2', 'Beta']]);
  setRowOpsDeps({
    closeAllMenus() {},
    getAtt: () => null,
    getAttFullName: (s, i) => s.columnNames[i],
    getAttDisplayName: (s, i) => s.columnNames[i],
    showToast,
    renderTable: renderGrid,
    outputRelationState,
    notifyRelationMutated,
    getColumnOptions: () => ({}),
    isMultiBehavior: () => false
  });
  resetJsonPanel(copySt.relation);
  toggleJsonPanel(true);
  renderGrid(copySt);
  assert.equal(panel.style.display, 'block');
  assert.equal(JSON.parse(field.value).items.length, 2);

  showRowCopyDialog(copySt, 0);
  await flush();
  const copyBtn = document.querySelector('.generate-copies');
  assert.ok(copyBtn, 'copy dialog button rendered');
  copyBtn.click();
  assertSynced(copySt, 3);
  assert.equal(copySt.relationRevision, 1);

  // 2) Template apply 0 → 2 and undo 2 → 0 with JSON panel open
  const tplSt = makeState([], { starter: [['t1', 'First'], ['t2', 'Second']] });
  const undos = [];
  setTemplateDeps({
    all_entities: { Items: tplSt.relation },
    relationInstances: new Map([[1, tplSt]]),
    resolveColumnKind: kind => kind,
    getNextNegativeId: s => String(-(s.relation.items.length + 1)),
    renderTable: renderGrid,
    notifyRelationMutated,
    showToast: (msg, type, ms, config) => {
      showToast(msg, type, ms, config);
      if (config?.onAction) undos.push(config.onAction);
    }
  });
  resetJsonPanel(tplSt.relation);
  renderGrid(tplSt);
  assert.equal(JSON.parse(field.value).items.length, 0);

  showTemplateApplyDialog(tplSt);
  const confirmTpl = document.querySelector('[data-testid="button-template-apply-confirm"]');
  assert.ok(confirmTpl, 'template apply confirm button rendered');
  confirmTpl.click();
  assertSynced(tplSt, 2);
  assert.equal(tplSt.relationRevision, 1);

  assert.equal(undos.length, 1, 'undo action registered');
  undos[0]();
  assertSynced(tplSt, 0);
  assert.equal(tplSt.relationRevision, 2);

  // 3) Import 2 → 3 with JSON panel open
  const importSt = makeState([['1', 'One'], ['2', 'Two']]);
  window._rb = {
    showToast,
    renderTable: renderGrid,
    notifyRelationMutated,
    logOperation() {},
    isVirtualRelation: () => false,
    all_entities: { Items: importSt.relation }
  };
  resetJsonPanel(importSt.relation);
  renderGrid(importSt);
  assert.equal(JSON.parse(field.value).items.length, 2);

  showImportDialog(importSt);
  const fileInput = document.querySelector('.import-file-input');
  assert.ok(fileInput, 'import file input rendered');
  const jsonPayload = JSON.stringify([{ label: 'Three' }]);
  Object.defineProperty(fileInput, 'files', {
    value: [{ name: 'rows.json', size: jsonPayload.length, text: async () => jsonPayload }],
    configurable: true
  });
  fileInput.dispatchEvent(new window.Event('change'));
  assert.ok(await flushUntil(() => document.querySelector('.import-confirm')), 'import confirm rendered');
  document.querySelector('.import-confirm').click();
  assertSynced(importSt, 3);
  assert.equal(importSt.relationRevision, 1);
});

test('manual JSON draft is preserved on mutations and supports Compare and Reload', () => {
  const panel = q('.relation-json-section');
  const field = panel.querySelector('.relation-json');
  const sizeEl = panel.querySelector('.json-size');
  const notice = q('[data-testid="json-draft-notice"]');
  const compareBtn = q('[data-testid="button-json-draft-compare"]');
  const reloadBtn = q('[data-testid="button-json-draft-reload"]');
  const compareBox = q('[data-testid="json-draft-compare"]');
  const compareDraft = q('[data-testid="json-draft-compare-draft"]');
  const compareCurrent = q('[data-testid="json-draft-compare-current"]');

  const draftSt = {
    relation: {
      pot: 'relation',
      name: 'DraftCheck',
      columns: { id: 'id', label: 'string' },
      items: [['1', 'Alpha'], ['2', 'Beta']],
      log: []
    },
    columnNames: ['id', 'label'],
    columnTypes: ['id', 'string'],
    columnAtts: [null, null]
  };
  const notify = (s, opts = {}) => {
    const rev = bumpRelationRevision(s.relation);
    s.relationRevision = rev;
    outputRelationState(s, undefined, rev);
    return rev;
  };
  setRowOpsDeps({
    getAtt: () => null,
    showToast,
    renderTable() {},
    outputRelationState,
    notifyRelationMutated: notify
  });

  resetJsonPanel(draftSt.relation);
  toggleJsonPanel(true);
  assert.equal(notice.hidden, true);
  assert.equal(compareBox.hidden, true);

  // User edits JSON manually
  const manualDraft = '{"manual":"draft","items":["keep-me"]}';
  field.value = manualDraft;
  field.dispatchEvent(new window.Event('input'));

  // Inline edit mutation occurs on the relation
  const input = document.createElement('input');
  input.dataset.row = '0';
  input.dataset.col = '1';
  input.value = 'Alpha Edited';
  updateRelationFromInput(input, draftSt);

  // Manual draft is preserved and notice is shown
  assert.equal(field.value, manualDraft);
  assert.equal(notice.hidden, false);
  assert.equal(compareBox.hidden, true);

  // Compare shows manual draft vs latest relation JSON without overwriting editor
  compareBtn.click();
  assert.equal(compareBox.hidden, false);
  assert.equal(compareBtn.getAttribute('aria-expanded'), 'true');
  assert.equal(compareDraft.textContent, manualDraft);
  assert.equal(JSON.parse(compareCurrent.textContent).items[0][1], 'Alpha Edited');
  assert.equal(field.value, manualDraft);

  // Another mutation while Compare is open refreshes the current snapshot side
  draftSt.relation.items.push(['3', 'Gamma']);
  notify(draftSt);
  assert.equal(field.value, manualDraft);
  assert.equal(JSON.parse(compareCurrent.textContent).items.length, 3);

  // Reload replaces draft with latest snapshot and clears notice + compare
  reloadBtn.click();
  assert.equal(notice.hidden, true);
  assert.equal(compareBox.hidden, true);
  assert.equal(JSON.parse(field.value).items.length, 3);
  assert.equal(parseInt(sizeEl.textContent, 10), Buffer.byteLength(field.value));
  assert.equal(panel.dataset.relationRevision, String(draftSt.relationRevision));

  // Subsequent automatic mutations resume syncing automatically
  draftSt.relation.items.push(['4', 'Delta']);
  notify(draftSt);
  assert.equal(JSON.parse(field.value).items.length, 4);
  assert.equal(notice.hidden, true);
});

test('delete-selected (row menu) and removeSelectedRows (collective menu) stay synced with JSON panel on cancel, confirm, and undo', t => {
  const prevConfirm = globalThis.confirm;
  t.after(() => {
    globalThis.confirm = prevConfirm;
  });

  const panel = q('.relation-json-section');
  const field = panel.querySelector('.relation-json');
  const sizeEl = panel.querySelector('.json-size');
  const mount = document.createElement('div');
  mount.innerHTML = '<div class="relation-table-container"><table><tbody></tbody></table><span class="record-count"></span></div>';
  main.replaceChildren(mount);

  const renderGrid = s => {
    const tbody = mount.querySelector('tbody');
    tbody.innerHTML = s.relation.items.map(r => `<tr data-id="${r[0]}"><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
    mount.querySelector('.record-count').textContent = String(s.relation.items.length);
  };

  const notify = (s, opts = {}) => {
    const rev = bumpRelationRevision(s.relation);
    s.relationRevision = rev;
    if (opts.render !== false) renderGrid(s);
    outputRelationState(s, undefined, rev);
    return rev;
  };

  const assertTableAndJsonMatch = (s, expectedIds) => {
    const tableIds = [...mount.querySelectorAll('tbody tr')].map(tr => tr.dataset.id);
    assert.deepEqual(tableIds, expectedIds);
    assert.equal(mount.querySelector('.record-count').textContent, String(expectedIds.length));
    const parsed = JSON.parse(field.value);
    assert.equal(parsed.items.length, expectedIds.length);
    assert.deepEqual(parsed.items.map(r => String(r[0])), expectedIds);
    assert.equal(parseInt(sizeEl.textContent, 10), Buffer.byteLength(field.value));
    assert.equal(panel.dataset.relationRevision, String(s.relationRevision || 0));
  };

  const makeState = () => {
    const relOptions = { show_id: true };
    const relation = {
      pot: 'relation',
      name: 'CheckedSync',
      columns: { id: 'id', label: 'string' },
      rel_options: relOptions,
      items: [[1, 'First'], [2, 'Second']],
      log: []
    };
    return {
      container: mount,
      relation,
      rel_options: relOptions,
      columnNames: ['id', 'label'],
      columnTypes: ['id', 'string'],
      columnAtts: [null, null]
    };
  };

  const entries = [
    { name: 'row menu delete-selected', trigger: s => handleRowOperation(s, 0, 'delete-selected') },
    { name: 'collective menu removeSelectedRows', trigger: s => removeSelectedRows(s) },
  ];

  for (const entry of entries) {
    const toasts = [];
    const recordToast = (msg, type, ms, config) => {
      toasts.push({ msg, type, ms, config });
      showToast(msg, type, ms, config);
    };
    const sharedDeps = {
      renderTable: renderGrid,
      outputRelationState,
      notifyRelationMutated: notify,
      showToast: recordToast,
    };
    setRowSelectionDeps(sharedDeps);
    setRowOpsDeps({ closeAllMenus() {}, ...sharedDeps });

    const s = makeState();
    resetJsonPanel(s.relation);
    toggleJsonPanel(true);
    renderGrid(s);
    getSelectedRows(s).add(0);
    getSelectedRows(s).add(1);
    assertTableAndJsonMatch(s, ['1', '2']);
    const beforeCancelJson = field.value;

    // 1) Cancel confirmation: table, selection, and JSON panel remain unchanged
    const confirmMessages = [];
    globalThis.confirm = msg => { confirmMessages.push(msg); return false; };
    entry.trigger(s);
    assert.equal(confirmMessages.length, 1, `${entry.name}: confirm shown`);
    assert.match(confirmMessages[0], /1, 2/, `${entry.name}: confirm lists selected codes`);
    assert.equal(getSelectedRows(s).size, 2, `${entry.name}: selection preserved on cancel`);
    assert.equal(field.value, beforeCancelJson, `${entry.name}: JSON text unchanged on cancel`);
    assertTableAndJsonMatch(s, ['1', '2']);

    // 2) Confirm removal: table and JSON panel both drop to 0 records in sync
    globalThis.confirm = () => true;
    entry.trigger(s);
    assert.equal(getSelectedRows(s).size, 0, `${entry.name}: selection cleared`);
    assertTableAndJsonMatch(s, []);
    assert.equal(s.relationRevision, 1);

    // 3) Undo from toast: restores IDs 1 and 2 in original order and syncs table + JSON panel
    const undoToast = [...toasts].reverse().find(item => typeof item.config?.onAction === 'function');
    assert.ok(undoToast, `${entry.name}: undo toast emitted`);
    undoToast.config.onAction();
    assertTableAndJsonMatch(s, ['1', '2']);
    assert.equal(s.relationRevision, 2);
  }
});

test('delete-selected confirm and undo preserve pending manual draft in JSON panel', t => {
  const prevConfirm = globalThis.confirm;
  t.after(() => {
    globalThis.confirm = prevConfirm;
  });

  const panel = q('.relation-json-section');
  const field = panel.querySelector('.relation-json');
  const notice = q('[data-testid="json-draft-notice"]');
  const compareBtn = q('[data-testid="button-json-draft-compare"]');
  const compareCurrent = q('[data-testid="json-draft-compare-current"]');
  const mount = document.createElement('div');
  mount.innerHTML = '<div class="relation-table-container"><table><tbody></tbody></table><span class="record-count"></span></div>';
  main.replaceChildren(mount);

  const renderGrid = s => {
    const tbody = mount.querySelector('tbody');
    tbody.innerHTML = s.relation.items.map(r => `<tr data-id="${r[0]}"><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
    mount.querySelector('.record-count').textContent = String(s.relation.items.length);
  };
  const notify = (s, opts = {}) => {
    const rev = bumpRelationRevision(s.relation);
    s.relationRevision = rev;
    if (opts.render !== false) renderGrid(s);
    outputRelationState(s, undefined, rev);
    return rev;
  };
  const toasts = [];
  const sharedDeps = {
    renderTable: renderGrid,
    outputRelationState,
    notifyRelationMutated: notify,
    showToast: (msg, type, ms, config) => toasts.push({ msg, type, ms, config }),
  };
  setRowSelectionDeps(sharedDeps);
  setRowOpsDeps({ closeAllMenus() {}, ...sharedDeps });

  const relOptions = { show_id: true };
  const s = {
    container: mount,
    relation: {
      pot: 'relation',
      name: 'ManualDraftDelete',
      columns: { id: 'id', label: 'string' },
      rel_options: relOptions,
      items: [[1, 'Alpha'], [2, 'Beta']],
      log: []
    },
    rel_options: relOptions,
    columnNames: ['id', 'label'],
    columnTypes: ['id', 'string'],
    columnAtts: [null, null]
  };

  resetJsonPanel(s.relation);
  toggleJsonPanel(true);
  renderGrid(s);
  getSelectedRows(s).add(0);
  getSelectedRows(s).add(1);

  const manualDraft = '{"manual":"keep-pending-edit"}';
  field.value = manualDraft;
  field.dispatchEvent(new window.Event('input'));

  globalThis.confirm = () => true;
  handleRowOperation(s, 0, 'delete-selected');

  assert.equal(mount.querySelectorAll('tbody tr').length, 0);
  assert.equal(field.value, manualDraft);
  assert.equal(notice.hidden, false);

  compareBtn.click();
  assert.deepEqual(JSON.parse(compareCurrent.textContent).items, []);

  const undoToast = toasts.find(item => typeof item.config?.onAction === 'function');
  assert.ok(undoToast, 'undo toast emitted');
  undoToast.config.onAction();

  assert.deepEqual([...mount.querySelectorAll('tbody tr')].map(tr => tr.dataset.id), ['1', '2']);
  assert.equal(field.value, manualDraft);
  assert.equal(notice.hidden, false);
  assert.deepEqual(JSON.parse(compareCurrent.textContent).items.map(r => r[0]), [1, 2]);
});
