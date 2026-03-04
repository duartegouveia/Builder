import { relationInstances, unregisterRelation, getSelectedRows, setSelectedRows, setFilteredIndices, setSortedIndices, getHighlightedRow, getFilters, setFilters } from '../core/state.js';
import { escapeHtml } from '../core/utils.js';
import { outputToConsoleAndElements } from '../data/schema.js';

let _deps = {};

export function setSelectionDeps(deps) {
  _deps = deps;
}

function t(key) { return window.t ? window.t(key) : key; }
function tf(key, vars) { return window.tf ? window.tf(key, vars) : key; }

const SELECTION_REL_OPTIONS = {
  editable: false,
  show_multicheck: false,
  show_natural_order: false,
  show_id: true,
  show_column_kind: false,
  show_stats: true,
  show_hierarchy: true,
  hierarchy_column: 'parent',
  single_item_mode: 'bottom',
  label_field_top_down: true,
  OnDoubleClickAction: 'view',
  general_view_options: [],
  general_always_visible_options: [],
  general_line_options: [],
  general_multi_options: []
};

export function cloneRelationForSelection(st, clearItems = false, overrideOptions = {}) {
  const copy = JSON.parse(JSON.stringify(st.relation));
  delete copy.name;
  copy.rel_options = { ...SELECTION_REL_OPTIONS, ...overrideOptions };
  if (clearItems) {
    copy.items = [];
  } else {
    sortItemsForSelection(copy);
  }
  return copy;
}

export function sortItemsForSelection(rel) {
  if (!rel || !rel.columns || !rel.items || rel.items.length === 0) return;
  const colNames = Object.keys(rel.columns);
  const orderIdx = colNames.indexOf('order');
  if (orderIdx < 0) return;
  const indexed = rel.items.map((item, i) => ({ item, natural: i }));
  indexed.sort((a, b) => {
    const oa = a.item[orderIdx];
    const ob = b.item[orderIdx];
    const aNull = oa === null || oa === undefined || oa === '';
    const bNull = ob === null || ob === undefined || ob === '';
    if (aNull && bNull) return a.natural - b.natural;
    if (aNull) return 1;
    if (bNull) return -1;
    if (oa < ob) return -1;
    if (oa > ob) return 1;
    return a.natural - b.natural;
  });
  rel.items = indexed.map(e => e.item);
}

export function getIdColumnIndex(instanceSt) {
  let idx = instanceSt.columnNames.indexOf('id');
  if (idx < 0) idx = instanceSt.columnNames.indexOf('ID');
  if (idx < 0) idx = instanceSt.columnTypes.indexOf('id');
  return idx;
}

export function getSelectionRowId(instanceSt, rowIdx) {
  const idCol = getIdColumnIndex(instanceSt);
  if (idCol < 0 || !instanceSt.relation.items[rowIdx]) return null;
  return instanceSt.relation.items[rowIdx][idCol];
}

export function setupSelectionSearch(dialog, instanceSt) {
  const searchInput = dialog.querySelector('.selection-search-input');
  const clearBtn = dialog.querySelector('.selection-search-clear');
  if (!searchInput || !clearBtn) return;
  searchInput.addEventListener('input', (e) => {
    _deps.applyQuickSearch(instanceSt, e.target.value);
    _deps.applySorting(instanceSt);
    _deps.renderTable(instanceSt);
    clearBtn.style.display = e.target.value ? 'block' : 'none';
  });
  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    clearBtn.style.display = 'none';
    _deps.applyQuickSearch(instanceSt, '');
    _deps.applySorting(instanceSt);
    _deps.renderTable(instanceSt);
  });
}

export function selectionSearchHtml() {
  return `<div class="selection-search-bar">
    <div class="quick-search-wrapper">
      <input type="text" class="selection-search-input quick-search-input" placeholder="${t('relation.common.search')}" data-i18n-placeholder="relation.common.search" data-testid="input-selection-search">
      <button class="selection-search-clear quick-search-clear" title="Clear search" data-testid="button-clear-selection-search">✕</button>
    </div>
  </div>`;
}

function applyStructuralFilters(instanceSt, filters) {
  if (!filters || typeof filters !== 'object' || Object.keys(filters).length === 0) return;
  var resolved = {};
  for (var colName in filters) {
    var colIdx = instanceSt.columnNames.indexOf(colName);
    if (colIdx === -1) continue;
    resolved[colIdx] = JSON.parse(JSON.stringify(filters[colName]));
  }
  if (Object.keys(resolved).length > 0) {
    setFilters(instanceSt, resolved);
    _deps.applyFilters(instanceSt);
    _deps.applySorting(instanceSt);
  }
}

function buildNewButtonsHtml(allowNew, allowNewFast) {
  var html = '';
  if (allowNew) {
    html += '<button class="btn btn-primary selection-new-btn" data-testid="button-selection-new">' + t('relation.selection.new_record') + '</button>';
  }
  if (allowNewFast) {
    html += '<button class="btn btn-outline selection-new-fast-btn" data-testid="button-selection-new-fast">⚡ ' + t('relation.selection.new_fast_record') + '</button>';
  }
  return html;
}

function setupNewButtons(dialog, instanceSt, sourceRelation, filters, onRecordCreated) {
  var newBtn = dialog.querySelector('.selection-new-btn');
  var newFastBtn = dialog.querySelector('.selection-new-fast-btn');

  instanceSt._onNewRecordSaved = function(newRow) {
    if (sourceRelation && sourceRelation.items) {
      sourceRelation.items.push(JSON.parse(JSON.stringify(newRow)));
    }
    if (onRecordCreated) onRecordCreated();
  };

  var handleNew = function(mode) {
    if (_deps.showRowNewDialog) {
      _deps.showRowNewDialog(instanceSt, -1, mode);
    }
  };

  if (newBtn) {
    newBtn.addEventListener('click', function() { handleNew('new'); });
  }
  if (newFastBtn) {
    newFastBtn.addEventListener('click', function() { handleNew('new-fast'); });
  }
}

export function openSelectOneDialog(st, options = {}) {
  const { onSelect, relationData, title, filters, allow_new, allow_new_fast } = options;
  const sourceRelation = relationData || (st && st.relation);
  const relCopy = relationData
    ? cloneRelationForSelection({ relation: relationData })
    : cloneRelationForSelection(st);
  const dialogId = `select-one-${Date.now()}`;
  const dialogTitle = title || tf('relation.dialog.select_one', {count: relCopy.items.length});
  const newBtnsHtml = buildNewButtonsHtml(allow_new, allow_new_fast);

  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.id = `${dialogId}-overlay`;

  const dialog = document.createElement('div');
  dialog.className = 'nested-relation-dialog selection-dialog';
  dialog.id = dialogId;

  dialog.innerHTML = `
    <div class="filter-dialog-header">
      <span>${escapeHtml(dialogTitle)}</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    ${selectionSearchHtml()}
    <div class="popup-content-body">
      <div class="selection-relation-container" id="${dialogId}-builder"></div>
    </div>
    <div class="filter-dialog-footer">
      ${newBtnsHtml}
      <button class="btn btn-outline close-selection">${t('relation.common.close')}</button>
    </div>
  `;

  document.body.appendChild(overlay);
  document.body.appendChild(dialog);

  const builderContainer = document.getElementById(`${dialogId}-builder`);
  const instanceSt = _deps.initRelationInstance(builderContainer, relCopy, { showJsonEditor: false, isNested: true });
  setupSelectionSearch(dialog, instanceSt);
  applyStructuralFilters(instanceSt, filters);

  if (allow_new || allow_new_fast) {
    setupNewButtons(dialog, instanceSt, sourceRelation, filters);
  }

  const cleanup = () => {
    if (instanceSt) {
      delete instanceSt._onNewRecordSaved;
      relationInstances.delete(instanceSt.uid);
      unregisterRelation(instanceSt.uid);
    }
    overlay.remove();
    dialog.remove();
  };

  const outputAndClose = (id) => {
    try {
      if (onSelect) {
        onSelect(id);
      } else {
        if (id !== null && id !== undefined) {
          outputToConsoleAndElements(JSON.stringify(id));
        } else {
          outputToConsoleAndElements('');
        }
      }
    } finally {
      cleanup();
    }
  };

  builderContainer.addEventListener('dblclick', (e) => {
    const tr = e.target.closest('tbody tr[data-row-idx]');
    if (!tr) return;
    e.stopPropagation();
    const rowIdx = parseInt(tr.dataset.rowIdx);
    if (isNaN(rowIdx)) return;
    const id = getSelectionRowId(instanceSt, rowIdx);
    outputAndClose(id);
  }, true);

  const closeHandler = () => {
    const highlighted = getHighlightedRow(instanceSt);
    if (highlighted !== null && highlighted !== undefined) {
      const id = getSelectionRowId(instanceSt, highlighted);
      outputAndClose(id);
    } else {
      outputAndClose(null);
    }
  };

  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeHandler(); });
  dialog.querySelector('.btn-close-dialog').addEventListener('click', closeHandler);
  dialog.querySelector('.close-selection').addEventListener('click', closeHandler);
}

export function openSelectManyDialog(st, options = {}) {
  const { filters, allow_new, allow_new_fast } = options;
  const relCopy = cloneRelationForSelection(st, false, { show_multicheck: true });
  const dialogId = `select-many-${Date.now()}`;
  const newBtnsHtml = buildNewButtonsHtml(allow_new, allow_new_fast);

  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.id = `${dialogId}-overlay`;

  const dialog = document.createElement('div');
  dialog.className = 'nested-relation-dialog selection-dialog';
  dialog.id = dialogId;

  dialog.innerHTML = `
    <div class="filter-dialog-header">
      <span>${tf('relation.dialog.select_many', {count: relCopy.items.length})}</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    ${selectionSearchHtml()}
    <div class="popup-content-body">
      <div class="selection-relation-container" id="${dialogId}-builder"></div>
    </div>
    <div class="filter-dialog-footer">
      ${newBtnsHtml}
      <button class="btn btn-outline close-selection">${t('relation.common.close')}</button>
    </div>
  `;

  document.body.appendChild(overlay);
  document.body.appendChild(dialog);

  const builderContainer = document.getElementById(`${dialogId}-builder`);
  const instanceSt = _deps.initRelationInstance(builderContainer, relCopy, { showJsonEditor: false, isNested: true });
  setupSelectionSearch(dialog, instanceSt);
  applyStructuralFilters(instanceSt, filters);

  if (allow_new || allow_new_fast) {
    setupNewButtons(dialog, instanceSt, st && st.relation, filters);
  }

  const cleanup = () => {
    if (instanceSt) {
      delete instanceSt._onNewRecordSaved;
      relationInstances.delete(instanceSt.uid);
      unregisterRelation(instanceSt.uid);
    }
    overlay.remove();
    dialog.remove();
  };

  const outputAndClose = () => {
    const selected = getSelectedRows(instanceSt);
    const ids = [];
    if (selected && selected.size > 0) {
      selected.forEach(rowIdx => {
        const id = getSelectionRowId(instanceSt, rowIdx);
        if (id !== null && id !== undefined) ids.push(id);
      });
    }
    outputToConsoleAndElements(JSON.stringify(ids));
    cleanup();
  };

  overlay.addEventListener('click', (e) => { if (e.target === overlay) outputAndClose(); });
  dialog.querySelector('.btn-close-dialog').addEventListener('click', outputAndClose);
  dialog.querySelector('.close-selection').addEventListener('click', outputAndClose);
}

export function openChooseManyDialog(st, options = {}) {
  const { filters, allow_new, allow_new_fast } = options;
  const relSource = cloneRelationForSelection(st);
  const relTarget = cloneRelationForSelection(st, true);
  const dialogId = `choose-many-${Date.now()}`;

  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.id = `${dialogId}-overlay`;

  const dialog = document.createElement('div');
  dialog.className = 'nested-relation-dialog selection-dialog choose-many-dialog';
  dialog.id = dialogId;

  dialog.innerHTML = `
    <div class="filter-dialog-header">
      <span>${t('relation.dialog.choose_many')}</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    <div class="popup-content-body choose-many-body">
      <div class="choose-many-section">
        <div class="choose-many-accordion-header" data-accordion="source" data-expanded="true">
          <span class="choose-many-accordion-arrow">▼</span>
          <span class="choose-many-label">${t('relation.dialog.available')} (<span class="cm-source-count">${relSource.items.length}</span>)</span>
          <span class="cm-feedback hidden"></span>
        </div>
        <div class="choose-many-accordion-body" data-accordion="source">
          ${selectionSearchHtml()}
          <div class="selection-relation-container choose-source-container" id="${dialogId}-source"></div>
        </div>
      </div>
      <div class="choose-many-section">
        <div class="choose-many-accordion-header" data-accordion="target" data-expanded="true">
          <span class="choose-many-accordion-arrow">▼</span>
          <span class="choose-many-label">${t('relation.dialog.chosen')} (<span class="cm-target-count">0</span>)</span>
          <span class="cm-feedback hidden"></span>
        </div>
        <div class="choose-many-accordion-body" data-accordion="target">
          <div class="selection-relation-container choose-target-container" id="${dialogId}-target"></div>
        </div>
      </div>
    </div>
    <div class="filter-dialog-footer">
      ${buildNewButtonsHtml(allow_new, allow_new_fast)}
      <button class="btn btn-outline close-selection">${t('relation.common.close')}</button>
    </div>
  `;

  document.body.appendChild(overlay);
  document.body.appendChild(dialog);

  const sourceContainer = document.getElementById(`${dialogId}-source`);
  const targetContainer = document.getElementById(`${dialogId}-target`);

  const sourceSt = _deps.initRelationInstance(sourceContainer, relSource, { showJsonEditor: false, isNested: true });
  const targetSt = _deps.initRelationInstance(targetContainer, relTarget, { showJsonEditor: false, isNested: true });
  const sourceSection = dialog.querySelector('.choose-many-section');
  setupSelectionSearch(sourceSection, sourceSt);
  applyStructuralFilters(sourceSt, filters);

  if (allow_new || allow_new_fast) {
    setupNewButtons(dialog, sourceSt, st && st.relation, filters, function() {
      updateLabels();
    });
  }

  dialog.querySelectorAll('.choose-many-accordion-header').forEach(header => {
    header.addEventListener('click', () => {
      const expanded = header.dataset.expanded === 'true';
      header.dataset.expanded = expanded ? 'false' : 'true';
      const arrow = header.querySelector('.choose-many-accordion-arrow');
      if (arrow) arrow.textContent = expanded ? '▶' : '▼';
      const acc = header.dataset.accordion;
      const body = dialog.querySelector(`.choose-many-accordion-body[data-accordion="${acc}"]`);
      if (body) body.classList.toggle('hidden', expanded);
    });
  });

  const updateLabels = () => {
    const srcCount = dialog.querySelector('.cm-source-count');
    const tgtCount = dialog.querySelector('.cm-target-count');
    if (srcCount) srcCount.textContent = sourceSt.relation.items.length;
    if (tgtCount) tgtCount.textContent = targetSt.relation.items.length;
  };

  const showAlreadyExistsFeedback = () => {
    const feedbackEl = dialog.querySelector('.choose-many-accordion-header[data-accordion="target"] .cm-feedback');
    if (!feedbackEl) return;
    feedbackEl.textContent = t('relation.misc.already_in_list');
    feedbackEl.classList.remove('hidden');
    clearTimeout(feedbackEl._timer);
    feedbackEl._timer = setTimeout(() => feedbackEl.classList.add('hidden'), 2000);
  };

  const cleanup = () => {
    [sourceSt, targetSt].forEach(ist => {
      if (ist) {
        delete ist._onNewRecordSaved;
        relationInstances.delete(ist.uid);
        unregisterRelation(ist.uid);
      }
    });
    overlay.remove();
    dialog.remove();
  };

  sourceContainer.addEventListener('dblclick', (e) => {
    const tr = e.target.closest('tbody tr[data-row-idx]');
    if (!tr) return;
    e.stopPropagation();
    const rowIdx = parseInt(tr.dataset.rowIdx);
    if (isNaN(rowIdx) || rowIdx >= sourceSt.relation.items.length) return;
    const item = JSON.parse(JSON.stringify(sourceSt.relation.items[rowIdx]));
    const idCol = getIdColumnIndex(sourceSt);
    if (idCol >= 0) {
      const itemId = item[idCol];
      const alreadyExists = targetSt.relation.items.some(r => r[idCol] === itemId);
      if (alreadyExists) { showAlreadyExistsFeedback(); return; }
    }
    targetSt.relation.items.push(item);
    const targetCount = targetSt.relation.items.length;
    setFilteredIndices(targetSt, [...Array(targetCount).keys()]);
    setSortedIndices(targetSt, [...Array(targetCount).keys()]);
    _deps.applyFilters(targetSt);
    _deps.applySorting(targetSt);
    _deps.renderTable(targetSt);
    updateLabels();
  }, true);

  targetContainer.addEventListener('dblclick', (e) => {
    const tr = e.target.closest('tbody tr[data-row-idx]');
    if (!tr) return;
    e.stopPropagation();
    const rowIdx = parseInt(tr.dataset.rowIdx);
    if (isNaN(rowIdx) || rowIdx >= targetSt.relation.items.length) return;
    targetSt.relation.items.splice(rowIdx, 1);
    const targetCount = targetSt.relation.items.length;
    setFilteredIndices(targetSt, [...Array(targetCount).keys()]);
    setSortedIndices(targetSt, [...Array(targetCount).keys()]);
    setSelectedRows(targetSt, new Set());
    _deps.applyFilters(targetSt);
    _deps.applySorting(targetSt);
    _deps.renderTable(targetSt);
    updateLabels();
  }, true);

  const outputAndClose = () => {
    const ids = [];
    const idCol = getIdColumnIndex(targetSt);
    if (idCol >= 0) {
      targetSt.relation.items.forEach(item => {
        if (item[idCol] !== null && item[idCol] !== undefined) ids.push(item[idCol]);
      });
    }
    outputToConsoleAndElements(JSON.stringify(ids));
    cleanup();
  };

  overlay.addEventListener('click', (e) => { if (e.target === overlay) outputAndClose(); });
  dialog.querySelector('.btn-close-dialog').addEventListener('click', outputAndClose);
  dialog.querySelector('.close-selection').addEventListener('click', outputAndClose);
}
