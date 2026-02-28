import { CARDINALITY_BLOCKED_MULTI, DEFAULT_REL_OPTIONS } from '../core/constants.js';
import { generateGuid } from '../kinds/guid.js';
import { generateUlid } from '../kinds/ulid.js';
import { generateFid } from '../kinds/fid.js';

let deps = {};

export function setMultiOpsDeps(d) {
  deps = d;
}

export function getMultiOperationsList(st, selectedCount = 0, filteredCount = 0) {
  const { t, tf, isCardinalityMaxReached } = deps;
  const multiOperationsMap = {
    'Invert Page': { value: 'invert-page', icon: '↔', label: t('relation.multiops.invert_page') },
    'Invert All': { value: 'invert-all', icon: '↔', label: t('relation.multiops.invert_all') },
    'Check All': { value: 'select-all', icon: '✓', label: t('relation.multiops.check_all') },
    'Uncheck All': { value: 'deselect-all', icon: '✗', label: t('relation.multiops.uncheck_all') },
    'Remove Checked': { value: 'remove-selected', icon: '✕', label: tf('relation.multiops.remove_checked', {count: selectedCount}), needsSelection: true },
    'Remove Unchecked': { value: 'remove-unselected', icon: '✕', label: tf('relation.multiops.remove_unchecked', {count: filteredCount - selectedCount}), needsSelection: true },
    'Multi View': { value: 'multi-view', icon: '👁', label: tf('relation.multiops.multi_view_label', {count: selectedCount}), needsSelection: true },
    'Multi Edit': { value: 'multi-edit', icon: '✏️', label: tf('relation.multiops.multi_edit_label', {count: selectedCount}), needsSelection: true },
    'Group Edit': { value: 'group-edit', icon: '📝', label: tf('relation.multiops.group_edit_label', {count: selectedCount}), needsSelection: true },
    'Merge': { value: 'merge', icon: '🔗', label: tf('relation.multiops.merge_label', {count: selectedCount}), needsSelection: true },
    'Multi Copy': { value: 'multi-copy', icon: '📋', label: tf('relation.multiops.multi_copy_label', {count: selectedCount}), needsSelection: true },
    'Multi Delete': { value: 'multi-delete', icon: '🗑️', label: tf('relation.multiops.multi_delete_label', {count: selectedCount}), needsSelection: true }
  };
  
  const multiOptions = st.rel_options.general_multi_options || DEFAULT_REL_OPTIONS.general_multi_options;
  const maxReached = isCardinalityMaxReached(st);
  
  return multiOptions
    .filter(opt => multiOperationsMap[opt])
    .map(opt => {
      const op = multiOperationsMap[opt];
      const selectionDisabled = op.needsSelection && selectedCount === 0;
      const cardinalityDisabled = maxReached && CARDINALITY_BLOCKED_MULTI.has(op.value);
      const disabled = selectionDisabled || cardinalityDisabled;
      return { ...op, disabled };
    });
}

export function buildMultiOptionsHtml(st, selectedCount = 0, filteredCount = 0) {
  return getMultiOperationsList(st, selectedCount, filteredCount)
    .map(op => `<option value="${op.value}"${op.disabled ? ' disabled' : ''}>${op.icon} ${op.label}</option>`)
    .join('\n        ');
}

export function buildMultiOptionsMenuHtml(st, selectedCount = 0, filteredCount = 0) {
  const { t } = deps;
  const items = getMultiOperationsList(st, selectedCount, filteredCount);
  const itemsHtml = items
    .map(op => `<button class="column-menu-item" data-action="${op.value}" data-testid="button-multi-${op.value}"${op.disabled ? ' disabled' : ''}>${op.icon} ${op.label}</button>`)
    .join('\n      ');
  return `<div class="checked-actions-wrapper" data-testid="button-checked-actions">
    <button class="checked-actions-trigger" data-testid="button-checked-trigger">${t('relation.pagination.checked_actions')} ▾</button>
    <div class="checked-actions-menu">
      ${itemsHtml}
    </div>
  </div>`;
}

export function handleMultiAction(st, action, options = {}) {
  const { getPageSize, getCurrentPage, getSortedIndices, getSelectedRows, removeSelectedRows, removeUnselectedRows, renderTable } = deps;
  const { pageIndices = null, allIndices = null, renderFn = null } = options;
  
  const getPageIndicesLocal = () => {
    if (pageIndices) return pageIndices;
    const pageSize = getPageSize(st) === 'all' ? getSortedIndices(st).length : getPageSize(st);
    const startIdx = (getCurrentPage(st) - 1) * pageSize;
    return getSortedIndices(st).slice(startIdx, startIdx + pageSize);
  };
  
  const getAllIndices = () => allIndices || getSortedIndices(st);
  
  switch (action) {
    case 'invert-page':
      getPageIndicesLocal().forEach(idx => {
        if (getSelectedRows(st).has(idx)) {
          getSelectedRows(st).delete(idx);
        } else {
          getSelectedRows(st).add(idx);
        }
      });
      break;
    case 'invert-all':
      getAllIndices().forEach(idx => {
        if (getSelectedRows(st).has(idx)) {
          getSelectedRows(st).delete(idx);
        } else {
          getSelectedRows(st).add(idx);
        }
      });
      break;
    case 'select-all':
      getAllIndices().forEach(idx => getSelectedRows(st).add(idx));
      break;
    case 'deselect-all':
      getSelectedRows(st).clear();
      break;
    case 'remove-selected':
      removeSelectedRows(st);
      break;
    case 'remove-unselected':
      removeUnselectedRows(st);
      break;
    case 'multi-view':
      showMultiViewDialog(st);
      break;
    case 'multi-edit':
      showMultiEditDialog(st);
      break;
    case 'group-edit':
      showGroupEditDialog(st);
      break;
    case 'merge':
      showMergeDialog(st);
      break;
    case 'multi-copy':
      showMultiCopyDialog(st);
      break;
    case 'multi-delete':
      showMultiDeleteDialog(st);
      break;
  }
  
  if (renderFn) {
    renderFn();
  } else {
    renderTable(st);
  }
}

export function buildMultiPanelNavigationHtml(panelIdx, currentRecordPos, totalChecked) {
  return `<div class="multi-panel-nav" data-panel="${panelIdx}">
    <button class="btn-page mp-first" data-panel="${panelIdx}" ${currentRecordPos <= 0 ? 'disabled' : ''}>⟨⟨</button>
    <button class="btn-page mp-prev" data-panel="${panelIdx}" ${currentRecordPos <= 0 ? 'disabled' : ''}>⟨</button>
    <span class="mp-indicator">
      <input type="number" class="mp-input" data-panel="${panelIdx}" value="${currentRecordPos + 1}" min="1" max="${totalChecked}" style="width:50px;text-align:center;">
      <span>of ${totalChecked}</span>
    </span>
    <button class="btn-page mp-next" data-panel="${panelIdx}" ${currentRecordPos >= totalChecked - 1 ? 'disabled' : ''}>⟩</button>
    <button class="btn-page mp-last" data-panel="${panelIdx}" ${currentRecordPos >= totalChecked - 1 ? 'disabled' : ''}>⟩⟩</button>
  </div>`;
}

export function alignMultiPanelFieldHeights(container) {
  const panels = container.querySelectorAll('.multi-panel');
  if (panels.length < 2) return;
  const fieldsByIndex = {};
  panels.forEach(panel => {
    panel.querySelectorAll('.row-field').forEach((field, idx) => {
      if (!fieldsByIndex[idx]) fieldsByIndex[idx] = [];
      field.style.minHeight = '';
      fieldsByIndex[idx].push(field);
    });
  });
  Object.values(fieldsByIndex).forEach(fields => {
    let maxH = 0;
    fields.forEach(f => { maxH = Math.max(maxH, f.offsetHeight); });
    fields.forEach(f => { f.style.minHeight = maxH + 'px'; });
  });
}

export function renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, mode, options = {}) {
  const { generateRowFormattedContent, initRelationFieldsInContainer, initFileFieldsInContainer } = deps;
  const { isEdit = false, isMerge = false, mergeState = null } = options;
  const panelsDiv = container.querySelector('.multi-panels-grid');
  if (!panelsDiv) return;
  panelsDiv.innerHTML = '';
  panelsDiv.className = 'multi-panels-grid multi-panels-' + numPanels;
  for (let p = 0; p < numPanels; p++) {
    const pos = panelPositions[p];
    const rowIdx = checkedIndices[pos];
    const row = st.relation.items[rowIdx];
    const panelDiv = document.createElement('div');
    panelDiv.className = 'multi-panel';
    panelDiv.dataset.panel = p;
    let panelMode = mode;
    if (isMerge) {
      panelMode = p === 0 ? 'edit' : 'view';
    }
    const navHtml = buildMultiPanelNavigationHtml(p, pos, checkedIndices.length);
    let contentHtml = '';
    if (isMerge && p > 0) {
      contentHtml = generateMergePanelContent(st, row, rowIdx, mergeState, p);
    } else {
      contentHtml = generateRowFormattedContent(st, row, panelMode);
    }
    panelDiv.innerHTML = navHtml + '<div class="multi-panel-body">' + contentHtml + '</div>';
    panelsDiv.appendChild(panelDiv);
    initRelationFieldsInContainer(panelDiv, st, row, isMerge ? 'view' : 'edit');
    initFileFieldsInContainer(panelDiv, st, row, isMerge ? 'view' : 'edit');
    if (isMerge && p === 0) {
      injectMergeRadiosIntoEditPanel(panelDiv, st, rowIdx);
    }
  }
  requestAnimationFrame(() => alignMultiPanelFieldHeights(container));
  setupMultiPanelNavEvents(container, st, checkedIndices, panelPositions, numPanels, mode, options);
  if (isMerge) setupMergeRadioEvents(container, st, checkedIndices, panelPositions);
  setupMultiPanelSyncScroll(container);
}

export function setupMultiPanelSyncScroll(container) {
  const bodies = container.querySelectorAll('.multi-panel-body');
  if (bodies.length < 2) return;
  let syncing = false;
  bodies.forEach(body => {
    body.addEventListener('scroll', () => {
      if (syncing) return;
      syncing = true;
      const top = body.scrollTop;
      bodies.forEach(other => {
        if (other !== body) other.scrollTop = top;
      });
      syncing = false;
    });
  });
}

export function setupMergeRadioEvents(container, st, checkedIndices, panelPositions) {
  container.querySelectorAll('.merge-field-radio').forEach(radio => {
    radio.addEventListener('change', () => {
      const colIdx = parseInt(radio.dataset.col);
      const srcRowIdx = parseInt(radio.dataset.rowIdx);
      const type = st.columnTypes[colIdx];
      const srcValue = st.relation.items[srcRowIdx][colIdx];
      const editPanel = container.querySelector('.multi-panel[data-panel="0"]');
      if (!editPanel) return;
      const input = editPanel.querySelector(`[data-col="${colIdx}"]`);
      if (!input) return;
      if (type === 'boolean') { input.checked = !!srcValue; }
      else if (type === 'number') { input.value = (srcValue && typeof srcValue === 'object' && srcValue.input) ? srcValue.input : (srcValue !== null && srcValue !== undefined ? srcValue : ''); }
      else if (type === 'int' || type === 'float' || type === 'range') { input.value = srcValue !== null && srcValue !== undefined ? srcValue : ''; }
      else if (input.tagName === 'SELECT') { input.value = srcValue !== null ? srcValue : ''; }
      else { input.value = srcValue !== null && srcValue !== undefined ? srcValue : ''; }
    });
  });
}

export function setupMultiPanelNavEvents(container, st, checkedIndices, panelPositions, numPanels, mode, options) {
  const { isEdit = false, isMerge = false } = options;
  container.querySelectorAll('.multi-panel-nav').forEach(nav => {
    const p = parseInt(nav.dataset.panel);
    nav.querySelector('.mp-first')?.addEventListener('click', () => {
      panelPositions[p] = 0;
      if (isEdit) panelPositions[p] = findNextAvailablePos(panelPositions, p, 0, checkedIndices.length, 1);
      renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, mode, options);
    });
    nav.querySelector('.mp-prev')?.addEventListener('click', () => {
      let newPos = panelPositions[p] - 1;
      if (isEdit) newPos = findNextAvailablePos(panelPositions, p, newPos, checkedIndices.length, -1);
      if (newPos >= 0) { panelPositions[p] = newPos; renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, mode, options); }
    });
    nav.querySelector('.mp-next')?.addEventListener('click', () => {
      let newPos = panelPositions[p] + 1;
      if (isEdit) newPos = findNextAvailablePos(panelPositions, p, newPos, checkedIndices.length, 1);
      if (newPos < checkedIndices.length) { panelPositions[p] = newPos; renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, mode, options); }
    });
    nav.querySelector('.mp-last')?.addEventListener('click', () => {
      panelPositions[p] = checkedIndices.length - 1;
      if (isEdit) panelPositions[p] = findNextAvailablePos(panelPositions, p, checkedIndices.length - 1, checkedIndices.length, -1);
      renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, mode, options);
    });
    nav.querySelector('.mp-input')?.addEventListener('change', (e) => {
      let val = parseInt(e.target.value) - 1;
      if (isNaN(val) || val < 0) val = 0;
      if (val >= checkedIndices.length) val = checkedIndices.length - 1;
      if (isEdit) val = findNextAvailablePos(panelPositions, p, val, checkedIndices.length, 1);
      panelPositions[p] = val;
      renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, mode, options);
    });
  });
}

export function findNextAvailablePos(panelPositions, currentPanel, startPos, total, direction) {
  let pos = startPos;
  while (pos >= 0 && pos < total) {
    const used = panelPositions.some((pp, idx) => idx !== currentPanel && pp === pos);
    if (!used) return pos;
    pos += direction;
  }
  pos = startPos - direction;
  while (pos >= 0 && pos < total) {
    const used = panelPositions.some((pp, idx) => idx !== currentPanel && pp === pos);
    if (!used) return pos;
    pos -= direction;
  }
  return panelPositions[currentPanel];
}

function getInitialPanelPositions(numPanels, totalChecked) {
  const positions = [];
  for (let i = 0; i < numPanels; i++) {
    positions.push(Math.min(i, totalChecked - 1));
  }
  return positions;
}

function showMultiViewDialog(st) {
  const { t, tf, getSelectedRows, showToast, showContentBasedOnMode } = deps;
  const checkedIndices = Array.from(getSelectedRows(st));
  if (checkedIndices.length < 2) { showToast(t('relation.toast.select_2_records'), 'warning'); return; }
  let numPanels = Math.min(2, checkedIndices.length);
  let panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);

  const footerHtml = `
    <select class="mp-panel-count">
      <option value="1">1 panel</option>
      <option value="2" selected>2 panels</option>
      <option value="3" ${checkedIndices.length < 3 ? 'disabled' : ''}>3 panels</option>
      <option value="4" ${checkedIndices.length < 4 ? 'disabled' : ''}>4 panels</option>
    </select>
  `;

  let bodyRef = null;
  const closeHandler = showContentBasedOnMode(st, (container) => {
    bodyRef = container;
    container.innerHTML = '<div class="multi-panels-grid"></div>';
    renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, 'view');
  }, `👁 ${tf('relation.multiops.multi_view', {count: checkedIndices.length})}`, footerHtml, { skipFocus: true });

  setTimeout(() => {
    const wrapper = bodyRef?.closest('.detail-panel-content, .nested-relation-dialog');
    const panelCountSel = wrapper?.querySelector('.mp-panel-count');
    if (panelCountSel) {
      panelCountSel.addEventListener('change', (e) => {
        numPanels = parseInt(e.target.value);
        panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);
        if (bodyRef) renderMultiPanelContent(bodyRef, st, checkedIndices, panelPositions, numPanels, 'view');
      });
    }
  }, 0);
}

export function showMultiEditDialog(st) {
  const { t, tf, getSelectedRows, showToast, showContentBasedOnMode, renderTable, outputRelationState } = deps;
  const checkedIndices = Array.from(getSelectedRows(st));
  if (checkedIndices.length < 2) { showToast(t('relation.toast.select_2_records'), 'warning'); return; }
  let numPanels = Math.min(2, checkedIndices.length);
  let panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);

  const footerHtml = `
    <select class="mp-panel-count">
      <option value="1">1 panel</option>
      <option value="2" selected>2 panels</option>
      <option value="3" ${checkedIndices.length < 3 ? 'disabled' : ''}>3 panels</option>
      <option value="4" ${checkedIndices.length < 4 ? 'disabled' : ''}>4 panels</option>
    </select>
    <button class="btn btn-primary mp-save-all">${t('relation.common.save')}</button>
  `;

  let bodyRef = null;
  const closeHandler = showContentBasedOnMode(st, (container) => {
    bodyRef = container;
    container.innerHTML = '<div class="multi-panels-grid"></div>';
    renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, 'edit', { isEdit: true });
  }, `✏️ ${tf('relation.multiops.multi_edit', {count: checkedIndices.length})}`, footerHtml);

  setTimeout(() => {
    const wrapper = bodyRef?.closest('.detail-panel-content, .nested-relation-dialog');
    if (!wrapper) return;
    wrapper.querySelector('.mp-panel-count')?.addEventListener('change', (e) => {
      numPanels = parseInt(e.target.value);
      panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);
      if (bodyRef) renderMultiPanelContent(bodyRef, st, checkedIndices, panelPositions, numPanels, 'edit', { isEdit: true });
    });
    wrapper.querySelector('.mp-save-all')?.addEventListener('click', () => {
      const panels = wrapper.querySelectorAll('.multi-panel');
      let saved = 0;
      panels.forEach((panel, p) => {
        const pos = panelPositions[p];
        const rowIdx = checkedIndices[pos];
        st.columnNames.forEach((name, colIdx) => {
          const type = st.columnTypes[colIdx];
          if (type === 'id' || type === 'relation') return;
          const input = panel.querySelector(`[data-col="${colIdx}"]`);
          if (input) {
            let value;
            if (type === 'boolean') { value = input.checked; }
            else if (type === 'int') { value = input.value === '' ? null : parseInt(input.value); }
            else if (type === 'float' || type === 'range') { value = input.value === '' ? null : parseFloat(input.value); }
            else { value = input.value; }
            st.relation.items[rowIdx][colIdx] = value;
          }
        });
        saved++;
      });
      renderTable(st);
      outputRelationState(st);
      showToast(tf('relation.toast.records_saved', {count: saved}), 'success');
      if (closeHandler) closeHandler();
    });
  }, 0);
}

export function showGroupEditDialog(st) {
  const { t, tf, getSelectedRows, getAtt, showToast, showContentBasedOnMode, renderTable, outputRelationState, escapeHtml, createEditInputHtml, initAccordionSelectsInContainer, initColorEditorsInContainer, isMultiBehavior } = deps;
  const checkedIndices = Array.from(getSelectedRows(st));
  if (checkedIndices.length === 0) return;

  const footerHtml = `
    <button class="btn btn-primary ge-save-all">${t('relation.multiops.save_to_all')}</button>
    <span class="info-badge ge-info-badge" title="Info">ℹ</span>
    <div class="info-popup ge-info-popup hidden">
      <p><strong>${t('relation.multiops.group_edit_title')}</strong></p>
      <p>${t('relation.multiops.group_edit_desc')}</p>
      <p>${t('relation.multiops.group_edit_instructions')}</p>
    </div>
  `;

  let bodyRef = null;
  const closeHandler = showContentBasedOnMode(st, (container) => {
    bodyRef = container;
    const labelTopDown = st.rel_options.label_field_top_down !== false;
    const layoutClass = labelTopDown ? 'row-layout-top-down' : 'row-layout-horizontal';
    let html = `<div class="group-edit-content ${layoutClass}">`;
    st.columnNames.forEach((name, colIdx) => {
      const type = st.columnTypes[colIdx];
      const isEditable = type !== 'id' && type !== 'relation';
      const histogram = buildFieldHistogram(st, checkedIndices, colIdx);
      html += `<div class="ge-field" data-col="${colIdx}">`;
      html += `<div class="ge-field-header">`;
      if (isEditable) {
        html += `<input type="checkbox" class="ge-field-check" data-col="${colIdx}">`;
      }
      html += `<label class="row-field-label">${escapeHtml(name)}</label>`;
      html += `</div>`;
      html += `<div class="ge-field-edit hidden" data-col="${colIdx}">`;
      if (isEditable) {
        html += createEditInputHtml(type, null, colIdx, st);
      }
      html += `</div>`;
      html += `<div class="ge-field-histogram" data-col="${colIdx}">${histogram}</div>`;
      html += `</div>`;
    });
    html += '</div>';
    container.innerHTML = html;
    initAccordionSelectsInContainer(container, st);
    initColorEditorsInContainer(container);

    container.querySelectorAll('.ge-field-check').forEach(cb => {
      cb.addEventListener('change', () => {
        const col = cb.dataset.col;
        const editDiv = container.querySelector(`.ge-field-edit[data-col="${col}"]`);
        const histDiv = container.querySelector(`.ge-field-histogram[data-col="${col}"]`);
        if (cb.checked) {
          editDiv?.classList.remove('hidden');
          histDiv?.classList.add('hidden');
        } else {
          editDiv?.classList.add('hidden');
          histDiv?.classList.remove('hidden');
        }
      });
    });
  }, `📝 ${tf('relation.multiops.group_edit', {count: checkedIndices.length})}`, footerHtml);

  setTimeout(() => {
    const wrapper = bodyRef?.closest('.detail-panel-content, .nested-relation-dialog');
    if (!wrapper) return;
    const infoBadge = wrapper.querySelector('.ge-info-badge');
    const infoPopup = wrapper.querySelector('.ge-info-popup');
    if (infoBadge && infoPopup) {
      infoBadge.addEventListener('click', () => infoPopup.classList.toggle('hidden'));
    }
    wrapper.querySelector('.ge-save-all')?.addEventListener('click', () => {
      const body = wrapper.querySelector('.detail-panel-body, .popup-content-body');
      if (!body) return;
      const checkedFields = body.querySelectorAll('.ge-field-check:checked');
      if (checkedFields.length === 0) { showToast(t('relation.toast.no_field_selected'), 'warning'); return; }
      let updated = 0;
      checkedFields.forEach(cb => {
        const colIdx = parseInt(cb.dataset.col);
        const type = st.columnTypes[colIdx];
        const colAtt = getAtt(st, colIdx);
        if (isMultiBehavior(type, colAtt)) {
          const editor = body.querySelector(`.multi-value-editor[data-col="${colIdx}"]`);
          if (editor && editor._multiValues) {
            const value = [...editor._multiValues];
            checkedIndices.forEach(rowIdx => { st.relation.items[rowIdx][colIdx] = [...value]; });
            updated++;
          }
          return;
        }
        const input = body.querySelector(`.ge-field-edit[data-col="${colIdx}"] [data-col="${colIdx}"]`);
        if (!input) return;
        let value;
        if (type === 'boolean') { value = input.checked; }
        else if (type === 'int') { value = input.value === '' ? null : parseInt(input.value); }
        else if (type === 'float' || type === 'range') { value = input.value === '' ? null : parseFloat(input.value); }
        else { value = input.value; }
        checkedIndices.forEach(rowIdx => {
          st.relation.items[rowIdx][colIdx] = value;
          updated++;
        });
      });
      renderTable(st);
      outputRelationState(st);
      showToast(tf('relation.toast.fields_updated', {fields: checkedFields.length, records: checkedIndices.length}), 'success');
      if (closeHandler) closeHandler();
    });
  }, 0);
}

function buildFieldHistogram(st, checkedIndices, colIdx) {
  const { escapeHtml } = deps;
  const counts = {};
  checkedIndices.forEach(idx => {
    const val = st.relation.items[idx][colIdx];
    const key = val === null || val === undefined ? '(null)' : String(val);
    counts[key] = (counts[key] || 0) + 1;
  });
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return '<div class="ge-histogram">' + entries.map(([val, count]) =>
    `<div class="ge-histogram-row"><span class="ge-histogram-val">${escapeHtml(val)}</span> <span class="ge-histogram-count">#${count}</span></div>`
  ).join('') + '</div>';
}

export function showMergeDialog(st) {
  const { t, tf, getSelectedRows, showToast, showConfirmDialog, showContentBasedOnMode, renderTable, outputRelationState, escapeHtml, getSelectedRows: _gs, setFilteredIndices, setSortedIndices, getFilteredIndices, getRowId, buildRowRecord, logOperation } = deps;
  const checkedIndices = Array.from(getSelectedRows(st));
  if (checkedIndices.length < 2) { showToast(t('relation.toast.select_2_merge'), 'warning'); return; }
  let numPanels = Math.min(2, checkedIndices.length);
  let panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);
  const mergeState = { radioSelections: {} };

  const panelCountOptions = [2, 3, 4].map(n =>
    `<option value="${n}" ${n === numPanels ? 'selected' : ''} ${checkedIndices.length < n ? 'disabled' : ''}>${n} ${t('relation.multiops.panels')}</option>`
  ).join('');

  const footerHtml = `
    <select class="mp-panel-count">${panelCountOptions}</select>
    <button class="btn btn-primary merge-execute">${t('relation.multiops.merge_execute')}</button>
    <span class="info-badge merge-info-badge" title="Info">ℹ</span>
    <div class="info-popup merge-info-popup hidden">
      <p><strong>${t('relation.multiops.merge_title')}</strong></p>
      <p>${t('relation.multiops.merge_desc_1')}</p>
      <p>${t('relation.multiops.merge_desc_2')}</p>
      <p>${t('relation.multiops.merge_desc_3')}</p>
      <p>${t('relation.multiops.merge_desc_4')}</p>
    </div>
  `;

  let bodyRef = null;
  const closeHandler = showContentBasedOnMode(st, (container) => {
    bodyRef = container;
    container.innerHTML = '<div class="multi-panels-grid"></div>';
    renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, 'view', { isMerge: true, mergeState });
  }, `🔗 ${tf('relation.multiops.merge', {count: checkedIndices.length})}`, footerHtml);

  setTimeout(() => {
    const wrapper = bodyRef?.closest('.detail-panel-content, .nested-relation-dialog');
    if (!wrapper) return;
    const infoBadge = wrapper.querySelector('.merge-info-badge');
    const infoPopup = wrapper.querySelector('.merge-info-popup');
    if (infoBadge && infoPopup) {
      infoBadge.addEventListener('click', () => infoPopup.classList.toggle('hidden'));
    }
    wrapper.querySelector('.mp-panel-count')?.addEventListener('change', (e) => {
      numPanels = parseInt(e.target.value);
      panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);
      if (bodyRef) renderMultiPanelContent(bodyRef, st, checkedIndices, panelPositions, numPanels, 'view', { isMerge: true, mergeState });
    });
    wrapper.querySelector('.merge-execute')?.addEventListener('click', () => {
      if (!bodyRef) return;
      const editPanel = bodyRef.querySelector('.multi-panel[data-panel="0"]');
      if (!editPanel) return;
      const targetRowIdx = checkedIndices[panelPositions[0]];
      st.columnNames.forEach((name, colIdx) => {
        const type = st.columnTypes[colIdx];
        if (type === 'id') return;
        if (type === 'relation') {
          const mergeRelItems = [];
          const existingRel = st.relation.items[targetRowIdx][colIdx];
          if (existingRel && existingRel.items) mergeRelItems.push(...existingRel.items);
          bodyRef.querySelectorAll(`.merge-rel-check[data-col="${colIdx}"]:checked`).forEach(cb => {
            const srcPanel = parseInt(cb.dataset.srcPanel);
            const itemIdx = parseInt(cb.dataset.itemIdx);
            const srcRowIdx = checkedIndices[panelPositions[srcPanel]];
            const srcRel = st.relation.items[srcRowIdx][colIdx];
            if (srcRel && srcRel.items && srcRel.items[itemIdx]) {
              const item = [...srcRel.items[itemIdx]];
              const idColIdx = srcRel.columns ? srcRel.columns.findIndex(c => c[1] === 'id') : -1;
              if (idColIdx >= 0 && item[idColIdx] < 0) {
                const existingIds = mergeRelItems.map(r => r[idColIdx]).filter(id => typeof id === 'number');
                const duplicate = existingIds.includes(item[idColIdx]);
                if (duplicate) {
                  let minId = Math.min(0, ...existingIds);
                  item[idColIdx] = minId - 1;
                }
              }
              mergeRelItems.push(item);
            }
          });
          if (existingRel) {
            st.relation.items[targetRowIdx][colIdx] = { ...existingRel, items: mergeRelItems };
          }
        } else {
          const input = editPanel.querySelector(`[data-col="${colIdx}"]`);
          if (input) {
            let value;
            if (type === 'boolean') { value = input.checked; }
            else if (type === 'int') { value = input.value === '' ? null : parseInt(input.value); }
            else if (type === 'float' || type === 'range') { value = input.value === '' ? null : parseFloat(input.value); }
            else { value = input.value; }
            st.relation.items[targetRowIdx][colIdx] = value;
          }
        }
      });
      const indicesToRemove = checkedIndices.filter(idx => idx !== targetRowIdx).sort((a, b) => b - a);
      const mergedIntoId = getRowId(st, st.relation.items[targetRowIdx]);
      const mergedIds = indicesToRemove.map(idx => getRowId(st, st.relation.items[idx]));
      const mergedResult = buildRowRecord(st, st.relation.items[targetRowIdx]);
      indicesToRemove.forEach(idx => st.relation.items.splice(idx, 1));
      getSelectedRows(st).clear();
      setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
      setSortedIndices(st, [...getFilteredIndices(st)]);
      logOperation(st, { op: 'merge', merged_count: indicesToRemove.length, target_id: mergedIntoId, merged_ids: mergedIds, result: mergedResult });
      renderTable(st);
      outputRelationState(st);
      showToast(t('relation.toast.merge_success'), 'success');
      if (closeHandler) closeHandler();
    });
  }, 0);
}

function injectMergeRadiosIntoEditPanel(panelDiv, st, rowIdx) {
  const fields = panelDiv.querySelectorAll('.row-field');
  fields.forEach(field => {
    const input = field.querySelector('[data-col]');
    if (!input) return;
    const colIdx = parseInt(input.dataset.col);
    const type = st.columnTypes[colIdx];
    if (type === 'id' || type === 'relation') return;
    field.classList.add('merge-field-row');
    const radioWrapper = document.createElement('div');
    radioWrapper.className = 'merge-radio-wrapper';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.className = 'merge-field-radio';
    radio.name = `merge-field-${colIdx}`;
    radio.dataset.col = colIdx;
    radio.dataset.panel = '0';
    radio.dataset.rowIdx = rowIdx;
    radio.checked = true;
    radioWrapper.appendChild(radio);
    field.insertBefore(radioWrapper, field.firstChild);
  });
}

function generateMergePanelContent(st, row, rowIdx, mergeState, panelIdx) {
  const { escapeHtml, formatValueForViewDisplay } = deps;
  const labelTopDown = st.rel_options.label_field_top_down !== false;
  const layoutClass = labelTopDown ? 'row-layout-top-down' : 'row-layout-horizontal';
  let html = `<div class="row-operation-content ${layoutClass}">`;
  st.columnNames.forEach((name, colIdx) => {
    const type = st.columnTypes[colIdx];
    if (type === 'id') return;
    const value = row[colIdx];
    html += `<div class="row-field row-field-${type} row-field-top-down merge-field-row">`;
    if (type === 'relation') {
      html += `<label class="row-field-label">${escapeHtml(name)}</label>`;
      if (value && value.items && value.items.length > 0) {
        html += '<div class="merge-rel-items">';
        value.items.forEach((item, itemIdx) => {
          const itemSummary = item.map((v, i) => v !== null && v !== undefined ? String(v) : '').filter(s => s).slice(0, 3).join(', ');
          html += `<label class="merge-rel-item"><input type="checkbox" class="merge-rel-check" data-col="${colIdx}" data-src-panel="${panelIdx}" data-item-idx="${itemIdx}"> ${escapeHtml(itemSummary || '(item)')}</label>`;
        });
        html += '</div>';
      } else {
        html += '<span class="null-value"></span>';
      }
    } else {
      html += `<div class="merge-radio-wrapper">`;
      html += `<input type="radio" class="merge-field-radio" name="merge-field-${colIdx}" data-col="${colIdx}" data-panel="${panelIdx}" data-row-idx="${rowIdx}">`;
      html += `</div>`;
      html += `<label class="row-field-label">${escapeHtml(name)}</label>`;
      html += `<span class="row-field-value row-field-value-${type}">${formatValueForViewDisplay(value, type, st, colIdx)}</span>`;
    }
    html += `</div>`;
  });
  html += '</div>';
  return html;
}

export function showMultiCopyDialog(st) {
  const { t, tf, getSelectedRows, showToast, showContentBasedOnMode, renderTable, outputRelationState, setFilteredIndices, setSortedIndices, getFilteredIndices, getNextNegativeId, logOperation, getRowId } = deps;
  const checkedIndices = Array.from(getSelectedRows(st));
  if (checkedIndices.length < 2) { showToast(t('relation.toast.select_2_records'), 'warning'); return; }
  let numPanels = Math.min(2, checkedIndices.length);
  let panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);

  const footerHtml = `
    <select class="mp-panel-count">
      <option value="1">1 panel</option>
      <option value="2" selected>2 panels</option>
      <option value="3" ${checkedIndices.length < 3 ? 'disabled' : ''}>3 panels</option>
      <option value="4" ${checkedIndices.length < 4 ? 'disabled' : ''}>4 panels</option>
    </select>
    <input type="number" class="copy-count-input" min="1" value="1" style="width: 60px;">
    <button class="btn btn-primary mp-generate-copies">${t('relation.dialog.generate_copies')}</button>
  `;

  let bodyRef = null;
  const closeHandler = showContentBasedOnMode(st, (container) => {
    bodyRef = container;
    container.innerHTML = '<div class="multi-panels-grid"></div>';
    renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, 'view');
  }, `📋 ${tf('relation.multiops.multi_copy', {count: checkedIndices.length})}`, footerHtml, { skipFocus: true });

  setTimeout(() => {
    const wrapper = bodyRef?.closest('.detail-panel-content, .nested-relation-dialog');
    if (!wrapper) return;
    wrapper.querySelector('.mp-panel-count')?.addEventListener('change', (e) => {
      numPanels = parseInt(e.target.value);
      panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);
      if (bodyRef) renderMultiPanelContent(bodyRef, st, checkedIndices, panelPositions, numPanels, 'view');
    });
    wrapper.querySelector('.mp-generate-copies')?.addEventListener('click', () => {
      const countInput = wrapper.querySelector('.copy-count-input');
      const count = Math.max(1, parseInt(countInput?.value) || 1);
      const idColIdx = st.columnTypes.findIndex(t => t === 'id');
      let totalCopied = 0;
      checkedIndices.forEach(rowIdx => {
        const row = st.relation.items[rowIdx];
        for (let i = 0; i < count; i++) {
          const newRow = [...row];
          if (idColIdx !== -1) newRow[idColIdx] = getNextNegativeId(st);
          st.columnTypes.forEach((ct, ci) => {
            if (ct === 'guid') newRow[ci] = generateGuid();
            if (ct === 'ulid') newRow[ci] = generateUlid();
            if (ct === 'fid') newRow[ci] = generateFid(st, ci, newRow);
          });
          st.relation.items.push(newRow);
          totalCopied++;
        }
      });
      setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
      setSortedIndices(st, [...getFilteredIndices(st)]);
      const copiedSourceIds = checkedIndices.map(idx => getRowId(st, st.relation.items[idx]));
      logOperation(st, { op: 'multi_copy', count: totalCopied, copies_per_source: count, source_ids: copiedSourceIds });
      renderTable(st);
      outputRelationState(st);
      showToast(tf('relation.toast.copies_generated', {count: totalCopied}), 'success');
      if (closeHandler) closeHandler();
    });
  }, 0);
}

export function showMultiDeleteDialog(st) {
  const { t, tf, getSelectedRows, showToast, showConfirmDialog, showContentBasedOnMode, removeSelectedRows, renderTable } = deps;
  const checkedIndices = Array.from(getSelectedRows(st));
  if (checkedIndices.length < 2) { showToast(t('relation.toast.select_2_records'), 'warning'); return; }
  let numPanels = Math.min(2, checkedIndices.length);
  let panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);

  const footerHtml = `
    <select class="mp-panel-count">
      <option value="1">1 panel</option>
      <option value="2" selected>2 panels</option>
      <option value="3" ${checkedIndices.length < 3 ? 'disabled' : ''}>3 panels</option>
      <option value="4" ${checkedIndices.length < 4 ? 'disabled' : ''}>4 panels</option>
    </select>
    <button class="btn btn-danger mp-delete-all">${t('relation.multiops.delete_all')}</button>
  `;

  let bodyRef = null;
  const closeHandler = showContentBasedOnMode(st, (container) => {
    bodyRef = container;
    container.innerHTML = '<div class="multi-panels-grid"></div>';
    renderMultiPanelContent(container, st, checkedIndices, panelPositions, numPanels, 'view');
  }, `🗑️ ${tf('relation.multiops.multi_delete', {count: checkedIndices.length})}`, footerHtml, { skipFocus: true });

  setTimeout(() => {
    const wrapper = bodyRef?.closest('.detail-panel-content, .nested-relation-dialog');
    if (!wrapper) return;
    wrapper.querySelector('.mp-panel-count')?.addEventListener('change', (e) => {
      numPanels = parseInt(e.target.value);
      panelPositions = getInitialPanelPositions(numPanels, checkedIndices.length);
      if (bodyRef) renderMultiPanelContent(bodyRef, st, checkedIndices, panelPositions, numPanels, 'view');
    });
    wrapper.querySelector('.mp-delete-all')?.addEventListener('click', () => {
      showConfirmDialog(tf('relation.multiops.confirm_delete_all', {count: checkedIndices.length}), () => {
        removeSelectedRows(st, true);
        showToast(tf('relation.toast.records_deleted', {count: checkedIndices.length}), 'success');
        if (closeHandler) closeHandler();
      }, { confirmText: t('relation.multiops.delete_all') });
    });
  }, 0);
}
