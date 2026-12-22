import { CARDINALITY_BLOCKED_ALWAYS_VISIBLE } from '../core/constants.js';
import {
  createFieldTreeSelector,
  getFieldRefType,
  getFieldRefValue,
  getFieldRefName,
  fieldRefToPortable,
  fieldRefFromPortable,
  firstLeafRef,
  isFieldRefResolvable
} from './field-tree-selector.js';
import { createDistributionRowsEditor } from './distribution-rows.js';
import { exitTemplateMode as canonicalExitTemplateMode, templateActionDisabled, getTemplateNamesAcrossAllEntities } from '../core/templates.js';
import { setCardsCurrentPage } from '../core/state.js';

let _deps = {};

/**
 * Injects external dependencies into the advanced-search module.
 * Uses the dependency-injection pattern (`_deps` object) to decouple this
 * module from the main relation-builder and other modules.
 * All helper wrappers below (t, tf, el, getAtt, …) delegate to functions
 * stored in `_deps`, falling back to no-ops or sensible defaults.
 *
 * @param {Object} deps - Map of dependency names to functions/values.
 *   Expected keys include: t, tf, el, getAtt, getAttDisplayName, isAssociationAtt,
 *   getAssociationConfig, isPointerAtt, getPointerConfig, resolveAttColumns, showToast,
 *   renderTable, applyFilters, applySorting, updateJsonOutput, showContentBasedOnMode,
 *   getDetailPanel, closeAllMenus, isCardinalityMaxReached, getHighlightedRow,
 *   handleRowOperation, openSelectOneDialog, openSelectManyDialog, openChooseManyDialog,
 *   showImportDialog, showExportDialog, performIntegrityCheck, logOperation, getRowId,
 *   getRelationContainer, parseTimeToMs, setFilteredIndices, setSortedIndices,
 *   getFilteredIndices, getUiState, clearDetailPanel, outputRelationState,
 *   outputRelationStateFull, getColumnOptions, all_entities, showTemplateEnterDialog,
 *   showTemplateApplyDialog, isTemplateMode, exitTemplateMode, getActiveItems,
 *   generateDemoDataForEntity, getColumnGenerationInfo.
 */
export function setAdvancedSearchDeps(deps) {
  _deps = deps;
}

/**
 * Dependency-wrapper helpers. Each delegates to the corresponding function in
 * `_deps`, falling back to a no-op or a sensible default when the dependency
 * has not been injected. This pattern decouples the advanced-search module
 * from the main relation-builder and other modules, enabling independent testing.
 *
 * @private
 */
/** @returns {string} Translated string for key `k`, or the key itself as fallback. */
function t(k) { return (_deps.t || (typeof window !== 'undefined' && window.t) || function(x) { return x; })(k); }
/** @returns {string} Translated string with parameter interpolation. */
function tf(k, p) { return (_deps.tf || (typeof window !== 'undefined' && window.tf) || function(x) { return x; })(k, p); }
/** @returns {HTMLElement|null} DOM element matching `sel` within relation scope `st`. */
function el(sel, st) { return _deps.el ? _deps.el(sel, st) : null; }
/** @returns {Object|null} Attribute config object for column at `colIdx`. */
function getAtt(st, colIdx) { return _deps.getAtt ? _deps.getAtt(st, colIdx) : null; }
/** @returns {string} Display name for attribute at `colIdx` (localised). */
function getAttDisplayName(st, colIdx) { return _deps.getAttDisplayName ? _deps.getAttDisplayName(st, colIdx) : ''; }
/** @returns {boolean} Whether `att` is an association-kind attribute. */
function isAssociationAtt(att) { return _deps.isAssociationAtt ? _deps.isAssociationAtt(att) : false; }
/** @returns {Object|null} Association sub-config for `att`. */
function getAssociationConfig(att) { return _deps.getAssociationConfig ? _deps.getAssociationConfig(att) : null; }
/** @returns {boolean} Whether `att` is a pointer-kind attribute. */
function isPointerAtt(att) { return _deps.isPointerAtt ? _deps.isPointerAtt(att) : false; }
/** @returns {Object|null} Pointer sub-config for `att`. */
function getPointerConfig(att) { return _deps.getPointerConfig ? _deps.getPointerConfig(att) : null; }
/** @returns {{names:string[], types:string[], atts:Object[]}} Resolved column info for `cols`. */
function resolveAttColumns(cols) { return _deps.resolveAttColumns ? _deps.resolveAttColumns(cols) : { names: [], types: [], atts: [] }; }
/** Displays a toast notification with `msg` and severity `type`. */
function showToast(msg, type, duration, options) { if (_deps.showToast) _deps.showToast(msg, type, duration, options); }

/**
 * Runs `validatePipeline` and surfaces any problems to the user via toasts:
 * a single grouped warning for missing columns and one error per invalid regex.
 * @param {Object} st - Relation state.
 * @param {Array} pipeline - Internal pipeline about to be executed.
 * @returns {boolean} True when the pipeline is free of detected issues.
 */
function reportPipelineIssues(st, pipeline) {
  const { regexErrors, missingColumns, incompatibleSets, typeMismatchedSets } = validatePipeline(st, pipeline);
  if (missingColumns.length) {
    showToast(tf('relation.toast.search_missing_columns', { cols: missingColumns.join(', ') }), 'warning');
  }
  if (incompatibleSets && incompatibleSets.length) {
    showToast(tf('relation.toast.search_incompatible_set', { relations: incompatibleSets.join(', ') }), 'warning');
  }
  if (typeMismatchedSets && typeMismatchedSets.length) {
    showToast(tf('relation.toast.search_set_type_mismatch', { relations: typeMismatchedSets.join(', ') }), 'warning');
  }
  regexErrors.forEach(detail => {
    showToast(tf('relation.toast.search_regex_error', { detail }), 'error');
  });
  return regexErrors.length === 0 && missingColumns.length === 0;
}
/** Re-renders the table view for relation state `st`. */
function renderTable(st) { if (_deps.renderTable) _deps.renderTable(st); }
/** Persists the current live view (uiState) as the relation's default. */
function saveCurrentViewAsDefault(st) { if (_deps.saveCurrentViewAsDefault) _deps.saveCurrentViewAsDefault(st); }
/** Applies column-level filters to relation state `st`. */
function applyFilters(st) { if (_deps.applyFilters) _deps.applyFilters(st); }
/** Applies sorting to the current filtered indices of `st`. */
function applySorting(st) { if (_deps.applySorting) _deps.applySorting(st); }
/** Refreshes the JSON output panel with the current state of `st`. */
function updateJsonOutput(st) { if (_deps.updateJsonOutput) _deps.updateJsonOutput(st); }
/** Renders content in the detail panel or popup depending on UI mode. @returns {Function|null} Close handler. */
function showContentBasedOnMode(st, cb, title, footer) { return _deps.showContentBasedOnMode ? _deps.showContentBasedOnMode(st, cb, title, footer) : null; }
/** @returns {HTMLElement|null} The detail panel DOM element for `st`. */
function getDetailPanel(st) { return _deps.getDetailPanel ? _deps.getDetailPanel(st) : null; }
/** Closes all open dropdown/context menus in the UI. */
function closeAllMenus() { if (_deps.closeAllMenus) _deps.closeAllMenus(); }
/** @returns {boolean} Whether the relation has reached its maximum cardinality. */
function isCardinalityMaxReached(st) { return _deps.isCardinalityMaxReached ? _deps.isCardinalityMaxReached(st) : false; }
/** @returns {number|null} Index of the currently highlighted/selected row, or null. */
function getHighlightedRow(st) { return _deps.getHighlightedRow ? _deps.getHighlightedRow(st) : null; }
/** Dispatches a row operation (view, edit, delete, etc.) for row at `idx`. */
function handleRowOperation(st, idx, action) { if (_deps.handleRowOperation) _deps.handleRowOperation(st, idx, action); }
/** Opens the Select One dialog for `st`. */
function openSelectOneDialog(st) { if (_deps.openSelectOneDialog) _deps.openSelectOneDialog(st); }
/** Opens the Select Many dialog for `st`. */
function openSelectManyDialog(st) { if (_deps.openSelectManyDialog) _deps.openSelectManyDialog(st); }
/** Opens the Choose Many dialog for `st`. */
function openChooseManyDialog(st) { if (_deps.openChooseManyDialog) _deps.openChooseManyDialog(st); }
/** Opens the import-from-file dialog for `st`. */
function showImportDialog(st) { if (_deps.showImportDialog) _deps.showImportDialog(st); }
/** Opens the export-to-file dialog for `st`. */
function showExportDialog(st) { if (_deps.showExportDialog) _deps.showExportDialog(st); }
/** Runs the integrity check and displays results for `st`. */
function performIntegrityCheck(st) { if (_deps.performIntegrityCheck) _deps.performIntegrityCheck(st); }
/** Logs an operation `op` to the audit trail for `st`. */
function logOperation(st, op) { if (_deps.logOperation) _deps.logOperation(st, op); }
/** @returns {*} Unique row identifier for `row` within `st`. */
function getRowId(st, row) { return _deps.getRowId ? _deps.getRowId(st, row) : null; }
/** @returns {HTMLElement|null} Root container element for the relation instance `st`. */
function getRelationContainer(st) { return _deps.getRelationContainer ? _deps.getRelationContainer(st) : null; }
/** @returns {number} Time string `s` (e.g. "12:30") converted to milliseconds. */
function parseTimeToMs(s) { return _deps.parseTimeToMs ? _deps.parseTimeToMs(s) : 0; }
/** Sets the filtered row indices array on `st`. */
function setFilteredIndices(st, arr) { if (_deps.setFilteredIndices) _deps.setFilteredIndices(st, arr); }
/** Resets the current page after changing an applied search. */
function setCurrentPage(st, page) { if (_deps.setCurrentPage) _deps.setCurrentPage(st, page); }
/** Sets the sorted row indices array on `st`. */
function setSortedIndices(st, arr) { if (_deps.setSortedIndices) _deps.setSortedIndices(st, arr); }
/** @returns {number[]} Current filtered row indices for `st`. */
function getFilteredIndices(st) { return _deps.getFilteredIndices ? _deps.getFilteredIndices(st) : []; }
/** @returns {Object} Per-instance UI state object (transient, not persisted). */
function getUiState(st) { return _deps.getUiState ? _deps.getUiState(st) : {}; }
/** Clears/closes the detail panel for `st`. */
function clearDetailPanel(st) { if (_deps.clearDetailPanel) _deps.clearDetailPanel(st); }
/** Outputs compact relation state to console/log for `st`. */
function outputRelationState(st) { if (_deps.outputRelationState) _deps.outputRelationState(st); }
/** Outputs full relation state (including items) to console/log for `st`. */
function outputRelationStateFull(st) { if (_deps.outputRelationStateFull) _deps.outputRelationStateFull(st); }
/** @returns {Object} Column-specific options for column `name` in `st`. */
function getColumnOptions(st, name) { return _deps.getColumnOptions ? _deps.getColumnOptions(st, name) : {}; }
/** @returns {Object} Map of all available entity definitions (keyed by entity name). */
function getAllEntities() { return _deps.all_entities || {}; }
/** Builds an editable virtual relation object from a pipeline containing a join. */
function buildVirtualRelationFromPipeline(st, pipeline, mode) { return _deps.buildVirtualRelationFromPipeline ? _deps.buildVirtualRelationFromPipeline(st, pipeline, mode) : { ok: false, error: 'unavailable' }; }
/** Opens a relation object in a nested relation dialog. */
function openNestedRelationDialog(relationData) { if (_deps.openNestedRelationDialog) _deps.openNestedRelationDialog(relationData); }
/** Opens the template-enter dialog for `st`. */
function showTemplateEnterDialog(st) { if (_deps.showTemplateEnterDialog) _deps.showTemplateEnterDialog(st); }
/** Opens the template-apply dialog for `st`. */
function showTemplateApplyDialog(st) { if (_deps.showTemplateApplyDialog) _deps.showTemplateApplyDialog(st); }
/** Apply the same availability checks when rendering and dispatching commands. */
function templateBlocked(st, action) {
  if (!action?.startsWith('template-')) return false;
  if (action !== 'template-exit' && _deps.canManageTemplates && !_deps.canManageTemplates(st)) return true;
  return templateActionDisabled(st, action);
}
/** @returns {Array} Active items array (template items or relation items) for `st`. */
function getActiveItemsForSt(st) { return _deps.getActiveItems ? _deps.getActiveItems(st) : (st.relation ? st.relation.items : []); }
/** @returns {Array<Array>} Array of generated demo data rows for `st`. */
function generateDemoDataForEntity(st, count, columnConfig) { return _deps.generateDemoDataForEntity ? _deps.generateDemoDataForEntity(st, count, columnConfig) : []; }
/** @returns {{generate:Array, skip:Array}} Column generation info for demo data. */
function getColumnGenerationInfo(st) { return _deps.getColumnGenerationInfo ? _deps.getColumnGenerationInfo(st) : { generate: [], skip: [] }; }
/** @returns {string[]} Names of available named demo generators. */
function getDemoGeneratorNames() { return _deps.getDemoGeneratorNames ? _deps.getDemoGeneratorNames() : []; }
/** @returns {string[]} Names of available statistical distributions. */
function getDistributionNames() { return _deps.getDistributionNames ? _deps.getDistributionNames() : []; }
/** @returns {Array<Object>} Parameter specs for a given distribution. */
function getDistributionParams(distribution) { return _deps.getDistributionParams ? _deps.getDistributionParams(distribution) : []; }
/** @returns {Object|null} Range-clamp warning descriptor for entered distribution params vs column min/max. */
function getDistributionRangeWarning(distribution, params, colMin, colMax) { return _deps.getDistributionRangeWarning ? _deps.getDistributionRangeWarning(distribution, params, colMin, colMax) : null; }
/** @returns {{min:(number|null),max:(number|null)}|null} Suggested widened column bounds that stop the clamp warning. */
function suggestWidenedBounds(distribution, params, colMin, colMax) { return _deps.suggestWidenedBounds ? _deps.suggestWidenedBounds(distribution, params, colMin, colMax) : null; }
/** @returns {boolean} RBAC check; defaults to allow when no checker is wired. */
function checkPermission(resourceType, resourceId, action, username) { return _deps.checkPermission ? _deps.checkPermission(resourceType, resourceId, action, username) : true; }

/**
 * Returns the list of comparison operators available for a given column type.
 * Each operator object has `{ value, label }` where the label is translated.
 * Shared "common" operators (is_null, is_not_null, in_list, not_in_list) are
 * appended to type-specific operators. Boolean types get a reduced set.
 *
 * @param {string} type - Column type: 'boolean', 'string', 'textarea', 'select',
 *   'int', 'float', 'range', 'number', 'date', 'datetime', 'time', or any other.
 * @returns {Array<{value:string, label:string}>} Ordered operator list.
 *
 * @note For unrecognised types, falls back to 'equals' + common operators only.
 */
export function getOperatorsForType(type) {
  const common = [
    { value: 'is_null', label: t('relation.filter.op_is_null') },
    { value: 'is_not_null', label: t('relation.filter.op_is_not_null') },
    { value: 'in_list', label: t('relation.filter.op_in_list') },
    { value: 'not_in_list', label: t('relation.filter.op_not_in_list') }
  ];
  if (type === 'boolean') {
    return [
      { value: 'is_true', label: t('relation.filter.op_is_true') },
      { value: 'is_false', label: t('relation.filter.op_is_false') },
      { value: 'is_null', label: t('relation.filter.op_is_null') }
    ];
  }
  if (type === 'string' || type === 'textarea' || type === 'select') {
    return [
      { value: 'equals', label: t('relation.filter.op_equals') },
      { value: 'not_equals', label: t('relation.filter.op_not_equals') },
      { value: 'contains', label: t('relation.filter.op_contains') },
      { value: 'starts_with', label: t('relation.filter.op_starts_with') },
      { value: 'ends_with', label: t('relation.filter.op_ends_with') },
      { value: 'regex', label: t('relation.filter.op_regex') },
      ...common
    ];
  }
  if (type === 'int' || type === 'float' || type === 'range' || type === 'number') {
    return [
      { value: 'eq', label: '=' },
      { value: 'neq', label: '≠' },
      { value: 'gt', label: '>' },
      { value: 'gte', label: '≥' },
      { value: 'lt', label: '<' },
      { value: 'lte', label: '≤' },
      { value: 'between', label: t('relation.filter.op_between') },
      ...common
    ];
  }
  if (type === 'date' || type === 'datetime' || type === 'time') {
    return [
      { value: 'eq', label: '=' },
      { value: 'neq', label: '≠' },
      { value: 'gt', label: '>' },
      { value: 'gte', label: '≥' },
      { value: 'lt', label: '<' },
      { value: 'lte', label: '≤' },
      { value: 'between', label: t('relation.filter.op_between') },
      ...common
    ];
  }
  return [
    { value: 'equals', label: t('relation.filter.op_equals') },
    ...common
  ];
}

/**
 * Maps a column type and operator to the appropriate HTML `<input>` type.
 * Used when building criterion value inputs in the advanced search UI.
 *
 * @param {string} type - Column data type (e.g. 'int', 'float', 'date', 'datetime', 'time').
 * @param {string} op - Currently selected operator (e.g. 'in_list' forces text input).
 * @returns {string} HTML input type string ('number', 'date', 'datetime-local', 'time', or 'text').
 */
export function getInputTypeForColumn(type, op) {
  if (op === 'in_list' || op === 'not_in_list') return 'text';
  if (type === 'int' || type === 'float' || type === 'range' || type === 'number') return 'number';
  if (type === 'date') return 'date';
  if (type === 'datetime') return 'datetime-local';
  if (type === 'time') return 'time';
  return 'text';
}

/**
 * Builds a DOM row representing a single search criterion with column select,
 * operator select, value input(s), NOT toggle, and remove button.
 *
 * Dynamically rebuilds the operator dropdown when the column changes (via
 * `populateOps`) and rebuilds value inputs when the operator changes (via
 * `buildValueInputs`). The 'between' operator renders two value inputs.
 *
 * @param {Object} st - Relation state containing columnNames, columnTypes, etc.
 * @param {Object} criterion - Mutable criterion object { col, op, value, value2, not }.
 *   Modified in-place when the user interacts with controls.
 * @param {Function} onChange - Callback invoked on any criterion change.
 * @param {Function} onRemove - Callback invoked when the remove button is clicked.
 * @returns {HTMLDivElement} The criterion row element.
 *
 * @note Criterion's `col` is stored as a numeric index into `st.columnNames`.
 *   If the selected column type changes and the current operator is no longer valid,
 *   the operator resets to the first available one for that type.
 */
export function buildCriterionRow(st, criterion, onChange, onRemove) {
  const row = document.createElement('div');
  row.className = 'adv-search-criterion';
  row.setAttribute('data-testid', 'adv-search-criterion');

  const colSelect = createFieldTreeSelector(st, {
    value: criterion.col,
    getAttDisplayName: (s, i) => getAttDisplayName(s, i),
    t,
    testid: 'adv-criterion-col',
    onSelect: (ref) => {
      criterion.col = ref;
      populateOps();
      criterion.op = opSelect.value;
      criterion.value = '';
      criterion.value2 = '';
      buildValueInputs();
      onChange();
    }
  });
  colSelect.classList.add('col-select');

  const opSelect = document.createElement('select');
  opSelect.className = 'op-select';
  opSelect.setAttribute('data-testid', 'adv-criterion-op');

  /** Rebuilds the operator `<select>` dropdown based on the currently selected column's type. Resets the operator if the current one is invalid for the new type. */
  function populateOps() {
    const colType = getFieldRefType(st, criterion.col) || 'string';
    const ops = getOperatorsForType(colType);
    opSelect.innerHTML = '';
    ops.forEach(o => {
      const opt = document.createElement('option');
      opt.value = o.value;
      opt.textContent = o.label;
      if (o.value === criterion.op) opt.selected = true;
      opSelect.appendChild(opt);
    });
    if (!ops.find(o => o.value === criterion.op)) {
      criterion.op = ops[0].value;
      opSelect.value = ops[0].value;
    }
  }
  populateOps();

  const valContainer = document.createElement('span');
  valContainer.style.display = 'inline-flex';
  valContainer.style.gap = '4px';
  valContainer.style.alignItems = 'center';

  /** Rebuilds value input(s) in `valContainer` based on the current operator. No-value operators (is_null, is_true, etc.) produce no inputs; 'between' produces two inputs. */
  function buildValueInputs() {
    valContainer.innerHTML = '';
    const op = criterion.op;
    const noValueOps = ['is_null', 'is_not_null', 'is_true', 'is_false'];
    if (noValueOps.includes(op)) return;

    const colType = getFieldRefType(st, criterion.col) || 'string';
    const inputType = getInputTypeForColumn(colType, op);

    const inp = document.createElement('input');
    inp.type = inputType;
    inp.className = 'val-input';
    inp.setAttribute('data-testid', 'adv-criterion-value');
    inp.value = criterion.value != null ? criterion.value : '';
    if (op === 'in_list' || op === 'not_in_list') {
      inp.placeholder = t('relation.advsearch.val_placeholder');
    }
    inp.addEventListener('input', () => {
      criterion.value = inp.value;
      onChange();
    });
    valContainer.appendChild(inp);

    if (op === 'between') {
      const lbl = document.createElement('span');
      lbl.textContent = '–';
      lbl.style.color = 'var(--muted-foreground)';
      valContainer.appendChild(lbl);
      const inp2 = document.createElement('input');
      inp2.type = inputType;
      inp2.className = 'val-input';
      inp2.setAttribute('data-testid', 'adv-criterion-value2');
      inp2.value = criterion.value2 != null ? criterion.value2 : '';
      inp2.addEventListener('input', () => {
        criterion.value2 = inp2.value;
        onChange();
      });
      valContainer.appendChild(inp2);
    }
  }
  buildValueInputs();

  const notBtn = document.createElement('button');
  notBtn.className = 'not-toggle' + (criterion.not ? ' active' : '');
  notBtn.textContent = t('relation.advsearch.not');
  notBtn.setAttribute('data-testid', 'adv-criterion-not');
  notBtn.addEventListener('click', () => {
    criterion.not = !criterion.not;
    notBtn.className = 'not-toggle' + (criterion.not ? ' active' : '');
    onChange();
  });

  const removeBtn = document.createElement('button');
  removeBtn.className = 'btn-remove-criterion';
  removeBtn.textContent = '✕';
  removeBtn.setAttribute('data-testid', 'adv-criterion-remove');
  removeBtn.addEventListener('click', onRemove);

  opSelect.addEventListener('change', () => {
    criterion.op = opSelect.value;
    criterion.value = '';
    criterion.value2 = '';
    buildValueInputs();
    onChange();
  });

  row.appendChild(notBtn);
  row.appendChild(colSelect);
  row.appendChild(opSelect);
  row.appendChild(valContainer);
  row.appendChild(removeBtn);
  return row;
}

/**
 * Evaluates a single search criterion against one data row.
 *
 * Supports operators: is_null, is_not_null, is_true, is_false, in_list, not_in_list,
 * equals, not_equals, contains, starts_with, ends_with, regex, and numeric/date
 * comparisons (eq, neq, gt, gte, lt, lte, between).
 *
 * Type coercion is applied based on `st.columnTypes[colIdx]`:
 * - int/float/range → Number()
 * - date/datetime → Date().getTime()
 * - time → parseTimeToMs()
 * - otherwise → String()
 *
 * The `criterion.not` flag inverts the final result.
 *
 * @param {Array} row - Data row array (values indexed by column index).
 * @param {Object} criterion - { col, op, value, value2, not } criterion descriptor.
 * @param {Object} st - Relation state with columnTypes array.
 * @returns {boolean} Whether the row matches the criterion.
 *
 * @note String comparisons are case-insensitive. Regex errors are silently caught
 *   and treated as non-matching. Null/undefined values return false for most operators
 *   except is_null (true) and not_equals (true).
 * @issue The 'number' type is handled alongside int/float/range for numeric coercion,
 *   but it is not explicitly listed in the `colType` branch — relies on the else-string
 *   fallback, which may cause incorrect comparisons for the 'number' att kind.
 */
export function evaluateCriterion(row, criterion, st) {
  const value = getFieldRefValue(row, criterion.col, st);
  const op = criterion.op;
  const colType = getFieldRefType(st, criterion.col) || 'string';
  let result = false;

  if (op === 'is_null') {
    result = value === null || value === undefined || value === '';
  } else if (op === 'is_not_null') {
    result = value !== null && value !== undefined && value !== '';
  } else if (op === 'is_true') {
    result = value === true || value === 'true' || value === 1;
  } else if (op === 'is_false') {
    result = value === false || value === 'false' || value === 0;
  } else if (op === 'in_list' || op === 'not_in_list') {
    const listStr = String(criterion.value || '');
    const list = listStr.split(',').map(v => v.trim()).filter(v => v !== '');
    const strVal = value != null ? String(value) : '';
    const found = list.some(v => v === strVal);
    result = op === 'in_list' ? found : !found;
  } else if (op === 'equals') {
    if (value === null || value === undefined) { result = false; }
    else { result = String(value).toLowerCase() === String(criterion.value).toLowerCase(); }
  } else if (op === 'not_equals') {
    if (value === null || value === undefined) { result = true; }
    else { result = String(value).toLowerCase() !== String(criterion.value).toLowerCase(); }
  } else if (op === 'contains') {
    if (value === null || value === undefined) { result = false; }
    else { result = String(value).toLowerCase().includes(String(criterion.value).toLowerCase()); }
  } else if (op === 'starts_with') {
    if (value === null || value === undefined) { result = false; }
    else { result = String(value).toLowerCase().startsWith(String(criterion.value).toLowerCase()); }
  } else if (op === 'ends_with') {
    if (value === null || value === undefined) { result = false; }
    else { result = String(value).toLowerCase().endsWith(String(criterion.value).toLowerCase()); }
  } else if (op === 'regex') {
    if (value === null || value === undefined) { result = false; }
    else {
      try { result = new RegExp(criterion.value, 'i').test(String(value)); }
      catch { result = false; }
    }
  } else if (op === 'eq' || op === 'neq' || op === 'gt' || op === 'gte' || op === 'lt' || op === 'lte' || op === 'between') {
    if (value === null || value === undefined) { result = false; }
    else {
      let numVal = value, compVal = criterion.value, compVal2 = criterion.value2;
      if (colType === 'int' || colType === 'float' || colType === 'range' || colType === 'number') {
        numVal = colType === 'number' && value && typeof value === 'object' && 'value' in value
          ? Number(value.value)
          : Number(value);
        compVal = Number(compVal);
        if (compVal2 !== undefined && compVal2 !== '') compVal2 = Number(compVal2);
      } else if (colType === 'date' || colType === 'datetime') {
        numVal = new Date(value).getTime(); compVal = new Date(compVal).getTime();
        if (compVal2 !== undefined && compVal2 !== '') compVal2 = new Date(compVal2).getTime();
      } else if (colType === 'time') {
        numVal = parseTimeToMs(value); compVal = parseTimeToMs(compVal);
        if (compVal2 !== undefined && compVal2 !== '') compVal2 = parseTimeToMs(compVal2);
      } else {
        numVal = String(value); compVal = String(compVal);
      }
      switch (op) {
        case 'eq': result = numVal === compVal; break;
        case 'neq': result = numVal !== compVal; break;
        case 'gt': result = numVal > compVal; break;
        case 'gte': result = numVal >= compVal; break;
        case 'lt': result = numVal < compVal; break;
        case 'lte': result = numVal <= compVal; break;
        case 'between': result = numVal >= compVal && numVal <= compVal2; break;
        default: result = true;
      }
    }
  } else {
    result = true;
  }

  return criterion.not ? !result : result;
}

/**
 * Evaluates a group of criteria against a single data row.
 * A group combines multiple criteria with AND or OR logic.
 *
 * @param {Array} row - Data row array.
 * @param {Object} group - { logic: 'and'|'or', criteria: Array<criterion> }.
 * @param {Object} st - Relation state.
 * @returns {boolean} True if the row passes the group's combined criteria.
 *   Empty/missing criteria arrays always return true.
 */
export function evaluateGroup(row, group, st) {
  if (!group.criteria || group.criteria.length === 0) return true;
  if (group.logic === 'or') {
    return group.criteria.some(c => evaluateCriterion(row, c, st));
  }
  return group.criteria.every(c => evaluateCriterion(row, c, st));
}

/**
 * Executes a single pipeline operation on the current set of row indices.
 * Dispatches to the appropriate handler based on `op.type`:
 * - 'filter' (or missing type) → filters indices via `evaluateGroup`
 * - 'set' → set operation (union/intersection/difference)
 * - 'join' → join operation (inner/left/right/cross)
 * - 'groupby' → group-by with aggregations and optional HAVING clause
 *
 * @param {Object} st - Relation state.
 * @param {Object} op - Pipeline operation descriptor with `type` and type-specific fields.
 * @param {number[]} currentIndices - Row indices to operate on.
 * @returns {number[]} Filtered/transformed row indices.
 */
export function executePipelineOp(st, op, currentIndices, executionContext) {
  if (!op.type || op.type === 'filter') {
    return currentIndices.filter(i => evaluateGroup(st.relation.items[i], op, st));
  }
  if (op.type === 'set') return executeSetOp(st, op, currentIndices, executionContext);
  if (op.type === 'join') return executeJoinOp(st, op, currentIndices);
  if (op.type === 'groupby') return executeGroupByOp(st, op, currentIndices);
  return currentIndices;
}

/**
 * Finds columns shared between the current relation state and another relation
 * by matching column names. Used by set operations and join auto-detection.
 *
 * @param {Object} st - Current relation state with `columnNames`.
 * @param {Object} otherRelation - Target relation object with `columns`.
 * @returns {{ shared: Array<{leftIdx:number, rightIdx:number, name:string}>, otherResolved: Object }}
 *   `shared` contains matched column pairs; `otherResolved` is the resolved column info
 *   of the other relation.
 */
export function findSharedColumns(st, otherRelation) {
  const otherResolved = resolveAttColumns(otherRelation.columns);
  const shared = [];
  for (let i = 0; i < st.columnNames.length; i++) {
    const name = st.columnNames[i];
    const otherIdx = otherResolved.names.indexOf(name);
    if (otherIdx !== -1) {
      shared.push({ leftIdx: i, rightIdx: otherIdx, name: name });
    }
  }
  return { shared, otherResolved };
}

/**
 * Checks whether two rows match on all specified shared columns.
 * Comparison is string-based (both values coerced via `String()`).
 *
 * @param {Array} leftRow - Row from the left/current relation.
 * @param {Array} rightRow - Row from the right/other relation.
 * @param {Array<{leftIdx:number, rightIdx:number}>} sharedCols - Column mapping pairs.
 * @returns {boolean} True if all mapped columns have equal string representations.
 *
 * @note Null/undefined values are coerced to empty string via `?? ''`.
 */
export function rowMatchesOnColumns(leftRow, rightRow, sharedCols) {
  for (const sc of sharedCols) {
    const lv = String(leftRow[sc.leftIdx] ?? '');
    const rv = String(rightRow[sc.rightIdx] ?? '');
    if (lv !== rv) return false;
  }
  return true;
}

/**
 * Executes a set operation (union, intersection, or difference) between the
 * current relation's rows and another relation's rows, matched on shared columns.
 *
 * - union: returns the deduplicated combination of the current rows and the other
 *   relation's rows. Foreign rows that have no match among the current relation's
 *   rows (on the shared columns) are materialized into the current relation's
 *   column layout, appended to `st.relation.items`, and their indices added to the
 *   result. Foreign rows that match an existing row reuse that existing row's
 *   index instead of being duplicated, so repeated executions never grow the data.
 * - intersection: keeps only rows that have a matching row in the other relation.
 * - difference: keeps only rows that do NOT have a matching row in the other relation.
 *
 * @param {Object} st - Relation state.
 * @param {Object} op - { setOp: 'union'|'intersection'|'difference', withRelation: string }.
 * @param {number[]} currentIndices - Current row indices.
 * @returns {number[]} Resulting row indices after the set operation.
 */
export function executeSetOp(st, op, currentIndices, executionContext) {
  const otherRelation = getAllEntities()[op.withRelation];
  if (!otherRelation || !otherRelation.items) return currentIndices;
  const { shared } = findSharedColumns(st, otherRelation);
  if (shared.length === 0) return currentIndices;
  const otherItems = otherRelation.items;

  if (op.setOp === 'union') {
    const items = st.relation.items;
    const colCount = (st.columnNames || []).length;
    const resultIndices = currentIndices.slice();
    const inResult = new Set(currentIndices);
    // Compare each foreign row against the FULL set of current rows (not just
    // the rows currently in the result) so the same foreign row is never
    // materialized twice across repeated executions of the pipeline.
    const existingRows = items.slice();
    for (const oRow of otherItems) {
      const matchIdx = existingRows.findIndex(r => rowMatchesOnColumns(r, oRow, shared));
      if (matchIdx !== -1) {
        // The foreign row already exists in the current relation: include that
        // existing row in the result rather than duplicating it.
        if (!inResult.has(matchIdx)) { resultIndices.push(matchIdx); inResult.add(matchIdx); }
        continue;
      }
      // Materialize the foreign row in the current relation's column layout,
      // copying across only the shared columns; non-shared columns stay empty.
      const newRow = new Array(colCount).fill(undefined);
      for (const sc of shared) {
        newRow[sc.leftIdx] = executionContext
          ? clonePlainData(oRow[sc.rightIdx])
          : oRow[sc.rightIdx];
      }
      const newIdx = items.length;
      items.push(newRow);
      existingRows.push(newRow);
      resultIndices.push(newIdx);
      inResult.add(newIdx);
      if (executionContext && executionContext.virtualRowOrigins) {
        executionContext.virtualRowOrigins.set(newIdx, {
          relation: op.withRelation,
          virtual: true
        });
      }
    }
    return resultIndices.sort((a, b) => a - b);
  }
  if (op.setOp === 'intersection') {
    return currentIndices.filter(i => {
      const row = st.relation.items[i];
      return otherItems.some(oRow => rowMatchesOnColumns(row, oRow, shared));
    });
  }
  if (op.setOp === 'difference') {
    return currentIndices.filter(i => {
      const row = st.relation.items[i];
      return !otherItems.some(oRow => rowMatchesOnColumns(row, oRow, shared));
    });
  }
  return currentIndices;
}

/**
 * Executes a join operation between the current relation and another relation.
 * Supports inner, left, right, and cross join types.
 *
 * - inner/right: filters currentIndices to rows that have at least one matching
 *   row in the other relation based on `op.onColumns` mappings.
 * - left/cross: returns currentIndices unchanged (left join keeps all left rows,
 *   cross join is treated as a passthrough).
 *
 * @param {Object} st - Relation state.
 * @param {Object} op - { joinType: 'inner'|'left'|'right'|'cross', withRelation: string,
 *   onColumns: Array<{left:number, right:number}> }.
 * @param {number[]} currentIndices - Current row indices.
 * @returns {number[]} Resulting row indices after the join filter.
 *
 * @issue Left and cross joins are no-ops — they don't actually produce joined/combined
 *   rows. Right join behaves identically to inner join (filters left rows that match).
 *   True relational join semantics would require producing new composite rows, which
 *   is not possible with the current index-based filtering approach.
 * @issue `otherResolved` is computed but never used.
 */
export function executeJoinOp(st, op, currentIndices) {
  const otherRelation = getAllEntities()[op.withRelation];
  if (!otherRelation || !otherRelation.items) return currentIndices;
  const otherResolved = resolveAttColumns(otherRelation.columns);
  const onColumns = op.onColumns || [];

  if (op.joinType === 'left' || op.joinType === 'cross') {
    return currentIndices;
  }

  if (op.joinType === 'inner' || op.joinType === 'right') {
    if (onColumns.length === 0) return currentIndices;
    const otherSt = { columnNames: otherResolved.names, columnTypes: otherResolved.types, relation: { columns: otherRelation.columns } };
    return currentIndices.filter(i => {
      const row = st.relation.items[i];
      return otherRelation.items.some(oRow => {
        return onColumns.every(mapping => {
          const lv = String(getFieldRefValue(row, mapping.left, st) ?? '');
          const rv = String(getFieldRefValue(oRow, mapping.right, otherSt) ?? '');
          return lv === rv;
        });
      });
    });
  }
  return currentIndices;
}

/**
 * Executes a GROUP BY operation with optional aggregations and HAVING clause.
 *
 * Groups rows by the specified columns, computes aggregations (count, sum, avg,
 * min, max) on each group, then applies HAVING criteria to filter groups.
 * Returns a sorted array of row indices from groups that pass the HAVING filter.
 *
 * If no HAVING clause is defined, returns all currentIndices unchanged.
 *
 * @param {Object} st - Relation state.
 * @param {Object} op - { groupColumns: number[], aggregations: Array<{col:number, fn:string, as:string}>,
 *   having: {logic:'and'|'or', criteria: Array<{col:string|number, op:string, value:string, value2:string, not:boolean}>} }.
 * @param {number[]} currentIndices - Row indices to group.
 * @returns {number[]} Row indices belonging to groups that pass the HAVING clause,
 *   sorted in ascending order.
 *
 * @note The group key is formed by joining stringified column values with NUL character.
 * @note Without a HAVING clause, this operation is a no-op (all indices returned).
 *   The grouping itself doesn't transform the result set — it only serves as a
 *   mechanism for the HAVING filter.
 * @issue HAVING uses 'and' logic only (short-circuits on first failure per group);
 *   the `having.logic` field for 'or' combination is not implemented — all criteria
 *   are evaluated with implicit AND.
 * @issue NaN values from non-numeric cells are silently filtered out of aggregation
 *   inputs, which may produce surprising results for count vs sum.
 */
export function executeGroupByOp(st, op, currentIndices) {
  const groupColumns = op.groupColumns || [];
  const aggregations = op.aggregations || [];
  const having = op.having;

  if (groupColumns.length === 0) return currentIndices;

  const groups = new Map();
  for (const idx of currentIndices) {
    const row = st.relation.items[idx];
    const key = groupColumns.map(c => String(getFieldRefValue(row, c, st) ?? '')).join('\x00');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(idx);
  }

  if (!having || !having.criteria || having.criteria.length === 0) {
    return currentIndices;
  }

  const result = [];
  for (const [key, indices] of groups) {
    const aggResults = [];
    for (let ai = 0; ai < aggregations.length; ai++) {
      const agg = aggregations[ai];
      const vals = indices.map(i => {
        const v = getFieldRefValue(st.relation.items[i], agg.col, st);
        return v !== null && v !== undefined && v !== '' ? parseFloat(v) : NaN;
      }).filter(v => !isNaN(v));

      let computed = 0;
      switch (agg.fn) {
        case 'count': computed = indices.length; break;
        case 'sum': computed = vals.reduce((a, b) => a + b, 0); break;
        case 'avg': computed = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0; break;
        case 'min': computed = vals.length > 0 ? Math.min(...vals) : 0; break;
        case 'max': computed = vals.length > 0 ? Math.max(...vals) : 0; break;
      }
      const label = agg.as || (agg.fn + '_' + getFieldRefName(st, agg.col));
      aggResults.push({ index: ai, label, value: computed });
    }

    let passes = true;
    for (const hc of having.criteria) {
      const aggIdx = typeof hc.col === 'number' ? hc.col : aggResults.findIndex(a => a.label === hc.col);
      const val = aggIdx >= 0 && aggIdx < aggResults.length ? aggResults[aggIdx].value : 0;
      const compVal = parseFloat(hc.value) || 0;
      const compVal2 = parseFloat(hc.value2) || 0;
      let match = true;
      switch (hc.op) {
        case 'eq': match = val === compVal; break;
        case 'neq': match = val !== compVal; break;
        case 'gt': match = val > compVal; break;
        case 'gte': match = val >= compVal; break;
        case 'lt': match = val < compVal; break;
        case 'lte': match = val <= compVal; break;
        case 'between': match = val >= compVal && val <= compVal2; break;
        default: match = true;
      }
      if (hc.not) match = !match;
      if (!match) { passes = false; break; }
    }

    if (passes) result.push(...indices);
  }

  return result.sort((a, b) => a - b);
}

/**
 * Executes the full advanced search pipeline on a relation's items.
 *
 * In 'subtractive' mode (AND): starts with all row indices and sequentially
 * narrows them through each pipeline operation.
 * In 'additive' mode (OR): runs each operation against all rows independently,
 * then merges results into a deduplicated sorted set.
 *
 * @param {Object} st - Relation state with `relation.items`.
 * @param {Array} pipeline - Array of pipeline operation descriptors.
 * @param {string} mode - 'subtractive' (AND chain) or 'additive' (OR union).
 * @returns {number[]} Sorted array of matching row indices.
 */
function clonePlainData(value) {
  if (Array.isArray(value)) return value.map(clonePlainData);
  if (!value || typeof value !== 'object') return value;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return value;
  const copy = Object.create(prototype);
  for (const [key, child] of Object.entries(value)) copy[key] = clonePlainData(child);
  return copy;
}

/**
 * Executes the preview against isolated row data. Any rows created by a union
 * exist only in this working copy and carry the relation they came from.
 */
export function executeAdvancedSearchPreview(st, pipeline, mode) {
  const workingSt = {
    ...st,
    relation: {
      ...st.relation,
      items: (st.relation.items || []).map(row => clonePlainData(row))
    }
  };
  const virtualRowOrigins = new Map();
  const executionContext = { virtualRowOrigins };
  const items = workingSt.relation.items;
  const totalIndices = items.map((_, i) => i);
  if (!pipeline || pipeline.length === 0) {
    return { indices: totalIndices, items, virtualRowOrigins };
  }

  if (mode === 'additive') {
    const resultSet = new Set();
    for (const op of pipeline) {
      const matches = executePipelineOp(workingSt, op, totalIndices, executionContext);
      matches.forEach(i => resultSet.add(i));
    }
    return { indices: Array.from(resultSet).sort((a, b) => a - b), items, virtualRowOrigins };
  } else {
    let currentIndices = [...totalIndices];
    for (const op of pipeline) {
      currentIndices = executePipelineOp(workingSt, op, currentIndices, executionContext);
    }
    return { indices: currentIndices, items, virtualRowOrigins };
  }
}

/**
 * Executes a full advanced-search pipeline without mutating the source relation.
 * Returns indices into a private working copy, preserving the historical API.
 */
export function executeAdvancedSearch(st, pipeline, mode) {
  return executeAdvancedSearchPreview(st, pipeline, mode).indices;
}

/** Validates and commits an advanced search without replacing a prior valid one on error. */
export function applyAdvancedSearchToState(st, pipeline, mode) {
  const issues = validatePipeline(st, pipeline);
  const valid = reportPipelineIssues(st, pipeline);
  if (!valid) return { ok: false, issues };

  const preview = executeAdvancedSearchPreview(st, pipeline, mode);
  getUiState(st).advancedSearchApplied = {
    mode,
    pipeline: structuredClone(pipelineToPortable(pipeline, st)),
    matchCount: preview.indices.length
  };
  setCurrentPage(st, 1);
  setCardsCurrentPage(st, 1);
  setFilteredIndices(st, preview.indices);
  applyFilters(st);
  applySorting(st);
  return { ok: true, preview };
}

/** Removes only the applied advanced-search layer and recalculates the view. */
export function clearAppliedAdvancedSearch(st) {
  getUiState(st).advancedSearchApplied = null;
  st._advancedSearchVirtualRows = new Map();
  setCurrentPage(st, 1);
  setCardsCurrentPage(st, 1);
  applyFilters(st);
  applySorting(st);
}

/**
 * Validates a pipeline before execution, collecting user-facing problems that
 * would otherwise fail silently:
 *  - `regexErrors`: invalid regular-expression patterns in `regex` criteria.
 *  - `missingColumns`: column references that no longer resolve against the
 *    current relation (e.g. a saved search loaded after a column was renamed).
 *
 * Detection is read-only; it never mutates the pipeline. Callers surface the
 * results via toasts so the user understands why results may be incomplete.
 *
 * @param {Object} st - Relation state.
 * @param {Array} pipeline - Internal (index/path-based) pipeline.
 * @returns {{regexErrors: string[], missingColumns: string[], incompatibleSets: string[], typeMismatchedSets: string[]}} Deduplicated issues.
 */
export function validatePipeline(st, pipeline) {
  const regexErrors = [];
  const missingColumns = [];
  const incompatibleSets = [];
  const typeMismatchedSets = [];

  // Collapse the various column kinds into broad families that behave the same
  // way under a set op's value comparison. Two columns whose kinds land in the
  // same family (e.g. 'int' and 'number', or 'string' and 'select') line up
  // fine; columns in different families (e.g. text vs numeric) do not.
  const setTypeFamily = (type) => {
    switch (type) {
      case 'int':
      case 'float':
      case 'number':
      case 'range':
        return 'number';
      case 'string':
      case 'textarea':
      case 'select':
        return 'text';
      case 'date':
      case 'datetime':
      case 'time':
        return 'datetime';
      default:
        return type || 'text';
    }
  };

  const noteMissing = (ref, resolveSt = st, relationLabel = '') => {
    if (ref === null || ref === undefined || ref === '') return;
    if (isFieldRefResolvable(resolveSt, ref)) return;
    const base = typeof ref === 'string' ? ref : String(ref);
    const label = relationLabel ? relationLabel + '.' + base : base;
    if (missingColumns.indexOf(label) < 0) missingColumns.push(label);
  };

  const checkCriteria = (criteria) => {
    (criteria || []).forEach(c => {
      noteMissing(c.col);
      if (c.op === 'regex' && c.value) {
        try { new RegExp(String(c.value)); }
        catch (e) {
          const detail = String(c.value) + ' (' + (e && e.message ? e.message : 'invalid') + ')';
          if (regexErrors.indexOf(detail) < 0) regexErrors.push(detail);
        }
      }
    });
  };

  // Track the running ("left-hand") column shape as the pipeline progresses.
  // A set op matches rows on shared column NAMES against whatever the previous
  // operations produced — NOT the base relation — so the compatibility check
  // below must compare against this evolving shape:
  //   - filter keeps the current shape unchanged
  //   - group-by replaces it with the group columns + aggregation columns
  //   - join appends the joined relation's columns
  let runningNames = (st.columnNames || []).slice();
  // Track the running column TYPES in lockstep with runningNames so the set-op
  // check below can compare the type of each shared column, not just its name.
  let runningTypes = (st.columnTypes || []).slice();

  (pipeline || []).forEach(op => {
    const type = op.type || 'filter';
    if (type === 'filter') {
      checkCriteria(op.criteria);
      // filter narrows rows only; the column shape is unchanged.
    } else if (type === 'set') {
      const ref = op.withRelation;
      if (ref !== null && ref !== undefined && ref !== '') {
        const target = getAllEntities()[ref];
        if (!target) {
          const label = typeof ref === 'string' ? ref : String(ref);
          if (missingColumns.indexOf(label) < 0) missingColumns.push(label);
        } else {
          // The target relation exists, but a union/intersection/difference only
          // makes sense when its column shape lines up with the current result.
          // Set ops match rows on shared column NAMES (see executeSetOp /
          // findSharedColumns), so flag relations whose columns don't line up
          // with the running (intermediate) shape rather than the base relation.
          const leftNames = runningNames.slice();
          const leftTypes = runningTypes.slice();
          const rightResolved = resolveAttColumns(target.columns);
          const rightNames = rightResolved.names || [];
          const rightTypes = rightResolved.types || [];
          const sharedCount = leftNames.filter(n => rightNames.indexOf(n) >= 0).length;
          const sameShape = leftNames.length === rightNames.length &&
            leftNames.every((n, i) => n === rightNames[i]);
          if (!sameShape) {
            const label = typeof ref === 'string' ? ref : String(ref);
            const detail = sharedCount === 0
              ? label + ' (' + leftNames.length + ' \u2260 ' + rightNames.length + ' columns, none shared)'
              : label + ' (' + leftNames.length + ' \u2260 ' + rightNames.length + ' columns, ' + sharedCount + ' shared)';
            if (incompatibleSets.indexOf(detail) < 0) incompatibleSets.push(detail);
          }
          // Beyond name alignment, a shared column whose data is a different kind
          // (e.g. a text "id" on one side, a numeric "id" on the other) makes the
          // set op silently misbehave. Flag those name-matches-type-differs cases
          // separately so the warning stays trustworthy.
          const typeMismatches = [];
          leftNames.forEach((n, i) => {
            const ri = rightNames.indexOf(n);
            if (ri < 0) return;
            const lt = leftTypes[i] || 'string';
            const rt = rightTypes[ri] || 'string';
            if (setTypeFamily(lt) !== setTypeFamily(rt)) {
              typeMismatches.push(n + ': ' + lt + ' \u2260 ' + rt);
            }
          });
          if (typeMismatches.length) {
            const label = typeof ref === 'string' ? ref : String(ref);
            const detail = label + ' (' + typeMismatches.join(', ') + ')';
            if (typeMismatchedSets.indexOf(detail) < 0) typeMismatchedSets.push(detail);
          }
          // A set op filters rows; it does not change the column shape.
        }
      }
    } else if (type === 'join') {
      const otherRelation = getAllEntities()[op.withRelation];
      const otherResolved = otherRelation ? resolveAttColumns(otherRelation.columns) : { names: [], types: [] };
      const otherSt = { columnNames: otherResolved.names, columnTypes: otherResolved.types, relation: { columns: otherRelation ? otherRelation.columns : {} } };
      const rightLabel = op.withRelation || 'joined';
      (op.onColumns || []).forEach(m => {
        noteMissing(m.left);
        noteMissing(m.right, otherSt, rightLabel);
      });
      // A join appends the joined relation's columns to the current shape.
      runningNames = runningNames.concat(otherResolved.names || []);
      runningTypes = runningTypes.concat(otherResolved.types || []);
    } else if (type === 'groupby') {
      (op.groupColumns || []).forEach(c => noteMissing(c));
      (op.aggregations || []).forEach(a => noteMissing(a.col));
      // A group-by collapses rows into one per group; the result shape becomes
      // the group columns followed by the aggregation (output) columns. Mirror
      // the label scheme used by executeGroupByOp's aggregation results.
      const groupNames = (op.groupColumns || []).map(c => getFieldRefName(st, c));
      const aggNames = (op.aggregations || []).map(a => a.as || (a.fn + '_' + getFieldRefName(st, a.col)));
      runningNames = groupNames.concat(aggNames);
      // Group columns keep their source type; every aggregation (count/sum/avg/
      // min/max) yields a numeric output.
      const groupTypes = (op.groupColumns || []).map(c => getFieldRefType(st, c) || 'string');
      const aggTypes = (op.aggregations || []).map(() => 'number');
      runningTypes = groupTypes.concat(aggTypes);
    }
  });

  return { regexErrors, missingColumns, incompatibleSets, typeMismatchedSets };
}

/**
 * Converts an array of criteria from internal (column-index-based) format to
 * portable (column-name-based) format for serialization/saved searches.
 *
 * @param {Array<Object>} criteria - Array of criterion objects with numeric `col` indices.
 * @param {Object} st - Relation state with `columnNames`.
 * @returns {Array<Object>} Criteria with `col` replaced by column name strings.
 */
export function criteriaToPortable(criteria, st) {
  return criteria.map(c => ({
    col: fieldRefToPortable(c.col, st),
    op: c.op,
    value: c.value,
    value2: c.value2,
    not: c.not
  }));
}

/**
 * Converts criteria from portable (column-name-based) format back to internal
 * (column-index-based) format. Inverse of `criteriaToPortable`.
 *
 * @param {Array<Object>} criteria - Portable criteria with string `col` names.
 * @param {Object} st - Relation state with `columnNames`.
 * @returns {Array<Object>} Criteria with `col` resolved to numeric indices.
 *   If a column name is not found, defaults to index 0.
 *
 * @issue Defaulting unresolved column names to index 0 may silently apply criteria
 *   to the wrong column rather than raising an error or skipping the criterion.
 */
export function criteriaFromPortable(criteria, st) {
  return criteria.map(c => {
    return { col: fieldRefFromPortable(c.col, st), op: c.op, value: c.value, value2: c.value2, not: !!c.not };
  });
}

/**
 * Converts an entire pipeline from internal (index-based) format to portable
 * (name-based) format for serialization. Handles filter, set, join, and groupby
 * operation types, converting column references from indices to names.
 *
 * @param {Array} pipeline - Internal pipeline array.
 * @param {Object} st - Relation state with `columnNames`.
 * @returns {Array} Portable pipeline suitable for JSON storage.
 */
export function pipelineToPortable(pipeline, st) {
  return pipeline.map(op => {
    if (!op.type || op.type === 'filter') {
      return { type: 'filter', logic: op.logic, criteria: criteriaToPortable(op.criteria || [], st) };
    }
    if (op.type === 'set') {
      return { type: 'set', setOp: op.setOp, withRelation: op.withRelation };
    }
    if (op.type === 'join') {
      const otherRelation = getAllEntities()[op.withRelation];
      const otherResolved = otherRelation ? resolveAttColumns(otherRelation.columns) : { names: [], types: [] };
      const otherSt = { columnNames: otherResolved.names, columnTypes: otherResolved.types, relation: { columns: otherRelation ? otherRelation.columns : {} } };
      return {
        type: 'join', joinType: op.joinType, withRelation: op.withRelation,
        onColumns: (op.onColumns || []).map(m => ({
          left: fieldRefToPortable(m.left, st),
          right: fieldRefToPortable(m.right, otherSt)
        }))
      };
    }
    if (op.type === 'groupby') {
      return {
        type: 'groupby',
        groupColumns: (op.groupColumns || []).map(c => fieldRefToPortable(c, st)),
        aggregations: (op.aggregations || []).map(a => ({
          col: fieldRefToPortable(a.col, st),
          fn: a.fn, as: a.as
        })),
        having: op.having ? { logic: op.having.logic, criteria: criteriaToPortable(op.having.criteria || [], st) } : null
      };
    }
    return op;
  });
}

/**
 * Converts a portable (name-based) pipeline back to internal (index-based) format.
 * Inverse of `pipelineToPortable`. Resolves column name strings to numeric indices
 * using `st.columnNames`. Used when loading saved searches.
 *
 * @param {Array} pipeline - Portable pipeline from JSON storage.
 * @param {Object} st - Relation state with `columnNames`.
 * @returns {Array} Internal pipeline with numeric column indices.
 *
 * Unresolved column names are preserved as string tokens by `fieldRefFromPortable`
 * (never silently mapped to index 0); callers use `validatePipeline` to surface
 * those as "missing column" feedback to the user.
 */
export function pipelineFromPortable(pipeline, st) {
  return pipeline.map(op => {
    if (!op.type || op.type === 'filter') {
      return { type: 'filter', logic: op.logic, criteria: criteriaFromPortable(op.criteria || [], st) };
    }
    if (op.type === 'set') {
      return { type: 'set', setOp: op.setOp, withRelation: op.withRelation };
    }
    if (op.type === 'join') {
      const otherRelation = getAllEntities()[op.withRelation];
      const otherResolved = otherRelation ? resolveAttColumns(otherRelation.columns) : { names: [], types: [] };
      const otherSt = { columnNames: otherResolved.names, columnTypes: otherResolved.types, relation: { columns: otherRelation ? otherRelation.columns : {} } };
      return {
        type: 'join', joinType: op.joinType, withRelation: op.withRelation,
        onColumns: (op.onColumns || []).map(m => ({
          left: fieldRefFromPortable(m.left, st),
          right: fieldRefFromPortable(m.right, otherSt)
        }))
      };
    }
    if (op.type === 'groupby') {
      return {
        type: 'groupby',
        groupColumns: (op.groupColumns || []).map(c => fieldRefFromPortable(c, st)),
        aggregations: (op.aggregations || []).map(a => ({
          col: fieldRefFromPortable(a.col, st),
          fn: a.fn, as: a.as
        })),
        having: op.having ? { logic: op.having.logic, criteria: criteriaFromPortable(op.having.criteria || [], st) } : null
      };
    }
    return op;
  });
}

function syncSavedSearches(st) {
  if (st.relation) {
    st.relation.rel_options ??= {};
    st.relation.rel_options.savedSearches = structuredClone(st.rel_options.savedSearches);
  }
  updateJsonOutput(st);
}

// Legacy entries without owner metadata belong to the current session.
function privateOwner(entry, currentUser) {
  return entry.user ?? entry.createdBy ?? (entry.scope ? '' : currentUser);
}

/**
 * Saves an advanced search pipeline under a given name in `st.rel_options.savedSearches`.
 * If a search with the same name exists, it is overwritten. Otherwise a new entry
 * is appended. The pipeline is converted to portable format before storage.
 *
 * @param {Object} st - Relation state (mutated: savedSearches array updated).
 * @param {string} name - Name for the saved search.
 * @param {Array} pipeline - Internal pipeline to save.
 * @param {string} mode - 'subtractive' or 'additive'.
 */
export function saveAdvancedSearch(st, name, pipeline, mode, scope = 'you') {
  st.rel_options.savedSearches = [...(st.rel_options.savedSearches || [])];
  const currentUser = (typeof window !== 'undefined' && window.currentUser) ? window.currentUser : '';
  const entry = {
    name,
    pipeline: structuredClone(pipelineToPortable(pipeline, st)),
    mode,
    scope: scope === 'everyone' ? 'everyone' : 'you',
    user: scope === 'everyone' ? '' : currentUser,
    createdBy: currentUser,
    datetime: new Date().toISOString()
  };
  const existing = st.rel_options.savedSearches.findIndex(s => s.name === name && (s.scope || 'you') === entry.scope && (entry.scope === 'everyone' || privateOwner(s, currentUser) === entry.user));
  if (existing >= 0) {
    const prev = st.rel_options.savedSearches[existing];
    if (prev && prev.createdBy) entry.createdBy = prev.createdBy;
    st.rel_options.savedSearches[existing] = entry;
  } else {
    st.rel_options.savedSearches.push(entry);
  }
  syncSavedSearches(st);
}

/**
 * Returns saved searches visible to the current user, respecting scope.
 * Includes: scope === 'everyone' OR (scope === 'you' AND user === window.currentUser).
 * Legacy entries without a scope field are treated as user-private for the current user
 * to maintain backward compatibility.
 */
export function listVisibleSavedSearches(st) {
  const all = (st.rel_options && st.rel_options.savedSearches) || [];
  const currentUser = (typeof window !== 'undefined' && window.currentUser) ? window.currentUser : '';
  return all.filter(s => {
    const scope = s.scope || 'you';
    if (scope === 'everyone') return true;
    return privateOwner(s, currentUser) === currentUser;
  });
}

/**
 * Loads a saved advanced search by name from `st.rel_options.savedSearches`.
 * Converts the stored portable pipeline back to internal format.
 *
 * @param {Object} st - Relation state.
 * @param {string} name - Name of the saved search to load.
 * @returns {{ pipeline: Array, mode: string }|null} Loaded search or null if not found.
 */
export function loadAdvancedSearch(st, name, scope, user) {
  if (!st.rel_options.savedSearches) return null;
  const currentUser = (typeof window !== 'undefined' && window.currentUser) ? window.currentUser : '';
  const entry = st.rel_options.savedSearches.find(s => {
    if (s.name !== name) return false;
    const sScope = s.scope || 'you';
    if (scope !== undefined && sScope !== scope) return false;
    if (sScope === 'everyone') return scope === undefined || scope === 'everyone';
    const sUser = privateOwner(s, currentUser);
    const wantUser = user !== undefined ? user : currentUser;
    return sUser === currentUser && sUser === wantUser;
  });
  if (!entry) return null;
  const pipeline = pipelineFromPortable(structuredClone(entry.pipeline), st);
  const mode = entry.mode;
  const uiState = getUiState(st);
  uiState.advancedSearch = { mode, pipeline: structuredClone(pipelineToPortable(pipeline, st)) };
  // Warn early if the saved pipeline references columns that no longer exist
  // (e.g. loaded against a relation whose columns were renamed/removed).
  const { missingColumns } = validatePipeline(st, pipeline);
  if (missingColumns.length) {
    showToast(tf('relation.toast.search_missing_columns', { cols: missingColumns.join(', ') }), 'warning');
  }
  return { pipeline, mode };
}

/**
 * Deletes a saved advanced search by name from `st.rel_options.savedSearches`.
 *
 * @param {Object} st - Relation state (mutated: savedSearches array filtered).
 * @param {string} name - Name of the saved search to delete.
 */
export function deleteAdvancedSearch(st, name, scope, user) {
  if (!st.rel_options.savedSearches) return;
  const currentUser = (typeof window !== 'undefined' && window.currentUser) ? window.currentUser : '';
  st.rel_options.savedSearches = st.rel_options.savedSearches.filter(s => {
    if (s.name !== name) return true;
    const sScope = s.scope || 'you';
    if (scope !== undefined && sScope !== scope) return true;
    if (sScope === 'everyone') {
      if (scope === undefined || scope === 'everyone') return false;
      return true;
    }
    const sUser = privateOwner(s, currentUser);
    const wantUser = user !== undefined ? user : currentUser;
    return sUser !== currentUser || sUser !== wantUser;
  });
  syncSavedSearches(st);
}

/**
 * Displays a small modal popup with a title and help description text.
 * Used by the (i) help icons in the advanced search UI.
 *
 * @param {string} titleText - Already-translated header title.
 * @param {string} descText - Already-translated description body (may include line breaks via \n).
 */
export function showHelpPopup(titleText, descText) {
  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay adv-help-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.4);z-index:10001;display:flex;align-items:center;justify-content:center;';

  const dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--card,#fff);border:1px solid var(--border,#ddd);border-radius:8px;padding:16px 20px;min-width:320px;max-width:520px;box-shadow:0 4px 16px rgba(0,0,0,0.15);';

  const title = document.createElement('div');
  title.style.cssText = 'font-size:14px;font-weight:600;color:var(--foreground);margin-bottom:10px;';
  title.textContent = titleText;

  const body = document.createElement('div');
  body.style.cssText = 'font-size:12px;color:var(--foreground);white-space:pre-wrap;line-height:1.5;';
  body.textContent = descText;

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;justify-content:flex-end;margin-top:14px;';
  const okBtn = document.createElement('button');
  okBtn.className = 'adv-btn adv-btn-primary';
  okBtn.textContent = t('relation.common.close') || 'OK';
  okBtn.setAttribute('data-testid', 'adv-help-close');
  const escHandler = (e) => {
    if (e.key === 'Escape') close();
  };
  const close = () => {
    document.removeEventListener('keydown', escHandler);
    overlay.remove();
  };
  okBtn.addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', escHandler);
  btnRow.appendChild(okBtn);

  dialog.appendChild(title);
  dialog.appendChild(body);
  dialog.appendChild(btnRow);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
}

/**
 * Builds a small (i) help icon button that opens a help popup with a
 * translated title and description when clicked.
 * @param {string} titleKey - i18n key for the popup title.
 * @param {string} descKey - i18n key for the popup description.
 * @param {string} [testid] - Optional data-testid suffix.
 * @returns {HTMLButtonElement} The icon button.
 */
function buildHelpIcon(titleKey, descKey, testid) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'adv-help-icon';
  btn.textContent = 'ⓘ';
  btn.title = t('relation.advsearch.help_btn_title');
  btn.setAttribute('aria-label', t('relation.advsearch.help_btn_title'));
  btn.style.cssText = 'background:transparent;border:none;color:var(--primary,#3b82f6);cursor:pointer;font-size:14px;padding:0 4px;line-height:1;';
  if (testid) btn.setAttribute('data-testid', 'adv-help-' + testid);
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    showHelpPopup(t(titleKey), t(descKey));
  });
  return btn;
}

/**
 * Displays a modal dialog for naming and saving an advanced search.
 * Creates a full-screen overlay with a dialog containing a text input,
 * validation (empty name, duplicate name), and save/cancel buttons.
 *
 * Supports keyboard shortcuts: Enter to save, Escape to cancel.
 * Inline error messages clear on input change.
 *
 * @param {string[]} existingNames - Already-saved search names (used for duplicate check,
 *   case-insensitive comparison).
 * @param {Function} onSave - Callback invoked with the chosen name string on successful save.
 */
export function showSaveSearchDialog(existingNames, onSave, defaultScope = 'you') {
  const getNamesForScope = (scope) => {
    if (typeof existingNames === 'function') return existingNames(scope) || [];
    return existingNames || [];
  };
  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.4);z-index:10000;display:flex;align-items:center;justify-content:center;';

  const dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--card,#fff);border:1px solid var(--border,#ddd);border-radius:8px;padding:16px 20px;min-width:320px;max-width:400px;box-shadow:0 4px 16px rgba(0,0,0,0.15);';

  const title = document.createElement('div');
  title.style.cssText = 'font-size:14px;font-weight:600;color:var(--foreground);margin-bottom:12px;';
  title.textContent = t('relation.advsearch.save_title');

  const label = document.createElement('label');
  label.style.cssText = 'font-size:12px;color:var(--muted-foreground,#888);display:block;margin-bottom:4px;';
  label.textContent = t('relation.advsearch.search_name');

  const input = document.createElement('input');
  input.type = 'text';
  input.style.cssText = 'width:100%;box-sizing:border-box;padding:6px 8px;font-size:13px;border:1px solid var(--border,#ddd);border-radius:4px;background:var(--card,#fff);color:var(--foreground);font-family:inherit;';
  input.setAttribute('data-testid', 'save-search-name-input');
  input.placeholder = t('relation.advsearch.enter_name');

  const error = document.createElement('div');
  error.style.cssText = 'font-size:11px;color:#e53e3e;margin-top:4px;min-height:16px;';

  const scopeLabel = document.createElement('label');
  scopeLabel.style.cssText = 'font-size:12px;color:var(--muted-foreground,#888);display:block;margin-top:8px;margin-bottom:4px;';
  scopeLabel.textContent = t('relation.advsearch.scope_label');

  const scopeSelect = document.createElement('select');
  scopeSelect.style.cssText = 'width:100%;box-sizing:border-box;padding:6px 8px;font-size:13px;border:1px solid var(--border,#ddd);border-radius:4px;background:var(--card,#fff);color:var(--foreground);font-family:inherit;';
  scopeSelect.setAttribute('data-testid', 'save-search-scope-select');
  const optYou = document.createElement('option');
  optYou.value = 'you';
  optYou.textContent = t('relation.saved.scope_you');
  const optEveryone = document.createElement('option');
  optEveryone.value = 'everyone';
  optEveryone.textContent = t('relation.saved.scope_everyone');
  scopeSelect.appendChild(optYou);
  scopeSelect.appendChild(optEveryone);
  scopeSelect.value = defaultScope === 'everyone' ? 'everyone' : 'you';

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:12px;';

  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'adv-btn';
  cancelBtn.textContent = t('relation.filter.cancel_btn');
  cancelBtn.setAttribute('data-testid', 'save-search-cancel');

  const saveBtn = document.createElement('button');
  saveBtn.className = 'adv-btn adv-btn-primary';
  saveBtn.textContent = t('relation.objecteditor.save_title');
  saveBtn.setAttribute('data-testid', 'save-search-confirm');

  /** Removes the overlay from the DOM, closing the save-search dialog. */
  function close() { overlay.remove(); }

  cancelBtn.addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

  saveBtn.addEventListener('click', () => {
    const name = input.value.trim();
    if (!name) {
      error.textContent = t('relation.advsearch.name_empty');
      input.focus();
      return;
    }
    if (getNamesForScope(scopeSelect.value).some(n => n.toLowerCase() === name.toLowerCase())) {
      error.textContent = t('relation.advsearch.name_exists');
      input.focus();
      return;
    }
    close();
    onSave(name, scopeSelect.value);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveBtn.click();
    if (e.key === 'Escape') close();
  });

  input.addEventListener('input', () => { error.textContent = ''; });

  dialog.appendChild(title);
  dialog.appendChild(label);
  dialog.appendChild(input);
  dialog.appendChild(error);
  dialog.appendChild(scopeLabel);
  dialog.appendChild(scopeSelect);
  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(saveBtn);
  dialog.appendChild(btnRow);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
  input.focus();
}

/**
 * Opens the full Advanced Search panel UI for a relation.
 *
 * This is the main entry point for the advanced search feature. It:
 * 1. Closes any open menus, hides the table wrapper
 * 2. Restores previous search state from `uiState.advancedSearch` if available
 * 3. Renders a panel with mode toggle (subtractive/additive), pipeline builder,
 *    action buttons (execute, clear, reset, save, apply), and saved searches list
 * 4. Uses `showContentBasedOnMode` to display content in the detail panel or popup
 *
 * The pipeline supports four operation types: filter, set, join, groupby.
 * Each has its own card builder (buildFilterCard, buildSetCard, buildJoinCard,
 * buildGroupByCard).
 *
 * Internal closures:
 * - `persistState()` — serializes current pipeline+mode to uiState
 * - `buildFilterCard()` — renders a filter group with criteria rows, logic toggle
 * - `buildRelationSelect()` — dropdown of all available entities
 * - `buildSetCard()` — set operation card (union/intersection/difference)
 * - `buildJoinCard()` — join card with type, relation, column mappings, auto-detect
 * - `autoDetectJoinColumns()` — heuristic to find join columns via associations/pointers
 *   or shared column names
 * - `buildGroupByCard()` — group-by card with column checkboxes, aggregations, HAVING
 * - `rebuildPipeline()` — re-renders all pipeline cards and separators
 * - `rebuildSavedSection()` — re-renders the saved searches list
 *
 * @param {Object} st - Relation state.
 *
 * @note The document-level click listener for closing the add-operation menu is
 *   registered without `once: true`, which means it will keep firing on every click.
 *   This is intentional (closes the menu on any outside click) but adds a permanent
 *   listener that is never removed.
 * @issue The table wrapper restore logic attaches click handlers to close buttons
 *   found at call time; if the panel is re-opened in a different DOM context, old
 *   handlers may reference stale elements.
 */
export function showAdvancedSearchPanel(st) {
  closeAllMenus();

  let mode = 'subtractive';
  let pipeline = [];

  const uiState = getUiState(st);
  if (uiState.advancedSearch) {
    mode = uiState.advancedSearch.mode || 'subtractive';
    pipeline = uiState.advancedSearch.pipeline ? pipelineFromPortable(uiState.advancedSearch.pipeline, st) : [];
  }

  const tableWrapper = el('.view-table .relation-table-wrapper', st) || el('.relation-table-wrapper', st);
  if (tableWrapper) tableWrapper.style.display = 'none';

  /** Serialises the current pipeline and mode into the per-instance `uiState.advancedSearch` so it survives panel close/reopen within the same session. */
  function persistState() {
    getUiState(st).advancedSearch = { mode, pipeline: structuredClone(pipelineToPortable(pipeline, st)) };
  }

  /**
   * Builds a filter-group card element for the pipeline at position `gIdx`.
   * Contains a header with logic toggle (AND/OR) and remove button,
   * a body with criterion rows, and a footer with an "add criterion" button.
   *
   * @param {HTMLElement} body - Parent panel body (used for rebuild callbacks).
   * @param {Object} group - Filter group: { logic: 'and'|'or', criteria: Array }.
   * @param {number} gIdx - Pipeline index of this group.
   * @returns {HTMLDivElement} The filter group card element.
   */
  function buildFilterCard(body, group, gIdx) {
    const groupEl = document.createElement('div');
    groupEl.className = 'adv-search-group';
    groupEl.setAttribute('data-testid', 'adv-search-group-' + gIdx);

    const header = document.createElement('div');
    header.className = 'adv-search-group-header';

    const label = document.createElement('span');
    label.className = 'group-label';
    label.textContent = tf('relation.advsearch.filter_group', {}) + ' ' + (gIdx + 1);

    const helpIcon = buildHelpIcon('relation.advsearch.help_filter_title', 'relation.advsearch.help_filter_desc', 'filter-' + gIdx);

    const logicBtn = document.createElement('button');
    logicBtn.className = 'logic-btn ' + (group.logic === 'and' ? 'logic-and' : 'logic-or');
    logicBtn.textContent = group.logic.toUpperCase();
    logicBtn.setAttribute('data-testid', 'adv-group-logic-' + gIdx);
    logicBtn.addEventListener('click', () => {
      group.logic = group.logic === 'and' ? 'or' : 'and';
      persistState();
      rebuildPipeline(body);
    });

    const removeGroupBtn = document.createElement('button');
    removeGroupBtn.className = 'btn-remove-group';
    removeGroupBtn.textContent = '✕';
    removeGroupBtn.setAttribute('data-testid', 'adv-group-remove-' + gIdx);
    removeGroupBtn.addEventListener('click', () => {
      pipeline.splice(gIdx, 1);
      persistState();
      rebuildPipeline(body);
    });

    header.appendChild(label);
    header.appendChild(helpIcon);
    header.appendChild(logicBtn);
    header.appendChild(removeGroupBtn);
    groupEl.appendChild(header);

    const groupBody = document.createElement('div');
    groupBody.className = 'adv-search-group-body';

    group.criteria.forEach((criterion, cIdx) => {
      const cRow = buildCriterionRow(st, criterion, () => { persistState(); }, () => {
        group.criteria.splice(cIdx, 1);
        persistState();
        rebuildPipeline(body);
      });
      groupBody.appendChild(cRow);
    });

    groupEl.appendChild(groupBody);

    const groupFooter = document.createElement('div');
    groupFooter.className = 'adv-search-group-footer';
    const addCritBtn = document.createElement('button');
    addCritBtn.className = 'btn-add-criterion';
    addCritBtn.textContent = t('relation.advsearch.add_criterion');
    addCritBtn.setAttribute('data-testid', 'adv-add-criterion-' + gIdx);
    addCritBtn.addEventListener('click', () => {
      const defRef = firstLeafRef(st, { getAttDisplayName: (s, i) => getAttDisplayName(s, i) });
      const col = defRef == null ? 0 : defRef;
      group.criteria.push({ col, op: getOperatorsForType(getFieldRefType(st, col) || 'string')[0].value, value: '', value2: '', not: false });
      persistState();
      rebuildPipeline(body);
    });
    groupFooter.appendChild(addCritBtn);
    groupEl.appendChild(groupFooter);

    return groupEl;
  }

  /**
   * Creates a `<select>` dropdown populated with all available entity names.
   * Selecting an entity sets `op[field]` and calls `onChange`.
   *
   * @param {Object} op - Pipeline operation object to mutate.
   * @param {string} field - Property name on `op` to write the selected entity name.
   * @param {Function} [onChange] - Optional callback after selection changes.
   * @returns {HTMLSelectElement} The relation selector element.
   */
  function buildRelationSelect(op, field, onChange) {
    const sel = document.createElement('select');
    sel.className = 'adv-op-select';
    const emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = t('relation.advsearch.select_relation');
    sel.appendChild(emptyOpt);
    Object.keys(getAllEntities()).forEach(name => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      if (op[field] === name) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener('change', () => {
      op[field] = sel.value;
      persistState();
      if (onChange) onChange();
    });
    return sel;
  }

  /**
   * Builds a set-operation card (union/intersection/difference) for pipeline position `gIdx`.
   * Shows operation type selector, target relation selector, and shared-column info.
   *
   * @param {HTMLElement} body - Parent panel body.
   * @param {Object} op - Set operation: { type:'set', setOp, withRelation }.
   * @param {number} gIdx - Pipeline index.
   * @returns {HTMLDivElement} The set operation card element.
   */
  function buildSetCard(body, op, gIdx) {
    const card = document.createElement('div');
    card.className = 'adv-search-group adv-search-op-set';
    card.setAttribute('data-testid', 'adv-search-set-' + gIdx);

    const header = document.createElement('div');
    header.className = 'adv-search-group-header adv-op-header adv-op-header-set';
    const label = document.createElement('span');
    label.className = 'group-label';
    label.textContent = t('relation.advsearch.set_operation');
    const helpIcon = buildHelpIcon('relation.advsearch.help_set_title', 'relation.advsearch.help_set_desc', 'set-' + gIdx);
    const removeBtn = document.createElement('button');
    removeBtn.className = 'btn-remove-group';
    removeBtn.textContent = '✕';
    removeBtn.addEventListener('click', () => { pipeline.splice(gIdx, 1); persistState(); rebuildPipeline(body); });
    header.appendChild(label);
    header.appendChild(helpIcon);
    header.appendChild(removeBtn);
    card.appendChild(header);

    const cardBody = document.createElement('div');
    cardBody.className = 'adv-search-group-body';

    const row1 = document.createElement('div');
    row1.className = 'adv-op-field';
    const lbl1 = document.createElement('label');
    lbl1.textContent = t('relation.advsearch.operation');
    const opSel = document.createElement('select');
    opSel.className = 'adv-op-select';
    ['union', 'intersection', 'difference'].forEach(v => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = t('relation.advsearch.' + v);
      if (op.setOp === v) o.selected = true;
      opSel.appendChild(o);
    });
    opSel.addEventListener('change', () => { op.setOp = opSel.value; persistState(); });
    row1.appendChild(lbl1);
    row1.appendChild(opSel);
    cardBody.appendChild(row1);

    const row2 = document.createElement('div');
    row2.className = 'adv-op-field';
    const lbl2 = document.createElement('label');
    lbl2.textContent = t('relation.advsearch.with_relation');
    row2.appendChild(lbl2);
    row2.appendChild(buildRelationSelect(op, 'withRelation', () => {
      rebuildSetInfo();
    }));
    cardBody.appendChild(row2);

    const infoDiv = document.createElement('div');
    infoDiv.className = 'adv-op-info';
    cardBody.appendChild(infoDiv);

    /** Re-renders the shared-columns info panel inside the set card, showing how many columns match between the current and target relations. */
    function rebuildSetInfo() {
      infoDiv.innerHTML = '';
      if (op.withRelation && getAllEntities()[op.withRelation]) {
        const otherRel = getAllEntities()[op.withRelation];
        const otherCols = Object.keys(otherRel.columns);
        const shared = st.columnNames.filter(n => otherCols.includes(n));
        const info = document.createElement('span');
        info.className = 'adv-op-info-text';
        info.textContent = shared.length > 0
          ? tf('relation.advsearch.shared_columns', {cols: shared.join(', '), count: shared.length})
          : t('relation.advsearch.no_shared_columns');
        infoDiv.appendChild(info);
      }
    }
    rebuildSetInfo();

    card.appendChild(cardBody);
    return card;
  }

  /**
   * Builds a join-operation card for pipeline position `gIdx`.
   * Contains join type selector (inner/left/right/cross), target relation selector,
   * column mapping rows with add/remove/auto-detect capabilities.
   *
   * @param {HTMLElement} body - Parent panel body.
   * @param {Object} op - Join operation: { type:'join', joinType, withRelation, onColumns }.
   * @param {number} gIdx - Pipeline index.
   * @returns {HTMLDivElement} The join operation card element.
   */
  function buildJoinCard(body, op, gIdx) {
    const card = document.createElement('div');
    card.className = 'adv-search-group adv-search-op-join';
    card.setAttribute('data-testid', 'adv-search-join-' + gIdx);

    const header = document.createElement('div');
    header.className = 'adv-search-group-header adv-op-header adv-op-header-join';
    const label = document.createElement('span');
    label.className = 'group-label';
    label.textContent = t('relation.advsearch.join');
    const helpIcon = buildHelpIcon('relation.advsearch.help_join_title', 'relation.advsearch.help_join_desc', 'join-' + gIdx);
    const removeBtn = document.createElement('button');
    removeBtn.className = 'btn-remove-group';
    removeBtn.textContent = '✕';
    removeBtn.addEventListener('click', () => { pipeline.splice(gIdx, 1); persistState(); rebuildPipeline(body); });
    header.appendChild(label);
    header.appendChild(helpIcon);
    header.appendChild(removeBtn);
    card.appendChild(header);

    const cardBody = document.createElement('div');
    cardBody.className = 'adv-search-group-body';

    const row1 = document.createElement('div');
    row1.className = 'adv-op-field';
    const lbl1 = document.createElement('label');
    lbl1.textContent = t('relation.advsearch.join_type');
    const jtSel = document.createElement('select');
    jtSel.className = 'adv-op-select';
    [['inner', 'relation.advsearch.inner'], ['left', 'relation.advsearch.left'], ['right', 'relation.advsearch.right'], ['cross', 'relation.advsearch.cross']].forEach(([v, tKey]) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = t(tKey);
      if (op.joinType === v) o.selected = true;
      jtSel.appendChild(o);
    });
    jtSel.addEventListener('change', () => { op.joinType = jtSel.value; persistState(); });
    row1.appendChild(lbl1);
    row1.appendChild(jtSel);
    cardBody.appendChild(row1);

    const row2 = document.createElement('div');
    row2.className = 'adv-op-field';
    const lbl2 = document.createElement('label');
    lbl2.textContent = t('relation.advsearch.with_relation');
    row2.appendChild(lbl2);
    row2.appendChild(buildRelationSelect(op, 'withRelation', () => {
      rebuildJoinMappings();
    }));
    cardBody.appendChild(row2);

    const mappingContainer = document.createElement('div');
    mappingContainer.className = 'adv-join-mapping';
    cardBody.appendChild(mappingContainer);

    /** @returns {string[]} Column names from the target relation, or empty array if not selected. */
    function getOtherColumnNames() {
      if (!op.withRelation || !getAllEntities()[op.withRelation]) return [];
      return Object.keys(getAllEntities()[op.withRelation].columns);
    }

    /** Re-renders all column mapping rows inside the join card, including left/right selects, add-mapping button, and auto-detect button. */
    function rebuildJoinMappings() {
      mappingContainer.innerHTML = '';
      if (!op.onColumns) op.onColumns = [];
      const otherNames = getOtherColumnNames();

      const mappingLabel = document.createElement('div');
      mappingLabel.className = 'adv-op-field-label';
      mappingLabel.textContent = t('relation.advsearch.column_mappings');
      mappingContainer.appendChild(mappingLabel);

      const otherEntity = op.withRelation ? getAllEntities()[op.withRelation] : null;
      const otherResolved = otherEntity ? resolveAttColumns(otherEntity.columns) : { names: [], types: [], atts: [] };
      const otherSt = { columnNames: otherResolved.names, columnTypes: otherResolved.types, relation: { columns: otherEntity ? otherEntity.columns : {} } };

      op.onColumns.forEach((mapping, mIdx) => {
        const mRow = document.createElement('div');
        mRow.className = 'adv-join-mapping-row';

        const leftSel = createFieldTreeSelector(st, {
          value: mapping.left,
          getAttDisplayName: (s, i) => getAttDisplayName(s, i),
          t,
          testid: 'adv-join-left-' + gIdx + '-' + mIdx,
          onSelect: (ref) => { mapping.left = ref; persistState(); }
        });
        leftSel.classList.add('adv-op-select');

        const arrow = document.createElement('span');
        arrow.className = 'adv-join-arrow';
        arrow.textContent = '→';

        const rightSel = createFieldTreeSelector(otherSt, {
          value: mapping.right,
          t,
          testid: 'adv-join-right-' + gIdx + '-' + mIdx,
          onSelect: (ref) => { mapping.right = ref; persistState(); }
        });
        rightSel.classList.add('adv-op-select');

        const rmBtn = document.createElement('button');
        rmBtn.className = 'btn-remove-criterion';
        rmBtn.textContent = '✕';
        rmBtn.addEventListener('click', () => {
          op.onColumns.splice(mIdx, 1);
          persistState();
          rebuildJoinMappings();
        });

        mRow.appendChild(leftSel);
        mRow.appendChild(arrow);
        mRow.appendChild(rightSel);
        mRow.appendChild(rmBtn);
        mappingContainer.appendChild(mRow);
      });

      const btnRow = document.createElement('div');
      btnRow.className = 'adv-join-mapping-actions';

      const addMappingBtn = document.createElement('button');
      addMappingBtn.className = 'btn-add-criterion';
      addMappingBtn.textContent = t('relation.advsearch.add_mapping');
      addMappingBtn.addEventListener('click', () => {
        op.onColumns.push({ left: 0, right: 0 });
        persistState();
        rebuildJoinMappings();
      });
      btnRow.appendChild(addMappingBtn);

      const autoBtn = document.createElement('button');
      autoBtn.className = 'btn-add-criterion';
      autoBtn.textContent = t('relation.advsearch.auto_detect');
      autoBtn.setAttribute('data-testid', 'adv-join-autodetect-' + gIdx);
      autoBtn.addEventListener('click', () => {
        const detectedMappings = autoDetectJoinColumns(st, op.withRelation);
        if (detectedMappings.length > 0) {
          op.onColumns = detectedMappings;
          persistState();
          rebuildJoinMappings();
          showToast(tf('relation.toast.mappings_detected', {count: detectedMappings.length}), 'info');
        } else {
          showToast(t('relation.toast.no_mappings'), 'warning');
        }
      });
      btnRow.appendChild(autoBtn);

      mappingContainer.appendChild(btnRow);
    }
    rebuildJoinMappings();

    card.appendChild(cardBody);
    return card;
  }

  /**
   * Heuristically detects join column mappings between `st` and `targetRelation`.
   * First tries association/pointer att configs that reference the target entity
   * (mapping the att column to the target's 'id' column). If no associations/pointers
   * found, falls back to matching columns by name (excluding 'id').
   *
   * @param {Object} st - Current relation state.
   * @param {string} targetRelation - Name of the target entity to join with.
   * @returns {Array<{left:number, right:number}>} Detected column index mappings.
   *
   * @issue When mapping via associations/pointers, assumes the right-side column
   *   is always 'id', which may not hold for all schemas.
   * @issue Variable `t` on line 1378 shadows the translation function `t()`.
   */
  function autoDetectJoinColumns(st, targetRelation) {
    if (!targetRelation || !getAllEntities()[targetRelation]) return [];
    const mappings = [];
    const otherNames = Object.keys(getAllEntities()[targetRelation].columns);

    for (let i = 0; i < st.columnNames.length; i++) {
      const att = getAtt(st, i);
      if (att && isAssociationAtt(att)) {
        const cfg = getAssociationConfig(att);
        if (cfg && cfg.counterparts) {
          for (const cp of cfg.counterparts) {
            const cpEntity = typeof cp === 'string' ? cp : cp.counterpart_entity;
            if (cpEntity === targetRelation) {
              const rightIdx = otherNames.indexOf('id');
              mappings.push({ left: i, right: rightIdx >= 0 ? rightIdx : 0 });
            }
          }
        }
      }
      if (att && isPointerAtt(att)) {
        const cfg = getPointerConfig(att);
        if (cfg && cfg.targets) {
          for (const t of cfg.targets) {
            const tEntity = typeof t === 'string' ? t : t.entity;
            if (tEntity === targetRelation) {
              const rightIdx = otherNames.indexOf('id');
              mappings.push({ left: i, right: rightIdx >= 0 ? rightIdx : 0 });
            }
          }
        }
      }
    }

    if (mappings.length === 0) {
      for (let i = 0; i < st.columnNames.length; i++) {
        const rIdx = otherNames.indexOf(st.columnNames[i]);
        if (rIdx !== -1 && st.columnNames[i] !== 'id') {
          mappings.push({ left: i, right: rIdx });
        }
      }
    }

    return mappings;
  }

  /**
   * Builds a GROUP BY operation card for pipeline position `gIdx`.
   * Contains group-column checkboxes, aggregation rows (column + function + alias),
   * and a HAVING clause section with its own criteria and logic toggle.
   *
   * @param {HTMLElement} body - Parent panel body.
   * @param {Object} op - GroupBy operation: { type:'groupby', groupColumns, aggregations, having }.
   * @param {number} gIdx - Pipeline index.
   * @returns {HTMLDivElement} The group-by card element.
   */
  function buildGroupByCard(body, op, gIdx) {
    const card = document.createElement('div');
    card.className = 'adv-search-group adv-search-op-groupby';
    card.setAttribute('data-testid', 'adv-search-groupby-' + gIdx);

    const header = document.createElement('div');
    header.className = 'adv-search-group-header adv-op-header adv-op-header-groupby';
    const label = document.createElement('span');
    label.className = 'group-label';
    label.textContent = t('relation.advsearch.group_by');
    const helpIcon = buildHelpIcon('relation.advsearch.help_groupby_title', 'relation.advsearch.help_groupby_desc', 'groupby-' + gIdx);
    const removeBtn = document.createElement('button');
    removeBtn.className = 'btn-remove-group';
    removeBtn.textContent = '✕';
    removeBtn.addEventListener('click', () => { pipeline.splice(gIdx, 1); persistState(); rebuildPipeline(body); });
    header.appendChild(label);
    header.appendChild(helpIcon);
    header.appendChild(removeBtn);
    card.appendChild(header);

    const cardBody = document.createElement('div');
    cardBody.className = 'adv-search-group-body';

    const gcSection = document.createElement('div');
    gcSection.className = 'adv-op-field';
    const gcLabel = document.createElement('label');
    gcLabel.textContent = t('relation.advsearch.group_columns');
    gcSection.appendChild(gcLabel);

    if (!op.groupColumns) op.groupColumns = [];
    const gcTree = createFieldTreeSelector(st, {
      multiple: true,
      values: op.groupColumns,
      getAttDisplayName: (s, i) => getAttDisplayName(s, i),
      t,
      testid: 'adv-groupby-columns-' + gIdx,
      onToggle: (ref, checked) => {
        if (checked) {
          if (!op.groupColumns.includes(ref)) op.groupColumns.push(ref);
        } else {
          const idx = op.groupColumns.indexOf(ref);
          if (idx >= 0) op.groupColumns.splice(idx, 1);
        }
        persistState();
      }
    });
    gcTree.classList.add('adv-groupby-columns');
    gcSection.appendChild(gcTree);
    cardBody.appendChild(gcSection);

    const aggSection = document.createElement('div');
    aggSection.className = 'adv-op-field';
    const aggLabel = document.createElement('label');
    aggLabel.textContent = t('relation.advsearch.aggregations');
    aggSection.appendChild(aggLabel);

    const aggContainer = document.createElement('div');
    aggContainer.className = 'adv-groupby-agg-container';
    aggSection.appendChild(aggContainer);
    if (!op.aggregations) op.aggregations = [];

    /** Re-renders all aggregation rows (column select, function select, alias input, remove button) plus an "add aggregation" button inside the aggregation container. */
    function rebuildAggregations() {
      aggContainer.innerHTML = '';
      op.aggregations.forEach((agg, aIdx) => {
        const aggRow = document.createElement('div');
        aggRow.className = 'adv-groupby-agg';

        const colSel = createFieldTreeSelector(st, {
          value: agg.col,
          getAttDisplayName: (s, i) => getAttDisplayName(s, i),
          t,
          testid: 'adv-agg-col-' + gIdx + '-' + aIdx,
          onSelect: (ref) => { agg.col = ref; persistState(); rebuildHaving(); }
        });
        colSel.classList.add('adv-op-select');

        const fnSel = document.createElement('select');
        fnSel.className = 'adv-op-select';
        ['count', 'sum', 'avg', 'min', 'max'].forEach(f => {
          const o = document.createElement('option');
          o.value = f;
          o.textContent = f.toUpperCase();
          if (agg.fn === f) o.selected = true;
          fnSel.appendChild(o);
        });
        fnSel.addEventListener('change', () => { agg.fn = fnSel.value; persistState(); });

        const asInput = document.createElement('input');
        asInput.type = 'text';
        asInput.className = 'adv-op-input';
        asInput.placeholder = t('relation.advsearch.label_placeholder');
        asInput.value = agg.as || '';
        asInput.addEventListener('input', () => { agg.as = asInput.value; persistState(); });

        const rmBtn = document.createElement('button');
        rmBtn.className = 'btn-remove-criterion';
        rmBtn.textContent = '✕';
        rmBtn.addEventListener('click', () => {
          op.aggregations.splice(aIdx, 1);
          persistState();
          rebuildAggregations();
        });

        aggRow.appendChild(colSel);
        aggRow.appendChild(fnSel);
        aggRow.appendChild(asInput);
        aggRow.appendChild(rmBtn);
        aggContainer.appendChild(aggRow);
      });

      const addAggBtn = document.createElement('button');
      addAggBtn.className = 'btn-add-criterion';
      addAggBtn.textContent = t('relation.advsearch.add_aggregation');
      addAggBtn.addEventListener('click', () => {
        op.aggregations.push({ col: (firstLeafRef(st, { getAttDisplayName: (s, i) => getAttDisplayName(s, i) }) ?? 0), fn: 'count', as: '' });
        persistState();
        rebuildAggregations();
      });
      aggContainer.appendChild(addAggBtn);
    }
    rebuildAggregations();
    cardBody.appendChild(aggSection);

    const havingSection = document.createElement('div');
    havingSection.className = 'adv-op-field';
    const havingLabel = document.createElement('label');
    havingLabel.textContent = t('relation.advsearch.having_label');
    havingSection.appendChild(havingLabel);

    if (!op.having) op.having = { logic: 'and', criteria: [] };
    const havingBody = document.createElement('div');
    havingBody.className = 'adv-groupby-having';

    /** Re-renders the HAVING clause UI: logic toggle (AND/OR), criteria rows referencing aggregation labels, operator selects, value inputs, NOT toggles, and an "add having" button. */
    function rebuildHaving() {
      havingBody.innerHTML = '';

      const havingLogicBtn = document.createElement('button');
      havingLogicBtn.className = 'logic-btn ' + (op.having.logic === 'and' ? 'logic-and' : 'logic-or');
      havingLogicBtn.textContent = op.having.logic.toUpperCase();
      havingLogicBtn.style.cssText = 'margin-bottom:6px;';
      havingLogicBtn.addEventListener('click', () => {
        op.having.logic = op.having.logic === 'and' ? 'or' : 'and';
        persistState();
        rebuildHaving();
      });
      if (op.having.criteria.length > 1) havingBody.appendChild(havingLogicBtn);

      op.having.criteria.forEach((hc, hIdx) => {
        const hRow = document.createElement('div');
        hRow.className = 'adv-groupby-having-row';

        const aggLabels = op.aggregations.map(a => a.as || (a.fn + '_' + st.columnNames[a.col]));
        const colSel = document.createElement('select');
        colSel.className = 'adv-op-select';
        aggLabels.forEach((name, i) => {
          const o = document.createElement('option');
          o.value = name;
          o.textContent = name;
          if (hc.col === name) o.selected = true;
          colSel.appendChild(o);
        });
        colSel.addEventListener('change', () => { hc.col = colSel.value; persistState(); });

        const opSel = document.createElement('select');
        opSel.className = 'adv-op-select';
        [['eq', '='], ['neq', '≠'], ['gt', '>'], ['gte', '≥'], ['lt', '<'], ['lte', '≤'], ['between', t('relation.filter.op_between')]].forEach(([v, lbl]) => {
          const o = document.createElement('option');
          o.value = v;
          o.textContent = lbl;
          if (hc.op === v) o.selected = true;
          opSel.appendChild(o);
        });
        opSel.addEventListener('change', () => { hc.op = opSel.value; persistState(); rebuildHaving(); });

        const valInput = document.createElement('input');
        valInput.type = 'number';
        valInput.className = 'adv-op-input';
        valInput.placeholder = t('relation.advsearch.value_placeholder');
        valInput.value = hc.value || '';
        valInput.addEventListener('input', () => { hc.value = valInput.value; persistState(); });

        const rmBtn = document.createElement('button');
        rmBtn.className = 'btn-remove-criterion';
        rmBtn.textContent = '✕';
        rmBtn.addEventListener('click', () => {
          op.having.criteria.splice(hIdx, 1);
          persistState();
          rebuildHaving();
        });

        hRow.appendChild(colSel);
        hRow.appendChild(opSel);
        hRow.appendChild(valInput);

        if (hc.op === 'between') {
          const val2Input = document.createElement('input');
          val2Input.type = 'number';
          val2Input.className = 'adv-op-input';
          val2Input.placeholder = t('relation.advsearch.value2_placeholder');
          val2Input.value = hc.value2 || '';
          val2Input.addEventListener('input', () => { hc.value2 = val2Input.value; persistState(); });
          hRow.appendChild(val2Input);
        }

        const notBtn = document.createElement('button');
        notBtn.className = 'not-toggle' + (hc.not ? ' active' : '');
        notBtn.textContent = t('relation.advsearch.not');
        notBtn.addEventListener('click', () => { hc.not = !hc.not; persistState(); rebuildHaving(); });
        hRow.appendChild(notBtn);

        hRow.appendChild(rmBtn);
        havingBody.appendChild(hRow);
      });

      const addHavingBtn = document.createElement('button');
      addHavingBtn.className = 'btn-add-criterion';
      addHavingBtn.textContent = t('relation.advsearch.add_having');
      addHavingBtn.addEventListener('click', () => {
        const defaultLabel = op.aggregations.length > 0 ? (op.aggregations[0].as || op.aggregations[0].fn + '_' + st.columnNames[op.aggregations[0].col]) : '';
        op.having.criteria.push({ col: defaultLabel, op: 'gt', value: '', value2: '', not: false });
        persistState();
        rebuildHaving();
      });
      havingBody.appendChild(addHavingBtn);
    }
    rebuildHaving();
    havingSection.appendChild(havingBody);
    cardBody.appendChild(havingSection);

    card.appendChild(cardBody);
    return card;
  }

  /**
   * Clears and re-renders all pipeline operation cards and mode separators (AND/OR)
   * inside the pipeline container. Also triggers saved-section rebuild and state persistence.
   *
   * @param {HTMLElement} body - Panel body containing `.adv-search-pipeline`.
   */
  function rebuildPipeline(body) {
    const pipelineContainer = body.querySelector('.adv-search-pipeline');
    if (!pipelineContainer) return;
    pipelineContainer.innerHTML = '';

    if (pipeline.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'adv-search-empty';
      empty.textContent = t('relation.advsearch.no_operations');
      pipelineContainer.appendChild(empty);
    }

    pipeline.forEach((op, gIdx) => {
      if (gIdx > 0) {
        const sep = document.createElement('div');
        sep.className = 'adv-search-mode-separator';
        sep.textContent = mode === 'subtractive' ? 'AND' : 'OR';
        pipelineContainer.appendChild(sep);
      }

      const opType = op.type || 'filter';
      let card;
      if (opType === 'filter') {
        card = buildFilterCard(body, op, gIdx);
      } else if (opType === 'set') {
        card = buildSetCard(body, op, gIdx);
      } else if (opType === 'join') {
        card = buildJoinCard(body, op, gIdx);
      } else if (opType === 'groupby') {
        card = buildGroupByCard(body, op, gIdx);
      }

      if (card) pipelineContainer.appendChild(card);
    });

    rebuildSavedSection(body);
    renderAppliedSearchStatus(body);
    persistState();
  }

  function renderAppliedSearchStatus(body) {
    const section = body.querySelector('.adv-search-applied-status');
    if (!section) return;
    section.innerHTML = '';
    const applied = getUiState(st).advancedSearchApplied;
    if (!applied) {
      section.style.display = 'none';
      return;
    }
    section.style.display = 'flex';
    const count = document.createElement('span');
    count.textContent = tf('relation.advsearch.applied_count', {
      matched: applied.matchCount ?? 0,
      total: st.relation.items.length
    });
    const clearAppliedBtn = document.createElement('button');
    clearAppliedBtn.className = 'adv-btn';
    clearAppliedBtn.textContent = t('relation.advsearch.clear_applied');
    clearAppliedBtn.setAttribute('data-testid', 'adv-clear-applied');
    clearAppliedBtn.addEventListener('click', () => {
      clearAppliedAdvancedSearch(st);
      renderTable(st);
      if (tableWrapper) tableWrapper.style.display = '';
      updateJsonOutput(st);
      if (closeHandler) closeHandler();
      showToast(t('relation.toast.search_cleared'), 'info');
    });
    section.appendChild(count);
    section.appendChild(clearAppliedBtn);
  }

  function markInvalidCriteria(body, invalid) {
    body.querySelectorAll('.adv-search-criterion').forEach(row => {
      row.classList.toggle('adv-search-criterion-invalid', invalid);
      if (invalid) row.setAttribute('aria-invalid', 'true');
      else row.removeAttribute('aria-invalid');
    });
  }

  /**
   * Re-renders the saved searches section inside `.adv-search-saved`.
   * For each saved search, shows name, mode badge, load button, and delete button.
   * Loading a search replaces the current pipeline and mode, then rebuilds the UI.
   *
   * @param {HTMLElement} body - Panel body containing `.adv-search-saved`.
   */
  /**
   * Renders a compact preview table of the result rows in the embedded results
   * area below the action buttons. Shows a limited number of rows with a "more"
   * indicator if truncated.
   * @param {HTMLElement} body - Panel body containing `.adv-search-results`.
   * @param {number[]} resultIndices - Result row indices into st.relation.items.
   */
  function renderResultsPreview(body, preview) {
    const section = body.querySelector('.adv-search-results');
    if (!section) return;
    const resultIndices = preview.indices;
    section.innerHTML = '';
    section.style.display = 'block';

    const header = document.createElement('div');
    header.style.cssText = 'font-size:12px;font-weight:600;color:var(--foreground);margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;';
    const headerLeft = document.createElement('span');
    headerLeft.textContent = tf('relation.advsearch.results_title', {count: resultIndices.length, total: st.relation.items.length});
    const closePreview = document.createElement('button');
    closePreview.className = 'adv-btn';
    closePreview.style.cssText = 'font-size:11px;padding:2px 8px;';
    closePreview.textContent = '✕';
    closePreview.title = t('relation.common.close') || '';
    closePreview.addEventListener('click', () => { section.style.display = 'none'; section.innerHTML = ''; });
    header.appendChild(headerLeft);
    header.appendChild(closePreview);
    section.appendChild(header);

    if (!resultIndices || resultIndices.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'font-size:12px;color:var(--muted-foreground,#888);padding:8px;text-align:center;';
      empty.textContent = t('relation.advsearch.results_empty');
      section.appendChild(empty);
      return;
    }

    const PREVIEW_MAX = 25;
    const tableWrap = document.createElement('div');
    tableWrap.style.cssText = 'max-height:280px;overflow:auto;border:1px solid var(--border,#eee);border-radius:4px;';
    const table = document.createElement('table');
    table.style.cssText = 'width:100%;border-collapse:collapse;font-size:12px;';
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    st.columnNames.forEach((name, i) => {
      const th = document.createElement('th');
      th.style.cssText = 'text-align:left;padding:4px 6px;border-bottom:1px solid var(--border,#ddd);background:var(--muted,#f5f5f5);position:sticky;top:0;';
      th.textContent = getAttDisplayName(st, i) || name;
      headRow.appendChild(th);
    });
    if (preview.virtualRowOrigins.size > 0) {
      const sourceHead = document.createElement('th');
      sourceHead.style.cssText = 'text-align:left;padding:4px 6px;border-bottom:1px solid var(--border,#ddd);background:var(--muted,#f5f5f5);position:sticky;top:0;';
      sourceHead.textContent = t('relation.advsearch.virtual_source_heading');
      headRow.appendChild(sourceHead);
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    const shown = resultIndices.slice(0, PREVIEW_MAX);
    shown.forEach(rIdx => {
      const row = preview.items[rIdx];
      if (!row) return;
      const tr = document.createElement('tr');
      const origin = preview.virtualRowOrigins.get(rIdx);
      if (origin) {
        tr.className = 'advanced-search-virtual-row';
        tr.dataset.virtualSource = origin.relation || '';
        tr.title = tf('relation.advsearch.virtual_source', { relation: origin.relation || '' });
      }
      st.columnNames.forEach((_, cIdx) => {
        const td = document.createElement('td');
        td.style.cssText = 'padding:4px 6px;border-bottom:1px solid var(--border,#eee);max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
        const v = row[cIdx];
        td.textContent = v === null || v === undefined ? '' : (typeof v === 'object' ? JSON.stringify(v) : String(v));
        tr.appendChild(td);
      });
      if (origin) {
        const source = document.createElement('td');
        source.textContent = tf('relation.advsearch.virtual_source_label', { relation: origin.relation || '' });
        source.title = tr.title;
        tr.appendChild(source);
      }
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    section.appendChild(tableWrap);

    if (resultIndices.length > PREVIEW_MAX) {
      const more = document.createElement('div');
      more.style.cssText = 'font-size:11px;color:var(--muted-foreground,#888);text-align:center;padding-top:6px;';
      more.textContent = tf('relation.advsearch.results_more', {shown: PREVIEW_MAX, total: resultIndices.length});
      section.appendChild(more);
    }
  }

  function rebuildSavedSection(body) {
    const savedSection = body.querySelector('.adv-search-saved');
    if (!savedSection) return;
    savedSection.innerHTML = '';

    const searches = listVisibleSavedSearches(st);
    if (searches.length === 0) return;

    const header = document.createElement('div');
    header.className = 'saved-header';
    header.textContent = t('relation.advsearch.saved_searches');
    savedSection.appendChild(header);

    const list = document.createElement('div');
    list.className = 'adv-search-saved-list';

    searches.forEach(s => {
      const item = document.createElement('div');
      item.className = 'adv-search-saved-item';
      item.setAttribute('data-testid', 'adv-saved-item-' + s.name);

      const nameSpan = document.createElement('span');
      nameSpan.className = 'saved-name';
      nameSpan.textContent = s.name;

      const modeSpan = document.createElement('span');
      modeSpan.className = 'saved-mode';
      modeSpan.textContent = s.mode;

      item.appendChild(nameSpan);
      item.appendChild(modeSpan);

      if (s.scope === 'everyone' && s.createdBy) {
        const bySpan = document.createElement('span');
        bySpan.className = 'saved-by';
        bySpan.textContent = tf('relation.saved.saved_by', {user: s.createdBy});
        item.appendChild(bySpan);
      }

      const loadBtn = document.createElement('button');
      loadBtn.textContent = t('relation.advsearch.load');
      loadBtn.setAttribute('data-testid', 'adv-load-search-' + s.name);
      loadBtn.addEventListener('click', () => {
        const loaded = loadAdvancedSearch(st, s.name, s.scope || 'you', s.user);
        if (loaded) {
          mode = loaded.mode;
          pipeline = loaded.pipeline;
          const subBtn = body.querySelector('[data-testid="adv-mode-subtractive"]');
          const addBtn = body.querySelector('[data-testid="adv-mode-additive"]');
          if (subBtn && addBtn) {
            subBtn.className = 'mode-btn' + (mode === 'subtractive' ? ' active' : '');
            addBtn.className = 'mode-btn' + (mode === 'additive' ? ' active' : '');
          }
          persistState();
          rebuildPipeline(body);
          showToast(tf('relation.toast.search_loaded', {name: s.name}), 'info');
        }
      });

      const delBtn = document.createElement('button');
      delBtn.className = 'btn-delete-saved';
      delBtn.textContent = t('relation.advsearch.delete_btn');
      delBtn.setAttribute('data-testid', 'adv-delete-search-' + s.name);
      delBtn.addEventListener('click', () => {
        deleteAdvancedSearch(st, s.name, s.scope || 'you', s.user);
        rebuildSavedSection(body);
        showToast(tf('relation.toast.search_deleted', {name: s.name}), 'info');
      });

      item.appendChild(loadBtn);
      item.appendChild(delBtn);
      list.appendChild(item);
    });

    savedSection.appendChild(list);
  }

  const closeHandler = showContentBasedOnMode(st, (body) => {
    const panel = document.createElement('div');
    panel.className = 'adv-search-panel';

    const panelHelpRow = document.createElement('div');
    panelHelpRow.className = 'adv-search-panel-help';
    panelHelpRow.style.cssText = 'display:flex;align-items:center;justify-content:flex-end;margin-bottom:6px;';
    const panelHelp = buildHelpIcon('relation.advsearch.help_panel_title', 'relation.advsearch.help_panel_desc', 'panel');
    panelHelpRow.appendChild(panelHelp);
    panel.appendChild(panelHelpRow);

    const modeToggle = document.createElement('div');
    modeToggle.className = 'adv-search-mode-toggle';

    const modeLabel = document.createElement('label');
    modeLabel.textContent = t('relation.advsearch.mode');

    const subBtn = document.createElement('button');
    subBtn.className = 'mode-btn' + (mode === 'subtractive' ? ' active' : '');
    subBtn.textContent = t('relation.advsearch.mode_and');
    subBtn.setAttribute('data-testid', 'adv-mode-subtractive');

    const addBtn = document.createElement('button');
    addBtn.className = 'mode-btn' + (mode === 'additive' ? ' active' : '');
    addBtn.textContent = t('relation.advsearch.mode_or');
    addBtn.setAttribute('data-testid', 'adv-mode-additive');

    subBtn.addEventListener('click', () => {
      mode = 'subtractive';
      subBtn.className = 'mode-btn active';
      addBtn.className = 'mode-btn';
      persistState();
      rebuildPipeline(body);
    });
    addBtn.addEventListener('click', () => {
      mode = 'additive';
      addBtn.className = 'mode-btn active';
      subBtn.className = 'mode-btn';
      persistState();
      rebuildPipeline(body);
    });

    modeToggle.appendChild(modeLabel);
    modeToggle.appendChild(subBtn);
    modeToggle.appendChild(addBtn);
    panel.appendChild(modeToggle);

    const appliedStatus = document.createElement('div');
    appliedStatus.className = 'adv-search-applied-status';
    appliedStatus.setAttribute('data-testid', 'adv-applied-status');
    panel.appendChild(appliedStatus);

    const pipelineContainer = document.createElement('div');
    pipelineContainer.className = 'adv-search-pipeline';
    panel.appendChild(pipelineContainer);

    const actions = document.createElement('div');
    actions.className = 'adv-search-actions';

    const addOpWrapper = document.createElement('div');
    addOpWrapper.className = 'adv-add-op-wrapper';
    addOpWrapper.style.position = 'relative';
    addOpWrapper.style.display = 'inline-block';

    const addOpBtn = document.createElement('button');
    addOpBtn.className = 'adv-btn';
    addOpBtn.textContent = t('relation.advsearch.add_operation');
    addOpBtn.setAttribute('data-testid', 'adv-add-operation');

    const addOpMenu = document.createElement('div');
    addOpMenu.className = 'adv-add-op-menu';
    addOpMenu.style.display = 'none';

    const menuItems = [
      { label: t('relation.advsearch.add_filter_group'), type: 'filter', testid: 'adv-add-group' },
      { label: t('relation.advsearch.join'), type: 'join', testid: 'adv-add-join' },
      { label: t('relation.advsearch.set_operation'), type: 'set', testid: 'adv-add-set' },
      { label: t('relation.advsearch.group_by'), type: 'groupby', testid: 'adv-add-groupby' }
    ];

    menuItems.forEach(mi => {
      const item = document.createElement('div');
      item.className = 'adv-add-op-menu-item';
      item.textContent = mi.label;
      item.setAttribute('data-testid', mi.testid);
      item.addEventListener('click', () => {
        addOpMenu.style.display = 'none';
        if (mi.type === 'filter') {
          pipeline.push({
            type: 'filter',
            logic: 'and',
            criteria: [(() => { const defRef = firstLeafRef(st, { getAttDisplayName: (s, i) => getAttDisplayName(s, i) }); const col = defRef == null ? 0 : defRef; return { col, op: getOperatorsForType(getFieldRefType(st, col) || 'string')[0].value, value: '', value2: '', not: false }; })()]
          });
        } else if (mi.type === 'set') {
          pipeline.push({ type: 'set', setOp: 'intersection', withRelation: '' });
        } else if (mi.type === 'join') {
          pipeline.push({ type: 'join', joinType: 'inner', withRelation: '', onColumns: [] });
        } else if (mi.type === 'groupby') {
          pipeline.push({ type: 'groupby', groupColumns: [], aggregations: [], having: { logic: 'and', criteria: [] } });
        }
        persistState();
        rebuildPipeline(body);
      });
      addOpMenu.appendChild(item);
    });

    addOpBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      addOpMenu.style.display = addOpMenu.style.display === 'none' ? 'block' : 'none';
    });

    document.addEventListener('click', () => { addOpMenu.style.display = 'none'; }, { once: false });

    addOpWrapper.appendChild(addOpBtn);
    addOpWrapper.appendChild(addOpMenu);

    const executeBtn = document.createElement('button');
    executeBtn.className = 'adv-btn adv-btn-primary';
    executeBtn.textContent = t('relation.advsearch.execute');
    executeBtn.title = t('relation.advsearch.execute_tooltip');
    executeBtn.setAttribute('data-testid', 'adv-execute');
    executeBtn.addEventListener('click', () => {
      const validPipeline = pipeline.filter(g => (g.type && g.type !== 'filter') || (g.criteria && g.criteria.length > 0));
      const valid = reportPipelineIssues(st, validPipeline);
      markInvalidCriteria(body, !valid);
      if (!valid) return;
      const preview = executeAdvancedSearchPreview(st, validPipeline, mode);
      renderResultsPreview(body, preview);
      updateJsonOutput(st);
      showToast(tf('relation.toast.search_results', {matched: preview.indices.length, total: st.relation.items.length}), 'info');
    });

    const clearBtn = document.createElement('button');
    clearBtn.className = 'adv-btn';
    clearBtn.textContent = t('relation.advsearch.clear');
    clearBtn.setAttribute('data-testid', 'adv-clear');
    clearBtn.addEventListener('click', () => {
      pipeline = [];
      rebuildPipeline(body);
    });

    const saveBtn = document.createElement('button');
    saveBtn.className = 'adv-btn';
    saveBtn.textContent = t('relation.advsearch.save_search');
    saveBtn.setAttribute('data-testid', 'adv-save');
    saveBtn.addEventListener('click', () => {
      const all = (st.rel_options.savedSearches || []);
      const currentUser = (typeof window !== 'undefined' && window.currentUser) ? window.currentUser : '';
      const namesByScope = (chosenScope) => {
        const targetScope = chosenScope === 'everyone' ? 'everyone' : 'you';
        return all.filter(s => {
          const sc = s.scope || 'you';
          if (sc !== targetScope) return false;
          if (targetScope === 'everyone') return true;
          return privateOwner(s, currentUser) === currentUser;
        }).map(s => s.name);
      };
      showSaveSearchDialog(namesByScope, (chosenName, chosenScope) => {
        saveAdvancedSearch(st, chosenName, pipeline, mode, chosenScope);
        rebuildSavedSection(body);
        showToast(tf('relation.toast.search_saved', {name: chosenName}), 'info');
      });
    });

    const applyBtn = document.createElement('button');
    applyBtn.className = 'adv-btn adv-btn-primary';
    applyBtn.textContent = t('relation.advsearch.apply');
    applyBtn.title = t('relation.advsearch.apply_tooltip');
    applyBtn.setAttribute('data-testid', 'adv-apply');
    applyBtn.addEventListener('click', () => {
      persistState();
      const validPipeline = pipeline.filter(g => (g.type && g.type !== 'filter') || (g.criteria && g.criteria.length > 0));
      const applied = applyAdvancedSearchToState(st, validPipeline, mode);
      markInvalidCriteria(body, !applied.ok);
      if (!applied.ok) return;
      const preview = applied.preview;
      renderResultsPreview(body, preview);
      renderAppliedSearchStatus(body);
      renderTable(st);
      if (tableWrapper) tableWrapper.style.display = '';
      updateJsonOutput(st);
      if (closeHandler) closeHandler();
      showToast(tf('relation.toast.search_applied', {matched: preview.indices.length, total: st.relation.items.length}), 'info');
    });

    const virtualBtn = document.createElement('button');
    virtualBtn.className = 'adv-btn';
    virtualBtn.textContent = t('relation.virtual.open_btn');
    virtualBtn.title = t('relation.virtual.open_tooltip');
    virtualBtn.setAttribute('data-testid', 'adv-open-virtual');
    virtualBtn.addEventListener('click', () => {
      const validPipeline = pipeline.filter(g => (g.type && g.type !== 'filter') || (g.criteria && g.criteria.length > 0));
      const hasJoin = validPipeline.some(o => o && o.type === 'join' && o.withRelation);
      if (!hasJoin) {
        showToast(t('relation.virtual.err_no_join'), 'error');
        return;
      }
      const result = buildVirtualRelationFromPipeline(st, validPipeline, mode);
      if (!result || !result.ok) {
        showToast((result && result.error) || t('relation.virtual.err_build'), 'error');
        return;
      }
      openNestedRelationDialog(result.relation);
      showToast(t('relation.virtual.opened'), 'info');
    });

    actions.appendChild(addOpWrapper);
    actions.appendChild(executeBtn);
    actions.appendChild(applyBtn);
    actions.appendChild(virtualBtn);
    actions.appendChild(clearBtn);
    actions.appendChild(saveBtn);
    panel.appendChild(actions);

    const resultsSection = document.createElement('div');
    resultsSection.className = 'adv-search-results';
    resultsSection.setAttribute('data-testid', 'adv-results-container');
    resultsSection.style.cssText = 'margin-top:12px;border:1px solid var(--border,#ddd);border-radius:6px;padding:8px;display:none;background:var(--card,#fff);';
    panel.appendChild(resultsSection);

    const savedSection = document.createElement('div');
    savedSection.className = 'adv-search-saved';
    panel.appendChild(savedSection);

    body.appendChild(panel);
    rebuildPipeline(body);

  }, t('relation.rowops.advanced_search'), '');

  /** Restores table wrapper visibility after the advanced search panel is closed. */
  function restoreTable() {
    if (tableWrapper) tableWrapper.style.display = '';
  }

  const detailPanel = getDetailPanel(st);
  if (detailPanel) {
    const closeBtns = detailPanel.querySelectorAll('.btn-close-detail-panel, .close-panel');
    closeBtns.forEach(btn => {
      btn.addEventListener('click', restoreTable);
    });
  }

  const popupOverlay = document.querySelector('.nested-relation-overlay');
  if (popupOverlay) {
    popupOverlay.addEventListener('click', restoreTable);
  }
  const popupDialog = document.querySelector('.nested-relation-dialog');
  if (popupDialog) {
    const closeBtns = popupDialog.querySelectorAll('.btn-close-dialog, .close-popup');
    closeBtns.forEach(btn => {
      btn.addEventListener('click', restoreTable);
    });
  }
}

/**
 * Builds the HTML string for the "always-visible" action buttons bar.
 * Maps a list of operation names to button elements with icons, labels,
 * and data-action attributes. Respects cardinality constraints by disabling
 * blocked actions when the maximum row count is reached.
 *
 * The returned HTML contains a trigger button with a dropdown menu of actions.
 *
 * @param {string[]} options - Array of operation display names (e.g. 'View', 'Edit', 'New').
 * @param {Object} st - Relation state (used for cardinality check).
 * @returns {string} HTML string for the always-visible actions dropdown.
 *
 * @note Operations not found in the internal map are silently filtered out.
 */
function getOperationsMap() {
  return {
    'View': { value: 'view-row', icon: '👁', label: t('relation.rowops.view') },
    'Edit': { value: 'edit-row', icon: '✏️', label: t('relation.rowops.edit') },
    'Copy': { value: 'copy-row', icon: '📋', label: t('relation.rowops.copy') },
    'New': { value: 'new-row', icon: '➕', label: t('relation.rowops.new') },
    'New Fast': { value: 'new-fast-row', icon: '⚡', label: t('relation.rowops.new_fast') },
    'Delete': { value: 'delete-row', icon: '🗑️', label: t('relation.rowops.delete') },
    'Paper Form': { value: 'paper-form-row', icon: '📄', label: t('relation.rowops.paper_form') },
    'Print': { value: 'print-row', icon: '🖨️', label: t('relation.rowops.print') },
    'Select One': { value: 'select-one', icon: '☝', label: t('relation.rowops.select_one') },
    'Select Many': { value: 'select-many', icon: '☑', label: t('relation.rowops.select_many') },
    'Choose Many': { value: 'choose-many', icon: '🔘', label: t('relation.rowops.choose_many') },
    'Import from File': { value: 'import-file', icon: '📥', label: t('relation.rowops.import_file') },
    'Export to file': { value: 'export-file', icon: '📤', label: t('relation.rowops.export_file') },
    'Advanced Search': { value: 'advanced-search', icon: '🔎', label: t('relation.rowops.advanced_search') },
    'Remove Duplicates': { value: 'remove-duplicates', icon: '🔄', label: t('relation.rowops.remove_duplicates') },
    'Integrity Check': { value: 'integrity-check', icon: '🔍', label: t('relation.rowops.integrity_check') },
    'Output State': { value: 'output-state', icon: '📋', label: t('relation.rowops.output_state') },
    'Output State Full': { value: 'output-state-full', icon: '📋', label: t('relation.rowops.output_state_full') },
    'Relation JSON': { value: 'relation-json-toggle', icon: '{ }', label: t('relation.rowops.relation_json') },
    'Save View as Default': { value: 'save-view-default', icon: '💾', label: t('relation.rowops.save_view_default') },
    'Superadmin Menu': { value: 'superadmin-menu-toggle', icon: '🛡️', label: t('relation.rowops.superadmin_menu') },
    'Template Manage': { value: 'template-manage', icon: '🗂️', label: t('relation.template.manage') },
    'Template Enter': { value: 'template-enter', icon: '📐', label: t('relation.template.enter_mode') },
    'Template Exit': { value: 'template-exit', icon: '🚪', label: t('relation.template.exit_mode') },
    'Template Apply': { value: 'template-apply', icon: '📋', label: t('relation.template.apply') },
    'Generate Demo Data': { value: 'generate-demo-data', icon: '🎲', label: t('relation.demo.generate') },
    'Schema Menu': { value: 'schema-menu-toggle', icon: '📐', label: t('relation.always_visible.schema_menu') },
    'CDM Menu': { value: 'cdm-menu-toggle', icon: '📦', label: t('relation.cdm.menu_cdm') },
    'Epistemic Menu': { value: 'epistemic-menu-toggle', icon: '🧠', label: t('relation.epistemic.menu_epistemic') },
    'Give Feedback': { value: 'give-feedback', icon: '💬', label: t('relation.feedback.give_feedback') },
    'Lessons': { value: 'open-lessons', icon: '🎓', label: t('relation.lessons.lessons') }
  };
}

export function buildAlwaysVisibleOptionsHtml(options, st) {
  const opsMap = getOperationsMap();
  
  const maxReached = st ? isCardinalityMaxReached(st) : false;
  
  const itemsHtml = options
    .filter(opt => opsMap[opt])
    .map(opt => {
      const op = opsMap[opt];
      const label = op.value === 'template-enter' && !getTemplateNamesAcrossAllEntities(st).length
        ? t('relation.template.create_new') : op.label;
      const disabled = templateBlocked(st, op.value) || maxReached && CARDINALITY_BLOCKED_ALWAYS_VISIBLE.has(op.value) ? ' disabled' : '';
      return `<button class="column-menu-item" data-action="${op.value}" data-testid="button-av-${op.value}"${disabled}>${op.icon} ${label}</button>`;
    })
    .join('\n      ');
  
  return `<div class="always-visible-actions" data-testid="button-always-visible-actions">
    <button class="always-visible-trigger" data-testid="button-av-trigger">${t('relation.rowops.actions')} ▾</button>
    <div class="always-visible-menu">
      ${itemsHtml}
    </div>
  </div>`;
}

export function buildSuperadminOptionsHtml(options, st) {
  const opsMap = getOperationsMap();
  
  const maxReached = st ? isCardinalityMaxReached(st) : false;
  
  const itemsHtml = options
    .filter(opt => opsMap[opt])
    .map(opt => {
      const op = opsMap[opt];
      const label = op.value === 'template-enter' && !getTemplateNamesAcrossAllEntities(st).length
        ? t('relation.template.create_new') : op.label;
      const disabled = templateBlocked(st, op.value) || maxReached && CARDINALITY_BLOCKED_ALWAYS_VISIBLE.has(op.value) ? ' disabled' : '';
      return `<button class="column-menu-item" data-action="${op.value}" data-testid="button-sa-${op.value}"${disabled}>${op.icon} ${label}</button>`;
    })
    .join('\n      ');
  
  return `<div class="superadmin-options-actions" data-testid="button-superadmin-options-actions">
    <button class="superadmin-options-trigger" data-testid="button-sa-trigger">${t('relation.rowops.superadmin_options')} ▾</button>
    <div class="superadmin-options-menu">
      ${itemsHtml}
    </div>
  </div>`;
}

/**
 * Handles an action triggered from the always-visible actions bar.
 * Dispatches to the appropriate operation handler based on the action string.
 *
 * For row-specific actions (view, edit, copy, delete, print), uses the currently
 * highlighted row or falls back to row index 0. For global actions (new, import,
 * export, advanced search, etc.), operates without a specific row context.
 *
 * Special handling includes:
 * - Cardinality enforcement: blocks actions in CARDINALITY_BLOCKED_ALWAYS_VISIBLE
 *   when max is reached
 * - Remove Duplicates: deduplicates rows based on visible column values, logs the
 *   operation, and re-renders
 * - Relation JSON toggle: shows/hides the JSON output section with scroll-to behavior
 * - Template operations: enter/exit/apply template mode
 * - Generate Demo Data: opens the demo data generation dialog
 *
 * @param {Object} st - Relation state.
 * @param {string} action - Action identifier (e.g. 'new-row', 'edit-row', 'advanced-search').
 *
 * @issue Remove Duplicates uses `Array.includes()` for filtering removed rows,
 *   which is an O(n²) operation on large datasets. A Set-based approach would be faster.
 */
export function handleAlwaysVisibleAction(st, action) {
  if (templateBlocked(st, action)) return;
  if (action?.startsWith('template-') && Array.isArray(st.rel_options?.general_always_visible_options)) {
    const configured = [...st.rel_options.general_always_visible_options, ...(st.rel_options.general_superadmin_options || [])];
    const operations = getOperationsMap();
    if (!configured.some(label => operations[label]?.value === action)) return;
  }
  const highlightedRow = getHighlightedRow(st);
  const rowIdx = highlightedRow !== null ? highlightedRow : 0;
  
  if (CARDINALITY_BLOCKED_ALWAYS_VISIBLE.has(action) && isCardinalityMaxReached(st)) {
    showToast(tf('relation.cardinality.max_reached', {max: st.rel_options.cardinality_max}), 'warning');
    return;
  }
  
  if (action === 'new-row' || action === 'new-fast-row') {
    handleRowOperation(st, -1, action);
    return;
  }
  
  // Output State action
  if (action === 'output-state') {
    outputRelationState(st);
    return;
  }

  if (action === 'output-state-full') {
    outputRelationStateFull(st);
    return;
  }

  if (action === 'relation-json-toggle') {
    const jsonSec = document.querySelector('.relation-json-section');
    if (jsonSec) {
      const isHidden = jsonSec.style.display === 'none';
      jsonSec.style.display = isHidden ? 'block' : 'none';
      if (isHidden) {
        const body = jsonSec.querySelector('.json-section-body');
        const arrow = jsonSec.querySelector('.json-toggle-arrow');
        if (body) body.style.display = 'block';
        if (arrow) arrow.innerHTML = '&#9660;';
        setTimeout(() => jsonSec.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
      } else {
        const container = getRelationContainer(st);
        if (container) setTimeout(() => container.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
      }
    }
    return;
  }

  if (action === 'save-view-default') {
    saveCurrentViewAsDefault(st);
    showToast(t('relation.toast.view_saved_default'), 'success');
    return;
  }

  if (action === 'superadmin-menu-toggle') {
    const superadminNav = document.querySelector('.superadmin-nav-menu');
    if (superadminNav) {
      const isHidden = superadminNav.style.display === 'none';
      superadminNav.style.display = isHidden ? '' : 'none';
    }
    return;
  }

  // Paper Form action (always-visible level) — opens blank form regardless of records
  if (action === 'paper-form-row') {
    handleRowOperation(st, rowIdx, 'paper-form-row');
    return;
  }

  // Print action (always-visible level)
  if (action === 'print-row') {
    if (st.relation.items.length > 0) {
      handleRowOperation(st, rowIdx, action);
    } else {
      showToast(t('relation.toast.no_records_print'), 'warning');
    }
    return;
  }

  // Select One
  if (action === 'select-one') {
    openSelectOneDialog(st);
    return;
  }

  // Select Many
  if (action === 'select-many') {
    openSelectManyDialog(st);
    return;
  }

  // Choose Many
  if (action === 'choose-many') {
    openChooseManyDialog(st);
    return;
  }

  // Import from File
  if (action === 'import-file') {
    showImportDialog(st);
    return;
  }

  // Export to file
  if (action === 'export-file') {
    if (!st.relation || !st.relation.items || st.relation.items.length === 0) {
      showToast(t('relation.toast.no_records_export'), 'warning');
      return;
    }
    showExportDialog(st);
    return;
  }

  // Advanced Search
  if (action === 'advanced-search') {
    showAdvancedSearchPanel(st);
    return;
  }

  // Remove Duplicates
  if (action === 'remove-duplicates') {
    const visibleColIndices = st.columnNames.map((_, idx) => idx).filter(idx => {
      const type = st.columnTypes[idx];
      if (type === 'id' && !st.rel_options.show_id) return false;
      if (type === 'relation') return false;
      return true;
    });
    const seen = new Set();
    const uniqueItems = [];
    st.relation.items.forEach(row => {
      const key = visibleColIndices.map(i => JSON.stringify(row[i])).join('|');
      if (!seen.has(key)) {
        seen.add(key);
        uniqueItems.push(row);
      }
    });
    const removedCount = st.relation.items.length - uniqueItems.length;
    const removedDupIds = st.relation.items.filter(row => !uniqueItems.includes(row)).map(row => getRowId(st, row));
    st.relation.items = uniqueItems;
    setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
    setSortedIndices(st, [...getFilteredIndices(st)]);
    logOperation(st, { op: 'remove_duplicates', removed: removedCount, removed_ids: removedDupIds });
    renderTable(st);
    showToast(tf('relation.toast.duplicates_removed', {removed: removedCount, remaining: uniqueItems.length}), removedCount > 0 ? 'success' : 'info');
    return;
  }

  // Integrity Check
  if (action === 'integrity-check') {
    performIntegrityCheck(st);
    return;
  }

  // Template Manage
  if (action === 'template-manage') {
    if (_deps.showTemplateManageDialog) {
      _deps.showTemplateManageDialog(st);
    }
    return;
  }

  // Template Enter
  if (action === 'template-enter') {
    showTemplateEnterDialog(st);
    return;
  }

  // Template Exit
  if (action === 'template-exit') {
    const doExit = _deps.exitTemplateMode || canonicalExitTemplateMode;
    doExit(st);
    (_deps.renderActiveGrid || renderTable)(st);
    showToast(t('relation.template.exit_mode'), 'info');
    return;
  }

  // Template Apply
  if (action === 'template-apply') {
    showTemplateApplyDialog(st);
    return;
  }

  if (action === 'schema-menu-toggle') {
    var nav = document.querySelector('[data-testid="schema-nav-menu"]');
    if (nav) {
      if (nav._lazyInit && !nav._lazyInitDone) {
        nav.style.display = '';
        nav._lazyInit();
      } else {
        nav.style.display = nav.style.display === 'none' ? '' : 'none';
      }
    }
    return;
  }

  if (action === 'epistemic-menu-toggle') {
    if (_deps.toggleEpistemicMenu) _deps.toggleEpistemicMenu();
    return;
  }
  if (action === 'cdm-menu-toggle') {
    if (_deps.toggleCdmMenu) _deps.toggleCdmMenu();
    return;
  }

  // Generate Demo Data
  if (action === 'generate-demo-data') {
    showDemoDataDialog(st);
    return;
  }

  if (action === 'give-feedback') {
    if (_deps.showFeedbackDialog) {
      _deps.showFeedbackDialog(null, st);
    }
    return;
  }

  if (action === 'open-lessons') {
    if (_deps.showLessonPanel) {
      _deps.showLessonPanel(st);
    }
    return;
  }

  // Actions that work on highlighted/first row
  if (st.relation.items.length > 0) {
    handleRowOperation(st, rowIdx, action);
  }
}

/**
 * Displays a modal dialog for generating demo/test data for the current relation.
 *
 * Shows a count input (1-1000), lists which columns will be generated (with their
 * kind and custom function if any), which will be skipped (with reason: flag or
 * unsupported type), and provides Generate/Cancel buttons.
 *
 * On generate: creates the specified number of rows via `generateDemoDataForEntity`,
 * appends them to the active items array, re-renders the table, and shows a success toast.
 *
 * @param {Object} st - Relation state. Used to get column generation info and active items.
 *
 * @note The dialog disables the Generate button when no columns can be generated.
 * @note Rows are pushed directly into the active items array (mutation), which may
 *   be the template items or the relation items depending on template mode.
 */
/**
 * One-click "Widen column range" quick-fix for the demo dialog's inline range
 * advisory. Pushes the column's `att.number.min/max` out far enough that the
 * clicked distribution no longer clamps (a structure edit), refreshes the
 * editor's advisory, and surfaces an Undo toast that restores the prior bounds
 * — making the fix safe to try by accident.
 *
 * @param {Object} st - Relation state.
 * @param {Object} col - The generation-info entry for the column (carries colIndex/name/bounds).
 * @param {Object} distEditor - The distribution-rows editor (for setBounds()).
 * @param {{dist:string, params:Object, colMin:(number|null), colMax:(number|null)}} ctx
 *   The clicked row's distribution, entered params, and current bounds.
 */
function applyWidenRange(st, col, distEditor, ctx) {
  const entityName = (st.relation && st.relation.name) || null;
  const username = (typeof window !== 'undefined' ? window.currentUser : '') || '';

  // Widening permanently changes the column's bounds, so it is gated by the same
  // structure-edit permission as the "remember as default" persistence.
  if (!checkPermission('relation', entityName, 'update', username)) {
    showToast(t('relation.demo.widen_no_permission'), 'warning');
    return;
  }

  const att = getAtt(st, col.colIndex);
  if (!att) return;

  const suggestion = suggestWidenedBounds(ctx.dist, ctx.params, ctx.colMin, ctx.colMax);
  if (!suggestion) {
    showToast(t('relation.demo.widen_unavailable'), 'warning');
    return;
  }

  // Snapshot the prior bounds (null when that side was unbounded) so Undo can
  // restore them exactly, including removing a bound this widen introduced.
  const hadNumber = att.number && typeof att.number === 'object';
  const prevMin = hadNumber && att.number.min != null ? att.number.min : null;
  const prevMax = hadNumber && att.number.max != null ? att.number.max : null;

  const writeBounds = (target, min, max) => {
    if (!target.number || typeof target.number !== 'object') target.number = {};
    if (min == null) delete target.number.min; else target.number.min = min;
    if (max == null) delete target.number.max; else target.number.max = max;
  };

  writeBounds(att, suggestion.min, suggestion.max);
  col.numberMin = suggestion.min;
  col.numberMax = suggestion.max;
  updateJsonOutput(st);
  logOperation(st, { op: 'demo_widen_range', entity: entityName, column: col.name });
  distEditor.setBounds(suggestion.min, suggestion.max);

  const fmt = (v) => (v == null ? '∞' : String(v));
  showToast(
    tf('relation.demo.range_widened', { min: fmt(suggestion.min), max: fmt(suggestion.max) }),
    'success',
    8000,
    {
      actionLabel: t('relation.toast.undo') || 'Undo',
      onAction: () => {
        const a = getAtt(st, col.colIndex);
        if (!a) return;
        writeBounds(a, prevMin, prevMax);
        col.numberMin = prevMin;
        col.numberMax = prevMax;
        updateJsonOutput(st);
        logOperation(st, { op: 'demo_widen_range_undo', entity: entityName, column: col.name });
        distEditor.setBounds(prevMin, prevMax);
        showToast(t('relation.demo.range_restored'), 'success');
      }
    }
  );
}

export function showDemoDataDialog(st) {
  const info = getColumnGenerationInfo(st);

  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;';

  const dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--surface-raised,#fff);border-radius:8px;padding:20px;min-width:420px;max-width:600px;max-height:80vh;overflow-y:auto;box-shadow:0 4px 24px rgba(0,0,0,0.2);';

  const title = document.createElement('h3');
  title.style.cssText = 'margin:0 0 16px 0;';
  title.textContent = t('relation.demo.title');
  dialog.appendChild(title);

  const countRow = document.createElement('div');
  countRow.style.cssText = 'margin-bottom:16px;';
  const countLabel = document.createElement('label');
  countLabel.style.cssText = 'display:block;margin-bottom:4px;font-weight:600;font-size:13px;';
  countLabel.textContent = t('relation.demo.count_label');
  countRow.appendChild(countLabel);
  const countInput = document.createElement('input');
  countInput.type = 'number';
  countInput.min = '1';
  countInput.max = '1000';
  countInput.value = '10';
  countInput.placeholder = t('relation.demo.count_placeholder');
  countInput.style.cssText = 'width:100%;padding:6px 8px;border:1px solid var(--border-subtle,#ccc);border-radius:4px;box-sizing:border-box;';
  countRow.appendChild(countInput);
  dialog.appendChild(countRow);

  // Per-column control registry: colName -> { getConfig() }
  const colControls = {};
  // Per-column persistence registry for "remember as default": colName ->
  // getPersist() returning {colIndex, distributions} when the user opted to save.
  const persistControls = {};

  if (info.generate.length > 0) {
    const genSection = document.createElement('div');
    genSection.style.cssText = 'margin-bottom:12px;';
    const genTitle = document.createElement('div');
    genTitle.style.cssText = 'font-weight:600;font-size:12px;margin-bottom:6px;color:var(--color-2,#27ae60);';
    genTitle.textContent = t('relation.demo.will_generate');
    genSection.appendChild(genTitle);

    const distNames = getDistributionNames();
    const genNames = getDemoGeneratorNames();

    for (const col of info.generate) {
      const colWrap = document.createElement('div');
      colWrap.style.cssText = 'border-bottom:1px solid var(--border-subtle,#eee);';

      const item = document.createElement('div');
      item.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;padding:4px 0 4px 12px;';

      const nameSpan = document.createElement('span');
      nameSpan.style.cssText = 'flex:1 1 120px;color:var(--text-base,#333);';
      const kindLabel = col.bundle ? t('relation.demo.kind_bundle') : col.kind;
      nameSpan.textContent = col.name + ' (' + kindLabel + ')';
      item.appendChild(nameSpan);

      // Skip checkbox (shared by numeric and string-like columns).
      const skipLabel = document.createElement('label');
      skipLabel.style.cssText = 'display:flex;align-items:center;gap:3px;color:var(--text-muted,#999);cursor:pointer;';
      const skipBox = document.createElement('input');
      skipBox.type = 'checkbox';
      skipBox.style.cssText = 'margin:0;cursor:pointer;';
      skipLabel.appendChild(skipBox);
      const skipText = document.createElement('span');
      skipText.textContent = t('relation.demo.skip_column');
      skipLabel.appendChild(skipText);

      if (col.numeric && distNames.length > 0) {
        // Multi-distribution UI: each numeric column can carry several weighted
        // distribution rows that are blended via generateNumberFromDistributions.
        item.appendChild(skipLabel);

        const savedPresets = Array.isArray(col.existingDistributions)
          ? col.existingDistributions.filter(d => d && d.type)
          : [];

        // Shared distribution-rows editor (also used by the structure editor).
        // `let` because the onWidenRange callback closes over distEditor to call
        // its setBounds() after a widen (and its undo) refreshes the advisory.
        let distEditor;
        distEditor = createDistributionRowsEditor({
          distNames,
          presets: savedPresets,
          numberMin: col.numberMin,
          numberMax: col.numberMax,
          getDistributionParams,
          getDistributionRangeWarning,
          t,
          tf,
          onWidenRange: (ctx) => applyWidenRange(st, col, distEditor, ctx)
        });
        const distContainer = distEditor.element;

        // "Remember as default" affordance: when checked, the generate handler
        // persists this column's rows back onto att.demo_data_distributions so
        // the mix carries across future runs.
        const rememberLabel = document.createElement('label');
        rememberLabel.style.cssText = 'display:flex;align-items:center;gap:4px;font-size:11px;color:var(--text-muted,#888);cursor:pointer;align-self:flex-start;';
        const rememberBox = document.createElement('input');
        rememberBox.type = 'checkbox';
        rememberBox.style.cssText = 'margin:0;cursor:pointer;';
        rememberLabel.appendChild(rememberBox);
        const rememberText = document.createElement('span');
        rememberText.textContent = t('relation.demo.remember_default');
        rememberLabel.appendChild(rememberText);
        distContainer.appendChild(rememberLabel);

        skipBox.addEventListener('change', () => {
          const disabled = skipBox.checked;
          rememberBox.disabled = disabled;
          if (disabled) rememberBox.checked = false;
          distEditor.setDisabled(disabled);
        });

        colControls[col.name] = function getConfig() {
          if (skipBox.checked) return { skip: true };
          const distributions = distEditor.getDistributions();
          if (distributions.length === 0) return null;
          return { distributions };
        };

        // Registered so the generate handler can persist the remembered mix.
        // Returns undefined when not remembering, or the distribution array
        // (possibly empty -> clears the saved default) when the box is checked.
        persistControls[col.name] = function getPersist() {
          if (!rememberBox.checked || skipBox.checked) return undefined;
          return { colIndex: col.colIndex, distributions: distEditor.getDistributions() };
        };

        colWrap.appendChild(item);
        colWrap.appendChild(distContainer);
        genSection.appendChild(colWrap);
        continue;
      }

      // String-like columns: single named-generator selector.
      let selectEl = null;
      if (col.stringish && genNames.length > 0) {
        selectEl = document.createElement('select');
        selectEl.style.cssText = 'font-size:12px;padding:3px 4px;border:1px solid var(--border-subtle,#ccc);border-radius:4px;';
        selectEl.title = t('relation.demo.generator_label');
        const optDefault = document.createElement('option');
        optDefault.value = '';
        optDefault.textContent = t('relation.demo.generator_default');
        selectEl.appendChild(optDefault);
        for (const g of genNames) {
          const o = document.createElement('option');
          o.value = g;
          o.textContent = g;
          if (col.customFn === g) o.selected = true;
          selectEl.appendChild(o);
        }
        item.appendChild(selectEl);
      }

      item.appendChild(skipLabel);

      skipBox.addEventListener('change', () => {
        if (selectEl) selectEl.disabled = skipBox.checked;
      });

      colControls[col.name] = function getConfig() {
        if (skipBox.checked) return { skip: true };
        if (!selectEl || !selectEl.value) return null;
        return { fn: selectEl.value };
      };

      colWrap.appendChild(item);
      genSection.appendChild(colWrap);
    }
    dialog.appendChild(genSection);
  }

  if (info.skip.length > 0) {
    const skipSection = document.createElement('div');
    skipSection.style.cssText = 'margin-bottom:12px;';
    const skipTitle = document.createElement('div');
    skipTitle.style.cssText = 'font-weight:600;font-size:12px;margin-bottom:4px;color:var(--text-muted,#999);';
    skipTitle.textContent = t('relation.demo.will_skip');
    skipSection.appendChild(skipTitle);
    for (const col of info.skip) {
      const item = document.createElement('div');
      item.style.cssText = 'font-size:12px;padding:2px 0;padding-left:12px;color:var(--text-muted,#999);';
      let reason;
      if (col.reason === 'flag') reason = t('relation.demo.skip_reason_flag');
      else if (col.reason === 'derived') reason = t('relation.demo.skip_reason_derived');
      else if (col.reason === 'reference') reason = t('relation.demo.skip_reason_reference');
      else reason = t('relation.demo.skip_reason_type');
      item.textContent = col.name + ' (' + col.kind + ') — ' + reason;
      skipSection.appendChild(item);
    }
    dialog.appendChild(skipSection);
  }

  if (info.generate.length === 0) {
    const noCol = document.createElement('div');
    noCol.style.cssText = 'padding:12px;color:var(--text-muted,#999);text-align:center;';
    noCol.textContent = t('relation.demo.no_columns');
    dialog.appendChild(noCol);
  }

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:16px;';

  const cancelBtn = document.createElement('button');
  cancelBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:1px solid var(--border-subtle,#ccc);background:var(--surface-base,#fff);cursor:pointer;';
  cancelBtn.textContent = t('relation.structure.ro_cancel');
  cancelBtn.addEventListener('click', () => overlay.remove());

  const generateBtn = document.createElement('button');
  generateBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:none;background:var(--color-1,#4a90d9);color:#fff;cursor:pointer;';
  generateBtn.textContent = t('relation.demo.generate');
  generateBtn.disabled = info.generate.length === 0;
  generateBtn.addEventListener('click', () => {
    const count = Math.max(1, Math.min(1000, parseInt(countInput.value) || 10));
    const columnConfig = {};
    for (const name in colControls) {
      const cfg = colControls[name]();
      if (cfg) columnConfig[name] = cfg;
    }
    const rows = generateDemoDataForEntity(st, count, columnConfig);

    const items = getActiveItemsForSt(st);
    for (const row of rows) {
      items.push(row);
    }

    // Persist any "remember as default" choices back onto the column attributes
    // so the mix carries across future runs. Gated by structure-edit RBAC.
    const entityName = (st.relation && st.relation.name) || null;
    const username = (typeof window !== 'undefined' ? window.currentUser : '') || '';
    const canEditStructure = checkPermission('relation', entityName, 'update', username);
    let persistedAny = false;
    if (canEditStructure) {
      for (const name in persistControls) {
        const result = persistControls[name]();
        if (!result) continue;
        const att = getAtt(st, result.colIndex);
        if (!att) continue;
        // Empty array means "clear the saved default"; store null to match the
        // attribute's documented default so it round-trips cleanly.
        att.demo_data_distributions = (result.distributions && result.distributions.length > 0)
          ? result.distributions
          : null;
        persistedAny = true;
      }
      if (persistedAny) {
        updateJsonOutput(st);
        logOperation(st, { op: 'demo_data_distributions_default', entity: entityName });
      }
    }

    overlay.remove();
    renderTable(st);
    showToast(tf('relation.demo.success', { count: rows.length }), 'success');
  });

  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(generateBtn);
  dialog.appendChild(btnRow);

  overlay.appendChild(dialog);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
}
