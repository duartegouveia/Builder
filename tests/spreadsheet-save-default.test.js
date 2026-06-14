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
