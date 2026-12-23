import { removeRowsAt, restoreRowsAt } from '../core/row-batch.js';
import {
  state,
  relationInstances,
  unregisterRelation,
  getSelectedRows,
  setFilteredIndices,
  setSortedIndices,
  getFilteredIndices,
  getSortedIndices,
  getSortCriteria,
  setSortCriteria,
  getFilters,
  setFilters,
  getQuickSearchText,
  setQuickSearchText,
  getGroupBySelectedValues,
  setGroupBySelectedValues,
  getCurrentHierarchyValue,
  setHighlightedRow,
  getPageSize,
  setCurrentPage
} from '../core/state.js';
import { isTemplateMode, persistTemplates } from '../core/templates.js';
import { getHierarchyParentId } from '../core/hierarchy.js';
import {
  findRowIndexById,
  placeRowInManualOrder,
  captureManualOrderSnapshot,
  restoreManualOrderSnapshot,
  describeAnchorRow,
  sortIndicesByManualOrder
} from '../core/manual-order.js';
import { DEFAULT_REL_OPTIONS, ALL_LANGUAGES, COLOR_PALETTES, NAMED_COLORS_RELATION, CARDINALITY_BLOCKED_LINE, isAttributeRecommended } from '../core/constants.js';
import { isContainerKind } from '../core/kind-registry.js';
import { getActiveKind } from '../core/column-introspection.js';
import { canCreateInRelation } from '../core/rbac.js';
import { isI18nObject, escapeHtml, resolveSingleItemMode, logOperation, buildRowRecord, getRowId } from '../core/utils.js';
import { isLookupAtt, getLookupConfig, resolveLookupPath } from '../core/lookups.js';
import { isDerivedAtt, resolveDerivedCell, clearDerivedCache } from '../core/derived.js';
import { isAuditAtt, getAuditColumnIndices, hasAnyAuditColumns, formatAuditDisplay, stampAuditFields } from '../core/audit.js';
import { isAssociationAtt, getAssociationConfig, createEmptyAssociationRelation, configureAssociationRelation, buildAssociationDisplayRelation, getNextAssociationId, getAssociationEntity, getAssociationForeignKey } from '../core/associations.js';
import { isPointerAtt, getPointerConfig } from '../core/pointers.js';
import { isVirtualRelation, writeBackVirtualCell, createVirtualRecord, deleteVirtualRecord, countVirtualSharedImpact, describeVirtualProvenance, getVirtualSegmentChoices, describeVirtualJoinKeyEdit } from '../core/virtual-relations.js';
import { getNumberConfig, normalizeNumberStr, parseNumberInput, validateNumberValue, formatValidationError, isNumberAttColumn, validateUniqueInRelation, validateCandidateKeys } from '../core/validation.js';
import { evaluateRow, evaluateSingleColumn, SEVERITY } from '../core/field-validation.js';
import { isMultiKind, cleanMultiKindForSave, buildMultiKindSelectorHtml, initMultiKindSelectors, formatCollectionForDisplay } from '../kinds/multi-kind.js';
import { generateGuid } from '../kinds/guid.js';
import { generateUlid, ulidTimestamp } from '../kinds/ulid.js';
import { generateFid, fidToNatoPhonetic } from '../kinds/fid.js';
import { parseCreditCardValue, CARD_NETWORK_SYMBOLS } from '../kinds/credit-card.js';
import { parseBankAccountValue, getIBANCountry, formatIBAN, COUNTRY_FLAGS } from '../kinds/bank-account.js';
import { formatISBN, validateISBN } from '../kinds/isbn.js';
import {
  collectDatapotAttributes,
  buildDatapotPanelHtml,
  buildDatapotCaretHtml,
  initDatapotPanel,
  collectDatapotState,
  recordDatapotSets,
  getRelationDatapotLog,
  buildDatapotViewCaretHtml,
  initDatapotViewPanels
} from './datapot-panel.js';
import { mountDatapotTimeline, hasTimelineData } from './datapot-timeline.js';
import { captureOutput, outputLabels } from '../views/selection-scope.js';
import { removeSelectedRows } from '../views/row-selection.js';
import { initConditionalRules, applyConditionalVisibility, isFieldHidden } from '../core/conditional.js';

/**
 * Injects the shared DataPot panel + per-attribute carets into a freshly
 * rendered new/edit form container. Returns the list of datapot-active
 * attributes so the save handler can later pair the carets with `setOp`.
 *
 * Idempotent: bails out early if the panel was already injected (the
 * `datapot-shared-panel` element acts as the marker).
 *
 * @param {HTMLElement} container Form container.
 * @param {Object}      st        Relation state.
 * @returns {Array} Output of `collectDatapotAttributes`.
 */
function injectDatapotUi(container, st) {
  if (isTemplateMode(st)) return [];
  if (!container) return [];
  if (container.querySelector('.datapot-shared-panel')) {
    return collectDatapotAttributes(st);
  }
  const attrs = collectDatapotAttributes(st);
  if (!attrs || attrs.length === 0) return attrs;

  const panelHtml = buildDatapotPanelHtml(attrs);
  if (panelHtml) {
    const wrap = document.createElement('div');
    wrap.innerHTML = panelHtml;
    const panelEl = wrap.firstElementChild;
    if (panelEl) container.insertBefore(panelEl, container.firstChild);
  }

  for (const a of attrs) {
    if (!a.showDetails) continue;
    const caretHtml = buildDatapotCaretHtml(a.att, a.colIdx);
    if (!caretHtml) continue;
    const target = container.querySelector(
      `[data-col="${a.colIdx}"], [data-lookup-col="${a.colIdx}"]`
    );
    const fieldRoot = target ? target.closest('.row-field') : null;
    const host = fieldRoot || target;
    if (!host) continue;
    const tmp = document.createElement('div');
    tmp.innerHTML = caretHtml;
    const caretEl = tmp.firstElementChild;
    if (caretEl) host.appendChild(caretEl);
  }

  initDatapotPanel(container);
  return attrs;
}

/**
 * Injects a collapsible DataPot timeline (slice 11) next to each
 * datapot-active attribute in a read-only view dialog, but only when that
 * (record, attribute) datapot already has at least one recorded `set` op.
 * The timeline visualises how the value held over `(-∞, +∞)`, with overlaid
 * objective + per-`actor_believing` layers, zoom/pan, and a time-travel
 * slider over `as_of_atime`.
 *
 * Idempotent: bails out if timelines were already injected (the
 * `datapot-tl-section` marker) for this container.
 *
 * @param {HTMLElement} container Form container (view mode).
 * @param {Object}      st        Relation state.
 * @param {Array}       row       The row being viewed.
 */
function injectDatapotTimelines(container, st, row) {
  if (!container || !row) return;
  if (container.querySelector('.datapot-tl-section')) return;
  const attrs = collectDatapotAttributes(st);
  if (!attrs || attrs.length === 0) return;
  const log = getRelationDatapotLog(st);
  const recordId = getRowId(st, row);
  if (recordId == null) return;
  const relName = (st && st.relation && st.relation.name) || (st && st.uid) || 'relation';
  for (const a of attrs) {
    if (!hasTimelineData(log, recordId, a.name)) continue;
    const target = container.querySelector(
      `[data-field-col="${a.colIdx}"], [data-col="${a.colIdx}"], [data-lookup-col="${a.colIdx}"]`
    );
    const fieldRoot = target ? (target.closest('.row-field') || target) : null;
    const host = fieldRoot || target;
    if (!host) continue;
    const section = mountDatapotTimeline({
      log,
      record: recordId,
      attribute: a.name,
      displayName: a.displayName,
      relation: relName
    });
    host.appendChild(section);
  }
}

/**
 * Injects the per-attribute epistemic history caret into a freshly rendered
 * view / multi_view single-record panel and wires it. Slice 9: read-only
 * `set` history plus inline belief/justified add forms and accept/reject/
 * confirm/refute actions. No `set` op is created in view mode.
 *
 * Anchors each caret on the field's `.row-field` host (located via the
 * `data-field-col` attribute stamped on every view field). Idempotent.
 *
 * @param {HTMLElement} container Rendered view/multi_view panel.
 * @param {Object}      st        Relation state.
 * @param {Object}      row       The row being viewed.
 * @returns {Array} Output of `collectDatapotAttributes`.
 */
export function injectDatapotViewUi(container, st, row) {
  if (!container || !row) return [];
  const attrs = collectDatapotAttributes(st);
  if (!attrs || attrs.length === 0) return attrs;
  const recordId = getRowId(st, row);
  for (const a of attrs) {
    if (!a.showDetails) continue;
    const caretHtml = buildDatapotViewCaretHtml(a.att, a.colIdx);
    if (!caretHtml) continue;
    const host = container.querySelector(`[data-field-col="${a.colIdx}"]`) ||
      (function () {
        const target = container.querySelector(
          `[data-col="${a.colIdx}"], [data-lookup-col="${a.colIdx}"]`
        );
        return target ? target.closest('.row-field') : target;
      })();
    if (!host) continue;
    if (host.querySelector(':scope > .datapot-view-details')) continue;
    const tmp = document.createElement('div');
    tmp.innerHTML = caretHtml;
    const caretEl = tmp.firstElementChild;
    if (caretEl) host.appendChild(caretEl);
  }
  initDatapotViewPanels(container, st, row, recordId);
  return attrs;
}

/**
 * @module row-operations
 * @description Row CRUD operations module — handles single-record dialogs (view, edit, new, copy, delete,
 * paper-form, print), form generation, input collection on save, nested relation/association/pointer
 * rendering, i18n/object/calendar/number/color/file editors, and inline editing.
 *
 * Architecture pattern: Dependency injection via `_deps` object set by `setRowOpsDeps`. All cross-module
 * functions (rendering, state, dialogs) are accessed through `_deps` to avoid circular imports with
 * `relation-builder.js`. Each dep wrapper provides a safe fallback when the dependency is not yet registered.
 *
 * Issues/observations:
 * - Heavy reliance on DOM querying by `data-col` attributes for value collection; fragile if HTML structure changes.
 * - `collectFormData` and edit-save logic duplicate type-switching patterns — potential refactoring target.
 * - Some hardcoded Portuguese strings remain (e.g. "Fechar", "Galeria de Imagens") instead of using `t()`.
 * - `showRowDeleteDialog` uses `showConfirmDialog` but `delete-selected` in menu uses native `confirm()` — inconsistent.
 * - `updateRelationFromInput` references global `state` directly, unlike other functions that accept `st` parameter.
 */

let _deps = {};

/**
 * @function setRowOpsDeps
 * @description Registers the dependency injection object containing all external functions needed by this module.
 * Called once during initialization from `relation-builder.js`. Pattern: late-binding dependency injection
 * to break circular module dependencies.
 * @param {Object} deps - Map of function names to implementations (renderTable, getAtt, showToast, etc.)
 */
export function setRowOpsDeps(deps) {
  _deps = deps;
}

/** @function t @description Translation shortcut — delegates to global `window.t` or returns key as-is. */
function t(k) { return (window.t || function(x) { return x; })(k); }
/** @function tf @description Translation with parameters shortcut — delegates to global `window.tf`. */
function tf(k, p) { return (window.tf || function(x) { return x; })(k, p); }

/** @function el @description DOM element selector within a relation container, delegated to `_deps.el`. */
function el(selector, st) {
  return _deps.el ? _deps.el(selector, st) : null;
}

/** @function getAtt @description Retrieves the attribute config object for a column index. Delegates to `_deps.getAtt`. */
function getAtt(st, colIdx) {
  return _deps.getAtt ? _deps.getAtt(st, colIdx) : null;
}

/** @function isDerivedField @description True when a column is a calculated (derived) attribute — always read-only. */
function isDerivedField(st, colIdx) {
  if (!st) return false;
  if (st.columnTypes && st.columnTypes[colIdx] === 'derived') return true;
  const att = getAtt(st, colIdx);
  return isDerivedAtt(att);
}

/** @function getAttFullName @description Returns the full display name of an attribute (including i18n resolution). Falls back to raw column name. */
function getAttFullName(st, colIdx) {
  return _deps.getAttFullName ? _deps.getAttFullName(st, colIdx) : (st.columnNames ? st.columnNames[colIdx] : '');
}

/** @function getAttDisplayName @description Returns the display-friendly name for an attribute. Falls back to raw column name. */
function getAttDisplayName(st, colIdx) {
  return _deps.getAttDisplayName ? _deps.getAttDisplayName(st, colIdx) : (st.columnNames ? st.columnNames[colIdx] : '');
}

/** @function getI18nText @description Extracts text from an i18n value (object with lang keys or plain string). */
function getI18nText(value) {
  return _deps.getI18nText ? _deps.getI18nText(value) : (typeof value === 'string' ? value : '');
}

/**
 * @function renderTable
 * @description Re-renders the active grid view after a data mutation. Despite the
 * name (kept for historical call sites), it dispatches to the renderer of the
 * instance's CURRENT view so edits made while in the Cards or Spreadsheet view
 * refresh the grid the user is actually looking at, not the hidden table.
 * Falls back to the table renderer for any other view.
 */
function renderTable(st) {
  const view = _deps.getCurrentView ? _deps.getCurrentView(st) : 'table';
  if (view === 'spreadsheet' && _deps.renderSpreadsheet) { _deps.renderSpreadsheet(st); return; }
  if (view === 'cards' && _deps.renderCardsView) { _deps.renderCardsView(st); return; }
  if (_deps.renderTable) _deps.renderTable(st);
}

/** @function showToast @description Displays a toast notification with message, type, optional duration and action options. */
function showToast(msg, type, duration, options) {
  if (_deps.showToast) _deps.showToast(msg, type, duration, options);
}

/**
 * Surfaces the outcome of a virtual-relation write-back as toasts: a shared-record
 * notice (the edit touched several composite rows), a join-key cascade notice (the
 * linked record(s) were updated to keep the join consistent), and a join-key break
 * warning (a linked record could not be updated, so the join may go stale).
 * @param {Object} res - Result from writeBackVirtualCell.
 * @param {number} impact - Shared-row impact from countVirtualSharedImpact.
 */
function notifyVirtualWriteback(res, impact) {
  if (!res || !res.ok) return;
  if (impact > 1) {
    showToast(tf('relation.virtual.shared_edit_warn', { count: impact, relation: res.relationName }), 'info');
  }
  if (res.joinKey) {
    const rels = (res.joinKeyRelations || []).join(', ');
    if (res.joinKeyCascaded > 0) {
      showToast(tf('relation.virtual.joinkey_cascade', { count: res.joinKeyCascaded, relation: rels }), 'info');
    }
    if (res.joinKeyBroke) {
      showToast(tf('relation.virtual.joinkey_break', { relation: rels || res.relationName }), 'warning');
    }
  }
}

/** Severity ranking so the field border reflects the most serious result. */
const _INLINE_SEVERITY_RANK = { correction: 1, warning: 2, error: 3 };
const _INLINE_SEVERITY_ICON = { correction: 'ℹ', warning: '⚠', error: '⛔' };

/**
 * @function clearInlineValidations
 * @description Removes any inline validation messages and severity styling
 * previously rendered into the form fields of a row-operation container.
 * @param {HTMLElement} container - The form container.
 */
function clearInlineValidations(container) {
  if (!container || !container.querySelectorAll) return;
  container.querySelectorAll('.row-field-validation').forEach((el) => el.remove());
  container.querySelectorAll('.row-field-has-validation').forEach((el) => {
    el.classList.remove(
      'row-field-has-validation',
      'row-field-validation-error',
      'row-field-validation-warning',
      'row-field-validation-correction'
    );
  });
}

/**
 * @function attachInlineValidationClearing
 * @description Binds (once per container) delegated input/change listeners that
 * clear a field's inline validation message as soon as the user edits it, so
 * stale messages disappear when the field becomes valid again.
 * @param {HTMLElement} container - The form container.
 */
function attachInlineValidationClearing(container) {
  if (!container || container._inlineValidationClearingBound) return;
  container._inlineValidationClearingBound = true;
  const clearField = (e) => {
    const target = e.target;
    if (!target || !target.closest) return;
    const field = target.closest('[data-field-col]');
    if (!field || !field.classList.contains('row-field-has-validation')) return;
    const block = field.querySelector(':scope > .row-field-validation');
    if (block) block.remove();
    field.classList.remove(
      'row-field-has-validation',
      'row-field-validation-error',
      'row-field-validation-warning',
      'row-field-validation-correction'
    );
  };
  container.addEventListener('input', clearField, true);
  container.addEventListener('change', clearField, true);
}

/** Column types whose value cannot be read live from the DOM at all, so live
 *  per-field validation reuses the base-row value for them instead. Their
 *  editors mutate the underlying row in place, so `baseRow` already reflects
 *  the current value. Composite types with a value accessor (credit_card,
 *  bank_account, regular_expression, code) and lookups are read live in
 *  {@link readLiveFieldValue} and are intentionally NOT skipped here. */
const _LIVE_VALIDATION_SKIP_TYPES = new Set([
  'id', 'relation', 'file', 'i18n', 'object', 'bundle',
]);

/**
 * @function readLiveFieldValue
 * @description Reads the current value of a single editable field from the DOM
 * for live validation. Mirrors the simple-type branches of `collectFormData`.
 * Returns `undefined` when the field input is not present.
 */
export function readLiveFieldValue(container, st, colIdx, rowIdx) {
  if (isDerivedField(st, colIdx)) return undefined;
  const type = st.columnTypes ? st.columnTypes[colIdx] : null;
  if (type === 'credit_card') {
    const f = container.querySelector(`.credit-card-form[data-col="${colIdx}"]`);
    return f && f._getCreditCardValue ? f._getCreditCardValue() : undefined;
  }
  if (type === 'bank_account') {
    const f = container.querySelector(`.bank-account-form[data-col="${colIdx}"]`);
    return f && f._getBankAccountValue ? f._getBankAccountValue() : undefined;
  }
  if (type === 'regular_expression') {
    const f = container.querySelector(`.regex-form[data-col="${colIdx}"]`);
    return f && f._getRegexValue ? f._getRegexValue() : undefined;
  }
  if (type === 'code') {
    const f = container.querySelector(`.code-editor-form[data-col="${colIdx}"]`);
    return f && f._getCodeValue ? f._getCodeValue() : undefined;
  }
  if (type === 'lookup') {
    const att = getAtt(st, colIdx);
    if (!isLookupAtt(att)) return undefined;
    const lookupCfg = getLookupConfig(att);
    const resolveIdx = (typeof rowIdx === 'number' && rowIdx >= 0) ? rowIdx : 0;
    const resolved = resolveLookupPath(st, resolveIdx, lookupCfg.path);
    // Non-editable lookups are derived and can't be edited live; reflect the
    // currently resolved value so the lookup column validates against it.
    if (!lookupCfg.editable) return resolved ? resolved.value : undefined;
    const input = container.querySelector(`[data-col="${colIdx}"]`);
    if (!input) return undefined;
    const resolvedType = (resolved && resolved.targetType) || 'string';
    if (resolvedType === 'boolean') return input.checked;
    if (resolvedType === 'int') return input.value === '' ? null : parseInt(input.value);
    if (resolvedType === 'float' || resolvedType === 'range') return input.value === '' ? null : parseFloat(input.value);
    if (resolvedType === 'radio') {
      const checked = input.querySelector('input[type="radio"]:checked');
      return checked ? checked.value : null;
    }
    return input.value;
  }
  if (type === 'isbn') {
    const el = container.querySelector(`.isbn-input-wrapper input[data-col="${colIdx}"]`);
    return el ? (el.value.replace(/[-\s]/g, '') || null) : undefined;
  }
  if (type === 'guid') {
    const el = container.querySelector(`.guid-input-wrapper input[data-col="${colIdx}"]`);
    return el ? el.value : undefined;
  }
  if (type === 'ulid') {
    const el = container.querySelector(`.ulid-input-wrapper input[data-col="${colIdx}"]`);
    return el ? el.value : undefined;
  }
  if (type === 'fid') {
    const el = container.querySelector(`.fid-input-wrapper input[data-col="${colIdx}"]`);
    return el ? el.value : undefined;
  }
  if (type === 'range') {
    const el = container.querySelector(`.range-number[data-col="${colIdx}"]`);
    return el && el.value !== '' ? parseFloat(el.value) : null;
  }
  const input = container.querySelector(`[data-col="${colIdx}"]`);
  if (!input) return undefined;
  if (type === 'boolean') return input.checked;
  if (type === 'radio') {
    const checked = input.querySelector('input[type="radio"]:checked');
    return checked ? checked.value : null;
  }
  if (type === 'number' || isNumberAttColumn(colIdx, st)) {
    const numCfg = getNumberConfig(getAtt(st, colIdx));
    return input.value === '' ? null : parseNumberInput(input.value, numCfg);
  }
  if (type === 'int') return input.value === '' ? null : parseInt(input.value);
  if (type === 'float') return input.value === '' ? null : parseFloat(input.value);
  return input.value;
}

/**
 * Reads one merge destination editor without ever matching the source-choice
 * radios. Complex widgets that mutate their isolated row return that typed
 * value directly; scalar widgets are parsed using the same rules as save.
 *
 * @returns {{value:*}|{error:string}} A typed value, or a blocking parse error.
 */
export function readMergeFieldValue(container, st, row, colIdx) {
  if (isDerivedField(st, colIdx)) return { value: row ? row[colIdx] : null };
  const type = st.columnTypes ? st.columnTypes[colIdx] : null;
  const att = getAtt(st, colIdx);
  const selector = `[data-merge-editor="true"][data-col="${colIdx}"]`;
  const nodes = [...container.querySelectorAll(selector)];
  const find = (className) => nodes.find((node) => node.matches(className)) ||
    container.querySelector(`${className}[data-merge-editor="true"][data-col="${colIdx}"]`);

  if (type === 'credit_card') {
    const form = find('.credit-card-form') || find('.credit-card-edit-wrapper');
    return { value: form?._getCreditCardValue ? form._getCreditCardValue() : row[colIdx] };
  }
  if (type === 'bank_account') {
    const form = find('.bank-account-form') || find('.bank-account-edit-wrapper');
    return { value: form?._getBankAccountValue ? form._getBankAccountValue() : row[colIdx] };
  }
  if (type === 'regular_expression') {
    const form = find('.regex-form') || find('.regex-edit-wrapper');
    return { value: form?._getRegexValue ? form._getRegexValue() : row[colIdx] };
  }
  if (type === 'code') {
    const form = find('.code-editor-form') || find('.code-edit-wrapper');
    return { value: form?._getCodeValue ? form._getCodeValue() : row[colIdx] };
  }
  if (type === 'isbn') {
    const input = nodes.find((node) => node.matches('input')) ||
      find('.isbn-input-wrapper')?.querySelector('input');
    return { value: input ? (input.value.replace(/[-\s]/g, '') || null) : row[colIdx] };
  }
  if (type === 'guid' || type === 'ulid' || type === 'fid') {
    const wrapperClass = type === 'guid' ? '.guid-edit-wrapper' : type === 'ulid' ? '.ulid-edit-wrapper' : '.fid-edit-wrapper';
    const wrapper = find(wrapperClass);
    const input = wrapper?.querySelector('input');
    const accessor = type === 'guid' ? '_getGuidValue' : type === 'ulid' ? '_getUlidValue' : '_getFidValue';
    return { value: wrapper && typeof wrapper[accessor] === 'function' ? wrapper[accessor]() : input ? input.value : row[colIdx] };
  }
  if (type === 'relation' || type === 'pointer' || type === 'file' ||
      type === 'i18n' || type === 'object' || type === 'bundle' ||
      type === 'set' || type === 'bag' || type === 'tuple' ||
      isMultiBehavior(type, att) || type === 'date' || type === 'datetime' || type === 'time') {
    return { value: row[colIdx] };
  }

  const editor = nodes.find((node) => node.matches('input,select,textarea')) ||
    nodes.find((node) => node.matches('.range-edit-wrapper,.number-input-wrapper,.relation-radio-group')) ||
    nodes[0];
  if (!editor) return { value: row[colIdx] };
  const control = editor.matches('input,select,textarea')
    ? editor
    : editor.querySelector('input:not([type="radio"]),select,textarea') || editor;

  if (type === 'boolean') return { value: !!control.checked };
  if (type === 'radio') {
    const checked = editor.querySelector('input[type="radio"]:checked');
    return { value: checked ? checked.value : null };
  }
  if (type === 'number' || isNumberAttColumn(colIdx, st)) {
    const raw = control.value;
    if (!String(raw ?? '').trim()) return { value: null };
    const cfg = getNumberConfig(att);
    const parsed = parseNumberInput(raw, cfg);
    if (parsed.value === null) return { error: formatValidationError('value_parse_error', cfg) };
    return { value: parsed };
  }
  if (type === 'int' || type === 'float' || type === 'range') {
    const rangeNumber = nodes.find((node) => node.matches('.range-number')) ||
      container.querySelector(`.range-number[data-merge-editor="true"][data-col="${colIdx}"]`);
    const raw = rangeNumber ? rangeNumber.value : control.value;
    if (raw === '' || raw === null || raw === undefined || !String(raw).trim()) return { value: null };
    const normalized = normalizeNumberStr(String(raw).trim());
    const value = normalized === null ? NaN : Number(normalized);
    if (!Number.isFinite(value)) {
      return { error: formatValidationError('value_parse_error', getNumberConfig(att)) };
    }
    if (type === 'int' && !Number.isInteger(value)) {
      return { error: formatValidationError('value_not_integer', getNumberConfig(att)) };
    }
    return { value };
  }
  return { value: control.value };
}

/**
 * @function buildLiveRow
 * @description Builds a row snapshot from the current form values for the
 * simple, readable column types, falling back to `baseRow` for complex types.
 * Used so live per-field validation has correct cross-field context.
 */
export function buildLiveRow(container, st, baseRow, rowIdx) {
  const row = Array.isArray(baseRow) ? baseRow.slice() : [];
  if (!st || !Array.isArray(st.columnNames)) return row;
  st.columnNames.forEach((name, colIdx) => {
    const type = st.columnTypes ? st.columnTypes[colIdx] : null;
    if (_LIVE_VALIDATION_SKIP_TYPES.has(type)) return;
    const att = getAtt(st, colIdx);
    if (isMultiBehavior(type, att)) return;
    const v = readLiveFieldValue(container, st, colIdx, rowIdx);
    if (v !== undefined) row[colIdx] = v;
  });
  return row;
}

/**
 * @function renderFieldValidation
 * @description Renders (or clears) the inline validation message for a single
 * field element from a list of result descriptors. Shared by the save-time
 * full render and live per-field re-validation.
 */
function renderFieldValidation(field, results) {
  if (!field) return;
  const existing = field.querySelector(':scope > .row-field-validation');
  if (existing) existing.remove();
  field.classList.remove(
    'row-field-has-validation',
    'row-field-validation-error',
    'row-field-validation-warning',
    'row-field-validation-correction'
  );
  const list = (results || []).filter((r) => r && r.message);
  if (list.length === 0) return;
  let topRank = 0;
  let topSeverity = 'correction';
  const block = document.createElement('div');
  block.className = 'row-field-validation';
  list.forEach((r) => {
    const sev = r.severity || 'error';
    const rank = _INLINE_SEVERITY_RANK[sev] || 0;
    if (rank > topRank) { topRank = rank; topSeverity = sev; }
    const item = document.createElement('div');
    item.className = 'row-field-validation-item row-field-validation-item-' + sev;
    const icon = document.createElement('span');
    icon.className = 'row-field-validation-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = _INLINE_SEVERITY_ICON[sev] || _INLINE_SEVERITY_ICON.error;
    const msg = document.createElement('span');
    msg.className = 'row-field-validation-message';
    msg.textContent = r.message || '';
    item.appendChild(icon);
    item.appendChild(msg);
    block.appendChild(item);
  });
  field.appendChild(block);
  field.classList.add('row-field-has-validation', 'row-field-validation-' + topSeverity);
}

/**
 * @function revalidateSingleField
 * @description Re-runs a single column's own validations against the current
 * form values and updates that field's inline message. Correction-only hints
 * are suppressed live (they apply silently on save); warnings and errors show.
 */
export function revalidateSingleField(container, ctx, colIdx) {
  if (!container || !ctx || !ctx.st) return;
  const field = container.querySelector(`[data-field-col="${colIdx}"]`);
  if (!field) return;
  const baseRow = (ctx.getBaseRow ? ctx.getBaseRow() : null) || [];
  const row = buildLiveRow(container, ctx.st, baseRow, ctx.excludeRowIdx);
  const results = evaluateSingleColumn(ctx.st, row, colIdx, {
    excludeRowIdx: ctx.excludeRowIdx,
    getAtt: (s, c) => getAtt(s, c),
    getLabel: (s, c) => getAttDisplayName(s, c),
    applyCorrections: false,
  }).filter((r) => r && r.severity !== SEVERITY.CORRECTION);
  renderFieldValidation(field, results);
}

/**
 * @function buildFieldValidationDependencies
 * @description Builds a map from a source column index to the set of *other*
 * column indices whose inline validation depends on it. Editing the source
 * field must therefore re-validate those dependent columns live, not just the
 * field being edited. Two dependency kinds are tracked:
 *  - Cross-field rules (`required_if`, `compare_field`) on column B that name
 *    column A via `rule.field` → A is a source, B depends on it.
 *  - Non-editable lookup columns, whose value derives from the first segment
 *    (an association) of their path → that association is a source, the lookup
 *    depends on it.
 * @param {Object} st - Relation state.
 * @returns {Map<number, Set<number>>} source colIdx → dependent colIdx set.
 */
export function buildFieldValidationDependencies(st) {
  const map = new Map();
  if (!st || !Array.isArray(st.columnNames)) return map;
  const add = (srcIdx, depIdx) => {
    if (srcIdx == null || srcIdx < 0 || depIdx < 0 || srcIdx === depIdx) return;
    if (!map.has(srcIdx)) map.set(srcIdx, new Set());
    map.get(srcIdx).add(depIdx);
  };
  for (let c = 0; c < st.columnNames.length; c++) {
    const att = getAtt(st, c);
    if (!att) continue;
    const rules = Array.isArray(att.validations) ? att.validations : [];
    for (const rule of rules) {
      if (!rule || typeof rule !== 'object') continue;
      if ((rule.type === 'required_if' || rule.type === 'compare_field') && rule.field) {
        add(st.columnNames.indexOf(rule.field), c);
      }
    }
    if (isLookupAtt(att)) {
      const cfg = getLookupConfig(att);
      // Editable lookups hold a user-entered value, so an association change
      // must not silently override / re-validate them; only derived ones.
      if (cfg && cfg.path && cfg.editable !== true) {
        const firstSeg = String(cfg.path).split('.')[0];
        add(st.columnNames.indexOf(firstSeg), c);
      }
    }
  }
  return map;
}

/**
 * @function attachLiveFieldValidation
 * @description Binds (once per container) delegated listeners that re-run a
 * field's own validations as the user edits it: debounced on `input`, immediate
 * on `change`/`blur`. In addition to the edited column, any *dependent* columns
 * (cross-field `required_if`/`compare_field` rules and non-editable lookups that
 * derive from the edited field) are re-validated live so their inline messages
 * refresh too — no longer waiting until save. Association cells emit no
 * input/change event when picked/cleared, so a custom `assoc-changed` event
 * (dispatched by the association cell) drives the same re-validation for the
 * association column and anything that depends on it. Save-time validation
 * remains the final gate.
 */
export function attachLiveFieldValidation(container, ctx) {
  if (!container || container._liveFieldValidationBound) return;
  container._liveFieldValidationBound = true;
  const depMap = buildFieldValidationDependencies(ctx.st);
  const timers = new Map();
  const revalidateWithDeps = (colIdx) => {
    revalidateSingleField(container, ctx, colIdx);
    const deps = depMap.get(colIdx);
    if (deps) deps.forEach((depIdx) => revalidateSingleField(container, ctx, depIdx));
  };
  const run = (e, immediate) => {
    const target = e.target;
    if (!target || !target.closest) return;
    const field = target.closest('[data-field-col]');
    if (!field) return;
    const colIdx = parseInt(field.getAttribute('data-field-col'), 10);
    if (isNaN(colIdx)) return;
    const prev = timers.get(colIdx);
    if (prev) { clearTimeout(prev); timers.delete(colIdx); }
    if (immediate) {
      revalidateWithDeps(colIdx);
    } else {
      timers.set(colIdx, setTimeout(() => {
        timers.delete(colIdx);
        revalidateWithDeps(colIdx);
      }, 300));
    }
  };
  container.addEventListener('input', (e) => run(e, false), true);
  container.addEventListener('change', (e) => run(e, true), true);
  container.addEventListener('blur', (e) => run(e, true), true);
  // Association cells commit directly to the row and dispatch this custom event
  // on pick/clear instead of input/change. Re-validate the association column
  // and any dependent (non-editable lookup / cross-field) columns immediately.
  container.addEventListener('assoc-changed', (e) => {
    const detail = e && e.detail;
    const colIdx = detail && typeof detail.colIdx === 'number' ? detail.colIdx : NaN;
    if (isNaN(colIdx)) return;
    revalidateWithDeps(colIdx);
  });
}

/**
 * @function renderInlineValidations
 * @description Renders validation results as inline messages next to each
 * offending field (red for error, amber for warning, info for correction).
 * Results without a column index (row-level rules) stay in the save toast only.
 * @param {HTMLElement} container - The form container.
 * @param {{results:Array}} vr - The summarized validation result from evaluateRow.
 */
export function renderInlineValidations(container, vr) {
  if (!container || !vr) return;
  clearInlineValidations(container);
  const byCol = new Map();
  (vr.results || []).forEach((r) => {
    if (r.colIdx === null || r.colIdx === undefined || r.colIdx < 0) return;
    if (!byCol.has(r.colIdx)) byCol.set(r.colIdx, []);
    byCol.get(r.colIdx).push(r);
  });
  byCol.forEach((results, colIdx) => {
    const field = container.querySelector(`[data-field-col="${colIdx}"]`);
    if (!field) return;
    renderFieldValidation(field, results);
  });
  attachInlineValidationClearing(container);
}

/**
 * @function revealFieldAncestors
 * @description Walks up from a field element to the form container, expanding any
 * collapsed accordion containers and activating any inactive tabsheet panels along
 * the way so the field becomes visible. Mirrors the toggle logic in
 * `initContainerInteractions` but applies it directly (deterministic, no clicks).
 * @param {HTMLElement} container - The form container (walk stops here).
 * @param {HTMLElement} field - The field element to reveal.
 */
export function revealFieldAncestors(container, field) {
  if (!container || !field) return;
  let node = field;
  while (node && node !== container && node !== document.body) {
    if (node.classList && node.classList.contains('att-accordion-container') && node.classList.contains('collapsed')) {
      const header = node.querySelector(':scope > .att-accordion-header');
      const body = node.querySelector(':scope > .att-accordion-body');
      const arrow = header ? header.querySelector('.att-accordion-arrow') : null;
      node.classList.remove('collapsed');
      node.classList.add('expanded');
      if (header) header.setAttribute('aria-expanded', 'true');
      if (body) body.style.display = '';
      if (arrow) arrow.textContent = '▼';
    }
    if (node.classList && node.classList.contains('att-tabsheet-panel') && !node.classList.contains('active')) {
      const idx = node.getAttribute('data-tab-index');
      const tabsheet = node.closest('.att-tabsheet-container');
      if (tabsheet) {
        const panelsWrap = tabsheet.querySelector(':scope > .att-tabsheet-panels');
        const tablist = tabsheet.querySelector(':scope > .att-tabsheet-tabs');
        if (panelsWrap) {
          panelsWrap.querySelectorAll(':scope > .att-tabsheet-panel').forEach((p) => {
            p.classList.toggle('active', p.getAttribute('data-tab-index') === idx);
          });
        }
        if (tablist) {
          tablist.querySelectorAll(':scope > .att-tabsheet-tab').forEach((t2) => {
            t2.classList.toggle('active', t2.getAttribute('data-tab-index') === idx);
          });
        }
      }
    }
    node = node.parentElement;
  }
}

/**
 * @function scrollFirstErrorIntoView
 * @description After inline validations are rendered, finds the first field marked
 * with an error, reveals any collapsed accordion / inactive tab that hides it, then
 * scrolls it into view and focuses its first editable control. Used by save flows so
 * a failed save jumps the user straight to the problem field on long forms.
 * @param {HTMLElement} container - The form container.
 */
export function scrollFirstErrorIntoView(container) {
  if (!container) return;
  // Prefer a field-level error so the user lands on the exact offending input.
  // When no field is flagged (e.g. import rows that fail for row-level reasons
  // like uniqueness/cross-field checks, where no single column is to blame),
  // fall back to the first row-level error marker so the user still gets pointed
  // at the failing row instead of being left with no guidance.
  const field = container.querySelector('.row-field-validation-error')
    || container.querySelector('.row-level-validation-error');
  if (!field) return;
  revealFieldAncestors(container, field);
  const focusAndScroll = () => {
    try {
      field.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (_) {
      try { field.scrollIntoView(); } catch (_e) {}
    }
    const focusable = field.querySelector(
      'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [contenteditable="true"]'
    );
    if (focusable && typeof focusable.focus === 'function') {
      try { focusable.focus({ preventScroll: true }); } catch (_) { try { focusable.focus(); } catch (_e) {} }
    }
  };
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(focusAndScroll);
  } else {
    focusAndScroll();
  }
}

/**
 * Deeply clones an editable row or cell value, preserving browser-native immutable
 * payloads (Blob, File, DOM Nodes) by reference and handling circular references.
 */
export function cloneEditValue(value, seen = new WeakMap()) {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);
  if (value instanceof Date) return new Date(value.getTime());
  if (value instanceof Map) {
    const copy = new Map();
    seen.set(value, copy);
    value.forEach((v, k) => copy.set(cloneEditValue(k, seen), cloneEditValue(v, seen)));
    return copy;
  }
  if (value instanceof Set) {
    const copy = new Set();
    seen.set(value, copy);
    value.forEach((v) => copy.add(cloneEditValue(v, seen)));
    return copy;
  }
  if (value instanceof RegExp) return new RegExp(value.source, value.flags);
  if (typeof Blob !== 'undefined' && value instanceof Blob) return value;
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return value.slice ? value.slice() : value;
  if (typeof Node !== 'undefined' && value instanceof Node) return value;
  const copy = Array.isArray(value) ? [] : Object.create(Object.getPrototypeOf(value));
  seen.set(value, copy);
  Object.keys(value).forEach((key) => { copy[key] = cloneEditValue(value[key], seen); });
  return copy;
}

function isRelationObjectLike(v) {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v) && v.columns && Array.isArray(v.items));
}

/**
 * Deep structural equality for dirty-checking editable rows and sub-relations.
 * For sub-relation objects, compares user-visible data (name, columns, items, options)
 * while ignoring ephemeral runtime metadata added on mount (uiState, empty log/template_items).
 */
export function editValuesEqual(a, b, seen = new WeakMap()) {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (a instanceof Date || b instanceof Date) return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const paired = seen.get(a);
  if (paired === b) return true;
  if (paired) return false;
  seen.set(a, b);
  if (isRelationObjectLike(a) && isRelationObjectLike(b)) {
    return editValuesEqual(a.name ?? null, b.name ?? null, seen) &&
      editValuesEqual(a.columns, b.columns, seen) &&
      editValuesEqual(a.items, b.items, seen) &&
      editValuesEqual(a.options || {}, b.options || {}, seen);
  }
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  return aKeys.length === bKeys.length &&
    aKeys.every((key) => Object.prototype.hasOwnProperty.call(b, key) && editValuesEqual(a[key], b[key], seen));
}

/**
 * Unregisters and cleans up all nested relation instances mounted inside `rootContainer`.
 * Prevents memory/registry leaks when re-rendering panels, paginating, discarding, or closing dialogs.
 */
export function cleanupNestedRelationInstances(rootContainer) {
  if (!rootContainer) return;
  const uids = new Set();
  if (rootContainer.dataset?.relationUid) uids.add(rootContainer.dataset.relationUid);
  if (rootContainer._relationInstance?.uid) uids.add(rootContainer._relationInstance.uid);
  if (typeof rootContainer.querySelectorAll === 'function') {
    rootContainer.querySelectorAll('[data-relation-uid], .relation-instance, .row-field-relation-container').forEach((node) => {
      if (node.dataset?.relationUid) uids.add(node.dataset.relationUid);
      if (node._relationInstance?.uid) uids.add(node._relationInstance.uid);
      if (node._relationEditorEntry?.instanceState?.uid) uids.add(node._relationEditorEntry.instanceState.uid);
      delete node._relationInstance;
      delete node._relationEditorEntry;
    });
  }
  if (relationInstances && typeof relationInstances.forEach === 'function') {
    relationInstances.forEach((inst, uid) => {
      if (inst?.container && (inst.container === rootContainer || rootContainer.contains?.(inst.container))) {
        uids.add(uid);
      }
    });
  }
  uids.forEach((uid) => {
    relationInstances.delete(uid);
    unregisterRelation(uid);
  });
}

function parseNestedInlineCellInput(inst, input, colIdx) {
  const type = inst.columnTypes?.[colIdx] || 'string';
  const att = inst.columnAtts?.[colIdx] || null;
  if (type === 'boolean') {
    if (input.indeterminate) return { value: null };
    return { value: !!input.checked };
  }
  if (type === 'int') {
    const raw = String(input.value ?? '').trim();
    if (raw === '') return { value: null };
    const normalized = normalizeNumberStr(raw);
    const num = normalized === null ? NaN : Number(normalized);
    if (!Number.isFinite(num)) return { error: formatValidationError('value_parse_error', getNumberConfig(att)), rawValue: raw };
    if (!Number.isInteger(num)) return { error: formatValidationError('value_not_integer', getNumberConfig(att)), rawValue: raw };
    return { value: num };
  }
  if (type === 'float' || type === 'range') {
    const raw = String(input.value ?? '').trim();
    if (raw === '') return { value: null };
    const normalized = normalizeNumberStr(raw);
    const num = normalized === null ? NaN : Number(normalized);
    if (!Number.isFinite(num)) return { error: formatValidationError('value_parse_error', getNumberConfig(att)), rawValue: raw };
    return { value: num };
  }
  if (type === 'number') {
    const raw = String(input.value ?? '').trim();
    if (raw === '') return { value: null };
    const cfg = getNumberConfig(att);
    const parsed = parseNumberInput(raw, cfg);
    if (!parsed || parsed.value === null) {
      return { error: formatValidationError('value_parse_error', cfg), rawValue: raw };
    }
    return { value: parsed };
  }
  if (type === 'datetime') {
    return { value: String(input.value ?? '').replace('T', ' ') };
  }
  if (type === 'select' || type === 'radio') {
    return { value: input.value || null };
  }
  return { value: input.value };
}

/**
 * Finalizes any active in-focus editor inside `rootContainer` and flushes all inline table inputs
 * of mounted nested relation editors into their `instanceState.relation.items`.
 * Returns a Map keyed by `${parentRowKey ?? ''}::${colName}` (or `colName`) containing arrays of
 * inline parse error descriptors `{ subRowIdx, subColIdx, message, input }`.
 */
export function flushActiveEditors(rootContainer, relationEditors = null) {
  const parseErrorsByEditor = new Map();
  if (!rootContainer) return parseErrorsByEditor;

  const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
  if (activeEl && activeEl !== document.body && rootContainer.contains?.(activeEl)) {
    const isNavControl = Boolean(
      activeEl.matches?.('.mp-input, .mp-panel-count') ||
      activeEl.closest?.('.multi-panel-nav')
    );
    if (!isNavControl && activeEl.matches?.('input, textarea, select')) {
      try {
        activeEl.dispatchEvent(new Event('change', { bubbles: true }));
      } catch (_) {}
      try {
        if (typeof activeEl.blur === 'function') activeEl.blur();
      } catch (_) {}
    }
  }

  const editors = [];
  if (relationEditors && typeof relationEditors.forEach === 'function') {
    relationEditors.forEach((entry, key) => {
      if (entry) editors.push({ key, entry });
    });
  } else if (typeof rootContainer.querySelectorAll === 'function') {
    rootContainer.querySelectorAll('.row-field-relation-container').forEach((relEl) => {
      const entry = relEl._relationEditorEntry || (relEl._relationInstance ? {
        colIdx: Number.parseInt(relEl.dataset.col, 10),
        colName: relEl.dataset.colName || '',
        parentRowKey: relEl.dataset.parentRowKey || null,
        container: relEl,
        instanceState: relEl._relationInstance,
      } : null);
      if (entry) {
        const key = entry.parentRowKey != null ? `${entry.parentRowKey}::${entry.colName}` : entry.colName;
        editors.push({ key, entry });
      }
    });
  }

  editors.forEach(({ key, entry }) => {
    const inst = entry.instanceState || entry.container?._relationInstance;
    if (!inst || !inst.relation || !Array.isArray(inst.relation.items)) return;
    const host = entry.container || inst.container;
    if (!host || typeof host.querySelectorAll !== 'function') return;
    const editorErrors = [];
    host.querySelectorAll('.relation-input, .relation-textarea, .relation-select').forEach((input) => {
      const rIdx = Number.parseInt(input.dataset.row, 10);
      const cIdx = Number.parseInt(input.dataset.col, 10);
      if (!Number.isInteger(rIdx) || !Number.isInteger(cIdx)) return;
      if (!inst.relation.items[rIdx]) return;
      const parsed = parseNestedInlineCellInput(inst, input, cIdx);
      if (parsed.error) {
        editorErrors.push({ subRowIdx: rIdx, subColIdx: cIdx, message: parsed.error, input });
      } else {
        inst.relation.items[rIdx][cIdx] = parsed.value;
      }
    });
    if (editorErrors.length > 0) {
      parseErrorsByEditor.set(key, editorErrors);
    }
  });

  return parseErrorsByEditor;
}

function resolveSubRelationColumns(columns) {
  if (_deps.resolveAttColumns) return _deps.resolveAttColumns(columns || {});
  const names = Object.keys(columns || {});
  const types = names.map((name) => {
    const col = columns[name];
    if (typeof col === 'string') return col;
    if (col && Array.isArray(col.attribute_kind)) return col.attribute_kind[0] || 'string';
    return (col && (col.attribute_kind || col.type)) || 'string';
  });
  const atts = names.map((name) => (typeof columns[name] === 'object' ? columns[name] : null));
  return { names, types, atts };
}

/**
 * Validates every row of a nested sub-relation (and merges any inline parse errors).
 * Returns an array of `{ subRowIdx, subColIdx, message }` error descriptors.
 */
export function validateSubRelationData(subRel, { parseErrors = [] } = {}) {
  const results = [];
  const seen = new Set();
  parseErrors.forEach((err) => {
    const k = `${err.subRowIdx}:${err.subColIdx}:${err.message}`;
    seen.add(k);
    results.push({ subRowIdx: err.subRowIdx, subColIdx: err.subColIdx, message: err.message });
  });
  if (!subRel || !subRel.columns || !Array.isArray(subRel.items)) return results;
  const resolved = resolveSubRelationColumns(subRel.columns);
  const subState = {
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    options: subRel.options || {},
    rel_options: subRel.rel_options || {},
    relation: subRel,
  };
  for (let rIdx = 0; rIdx < subRel.items.length; rIdx++) {
    const row = subRel.items[rIdx];
    const vr = evaluateRow(subState, row, {
      excludeRowIdx: rIdx,
      getAtt: (s, c) => s.columnAtts?.[c] || null,
      getLabel: (s, c) => s.columnNames?.[c] || String(c),
    });
    vr.errors.forEach((error) => {
      const subColIdx = Number.isInteger(error.colIdx) ? error.colIdx : -1;
      const k = `${rIdx}:${subColIdx}:${error.message}`;
      if (!seen.has(k)) {
        seen.add(k);
        results.push({ subRowIdx: rIdx, subColIdx, message: error.message });
      }
    });
  }
  return results;
}

/**
 * Shows a 3-button modal dialog when closing an editor with unsaved changes:
 * "Guardar" (Save), "Descartar" (Discard), or "Continuar" (Continue editing).
 */
export function showUnsavedChangesDialog({ onSave, onDiscard, onContinue } = {}) {
  document.querySelectorAll('[data-testid="unsaved-changes-overlay"]').forEach((el) => el.remove());
  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay';
  overlay.setAttribute('data-testid', 'unsaved-changes-overlay');

  const dialog = document.createElement('div');
  dialog.className = 'confirm-dialog';

  const msg = document.createElement('p');
  msg.className = 'confirm-dialog-message';
  msg.textContent = t('relation.dialog.unsaved_changes_msg');
  dialog.appendChild(msg);

  const btnRow = document.createElement('div');
  btnRow.className = 'confirm-dialog-buttons';
  btnRow.style.flexWrap = 'wrap';

  const dismiss = () => {
    document.removeEventListener('keydown', onKeyDown);
    overlay.remove();
  };
  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      dismiss();
      if (onContinue) onContinue();
    }
  };

  const mkBtn = (cls, label, testid, handler) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = label;
    b.setAttribute('data-testid', testid);
    b.addEventListener('click', () => {
      dismiss();
      if (handler) handler();
    });
    return b;
  };

  const continueBtn = mkBtn('btn btn-outline', t('relation.dialog.unsaved_continue'), 'button-unsaved-continue', onContinue);
  const discardBtn = mkBtn('btn btn-danger', t('relation.dialog.unsaved_discard'), 'button-unsaved-discard', onDiscard);
  const saveBtn = mkBtn('btn btn-primary', t('relation.dialog.unsaved_save'), 'button-unsaved-save', onSave);

  btnRow.append(continueBtn, discardBtn, saveBtn);
  dialog.appendChild(btnRow);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
  document.addEventListener('keydown', onKeyDown);
  try { saveBtn.focus(); } catch (_) {}
  return overlay;
}

/** @function showConfirmDialog @description Shows a modal confirmation dialog with message and callback. */
function showConfirmDialog(message, onConfirm, options) {
  if (_deps.showConfirmDialog) _deps.showConfirmDialog(message, onConfirm, options);
}

/** @function closeAllMenus @description Closes all open context/dropdown menus. */
function closeAllMenus() {
  if (_deps.closeAllMenus) _deps.closeAllMenus();
}

/** @function closeChildDialogs @description Closes any child dialogs (palette, named colors, etc.) that may be open. */
function closeChildDialogs() {
  if (_deps.closeChildDialogs) _deps.closeChildDialogs();
}

/** @function isCardinalityMaxReached @description Checks if the relation has reached its maximum allowed number of records. */
function isCardinalityMaxReached(st) {
  return _deps.isCardinalityMaxReached ? _deps.isCardinalityMaxReached(st) : false;
}

/** @function initRelationInstance @description Creates and initializes a new relation builder instance inside a container. Used for nested/association/pointer relations. */
function initRelationInstance(container, data, options) {
  if (_deps.initRelationInstance) return _deps.initRelationInstance(container, data, options);
  return null;
}

/** @function createEditInputHtml @description Generates the HTML string for an editable input field based on column type. */
function createEditInputHtml(type, value, colIdx, st) {
  return _deps.createEditInputHtml ? _deps.createEditInputHtml(type, value, colIdx, st) : '';
}

/** @function createInputForType @description Creates a DOM element for a specific type's input (guid, ulid, fid, credit_card, etc.). */
function createInputForType(type, value, rowIdx, colIdx, editable, st, presentationOpts = null, editorContext = null) {
  if (_deps.createInputForType) return _deps.createInputForType(type, value, rowIdx, colIdx, editable, st, presentationOpts, editorContext);
  return document.createElement('span');
}

const BOOLEAN_TRUE_TOKENS = new Set(['true', '1', 'yes', 'sim', 'verdadeiro', 'oui', 'sí', 'si', 'ja', 'v']);
const BOOLEAN_FALSE_TOKENS = new Set(['false', '0', 'no', 'não', 'nao', 'falso', 'non', 'nein', 'f']);

function stripHtmlText(html) {
  return String(html ?? '').replace(/<[^>]*>/g, '').trim();
}

function findEntityIdColIdx(entityJson) {
  if (!entityJson || !entityJson.columns) return -1;
  const colNames = Object.keys(entityJson.columns);
  return colNames.findIndex((name) => {
    const colDef = entityJson.columns[name];
    return colDef === 'id' ||
      (colDef && typeof colDef === 'object' && (colDef.kind === 'id' ||
        (Array.isArray(colDef.attribute_kind) && colDef.attribute_kind.includes('id'))));
  });
}

function resolveAssociationFromText(att, rawText, getAllEntitiesFn) {
  const trimmed = String(rawText ?? '').trim();
  if (!trimmed) return { value: createEmptyAssociationRelation() };
  const config = getAssociationConfig(att);
  const counterparts = (config && Array.isArray(config.counterparts)) ? config.counterparts : [];
  const all = typeof getAllEntitiesFn === 'function' ? (getAllEntitiesFn() || {}) : {};
  const matches = [];
  const seen = new Set();
  const normalizedTarget = trimmed.toLowerCase();

  for (const cp of counterparts) {
    const cpName = typeof cp === 'string' ? cp : (cp && cp.counterpart_entity);
    if (!cpName) continue;
    const cpJson = all[cpName];
    if (!cpJson || !cpJson.columns || !Array.isArray(cpJson.items)) continue;
    const cpColNames = Object.keys(cpJson.columns);
    const idIdx = findEntityIdColIdx(cpJson);
    if (idIdx < 0) continue;
    const displayAtts = (cp && typeof cp === 'object' && Array.isArray(cp.counterpart_display_atts))
      ? cp.counterpart_display_atts
      : [];

    for (const row of cpJson.items) {
      const id = row[idIdx];
      if (id == null || String(id) === '') continue;
      const idStr = String(id);
      const dedupeKey = cpName + '\u0000' + idStr;
      if (seen.has(dedupeKey)) continue;

      let label = '';
      if (displayAtts.length > 0) {
        label = displayAtts.map((name) => {
          const idx = cpColNames.indexOf(name);
          return idx >= 0 && row[idx] != null ? String(row[idx]) : '';
        }).filter(Boolean).join('; ');
      }

      const idMatched = idStr === trimmed ||
        ('#' + idStr) === trimmed ||
        (cpName + ' #' + idStr).toLowerCase() === normalizedTarget;
      const labelMatched = label !== '' && label.toLowerCase() === normalizedTarget;

      if (idMatched || labelMatched) {
        seen.add(dedupeKey);
        matches.push({ cpName, idStr });
      }
    }
  }

  if (matches.length !== 1) {
    return { error: t('relation.spreadsheet.paste_unresolved_association') || 'Unresolved association' };
  }

  const assocRelation = createEmptyAssociationRelation();
  const newId = getNextAssociationId(assocRelation);
  assocRelation.items.push([newId, matches[0].cpName, matches[0].idStr]);
  return { value: assocRelation };
}

/**
 * Shared typed value converter for spreadsheet inline editing and transactional
 * clipboard paste. Parses and validates raw text according to the column's
 * declared type, attribute config, options, and association counterparts.
 *
 * @param {Object} st - Relation state.
 * @param {number} colIdx - Column index.
 * @param {*} raw - Raw input string or typed value.
 * @param {Object} [opts] - Optional overrides (`getAllEntities`, `badInput`).
 * @returns {{ value: * } | { error: string }}
 */
export function parseSpreadsheetCellValue(st, colIdx, raw, opts = {}) {
  const type = st.columnTypes[colIdx];
  const att = getAtt(st, colIdx);
  const colName = st.columnNames ? st.columnNames[colIdx] : null;

  if (type === 'relation' && isAssociationAtt(att)) {
    const getAllEntitiesFn = opts.getAllEntities || _deps.getAllEntities ||
      (() => (typeof window !== 'undefined' && window.all_entities ? window.all_entities : {}));
    return resolveAssociationFromText(att, raw, getAllEntitiesFn);
  }

  if (type === 'boolean') {
    if (typeof raw === 'boolean') return { value: raw };
    const trimmed = String(raw ?? '').trim().toLowerCase();
    if (!trimmed) return { value: null };
    if (BOOLEAN_TRUE_TOKENS.has(trimmed)) return { value: true };
    if (BOOLEAN_FALSE_TOKENS.has(trimmed)) return { value: false };
    return { error: t('relation.spreadsheet.invalid_value') || 'Invalid value' };
  }

  if (type === 'select' || type === 'radio') {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) return { value: type === 'radio' ? null : '' };
    const colOptions = colName ? getColumnOptions(st, colName) : {};
    const keys = colOptions && typeof colOptions === 'object' ? Object.keys(colOptions) : [];
    if (!keys.length) return { value: trimmed };
    if (Object.prototype.hasOwnProperty.call(colOptions, trimmed)) return { value: trimmed };
    const lower = trimmed.toLowerCase();
    const matchedKeys = keys.filter((k) => {
      const display = stripHtmlText(colOptions[k]);
      return k.toLowerCase() === lower || (display !== '' && display.toLowerCase() === lower);
    });
    if (matchedKeys.length === 1) return { value: matchedKeys[0] };
    return { error: t('relation.spreadsheet.invalid_value') || 'Invalid value' };
  }

  if (type === 'number' || isNumberAttColumn(colIdx, st)) {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) return { value: null };
    const cfg = getNumberConfig(att);
    const parsed = parseNumberInput(trimmed, cfg);
    if (parsed.value === null) return { error: formatValidationError('value_parse_error', cfg) };
    const errors = validateNumberValue(parsed, cfg);
    if (errors.length) return { error: errors.map((e) => formatValidationError(e, cfg)).join(', ') };
    return { value: parsed };
  }

  if (type === 'int' || type === 'integer' || type === 'float' || type === 'range') {
    if (opts.badInput) {
      return { error: formatValidationError('value_parse_error', getNumberConfig(att)) };
    }
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) return { value: null };
    const normalized = normalizeNumberStr(trimmed);
    if (normalized === null) {
      return { error: formatValidationError('value_parse_error', getNumberConfig(att)) };
    }
    const value = Number(normalized);
    if (!Number.isFinite(value)) {
      return { error: formatValidationError('value_parse_error', getNumberConfig(att)) };
    }
    if ((type === 'int' || type === 'integer') && !Number.isInteger(value)) {
      return { error: formatValidationError('value_not_integer', getNumberConfig(att)) };
    }
    return { value };
  }

  if (type === 'isbn') {
    const cleaned = String(raw ?? '').replace(/[-\s]/g, '');
    return { value: cleaned || null };
  }

  if (type === 'guid' || type === 'ulid' || type === 'fid') {
    return { value: String(raw ?? '') };
  }

  if (type === 'date' || type === 'datetime' || type === 'time') {
    const str = String(raw ?? '').trim();
    if (opts.badInput || (str && !isValidNativeDateValue(type, str))) {
      return { error: t('relation.spreadsheet.invalid_date') || 'Invalid date' };
    }
    return { value: str };
  }

  return { value: String(raw ?? '') };
}

/**
 * Builds the same type-specific editor used by the record form, but binds
 * association/date controls to an isolated row draft. The returned reader uses
 * the form's parsers and preserves its stored value shapes.
 */
export function createSpreadsheetCellEditor(st, rowIdx, colIdx, draftRow) {
  const type = st.columnTypes[colIdx];
  const att = getAtt(st, colIdx);
  let dateValue = draftRow[colIdx];
  const context = {
    rowRef: draftRow,
    onValueChange: (value) => { dateValue = value; draftRow[colIdx] = value; }
  };
  const wrapper = _deps.createInputForType
    ? _deps.createInputForType(type, draftRow[colIdx], rowIdx, colIdx, true, st, null, context)
    : null;
  if (!wrapper) return { element: null, read: () => ({ error: 'No editor available' }) };
  wrapper.classList?.add('ss-inline-editor');
  if (type === 'int' || type === 'integer' || type === 'float') {
    const numInput = wrapper.querySelector('input[type="number"]');
    if (numInput) {
      numInput.type = 'text';
      numInput.inputMode = (type === 'int' || type === 'integer') ? 'numeric' : 'decimal';
    }
  }

  const read = () => {
    if (type === 'relation' && isAssociationAtt(att)) return { value: draftRow[colIdx] };
    if (isAttDateColumn(colIdx, st) && type === 'date') {
      if (dateValue && typeof dateValue === 'object' && !Number.isFinite(Number(dateValue.numeric))) {
        return { error: t('relation.spreadsheet.invalid_date') || 'Invalid date' };
      }
      if (typeof dateValue === 'number' && !Number.isFinite(dateValue)) {
        return { error: t('relation.spreadsheet.invalid_date') || 'Invalid date' };
      }
      return { value: dateValue };
    }

    const code = wrapper.querySelector('.code-editor-form');
    if (code?._getCodeValue) return { value: code._getCodeValue() };
    const card = wrapper.querySelector('.credit-card-form');
    if (card?._getCreditCardValue) return { value: card._getCreditCardValue() };
    const bank = wrapper.querySelector('.bank-account-form');
    if (bank?._getBankAccountValue) return { value: bank._getBankAccountValue() };
    const regex = wrapper.querySelector('.regex-form');
    if (regex?._getRegexValue) return { value: regex._getRegexValue() };

    const input = wrapper.querySelector('input,select,textarea');
    if (!input) return { value: draftRow[colIdx] };
    if (type === 'boolean') return { value: !!input.checked };
    if (type === 'radio') {
      const checked = wrapper.querySelector('input[type="radio"]:checked');
      return { value: checked ? checked.value : null };
    }

    if (type === 'number' || isNumberAttColumn(colIdx, st)) {
      const control = wrapper.querySelector('.number-input') || input;
      return parseSpreadsheetCellValue(st, colIdx, control.value);
    }

    if (type === 'int' || type === 'integer' || type === 'float' || type === 'range') {
      const control = wrapper.querySelector('.range-number') || input;
      return parseSpreadsheetCellValue(st, colIdx, control.value, { badInput: !!control.validity?.badInput });
    }

    if (type === 'date' || type === 'datetime' || type === 'time') {
      return parseSpreadsheetCellValue(st, colIdx, input.value, { badInput: !!input.validity?.badInput });
    }

    return parseSpreadsheetCellValue(st, colIdx, input.value);
  };

  return { element: wrapper, read };
}

function isValidNativeDateValue(type, value) {
  if (type === 'time') {
    return /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?$/.test(value);
  }
  const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
  const datePart = type === 'date' ? value : value.slice(0, 10);
  const match = datePart.match(datePattern);
  if (!match) return false;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return false;
  if (type === 'date') return true;
  const dateTime = value.match(/^(\d{4}-\d{2}-\d{2})T((?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?)$/);
  return !!dateTime && dateTime[1] === datePart;
}

/** @function buildMultiInput @description Builds a multi-value input widget (add/remove items of a base type). */
function buildMultiInput(values, baseType, editable, onChange) {
  if (_deps.buildMultiInput) return _deps.buildMultiInput(values, baseType, editable, onChange);
  return document.createElement('div');
}

/** @function buildAssociationCell @description Builds the DOM element for an association cell (single-cardinality mode). */
function buildAssociationCell(value, rowIdx, colIdx, editable, st, rowRef) {
  if (_deps.buildAssociationCell) return _deps.buildAssociationCell(value, rowIdx, colIdx, editable, st, rowRef);
  return document.createElement('span');
}

/** @function buildPointerCell @description Builds the DOM element for a pointer cell (single-cardinality mode). */
function buildPointerCell(value, rowIdx, colIdx, editable, st, rowRef) {
  if (_deps.buildPointerCell) return _deps.buildPointerCell(value, rowIdx, colIdx, editable, st, rowRef);
  return document.createElement('span');
}

/** @function createEmptyPointerRelation @description Creates an empty relation structure for pointer attributes. */
function createEmptyPointerRelation() {
  if (_deps.createEmptyPointerRelation) return _deps.createEmptyPointerRelation();
  return { pot: 'relation', columns: {}, items: [], options: {}, rel_options: {} };
}

/** @function getColumnOptions @description Retrieves the options map (select/radio values) for a named column. */
function getColumnOptions(st, colName) {
  return _deps.getColumnOptions ? _deps.getColumnOptions(st, colName) : {};
}

/** @function isMultiBehavior @description Checks if a column type+attribute combination uses multi-value behavior (e.g., multi_string). */
function isMultiBehavior(type, att) {
  return _deps.isMultiBehavior ? _deps.isMultiBehavior(type, att) : false;
}

/** @function getMultiBaseType @description Extracts the base type from a multi-type (e.g., 'multi_string' → 'string'). */
function getMultiBaseType(type) {
  return _deps.getMultiBaseType ? _deps.getMultiBaseType(type) : type;
}

/** @function isAttDateColumn @description Checks if a column index corresponds to a calendar-based date attribute. */
function isAttDateColumn(colIdx, st) {
  return _deps.isAttDateColumn ? _deps.isAttDateColumn(colIdx, st) : false;
}

/** @function getAttDateNumeric @description Converts a date value to its numeric (Julian day) representation. */
function getAttDateNumeric(val) {
  return _deps.getAttDateNumeric ? _deps.getAttDateNumeric(val) : null;
}

/** @function numericToGregorianDisplay @description Converts a numeric Julian day to a human-readable Gregorian date string. */
function numericToGregorianDisplay(numeric) {
  return _deps.numericToGregorianDisplay ? _deps.numericToGregorianDisplay(numeric) : '';
}

/** @function getColumnDateConfig @description Returns the calendar/date configuration for a date column. */
function getColumnDateConfig(colIdx, st) {
  return _deps.getColumnDateConfig ? _deps.getColumnDateConfig(colIdx, st) : null;
}

/** @function buildCalendarDateInput @description Builds an interactive calendar date input widget. */
function buildCalendarDateInput(value, dateCfg, editable, onChange) {
  if (_deps.buildCalendarDateInput) return _deps.buildCalendarDateInput(value, dateCfg, editable, onChange);
  return document.createElement('span');
}

/** @function getContrastTextColor @description Returns black or white text color for optimal contrast against a given background hex color. */
function getContrastTextColor(hex) {
  return _deps.getContrastTextColor ? _deps.getContrastTextColor(hex) : '#000000';
}

/** @function getWcagContrastRatio @description Calculates the WCAG contrast ratio between two colors. */
function getWcagContrastRatio(c1, c2) {
  return _deps.getWcagContrastRatio ? _deps.getWcagContrastRatio(c1, c2) : 1;
}

/** @function getNamedColorName @description Returns the named CSS color name for a hex value, or empty string if no match. */
function getNamedColorName(hex) {
  return _deps.getNamedColorName ? _deps.getNamedColorName(hex) : '';
}

/** @function getDetailPanel @description Returns the detail panel DOM element for the given relation state. */
function getDetailPanel(st) {
  return _deps.getDetailPanel ? _deps.getDetailPanel(st) : null;
}

/** @function updateDetailPanelState @description Updates the detail panel visibility state (has-detail CSS class). */
function updateDetailPanelState(st) {
  if (_deps.updateDetailPanelState) _deps.updateDetailPanelState(st);
}

/** @function updateJsonOutput @description Updates the JSON editor textarea with current relation state. */
function updateJsonOutput(st) {
  if (_deps.updateJsonOutput) _deps.updateJsonOutput(st);
}

/** @function outputRelationState @description Outputs the full relation state (triggers persistence/event). */
function outputRelationState(st) {
  if (isTemplateMode(st)) return persistTemplates(st);
  if (_deps.outputRelationState) _deps.outputRelationState(st);
}

/**
 * @function notifyRelationMutated
 * @description Centralized post-commit notification after a relation mutation.
 * Delegates to `_deps.notifyRelationMutated` when wired by the host, falling back
 * to clearing derived caches, re-rendering the active grid, and updating JSON output.
 */
function notifyRelationMutated(st, options = {}) {
  if (_deps.notifyRelationMutated) {
    return _deps.notifyRelationMutated(st, options);
  }
  if (options.clearDerived !== false && _deps.clearDerivedCache) _deps.clearDerivedCache(st);
  if (options.render !== false) renderTable(st);
  if (!isTemplateMode(st)) {
    const textarea = el('.json-section .relation-json', st);
    if (textarea) textarea.value = JSON.stringify(st.relation, null, 2);
    if (_deps.updateJsonOutput) _deps.updateJsonOutput(st);
    else outputRelationState(st);
  } else {
    persistTemplates(st);
  }
}

/** @function initLookupDependencyListeners @description Sets up event listeners for lookup fields that depend on other field values. */
function initLookupDependencyListeners(container, st, row) {
  if (_deps.initLookupDependencyListeners) _deps.initLookupDependencyListeners(container, st, row);
}

/** @function syncCounterpartAssociation @description Synchronizes a bidirectional association — adds/removes the counterpart link in the target entity. */
function syncCounterpartAssociation(counterpartName, counterpartRowId, myEntityName, myRowId, action, counterpartAttName) {
  if (_deps.syncCounterpartAssociation) _deps.syncCounterpartAssociation(counterpartName, counterpartRowId, myEntityName, myRowId, action, counterpartAttName);
}

/** @function initAccordionSelectsInContainer @description Initializes accordion-style select widgets within a container. */
function initAccordionSelectsInContainer(container, st) {
  if (_deps.initAccordionSelectsInContainer) _deps.initAccordionSelectsInContainer(container, st);
}

/** @function initCollectionEditors @description Initializes set/bag/tuple collection editors within a container. */
function initCollectionEditors(container, st, row) {
  if (_deps.initCollectionEditors) _deps.initCollectionEditors(container, st, row);
}

/** @function updateSelectSupplementaryOnSave @description Updates supplementary data for select/radio columns after a row save. */
function updateSelectSupplementaryOnSave(st, row) {
  if (_deps.updateSelectSupplementaryOnSave) _deps.updateSelectSupplementaryOnSave(st, row);
}

/** @function resolveOptionsForDisplay @description Resolves option values for display, handling i18n option labels. */
function resolveOptionsForDisplay(opts) {
  return _deps.resolveOptionsForDisplay ? _deps.resolveOptionsForDisplay(opts) : opts;
}

/**
 * @function showRowOperationsMenu
 * @description Creates and displays a context menu for row operations at the given screen position.
 * Builds menu items dynamically from `st.rel_options.general_line_options`, mapping each option
 * to its action/icon/label via `lineOperationsMap`. Disables actions when cardinality max is reached.
 * Includes multi-row operations (delete selected) when rows are selected.
 * Pattern: Imperative DOM creation + event delegation via `data-action` attributes.
 * Issue: Menu closes via document click listener added with setTimeout(0) — race condition possible
 * if another click fires in the same tick.
 * @param {number} rowIdx - Index of the row that was right-clicked
 * @param {number} x - Screen X coordinate for menu positioning
 * @param {number} y - Screen Y coordinate for menu positioning
 * @param {Object} [st=state] - Relation state object
 */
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
    'Insert Above': { action: 'insert-above', icon: '⬆️', label: t('relation.lineops.insert_above') },
    'Insert Below': { action: 'insert-below', icon: '⬇️', label: t('relation.lineops.insert_below') },
    'New Fast': { action: 'new-fast-row', icon: '➕⚡', label: t('relation.lineops.new_fast') },
    'Delete': { action: 'delete-row', icon: '🗑️', label: t('relation.lineops.delete') },
    'Paper Form': { action: 'paper-form-row', icon: '📄', label: t('relation.lineops.paper_form') },
    'Print': { action: 'print-row', icon: '🖨️', label: t('relation.lineops.print') }
  };
  
  const lineOptions = st.rel_options.general_line_options || DEFAULT_REL_OPTIONS.general_line_options;
  const allowNewFast = canCreateInRelation(st);
  const effectiveLineOptions = [];
  for (const opt of lineOptions) {
    if (opt === 'New Fast' && !allowNewFast) continue;
    effectiveLineOptions.push(opt);
    if (opt === 'New') {
      if (!lineOptions.includes('Insert Above')) effectiveLineOptions.push('Insert Above');
      if (!lineOptions.includes('Insert Below')) effectiveLineOptions.push('Insert Below');
    }
  }
  
  const lineButtonsHtml = effectiveLineOptions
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

/**
 * @function handleRowOperation
 * @description Dispatches a row operation action to the appropriate dialog/handler function.
 * Guards against cardinality-blocked actions before dispatching. Actions include: view-row,
 * edit-row, copy-row, new-row, new-fast-row, delete-row, delete-selected, paper-form-row,
 * print-row, specialize-row.
 * Issue: `delete-selected` uses native `confirm()` instead of `showConfirmDialog` — inconsistent
 * with `showRowDeleteDialog` which uses the custom dialog.
 * @param {Object} st - Relation state object
 * @param {number} rowIdx - Index of the target row
 * @param {string} action - Action identifier (e.g., 'view-row', 'edit-row')
 */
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
    case 'insert-above':
    case 'insert-below': {
      const anchorRow = st.relation && Array.isArray(st.relation.items) ? st.relation.items[rowIdx] : null;
      const anchorId = anchorRow ? getRowId(st, anchorRow) : null;
      startAnchoredInsert(st, {
        anchorId,
        anchorRow,
        side: action === 'insert-above' ? 'above' : 'below',
        mode: 'new'
      });
      break;
    }
    case 'delete-row':
      showRowDeleteDialog(st, rowIdx);
      break;
    case 'delete-selected':
      removeSelectedRows(st, false, {
        renderTable: (_deps.renderTable || _deps.renderSpreadsheet || _deps.renderCardsView) ? renderTable : undefined,
        notifyRelationMutated: _deps.notifyRelationMutated,
        updateJsonOutput: _deps.updateJsonOutput,
        outputRelationState: _deps.outputRelationState,
        clearDerivedCache: _deps.clearDerivedCache,
        showToast: _deps.showToast,
        cascadeDelete: _deps.cascadeDelete,
        cascadeRestore: _deps.cascadeRestore,
      });
      break;
    case 'new-fast-row': {
      if (!canCreateInRelation(st)) return;
      const mode = getNewFastColumnIndices(st).size > 0 ? 'new-fast' : 'new';
      showRowNewDialog(st, -1, mode);
      break;
    }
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

/**
 * @function restoreDeletedRows
 * @description Restores rows captured before a deletion, re-inserting each at its original
 * index (ascending order), recomputing filter/sort indices, re-rendering, and persisting.
 * Used by the "Undo" action on deletion toasts in the single-row and bulk delete flows.
 * When a `cascadeRestoreData` payload is supplied (from an IS-A cascade/detach delete), the
 * affected ancestor/mixin rows are restored too via {@link _deps.cascadeRestore}, so the
 * undo reverses the whole cascade instead of leaving the parent data inconsistent.
 * @param {Object} st - Relation state object
 * @param {Array<{idx:number, row:*}>} removedRows - Rows in ascending original-index order
 * @param {Array<Object>} [cascadeRestoreData] - Restore payload from cascadeDelete (optional)
 */
function restoreDeletedRows(st, removedRows, cascadeRestoreData) {
  const hasCascade = Array.isArray(cascadeRestoreData) && cascadeRestoreData.length > 0;
  if ((!removedRows || removedRows.length === 0) && !hasCascade) return;
  if (removedRows) {
    restoreRowsAt(st.relation.items, removedRows);
  }
  // Reverse any IS-A cascade/detach so the linked ancestor/mixin rows come back too.
  if (hasCascade && _deps.cascadeRestore) {
    _deps.cascadeRestore(cascadeRestoreData);
  }
  setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
  setSortedIndices(st, [...getFilteredIndices(st)]);
  const restoredCount = removedRows ? removedRows.length : 0;
  logOperation(st, { op: 'restore_removed', count: restoredCount });
  renderTable(st);
  outputRelationState(st);
  showToast(tf('relation.toast.records_restored', {count: restoredCount}), 'success');
}

/**
 * @function getNextNegativeId
 * @description Generates the next negative ID for new records. Scans all existing items to find
 * the minimum ID value and returns one less. Negative IDs indicate unsaved/new records.
 * @param {Object} st - Relation state object
 * @returns {number} Next available negative integer ID
 */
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

/**
 * @function isAttVisibleInOperation
 * @description Determines if an attribute should be visible in a specific operation mode.
 * Checks multiple visibility flags in priority order: RBAC hidden → audit fields (hidden in edit modes) →
 * `visible` flag → mode-specific visibility flags (visible_in_view, visible_in_edit, etc.).
 * @param {Object} st - Relation state object
 * @param {number} colIdx - Column index to check
 * @param {string} mode - Operation mode ('view', 'edit', 'new', 'new-fast', 'delete', 'copy', 'multi_*', etc.)
 * @returns {boolean} True if the attribute should be shown in the given mode
 */
export function isAttVisibleInOperation(st, colIdx, mode) {
  const att = getAtt(st, colIdx);
  if (!att) return true;
  if (att._rbac_hidden) return false;
  if (isAuditAtt(att) && ['new', 'new-fast', 'edit', 'multi_edit', 'multi_merge', 'group_edit'].includes(mode)) return false;
  if (att.visible === false) return false;
  const modeMap = {
    'view': 'visible_in_view',
    'list': 'visible_in_list',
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

/**
 * @function isAttIncludedInNewFast
 * @description Determines if an attribute should be included in the "New Fast" form. Only mandatory
 * or recommended attributes are shown in fast-entry mode; when none are flagged,
 * identity and description fields are used as the initial set.
 * @param {Object} st - Relation state object
 * @param {number} colIdx - Column index to check
 * @returns {boolean} True if the attribute is mandatory or recommended
 */
export function isAttIncludedInNewFast(st, colIdx) {
  const indices = getNewFastColumnIndices(st);
  return indices.has(colIdx);
}

const NEW_FAST_EXCLUDED_TYPES = new Set([
  'derived', 'group', 'tabsheet', 'accordion', 'button',
  'created_by', 'last_modified_by', 'created_when', 'last_modified_when',
]);

const NEW_FAST_PLAIN_TEXT_TYPES = new Set(['string', 'text', 'textarea']);

const NEW_FAST_NON_SCALAR_TYPES = new Set([
  'relation', 'association', 'pointer',
  'file', 'media',
  'object', 'bundle', 'i18n',
  'set', 'bag', 'tuple',
  'credit_card', 'bank_account', 'regular_expression', 'code',
  'gps', 'html', 'qr_code',
]);

const EDITABLE_INPUT_SELECTOR =
  'input:not([type="hidden"]):not([disabled]):not([readonly]), ' +
  'textarea:not([disabled]):not([readonly]), ' +
  'select:not([disabled]), ' +
  '[contenteditable="true"]';

function findFirstVisibleFocusable(container, includeButtons = false) {
  if (!container) return null;
  const selector = includeButtons
    ? `${EDITABLE_INPUT_SELECTOR}, button:not([disabled]):not(.btn-close-dialog):not(.btn-close-detail-panel):not(.close-popup):not(.close-panel)`
    : EDITABLE_INPUT_SELECTOR;
  const candidates = container.querySelectorAll(selector);
  for (const el of candidates) {
    if (el.closest('.new-fast-field-hidden')) continue;
    return el;
  }
  return null;
}

function isNewFastColumnEligible(st, colIdx) {
  const type = st.columnTypes?.[colIdx];
  const att = getAtt(st, colIdx);
  if (type === 'id' || !isAttVisibleInOperation(st, colIdx, 'new') || (att && att.readonly)) return false;
  if (isDerivedField(st, colIdx) || NEW_FAST_EXCLUDED_TYPES.has(type)) return false;
  if (att && isAuditAtt(att)) return false;
  if (type === 'lookup' && (!isLookupAtt(att) || !getLookupConfig(att).editable)) return false;
  return true;
}

function isNewFastScalarFallbackEligible(st, colIdx) {
  const type = st.columnTypes?.[colIdx];
  const att = getAtt(st, colIdx);
  if (NEW_FAST_NON_SCALAR_TYPES.has(type)) return false;
  if (String(type || '').startsWith('multi_') || isMultiBehavior(type, att) || Boolean(att && att.multiple === true)) return false;
  return true;
}

function isNonEmptyFieldValue(value) {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim() !== '';
  if (typeof value === 'number') return !Number.isNaN(value);
  if (typeof value === 'boolean') return value === true;
  if (Array.isArray(value)) return value.some(isNonEmptyFieldValue);
  if (typeof value === 'object') {
    if (value.pot === 'relation') return Array.isArray(value.items) && value.items.length > 0;
    return Object.values(value).some(isNonEmptyFieldValue);
  }
  return false;
}

function hasNonEmptyEditableValue(st, row) {
  return (st.columnNames || []).some((_, colIdx) => {
    if (!isNewFastColumnEligible(st, colIdx)) return false;
    return isNonEmptyFieldValue(row[colIdx]);
  });
}

/**
 * Chooses the initial editable fields for New Fast. Explicit mandatory and
 * recommended flags take priority; otherwise common identity/description names;
 * otherwise up to two editable scalar columns (preferring the first eligible
 * plain-text column plus one additional editable scalar). Primitive columns
 * without attribute objects remain eligible.
 */
export function getNewFastColumnIndices(st) {
  const eligible = [];
  const marked = [];
  (st.columnNames || []).forEach((_, colIdx) => {
    if (!isNewFastColumnEligible(st, colIdx)) return;
    const att = getAtt(st, colIdx);
    eligible.push(colIdx);
    if (att && (att.mandatory || isAttributeRecommended(att))) marked.push(colIdx);
  });
  if (marked.length) return new Set(marked);

  const identityOrDescription = /(^|_)(name|title|label|description|identifier|code|key|email)(_|$)/i;
  const heuristic = eligible.filter((colIdx) => {
    const name = String(st.columnNames[colIdx] || '').replace(/([a-z0-9])([A-Z])/g, '$1_$2');
    return identityOrDescription.test(name);
  });
  if (heuristic.length) return new Set(heuristic);

  const scalarEligible = eligible.filter((colIdx) => isNewFastScalarFallbackEligible(st, colIdx));
  if (!scalarEligible.length) return new Set();

  const firstPlainText = scalarEligible.find((colIdx) => NEW_FAST_PLAIN_TEXT_TYPES.has(st.columnTypes?.[colIdx]));
  if (firstPlainText !== undefined) {
    const extras = scalarEligible.filter((colIdx) => colIdx !== firstPlainText).slice(0, 1);
    return new Set([firstPlainText, ...extras]);
  }
  return new Set(scalarEligible.slice(0, 2));
}

function syncNewFastToggleButton(container, expanded) {
  const toggle = container.closest('.detail-panel-content, .nested-relation-dialog')?.querySelector('.toggle-new-fast-fields');
  if (toggle) {
    toggle.textContent = t(expanded ? 'relation.dialog.show_fewer_fields' : 'relation.dialog.show_all_fields');
  }
}

function setNewFastFieldsExpanded(container, st, expanded, options = {}) {
  const selected = expanded ? null : getNewFastColumnIndices(st);
  const fieldNodes = [...container.querySelectorAll('[data-field-col]')];
  const wasHidden = new Set(fieldNodes.filter((node) => node.classList.contains('new-fast-field-hidden')));
  const prevActive = document.activeElement;
  const visibleCols = selected ? new Set(selected) : null;
  if (visibleCols) {
    fieldNodes.forEach((node) => {
      if (!visibleCols.has(Number(node.getAttribute('data-field-col')))) return;
      let parent = node.parentElement;
      while (parent && parent !== container) {
        if (parent.hasAttribute('data-field-col')) visibleCols.add(Number(parent.getAttribute('data-field-col')));
        parent = parent.parentElement;
      }
    });
  }
  fieldNodes.forEach((node) => {
    const colIdx = Number(node.getAttribute('data-field-col'));
    const hide = !!visibleCols && !visibleCols.has(colIdx);
    node.classList.toggle('new-fast-field-hidden', hide);
  });
  container.dataset.newFastExpanded = expanded ? 'true' : 'false';

  const existingNotice = container.querySelector('.new-fast-empty-notice');
  if (!expanded && selected && selected.size === 0) {
    if (!existingNotice) {
      const notice = document.createElement('div');
      notice.className = 'new-fast-empty-notice';
      notice.dataset.testid = 'new-fast-empty-notice';
      notice.setAttribute('role', 'status');
      notice.innerHTML =
        `<p class="new-fast-empty-notice-text">${escapeHtml(t('relation.dialog.new_fast_no_fields'))}</p>` +
        `<button type="button" class="btn btn-outline new-fast-open-full-form" data-testid="button-new-fast-open-full-form">${escapeHtml(t('relation.dialog.open_full_form'))}</button>`;
      notice.querySelector('.new-fast-open-full-form')?.addEventListener('click', () => {
        setNewFastFieldsExpanded(container, st, true, { manageFocus: true });
        syncNewFastToggleButton(container, true);
      });
      container.insertBefore(notice, container.firstChild);
    }
  } else if (existingNotice) {
    existingNotice.remove();
  }

  if (options.manageFocus) {
    if (expanded) {
      let target = null;
      for (const node of fieldNodes) {
        if (!wasHidden.has(node) || node.classList.contains('new-fast-field-hidden')) continue;
        target = findFirstVisibleFocusable(node, false);
        if (target) break;
      }
      if (!target) target = findFirstVisibleFocusable(container, true);
      target?.focus();
    } else if (prevActive && container.contains(prevActive) && prevActive.closest('.new-fast-field-hidden')) {
      findFirstVisibleFocusable(container, true)?.focus();
    }
  }
}

function cloneRowValue(value) {
  if (value === undefined) return undefined;
  try { return structuredClone(value); } catch (_) {
    try { return JSON.parse(JSON.stringify(value)); } catch (_) { return value; }
  }
}

export function getDeclaredUniqueColumnIndices(st, row, additionalRows = []) {
  const indices = new Set();
  const comparisonState = additionalRows.length
    ? { ...st, relation: { ...st.relation, items: [...(st.relation?.items || []), ...additionalRows] } }
    : st;
  (st.columnNames || []).forEach((name, colIdx) => {
    const att = getAtt(st, colIdx);
    if (att?.unique_in_relation && !validateUniqueInRelation(comparisonState, colIdx, row[colIdx], -1)) indices.add(colIdx);
  });
  const keys = st.relation?.rel_options?.unique_candidate_keys;
  if (Array.isArray(keys)) {
    const collided = validateCandidateKeys(comparisonState, row, -1);
    if (collided) {
      const group = keys.find((candidate) => Array.isArray(candidate) && candidate.join(', ') === collided);
      if (group) group.forEach((name) => {
        const idx = st.columnNames.indexOf(name);
        if (idx >= 0) indices.add(idx);
      });
    }
  }
  return indices;
}

/**
 * @function generateSingleFieldHtml
 * @description Generates the HTML for a single form field, handling all attribute types (string, boolean,
 * number, select, radio, textarea, i18n, object, relation, pointer, lookup, file, color, guid, ulid,
 * fid, credit_card, bank_account, etc.). Determines label orientation (top-down vs horizontal),
 * applies prefix/suffix, description, width classes, mandatory/recommended label styling, and
 * multi-kind selector bars. Delegates to `createEditInputHtml` for edit mode or `formatValueForViewDisplay`
 * for view mode. Handles group kind by delegating to `generateGroupContainerHtml`.
 * Pattern: Large type-switch with nested layout branching (top-down vs horizontal).
 * Issue: Contains many repeated HTML patterns for top-down vs horizontal — could be refactored
 * into a layout helper.
 * @param {Object} st - Relation state object
 * @param {Array} row - Row data array
 * @param {number} colIdx - Column index
 * @param {string} mode - Operation mode ('view', 'edit', 'new', etc.)
 * @param {boolean} labelTopDown - Default label orientation
 * @returns {string} HTML string for the field
 */
function generateSingleFieldHtml(st, row, colIdx, mode, labelTopDown, inComposite) {
  const name = st.columnNames[colIdx];
  const type = st.columnTypes[colIdx];
  const value = row[colIdx];
  const att = getAtt(st, colIdx);

  if (type === 'id' && !st.rel_options.show_id) return '';
  if (!isAttVisibleInOperation(st, colIdx, mode)) return '';
  if (mode === 'new-fast' && att && !isAttIncludedInNewFast(st, colIdx) && type !== 'id') return '';

  if (att && Array.isArray(att.attribute_kind)) {
    var activeKind = getActiveKind(att);
    if (isContainerKind(activeKind)) {
      if (activeKind === 'group') {
        return generateGroupContainerHtml(st, row, colIdx, mode, labelTopDown);
      }
      if (activeKind === 'tabsheet') {
        return generateTabsheetContainerHtml(st, row, colIdx, mode, labelTopDown);
      }
      if (activeKind === 'accordion') {
        return generateAccordionContainerHtml(st, row, colIdx, mode, labelTopDown);
      }
    }
  }

  var html = '';
  const displayName = att ? getAttFullName(st, colIdx) : name;
  const labelPrefix = att ? getI18nText(att.label_prefix) : '';
  const labelSuffix = att ? getI18nText(att.label_suffix) : '';
  const showLabel = (att ? att.show_label !== false : true) && !(inComposite && att && att.omit_label_in_composite === true);
  const isEditMode = ['new', 'new-fast', 'edit', 'multi_edit', 'multi_merge', 'group_edit'].includes(mode);
  const labelClasses = [];
  if (isEditMode && att && att.mandatory) labelClasses.push('att-mandatory-label');
  if (isEditMode && isAttributeRecommended(att)) labelClasses.push('att-recommended-label');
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
    const lookupEditable = !isTemplateMode(st) && lookupCfg.editable === true;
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
        html += `<div class="row-field-input-row">`;
        if (lookupEffectiveMode === 'view') {
          html += prefixHtml;
          html += `<span class="row-field-value row-field-value-${resolvedType}">${formatValueForViewDisplay(resolvedValue, resolvedType, st, colIdx)}</span>`;
          html += suffixHtml;
        } else {
          if (prefixHtml) html += prefixHtml;
          html += createEditInputHtml(resolvedType, resolvedValue, colIdx, st);
          if (suffixHtml) html += suffixHtml;
        }
        html += `</div>`;
        html += descriptionHtml;
        html += `</div>`;
      } else {
        html += `<div class="row-field row-field-${resolvedType} row-field-horizontal${attClasses}${widthClass}" data-lookup-col="${colIdx}">`;
        if (showLabel) html += `<div class="row-field-label-wrapper"><label class="row-field-label">${fullLabelHtml}</label></div>`;
        html += `<div class="row-field-value-wrapper">`;
        html += `<div class="row-field-input-row">`;
        if (lookupEffectiveMode === 'view') {
          html += prefixHtml;
          html += `<span class="row-field-value row-field-value-${resolvedType}">${formatValueForViewDisplay(resolvedValue, resolvedType, st, colIdx)}</span>`;
          html += suffixHtml;
        } else {
          if (prefixHtml) html += prefixHtml;
          html += createEditInputHtml(resolvedType, resolvedValue, colIdx, st);
          if (suffixHtml) html += suffixHtml;
        }
        html += `</div>`;
        html += descriptionHtml;
        html += `</div>`;
        html += `</div>`;
      }
    }
  } else if (isDerivedField(st, colIdx)) {
    const rowIdx = st.relation && Array.isArray(st.relation.items) ? st.relation.items.indexOf(row) : -1;
    const resolved = rowIdx >= 0 ? resolveDerivedCell(st, rowIdx, colIdx) : null;
    const resolvedType = (resolved && resolved.type) || (att && att.derived && att.derived.type) || 'string';
    const readonlyReason = t('relation.spreadsheet.readonly_derived');
    const prefixHtml = fieldPrefix ? `<span class="att-prefix">${escapeHtml(fieldPrefix)}</span>` : '';
    const suffixHtml = fieldSuffix ? `<span class="att-suffix">${escapeHtml(fieldSuffix)}</span>` : '';
    let valueHtml = '—';
    if (resolved) {
      if (resolved.error) {
        valueHtml = `<span class="derived-error-value" title="${escapeHtml(String(resolved.error))}">⚠ ${escapeHtml(String(resolved.error))}</span>`;
      } else if (resolved.value !== null && resolved.value !== undefined) {
        valueHtml = formatValueForViewDisplay(resolved.value, resolvedType, st, colIdx);
      }
    }
    if (useTopDown) {
      html += `<div class="row-field row-field-derived row-field-top-down${attClasses}${widthClass}" data-field-col="${colIdx}" data-derived-col="${colIdx}" data-readonly-reason="${escapeHtml(readonlyReason)}">`;
      if (showLabel) html += `<label class="row-field-label">${fullLabelHtml}</label>`;
      html += `<div class="row-field-input-row">`;
      html += prefixHtml;
      html += `<span class="row-field-value row-field-value-derived">${valueHtml}</span>`;
      html += suffixHtml;
      html += `</div>`;
      html += descriptionHtml;
      html += `</div>`;
    } else {
      html += `<div class="row-field row-field-derived row-field-horizontal${attClasses}${widthClass}" data-field-col="${colIdx}" data-derived-col="${colIdx}" data-readonly-reason="${escapeHtml(readonlyReason)}">`;
      if (showLabel) html += `<div class="row-field-label-wrapper"><label class="row-field-label">${fullLabelHtml}</label></div>`;
      html += `<div class="row-field-value-wrapper">`;
      html += `<div class="row-field-input-row">`;
      html += prefixHtml;
      html += `<span class="row-field-value row-field-value-derived">${valueHtml}</span>`;
      html += suffixHtml;
      html += `</div>`;
      html += descriptionHtml;
      html += `</div>`;
      html += `</div>`;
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
      html += `<div class="row-field-input-row">`;
      if (effectiveMode === 'view' || (['edit', 'new', 'new-fast'].includes(effectiveMode) && type === 'id')) {
        html += prefixHtml;
        html += `<span class="row-field-value row-field-value-${type}">${formatValueForViewDisplay(value, type, st, colIdx)}</span>`;
        html += suffixHtml;
      } else {
        if (prefixHtml) html += prefixHtml;
        html += createEditInputHtml(type, value, colIdx, st);
        if (suffixHtml) html += suffixHtml;
      }
      html += `</div>`;
      html += descriptionHtml;
      html += `</div>`;
    } else {
      html += `<div class="row-field row-field-${type} row-field-horizontal${attClasses}${widthClass}">`;
      if (showLabel) html += `<div class="row-field-label-wrapper"><label class="row-field-label">${fullLabelHtml}</label></div>`;
      html += `<div class="row-field-value-wrapper">`;
      html += `<div class="row-field-input-row">`;
      if (effectiveMode === 'view' || (['edit', 'new', 'new-fast'].includes(effectiveMode) && type === 'id')) {
        html += prefixHtml;
        html += `<span class="row-field-value row-field-value-${type}">${formatValueForViewDisplay(value, type, st, colIdx)}</span>`;
        html += suffixHtml;
      } else {
        if (prefixHtml) html += prefixHtml;
        html += createEditInputHtml(type, value, colIdx, st);
        if (suffixHtml) html += suffixHtml;
      }
      html += `</div>`;
      html += descriptionHtml;
      html += `</div>`;
      html += `</div>`;
    }
  }
  if (html && html.indexOf('data-field-col=') === -1) {
    html = html.replace('class="row-field', `data-field-col="${colIdx}" class="row-field`);
  }
  return html;
}

/**
 * @function generateGroupContainerHtml
 * @description Renders a group-kind attribute as a flex container holding its dynamic_items children.
 * Supports nested groups with cycle detection via a visited set. Each member attribute is rendered
 * via `generateSingleFieldHtml` (or recursion for nested groups). Shows an empty message when no
 * items are assigned to the group.
 * Pattern: Recursive rendering with cycle guard (`_visitedGroups` Set).
 * @param {Object} st - Relation state object
 * @param {Array} row - Row data array
 * @param {number} colIdx - Column index of the group attribute
 * @param {string} mode - Operation mode
 * @param {boolean} labelTopDown - Default label orientation
 * @param {Set} [_visitedGroups] - Cycle detection set of visited group column names
 * @returns {string} HTML string for the group container
 */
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

  const itemsHtml = [];
  for (var i = 0; i < dynamicItems.length; i++) {
    var memberIdx = st.columnNames.indexOf(dynamicItems[i]);
    if (memberIdx === -1) continue;
    itemsHtml.push(generateContainerMemberHtml(st, row, memberIdx, mode, labelTopDown, visited));
  }
  return buildCompositeShell({
    label: displayName,
    showLabel: showLabel,
    orientation: orientation,
    itemsHtml: itemsHtml,
    colIdx: colIdx,
    kindClass: 'att-composite-group',
  });
}

/**
 * @function buildCompositeShell
 * @description Shared visual layer for composite attributes (group, bundle). Produces a flex
 * container with an optional composite label and a member-items wrapper laid out horizontally or
 * vertically. The horizontal layout falls back to a column stack on narrow viewports via CSS.
 * Used by both `group` (layout aggregator) and `bundle` (structured data) so the two share one
 * render layer for members, orientation, labels and responsiveness.
 * @param {Object} opts
 * @param {string} opts.label - Composite display label
 * @param {boolean} opts.showLabel - Whether to render the composite label
 * @param {string} opts.orientation - 'horizontal' | 'vertical'
 * @param {string[]} opts.itemsHtml - Pre-rendered member HTML fragments
 * @param {number} [opts.colIdx] - Owning column index (for data-field-col)
 * @param {string} [opts.kindClass] - Extra class identifying the composite kind
 * @param {string} [opts.innerHtml] - Raw inner HTML to use instead of itemsHtml (e.g. an editor placeholder)
 * @returns {string} HTML string for the composite container
 */
function buildCompositeShell(opts) {
  const orientation = opts.orientation === 'vertical' ? 'vertical' : 'horizontal';
  const kindClass = opts.kindClass ? ' ' + opts.kindClass : '';
  const colAttr = (opts.colIdx != null) ? ' data-field-col="' + opts.colIdx + '"' : '';
  var html = '<div class="att-composite att-group-container att-group-' + orientation + kindClass + '"' + colAttr + '>';
  if (opts.showLabel && opts.label) {
    html += '<div class="att-group-label att-composite-label">' + escapeHtml(opts.label) + '</div>';
  }
  html += '<div class="att-group-items att-composite-items att-group-items-' + orientation + '">';
  if (typeof opts.innerHtml === 'string') {
    html += opts.innerHtml;
  } else {
    const items = opts.itemsHtml || [];
    if (items.length === 0) {
      html += '<div class="att-group-empty">' + t('relation.group.empty') + '</div>';
    } else {
      for (var i = 0; i < items.length; i++) {
        html += '<div class="att-group-item att-composite-item">' + items[i] + '</div>';
      }
    }
  }
  html += '</div>';
  html += '</div>';
  return html;
}

/**
 * @function generateContainerMemberHtml
 * @description Renders a single member of a layout container (group/tabsheet/accordion).
 * Dispatches nested container members to their own renderer while threading the shared
 * `visited` set so cycle protection holds across all container kinds. Non-container members
 * are rendered via `generateSingleFieldHtml`.
 * @param {Object} st - Relation state object
 * @param {Array} row - Row data array
 * @param {number} memberIdx - Column index of the member attribute
 * @param {string} mode - Operation mode
 * @param {boolean} labelTopDown - Default label orientation
 * @param {Set} visited - Cycle detection set of visited container column names
 * @returns {string} HTML string for the member
 */
function generateContainerMemberHtml(st, row, memberIdx, mode, labelTopDown, visited) {
  var memberAtt = getAtt(st, memberIdx);
  if (memberAtt && Array.isArray(memberAtt.attribute_kind)) {
    var memberActiveKind = getActiveKind(memberAtt);
    if (memberActiveKind === 'group') {
      return generateGroupContainerHtml(st, row, memberIdx, mode, labelTopDown, visited);
    }
    if (memberActiveKind === 'tabsheet') {
      return generateTabsheetContainerHtml(st, row, memberIdx, mode, labelTopDown, visited);
    }
    if (memberActiveKind === 'accordion') {
      return generateAccordionContainerHtml(st, row, memberIdx, mode, labelTopDown, visited);
    }
  }
  return generateSingleFieldHtml(st, row, memberIdx, mode, labelTopDown, true);
}

/**
 * @function generateTabsheetContainerHtml
 * @description Renders a tabsheet-kind attribute as a tabbed container. Each member attribute
 * (from `tabsheet.dynamic_items`) becomes one tab: the member's display name is the tab title and
 * the member field is the tab body. Only the first tab's body is active initially; switching is
 * wired up by `initContainerInteractions` after the HTML is inserted. Supports nested containers
 * with cycle detection via a shared `visited` set.
 * @param {Object} st - Relation state object
 * @param {Array} row - Row data array
 * @param {number} colIdx - Column index of the tabsheet attribute
 * @param {string} mode - Operation mode
 * @param {boolean} labelTopDown - Default label orientation
 * @param {Set} [_visited] - Cycle detection set of visited container column names
 * @returns {string} HTML string for the tabsheet container
 */
function generateTabsheetContainerHtml(st, row, colIdx, mode, labelTopDown, _visited) {
  var visited = _visited || new Set();
  var colName = st.columnNames[colIdx];
  if (visited.has(colName)) return '';
  visited.add(colName);

  const att = getAtt(st, colIdx);
  if (!att) return '';
  const cfg = att.tabsheet || { position: 'top', dynamic_items: [] };
  const position = cfg.position === 'left' ? 'left' : 'top';
  const dynamicItems = cfg.dynamic_items || [];
  const displayName = getAttFullName(st, colIdx);
  const showLabel = att.show_label !== false;
  const tabsId = 'tabsheet-' + colIdx + '-' + Math.random().toString(36).slice(2, 8);

  var html = '<div class="att-tabsheet-container att-tabsheet-' + position + '" data-tabsheet-id="' + tabsId + '" data-field-col="' + colIdx + '">';
  if (showLabel) {
    html += '<div class="att-tabsheet-label">' + escapeHtml(displayName) + '</div>';
  }
  if (dynamicItems.length === 0) {
    html += '<div class="att-tabsheet-empty">' + (t('relation.tabsheet.empty') || t('relation.group.empty')) + '</div>';
    html += '</div>';
    return html;
  }

  html += '<div class="att-tabsheet-tabs" role="tablist">';
  for (var i = 0; i < dynamicItems.length; i++) {
    var memberIdx = st.columnNames.indexOf(dynamicItems[i]);
    if (memberIdx === -1) continue;
    var tabTitle = getAttFullName(st, memberIdx);
    var activeCls = i === 0 ? ' active' : '';
    html += '<button type="button" class="att-tabsheet-tab' + activeCls + '" role="tab" data-tab-index="' + i + '">' + escapeHtml(tabTitle) + '</button>';
  }
  html += '</div>';

  html += '<div class="att-tabsheet-panels">';
  for (var j = 0; j < dynamicItems.length; j++) {
    var mIdx = st.columnNames.indexOf(dynamicItems[j]);
    if (mIdx === -1) continue;
    var panelActive = j === 0 ? ' active' : '';
    html += '<div class="att-tabsheet-panel' + panelActive + '" role="tabpanel" data-tab-index="' + j + '">';
    html += generateContainerMemberHtml(st, row, mIdx, mode, labelTopDown, visited);
    html += '</div>';
  }
  html += '</div>';
  html += '</div>';
  return html;
}

/**
 * @function generateAccordionContainerHtml
 * @description Renders an accordion-kind attribute as a collapsible panel. The container label is a
 * clickable header that toggles the body holding all member fields (from `accordion.dynamic_items`).
 * The initial collapsed state comes from `accordion.collapsed`. Toggling is wired up by
 * `initContainerInteractions` after the HTML is inserted. Supports nested containers with cycle
 * detection via a shared `visited` set.
 * @param {Object} st - Relation state object
 * @param {Array} row - Row data array
 * @param {number} colIdx - Column index of the accordion attribute
 * @param {string} mode - Operation mode
 * @param {boolean} labelTopDown - Default label orientation
 * @param {Set} [_visited] - Cycle detection set of visited container column names
 * @returns {string} HTML string for the accordion container
 */
function generateAccordionContainerHtml(st, row, colIdx, mode, labelTopDown, _visited) {
  var visited = _visited || new Set();
  var colName = st.columnNames[colIdx];
  if (visited.has(colName)) return '';
  visited.add(colName);

  const att = getAtt(st, colIdx);
  if (!att) return '';
  const cfg = att.accordion || { collapsed: false, dynamic_items: [] };
  const collapsed = cfg.collapsed === true;
  const dynamicItems = cfg.dynamic_items || [];
  const displayName = getAttFullName(st, colIdx);

  var stateCls = collapsed ? ' collapsed' : ' expanded';
  var html = '<div class="att-accordion-container' + stateCls + '" data-field-col="' + colIdx + '">';
  html += '<button type="button" class="att-accordion-header" aria-expanded="' + (collapsed ? 'false' : 'true') + '">';
  html += '<span class="att-accordion-arrow">' + (collapsed ? '▶' : '▼') + '</span>';
  html += '<span class="att-accordion-title">' + escapeHtml(displayName) + '</span>';
  html += '</button>';
  html += '<div class="att-accordion-body"' + (collapsed ? ' style="display:none;"' : '') + '>';
  if (dynamicItems.length === 0) {
    html += '<div class="att-accordion-empty">' + (t('relation.accordion.empty') || t('relation.group.empty')) + '</div>';
  } else {
    for (var i = 0; i < dynamicItems.length; i++) {
      var memberIdx = st.columnNames.indexOf(dynamicItems[i]);
      if (memberIdx === -1) continue;
      html += '<div class="att-accordion-item">';
      html += generateContainerMemberHtml(st, row, memberIdx, mode, labelTopDown, visited);
      html += '</div>';
    }
  }
  html += '</div>';
  html += '</div>';
  return html;
}

/**
 * @function initContainerInteractions
 * @description Wires up interactive behavior for tabsheet and accordion layout containers after
 * their HTML has been inserted into the DOM. Tabsheet tabs switch the active panel; accordion
 * headers toggle their body's visibility. Scoped per-tabsheet so nested tabsheets don't interfere.
 * Idempotent: re-running rebinds via direct property handlers.
 * @param {HTMLElement} container - DOM container holding the rendered form
 */
export function initContainerInteractions(container) {
  if (!container) return;

  container.querySelectorAll('.att-tabsheet-container').forEach(function(tabsheet) {
    var tablist = tabsheet.querySelector(':scope > .att-tabsheet-tabs');
    var panelsWrap = tabsheet.querySelector(':scope > .att-tabsheet-panels');
    if (!tablist || !panelsWrap) return;
    var tabs = tablist.querySelectorAll(':scope > .att-tabsheet-tab');
    var panels = panelsWrap.querySelectorAll(':scope > .att-tabsheet-panel');
    tabs.forEach(function(tab) {
      tab.onclick = function() {
        var idx = tab.getAttribute('data-tab-index');
        tabs.forEach(function(t2) { t2.classList.remove('active'); });
        panels.forEach(function(p) {
          p.classList.toggle('active', p.getAttribute('data-tab-index') === idx);
        });
        tab.classList.add('active');
      };
    });
  });

  container.querySelectorAll('.att-accordion-header').forEach(function(header) {
    header.onclick = function() {
      var acc = header.closest('.att-accordion-container');
      if (!acc) return;
      var body = acc.querySelector(':scope > .att-accordion-body');
      var arrow = header.querySelector('.att-accordion-arrow');
      var collapsed = acc.classList.toggle('collapsed');
      acc.classList.toggle('expanded', !collapsed);
      header.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      if (body) body.style.display = collapsed ? 'none' : '';
      if (arrow) arrow.textContent = collapsed ? '▶' : '▼';
    };
  });
}

/**
 * @function generateRowFormattedContent
 * @description Generates the complete HTML content for a row form (view, edit, new, etc.).
 * Iterates all columns, skipping those with `in_group` (rendered inside their group container instead).
 * Appends audit display lines in view mode. Wraps all fields in a layout container with
 * top-down or horizontal orientation.
 * @param {Object} st - Relation state object
 * @param {Array} row - Row data array
 * @param {string} [mode='view'] - Operation mode
 * @returns {string} Complete HTML string for the row form
 */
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
          var targetActiveKind = getActiveKind(targetAtt);
          if (targetActiveKind === 'group' || targetActiveKind === 'tabsheet' || targetActiveKind === 'accordion') return;
        }
      }
    }

    // Each field tags itself with `data-field-col` (scalar fields in
    // `generateSingleFieldHtml`; group/tabsheet/accordion containers in their
    // own renderers via `buildCompositeShell`/template). Crucially, members
    // nested inside a container are stamped with *their own* column index, so
    // per-attribute UI (DataPot timelines, ShowHide rules, caret injection) can
    // anchor on the nested member rather than the outer container. We must NOT
    // re-stamp here: a string `.replace('class="row-field', …)` over a
    // container's HTML would hit the first nested member instead of the
    // container, giving that member a duplicate `data-field-col` carrying the
    // container's index.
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

/**
 * @function formatValueForViewDisplay
 * @description Formats a cell value for read-only display in view mode. Handles all supported types:
 * i18n (language-keyed entries), object (key-value pairs), collections (set/bag/tuple),
 * multi-value, number, boolean, select/radio (option label resolution), id, date (calendar conversion),
 * int/float/range, html (raw), textarea, password (masked), color (swatch), guid, ulid (with timestamp),
 * fid (with NATO phonetic), credit_card, bank_account, regular_expression, code (with preview),
 * url/email (as links), isbn, file, arrays, and generic strings.
 * Issue: Recursive call for multi-value items passes `null` for st and `-1` for colIdx, which
 * disables att-specific formatting in nested calls.
 * @param {*} value - The cell value to format
 * @param {string} type - Column type identifier
 * @param {Object|null} st - Relation state (may be null for recursive multi-value calls)
 * @param {number} colIdx - Column index (may be -1 for recursive calls)
 * @returns {string} HTML string representing the formatted value
 */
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

  if (type === 'bundle') {
    const att = st && colIdx >= 0 ? getAtt(st, colIdx) : null;
    return renderBundleView(value, getBundleMemberDefs(att), compositeOrientationOf(att && att.bundle));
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

/**
 * @function initRelationFieldsInContainer
 * @description Post-render initialization of all interactive field widgets within a form container.
 * Finds and initializes: relation containers (nested relations, associations with cardinality handling),
 * pointer containers (single vs multi-cardinality), lookup relation containers, range sliders
 * (syncing slider↔number inputs), multi-input editors, i18n editors, object editors, calendar date
 * editors, number editors (with validation), color editors, accordion selects, multi-kind selectors,
 * collection editors, and special kind editors (guid, ulid, fid, credit_card, bank_account, regexp, code, isbn).
 * Pattern: Sequential DOM queries by class name, each initializing a specific widget type.
 * @param {HTMLElement} container - The DOM container holding the form HTML
 * @param {Object} st - Relation state object
 * @param {Array} row - Row data array (mutated by editors via callbacks)
 * @param {string} mode - Operation mode
 */
export function initRelationFieldsInContainer(container, st, row, mode, options = {}) {
  const relationContainers = container.querySelectorAll('.row-field-relation-container');
  const explicitRowIdx = Number.isInteger(options.rowIdx) ? options.rowIdx : -1;
  const rowIdx = explicitRowIdx >= 0 ? explicitRowIdx : st.relation.items.indexOf(row);
  const parentRowKey = options.parentRowKey !== undefined ? options.parentRowKey : null;
  const onRelationEditorMounted = typeof options.onRelationEditorMounted === 'function' ? options.onRelationEditorMounted : null;
  const registerMountedEditor = (relContainer, colIdx, inst) => {
    const colName = st.columnNames?.[colIdx] || '';
    relContainer.dataset.colName = colName;
    if (parentRowKey !== null) relContainer.dataset.parentRowKey = String(parentRowKey);
    const resolvedInst = inst || relContainer._relationInstance || null;
    if (resolvedInst) {
      relContainer._relationInstance = resolvedInst;
      if (resolvedInst.uid) relContainer.dataset.relationUid = resolvedInst.uid;
    }
    const entry = {
      parentRowKey,
      rowIdx,
      colIdx,
      colName,
      container: relContainer,
      instanceState: resolvedInst,
      getRelation: () => {
        const currentInst = resolvedInst || relContainer._relationInstance;
        return currentInst && currentInst.relation ? currentInst.relation : undefined;
      },
    };
    relContainer._relationEditorEntry = entry;
    if (onRelationEditorMounted) onRelationEditorMounted(entry);
  };
  relationContainers.forEach(relContainer => {
    cleanupNestedRelationInstances(relContainer);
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
      // Provide parent-association context for BOTH saved rows (rowIdx >= 0) and
      // brand-new records still being created (rowIdx === -1, not yet in
      // st.relation.items). New records carry no index, so pass the live `row`
      // reference via `parentRow` so multi-value add/remove (performAssocAdd /
      // rebuildAssociations) can resolve the parent row and emit the bubbling
      // `assoc-changed` event that live-refreshes dependent fields during creation.
      assocOptions.parentAssociation = {
        parentSt: st,
        parentRowIdx: rowIdx,
        parentColIdx: colIdx,
        parentRow: row,
        att: att,
        config: config
      };
      const assocInst = initRelationInstance(relContainer, assocVal, assocOptions);
      registerMountedEditor(relContainer, colIdx, assocInst);
      return;
    }
    if (relValue && relValue.columns) {
      const nestedInst = initRelationInstance(relContainer, relValue, { showJsonEditor: false, isNested: true });
      registerMountedEditor(relContainer, colIdx, nestedInst);
    } else {
      relContainer.innerHTML = '';
    }
  });

  const pointerContainers = container.querySelectorAll('.row-field-pointer-container');
  pointerContainers.forEach(ptrContainer => {
    cleanupNestedRelationInstances(ptrContainer);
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
    cleanupNestedRelationInstances(lrc);
    const colIdx = parseInt(lrc.dataset.col);
    const att = getAtt(st, colIdx);
    if (!isLookupAtt(att)) return;
    const lookupCfg = getLookupConfig(att);
    const lookupRowIdx = explicitRowIdx >= 0 ? explicitRowIdx : st.relation.items.indexOf(row);
    const resolved = resolveLookupPath(st, lookupRowIdx >= 0 ? lookupRowIdx : 0, lookupCfg.path);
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
  initBundleEditorsInContainer(container, st, row, mode);
  initCalendarDateEditorsInContainer(container, st, row, mode);
  initNumberEditorsInContainer(container, st, row, mode);
  initColorEditorsInContainer(container);
  initAccordionSelectsInContainer(container, st);
  initMultiKindSelectors(container, st, row, { getAtt, createEditInputHtml, initRelationFieldsInContainer });
  initCollectionEditors(container, st, row);
  initSpecialKindEditorsInContainer(container, st, row, mode);
  initContainerInteractions(container);
}

/**
 * Initializes every editor type used by the merge destination. The destination
 * row passed here is an isolated candidate, so existing widgets can keep their
 * normal typed mutation/accessor behavior without touching stored records.
 */
export function initMergeEditorsInContainer(container, st, row) {
  initMultiInputsInContainer(container, st, row, 'multi_merge');
  initI18nEditorsInContainer(container, st, row, 'multi_merge');
  initObjectEditorsInContainer(container, st, row, 'multi_merge');
  initBundleEditorsInContainer(container, st, row, 'multi_merge');
  initCalendarDateEditorsInContainer(container, st, row, 'multi_merge');
  initNumberEditorsInContainer(container, st, row, 'multi_merge');
  initColorEditorsInContainer(container);
  initAccordionSelectsInContainer(container, st);
  initMultiKindSelectors(container, st, row, { getAtt, createEditInputHtml, initRelationFieldsInContainer });
  initCollectionEditors(container, st, row);
  initSpecialKindEditorsInContainer(container, st, row, 'multi_merge');
  initContainerInteractions(container);
}

/**
 * @function initMultiInputsInContainer
 * @description Initializes multi-value input editors within a container. Finds elements with class
 * `.multi-value-editor`, reads the column index and base type from data attributes, and creates
 * an interactive add/remove list widget via `buildMultiInput`. Updates the row data array on change.
 * @param {HTMLElement} container - DOM container
 * @param {Object} st - Relation state
 * @param {Array} row - Row data array (mutated on change)
 * @param {string} mode - Operation mode
 */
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

/**
 * @function buildI18nEditor
 * @description Builds an interactive i18n (internationalization) editor widget. Displays language-keyed
 * text entries with language selectors (from ALL_LANGUAGES) and text inputs. Supports add/remove entries,
 * prevents duplicate language codes, and calls `onChange` with the collected {langCode: text} object.
 * Pattern: DOM-based CRUD widget with internal state managed by DOM queries (collectValues, refreshSelects).
 * @param {Object} obj - Initial i18n object {langCode: text}
 * @param {boolean} editable - Whether entries can be added/removed/edited
 * @param {Function} onChange - Callback receiving the updated i18n object
 * @returns {HTMLElement} The i18n editor wrapper DOM element
 */
export function buildI18nEditor(obj, editable, onChange) {
  const wrapper = document.createElement('div');
  wrapper.className = 'i18n-editor-wrapper';

  /** @function getUsedCodes @description Collects all currently-selected language codes from the editor entries. @returns {string[]} Array of language codes in use */
  function getUsedCodes() {
    const codes = [];
    wrapper.querySelectorAll('.i18n-entry-select').forEach(sel => {
      if (sel.value) codes.push(sel.value);
    });
    return codes;
  }

  /** @function buildLangSelect @description Creates a <select> element with language options, filtering out already-used codes. @param {string} selectedCode - Pre-selected language code @param {string[]} usedCodes - Codes to exclude from options @returns {HTMLSelectElement} */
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

  /** @function collectValues @description Gathers all language-code→text pairs from DOM entries and invokes the onChange callback. */
  function collectValues() {
    const result = {};
    wrapper.querySelectorAll('.i18n-entry').forEach(entry => {
      const sel = entry.querySelector('.i18n-entry-select');
      const inp = entry.querySelector('.i18n-entry-input');
      if (sel && sel.value) result[sel.value] = inp ? inp.value : '';
    });
    if (onChange) onChange(result);
  }

  /** @function refreshSelects @description Rebuilds all language select dropdowns to reflect currently-used codes, preventing duplicate selections. */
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

  /** @function addEntry @description Appends a new language entry row to the editor with a language select, text input, and optional remove button. @param {string} code - Initial language code @param {string} text - Initial text value */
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

/**
 * @function buildArrayOfObjectsEditor
 * @description Builds an editor for arrays of objects. Each item is displayed as a key-value pair row.
 * Single-key objects are decomposed into key+value; multi-key objects keep key empty. Supports nested
 * editing: i18n objects get i18n editors, plain objects get object editors, arrays get multi-input or
 * recursive array-of-objects editors. Provides add object/add value buttons.
 * Pattern: Recursive widget composition — calls buildI18nEditor, buildObjectEditor, buildMultiInput
 * recursively for nested structures.
 * @param {Array} arr - Array of objects/values to edit
 * @param {boolean} editable - Whether items can be modified
 * @param {Function} onChange - Callback receiving the updated array
 * @returns {HTMLElement} The editor wrapper DOM element
 */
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

  /** @function serialize @description Converts the internal items array back to the expected output format (array of {key: value} objects or raw values) and invokes onChange. */
  function serialize() {
    const result = items.map(it => {
      if (it.key) {
        return { [it.key]: it.value };
      }
      return it.value;
    });
    if (onChange) onChange(result);
  }

  /** @function renderItems @description Re-renders the entire list of array items with key inputs, type-specific value editors (i18n, object, multi-input, or text), and add/remove buttons. Called on initial render and after item add/remove. */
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

/**
 * @function buildObjectEditor
 * @description Builds an interactive editor for arbitrary JSON objects. Renders each key-value pair as
 * a labeled field with type-specific editors: nested objects → recursive buildObjectEditor, i18n objects →
 * buildI18nEditor, arrays → buildMultiInput or buildArrayOfObjectsEditor, booleans → checkbox,
 * numbers → number input, strings → text input. Supports adding new keys with type selection
 * (string, i18n, object, array). Each field has a delete button in edit mode.
 * Pattern: Recursive widget with `_gatherValue` accessor pattern on each field DOM element.
 * Issue: `_gatherValue` returns stale initial value if `_currentValue` is falsy (e.g., empty object `{}`
 * evaluates as truthy, but `null`/`0` would fall back incorrectly).
 * @param {Object} obj - Initial object to edit
 * @param {boolean} editable - Whether fields can be modified
 * @param {Function} onChange - Callback receiving the updated object
 * @param {string} [title] - Optional title displayed above the editor
 * @returns {HTMLElement} The object editor wrapper DOM element
 */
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

  /** @function collectValues @description Gathers all key-value pairs from object editor fields using each field's `_gatherValue` accessor and invokes onChange with the resulting object. */
  function collectValues() {
    const result = {};
    container.querySelectorAll(':scope > .object-editor-field').forEach(field => {
      const key = field.dataset.key;
      const gatherer = field._gatherValue;
      if (key && gatherer) result[key] = gatherer();
    });
    if (onChange) onChange(result);
  }

  /** @function getExistingKeys @description Returns an array of all current key names from the object editor fields, used to prevent duplicate key creation. @returns {string[]} */
  function getExistingKeys() {
    const keys = [];
    container.querySelectorAll(':scope > .object-editor-field').forEach(f => {
      if (f.dataset.key) keys.push(f.dataset.key);
    });
    return keys;
  }

  /** @function buildFieldRow @description Builds a single key-value field row for the object editor. Detects the value type and creates the appropriate editor widget: i18n editor for i18n objects, recursive object editor for plain objects, array editors, checkbox for booleans, number input for numbers, or text input for strings. Attaches a `_gatherValue` accessor on the field element. @param {string} key - The property key @param {*} value - The property value @returns {HTMLElement} The field row DOM element */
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

    /** @function confirmAdd @description Validates and adds a new key-value field to the object editor. Checks for empty/duplicate keys, creates the appropriate initial value based on the selected type (string, i18n, object, array), and appends the field row. */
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

/**
 * @function initI18nEditorsInContainer
 * @description Finds all `.i18n-editor` elements in the container and initializes buildI18nEditor
 * widgets for each. Ensures the row data at the column index is an object (defaults to {}).
 * @param {HTMLElement} container - DOM container
 * @param {Object} st - Relation state
 * @param {Array} row - Row data array (mutated)
 * @param {string} mode - Operation mode
 */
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

/**
 * @function initObjectEditorsInContainer
 * @description Finds all `.object-editor` elements in the container and initializes buildObjectEditor
 * widgets for each. Ensures the row data at the column index is an object (defaults to {}).
 * @param {HTMLElement} container - DOM container
 * @param {Object} st - Relation state
 * @param {Array} row - Row data array (mutated)
 * @param {string} mode - Operation mode
 */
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

/* ------------------------------ bundle (composite data kind) ----------------------------- */

/** @function getBundleMemberDefs @description Returns the member descriptor list of a bundle att (`att.bundle.members`). @returns {Array} */
function getBundleMemberDefs(att) {
  if (att && att.bundle && Array.isArray(att.bundle.members)) return att.bundle.members;
  return [];
}
/** @function bundleMemberName @description Member name/key. */
function bundleMemberName(m) {
  if (typeof m === 'string') return m;
  if (!m || typeof m !== 'object') return '';
  return m.name || m.key || '';
}
/** @function bundleMemberLabel @description Member display label (always stored), falling back to name. */
export function bundleMemberLabel(m) {
  if (typeof m === 'string') return m;
  if (m && typeof m === 'object') {
    if (m.label) return getI18nText(m.label) || (typeof m.label === 'string' ? m.label : '') || bundleMemberName(m);
    if (m.short_name) return m.short_name;
  }
  return bundleMemberName(m);
}
/** @function bundleMemberKind @description Member data-type token (default 'string'). */
function bundleMemberKind(m) {
  if (typeof m === 'string') return 'string';
  if (!m || typeof m !== 'object') return 'string';
  const k = m.attribute_kind || m.kind || m.type;
  if (Array.isArray(k)) return k[0] || 'string';
  return k || 'string';
}
/** @function bundleMemberSub @description Sub-members of a nested bundle member. @returns {Array} */
function bundleMemberSub(m) {
  if (!m || typeof m !== 'object') return [];
  if (Array.isArray(m.members)) return m.members;
  if (Array.isArray(m.properties)) return m.properties;
  return [];
}
/** @function compositeOrientationOf @description Maps a composite config ({orientation}|{layout}) to 'horizontal'|'vertical'. */
function compositeOrientationOf(cfg) {
  if (!cfg) return 'horizontal';
  if (cfg.orientation === 'vertical' || cfg.orientation === 'horizontal') return cfg.orientation;
  if (cfg.layout === 'stacked') return 'vertical';
  return 'horizontal';
}

/**
 * @function resolveSelectLabel
 * @description Resolves a select bundle member's stored value to its human-friendly option label for
 * the active language. Labels may be plain strings or per-language i18n objects. Falls back to the raw
 * value when no matching option exists.
 * @param {*} value - The stored option key
 * @param {Object} m - The member descriptor (may carry `options`)
 * @returns {string} The resolved label (or raw value)
 */
function resolveSelectLabel(value, m) {
  if (value === null || value === undefined || value === '') return '';
  const raw = String(value);
  const opts = (m && m.options && typeof m.options === 'object') ? m.options : {};
  if (!Object.prototype.hasOwnProperty.call(opts, raw)) return raw;
  const lbl = opts[raw];
  if (lbl && typeof lbl === 'object') return getI18nText(lbl) || raw;
  return (lbl != null && lbl !== '') ? String(lbl) : raw;
}

/**
 * @function renderBundleView
 * @description Renders a bundle value as a read-only composite (shared shell). Each member shows its
 * label (unless omitted) and formatted value; nested bundle members recurse.
 * @param {Object} value - Uniform bundle object `{member: value, ...}`
 * @param {Array} members - Member descriptors
 * @param {string} orientation - 'horizontal' | 'vertical'
 * @returns {string} HTML
 */
function renderBundleView(value, members, orientation) {
  const obj = (value && typeof value === 'object' && !Array.isArray(value)) ? value : {};
  const items = [];
  if (members && members.length) {
    members.forEach(m => {
      const name = bundleMemberName(m);
      if (!name) return;
      const kind = bundleMemberKind(m);
      const omit = m && typeof m === 'object' && m.omit_label_in_composite === true;
      const v = obj[name];
      let valHtml;
      if (kind === 'bundle') valHtml = renderBundleView(v, bundleMemberSub(m), compositeOrientationOf(m));
      else if (kind === 'select') valHtml = escapeHtml(resolveSelectLabel(v, m));
      else valHtml = formatValueForViewDisplay(v, kind, null, -1);
      const labelHtml = omit ? '' : '<span class="bundle-member-label">' + escapeHtml(bundleMemberLabel(m)) + '</span>';
      items.push(labelHtml + '<span class="bundle-member-value">' + (valHtml || '') + '</span>');
    });
  } else if (Object.keys(obj).length) {
    Object.entries(obj).forEach(([k, v]) => {
      const disp = (v !== null && typeof v === 'object') ? '{…}' : String(v);
      items.push('<span class="bundle-member-label">' + escapeHtml(k) + '</span><span class="bundle-member-value">' + escapeHtml(disp) + '</span>');
    });
  }
  return buildCompositeShell({ showLabel: false, orientation: orientation, itemsHtml: items, kindClass: 'att-composite-bundle' });
}

/**
 * @function buildBundleLeafInput
 * @description Builds a single leaf input element for a bundle member based on its kind.
 * @returns {HTMLElement}
 */
export function buildBundleLeafInput(kind, val, editable, m, onChange) {
  let el;
  if (kind === 'boolean') {
    el = document.createElement('input');
    el.type = 'checkbox';
    el.checked = !!val;
    el.disabled = !editable;
    el.addEventListener('change', () => onChange(el.checked));
  } else if (kind === 'int' || kind === 'float' || kind === 'number') {
    el = document.createElement('input');
    el.type = 'number';
    el.className = 'relation-input input-size-medium';
    if (kind !== 'int') el.step = 'any';
    el.value = (val !== null && val !== undefined && val !== '') ? val : '';
    el.disabled = !editable;
    el.addEventListener('input', () => {
      const v = el.value;
      onChange(v === '' ? null : (kind === 'int' ? parseInt(v) : parseFloat(v)));
    });
  } else if (kind === 'date' || kind === 'datetime' || kind === 'time') {
    el = document.createElement('input');
    el.type = kind === 'datetime' ? 'datetime-local' : (kind === 'time' ? 'time' : 'date');
    el.className = 'relation-input input-size-medium';
    // The datetime-local input expects "YYYY-MM-DDTHH:MM[:SS]"; stored datetimes are
    // space-separated ("YYYY-MM-DD HH:MM:SS"), so swap the separator for display.
    el.value = val != null ? (kind === 'datetime' ? String(val).replace(' ', 'T') : String(val)) : '';
    el.disabled = !editable;
    // Persist datetimes in the canonical space-separated form used elsewhere.
    el.addEventListener('input', () => onChange(el.value ? (kind === 'datetime' ? el.value.replace('T', ' ') : el.value) : null));
  } else if (kind === 'textarea') {
    el = document.createElement('textarea');
    el.className = 'relation-textarea';
    el.value = val != null ? String(val) : '';
    el.disabled = !editable;
    el.addEventListener('input', () => onChange(el.value));
  } else if (kind === 'select') {
    el = document.createElement('select');
    el.className = 'relation-select input-size-medium';
    el.disabled = !editable;
    const opts = (m && m.options && typeof m.options === 'object') ? m.options : {};
    const blank = document.createElement('option');
    blank.value = '';
    blank.textContent = '';
    el.appendChild(blank);
    Object.entries(opts).forEach(([k, lbl]) => {
      const o = document.createElement('option');
      o.value = k;
      // Labels may be a per-language i18n object or a plain string; resolve
      // the active language, falling back to the raw value or the key.
      o.textContent = (lbl && typeof lbl === 'object')
        ? (getI18nText(lbl) || k)
        : (lbl != null && lbl !== '' ? String(lbl) : k);
      if (String(val) === k) o.selected = true;
      el.appendChild(o);
    });
    el.addEventListener('change', () => onChange(el.value || null));
  } else {
    el = document.createElement('input');
    el.type = kind === 'email' ? 'email' : (kind === 'url' ? 'url' : (kind === 'tel' ? 'tel' : (kind === 'color' ? 'color' : 'text')));
    el.className = 'relation-input input-size-medium';
    el.value = val != null ? String(val) : '';
    el.disabled = !editable;
    el.addEventListener('input', () => onChange(el.value));
  }
  return el;
}

/**
 * @function buildBundleEditor
 * @description Builds a schema-driven structured editor for a bundle value. Each member renders a
 * leaf input (or a recursive bundle editor for nested bundles). Edits write back a uniform object
 * `{member: value, ...}` through onChange. Member labels can be hidden via `omit_label_in_composite`.
 * @param {Array} members - Member descriptors
 * @param {Object} value - Initial uniform bundle object
 * @param {boolean} editable
 * @param {string} orientation - 'horizontal' | 'vertical'
 * @param {Function} onChange - Receives the updated uniform object
 * @returns {HTMLElement}
 */
function buildBundleEditor(members, value, editable, orientation, onChange) {
  const obj = (value && typeof value === 'object' && !Array.isArray(value)) ? value : {};
  const current = { ...obj };
  const wrapper = document.createElement('div');
  wrapper.className = 'bundle-editor-fields att-composite-items att-group-items-' + (orientation === 'vertical' ? 'vertical' : 'horizontal');
  const emit = () => { if (onChange) onChange({ ...current }); };
  (members || []).forEach(m => {
    const name = bundleMemberName(m);
    if (!name) return;
    const kind = bundleMemberKind(m);
    const field = document.createElement('div');
    field.className = 'bundle-editor-field att-composite-item';
    const omit = m && typeof m === 'object' && m.omit_label_in_composite === true;
    if (!omit) {
      const lab = document.createElement('label');
      lab.className = 'bundle-editor-label';
      lab.textContent = bundleMemberLabel(m);
      field.appendChild(lab);
    }
    if (kind === 'bundle') {
      const subInit = (obj[name] && typeof obj[name] === 'object' && !Array.isArray(obj[name])) ? obj[name] : {};
      current[name] = { ...subInit };
      const sub = buildBundleEditor(bundleMemberSub(m), subInit, editable, compositeOrientationOf(m), (nv) => {
        current[name] = nv;
        emit();
      });
      field.appendChild(sub);
    } else {
      const input = buildBundleLeafInput(kind, obj[name], editable, m, (nv) => {
        current[name] = nv;
        emit();
      });
      field.appendChild(input);
    }
    wrapper.appendChild(field);
  });
  return wrapper;
}

/**
 * @function initBundleEditorsInContainer
 * @description Finds all `.bundle-editor` placeholders and builds schema-driven bundle editors.
 * Ensures row[colIdx] is a uniform object and keeps it in sync as the user edits.
 * @param {HTMLElement} container
 * @param {Object} st - Relation state
 * @param {Array} row - Row data array (mutated)
 * @param {string} mode
 */
export function initBundleEditorsInContainer(container, st, row, mode) {
  const isEditMode = ['new', 'new-fast', 'edit', 'multi_edit', 'multi_merge', 'group_edit'].includes(mode);
  container.querySelectorAll('.bundle-editor').forEach(editor => {
    const colIdx = parseInt(editor.dataset.col);
    const att = getAtt(st, colIdx);
    const members = getBundleMemberDefs(att);
    const values = (row[colIdx] && typeof row[colIdx] === 'object' && !Array.isArray(row[colIdx])) ? row[colIdx] : {};
    row[colIdx] = values;
    editor.innerHTML = '';
    const widget = buildBundleEditor(members, values, isEditMode, compositeOrientationOf(att && att.bundle), (newVal) => {
      row[colIdx] = newVal;
    });
    editor.appendChild(widget);
  });
}

/**
 * @function initCalendarDateEditorsInContainer
 * @description Finds all `.calendar-date-editor` elements and initializes calendar date input widgets.
 * Reads the column's date configuration and creates an interactive calendar picker via `buildCalendarDateInput`.
 * @param {HTMLElement} container - DOM container
 * @param {Object} st - Relation state
 * @param {Array} row - Row data array (mutated)
 * @param {string} mode - Operation mode
 */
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

/**
 * @function initNumberEditorsInContainer
 * @description Finds all `.number-input-wrapper` elements and attaches blur-validation handlers.
 * On blur, parses the input value using `parseNumberInput`, validates against number config constraints,
 * and shows error styling + toast messages for invalid values.
 * @param {HTMLElement} container - DOM container
 * @param {Object} st - Relation state
 * @param {Array} row - Row data array
 * @param {string} mode - Operation mode
 */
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

/**
 * @function initColorEditorsInContainer
 * @description Initializes color editor buttons within a container. Sets up click handlers for
 * palette buttons (opens `showColorPaletteForInput`) and named colors buttons (opens `showNamedColorsDialog`).
 * Both update the associated color input element when a color is selected.
 * @param {HTMLElement} container - DOM container
 */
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

/**
 * @function initSpecialKindEditorsInContainer
 * @description Initializes special-kind input widgets (guid, ulid, fid, credit_card, bank_account,
 * regular_expression, code, isbn) within a container. Each wrapper element is found by class name,
 * cleared, and replaced with a DOM element created by `createInputForType`. Attaches `_getValue`
 * accessor for value extraction on save.
 * @param {HTMLElement} container - DOM container
 * @param {Object} st - Relation state
 * @param {Array} row - Row data array
 * @param {string} mode - Operation mode
 */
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

/**
 * @function showColorPaletteForInput
 * @description Opens a color palette dialog showing all predefined color palettes (from COLOR_PALETTES).
 * Each color swatch displays WCAG contrast information on hover. Clicking a swatch sets the input
 * element's value and dispatches input/change events. Includes an info badge popup for WCAG explanation.
 * @param {HTMLInputElement} inputElement - The color input element to update on selection
 */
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

/**
 * @function showNamedColorsDialog
 * @description Opens a named colors dialog with an interactive scatter plot visualization.
 * Colors are displayed as positioned dots on an HTML5 Canvas, grouped by color panels (reds,
 * greens, blues, etc.). Uses a force-directed layout algorithm to prevent dot overlap, and a
 * smart label placement algorithm that avoids label-dot and label-label collisions. Supports
 * white/black background toggle, tooltip on hover, click-to-select, and PNG download.
 * Pattern: Canvas-based rendering with force simulation and constraint-based label placement.
 * Issue: Hardcoded Portuguese string "Galeria de Imagens" in the file gallery (not in this function
 * but related). Language for color names uses `window.currentLang` which may not be reactive.
 * @param {string} currentColor - Currently selected hex color (for reference)
 * @param {Function} onSelect - Callback receiving the selected hex color
 */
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
          <button class="bg-btn-white ${isDark ? '' : 'active'}" data-bg="white" data-testid="button-nc-bg-white" title="${t('relation.common.white_background')}">⬜</button>
          <button class="bg-btn-black ${isDark ? 'active' : ''}" data-bg="black" data-testid="button-nc-bg-black" title="${t('relation.common.black_background')}">⬛</button>
          <button class="nc-download-btn" data-testid="button-nc-download-png" title="${t('relation.common.download_png')}">⬇ ${t('relation.color.download_png')}</button>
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

  /** @function getColorName @description Extracts the localized color name from a named-colors row. Falls back through language priority: current lang → en → pt. @param {Array} row - Named color row from NAMED_COLORS_RELATION @returns {string} Localized color name */
  function getColorName(row) {
    const nameVal = row[nameIdx];
    if (nameVal && typeof nameVal === 'object') {
      return nameVal[lang] || nameVal.en || nameVal.pt || '';
    }
    return String(nameVal || '');
  }

  /** @function forceDirectedLayout @description Applies a force-directed simulation to separate overlapping color dots. Uses repulsion between close dots and spring attraction to original positions. Iterates up to 200 times or until stable. @param {Array} dots - Dot objects with px, py, origPx, origPy @param {number} W - Canvas width @param {number} H - Canvas height @returns {Array} Dots with adjusted positions */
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

  /** @function placeLabelsSmart @description Places text labels for each dot using a constraint-based algorithm that avoids dot-label and label-label collisions. Tries adjacent positions first, then progressively farther positions with callout lines. Uses inner helpers: rectsOverlap, rectOverlapsDot, rectOverlapsPlaced, lineOverlapsDot, lineOverlapsLabel, tryPlace, clampLabelX, setLabel. @param {Array} dots - Dot objects with px, py, name @param {CanvasRenderingContext2D} ctx - Canvas context for text measurement @param {number} W - Canvas width @param {number} H - Canvas height */
  function placeLabelsSmart(dots, ctx, W, H) {
    const DOT_R = 10;
    const FONT_SIZE = 9;
    const LABEL_PAD = 3;
    const LABEL_H = FONT_SIZE + LABEL_PAD * 2;
    const GAP = 2;
    ctx.font = FONT_SIZE + 'px sans-serif';

    const placedLabels = [];

    /** @function rectsOverlap @description Tests if two rectangles overlap using separating axis check. @param {{x,y,w,h}} a @param {{x,y,w,h}} b @returns {boolean} */
    function rectsOverlap(a, b) {
      return !(a.x + a.w < b.x || b.x + b.w < a.x || a.y + a.h < b.y || b.y + b.h < a.y);
    }

    /** @function rectOverlapsDot @description Tests if a rectangle overlaps any dot circle using nearest-point distance check. @param {{x,y,w,h}} rect @returns {boolean} */
    function rectOverlapsDot(rect) {
      for (const d of dots) {
        const cx = d.px, cy = d.py;
        const nearX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
        const nearY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
        if ((nearX - cx) * (nearX - cx) + (nearY - cy) * (nearY - cy) < DOT_R * DOT_R) return true;
      }
      return false;
    }

    /** @function rectOverlapsPlaced @description Tests if a rectangle overlaps any already-placed label rectangle. @param {{x,y,w,h}} rect @returns {boolean} */
    function rectOverlapsPlaced(rect) {
      for (const p of placedLabels) {
        if (rectsOverlap(rect, p)) return true;
      }
      return false;
    }

    /** @function lineOverlapsDot @description Tests if a vertical callout line at x between y1 and y2 passes through any dot (excluding skipDot). @param {number} x @param {number} y1 @param {number} y2 @param {Object} skipDot - Dot to exclude from check @returns {boolean} */
    function lineOverlapsDot(x, y1, y2, skipDot) {
      const minY = Math.min(y1, y2);
      const maxY = Math.max(y1, y2);
      for (const d of dots) {
        if (d === skipDot) continue;
        if (Math.abs(d.px - x) < DOT_R && d.py > minY - DOT_R && d.py < maxY + DOT_R) return true;
      }
      return false;
    }

    /** @function lineOverlapsLabel @description Tests if a vertical callout line intersects any already-placed label rectangle. @param {number} x @param {number} y1 @param {number} y2 @returns {boolean} */
    function lineOverlapsLabel(x, y1, y2) {
      const minY = Math.min(y1, y2);
      const maxY = Math.max(y1, y2);
      for (const p of placedLabels) {
        if (x >= p.x && x <= p.x + p.w && maxY >= p.y && minY <= p.y + p.h) return true;
      }
      return false;
    }

    /** @function tryPlace @description Attempts to place a label at (lx, ly) with text width tw. Returns false if out of bounds, overlaps a dot, or overlaps a placed label. @param {number} lx @param {number} ly @param {number} tw - Text width @returns {boolean} */
    function tryPlace(lx, ly, tw) {
      const rect = { x: lx, y: ly, w: tw + LABEL_PAD * 2, h: LABEL_H };
      if (rect.x < 0 || rect.y < 0 || rect.x + rect.w > W || rect.y + rect.h > H) return false;
      if (rectOverlapsDot(rect)) return false;
      if (rectOverlapsPlaced(rect)) return false;
      return true;
    }

    /** @function clampLabelX @description Centers a label horizontally on a dot, clamping to canvas bounds. @param {number} dotPx - Dot x position @param {number} labelW - Label width @returns {number} Clamped x position */
    function clampLabelX(dotPx, labelW) {
      let lx = dotPx - labelW / 2;
      if (lx < 0) lx = 0;
      if (lx + labelW > W) lx = W - labelW;
      return lx;
    }

    const sorted = dots.slice().sort((a, b) => a.py - b.py);

    /** @function setLabel @description Records a successfully placed label position on a dot object and adds it to the placed labels array. @param {Object} dot - Dot to assign label to @param {number} lx - Label x @param {number} ly - Label y @param {number} labelW - Label width @param {Array|null} callout - Optional callout line coordinates [{x,y},{x,y}] */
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

  /** @function renderPanel @description Renders a single color panel on the canvas. Creates dots from NAMED_COLORS_RELATION items matching the panel key, applies force-directed layout, places smart labels, and draws dots/labels/callout lines. Sets up mousemove (tooltip) and click (select) event handlers. @param {string} panelKey - Panel identifier (e.g., 'reds', 'greens') */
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

/**
 * @function createEmptyFileRelation
 * @description Creates an empty file relation structure with standard columns (id, name, type, size,
 * is_image, date). Used as the default value for file-type attributes when no files exist.
 * @returns {Object} Empty relation object with file columns defined
 */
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

/**
 * @function processFilesForRelation
 * @description Processes uploaded File objects and adds them as rows to a file relation. Creates row
 * arrays with id, name, type, size, is_image, and date columns. Uses Promise.all for parallel
 * processing (though current implementation is synchronous within each promise).
 * Issue: Each file promise resolves synchronously — Promise wrapping is unnecessary overhead.
 * The `data` column (base64 content) was removed in a prior refactor; files are metadata-only.
 * @param {FileList|File[]} files - Files to process
 * @param {Object} [existingRelation] - Existing file relation to append to (or creates new one)
 * @returns {Promise<Object>} Updated relation with new file rows appended
 */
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

/**
 * @function initFileFieldsInContainer
 * @description Initializes file upload fields within a form container. In view mode, displays the
 * file relation table + image gallery. In edit mode, adds a drag-and-drop upload zone with progress
 * indicator. In new-fast mode, shows an "upload unavailable" message. Handles legacy `data` column
 * removal for backward compatibility. Refreshes the nested relation instance after upload.
 * @param {HTMLElement} container - DOM container
 * @param {Object} st - Relation state
 * @param {Array} row - Row data array (mutated on upload)
 * @param {string} mode - Operation mode
 */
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

/**
 * @function renderFileGallery
 * @description Renders a paginated image gallery accordion for file relations. Shows thumbnail images
 * from base64 data URIs (if `data` column exists) or placeholder icons. Supports page navigation
 * (6 images per page) and expand/collapse toggle.
 * Issue: Hardcoded Portuguese string "Galeria de Imagens" — should use `t()`.
 * @param {HTMLElement} container - DOM container to append the gallery to
 * @param {Object} fileRel - File relation with items and columns
 * @param {HTMLElement} [insertBefore] - Optional element to insert the gallery before
 */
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

/**
 * @function closeRowOperationPanel
 * @description Closes the current row operation panel/dialog based on the single_item_mode setting.
 * In 'dialog' mode, removes all content dialogs and overlay elements. In panel modes ('right', 'bottom'),
 * clears the detail panel content and removes the `has-detail` CSS class. Scrolls back to the table
 * in 'bottom' mode.
 * @param {Object} st - Relation state object
 */
export function closeRowOperationPanel(st) {
  const singleItemMode = resolveSingleItemMode(st.rel_options.single_item_mode);
  if (singleItemMode === 'dialog') {
    document.querySelectorAll('[id^="content-dialog-"]').forEach(el => {
      cleanupNestedRelationInstances(el);
      el.remove();
    });
    document.querySelectorAll('.nested-relation-overlay').forEach(el => el.remove());
  } else {
    const detailPanel = st.container?.querySelector?.('.relation-detail-panel');
    if (detailPanel) {
      cleanupNestedRelationInstances(detailPanel);
      detailPanel.innerHTML = '';
      const wrapper = st.container.querySelector('.relation-flex-wrapper');
      if (wrapper) wrapper.classList.remove('has-detail');
    }
    if (singleItemMode === 'bottom' && typeof st.container?.scrollIntoView === 'function') {
      st.container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}

/**
 * @function showRowViewDialog
 * @description Opens a view-mode dialog for a single row. Renders all fields in read-only mode with
 * `generateRowFormattedContent` and initializes relation/file fields. Footer shows Edit/Copy/Delete
 * buttons based on the relation's configured line operations.
 * @param {Object} st - Relation state object
 * @param {number} rowIdx - Index of the row to view
 */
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
    initContainerInteractions(container);
    applyConditionalVisibility(container, st, row);
    injectDatapotTimelines(container, st, row);
    injectDatapotViewUi(container, st, row);
    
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

/**
 * @function showRowCopyDialog
 * @description Opens a copy dialog showing the source row in read-only mode with a count input for
 * generating multiple copies. Each copy gets a new negative ID, regenerated guid/ulid/fid values,
 * and cleaned multi-kind data. Copies are appended to the relation items.
 * @param {Object} st - Relation state object
 * @param {number} rowIdx - Index of the source row to copy
 */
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
    initContainerInteractions(container);
    applyConditionalVisibility(container, st, row);
    
    setTimeout(() => {
      const footer = container.closest('.detail-panel-content, .nested-relation-dialog')?.querySelector('.detail-panel-footer, .filter-dialog-footer');
      if (footer) {
        footer.querySelector('.generate-copies')?.addEventListener('click', () => {
          const countInput = footer.querySelector('.copy-count-input');
          const count = Math.max(1, parseInt(countInput.value) || 1);
          const idColIdx = st.columnTypes.findIndex(t => t === 'id');
          const replacementPanel = container.querySelector('.copy-unique-replacements');
          const proposed = [];
          const replacementColsByCopy = [];
          for (let i = 0; i < count; i++) {
            const copy = row.map(cloneRowValue);
            if (idColIdx !== -1) {
              const idState = { ...st, relation: { ...st.relation, items: [...st.relation.items, ...proposed] } };
              copy[idColIdx] = getNextNegativeId(idState);
            }
            st.columnTypes.forEach((ct, ci) => {
              if (ct === 'guid') copy[ci] = generateGuid();
              if (ct === 'ulid') copy[ci] = generateUlid();
              if (ct === 'fid') copy[ci] = generateFid(st, ci, copy);
            });
            replacementColsByCopy.push(getDeclaredUniqueColumnIndices(st, copy, proposed));
            proposed.push(copy);
          }

          const needsReplacement = replacementColsByCopy.some((cols) => cols.size > 0);
          if (needsReplacement && !replacementPanel) {
            const panel = document.createElement('div');
            panel.className = 'copy-unique-replacements';
            panel.setAttribute('role', 'group');
            const heading = document.createElement('p');
            heading.textContent = t('relation.dialog.unique_replacement_prompt');
            panel.appendChild(heading);
            replacementColsByCopy.forEach((cols, copyIdx) => {
              cols.forEach((colIdx) => {
                const label = document.createElement('label');
                label.className = 'copy-unique-replacement-field';
                label.textContent = `${count > 1 ? `${copyIdx + 1} — ` : ''}${getAttDisplayName(st, colIdx)}`;
                const input = document.createElement('input');
                const type = st.columnTypes[colIdx];
                input.type = ['int', 'float', 'range', 'number'].includes(type) ? 'number' : 'text';
                if (type === 'int') input.step = '1';
                input.className = 'copy-unique-replacement-input';
                input.dataset.copyIndex = String(copyIdx);
                input.dataset.copyCol = String(colIdx);
                input.autocomplete = 'off';
                input.setAttribute('aria-label', label.textContent);
                label.appendChild(input);
                panel.appendChild(label);
              });
            });
            container.appendChild(panel);
            countInput.disabled = true;
            showToast(t('relation.dialog.unique_replacement_prompt'), 'warning');
            return;
          }

          if (replacementPanel) {
            let missingReplacement = false;
            replacementPanel.querySelectorAll('.copy-unique-replacement-input').forEach((input) => {
              const copyIdx = Number(input.dataset.copyIndex);
              const colIdx = Number(input.dataset.copyCol);
              if (!input.value.trim()) {
                input.classList.add('row-field-validation-error');
                missingReplacement = true;
              } else {
                input.classList.remove('row-field-validation-error');
                const raw = input.value.trim();
                const type = st.columnTypes[colIdx];
                if (type === 'int') proposed[copyIdx][colIdx] = parseInt(raw, 10);
                else if (type === 'float' || type === 'range') proposed[copyIdx][colIdx] = parseFloat(raw);
                else if (type === 'number') proposed[copyIdx][colIdx] = parseNumberInput(raw, getNumberConfig(getAtt(st, colIdx)));
                else proposed[copyIdx][colIdx] = input.value;
              }
            });
            if (missingReplacement) {
              showToast(t('relation.dialog.unique_replacement_required'), 'error');
              return;
            }
          }

          const staged = [];
          for (const candidate of proposed) {
            const validationState = {
              ...st,
              relation: { ...st.relation, items: [...st.relation.items, ...staged] },
            };
            const validation = evaluateRow(validationState, candidate, {
              excludeRowIdx: -1,
              getAtt: (s, c) => getAtt(s, c),
              getLabel: (s, c) => getAttDisplayName(s, c),
            });
            if (validation.hasErrors) {
              if (replacementPanel) {
                replacementPanel.querySelectorAll('.copy-unique-replacement-input').forEach((input) => {
                  input.classList.remove('row-field-validation-error');
                  const colIdx = Number(input.dataset.copyCol);
                  const copyIdx = Number(input.dataset.copyIndex);
                  if (copyIdx === staged.length && validation.errors.some((error) => error.colIdx === colIdx)) {
                    input.classList.add('row-field-validation-error');
                  }
                });
              }
              showToast(validation.errors.map((error) => error.message).join('\n'), 'error');
              return;
            }
            st.columnNames.forEach((cName, ci) => {
              const cAtt = getAtt(st, ci);
              if (cAtt && isMultiKind(cAtt)) {
                const activeKind = getActiveKind(cAtt);
                if (candidate[ci] && typeof candidate[ci] === 'object') {
                  candidate[ci] = cleanMultiKindForSave(candidate[ci], activeKind);
                }
              }
            });
            staged.push(candidate);
          }

          st.relation.items.push(...staged);
          setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
          setSortedIndices(st, [...getFilteredIndices(st)]);
          logOperation(st, { op: 'copy_row', source_id: getRowId(st, row), copies: count, source_record: buildRowRecord(st, row) });
          notifyRelationMutated(st);
          closeRowOperationPanel(st);
          showToast(tf('relation.toast.copies_generated', {count}), 'success');
        });
      }
    }, 0);
  }, title, footerButtons, { skipFocus: true });
}

/**
 * @function showRowDeleteDialog
 * @description Opens a confirmation dialog for deleting a single row. On confirmation, splices the row
 * from items, updates selection/filter/sort indices, logs the operation, and refreshes the table.
 * @param {Object} st - Relation state object
 * @param {number} rowIdx - Index of the row to delete
 */
export function showRowDeleteDialog(st, rowIdx) {
  closeAllMenus();
  
  const rowToDelete = st.relation.items[rowIdx];
  const deleteId = getRowId(st, rowToDelete);
  const deleteRecord = buildRowRecord(st, rowToDelete);

  // Virtual (editable join) relation: deletion removes records from source relations.
  if (isVirtualRelation(st.relation)) {
    const v = st.relation._virtual;
    const rowProv = (v.rowProv[rowIdx] || []).filter(p => p && p.recordId != null);
    const sourceList = rowProv.map(p => p.relationName).join(', ');
    showConfirmDialog(tf('relation.virtual.confirm_delete', { sources: sourceList || st.relation.name }), () => {
      const res = deleteVirtualRecord(st.relation, rowIdx);
      if (!res.ok) {
        const generic = t('relation.virtual.err_delete');
        const specificKey = res.reason ? 'relation.virtual.err_delete_' + res.reason : null;
        const specific = specificKey ? t(specificKey) : null;
        // t() returns the key itself when missing; fall back to the generic message then.
        showToast(specific && specific !== specificKey ? specific : generic, 'error');
        return;
      }
      getSelectedRows(st).delete(rowIdx);
      setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
      setSortedIndices(st, [...getFilteredIndices(st)]);
      renderTable(st);
      showToast(tf('relation.virtual.deleted', { count: (res.deleted || []).length }), 'success');
    }, { confirmText: t('relation.common.delete') });
    return;
  }

  // `cascadeRestore` (optional) carries the restore payload from a cascade/detach so an
  // "Undo" can bring back the affected ancestor/mixin rows alongside the primary row.
  const performDelete = (cascadeRestoreData) => {
    // Capture the row with its original index so an "Undo" can re-insert it.
    const removedRows = [{ idx: rowIdx, row: st.relation.items[rowIdx] }];
    st.relation.items.splice(rowIdx, 1);
    getSelectedRows(st).delete(rowIdx);
    setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
    setSortedIndices(st, [...getFilteredIndices(st)]);
    logOperation(st, { op: 'delete_row', id: deleteId, record: deleteRecord });
    notifyRelationMutated(st);
    if (_deps.showToast) {
      _deps.showToast(t('relation.toast.record_deleted'), 'success', 8000, {
        actionLabel: t('relation.toast.undo'),
        onAction: () => restoreDeletedRows(st, removedRows, cascadeRestoreData)
      });
    } else {
      showToast(t('relation.toast.record_deleted'), 'success');
    }
  };

  // IS-A: when this record is linked to ancestor rows (same _instance_id), offer to
  // also delete or detach those parent rows so none are left orphaned.
  const isaInfo = getIsADeleteInfo(st, rowToDelete);
  if (isaInfo && isaInfo.linked.total > 0) {
    const entities = isaInfo.linked.byEntity.map(e => e.entity).join(', ');
    showIsADeleteChoiceDialog({
      message: tf('relation.is_a.delete_linked_msg', { count: isaInfo.linked.total, entities }),
      onDeleteOnly: performDelete,
      onCascade: () => {
        const res = _deps.cascadeDelete(st, isaInfo.instanceId, st.relation.name, 'delete');
        performDelete(res && res.restore ? res.restore : null);
        if (res && res.deleted > 0) showToast(tf('relation.is_a.cascade_deleted', { count: res.deleted }), 'info');
      },
      onDetach: () => {
        const res = _deps.cascadeDelete(st, isaInfo.instanceId, st.relation.name, 'detach');
        performDelete(res && res.restore ? res.restore : null);
        if (res && res.detached > 0) showToast(tf('relation.is_a.cascade_detached', { count: res.detached }), 'info');
      }
    });
    return;
  }

  showConfirmDialog(tf('relation.multiops.confirm_delete_all', {count: 1}), performDelete, { confirmText: t('relation.common.delete') });
}

/**
 * @function getIsADeleteInfo
 * @description For a row about to be deleted, determines whether its entity has IS-A
 * inheritance enabled and whether the row's `_instance_id` is shared by rows in any
 * ancestor entity. Returns the instance id and a per-ancestor breakdown, or null when
 * inheritance is off, no `_instance_id` column exists, or the row carries no instance id.
 * @param {Object} st - Relation state object
 * @param {Array} row - The row being deleted
 * @returns {{instanceId: string, linked: {total: number, byEntity: Array}}|null}
 */
function getIsADeleteInfo(st, row) {
  if (!st || !st.rel_options || !st.rel_options.show_is_a) return null;
  const countLinked = _deps.countLinkedTypeRows || _deps.countLinkedAncestorRows;
  if (isTemplateMode(st) || !countLinked || !_deps.cascadeDelete) return null;
  const cols = st.relation && st.relation.columns;
  if (!cols) return null;
  const iiIdx = Object.keys(cols).indexOf('_instance_id');
  if (iiIdx === -1 || !Array.isArray(row)) return null;
  const instanceId = row[iiIdx];
  if (instanceId === null || instanceId === undefined || instanceId === '') return null;
  const linked = countLinked(instanceId, st.relation.name);
  return { instanceId, linked };
}

/**
 * @function showIsADeleteChoiceDialog
 * @description Renders a confirmation dialog offering three actions when deleting a record
 * linked to ancestor rows: delete only this record, delete the parent rows too, or keep the
 * parent rows but unlink them (detach). Mirrors the styling of `showConfirmDialog`.
 * @param {Object} cfg
 * @param {string} cfg.message - Explanatory message
 * @param {Function} cfg.onDeleteOnly - Called when only this record should be removed
 * @param {Function} cfg.onCascade - Called when ancestor rows should also be removed
 * @param {Function} cfg.onDetach - Called when ancestor rows should be unlinked then kept
 */
function showIsADeleteChoiceDialog({ message, onDeleteOnly, onCascade, onDetach }) {
  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay';
  const dialog = document.createElement('div');
  dialog.className = 'confirm-dialog';
  const msg = document.createElement('p');
  msg.className = 'confirm-dialog-message';
  msg.textContent = message;
  dialog.appendChild(msg);
  const btnRow = document.createElement('div');
  btnRow.className = 'confirm-dialog-buttons';
  btnRow.style.flexWrap = 'wrap';
  const mkBtn = (cls, label, testid, handler) => {
    const b = document.createElement('button');
    b.className = cls;
    b.textContent = label;
    b.setAttribute('data-testid', testid);
    b.addEventListener('click', () => { overlay.remove(); handler(); });
    return b;
  };
  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'btn btn-outline';
  cancelBtn.textContent = t('relation.common.cancel');
  cancelBtn.setAttribute('data-testid', 'button-isa-delete-cancel');
  cancelBtn.addEventListener('click', () => overlay.remove());
  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(mkBtn('btn btn-outline', t('relation.is_a.delete_detach_btn'), 'button-isa-delete-detach', onDetach));
  btnRow.appendChild(mkBtn('btn btn-outline', t('relation.is_a.delete_only_btn'), 'button-isa-delete-only', onDeleteOnly));
  const cascadeBtn = mkBtn('btn btn-danger', t('relation.is_a.delete_cascade_btn'), 'button-isa-delete-cascade', onCascade);
  btnRow.appendChild(cascadeBtn);
  dialog.appendChild(btnRow);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
  cascadeBtn.focus();
}

/**
 * @function describeJoinKeyPairs
 * @description Builds a human-readable "{count} in {relation}" list of the linked
 * records affected by a join-key edit, joining the per-pair descriptions with
 * commas. Used by the join-key confirmation dialog message.
 * @param {Array<{relationName:string, recordCount:number}>} pairs
 * @returns {string}
 */
function describeJoinKeyPairs(pairs) {
  return (pairs || [])
    .map(p => tf('relation.virtual.joinkey_confirm_record', { count: p.recordCount, relation: p.relationName }))
    .join(', ');
}

/**
 * @function showJoinKeyEditChoiceDialog
 * @description Confirmation dialog shown before an edit to a JOIN-KEY cell (a
 * column a join was built on) is written. It lists the linked records that will
 * be updated to keep the join consistent and lets the user:
 *   - cascade: update the linked record(s) so the join keeps matching;
 *   - break: proceed without cascading (the link may go stale);
 *   - cancel: abort, writing nothing.
 * When NO counterpart can be updated (cascadable === false, breaks === true) the
 * cascade option is meaningless, so only a "continue anyway / cancel" choice is
 * offered (proceeding routes through onBreak). Mirrors the styling of
 * `showIsADeleteChoiceDialog`.
 * @param {{cascadable:boolean, breaks:boolean, pairs:Array<Object>}} info -
 *   Result of `describeVirtualJoinKeyEdit` (or a combined equivalent).
 * @param {Object} cfg
 * @param {Function} cfg.onCascade - Called to update the linked records (cascade).
 * @param {Function} cfg.onBreak - Called to proceed without updating linked records.
 * @param {Function} [cfg.onCancel] - Called when the user cancels.
 */
function showJoinKeyEditChoiceDialog(info, { onCascade, onBreak, onCancel }) {
  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay';
  overlay.setAttribute('data-testid', 'joinkey-confirm-overlay');
  const dialog = document.createElement('div');
  dialog.className = 'confirm-dialog';
  const msg = document.createElement('p');
  msg.className = 'confirm-dialog-message';
  const records = describeJoinKeyPairs(info.pairs);
  msg.textContent = info.cascadable
    ? tf('relation.virtual.joinkey_confirm_cascade_msg', { records })
    : tf('relation.virtual.joinkey_confirm_break_msg', { records });
  dialog.appendChild(msg);

  const btnRow = document.createElement('div');
  btnRow.className = 'confirm-dialog-buttons';
  btnRow.style.flexWrap = 'wrap';
  const mkBtn = (cls, label, testid, handler) => {
    const b = document.createElement('button');
    b.className = cls;
    b.textContent = label;
    b.setAttribute('data-testid', testid);
    b.addEventListener('click', () => { overlay.remove(); if (handler) handler(); });
    return b;
  };

  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'btn btn-outline';
  cancelBtn.textContent = t('relation.common.cancel');
  cancelBtn.setAttribute('data-testid', 'button-joinkey-cancel');
  cancelBtn.addEventListener('click', () => { overlay.remove(); if (onCancel) onCancel(); });
  btnRow.appendChild(cancelBtn);

  let focusBtn;
  if (info.cascadable) {
    // Some counterpart is editable: offer both cascade and break.
    btnRow.appendChild(mkBtn('btn btn-outline', t('relation.virtual.joinkey_btn_break'), 'button-joinkey-break', onBreak));
    focusBtn = mkBtn('btn btn-primary', t('relation.virtual.joinkey_btn_cascade'), 'button-joinkey-cascade', onCascade);
    btnRow.appendChild(focusBtn);
  } else {
    // Nothing can be cascaded: the only way forward breaks the link.
    focusBtn = mkBtn('btn btn-danger', t('relation.virtual.joinkey_btn_break_only'), 'button-joinkey-break', onBreak);
    btnRow.appendChild(focusBtn);
  }

  dialog.appendChild(btnRow);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
  if (focusBtn) focusBtn.focus();
}

/**
 * @function combineJoinKeyInfos
 * @description Merges several `describeVirtualJoinKeyEdit` results (one per changed
 * join-key column) into a single info object for one consolidated confirmation
 * dialog. Pairs are de-duplicated by relation + source column (keeping the largest
 * record count); `cascadable`/`breaks` are OR-ed across all infos.
 * @param {Array<Object>} infos
 * @returns {{isJoinKey:boolean, cascadable:boolean, breaks:boolean, pairs:Array<Object>}}
 */
function combineJoinKeyInfos(infos) {
  const out = { isJoinKey: false, cascadable: false, breaks: false, pairs: [] };
  const byKey = new Map();
  (infos || []).forEach(info => {
    if (!info || !info.isJoinKey) return;
    out.isJoinKey = true;
    if (info.cascadable) out.cascadable = true;
    if (info.breaks) out.breaks = true;
    (info.pairs || []).forEach(p => {
      const key = p.relationName + '\u0000' + p.sourceColName;
      const prev = byKey.get(key);
      if (!prev || p.recordCount > prev.recordCount) byKey.set(key, p);
    });
  });
  out.pairs = Array.from(byKey.values());
  return out;
}

/**
 * @function buildVirtualSegmentChoicePanel
 * @description For a virtual (editable join) relation's new-record form, builds a panel that lets the
 * user pick, per source segment, whether to "create new" or "use existing" and (for existing) choose
 * the record to link. Toggling "use existing" disables that segment's form fields. Exposes
 * `_collectChoices()` (returns `{choices, invalid}` for `createVirtualRecord`) and `_reset()`.
 * @param {Object} st - Relation state object (must be a virtual relation).
 * @param {HTMLElement} container - The form container holding the per-field inputs.
 * @returns {HTMLElement|null} The panel element, or null when not applicable.
 */
function buildVirtualSegmentChoicePanel(st, container) {
  const rel = st.relation;
  if (!isVirtualRelation(rel) || !rel._virtual || rel._virtual.provenanceLost) return null;
  const v = rel._virtual;
  const segChoices = getVirtualSegmentChoices(rel);
  if (!segChoices.length) return null;

  const panel = document.createElement('div');
  panel.className = 'virtual-segment-choices';
  let html = `<div class="virtual-segment-choices-title">${escapeHtml(t('relation.virtual.link_title'))}</div>`;
  segChoices.forEach(sc => {
    const hasRecords = sc.records.length > 0;
    const optsHtml = sc.records.map(r => {
      const idStr = escapeHtml(String(r.id));
      const lbl = r.label ? `#${idStr} — ${escapeHtml(r.label)}` : `#${idStr}`;
      return `<option value="${idStr}">${lbl}</option>`;
    }).join('');
    html += `
      <div class="virtual-segment-choice" data-segment="${sc.segmentId}">
        <span class="virtual-segment-name">${escapeHtml(sc.relationName)}</span>
        <label class="virtual-segment-radio"><input type="radio" name="vseg-${sc.segmentId}" value="new" checked data-testid="radio-vseg-new-${sc.segmentId}"> ${escapeHtml(t('relation.virtual.link_create_new'))}</label>
        <label class="virtual-segment-radio"><input type="radio" name="vseg-${sc.segmentId}" value="existing"${hasRecords ? '' : ' disabled'} data-testid="radio-vseg-existing-${sc.segmentId}"> ${escapeHtml(t('relation.virtual.link_use_existing'))}</label>
        <select class="virtual-segment-existing-select" data-segment="${sc.segmentId}" data-testid="select-vseg-existing-${sc.segmentId}" disabled hidden>
          <option value="">${escapeHtml(hasRecords ? t('relation.virtual.link_select_record') : t('relation.virtual.link_no_records'))}</option>
          ${optsHtml}
        </select>
      </div>`;
  });
  panel.innerHTML = html;

  const setSegmentFieldsEnabled = (segId, enabled) => {
    v.colProv.forEach((cp, ci) => {
      if (cp.segmentId !== segId) return;
      const field = container.querySelector(`[data-field-col="${ci}"]`);
      if (!field) return;
      field.classList.toggle('virtual-field-disabled', !enabled);
      field.querySelectorAll('input, select, textarea, button').forEach(elm => { elm.disabled = !enabled; });
    });
  };

  panel.addEventListener('change', (e) => {
    const radio = e.target.closest('input[type="radio"]');
    if (!radio) return;
    const row = radio.closest('.virtual-segment-choice');
    if (!row) return;
    const segId = parseInt(row.dataset.segment);
    const useExisting = radio.value === 'existing' && radio.checked;
    const sel = row.querySelector('.virtual-segment-existing-select');
    if (sel) { sel.disabled = !useExisting; sel.hidden = !useExisting; }
    setSegmentFieldsEnabled(segId, !useExisting);
  });

  panel._collectChoices = () => {
    const choices = {};
    let invalid = false;
    panel.querySelectorAll('.virtual-segment-choice').forEach(row => {
      const segId = parseInt(row.dataset.segment);
      const checked = row.querySelector('input[type="radio"]:checked');
      if (checked && checked.value === 'existing') {
        const sel = row.querySelector('.virtual-segment-existing-select');
        const recordId = sel ? sel.value : '';
        if (recordId === '' || recordId == null) { invalid = true; return; }
        choices[segId] = { mode: 'existing', recordId };
      }
    });
    return { choices, invalid };
  };

  panel._reset = () => {
    panel.querySelectorAll('.virtual-segment-choice').forEach(row => {
      const segId = parseInt(row.dataset.segment);
      const newRadio = row.querySelector('input[type="radio"][value="new"]');
      if (newRadio) newRadio.checked = true;
      const sel = row.querySelector('.virtual-segment-existing-select');
      if (sel) { sel.disabled = true; sel.hidden = true; sel.value = ''; }
      setSegmentFieldsEnabled(segId, true);
    });
  };

  return panel;
}

/**
 * @function showAnchoredSortChoiceDialog
 * @description Shown when the user triggers Insert Above / Insert Below while
 * value sorting is active. Never clears sorting silently — offers an explicit
 * choice to switch to manual order on save, create while keeping the active
 * value sort, or cancel.
 */
function showAnchoredSortChoiceDialog(st, opts) {
  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay';
  overlay.style.zIndex = '100002';
  overlay.dataset.testid = 'anchor-sort-choice-dialog';

  const dialog = document.createElement('div');
  dialog.className = 'confirm-dialog';
  dialog.style.width = 'min(480px, calc(100vw - 16px))';
  dialog.style.maxWidth = 'calc(100vw - 16px)';
  dialog.innerHTML = `
    <h3 style="margin:0 0 8px 0;">${escapeHtml(t('relation.rowops.sort_active_title'))}</h3>
    <p class="confirm-dialog-message" style="margin:0 0 14px 0;">${escapeHtml(t('relation.rowops.sort_active_msg'))}</p>
    <div class="confirm-dialog-buttons" style="display:flex;flex-direction:column;gap:8px;align-items:stretch;">
      <button type="button" class="btn btn-primary" data-choice="switch-manual" data-testid="button-anchor-switch-manual">${escapeHtml(t('relation.rowops.switch_to_manual_order'))}</button>
      <button type="button" class="btn btn-outline" data-choice="keep-sort" data-testid="button-anchor-keep-sort">${escapeHtml(t('relation.rowops.keep_active_sort'))}</button>
      <button type="button" class="btn btn-outline" data-choice="cancel" data-testid="button-anchor-sort-cancel">${escapeHtml(t('relation.common.cancel'))}</button>
    </div>
  `;

  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  const close = () => overlay.remove();
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  dialog.querySelector('[data-choice="cancel"]').addEventListener('click', close);
  dialog.querySelector('[data-choice="switch-manual"]').addEventListener('click', () => {
    close();
    showRowNewDialog(st, -1, opts.mode || 'new', {
      anchorId: opts.anchorId,
      anchorRow: opts.anchorRow,
      side: opts.side,
      anchorLabel: opts.anchorLabel,
      sortChoice: 'switch-manual'
    });
  });
  dialog.querySelector('[data-choice="keep-sort"]').addEventListener('click', () => {
    close();
    showRowNewDialog(st, -1, opts.mode || 'new', {
      anchorId: opts.anchorId,
      anchorRow: opts.anchorRow,
      side: opts.side,
      anchorLabel: opts.anchorLabel,
      sortChoice: 'keep-sort'
    });
  });
}

/**
 * @function showAnchorMissingDialog
 * @description Shown at save time if the anchor row disappeared while the user
 * was filling out the New form. Keeps the New dialog and user draft intact and
 * asks the user to choose a new position (start, end, another existing row) or
 * go back to the draft.
 */
function showAnchorMissingDialog(st, activeAnchor, onPick) {
  const existing = document.querySelector('[data-testid="anchor-missing-prompt"]');
  if (existing) existing.remove();

  const items = (st.relation && Array.isArray(st.relation.items)) ? st.relation.items : [];
  const orderedIndices = items.map((_, i) => i);
  sortIndicesByManualOrder(st, orderedIndices);

  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay';
  overlay.style.zIndex = '100003';
  overlay.dataset.testid = 'anchor-missing-prompt';

  const rowOptionsHtml = orderedIndices.map((idx) => {
    const row = items[idx];
    const id = getRowId(st, row);
    const label = describeAnchorRow(st, row) || ('#' + (idx + 1));
    const val = id !== null && id !== undefined ? String(id) : String(idx);
    return `<option value="${escapeHtml(val)}" data-row-idx="${idx}">${escapeHtml(label)}</option>`;
  }).join('');

  const pickAnotherHtml = orderedIndices.length > 0 ? `
    <div style="margin:10px 0;padding:10px;border:1px solid var(--border-color,#d1d5db);border-radius:6px;display:flex;flex-direction:column;gap:6px;">
      <label style="font-size:12px;font-weight:600;">${escapeHtml(t('relation.rowops.place_near_row'))}</label>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
        <select class="anchor-replacement-side" data-testid="select-anchor-replacement-side" style="flex:0 0 auto;max-width:100%;">
          <option value="above" ${activeAnchor && activeAnchor.side === 'above' ? 'selected' : ''}>${escapeHtml(t('relation.lineops.insert_above'))}</option>
          <option value="below" ${!activeAnchor || activeAnchor.side !== 'above' ? 'selected' : ''}>${escapeHtml(t('relation.lineops.insert_below'))}</option>
        </select>
        <select class="anchor-replacement-row" data-testid="select-anchor-replacement" style="flex:1 1 120px;min-width:0;max-width:100%;">
          ${rowOptionsHtml}
        </select>
        <button type="button" class="btn btn-primary" data-action="apply-replacement" data-testid="button-anchor-pos-apply">${escapeHtml(t('relation.common.save'))}</button>
      </div>
    </div>
  ` : '';

  const dialog = document.createElement('div');
  dialog.className = 'confirm-dialog';
  dialog.style.width = 'min(500px, calc(100vw - 16px))';
  dialog.style.maxWidth = 'calc(100vw - 16px)';
  dialog.innerHTML = `
    <h3 style="margin:0 0 8px 0;">${escapeHtml(t('relation.rowops.anchor_missing_title'))}</h3>
    <p class="confirm-dialog-message" style="margin:0 0 12px 0;">${escapeHtml(t('relation.rowops.anchor_missing_msg'))}</p>
    ${pickAnotherHtml}
    <div class="confirm-dialog-buttons" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
      <button type="button" class="btn btn-outline" data-action="cancel" data-testid="button-anchor-pos-cancel">${escapeHtml(t('relation.rowops.back_to_draft'))}</button>
      <button type="button" class="btn btn-outline" data-action="start" data-testid="button-anchor-pos-start">${escapeHtml(t('relation.rowops.place_at_start'))}</button>
      <button type="button" class="btn btn-primary" data-action="end" data-testid="button-anchor-pos-end">${escapeHtml(t('relation.rowops.place_at_end'))}</button>
    </div>
  `;

  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  const close = () => overlay.remove();
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  dialog.querySelector('[data-action="cancel"]').addEventListener('click', close);
  dialog.querySelector('[data-action="start"]').addEventListener('click', () => {
    close();
    onPick({ fallbackPosition: 'start' });
  });
  dialog.querySelector('[data-action="end"]').addEventListener('click', () => {
    close();
    onPick({ fallbackPosition: 'end' });
  });
  const applyBtn = dialog.querySelector('[data-action="apply-replacement"]');
  if (applyBtn) {
    applyBtn.addEventListener('click', () => {
      const selRow = dialog.querySelector('.anchor-replacement-row');
      const selSide = dialog.querySelector('.anchor-replacement-side');
      const opt = selRow && selRow.selectedOptions && selRow.selectedOptions[0];
      const idx = opt ? parseInt(opt.dataset.rowIdx, 10) : -1;
      const pickedRow = idx >= 0 ? items[idx] : null;
      const pickedId = pickedRow ? getRowId(st, pickedRow) : null;
      close();
      onPick({
        fallbackPosition: null,
        anchorId: pickedId,
        anchorRow: pickedRow,
        side: selSide ? selSide.value : 'below',
        anchorLabel: pickedRow ? describeAnchorRow(st, pickedRow) : ''
      });
    });
  }
}

/**
 * @function revealHiddenRowById
 * @description Explicitly clears active filters / quick search / group-by filter
 * (only when the user clicks "Show row"), re-renders, navigates to the page
 * containing the target row, and highlights it.
 */
function revealHiddenRowById(st, recordId, recordRow) {
  setFilters(st, {});
  setQuickSearchText(st, '');
  setGroupBySelectedValues(st, {});
  renderTable(st);
  const idx = findRowIndexById(st, recordId, recordRow);
  if (idx === -1) return;
  const sorted = getSortedIndices(st) || [];
  const pos = sorted.indexOf(idx);
  const pageSize = getPageSize(st);
  if (pos >= 0 && pageSize !== 'all' && Number.isFinite(pageSize) && pageSize > 0) {
    const targetPage = Math.floor(pos / pageSize) + 1;
    setCurrentPage(st, targetPage);
  }
  setHighlightedRow(st, idx);
  renderTable(st);
}

/**
 * @function startAnchoredInsert
 * @description Entry point for Insert Above / Insert Below from both the row
 * context menu (Table & Spreadsheet) and the Spreadsheet toolbar/row header.
 * Resolves anchor identity by ID, checks cardinality, and asks explicitly how
 * to handle active value sorting when present.
 *
 * @param {Object} st - Relation state.
 * @param {Object} opts
 * @param {*}      opts.anchorId - Canonical ID of the anchor row.
 * @param {Array}  [opts.anchorRow] - Fallback row ref for ID-less relations.
 * @param {'above'|'below'} [opts.side='below'] - Placement relative to anchor.
 * @param {'new'|'new-fast'} [opts.mode='new'] - New dialog mode.
 */
export function startAnchoredInsert(st, opts = {}) {
  if (isCardinalityMaxReached(st)) {
    showToast(tf('relation.toast.max_records', { max: st.rel_options.cardinality_max }), 'warning');
    return;
  }
  const side = opts.side === 'above' ? 'above' : 'below';
  const mode = opts.mode || 'new';
  let anchorRow = opts.anchorRow || null;
  let anchorId = opts.anchorId !== undefined ? opts.anchorId : (anchorRow ? getRowId(st, anchorRow) : null);
  if (!anchorRow && anchorId !== null && anchorId !== undefined) {
    const idx = findRowIndexById(st, anchorId, null);
    if (idx >= 0) anchorRow = st.relation.items[idx];
  }
  const anchorLabel = anchorRow ? describeAnchorRow(st, anchorRow) : (anchorId !== null && anchorId !== undefined ? '#' + String(anchorId) : '');
  const activeSort = getSortCriteria(st);
  if (Array.isArray(activeSort) && activeSort.length > 0) {
    showAnchoredSortChoiceDialog(st, { anchorId, anchorRow, side, anchorLabel, mode });
    return;
  }
  showRowNewDialog(st, -1, mode, {
    anchorId,
    anchorRow,
    side,
    anchorLabel,
    sortChoice: 'manual'
  });
}

/**
 * @function showRowNewDialog
 * @description Opens a new record creation dialog (or new-fast variant). Builds a default row with
 * type-appropriate initial values (negative ID, false for booleans, generated guid/ulid/fid, empty
 * objects for i18n/object, etc.). Pre-fills association counterpart references when creating from
 * within a parent association context, and pre-fills the hierarchy parent from context when
 * hierarchy is enabled. When `anchorOptions` is supplied, inserts the new record into manual order
 * above/below the anchor (re-resolved by ID at save time) with full Undo support.
 * @param {Object} st - Relation state object
 * @param {number} rowIdx - Row index (unused, typically -1 for new)
 * @param {string} [mode='new'] - 'new' for full form, 'new-fast' for mandatory-only form
 * @param {Object|null} [anchorOptions=null] - Optional anchored insert descriptor `{ anchorId, anchorRow, side, anchorLabel, sortChoice }`
 */
export function showRowNewDialog(st, rowIdx, mode = 'new', anchorOptions = null) {
  const editingRelation = st.relation;
  closeAllMenus();

  const activeAnchor = anchorOptions ? { ...anchorOptions, fallbackPosition: null } : null;

  if (!isTemplateMode(st) && st.rel_options && st.rel_options.show_is_a && _deps.getIsAChain && _deps.ensureInstanceColumns) {
    const _isaChain = _deps.getIsAChain(st.relation.name);
    if (_isaChain && _isaChain.length > 0) {
      _deps.ensureInstanceColumns(st, st.relation.name);
    }
  }

  const defaultRow = st.columnTypes.map((type, idx) => {
    if (type === 'id') return getNextNegativeId(st);
    const att = getAtt(st, idx);
    if (att && att.default_value !== undefined && att.default_value !== null) return cloneRowValue(att.default_value);
    if (type === 'boolean') return false;
    if (type === 'guid') return generateGuid();
    if (type === 'ulid') return generateUlid();
    if (type === 'fid') return generateFid(st, idx, null);
    if (type === 'code') return { code: '', language: 'javascript', function_name: '', parameters: [], return_type: '', expected_result: '' };
    if (type === 'credit_card') return { masked_number: '', last4: '', cardholder_name: '', card_network: '', expiry_month: null, expiry_year: null, payment_token: '' };
    if (type === 'bank_account') return { iban: '', bic_swift: '', bank_name: '', account_holder: '', account_type: 'current', currency: 'EUR' };
    if (type === 'regular_expression') return { pattern: '', flags: '', test_cases: [] };
    if (isAssociationAtt(att)) return createEmptyAssociationRelation();
    if (type === 'relation') return null;
    if (type === 'i18n') return {};
    if (type === 'object') return {};
    if (type === 'int' || type === 'float') return null;
    return null;
  });

  // In hierarchy mode, pre-fill the parent column from the anchor's parent (or active hierarchy level).
  if (st.rel_options && st.rel_options.show_hierarchy && st.rel_options.hierarchy_column) {
    const hColIdx = st.columnNames.indexOf(st.rel_options.hierarchy_column);
    if (hColIdx >= 0) {
      let contextParent = '';
      if (activeAnchor) {
        const aIdx = findRowIndexById(st, activeAnchor.anchorId, activeAnchor.anchorRow);
        if (aIdx >= 0 && st.relation.items[aIdx]) {
          contextParent = getHierarchyParentId(st, st.relation.items[aIdx]);
        } else {
          const curH = getCurrentHierarchyValue(st);
          contextParent = curH === null || curH === undefined ? (st.rel_options.hierarchy_root_value ?? '') : String(curH);
        }
      } else {
        const curH = getCurrentHierarchyValue(st);
        contextParent = curH === null || curH === undefined ? (st.rel_options.hierarchy_root_value ?? '') : String(curH);
      }
      const hAtt = getAtt(st, hColIdx);
      const hType = st.columnTypes[hColIdx];
      if (isAssociationAtt(hAtt)) {
        if (contextParent !== '') {
          defaultRow[hColIdx] = {
            pot: 'relation',
            columns: { id: 'id', entity: 'string', foreign_key: 'string' },
            rel_options: {},
            options: {},
            items: [[1, st.relation.name || '', String(contextParent)]]
          };
        } else {
          defaultRow[hColIdx] = createEmptyAssociationRelation();
        }
      } else if (contextParent !== '') {
        defaultRow[hColIdx] = hType === 'int' && /^-?\d+$/.test(String(contextParent))
          ? parseInt(contextParent, 10)
          : contextParent;
      } else {
        defaultRow[hColIdx] = st.rel_options.hierarchy_root_value ?? '';
      }
    }
  }
  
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

  const initialRow = defaultRow.map(cloneRowValue);
  const title = mode === 'new-fast' ? t('relation.dialog.new_fast_record') : t('relation.dialog.new_record');
  
  let footerButtons = '';
  footerButtons += `<button class="btn btn-outline clear-form">${t('relation.dialog.clear_form')}</button>`;
  if (mode === 'new-fast') {
    footerButtons += `<button class="btn btn-outline toggle-new-fast-fields" type="button">${t('relation.dialog.show_all_fields')}</button>`;
  }
  footerButtons += `<button class="btn btn-primary save-record">${t('relation.common.save')}</button>`;
  footerButtons += `<button class="btn btn-primary save-and-new">${t('relation.dialog.save_and_new')}</button>`;
  
  showContentBasedOnMode(st, (container) => {
    let _datapotAttrs = [];
    let _virtualChoicePanel = null;
    const renderNewForm = () => {
      container.innerHTML = generateRowFormattedContent(st, defaultRow, 'new');
      initRelationFieldsInContainer(container, st, defaultRow, 'new');
      initFileFieldsInContainer(container, st, defaultRow, 'new');
      initLookupDependencyListeners(container, st, defaultRow);
      initConditionalRules(container, st, defaultRow);
      _datapotAttrs = injectDatapotUi(container, st);
      attachLiveFieldValidation(container, {
        st,
        excludeRowIdx: -1,
        getBaseRow: () => defaultRow,
      });
      if (mode === 'new-fast') setNewFastFieldsExpanded(container, st, false);
      if (isVirtualRelation(st.relation)) {
        _virtualChoicePanel = buildVirtualSegmentChoicePanel(st, container);
        if (_virtualChoicePanel) container.insertBefore(_virtualChoicePanel, container.firstChild);
      }
      if (activeAnchor) {
        const banner = document.createElement('div');
        banner.className = 'anchor-insert-banner';
        banner.dataset.testid = 'anchor-insert-banner';
        banner.style.cssText = 'margin:0 0 10px 0;padding:8px 10px;border-radius:6px;background:var(--surface-2,#f3f4f6);border:1px solid var(--border-color,#d1d5db);font-size:12px;display:flex;flex-direction:column;gap:2px;';
        const key = activeAnchor.side === 'above' ? 'relation.rowops.inserting_above' : 'relation.rowops.inserting_below';
        const anchorText = tf(key, { anchor: activeAnchor.anchorLabel || ('#' + String(activeAnchor.anchorId ?? '')) });
        let subText = '';
        if (activeAnchor.sortChoice === 'switch-manual') subText = t('relation.rowops.will_switch_manual');
        else if (activeAnchor.sortChoice === 'keep-sort') subText = t('relation.rowops.keeping_active_sort');
        banner.innerHTML = `<strong>${escapeHtml(anchorText)}</strong>${subText ? `<span>${escapeHtml(subText)}</span>` : ''}`;
        container.insertBefore(banner, container.firstChild);
      }
    };
    renderNewForm();

    /** @function clearForm @description Resets all form inputs to their default/empty values. Handles each type specifically: associations get empty relation, pointers get empty pointer, multi-value editors get empty arrays, i18n/object editors get empty objects, boolean unchecks, selects reset to index 0, radios uncheck all, and text inputs clear. */
    const clearForm = () => {
      defaultRow.splice(0, defaultRow.length, ...initialRow.map(cloneRowValue));
      const idColIdx = st.columnTypes.findIndex((type) => type === 'id');
      if (idColIdx !== -1) defaultRow[idColIdx] = getNextNegativeId(st);
      st.columnTypes.forEach((type, colIdx) => {
        if (type === 'guid') defaultRow[colIdx] = generateGuid();
        if (type === 'ulid') defaultRow[colIdx] = generateUlid();
        if (type === 'fid') defaultRow[colIdx] = generateFid(st, colIdx, defaultRow);
      });
      renderNewForm();
      clearInlineValidations(container);
      syncNewFastToggleButton(container, false);
      findFirstVisibleFocusable(container, true)?.focus();
    };
    
    /** @function collectFormData @description Collects all form input values into a new row array. Iterates each column and reads its value from the DOM using type-specific queries: boolean→checked, number→parseNumberInput, int/float→parse, range→range-number input, radio→checked value, credit_card/bank_account/regex/code→form `_getValue` accessor, guid/ulid/fid/isbn→wrapper input. Falls back to defaultRow for relation/file/i18n/object types (mutated in-place). @returns {Array} New row data array */
    const collectFormData = () => {
      const newRow = [...defaultRow];
      st.columnNames.forEach((name, colIdx) => {
        const type = st.columnTypes[colIdx];
        if (isDerivedField(st, colIdx)) {
          newRow[colIdx] = null;
          return;
        }
        if (type === 'id') {
          newRow[colIdx] = getNextNegativeId(st);
        } else if (type === 'relation') {
          newRow[colIdx] = defaultRow[colIdx];
        } else if (type === 'file') {
          newRow[colIdx] = defaultRow[colIdx];
        } else if (type === 'i18n' || type === 'object' || type === 'bundle') {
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
    
    /** @function saveRecord @description Collects form data, validates, re-resolves anchor if anchored (preserving draft on missing anchor), cleans multi-kind values, stamps audit fields, appends the new row, places it in manual order, clears derived cache, logs the operation, syncs bidirectional association counterparts, updates select supplementary data, and re-renders the table. */
    const saveRecord = (onMissingAnchorResolved = null) => {
      if (editingRelation !== st.relation) return false;
      const tamperedDerived = st.columnNames.some((_, colIdx) => {
        if (!isDerivedField(st, colIdx)) return false;
        const inp = container.querySelector(`input[data-col="${colIdx}"], select[data-col="${colIdx}"], textarea[data-col="${colIdx}"]`);
        return !!(inp && String(inp.value ?? '').trim() !== '');
      });
      if (tamperedDerived) {
        showToast(t('relation.spreadsheet.readonly_derived'), 'error');
        return false;
      }
      const newRow = collectFormData();
      if (mode === 'new-fast' && !hasNonEmptyEditableValue(st, newRow)) {
        showToast(t('relation.dialog.new_fast_empty_error'), 'error');
        findFirstVisibleFocusable(container, true)?.focus();
        return false;
      }
      const vr = evaluateRow(st, newRow, {
        excludeRowIdx: -1,
        getAtt: (s, c) => getAtt(s, c),
        getLabel: (s, c) => getAttDisplayName(s, c),
      });
      renderInlineValidations(container, vr);
      if (vr.corrections.length > 0) {
        showToast(vr.corrections.map(r => r.message).join('\n'), 'success');
      }
      if (vr.hasErrors) {
        showToast(vr.errors.map(r => r.message).join('\n'), 'error');
        if (mode === 'new-fast') {
          setNewFastFieldsExpanded(container, st, true);
          const toggle = container.closest('.detail-panel-content, .nested-relation-dialog')?.querySelector('.toggle-new-fast-fields');
          if (toggle) toggle.textContent = t('relation.dialog.show_fewer_fields');
        }
        scrollFirstErrorIntoView(container);
        return false;
      }
      if (vr.warnings.length > 0) {
        showToast(vr.warnings.map(r => r.message).join('\n'), 'warning');
      }

      // Re-resolve anchor by ID at save time; if the anchor disappeared, keep the
      // draft form open and ask the user for a new position.
      if (activeAnchor && !activeAnchor.fallbackPosition) {
        const resolvedAnchorIdx = findRowIndexById(st, activeAnchor.anchorId, activeAnchor.anchorRow);
        if (resolvedAnchorIdx === -1) {
          showAnchorMissingDialog(st, activeAnchor, (picked) => {
            if (!picked) return;
            if (picked.fallbackPosition) {
              activeAnchor.fallbackPosition = picked.fallbackPosition;
            } else {
              activeAnchor.fallbackPosition = null;
              activeAnchor.anchorId = picked.anchorId;
              activeAnchor.anchorRow = picked.anchorRow;
              activeAnchor.side = picked.side || activeAnchor.side;
              activeAnchor.anchorLabel = picked.anchorLabel || activeAnchor.anchorLabel;
            }
            if (typeof onMissingAnchorResolved === 'function') {
              onMissingAnchorResolved();
            }
          });
          return false;
        }
      }

      // Virtual (editable join) relation: create records in each source segment,
      // or link to an existing record per the user's per-segment choices.
      if (isVirtualRelation(st.relation)) {
        let segmentChoices;
        if (_virtualChoicePanel && _virtualChoicePanel._collectChoices) {
          const cc = _virtualChoicePanel._collectChoices();
          if (cc.invalid) {
            showToast(t('relation.virtual.err_pick_existing'), 'error');
            return false;
          }
          segmentChoices = cc.choices;
        }
        const res = createVirtualRecord(st.relation, newRow, segmentChoices);
        if (!res.ok) {
          const generic = t('relation.virtual.err_create');
          const specificKey = res.reason ? 'relation.virtual.err_create_' + res.reason : null;
          const specific = specificKey ? t(specificKey) : null;
          // t() returns the key itself when missing; fall back to the generic message then.
          showToast(specific && specific !== specificKey ? specific : generic, 'error');
          return false;
        }
        setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
        setSortedIndices(st, [...getFilteredIndices(st)]);
        notifyRelationMutated(st);
        const linked = res.existingCount || 0;
        if (linked > 0) {
          showToast(tf('relation.virtual.created_linked', { created: res.newCount || 0, linked }), 'success');
        } else {
          showToast(tf('relation.virtual.created', { count: res.newCount != null ? res.newCount : (res.created || []).length }), 'success');
        }
        return { ok: true, createdRow: newRow, virtual: true };
      }

      let _datapotState = null;
      if (_datapotAttrs && _datapotAttrs.length > 0) {
        try { _datapotState = collectDatapotState(container, _datapotAttrs); } catch (_) { _datapotState = null; }
      }
      st.columnNames.forEach(function(cName, ci) {
        var cAtt = getAtt(st, ci);
        if (cAtt && isMultiKind(cAtt)) {
          var activeKind = getActiveKind(cAtt);
          if (newRow[ci] && typeof newRow[ci] === 'object') {
            newRow[ci] = cleanMultiKindForSave(newRow[ci], activeKind);
          }
        }
      });
      stampAuditFields(st, newRow, true);

      const orderSnapshot = activeAnchor ? captureManualOrderSnapshot(st) : null;
      const prevSortCriteria = activeAnchor ? JSON.parse(JSON.stringify(getSortCriteria(st) || [])) : null;

      if (!isTemplateMode(st) && st.rel_options && st.rel_options.show_is_a && _deps.cascadeUpCreate && _deps.getIsAChain) {
        const _isaChain = _deps.getIsAChain(st.relation.name);
        if (_isaChain && _isaChain.length > 0) {
          const _res = _deps.cascadeUpCreate(st, newRow, st.relation.name);
          if (_res && _res.created > 0) {
            showToast(tf('relation.is_a.cascade_created', { count: _res.created }), 'info');
          }
        }
      }

      st.relation.items.push(newRow);
      clearDerivedCache(st);
      const newRowIdx = st.relation.items.length - 1;
      const createdId = getRowId(st, newRow);

      if (activeAnchor) {
        placeRowInManualOrder(st, newRowIdx, {
          anchorId: activeAnchor.anchorId,
          anchorRow: activeAnchor.anchorRow,
          side: activeAnchor.side,
          position: activeAnchor.fallbackPosition
        });
        if (activeAnchor.sortChoice === 'switch-manual') {
          setSortCriteria(st, []);
        }
      }

      setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
      setSortedIndices(st, [...getFilteredIndices(st)]);
      if (_deps.clearDerivedCache) _deps.clearDerivedCache(st);
      logOperation(st, {
        op: 'add_row',
        record: buildRowRecord(st, newRow),
        ...(activeAnchor ? {
          anchored: true,
          anchor_id: activeAnchor.anchorId,
          side: activeAnchor.side,
          fallback_position: activeAnchor.fallbackPosition || null
        } : {})
      });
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
                  if (!isTemplateMode(st)) syncCounterpartAssociation(counterpartName, counterpartId, myEntityName, myRowId, 'add', counterpartAttName);
                });
              }
            }
          }
        }
      });
      updateSelectSupplementaryOnSave(st, newRow);
      if (_datapotAttrs && _datapotAttrs.length > 0 && _datapotState) {
        const idColIdx = st.columnTypes.findIndex(tt => tt === 'id');
        const recordId = idColIdx !== -1 ? newRow[idColIdx] : newRowIdx;
        recordDatapotSets(st, recordId, newRow, _datapotAttrs, _datapotState, (err) => {
          showToast('DataPot: ' + err.message, 'warning');
        });
      }
      notifyRelationMutated(st);

      let undoEntry = null;
      if (activeAnchor) {
        const switchedToManual = activeAnchor.sortChoice === 'switch-manual';
        undoEntry = {
          undone: false,
          undo: () => {
            if (undoEntry.undone) return false;
            undoEntry.undone = true;
            const currentIdx = findRowIndexById(st, createdId, newRow);
            if (currentIdx !== -1) {
              st.relation.items.splice(currentIdx, 1);
            }
            restoreManualOrderSnapshot(st, orderSnapshot);
            if (switchedToManual && prevSortCriteria) {
              setSortCriteria(st, prevSortCriteria);
            }
            if (_deps.clearDerivedCache) _deps.clearDerivedCache(st);
            setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
            setSortedIndices(st, [...getFilteredIndices(st)]);
            renderTable(st);
            outputRelationState(st);
            logOperation(st, { op: 'undo_anchored_insert', id: createdId });
            showToast(t('relation.rowops.insert_undone'), 'info');
            return true;
          }
        };
        if (!Array.isArray(st._ssUndoStack)) st._ssUndoStack = [];
        st._ssUndoStack.push(undoEntry);
      }

      const finalIdx = findRowIndexById(st, createdId, newRow);
      const visibleNow = finalIdx !== -1 && (getSortedIndices(st) || []).includes(finalIdx);
      const hasActiveFilters =
        Object.keys(getFilters(st) || {}).length > 0 ||
        (getQuickSearchText(st) || '').trim() !== '' ||
        Object.keys(getGroupBySelectedValues(st) || {}).length > 0;
      const hiddenByFilter = !visibleNow && hasActiveFilters;

      return {
        ok: true,
        createdRow: newRow,
        createdId,
        undoEntry,
        hiddenByFilter
      };
    };

    const finishSaveFlow = (isSaveAndNew, footer) => {
      const result = saveRecord(() => finishSaveFlow(isSaveAndNew, footer));
      if (!result || result === false) return;
      if (st._onNewRecordSaved) st._onNewRecordSaved(result.createdRow || st.relation.items[st.relation.items.length - 1]);

      const toastMsg = isSaveAndNew ? t('relation.toast.record_created_form') : t('relation.toast.record_created');
      if (!result.virtual) {
        if (result.undoEntry) {
          showToast(toastMsg, 'success', 8000, {
            actionLabel: t('relation.toast.undo'),
            onAction: () => result.undoEntry.undo()
          });
        } else {
          showToast(toastMsg, 'success');
        }
      }

      if (result.hiddenByFilter) {
        showToast(t('relation.rowops.hidden_by_filter'), 'warning', 10000, {
          actionLabel: t('relation.rowops.show_hidden_row'),
          onAction: () => revealHiddenRowById(st, result.createdId, result.createdRow)
        });
      }

      if (isSaveAndNew) {
        if (activeAnchor && activeAnchor.side === 'below' && result.createdRow) {
          activeAnchor.anchorId = result.createdId;
          activeAnchor.anchorRow = result.createdRow;
          activeAnchor.anchorLabel = describeAnchorRow(st, result.createdRow) || activeAnchor.anchorLabel;
          activeAnchor.fallbackPosition = null;
        }
        clearForm();
        const toggle = footer && footer.querySelector('.toggle-new-fast-fields');
        if (toggle) toggle.textContent = t('relation.dialog.show_all_fields');
      } else {
        closeRowOperationPanel(st);
      }
    };
    
    setTimeout(() => {
      const footer = container.closest('.detail-panel-content, .nested-relation-dialog')?.querySelector('.detail-panel-footer, .filter-dialog-footer');
      if (footer) {
        footer.querySelector('.clear-form')?.addEventListener('click', clearForm);
        footer.querySelector('.toggle-new-fast-fields')?.addEventListener('click', (event) => {
          const expanded = container.dataset.newFastExpanded === 'true';
          setNewFastFieldsExpanded(container, st, !expanded, { manageFocus: true });
          event.currentTarget.textContent = t(expanded ? 'relation.dialog.show_all_fields' : 'relation.dialog.show_fewer_fields');
        });
        footer.querySelector('.save-record')?.addEventListener('click', () => {
          finishSaveFlow(false, footer);
        });
        footer.querySelector('.save-and-new')?.addEventListener('click', () => {
          finishSaveFlow(true, footer);
        });
      }
    }, 0);
  }, title, footerButtons);
}

/**
 * @function showRowPaperFormDialog
 * @description Previews configured record sheets or a blank form before printing.
 * @param {Object} st - Relation state object
 * @param {number|null} rowIdx - Originating row, or null when no record is active.
 */
export function showRowPaperFormDialog(st, rowIdx) {
  closeAllMenus();

  const title = t('relation.dialog.paper_form');
  const footerButtons = `<button class="btn btn-primary print-form" disabled>${t('relation.dialog.print')}</button>`;

  const rel = st.relation || {};
  const lang = window.currentLang || 'pt';
  let relationTitle = '';
  if (rel.title && typeof rel.title === 'object') {
    relationTitle = rel.title[lang] || rel.title.en || rel.title.pt || rel.name || '';
  } else {
    relationTitle = rel.name || '';
  }

  showContentBasedOnMode(st, (container) => {
    container.innerHTML =
      `<label>${t('relation.export.scope')} <select class="paper-scope"></select></label>
       <output class="paper-count" style="margin-inline:12px"></output>` +
      '<div class="paper-form-config" data-testid="paper-form-config"></div>' +
      '<div class="paper-form-pages" data-testid="paper-form-pages"></div>';

    const configEl = container.querySelector('.paper-form-config');
    const pagesEl = container.querySelector('.paper-form-pages');

    const snapshot = captureOutput(st, rowIdx);
    const scope = container.querySelector('.paper-scope');
    const labels = outputLabels(t);
    for (const [key, indices] of Object.entries(snapshot.scopes)) {
      const option = document.createElement('option');
      option.value = key;
      option.textContent = `${labels[key]} (${indices.length})`;
      option.disabled = !indices.length;
      scope.appendChild(option);
    }
    const blank = document.createElement('option');
    blank.value = 'blank';
    blank.textContent = t('relation.output.blank');
    scope.appendChild(blank);
    scope.value = snapshot.scopes.selected.length ? 'selected' : 'blank';
    const print = container.parentElement.querySelector('.print-form');
    pagesEl.paper = { scope, snapshot, print, count: container.querySelector('.paper-count') };
    scope.addEventListener('change', () => {
      renderPaperFormConfig(st, configEl, pagesEl, relationTitle);
      renderPaperFormPages(st, pagesEl, relationTitle);
    });
    renderPaperFormConfig(st, configEl, pagesEl, relationTitle);
    renderPaperFormPages(st, pagesEl, relationTitle);

    setTimeout(() => {
      const footer = container.closest('.detail-panel-content, .nested-relation-dialog')?.querySelector('.detail-panel-footer, .filter-dialog-footer');
      if (footer) {
        footer.querySelector('.print-form')?.addEventListener('click', () => {
          const printContent = container.querySelector('.paper-form-pages');
          if (!printContent || print.disabled) return;
          const printWindow = window.open('', '_blank');
          printWindow.document.write(`
            <html>
            <head>
              <title>${escapeHtml(relationTitle || t('relation.dialog.form_title'))}</title>
              <style>
                @page { size: A4; margin: 0; }
                body { font-family: Arial, sans-serif; margin: 0; padding: 0; color: #000; background: #fff; }
                .paper-form-page { width: 210mm; min-height: 297mm; padding: 15mm 18mm; box-sizing: border-box; background: #fff; color: #000; page-break-after: always; }
                .paper-form-page:last-child { page-break-after: auto; }
                .paper-form-title { text-align: center; margin: 0 0 8mm 0; font-size: 16pt; }
                .paper-form-field { margin-bottom: 4mm; page-break-inside: avoid; }
                .paper-form-field.has-subtable { page-break-inside: auto; }
                .paper-form-label { display: block; font-weight: bold; margin-bottom: 1.5mm; font-size: 10pt; }
                .paper-form-input-placeholder { border-bottom: 1px solid #000; }
                .paper-form-textarea-placeholder { border: 1px solid #000; }
                .paper-form-textarea-lines { border: 1px solid #000; background-image: linear-gradient(transparent calc(8mm - 1px), #999 8mm); background-size: 100% 8mm; }
                .paper-form-radio-group { display: flex; gap: 6mm; flex-wrap: wrap; }
                .paper-form-radio { display: inline-flex; align-items: center; gap: 1.5mm; font-size: 10pt; }
                .paper-form-checkbox { display: inline-flex; align-items: center; gap: 1.5mm; font-size: 10pt; }
                .paper-form-radio input, .paper-form-checkbox input { width: 4mm; height: 4mm; }
                .paper-form-boxes { display: flex; gap: 1mm; }
                .paper-form-box { width: 6mm; height: 8mm; border: 1px solid #000; }
                .paper-form-date-row { display: flex; gap: 2mm; align-items: center; font-size: 10pt; }
                .paper-form-date-row .paper-form-boxes-group { display: flex; gap: 1mm; }
                .paper-form-hint { font-size: 8pt; color: #555; margin-left: 2mm; font-style: italic; }
                .paper-form-subtable { width: 100%; border-collapse: collapse; margin-top: 1mm; }
                .paper-form-subtable th { border: 1px solid #000; font-size: 9pt; padding: 1mm 2mm; text-align: left; font-weight: bold; }
                .paper-form-subtable td { border: 1px solid #000; height: 9mm; }
                .paper-form-subtable tr { page-break-inside: avoid; }
                .paper-form-subtable-num { width: 8mm; text-align: center; color: #555; font-size: 8pt; }
                .paper-form-section { margin-bottom: 6mm; page-break-inside: auto; }
                .paper-form-section-title { font-size: 12pt; font-weight: bold; margin: 0 0 3mm 0; padding-bottom: 1mm; border-bottom: 1.5px solid #000; page-break-after: avoid; break-after: avoid; }
                .paper-form-section-body { padding-left: 4mm; border-left: 1px solid #999; }
                .paper-form-section .paper-form-section { margin-bottom: 4mm; }
                .paper-form-section .paper-form-section-title { font-size: 10.5pt; border-bottom-width: 1px; }
                .paper-form-section-empty { font-size: 9pt; color: #555; font-style: italic; }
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

/**
 * @function getPaperFormContainerKind
 * @description Returns the active container kind (`group`/`tabsheet`/`accordion`) for a column, or
 * null when the column is not a layout container. Mirrors the active-kind resolution used by the
 * on-screen form so the printed layout groups the same fields under the same section headings.
 * @param {Object} st - Relation state object
 * @param {number} colIdx - Column index
 * @returns {string|null} Container kind or null
 */
export function getPaperFormContainerKind(st, colIdx) {
  const att = getAtt(st, colIdx);
  if (att && Array.isArray(att.attribute_kind)) {
    const activeKind = getActiveKind(att);
    if (isContainerKind(activeKind)) return activeKind;
  }
  return null;
}

/**
 * @function getPaperFormContainerMemberNames
 * @description Returns the ordered member attribute names declared by a container column's config
 * (`group`/`tabsheet`/`accordion` `.dynamic_items`).
 * @param {Object} st - Relation state object
 * @param {number} colIdx - Column index of the container
 * @param {string} kind - Container kind (`group`/`tabsheet`/`accordion`)
 * @returns {string[]} Member attribute names
 */
function getPaperFormContainerMemberNames(st, colIdx, kind) {
  const att = getAtt(st, colIdx);
  if (!att) return [];
  const cfg = att[kind];
  return (cfg && Array.isArray(cfg.dynamic_items)) ? cfg.dynamic_items : [];
}

/**
 * @function isPaperFormContainerMember
 * @description Determines whether a column is a member nested inside a layout container (its
 * `in_group` points at a real group/tabsheet/accordion column). Such columns are rendered inside
 * their container's section rather than at the top level — matching the on-screen form.
 * @param {Object} st - Relation state object
 * @param {number} colIdx - Column index
 * @returns {boolean} True when the column belongs to a container
 */
function isPaperFormContainerMember(st, colIdx) {
  const att = getAtt(st, colIdx);
  if (!att || !att.in_group || att.in_group === '') return false;
  const targetIdx = st.columnNames.indexOf(att.in_group);
  if (targetIdx === -1) return false;
  return getPaperFormContainerKind(st, targetIdx) !== null;
}

/**
 * @function getPaperFormCandidates
 * @description Returns the column indices eligible for the paper form: non-id columns that are
 * visible in the `new` operation and are not members nested inside a layout container (those print
 * within their container's section instead). This keeps the printed form aligned with the on-screen
 * form's visibility flags and grouping structure.
 * @param {Object} st - Relation state object
 * @returns {number[]} Column indices
 */
export function getPaperFormCandidates(st, mode = 'new') {
  const out = [];
  st.columnNames.forEach((name, colIdx) => {
    if (st.columnTypes[colIdx] === 'id') return;
    if (!isAttVisibleInOperation(st, colIdx, mode)) return;
    if (isPaperFormContainerMember(st, colIdx)) return;
    out.push(colIdx);
  });
  return out;
}

/**
 * @function getPaperFormFieldOrder
 * @description Resolves the ordered list of column indices to include in the paper form.
 * Uses the per-relation config (`st.rel_options.paper_form.fields` — array of column names in order)
 * when present; otherwise defaults to all candidate columns (see `getPaperFormCandidates`).
 * Either way the result is constrained to the candidate set, so hidden fields and container members
 * never appear at the top level.
 * @param {Object} st - Relation state object
 * @returns {number[]} Ordered, included column indices
 */
export function getPaperFormFieldOrder(st, mode = 'new') {
  const candidates = getPaperFormCandidates(st, mode);
  const cfg = st.rel_options && st.rel_options.paper_form;
  if (cfg && Array.isArray(cfg.fields)) {
    const byName = {};
    candidates.forEach(ci => { byName[st.columnNames[ci]] = ci; });
    const ordered = [];
    const seen = new Set();
    cfg.fields.forEach(fname => {
      const ci = byName[fname];
      if (ci !== undefined && !seen.has(ci)) { ordered.push(ci); seen.add(ci); }
    });
    return ordered;
  }
  return candidates.slice();
}

/**
 * @function renderPaperFormConfig
 * @description Renders the (non-printed) per-relation configuration panel for the paper form:
 * a collapsible list of all candidate fields with include checkboxes and up/down reorder controls.
 * Changes are persisted to `st.rel_options.paper_form.fields` and trigger a live re-render of both
 * the config panel and the page preview.
 * @param {Object} st - Relation state object
 * @param {HTMLElement} configEl - Container for the config panel
 * @param {HTMLElement} pagesEl - Container for the rendered pages (re-rendered on change)
 * @param {string} relationTitle - Title shown at the top of the form
 */
export function renderPaperFormConfig(st, configEl, pagesEl, relationTitle) {
  const mode = pagesEl?.paper && pagesEl.paper.scope.value !== 'blank' ? 'view' : 'new';
  const candidates = getPaperFormCandidates(st, mode);
  const includedOrder = getPaperFormFieldOrder(st, mode);
  const includedSet = new Set(includedOrder);
  const ordered = includedOrder.slice();
  candidates.forEach(ci => { if (!includedSet.has(ci)) ordered.push(ci); });

  const open = configEl.dataset.open === 'true';

  let html = `<details class="paper-form-config-details"${open ? ' open' : ''}>`;
  html += `<summary class="paper-form-config-summary">⚙ ${escapeHtml(t('relation.paper_form.config'))}</summary>`;
  html += `<div class="paper-form-config-hint">${escapeHtml(t('relation.paper_form.config_hint'))}</div>`;
  html += `<div class="paper-form-config-list">`;
  ordered.forEach((ci, pos) => {
    const included = includedSet.has(ci);
    const includedPos = includedOrder.indexOf(ci);
    const label = getAttFullName(st, ci) || st.columnNames[ci];
    const isFirst = includedPos === 0;
    const isLast = includedPos === includedOrder.length - 1;
    const subMeta = getPaperFormSubTableMeta(st, ci);
    const containerKind = getPaperFormContainerKind(st, ci);
    html += `<div class="paper-form-config-row" data-col="${ci}">`;
    html += `<label class="paper-form-config-check"><input type="checkbox" class="pf-include" data-col="${ci}" data-testid="checkbox-paper-field-${ci}" ${included ? 'checked' : ''}> ${escapeHtml(label)}</label>`;
    html += `<span class="paper-form-config-actions">`;
    if (subMeta) {
      html += paperFormRowControlsHtml(st, ci, subMeta, included);
    }
    html += `<button type="button" class="pf-up" data-col="${ci}" data-testid="button-paper-up-${ci}" ${(!included || isFirst) ? 'disabled' : ''} title="${escapeHtml(t('relation.paper_form.move_up'))}">▲</button>`;
    html += `<button type="button" class="pf-down" data-col="${ci}" data-testid="button-paper-down-${ci}" ${(!included || isLast) ? 'disabled' : ''} title="${escapeHtml(t('relation.paper_form.move_down'))}">▼</button>`;
    html += `</span></div>`;
    if (containerKind) {
      const nested = collectPaperFormNestedFields(st, ci, containerKind, 1, new Set([st.columnNames[ci]]), false, mode);
      nested.forEach(n => {
        const nLabel = getAttFullName(st, n.idx) || st.columnNames[n.idx];
        const nName = st.columnNames[n.idx];
        const nExcluded = isPaperFormFieldExcluded(st, nName);
        const nDisabled = !included || n.ancestorExcluded;
        const nIncluded = included && !nExcluded && !n.ancestorExcluded;
        const rowClass = n.isContainer
          ? 'paper-form-config-row paper-form-config-subrow paper-form-config-subcontainer'
          : 'paper-form-config-row paper-form-config-subrow';
        html += `<div class="${rowClass}" data-col="${n.idx}" style="padding-left:${8 + n.depth * 16}px">`;
        html += `<label class="paper-form-config-check paper-form-config-subrow-label" title="${escapeHtml(nLabel)}"><input type="checkbox" class="pf-include-nested" data-col="${n.idx}" data-testid="checkbox-paper-nested-field-${n.idx}" ${nExcluded ? '' : 'checked'} ${nDisabled ? 'disabled' : ''}> ↳ ${escapeHtml(nLabel)}</label>`;
        html += `<span class="paper-form-config-actions">`;
        if (n.meta) html += paperFormRowControlsHtml(st, n.idx, n.meta, nIncluded);
        html += `</span></div>`;
      });
    }
  });
  html += `</div></details>`;
  configEl.innerHTML = html;

  const detailsEl = configEl.querySelector('details');
  if (detailsEl) {
    detailsEl.addEventListener('toggle', () => {
      configEl.dataset.open = detailsEl.open ? 'true' : 'false';
    });
  }

  const currentFieldNames = () => getPaperFormFieldOrder(st, mode).map(i => st.columnNames[i]);
  const persist = (fields) => {
    if (!st.rel_options.paper_form) st.rel_options.paper_form = {};
    st.rel_options.paper_form.fields = fields;
    if (typeof outputRelationState === 'function') outputRelationState(st);
  };
  const refresh = () => {
    renderPaperFormConfig(st, configEl, pagesEl, relationTitle);
    renderPaperFormPages(st, pagesEl, relationTitle);
  };
  const persistRowCount = (colName, value) => persistPaperFormRowCount(st, colName, value);
  const persistRowHeight = (colName, value) => persistPaperFormRowHeight(st, colName, value);
  const ensureColWidthEntry = (colName) => {
    if (!st.rel_options.paper_form) st.rel_options.paper_form = {};
    if (!st.rel_options.paper_form.col_widths || typeof st.rel_options.paper_form.col_widths !== 'object') {
      st.rel_options.paper_form.col_widths = {};
    }
    let entry = st.rel_options.paper_form.col_widths[colName];
    if (!entry || typeof entry !== 'object') {
      entry = {};
      st.rel_options.paper_form.col_widths[colName] = entry;
    }
    return entry;
  };
  const cleanupColWidthEntry = (colName) => {
    const cw = st.rel_options.paper_form && st.rel_options.paper_form.col_widths;
    if (!cw) return;
    const entry = cw[colName];
    if (!entry) return;
    const hasWidths = entry.widths && Object.keys(entry.widths).length > 0;
    if (!hasWidths && entry.unit !== 'mm') delete cw[colName];
  };
  const persistColWidthUnit = (colName, value) => {
    const entry = ensureColWidthEntry(colName);
    if (value === 'mm') entry.unit = 'mm';
    else delete entry.unit;
    cleanupColWidthEntry(colName);
    if (typeof outputRelationState === 'function') outputRelationState(st);
  };
  const persistColWidth = (colName, headerIdx, value) => {
    const entry = ensureColWidthEntry(colName);
    if (!entry.widths || typeof entry.widths !== 'object') entry.widths = {};
    const n = parseFloat(value);
    if (Number.isFinite(n) && n > 0) {
      entry.widths[headerIdx] = n;
    } else {
      delete entry.widths[headerIdx];
    }
    cleanupColWidthEntry(colName);
    if (typeof outputRelationState === 'function') outputRelationState(st);
  };

  configEl.querySelectorAll('.pf-include').forEach(cb => {
    cb.addEventListener('change', () => {
      const name = st.columnNames[parseInt(cb.dataset.col)];
      let fields = currentFieldNames();
      if (cb.checked) {
        if (!fields.includes(name)) fields.push(name);
      } else {
        fields = fields.filter(n => n !== name);
      }
      persist(fields);
      refresh();
    });
  });
  configEl.querySelectorAll('.pf-include-nested').forEach(cb => {
    cb.addEventListener('change', () => {
      const name = st.columnNames[parseInt(cb.dataset.col)];
      persistPaperFormFieldExcluded(st, name, !cb.checked);
      refresh();
    });
  });
  configEl.querySelectorAll('.pf-up').forEach(btn => {
    btn.addEventListener('click', () => {
      const name = st.columnNames[parseInt(btn.dataset.col)];
      const fields = currentFieldNames();
      const idx = fields.indexOf(name);
      if (idx > 0) {
        fields.splice(idx - 1, 0, fields.splice(idx, 1)[0]);
        persist(fields);
        refresh();
      }
    });
  });
  configEl.querySelectorAll('.pf-down').forEach(btn => {
    btn.addEventListener('click', () => {
      const name = st.columnNames[parseInt(btn.dataset.col)];
      const fields = currentFieldNames();
      const idx = fields.indexOf(name);
      if (idx >= 0 && idx < fields.length - 1) {
        fields.splice(idx + 1, 0, fields.splice(idx, 1)[0]);
        persist(fields);
        refresh();
      }
    });
  });
  configEl.querySelectorAll('.pf-rows').forEach(input => {
    input.addEventListener('change', () => {
      const name = st.columnNames[parseInt(input.dataset.col)];
      persistRowCount(name, input.value);
      renderPaperFormPages(st, pagesEl, relationTitle);
    });
  });
  configEl.querySelectorAll('.pf-row-height').forEach(select => {
    select.addEventListener('change', () => {
      const name = st.columnNames[parseInt(select.dataset.col)];
      persistRowHeight(name, select.value);
      renderPaperFormPages(st, pagesEl, relationTitle);
    });
  });
  configEl.querySelectorAll('.pf-width-unit').forEach(select => {
    select.addEventListener('change', () => {
      const name = st.columnNames[parseInt(select.dataset.col)];
      persistColWidthUnit(name, select.value);
      renderPaperFormPages(st, pagesEl, relationTitle);
    });
  });
  configEl.querySelectorAll('.pf-col-width').forEach(input => {
    input.addEventListener('change', () => {
      const name = st.columnNames[parseInt(input.dataset.col)];
      persistColWidth(name, parseInt(input.dataset.header, 10), input.value);
      renderPaperFormPages(st, pagesEl, relationTitle);
    });
  });
}

/**
 * @function paperFormRowControlsHtml
 * @description Builds the inline blank-row-count, row-height and per-column-width controls shown in the
 * config panel for a sub-table field (multi-value association/pointer). Reused for both top-level fields
 * and fields nested inside a layout container's section. The controls are keyed by column index so the
 * existing `.pf-rows` / `.pf-row-height` / `.pf-width-unit` / `.pf-col-width` change handlers persist
 * them by column name regardless of nesting.
 * @param {Object} st - Relation state object
 * @param {number} colIdx - Column index of the sub-table field
 * @param {{min: number, max: number|null, headers: string[]}} subMeta - Sub-table metadata (row-count default + headers)
 * @param {boolean} enabled - Whether the controls are interactive (false when the field won't print)
 * @returns {string} Controls HTML
 */
function paperFormRowControlsHtml(st, colIdx, subMeta, enabled) {
  const rowCount = getPaperFormConfiguredRowCount(st, colIdx, subMeta);
  let h = `<label class="paper-form-config-rows" title="${escapeHtml(t('relation.paper_form.row_count'))}">${escapeHtml(t('relation.paper_form.row_count'))} <input type="number" min="1" max="100" step="1" class="pf-rows" data-col="${colIdx}" data-testid="input-paper-rows-${colIdx}" value="${rowCount}" ${enabled ? '' : 'disabled'}></label>`;
  const rowHeight = getPaperFormConfiguredRowHeight(st, colIdx);
  h += `<label class="paper-form-config-height" title="${escapeHtml(t('relation.paper_form.row_height'))}">${escapeHtml(t('relation.paper_form.row_height'))} <select class="pf-row-height" data-col="${colIdx}" data-testid="select-paper-row-height-${colIdx}" ${enabled ? '' : 'disabled'}>`;
  ['small', 'medium', 'large'].forEach(sz => {
    h += `<option value="${sz}" ${rowHeight === sz ? 'selected' : ''}>${escapeHtml(t('relation.paper_form.row_height_' + sz))}</option>`;
  });
  h += `</select></label>`;
  const colWidthCfg = getPaperFormConfiguredColWidths(st, colIdx);
  const widthUnit = colWidthCfg ? colWidthCfg.unit : PAPER_FORM_DEFAULT_COL_WIDTH_UNIT;
  const widthVals = (colWidthCfg && colWidthCfg.widths) || {};
  const headers = (subMeta && Array.isArray(subMeta.headers)) ? subMeta.headers : [];
  h += `<span class="paper-form-config-widths" title="${escapeHtml(t('relation.paper_form.col_widths'))}">`;
  h += `<span class="paper-form-config-widths-label">${escapeHtml(t('relation.paper_form.col_widths'))}</span>`;
  h += `<select class="pf-width-unit" data-col="${colIdx}" data-testid="select-paper-width-unit-${colIdx}" ${enabled ? '' : 'disabled'} title="${escapeHtml(t('relation.paper_form.col_width_unit'))}">`;
  ['relative', 'mm'].forEach(u => {
    h += `<option value="${u}" ${widthUnit === u ? 'selected' : ''}>${escapeHtml(t('relation.paper_form.col_width_unit_' + u))}</option>`;
  });
  h += `</select>`;
  headers.forEach((hd, hi) => {
    const wv = widthVals[hi];
    const wval = (wv == null) ? '' : wv;
    h += `<label class="paper-form-config-width" title="${escapeHtml(hd)}"><span class="paper-form-config-width-hd">${escapeHtml(hd)}</span><input type="number" min="0" step="1" class="pf-col-width" data-col="${colIdx}" data-header="${hi}" data-testid="input-paper-col-width-${colIdx}-${hi}" value="${wval}" ${enabled ? '' : 'disabled'}></label>`;
  });
  h += `</span>`;
  return h;
}

/**
 * @function collectPaperFormNestedSubTableFields
 * @description Recursively walks a layout container's members (and nested containers) and returns the
 * sub-table fields (multi-value association/pointer) found within, each with the depth at which it sits.
 * Mirrors the visibility/skip rules of `buildPaperFormSectionHtml` (skips id columns and members hidden
 * in the `new` operation) and guards against self-referential container cycles.
 * @param {Object} st - Relation state object
 * @param {number} colIdx - Column index of the container
 * @param {string} kind - Container kind (`group`/`tabsheet`/`accordion`)
 * @param {number} depth - Nesting depth (1 for direct members)
 * @param {Set} [visited] - Cycle-detection set of visited container column names
 * @returns {Array<{idx: number, meta: Object, depth: number}>} Nested sub-table fields
 */
export function collectPaperFormNestedSubTableFields(st, colIdx, kind, depth, visited) {
  visited = visited || new Set();
  const out = [];
  const memberNames = getPaperFormContainerMemberNames(st, colIdx, kind);
  memberNames.forEach(mName => {
    const mIdx = st.columnNames.indexOf(mName);
    if (mIdx === -1) return;
    if (st.columnTypes[mIdx] === 'id') return;
    if (!isAttVisibleInOperation(st, mIdx, 'new')) return;
    const mKind = getPaperFormContainerKind(st, mIdx);
    if (mKind) {
      if (visited.has(mName)) return;
      visited.add(mName);
      out.push(...collectPaperFormNestedSubTableFields(st, mIdx, mKind, depth + 1, visited));
    } else {
      const subMeta = getPaperFormSubTableMeta(st, mIdx);
      if (subMeta) out.push({ idx: mIdx, meta: subMeta, depth });
    }
  });
  return out;
}

/**
 * @function collectPaperFormNestedFields
 * @description Recursively walks a layout container's members (and nested containers) and returns
 * every printable node found within — scalar fields, sub-table fields (multi-value
 * association/pointer) and the nested layout containers themselves — each with the depth at which it
 * sits and its sub-table metadata (`meta`, null for scalar fields and containers). Container nodes are
 * emitted (in pre-order, before their own members) with `isContainer: true` and `kind` so the config
 * panel can offer a one-click include/exclude toggle for a whole nested section. Each node also carries
 * `ancestorExcluded`, true when one of its enclosing nested containers is excluded from printing (so
 * the panel can disable the now-irrelevant descendant toggles). Mirrors the visibility/skip rules of
 * `buildPaperFormSectionHtml` (skips id columns and members hidden in the `new` operation) and guards
 * against self-referential container cycles.
 * @param {Object} st - Relation state object
 * @param {number} colIdx - Column index of the container
 * @param {string} kind - Container kind (`group`/`tabsheet`/`accordion`)
 * @param {number} depth - Nesting depth (1 for direct members)
 * @param {Set} [visited] - Cycle-detection set of visited container column names
 * @param {boolean} [ancestorExcluded] - Whether an enclosing nested container is excluded from printing
 * @returns {Array<{idx: number, meta: Object|null, depth: number, isContainer: boolean, kind: string|null, ancestorExcluded: boolean}>} Nested nodes
 */
export function collectPaperFormNestedFields(st, colIdx, kind, depth, visited, ancestorExcluded, mode = 'new') {
  visited = visited || new Set();
  const out = [];
  const memberNames = getPaperFormContainerMemberNames(st, colIdx, kind);
  memberNames.forEach(mName => {
    const mIdx = st.columnNames.indexOf(mName);
    if (mIdx === -1) return;
    if (st.columnTypes[mIdx] === 'id') return;
    if (!isAttVisibleInOperation(st, mIdx, mode)) return;
    const mKind = getPaperFormContainerKind(st, mIdx);
    if (mKind) {
      if (visited.has(mName)) return;
      visited.add(mName);
      out.push({ idx: mIdx, meta: null, depth, isContainer: true, kind: mKind, ancestorExcluded: !!ancestorExcluded });
      const mExcluded = isPaperFormFieldExcluded(st, mName);
      out.push(...collectPaperFormNestedFields(st, mIdx, mKind, depth + 1, visited, !!ancestorExcluded || mExcluded, mode));
    } else {
      out.push({ idx: mIdx, meta: getPaperFormSubTableMeta(st, mIdx), depth, isContainer: false, kind: null, ancestorExcluded: !!ancestorExcluded });
    }
  });
  return out;
}

/**
 * @function buildPaperFormBlockHtml
 * @description Builds the printable block for one top-level column: a labeled section when the column
 * is a layout container (group/tabsheet/accordion), otherwise a single hand-fillable field.
 * @param {Object} st - Relation state object
 * @param {number} colIdx - Column index
 * @param {Set} [visited] - Cycle-detection set of visited container column names
 * @returns {string} Block HTML (may be empty)
 */
function buildPaperFormBlockHtml(st, colIdx, visited, index) {
  const row = st.relation?.items?.[index];
  if (row && (!isAttVisibleInOperation(st, colIdx, 'view') ||
      isFieldHidden(st, colIdx, ci => row[ci]))) return '';
  if (st.columnTypes[colIdx] === 'id') return '';
  const kind = getPaperFormContainerKind(st, colIdx);
  if (kind) return buildPaperFormSectionHtml(st, colIdx, kind, visited, index);
  const type = st.columnTypes[colIdx];
  const labelText = (typeof getAttFullName === 'function') ? getAttFullName(st, colIdx) : st.columnNames[colIdx];
  if (row) {
    const resolved = isDerivedField(st, colIdx) || type === 'lookup' ? resolveDerivedCell(st, index, colIdx) : null;
    const value = resolved ? resolved.value : row[colIdx];
    const kind = resolved?.type || type;
    let display;
    if (Array.isArray(value?.items)) {
      const refs = value.items.map(item => [getAssociationEntity(item, value), getAssociationForeignKey(item, value)].filter(v => v != null).join(' / '));
      display = escapeHtml(refs.join('\n'));
    } else if (['boolean','select','radio','number','password','date','i18n'].includes(kind)) {
      display = formatValueForViewDisplay(value, kind, st, colIdx);
    } else {
      display = escapeHtml(String(value ?? ''));
    }
    return `<div class="paper-form-field"><label class="paper-form-label">${escapeHtml(labelText)}</label><div style="white-space:pre-wrap;overflow-wrap:anywhere">${display}</div></div>`;
  }
  return buildPaperFormFieldHtml(st, colIdx, type, labelText);
}

/**
 * @function buildPaperFormSectionHtml
 * @description Renders a layout container (group/tabsheet/accordion) as a labeled paper-form section:
 * a heading (the container's display name) followed by its visible member fields, recursing into
 * nested containers. Members hidden in the `new` operation are skipped. A cycle guard prevents
 * infinite recursion on self-referential container configs.
 * @param {Object} st - Relation state object
 * @param {number} colIdx - Column index of the container
 * @param {string} kind - Container kind (`group`/`tabsheet`/`accordion`)
 * @param {Set} [visited] - Cycle-detection set of visited container column names
 * @returns {string} Section HTML
 */
export function buildPaperFormSectionHtml(st, colIdx, kind, visited, index) {
  visited = visited || new Set();
  const colName = st.columnNames[colIdx];
  if (visited.has(colName)) return '';
  visited.add(colName);

  const labelText = (typeof getAttFullName === 'function') ? getAttFullName(st, colIdx) : colName;
  const memberNames = getPaperFormContainerMemberNames(st, colIdx, kind);
  const innerBlocks = [];
  memberNames.forEach(mName => {
    const mIdx = st.columnNames.indexOf(mName);
    if (mIdx === -1) return;
    if (st.columnTypes[mIdx] === 'id') return;
    if (!isAttVisibleInOperation(st, mIdx, index === undefined ? 'new' : 'view')) return;
    if (isPaperFormFieldExcluded(st, mName)) return;
    const memberHtml = buildPaperFormBlockHtml(st, mIdx, visited, index);
    if (memberHtml) innerBlocks.push(memberHtml);
  });

  let html = `<div class="paper-form-section paper-form-section-${kind}">`;
  html += `<div class="paper-form-section-title">${escapeHtml(labelText || colName || '')}</div>`;
  if (innerBlocks.length === 0) {
    html += `<div class="paper-form-section-empty">${escapeHtml(t('relation.group.empty'))}</div>`;
  } else {
    html += `<div class="paper-form-section-body">${innerBlocks.join('')}</div>`;
  }
  html += `</div>`;
  return html;
}

/**
 * @function renderPaperFormPages
 * @description Builds the paper form blocks (title + configured fields, with layout containers
 * rendered as labeled sections) into a flowing `.paper-form-content` container inside `pagesEl`,
 * then paginates them into A4 `.paper-form-page` sheets via `paginatePaperForm`.
 * @param {Object} st - Relation state object
 * @param {HTMLElement} pagesEl - Container for the rendered pages
 * @param {string} relationTitle - Title shown at the top of the form
 */
function renderPaperFormPages(st, pagesEl, relationTitle) {
  const paper = pagesEl.paper;
  const indices = paper?.snapshot.scopes[paper.scope.value] ?? [undefined];
  const version = pagesEl.version = (pagesEl.version || 0) + 1;
  const records = paper?.scope.value === 'blank' ? 0 : indices.length;
  if (paper) {
    paper.print.disabled = true;
    paper.count.textContent = '…';
    if (!indices.length || (records && !paper.snapshot.valid(indices))) {
      pagesEl.replaceChildren();
      paper.count.textContent = t('relation.output.changed');
      return;
    }
  }
  const order = getPaperFormFieldOrder(st, paper && records ? 'view' : 'new');
  const idCol = st.columnTypes.indexOf('id');
  pagesEl.innerHTML = indices.map(index => {
    const id = paper?.snapshot.ids[index];
    const showId = id != null && isAttVisibleInOperation(st, idCol, 'view') &&
      !isFieldHidden(st, idCol, ci => st.relation.items[index][ci]);
    const title = relationTitle + (showId ? ` · ID ${id}` : '');
    const blocks = order.map(ci => buildPaperFormBlockHtml(st, ci, undefined, index)).join('');
    return `<div class="paper-form-content">${title ? `<h1 class="paper-form-title">${escapeHtml(title)}</h1>` : ''}${blocks || `<div class="paper-form-empty">${escapeHtml(t('relation.paper_form.no_fields'))}</div>`}</div>`;
  }).join('');
  requestAnimationFrame(() => {
    if (pagesEl.version !== version) return;
    pagesEl.querySelectorAll('.paper-form-content').forEach(paginatePaperForm);
    if (paper) {
      const pages = Array.from(pagesEl.querySelectorAll('.paper-form-page')).reduce((count, page) => {
        // Oversize sections flow onto continuation sheets without a new page wrapper.
        return count + Math.max(1, Math.ceil((page.scrollHeight - 1) / (297 * 3.7795275591)));
      }, 0);
      paper.count.textContent = `${t('relation.output.records')}: ${records} · ${t('relation.output.pages')}: ${pages}`;
      paper.print.disabled = !pages;
    }
  });
}

/**
 * @function paginatePaperForm
 * @description Measures each rendered field block and distributes them across A4 `.paper-form-page`
 * sheets so that no page exceeds the printable A4 height. A block taller than a full page is left
 * to overflow its page (the browser breaks it across physical sheets when printing); the next block
 * then continues on the same page right after the overflow instead of being forced onto a brand-new
 * sheet, so the partially-filled final sheet of a tall section is not left mostly blank.
 * @param {HTMLElement} content - Single `.paper-form-content` block flow
 */
function paginatePaperForm(content) {
  if (!content) return;
  const blocks = Array.from(content.children);
  if (blocks.length === 0) return;

  const MM = 3.7795275591;
  const padding = 15 * MM;
  const sheetHeight = 297 * MM;
  const budget = sheetHeight - 2 * padding;

  // Constrain the measuring container to the printed page's content width (A4 210mm
  // minus the 18mm left+right padding) so line wrapping — and therefore measured block
  // heights — match the final printed pages regardless of the on-screen dialog width.
  const prevWidth = content.style.width;
  content.style.width = (210 - 36) + 'mm';

  // Measure every block BEFORE moving any of them. Moving a block into the detached
  // DocumentFragment below would detach it from layout, making getBoundingClientRect
  // return 0 and collapsing every field onto a single page.
  const heights = blocks.map(block => {
    const rect = block.getBoundingClientRect();
    const style = window.getComputedStyle(block);
    return rect.height + (parseFloat(style.marginBottom) || 0);
  });

  content.style.width = prevWidth;

  const pageOfBlock = assignPaperFormPages(heights, budget, sheetHeight, padding);

  const frag = document.createDocumentFragment();
  let page = null;
  let lastPageIdx = -1;
  blocks.forEach((block, i) => {
    if (pageOfBlock[i] !== lastPageIdx) {
      page = document.createElement('div');
      page.className = 'paper-form-page';
      frag.appendChild(page);
      lastPageIdx = pageOfBlock[i];
    }
    page.appendChild(block);
  });

  content.replaceWith(frag);
}

/**
 * @function assignPaperFormPages
 * @description Pure page-assignment math for the paper form: given each block's measured height and
 * the per-sheet content budget, returns the 0-based page index each block belongs to. A block taller
 * than one page (an "overflow" block) spans multiple physical sheets and only partially fills its
 * final one; that partial fill is carried forward so the following block can continue on the same
 * sheet instead of being forced onto a brand-new sheet, avoiding wasted blank space. Overflow blocks
 * always begin a fresh page so their heading is never orphaned.
 *
 * The carried-over fill must account for the fact that the physical sheets of an overflow page div do
 * NOT all have the same usable height. The `.paper-form-page` div carries 15mm top + 15mm bottom
 * padding, but when its content overflows across physical sheets the browser applies the top padding
 * only to the first sheet and the bottom padding only to the last sheet — intermediate/continuation
 * sheets get the full ~297mm. So a continuation sheet has `sheetHeight - padding` usable space
 * (only the bottom padding is reserved), more than the `budget` (= `sheetHeight - 2*padding`) of a
 * fresh, single-sheet page. When `sheetHeight`/`padding` are supplied this is modelled precisely; the
 * block's content begins after the top padding, so its physical extent is `padding + total`, the
 * position where it ends on the final physical sheet is `(padding + total) % sheetHeight`, and the
 * equivalent budget-relative fill is that position minus `padding` (a continuation sheet only
 * reserves bottom padding). Without the sheet model it falls back to the cruder `total % budget`.
 * @param {number[]} heights - Measured block heights (including bottom margin), in px
 * @param {number} budget - Usable content height of a single sheet, in px
 * @param {number} [sheetHeight] - Full physical sheet height (e.g. A4 297mm), in px
 * @param {number} [padding] - Per-side (top/bottom) page padding, in px
 * @returns {number[]} Page index (0-based) for each block
 */
export function assignPaperFormPages(heights, budget, sheetHeight, padding) {
  const pages = [];
  let pageIdx = 0;
  let used = 0;
  const hasSheetModel = typeof sheetHeight === 'number' && sheetHeight > 0
    && typeof padding === 'number' && padding >= 0;
  const fillAfter = total => {
    if (total <= budget) return total;
    if (!hasSheetModel) return total % budget;
    // Position where the overflow content ends on its final physical sheet (the
    // top padding only applies to the first sheet, so the content's physical
    // extent from the top of the page div is `padding + total`).
    const residualPos = (padding + total) % sheetHeight;
    // Express that position in budget terms: a continuation sheet reserves only
    // the bottom padding, so `budget - (residualPos - padding)` equals its real
    // remaining usable height `(sheetHeight - padding) - residualPos`.
    return residualPos - padding;
  };
  heights.forEach(total => {
    if (used > 0 && used + total > budget) {
      pageIdx += 1;
      used = fillAfter(total);
    } else {
      used = (total > budget) ? fillAfter(total) : used + total;
    }
    pages.push(pageIdx);
  });
  return pages;
}

/**
 * @function paperFormRowCount
 * @description Computes how many blank rows a 1:N / N:M sub-table should offer for manual filling,
 * based on the association/pointer cardinality bounds. Caps at 8 rows to keep the form compact.
 * @param {number} [min] - Minimum cardinality
 * @param {number|null} [max] - Maximum cardinality (null/undefined = unlimited)
 * @returns {number} Number of blank rows
 */
function paperFormRowCount(min, max) {
  let rows = 5;
  if (typeof max === 'number' && max > 0) rows = Math.min(max, 8);
  if (typeof min === 'number' && min > rows) rows = Math.min(min, 8);
  return Math.max(rows, 1);
}

/**
 * @function getPaperFormSubTableMeta
 * @description Returns the sub-table metadata ({headers, min, max}) for a column when it renders as
 * a blank sub-table on the paper form (a multi-cardinality association or pointer attribute);
 * returns null for any other column type.
 * @param {Object} st - Relation state object
 * @param {number} colIdx - Column index
 * @returns {{headers: string[], min: number, max: number|null}|null}
 */
function getPaperFormSubTableMeta(st, colIdx) {
  const att = (typeof getAtt === 'function') ? getAtt(st, colIdx) : null;
  if (!att) return null;
  if (isAssociationAtt(att)) {
    const meta = getPaperFormAssociationMeta(att);
    if (meta.max == null || meta.max > 1) return meta;
  } else if (isPointerAtt(att)) {
    const meta = getPaperFormPointerMeta(att);
    if (meta.max == null || meta.max > 1) return meta;
  }
  return null;
}

/**
 * @function getPaperFormConfiguredRowCount
 * @description Resolves how many blank rows a sub-table field should print: the user-configured
 * value persisted in `st.rel_options.paper_form.row_counts[columnName]` when present and valid,
 * otherwise the cardinality-derived default from `paperFormRowCount`.
 * @param {Object} st - Relation state object
 * @param {number} colIdx - Column index
 * @param {{min: number, max: number|null}} meta - Sub-table metadata (for the default)
 * @returns {number} Number of blank rows
 */
export function persistPaperFormRowCount(st, colName, value) {
  if (!st.rel_options.paper_form) st.rel_options.paper_form = {};
  if (!st.rel_options.paper_form.row_counts || typeof st.rel_options.paper_form.row_counts !== 'object') {
    st.rel_options.paper_form.row_counts = {};
  }
  const n = parseInt(value, 10);
  if (Number.isFinite(n) && n >= 1) {
    st.rel_options.paper_form.row_counts[colName] = Math.min(n, 100);
  } else {
    delete st.rel_options.paper_form.row_counts[colName];
  }
  if (typeof outputRelationState === 'function') outputRelationState(st);
}

export function persistPaperFormRowHeight(st, colName, value) {
  if (!st.rel_options.paper_form) st.rel_options.paper_form = {};
  if (!st.rel_options.paper_form.row_heights || typeof st.rel_options.paper_form.row_heights !== 'object') {
    st.rel_options.paper_form.row_heights = {};
  }
  if (value && value !== PAPER_FORM_DEFAULT_ROW_HEIGHT && Object.prototype.hasOwnProperty.call(PAPER_FORM_ROW_HEIGHTS, value)) {
    st.rel_options.paper_form.row_heights[colName] = value;
  } else {
    delete st.rel_options.paper_form.row_heights[colName];
  }
  if (typeof outputRelationState === 'function') outputRelationState(st);
}

/**
 * @function isPaperFormFieldExcluded
 * @description Reports whether a field (by column name) is explicitly excluded from the printed form
 * via `st.rel_options.paper_form.excluded` (an array of column names). Used for fields nested inside a
 * layout container, which print whenever their container is included unless individually excluded here.
 * Excluding a field only affects printing — it still appears on the on-screen form.
 * @param {Object} st - Relation state object
 * @param {string} colName - Column name to test
 * @returns {boolean} True when the field is excluded from the printed form
 */
export function isPaperFormFieldExcluded(st, colName) {
  const cfg = st.rel_options && st.rel_options.paper_form;
  if (!cfg || !Array.isArray(cfg.excluded)) return false;
  return cfg.excluded.includes(colName);
}

/**
 * @function persistPaperFormFieldExcluded
 * @description Adds or removes a field (by column name) from the printed-form exclusion list
 * `st.rel_options.paper_form.excluded`, then persists the relation. The list is removed entirely when
 * it becomes empty so unconfigured relations carry no `excluded` key.
 * @param {Object} st - Relation state object
 * @param {string} colName - Column name to toggle
 * @param {boolean} excluded - True to exclude the field from printing, false to include it
 */
export function persistPaperFormFieldExcluded(st, colName, excluded) {
  if (!st.rel_options.paper_form) st.rel_options.paper_form = {};
  let list = st.rel_options.paper_form.excluded;
  if (!Array.isArray(list)) list = [];
  if (excluded) {
    if (!list.includes(colName)) list.push(colName);
  } else {
    list = list.filter(n => n !== colName);
  }
  if (list.length > 0) st.rel_options.paper_form.excluded = list;
  else delete st.rel_options.paper_form.excluded;
  if (typeof outputRelationState === 'function') outputRelationState(st);
}

export function getPaperFormConfiguredRowCount(st, colIdx, meta) {
  const cfg = st.rel_options && st.rel_options.paper_form;
  const colName = st.columnNames[colIdx];
  if (cfg && cfg.row_counts && typeof cfg.row_counts === 'object') {
    const raw = cfg.row_counts[colName];
    const n = parseInt(raw, 10);
    if (Number.isFinite(n) && n >= 1) return Math.min(n, 100);
  }
  return paperFormRowCount(meta.min, meta.max);
}

/**
 * @constant PAPER_FORM_ROW_HEIGHTS
 * @description Maps the user-selectable sub-table row-height presets to their printed `td` height
 * (in mm). `medium` matches the historical fixed CSS height (9mm).
 */
const PAPER_FORM_ROW_HEIGHTS = { small: 6, medium: 9, large: 14 };
const PAPER_FORM_DEFAULT_ROW_HEIGHT = 'medium';

/**
 * @function getPaperFormConfiguredRowHeight
 * @description Resolves the row-height preset (`small`/`medium`/`large`) for a sub-table field from
 * `st.rel_options.paper_form.row_heights[columnName]`, defaulting to `medium` when unset/invalid.
 * @param {Object} st - Relation state object
 * @param {number} colIdx - Column index
 * @returns {string} Row-height preset key
 */
export function getPaperFormConfiguredRowHeight(st, colIdx) {
  const cfg = st.rel_options && st.rel_options.paper_form;
  const colName = st.columnNames[colIdx];
  if (cfg && cfg.row_heights && typeof cfg.row_heights === 'object') {
    const raw = cfg.row_heights[colName];
    if (raw && Object.prototype.hasOwnProperty.call(PAPER_FORM_ROW_HEIGHTS, raw)) return raw;
  }
  return PAPER_FORM_DEFAULT_ROW_HEIGHT;
}

/**
 * @constant PAPER_FORM_DEFAULT_COL_WIDTH_UNIT
 * @description Default width unit for sub-table columns: `relative` (proportional weights) vs `mm`
 * (absolute millimetres). Relative is the default so unset fields keep the historical auto layout.
 */
const PAPER_FORM_DEFAULT_COL_WIDTH_UNIT = 'relative';

/**
 * @function getPaperFormConfiguredColWidths
 * @description Resolves the per-header column-width configuration for a sub-table field from
 * `st.rel_options.paper_form.col_widths[columnName]`. Returns `{unit, widths}` where `unit` is
 * `relative`/`mm` and `widths` maps header index → positive number, or null when unset.
 * @param {Object} st - Relation state object
 * @param {number} colIdx - Column index
 * @returns {{unit: string, widths: Object}|null}
 */
export function getPaperFormConfiguredColWidths(st, colIdx) {
  const cfg = st.rel_options && st.rel_options.paper_form;
  const colName = st.columnNames[colIdx];
  if (cfg && cfg.col_widths && typeof cfg.col_widths === 'object') {
    const raw = cfg.col_widths[colName];
    if (raw && typeof raw === 'object') {
      const unit = raw.unit === 'mm' ? 'mm' : PAPER_FORM_DEFAULT_COL_WIDTH_UNIT;
      const widths = (raw.widths && typeof raw.widths === 'object') ? raw.widths : {};
      return { unit, widths };
    }
  }
  return null;
}

/**
 * @function buildPaperFormColgroupHtml
 * @description Builds the `<colgroup>` for a sub-table when explicit column widths are configured.
 * The leading `#` column gets a fixed narrow width; data columns get either absolute `mm` widths or
 * proportional percentages derived from relative weights (unset weights default to 1). Returns an
 * empty string when no positive width is configured, so the table keeps its automatic layout.
 * @param {string[]} headers - Sub-table data header labels
 * @param {{unit: string, widths: Object}|null} colWidths - Width configuration
 * @returns {string} Colgroup HTML (may be empty)
 */
export function buildPaperFormColgroupHtml(headers, colWidths) {
  if (!colWidths || !colWidths.widths) return '';
  const widths = colWidths.widths;
  const unit = colWidths.unit === 'mm' ? 'mm' : 'relative';
  let hasAny = false;
  headers.forEach((_, i) => {
    const v = parseFloat(widths[i]);
    if (Number.isFinite(v) && v > 0) hasAny = true;
  });
  if (!hasAny) return '';
  let cg = '<colgroup><col class="paper-form-subtable-num-col">';
  if (unit === 'mm') {
    headers.forEach((_, i) => {
      const v = parseFloat(widths[i]);
      if (Number.isFinite(v) && v > 0) cg += `<col style="width:${v}mm;">`;
      else cg += '<col>';
    });
  } else {
    const weights = headers.map((_, i) => {
      const v = parseFloat(widths[i]);
      return (Number.isFinite(v) && v > 0) ? v : 1;
    });
    const total = weights.reduce((a, b) => a + b, 0) || 1;
    headers.forEach((_, i) => {
      const pct = (weights[i] / total) * 100;
      cg += `<col style="width:${pct.toFixed(2)}%;">`;
    });
  }
  cg += '</colgroup>';
  return cg;
}

/**
 * @function paperFormHumanize
 * @description Converts a raw attribute/identifier name into a human-friendly label for sub-table
 * headers (snake/camel case → spaced words, capitalized).
 * @param {string} name - Raw name
 * @returns {string} Humanized label
 */
function paperFormHumanize(name) {
  if (!name) return '';
  return String(name)
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, c => c.toUpperCase());
}

/**
 * @function buildPaperFormSubTableHtml
 * @description Builds a blank sub-table (numbered rows + given header columns) for 1:N / N:M
 * associations and multi-target pointers, sized for handwriting.
 * @param {string[]} headers - Column header labels
 * @param {number} rowCount - Number of blank rows
 * @param {string} [rowHeight] - Row-height preset key (`small`/`medium`/`large`)
 * @param {{unit: string, widths: Object}|null} [colWidths] - Per-header column-width configuration
 * @returns {string} Sub-table HTML
 */
export function buildPaperFormSubTableHtml(headers, rowCount, rowHeight, colWidths) {
  const mm = PAPER_FORM_ROW_HEIGHTS[rowHeight] || PAPER_FORM_ROW_HEIGHTS[PAPER_FORM_DEFAULT_ROW_HEIGHT];
  const rowStyle = ` style="height:${mm}mm;"`;
  const colgroup = buildPaperFormColgroupHtml(headers, colWidths);
  const tableClass = colgroup ? 'paper-form-subtable paper-form-subtable-fixed' : 'paper-form-subtable';
  let h = `<table class="${tableClass}">${colgroup}<thead><tr>`;
  h += '<th class="paper-form-subtable-num">#</th>';
  headers.forEach(hd => { h += `<th>${escapeHtml(hd)}</th>`; });
  h += '</tr></thead><tbody>';
  for (let i = 0; i < rowCount; i++) {
    h += `<tr><td class="paper-form-subtable-num"${rowStyle}>${i + 1}</td>`;
    headers.forEach(() => { h += `<td${rowStyle}></td>`; });
    h += '</tr>';
  }
  h += '</tbody></table>';
  return h;
}

/**
 * @function getPaperFormAssociationMeta
 * @description Derives the sub-table header columns and cardinality bounds for an association
 * attribute: an "Entity" column when several counterpart entities are possible, the configured
 * `counterpart_display_atts` (humanized) or a generic "Reference" column otherwise.
 * @param {Object} att - Association attribute config
 * @returns {{headers: string[], min: number, max: number|null}}
 */
function getPaperFormAssociationMeta(att) {
  const cfg = getAssociationConfig(att);
  const counterparts = (cfg && cfg.counterparts) || [];
  const multiCp = counterparts.length > 1;
  const displayAtts = [];
  const seen = new Set();
  counterparts.forEach(cp => {
    if (cp && typeof cp === 'object' && Array.isArray(cp.counterpart_display_atts)) {
      cp.counterpart_display_atts.forEach(a => { if (!seen.has(a)) { seen.add(a); displayAtts.push(a); } });
    }
  });
  const headers = [];
  if (multiCp) headers.push(t('relation.paper_form.entity'));
  if (displayAtts.length) {
    displayAtts.forEach(a => headers.push(paperFormHumanize(a)));
  } else {
    headers.push(t('relation.paper_form.reference'));
  }
  return { headers, min: cfg ? cfg.cardinality_min : 0, max: cfg ? cfg.cardinality_max : null };
}

/**
 * @function getPaperFormPointerMeta
 * @description Derives the sub-table header columns and cardinality bounds for a pointer attribute:
 * an optional "Entity" column when multiple target entities are possible, plus a "Reference" column.
 * @param {Object} att - Pointer attribute config
 * @returns {{headers: string[], min: number, max: number|null}}
 */
function getPaperFormPointerMeta(att) {
  const cfg = getPointerConfig(att);
  const multiTarget = ((cfg && cfg.targets) || []).length > 1;
  const headers = [];
  if (multiTarget) headers.push(t('relation.paper_form.entity'));
  headers.push(t('relation.paper_form.reference'));
  return { headers, min: cfg ? cfg.cardinality_min : 0, max: cfg ? cfg.cardinality_max : 1 };
}

/**
 * @function buildPaperFormFieldHtml
 * @description Builds the HTML for a single paper-form field, including a label and a
 * hand-fillable placeholder sized for the column's type. Heights are tuned for handwriting
 * (taller than typical screen inputs).
 * @param {Object} st - Relation state
 * @param {number} colIdx - Column index
 * @param {string} type - Column type identifier
 * @param {string} labelText - Translated label text
 * @returns {string} Field HTML
 */
function buildPaperFormFieldHtml(st, colIdx, type, labelText) {
  const att = (typeof getAtt === 'function') ? getAtt(st, colIdx) : null;
  const colName = st.columnNames[colIdx];
  const safeLabel = escapeHtml(labelText || colName || '');
  let inner = '';
  let hint = '';
  let isSubTable = false;

  if ((type === 'select' || type === 'radio') && st.options && st.options[colName]) {
    const options = st.options[colName];
    inner = '<div class="paper-form-radio-group">';
    Object.entries(options).forEach(([k, v]) => {
      inner += `<label class="paper-form-radio"><input type="radio" name="field_${colIdx}" disabled> ${escapeHtml(String(v))}</label>`;
    });
    inner += '</div>';
  } else if (type === 'boolean') {
    inner = `<div class="paper-form-checkbox"><input type="checkbox" disabled> ${escapeHtml(t('relation.common.yes'))}</div>`;
  } else if (type === 'textarea' || type === 'html') {
    inner = '<div class="paper-form-textarea-lines" style="height: 32mm;"></div>';
  } else if (type === 'code') {
    inner = '<div class="paper-form-textarea-placeholder" style="height: 40mm; font-family: monospace;"></div>';
    hint = ' (code)';
  } else if (type === 'date') {
    inner = '<div class="paper-form-date-row">' +
      '<span class="paper-form-boxes-group"><span class="paper-form-box"></span><span class="paper-form-box"></span></span>' +
      '<span>/</span>' +
      '<span class="paper-form-boxes-group"><span class="paper-form-box"></span><span class="paper-form-box"></span></span>' +
      '<span>/</span>' +
      '<span class="paper-form-boxes-group"><span class="paper-form-box"></span><span class="paper-form-box"></span><span class="paper-form-box"></span><span class="paper-form-box"></span></span>' +
      '<span class="paper-form-hint">DD / MM / AAAA</span>' +
    '</div>';
  } else if (type === 'int' || type === 'float' || type === 'number' || type === 'range') {
    inner = '<div class="paper-form-input-placeholder" style="height: 10mm; max-width: 70mm;"></div>';
  } else if (type === 'email' || type === 'url' || type === 'tel') {
    inner = '<div class="paper-form-input-placeholder" style="height: 10mm;"></div>';
  } else if (type === 'color') {
    inner = '<div style="display:flex;gap:2mm;align-items:center;">' +
      '<div class="paper-form-box" style="width:10mm;height:10mm;"></div>' +
      '<div class="paper-form-input-placeholder" style="height:10mm;flex:1;max-width:60mm;"></div>' +
      '</div>';
    hint = ' (#RRGGBB)';
  } else if (type === 'password') {
    inner = '<div class="paper-form-input-placeholder" style="height: 10mm; max-width: 90mm;"></div>';
  } else if (type === 'guid' || type === 'ulid' || type === 'fid') {
    inner = '<div class="paper-form-input-placeholder" style="height: 10mm;"></div>';
    hint = ' (' + type.toUpperCase() + ')';
  } else if (type === 'isbn' || type === 'credit_card' || type === 'bank_account') {
    inner = '<div class="paper-form-input-placeholder" style="height: 10mm;"></div>';
  } else if (type === 'file') {
    inner = '<div class="paper-form-input-placeholder" style="height: 10mm;"></div>';
    hint = ' (' + escapeHtml(t('relation.common.file') || 'file') + ')';
  } else if (att && isAssociationAtt(att)) {
    const meta = getPaperFormAssociationMeta(att);
    const multiple = (meta.max == null || meta.max > 1);
    if (multiple) {
      isSubTable = true;
      inner = buildPaperFormSubTableHtml(meta.headers, getPaperFormConfiguredRowCount(st, colIdx, meta), getPaperFormConfiguredRowHeight(st, colIdx), getPaperFormConfiguredColWidths(st, colIdx));
    } else {
      inner = '<div class="paper-form-input-placeholder" style="height: 10mm;"></div>';
    }
  } else if (att && isPointerAtt(att)) {
    const meta = getPaperFormPointerMeta(att);
    const multiple = (meta.max == null || meta.max > 1);
    if (multiple) {
      isSubTable = true;
      inner = buildPaperFormSubTableHtml(meta.headers, getPaperFormConfiguredRowCount(st, colIdx, meta), getPaperFormConfiguredRowHeight(st, colIdx), getPaperFormConfiguredColWidths(st, colIdx));
    } else {
      inner = '<div class="paper-form-input-placeholder" style="height: 10mm;"></div>';
    }
  } else {
    inner = '<div class="paper-form-input-placeholder" style="height: 10mm;"></div>';
  }

  return `<div class="paper-form-field${isSubTable ? ' has-subtable' : ''}">` +
    `<label class="paper-form-label">${safeLabel}${hint ? `<span class="paper-form-hint">${hint}</span>` : ''}</label>` +
    inner +
    `</div>`;
}

/**
 * @function showRowPrintDialog
 * @description Opens a print dialog showing the row's data in view mode. Generates the row content
 * using `generateRowFormattedContent` and provides a Print button that opens a new window with
 * simplified print CSS.
 * @param {Object} st - Relation state object
 * @param {number} rowIdx - Index of the row to print
 */
export function showRowPrintDialog(st, rowIdx) {
  closeAllMenus();
  const row = st.relation.items[rowIdx];
  const title = `🖨️ ${t('relation.dialog.print_record')}`;
  const footerButtons = `<button class="btn btn-primary print-record">${t('relation.dialog.print')}</button>`;

  showContentBasedOnMode(st, (container) => {
    container.innerHTML = generateRowFormattedContent(st, row, 'view');
    initContainerInteractions(container);
    applyConditionalVisibility(container, st, row);

    setTimeout(() => {
      const footer = container.closest('.detail-panel-content, .nested-relation-dialog')?.querySelector('.detail-panel-footer, .filter-dialog-footer');
      if (footer) {
        footer.querySelector('.print-record')?.addEventListener('click', () => {
          const printContent = container.querySelector('.row-operation-content');
          if (!printContent) return;
          // Clone so we can strip rule-hidden sections without mutating the visible dialog.
          const printClone = printContent.cloneNode(true);
          printClone.querySelectorAll('.row-field-conditionally-hidden').forEach((el) => el.remove());
          // Force visually-collapsed accordion bodies open so their members print.
          printClone.querySelectorAll('.att-accordion-container.collapsed').forEach((acc) => {
            acc.classList.remove('collapsed');
            acc.classList.add('expanded');
            const body = acc.querySelector(':scope > .att-accordion-body');
            if (body) body.style.display = '';
          });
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
              ${printClone.innerHTML}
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

/**
 * @function showRowEditDialog
 * @description Opens an edit dialog for a single row. Renders all fields in edit mode, initializes
 * interactive widgets, and sets up lookup dependency listeners. Save handler collects values by
 * iterating all columns with type-specific DOM queries, compares old/new values to build a changes
 * map, handles lookup editable fields, stamps audit fields, cleans multi-kind data, and refreshes
 * the table. Uses row ID to re-locate the target row in case indices shifted between render and save.
 * Pattern: Optimistic save — collects all field values, applies changes, then renders.
 * Issue: Type-switching for value collection (boolean, int, float, range, radio, credit_card, etc.)
 * is duplicated with `collectFormData` in showRowNewDialog — candidate for extraction into a shared
 * `collectColumnValue` helper.
 * @param {Object} st - Relation state object
 * @param {number} rowIdx - Index of the row to edit
 */
export function showRowEditDialog(st, rowIdx) {
  const editingRelation = st.relation;
  closeAllMenus();

  if (!isTemplateMode(st) && st.rel_options && st.rel_options.show_is_a && _deps.getIsAChain && _deps.ensureInstanceColumns) {
    const _isaChain = _deps.getIsAChain(st.relation.name);
    if (_isaChain && _isaChain.length > 0) {
      _deps.ensureInstanceColumns(st, st.relation.name);
    }
  }

  const originalSourceRow = st.relation.items[rowIdx];
  const workingRow = cloneEditValue(originalSourceRow);
  const idColIdx = st.columnTypes.findIndex(t => t === 'id');
  const rowId = idColIdx !== -1 ? workingRow[idColIdx] : null;
  const parentRowKey = rowId !== null && rowId !== undefined && rowId !== '' ? `id:${String(rowId)}` : `idx:${rowIdx}`;
  const mountedRelationEditors = new Map();

  const title = t('relation.dialog.edit_record');
  const footerButtons = `<button class="btn btn-primary save-record">${t('relation.common.save')}</button>`;

  let containerRef = null;
  let baselineSnapshot = null;
  let _isaPanel = null;
  let _datapotAttrs = null;
  let closeHandlerRef = null;

  const findTargetRowIdx = () => {
    if (rowId !== null && rowId !== undefined) {
      return st.relation.items.findIndex(r => r[idColIdx] === rowId);
    }
    return rowIdx;
  };

  const readFieldControl = (container, colIdx) => {
    const fieldHost = container.querySelector(`[data-field-col="${colIdx}"]`);
    if (fieldHost) {
      const inner = fieldHost.querySelector(`[data-col="${colIdx}"]`);
      if (inner) return inner;
    }
    const candidates = [...container.querySelectorAll(`[data-col="${colIdx}"]`)];
    return candidates.find((el) => !el.closest('.row-field-relation-container')) || candidates[0] || null;
  };

  const collectCandidate = (container, { applyLookups = false, targetRowIdx = rowIdx } = {}) => {
    const subParseErrors = flushActiveEditors(container, mountedRelationEditors);
    const candidate = cloneEditValue(workingRow);
    const lookupChanges = [];
    const lookupRestores = [];
    const inputErrors = [];

    st.columnNames.forEach((name, colIdx) => {
      const type = st.columnTypes[colIdx];
      if (type === 'id') return;
      if (isDerivedField(st, colIdx)) return;

      if (type === 'relation') {
        const key = `${parentRowKey}::${name}`;
        const editor = mountedRelationEditors.get(key) ||
          container.querySelector(`.row-field-relation-container[data-col="${colIdx}"]`)?._relationEditorEntry;
        if (editor && typeof editor.getRelation === 'function') {
          const relVal = editor.getRelation();
          if (relVal !== undefined) candidate[colIdx] = cloneEditValue(relVal);
        }
        return;
      }
      if (type === 'file' || type === 'i18n' || type === 'object') return;

      const colAtt = getAtt(st, colIdx);
      if (isMultiBehavior(type, colAtt)) return;
      if (type === 'lookup' && isLookupAtt(colAtt)) {
        if (!applyLookups) return;
        const lookupCfg = getLookupConfig(colAtt);
        if (isTemplateMode(st) || !lookupCfg.editable) return;
        const input = readFieldControl(container, colIdx);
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
          lookupRestores.push(() => { resolved.targetRow[resolved.targetColIdx] = oldValue; });
        }
        return;
      }

      const input = readFieldControl(container, colIdx);
      if (input) {
        let value;
        if (type === 'boolean') {
          value = input.checked;
        } else if (type === 'int') {
          const raw = String(input.value ?? '').trim();
          if (raw === '') value = null;
          else {
            const num = Number(normalizeNumberStr(raw));
            if (!Number.isInteger(num)) {
              inputErrors.push({ colIdx, message: formatValidationError('value_not_integer', getNumberConfig(colAtt)) });
              value = raw;
            } else {
              value = num;
            }
          }
        } else if (type === 'float') {
          const raw = String(input.value ?? '').trim();
          if (raw === '') value = null;
          else {
            const num = Number(normalizeNumberStr(raw));
            if (!Number.isFinite(num)) {
              inputErrors.push({ colIdx, message: formatValidationError('value_parse_error', getNumberConfig(colAtt)) });
              value = raw;
            } else {
              value = num;
            }
          }
        } else if (type === 'range') {
          const rangeNum = container.querySelector(`.range-number[data-col="${colIdx}"]`);
          value = rangeNum && rangeNum.value !== '' ? parseFloat(rangeNum.value) : null;
        } else if (type === 'radio') {
          const checked = input.querySelector('input[type="radio"]:checked');
          value = checked ? checked.value : null;
        } else if (type === 'credit_card') {
          const ccForm = input.closest ? input : container.querySelector(`.credit-card-form[data-col="${colIdx}"]`);
          value = ccForm && ccForm._getCreditCardValue ? ccForm._getCreditCardValue() : candidate[colIdx];
        } else if (type === 'bank_account') {
          const baForm = input.closest ? input : container.querySelector(`.bank-account-form[data-col="${colIdx}"]`);
          value = baForm && baForm._getBankAccountValue ? baForm._getBankAccountValue() : candidate[colIdx];
        } else if (type === 'regular_expression') {
          const reForm = input.closest ? input : container.querySelector(`.regex-form[data-col="${colIdx}"]`);
          value = reForm && reForm._getRegexValue ? reForm._getRegexValue() : candidate[colIdx];
        } else if (type === 'code') {
          const codeForm = input.closest ? input : container.querySelector(`.code-editor-form[data-col="${colIdx}"]`);
          value = codeForm && codeForm._getCodeValue ? codeForm._getCodeValue() : candidate[colIdx];
        } else if (type === 'isbn') {
          const isbnInput = container.querySelector(`.isbn-input-wrapper input[data-col="${colIdx}"]`);
          value = isbnInput ? (isbnInput.value.replace(/[-\s]/g, '') || null) : candidate[colIdx];
        } else if (type === 'guid') {
          const guidInput = container.querySelector(`.guid-input-wrapper input[data-col="${colIdx}"]`);
          value = guidInput ? guidInput.value : candidate[colIdx];
        } else if (type === 'ulid') {
          const ulidInput = container.querySelector(`.ulid-input-wrapper input[data-col="${colIdx}"]`);
          value = ulidInput ? ulidInput.value : candidate[colIdx];
        } else if (type === 'fid') {
          const fidInput = container.querySelector(`.fid-input-wrapper input[data-col="${colIdx}"]`);
          value = fidInput ? fidInput.value : candidate[colIdx];
        } else if (type === 'number' || isNumberAttColumn(colIdx, st)) {
          const numInput = input.matches && input.matches('input')
            ? input
            : (container.querySelector(`input.number-input[data-col="${colIdx}"], input[data-col="${colIdx}"]`) || input);
          if ((colAtt && colAtt.number && typeof colAtt.number === 'object') || input.closest?.('.number-input-wrapper')) {
            const raw = String(numInput?.value ?? '').trim();
            if (raw === '') {
              value = null;
            } else {
              const cfg = getNumberConfig(colAtt);
              const parsed = parseNumberInput(raw, cfg);
              if (!parsed || parsed.value === null) {
                inputErrors.push({ colIdx, message: formatValidationError('value_parse_error', cfg) });
                value = raw;
              } else {
                value = parsed;
              }
            }
          } else {
            value = numInput ? numInput.value : '';
          }
        } else {
          value = input.value;
        }
        candidate[colIdx] = value;
      }
    });

    return { candidate, subParseErrors, lookupChanges, lookupRestores, inputErrors };
  };

  const hasUnsavedChanges = () => {
    if (!containerRef || !baselineSnapshot) return false;
    const { candidate, subParseErrors, inputErrors } = collectCandidate(containerRef, { applyLookups: false });
    if (subParseErrors.size > 0 || inputErrors.length > 0) return true;
    return !editValuesEqual(baselineSnapshot, candidate);
  };

  const performSave = (forceClose) => {
    if (!containerRef || editingRelation !== st.relation) return false;
    const targetRowIdx = findTargetRowIdx();
    if (targetRowIdx === -1) {
      showToast(t('relation.toast.record_not_found'), 'error');
      return false;
    }

    const tamperedDerived = st.columnNames.some((_, colIdx) => {
      if (!isDerivedField(st, colIdx)) return false;
      const inp = containerRef.querySelector(`input[data-col="${colIdx}"], select[data-col="${colIdx}"], textarea[data-col="${colIdx}"]`);
      return !!(inp && String(inp.value ?? '').trim() !== '');
    });
    if (tamperedDerived) {
      showToast(t('relation.spreadsheet.readonly_derived'), 'error');
      return false;
    }

    const originalRow = cloneEditValue(st.relation.items[targetRowIdx]);
    const { candidate, subParseErrors, lookupChanges, lookupRestores, inputErrors } = collectCandidate(containerRef, {
      applyLookups: true,
      targetRowIdx,
    });

    const vr = evaluateRow(st, candidate, {
      excludeRowIdx: targetRowIdx,
      getAtt: (s, c) => getAtt(s, c),
      getLabel: (s, c) => getAttDisplayName(s, c),
    });

    const subErrors = [];
    st.columnNames.forEach((name, colIdx) => {
      if (st.columnTypes[colIdx] !== 'relation') return;
      const key = `${parentRowKey}::${name}`;
      const errs = validateSubRelationData(candidate[colIdx], { parseErrors: subParseErrors.get(key) || [] });
      errs.forEach((e) => subErrors.push({ colIdx, colName: name, ...e }));
    });

    const allErrorMessages = [
      ...inputErrors.map((e) => e.message),
      ...vr.errors.map((r) => r.message),
      ...subErrors.map((e) => e.message),
    ].filter(Boolean);

    renderInlineValidations(containerRef, vr);
    containerRef.querySelectorAll('.sub-cell-invalid').forEach((el) => el.classList.remove('sub-cell-invalid'));

    if (inputErrors.length > 0 || vr.hasErrors || subErrors.length > 0) {
      lookupRestores.forEach(fn => { try { fn(); } catch (_) {} });
      showToast(allErrorMessages.join('\n'), 'error');
      if (subErrors.length > 0 && !vr.hasErrors && inputErrors.length === 0) {
        const firstSub = subErrors[0];
        const relHost = containerRef.querySelector(`.row-field-relation-container[data-col="${firstSub.colIdx}"]`);
        const badInput = relHost?.querySelector(`[data-row="${firstSub.subRowIdx}"][data-col="${firstSub.subColIdx}"]`);
        if (badInput) {
          badInput.classList.add('sub-cell-invalid', 'row-field-validation-error');
          try { if (typeof badInput.scrollIntoView === 'function') badInput.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
          try { if (typeof badInput.focus === 'function') badInput.focus(); } catch (_) {}
        }
      } else {
        scrollFirstErrorIntoView(containerRef);
      }
      return false;
    }

    if (vr.corrections.length > 0) {
      showToast(vr.corrections.map(r => r.message).join('\n'), 'success');
    }
    if (vr.warnings.length > 0) {
      showToast(vr.warnings.map(r => r.message).join('\n'), 'warning');
    }

    const changes = {};
    st.columnNames.forEach((name, colIdx) => {
      if (st.columnTypes[colIdx] === 'id' || isDerivedField(st, colIdx)) return;
      const oldValue = originalRow[colIdx];
      const newValue = candidate[colIdx];
      if (!editValuesEqual(oldValue, newValue)) {
        changes[name] = { old: oldValue, new: newValue };
      }
      st.relation.items[targetRowIdx][colIdx] = cloneEditValue(newValue);
    });

    st.columnNames.forEach((cName, ci) => {
      const cAtt = getAtt(st, ci);
      if (cAtt && isMultiKind(cAtt)) {
        const activeKind = getActiveKind(cAtt);
        const cellVal = st.relation.items[targetRowIdx][ci];
        if (cellVal && typeof cellVal === 'object') {
          st.relation.items[targetRowIdx][ci] = cleanMultiKindForSave(cellVal, activeKind);
        }
      }
    });

    const finishSave = () => {
      if (_isaPanel && _deps.saveIsAEditPanel) {
        _deps.saveIsAEditPanel(containerRef, st, targetRowIdx);
      }
      updateSelectSupplementaryOnSave(st, st.relation.items[targetRowIdx]);
      if (_datapotAttrs && _datapotAttrs.length > 0) {
        try {
          const dpState = collectDatapotState(containerRef, _datapotAttrs);
          const recId = idColIdx !== -1 ? st.relation.items[targetRowIdx][idColIdx] : targetRowIdx;
          recordDatapotSets(st, recId, st.relation.items[targetRowIdx], _datapotAttrs, dpState, (err) => {
            showToast('DataPot: ' + err.message, 'warning');
          });
        } catch (_) { /* swallow — record save already succeeded */ }
      }
      notifyRelationMutated(st);
      if (typeof forceClose === 'function') forceClose();
      else if (typeof closeHandlerRef === 'function') closeHandlerRef(true);
      else closeRowOperationPanel(st);
      showToast(t('relation.toast.record_saved'), 'success');
    };

    if (isVirtualRelation(st.relation)) {
      const applyVirtualWrites = (cascade) => {
        let maxImpact = 0;
        const touchedRelations = new Set();
        const cascadeRelations = new Set();
        let cascadeCount = 0;
        let joinKeyBroke = false;
        const breakRelations = new Set();
        Object.keys(changes).forEach(cName => {
          const ci = st.columnNames.indexOf(cName);
          if (ci < 0) return;
          const impact = countVirtualSharedImpact(st.relation, targetRowIdx, ci);
          const res = writeBackVirtualCell(st.relation, targetRowIdx, ci, changes[cName].new, { cascadeJoinKeys: cascade });
          if (res.ok && res.relationName) {
            touchedRelations.add(res.relationName);
            if (impact > maxImpact) maxImpact = impact;
            if (res.joinKey) {
              cascadeCount += (res.joinKeyCascaded || 0);
              (res.joinKeyRelations || []).forEach(r => cascadeRelations.add(r));
              if (res.joinKeyBroke) { joinKeyBroke = true; (res.joinKeyRelations || []).forEach(r => breakRelations.add(r)); breakRelations.add(res.relationName); }
            }
          }
        });
        if (maxImpact > 1) {
          showToast(tf('relation.virtual.shared_edit_warn', { count: maxImpact, relation: Array.from(touchedRelations).join(', ') }), 'info');
        }
        if (cascadeCount > 0) {
          showToast(tf('relation.virtual.joinkey_cascade', { count: cascadeCount, relation: Array.from(cascadeRelations).join(', ') }), 'info');
        }
        if (joinKeyBroke) {
          showToast(tf('relation.virtual.joinkey_break', { relation: Array.from(breakRelations).join(', ') }), 'warning');
        }
      };

      const jkInfos = Object.keys(changes).map(cName => {
        const ci = st.columnNames.indexOf(cName);
        return ci < 0 ? null : describeVirtualJoinKeyEdit(st.relation, targetRowIdx, ci);
      }).filter(info => info && info.isJoinKey);

      if (jkInfos.length > 0) {
        const combined = combineJoinKeyInfos(jkInfos);
        showJoinKeyEditChoiceDialog(combined, {
          onCascade: () => { applyVirtualWrites(true); finishSave(); },
          onBreak: () => { applyVirtualWrites(false); finishSave(); },
          onCancel: () => {
            const tgt = st.relation.items[targetRowIdx];
            for (let i = 0; i < originalRow.length; i++) tgt[i] = originalRow[i];
            lookupRestores.forEach(fn => { try { fn(); } catch (_) {} });
            renderTable(st);
          },
        });
        return true;
      }
      applyVirtualWrites(true);
    } else if (Object.keys(changes).length > 0 || lookupChanges.length > 0) {
      stampAuditFields(st, st.relation.items[targetRowIdx], false);
      const logEntry = { op: 'edit_row', id: rowId, changes };
      if (lookupChanges.length > 0) logEntry.lookup_changes = lookupChanges;
      logOperation(st, logEntry);
    }
    finishSave();
    return true;
  };

  closeHandlerRef = showContentBasedOnMode(st, (container) => {
    containerRef = container;
    container.innerHTML = generateRowFormattedContent(st, workingRow, 'edit');
    initRelationFieldsInContainer(container, st, workingRow, 'edit', {
      rowIdx,
      parentRowKey,
      onRelationEditorMounted: (entry) => {
        mountedRelationEditors.set(`${parentRowKey}::${entry.colName}`, entry);
      },
    });
    initFileFieldsInContainer(container, st, workingRow, 'edit');
    initLookupDependencyListeners(container, st, workingRow);
    initConditionalRules(container, st, workingRow);
    _datapotAttrs = injectDatapotUi(container, st);
    baselineSnapshot = cloneEditValue(workingRow);

    container.addEventListener('assoc-changed', (e) => {
      const ci = e.detail?.colIdx;
      if (Number.isInteger(ci) && e.detail?.parentRow !== workingRow && st.relation.items[rowIdx]) {
        workingRow[ci] = cloneEditValue(st.relation.items[rowIdx][ci]);
      }
    }, true);

    attachLiveFieldValidation(container, {
      st,
      excludeRowIdx: rowIdx,
      getBaseRow: () => workingRow,
    });

    if (!isTemplateMode(st) && st.rel_options && st.rel_options.show_is_a && _deps.buildIsAEditPanel) {
      _isaPanel = _deps.buildIsAEditPanel(st, rowIdx);
      if (_isaPanel) container.appendChild(_isaPanel);
    }

    setTimeout(() => {
      const footer = container.closest('.detail-panel-content, .nested-relation-dialog')?.querySelector('.detail-panel-footer, .filter-dialog-footer');
      if (footer) {
        footer.querySelector('.save-record')?.addEventListener('click', () => {
          performSave(closeHandlerRef);
        });
      }
    }, 0);
  }, title, footerButtons, {
    onBeforeClose: (forceClose) => {
      if (!hasUnsavedChanges()) {
        cleanupNestedRelationInstances(containerRef);
        forceClose();
        return false;
      }
      showUnsavedChangesDialog({
        onSave: () => {
          performSave(forceClose);
        },
        onDiscard: () => {
          cleanupNestedRelationInstances(containerRef);
          forceClose();
        },
        onContinue: () => {},
      });
      return false;
    },
  });
}

/**
 * @function showNestedRelationDialog
 * @description Opens a dialog to view/edit a nested relation (sub-table) embedded within a cell.
 * Handles both regular nested relations and association relations (with display relation building
 * and parent context). Initializes a full relation builder instance inside the dialog.
 * @param {number} rowIdx - Row index containing the nested relation
 * @param {number} colIdx - Column index of the nested relation
 * @param {Object} [st=state] - Parent relation state
 */
export function showNestedRelationDialog(rowIdx, colIdx, st = state) {
  closeAllMenus();
  
  let nestedRelation = st.relation.items[rowIdx][colIdx];
  if (!nestedRelation || !nestedRelation.columns) return;
  if (nestedRelation._sourceAssocRelation && nestedRelation._sourceAssocRelation.columns) {
    nestedRelation = nestedRelation._sourceAssocRelation;
    st.relation.items[rowIdx][colIdx] = nestedRelation;
  }
  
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

/**
 * @function buildVirtualProvenanceBanner
 * @description Builds an informational banner (HTML string) for a virtual relation, listing the
 * source tables it was joined from and which columns write back (editable) vs which are read-only
 * (id, grouped, derived, or provenance-lost columns). Returns an empty string for non-virtual
 * relations. Uses the `relation.virtual.*` i18n keys.
 * @param {Object} relationData - The relation data object to inspect.
 * @returns {string} Banner HTML, or '' when the relation is not virtual.
 */
function buildVirtualProvenanceBanner(relationData) {
  if (!relationData || !relationData._virtual) return '';
  const prov = describeVirtualProvenance(relationData);
  const sources = (prov.sources || []).filter(Boolean);
  const editable = prov.editableColumns || [];
  const readonly = prov.readonlyColumns || [];
  const readonlyDetails = prov.readonlyDetails || [];
  const none = t('relation.virtual.banner_none');
  const chip = (name) => `<span class="virtual-banner-chip">${escapeHtml(name)}</span>`;
  const readonlyChip = ({ name, reason }) => {
    const why = t('relation.virtual.readonly_reason_' + reason) || t('relation.virtual.banner_readonly');
    return `<span class="virtual-banner-chip" tabindex="0" data-tooltip="${escapeHtml(why)}" title="${escapeHtml(why)}">${escapeHtml(name)}</span>`;
  };
  const editableHtml = editable.length ? editable.map(chip).join('') : `<span class="virtual-banner-none">${escapeHtml(none)}</span>`;
  const readonlyHtml = readonlyDetails.length ? readonlyDetails.map(readonlyChip).join('') : `<span class="virtual-banner-none">${escapeHtml(none)}</span>`;
  const sourcesText = sources.length ? sources.join(', ') : none;
  return `
    <div class="virtual-provenance-banner" data-testid="banner-virtual-provenance">
      <div class="virtual-banner-sources">🔗 ${escapeHtml(tf('relation.virtual.banner_sources', { sources: sourcesText }))}</div>
      <div class="virtual-banner-row virtual-banner-editable">
        <span class="virtual-banner-label">✏️ ${escapeHtml(t('relation.virtual.banner_editable'))}</span>
        <span class="virtual-banner-chips">${editableHtml}</span>
      </div>
      <div class="virtual-banner-row virtual-banner-readonly">
        <span class="virtual-banner-label">🔒 ${escapeHtml(t('relation.virtual.banner_readonly'))}</span>
        <span class="virtual-banner-chips">${readonlyHtml}</span>
      </div>
    </div>
  `;
}

/**
 * @function openNestedRelationDialog
 * @description Low-level function to open a nested relation in a modal dialog overlay. Creates the
 * overlay + dialog DOM structure, initializes a relation builder instance inside it, and sets up
 * close handlers (overlay click, close button, footer button). Cleans up the relation instance
 * on close by unregistering it from `relationInstances`. For virtual relations, prepends a
 * provenance banner explaining which columns are editable vs read-only.
 * Issue: Hardcoded Portuguese "Fechar" button text — should use `t()`.
 * @param {Object} relationData - The relation data object to display
 */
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
      ${buildVirtualProvenanceBanner(relationData)}
      <div class="nested-relation-builder-container" id="${dialogId}-builder"></div>
    </div>
    <div class="filter-dialog-footer">
      <button class="btn btn-outline close-nested">Fechar</button>
    </div>
  `;
  
  document.body.appendChild(overlay);
  document.body.appendChild(dialog);
  
  const builderContainer = dialog.querySelector('.nested-relation-builder-container');
  const instanceState = initRelationInstance(builderContainer, relationData, { showJsonEditor: false, isNested: true });
  
  const closeDialog = () => {
    if (instanceState) {
      searchPopups.get(instanceState)?.();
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

/**
 * @function focusFirstElement
 * @description Finds and focuses the first focusable interactive element in a container. Searches for
 * non-hidden, non-disabled inputs, textareas, selects, contenteditable elements, and buttons
 * (excluding close/panel buttons). Used after opening dialogs/panels to provide keyboard accessibility.
 * @param {HTMLElement} container - DOM container to search within
 */
export function focusFirstElement(container) {
  if (!container) return;
  const focusable = findFirstVisibleFocusable(container, true);
  if (focusable) focusable.focus();
}

/**
 * @function showContentBasedOnMode
 * @description Routes content display to either a popup dialog or a detail panel based on the
 * relation's `single_item_mode` setting. Delegates to `showContentInPopup` for dialog mode
 * or `showContentInDetailPanel` for right/bottom panel modes.
 * @param {Object} st - Relation state object
 * @param {Function} contentBuilder - Callback that receives a container element and populates it
 * @param {string} [title=''] - Title for the dialog/panel header
 * @param {string} [footerButtonsHtml=''] - HTML string for footer buttons
 * @param {Object} [options={}] - Options (e.g., {skipFocus: true})
 * @returns {Function|undefined} Close handler function
 */
export function showContentBasedOnMode(st, contentBuilder, title = '', footerButtonsHtml = '', options = {}) {
  const singleItemMode = resolveSingleItemMode(st.rel_options.single_item_mode);
  
  if (singleItemMode === 'dialog') {
    return showContentInPopup(contentBuilder, title, footerButtonsHtml, options);
  } else {
    return showContentInDetailPanel(st, contentBuilder, title, footerButtonsHtml, options);
  }
}

/**
 * @function showContentInDetailPanel
 * @description Renders content inside the relation's side/bottom detail panel. Creates a header with
 * title and close button, body for content, and footer with action + close buttons. Falls back to
 * popup dialog if no detail panel is available. Handles scroll positioning based on panel mode
 * (bottom scrolls into view, right scrolls nearest). Focuses first input after rendering unless
 * `skipFocus` option is set.
 * Issue: Hardcoded Portuguese "Fechar" button text — should use `t()`.
 * @param {Object} st - Relation state object
 * @param {Function} contentBuilder - Callback to populate the body
 * @param {string} [title=''] - Panel header title
 * @param {string} [footerButtonsHtml=''] - Footer buttons HTML
 * @param {Object} [options={}] - Options ({skipFocus})
 * @returns {Function} Close handler function
 */
export function showContentInDetailPanel(st, contentBuilder, title = '', footerButtonsHtml = '', options = {}) {
  const detailPanel = getDetailPanel(st);
  if (!detailPanel) {
    return showContentInPopup(contentBuilder, title, footerButtonsHtml, options);
  }
  
  cleanupNestedRelationInstances(detailPanel);
  detailPanel.innerHTML = '';
  
  const wrapper = document.createElement('div');
  wrapper.className = 'detail-panel-content';
  
  wrapper.innerHTML = `
    <div class="detail-panel-header">
      <span class="detail-panel-title">${title}</span>
      <button class="btn-close-detail-panel" title="${t('relation.common.close')}">✕</button>
    </div>
    <div class="detail-panel-body"></div>
    <div class="detail-panel-footer">
      ${footerButtonsHtml}
      <button class="btn btn-outline close-panel">${t('relation.common.close')}</button>
    </div>
  `;
  
  detailPanel.appendChild(wrapper);
  
  const body = wrapper.querySelector('.detail-panel-body');
  contentBuilder(body);
  
  updateDetailPanelState(st);
  
  const singleItemMode = resolveSingleItemMode(st.rel_options.single_item_mode);
  setTimeout(() => {
    if (!wrapper.isConnected) return;
    detailPanel.scrollTop = 0;
    body.scrollTop = 0;
    if (typeof detailPanel.scrollIntoView === 'function') {
      if (singleItemMode === 'bottom') {
        detailPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (singleItemMode === 'right') {
        detailPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
    if (!options.skipFocus) {
      focusFirstElement(body);
    }
  }, 50);
  
  const forceClose = () => {
    cleanupNestedRelationInstances(wrapper);
    clearDetailPanel(st);
  };
  const requestClose = () => {
    if (typeof options.onBeforeClose === 'function') {
      const shouldProceed = options.onBeforeClose(forceClose);
      if (shouldProceed === false) return;
      if (shouldProceed === true) forceClose();
      return;
    }
    forceClose();
  };
  
  wrapper.querySelector('.btn-close-detail-panel').addEventListener('click', requestClose);
  wrapper.querySelector('.close-panel').addEventListener('click', requestClose);
  
  return (force = true) => {
    if (force === false) requestClose();
    else forceClose();
  };
}

const searchPopups = new WeakMap();
let searchPopupId = 0;

/**
 * @function showContentInPopup
 * @description Renders content in a modal popup dialog with overlay. Creates header (title + close),
 * body, and footer (action buttons + close). Closes on overlay click, close button, or footer close.
 * Removes any existing content dialogs before opening a new one (single-dialog policy).
 * @param {Function} contentBuilder - Callback to populate the dialog body
 * @param {string} [title=''] - Dialog header title
 * @param {string} [footerButtonsHtml=''] - Footer buttons HTML
 * @param {Object} [options={}] - Options ({skipFocus, onBeforeClose})
 * @returns {Function} Close handler function
 */
export function showContentInPopup(contentBuilder, title = '', footerButtonsHtml = '', options = {}) {
  const owner = options.searchOwner;
  if (owner) searchPopups.get(owner)?.();
  else document.querySelectorAll('[id^="content-dialog-"]').forEach(el => {
    cleanupNestedRelationInstances(el);
    el.remove();
  });
  const dialogId = owner ? `search-dialog-${++searchPopupId}` : `content-dialog-${Date.now()}`;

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
      <button class="btn btn-outline close-popup">${t('relation.common.close')}</button>
    </div>
  `;
  
  document.body.appendChild(overlay);
  document.body.appendChild(dialog);
  
  const body = dialog.querySelector('.popup-content-body');
  contentBuilder(body);
  
  setTimeout(() => { if (dialog.isConnected && !options.skipFocus) focusFirstElement(body); }, 50);

  const forceClose = () => {
    if (owner) searchPopups.delete(owner);
    cleanupNestedRelationInstances(dialog);
    overlay.remove();
    dialog.remove();
  };
  const requestClose = () => {
    if (typeof options.onBeforeClose === 'function') {
      const shouldProceed = options.onBeforeClose(forceClose);
      if (shouldProceed === false) return;
      if (shouldProceed === true) forceClose();
      return;
    }
    forceClose();
  };
  if (owner) searchPopups.set(owner, forceClose);

  overlay.addEventListener('click', (e) => { if (e.target === overlay) requestClose(); });
  dialog.querySelector('.btn-close-dialog').addEventListener('click', requestClose);
  dialog.querySelector('.close-popup').addEventListener('click', requestClose);
  
  return (force = true) => {
    if (force === false) requestClose();
    else forceClose();
  };
}

/**
 * @function clearDetailPanel
 * @description Clears the detail panel content and updates panel state. In 'bottom' mode, scrolls
 * back to the table container for better UX.
 * @param {Object} st - Relation state object
 */
export function clearDetailPanel(st) {
  const singleItemMode = resolveSingleItemMode(st.rel_options.single_item_mode);
  const detailPanel = getDetailPanel(st);
  if (detailPanel) {
    cleanupNestedRelationInstances(detailPanel);
    detailPanel.innerHTML = '';
    updateDetailPanelState(st);
  }
  if (singleItemMode === 'bottom' && typeof st.container?.scrollIntoView === 'function') {
    st.container.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/**
 * @function showNestedRelationDialogFromData
 * @description Convenience function to open a nested relation dialog from raw relation data.
 * Ensures `rel_options` and `options` are initialized before delegating to `openNestedRelationDialog`.
 * @param {Object} relation - Relation data object to display
 */
export function showNestedRelationDialogFromData(relation) {
  if (!relation.rel_options) {
    relation.rel_options = { ...DEFAULT_REL_OPTIONS };
  }
  if (!relation.options) {
    relation.options = {};
  }
  
  openNestedRelationDialog(relation);
}

/**
 * @function updateRelationFromInput
 * @description Handles inline cell editing — reads a value from an input element and updates the
 * corresponding cell in the relation's items array. Extracts row/column indices from data attributes.
 * Applies type-specific parsing (boolean→checked, int→parseInt, float→parseFloat, number→parseNumberInput,
 * datetime→space-separated, select/radio→value|null). Stamps audit fields and logs the change.
 * Issue: Uses global `state` directly instead of accepting `st` as a parameter — inconsistent with
 * the rest of the module. This means inline editing only works on the primary relation instance.
 * @param {HTMLElement} input - The input element that changed
 */
export function updateRelationFromInput(input, stArg) {
  const st = stArg || state;
  const rowIdx = parseInt(input.dataset.row);
  const colIdx = parseInt(input.dataset.col);
  const type = st.columnTypes[colIdx];
  
  let value;
  if (type === 'boolean') {
    value = input.checked;
  } else if (type === 'int') {
    const raw = String(input.value ?? '').trim();
    if (raw === '') {
      value = null;
    } else {
      const normalized = normalizeNumberStr(raw);
      const parsed = normalized === null ? NaN : Number(normalized);
      value = Number.isInteger(parsed) ? parsed : raw;
    }
  } else if (type === 'float' || type === 'range') {
    const raw = String(input.value ?? '').trim();
    if (raw === '') {
      value = null;
    } else {
      const normalized = normalizeNumberStr(raw);
      const parsed = normalized === null ? NaN : Number(normalized);
      value = Number.isFinite(parsed) ? parsed : raw;
    }
  } else if (type === 'number') {
    const att = getAtt(st, colIdx);
    const cfg = getNumberConfig(att);
    value = parseNumberInput(input.value, cfg);
  } else if (type === 'datetime') {
    value = input.value.replace('T', ' ');
  } else if (type === 'select' || type === 'radio') {
    value = input.value || null;
  } else {
    value = input.value;
  }

  // Virtual (editable join) relation: route the edit back to the source record.
  if (isVirtualRelation(st.relation)) {
    const commit = (opts) => {
      const impact = countVirtualSharedImpact(st.relation, rowIdx, colIdx);
      const res = writeBackVirtualCell(st.relation, rowIdx, colIdx, value, opts);
      if (!res.ok) {
        input.value = st.relation.items[rowIdx][colIdx];
        return;
      }
      notifyVirtualWriteback(res, impact);
      renderTable(st);
    };
    // Editing a join key would change which records the two sides match on, so
    // confirm before writing: cascade into the linked record(s), proceed without
    // cascading (break the link), or cancel and restore the cell.
    const jkInfo = describeVirtualJoinKeyEdit(st.relation, rowIdx, colIdx);
    if (jkInfo.isJoinKey) {
      showJoinKeyEditChoiceDialog(jkInfo, {
        onCascade: () => commit(),
        onBreak: () => commit({ cascadeJoinKeys: false }),
        onCancel: () => { renderTable(st); },
      });
      return;
    }
    commit();
    return;
  }

  const oldValue = st.relation.items[rowIdx][colIdx];
  st.relation.items[rowIdx][colIdx] = value;
  
  if (oldValue !== value) {
    stampAuditFields(st, st.relation.items[rowIdx], false);
    logOperation(st, {
      op: 'inline_edit',
      id: getRowId(st, st.relation.items[rowIdx]),
      column: st.columnNames[colIdx],
      old: oldValue,
      new: value
    });
  }
  
  notifyRelationMutated(st, { render: false });
}
