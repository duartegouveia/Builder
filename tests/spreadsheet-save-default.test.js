import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createRelationState, getUiState, saveCurrentViewAsDefault } from '../client/src/core/state.js';

// Regression: spreadsheet per-cell formatting (ssFormats) and per-row heights
// (ssRowHeights) live in the live uiState but were NOT bridged to the persisted
// relation default by saveCurrentViewAsDefault, so "save view as default" silently
// dropped all spreadsheet formatting/row-size work.

test('saveCurrentViewAsDefault persists ssFormats and ssRowHeights to rel_options', () => {
  const st = createRelationState();
  const ui = getUiState(st);
  ui.ssFormats = { '0:1': { bold: true, fill: '#fee' } };
  ui.ssRowHeights = { 0: 44 };

  saveCurrentViewAsDefault(st);

  assert.deepEqual(st.rel_options.ssFormats, { '0:1': { bold: true, fill: '#fee' } });
  assert.deepEqual(st.rel_options.ssRowHeights, { 0: 44 });
});

test('saveCurrentViewAsDefault mirrors spreadsheet state onto relation.rel_options too', () => {
  const st = createRelationState();
  st.relation = { rel_options: {} };
  const ui = getUiState(st);
  ui.ssFormats = { '2:3': { italic: true } };
  ui.ssRowHeights = { 2: 60 };

  saveCurrentViewAsDefault(st);

  assert.deepEqual(st.relation.rel_options.ssFormats, { '2:3': { italic: true } });
  assert.deepEqual(st.relation.rel_options.ssRowHeights, { 2: 60 });
});

test('nested view options stay independent in both defaults and reopen from relation JSON', async () => {
  const { initializeUiState, deserializeUiState } = await import('../client/src/core/state.js');
  const { mergeRelOptions } = await import('../client/src/core/constants.js');
  const st = createRelationState();
  st.relation = initializeUiState({ rel_options: {} });
  const ui = getUiState(st);
  ui.filters = {0:{type:'indices',indices:new Set([3])},1:{type:'criteria',criteria:{min:2}}};
  ui.sortCriteria = [{column:0,options:{nulls:'first'}}];
  ui.ssFormats = { '1:0': { bold:true } };
  saveCurrentViewAsDefault(st);
  ui.filters[0].indices.clear();
  ui.ssFormats['1:0'].bold = false;
  ui.sortCriteria[0].options.nulls = 'last';
  assert.deepEqual(st.rel_options.filters[0].indices,new Set([3]));
  assert.equal(st.rel_options.sortCriteria[0].options.nulls,'first');
  st.rel_options.filters[1].criteria.min = 99;
  st.rel_options.ssFormats['1:0'].bold = false;
  const rel = JSON.parse(JSON.stringify(st.relation));
  rel.rel_options = mergeRelOptions(rel.rel_options);
  initializeUiState(rel);
  const reopened = deserializeUiState(rel.rel_options.uiState);
  assert.equal(reopened.filters[1].criteria.min,2);
  assert.deepEqual(reopened.filters[0].indices,new Set([3]));
  assert.equal(reopened.ssFormats['1:0'].bold,true);
  reopened.sortCriteria[0].options.nulls='last';
  assert.equal(rel.rel_options.sortCriteria[0].options.nulls,'first');
});
