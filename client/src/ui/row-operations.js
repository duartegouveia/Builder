import { state, relationInstances, unregisterRelation, getSelectedRows, setFilteredIndices, setSortedIndices, getFilteredIndices } from '../core/state.js';
import { DEFAULT_REL_OPTIONS, ALL_LANGUAGES, COLOR_PALETTES, NAMED_COLORS_RELATION, CARDINALITY_BLOCKED_LINE } from '../core/constants.js';
import { isI18nObject, escapeHtml, resolveSingleItemMode, logOperation, buildRowRecord, getRowId } from '../core/utils.js';
import { isLookupAtt, getLookupConfig, resolveLookupPath } from '../core/lookups.js';
import { isAuditAtt, getAuditColumnIndices, hasAnyAuditColumns, formatAuditDisplay, stampAuditFields } from '../core/audit.js';
import { isAssociationAtt, getAssociationConfig, createEmptyAssociationRelation, configureAssociationRelation, buildAssociationDisplayRelation } from '../core/associations.js';
import { isPointerAtt, getPointerConfig } from '../core/pointers.js';
import { getNumberConfig, parseNumberInput, validateNumberValue, formatValidationError, isNumberAttColumn } from '../core/validation.js';
import { isMultiKind, cleanMultiKindForSave, buildMultiKindSelectorHtml, initMultiKindSelectors, formatCollectionForDisplay } from '../kinds/multi-kind.js';
import { generateGuid } from '../kinds/guid.js';
import { generateUlid, ulidTimestamp } from '../kinds/ulid.js';
import { generateFid, fidToNatoPhonetic } from '../kinds/fid.js';
import { parseCreditCardValue, CARD_NETWORK_SYMBOLS } from '../kinds/credit-card.js';
import { parseBankAccountValue, getIBANCountry, formatIBAN, COUNTRY_FLAGS } from '../kinds/bank-account.js';
import { formatISBN, validateISBN } from '../kinds/isbn.js';

let _deps = {};

export function setRowOpsDeps(deps) {
  _deps = deps;
}

function t(k) { return (window.t || function(x) { return x; })(k); }
function tf(k, p) { return (window.tf || function(x) { return x; })(k, p); }

function el(selector, st) {
  return _deps.el ? _deps.el(selector, st) : null;
}

function getAtt(st, colIdx) {
  return _deps.getAtt ? _deps.getAtt(st, colIdx) : null;
}

function getAttFullName(st, colIdx) {
  return _deps.getAttFullName ? _deps.getAttFullName(st, colIdx) : (st.columnNames ? st.columnNames[colIdx] : '');
}

function getAttDisplayName(st, colIdx) {
  return _deps.getAttDisplayName ? _deps.getAttDisplayName(st, colIdx) : (st.columnNames ? st.columnNames[colIdx] : '');
}

function getI18nText(value) {
  return _deps.getI18nText ? _deps.getI18nText(value) : (typeof value === 'string' ? value : '');
}

function renderTable(st) {
  if (_deps.renderTable) _deps.renderTable(st);
}

function showToast(msg, type) {
  if (_deps.showToast) _deps.showToast(msg, type);
}

function showConfirmDialog(message, onConfirm, options) {
  if (_deps.showConfirmDialog) _deps.showConfirmDialog(message, onConfirm, options);
}

function closeAllMenus() {
  if (_deps.closeAllMenus) _deps.closeAllMenus();
}

function closeChildDialogs() {
  if (_deps.closeChildDialogs) _deps.closeChildDialogs();
}

function isCardinalityMaxReached(st) {
  return _deps.isCardinalityMaxReached ? _deps.isCardinalityMaxReached(st) : false;
}

function initRelationInstance(container, data, options) {
  if (_deps.initRelationInstance) return _deps.initRelationInstance(container, data, options);
  return null;
}

function createEditInputHtml(type, value, colIdx, st) {
  return _deps.createEditInputHtml ? _deps.createEditInputHtml(type, value, colIdx, st) : '';
}

function createInputForType(type, value, rowIdx, colIdx, editable, st) {
  if (_deps.createInputForType) return _deps.createInputForType(type, value, rowIdx, colIdx, editable, st);
  return document.createElement('span');
}

function buildMultiInput(values, baseType, editable, onChange) {
  if (_deps.buildMultiInput) return _deps.buildMultiInput(values, baseType, editable, onChange);
  return document.createElement('div');
}

function buildAssociationCell(value, rowIdx, colIdx, editable, st, rowRef) {
  if (_deps.buildAssociationCell) return _deps.buildAssociationCell(value, rowIdx, colIdx, editable, st, rowRef);
  return document.createElement('span');
}

function buildPointerCell(value, rowIdx, colIdx, editable, st, rowRef) {
  if (_deps.buildPointerCell) return _deps.buildPointerCell(value, rowIdx, colIdx, editable, st, rowRef);
  return document.createElement('span');
}

function createEmptyPointerRelation() {
  if (_deps.createEmptyPointerRelation) return _deps.createEmptyPointerRelation();
  return { pot: 'relation', columns: {}, items: [], options: {}, rel_options: {} };
}

function getColumnOptions(st, colName) {
  return _deps.getColumnOptions ? _deps.getColumnOptions(st, colName) : {};
}

function isMultiBehavior(type, att) {
  return _deps.isMultiBehavior ? _deps.isMultiBehavior(type, att) : false;
}

function getMultiBaseType(type) {
  return _deps.getMultiBaseType ? _deps.getMultiBaseType(type) : type;
}

function isAttDateColumn(colIdx, st) {
  return _deps.isAttDateColumn ? _deps.isAttDateColumn(colIdx, st) : false;
}

function getAttDateNumeric(val) {
  return _deps.getAttDateNumeric ? _deps.getAttDateNumeric(val) : null;
}

function numericToGregorianDisplay(numeric) {
  return _deps.numericToGregorianDisplay ? _deps.numericToGregorianDisplay(numeric) : '';
}

function getColumnDateConfig(colIdx, st) {
  return _deps.getColumnDateConfig ? _deps.getColumnDateConfig(colIdx, st) : null;
}

function buildCalendarDateInput(value, dateCfg, editable, onChange) {
  if (_deps.buildCalendarDateInput) return _deps.buildCalendarDateInput(value, dateCfg, editable, onChange);
  return document.createElement('span');
}

function getContrastTextColor(hex) {
  return _deps.getContrastTextColor ? _deps.getContrastTextColor(hex) : '#000000';
}

function getWcagContrastRatio(c1, c2) {
  return _deps.getWcagContrastRatio ? _deps.getWcagContrastRatio(c1, c2) : 1;
}

function getNamedColorName(hex) {
  return _deps.getNamedColorName ? _deps.getNamedColorName(hex) : '';
}

function getDetailPanel(st) {
  return _deps.getDetailPanel ? _deps.getDetailPanel(st) : null;
}

function updateDetailPanelState(st) {
  if (_deps.updateDetailPanelState) _deps.updateDetailPanelState(st);
}

function updateJsonOutput(st) {
  if (_deps.updateJsonOutput) _deps.updateJsonOutput(st);
}

function outputRelationState(st) {
  if (_deps.outputRelationState) _deps.outputRelationState(st);
}

function initLookupDependencyListeners(container, st, row) {
  if (_deps.initLookupDependencyListeners) _deps.initLookupDependencyListeners(container, st, row);
}

function syncCounterpartAssociation(counterpartName, counterpartRowId, myEntityName, myRowId, action, counterpartAttName) {
  if (_deps.syncCounterpartAssociation) _deps.syncCounterpartAssociation(counterpartName, counterpartRowId, myEntityName, myRowId, action, counterpartAttName);
}

function initAccordionSelectsInContainer(container, st) {
  if (_deps.initAccordionSelectsInContainer) _deps.initAccordionSelectsInContainer(container, st);
}

function initCollectionEditors(container, st, row) {
  if (_deps.initCollectionEditors) _deps.initCollectionEditors(container, st, row);
}

function updateSelectSupplementaryOnSave(st, row) {
  if (_deps.updateSelectSupplementaryOnSave) _deps.updateSelectSupplementaryOnSave(st, row);
}

function resolveOptionsForDisplay(opts) {
  return _deps.resolveOptionsForDisplay ? _deps.resolveOptionsForDisplay(opts) : opts;
}

export function showRowOperationsMenu(rowIdx, x, y, st = state) {
  closeAllMenus();
  
  const menu = document.createElement('div');
  menu.className = 'row-ops-menu';
  menu.style.left = x + 'px';
  menu.style.top = y + 'px';
  
  const hasSelection = getSelectedRows(st).size > 0;
  const maxReached = isCardinalityMaxReached(st);
  
  const lineOperationsMap = {
    'View': { action: 'view-row', icon: '👁', label: t('relation.lineops.view') },
    'Edit': { action: 'edit-row', icon: '✏️', label: t('relation.lineops.edit') },
    'Copy': { action: 'copy-row', icon: '📋', label: t('relation.lineops.copy') },
    'New': { action: 'new-row', icon: '➕', label: t('relation.lineops.new') },
    'New Fast': { action: 'new-fast-row', icon: '⚡', label: t('relation.lineops.new_fast') },
    'Delete': { action: 'delete-row', icon: '🗑️', label: t('relation.lineops.delete') },
    'Paper Form': { action: 'paper-form-row', icon: '📄', label: t('relation.lineops.paper_form') },
    'Print': { action: 'print-row', icon: '🖨️', label: t('relation.lineops.print') }
  };
  
  const lineOptions = st.rel_options.general_line_options || DEFAULT_REL_OPTIONS.general_line_options;
  
  const lineButtonsHtml = lineOptions
    .filter(opt => lineOperationsMap[opt])
    .map(opt => {
      const op = lineOperationsMap[opt];
      const disabled = maxReached && CARDINALITY_BLOCKED_LINE.has(op.action) ? ' disabled' : '';
      return `<button class="column-menu-item" data-action="${op.action}" data-testid="button-row-${op.action}"${disabled}>${op.icon} ${op.label}</button>`;
    })
    .join('\n    ');

  let specializeHtml = '';
  if (st.rel_options.show_is_a) {
    specializeHtml = `<button class="column-menu-item" data-action="specialize-row" data-testid="button-row-specialize">🔀 ${t('relation.is_a.specialize')}</button>`;
  }
  
  menu.innerHTML = `
    ${lineButtonsHtml}
    ${specializeHtml}
    ${hasSelection ? `
      <div class="column-menu-section">
        <div class="column-menu-title">${tf('relation.multiops.checked_rows', {count: getSelectedRows(st).size})}</div>
        <button class="column-menu-item" data-action="delete-selected" data-testid="button-delete-selected">🗑️ ${t('relation.multiops.remove_checked')}</button>
      </div>
    ` : ''}
  `;
  
  document.body.appendChild(menu);
  
  menu.addEventListener('click', (e) => {
    const actionBtn = e.target.closest('[data-action]');
    if (!actionBtn) return;
    const action = actionBtn.dataset.action;
    
    handleRowOperation(st, rowIdx, action);
    menu.remove();
  });
  
  setTimeout(() => {
    document.addEventListener('click', function closeMenu(e) {
      if (!menu.contains(e.target)) {
        menu.remove();
        document.removeEventListener('click', closeMenu);
      }
    });
  }, 0);
}

export function handleRowOperation(st, rowIdx, action) {
  if (CARDINALITY_BLOCKED_LINE.has(action) && isCardinalityMaxReached(st)) {
    showToast(tf('relation.toast.max_records', {max: st.rel_options.cardinality_max}), 'warning');
    return;
  }
  switch (action) {
    case 'view-row':
      showRowViewDialog(st, rowIdx);
      break;
    case 'edit-row':
      showRowEditDialog(st, rowIdx);
      break;
    case 'copy-row':
      showRowCopyDialog(st, rowIdx);
      break;
    case 'new-row':
      showRowNewDialog(st, -1, 'new');
      break;
    case 'delete-row':
      showRowDeleteDialog(st, rowIdx);
      break;
    case 'delete-selected':
      if (confirm(tf('relation.confirm.delete_selected', {count: getSelectedRows(st).size}))) {
        const deleteCount = getSelectedRows(st).size;
        const indices = [...getSelectedRows(st)].sort((a, b) => b - a);
        const deletedIds = indices.map(i => getRowId(st, st.relation.items[i]));
        const deletedRecords = indices.map(i => buildRowRecord(st, st.relation.items[i]));
        indices.forEach(i => st.relation.items.splice(i, 1));
        getSelectedRows(st).clear();
        setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
        setSortedIndices(st, [...getFilteredIndices(st)]);
        logOperation(st, { op: 'delete_selected', count: deleteCount, ids: deletedIds, records: deletedRecords });
        renderTable(st);
        showToast(tf('relation.toast.records_deleted', {count: deleteCount}), 'success');
      }
      break;
    case 'new-fast-row':
      showRowNewDialog(st, -1, 'new-fast');
      break;
    case 'paper-form-row':
      showRowPaperFormDialog(st, rowIdx);
      break;
    case 'print-row':
      showRowPrintDialog(st, rowIdx);
      break;
    case 'specialize-row':
      if (_deps.showSpecializeDialog) {
        _deps.showSpecializeDialog(st, rowIdx);
      }
      break;
  }
}

export function getNextNegativeId(st) {
  const idColIdx = st.columnTypes.findIndex(t => t === 'id');
  if (idColIdx === -1) return -1;
  
  let minId = 0;
  st.relation.items.forEach(row => {
    const id = parseInt(row[idColIdx]);
    if (!isNaN(id) && id < minId) minId = id;
  });
  return minId - 1;
}

export function isAttVisibleInOperation(st, colIdx, mode) {
  const att = getAtt(st, colIdx);
  if (!att) return true;
  if (att._rbac_hidden) return false;
  if (isAuditAtt(att) && ['new', 'new-fast', 'edit', 'multi_edit', 'multi_merge', 'group_edit'].includes(mode)) return false;
  if (att.visible === false) return false;
  const modeMap = {
    'view': 'visible_in_view',
    'edit': 'visible_in_edit',
    'new': 'visible_in_new',
    'new-fast': 'visible_in_new',
    'delete': 'visible_in_delete',
    'copy': 'visible_in_copy',
    'advanced_search': 'visible_in_advanced_search',
    'multi_view': 'visible_in_multi_view',
    'multi_edit': 'visible_in_multi_edit',
    'multi_copy': 'visible_in_multi_copy',
    'multi_delete': 'visible_in_multi_delete',
    'multi_merge': 'visible_in_multi_merge',
    'group_edit': 'visible_in_multi_group_edit',
    'export_pdf': 'visible_in_export_pdf',
    'export_excel': 'visible_in_export_excel',
    'export_csv': 'visible_in_export_csv'
  };
  const prop = modeMap[mode];
  if (prop && att[prop] === false) return false;
  return true;
}

export function isAttIncludedInNewFast(st, colIdx) {
  const att = getAtt(st, colIdx);
  if (!att) return true;
  return att.mandatory || att.recomended;
}

function generateSingleFieldHtml(st, row, colIdx, mode, labelTopDown) {
  const name = st.columnNames[colIdx];
  const type = st.columnTypes[colIdx];
  const value = row[colIdx];
  const att = getAtt(st, colIdx);

  if (type === 'id' && !st.rel_options.show_id) return '';
  if (!isAttVisibleInOperation(st, colIdx, mode)) return '';
  if (mode === 'new-fast' && att && !isAttIncludedInNewFast(st, colIdx) && type !== 'id') return '';

  if (att && Array.isArray(att.attribute_kind)) {
    var activeKind = att._active_kind || att.attribute_kind[0];
    if (activeKind === 'group') {
      return generateGroupContainerHtml(st, row, colIdx, mode, labelTopDown);
    }
  }

  var html = '';
  const displayName = att ? getAttFullName(st, colIdx) : name;
  const labelPrefix = att ? getI18nText(att.label_prefix) : '';
  const labelSuffix = att ? getI18nText(att.label_suffix) : '';
  const showLabel = att ? att.show_label !== false : true;
  const isEditMode = ['new', 'new-fast', 'edit', 'multi_edit', 'multi_merge', 'group_edit'].includes(mode);
  const labelClasses = [];
  if (isEditMode && att && att.mandatory) labelClasses.push('att-mandatory-label');
  if (isEditMode && att && att.recomended) labelClasses.push('att-recomended-label');
  const labelClassStr = labelClasses.length ? ' ' + labelClasses.join(' ') : '';
  const multiKindBarHtml = (isEditMode && att && isMultiKind(att)) ? buildMultiKindSelectorHtml(att, colIdx) : '';
  const fullLabelHtml = showLabel ? `${escapeHtml(labelPrefix)}<span class="row-field-label-text${labelClassStr}">${escapeHtml(displayName)}</span>${escapeHtml(labelSuffix)}${multiKindBarHtml}` : '';
  const fieldLabelOrientation = att && att.label_field_orientation ? att.label_field_orientation : '';
  const useTopDown = fieldLabelOrientation === 'vertical' || (fieldLabelOrientation === '' && labelTopDown);

  const isReadonly = att && att.readonly;
  const effectiveMode = isReadonly && mode === 'edit' ? 'view' : mode;

  const fieldPrefix = att ? getI18nText(att.prefix) : '';
  const fieldSuffix = att ? getI18nText(att.suffix) : '';
  const descriptionHtml = (att && att.show_description !== false && att.description) ? `<div class="att-description">${escapeHtml(getI18nText(att.description))}</div>` : '';
  const widthClass = att && att.interface_width ? ' att-width-' + att.interface_width : '';

  const attClasses = att && att.class && att.class.length ? ' ' + att.class.join(' ') : '';

  if (type === 'lookup' && isLookupAtt(att)) {
    const lookupCfg = getLookupConfig(att);
    const rowIdx = st.relation.items.indexOf(row);
    const resolved = resolveLookupPath(st, rowIdx >= 0 ? rowIdx : 0, lookupCfg.path);
    const resolvedType = resolved.targetType || 'string';
    const resolvedValue = resolved.value;
    const lookupEditable = lookupCfg.editable === true;
    const lookupEffectiveMode = (!lookupEditable || effectiveMode === 'view') ? 'view' : effectiveMode;

    if (resolvedType === 'relation') {
      html += `<div class="row-field row-field-relation row-field-top-down${attClasses}${widthClass}">`;
      html += `<label class="row-field-label">${fullLabelHtml || escapeHtml(displayName)}</label>`;
      html += `<div class="row-field-lookup-relation-container" data-col="${colIdx}" data-lookup-path="${escapeHtml(lookupCfg.path)}"></div>`;
      html += descriptionHtml;
      html += `</div>`;
    } else {
      const prefixHtml = fieldPrefix ? `<span class="att-prefix">${escapeHtml(fieldPrefix)}</span>` : '';
      const suffixHtml = fieldSuffix ? `<span class="att-suffix">${escapeHtml(fieldSuffix)}</span>` : '';

      if (useTopDown) {
        html += `<div class="row-field row-field-${resolvedType} row-field-top-down${attClasses}${widthClass}" data-lookup-col="${colIdx}">`;
        if (showLabel) html += `<label class="row-field-label">${fullLabelHtml}</label>`;
        if (lookupEffectiveMode === 'view') {
          html += prefixHtml;
          html += `<span class="row-field-value row-field-value-${resolvedType}">${formatValueForViewDisplay(resolvedValue, resolvedType, st, colIdx)}</span>`;
          html += suffixHtml;
        } else {
          if (prefixHtml) html += prefixHtml;
          html += createEditInputHtml(resolvedType, resolvedValue, colIdx, st);
          if (suffixHtml) html += suffixHtml;
        }
        html += descriptionHtml;
        html += `</div>`;
      } else {
        html += `<div class="row-field row-field-${resolvedType} row-field-horizontal${attClasses}${widthClass}" data-lookup-col="${colIdx}">`;
        if (showLabel) html += `<div class="row-field-label-wrapper"><label class="row-field-label">${fullLabelHtml}</label></div>`;
        html += `<div class="row-field-value-wrapper">`;
        if (lookupEffectiveMode === 'view') {
          html += prefixHtml;
          html += `<span class="row-field-value row-field-value-${resolvedType}">${formatValueForViewDisplay(resolvedValue, resolvedType, st, colIdx)}</span>`;
          html += suffixHtml;
        } else {
          if (prefixHtml) html += prefixHtml;
          html += createEditInputHtml(resolvedType, resolvedValue, colIdx, st);
          if (suffixHtml) html += suffixHtml;
        }
        html += descriptionHtml;
        html += `</div>`;
        html += `</div>`;
      }
    }
  } else if (type === 'relation') {
    html += `<div class="row-field row-field-relation row-field-top-down${attClasses}${widthClass}">`;
    html += `<label class="row-field-label">${fullLabelHtml || escapeHtml(displayName)}</label>`;
    html += `<div class="row-field-relation-container" data-col="${colIdx}"></div>`;
    html += descriptionHtml;
    html += `</div>`;
  } else if (type === 'pointer') {
    html += `<div class="row-field row-field-relation row-field-top-down${attClasses}${widthClass}">`;
    html += `<label class="row-field-label">${fullLabelHtml || escapeHtml(displayName)}</label>`;
    html += `<div class="row-field-pointer-container" data-col="${colIdx}"></div>`;
    html += descriptionHtml;
    html += `</div>`;
  } else if (type === 'file') {
    html += `<div class="row-field row-field-file row-field-top-down${attClasses}${widthClass}">`;
    html += `<label class="row-field-label">${fullLabelHtml || escapeHtml(displayName)}</label>`;
    html += `<div class="row-field-file-container" data-col="${colIdx}"></div>`;
    html += descriptionHtml;
    html += `</div>`;
  } else {
    const prefixHtml = fieldPrefix ? `<span class="att-prefix">${escapeHtml(fieldPrefix)}</span>` : '';
    const suffixHtml = fieldSuffix ? `<span class="att-suffix">${escapeHtml(fieldSuffix)}</span>` : '';

    if (useTopDown) {
      html += `<div class="row-field row-field-${type} row-field-top-down${attClasses}${widthClass}">`;
      if (showLabel) html += `<label class="row-field-label">${fullLabelHtml}</label>`;
      if (effectiveMode === 'view' || (effectiveMode === 'edit' && type === 'id')) {
        html += prefixHtml;
        html += `<span class="row-field-value row-field-value-${type}">${formatValueForViewDisplay(value, type, st, colIdx)}</span>`;
        html += suffixHtml;
      } else {
        if (prefixHtml) html += prefixHtml;
        html += createEditInputHtml(type, value, colIdx, st);
        if (suffixHtml) html += suffixHtml;
      }
      html += descriptionHtml;
      html += `</div>`;
    } else {
      html += `<div class="row-field row-field-${type} row-field-horizontal${attClasses}${widthClass}">`;
      if (showLabel) html += `<div class="row-field-label-wrapper"><label class="row-field-label">${fullLabelHtml}</label></div>`;
      html += `<div class="row-field-value-wrapper">`;
      if (effectiveMode === 'view' || (effectiveMode === 'edit' && type === 'id')) {
        html += prefixHtml;
        html += `<span class="row-field-value row-field-value-${type}">${formatValueForViewDisplay(value, type, st, colIdx)}</span>`;
        html += suffixHtml;
      } else {
        if (prefixHtml) html += prefixHtml;
        html += createEditInputHtml(type, value, colIdx, st);
        if (suffixHtml) html += suffixHtml;
      }
      html += descriptionHtml;
      html += `</div>`;
      html += `</div>`;
    }
  }
  return html;
}

function generateGroupContainerHtml(st, row, colIdx, mode, labelTopDown, _visitedGroups) {
  var visited = _visitedGroups || new Set();
  var colName = st.columnNames[colIdx];
  if (visited.has(colName)) return '';
  visited.add(colName);

  const att = getAtt(st, colIdx);
  if (!att) return '';
  const groupCfg = att.group || { orientation: 'horizontal', dynamic_items: [] };
  const orientation = groupCfg.orientation || 'horizontal';
  const dynamicItems = groupCfg.dynamic_items || [];
  const displayName = getAttFullName(st, colIdx);
  const showLabel = att.show_label !== false;

  var html = '<div class="att-group-container att-group-' + orientation + '">';
  if (showLabel) {
    html += '<div class="att-group-label">' + escapeHtml(displayName) + '</div>';
  }
  html += '<div class="att-group-items att-group-items-' + orientation + '">';
  if (dynamicItems.length === 0) {
    html += '<div class="att-group-empty">' + t('relation.group.empty') + '</div>';
  } else {
    for (var i = 0; i < dynamicItems.length; i++) {
      var memberName = dynamicItems[i];
      var memberIdx = st.columnNames.indexOf(memberName);
      if (memberIdx === -1) continue;
      var memberAtt = getAtt(st, memberIdx);
      if (memberAtt && Array.isArray(memberAtt.attribute_kind)) {
        var memberActiveKind = memberAtt._active_kind || memberAtt.attribute_kind[0];
        if (memberActiveKind === 'group') {
          html += '<div class="att-group-item">';
          html += generateGroupContainerHtml(st, row, memberIdx, mode, labelTopDown, visited);
          html += '</div>';
          continue;
        }
      }
      html += '<div class="att-group-item">';
      html += generateSingleFieldHtml(st, row, memberIdx, mode, labelTopDown);
      html += '</div>';
    }
  }
  html += '</div>';
  html += '</div>';
  return html;
}

export function generateRowFormattedContent(st, row, mode = 'view') {
  const labelTopDown = st.rel_options.label_field_top_down !== false;
  const layoutClass = labelTopDown ? 'row-layout-top-down' : 'row-layout-horizontal';
  let html = `<div class="row-operation-content ${layoutClass}">`;
  
  st.columnNames.forEach((name, colIdx) => {
    const att = getAtt(st, colIdx);

    if (att && att.in_group && att.in_group !== '') {
      var targetIdx = st.columnNames.indexOf(att.in_group);
      if (targetIdx !== -1) {
        var targetAtt = getAtt(st, targetIdx);
        if (targetAtt && Array.isArray(targetAtt.attribute_kind)) {
          var targetActiveKind = targetAtt._active_kind || targetAtt.attribute_kind[0];
          if (targetActiveKind === 'group') return;
        }
      }
    }

    html += generateSingleFieldHtml(st, row, colIdx, mode, labelTopDown);
  });
  
  if (mode === 'view' && hasAnyAuditColumns(st)) {
    const auditIdx = getAuditColumnIndices(st);
    const lines = formatAuditDisplay(row, auditIdx);
    if (lines.length > 0) {
      html += `<div class="row-field row-field-audit">`;
      html += lines.map(l => `<div class="audit-line">${l}</div>`).join('');
      html += `</div>`;
    }
  }

  html += '</div>';
  return html;
}

export function formatValueForViewDisplay(value, type, st, colIdx) {
  if (value === null || value === undefined) return '';
  
  if (type === 'i18n' && value && typeof value === 'object') {
    return Object.entries(value).map(([k, v]) => '<b>' + escapeHtml(k) + '</b>: ' + escapeHtml(String(v))).join('<br>');
  }

  if (type === 'object' && value && typeof value === 'object') {
    return Object.entries(value).map(([k, v]) => {
      const display = Array.isArray(v) ? '[' + v.join(', ') + ']' : (typeof v === 'object' && v !== null ? '{...}' : String(v));
      return '<b>' + escapeHtml(k) + '</b>: ' + escapeHtml(display);
    }).join('<br>');
  }

  if ((type === 'set' || type === 'bag' || type === 'tuple') && value != null) {
    return '<span class="collection-display collection-' + type + '">' + formatCollectionForDisplay(value, type) + '</span>';
  }

  const att = st && colIdx >= 0 ? getAtt(st, colIdx) : null;
  if (isMultiBehavior(type, att)) {
    const baseType = getMultiBaseType(type);
    const arr = Array.isArray(value) ? value : [value];
    if (arr.length === 0) return '';
    return arr.map(v => formatValueForViewDisplay(v, baseType, null, -1)).join('<br>');
  }
  
  if (type === 'number') {
    if (value && typeof value === 'object') {
      const display = value.input !== undefined && value.input !== '' ? String(value.input) : (value.value !== undefined ? String(value.value) : '');
      return `<span class="number-value">${escapeHtml(display)}</span>`;
    }
    return `<span class="number-value">${escapeHtml(String(value))}</span>`;
  }

  if (type === 'boolean') {
    return value ? '<span class="bool-true">✓ true</span>' : '<span class="bool-false">✗ false</span>';
  }
  
  if ((type === 'select' || type === 'radio') && st.options && st.options[st.columnNames[colIdx]]) {
    const options = st.options[st.columnNames[colIdx]];
    const displayValue = options[value] || value;
    return `<span class="select-value">${escapeHtml(displayValue)}</span>`;
  }
  
  if (type === 'id') {
    return `<span class="id-value">${escapeHtml(String(value))}</span>`;
  }
  
  if (type === 'date' && st && colIdx >= 0 && isAttDateColumn(colIdx, st)) {
    const numeric = getAttDateNumeric(value);
    if (numeric !== null) {
      return `<span class="date-value">${escapeHtml(numericToGregorianDisplay(numeric))}</span>`;
    }
    return '—';
  }

  if (type === 'int' || type === 'float' || type === 'range') {
    return `<span class="number-value">${value}</span>`;
  }
  
  if (type === 'html') {
    return `<span class="html-rendered-value">${String(value)}</span>`;
  }

  if (type === 'textarea') {
    return `<span class="multiline-value">${escapeHtml(String(value))}</span>`;
  }

  if (type === 'password') {
    return '<span class="password-cell-mask">••••••••</span>';
  }

  if (type === 'color' && value) {
    const colorName = getNamedColorName(String(value));
    const colorTip = colorName ? escapeHtml(colorName + ' (' + String(value) + ')') : escapeHtml(String(value));
    return '<span class="color-cell-swatch" style="background:' + escapeHtml(String(value)) + '" title="' + colorTip + '"></span> ' + escapeHtml(String(value));
  }

  if (type === 'guid') {
    return '<span class="guid-cell-display" title="' + escapeHtml(String(value || '')) + '">' + escapeHtml(String(value || '')) + '</span>';
  }

  if (type === 'ulid') {
    const ts = value ? ulidTimestamp(String(value)) : null;
    const tip = ts ? String(value) + ' (' + ts.toISOString() + ')' : String(value || '');
    return '<span class="ulid-cell-display" title="' + escapeHtml(tip) + '">' + escapeHtml(String(value || '')) + '</span>';
  }

  if (type === 'fid') {
    const nato = value ? fidToNatoPhonetic(String(value)) : '';
    return '<span class="fid-cell-display" title="' + escapeHtml(nato) + '">' + escapeHtml(String(value || '')) + '</span>';
  }

  if (type === 'credit_card') {
    if (!value || typeof value !== 'object') return '—';
    const cc = parseCreditCardValue(value);
    const networkSym = CARD_NETWORK_SYMBOLS[cc.card_network] || '💳';
    const display = cc.masked_number || ('**** ' + (cc.last4 || ''));
    const expiry = cc.expiry_month && cc.expiry_year ? String(cc.expiry_month).padStart(2, '0') + '/' + String(cc.expiry_year).slice(-2) : '';
    return '<span class="credit-card-cell-display" title="' + escapeHtml((cc.cardholder_name || '') + (expiry ? ' ' + expiry : '')) + '">' + networkSym + ' ' + escapeHtml(display) + (cc.cardholder_name ? ' <small>' + escapeHtml(cc.cardholder_name) + '</small>' : '') + '</span>';
  }

  if (type === 'bank_account') {
    if (!value || typeof value !== 'object') return '—';
    const ba = parseBankAccountValue(value);
    const cc = getIBANCountry(ba.iban);
    const flag = COUNTRY_FLAGS[cc] || '';
    const formatted = formatIBAN(ba.iban);
    return '<span class="bank-account-cell-display" title="' + escapeHtml((ba.bank_name || '') + ' ' + (ba.account_holder || '')) + '">' + flag + ' ' + escapeHtml(formatted) + (ba.bank_name ? ' <small>' + escapeHtml(ba.bank_name) + '</small>' : '') + '</span>';
  }

  if (type === 'regular_expression') {
    if (!value) return '—';
    const pattern = (value && typeof value === 'object') ? (value.pattern || '') : String(value);
    const flags = (value && typeof value === 'object') ? (value.flags || '') : '';
    return '<span class="regex-cell-display">/' + escapeHtml(pattern) + '/' + escapeHtml(flags) + '</span>';
  }

  if (type === 'code') {
    if (!value) return '—';
    const codeVal = (value && typeof value === 'object') ? value : { code: String(value || ''), language: 'javascript' };
    const lang = codeVal.language || 'javascript';
    const preview = (codeVal.code || '').split('\n')[0] || '';
    return '<span class="code-cell-display"><span class="code-lang-badge">' + escapeHtml(lang) + '</span> <code>' + escapeHtml(preview.substring(0, 60)) + '</code></span>';
  }

  if (type === 'url' && value) {
    return '<a href="' + escapeHtml(String(value)) + '" target="_blank" rel="noopener">' + escapeHtml(String(value)) + '</a>';
  }

  if (type === 'isbn' && value) {
    const formatted = formatISBN(String(value));
    const valid = validateISBN(String(value));
    return '<span class="isbn-cell-display' + (valid ? '' : ' isbn-invalid') + '">' + escapeHtml(formatted) + '</span>';
  }

  if (type === 'email' && value) {
    return '<a href="mailto:' + escapeHtml(String(value)) + '">' + escapeHtml(String(value)) + '</a>';
  }

  if (type === 'file') {
    const count = value?.items?.length || 0;
    return '<span class="string-value">📎 ' + count + ' files</span>';
  }
  
  if (Array.isArray(value)) {
    return value.map(v => {
      if (v === null || v === undefined) return '<span class="string-value"></span>';
      if (typeof v === 'object') { try { return '<span class="string-value">' + escapeHtml(JSON.stringify(v)) + '</span>'; } catch(e) {} }
      return '<span class="string-value">' + escapeHtml(String(v)) + '</span>';
    }).join('<br>');
  }

  if (value && typeof value === 'object') {
    try { return `<span class="string-value">${escapeHtml(JSON.stringify(value))}</span>`; } catch(e) {}
  }
  return `<span class="string-value">${escapeHtml(String(value))}</span>`;
}

export function initRelationFieldsInContainer(container, st, row, mode) {
  const relationContainers = container.querySelectorAll('.row-field-relation-container');
  const rowIdx = st.relation.items.indexOf(row);
  relationContainers.forEach(relContainer => {
    const colIdx = parseInt(relContainer.dataset.col);
    const att = getAtt(st, colIdx);
    const relValue = row[colIdx];
    if (isAssociationAtt(att)) {
      const config = getAssociationConfig(att);
      const maxOne = config && config.cardinality_max === 1;
      if (maxOne) {
        const editable = mode === 'edit' || st.relation.rel_options?.editable !== false;
        const cell = buildAssociationCell(relValue, rowIdx >= 0 ? rowIdx : 0, colIdx, editable, st, row);
        relContainer.innerHTML = '';
        relContainer.appendChild(cell);
        return;
      }
      let assocVal = relValue;
      if (!assocVal || !assocVal.columns) {
        assocVal = createEmptyAssociationRelation();
        row[colIdx] = assocVal;
      }
      const assocOptions = { showJsonEditor: false, isNested: true };
      if (rowIdx >= 0) {
        assocOptions.parentAssociation = {
          parentSt: st,
          parentRowIdx: rowIdx,
          parentColIdx: colIdx,
          att: att,
          config: config
        };
      }
      initRelationInstance(relContainer, assocVal, assocOptions);
      return;
    }
    if (relValue && relValue.columns) {
      initRelationInstance(relContainer, relValue, { showJsonEditor: false, isNested: true });
    } else {
      relContainer.innerHTML = '';
    }
  });

  const pointerContainers = container.querySelectorAll('.row-field-pointer-container');
  pointerContainers.forEach(ptrContainer => {
    const colIdx = parseInt(ptrContainer.dataset.col);
    const att = getAtt(st, colIdx);
    const config = getPointerConfig(att);
    const relValue = row[colIdx];
    const maxOne = config && config.cardinality_max === 1;
    if (maxOne) {
      const editable = mode === 'edit' || st.relation.rel_options?.editable !== false;
      const cell = buildPointerCell(relValue, rowIdx >= 0 ? rowIdx : 0, colIdx, editable, st, row);
      ptrContainer.innerHTML = '';
      ptrContainer.appendChild(cell);
      return;
    }
    let ptrVal = relValue;
    if (!ptrVal || !ptrVal.columns) {
      ptrVal = createEmptyPointerRelation();
      row[colIdx] = ptrVal;
    }
    initRelationInstance(ptrContainer, ptrVal, { showJsonEditor: false, isNested: true });
  });

  const lookupRelContainers = container.querySelectorAll('.row-field-lookup-relation-container');
  lookupRelContainers.forEach(lrc => {
    const colIdx = parseInt(lrc.dataset.col);
    const att = getAtt(st, colIdx);
    if (!isLookupAtt(att)) return;
    const lookupCfg = getLookupConfig(att);
    const rowIdx = st.relation.items.indexOf(row);
    const resolved = resolveLookupPath(st, rowIdx >= 0 ? rowIdx : 0, lookupCfg.path);
    if (resolved.value && resolved.value.columns) {
      initRelationInstance(lrc, resolved.value, { showJsonEditor: false, isNested: true });
    } else if (resolved.value && resolved.value.items) {
      initRelationInstance(lrc, resolved.value, { showJsonEditor: false, isNested: true });
    } else {
      lrc.innerHTML = '<span class="assoc-cell-empty">—</span>';
    }
  });

  container.querySelectorAll('.range-slider').forEach(slider => {
    const wrapper = slider.closest('.range-edit-wrapper');
    if (!wrapper) return;
    const numInput = wrapper.querySelector('.range-number');
    if (!numInput) return;
    slider.addEventListener('input', () => { numInput.value = slider.value; });
    numInput.addEventListener('input', () => { slider.value = numInput.value; });
  });

  initMultiInputsInContainer(container, st, row, mode);
  initI18nEditorsInContainer(container, st, row, mode);
  initObjectEditorsInContainer(container, st, row, mode);
  initCalendarDateEditorsInContainer(container, st, row, mode);
  initNumberEditorsInContainer(container, st, row, mode);
  initColorEditorsInContainer(container);
  initAccordionSelectsInContainer(container, st);
  initMultiKindSelectors(container, st, row, { getAtt, createEditInputHtml, initRelationFieldsInContainer });
  initCollectionEditors(container, st, row);
  initSpecialKindEditorsInContainer(container, st, row, mode);
}

export function initMultiInputsInContainer(container, st, row, mode) {
  const isEditMode = ['new', 'new-fast', 'edit', 'multi_edit', 'multi_merge', 'group_edit'].includes(mode);
  container.querySelectorAll('.multi-value-editor').forEach(editor => {
    const colIdx = parseInt(editor.dataset.col);
    const baseType = editor.dataset.baseType || 'string';
    let values = Array.isArray(row[colIdx]) ? row[colIdx] : [];
    if (!values.length) {
      try { values = JSON.parse(editor.dataset.values || '[]'); } catch(e) { values = []; }
      if (!Array.isArray(values)) values = [];
    }
    editor.innerHTML = '';
    editor._multiValues = values;
    const multiInput = buildMultiInput(values, baseType, isEditMode, (newArr) => {
      row[colIdx] = newArr;
      editor._multiValues = newArr;
    });
    editor.appendChild(multiInput);
    row[colIdx] = values;
  });
}

export function buildI18nEditor(obj, editable, onChange) {
  const wrapper = document.createElement('div');
  wrapper.className = 'i18n-editor-wrapper';

  function getUsedCodes() {
    const codes = [];
    wrapper.querySelectorAll('.i18n-entry-select').forEach(sel => {
      if (sel.value) codes.push(sel.value);
    });
    return codes;
  }

  function buildLangSelect(selectedCode, usedCodes) {
    const select = document.createElement('select');
    select.className = 'i18n-entry-select';
    const langKeys = Object.keys(ALL_LANGUAGES);
    langKeys.forEach(code => {
      if (code !== selectedCode && usedCodes.includes(code)) return;
      const opt = document.createElement('option');
      opt.value = code;
      opt.textContent = code + ' — ' + ALL_LANGUAGES[code];
      if (code === selectedCode) opt.selected = true;
      select.appendChild(opt);
    });
    return select;
  }

  function collectValues() {
    const result = {};
    wrapper.querySelectorAll('.i18n-entry').forEach(entry => {
      const sel = entry.querySelector('.i18n-entry-select');
      const inp = entry.querySelector('.i18n-entry-input');
      if (sel && sel.value) result[sel.value] = inp ? inp.value : '';
    });
    if (onChange) onChange(result);
  }

  function refreshSelects() {
    const used = getUsedCodes();
    wrapper.querySelectorAll('.i18n-entry').forEach(entry => {
      const sel = entry.querySelector('.i18n-entry-select');
      const currentVal = sel.value;
      const newSel = buildLangSelect(currentVal, used);
      newSel.className = sel.className;
      newSel.addEventListener('change', () => { collectValues(); refreshSelects(); });
      sel.replaceWith(newSel);
    });
  }

  function addEntry(code, text) {
    const used = getUsedCodes();
    const entry = document.createElement('div');
    entry.className = 'i18n-entry';

    const sel = buildLangSelect(code, used);
    sel.addEventListener('change', () => { collectValues(); refreshSelects(); });
    entry.appendChild(sel);

    const inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'i18n-entry-input';
    inp.value = text || '';
    inp.addEventListener('input', collectValues);
    entry.appendChild(inp);

    if (editable) {
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'multi-input-remove';
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => {
        entry.remove();
        collectValues();
        refreshSelects();
      });
      entry.appendChild(removeBtn);
    }

    const list = wrapper.querySelector('.i18n-list');
    list.appendChild(entry);
    refreshSelects();
  }

  const list = document.createElement('div');
  list.className = 'i18n-list';
  wrapper.appendChild(list);

  const entries = obj && typeof obj === 'object' ? Object.entries(obj) : [];
  entries.forEach(([code, text]) => addEntry(code, text));

  if (editable) {
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'multi-input-add multi-input-add-round';
    addBtn.textContent = '+';
    addBtn.addEventListener('click', () => {
      const used = getUsedCodes();
      const langKeys = Object.keys(ALL_LANGUAGES);
      const nextCode = langKeys.find(c => !used.includes(c)) || '';
      if (!nextCode) return;
      addEntry(nextCode, '');
      collectValues();
    });
    wrapper.appendChild(addBtn);
  }

  return wrapper;
}

export function buildArrayOfObjectsEditor(arr, editable, onChange) {
  const wrapper = document.createElement('div');
  wrapper.className = 'array-obj-editor-wrapper';
  const items = arr.map(item => {
    if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
      const entries = Object.entries(item);
      if (entries.length === 1) {
        return { key: entries[0][0], value: entries[0][1] };
      }
      return { key: '', value: item };
    }
    return { key: '', value: item };
  });

  function serialize() {
    const result = items.map(it => {
      if (it.key) {
        return { [it.key]: it.value };
      }
      return it.value;
    });
    if (onChange) onChange(result);
  }

  function renderItems() {
    wrapper.innerHTML = '';
    const list = document.createElement('div');
    list.className = 'array-obj-editor-list';

    items.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'array-obj-editor-item';

      const keyInput = document.createElement('input');
      keyInput.type = 'text';
      keyInput.className = 'relation-input array-obj-editor-key';
      keyInput.placeholder = t('relation.objecteditor.item_key');
      keyInput.value = item.key || '';
      keyInput.readOnly = !editable;
      keyInput.addEventListener('input', () => {
        items[idx].key = keyInput.value;
        serialize();
      });
      row.appendChild(keyInput);

      const valueContainer = document.createElement('div');
      valueContainer.className = 'array-obj-editor-value';

      if (item.value !== null && typeof item.value === 'object' && !Array.isArray(item.value)) {
        if (isI18nObject(item.value)) {
          const i18nEd = buildI18nEditor(item.value, editable, (newVal) => {
            items[idx].value = newVal;
            serialize();
          });
          valueContainer.appendChild(i18nEd);
        } else {
          const objEd = buildObjectEditor(item.value, editable, (newVal) => {
            items[idx].value = newVal;
            serialize();
          });
          valueContainer.appendChild(objEd);
        }
      } else if (Array.isArray(item.value)) {
        const hasObjects = item.value.some(v => v !== null && typeof v === 'object' && !Array.isArray(v));
        if (hasObjects) {
          const nested = buildArrayOfObjectsEditor(item.value, editable, (newVal) => {
            items[idx].value = newVal;
            serialize();
          });
          valueContainer.appendChild(nested);
        } else {
          const mi = buildMultiInput([...item.value], 'string', editable, (newArr) => {
            items[idx].value = newArr;
            serialize();
          });
          valueContainer.appendChild(mi);
        }
      } else {
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'relation-input input-size-long';
        inp.value = item.value !== null && item.value !== undefined ? String(item.value) : '';
        inp.readOnly = !editable;
        inp.addEventListener('input', () => {
          items[idx].value = inp.value;
          serialize();
        });
        valueContainer.appendChild(inp);
      }
      row.appendChild(valueContainer);

      if (editable) {
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'multi-input-remove';
        removeBtn.innerHTML = '✕';
        removeBtn.title = t('relation.objecteditor.remove_title');
        removeBtn.addEventListener('click', () => {
          items.splice(idx, 1);
          renderItems();
          serialize();
        });
        row.appendChild(removeBtn);
      }

      list.appendChild(row);
    });

    wrapper.appendChild(list);

    if (editable) {
      const btnRow = document.createElement('div');
      btnRow.className = 'array-obj-editor-buttons';

      const addObjBtn = document.createElement('button');
      addObjBtn.type = 'button';
      addObjBtn.className = 'object-editor-add-btn';
      addObjBtn.textContent = '+ ' + t('relation.objecteditor.add_object');
      addObjBtn.addEventListener('click', () => {
        items.push({ key: '', value: {} });
        renderItems();
        serialize();
      });
      btnRow.appendChild(addObjBtn);

      const addValBtn = document.createElement('button');
      addValBtn.type = 'button';
      addValBtn.className = 'object-editor-add-btn';
      addValBtn.textContent = '+ ' + t('relation.objecteditor.add_value');
      addValBtn.addEventListener('click', () => {
        items.push({ key: '', value: '' });
        renderItems();
        serialize();
      });
      btnRow.appendChild(addValBtn);

      wrapper.appendChild(btnRow);
    }
  }

  renderItems();
  return wrapper;
}

export function buildObjectEditor(obj, editable, onChange, title) {
  const wrapper = document.createElement('div');
  wrapper.className = 'object-editor-wrapper';

  if (title) {
    const titleEl = document.createElement('div');
    titleEl.className = 'object-editor-title';
    titleEl.textContent = title;
    wrapper.appendChild(titleEl);
  }

  const entries = obj && typeof obj === 'object' ? Object.entries(obj) : [];
  const container = document.createElement('div');
  container.className = 'object-editor-fields object-editor-vertical';

  function collectValues() {
    const result = {};
    container.querySelectorAll(':scope > .object-editor-field').forEach(field => {
      const key = field.dataset.key;
      const gatherer = field._gatherValue;
      if (key && gatherer) result[key] = gatherer();
    });
    if (onChange) onChange(result);
  }

  function getExistingKeys() {
    const keys = [];
    container.querySelectorAll(':scope > .object-editor-field').forEach(f => {
      if (f.dataset.key) keys.push(f.dataset.key);
    });
    return keys;
  }

  function buildFieldRow(key, value) {
    const field = document.createElement('div');
    field.className = 'object-editor-field';
    field.dataset.key = key;

    const label = document.createElement('label');
    label.className = 'object-editor-label';
    label.textContent = key;
    field.appendChild(label);

    const valueContainer = document.createElement('div');
    valueContainer.className = 'object-editor-value';

    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      if (isI18nObject(value)) {
        const i18nEd = buildI18nEditor(value, editable, (newVal) => {
          field._currentValue = newVal;
          collectValues();
        });
        field._gatherValue = () => field._currentValue || value;
        field._currentValue = value;
        valueContainer.appendChild(i18nEd);
      } else {
        const objEd = buildObjectEditor(value, editable, (newVal) => {
          field._currentValue = newVal;
          collectValues();
        });
        field._gatherValue = () => field._currentValue || value;
        field._currentValue = value;
        valueContainer.appendChild(objEd);
      }
    } else if (Array.isArray(value)) {
      const hasObjects = value.some(v => v !== null && typeof v === 'object' && !Array.isArray(v));
      if (hasObjects) {
        field._currentValue = value.map(v => typeof v === 'object' && v !== null ? { ...v } : v);
        const arrObjEd = buildArrayOfObjectsEditor([...value], editable, (newArr) => {
          field._currentValue = newArr;
          collectValues();
        });
        field._gatherValue = () => field._currentValue;
        valueContainer.appendChild(arrObjEd);
      } else {
        const baseKinds = value.map(v => {
          if (typeof v === 'boolean') return 'boolean';
          if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float';
          return 'string';
        });
        const unique = [...new Set(baseKinds)];
        const baseType = unique.length === 1 ? unique[0] : 'string';
        field._currentValue = [...value];
        const multiInput = buildMultiInput([...value], baseType, editable, (newArr) => {
          field._currentValue = newArr;
          collectValues();
        });
        field._gatherValue = () => field._currentValue;
        valueContainer.appendChild(multiInput);
      }
    } else if (typeof value === 'boolean') {
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = value;
      cb.disabled = !editable;
      cb.addEventListener('change', collectValues);
      field._gatherValue = () => cb.checked;
      valueContainer.appendChild(cb);
    } else if (typeof value === 'number') {
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.className = 'relation-input input-size-medium';
      inp.value = value;
      inp.readOnly = !editable;
      if (!Number.isInteger(value)) inp.step = 'any';
      inp.addEventListener('input', collectValues);
      field._gatherValue = () => {
        const v = inp.value;
        return v === '' ? null : (inp.step === 'any' ? parseFloat(v) : parseInt(v));
      };
      valueContainer.appendChild(inp);
    } else {
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'relation-input input-size-long';
      inp.value = value !== null && value !== undefined ? String(value) : '';
      inp.readOnly = !editable;
      inp.addEventListener('input', collectValues);
      field._gatherValue = () => inp.value;
      valueContainer.appendChild(inp);
    }

    field.appendChild(valueContainer);

    if (editable) {
      const delBtn = document.createElement('button');
      delBtn.className = 'object-editor-delete-btn';
      delBtn.type = 'button';
      delBtn.innerHTML = '&times;';
      delBtn.title = t('relation.objecteditor.remove_title');
      delBtn.addEventListener('click', () => {
        field.remove();
        collectValues();
      });
      field.appendChild(delBtn);
    }

    return field;
  }

  entries.forEach(([key, value]) => {
    container.appendChild(buildFieldRow(key, value));
  });

  wrapper.appendChild(container);

  if (editable) {
    const addBtn = document.createElement('button');
    addBtn.className = 'object-editor-add-btn';
    addBtn.type = 'button';
    addBtn.textContent = '+';
    addBtn.title = t('relation.objecteditor.add_title');

    const addRow = document.createElement('div');
    addRow.className = 'object-editor-add-row';
    addRow.style.display = 'none';

    const keyInput = document.createElement('input');
    keyInput.type = 'text';
    keyInput.className = 'relation-input input-size-medium';
    keyInput.placeholder = t('relation.objecteditor.key_placeholder');

    const typeSelect = document.createElement('select');
    typeSelect.className = 'relation-input';
    typeSelect.style.cssText = 'width:auto;min-width:70px;';
    [['string', 'text'], ['i18n', 'i18n'], ['object', '{ }'], ['array', '[ {key:i18n} ]']].forEach(([val, label]) => {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = label;
      typeSelect.appendChild(opt);
    });

    const valInput = document.createElement('input');
    valInput.type = 'text';
    valInput.className = 'relation-input input-size-long';
    valInput.placeholder = t('relation.objecteditor.value_placeholder');

    typeSelect.addEventListener('change', () => {
      valInput.style.display = typeSelect.value === 'string' ? '' : 'none';
    });

    const confirmBtn = document.createElement('button');
    confirmBtn.className = 'object-editor-confirm-btn';
    confirmBtn.type = 'button';
    confirmBtn.innerHTML = '&#10003;';
    confirmBtn.title = t('relation.objecteditor.save_title');

    addRow.appendChild(keyInput);
    addRow.appendChild(typeSelect);
    addRow.appendChild(valInput);
    addRow.appendChild(confirmBtn);

    addBtn.addEventListener('click', () => {
      addRow.style.display = addRow.style.display === 'none' ? 'flex' : 'none';
      if (addRow.style.display !== 'none') {
        keyInput.value = '';
        valInput.value = '';
        keyInput.focus();
      }
    });

    function confirmAdd() {
      const newKey = keyInput.value.trim();
      if (!newKey) {
        showToast(t('relation.objecteditor.key_empty'), 'error');
        return;
      }
      if (getExistingKeys().includes(newKey)) {
        showToast(t('relation.objecteditor.key_exists'), 'error');
        return;
      }
      const selectedType = typeSelect.value;
      let newVal;
      if (selectedType === 'i18n') {
        newVal = {};
      } else if (selectedType === 'object') {
        newVal = {};
      } else if (selectedType === 'array') {
        newVal = [{ '': {} }];
      } else {
        newVal = valInput.value;
      }
      container.appendChild(buildFieldRow(newKey, newVal));
      collectValues();
      keyInput.value = '';
      valInput.value = '';
      typeSelect.value = 'string';
      valInput.style.display = '';
      addRow.style.display = 'none';
    }

    confirmBtn.addEventListener('click', confirmAdd);
    keyInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); valInput.focus(); } });
    valInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); confirmAdd(); } });

    wrapper.appendChild(addRow);
    wrapper.appendChild(addBtn);
  }

  return wrapper;
}

export function initI18nEditorsInContainer(container, st, row, mode) {
  const isEditMode = ['new', 'new-fast', 'edit', 'multi_edit', 'multi_merge', 'group_edit'].includes(mode);
  container.querySelectorAll('.i18n-editor').forEach(editor => {
    const colIdx = parseInt(editor.dataset.col);
    const values = (row[colIdx] && typeof row[colIdx] === 'object' && !Array.isArray(row[colIdx])) ? row[colIdx] : {};
    row[colIdx] = values;
    editor.innerHTML = '';
    const i18nWidget = buildI18nEditor(values, isEditMode, (newVal) => {
      row[colIdx] = newVal;
    });
    editor.appendChild(i18nWidget);
  });
}

export function initObjectEditorsInContainer(container, st, row, mode) {
  const isEditMode = ['new', 'new-fast', 'edit', 'multi_edit', 'multi_merge', 'group_edit'].includes(mode);
  container.querySelectorAll('.object-editor').forEach(editor => {
    const colIdx = parseInt(editor.dataset.col);
    const values = (row[colIdx] && typeof row[colIdx] === 'object' && !Array.isArray(row[colIdx])) ? row[colIdx] : {};
    row[colIdx] = values;
    editor.innerHTML = '';
    const objWidget = buildObjectEditor(values, isEditMode, (newVal) => {
      row[colIdx] = newVal;
    });
    editor.appendChild(objWidget);
  });
}

export function initCalendarDateEditorsInContainer(container, st, row, mode) {
  const isEditMode = ['new', 'new-fast', 'edit', 'multi_edit', 'multi_merge', 'group_edit'].includes(mode);
  container.querySelectorAll('.calendar-date-editor').forEach(editor => {
    const colIdx = parseInt(editor.dataset.col);
    const dateCfg = getColumnDateConfig(colIdx, st);
    if (!dateCfg) return;
    let currentValue = row[colIdx];
    if (currentValue === undefined || currentValue === null) {
      try { currentValue = JSON.parse(editor.dataset.value || 'null'); } catch(e) { currentValue = null; }
    }
    editor.innerHTML = '';
    const calInput = buildCalendarDateInput(currentValue, dateCfg, isEditMode, (newVal) => {
      row[colIdx] = newVal;
    });
    editor.appendChild(calInput);
  });
}

export function initNumberEditorsInContainer(container, st, row, mode) {
  const isEditMode = ['new', 'new-fast', 'edit', 'multi_edit', 'multi_merge', 'group_edit'].includes(mode);
  container.querySelectorAll('.number-input-wrapper').forEach(wrapper => {
    const colIdx = parseInt(wrapper.dataset.col);
    if (isNaN(colIdx)) return;
    const input = wrapper.querySelector('.number-input');
    if (!input) return;
    const numCfg = getNumberConfig(getAtt(st, colIdx));
    input.addEventListener('blur', () => {
      const raw = input.value.trim();
      if (!raw) {
        input.classList.remove('number-input-invalid');
        input.title = '';
        return;
      }
      const parsed = parseNumberInput(raw, numCfg);
      if (parsed.value === null) {
        input.classList.add('number-input-invalid');
        const msg = formatValidationError('value_parse_error', numCfg);
        input.title = msg;
        showToast(msg, 'error');
        return;
      }
      const valErrors = validateNumberValue(parsed, numCfg);
      if (valErrors.length > 0) {
        input.classList.add('number-input-invalid');
        const msgs = valErrors.map(e => formatValidationError(e, numCfg));
        input.title = msgs.join(', ');
        showToast(msgs.join('\n'), 'error');
      } else {
        input.classList.remove('number-input-invalid');
        input.title = '';
      }
    });
  });
}

export function initColorEditorsInContainer(container) {
  container.querySelectorAll('.color-edit-palette-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const colIdx = btn.dataset.col;
      const row = btn.closest('.color-edit-row') || btn.closest('.color-inline-row');
      if (!row) return;
      const input = row.querySelector('input[type="color"]');
      if (!input) return;
      showColorPaletteForInput(input);
    });
  });
  container.querySelectorAll('.color-edit-named-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const colIdx = btn.dataset.col;
      const row = btn.closest('.color-edit-row') || btn.closest('.color-inline-row');
      if (!row) return;
      const input = row.querySelector('input[type="color"]');
      if (!input) return;
      showNamedColorsDialog(input.value, (hex) => {
        input.value = hex;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });
  });
}

export function initSpecialKindEditorsInContainer(container, st, row, mode) {
  const isEditMode = ['new', 'new-fast', 'edit', 'multi_edit', 'multi_merge', 'group_edit'].includes(mode);
  const rowIdx = st.relation.items.indexOf(row);

  container.querySelectorAll('.guid-edit-wrapper').forEach(wrapper => {
    const colIdx = parseInt(wrapper.dataset.col);
    wrapper.innerHTML = '';
    const cell = createInputForType('guid', row[colIdx], rowIdx >= 0 ? rowIdx : 0, colIdx, isEditMode, st);
    wrapper.appendChild(cell);
    if (cell._getValue) wrapper._getValue = cell._getValue;
  });

  container.querySelectorAll('.ulid-edit-wrapper').forEach(wrapper => {
    const colIdx = parseInt(wrapper.dataset.col);
    wrapper.innerHTML = '';
    const cell = createInputForType('ulid', row[colIdx], rowIdx >= 0 ? rowIdx : 0, colIdx, isEditMode, st);
    wrapper.appendChild(cell);
    if (cell._getValue) wrapper._getValue = cell._getValue;
  });

  container.querySelectorAll('.fid-edit-wrapper').forEach(wrapper => {
    const colIdx = parseInt(wrapper.dataset.col);
    wrapper.innerHTML = '';
    const cell = createInputForType('fid', row[colIdx], rowIdx >= 0 ? rowIdx : 0, colIdx, isEditMode, st);
    wrapper.appendChild(cell);
    if (cell._getValue) wrapper._getValue = cell._getValue;
  });

  container.querySelectorAll('.credit-card-edit-wrapper').forEach(wrapper => {
    const colIdx = parseInt(wrapper.dataset.col);
    wrapper.innerHTML = '';
    const cell = createInputForType('credit_card', row[colIdx], rowIdx >= 0 ? rowIdx : 0, colIdx, isEditMode, st);
    wrapper.appendChild(cell);
  });

  container.querySelectorAll('.bank-account-edit-wrapper').forEach(wrapper => {
    const colIdx = parseInt(wrapper.dataset.col);
    wrapper.innerHTML = '';
    const cell = createInputForType('bank_account', row[colIdx], rowIdx >= 0 ? rowIdx : 0, colIdx, isEditMode, st);
    wrapper.appendChild(cell);
  });

  container.querySelectorAll('.regex-edit-wrapper').forEach(wrapper => {
    const colIdx = parseInt(wrapper.dataset.col);
    wrapper.innerHTML = '';
    const cell = createInputForType('regular_expression', row[colIdx], rowIdx >= 0 ? rowIdx : 0, colIdx, isEditMode, st);
    wrapper.appendChild(cell);
  });

  container.querySelectorAll('.code-edit-wrapper').forEach(wrapper => {
    const colIdx = parseInt(wrapper.dataset.col);
    wrapper.innerHTML = '';
    const cell = createInputForType('code', row[colIdx], rowIdx >= 0 ? rowIdx : 0, colIdx, isEditMode, st);
    wrapper.appendChild(cell);
  });

  container.querySelectorAll('.isbn-edit-wrapper').forEach(wrapper => {
    const colIdx = parseInt(wrapper.dataset.col);
    wrapper.innerHTML = '';
    const cell = createInputForType('isbn', row[colIdx], rowIdx >= 0 ? rowIdx : 0, colIdx, isEditMode, st);
    wrapper.appendChild(cell);
  });
}

export function showColorPaletteForInput(inputElement) {
  closeChildDialogs();

  const dialog = document.createElement('div');
  dialog.className = 'color-palette-dialog';

  let palettesHtml = '';
  for (const [key, palette] of Object.entries(COLOR_PALETTES)) {
    palettesHtml += `
      <div class="palette-section" data-palette="${key}">
        <div class="palette-name">${palette.name}</div>
        <div class="palette-colors">
          ${palette.colors.map(c => {
            const textColor = getContrastTextColor(c);
            const ratio = getWcagContrastRatio(c, textColor);
            const wcagLevel = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA Large' : 'Below AA';
            const showT = textColor === '#ffffff';
            return `<button class="color-swatch" data-color="${c}" style="background-color: ${c}" title="${tf('relation.color.contrast', { ratio: ratio.toFixed(1), level: wcagLevel })}">${showT ? '<span style="color: white; font-size: 10px; font-weight: bold;">T</span>' : ''}</button>`;
          }).join('')}
        </div>
      </div>
    `;
  }

  dialog.innerHTML = `
    <div class="color-palette-header">
      <span>${t('relation.color.select_color')}</span>
      <span class="info-badge" data-info-text="${t('relation.color.wcag_info')}" style="cursor:pointer">ⓘ</span>
      <button class="btn-close-dialog" data-testid="button-close-palette-dialog">✕</button>
    </div>
    <div class="color-palettes-container">
      ${palettesHtml}
    </div>
  `;

  document.body.appendChild(dialog);

  dialog.querySelector('.btn-close-dialog').addEventListener('click', () => dialog.remove());

  dialog.querySelectorAll('.info-badge[data-info-text]').forEach(badge => {
    badge.addEventListener('click', (e) => {
      e.stopPropagation();
      const existing = dialog.querySelector('.info-badge-popup');
      if (existing) { existing.remove(); return; }
      const popup = document.createElement('div');
      popup.className = 'info-badge-popup';
      popup.textContent = badge.dataset.infoText;
      badge.parentElement.style.position = 'relative';
      badge.parentElement.appendChild(popup);
      const dismiss = (ev) => {
        if (!popup.contains(ev.target) && ev.target !== badge) {
          popup.remove();
          document.removeEventListener('click', dismiss);
        }
      };
      setTimeout(() => document.addEventListener('click', dismiss), 0);
    });
  });

  dialog.querySelectorAll('.color-swatch').forEach(swatch => {
    swatch.addEventListener('click', () => {
      inputElement.value = swatch.dataset.color;
      inputElement.dispatchEvent(new Event('input', { bubbles: true }));
      inputElement.dispatchEvent(new Event('change', { bubbles: true }));
      dialog.remove();
    });
  });
}

export function showNamedColorsDialog(currentColor, onSelect) {
  closeChildDialogs();

  const panels = ['reds', 'yellow_orange_brown', 'light_blues_greens', 'greens', 'dark_blues', 'purple_violet', 'grays'];
  const colNames = Object.keys(NAMED_COLORS_RELATION.columns);
  const hexIdx = colNames.indexOf('hex');
  const nameIdx = colNames.indexOf('name');
  const panelIdx = colNames.indexOf('panel');
  const xIdx = colNames.indexOf('x');
  const yIdx = colNames.indexOf('y');

  const lang = window.currentLang || 'pt';
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

  const overlay = document.createElement('div');
  overlay.className = 'named-colors-dialog';

  let panelRadiosHtml = panels.map((p, i) =>
    `<label class="named-colors-panel-radio"><input type="radio" name="nc-panel" value="${p}" ${i === 0 ? 'checked' : ''}> ${t('relation.color.panel_' + p)}</label>`
  ).join('');

  overlay.innerHTML = `
    <div class="named-colors-dialog-content">
      <div class="color-palette-header">
        <span>${t('relation.color.named_colors')}</span>
        <button class="btn-close-dialog" data-testid="button-close-named-colors-dialog">✕</button>
      </div>
      <div class="named-colors-toolbar">
        <div class="named-colors-panel-radios">${panelRadiosHtml}</div>
        <div class="named-colors-bg-toggle">
          <button class="bg-btn-white ${isDark ? '' : 'active'}" data-bg="white" data-testid="button-nc-bg-white" title="White background">⬜</button>
          <button class="bg-btn-black ${isDark ? 'active' : ''}" data-bg="black" data-testid="button-nc-bg-black" title="Black background">⬛</button>
          <button class="nc-download-btn" data-testid="button-nc-download-png" title="Download PNG">⬇ ${t('relation.color.download_png')}</button>
        </div>
      </div>
      <div class="named-colors-scatter ${isDark ? 'bg-black' : 'bg-white'}" data-testid="named-colors-scatter"></div>
    </div>
  `;

  document.body.appendChild(overlay);

  const scatter = overlay.querySelector('.named-colors-scatter');
  let currentCanvas = null;
  let currentDots = [];

  const tooltip = document.createElement('div');
  tooltip.className = 'nc-canvas-tooltip';
  tooltip.style.display = 'none';
  scatter.appendChild(tooltip);

  function getColorName(row) {
    const nameVal = row[nameIdx];
    if (nameVal && typeof nameVal === 'object') {
      return nameVal[lang] || nameVal.en || nameVal.pt || '';
    }
    return String(nameVal || '');
  }

  function forceDirectedLayout(dots, W, H) {
    const DOT_R = 10;
    const MIN_DIST = DOT_R * 2 + 2;
    const SPRING_K = 0.05;
    const MAX_ITER = 200;

    for (let iter = 0; iter < MAX_ITER; iter++) {
      let moved = false;
      for (let i = 0; i < dots.length; i++) {
        let fx = 0, fy = 0;
        for (let j = 0; j < dots.length; j++) {
          if (i === j) continue;
          const dx = dots[i].px - dots[j].px;
          const dy = dots[i].py - dots[j].py;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < MIN_DIST && dist > 0.01) {
            const force = (MIN_DIST - dist) / dist * 0.5;
            fx += dx * force;
            fy += dy * force;
          }
        }
        fx += (dots[i].origPx - dots[i].px) * SPRING_K;
        fy += (dots[i].origPy - dots[i].py) * SPRING_K;
        if (Math.abs(fx) > 0.1 || Math.abs(fy) > 0.1) {
          dots[i].px = Math.max(DOT_R, Math.min(W - DOT_R, dots[i].px + fx));
          dots[i].py = Math.max(DOT_R, Math.min(H - DOT_R, dots[i].py + fy));
          moved = true;
        }
      }
      if (!moved) break;
    }
    return dots;
  }

  function placeLabelsSmart(dots, ctx, W, H) {
    const DOT_R = 10;
    const FONT_SIZE = 9;
    const LABEL_PAD = 3;
    const LABEL_H = FONT_SIZE + LABEL_PAD * 2;
    const GAP = 2;
    ctx.font = FONT_SIZE + 'px sans-serif';

    const placedLabels = [];

    function rectsOverlap(a, b) {
      return !(a.x + a.w < b.x || b.x + b.w < a.x || a.y + a.h < b.y || b.y + b.h < a.y);
    }

    function rectOverlapsDot(rect) {
      for (const d of dots) {
        const cx = d.px, cy = d.py;
        const nearX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
        const nearY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
        if ((nearX - cx) * (nearX - cx) + (nearY - cy) * (nearY - cy) < DOT_R * DOT_R) return true;
      }
      return false;
    }

    function rectOverlapsPlaced(rect) {
      for (const p of placedLabels) {
        if (rectsOverlap(rect, p)) return true;
      }
      return false;
    }

    function lineOverlapsDot(x, y1, y2, skipDot) {
      const minY = Math.min(y1, y2);
      const maxY = Math.max(y1, y2);
      for (const d of dots) {
        if (d === skipDot) continue;
        if (Math.abs(d.px - x) < DOT_R && d.py > minY - DOT_R && d.py < maxY + DOT_R) return true;
      }
      return false;
    }

    function lineOverlapsLabel(x, y1, y2) {
      const minY = Math.min(y1, y2);
      const maxY = Math.max(y1, y2);
      for (const p of placedLabels) {
        if (x >= p.x && x <= p.x + p.w && maxY >= p.y && minY <= p.y + p.h) return true;
      }
      return false;
    }

    function tryPlace(lx, ly, tw) {
      const rect = { x: lx, y: ly, w: tw + LABEL_PAD * 2, h: LABEL_H };
      if (rect.x < 0 || rect.y < 0 || rect.x + rect.w > W || rect.y + rect.h > H) return false;
      if (rectOverlapsDot(rect)) return false;
      if (rectOverlapsPlaced(rect)) return false;
      return true;
    }

    function clampLabelX(dotPx, labelW) {
      let lx = dotPx - labelW / 2;
      if (lx < 0) lx = 0;
      if (lx + labelW > W) lx = W - labelW;
      return lx;
    }

    const sorted = dots.slice().sort((a, b) => a.py - b.py);

    function setLabel(dot, lx, ly, labelW, callout) {
      dot.labelRect = { x: lx, y: ly, w: labelW, h: LABEL_H };
      dot.labelX = lx + LABEL_PAD;
      dot.labelY = ly + FONT_SIZE + LABEL_PAD - 2;
      dot.calloutLine = callout;
      placedLabels.push(dot.labelRect);
    }

    sorted.forEach(dot => {
      const tw = ctx.measureText(dot.name).width;
      const labelW = tw + LABEL_PAD * 2;
      const centeredX = clampLabelX(dot.px, labelW);
      const midY = dot.py - LABEL_H / 2;
      let placed = false;

      const adjacent = [
        { lx: centeredX, ly: dot.py - DOT_R - GAP - LABEL_H },
        { lx: centeredX, ly: dot.py + DOT_R + GAP },
        { lx: dot.px + DOT_R + GAP, ly: midY },
        { lx: dot.px - DOT_R - GAP - labelW, ly: midY },
      ];

      for (const pos of adjacent) {
        if (tryPlace(pos.lx, pos.ly, tw)) {
          setLabel(dot, pos.lx, pos.ly, labelW, null);
          placed = true;
          break;
        }
      }

      if (!placed) {
        const steps = [30, 45, 60, 80, 100, 130, 160, 200, 250];
        for (const dist of steps) {
          for (const dir of [-1, 1]) {
            const ly = dot.py + dir * dist - (dir < 0 ? LABEL_H : 0);
            if (tryPlace(centeredX, ly, tw)) {
              const lineEndY = dir < 0 ? ly + LABEL_H : ly;
              if (!lineOverlapsDot(dot.px, dot.py, lineEndY, dot) && !lineOverlapsLabel(dot.px, dot.py, lineEndY)) {
                setLabel(dot, centeredX, ly, labelW, [
                  { x: dot.px, y: dot.py + dir * DOT_R },
                  { x: dot.px, y: dir < 0 ? ly + LABEL_H + 1 : ly - 1 }
                ]);
                placed = true;
                break;
              }
            }
          }
          if (placed) break;
        }
      }

      if (!placed) {
        const steps = [30, 45, 60, 80, 100, 130, 160, 200, 250];
        for (const dist of steps) {
          for (const dir of [-1, 1]) {
            const ly = dot.py + dir * dist - (dir < 0 ? LABEL_H : 0);
            if (tryPlace(centeredX, ly, tw)) {
              setLabel(dot, centeredX, ly, labelW, [
                { x: dot.px, y: dot.py + dir * DOT_R },
                { x: dot.px, y: dir < 0 ? ly + LABEL_H + 1 : ly - 1 }
              ]);
              placed = true;
              break;
            }
          }
          if (placed) break;
        }
      }

      if (!placed) {
        dot.labelRect = null;
        dot.labelX = null;
        dot.labelY = null;
        dot.calloutLine = null;
      }
    });
  }

  function renderPanel(panelKey) {
    scatter.querySelectorAll('canvas').forEach(c => c.remove());
    tooltip.style.display = 'none';

    const items = NAMED_COLORS_RELATION.items.filter(row => row[panelIdx] === panelKey);
    const bgIsWhite = scatter.classList.contains('bg-white');
    const bgColor = bgIsWhite ? '#ffffff' : '#000000';
    const labelColor = bgIsWhite ? '#000000' : '#ffffff';

    const W = scatter.clientWidth || 500;
    const H = scatter.clientHeight || 400;
    const dpr = window.devicePixelRatio || 1;
    const MIN_C = -10;
    const MAX_C = 110;
    const RANGE = MAX_C - MIN_C;
    const DOT_R = 10;

    const canvas = document.createElement('canvas');
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.position = 'absolute';
    canvas.style.left = '0';
    canvas.style.top = '0';
    canvas.style.cursor = 'pointer';
    scatter.insertBefore(canvas, tooltip);
    currentCanvas = canvas;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, W, H);

    let dots = items.map(row => {
      const xVal = row[xIdx] != null ? parseFloat(row[xIdx]) : 50;
      const yVal = row[yIdx] != null ? parseFloat(row[yIdx]) : 50;
      const px = ((xVal - MIN_C) / RANGE) * W;
      const py = H - ((yVal - MIN_C) / RANGE) * H;
      return {
        hex: row[hexIdx],
        name: getColorName(row),
        px, py,
        origPx: px, origPy: py
      };
    });

    dots = forceDirectedLayout(dots, W, H);
    currentDots = dots;

    placeLabelsSmart(dots, ctx, W, H);

    dots.forEach(dot => {
      if (dot.calloutLine) {
        ctx.strokeStyle = labelColor;
        ctx.lineWidth = 0.5;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(dot.calloutLine[0].x, dot.calloutLine[0].y);
        ctx.lineTo(dot.calloutLine[1].x, dot.calloutLine[1].y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });

    dots.forEach(dot => {
      ctx.beginPath();
      ctx.arc(dot.px, dot.py, DOT_R, 0, 2 * Math.PI);
      ctx.fillStyle = dot.hex;
      ctx.fill();
      ctx.strokeStyle = bgIsWhite ? '#333' : '#ccc';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    dots.forEach(dot => {
      if (dot.labelX != null && dot.labelY != null) {
        ctx.fillStyle = labelColor;
        ctx.font = '9px sans-serif';
        ctx.fillText(dot.name, dot.labelX, dot.labelY);
      }
    });

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      let found = null;
      for (const dot of currentDots) {
        const dist = Math.sqrt((mx - dot.px) ** 2 + (my - dot.py) ** 2);
        if (dist <= DOT_R + 2) { found = dot; break; }
      }
      if (found) {
        tooltip.style.display = 'block';
        tooltip.innerHTML = `<span class="nc-tooltip-swatch" style="background:${found.hex}"></span> <b>${escapeHtml(found.name)}</b><br>${found.hex}`;
        tooltip.style.left = (found.px + 15) + 'px';
        tooltip.style.top = (found.py - 10) + 'px';
      } else {
        tooltip.style.display = 'none';
      }
    });

    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      for (const dot of currentDots) {
        const dist = Math.sqrt((mx - dot.px) ** 2 + (my - dot.py) ** 2);
        if (dist <= DOT_R + 2) {
          if (onSelect) {
            onSelect(dot.hex);
            overlay.remove();
          }
          break;
        }
      }
    });
  }

  overlay.querySelector('.btn-close-dialog').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

  overlay.querySelectorAll('input[name="nc-panel"]').forEach(radio => {
    radio.addEventListener('change', () => renderPanel(radio.value));
  });

  overlay.querySelectorAll('.bg-btn-white, .bg-btn-black').forEach(btn => {
    btn.addEventListener('click', () => {
      const bg = btn.dataset.bg;
      scatter.classList.toggle('bg-white', bg === 'white');
      scatter.classList.toggle('bg-black', bg === 'black');
      overlay.querySelector('.bg-btn-white').classList.toggle('active', bg === 'white');
      overlay.querySelector('.bg-btn-black').classList.toggle('active', bg === 'black');
      const checkedRadio = overlay.querySelector('input[name="nc-panel"]:checked');
      if (checkedRadio) renderPanel(checkedRadio.value);
    });
  });

  overlay.querySelector('.nc-download-btn')?.addEventListener('click', () => {
    if (!currentCanvas) return;
    const link = document.createElement('a');
    link.download = 'named-colors.png';
    link.href = currentCanvas.toDataURL('image/png');
    link.click();
  });

  setTimeout(() => renderPanel(panels[0]), 50);
}

export function createEmptyFileRelation() {
  return {
    pot: 'relation',
    guid: '',
    name: 'files',
    columns: { id: 'id', name: 'string', type: 'string', size: 'int', is_image: 'boolean', date: 'datetime' },
    items: [],
    options: {},
    rel_options: { ...DEFAULT_REL_OPTIONS, show_id: false, editable: false }
  };
}

export function processFilesForRelation(files, existingRelation) {
  const rel = existingRelation || createEmptyFileRelation();
  if (!rel.items) rel.items = [];

  const colNames = Object.keys(rel.columns);
  const idIdx = colNames.indexOf('id');
  let minId = 0;
  rel.items.forEach(row => {
    const id = parseInt(row[idIdx]);
    if (!isNaN(id) && id < minId) minId = id;
  });

  const promises = Array.from(files).map((file, i) => {
    return new Promise((resolve) => {
      const isImage = file.type.startsWith('image/');
      const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
      const row = [];
      colNames.forEach(cn => {
        if (cn === 'id') row.push(minId - i - 1);
        else if (cn === 'name') row.push(file.name);
        else if (cn === 'type') row.push(file.type);
        else if (cn === 'size') row.push(file.size);
        else if (cn === 'is_image') row.push(isImage);
        else if (cn === 'date') row.push(now);
        else row.push(null);
      });
      resolve(row);
    });
  });

  return Promise.all(promises).then(rows => {
    rows.forEach(r => rel.items.push(r));
    return rel;
  });
}

export function initFileFieldsInContainer(container, st, row, mode) {
  const fileContainers = container.querySelectorAll('.row-field-file-container');
  fileContainers.forEach(fc => {
    const colIdx = parseInt(fc.dataset.col);
    let fileRel = row[colIdx];
    if (!fileRel || !fileRel.columns) {
      fileRel = createEmptyFileRelation();
      row[colIdx] = fileRel;
    }

    if (fileRel.columns && fileRel.columns.data) {
      const oldCols = Object.keys(fileRel.columns);
      const dataColIdx = oldCols.indexOf('data');
      delete fileRel.columns.data;
      if (fileRel.items && dataColIdx >= 0) {
        fileRel.items = fileRel.items.map(r => {
          const newRow = [...r];
          newRow.splice(dataColIdx, 1);
          return newRow;
        });
      }
    }

    fc.innerHTML = '';

    if (mode === 'view') {
      if (fileRel.items && fileRel.items.length > 0) {
        const relDiv = document.createElement('div');
        relDiv.className = 'row-field-relation-container';
        fc.appendChild(relDiv);
        initRelationInstance(relDiv, fileRel, { showJsonEditor: false, isNested: true });
        renderFileGallery(fc, fileRel);
      } else {
        fc.innerHTML = '<span class="null-value">' + t('relation.file.no_files') + '</span>';
      }
    } else if (mode === 'new-fast') {
      fc.innerHTML = '<span class="null-value">' + t('relation.file.upload_unavailable') + '</span>';
    } else {
      if (fileRel.items && fileRel.items.length > 0) {
        const relDiv = document.createElement('div');
        relDiv.className = 'row-field-relation-container';
        relDiv.style.marginBottom = '8px';
        fc.appendChild(relDiv);
        initRelationInstance(relDiv, { ...fileRel, rel_options: { ...fileRel.rel_options, editable: true } }, { showJsonEditor: false, isNested: true });
        renderFileGallery(fc, fileRel);
      }

      const zone = document.createElement('div');
      zone.className = 'file-upload-zone';
      zone.innerHTML = '<span class="upload-icon">📁</span><span class="upload-text">' + t('relation.file.drag_or_click') + '</span>';

      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.multiple = true;
      fileInput.style.display = 'none';

      const progressDiv = document.createElement('div');
      progressDiv.className = 'file-upload-progress';
      progressDiv.style.display = 'none';
      progressDiv.innerHTML = '<div class="file-upload-progress-bar"><div class="progress-fill"></div></div><div class="file-upload-progress-text"></div>';

      zone.addEventListener('click', () => fileInput.click());
      zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag-over'); });
      zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
      zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('drag-over');
        handleFileUpload(e.dataTransfer.files);
      });
      fileInput.addEventListener('change', () => {
        if (fileInput.files.length > 0) handleFileUpload(fileInput.files);
      });

      const handleFileUpload = (files) => {
        progressDiv.style.display = 'block';
        const fill = progressDiv.querySelector('.progress-fill');
        const text = progressDiv.querySelector('.file-upload-progress-text');
        fill.style.width = '30%';
        text.textContent = tf('relation.misc.processing_files', {count: files.length});

        processFilesForRelation(files, fileRel).then(updatedRel => {
          row[colIdx] = updatedRel;
          fill.style.width = '100%';
          text.textContent = tf('relation.misc.files_added', {count: files.length});
          showToast(tf('relation.toast.files_added', {count: files.length}), 'success');

          setTimeout(() => {
            progressDiv.style.display = 'none';
            fill.style.width = '0%';
          }, 1500);

          const existingRel = fc.querySelector('.row-field-relation-container');
          if (existingRel) existingRel.remove();
          const existingGallery = fc.querySelector('.file-gallery-accordion');
          if (existingGallery) existingGallery.remove();

          const relDiv = document.createElement('div');
          relDiv.className = 'row-field-relation-container';
          relDiv.style.marginBottom = '8px';
          fc.insertBefore(relDiv, zone);
          initRelationInstance(relDiv, { ...updatedRel, rel_options: { ...updatedRel.rel_options, editable: true } }, { showJsonEditor: false, isNested: true });
          renderFileGallery(fc, updatedRel, zone);
        }).catch(err => {
          fill.style.width = '0%';
          text.textContent = t('relation.misc.error_prefix') + err.message;
          showToast(t('relation.toast.files_error'), 'error');
        });
      };

      fc.appendChild(zone);
      fc.appendChild(fileInput);
      fc.appendChild(progressDiv);
    }
  });
}

export function renderFileGallery(container, fileRel, insertBefore) {
  if (!fileRel || !fileRel.items || fileRel.items.length === 0) return;

  const colNames = Object.keys(fileRel.columns);
  const isImageIdx = colNames.indexOf('is_image');
  const dataIdx = colNames.indexOf('data');
  const typeIdx = colNames.indexOf('type');
  const nameIdx = colNames.indexOf('name');

  const hasData = dataIdx >= 0;
  const images = hasData
    ? fileRel.items.filter(row => row[isImageIdx] === true && row[dataIdx])
    : fileRel.items.filter(row => row[isImageIdx] === true);
  if (images.length === 0) return;

  const existing = container.querySelector('.file-gallery-accordion');
  if (existing) existing.remove();

  const galleryPerPage = 6;
  let currentPage = 1;
  const totalPages = Math.ceil(images.length / galleryPerPage);

  const accordion = document.createElement('div');
  accordion.className = 'file-gallery-accordion';

  const header = document.createElement('div');
  header.className = 'file-gallery-header';
  header.innerHTML = '<span class="accordion-arrow">▶</span> Galeria de Imagens (' + images.length + ')';

  const content = document.createElement('div');
  content.className = 'file-gallery-content';

  const renderPage = () => {
    const startIdx = (currentPage - 1) * galleryPerPage;
    const pageImages = images.slice(startIdx, startIdx + galleryPerPage);

    let html = '<div class="file-gallery-grid">';
    pageImages.forEach(row => {
      const name = row[nameIdx] || '';
      if (hasData && row[dataIdx]) {
        const mimeType = row[typeIdx] || 'image/png';
        const dataUri = 'data:' + mimeType + ';base64,' + row[dataIdx];
        html += '<div class="file-gallery-item">';
        html += '<img src="' + dataUri + '" alt="' + escapeHtml(name) + '" loading="lazy">';
        html += '<div class="file-gallery-name" title="' + escapeHtml(name) + '">' + escapeHtml(name) + '</div>';
        html += '</div>';
      } else {
        html += '<div class="file-gallery-item">';
        html += '<div class="file-gallery-placeholder">🖼️</div>';
        html += '<div class="file-gallery-name" title="' + escapeHtml(name) + '">' + escapeHtml(name) + '</div>';
        html += '</div>';
      }
    });
    html += '</div>';

    if (totalPages > 1) {
      html += '<div class="file-gallery-pagination">';
      html += '<button class="btn btn-outline btn-sm gallery-prev" ' + (currentPage <= 1 ? 'disabled' : '') + '>⟨</button>';
      html += '<span>' + t('relation.pagination.page') + ' ' + currentPage + ' ' + t('relation.pagination.of') + ' ' + totalPages + '</span>';
      html += '<button class="btn btn-outline btn-sm gallery-next" ' + (currentPage >= totalPages ? 'disabled' : '') + '>⟩</button>';
      html += '</div>';
    }

    content.innerHTML = html;

    content.querySelector('.gallery-prev')?.addEventListener('click', () => {
      if (currentPage > 1) { currentPage--; renderPage(); }
    });
    content.querySelector('.gallery-next')?.addEventListener('click', () => {
      if (currentPage < totalPages) { currentPage++; renderPage(); }
    });
  };

  header.addEventListener('click', () => {
    header.classList.toggle('expanded');
    content.classList.toggle('expanded');
    if (content.classList.contains('expanded') && content.innerHTML === '') {
      renderPage();
    }
  });

  accordion.appendChild(header);
  accordion.appendChild(content);

  if (insertBefore) {
    container.insertBefore(accordion, insertBefore);
  } else {
    container.appendChild(accordion);
  }
}

export function closeRowOperationPanel(st) {
  const singleItemMode = resolveSingleItemMode(st.rel_options.single_item_mode);
  if (singleItemMode === 'dialog') {
    document.querySelectorAll('[id^="content-dialog-"]').forEach(el => el.remove());
    document.querySelectorAll('.nested-relation-overlay').forEach(el => el.remove());
  } else {
    const detailPanel = st.container.querySelector('.relation-detail-panel');
    if (detailPanel) {
      detailPanel.innerHTML = '';
      const wrapper = st.container.querySelector('.relation-flex-wrapper');
      if (wrapper) wrapper.classList.remove('has-detail');
    }
    if (singleItemMode === 'bottom') {
      st.container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}

export function showRowViewDialog(st, rowIdx) {
  closeAllMenus();
  
  const row = st.relation.items[rowIdx];
  const title = t('relation.dialog.view_record');
  
  const lineOps = st.rel_options.general_line_options || [];
  const footerParts = [];
  if (lineOps.includes('Edit')) footerParts.push(`<button class="btn btn-outline btn-action" data-action="edit">${t('relation.dialog.edit_btn')}</button>`);
  if (lineOps.includes('Copy')) footerParts.push(`<button class="btn btn-outline btn-action" data-action="copy">${t('relation.dialog.copy_btn')}</button>`);
  if (lineOps.includes('Delete')) footerParts.push(`<button class="btn btn-outline btn-action btn-danger-outline" data-action="delete">${t('relation.dialog.delete_btn')}</button>`);
  const footerButtons = footerParts.join('\n    ');
  
  showContentBasedOnMode(st, (container) => {
    container.innerHTML = generateRowFormattedContent(st, row, 'view');
    initRelationFieldsInContainer(container, st, row, 'view');
    initFileFieldsInContainer(container, st, row, 'view');
    
    setTimeout(() => {
      const footer = container.closest('.detail-panel-content, .nested-relation-dialog')?.querySelector('.detail-panel-footer, .filter-dialog-footer');
      if (footer) {
        footer.querySelectorAll('.btn-action').forEach(btn => {
          btn.addEventListener('click', () => {
            const action = btn.dataset.action;
            if (action === 'edit') showRowEditDialog(st, rowIdx);
            else if (action === 'copy') showRowCopyDialog(st, rowIdx);
            else if (action === 'delete') showRowDeleteDialog(st, rowIdx);
          });
        });
      }
    }, 0);
  }, title, footerButtons, { skipFocus: true });
}

export function showRowCopyDialog(st, rowIdx) {
  closeAllMenus();
  
  const row = st.relation.items[rowIdx];
  const title = t('relation.dialog.copy_record');
  
  const footerButtons = `
    <input type="number" class="copy-count-input" min="1" value="1" style="width: 60px;">
    <button class="btn btn-primary generate-copies">${t('relation.dialog.generate_copies')}</button>
  `;
  
  showContentBasedOnMode(st, (container) => {
    container.innerHTML = generateRowFormattedContent(st, row, 'view');
    initRelationFieldsInContainer(container, st, row, 'view');
    initFileFieldsInContainer(container, st, row, 'view');
    
    setTimeout(() => {
      const footer = container.closest('.detail-panel-content, .nested-relation-dialog')?.querySelector('.detail-panel-footer, .filter-dialog-footer');
      if (footer) {
        footer.querySelector('.generate-copies')?.addEventListener('click', () => {
          const countInput = footer.querySelector('.copy-count-input');
          const count = Math.max(1, parseInt(countInput.value) || 1);
          const idColIdx = st.columnTypes.findIndex(t => t === 'id');
          
          for (let i = 0; i < count; i++) {
            const newRow = [...row];
            if (idColIdx !== -1) {
              newRow[idColIdx] = getNextNegativeId(st);
            }
            st.columnTypes.forEach((ct, ci) => {
              if (ct === 'guid') newRow[ci] = generateGuid();
              if (ct === 'ulid') newRow[ci] = generateUlid();
              if (ct === 'fid') newRow[ci] = generateFid(st, ci, newRow);
            });
            st.columnNames.forEach(function(cName, ci) {
              var cAtt = getAtt(st, ci);
              if (cAtt && isMultiKind(cAtt)) {
                var activeKind = cAtt._active_kind || cAtt.attribute_kind[0];
                if (newRow[ci] && typeof newRow[ci] === 'object') {
                  newRow[ci] = cleanMultiKindForSave(newRow[ci], activeKind);
                }
              }
            });
            st.relation.items.push(newRow);
          }
          
          setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
          setSortedIndices(st, [...getFilteredIndices(st)]);
          logOperation(st, { op: 'copy_row', source_id: getRowId(st, row), copies: count, source_record: buildRowRecord(st, row) });
          renderTable(st);
          closeRowOperationPanel(st);
          showToast(tf('relation.toast.copies_generated', {count}), 'success');
        });
      }
    }, 0);
  }, title, footerButtons, { skipFocus: true });
}

export function showRowDeleteDialog(st, rowIdx) {
  closeAllMenus();
  
  const rowToDelete = st.relation.items[rowIdx];
  const deleteId = getRowId(st, rowToDelete);
  const deleteRecord = buildRowRecord(st, rowToDelete);
  showConfirmDialog(tf('relation.multiops.confirm_delete_all', {count: 1}), () => {
    st.relation.items.splice(rowIdx, 1);
    getSelectedRows(st).delete(rowIdx);
    setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
    setSortedIndices(st, [...getFilteredIndices(st)]);
    logOperation(st, { op: 'delete_row', id: deleteId, record: deleteRecord });
    renderTable(st);
    outputRelationState(st);
    showToast(t('relation.toast.record_deleted'), 'success');
  }, { confirmText: t('relation.common.delete') });
}

export function showRowNewDialog(st, rowIdx, mode = 'new') {
  closeAllMenus();
  
  const defaultRow = st.columnTypes.map((type, idx) => {
    if (type === 'id') return getNextNegativeId(st);
    if (type === 'boolean') return false;
    if (type === 'guid') return generateGuid();
    if (type === 'ulid') return generateUlid();
    if (type === 'fid') return generateFid(st, idx, null);
    if (type === 'code') return { code: '', language: 'javascript', function_name: '', parameters: [], return_type: '', expected_result: '' };
    if (type === 'credit_card') return { masked_number: '', last4: '', cardholder_name: '', card_network: '', expiry_month: null, expiry_year: null, payment_token: '' };
    if (type === 'bank_account') return { iban: '', bic_swift: '', bank_name: '', account_holder: '', account_type: 'current', currency: 'EUR' };
    if (type === 'regular_expression') return { pattern: '', flags: '', test_cases: [] };
    const att = getAtt(st, idx);
    if (isAssociationAtt(att)) return createEmptyAssociationRelation();
    if (type === 'relation') return null;
    if (type === 'i18n') return {};
    if (type === 'object') return {};
    if (type === 'int' || type === 'float') return null;
    return null;
  });
  
  if (st._parentAssociation) {
    const pa = st._parentAssociation;
    const parentEntity = pa.parentSt?.relation?.name || '';
    const parentIdColIdx = pa.parentSt?.columnNames?.indexOf('ID') >= 0 ? pa.parentSt.columnNames.indexOf('ID') : pa.parentSt?.columnNames?.indexOf('id');
    if (parentIdColIdx >= 0 && pa.parentRowIdx >= 0) {
      const parentId = pa.parentSt.relation.items[pa.parentRowIdx]?.[parentIdColIdx];
      for (let ci = 0; ci < st.columnNames.length; ci++) {
        const att = getAtt(st, ci);
        const config = att?.association;
        if (config && config.counterpart_entity === parentEntity) {
          if (!defaultRow[ci] || !defaultRow[ci].items || defaultRow[ci].items.length === 0) {
            defaultRow[ci] = { pot: 'relation', columns: { id: 'id', entity: 'string', foreign_key: 'string' }, rel_options: {}, options: {}, items: [[1, parentEntity, String(parentId)]] };
          }
        }
      }
    }
  }

  const title = mode === 'new-fast' ? t('relation.dialog.new_fast_record') : t('relation.dialog.new_record');
  
  let footerButtons = '';
  if (mode === 'new') {
    footerButtons += `<button class="btn btn-outline clear-form">${t('relation.dialog.clear_form')}</button>`;
  }
  footerButtons += `<button class="btn btn-primary save-record">${t('relation.common.save')}</button>`;
  footerButtons += `<button class="btn btn-primary save-and-new">${t('relation.dialog.save_and_new')}</button>`;
  
  showContentBasedOnMode(st, (container) => {
    container.innerHTML = generateRowFormattedContent(st, defaultRow, 'edit');
    initRelationFieldsInContainer(container, st, defaultRow, 'edit');
    initFileFieldsInContainer(container, st, defaultRow, 'edit');
    initLookupDependencyListeners(container, st, defaultRow);
    
    const clearForm = () => {
      st.columnNames.forEach((name, colIdx) => {
        const type = st.columnTypes[colIdx];
        if (type === 'id') return;
        const att = getAtt(st, colIdx);
        if (isAssociationAtt(att)) {
          defaultRow[colIdx] = createEmptyAssociationRelation();
          const relContainer = container.querySelector(`.row-field-relation-container[data-col="${colIdx}"]`);
          if (relContainer) {
            const config = getAssociationConfig(att);
            const maxOne = config && config.cardinality_max === 1;
            if (maxOne) {
              const cell = buildAssociationCell(defaultRow[colIdx], -1, colIdx, true, st, defaultRow);
              relContainer.innerHTML = '';
              relContainer.appendChild(cell);
            } else {
              relContainer.innerHTML = '';
              initRelationInstance(relContainer, defaultRow[colIdx], { showJsonEditor: false, isNested: true });
            }
          }
          return;
        }
        if (isPointerAtt(att)) {
          defaultRow[colIdx] = createEmptyPointerRelation();
          const ptrContainer = container.querySelector(`.row-field-pointer-container[data-col="${colIdx}"]`);
          if (ptrContainer) {
            const config = getPointerConfig(att);
            const maxOne = config && config.cardinality_max === 1;
            if (maxOne) {
              const cell = buildPointerCell(defaultRow[colIdx], -1, colIdx, true, st, defaultRow);
              ptrContainer.innerHTML = '';
              ptrContainer.appendChild(cell);
            } else {
              ptrContainer.innerHTML = '';
              initRelationInstance(ptrContainer, defaultRow[colIdx], { showJsonEditor: false, isNested: true });
            }
          }
          return;
        }
        if (isMultiBehavior(type, att)) {
          defaultRow[colIdx] = [];
          const editor = container.querySelector(`.multi-value-editor[data-col="${colIdx}"]`);
          if (editor) {
            editor.innerHTML = '';
            editor._multiValues = [];
            const baseType = getMultiBaseType(type);
            const multiInput = buildMultiInput([], baseType, true, (newArr) => {
              defaultRow[colIdx] = newArr;
              editor._multiValues = newArr;
            });
            editor.appendChild(multiInput);
          }
          return;
        }
        if (type === 'i18n') {
          defaultRow[colIdx] = {};
          const editor = container.querySelector(`.i18n-editor[data-col="${colIdx}"]`);
          if (editor) {
            editor.innerHTML = '';
            const widget = buildI18nEditor({}, true, (newVal) => { defaultRow[colIdx] = newVal; });
            editor.appendChild(widget);
          }
          return;
        }
        if (type === 'object') {
          defaultRow[colIdx] = {};
          const editor = container.querySelector(`.object-editor[data-col="${colIdx}"]`);
          if (editor) {
            editor.innerHTML = '';
            const widget = buildObjectEditor({}, true, (newVal) => { defaultRow[colIdx] = newVal; });
            editor.appendChild(widget);
          }
          return;
        }
        const input = container.querySelector(`[data-col="${colIdx}"]`);
        if (input) {
          if (type === 'boolean') {
            input.checked = false;
          } else if (input.tagName === 'SELECT') {
            input.selectedIndex = 0;
          } else if (type === 'radio') {
            const radios = input.querySelectorAll('input[type="radio"]');
            radios.forEach(r => r.checked = false);
          } else if (type === 'file') {
          } else {
            input.value = '';
          }
        }
      });
    };
    
    const collectFormData = () => {
      const newRow = [...defaultRow];
      st.columnNames.forEach((name, colIdx) => {
        const type = st.columnTypes[colIdx];
        if (type === 'id') {
          newRow[colIdx] = getNextNegativeId(st);
        } else if (type === 'relation') {
          newRow[colIdx] = defaultRow[colIdx];
        } else if (type === 'file') {
          newRow[colIdx] = defaultRow[colIdx];
        } else if (type === 'i18n' || type === 'object') {
          newRow[colIdx] = defaultRow[colIdx];
        } else if (type === 'credit_card') {
          const ccForm = container.querySelector(`.credit-card-form[data-col="${colIdx}"]`);
          newRow[colIdx] = ccForm && ccForm._getCreditCardValue ? ccForm._getCreditCardValue() : defaultRow[colIdx];
        } else if (type === 'bank_account') {
          const baForm = container.querySelector(`.bank-account-form[data-col="${colIdx}"]`);
          newRow[colIdx] = baForm && baForm._getBankAccountValue ? baForm._getBankAccountValue() : defaultRow[colIdx];
        } else if (type === 'regular_expression') {
          const reForm = container.querySelector(`.regex-form[data-col="${colIdx}"]`);
          newRow[colIdx] = reForm && reForm._getRegexValue ? reForm._getRegexValue() : defaultRow[colIdx];
        } else if (type === 'code') {
          const codeForm = container.querySelector(`.code-editor-form[data-col="${colIdx}"]`);
          newRow[colIdx] = codeForm && codeForm._getCodeValue ? codeForm._getCodeValue() : defaultRow[colIdx];
        } else if (type === 'isbn') {
          const isbnInput = container.querySelector(`.isbn-input-wrapper input[data-col="${colIdx}"]`);
          newRow[colIdx] = isbnInput ? (isbnInput.value.replace(/[-\s]/g, '') || null) : defaultRow[colIdx];
        } else if (type === 'guid') {
          const guidInput = container.querySelector(`.guid-input-wrapper input[data-col="${colIdx}"]`);
          newRow[colIdx] = guidInput ? guidInput.value : defaultRow[colIdx];
        } else if (type === 'ulid') {
          const ulidInput = container.querySelector(`.ulid-input-wrapper input[data-col="${colIdx}"]`);
          newRow[colIdx] = ulidInput ? ulidInput.value : defaultRow[colIdx];
        } else if (type === 'fid') {
          const fidInput = container.querySelector(`.fid-input-wrapper input[data-col="${colIdx}"]`);
          newRow[colIdx] = fidInput ? fidInput.value : defaultRow[colIdx];
        } else {
          const colAtt = getAtt(st, colIdx);
          if (isMultiBehavior(type, colAtt)) {
            newRow[colIdx] = defaultRow[colIdx];
          } else {
            const input = container.querySelector(`[data-col="${colIdx}"]`);
            if (input) {
              if (type === 'boolean') {
                newRow[colIdx] = input.checked;
              } else if (type === 'number' || isNumberAttColumn(colIdx, st)) {
                const numCfg = getNumberConfig(getAtt(st, colIdx));
                newRow[colIdx] = input.value === '' ? null : parseNumberInput(input.value, numCfg);
              } else if (type === 'int') {
                newRow[colIdx] = input.value === '' ? null : parseInt(input.value);
              } else if (type === 'float') {
                newRow[colIdx] = input.value === '' ? null : parseFloat(input.value);
              } else if (type === 'range') {
                const rangeNum = container.querySelector(`.range-number[data-col="${colIdx}"]`);
                newRow[colIdx] = rangeNum && rangeNum.value !== '' ? parseFloat(rangeNum.value) : null;
              } else if (type === 'radio') {
                const checked = input.querySelector('input[type="radio"]:checked');
                newRow[colIdx] = checked ? checked.value : null;
              } else {
                newRow[colIdx] = input.value;
              }
            }
          }
        }
      });
      return newRow;
    };
    
    const saveRecord = () => {
      const newRow = collectFormData();
      st.columnNames.forEach(function(cName, ci) {
        var cAtt = getAtt(st, ci);
        if (cAtt && isMultiKind(cAtt)) {
          var activeKind = cAtt._active_kind || cAtt.attribute_kind[0];
          if (newRow[ci] && typeof newRow[ci] === 'object') {
            newRow[ci] = cleanMultiKindForSave(newRow[ci], activeKind);
          }
        }
      });
      stampAuditFields(st, newRow, true);
      st.relation.items.push(newRow);
      const newRowIdx = st.relation.items.length - 1;
      setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
      setSortedIndices(st, [...getFilteredIndices(st)]);
      logOperation(st, { op: 'add_row', record: buildRowRecord(st, newRow) });
      st.columnTypes.forEach((type, colIdx) => {
        if (type === 'relation') {
          const att = getAtt(st, colIdx);
          if (isAssociationAtt(att)) {
            const assocData = newRow[colIdx];
            if (assocData && assocData.items && assocData.items.length > 0) {
              const config = getAssociationConfig(att);
              const counterpartDef = config && config.counterparts && config.counterparts[0];
              if (counterpartDef) {
                const counterpartName = typeof counterpartDef === 'string' ? counterpartDef : counterpartDef.counterpart_entity;
                const counterpartAttName = typeof counterpartDef === 'object' ? counterpartDef.counterpart_association_att : null;
                const myEntityName = st.relation.name || '';
                const myRowId = String(newRow[0]);
                assocData.items.forEach(assocItem => {
                  const counterpartId = assocItem[2];
                  syncCounterpartAssociation(counterpartName, counterpartId, myEntityName, myRowId, 'add', counterpartAttName);
                });
              }
            }
          }
        }
      });
      updateSelectSupplementaryOnSave(st, newRow);
      renderTable(st);
      updateJsonOutput(st);
    };
    
    setTimeout(() => {
      const footer = container.closest('.detail-panel-content, .nested-relation-dialog')?.querySelector('.detail-panel-footer, .filter-dialog-footer');
      if (footer) {
        footer.querySelector('.clear-form')?.addEventListener('click', clearForm);
        footer.querySelector('.save-record')?.addEventListener('click', () => {
          saveRecord();
          if (st._onNewRecordSaved) st._onNewRecordSaved(st.relation.items[st.relation.items.length - 1]);
          outputRelationState(st);
          closeRowOperationPanel(st);
          showToast(t('relation.toast.record_created'), 'success');
        });
        footer.querySelector('.save-and-new')?.addEventListener('click', () => {
          saveRecord();
          if (st._onNewRecordSaved) st._onNewRecordSaved(st.relation.items[st.relation.items.length - 1]);
          outputRelationState(st);
          showToast(t('relation.toast.record_created_form'), 'success');
          clearForm();
          const idColIdx = st.columnTypes.findIndex(t => t === 'id');
          if (idColIdx !== -1) {
            const newId = getNextNegativeId(st);
            const idSpan = container.querySelector('.row-field-value-id');
            if (idSpan) idSpan.textContent = newId;
          }
        });
      }
    }, 0);
  }, title, footerButtons);
}

export function showRowPaperFormDialog(st, rowIdx) {
  closeAllMenus();
  
  const defaultRow = st.columnTypes.map((type, idx) => {
    if (type === 'id') return '____';
    if (type === 'boolean') return false;
    return '';
  });
  
  const title = t('relation.dialog.paper_form');
  const footerButtons = `<button class="btn btn-primary print-form">${t('relation.dialog.print')}</button>`;
  
  showContentBasedOnMode(st, (container) => {
    let html = '<div class="paper-form-content" style="width: 210mm; min-height: 297mm; padding: 20mm; box-sizing: border-box; background: white;">';
    
    const relationName = st.relation.name || '';
    if (relationName.trim()) {
      html += `<h1 class="paper-form-title" style="text-align: center; margin-bottom: 20px; font-size: 18pt;">${escapeHtml(relationName)}</h1>`;
    }
    
    st.columnNames.forEach((name, colIdx) => {
      const type = st.columnTypes[colIdx];
      
      html += `<div class="paper-form-field">`;
      html += `<label class="paper-form-label">${escapeHtml(name)}</label>`;
      
      if ((type === 'select' || type === 'radio') && st.options && st.options[st.columnNames[colIdx]]) {
        const options = st.options[st.columnNames[colIdx]];
        html += `<div class="paper-form-radio-group">`;
        Object.entries(options).forEach(([k, v]) => {
          html += `<label class="paper-form-radio"><input type="radio" name="field_${colIdx}" disabled> ${escapeHtml(v)}</label>`;
        });
        html += `</div>`;
      } else if (type === 'boolean') {
        html += `<div class="paper-form-checkbox"><input type="checkbox" disabled> ${t('relation.common.yes')}</div>`;
      } else if (type === 'textarea') {
        html += `<div class="paper-form-textarea-placeholder"></div>`;
      } else {
        html += `<div class="paper-form-input-placeholder"></div>`;
      }
      html += `</div>`;
    });
    
    html += '</div>';
    container.innerHTML = html;
    
    setTimeout(() => {
      const footer = container.closest('.detail-panel-content, .nested-relation-dialog')?.querySelector('.detail-panel-footer, .filter-dialog-footer');
      if (footer) {
        footer.querySelector('.print-form')?.addEventListener('click', () => {
          const printContent = container.querySelector('.paper-form-content');
          const printWindow = window.open('', '_blank');
          printWindow.document.write(`
            <html>
            <head>
              <title>${t('relation.dialog.form_title')}</title>
              <style>
                body { font-family: Arial, sans-serif; margin: 0; padding: 20mm; }
                .paper-form-title { text-align: center; margin-bottom: 20px; font-size: 18pt; }
                .paper-form-field { margin-bottom: 15px; }
                .paper-form-label { display: block; font-weight: bold; margin-bottom: 5px; }
                .paper-form-input-placeholder { border-bottom: 1px solid #000; height: 25px; }
                .paper-form-textarea-placeholder { border: 1px solid #000; height: 80px; }
                .paper-form-radio-group { display: flex; gap: 20px; flex-wrap: wrap; }
                .paper-form-radio { display: flex; align-items: center; gap: 5px; }
                .paper-form-checkbox { display: flex; align-items: center; gap: 5px; }
              </style>
            </head>
            <body>${printContent.innerHTML}</body>
            </html>
          `);
          printWindow.document.close();
          printWindow.print();
        });
      }
    }, 0);
  }, title, footerButtons, { skipFocus: true });
}

export function showRowPrintDialog(st, rowIdx) {
  closeAllMenus();
  const row = st.relation.items[rowIdx];
  const title = `🖨️ ${t('relation.dialog.print_record')}`;
  const footerButtons = `<button class="btn btn-primary print-record">${t('relation.dialog.print')}</button>`;

  showContentBasedOnMode(st, (container) => {
    container.innerHTML = generateRowFormattedContent(st, row, 'view');

    setTimeout(() => {
      const footer = container.closest('.detail-panel-content, .nested-relation-dialog')?.querySelector('.detail-panel-footer, .filter-dialog-footer');
      if (footer) {
        footer.querySelector('.print-record')?.addEventListener('click', () => {
          const printContent = container.querySelector('.row-operation-content');
          if (!printContent) return;
          const relationName = st.relation.name || '';
          const printWindow = window.open('', '_blank');
          printWindow.document.write(`
            <html>
            <head>
              <title>${escapeHtml(relationName || t('relation.dialog.record'))}</title>
              <style>
                body { font-family: Arial, sans-serif; margin: 0; padding: 20mm; }
                h1 { text-align: center; margin-bottom: 20px; font-size: 18pt; }
                .row-field { margin-bottom: 10px; }
                .row-field-label { font-weight: bold; margin-right: 8px; }
                .row-field-value { display: inline; }
              </style>
            </head>
            <body>
              ${relationName ? `<h1>${escapeHtml(relationName)} - ${t('relation.dialog.record_index')}</h1>` : `<h1>${t('relation.dialog.record_index')}</h1>`}
              ${printContent.innerHTML}
            </body>
            </html>
          `);
          printWindow.document.close();
          printWindow.print();
        });
      }
    }, 0);
  }, title, footerButtons, { skipFocus: true });
}

export function showRowEditDialog(st, rowIdx) {
  closeAllMenus();
  
  const row = st.relation.items[rowIdx];
  const title = t('relation.dialog.edit_record');
  const footerButtons = `<button class="btn btn-primary save-record">${t('relation.common.save')}</button>`;
  
  showContentBasedOnMode(st, (container) => {
    container.innerHTML = generateRowFormattedContent(st, row, 'edit');
    initRelationFieldsInContainer(container, st, row, 'edit');
    initFileFieldsInContainer(container, st, row, 'edit');
    initLookupDependencyListeners(container, st, row);
    
    const idColIdx = st.columnTypes.findIndex(t => t === 'id');
    const rowId = idColIdx !== -1 ? row[idColIdx] : null;
    
    setTimeout(() => {
      const footer = container.closest('.detail-panel-content, .nested-relation-dialog')?.querySelector('.detail-panel-footer, .filter-dialog-footer');
      if (footer) {
        footer.querySelector('.save-record')?.addEventListener('click', () => {
          let targetRowIdx = rowIdx;
          if (rowId !== null) {
            targetRowIdx = st.relation.items.findIndex(r => r[idColIdx] === rowId);
          }
          
          if (targetRowIdx === -1) {
            showToast(t('relation.toast.record_not_found'), 'error');
            return;
          }
          
          const changes = {};
          const lookupChanges = [];
          st.columnNames.forEach((name, colIdx) => {
            const type = st.columnTypes[colIdx];
            if (type === 'id') return;
            if (type === 'relation' || type === 'file') return;
            if (type === 'i18n' || type === 'object') return;

            const colAtt = getAtt(st, colIdx);
            if (isMultiBehavior(type, colAtt)) return;
            if (type === 'lookup' && isLookupAtt(colAtt)) {
              const lookupCfg = getLookupConfig(colAtt);
              if (!lookupCfg.editable) return;
              const input = container.querySelector(`[data-col="${colIdx}"]`);
              if (!input) return;
              const resolved = resolveLookupPath(st, targetRowIdx, lookupCfg.path);
              if (!resolved.targetRow || resolved.targetColIdx < 0) return;
              const resolvedType = resolved.targetType || 'string';
              let newValue;
              if (resolvedType === 'boolean') {
                newValue = input.checked;
              } else if (resolvedType === 'int') {
                newValue = input.value === '' ? null : parseInt(input.value);
              } else if (resolvedType === 'float' || resolvedType === 'range') {
                newValue = input.value === '' ? null : parseFloat(input.value);
              } else if (resolvedType === 'radio') {
                const checked = input.querySelector('input[type="radio"]:checked');
                newValue = checked ? checked.value : null;
              } else {
                newValue = input.value;
              }
              const oldValue = resolved.targetRow[resolved.targetColIdx];
              if (oldValue !== newValue) {
                resolved.targetRow[resolved.targetColIdx] = newValue;
                lookupChanges.push({ path: lookupCfg.path, old: oldValue, new: newValue });
              }
              return;
            }
            
            const input = container.querySelector(`[data-col="${colIdx}"]`);
            if (input) {
              let value;
              if (type === 'boolean') {
                value = input.checked;
              } else if (type === 'int') {
                value = input.value === '' ? null : parseInt(input.value);
              } else if (type === 'float') {
                value = input.value === '' ? null : parseFloat(input.value);
              } else if (type === 'range') {
                const rangeNum = container.querySelector(`.range-number[data-col="${colIdx}"]`);
                value = rangeNum && rangeNum.value !== '' ? parseFloat(rangeNum.value) : null;
              } else if (type === 'radio') {
                const checked = input.querySelector('input[type="radio"]:checked');
                value = checked ? checked.value : null;
              } else if (type === 'credit_card') {
                const ccForm = input.closest ? input : container.querySelector(`.credit-card-form[data-col="${colIdx}"]`);
                value = ccForm && ccForm._getCreditCardValue ? ccForm._getCreditCardValue() : st.relation.items[targetRowIdx][colIdx];
              } else if (type === 'bank_account') {
                const baForm = input.closest ? input : container.querySelector(`.bank-account-form[data-col="${colIdx}"]`);
                value = baForm && baForm._getBankAccountValue ? baForm._getBankAccountValue() : st.relation.items[targetRowIdx][colIdx];
              } else if (type === 'regular_expression') {
                const reForm = input.closest ? input : container.querySelector(`.regex-form[data-col="${colIdx}"]`);
                value = reForm && reForm._getRegexValue ? reForm._getRegexValue() : st.relation.items[targetRowIdx][colIdx];
              } else if (type === 'code') {
                const codeForm = input.closest ? input : container.querySelector(`.code-editor-form[data-col="${colIdx}"]`);
                value = codeForm && codeForm._getCodeValue ? codeForm._getCodeValue() : st.relation.items[targetRowIdx][colIdx];
              } else if (type === 'isbn') {
                const isbnInput = container.querySelector(`.isbn-input-wrapper input[data-col="${colIdx}"]`);
                value = isbnInput ? (isbnInput.value.replace(/[-\s]/g, '') || null) : st.relation.items[targetRowIdx][colIdx];
              } else if (type === 'guid') {
                const guidInput = container.querySelector(`.guid-input-wrapper input[data-col="${colIdx}"]`);
                value = guidInput ? guidInput.value : st.relation.items[targetRowIdx][colIdx];
              } else if (type === 'ulid') {
                const ulidInput = container.querySelector(`.ulid-input-wrapper input[data-col="${colIdx}"]`);
                value = ulidInput ? ulidInput.value : st.relation.items[targetRowIdx][colIdx];
              } else if (type === 'fid') {
                const fidInput = container.querySelector(`.fid-input-wrapper input[data-col="${colIdx}"]`);
                value = fidInput ? fidInput.value : st.relation.items[targetRowIdx][colIdx];
              } else {
                value = input.value;
              }
              const oldValue = st.relation.items[targetRowIdx][colIdx];
              if (oldValue !== value) {
                changes[name] = { old: oldValue, new: value };
              }
              st.relation.items[targetRowIdx][colIdx] = value;
            }
          });
          
          st.columnNames.forEach((cName, ci) => {
            const cAtt = getAtt(st, ci);
            if (cAtt && isMultiKind(cAtt)) {
              const activeKind = cAtt._active_kind || cAtt.attribute_kind[0];
              const cellVal = st.relation.items[targetRowIdx][ci];
              if (cellVal && typeof cellVal === 'object') {
                st.relation.items[targetRowIdx][ci] = cleanMultiKindForSave(cellVal, activeKind);
              }
            }
          });
          if (Object.keys(changes).length > 0 || lookupChanges.length > 0) {
            stampAuditFields(st, st.relation.items[targetRowIdx], false);
            const logEntry = { op: 'edit_row', id: rowId, changes };
            if (lookupChanges.length > 0) logEntry.lookup_changes = lookupChanges;
            logOperation(st, logEntry);
          }
          updateSelectSupplementaryOnSave(st, st.relation.items[targetRowIdx]);
          renderTable(st);
          outputRelationState(st);
          closeRowOperationPanel(st);
          showToast(t('relation.toast.record_saved'), 'success');
        });
      }
    }, 0);
  }, title, footerButtons);
}

export function showNestedRelationDialog(rowIdx, colIdx, st = state) {
  closeAllMenus();
  
  const nestedRelation = st.relation.items[rowIdx][colIdx];
  if (!nestedRelation || !nestedRelation.columns) return;
  
  if (!nestedRelation.rel_options) {
    nestedRelation.rel_options = { ...DEFAULT_REL_OPTIONS };
  }
  if (!nestedRelation.options) {
    nestedRelation.options = {};
  }
  
  const att = getAtt(st, colIdx);
  const isAssoc = isAssociationAtt(att);
  const title = isAssoc
    ? `${getAttDisplayName(st, colIdx)} (${nestedRelation.items?.length || 0} registos)`
    : tf('relation.dialog.sub_relation', {count: nestedRelation.items?.length || 0});
  
  if (isAssoc) {
    configureAssociationRelation(nestedRelation, att);
  }

  const instanceOptions = { showJsonEditor: false, isNested: true };
  if (isAssoc) {
    instanceOptions.parentAssociation = {
      parentSt: st,
      parentRowIdx: rowIdx,
      parentColIdx: colIdx,
      att: att,
      config: getAssociationConfig(att)
    };
  }

  let relationToDisplay = nestedRelation;
  if (isAssoc) {
    const displayRel = buildAssociationDisplayRelation(nestedRelation, att);
    if (displayRel) {
      relationToDisplay = displayRel;
      instanceOptions.parentAssociation.sourceAssocRelation = nestedRelation;
    }
  }
  
  showContentBasedOnMode(st, (container) => {
    container.classList.add('nested-relation-builder-container');
    initRelationInstance(container, relationToDisplay, instanceOptions);
  }, title);
}

export function openNestedRelationDialog(relationData) {
  const dialogId = `nested-relation-${Date.now()}`;
  
  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.id = `${dialogId}-overlay`;
  
  const dialog = document.createElement('div');
  dialog.className = 'nested-relation-dialog';
  dialog.id = dialogId;
  
  dialog.innerHTML = `
    <div class="filter-dialog-header">
      <span>${tf('relation.dialog.sub_relation', {count: relationData.items?.length || 0})}</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    <div class="nested-relation-content">
      <div class="nested-relation-builder-container" id="${dialogId}-builder"></div>
    </div>
    <div class="filter-dialog-footer">
      <button class="btn btn-outline close-nested">Fechar</button>
    </div>
  `;
  
  document.body.appendChild(overlay);
  document.body.appendChild(dialog);
  
  const builderContainer = document.getElementById(`${dialogId}-builder`);
  const instanceState = initRelationInstance(builderContainer, relationData, { showJsonEditor: false, isNested: true });
  
  const closeDialog = () => {
    if (instanceState) {
      relationInstances.delete(instanceState.uid);
      unregisterRelation(instanceState.uid);
    }
    overlay.remove();
    dialog.remove();
  };
  
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeDialog(); });
  dialog.querySelector('.btn-close-dialog').addEventListener('click', closeDialog);
  dialog.querySelector('.close-nested').addEventListener('click', closeDialog);
}

export function focusFirstElement(container) {
  if (!container) return;
  const focusable = container.querySelector(
    'input:not([type="hidden"]):not([disabled]):not([readonly]), ' +
    'textarea:not([disabled]):not([readonly]), ' +
    'select:not([disabled]), ' +
    '[contenteditable="true"], ' +
    'button:not([disabled]):not(.btn-close-dialog):not(.btn-close-detail-panel):not(.close-popup):not(.close-panel)'
  );
  if (focusable) focusable.focus();
}

export function showContentBasedOnMode(st, contentBuilder, title = '', footerButtonsHtml = '', options = {}) {
  const singleItemMode = resolveSingleItemMode(st.rel_options.single_item_mode);
  
  if (singleItemMode === 'dialog') {
    return showContentInPopup(contentBuilder, title, footerButtonsHtml, options);
  } else {
    return showContentInDetailPanel(st, contentBuilder, title, footerButtonsHtml, options);
  }
}

export function showContentInDetailPanel(st, contentBuilder, title = '', footerButtonsHtml = '', options = {}) {
  const detailPanel = getDetailPanel(st);
  if (!detailPanel) {
    return showContentInPopup(contentBuilder, title, footerButtonsHtml, options);
  }
  
  detailPanel.innerHTML = '';
  
  const wrapper = document.createElement('div');
  wrapper.className = 'detail-panel-content';
  
  wrapper.innerHTML = `
    <div class="detail-panel-header">
      <span class="detail-panel-title">${title}</span>
      <button class="btn-close-detail-panel" title="Fechar">✕</button>
    </div>
    <div class="detail-panel-body"></div>
    <div class="detail-panel-footer">
      ${footerButtonsHtml}
      <button class="btn btn-outline close-panel">Fechar</button>
    </div>
  `;
  
  detailPanel.appendChild(wrapper);
  
  const body = wrapper.querySelector('.detail-panel-body');
  contentBuilder(body);
  
  updateDetailPanelState(st);
  
  const singleItemMode = resolveSingleItemMode(st.rel_options.single_item_mode);
  setTimeout(() => {
    detailPanel.scrollTop = 0;
    body.scrollTop = 0;
    if (singleItemMode === 'bottom') {
      detailPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (singleItemMode === 'right') {
      detailPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    if (!options.skipFocus) {
      focusFirstElement(body);
    }
  }, 50);
  
  const closeHandler = () => {
    clearDetailPanel(st);
  };
  
  wrapper.querySelector('.btn-close-detail-panel').addEventListener('click', closeHandler);
  wrapper.querySelector('.close-panel').addEventListener('click', closeHandler);
  
  return closeHandler;
}

export function showContentInPopup(contentBuilder, title = '', footerButtonsHtml = '', options = {}) {
  document.querySelectorAll('[id^="content-dialog-"]').forEach(el => el.remove());
  
  const dialogId = `content-dialog-${Date.now()}`;
  
  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.id = `${dialogId}-overlay`;
  
  const dialog = document.createElement('div');
  dialog.className = 'nested-relation-dialog';
  dialog.id = dialogId;
  
  dialog.innerHTML = `
    <div class="filter-dialog-header">
      <span>${title}</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    <div class="popup-content-body"></div>
    <div class="filter-dialog-footer">
      ${footerButtonsHtml}
      <button class="btn btn-outline close-popup">Fechar</button>
    </div>
  `;
  
  document.body.appendChild(overlay);
  document.body.appendChild(dialog);
  
  const body = dialog.querySelector('.popup-content-body');
  contentBuilder(body);
  
  setTimeout(() => { if (!options.skipFocus) focusFirstElement(body); }, 50);

  const closeDialog = () => {
    overlay.remove();
    dialog.remove();
  };
  
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeDialog(); });
  dialog.querySelector('.btn-close-dialog').addEventListener('click', closeDialog);
  dialog.querySelector('.close-popup').addEventListener('click', closeDialog);
  
  return closeDialog;
}

export function clearDetailPanel(st) {
  const singleItemMode = resolveSingleItemMode(st.rel_options.single_item_mode);
  const detailPanel = getDetailPanel(st);
  if (detailPanel) {
    detailPanel.innerHTML = '';
    updateDetailPanelState(st);
  }
  if (singleItemMode === 'bottom') {
    st.container.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

export function showNestedRelationDialogFromData(relation) {
  if (!relation.rel_options) {
    relation.rel_options = { ...DEFAULT_REL_OPTIONS };
  }
  if (!relation.options) {
    relation.options = {};
  }
  
  openNestedRelationDialog(relation);
}

export function updateRelationFromInput(input) {
  const rowIdx = parseInt(input.dataset.row);
  const colIdx = parseInt(input.dataset.col);
  const type = state.columnTypes[colIdx];
  
  let value;
  if (type === 'boolean') {
    value = input.checked;
  } else if (type === 'int') {
    value = parseInt(input.value) || 0;
  } else if (type === 'float' || type === 'range') {
    value = parseFloat(input.value) || 0;
  } else if (type === 'number') {
    const att = getAtt(state, colIdx);
    const cfg = getNumberConfig(att);
    value = parseNumberInput(input.value, cfg);
  } else if (type === 'datetime') {
    value = input.value.replace('T', ' ');
  } else if (type === 'select' || type === 'radio') {
    value = input.value || null;
  } else {
    value = input.value;
  }
  
  const oldValue = state.relation.items[rowIdx][colIdx];
  state.relation.items[rowIdx][colIdx] = value;
  
  if (oldValue !== value) {
    stampAuditFields(state, state.relation.items[rowIdx], false);
    logOperation(state, {
      op: 'inline_edit',
      id: getRowId(state, state.relation.items[rowIdx]),
      column: state.columnNames[colIdx],
      old: oldValue,
      new: value
    });
  }
  
  const textarea = el('.relation-json', state);
  if (textarea) textarea.value = JSON.stringify(state.relation, null, 2);
}
