import { getOperationsMap } from '../ui/advanced-search.js';
import { commandGroups } from '../ui/superadmin.js';
import { removalPlan } from '../core/column-removal.js';
import { ownedElement } from './view-scope.js';
import { COLUMN_TYPES, AUDIT_ATTRIBUTE_KINDS, DEFAULT_ATT, DEFAULT_REL_OPTIONS, DEFAULT_NUMBER_CONFIG, DEFAULT_DERIVED_CONFIG, isAttributeRecommended } from '../core/constants.js';
import { getAllKinds, getKindCapabilities, getKindFromType, isContainerKind, resolveKindType } from '../core/kind-registry.js';
import { getI18nText, translateKind as defaultTranslateKind } from '../core/attribute-display.js';
import { getActiveKind } from '../core/column-introspection.js';
import { calculatedInfo, columnImpact } from '../core/column-impact.js';
import { state } from '../core/state.js';
import { escapeHtml, resolveGroupDynamicItems } from '../core/utils.js';
import { parseNumberInput } from '../core/validation.js';
import { renderDiagram, setupDiagramClickHandler, runClustering, addClustersAsColumn, reinitRelationFromStructure } from './clustering.js';
import { SEVERITY, getSupportedRuleTypes } from '../core/field-validation.js';
import { isMultiKind } from '../kinds/multi-kind.js';
import { isVirtualRelation } from '../core/virtual-relations.js';
import { wouldCreateIsACycle } from '../core/inheritance.js';
import { checkRelationIntegrity } from '../data/integrity.js';
import {
  isDerivedAtt,
  getDerivedConfig,
  canAuthorDerived,
  previewDerivedCell,
  validateDerivedConfig,
  clearDerivedCache,
  copyDerivedOverrides,
  restoreDerivedOverrides,
  listDerivedRecordOverrides,
  normalizeDerivedOverrides,
  getStableRecordIdForRow
} from '../core/derived.js';
import { formatSpreadsheetFormulaError, lowerSameRowReferencesToAttributeKeys } from '../core/spreadsheet-engine.js';
import { getValueOptionsForColumn as getValueOptionsForColumnImpl, loadOptionsFromSource } from '../core/options.js';
import { createInputForType } from '../ui/cell-editors.js';
import { getDistributionNames, getDistributionParams, getDistributionRangeWarning } from '../core/demo.js';
import { createDistributionRowsEditor } from '../ui/distribution-rows.js';

/** @const {number} Hold time (ms) before a structure-row touch becomes a drag. */
const TOUCH_DRAG_LONG_PRESS_MS = 400;
/** @const {number} Max finger travel (px) before the long-press is cancelled (treated as scroll). */
const TOUCH_DRAG_MOVE_THRESHOLD = 10;
/** @const {number} Distance (px) from a scroll edge that triggers auto-scroll during a touch drag. */
const TOUCH_DRAG_EDGE_ZONE = 56;
/** @const {number} Maximum auto-scroll speed (px per animation frame) at the very edge. */
const TOUCH_DRAG_MAX_SCROLL_SPEED = 18;

let _deps = {};

/**
 * Injects external dependencies used throughout the structure module.
 * Uses the dependency-injection pattern common across the codebase to avoid
 * circular imports. Dependencies include DOM helpers (el, elMain), attribute
 * accessors (getAtt, isAttObject, getAttDisplayName), translation (translateKind),
 * column resolution (resolveAttColumns, buildColumnDependencies), and UI helpers
 * (renderTable, updateJsonOutput, showToast, buildObjectEditor).
 * @param {Object} deps - Map of dependency name to function reference.
 */
export function setStructureDeps(deps) {
  _deps = deps;
}

/** @param {string} k - Translation key. @returns {string} Translated string via global t(). */
function t(k) { return (window.t || function(x) { return x; })(k); }
/** @param {string} k - Translation key with placeholders. @param {Object} v - Replacement values. @returns {string} Formatted translated string via global tf(). */
function tf(k, v) { return (window.tf || function(x) { return x; })(k, v); }
/** @param {string} sel - CSS selector. @param {Object} [st] - State object. @returns {Element|null} DOM element within the state container. */
function el(sel, st) { return _deps.el(sel, st || state); }
/** @param {string} sel - CSS selector. @param {Object} [st] - State object. @returns {Element|null} DOM element within the main container. */
function elMain(sel, st) { return _deps.elMain(sel, st || state); }
/** @param {Object} st - State object. @param {number} colIdx - Column index. @returns {Object} The attribute config object for the column. */
function getAtt(st, colIdx) { return _deps.getAtt(st, colIdx); }
/** @param {*} colValue - A column definition value. @returns {boolean} True if the value is an att config object (not a simple type string). */
function isAttObject(colValue) { return _deps.isAttObject(colValue); }
/** @param {Object} st - State object. @param {number} colIdx - Column index. @returns {string} The user-facing display name for the column. */
function getAttDisplayName(st, colIdx) { return _deps.getAttDisplayName(st, colIdx); }
/** @param {string} kind - Kind identifier. @returns {string} The kind name translated to the current UI language. */
function translateKind(kind) { return _deps.translateKind ? _deps.translateKind(kind) : defaultTranslateKind(kind); }
/** @param {Object} columns - The relation's columns definition object. @returns {{names: string[], types: string[], atts: Object[]}} Resolved column metadata arrays. */
function resolveAttColumns(columns) { return _deps.resolveAttColumns(columns); }
/** @param {Object} st - State object. Rebuilds internal column dependency graph (lookups, expressions, etc.). */
function buildColumnDependencies(st) { return _deps.buildColumnDependencies(st); }
/** @param {Object} st - State object. Re-renders the JSON output panel to reflect current state. */
function updateJsonOutput(st) { return _deps.updateJsonOutput(st); }
/** @param {Object} st - State object. Re-renders the main table view. */
function renderTable(st) { return _deps.renderTable(st); }
/** @param {string} msg - Toast message. @param {string} type - Toast type (success/error/info). @param {number} [dur] - Duration in ms. */
function showToast(msg, type, dur) { return _deps.showToast(msg, type, dur); }
/** @param {string} msg - Confirmation message. @param {function():void} onConfirm - Callback on confirm. @param {Object} [options] - Dialog options. */
function showConfirmDialog(msg, onConfirm, options) {
  if (_deps.showConfirmDialog) return _deps.showConfirmDialog(msg, onConfirm, options);
  if (typeof window !== 'undefined' && window.confirm(msg)) onConfirm();
}
/** @param {Object} obj - Object to edit. @param {boolean} editable - Whether fields are editable. @param {function} onChange - Callback on change. @param {string} [title] - Panel title. @returns {HTMLElement} An interactive object editor widget. */
function buildObjectEditor(obj, editable, onChange, title) { return _deps.buildObjectEditor(obj, editable, onChange, title); }
/** @returns {Object} Registry of all loaded entity definitions keyed by name. */
function getAllEntities() { return _deps.all_entities || {}; }
/** @param {Object} att - Attribute definition. @returns {boolean} True if att is an association kind. */
function isAssociationAttDep(att) { return _deps.isAssociationAtt ? _deps.isAssociationAtt(att) : false; }
/** @param {Object} att - Attribute definition. @returns {Object|null} Association sub-config or null. */
function getAssociationConfigDep(att) { return _deps.getAssociationConfig ? _deps.getAssociationConfig(att) : null; }
/** @param {Object} st - State object. @param {string} colName - Column name. @returns {Object} Resolved option map {key: label} for select/radio/external columns. */
function getColumnOptionsDep(st, colName) { return _deps.getColumnOptions ? _deps.getColumnOptions(st, colName) : {}; }
/** @param {Object} att - Attribute definition. @returns {boolean} True if att is a lookup kind. */
function isLookupAttDep(att) { return _deps.isLookupAtt ? _deps.isLookupAtt(att) : false; }

/** @const {Set<string>} Kind tokens for which a saved demo distribution mix is meaningful. */
const DEMO_DISTRIBUTION_KINDS = new Set(['number', 'int', 'float', 'range']);

/**
 * Renders the saved `att.demo_data_distributions` mix as a list of readable,
 * localized lines (one per distribution component). Used by the structure
 * editor's "Demo data distribution" section to surface the remembered default
 * that the "Generate data" dialog persists onto the attribute.
 *
 * Each line shows the distribution's translated name, its blend weight (only
 * when not the implicit 1), and its parameter values. Distribution and
 * parameter names reuse the demo dialog's translation keys
 * (`relation.demo.distribution_*` / `relation.demo.param_*`), falling back to
 * the raw token when no translation exists.
 *
 * @param {Array<{type:string, weight?:number, params?:Object}>} distributions - Saved mix array.
 * @returns {string[]} One readable line per valid distribution component (empty when none).
 */
export function formatDemoDistributionSummary(distributions) {
  if (!Array.isArray(distributions)) return [];
  const lines = [];
  for (const d of distributions) {
    if (!d || !d.type) continue;
    const nameKey = 'relation.demo.distribution_' + d.type;
    const nameTr = t(nameKey);
    let label = (nameTr && nameTr !== nameKey) ? nameTr : d.type;
    const w = (typeof d.weight === 'number' && isFinite(d.weight)) ? d.weight : 1;
    if (w !== 1) label += ' (' + t('relation.structure.demo_dist_weight') + ' ' + w + ')';
    if (d.params && typeof d.params === 'object') {
      const parts = [];
      for (const k in d.params) {
        const pKey = 'relation.demo.param_' + k;
        const pTr = t(pKey);
        const pLabel = (pTr && pTr !== pKey) ? pTr : k;
        const v = Array.isArray(d.params[k]) ? '[' + d.params[k].join(', ') + ']' : d.params[k];
        parts.push(pLabel + '=' + v);
      }
      if (parts.length) label += ': ' + parts.join(', ');
    }
    lines.push(label);
  }
  return lines;
}

/**
 * Builds an editor for a list of {column, value[]} conditions used by the
 * Conditional Visibility (ShowHide) and SetValue rule builders.
 *
 * Each row pairs a column <select> with a value control whose type depends on
 * the referenced column: option-backed columns (boolean/select/radio/lookup)
 * get a chip-based multi-value picker (`data-valMode="multi"`), while
 * open-ended columns get a comma-separated free-text input
 * (`data-valMode="text"`). Changing the column rebuilds the value control to
 * match the new column's options. `readAll()` reads every row's current
 * selection back into a {column, value[]} array.
 *
 * Extracted to module scope (from the structure editor closure) so the value
 * control switching can be exercised in DOM-level tests; the editor closure
 * passes its `allColumnNames` / `getValueOptionsForColumn` via `ctx`.
 *
 * @param {HTMLElement} parent - Container to append to.
 * @param {Array} conditions - Initial condition list.
 * @param {function(Array):void} onChange - Called with the rebuilt condition array on every edit.
 * @param {{allColumnNames: string[], getValueOptionsForColumn: function(string):(Array<{value:string,label:string}>|null)}} ctx - Column metadata accessors from the editor scope.
 */
export function buildConditionListEditorImpl(parent, conditions, onChange, ctx) {
  const { allColumnNames, getValueOptionsForColumn } = ctx;
  const wrap = document.createElement('div');
  wrap.className = 'conditional-cond-list';
  parent.appendChild(wrap);

  const readAll = () => {
    const out = [];
    wrap.querySelectorAll('.conditional-cond-row').forEach(rowEl => {
      const col = rowEl.querySelector('.conditional-cond-col').value;
      const valEl = rowEl.querySelector('.conditional-cond-val');
      let value = [];
      if (valEl) {
        if (valEl.dataset.valMode === 'multi') {
          try { value = JSON.parse(valEl.dataset.values || '[]'); } catch (e) { value = []; }
          if (!Array.isArray(value)) value = [];
        } else {
          value = valEl.value.split(',').map(s => s.trim()).filter(s => s !== '');
        }
      }
      if (col) out.push({ column: col, value });
    });
    return out;
  };

  const addRow = (cond) => {
    const rowEl = document.createElement('div');
    rowEl.className = 'conditional-cond-row';
    rowEl.style.cssText = 'display:flex;gap:4px;align-items:center;margin-bottom:4px;';

    const colSel = document.createElement('select');
    colSel.className = 'conditional-cond-col';
    colSel.style.cssText = 'font-size:var(--text-base);flex:0 0 38%;';
    const emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = '—';
    colSel.appendChild(emptyOpt);
    allColumnNames.forEach(cn => {
      const o = document.createElement('option');
      o.value = cn;
      o.textContent = cn;
      if (cond && cond.column === cn) o.selected = true;
      colSel.appendChild(o);
    });

    // Current value as an array; the control type (dropdown vs free text)
    // is rebuilt whenever the referenced column changes.
    let curVal = (cond && Array.isArray(cond.value)) ? cond.value.slice() : [];

    const valCell = document.createElement('span');
    valCell.style.cssText = 'flex:1;display:flex;';

    const renderVal = () => {
      valCell.innerHTML = '';
      const colName = colSel.value;
      const options = colName ? getValueOptionsForColumn(colName) : null;
      // Option-backed columns get a friendly multi-value picker: selected values
      // show as removable chips and more can be added from a dropdown. This covers
      // the OR-matching case without dropping to error-prone free text.
      if (options) {
        const box = document.createElement('div');
        box.className = 'conditional-cond-val conditional-cond-multi';
        box.dataset.valMode = 'multi';
        box.style.cssText = 'flex:1;display:flex;flex-wrap:wrap;gap:4px;align-items:center;';

        const labelFor = (v) => {
          const o = options.find(opt => String(opt.value) === String(v));
          return o ? o.label : (v + ' (?)');
        };

        const syncData = () => { box.dataset.values = JSON.stringify(curVal); };

        const renderChips = () => {
          box.innerHTML = '';
          curVal.forEach((v, i) => {
            const chip = document.createElement('span');
            chip.className = 'structure-mk-chip';
            const txt = document.createElement('span');
            txt.textContent = labelFor(v);
            chip.appendChild(txt);
            const del = document.createElement('button');
            del.type = 'button';
            del.textContent = '✕';
            del.title = t('relation.common.remove') || 'Remove';
            del.addEventListener('click', () => {
              curVal = curVal.filter((_, j) => j !== i);
              syncData();
              renderChips();
              onChange(readAll());
            });
            chip.appendChild(del);
            box.appendChild(chip);
          });
          // Adder dropdown lists only values not already selected.
          const selectedSet = new Set(curVal.map(String));
          const remaining = options.filter(o => !selectedSet.has(String(o.value)));
          const sel = document.createElement('select');
          sel.style.cssText = 'font-size:var(--text-base);';
          const empty = document.createElement('option');
          empty.value = '';
          empty.textContent = curVal.length
            ? ('+ ' + (t('relation.conditional.add_value') || 'Add value'))
            : '—';
          sel.appendChild(empty);
          remaining.forEach(o => {
            const op = document.createElement('option');
            op.value = o.value;
            op.textContent = o.label;
            sel.appendChild(op);
          });
          sel.disabled = remaining.length === 0;
          sel.addEventListener('change', () => {
            if (sel.value !== '') {
              curVal = curVal.concat([sel.value]);
              syncData();
              renderChips();
              onChange(readAll());
            }
          });
          box.appendChild(sel);
          syncData();
        };

        renderChips();
        valCell.appendChild(box);
      } else {
        const valInput = document.createElement('input');
        valInput.type = 'text';
        valInput.className = 'conditional-cond-val';
        valInput.dataset.valMode = 'text';
        valInput.style.cssText = 'font-size:var(--text-base);flex:1;';
        valInput.placeholder = t('relation.conditional.values_placeholder') || 'value1, value2';
        valInput.value = curVal.join(', ');
        valInput.addEventListener('input', () => {
          curVal = valInput.value.split(',').map(s => s.trim()).filter(s => s !== '');
          onChange(readAll());
        });
        valCell.appendChild(valInput);
      }
    };

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.textContent = '✕';
    delBtn.style.cssText = 'font-size:var(--text-sm);padding:1px 6px;cursor:pointer;';
    delBtn.addEventListener('click', () => { rowEl.remove(); onChange(readAll()); });

    colSel.addEventListener('change', () => {
      // Values are column-specific; reset when the column changes.
      curVal = [];
      renderVal();
      onChange(readAll());
    });

    renderVal();

    rowEl.appendChild(colSel);
    rowEl.appendChild(valCell);
    rowEl.appendChild(delBtn);
    wrap.appendChild(rowEl);
  };

  (Array.isArray(conditions) ? conditions : []).forEach(c => addRow(c));

  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.textContent = '+ ' + (t('relation.conditional.add_condition') || 'Add condition');
  addBtn.style.cssText = 'font-size:var(--text-sm);padding:2px 8px;cursor:pointer;margin-top:2px;';
  addBtn.addEventListener('click', () => { addRow(null); onChange(readAll()); });
  parent.appendChild(addBtn);
}

/**
 * Builds an editor for a SetValue rule's action list ({target, action, value}).
 *
 * Each action row pairs a target-column <select> with an action-mode <select>
 * (set/clear) and a value control whose type depends on the target column:
 * option-backed columns (boolean/select/radio/lookup) get a dropdown of that
 * column's values, while open-ended columns get a free-text input. Changing the
 * target column rebuilds the value control to match the new column's options;
 * switching the mode to "clear" disables (but preserves) the value control.
 * `readActions()` reads every row back into a {target, action, value?} array
 * (value is only emitted for "set" actions).
 *
 * Extracted to module scope (from the structure editor closure) so the value
 * control switching can be exercised in DOM-level tests; the editor closure
 * passes its `allColumnNames` / `getValueOptionsForColumn` via `ctx`.
 *
 * @param {HTMLElement} parent - Container to append to.
 * @param {Array} actions - Initial action list.
 * @param {function(Array):void} onChange - Called with the rebuilt action array on every edit.
 * @param {{allColumnNames: string[], getValueOptionsForColumn: function(string):(Array<{value:string,label:string}>|null)}} ctx - Column metadata accessors from the editor scope.
 */
export function buildActionListEditorImpl(parent, actions, onChange, ctx) {
  const { allColumnNames, getValueOptionsForColumn } = ctx;
  const actWrap = document.createElement('div');
  parent.appendChild(actWrap);

  const readActions = () => {
    const out = [];
    actWrap.querySelectorAll('.conditional-action-row').forEach(rowEl => {
      const target = rowEl.querySelector('.conditional-action-target').value;
      const action = rowEl.querySelector('.conditional-action-mode').value;
      const valRaw = rowEl.querySelector('.conditional-action-val').value;
      if (target) {
        const obj = { target, action };
        if (action === 'set') obj.value = valRaw;
        out.push(obj);
      }
    });
    return out;
  };

  const addActionRow = (action) => {
    const rowEl = document.createElement('div');
    rowEl.className = 'conditional-action-row';
    rowEl.style.cssText = 'display:flex;gap:4px;align-items:center;margin-bottom:4px;';

    const targetSel = document.createElement('select');
    targetSel.className = 'conditional-action-target';
    targetSel.style.cssText = 'font-size:var(--text-base);flex:0 0 36%;';
    const emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = '—';
    targetSel.appendChild(emptyOpt);
    allColumnNames.forEach(cn => {
      const o = document.createElement('option');
      o.value = cn;
      o.textContent = cn;
      if (action && action.target === cn) o.selected = true;
      targetSel.appendChild(o);
    });

    const modeSel = document.createElement('select');
    modeSel.className = 'conditional-action-mode';
    modeSel.style.cssText = 'font-size:var(--text-base);flex:0 0 22%;';
    [['set', t('relation.conditional.action_set') || 'set'], ['clear', t('relation.conditional.action_clear') || 'clear']].forEach(([v, lbl]) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = lbl;
      if (action && action.action === v) o.selected = true;
      modeSel.appendChild(o);
    });

    // Current value as a scalar string; the control type (dropdown vs free
    // text) is rebuilt whenever the target column changes.
    let curActVal = (action && action.value != null) ? String(action.value) : '';

    const valCell = document.createElement('span');
    valCell.style.cssText = 'flex:1;display:flex;';

    const syncValDisabled = () => {
      const ctrl = valCell.querySelector('.conditional-action-val');
      if (ctrl) ctrl.disabled = modeSel.value === 'clear';
    };

    const renderActVal = () => {
      valCell.innerHTML = '';
      const target = targetSel.value;
      const options = target ? getValueOptionsForColumn(target) : null;
      if (options) {
        const sel = document.createElement('select');
        sel.className = 'conditional-action-val';
        sel.style.cssText = 'font-size:var(--text-base);flex:1;';
        const empty = document.createElement('option');
        empty.value = '';
        empty.textContent = '—';
        sel.appendChild(empty);
        const known = new Set(options.map(o => String(o.value)));
        options.forEach(o => {
          const op = document.createElement('option');
          op.value = o.value;
          op.textContent = o.label;
          if (String(curActVal) === String(o.value)) op.selected = true;
          sel.appendChild(op);
        });
        // Preserve a current value that is not among the known options.
        if (curActVal !== '' && !known.has(String(curActVal))) {
          const op = document.createElement('option');
          op.value = curActVal;
          op.textContent = curActVal + ' (?)';
          op.selected = true;
          sel.appendChild(op);
        }
        sel.addEventListener('change', () => {
          curActVal = sel.value;
          onChange(readActions());
        });
        valCell.appendChild(sel);
      } else {
        const valInput = document.createElement('input');
        valInput.type = 'text';
        valInput.className = 'conditional-action-val';
        valInput.style.cssText = 'font-size:var(--text-base);flex:1;';
        valInput.placeholder = t('relation.conditional.value_placeholder') || 'value';
        valInput.value = curActVal;
        valInput.addEventListener('input', () => {
          curActVal = valInput.value;
          onChange(readActions());
        });
        valCell.appendChild(valInput);
      }
      syncValDisabled();
    };

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.textContent = '✕';
    delBtn.style.cssText = 'font-size:var(--text-sm);padding:1px 6px;cursor:pointer;';
    delBtn.addEventListener('click', () => { rowEl.remove(); onChange(readActions()); });

    targetSel.addEventListener('change', () => {
      // Values are column-specific; reset when the target changes.
      curActVal = '';
      renderActVal();
      onChange(readActions());
    });
    modeSel.addEventListener('change', () => { syncValDisabled(); onChange(readActions()); });

    renderActVal();

    rowEl.appendChild(targetSel);
    rowEl.appendChild(modeSel);
    rowEl.appendChild(valCell);
    rowEl.appendChild(delBtn);
    actWrap.appendChild(rowEl);
  };

  (Array.isArray(actions) ? actions : []).forEach(a => addActionRow(a));

  const addActBtn = document.createElement('button');
  addActBtn.type = 'button';
  addActBtn.textContent = '+ ' + (t('relation.conditional.add_action') || 'Add action');
  addActBtn.style.cssText = 'font-size:var(--text-sm);padding:2px 8px;cursor:pointer;margin-top:2px;';
  addActBtn.addEventListener('click', () => { addActionRow(null); onChange(readActions()); });
  parent.appendChild(addActBtn);
}

/**
 * Builds the rule-card layer of the SetValue rules editor: a stack of rule
 * cards (each with its own AND/OR condition lists plus an action list) and a
 * "+ Add rule" button. Adding appends a new empty rule card, the per-card "✕"
 * deletes that rule, and every edit re-persists the whole rule list via
 * `onChange`. The persisted value is the rule array when non-empty, or
 * `undefined` when the list is empty (so an emptied SetValue config clears the
 * attribute rather than leaving a stale empty array).
 *
 * Each rule reads back as `{ conditions_and, conditions_or, actions }`; the
 * condition lists and action list are themselves built by
 * `buildConditionListEditorImpl` / `buildActionListEditorImpl`, wired with the
 * column metadata passed in `ctx`.
 *
 * Extracted to module scope (from the structure editor closure) so the
 * add/delete/persist behavior of the rule list can be exercised in DOM-level
 * tests without standing up the full structure editor; the editor closure
 * passes its `allColumnNames` / `getValueOptionsForColumn` via `ctx`.
 *
 * @param {HTMLElement} parent - Container to append to.
 * @param {Array} rules - Initial rule list (each {conditions_and, conditions_or, actions}).
 * @param {function((Array|undefined)):void} onChange - Called with the rule array (or undefined when empty) on every edit.
 * @param {{allColumnNames: string[], getValueOptionsForColumn: function(string):(Array<{value:string,label:string}>|null)}} ctx - Column metadata accessors from the editor scope.
 */
export function buildSetValueRulesEditorImpl(parent, rules, onChange, ctx) {
  const { allColumnNames, getValueOptionsForColumn } = ctx;
  const state = { rules: Array.isArray(rules) ? rules : [] };

  const buildConditionListEditor = (p, conditions, oc) =>
    buildConditionListEditorImpl(p, conditions, oc, { allColumnNames, getValueOptionsForColumn });

  const commit = () => {
    onChange(state.rules.length > 0 ? state.rules : undefined);
  };

  const rulesWrap = document.createElement('div');
  parent.appendChild(rulesWrap);

  const renderRules = () => {
    rulesWrap.innerHTML = '';
    state.rules.forEach((rule, ri) => {
      const card = document.createElement('div');
      card.className = 'conditional-rule-card';
      card.style.cssText = 'border:1px solid var(--border,#ccc);border-radius:4px;padding:6px;margin-bottom:8px;';

      const header = document.createElement('div');
      header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;';
      const hLabel = document.createElement('span');
      hLabel.style.cssText = 'font-size:var(--text-sm);font-weight:600;';
      hLabel.textContent = (t('relation.conditional.rule') || 'Rule') + ' ' + (ri + 1);
      const delRule = document.createElement('button');
      delRule.type = 'button';
      delRule.className = 'conditional-rule-del';
      delRule.textContent = '✕';
      delRule.style.cssText = 'font-size:var(--text-sm);padding:1px 6px;cursor:pointer;';
      delRule.addEventListener('click', () => { state.rules.splice(ri, 1); commit(); renderRules(); });
      header.appendChild(hLabel);
      header.appendChild(delRule);
      card.appendChild(header);

      const andLabel = document.createElement('div');
      andLabel.style.cssText = 'font-size:var(--text-sm);margin:4px 0 2px;';
      andLabel.textContent = t('relation.conditional.conditions_and') || 'Conditions (AND)';
      card.appendChild(andLabel);
      buildConditionListEditor(card, rule.conditions_and, (arr) => { rule.conditions_and = arr; commit(); });

      const orLabel = document.createElement('div');
      orLabel.style.cssText = 'font-size:var(--text-sm);margin:6px 0 2px;';
      orLabel.textContent = t('relation.conditional.conditions_or') || 'Conditions (OR)';
      card.appendChild(orLabel);
      buildConditionListEditor(card, rule.conditions_or, (arr) => { rule.conditions_or = arr; commit(); });

      const actLabel = document.createElement('div');
      actLabel.style.cssText = 'font-size:var(--text-sm);font-weight:600;margin:8px 0 2px;';
      actLabel.textContent = t('relation.conditional.actions') || 'Actions';
      card.appendChild(actLabel);

      buildActionListEditorImpl(card, rule.actions, (arr) => { rule.actions = arr; commit(); }, { allColumnNames, getValueOptionsForColumn });

      rulesWrap.appendChild(card);
    });
  };
  renderRules();

  const addRuleBtn = document.createElement('button');
  addRuleBtn.type = 'button';
  addRuleBtn.className = 'conditional-add-rule';
  addRuleBtn.textContent = '+ ' + (t('relation.conditional.add_rule') || 'Add rule');
  addRuleBtn.style.cssText = 'font-size:var(--text-sm);padding:2px 8px;cursor:pointer;';
  addRuleBtn.addEventListener('click', () => {
    state.rules.push({ conditions_and: [], conditions_or: [], actions: [] });
    commit();
    renderRules();
  });
  parent.appendChild(addRuleBtn);
}

/**
 * Builds the "Set Value Rules" section of the structure editor: re-hydrates the
 * existing `att.setvalue` rule list into the rule-card editor and wires the
 * persistence closure that funnels every edit back into
 * `pending[attIdx].att.setvalue` (the buffered change committed on save). When
 * the rule list is emptied the editor reports `undefined`, which clears the
 * attribute rather than leaving a stale empty array.
 *
 * Extracted from the renderColumnEditor closure (mirroring
 * buildFieldValidationsSectionImpl) so the hydrate→edit→persist wiring around
 * buildSetValueRulesEditorImpl can be exercised in DOM-level tests against the
 * real save path, not just the stubbed rule-card layer. The editor scope passes
 * its `allColumnNames` / `getValueOptionsForColumn` / `makeSection` via `ctx`.
 *
 * @param {HTMLElement} parentEditor - Container the section is appended to.
 * @param {Object|null} att - The current attribute (reads att.setvalue for re-hydration).
 * @param {number} attIdx - The row index keyed into the pendingChanges buffer.
 * @param {Object} pending - The pendingChanges buffer.
 * @param {function():void} ensure - Ensures pending[attIdx].att exists before writing.
 * @param {{allColumnNames: string[], getValueOptionsForColumn: function(string):(Array<{value:string,label:string}>|null), makeSection: function(string, boolean, function(HTMLElement):void):HTMLElement}} ctx - Editor-scope helpers.
 */
export function buildSetValueSectionImpl(parentEditor, att, attIdx, pending, ensure, ctx) {
  const { allColumnNames, getValueOptionsForColumn, makeSection } = ctx;
  parentEditor.appendChild(makeSection(t('relation.conditional.setvalue_section') || 'Set Value Rules', true, (body) => {
    const rulesInit = (att && Array.isArray(att.setvalue)) ? att.setvalue.map(r => ({
      conditions_and: Array.isArray(r.conditions_and) ? r.conditions_and.slice() : [],
      conditions_or: Array.isArray(r.conditions_or) ? r.conditions_or.slice() : [],
      actions: Array.isArray(r.actions) ? r.actions.slice() : []
    })) : [];
    buildSetValueRulesEditorImpl(body, rulesInit, (val) => {
      ensure();
      pending[attIdx].att.setvalue = val;
    }, { allColumnNames, getValueOptionsForColumn });
  }));
}

/**
 * Resolves the column names of a lookup's immediate (first-hop) target entity,
 * i.e. the counterpart of the association named by the lookup path's first segment.
 * These are the columns that `att.lookup.eligibility.target_filters` operate on.
 *
 * @param {Object} st - Relation state (uses st.relation.columns)
 * @param {string} path - Dot-separated lookup path (e.g. "supplier.city")
 * @returns {string[]} Target entity column names, or [] if unresolvable
 */
function resolveLookupTargetColumnsMap(st, path) {
  if (!st || !st.relation || !path || typeof path !== 'string') return null;
  const segments = path.split('.');
  if (segments.length < 1) return null;
  const assocName = segments[0];
  const cols = st.relation.columns || {};
  const colDef = cols[assocName];
  if (!colDef || typeof colDef !== 'object') return null;
  if (!isAssociationAttDep(colDef)) return null;
  const cfg = getAssociationConfigDep(colDef);
  if (!cfg || !Array.isArray(cfg.counterparts) || cfg.counterparts.length === 0) return null;
  const cpDef = cfg.counterparts[0];
  const cpName = typeof cpDef === 'string' ? cpDef : cpDef.counterpart_entity;
  const cpJson = getAllEntities()[cpName];
  if (!cpJson || !cpJson.columns) return null;
  return cpJson.columns;
}

function resolveLookupTargetColumns(st, path) {
  const map = resolveLookupTargetColumnsMap(st, path);
  return map ? Object.keys(map) : [];
}

/**
 * Returns the valid option keys of a lookup target column when that column is
 * option-backed (an enum/select-style attribute carrying inline `options` or an
 * external `options_source`), or `null` for scalar / free-text columns.
 *
 * Used by the re-point picker to decide whether a kept filter value is still in
 * range after the filter is reassigned to a different target column. Returning
 * `null` means "free text" — callers keep the value verbatim.
 *
 * @param {Object} st - Relation state (used to resolve the target entity)
 * @param {string} path - Dot-separated lookup path (e.g. "supplier.city")
 * @param {string} colName - Target entity column to inspect
 * @returns {string[]|null} Option keys, or null when the column is not option-backed
 */
function getLookupTargetColumnOptionKeys(st, path, colName) {
  const map = resolveLookupTargetColumnsMap(st, path);
  if (!map) return null;
  const def = map[colName];
  if (!def || typeof def !== 'object' || Array.isArray(def)) return null;
  if (def.options && typeof def.options === 'object' && !Array.isArray(def.options)) {
    const keys = Object.keys(def.options);
    if (keys.length) return keys;
  }
  if (def.options_source && def.options_source.entity && def.options_source.name) {
    try {
      const loaded = loadOptionsFromSource(def);
      if (loaded && loaded.options) {
        const keys = Object.keys(loaded.options);
        if (keys.length) return keys;
      }
    } catch (_e) { /* options source unavailable → treat as free text */ }
  }
  return null;
}

/**
 * Given a filter's operator and value plus the target column's valid option
 * keys, returns the list of value tokens that are NOT among those options.
 * Empty array means every token is in range (or the value is empty).
 *
 * Handles both scalar ops (eq/ne — a single value) and list ops (in/not_in —
 * an array). Operators that carry no value (truthy/falsy) yield an empty array.
 *
 * @param {string} op - The filter operator
 * @param {*} value - The filter value (string for scalar ops, array for list ops)
 * @param {string[]} optionKeys - The target column's valid option keys
 * @returns {string[]} Out-of-range value tokens
 */
function getOutOfRangeFilterValues(op, value, optionKeys) {
  if (!Array.isArray(optionKeys) || optionKeys.length === 0) return [];
  if (op === 'truthy' || op === 'falsy') return [];
  const allowed = new Set(optionKeys.map(String));
  const tokens = Array.isArray(value)
    ? value
    : (value == null || value === '' ? [] : [value]);
  const bad = [];
  for (const tok of tokens) {
    const s = String(tok);
    if (s !== '' && !allowed.has(s)) bad.push(s);
  }
  return bad;
}

/**
 * Builds a structured editor for a lookup attribute's eligibility rules,
 * replacing the raw-JSON textarea. Renders:
 *  - a "Prevent cycles" checkbox (eligibility.prevent_cycles)
 *  - an "Exclude self" checkbox (eligibility.exclude_self)
 *  - a row builder for target_filters (column dropdown + operator dropdown +
 *    value input), one row per `{ column, op, value }` condition.
 *
 * The persisted shape matches what core/lookups.js consumes
 * (`att.lookup.eligibility = { prevent_cycles, exclude_self, target_filters }`).
 * Operator-specific value handling: `in`/`not_in` parse a comma-separated list
 * into an array, and `truthy`/`falsy` render no value input at all.
 *
 * @param {HTMLElement} parent - Container to append the editor to
 * @param {Object} curVal - Current eligibility config (att.lookup.eligibility)
 * @param {Object} stRef - Relation state (used to resolve target columns)
 * @param {function():string} getPath - Returns the current lookup path
 * @param {function(Object):void} persist - Persists the new eligibility object
 */
export function buildLookupEligibilityEditor(parent, curVal, stRef, getPath, persist) {
  const OPS = ['eq', 'ne', 'in', 'not_in', 'truthy', 'falsy'];
  const raw = (curVal && typeof curVal === 'object' && !Array.isArray(curVal)) ? curVal : {};
  const elig = {
    prevent_cycles: raw.prevent_cycles !== false,
    exclude_self: raw.exclude_self !== false,
    target_filters: Array.isArray(raw.target_filters) ? JSON.parse(JSON.stringify(raw.target_filters)) : []
  };

  const save = () => persist(JSON.parse(JSON.stringify(elig)));

  // Inline checkbox field (equivalent to renderColumnEditor's makeField 'checkbox'
  // branch) so this editor can live at module scope and be unit-tested.
  const makeCheckbox = (label, value, onChange) => {
    const field = document.createElement('div');
    field.className = 'structure-field';
    const lbl = document.createElement('label');
    lbl.textContent = label;
    field.appendChild(lbl);
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = !!value;
    input.addEventListener('change', () => onChange(input.checked));
    field.appendChild(input);
    parent.appendChild(field);
    return field;
  };

  makeCheckbox(t('relation.structure.lookup_prevent_cycles'), elig.prevent_cycles, (val) => {
    elig.prevent_cycles = val; save();
  });
  makeCheckbox(t('relation.structure.lookup_exclude_self'), elig.exclude_self, (val) => {
    elig.exclude_self = val; save();
  });

  const filtersWrap = document.createElement('div');
  filtersWrap.className = 'structure-field';
  const filtersLbl = document.createElement('label');
  filtersLbl.textContent = t('relation.structure.lookup_target_filters');
  filtersWrap.appendChild(filtersLbl);
  const hint = document.createElement('div');
  hint.className = 'structure-section-hint';
  hint.textContent = t('relation.structure.lookup_filters_hint');
  filtersWrap.appendChild(hint);
  const listWrap = document.createElement('div');
  listWrap.className = 'structure-lookup-filter-list';
  filtersWrap.appendChild(listWrap);
  parent.appendChild(filtersWrap);

  const opLabel = (op) => {
    const k = 'relation.structure.lookup_op_' + op;
    const tr = t(k);
    return tr === k ? op : tr;
  };

  const renderFilters = () => {
    listWrap.innerHTML = '';
    const targetCols = resolveLookupTargetColumns(stRef, getPath());
    if (elig.target_filters.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'structure-fv-empty';
      empty.textContent = t('relation.structure.lookup_filters_empty');
      listWrap.appendChild(empty);
    }
    elig.target_filters.forEach((f, fi) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'structure-lookup-filter-row';

      const colSel = document.createElement('select');
      colSel.className = 'structure-lookup-filter-col';
      colSel.title = t('relation.structure.lookup_filter_column');
      const emptOpt = document.createElement('option');
      emptOpt.value = ''; emptOpt.textContent = '—';
      colSel.appendChild(emptOpt);
      const colsForSel = targetCols.slice();
      // A filter column that is no longer one of the resolved target columns
      // has gone "dead" (the referenced entity changed). We still re-append it
      // so the saved value survives editing, but we flag it visibly below.
      const columnMissing = !!f.column && targetCols.length > 0 && targetCols.indexOf(f.column) < 0;
      if (f.column && colsForSel.indexOf(f.column) < 0) colsForSel.push(f.column);
      colsForSel.forEach(cn => {
        const o = document.createElement('option');
        o.value = cn; o.textContent = cn;
        if (cn === f.column) o.selected = true;
        colSel.appendChild(o);
      });
      if (columnMissing) colSel.className += ' structure-lookup-filter-col-missing';
      colSel.addEventListener('change', () => {
        // Re-render after a direct column change so that a value left over from
        // the previous column is re-checked against the newly-picked column. If
        // the new column is option-backed (enum/select) and the kept value is
        // not one of its options, the out-of-range warning + value picker
        // surface here just as they do via the re-point picker — so a dead rule
        // can never be created silently by switching the column dropdown.
        elig.target_filters[fi].column = colSel.value || '';
        save(); renderFilters();
      });
      rowEl.appendChild(colSel);

      const opSel = document.createElement('select');
      opSel.className = 'structure-lookup-filter-op';
      opSel.title = t('relation.structure.lookup_filter_op');
      OPS.forEach(op => {
        const o = document.createElement('option');
        o.value = op; o.textContent = opLabel(op);
        if (op === (f.op || 'eq')) o.selected = true;
        opSel.appendChild(o);
      });
      opSel.addEventListener('change', () => {
        const flt = elig.target_filters[fi];
        const newOp = opSel.value;
        flt.op = newOp;
        if (newOp === 'truthy' || newOp === 'falsy') {
          // These operators ignore value; drop it so the persisted shape
          // doesn't carry stale dead data.
          delete flt.value;
        } else if (newOp === 'in' || newOp === 'not_in') {
          // List operators expect an array (the shape _matchFilter needs).
          if (Array.isArray(flt.value)) {
            // already an array; keep it
          } else if (flt.value == null || flt.value === '') {
            flt.value = [];
          } else {
            flt.value = [String(flt.value)];
          }
        } else {
          // Scalar operators expect a string.
          if (Array.isArray(flt.value)) {
            flt.value = flt.value.length ? String(flt.value[0]) : '';
          } else if (flt.value == null) {
            flt.value = '';
          }
        }
        save(); renderFilters();
      });
      rowEl.appendChild(opSel);

      const op = f.op || 'eq';
      if (op !== 'truthy' && op !== 'falsy') {
        const valInput = document.createElement('input');
        valInput.type = 'text';
        valInput.className = 'structure-lookup-filter-value';
        const isList = op === 'in' || op === 'not_in';
        valInput.placeholder = isList ? t('relation.structure.lookup_filter_values') : t('relation.structure.lookup_filter_value');
        if (isList) {
          valInput.value = Array.isArray(f.value) ? f.value.join(', ') : (f.value != null ? String(f.value) : '');
        } else {
          valInput.value = (f.value != null && typeof f.value !== 'object') ? String(f.value) : '';
        }
        valInput.addEventListener('input', () => {
          if (isList) {
            elig.target_filters[fi].value = valInput.value.split(',').map(s => s.trim()).filter(s => s !== '');
          } else {
            elig.target_filters[fi].value = valInput.value;
          }
          save();
        });
        rowEl.appendChild(valInput);
      }

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'structure-fv-del';
      del.textContent = '✕';
      del.addEventListener('click', () => { elig.target_filters.splice(fi, 1); save(); renderFilters(); });
      rowEl.appendChild(del);

      if (columnMissing) {
        rowEl.className += ' structure-lookup-filter-row-missing';
        const warn = document.createElement('div');
        warn.className = 'structure-lookup-filter-warn';
        const warnMsg = document.createElement('span');
        warnMsg.className = 'structure-lookup-filter-warn-msg';
        warnMsg.textContent = tf('relation.structure.lookup_filter_column_missing', { col: f.column });
        warn.appendChild(warnMsg);
        // Quick re-point: a picker that lists the still-valid target columns.
        // Choosing one reassigns this filter's column in place — keeping the
        // operator and value the user already configured — and clears the
        // warning. Only offered when there are live columns to point at.
        if (targetCols.length > 0) {
          const repoint = document.createElement('select');
          repoint.className = 'structure-lookup-filter-warn-repoint';
          repoint.title = t('relation.structure.lookup_filter_repoint');
          const placeholder = document.createElement('option');
          placeholder.value = '';
          placeholder.textContent = t('relation.structure.lookup_filter_repoint');
          repoint.appendChild(placeholder);
          targetCols.forEach(cn => {
            const o = document.createElement('option');
            o.value = cn; o.textContent = cn;
            repoint.appendChild(o);
          });
          repoint.addEventListener('change', () => {
            const pick = repoint.value;
            if (!pick) return;
            // Re-point only the column; op/value are preserved as-is so the
            // user keeps the rule they configured. The re-render below will
            // surface a value-range warning if the picked column is
            // option-backed and the kept value is no longer valid.
            elig.target_filters[fi].column = pick;
            save(); renderFilters();
          });
          warn.appendChild(repoint);
        }
        // One-click cleanup: drop this dead rule and re-render so the warning
        // clears.
        const fix = document.createElement('button');
        fix.type = 'button';
        fix.className = 'structure-lookup-filter-warn-fix';
        fix.textContent = t('relation.structure.lookup_filter_remove_dead');
        fix.addEventListener('click', () => { elig.target_filters.splice(fi, 1); save(); renderFilters(); });
        warn.appendChild(fix);
        rowEl.appendChild(warn);
      } else if (op !== 'truthy' && op !== 'falsy') {
        // The column is live (present on the target entity). If it is
        // option-backed (enum/select) and the kept value is not one of its
        // valid options, flag the out-of-range value and offer a picker of the
        // column's valid values — so re-pointing a rule onto a typed column
        // never silently keeps an invalid value. Scalar/free-text columns
        // (optionKeys === null) keep their value verbatim with no warning.
        const optionKeys = getLookupTargetColumnOptionKeys(stRef, getPath(), f.column);
        const badValues = optionKeys ? getOutOfRangeFilterValues(op, f.value, optionKeys) : [];
        if (badValues.length > 0) {
          rowEl.className += ' structure-lookup-filter-row-value-warn';
          const vwarn = document.createElement('div');
          vwarn.className = 'structure-lookup-filter-value-warn';
          const vmsg = document.createElement('span');
          vmsg.className = 'structure-lookup-filter-value-warn-msg';
          vmsg.textContent = tf('relation.structure.lookup_filter_value_out_of_range', {
            val: badValues.join(', '), col: f.column
          });
          vwarn.appendChild(vmsg);
          // Offer the column's valid values so the user can fix the rule in one
          // click. For scalar ops the pick replaces the value; for list ops it
          // is added to the in-range tokens already kept (dropping the bad ones).
          const isListOp = op === 'in' || op === 'not_in';
          const valPick = document.createElement('select');
          valPick.className = 'structure-lookup-filter-value-fix';
          valPick.title = t('relation.structure.lookup_filter_pick_valid_value');
          const vph = document.createElement('option');
          vph.value = '';
          vph.textContent = t('relation.structure.lookup_filter_pick_valid_value');
          valPick.appendChild(vph);
          optionKeys.forEach(k => {
            const o = document.createElement('option');
            o.value = k; o.textContent = k;
            valPick.appendChild(o);
          });
          valPick.addEventListener('change', () => {
            const pick = valPick.value;
            if (!pick) return;
            const flt = elig.target_filters[fi];
            if (isListOp) {
              const allowed = new Set(optionKeys.map(String));
              const kept = (Array.isArray(flt.value) ? flt.value : [])
                .map(String)
                .filter(v => allowed.has(v));
              if (!kept.includes(pick)) kept.push(pick);
              flt.value = kept;
            } else {
              flt.value = pick;
            }
            save(); renderFilters();
          });
          vwarn.appendChild(valPick);
          rowEl.appendChild(vwarn);
        }
      }

      listWrap.appendChild(rowEl);
    });
  };

  renderFilters();

  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'structure-fv-add';
  addBtn.textContent = t('relation.structure.lookup_add_filter');
  addBtn.addEventListener('click', () => {
    elig.target_filters.push({ column: '', op: 'eq', value: '' });
    save(); renderFilters();
  });
  filtersWrap.appendChild(addBtn);

  // Returned so callers can re-resolve and re-render the target column
  // dropdowns live (e.g. after the lookup "Path" field changes) without
  // closing/reopening the editor. Already-selected column values survive
  // because renderFilters keeps any current f.column in the option list.
  return renderFilters;
}

/**
 * Returns the complete list of all supported attribute kind type identifiers.
 * Used to populate kind-select dropdowns in the structure/column editor.
 * Includes simple types (string, int, boolean, etc.), multi-value variants,
 * specialized kinds (gps, qr_code, tabsheet, group), and identifier kinds
 * (guid, ulid, isbn, fid, credit_card, bank_account, regular_expression, code).
 * @returns {string[]} Array of all kind type string identifiers.
 */
const STRUCTURE_BASE_COLUMN_TYPES = [...COLUMN_TYPES, 'radio'];
const STRUCTURE_BASE_COLUMN_TYPE_SET = new Set(STRUCTURE_BASE_COLUMN_TYPES);
const AUDIT_KIND_SET = new Set(AUDIT_ATTRIBUTE_KINDS);

/**
 * Single canonical source of Structure kind/type option descriptors, derived from
 * the canonical kind registry (`getAllKinds` + `getKindCapabilities`) and base
 * column types (`COLUMN_TYPES` + `'radio'`).
 *
 * Keeps original identifier (`id`), resolved internal type (`internalType`), and
 * translated display text (`label`) strictly distinct, filtering by context
 * capabilities (`'row'`, `'detail'`, `'variants'`).
 *
 * @param {'row'|'detail'|'variants'} [context='detail']
 * @returns {Array<{id: string, internalType: string, label: string, group: 'simple'|'kind', isBaseColumnType: boolean, capabilities: Object}>}
 */
export function getStructureKindOptions(context = 'detail') {
  const seen = new Set();
  const options = [];

  const pushOption = (id, group, isBaseColumnType) => {
    if (!id || seen.has(id)) return;
    const capabilities = getKindCapabilities(id);
    if (context === 'variants') {
      if (id === 'id') return;
      if (!isBaseColumnType && !capabilities.edit) return;
    } else {
      if (!isBaseColumnType) {
        if (!capabilities.known) return;
        if (AUDIT_KIND_SET.has(id)) return;
        const allowedInStructure = capabilities.edit || capabilities.calculate || isContainerKind(id) || id === 'button';
        if (!allowedInStructure) return;
      }
    }
    seen.add(id);
    options.push({
      id,
      internalType: resolveKindType(id),
      label: translateKind(id),
      group,
      isBaseColumnType,
      capabilities,
    });
  };

  for (const baseType of STRUCTURE_BASE_COLUMN_TYPES) {
    pushOption(baseType, 'simple', true);
  }
  for (const kindId of getAllKinds()) {
    pushOption(kindId, 'kind', STRUCTURE_BASE_COLUMN_TYPE_SET.has(kindId));
  }
  return options;
}

/**
 * Returns a translated explanation when a kind identifier has no compatible
 * editable option in the given Structure context, or null when it is editable.
 *
 * @param {string} kindId - Original kind identifier.
 * @param {'row'|'detail'|'variants'} [context='detail']
 * @returns {string|null}
 */
export function getProtectedKindReason(kindId, context = 'detail') {
  if (!kindId) return null;
  const opts = getStructureKindOptions(context);
  if (opts.some(o => o.id === kindId)) return null;
  if (AUDIT_KIND_SET.has(kindId)) {
    return tf('relation.structure.kind_protected_audit', { kind: translateKind(kindId) });
  }
  const caps = getKindCapabilities(kindId);
  if (!caps.known && !STRUCTURE_BASE_COLUMN_TYPE_SET.has(kindId)) {
    return tf('relation.structure.kind_protected_unknown', { kind: kindId });
  }
  return tf('relation.structure.kind_protected_readonly', { kind: translateKind(kindId) });
}

export function getAllKindTypes(context = 'detail') {
  return getStructureKindOptions(context).map(o => o.id);
}

/**
 * Reverse-maps a resolved column type back to its ATT_KIND_MAP key.
 * Iterates through ATT_KIND_MAP entries to find which kind maps to the given type.
 * Falls back to returning the type itself if no mapping is found, making it
 * safe for types that are their own kind (e.g., 'string', 'int').
 * @param {string} type - The resolved column type (e.g., 'string', 'association').
 * @returns {string} The ATT_KIND_MAP key, or the type unchanged if no mapping exists.
 */
export function getAttKindFromType(type) {
  return getKindFromType(type);
}

/**
 * Non-destructively normalizes a single bundle member descriptor for the guided
 * members editor. Clones the original member so that any properties not surfaced
 * by the form (e.g. `options` for select members) survive editing round-trips,
 * canonicalizes the member name (`name`/`key`) and kind (`attribute_kind`/
 * `kind`/`type`), and recurses into nested bundle members (`members`/
 * `properties`). String members become `{ name, attribute_kind: 'string' }`.
 * @param {*} m - A member descriptor (string or object).
 * @returns {Object} The normalized member object.
 */
export function normalizeBundleMember(m) {
  if (typeof m === 'string') return { name: m, attribute_kind: 'string' };
  if (!m || typeof m !== 'object') return { name: '', attribute_kind: 'string' };
  const out = JSON.parse(JSON.stringify(m));
  out.name = m.name || m.key || '';
  if (out.key !== undefined) delete out.key;
  let k = m.attribute_kind || m.kind || m.type;
  if (Array.isArray(k)) k = k[0];
  out.attribute_kind = k || 'string';
  if (out.kind !== undefined) delete out.kind;
  if (out.type !== undefined) delete out.type;
  if (out.attribute_kind === 'bundle') {
    const sub = Array.isArray(m.members) ? m.members : (Array.isArray(m.properties) ? m.properties : []);
    out.members = sub.map(normalizeBundleMember);
    if (out.properties !== undefined) delete out.properties;
  }
  return out;
}

/**
 * Returns the active container kind ('group' | 'tabsheet' | 'accordion') for a
 * column by name, or null if the column is not a container.
 * @param {Object} st - The relation state object.
 * @param {string} name - The column name.
 * @returns {string|null} The container kind, or null.
 */
export function getColContainerKind(st, name) {
  const idx = st.columnNames ? st.columnNames.indexOf(name) : -1;
  if (idx < 0) return null;
  const ca = st.columnAtts ? st.columnAtts[idx] : null;
  if (!ca || typeof ca !== 'object' || !Array.isArray(ca.attribute_kind)) return null;
  const ak = getActiveKind(ca);
  return isContainerKind(ak) ? ak : null;
}

/**
 * Reads the current `in_group` membership reference of a column by name.
 * Plain (non-att) columns are always top-level and return an empty string.
 * @param {Object} st - The relation state object.
 * @param {string} name - The column name.
 * @returns {string} The container column name, or '' if top-level.
 */
export function getColInGroup(st, name) {
  const cur = st.relation ? st.relation.columns[name] : null;
  return (cur && typeof cur === 'object' && typeof cur.in_group === 'string') ? cur.in_group : '';
}

/**
 * Determines whether assigning `fromName.in_group = newInGroup` would create a
 * membership cycle (i.e. placing a container inside itself or one of its own
 * descendants). Walks the in_group chain upward from `newInGroup`.
 * @param {Object} st - The relation state object.
 * @param {string} fromName - The column being assigned.
 * @param {string} newInGroup - The proposed container name.
 * @returns {boolean} True if the assignment would form a cycle.
 */
export function wouldCreateInGroupCycle(st, fromName, newInGroup) {
  let cur = newInGroup;
  const seen = {};
  while (cur && !seen[cur]) {
    if (cur === fromName) return true;
    seen[cur] = true;
    cur = getColInGroup(st, cur);
  }
  return false;
}

/**
 * Sets a column's `in_group` membership. If the column is a plain (non-att)
 * type and a non-empty group is requested, it is first promoted to an att object
 * (preserving its kind) so the `in_group` property can be stored.
 * @param {Object} st - The relation state object (mutated).
 * @param {string} name - The column name.
 * @param {string} inGroup - Target container name, or '' to make it top-level.
 * @returns {boolean} True if the membership value changed.
 */
export function setColInGroup(st, name, inGroup) {
  inGroup = inGroup || '';
  let cur = st.relation.columns[name];
  if (!isAttObject(cur)) {
    if (!inGroup) return false;
    const idx = st.columnNames.indexOf(name);
    const kindType = (idx >= 0 && st.columnTypes[idx]) || 'string';
    cur = { ...DEFAULT_ATT, attribute_kind: [getAttKindFromType(kindType)] };
    st.relation.columns[name] = cur;
  }
  if ((cur.in_group || '') === inGroup) return false;
  cur.in_group = inGroup;
  return true;
}

/**
 * Reorders `st.relation.columns` to match the provided ordered list of names,
 * preserving each column's definition.
 * @param {Object} st - The relation state object (mutated).
 * @param {string[]} orderedNames - The desired column order.
 */
export function rebuildColumnsOrder(st, orderedNames) {
  const newColumns = {};
  orderedNames.forEach(n => {
    if (n in st.relation.columns) newColumns[n] = st.relation.columns[n];
  });
  st.relation.columns = newColumns;
}

/**
 * Returns the name of the last column (in current column order) that is a member
 * of the given container, excluding a specified column. Falls back to the
 * container name itself when it has no other members.
 * @param {Object} st - The relation state object.
 * @param {string} containerName - The container column name.
 * @param {string} excludeName - A column to ignore (e.g. the one being moved).
 * @returns {string} The name to insert a new member after.
 */
export function lastMemberOf(st, containerName, excludeName) {
  const colNames = Object.keys(st.relation.columns);
  let last = containerName;
  colNames.forEach(n => {
    if (n === excludeName) return;
    if (getColInGroup(st, n) === containerName) last = n;
  });
  return last;
}

/**
 * Pure decision + reorder logic for dropping a column (`fromName`) onto another
 * column (`toName`) in the structure view. This is the side-effect-free core of
 * `performColumnDrop`: it resolves the target membership, guards against cycles,
 * updates `in_group` membership, and reorders `st.relation.columns` in place. It
 * performs no DOM/render work and shows no toasts, so it can be unit-tested
 * directly.
 *
 * @param {Object} st - The relation state (mutated in place: columns, membership, order).
 * @param {string} fromName - The column being moved.
 * @param {string} toName - The drop target column.
 * @returns {{blocked: boolean, membershipChanged: boolean, newInGroup: string, prevInGroup: string, dropIntoContainer: boolean}}
 *   `blocked` is true (and nothing is changed) when the move would create an
 *   in-group cycle. Otherwise `membershipChanged` reports whether `fromName`'s
 *   container membership changed, with `prevInGroup`/`newInGroup` capturing the
 *   before/after membership.
 */
export function computeColumnDrop(st, fromName, toName) {
  const targetContainerKind = getColContainerKind(st, toName);
  let newInGroup;
  let dropIntoContainer;
  if (targetContainerKind) {
    newInGroup = toName;
    dropIntoContainer = true;
  } else {
    newInGroup = getColInGroup(st, toName);
    dropIntoContainer = false;
  }

  if (wouldCreateInGroupCycle(st, fromName, newInGroup)) {
    return { blocked: true, membershipChanged: false, newInGroup, prevInGroup: getColInGroup(st, fromName), dropIntoContainer };
  }

  const prevInGroup = getColInGroup(st, fromName);
  const membershipChanged = setColInGroup(st, fromName, newInGroup);

  const reordered = Object.keys(st.relation.columns).filter(n => n !== fromName);
  let insertAt;
  if (dropIntoContainer) {
    const anchor = lastMemberOf(st, toName, fromName);
    const anchorPos = reordered.indexOf(anchor);
    insertAt = anchorPos >= 0 ? anchorPos + 1 : reordered.indexOf(toName) + 1;
  } else {
    const toPos = reordered.indexOf(toName);
    insertAt = toPos >= 0 ? toPos : reordered.length;
  }
  if (insertAt < 0) insertAt = reordered.length;
  reordered.splice(insertAt, 0, fromName);
  rebuildColumnsOrder(st, reordered);

  return { blocked: false, membershipChanged, newInGroup, prevInGroup, dropIntoContainer };
}

/**
 * Builds an array of row descriptor objects for the structure view table.
 * Each row captures column metadata: order index, internal name, resolved kind,
 * whether it is an att object, display name, short name, a shallow copy of
 * the att config, original kind, and the raw column definition.
 * Used by renderStructure to populate the columns table and by change-application
 * functions to track which columns have pending edits.
 * @param {Object} st - The relation state object containing columnNames, relation.columns, columnTypes, etc.
 * @returns {Array<Object>} Array of row descriptor objects, one per column.
 */
/**
 * Guided editor for a bundle attribute's `members` list. Renders one card per
 * member (name, kind, label, flags) and, for `select` members, a {value: label}
 * options editor. Persists a deep clone of the normalized members through `persist`.
 * Module-level (no outer captures) so it is reusable and unit-testable.
 */
export function buildBundleMembersEditor(parent, curVal, persist) {
    const LEAF_KINDS = ['string', 'textarea', 'int', 'float', 'number', 'boolean', 'date', 'datetime', 'time', 'select', 'color', 'email', 'url', 'tel'];

    // Non-destructive normalization (see normalizeBundleMember): preserves any
    // member properties not surfaced by this form (e.g. select `options`).
    const members = Array.isArray(curVal) ? curVal.map(normalizeBundleMember) : [];

    const save = () => persist(JSON.parse(JSON.stringify(members)));

    const wrap = document.createElement('div');
    wrap.className = 'structure-field';
    const lbl = document.createElement('label');
    lbl.textContent = t('relation.structure.bundle_members');
    wrap.appendChild(lbl);
    const listWrap = document.createElement('div');
    listWrap.className = 'structure-bundle-member-list';
    wrap.appendChild(listWrap);
    parent.appendChild(wrap);

    const renderMembers = () => {
      listWrap.innerHTML = '';
      if (members.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'structure-fv-empty';
        empty.textContent = t('relation.structure.no_members');
        listWrap.appendChild(empty);
      }
      members.forEach((m, mi) => {
        const card = document.createElement('div');
        card.className = 'structure-bundle-member';

        const head = document.createElement('div');
        head.className = 'structure-bundle-member-head';

        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.className = 'structure-bundle-member-name';
        nameInput.placeholder = t('relation.structure.member_name');
        nameInput.value = m.name || '';
        nameInput.addEventListener('input', () => { members[mi].name = nameInput.value; save(); });
        head.appendChild(nameInput);

        const isBundle = m.attribute_kind === 'bundle';
        const kindSel = document.createElement('select');
        kindSel.className = 'structure-bundle-member-kind';
        kindSel.title = t('relation.structure.member_kind');
        kindSel.disabled = isBundle;
        LEAF_KINDS.forEach(k => {
          const o = document.createElement('option');
          o.value = k; o.textContent = translateKind(k);
          if (!isBundle && k === m.attribute_kind) o.selected = true;
          kindSel.appendChild(o);
        });
        kindSel.addEventListener('change', () => {
          members[mi].attribute_kind = kindSel.value;
          if (kindSel.value !== 'select') delete members[mi].options;
          save();
          renderMembers();
        });
        head.appendChild(kindSel);

        const upBtn = document.createElement('button');
        upBtn.type = 'button';
        upBtn.className = 'structure-fv-del';
        upBtn.textContent = '↑';
        upBtn.title = t('relation.structure.member_up');
        upBtn.disabled = mi === 0;
        upBtn.addEventListener('click', () => {
          if (mi === 0) return;
          const tmp = members[mi - 1]; members[mi - 1] = members[mi]; members[mi] = tmp;
          save(); renderMembers();
        });
        head.appendChild(upBtn);

        const downBtn = document.createElement('button');
        downBtn.type = 'button';
        downBtn.className = 'structure-fv-del';
        downBtn.textContent = '↓';
        downBtn.title = t('relation.structure.member_down');
        downBtn.disabled = mi === members.length - 1;
        downBtn.addEventListener('click', () => {
          if (mi === members.length - 1) return;
          const tmp = members[mi + 1]; members[mi + 1] = members[mi]; members[mi] = tmp;
          save(); renderMembers();
        });
        head.appendChild(downBtn);

        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'structure-fv-del';
        del.textContent = '✕';
        del.title = t('relation.structure.member_remove');
        del.addEventListener('click', () => { members.splice(mi, 1); save(); renderMembers(); });
        head.appendChild(del);

        card.appendChild(head);

        buildMemberLabelEditorImpl(card, members[mi], save);

        const flags = document.createElement('div');
        flags.className = 'structure-bundle-member-flags';

        const omitLabel = document.createElement('label');
        omitLabel.className = 'structure-bundle-member-flag';
        const omitCb = document.createElement('input');
        omitCb.type = 'checkbox';
        omitCb.checked = m.omit_label_in_composite === true;
        omitCb.addEventListener('change', () => {
          if (omitCb.checked) members[mi].omit_label_in_composite = true;
          else delete members[mi].omit_label_in_composite;
          save();
        });
        omitLabel.appendChild(omitCb);
        omitLabel.appendChild(document.createTextNode(' ' + t('relation.structure.member_omit_label')));
        flags.appendChild(omitLabel);

        const nestLabel = document.createElement('label');
        nestLabel.className = 'structure-bundle-member-flag';
        const nestCb = document.createElement('input');
        nestCb.type = 'checkbox';
        nestCb.checked = isBundle;
        nestCb.addEventListener('change', () => {
          if (nestCb.checked) {
            members[mi].attribute_kind = 'bundle';
            if (!Array.isArray(members[mi].members)) members[mi].members = [];
          } else {
            members[mi].attribute_kind = 'string';
            delete members[mi].members;
          }
          save(); renderMembers();
        });
        nestLabel.appendChild(nestCb);
        nestLabel.appendChild(document.createTextNode(' ' + t('relation.structure.member_nested_bundle')));
        flags.appendChild(nestLabel);

        card.appendChild(flags);

        if (!isBundle && m.attribute_kind === 'select') {
          const optsWrap = document.createElement('div');
          optsWrap.className = 'structure-bundle-member-options';
          const optsLbl = document.createElement('div');
          optsLbl.className = 'structure-section-hint';
          optsLbl.textContent = t('relation.structure.member_options');
          optsWrap.appendChild(optsLbl);

          const optsList = document.createElement('div');
          optsList.className = 'structure-bundle-option-list';
          optsWrap.appendChild(optsList);

          const renderOptions = () => {
            optsList.innerHTML = '';
            const pairs = (members[mi].options && typeof members[mi].options === 'object')
              ? Object.entries(members[mi].options) : [];
            if (pairs.length === 0) {
              const empty = document.createElement('div');
              empty.className = 'structure-fv-empty';
              empty.textContent = t('relation.structure.no_options');
              optsList.appendChild(empty);
            }
            // Edit a snapshot array of [value, label] pairs, then rebuild the
            // map so blank/duplicate values during typing don't drop entries.
            // The label may be a per-language i18n object or a plain string.
            const arr = pairs.map(([v, l]) => [v, l]);
            const commit = () => {
              const map = {};
              arr.forEach(([v, l]) => { if (v !== '') map[v] = l; });
              members[mi].options = map;
              save();
            };
            const i18nLangs = ['pt', 'en', 'es', 'fr', 'it', 'de'];
            arr.forEach((pair, oi) => {
              const row = document.createElement('div');
              row.className = 'structure-bundle-option-row';

              const valInput = document.createElement('input');
              valInput.type = 'text';
              valInput.className = 'structure-bundle-option-value';
              valInput.placeholder = t('relation.structure.member_option_value');
              valInput.value = pair[0];
              valInput.addEventListener('input', () => { arr[oi][0] = valInput.value; commit(); });
              row.appendChild(valInput);

              // Per-language label editor: collapses to a plain string when a
              // single language is filled, an i18n object when several are, or
              // an empty string when none — keeping the { value: label } shape.
              // A plain-string option label carries no language of its own, so
              // it must load into a fixed, predictable slot (the project's
              // primary language, the first i18n slot) rather than under the
              // current UI language — otherwise reopening in a different UI
              // language makes the text appear in the "wrong" row or look empty.
              const lab = pair[1];
              const i18nObj = (lab && typeof lab === 'object' && !Array.isArray(lab))
                ? lab
                : (typeof lab === 'string' && lab ? { [i18nLangs[0]]: lab } : {});
              const labContainer = document.createElement('div');
              labContainer.className = 'structure-bundle-option-label structure-i18n-container';
              i18nLangs.forEach(lang => {
                const langRow = document.createElement('div');
                langRow.className = 'structure-i18n-row';
                const langLabel = document.createElement('span');
                langLabel.className = 'structure-i18n-lang';
                langLabel.textContent = lang;
                langRow.appendChild(langLabel);
                const labInput = document.createElement('input');
                labInput.type = 'text';
                labInput.className = 'structure-i18n-input';
                labInput.value = i18nObj[lang] || '';
                labInput.placeholder = t('relation.structure.member_option_label');
                labInput.addEventListener('input', () => {
                  const updated = {};
                  labContainer.querySelectorAll('.structure-i18n-row').forEach(r => {
                    const lg = r.querySelector('.structure-i18n-lang').textContent;
                    const v = r.querySelector('.structure-i18n-input').value;
                    if (v) updated[lg] = v;
                  });
                  const keys = Object.keys(updated);
                  if (keys.length === 0) arr[oi][1] = '';
                  else if (keys.length === 1) arr[oi][1] = updated[keys[0]];
                  else arr[oi][1] = updated;
                  commit();
                });
                langRow.appendChild(labInput);
                labContainer.appendChild(langRow);
              });
              row.appendChild(labContainer);

              const delOpt = document.createElement('button');
              delOpt.type = 'button';
              delOpt.className = 'structure-fv-del';
              delOpt.textContent = '✕';
              delOpt.title = t('relation.structure.member_option_remove');
              delOpt.addEventListener('click', () => { arr.splice(oi, 1); commit(); renderOptions(); });
              row.appendChild(delOpt);

              optsList.appendChild(row);
            });
          };
          renderOptions();

          const addOpt = document.createElement('button');
          addOpt.type = 'button';
          addOpt.className = 'structure-fv-add';
          addOpt.textContent = t('relation.structure.member_option_add');
          addOpt.addEventListener('click', () => {
            if (!members[mi].options || typeof members[mi].options !== 'object') members[mi].options = {};
            // Stage a blank key so the new row renders; commit() ignores empty values until filled.
            const map = { ...members[mi].options };
            let key = '';
            while (key in map) key += ' ';
            map[key] = '';
            members[mi].options = map;
            save();
            renderOptions();
          });
          optsWrap.appendChild(addOpt);

          card.appendChild(optsWrap);
        }

        if (isBundle) {
          const subWrap = document.createElement('div');
          subWrap.className = 'structure-bundle-member-sub';
          const subLbl = document.createElement('div');
          subLbl.className = 'structure-section-hint';
          subLbl.textContent = t('relation.structure.member_sub');
          subWrap.appendChild(subLbl);
          buildBundleMembersEditor(subWrap, members[mi].members || [], (sub) => {
            members[mi].members = sub;
            save();
          });
          card.appendChild(subWrap);
        }

        listWrap.appendChild(card);
      });
    };

    renderMembers();

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'structure-fv-add';
    addBtn.textContent = t('relation.structure.member_add');
    addBtn.addEventListener('click', () => {
      members.push({ name: '', attribute_kind: 'string' });
      save(); renderMembers();
    });
    wrap.appendChild(addBtn);
}

export function buildStructureColumnRows(st) {
  const rows = [];
  if (!st.columnNames || !st.relation?.columns) throw new Error(t('relation.structure.no_schema'));
  for (let i = 0; i < st.columnNames.length; i++) {
    const name = st.columnNames[i];
    const rawCol = st.relation.columns[name];
    const type = st.columnTypes[i];
    const att = getAtt(st, i);
    const isAtt = isAttObject(rawCol);
    const rawKind = isAtt
      ? (getActiveKind(rawCol) || getActiveKind(att) || type)
      : (typeof rawCol === 'string' ? rawCol : type);
    const internalType = resolveKindType(rawKind || type);
    const displayName = isAtt ? getAttDisplayName(st, i) : name;
    const shortName = isAtt ? getI18nText(att.short_name) : '';
    rows.push({
      order: i,
      name: name,
      kind: rawKind,
      internalType: internalType,
      kindLabel: translateKind(rawKind),
      isAtt: isAtt,
      displayName: displayName,
      shortName: shortName,
      att: isAtt ? { ...att } : null,
      calculation: calculatedInfo(st, i),
      provenance: st.relation._virtual?.colProv?.[i],
      originalKind: rawKind,
      originalInternalType: internalType,
      rawCol: rawCol
    });
  }
  return rows;
}

/**
 * Converts a cell value from one column kind to another during kind changes.
 * Handles conversions between numeric types (int, float, range), string types
 * (string, textarea, password, email, tel, url, search, html), booleans,
 * dates/datetimes/times, selects, colors, and the composite 'number' kind.
 * Complex types (relation, file, pointer) cannot be converted and return null.
 * Returns null when conversion is not feasible (e.g., non-hex string to color).
 * @param {*} value - The current cell value to convert.
 * @param {string} fromType - The source column kind.
 * @param {string} toType - The target column kind.
 * @returns {*} The converted value, or null if conversion is not possible.
 */
export function convertValueForKindChange(value, fromKind, toKind) {
  if (value === null || value === undefined) return null;
  if (fromKind === toKind) return value;

  const fromType = resolveKindType(fromKind);
  const toType = resolveKindType(toKind);

  const numericTypes = ['int', 'float', 'range'];
  const stringTypes = ['string', 'textarea', 'password', 'email', 'tel', 'url', 'search', 'html'];
  const complexTypes = ['relation', 'file', 'pointer'];

  if (fromType === toType) return value;

  if (complexTypes.includes(fromType) || complexTypes.includes(toType)) return null;

  if (toType === 'number') {
    if (fromType === 'number') return value;
    if (numericTypes.includes(fromType)) {
      return { input: String(value), value: Number(value), error: null };
    }
    if (typeof value === 'boolean') return { input: value ? '1' : '0', value: value ? 1 : 0, error: null };
    const parsed = parseNumberInput(String(value), DEFAULT_NUMBER_CONFIG);
    return parsed.value !== null ? parsed : null;
  }
  if (fromType === 'number') {
    const numVal = (value && typeof value === 'object' && 'value' in value) ? value.value : null;
    if (numericTypes.includes(toType)) {
      if (numVal === null || typeof numVal !== 'number') return null;
      return toType === 'int' ? Math.round(numVal) : numVal;
    }
    if (toType === 'boolean') return numVal !== null && numVal !== 0;
    if (stringTypes.includes(toType)) return numVal !== null ? String(numVal) : '';
    return numVal;
  }

  if (numericTypes.includes(toType)) {
    if (numericTypes.includes(fromType)) {
      return toType === 'int' ? Math.round(Number(value)) : Number(value);
    }
    if (typeof value === 'boolean') return value ? 1 : 0;
    const n = Number(value);
    if (isNaN(n)) return null;
    return toType === 'int' ? Math.round(n) : n;
  }

  if (toType === 'boolean') {
    if (numericTypes.includes(fromType)) return value !== 0;
    if (typeof value === 'string') {
      const lower = value.toLowerCase().trim();
      return lower === 'true' || lower === '1' || lower === 'yes' || lower === 'sim';
    }
    return Boolean(value);
  }

  if (stringTypes.includes(toType)) {
    if (typeof value === 'boolean') return String(value);
    return String(value);
  }

  if (toType === 'date') {
    if (fromType === 'datetime') return String(value).split('T')[0].split(' ')[0];
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d.toISOString().split('T')[0];
  }

  if (toType === 'datetime') {
    if (fromType === 'date') return value + ' 00:00:00';
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d.toISOString().replace('T', ' ').substring(0, 19);
  }

  if (toType === 'time') {
    if (fromType === 'datetime') return String(value).split('T').pop()?.split(' ').pop()?.substring(0, 8) || null;
    return null;
  }

  if (toType === 'select' || toType === 'radio') {
    return String(value);
  }

  if (toType === 'color') {
    if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)) return value;
    return null;
  }

  return null;
}

/**
 * Determines whether a kind conversion is possible and whether it is lossless.
 * Complex types (relation, file, pointer, association) cannot be converted to/from
 * other types. Numeric-to-numeric and string-to-string conversions are always possible;
 * float-to-int is flagged as lossy (truncation). All other conversions are marked as
 * possible but lossy.
 * @param {string} fromType - The source column kind.
 * @param {string} toType - The target column kind.
 * @returns {{possible: boolean, lossless: boolean}} Conversion feasibility descriptor.
 */
export function canConvertKind(fromKind, toKind) {
  if (fromKind === toKind) return { possible: true, lossless: true };
  const fromType = resolveKindType(fromKind);
  const toType = resolveKindType(toKind);
  if (fromType === toType) return { possible: true, lossless: true };
  const complexTypes = ['relation', 'file', 'pointer', 'association'];
  if (complexTypes.includes(fromKind) || complexTypes.includes(toKind) || complexTypes.includes(fromType) || complexTypes.includes(toType)) {
    return { possible: false, lossless: false };
  }
  const numericTypes = ['int', 'float', 'range'];
  const stringTypes = ['string', 'textarea', 'password', 'email', 'tel', 'url', 'search', 'html'];
  if (numericTypes.includes(fromType) && numericTypes.includes(toType)) {
    return { possible: true, lossless: fromType !== 'float' || toType !== 'int' };
  }
  if (stringTypes.includes(fromType) && stringTypes.includes(toType)) {
    return { possible: true, lossless: true };
  }
  return { possible: true, lossless: false };
}

/**
 * Builds the Structure kind selector control from the single canonical options
 * source (`getStructureKindOptions(context)`).
 *
 * - Keeps original identifier (`opt.value = desc.id`), internal type
 *   (`opt.dataset.internalType = desc.internalType`), and translated label
 *   (`opt.textContent = desc.label`) strictly distinct.
 * - When `currentKind` has no compatible editable option in `context` (e.g.,
 *   unknown kind, audit kind, or non-editable in that context), renders a
 *   protected disabled `<select>` preserving `currentKind` as its sole selected
 *   option alongside a clear translated explanation — never falling back to the
 *   first option in the list.
 *
 * @param {string} currentKind - The current original kind identifier.
 * @param {function(string):void} onChange - Callback invoked with the newly selected kind id.
 * @param {{context?: 'row'|'detail'|'variants'}} [config] - Context options.
 * @returns {HTMLElement} The constructed select element or protected-mode wrapper.
 */
export function buildKindSelect(currentKind, onChange, config = {}) {
  const context = config.context || 'row';
  const options = getStructureKindOptions(context);
  const protectedReason = currentKind ? getProtectedKindReason(currentKind, context) : null;

  if (protectedReason) {
    const wrap = document.createElement('div');
    wrap.className = 'structure-kind-protected';
    wrap.setAttribute('data-protected-kind', 'true');
    wrap.setAttribute('data-original-kind', currentKind);

    const select = document.createElement('select');
    select.className = 'structure-kind-protected-select';
    select.disabled = true;
    select.title = protectedReason;
    select.setAttribute('data-protected-kind', 'true');
    select.setAttribute('data-original-kind', currentKind);
    select.setAttribute('aria-label', protectedReason);

    const opt = document.createElement('option');
    opt.value = currentKind;
    opt.textContent = translateKind(currentKind);
    opt.dataset.internalType = resolveKindType(currentKind);
    opt.selected = true;
    select.appendChild(opt);
    wrap.appendChild(select);

    const note = document.createElement('div');
    note.className = 'structure-kind-protected-note';
    note.setAttribute('role', 'note');
    note.textContent = protectedReason;
    wrap.appendChild(note);

    return wrap;
  }

  const select = document.createElement('select');
  select.setAttribute('data-kind-context', context);

  const grpSimple = document.createElement('optgroup');
  grpSimple.label = t('relation.structure.simple_types');
  const grpAtt = document.createElement('optgroup');
  grpAtt.label = t('relation.structure.att_kinds');

  options.forEach(desc => {
    const opt = document.createElement('option');
    opt.value = desc.id;
    opt.textContent = desc.label;
    opt.dataset.internalType = desc.internalType;
    if (desc.id === currentKind) opt.selected = true;
    if (desc.group === 'simple') {
      grpSimple.appendChild(opt);
    } else {
      grpAtt.appendChild(opt);
    }
  });

  if (grpSimple.children.length > 0) select.appendChild(grpSimple);
  if (grpAtt.children.length > 0) select.appendChild(grpAtt);

  select.addEventListener('change', () => onChange(select.value));
  return select;
}

/**
 * Returns the persisted `rel_options` object for a named entity, creating an empty
 * one if missing. Entities in the registry are stored as relation objects, so their
 * options live directly under `.rel_options`.
 * @param {string} entityName - Entity name to resolve.
 * @returns {Object|null} The entity's rel_options object, or null if not registered.
 */
function getEntityRelOptionsObj(entityName) {
  const rel = getAllEntities()[entityName];
  if (!rel) return null;
  if (!rel.rel_options) rel.rel_options = {};
  return rel.rel_options;
}

/**
 * Adds `childName` to `parentName`'s `can_be_children` list (idempotent) and enables
 * IS-A on the parent so the relationship is actually resolvable by the engine.
 * @param {string} parentName - Parent entity name.
 * @param {string} childName - Child entity name to register under the parent.
 */
function addToCanBeChildren(parentName, childName) {
  const ro = getEntityRelOptionsObj(parentName);
  if (!ro) return;
  if (!Array.isArray(ro.can_be_children)) ro.can_be_children = [];
  if (!ro.can_be_children.includes(childName)) ro.can_be_children.push(childName);
  ro.show_is_a = true;
}

/**
 * Removes `childName` from `parentName`'s `can_be_children` list, if present.
 * @param {string} parentName - Parent entity name.
 * @param {string} childName - Child entity name to remove from the parent.
 */
function removeFromCanBeChildren(parentName, childName) {
  const ro = getEntityRelOptionsObj(parentName);
  if (!ro || !Array.isArray(ro.can_be_children)) return;
  const idx = ro.can_be_children.indexOf(childName);
  if (idx !== -1) ro.can_be_children.splice(idx, 1);
}

/**
 * Sets `childName`'s `is_a_parent` to `parentName` and enables IS-A on the child so
 * that `getIsAChain` resolves the ancestor and the child's edit form shows the
 * inherited sections.
 * @param {string} childName - Child entity name.
 * @param {string} parentName - Parent entity name to assign as the child's IS-A parent.
 */
function setChildIsAParent(childName, parentName) {
  const ro = getEntityRelOptionsObj(childName);
  if (!ro) return;
  ro.is_a_parent = parentName;
  ro.show_is_a = true;
}

/**
 * Clears `childName`'s `is_a_parent` only when it currently points at `parentName`.
 * Used when a parent unchecks a child from its "Possible Children" list so the child's
 * own parent setting is unset in lockstep, without clobbering an unrelated parent.
 * @param {string} childName - Child entity name.
 * @param {string} parentName - Parent expected to currently own the child.
 */
function clearChildIsAParent(childName, parentName) {
  const ro = getEntityRelOptionsObj(childName);
  if (ro && ro.is_a_parent === parentName) ro.is_a_parent = null;
}

/**
 * Detects sub-types that an entity is about to adopt (added to its
 * `can_be_children`) but which already declare a *different* IS-A parent.
 * Adopting them silently re-parents them (the two-way sync overwrites their
 * `is_a_parent` and drops them from the previous parent's children list), so the
 * caller can warn before committing. Children that have no parent yet, or that
 * already point at `currentName`, are not conflicts.
 * @param {string} currentName - The entity whose `can_be_children` was edited.
 * @param {string[]} prevCanBeChildren - The `can_be_children` list before editing.
 * @param {string[]} newCanBeChildren - The `can_be_children` list after editing.
 * @returns {{child: string, oldParent: string}[]} Re-parenting conflicts, one per child.
 */
export function findReparentConflicts(currentName, prevCanBeChildren, newCanBeChildren) {
  const prev = Array.isArray(prevCanBeChildren) ? prevCanBeChildren : [];
  const next = Array.isArray(newCanBeChildren) ? newCanBeChildren : [];
  const added = next.filter(c => !prev.includes(c));
  const conflicts = [];
  for (const child of added) {
    if (!child || child === currentName) continue;
    const childRo = getEntityRelOptionsObj(child);
    const existingParent = childRo && childRo.is_a_parent;
    if (existingParent && existingParent !== currentName) {
      conflicts.push({ child, oldParent: existingParent });
    }
  }
  return conflicts;
}

/**
 * Detects the mirror re-parenting case of {@link findReparentConflicts}: the user
 * edits an entity's own "Parent Entity (Is A)" dropdown from one parent to a
 * *different* one. The two-way sync (Direction 2) silently drops the entity from
 * the old parent's `can_be_children` list and adds it to the new one, so the
 * caller can warn before committing. Returns `null` when there is nothing to warn
 * about — i.e. the parent was unset, newly set from nothing, or unchanged.
 * @param {string} currentName - The entity whose `is_a_parent` was edited.
 * @param {string|null} prevIsAParent - The `is_a_parent` value before editing.
 * @param {string|null} newIsAParent - The `is_a_parent` value after editing.
 * @returns {{child: string, oldParent: string, newParent: string}|null} The conflict, or null.
 */
export function findIsAParentReparentConflict(currentName, prevIsAParent, newIsAParent) {
  if (!currentName) return null;
  const prev = prevIsAParent || null;
  const next = newIsAParent || null;
  if (!prev || !next || prev === next) return null;
  if (prev === currentName || next === currentName) return null;
  return { child: currentName, oldParent: prev, newParent: next };
}

/**
 * Keeps the two IS-A configuration directions consistent after the relation options
 * are applied. A parent's `can_be_children` checklist writes back each child's
 * `is_a_parent`, and a child's `is_a_parent` dropdown writes back to the relevant
 * parents' `can_be_children` lists. Newly linked entities also get `show_is_a`
 * enabled so the inheritance engine actually resolves the relationship.
 * @param {string} currentName - The entity whose options were just applied.
 * @param {string|null} prevIsAParent - The `is_a_parent` value before applying.
 * @param {string[]} prevCanBeChildren - The `can_be_children` list before applying.
 * @param {Object} ro - The just-applied rel_options object for `currentName`.
 */
function syncIsAInheritance(currentName, prevIsAParent, prevCanBeChildren, ro) {
  if (!currentName || !ro) return;
  const newCanBeChildren = Array.isArray(ro.can_be_children) ? ro.can_be_children : [];
  const newIsAParent = ro.is_a_parent ?? null;

  // Direction 1: parent's "Possible Children" → each child's is_a_parent.
  const added = newCanBeChildren.filter(c => !prevCanBeChildren.includes(c));
  const removed = prevCanBeChildren.filter(c => !newCanBeChildren.includes(c));
  for (const child of added) {
    if (child && child !== currentName) setChildIsAParent(child, currentName);
  }
  for (const child of removed) {
    if (child && child !== currentName) clearChildIsAParent(child, currentName);
  }

  // Direction 2: child's "Parent Entity" → parents' can_be_children.
  if (newIsAParent !== prevIsAParent) {
    if (prevIsAParent && prevIsAParent !== currentName) removeFromCanBeChildren(prevIsAParent, currentName);
    if (newIsAParent && newIsAParent !== currentName) addToCanBeChildren(newIsAParent, currentName);
  }
}

/**
 * Builds the collapsible "Relation Options" panel for the structure view.
 * Renders all rel_options fields organized into sections: General (editable,
 * show_multicheck, etc.), Behavior (single_item_mode, double-click action),
 * Cardinality (min/max), Candidate Keys (JSON editor), Hierarchy config,
 * Is-A inheritance config, RBAC, Templates, Order (drag-drop, order column),
 * Filters/derived columns toggles, View options checklist, Always-visible
 * actions checklist, Line actions checklist, and Multi actions checklist.
 * Uses a pending-changes pattern: edits are buffered until the user clicks Apply.
 * Each field shows a "default" tag when its value matches DEFAULT_REL_OPTIONS.
 * Sections with boolean toggles use tri-state checkboxes to select/deselect all.
 * @param {Object} st - The relation state object with rel_options and relation.
 * @param {function():void} reRender - Callback to re-render the structure view after apply.
 * @returns {HTMLDivElement} The relation options panel element.
 */
export function buildRelOptionsPanel(st, reRender) {
  const panel = document.createElement('div');
  panel.className = 'rel-options-panel';

  const header = document.createElement('div');
  header.className = 'rel-options-header';
  header.innerHTML = '<span class="rel-options-title">' + escapeHtml(t('relation.structure.rel_options_title')) + '</span><span class="rel-options-toggle-icon">▶</span>';
  panel.appendChild(header);

  const body = document.createElement('div');
  body.className = 'rel-options-body';
  body.style.display = 'none';
  panel.appendChild(body);

  header.addEventListener('click', () => {
    const open = body.style.display !== 'none';
    body.style.display = open ? 'none' : '';
    header.querySelector('.rel-options-toggle-icon').textContent = open ? '▶' : '▼';
    requestAnimationFrame(() => {
      if (open) {
        const table = panel.closest('.structure-panel')?.querySelector('.structure-columns-table');
        if (table) table.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  const ro = st.rel_options;
  const dro = DEFAULT_REL_OPTIONS;
  const pending = {};
  let hasPending = false;

  /** @param {string} key - Rel option key. @returns {*} The pending value if buffered, else the current rel_options value. */
  function getEffective(key) {
    return key in pending ? pending[key] : ro[key];
  }

  /** @param {string} key - Rel option key. @returns {boolean} True if the effective value matches the DEFAULT_REL_OPTIONS default. */
  function isDefaultEffective(key) {
    const cur = getEffective(key);
    const def = dro[key];
    if (Array.isArray(cur) && Array.isArray(def)) return JSON.stringify(cur) === JSON.stringify(def);
    return cur === def;
  }

  /** @param {string} key - Rel option key. @param {*} value - New value. Buffers a change and updates the apply bar visibility. */
  function markPending(key, value) {
    pending[key] = value;
    hasPending = true;
    updateApplyButtons();
  }

  /** @returns {HTMLSpanElement} A small "default" badge element indicating the value matches the default. */
  function defaultTag() {
    const sp = document.createElement('span');
    sp.className = 'rel-options-default-tag';
    sp.textContent = t('relation.structure.ro_default_tag');
    return sp;
  }

  /** @param {string} titleKey - Translation key for the section title. @param {Object} [triStateConfig] - If provided, adds a tri-state checkbox controlling all child toggles. @returns {HTMLDivElement} A collapsible section container. */
  function makeSection(titleKey, triStateConfig) {
    const sec = document.createElement('div');
    sec.className = 'rel-options-section collapsed';
    const h = document.createElement('div');
    h.className = 'rel-options-section-title';
    const arrow = document.createElement('span');
    arrow.className = 'section-arrow';
    arrow.textContent = '▼';
    h.appendChild(arrow);
    if (triStateConfig) {
      const triChk = document.createElement('input');
      triChk.type = 'checkbox';
      triChk.className = 'rel-options-section-tristate';
      triStateConfig._triCheckbox = triChk;
      triStateConfig._childCheckboxes = [];
      triChk.addEventListener('click', (e) => {
        e.stopPropagation();
        const allChecked = triStateConfig._childCheckboxes.every(c => c.checkbox.checked);
        const newState = !allChecked;
        triStateConfig._childCheckboxes.forEach(c => {
          c.checkbox.checked = newState;
          c.onChange(newState);
        });
        updateTriState(triStateConfig);
      });
      h.appendChild(triChk);
    }
    const titleSpan = document.createElement('span');
    titleSpan.textContent = t(titleKey);
    h.appendChild(titleSpan);
    h.addEventListener('click', () => sec.classList.toggle('collapsed'));
    sec.appendChild(h);
    const secBody = document.createElement('div');
    secBody.className = 'rel-options-section-body';
    sec.appendChild(secBody);
    sec.appendChild = secBody.appendChild.bind(secBody);
    return sec;
  }

  /** @param {Object} config - Tri-state config with _triCheckbox and _childCheckboxes. Updates the parent checkbox's checked/indeterminate state based on children. */
  function updateTriState(config) {
    if (!config || !config._triCheckbox || !config._childCheckboxes.length) return;
    const checked = config._childCheckboxes.filter(c => c.checkbox.checked).length;
    const total = config._childCheckboxes.length;
    config._triCheckbox.checked = checked > 0;
    config._triCheckbox.indeterminate = checked > 0 && checked < total;
  }

  /** @param {string} labelKey - Translation key for the label. @param {string} optKey - The rel_options property key. @param {Object} [triStateConfig] - Optional tri-state parent config. @returns {HTMLLabelElement} A toggle row with checkbox, label, and default tag. */
  function makeToggleRow(labelKey, optKey, triStateConfig) {
    const row = document.createElement('label');
    row.className = 'rel-options-row rel-options-toggle-row';
    const chk = document.createElement('input');
    chk.type = 'checkbox';
    chk.checked = !!getEffective(optKey);
    const onChangeHandler = (val) => {
      markPending(optKey, val);
      tag.style.display = isDefaultEffective(optKey) ? '' : 'none';
    };
    chk.addEventListener('change', () => {
      onChangeHandler(chk.checked);
      if (triStateConfig) updateTriState(triStateConfig);
    });
    if (triStateConfig) {
      triStateConfig._childCheckboxes.push({ checkbox: chk, onChange: onChangeHandler });
    }
    row.appendChild(chk);
    const lbl = document.createElement('span');
    lbl.textContent = t(labelKey);
    row.appendChild(lbl);
    const tag = defaultTag();
    if (!isDefaultEffective(optKey)) tag.style.display = 'none';
    row.appendChild(tag);
    return row;
  }

  /** @param {string} labelKey - Translation key. @param {string} optKey - The rel_options key. @param {string} [placeholder] - Input placeholder. @returns {HTMLDivElement} A text input row with label and default tag. */
  function makeTextRow(labelKey, optKey, placeholder) {
    const row = document.createElement('div');
    row.className = 'rel-options-row rel-options-text-row';
    const lbl = document.createElement('label');
    lbl.textContent = t(labelKey);
    row.appendChild(lbl);
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'rel-options-input';
    inp.value = getEffective(optKey) != null ? String(getEffective(optKey)) : '';
    inp.placeholder = placeholder || '';
    inp.addEventListener('change', () => {
      markPending(optKey, inp.value || '');
      tag.style.display = isDefaultEffective(optKey) ? '' : 'none';
    });
    row.appendChild(inp);
    const tag = defaultTag();
    if (!isDefaultEffective(optKey)) tag.style.display = 'none';
    row.appendChild(tag);
    return row;
  }

  /** @param {string} labelKey - Translation key. @param {string} optKey - The rel_options key. @param {Object} [opts] - Options: min, placeholder, nullable. @returns {HTMLDivElement} A number input row with label and default tag. */
  function makeNumberRow(labelKey, optKey, opts = {}) {
    const row = document.createElement('div');
    row.className = 'rel-options-row rel-options-text-row';
    const lbl = document.createElement('label');
    lbl.textContent = t(labelKey);
    row.appendChild(lbl);
    const inp = document.createElement('input');
    inp.type = 'number';
    inp.className = 'rel-options-input';
    inp.value = getEffective(optKey) != null ? String(getEffective(optKey)) : '';
    inp.placeholder = opts.placeholder || t('relation.structure.ro_unlimited');
    if (opts.min !== undefined) inp.min = String(opts.min);
    inp.addEventListener('change', () => {
      const val = inp.value.trim();
      markPending(optKey, val === '' ? (opts.nullable ? null : 0) : parseInt(val));
      tag.style.display = isDefaultEffective(optKey) ? '' : 'none';
    });
    row.appendChild(inp);
    const tag = defaultTag();
    if (!isDefaultEffective(optKey)) tag.style.display = 'none';
    row.appendChild(tag);
    return row;
  }

  /** @param {string} labelKey - Translation key. @param {string} optKey - The rel_options key. @param {Array<{value:string, label:string}>} options - Select options. @returns {HTMLDivElement} A select dropdown row with label and default tag. */
  function makeSelectRow(labelKey, optKey, options) {
    const row = document.createElement('div');
    row.className = 'rel-options-row rel-options-text-row';
    const lbl = document.createElement('label');
    lbl.textContent = t(labelKey);
    row.appendChild(lbl);
    const sel = document.createElement('select');
    sel.className = 'rel-options-input';
    options.forEach(o => {
      const opt = document.createElement('option');
      opt.value = o.value;
      opt.textContent = o.label;
      if (String(getEffective(optKey)) === String(o.value)) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener('change', () => {
      markPending(optKey, sel.value);
      tag.style.display = isDefaultEffective(optKey) ? '' : 'none';
    });
    row.appendChild(sel);
    const tag = defaultTag();
    if (!isDefaultEffective(optKey)) tag.style.display = 'none';
    row.appendChild(tag);
    return row;
  }

  /** @param {string} labelKey - Translation key. @param {string} optKey - The rel_options key holding an entity name (or null). @param {string[]} entityNames - Selectable entity names. @returns {HTMLDivElement} A select row whose blank option stores null. */
  function makeEntitySelectRow(labelKey, optKey, entityNames) {
    const row = document.createElement('div');
    row.className = 'rel-options-row rel-options-text-row';
    const lbl = document.createElement('label');
    lbl.textContent = t(labelKey);
    row.appendChild(lbl);
    const sel = document.createElement('select');
    sel.className = 'rel-options-input';
    const cur = getEffective(optKey);
    const noneOpt = document.createElement('option');
    noneOpt.value = '';
    noneOpt.textContent = t('relation.structure.ro_is_a_parent_none');
    if (cur == null || cur === '') noneOpt.selected = true;
    sel.appendChild(noneOpt);
    entityNames.forEach(n => {
      const opt = document.createElement('option');
      opt.value = n;
      opt.textContent = n;
      if (String(cur) === n) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener('change', () => {
      markPending(optKey, sel.value || null);
      tag.style.display = isDefaultEffective(optKey) ? '' : 'none';
    });
    row.appendChild(sel);
    const tag = defaultTag();
    if (!isDefaultEffective(optKey)) tag.style.display = 'none';
    row.appendChild(tag);
    return row;
  }

  /** @param {string} titleKey - Translation key for section title. @param {string} optKey - The rel_options array key. @param {string[]} allItems - All possible checklist items. @returns {HTMLDivElement} A checklist section with tri-state parent checkbox and per-item toggles. */
  function makeChecklistSection(titleKey, optKey, allItems) {
    const triStateConfig = { _triCheckbox: null, _childCheckboxes: [] };
    const sec = document.createElement('div');
    sec.className = 'rel-options-section collapsed';
    const h = document.createElement('div');
    h.className = 'rel-options-section-title';
    const arrow = document.createElement('span');
    arrow.className = 'section-arrow';
    arrow.textContent = '▼';
    h.appendChild(arrow);
    const triChk = document.createElement('input');
    triChk.type = 'checkbox';
    triChk.className = 'rel-options-section-tristate';
    triStateConfig._triCheckbox = triChk;
    triChk.addEventListener('click', (e) => {
      e.stopPropagation();
      const allChecked = triStateConfig._childCheckboxes.every(c => c.checkbox.checked);
      const newState = !allChecked;
      triStateConfig._childCheckboxes.forEach(c => {
        c.checkbox.checked = newState;
        c.onChange(newState);
      });
      updateTriState(triStateConfig);
    });
    h.appendChild(triChk);
    const titleSpan = document.createElement('span');
    titleSpan.textContent = t(titleKey);
    h.appendChild(titleSpan);
    const tag = defaultTag();
    if (!isDefaultEffective(optKey)) tag.style.display = 'none';
    h.appendChild(tag);
    h.addEventListener('click', () => sec.classList.toggle('collapsed'));
    sec.appendChild(h);

    const grid = document.createElement('div');
    grid.className = 'rel-options-checklist';
    const current = getEffective(optKey) || [];

    const commands = optKey === 'general_superadmin_options' ? getOperationsMap() : null;
    allItems.forEach(item => {
      const group = commands && commandGroups.find(([, keys]) => keys[0] === item);
      if (group) {
        const heading = document.createElement('strong');
        heading.style.gridColumn = '1 / -1';
        heading.textContent = t(group[0]);
        grid.appendChild(heading);
      }
      const lbl = document.createElement('label');
      lbl.className = 'rel-options-chk-item';
      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.checked = current.includes(item);
      const onChangeHandler = (val) => {
        const cur = getEffective(optKey) ? [...getEffective(optKey)] : [];
        let updated;
        if (val) {
          updated = cur.includes(item) ? cur : [...cur, item];
        } else {
          updated = cur.filter(v => v !== item);
        }
        markPending(optKey, updated);
        tag.style.display = isDefaultEffective(optKey) ? '' : 'none';
      };
      chk.addEventListener('change', () => {
        onChangeHandler(chk.checked);
        updateTriState(triStateConfig);
      });
      triStateConfig._childCheckboxes.push({ checkbox: chk, onChange: onChangeHandler });
      lbl.appendChild(chk);
      const sp = document.createElement('span');
      sp.textContent = commands ? commands[item].label : item;
      lbl.appendChild(sp);
      const inDefault = dro[optKey].includes(item);
      if (inDefault) {
        const dTag = document.createElement('span');
        dTag.className = 'rel-options-item-default';
        dTag.textContent = '●';
        dTag.title = t('relation.structure.ro_default_tag');
        lbl.appendChild(dTag);
      }
      grid.appendChild(lbl);
    });

    sec.appendChild(grid);
    requestAnimationFrame(() => updateTriState(triStateConfig));
    return sec;
  }

  const triGeneral = { _triCheckbox: null, _childCheckboxes: [] };
  const secGeneral = makeSection('relation.structure.ro_general', triGeneral);
  secGeneral.appendChild(makeToggleRow('relation.structure.ro_editable', 'editable', triGeneral));
  secGeneral.appendChild(makeToggleRow('relation.structure.ro_show_multicheck', 'show_multicheck', triGeneral));
  secGeneral.appendChild(makeToggleRow('relation.structure.ro_show_natural_order', 'show_natural_order', triGeneral));
  secGeneral.appendChild(makeToggleRow('relation.structure.ro_show_id', 'show_id', triGeneral));
  secGeneral.appendChild(makeToggleRow('relation.structure.ro_show_column_kind', 'show_column_kind', triGeneral));
  secGeneral.appendChild(makeToggleRow('relation.structure.ro_show_stats', 'show_stats', triGeneral));
  secGeneral.appendChild(makeToggleRow('relation.structure.ro_label_field_top_down', 'label_field_top_down', triGeneral));
  secGeneral.appendChild(makeToggleRow('relation.structure.ro_kind_specific', 'kind_specific', triGeneral));
  requestAnimationFrame(() => updateTriState(triGeneral));
  body.appendChild(secGeneral);

  const secBehavior = makeSection('relation.structure.ro_behavior_section');
  secBehavior.appendChild(makeSelectRow('relation.structure.ro_single_item_mode', 'single_item_mode', [
    { value: 'dialog', label: 'Dialog' },
    { value: 'right', label: 'Right Panel' },
    { value: 'inline', label: 'Inline' }
  ]));
  secBehavior.appendChild(makeSelectRow('relation.structure.ro_double_click', 'OnDoubleClickAction', [
    { value: 'view', label: 'View' },
    { value: 'edit', label: 'Edit' },
    { value: 'none', label: 'None' }
  ]));
  secBehavior.appendChild(makeSelectRow('relation.structure.ro_composite_storage', 'composite_storage_mode', [
    { value: 'default', label: t('relation.structure.ro_composite_storage_default') },
    { value: 'object', label: t('relation.structure.ro_composite_storage_object') },
    { value: 'relational', label: t('relation.structure.ro_composite_storage_relational') }
  ]));
  body.appendChild(secBehavior);

  const secCardinality = makeSection('relation.structure.ro_cardinality_section');
  secCardinality.appendChild(makeNumberRow('relation.structure.ro_cardinality_min', 'cardinality_min', { min: 0 }));
  secCardinality.appendChild(makeNumberRow('relation.structure.ro_cardinality_max', 'cardinality_max', { nullable: true }));
  body.appendChild(secCardinality);

  const secCandidateKeys = makeSection(t('relation.unique.candidate_keys') || 'Candidate Keys');
  const ckRow = document.createElement('div');
  ckRow.className = 'ro-field-row';
  const ckLabel = document.createElement('label');
  ckLabel.textContent = t('relation.unique.candidate_keys') || 'Candidate Keys (JSON)';
  ckLabel.title = 'Array of arrays of column names, min 2 each: [["col1","col2"], ["col3","col4"]]';
  const ckInput = document.createElement('textarea');
  ckInput.className = 'ro-input ro-json-input';
  ckInput.rows = 3;
  ckInput.style.width = '100%';
  ckInput.style.fontFamily = 'monospace';
  ckInput.style.fontSize = '12px';
  ckInput.value = JSON.stringify(ro.unique_candidate_keys || [], null, 2);
  ckInput.addEventListener('change', () => {
    try {
      const parsed = JSON.parse(ckInput.value);
      if (Array.isArray(parsed)) {
        ro.unique_candidate_keys = parsed;
        ckInput.classList.remove('input-error');
        commitChange('unique_candidate_keys', ro.unique_candidate_keys);
      }
    } catch (e) {
      ckInput.classList.add('input-error');
    }
  });
  ckRow.appendChild(ckLabel);
  ckRow.appendChild(ckInput);
  secCandidateKeys.appendChild(ckRow);
  body.appendChild(secCandidateKeys);

  const secHierarchy = makeSection('relation.structure.ro_hierarchy_section');
  secHierarchy.appendChild(makeToggleRow('relation.structure.ro_show_hierarchy', 'show_hierarchy'));
  secHierarchy.appendChild(makeTextRow('relation.structure.ro_hierarchy_column', 'hierarchy_column', 'parent'));
  secHierarchy.appendChild(makeTextRow('relation.structure.ro_hierarchy_childs_column', 'hierarchy_childs_column', 'childs'));
  secHierarchy.appendChild(makeTextRow('relation.structure.ro_hierarchy_show_column', 'hierarchy_show_column', ''));
  secHierarchy.appendChild(makeTextRow('relation.structure.ro_hierarchy_root_value', 'hierarchy_root_value', ''));
  secHierarchy.appendChild(makeTextRow('relation.structure.ro_hierarchy_initial_value', 'hierarchy_initial_value', ''));
  body.appendChild(secHierarchy);

  const currentEntityName = (st.relation && st.relation.name) || st.name || '';
  const isAEntityNames = Object.keys(getAllEntities()).filter(n => n && n !== currentEntityName).sort();
  const secIsA = makeSection('relation.structure.ro_is_a_section');
  secIsA.appendChild(makeToggleRow('relation.structure.ro_show_is_a', 'show_is_a'));
  secIsA.appendChild(makeEntitySelectRow('relation.structure.ro_is_a_parent', 'is_a_parent', isAEntityNames));
  secIsA.appendChild(makeTextRow('relation.structure.ro_is_a_column', 'is_a_column', 'is_a'));
  secIsA.appendChild(makeTextRow('relation.structure.ro_can_be_column', 'can_be_column', 'can_be'));
  body.appendChild(secIsA);
  body.appendChild(makeChecklistSection('relation.structure.ro_can_be_children', 'can_be_children', isAEntityNames));

  const secTemplates = makeSection('relation.structure.ro_show_templates');
  secTemplates.appendChild(makeToggleRow('relation.structure.ro_show_templates', 'show_templates'));
  body.appendChild(secTemplates);

  const secOrder = makeSection('relation.structure.ro_order_section');
  if (!ro.order) ro.order = { DragDrop_Order: true, Coluna_Order: 'order' };
  const orderObj = ro.order;
  const dOrder = dro.order;
  {
    const row1 = document.createElement('label');
    row1.className = 'rel-options-row rel-options-toggle-row';
    const chk1 = document.createElement('input');
    chk1.type = 'checkbox';
    chk1.checked = orderObj.DragDrop_Order !== false;
    chk1.addEventListener('change', () => {
      if (!pending._order) pending._order = { ...orderObj };
      pending._order.DragDrop_Order = chk1.checked;
      hasPending = true;
      updateApplyButtons();
      tag1.style.display = (chk1.checked === dOrder.DragDrop_Order) ? '' : 'none';
    });
    row1.appendChild(chk1);
    const lbl1 = document.createElement('span');
    lbl1.textContent = t('relation.structure.ro_dragdrop_order');
    row1.appendChild(lbl1);
    const tag1 = defaultTag();
    if (orderObj.DragDrop_Order !== dOrder.DragDrop_Order) tag1.style.display = 'none';
    row1.appendChild(tag1);
    secOrder.appendChild(row1);

    const row2 = document.createElement('div');
    row2.className = 'rel-options-row rel-options-text-row';
    const lbl2 = document.createElement('label');
    lbl2.textContent = t('relation.structure.ro_coluna_order');
    row2.appendChild(lbl2);
    const inp2 = document.createElement('input');
    inp2.type = 'text';
    inp2.className = 'rel-options-input';
    inp2.value = orderObj.Coluna_Order || 'order';
    inp2.placeholder = 'order';
    inp2.addEventListener('change', () => {
      if (!pending._order) pending._order = { ...orderObj };
      pending._order.Coluna_Order = inp2.value || 'order';
      hasPending = true;
      updateApplyButtons();
      tag2.style.display = ((inp2.value || 'order') === dOrder.Coluna_Order) ? '' : 'none';
    });
    row2.appendChild(inp2);
    const tag2 = defaultTag();
    if (orderObj.Coluna_Order !== dOrder.Coluna_Order) tag2.style.display = 'none';
    row2.appendChild(tag2);
    secOrder.appendChild(row2);
  }
  body.appendChild(secOrder);

  const triFilters = { _triCheckbox: null, _childCheckboxes: [] };
  const secFilters = makeSection('relation.structure.ro_filters_section', triFilters);
  secFilters.appendChild(makeToggleRow('relation.structure.ro_show_filter_comparison', 'show_filter_comparison', triFilters));
  secFilters.appendChild(makeToggleRow('relation.structure.ro_show_filter_criteria', 'show_filter_criteria', triFilters));
  secFilters.appendChild(makeToggleRow('relation.structure.ro_show_filter_topn', 'show_filter_topn', triFilters));
  secFilters.appendChild(makeToggleRow('relation.structure.ro_show_filter_outliers', 'show_filter_outliers', triFilters));
  secFilters.appendChild(makeToggleRow('relation.structure.ro_show_binning', 'show_binning', triFilters));
  secFilters.appendChild(makeToggleRow('relation.structure.ro_show_derived_columns', 'show_derived_columns', triFilters));
  secFilters.appendChild(makeToggleRow('relation.structure.ro_show_cartesian_product', 'show_cartesian_product', triFilters));
  secFilters.appendChild(makeToggleRow('relation.structure.ro_show_formatting', 'show_formatting', triFilters));
  secFilters.appendChild(makeToggleRow('relation.structure.ro_show_groupby', 'show_groupby', triFilters));
  requestAnimationFrame(() => updateTriState(triFilters));
  body.appendChild(secFilters);

  const allViewOptions = ['Table', 'Spreadsheet', 'Cards', 'Agenda', 'Pivot', 'Analysis', 'AI', 'Saved', 'Structure'];
  body.appendChild(makeChecklistSection('relation.structure.ro_view_options', 'general_view_options', allViewOptions));

  const allAlwaysVisible = ['New', 'New Fast', 'Advanced Search', 'Paper Form', 'Import from File', 'Export to file', 'Template Manage', 'Template Enter', 'Template Exit', 'Template Apply', 'Give Feedback', 'Lessons'];
  body.appendChild(makeChecklistSection('relation.structure.ro_always_visible', 'general_always_visible_options', allAlwaysVisible));

  const allSuperadminOptions = commandGroups.flatMap(([, keys]) => keys);
  body.appendChild(makeChecklistSection('relation.structure.ro_superadmin_options', 'general_superadmin_options', allSuperadminOptions));

  const allLineActions = ['View', 'Edit', 'Copy', 'New', 'New Fast', 'Delete', 'Paper Form'];
  body.appendChild(makeChecklistSection('relation.structure.ro_line_actions', 'general_line_options', allLineActions));

  const allMultiActions = ['Invert Page', 'Invert All', 'Remove Checked', 'Remove Unchecked', 'Multi View', 'Multi Edit', 'Multi Copy', 'Multi Delete', 'Group Edit', 'Merge', 'Clear Outside Page'];
  body.appendChild(makeChecklistSection('relation.structure.ro_multi_actions', 'general_multi_options', allMultiActions));

  const applyBar = document.createElement('div');
  applyBar.className = 'rel-options-apply-bar';
  applyBar.style.display = 'none';
  const applyBtn = document.createElement('button');
  applyBtn.className = 'btn btn-primary btn-sm';
  applyBtn.textContent = t('relation.structure.ro_apply');
  applyBtn.addEventListener('click', () => {
    const prevIsAParent = ro.is_a_parent ?? null;
    const prevCanBeChildren = Array.isArray(ro.can_be_children) ? [...ro.can_be_children] : [];

    // Guard against circular inheritance before any change is written. Both the
    // parent dropdown (is_a_parent) and the children checklist (can_be_children)
    // can close an is_a loop; either one blocks the whole apply with a clear toast.
    const newIsAParent = ('is_a_parent' in pending) ? (pending.is_a_parent ?? null) : prevIsAParent;
    if (newIsAParent && wouldCreateIsACycle(currentEntityName, newIsAParent)) {
      showToast(tf('relation.structure.is_a_cycle_parent', { parent: newIsAParent, child: currentEntityName }), 'error');
      return;
    }
    const newCanBeChildren = ('can_be_children' in pending)
      ? (Array.isArray(pending.can_be_children) ? pending.can_be_children : [])
      : prevCanBeChildren;
    for (const child of newCanBeChildren) {
      if (prevCanBeChildren.includes(child)) continue;
      if (child && wouldCreateIsACycle(child, currentEntityName)) {
        showToast(tf('relation.structure.is_a_cycle_child', { child, parent: currentEntityName }), 'error');
        return;
      }
    }

    // Detect children that this entity is about to adopt but which already belong
    // to a different parent. Adopting them silently re-parents them (dropping them
    // from their previous parent's children list), so warn before committing.
    const reparentConflicts = findReparentConflicts(currentEntityName, prevCanBeChildren, newCanBeChildren);

    // Mirror case: the entity's own "Parent Entity (Is A)" dropdown was changed
    // from one parent to a different one. Direction 2 of the sync silently drops
    // it from the old parent's children list, so warn before committing too.
    const isAReparentConflict = findIsAParentReparentConflict(currentEntityName, prevIsAParent, newIsAParent);

    /** Commits the buffered pending changes and syncs the IS-A inheritance both ways. */
    const commit = () => {
      for (const [key, val] of Object.entries(pending)) {
        if (key === '_order') {
          Object.assign(orderObj, val);
          if (st.relation.rel_options.order) Object.assign(st.relation.rel_options.order, val);
        } else {
          ro[key] = val;
          st.relation.rel_options[key] = Array.isArray(val) ? [...val] : val;
        }
      }
      syncIsAInheritance(currentEntityName, prevIsAParent, prevCanBeChildren, st.relation.rel_options);
      showToast(t('relation.toast.changes_applied'), 'success');
      reinitRelationFromStructure(st);
    };

    /**
     * Runs the "Possible Children" adoption confirmations (Direction 1), then
     * commits. Chained after the parent-dropdown confirmation so a single Apply
     * that touches both directions warns about each before anything is written.
     */
    const confirmChildrenThenCommit = () => {
      if (reparentConflicts.length === 1) {
        const { child, oldParent } = reparentConflicts[0];
        showConfirmDialog(
          tf('relation.structure.reparent_warn_one', { child, old: oldParent, new: currentEntityName }),
          commit,
          { confirmText: t('relation.structure.reparent_confirm'), cancelText: t('relation.structure.ro_cancel'), type: 'warning' }
        );
      } else if (reparentConflicts.length > 1) {
        showConfirmDialog(
          tf('relation.structure.reparent_warn_many', { count: reparentConflicts.length, new: currentEntityName }),
          commit,
          { confirmText: t('relation.structure.reparent_confirm'), cancelText: t('relation.structure.ro_cancel'), type: 'warning' }
        );
      } else {
        commit();
      }
    };

    if (isAReparentConflict) {
      const { child, oldParent, newParent } = isAReparentConflict;
      showConfirmDialog(
        tf('relation.structure.reparent_warn_one', { child, old: oldParent, new: newParent }),
        confirmChildrenThenCommit,
        { confirmText: t('relation.structure.reparent_confirm'), cancelText: t('relation.structure.ro_cancel'), type: 'warning' }
      );
    } else {
      confirmChildrenThenCommit();
    }
  });
  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'btn btn-outline btn-sm';
  cancelBtn.textContent = t('relation.structure.ro_cancel');
  cancelBtn.addEventListener('click', () => {
    Object.keys(pending).forEach(k => delete pending[k]);
    hasPending = false;
    reRender();
  });
  applyBar.appendChild(applyBtn);
  applyBar.appendChild(cancelBtn);
  body.appendChild(applyBar);

  /** Shows or hides the apply/cancel bar based on whether any pending changes exist. */
  function updateApplyButtons() {
    applyBar.style.display = hasPending ? '' : 'none';
  }

  return panel;
}

/**
 * Builds the collapsible "Relation Info" panel showing editable metadata fields:
 * relation name, i18n title (per language), and a JSON object editor for the
 * relation's options (excluding internal keys like 'relation.single_item_mode').
 * Changes to the name or title are applied immediately to the state; the title
 * is also reflected in the DOM's `.relation-title` element. An "Apply" button
 * triggers reinitRelationFromStructure to propagate changes.
 * @param {Object} st - The relation state object with relation.name, relation.title, etc.
 * @param {function():void} reRender - Callback to re-render after changes are applied.
 * @returns {HTMLDivElement} The relation info panel element.
 */
export function buildRelationInfoPanel(st, reRender) {
  const panel = document.createElement('div');
  panel.className = 'relation-info-panel';

  const header = document.createElement('div');
  header.className = 'rel-options-header';
  header.innerHTML = '<span class="rel-options-title">' + t('relation.structure.relation_info_title') + '</span><span class="rel-options-toggle-icon">▶</span>';
  panel.appendChild(header);

  const body = document.createElement('div');
  body.className = 'rel-options-body';
  body.style.display = 'none';
  panel.appendChild(body);

  header.addEventListener('click', () => {
    const open = body.style.display !== 'none';
    body.style.display = open ? 'none' : '';
    header.querySelector('.rel-options-toggle-icon').textContent = open ? '▶' : '▼';
  });

  const rel = st.relation;
  if (!rel) return panel;

  /** @param {string} label - Field label. @param {string} value - Current value. @param {function(string):void} onChange - Callback on value change. @returns {HTMLDivElement} A labeled text input row. */
  const makeField = (label, value, onChange) => {
    const row = document.createElement('div');
    row.className = 'rel-options-row rel-options-text-row';
    const lbl = document.createElement('label');
    lbl.textContent = label;
    row.appendChild(lbl);
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'rel-options-input';
    inp.value = value || '';
    inp.addEventListener('change', () => onChange(inp.value));
    row.appendChild(inp);
    return row;
  };

  body.appendChild(makeField('name', rel.name, (val) => {
    rel.name = val;
    updateJsonOutput(st);
  }));

  const langs = ['pt', 'en', 'es', 'fr', 'it', 'de'];
  if (!rel.title) rel.title = {};

  const titleSection = document.createElement('div');
  titleSection.className = 'rel-options-section';
  const titleHeader = document.createElement('div');
  titleHeader.className = 'rel-options-section-title';
  titleHeader.textContent = 'title (i18n)';
  titleSection.appendChild(titleHeader);
  langs.forEach(lang => {
    titleSection.appendChild(makeField(lang, rel.title[lang] || '', (val) => {
      if (val) { rel.title[lang] = val; } else { delete rel.title[lang]; }
      updateJsonOutput(st);
      const titleEl = st.container ? st.container.querySelector('.relation-title') : document.querySelector('.relation-title');
      if (titleEl) {
        const currentLang = window.currentLang || 'pt';
        titleEl.textContent = rel.title[currentLang] || rel.title.en || rel.title.pt || rel.name || '';
      }
    }));
  });
  body.appendChild(titleSection);

  const optionsSection = document.createElement('div');
  optionsSection.className = 'rel-options-section';
  const optionsHeader = document.createElement('div');
  optionsHeader.className = 'rel-options-section-title';
  optionsHeader.textContent = 'options';
  optionsSection.appendChild(optionsHeader);

  const optionsExcludeKeys = new Set(['relation.single_item_mode']);
  const displayOptions = {};
  if (rel.options) {
    for (const [k, v] of Object.entries(rel.options)) {
      if (!optionsExcludeKeys.has(k)) displayOptions[k] = v;
    }
  }
  const optionsEditor = buildObjectEditor(displayOptions, true, (newVal) => {
    const preserved = {};
    if (rel.options) {
      for (const k of optionsExcludeKeys) {
        if (rel.options[k] !== undefined) preserved[k] = rel.options[k];
      }
    }
    rel.options = { ...preserved, ...newVal };
    st.options = rel.options;
    updateJsonOutput(st);
  });
  optionsSection.appendChild(optionsEditor);
  body.appendChild(optionsSection);

  const applyBar = document.createElement('div');
  applyBar.className = 'rel-options-apply-bar';
  applyBar.style.cssText = 'margin-top:10px;';

  const applyBtn = document.createElement('button');
  applyBtn.type = 'button';
  applyBtn.className = 'structure-btn-apply';
  applyBtn.textContent = t('relation.structure.ro_apply');
  applyBtn.addEventListener('click', () => {
    reinitRelationFromStructure(st);
  });
  applyBar.appendChild(applyBtn);

  body.appendChild(applyBar);

  return panel;
}

/**
 * Main entry point for rendering the structure view (column editor).
 * Manages the full lifecycle of the structure panel: toolbar with New/Delete/Cancel
 * buttons, conversion info banners, the relation info panel, the columns table
 * (with drag-and-drop reordering, inline editing, and detail panel expansion),
 * the relation options panel, and the column detail editor.
 *
 * Internal state management uses closure variables: structureRows (column descriptors),
 * selectedIdx/editingIdx (which row is selected/being edited), pendingChanges (buffered
 * edits keyed by row index), detailIdx (which row's detail panel is open), and
 * detailSnapshot (deep copy of att state at the moment the detail panel opened, used
 * for cancel/restore).
 *
 * The inner render() function rebuilds the entire panel on each call (full re-render
 * pattern). Drag-and-drop uses HTML5 drag events to reorder columns by splicing
 * the columns object. Row clicks toggle selection/editing; double-click opens the
 * detail editor. Mobile layout (<=480px) collapses the table into a simplified form.
 *
 * Issues noted:
 * - Full DOM rebuild on every interaction (no virtual DOM or diffing); acceptable
 *   for the typically small number of columns but could be slow for very wide relations.
 * - The detailSnapshot save/restore logic is duplicated across click, dblclick, and
 *   detail-button handlers — could be refactored into a shared helper.
 * - pendingChanges uses numeric string keys from Object.entries; parseInt conversion
 *   is needed in consumers.
 *
 * @param {Object} [st=state] - The relation state object. Defaults to the global state.
 */
export function renderStructure(st = state, view = st.container ? ownedElement(st.container, '.view-structure') : elMain('.view-structure', st)) {
  const container = st.container || document.querySelector('.relation_' + st.uid);
  const scope = container?.querySelector(':scope > .relation-flex-wrapper > .relation-main-panel') || container;
  const panel = view ? view.querySelector(':scope > .structure-panel') : scope?.querySelector(':scope > .structure-panel');
  if (!panel) {
    if (!scope) return;
    const host = view || document.createElement('div');
    if (!view) {
      host.className = 'view-content view-structure';
      scope.appendChild(host);
    }
    const replacement = document.createElement('div');
    replacement.className = 'structure-panel';
    host.appendChild(replacement);
    structureNotice(replacement, t('relation.structure.no_panel'), () => renderStructure(st, host));
    return;
  }
  const retry = () => renderStructure(st, view);
  let stage = 'build';
  function failure(error) {
    console.error('[Structure]', st.uid, st.relation?.name, stage, error);
    const message = stage === 'build' ? t('relation.structure.build_failed') : t('relation.structure.display_failed');
    structureNotice(panel, message + ' ' + (error?.message || String(error)), retry);
  }
  try {
    const relation = st.relation;
    if (!relation) return structureNotice(panel, t('relation.structure.no_relation_loaded'), retry);
    const keys = Object.keys(relation.columns || {});
    if (!keys.length) return structureNotice(panel, t('relation.structure.no_schema'), retry);
    if ((relation.pot && relation.pot !== 'relation') || Array.isArray(relation.columns) || !Array.isArray(relation.items) ||
        ![st.columnNames, st.columnTypes, st.columnAtts].every(a => Array.isArray(a) && a.length === keys.length) ||
        keys.some((key, i) => key !== st.columnNames[i] || typeof st.columnTypes[i] !== 'string' ||
          (typeof relation.columns[key] !== 'string' && !isAttObject(relation.columns[key])) ||
          (isAttObject(relation.columns[key]) && !getAtt(st, i)))) {
      return structureNotice(panel, t('relation.structure.incompatible'), retry);
    }
    const rows = buildStructureColumnRows(st);
    stage = 'display';
    if (!st.rel_options?.editable || isVirtualRelation(relation)) {
      renderReadOnlyStructure(panel, rows);
    } else {
      renderStructureEditor(st, panel, rows, failure);
    }
  } catch (error) { failure(error); }
}

function structureNotice(panel, message, retry) {
  const text = document.createElement('p');
  text.setAttribute('role', 'alert');
  text.textContent = message;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn btn-outline btn-sm';
  button.textContent = t('relation.structure.retry_view');
  button.addEventListener('click', retry);
  panel.replaceChildren(text, button);
}

function appendColumnSummary(cell, row) {
  const label = row.displayName;
  if (label && label !== row.name) cell.append(' — ' + label);
  const cp = row.provenance;
  if (cp) {
    const badge = document.createElement('span');
    badge.className = 'structure-badge ' + (cp.editable ? 'structure-badge-virtual-editable' : 'structure-badge-virtual-readonly');
    badge.textContent = cp.editable ? tf('relation.structure.virt_editable', { src: cp.relationName || '?' })
      : tf('relation.structure.virt_readonly', { reason: cp.reason || t('relation.structure.fld_readonly') });
    cell.appendChild(badge);
  }
  const info = row.calculation;
  if (!info) return;
  const detail = document.createElement('div');
  detail.className = 'structure-calculation';
  detail.style.overflowWrap = 'anywhere';
  detail.textContent = `${t('relation.structure.dv_enable')} → ${translateKind(info.type)} · ` +
    `${t('relation.structure.dv_formula')}: ${info.formula || '—'} · ${t('relation.structure.inputs')} ` +
    ([...info.names, ...info.relations].join(', ') || '—');
  if (info.uncertain || info.unresolved.length) {
    detail.append(' · ' + t('relation.structure.uncertain') + ' ' + (info.unresolved.join(', ') || '?'));
  }
  cell.appendChild(detail);
}

// No editor initialization, drag listeners or write controls on a read-only relation.
function renderReadOnlyStructure(panel, rows) {
  const notice = document.createElement('p');
  notice.textContent = t('relation.spreadsheet.readonly_relation');
  const table = document.createElement('table');
  table.className = 'structure-columns-table';
  const header = table.createTHead().insertRow();
  for (const text of ['#', t('relation.structure.th_name'), t('relation.structure.th_kind')]) {
    const th = document.createElement('th');
    th.textContent = text;
    header.appendChild(th);
  }
  const body = table.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    tr.insertCell().textContent = row.order;
    const name = tr.insertCell();
    const key = document.createElement('strong');
    key.textContent = row.name;
    name.appendChild(key);
    appendColumnSummary(name, row);
    tr.insertCell().textContent = translateKind(row.kind);
  }
  panel.replaceChildren(notice, table);
}

function renderStructureEditor(st, structurePanel, structureRows, failure) {
  function confirmTypes(changes) {
    const lines = [];
    const sources = [];
    for (const [idx, change] of Object.entries(changes)) {
      const row = structureRows[idx];
      if (!row || !change) continue;
      const activeKind = getActiveKind(change.att);
      const kind = change.kind || activeKind || row.originalKind;
      const result = change.att?.derived?.type;
      const origAttKinds = isAttObject(row.rawCol)
        ? row.rawCol.attribute_kind
        : (row.att?.attribute_kind || [row.originalKind]);
      const kindsChanged = change.att?.attribute_kind &&
        JSON.stringify(change.att.attribute_kind) !== JSON.stringify(origAttKinds);
      if (kind !== row.originalKind || kindsChanged || (result && result !== row.calculation?.type)) {
        sources.push(row.name);
        const from = row.calculation ? `derived:${row.calculation.type}` : row.originalKind;
        const to = result ? `derived:${result}` : change.kind || change.att?.attribute_kind?.join(', ') || kind;
        lines.push(`${row.name}: ${from} → ${to}`);
      }
    }
    return !sources.length || window.confirm(t('relation.structure.change_type') + '\n' + lines.join('\n') + columnImpact(st, sources, t));
  }
  let selectedIdx = null;
  let editingIdx = null;
  let pendingChanges = {};
  let detailIdx = null;
  let detailSnapshot = null;
  // Set true right after a touch drag ends so the synthesized click that follows
  // touchend does not select/open the row that was just dragged.
  let suppressRowClick = false;

  /** Captures a lossless snapshot of the live column definition + staged changes for `idx`. */
  function captureDetailSnapshot(idx) {
    const snapRow = structureRows[idx];
    const rawCol = snapRow ? st.relation.columns[snapRow.name] : null;
    return {
      att: isAttObject(rawCol) ? JSON.parse(JSON.stringify(rawCol)) : null,
      pendingAtt: pendingChanges[idx]?.att ? JSON.parse(JSON.stringify(pendingChanges[idx].att)) : null,
      pendingKind: pendingChanges[idx]?.kind || null,
      pendingConvert: pendingChanges[idx]?.convertToAtt || false
    };
  }

  /**
   * Validates the derived (calculated) config inside a pending change set before it
   * is saved. Reuses the derived engine's compile/scope checks (validateDerivedConfig)
   * so a column that would throw at render time — an unparseable expression/function
   * body, an empty formula, or declared dependency atts/relations that don't exist —
   * is blocked at save with a clear message instead of silently breaking later.
   * @param {Object} changes - A pendingChanges entry.
   * @returns {string[]} Human-readable error messages (empty when valid).
   */
  function getDerivedSaveErrors(changes, rowIdx) {
    if (!changes) return [];
    const colNames = Object.keys((st.relation && st.relation.columns) || {});
    return getDerivedSaveErrorsFor(changes.att, colNames, st, rowIdx);
  }

  /** @param {number} rowIdx - Index of the row to apply changes for. Applies that row's pending changes, clears edit state, and reinitializes the relation. */
  function applyRowChanges(rowIdx) {
    const rowChanges = pendingChanges[rowIdx];
    if (!rowChanges) { editingIdx = null; detailIdx = null; detailSnapshot = null; render(); return; }
    if (!confirmTypes({ [rowIdx]: rowChanges })) return;
    const result = applyValidatedRowChanges(st, structureRows, rowIdx, rowChanges);
    if (!result.applied) { showToast(result.errors[0], 'error', 6000); return; }
    delete pendingChanges[rowIdx];
    showToast(t('relation.toast.changes_applied'), 'success');
    reinitRelationFromStructure(st);
  }

  /** @returns {boolean} True if any row has buffered changes (kind, att, name, order, display, etc.). */
  function hasPendingChanges() {
    return Object.keys(pendingChanges).some(k => {
      const c = pendingChanges[k];
      if (!c) return false;
      const row = structureRows[k];
      const kindDiff = !!(c.kind && c.kind !== row?.originalKind);
      return kindDiff || c.att || c.convertToAtt || c.newName || c.newOrder !== undefined || c.newDisplayName !== undefined || c.newShortName !== undefined || c.newMultiple !== undefined;
    });
  }

  /**
   * @returns {boolean} True when the open column detail editor holds edits that
   * would be thrown away if it were closed/switched right now. Compares the
   * current pending att/kind/convert (plus any live att edits written straight
   * onto `st.relation.columns`) against the snapshot captured when the editor
   * opened — so freshly staged distribution-mix rows, kind conversions, or any
   * other att tweak count, while an untouched editor stays silent.
   */
  function detailHasUnsavedEdits() {
    if (detailIdx === null) return false;
    const row = structureRows[detailIdx];
    if (!row) return false;
    const pc = pendingChanges[detailIdx] || {};
    const curAtt = pc.att ? JSON.stringify(pc.att) : null;
    const curKind = pc.kind || null;
    const curConvert = !!pc.convertToAtt;
    const snap = detailSnapshot || {};
    const snapAtt = snap.pendingAtt ? JSON.stringify(snap.pendingAtt) : null;
    const snapKind = snap.pendingKind || null;
    const snapConvert = !!snap.pendingConvert;
    if (curAtt !== snapAtt || curKind !== snapKind || curConvert !== snapConvert) return true;
    // Some editor fields write live onto st.relation.columns and are only
    // reverted to snapshot.att when the editor is discarded.
    if (snap.att) {
      const liveAtt = st.relation.columns[row.name];
      if (JSON.stringify(liveAtt) !== JSON.stringify(snap.att)) return true;
    }
    return false;
  }

  /**
   * Guard run before any path that closes or switches the open column detail
   * editor and discards its staged edits. Returns true to proceed; when there
   * are unsaved edits it asks the user to confirm and returns false if they
   * decline (keeping the editor open with the pending edits intact).
   * @returns {boolean}
   */
  function confirmDiscardDetailEdits() {
    if (!detailHasUnsavedEdits()) return true;
    return confirm(t('relation.structure.discard_pending_confirm') || 'You have unsaved changes in the column editor. Discard them?');
  }

  /** @returns {HTMLSpanElement} A drag-handle icon element (⠿) for drag-and-drop column reordering. */
  function buildDragHandle() {
    const handle = document.createElement('span');
    handle.className = 'structure-drag-handle';
    handle.textContent = '⠿';
    handle.title = t('relation.structure.drag_to_reorder') || 'Drag to reorder';
    return handle;
  }

  /**
   * Re-resolves the att columns from the current `st.relation.columns` and fully
   * re-renders the structure panel, data table and JSON output. Shared by the
   * membership (in_group) mutation paths so they refresh identically.
   */
  function refreshAfterMembershipChange() {
    const resolved = resolveAttColumns(st.relation.columns);
    st.columnNames = resolved.names;
    st.columnTypes = resolved.types;
    st.columnAtts = resolved.atts;
    buildColumnDependencies(st);
    resolveGroupDynamicItems(st);
    structureRows = buildStructureColumnRows(st);
    pendingChanges = {};
    selectedIdx = null;
    editingIdx = null;
    detailIdx = null;
    render();
    renderTable(st);
    updateJsonOutput(st);
  }

  /**
   * Shows a transient membership-change toast carrying an Undo action. Undo
   * restores the field's previous `in_group` membership (whether that means
   * moving it back into another container, back to top-level, or simply
   * reverting an accidental move into the wrong container) and the column order
   * captured before the change, then re-resolves the layout.
   * @param {string} toastMessage - Message describing the change that just happened.
   * @param {string} colName - The field whose container membership changed.
   * @param {string} prevInGroup - The container the field belonged to before the change.
   * @param {string[]} prevOrder - Column-name order captured before the change.
   */
  function showMembershipChangeUndo(toastMessage, colName, prevInGroup, prevOrder) {
    showToast(toastMessage, 'info', 6000, {
      actionLabel: t('relation.toast.undo') || 'Undo',
      onAction: () => {
        setColInGroup(st, colName, prevInGroup);
        if (Array.isArray(prevOrder)) rebuildColumnsOrder(st, prevOrder);
        refreshAfterMembershipChange();
        showToast(tf('relation.toast.field_restored', { col: colName }), 'success');
      }
    });
  }

  /**
   * Shows a transient "field removed from container" toast carrying an Undo
   * action. Thin wrapper over showMembershipChangeUndo for the removal case.
   * @param {string} colName - The field that was removed from its container.
   * @param {string} prevInGroup - The container the field belonged to before removal.
   * @param {string[]} prevOrder - Column-name order captured before removal.
   */
  function showRemoveFromContainerUndo(colName, prevInGroup, prevOrder) {
    showMembershipChangeUndo(tf('relation.toast.field_unassigned', { col: colName }), colName, prevInGroup, prevOrder);
  }

  /**
   * Shows the "columns reordered" toast carrying an Undo action for the pure
   * reorder case (no container membership change). Undo restores the column
   * order captured before the drag and re-resolves the layout.
   * @param {string[]} prevOrder - Column-name order captured before the reorder.
   */
  function showReorderUndo(prevOrder) {
    showToast(t('relation.toast.columns_reordered'), 'success', 6000, {
      actionLabel: t('relation.toast.undo') || 'Undo',
      onAction: () => {
        if (Array.isArray(prevOrder)) rebuildColumnsOrder(st, prevOrder);
        refreshAfterMembershipChange();
        showToast(t('relation.toast.columns_order_restored'), 'success');
      }
    });
  }

  /** Full re-render of the structure panel: clears DOM, rebuilds toolbar, columns table, options panel, and detail editor. */
  function render() {
    try { drawEditor(); } catch (error) { failure(error); }
  }

  function drawEditor() {
    structurePanel.innerHTML = '';

    const toolbar = document.createElement('div');
    toolbar.className = 'structure-toolbar';

    /** Adds a new 'string' column with a unique auto-generated name, selects it for editing, and scrolls to it. */
    function addNewColumn() {
      let baseName = 'new_column';
      let name = baseName;
      let counter = 1;
      while (st.relation.columns[name]) {
        name = baseName + '_' + counter;
        counter++;
      }
      st.relation.columns[name] = 'string';
      st.relation.items.forEach(item => { item[name] = ''; });
      const resolved = resolveAttColumns(st.relation.columns);
      st.columnNames = resolved.names;
      st.columnTypes = resolved.types;
      st.columnAtts = resolved.atts;
      buildColumnDependencies(st);
      structureRows = buildStructureColumnRows(st);
      pendingChanges = {};
      const newIdx = structureRows.findIndex(r => r.name === name);
      selectedIdx = newIdx;
      editingIdx = newIdx;
      render();
      renderTable(st);
      updateJsonOutput(st);
      showToast(tf('relation.toast.column_added', {col: name}), 'success');
      requestAnimationFrame(() => {
        const rows = structurePanel.querySelectorAll('.structure-columns-table tbody tr');
        if (rows[newIdx]) rows[newIdx].scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }

    const newBtn = document.createElement('button');
    newBtn.className = 'structure-btn-new';
    newBtn.textContent = t('relation.structure.new_column_btn');
    newBtn.addEventListener('click', addNewColumn);
    toolbar.appendChild(newBtn);

    if (selectedIdx !== null) {
      const delBtn = document.createElement('button');
      delBtn.className = 'structure-btn-delete';
      delBtn.disabled = structureRows.length <= 1;
      delBtn.textContent = t('relation.structure.delete_column_btn');
      delBtn.addEventListener('click', () => {
        const row = structureRows[selectedIdx];
        if (!row) return;
        if (structureRows.length <= 1) return;
        const plan = removalPlan(st,[selectedIdx],getAllEntities());
        const details = [tf('relation.structure.delete_col_confirm', {col: row.name}), columnImpact(st,[row.name],t), ...plan.effects];
        if (plan.conflicts.length) details.push(t('relation.preview.conflict'), ...plan.conflicts);
        if (!window.confirm(details.join('\n')) || !plan.commit()) return;
        const resolved = resolveAttColumns(st.relation.columns);
        st.columnNames = resolved.names;
        st.columnTypes = resolved.types;
        st.columnAtts = resolved.atts;
        buildColumnDependencies(st);
        structureRows = buildStructureColumnRows(st);
        selectedIdx = null;
        editingIdx = null;
        detailIdx = null;
        pendingChanges = {};
        render();
        renderTable(st);
        updateJsonOutput(st);
        showToast(t('relation.toast.column_struct_deleted'), 'success');
        reinitRelationFromStructure(st);
      });
      toolbar.appendChild(delBtn);

      const cancelEditBtn = document.createElement('button');
      cancelEditBtn.className = 'structure-btn-cancel';
      cancelEditBtn.setAttribute('data-testid', 'button-cancel-edit');
      cancelEditBtn.textContent = t('relation.structure.cancel_edit_btn');
      cancelEditBtn.addEventListener('click', () => {
        if (pendingChanges[selectedIdx]) delete pendingChanges[selectedIdx];
        selectedIdx = null;
        editingIdx = null;
        detailIdx = null;
        render();
      });
      toolbar.appendChild(cancelEditBtn);
    }

    if (hasPendingChanges()) {
      const applyAllBtn = document.createElement('button');
      applyAllBtn.className = 'structure-btn-apply';
      applyAllBtn.textContent = t('relation.structure.apply_all_btn');
      applyAllBtn.addEventListener('click', () => {
        if (!confirmTypes(pendingChanges)) return;
        const result = applyValidatedAllChanges(st, structureRows, pendingChanges);
        if (!result.applied) { showToast(result.errors[0], 'error', 6000); return; }
        pendingChanges = {};
        structureRows = buildStructureColumnRows(st);
        render();
        renderTable(st);
        updateJsonOutput(st);
        showToast(t('relation.toast.changes_applied'), 'success');
        reinitRelationFromStructure(st);
      });
      toolbar.appendChild(applyAllBtn);

      const cancelAllBtn = document.createElement('button');
      cancelAllBtn.className = 'structure-btn-cancel';
      cancelAllBtn.textContent = t('relation.structure.cancel_all_btn');
      cancelAllBtn.addEventListener('click', () => {
        pendingChanges = {};
        structureRows = buildStructureColumnRows(st);
        editingIdx = null;
        detailIdx = null;
        render();
      });
      toolbar.appendChild(cancelAllBtn);
    }

    structurePanel.appendChild(toolbar);

    const conversionInfos = [];
    for (const [k, c] of Object.entries(pendingChanges)) {
      if (c && c.kind && c.kind !== structureRows[k]?.originalKind) {
        const info = canConvertKind(structureRows[k].originalKind, c.kind);
        let cls = 'lossless';
        let msg = structureRows[k].name + ': ' + structureRows[k].originalKind + ' → ' + c.kind;
        if (!info.possible) { cls = 'impossible'; msg += ' ' + t('relation.structure.data_null_warn'); }
        else if (!info.lossless) { cls = 'lossy'; msg += ' ' + t('relation.structure.may_lose_precision'); }
        else { msg += ' ' + t('relation.structure.lossless'); }
        conversionInfos.push({ cls, msg });
      }
    }
    conversionInfos.forEach(ci => {
      const div = document.createElement('div');
      div.className = 'structure-conversion-info ' + ci.cls;
      div.textContent = ci.msg;
      structurePanel.appendChild(div);
    });

    structurePanel.appendChild(buildRelationInfoPanel(st, render));
    structurePanel.appendChild(buildRelOptionsPanel(st, render));

    const table = document.createElement('table');
    table.className = 'structure-columns-table';
    const thead = document.createElement('thead');
    thead.innerHTML = '<tr><th class="struct-col-drag" style="width:30px"></th><th class="struct-col-order" style="width:40px">#</th><th class="struct-col-name">' + t('relation.structure.th_name') + '</th><th class="struct-col-kind">' + t('relation.structure.th_kind') + '</th><th class="struct-col-actions" style="width:60px"></th></tr>';
    table.appendChild(thead);

    const tbody = document.createElement('tbody');

    /**
     * Shared drop logic used by both pointer (HTML5 drag) and touch drag. Moves
     * the column at `fromIdx` onto the row at `toIdx`: dropping onto a container
     * joins it, onto a member joins that member's group, onto a top-level field
     * moves out. Also reorders columns and re-renders.
     * @param {number} fromIdx - Source structure row index.
     * @param {number} toIdx - Target structure row index.
     */
    function performColumnDrop(fromIdx, toIdx) {
      if (fromIdx === toIdx || isNaN(fromIdx) || isNaN(toIdx)) return;
      const fromRow = structureRows[fromIdx];
      const toRow = structureRows[toIdx];
      if (!fromRow || !toRow) return;
      const fromName = fromRow.name;
      const toName = toRow.name;

      const prevOrder = Object.keys(st.relation.columns);
      const { blocked, membershipChanged, newInGroup, prevInGroup } = computeColumnDrop(st, fromName, toName);
      if (blocked) {
        showToast(t('relation.toast.cannot_nest_self'), 'error');
        return;
      }

      const resolved = resolveAttColumns(st.relation.columns);
      st.columnNames = resolved.names;
      st.columnTypes = resolved.types;
      st.columnAtts = resolved.atts;
      buildColumnDependencies(st);
      resolveGroupDynamicItems(st);
      structureRows = buildStructureColumnRows(st);
      pendingChanges = {};
      selectedIdx = null;
      editingIdx = null;
      detailIdx = null;
      render();
      renderTable(st);
      updateJsonOutput(st);
      if (membershipChanged && newInGroup) {
        showMembershipChangeUndo(tf('relation.toast.field_assigned', { col: fromName, group: newInGroup }), fromName, prevInGroup, prevOrder);
      } else if (membershipChanged && !newInGroup && prevInGroup) {
        showRemoveFromContainerUndo(fromName, prevInGroup, prevOrder);
      } else {
        showReorderUndo(prevOrder);
      }
    }

    /**
     * Resolves the structure-table row (`<tr>` with a `data-idx`) at the given
     * viewport coordinates, used during touch drag to find the drop target under
     * the finger. Returns null if the point is outside the structure table.
     * @param {number} x - clientX.
     * @param {number} y - clientY.
     * @returns {HTMLTableRowElement|null} The target row, or null.
     */
    function rowFromPoint(x, y) {
      const el = document.elementFromPoint(x, y);
      if (!el || !el.closest) return null;
      const targetTr = el.closest('tr');
      if (!targetTr || targetTr.dataset.idx === undefined) return null;
      if (!targetTr.closest('.structure-columns-table')) return null;
      return targetTr;
    }

    /** Clears any drag-over / drag-into highlight from every structure row. */
    function clearTouchDragHighlights() {
      structurePanel.querySelectorAll('.structure-columns-table tbody tr.drag-over, .structure-columns-table tbody tr.drag-into')
        .forEach(el => { el.classList.remove('drag-over'); el.classList.remove('drag-into'); });
    }

    // --- Shared touch-drag auto-scroll state (only one drag is active at a time) ---
    // The structure list scrolls with the page (no inner scroll container), but
    // while a touch drag is active html/body get `overflow:hidden`, so native
    // scrolling is disabled. We drive the scroll programmatically: when the finger
    // nears the top/bottom edge of the visible list we step the scroll position on
    // each animation frame, re-running the highlight logic so freshly revealed rows
    // light up correctly.
    let activeSourceTr = null;   // the row being dragged
    let activeLastTarget = null; // last row highlighted under the finger
    let autoScrollRAF = null;
    let autoScrollDir = 0;       // -1 = up, 1 = down, 0 = idle
    let autoScrollSpeed = 0;     // px per frame
    let lastTouchX = 0;
    let lastTouchY = 0;

    /**
     * Finds the element that actually scrolls the structure list. Walks up from the
     * table looking for a scrollable ancestor, falling back to the document.
     * @returns {HTMLElement} The scroll container.
     */
    function getStructureScrollEl() {
      let el = table.parentElement;
      while (el && el !== document.body && el !== document.documentElement) {
        const style = window.getComputedStyle(el);
        const oy = style.overflowY;
        if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight) return el;
        el = el.parentElement;
      }
      return document.scrollingElement || document.documentElement;
    }

    /**
     * Returns the visible top/bottom viewport bounds (in client coords) of the
     * structure list's scroll container, used to detect edge proximity.
     * @returns {{top:number, bottom:number}}
     */
    function getStructureScrollBounds() {
      const scrollEl = getStructureScrollEl();
      if (scrollEl === document.scrollingElement || scrollEl === document.documentElement || scrollEl === document.body) {
        return { top: 0, bottom: window.innerHeight };
      }
      const r = scrollEl.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom };
    }

    /** Re-applies the drag-over / drag-into highlight for the row under (x, y). */
    function updateTouchHighlight(x, y) {
      const targetTr = rowFromPoint(x, y);
      if (targetTr === activeLastTarget) return;
      clearTouchDragHighlights();
      activeLastTarget = targetTr;
      if (targetTr && targetTr !== activeSourceTr) {
        const toIdx = parseInt(targetTr.dataset.idx);
        const toRow = structureRows[toIdx];
        if (toRow) {
          if (getColContainerKind(st, toRow.name)) targetTr.classList.add('drag-into');
          else targetTr.classList.add('drag-over');
        }
      }
    }

    /** Animation-frame loop that scrolls the list and refreshes the highlight. */
    function autoScrollStep() {
      if (!autoScrollDir) { autoScrollRAF = null; return; }
      const scrollEl = getStructureScrollEl();
      const before = scrollEl.scrollTop;
      scrollEl.scrollTop = before + autoScrollDir * autoScrollSpeed;
      // Rows shifted under a stationary finger, so re-evaluate the drop target.
      if (scrollEl.scrollTop !== before) updateTouchHighlight(lastTouchX, lastTouchY);
      autoScrollRAF = requestAnimationFrame(autoScrollStep);
    }

    /** Stops any in-progress auto-scroll loop. */
    function stopAutoScroll() {
      if (autoScrollRAF) { cancelAnimationFrame(autoScrollRAF); autoScrollRAF = null; }
      autoScrollDir = 0;
      autoScrollSpeed = 0;
    }

    /**
     * Updates auto-scroll direction/speed from the finger's distance to the list
     * edges, starting or stopping the loop as needed.
     * @param {number} y - Current finger clientY.
     */
    function updateAutoScroll(y) {
      const bounds = getStructureScrollBounds();
      const topGap = (bounds.top + TOUCH_DRAG_EDGE_ZONE) - y;
      const bottomGap = y - (bounds.bottom - TOUCH_DRAG_EDGE_ZONE);
      if (topGap > 0) {
        autoScrollDir = -1;
        autoScrollSpeed = Math.max(2, Math.min(1, topGap / TOUCH_DRAG_EDGE_ZONE) * TOUCH_DRAG_MAX_SCROLL_SPEED);
      } else if (bottomGap > 0) {
        autoScrollDir = 1;
        autoScrollSpeed = Math.max(2, Math.min(1, bottomGap / TOUCH_DRAG_EDGE_ZONE) * TOUCH_DRAG_MAX_SCROLL_SPEED);
      } else {
        stopAutoScroll();
        return;
      }
      if (!autoScrollRAF) autoScrollRAF = requestAnimationFrame(autoScrollStep);
    }

    structureRows.forEach((row, idx) => {
      const changes = pendingChanges[idx] || {};
      const isEditing = editingIdx === idx;
      const isSelected = selectedIdx === idx;
      const tr = document.createElement('tr');
      if (isSelected) tr.classList.add('selected');
      tr.style.cursor = 'pointer';
      tr.draggable = true;
      tr.dataset.idx = idx;

      const tdDrag = document.createElement('td');
      tdDrag.className = 'structure-drag-cell struct-col-drag';
      tdDrag.appendChild(buildDragHandle());
      tr.appendChild(tdDrag);

      tr.addEventListener('dragstart', (e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(idx));
        tr.classList.add('dragging');
      });
      tr.addEventListener('dragend', () => { tr.classList.remove('dragging'); tr.classList.remove('drag-into'); });
      tr.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (getColContainerKind(st, row.name)) {
          tr.classList.add('drag-into');
        } else {
          tr.classList.add('drag-over');
        }
      });
      tr.addEventListener('dragleave', () => { tr.classList.remove('drag-over'); tr.classList.remove('drag-into'); });
      tr.addEventListener('drop', (e) => {
        e.preventDefault();
        tr.classList.remove('drag-over');
        tr.classList.remove('drag-into');
        const fromIdx = parseInt(e.dataTransfer.getData('text/plain'));
        performColumnDrop(fromIdx, idx);
      });

      // Touch drag: long-press a row, then drag it onto a container/member/field.
      // Mirrors the pointer drop outcomes. Uses elementFromPoint to locate the
      // row under the finger since touch events stay bound to the start target.
      let touchPressTimer = null;
      let touchDragging = false;
      let touchStartX = 0;
      let touchStartY = 0;

      /** Ends an in-progress touch drag; optionally commits the drop at (x,y). */
      function endTouchDrag(commit, x, y) {
        if (touchPressTimer) { clearTimeout(touchPressTimer); touchPressTimer = null; }
        if (!touchDragging) return;
        touchDragging = false;
        stopAutoScroll();
        tr.classList.remove('dragging');
        document.documentElement.classList.remove('structure-touch-dragging');
        clearTouchDragHighlights();
        activeSourceTr = null;
        activeLastTarget = null;
        suppressRowClick = true;
        setTimeout(() => { suppressRowClick = false; }, 400);
        if (commit) {
          const targetTr = rowFromPoint(x, y);
          if (targetTr && targetTr !== tr) {
            const toIdx = parseInt(targetTr.dataset.idx);
            performColumnDrop(idx, toIdx);
          }
        }
      }

      tr.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        const tgt = e.target;
        if (tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'SELECT' || tgt.tagName === 'TEXTAREA' || tgt.tagName === 'BUTTON')) return;
        const t0 = e.touches[0];
        touchStartX = t0.clientX;
        touchStartY = t0.clientY;
        touchPressTimer = setTimeout(() => {
          touchPressTimer = null;
          touchDragging = true;
          activeSourceTr = tr;
          activeLastTarget = null;
          lastTouchX = touchStartX;
          lastTouchY = touchStartY;
          tr.classList.add('dragging');
          document.documentElement.classList.add('structure-touch-dragging');
          if (navigator.vibrate) { try { navigator.vibrate(12); } catch (_) {} }
        }, TOUCH_DRAG_LONG_PRESS_MS);
      }, { passive: true });

      tr.addEventListener('touchmove', (e) => {
        const t0 = e.touches[0];
        if (!t0) return;
        if (!touchDragging) {
          if (touchPressTimer) {
            const dx = t0.clientX - touchStartX;
            const dy = t0.clientY - touchStartY;
            if (dx * dx + dy * dy > TOUCH_DRAG_MOVE_THRESHOLD * TOUCH_DRAG_MOVE_THRESHOLD) {
              clearTimeout(touchPressTimer);
              touchPressTimer = null;
            }
          }
          return;
        }
        e.preventDefault();
        lastTouchX = t0.clientX;
        lastTouchY = t0.clientY;
        updateTouchHighlight(t0.clientX, t0.clientY);
        updateAutoScroll(t0.clientY);
      }, { passive: false });

      tr.addEventListener('touchend', (e) => {
        const t0 = e.changedTouches[0];
        endTouchDrag(true, t0 ? t0.clientX : 0, t0 ? t0.clientY : 0);
      });
      tr.addEventListener('touchcancel', () => endTouchDrag(false));

      const isMobileStructure = window.innerWidth <= 480;

      if (isEditing && !isMobileStructure) {
        const tdOrder = document.createElement('td');
        tdOrder.className = 'struct-col-order';
        const orderInput = document.createElement('input');
        orderInput.type = 'number';
        orderInput.min = '0';
        orderInput.max = String(structureRows.length - 1);
        orderInput.value = changes.newOrder !== undefined ? changes.newOrder : row.order;
        orderInput.addEventListener('change', () => {
          if (!pendingChanges[idx]) pendingChanges[idx] = {};
          pendingChanges[idx].newOrder = parseInt(orderInput.value) || 0;
        });
        tdOrder.appendChild(orderInput);
        tr.appendChild(tdOrder);

        const tdName = document.createElement('td');
        tdName.className = 'struct-col-name';
        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.value = changes.newName || row.name;
        nameInput.className = 'structure-inline-name';
        nameInput.addEventListener('input', () => {
          if (!pendingChanges[idx]) pendingChanges[idx] = {};
          pendingChanges[idx].newName = nameInput.value;
        });
        nameInput.addEventListener('blur', () => {
          let val = nameInput.value.trim();
          if (!val) { nameInput.value = row.name; return; }
          const otherNames = structureRows.filter((r, i) => i !== idx).map(r => r.name);
          while (otherNames.includes(val)) { val += '_'; }
          nameInput.value = val;
          if (!pendingChanges[idx]) pendingChanges[idx] = {};
          pendingChanges[idx].newName = val;
        });
        tdName.appendChild(nameInput);
        tr.appendChild(tdName);

        const tdKind = document.createElement('td');
        tdKind.className = 'struct-col-kind';
        const currentKind = changes.kind || row.kind;
        const kindSel = buildKindSelect(currentKind, (val) => {
          if (val === row.originalKind) {
            if (pendingChanges[idx]) {
              delete pendingChanges[idx].kind;
              if (Object.keys(pendingChanges[idx]).length === 0) delete pendingChanges[idx];
            }
          } else {
            if (!pendingChanges[idx]) pendingChanges[idx] = {};
            pendingChanges[idx].kind = val;
          }
          render();
        }, { context: 'row' });
        tdKind.appendChild(kindSel);
        tr.appendChild(tdKind);

        const tdActions = document.createElement('td');
        tdActions.className = 'structure-row-actions struct-col-actions';
        const saveRowBtn = document.createElement('button');
        saveRowBtn.className = 'structure-row-save';
        saveRowBtn.title = t('relation.structure.save_row') || 'Save';
        saveRowBtn.textContent = '✓';
        saveRowBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          applyRowChanges(idx);
        });
        const cancelRowBtn = document.createElement('button');
        cancelRowBtn.className = 'structure-row-cancel';
        cancelRowBtn.title = t('relation.structure.cancel_row') || 'Cancel';
        cancelRowBtn.textContent = '✗';
        cancelRowBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          delete pendingChanges[idx];
          editingIdx = null;
          detailIdx = null;
          detailSnapshot = null;
          render();
        });
        const detailRowBtn = document.createElement('button');
        detailRowBtn.className = 'structure-row-detail' + (detailIdx === idx ? ' open' : '');
        detailRowBtn.title = t('relation.structure.open_detail') || 'Detail';
        detailRowBtn.textContent = detailIdx === idx ? '▼' : '▶';
        detailRowBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (detailIdx === idx) {
            detailIdx = null;
            detailSnapshot = null;
          } else {
            detailIdx = idx;
            detailSnapshot = captureDetailSnapshot(idx);
          }
          render();
          if (detailIdx !== null) {
            requestAnimationFrame(() => {
              const editor = structurePanel.querySelector('.structure-att-editor');
              if (editor) editor.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
          }
        });
        tdActions.appendChild(saveRowBtn);
        tdActions.appendChild(cancelRowBtn);
        tdActions.appendChild(detailRowBtn);
        tr.appendChild(tdActions);
      } else if (isEditing && isMobileStructure) {
        const tdName = document.createElement('td');
        tdName.className = 'struct-col-name';
        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.value = changes.newName || row.name;
        nameInput.className = 'structure-inline-name';
        nameInput.addEventListener('input', () => {
          if (!pendingChanges[idx]) pendingChanges[idx] = {};
          pendingChanges[idx].newName = nameInput.value;
        });
        nameInput.addEventListener('blur', () => {
          let val = nameInput.value.trim();
          if (!val) { nameInput.value = row.name; return; }
          const otherNames = structureRows.filter((r, i) => i !== idx).map(r => r.name);
          while (otherNames.includes(val)) { val += '_'; }
          nameInput.value = val;
          if (!pendingChanges[idx]) pendingChanges[idx] = {};
          pendingChanges[idx].newName = val;
        });
        tdName.appendChild(nameInput);
        tr.appendChild(tdName);

        const tdActions = document.createElement('td');
        tdActions.className = 'structure-row-actions struct-col-actions';
        const saveRowBtn = document.createElement('button');
        saveRowBtn.className = 'structure-row-save';
        saveRowBtn.title = t('relation.structure.save_row') || 'Save';
        saveRowBtn.textContent = '✓';
        saveRowBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          applyRowChanges(idx);
        });
        const cancelRowBtn = document.createElement('button');
        cancelRowBtn.className = 'structure-row-cancel';
        cancelRowBtn.title = t('relation.structure.cancel_row') || 'Cancel';
        cancelRowBtn.textContent = '✗';
        cancelRowBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          delete pendingChanges[idx];
          editingIdx = null;
          detailIdx = null;
          detailSnapshot = null;
          render();
        });
        tdActions.appendChild(saveRowBtn);
        tdActions.appendChild(cancelRowBtn);
        tr.appendChild(tdActions);

        if (detailIdx !== idx) {
          detailIdx = idx;
          detailSnapshot = captureDetailSnapshot(idx);
        }
      } else {
        const tdOrder2 = document.createElement('td');
        tdOrder2.className = 'struct-col-order';
        tdOrder2.textContent = row.order;
        tr.appendChild(tdOrder2);
        const tdName2 = document.createElement('td');
        tdName2.className = 'struct-col-name';
        const rowInGroup = getColInGroup(st, row.name);
        const rowContainerKind = getColContainerKind(st, row.name);
        let depth = 0;
        let walk = rowInGroup;
        const seenDepth = {};
        while (walk && !seenDepth[walk]) { seenDepth[walk] = true; depth++; walk = getColInGroup(st, walk); }
        if (depth > 0) {
          const indent = document.createElement('span');
          indent.className = 'structure-member-indent';
          indent.style.paddingLeft = (depth * 16) + 'px';
          indent.setAttribute('aria-hidden', 'true');
          indent.textContent = '↳ ';
          tdName2.appendChild(indent);
        }
        if (rowContainerKind) tr.classList.add('structure-container-row');
        const nameStrong = document.createElement('strong');
        nameStrong.textContent = changes.newName || row.name;
        tdName2.appendChild(nameStrong);
        appendColumnSummary(tdName2, row);
        if (rowInGroup) {
          const mb = document.createElement('span');
          mb.className = 'structure-badge structure-badge-member';
          mb.textContent = tf('relation.structure.member_badge', { group: rowInGroup });
          tdName2.appendChild(mb);
          const unlinkBtn = document.createElement('button');
          unlinkBtn.type = 'button';
          unlinkBtn.className = 'structure-unlink-btn';
          unlinkBtn.textContent = '⛌';
          unlinkBtn.setAttribute('aria-label', t('relation.structure.remove_from_container') || 'Remove from container');
          unlinkBtn.title = t('relation.structure.remove_from_container') || 'Remove from container';
          unlinkBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const colName = row.name;
            const prevInGroup = getColInGroup(st, colName);
            const prevOrder = Object.keys(st.relation.columns);
            const membershipChanged = setColInGroup(st, colName, '');
            if (!membershipChanged) return;
            refreshAfterMembershipChange();
            showRemoveFromContainerUndo(colName, prevInGroup, prevOrder);
          });
          tdName2.appendChild(unlinkBtn);
        }
        if (rowContainerKind) {
          tr.title = t('relation.structure.drop_into_container');
        }
        tr.appendChild(tdName2);
        const tdKind2 = document.createElement('td');
        tdKind2.className = 'struct-col-kind';
        tdKind2.innerHTML = '<span class="structure-kind-badge ' + (row.isAtt ? 'kind-att' : '') + '">' + escapeHtml(translateKind(changes.kind || row.kind)) + (row.isAtt ? ' (att)' : '') + '</span>';
        tr.appendChild(tdKind2);

        const tdActions2 = document.createElement('td');
        tdActions2.className = 'structure-row-actions struct-col-actions';
        const detailRowBtn2 = document.createElement('button');
        detailRowBtn2.className = 'structure-row-detail' + (detailIdx === idx ? ' open' : '');
        detailRowBtn2.title = t('relation.structure.open_detail') || 'Detail';
        detailRowBtn2.textContent = detailIdx === idx ? '▼' : '▶';
        detailRowBtn2.addEventListener('click', (e) => {
          e.stopPropagation();
          if (detailIdx !== null && detailIdx !== idx && !confirmDiscardDetailEdits()) return;
          editingIdx = idx;
          selectedIdx = idx;
          if (detailIdx !== null && detailIdx !== idx && detailSnapshot) {
            const oldRow = structureRows[detailIdx];
            if (oldRow && detailSnapshot.att) {
              st.relation.columns[oldRow.name] = JSON.parse(JSON.stringify(detailSnapshot.att));
            }
            if (detailSnapshot.pendingAtt) {
              if (!pendingChanges[detailIdx]) pendingChanges[detailIdx] = {};
              pendingChanges[detailIdx].att = JSON.parse(JSON.stringify(detailSnapshot.pendingAtt));
            } else {
              if (pendingChanges[detailIdx]) delete pendingChanges[detailIdx].att;
            }
            if (detailSnapshot.pendingKind) {
              if (!pendingChanges[detailIdx]) pendingChanges[detailIdx] = {};
              pendingChanges[detailIdx].kind = detailSnapshot.pendingKind;
            } else {
              if (pendingChanges[detailIdx]) delete pendingChanges[detailIdx].kind;
            }
            if (!detailSnapshot.pendingConvert) {
              if (pendingChanges[detailIdx]) delete pendingChanges[detailIdx].convertToAtt;
            }
          }
          if (detailIdx === idx) {
            detailIdx = null;
            detailSnapshot = null;
          } else {
            detailIdx = idx;
            detailSnapshot = captureDetailSnapshot(idx);
          }
          render();
          if (detailIdx !== null) {
            requestAnimationFrame(() => {
              const editor = structurePanel.querySelector('.structure-att-editor');
              if (editor) editor.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
          }
        });
        tdActions2.appendChild(detailRowBtn2);
        tr.appendChild(tdActions2);
      }

      tr.addEventListener('click', (e) => {
        if (suppressRowClick) { suppressRowClick = false; return; }
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'BUTTON') return;
        if (detailIdx !== null && detailIdx !== idx && !confirmDiscardDetailEdits()) return;
        if (detailIdx !== null && detailIdx !== idx && detailSnapshot) {
          const oldRow = structureRows[detailIdx];
          if (oldRow && detailSnapshot.att) {
            st.relation.columns[oldRow.name] = JSON.parse(JSON.stringify(detailSnapshot.att));
          }
          if (detailSnapshot.pendingAtt) {
            if (!pendingChanges[detailIdx]) pendingChanges[detailIdx] = {};
            pendingChanges[detailIdx].att = JSON.parse(JSON.stringify(detailSnapshot.pendingAtt));
          } else {
            if (pendingChanges[detailIdx]) delete pendingChanges[detailIdx].att;
          }
          if (detailSnapshot.pendingKind) {
            if (!pendingChanges[detailIdx]) pendingChanges[detailIdx] = {};
            pendingChanges[detailIdx].kind = detailSnapshot.pendingKind;
          } else {
            if (pendingChanges[detailIdx]) delete pendingChanges[detailIdx].kind;
          }
          if (!detailSnapshot.pendingConvert) {
            if (pendingChanges[detailIdx]) delete pendingChanges[detailIdx].convertToAtt;
          }
          detailIdx = null;
          detailSnapshot = null;
        }
        selectedIdx = idx;
        editingIdx = idx;
        render();
      });

      tr.addEventListener('dblclick', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
        if (detailIdx !== null && detailIdx !== idx && !confirmDiscardDetailEdits()) return;
        if (detailIdx !== null && detailIdx !== idx && detailSnapshot) {
          const oldRow = structureRows[detailIdx];
          if (oldRow && detailSnapshot.att) {
            st.relation.columns[oldRow.name] = JSON.parse(JSON.stringify(detailSnapshot.att));
          }
          if (detailSnapshot.pendingAtt) {
            if (!pendingChanges[detailIdx]) pendingChanges[detailIdx] = {};
            pendingChanges[detailIdx].att = JSON.parse(JSON.stringify(detailSnapshot.pendingAtt));
          } else {
            if (pendingChanges[detailIdx]) delete pendingChanges[detailIdx].att;
          }
          if (detailSnapshot.pendingKind) {
            if (!pendingChanges[detailIdx]) pendingChanges[detailIdx] = {};
            pendingChanges[detailIdx].kind = detailSnapshot.pendingKind;
          } else {
            if (pendingChanges[detailIdx]) delete pendingChanges[detailIdx].kind;
          }
          if (!detailSnapshot.pendingConvert) {
            if (pendingChanges[detailIdx]) delete pendingChanges[detailIdx].convertToAtt;
          }
        }
        selectedIdx = idx;
        editingIdx = idx;
        detailIdx = idx;
        detailSnapshot = captureDetailSnapshot(idx);
        render();
        requestAnimationFrame(() => {
          const editor = structurePanel.querySelector('.structure-att-editor');
          if (editor) editor.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      });

      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    structurePanel.appendChild(table);

    const bottomToolbar = document.createElement('div');
    bottomToolbar.className = 'structure-toolbar structure-toolbar-bottom';
    const newBtnBottom = document.createElement('button');
    newBtnBottom.className = 'structure-btn-new';
    newBtnBottom.textContent = t('relation.structure.new_column_btn');
    newBtnBottom.addEventListener('click', addNewColumn);
    bottomToolbar.appendChild(newBtnBottom);
    structurePanel.appendChild(bottomToolbar);

    if (detailIdx !== null && detailIdx < structureRows.length) {
      const onPanelSave = () => {
        const derivedErrors = getDerivedSaveErrors(pendingChanges[detailIdx], detailIdx);
        if (derivedErrors.length) { showToast(derivedErrors[0], 'error', 6000); return; }
        const kindDiff = !!(pendingChanges[detailIdx]?.kind && pendingChanges[detailIdx].kind !== structureRows[detailIdx]?.originalKind);
        const hasAnyChanges = pendingChanges[detailIdx] && (
          kindDiff || pendingChanges[detailIdx].att ||
          pendingChanges[detailIdx].convertToAtt
        );
        if (hasAnyChanges) {
          applyRowChanges(detailIdx);
          return;
        }
        const savedIdx = detailIdx;
        detailIdx = null;
        detailSnapshot = null;
        render();
        requestAnimationFrame(() => {
          const rows = structurePanel.querySelectorAll('.structure-columns-table tbody tr');
          if (rows[savedIdx]) rows[savedIdx].scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      };

      const onPanelCancel = () => {
        if (!confirmDiscardDetailEdits()) return;
        if (detailSnapshot) {
          const row = structureRows[detailIdx];
          if (detailSnapshot.att) {
            st.relation.columns[row.name] = JSON.parse(JSON.stringify(detailSnapshot.att));
          }
          if (detailSnapshot.pendingAtt) {
            if (!pendingChanges[detailIdx]) pendingChanges[detailIdx] = {};
            pendingChanges[detailIdx].att = JSON.parse(JSON.stringify(detailSnapshot.pendingAtt));
          } else {
            if (pendingChanges[detailIdx]) delete pendingChanges[detailIdx].att;
          }
          if (detailSnapshot.pendingKind) {
            if (!pendingChanges[detailIdx]) pendingChanges[detailIdx] = {};
            pendingChanges[detailIdx].kind = detailSnapshot.pendingKind;
          } else {
            if (pendingChanges[detailIdx]) delete pendingChanges[detailIdx].kind;
          }
          if (!detailSnapshot.pendingConvert) {
            if (pendingChanges[detailIdx]) delete pendingChanges[detailIdx].convertToAtt;
          }
        } else {
          pendingChanges[detailIdx] = {};
        }
        detailIdx = null;
        detailSnapshot = null;
        render();
      };
      const editorEl = renderColumnEditor(structureRows[detailIdx], detailIdx, st, structureRows, pendingChanges, render, onPanelSave, onPanelCancel);
      structurePanel.appendChild(editorEl);
    }
  }

  render();
}

/**
 * Per-language label editor for a single bundle member, matching the makeField
 * 'i18n' pattern. Reads `member.label` (a plain string, an i18n object, or
 * absent) into one input per supported language, then on every edit re-derives
 * the saved value from the filled inputs and writes it back onto `member`:
 *   - no language filled  -> the `label` key is removed entirely;
 *   - exactly one filled  -> stored as a plain string (backward compatible);
 *   - more than one filled -> stored as an { lang: text } i18n object.
 * A pre-existing plain-string label carries no language of its own, so it
 * loads into a fixed, predictable slot — the project's primary language (the
 * first i18n slot, 'pt') — regardless of the current UI language.
 *
 * Extracted to module scope (from the bundle-members editor closure) so the
 * save/load logic can be exercised in DOM-level tests; the closure passes the
 * member object and its `save` callback as `member` / `onChange`.
 *
 * @param {HTMLElement} card - The member card element to append the editor to.
 * @param {Object} member - The bundle member descriptor whose `label` is edited.
 * @param {function():void} onChange - Called after `member.label` is updated.
 */
export function buildMemberLabelEditorImpl(card, member, onChange) {
  const i18nLangs = ['pt', 'en', 'es', 'fr', 'it', 'de'];
  // A plain-string label carries no language of its own (it is the
  // language-neutral fallback). When reopening the editor we must place it in a
  // predictable slot rather than under the *current* UI language — otherwise the
  // same string appears in a different row depending on what language the author
  // happens to be using, which looks like it landed in the "wrong" slot or went
  // missing. Always load it into the project's primary language (the first slot).
  const DEFAULT_LABEL_LANG = i18nLangs[0];
  const lab = member.label;
  const i18nObj = (lab && typeof lab === 'object' && !Array.isArray(lab))
    ? lab
    : (typeof lab === 'string' && lab ? { [DEFAULT_LABEL_LANG]: lab } : {});

  const wrap = document.createElement('div');
  wrap.className = 'structure-bundle-member-labelwrap';
  const hint = document.createElement('div');
  hint.className = 'structure-section-hint';
  hint.textContent = t('relation.structure.member_label');
  wrap.appendChild(hint);

  const container = document.createElement('div');
  container.className = 'structure-i18n-container';
  i18nLangs.forEach(lang => {
    const row = document.createElement('div');
    row.className = 'structure-i18n-row';
    const langLabel = document.createElement('span');
    langLabel.className = 'structure-i18n-lang';
    langLabel.textContent = lang;
    row.appendChild(langLabel);
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'structure-i18n-input';
    input.value = i18nObj[lang] || '';
    input.placeholder = lang;
    input.addEventListener('input', () => {
      const updated = {};
      container.querySelectorAll('.structure-i18n-row').forEach(r => {
        const lg = r.querySelector('.structure-i18n-lang').textContent;
        const v = r.querySelector('.structure-i18n-input').value;
        if (v) updated[lg] = v;
      });
      const keys = Object.keys(updated);
      if (keys.length === 0) delete member.label;
      else if (keys.length === 1) member.label = updated[keys[0]];
      else member.label = updated;
      onChange();
    });
    row.appendChild(input);
    container.appendChild(row);
  });
  wrap.appendChild(container);
  card.appendChild(wrap);
}

/**
 * Renders the detailed column editor panel for a single column/attribute.
 * Displayed below the columns table when a row's detail is expanded.
 *
 * The editor is organized into collapsible sections:
 * - General: name (readonly), kind selector, display name (i18n), short name (i18n),
 *   description (i18n), multiple, readonly, interface width, unique flags, validation
 *   regex, in_group selector, and group-specific fields (dynamic_items preview).
 * - Kind-specific properties: driven by KIND_FIELD_DEFS lookup table — renders
 *   appropriate fields for number (group, min, max, step, decimal units, etc.),
 *   range, date, pointer, select/radio (with inline options editor and external
 *   source toggle), fid, code, and group kinds.
 * - Visibility: toggle flags for all visible_in_* contexts.
 * - Validation: mandatory, recommended, length min/max.
 * - Display: prefix, suffix, label prefix/suffix, show_label, display_orientation.
 * - Kind-specific (select/radio, range, pointer, association): additional config
 *   including options editor with i18n support, pointer targets, allow_new/allow_new_fast
 *   toggles, and JSON filter editor.
 *
 * If the column is not yet an att object, shows a "Convert to Att" button.
 * Kind changes show a conversion info banner (lossless/lossy/impossible).
 * Mobile layout (<=480px) renders only a compact order field above the sections
 * (the inline-table order input is hidden on phones); all other fields, including
 * kind, display name, short name, and multiple, come from the shared General and
 * capability sections, which are made responsive via CSS.
 *
 * Inner helper functions:
 * - makeSection(label, collapsed, buildBody): creates a collapsible section.
 * - makeField(parent, label, type, value, onInput): creates a labeled form field
 *   supporting text, number, checkbox, select, and i18n input types.
 * - ensureChanges(): initializes pendingChanges[idx].att if needed.
 * - normalizeOptions(opts): converts various options formats (array, object, i18n)
 *   into a normalized [{key, items: [{key, i18n}]}] structure for the editor.
 * - serializeOptions(entries): converts normalized entries back to the stored
 *   {key: [{itemKey: {lang: label}}]} format.
 * - buildOptionsEditor(entries): renders the full options editor DOM with add/remove.
 *
 * @param {Object} row - The structure row descriptor from buildStructureColumnRows.
 * @param {number} idx - The row index in the structureRows array.
 * @param {Object} st - The relation state object.
 * @param {Array} structureRows - All structure row descriptors.
 * @param {Object} pendingChanges - Map of row index to pending change objects.
 * @param {function():void} reRender - Callback to trigger a full re-render.
 * @param {function():void} onPanelSave - Callback when the panel's Save button is clicked.
 * @param {function():void} onPanelCancel - Callback when the panel's Cancel button is clicked.
 * @returns {HTMLDivElement} The column editor element.
 */
/**
 * localStorage key holding the author's last-used calculated-column preview
 * selection (label column + chosen record), keyed per relation/column. This is
 * authoring convenience state only, so it lives in localStorage rather than the
 * relation's serialized rel_options (which would travel with the data/sync).
 */
const DV_PREVIEW_PREFS_KEY = 'relbuilder_dv_preview_v1';

/** Builds the per-(relation, column) key, using stable NAMES (not indexes). */
function dvPreviewPrefKey(st, colIdx) {
  const rel = (st && st.relation && st.relation.name) || (st && st.name) || '';
  const col = (st && st.columnNames && st.columnNames[colIdx]) || ('#' + colIdx);
  return rel + '\u0000' + col;
}

/** Reads the whole prefs map from localStorage, tolerant of unavailability. */
function readDvPreviewPrefs() {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(DV_PREVIEW_PREFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return (parsed && typeof parsed === 'object') ? parsed : {};
  } catch (_e) {
    return {};
  }
}

/** Returns the saved preview pref for this relation/column, or null. */
function getDvPreviewPref(st, colIdx) {
  const all = readDvPreviewPrefs();
  const v = all[dvPreviewPrefKey(st, colIdx)];
  return (v && typeof v === 'object') ? v : null;
}

/** Persists the preview pref for this relation/column (best-effort, no throw). */
function setDvPreviewPref(st, colIdx, pref) {
  try {
    if (typeof localStorage === 'undefined') return;
    const all = readDvPreviewPrefs();
    all[dvPreviewPrefKey(st, colIdx)] = pref;
    localStorage.setItem(DV_PREVIEW_PREFS_KEY, JSON.stringify(all));
  } catch (_e) {
    /* localStorage may be unavailable (private mode, SSR, tests) — ignore. */
  }
}

/** Index of the relation's id column (kind 'id'), or -1 if it has none. */
function dvIdColIdx(st) {
  return (st && Array.isArray(st.columnTypes)) ? st.columnTypes.findIndex(k => k === 'id') : -1;
}

/**
 * Builds the live-preview panel for a calculated (derived) column: a label, a
 * row selector (prev / 1-based number input / next + an "x of N" caption), and
 * an output slot that renders the computed value with the same cell renderer the
 * table uses.
 *
 * The selector lets the author step through the relation's rows; the engine
 * ({@link previewDerivedCell}) is 0-based while the number input shown to the
 * author is 1-based. prev/next clamp at the first/last row and disable at the
 * ends. When the relation has no rows the whole selector is hidden and the
 * output shows the empty-state hint.
 *
 * Extracted to module scope (from the renderColumnEditor closure) so the
 * row-selector navigation can be exercised in DOM-level tests; the caller passes
 * the working config object by reference so live edits to the formula are picked
 * up by the returned `runPreview`.
 *
 * @param {HTMLElement} parent - Container to append the preview panel to.
 * @param {Object} st - Relation state.
 * @param {number} colIdx - Column index of the derived attribute.
 * @param {Object} cfg - Working derived config (read live on every runPreview).
 * @returns {{ runPreview: function():void }} A handle whose runPreview re-renders
 *   the preview against the currently-selected row.
 */
export function buildDerivedPreviewRow(parent, st, colIdx, cfg) {
  const previewWrap = document.createElement('div');
  previewWrap.className = 'structure-dv-preview';
  const previewLbl = document.createElement('label');
  previewLbl.textContent = t('relation.structure.dv_preview');
  previewWrap.appendChild(previewLbl);

  // Row selector: prev / 1-based number input / next, plus an "x of N" label.
  let previewRowIdx = 0;
  const rowCount = () => (st && st.relation && Array.isArray(st.relation.items)) ? st.relation.items.length : 0;

  const rowNav = document.createElement('div');
  rowNav.className = 'structure-dv-preview-nav';
  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'structure-dv-preview-navbtn';
  prevBtn.textContent = '‹';
  prevBtn.title = t('relation.structure.dv_preview_prev');
  prevBtn.setAttribute('aria-label', t('relation.structure.dv_preview_prev'));
  const rowInput = document.createElement('input');
  rowInput.type = 'number';
  rowInput.min = '1';
  rowInput.className = 'structure-dv-preview-rowinput';
  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'structure-dv-preview-navbtn';
  nextBtn.textContent = '›';
  nextBtn.title = t('relation.structure.dv_preview_next');
  nextBtn.setAttribute('aria-label', t('relation.structure.dv_preview_next'));
  const rowOfLbl = document.createElement('span');
  rowOfLbl.className = 'structure-dv-preview-rowof';
  rowNav.appendChild(prevBtn);
  rowNav.appendChild(rowInput);
  rowNav.appendChild(nextBtn);
  rowNav.appendChild(rowOfLbl);
  previewWrap.appendChild(rowNav);

  // ---- Find a record by label -------------------------------------------
  // Picking a representative row by position is tedious in large tables, so
  // authors can also search for a record by one of its column values. A
  // "label column" dropdown chooses which column to search by; a search box
  // (backed by a datalist) lets them type/pick a record, which jumps the
  // preview to that row. Falls back to the number nav when the table has no
  // other column to label by, or is empty.
  const eligibleLabelCols = [];
  for (let c = 0; c < (st.columnNames || []).length; c++) {
    if (c === colIdx) continue;
    eligibleLabelCols.push(c);
  }

  let labelColIdx = eligibleLabelCols.length ? eligibleLabelCols[0] : -1;

  // ---- Restore the author's last-used selection -------------------------
  // Reopening the panel should land on the same label column and record the
  // author last validated against, rather than resetting to the first row.
  // We persist NAMES/ids (not indexes) so the restore survives column reorder
  // and row reordering; anything stale falls back to the defaults above.
  const idColIdx = dvIdColIdx(st);
  const savedPref = getDvPreviewPref(st, colIdx);
  if (savedPref) {
    if (savedPref.labelCol != null && Array.isArray(st.columnNames)) {
      const li = st.columnNames.indexOf(savedPref.labelCol);
      if (li >= 0 && li !== colIdx) labelColIdx = li;
    }
    const items = (st.relation && Array.isArray(st.relation.items)) ? st.relation.items : [];
    if (savedPref.recordId != null && idColIdx >= 0) {
      const ri = items.findIndex(r => r && String(r[idColIdx]) === String(savedPref.recordId));
      if (ri >= 0) previewRowIdx = ri;
    } else if (Number.isInteger(savedPref.recordIdx) && savedPref.recordIdx >= 0 && savedPref.recordIdx < items.length) {
      previewRowIdx = savedPref.recordIdx;
    }
  }

  // Saves the current label-column + record selection for next time. Stores the
  // record by its stable id when the relation has an id column, else by index.
  const persistPreviewPref = () => {
    const pref = {};
    if (labelColIdx >= 0 && Array.isArray(st.columnNames)) pref.labelCol = st.columnNames[labelColIdx];
    const items = (st.relation && Array.isArray(st.relation.items)) ? st.relation.items : [];
    const row = items[previewRowIdx];
    if (idColIdx >= 0 && row && row[idColIdx] != null) {
      pref.recordId = row[idColIdx];
    } else {
      pref.recordIdx = previewRowIdx;
    }
    setDvPreviewPref(st, colIdx, pref);
  };

  const searchWrap = document.createElement('div');
  searchWrap.className = 'structure-dv-preview-search';

  const labelColSelect = document.createElement('select');
  labelColSelect.className = 'structure-dv-preview-labelcol';
  labelColSelect.title = t('relation.structure.dv_preview_label_col');
  labelColSelect.setAttribute('aria-label', t('relation.structure.dv_preview_label_col'));
  eligibleLabelCols.forEach(c => {
    const opt = document.createElement('option');
    opt.value = String(c);
    // Prefer the column's friendly display name, but fall back to the raw column
    // name if the display-name helper isn't wired up (e.g. isolated unit tests).
    let display = '';
    try { display = getAttDisplayName(st, c); } catch (e) { display = ''; }
    opt.textContent = display || (st.columnNames && st.columnNames[c]) || ('#' + (c + 1));
    labelColSelect.appendChild(opt);
  });
  if (labelColIdx >= 0) labelColSelect.value = String(labelColIdx);

  const searchInput = document.createElement('input');
  searchInput.type = 'text';
  searchInput.className = 'structure-dv-preview-searchinput';
  searchInput.placeholder = t('relation.structure.dv_preview_find_ph');
  searchInput.setAttribute('aria-label', t('relation.structure.dv_preview_find'));
  const datalistId = 'dv-preview-records-' + colIdx + '-' + Math.random().toString(36).slice(2, 8);
  const datalist = document.createElement('datalist');
  datalist.id = datalistId;
  searchInput.setAttribute('list', datalistId);

  searchWrap.appendChild(labelColSelect);
  searchWrap.appendChild(searchInput);
  searchWrap.appendChild(datalist);
  previewWrap.appendChild(searchWrap);

  const previewOut = document.createElement('div');
  previewOut.className = 'structure-dv-preview-out';
  previewWrap.appendChild(previewOut);
  parent.appendChild(previewWrap);

  const formatPreviewValue = (v) => {
    if (v == null) return '∅';
    if (typeof v === 'object') {
      try { return JSON.stringify(v); } catch (e) { return String(v); }
    }
    return String(v);
  };

  // Reads the chosen label column's value for a row as a plain string.
  const labelTextFor = (rowIdx) => {
    if (labelColIdx < 0) return '';
    const row = (st.relation && st.relation.items) ? st.relation.items[rowIdx] : null;
    if (!row) return '';
    const v = row[labelColIdx];
    if (v == null) return '';
    if (typeof v === 'object') {
      try { return JSON.stringify(v); } catch (e) { return String(v); }
    }
    return String(v);
  };

  // Maps the exact datalist option text back to a row index, and the reverse,
  // so the search box can be kept in sync as the author navigates. Rebuilt
  // whenever the label column changes.
  let optionToIdx = new Map();
  let idxToOptText = [];
  const rebuildRecordOptions = () => {
    optionToIdx = new Map();
    idxToOptText = [];
    datalist.textContent = '';
    const total = rowCount();
    if (labelColIdx < 0 || total <= 0) {
      searchWrap.style.display = 'none';
      return;
    }
    searchWrap.style.display = '';
    for (let i = 0; i < total; i++) {
      let label = labelTextFor(i);
      if (label === '') label = tf('relation.structure.dv_preview_row', { current: i + 1, total });
      // Disambiguate duplicate labels by appending the row number so each
      // datalist entry maps to exactly one row.
      let optText = label;
      if (optionToIdx.has(optText)) optText = label + ' (#' + (i + 1) + ')';
      optionToIdx.set(optText, i);
      idxToOptText[i] = optText;
      const opt = document.createElement('option');
      opt.value = optText;
      datalist.appendChild(opt);
    }
  };

  // Reflects the current preview row in the search box (used after prev/next/
  // number navigation), without disturbing the datalist.
  const syncSearchField = () => {
    if (labelColIdx < 0) return;
    searchInput.value = idxToOptText[previewRowIdx] || '';
  };

  const syncRowNav = () => {
    const total = rowCount();
    if (total <= 0) {
      rowNav.style.display = 'none';
      return;
    }
    rowNav.style.display = '';
    if (previewRowIdx < 0) previewRowIdx = 0;
    if (previewRowIdx > total - 1) previewRowIdx = total - 1;
    rowInput.max = String(total);
    rowInput.value = String(previewRowIdx + 1);
    rowOfLbl.textContent = tf('relation.structure.dv_preview_row', { current: previewRowIdx + 1, total });
    prevBtn.disabled = previewRowIdx <= 0;
    nextBtn.disabled = previewRowIdx >= total - 1;
  };

  const runPreview = () => {
    syncRowNav();
    syncSearchField();
    // Remember the (now-clamped) selection so reopening the panel restores it.
    persistPreviewPref();
    previewOut.classList.remove('structure-dv-preview-error', 'structure-dv-preview-ok', 'structure-dv-preview-empty');
    let res;
    try {
      res = previewDerivedCell(st, colIdx, cfg, previewRowIdx);
    } catch (e) {
      res = { error: (e && e.message) ? e.message : String(e), empty: false, value: null };
    }
    if (res.empty) {
      previewOut.classList.add('structure-dv-preview-empty');
      previewOut.textContent = t('relation.structure.dv_preview_empty');
      return;
    }
    if (res.error) {
      previewOut.classList.add('structure-dv-preview-error');
      previewOut.textContent = tf('relation.structure.dv_preview_error', { msg: res.error });
      return;
    }
    previewOut.classList.add('structure-dv-preview-ok');
    // Render the computed value with the SAME cell renderer the table uses, so
    // the chosen presentation type and options (decimals, currency, boolean,
    // date, etc.) are reflected exactly as the column will display them.
    previewOut.textContent = '';
    try {
      const cellEl = createInputForType(res.type || 'string', res.value, res.rowIdx, colIdx, false, st, res.options);
      previewOut.appendChild(cellEl);
    } catch (e) {
      previewOut.textContent = tf('relation.structure.dv_preview_value', { value: formatPreviewValue(res.value) });
    }
  };

  prevBtn.addEventListener('click', () => { previewRowIdx -= 1; runPreview(); });
  nextBtn.addEventListener('click', () => { previewRowIdx += 1; runPreview(); });
  rowInput.addEventListener('input', () => {
    const n = parseInt(rowInput.value, 10);
    if (Number.isInteger(n)) { previewRowIdx = n - 1; runPreview(); }
  });

  // Switching the label column rebuilds the searchable record list.
  labelColSelect.addEventListener('change', () => {
    const c = parseInt(labelColSelect.value, 10);
    labelColIdx = Number.isInteger(c) ? c : -1;
    rebuildRecordOptions();
    syncSearchField();
    // The label column is part of the remembered selection, but switching it
    // doesn't change the computed value (no runPreview), so persist here.
    persistPreviewPref();
  });

  // Selecting/typing a record label jumps the preview to that row. We only
  // act on an exact match so partial typing doesn't move the preview around.
  const applySearch = () => {
    const idx = optionToIdx.get(searchInput.value);
    if (Number.isInteger(idx) && idx !== previewRowIdx) {
      previewRowIdx = idx;
      runPreview();
    }
  };
  searchInput.addEventListener('change', applySearch);
  searchInput.addEventListener('input', applySearch);

  rebuildRecordOptions();
  runPreview();

  return { runPreview };
}

/**
 * Builds the "Calculated column" (derived) section of the column editor:
 * the enable toggle, formula textarea (expression / function mode), example
 * snippets, live preview, presentation type/options, and dependency fields,
 * each with the inline error feedback that mirrors validateDerivedConfig().
 *
 * Extracted to module scope (from the renderColumnEditor closure) so the
 * live inline-validation behavior can be exercised in DOM-level tests. The
 * editor closure passes its `st` and its `makeSection` / `makeField` helpers
 * via `ctx`.
 *
 * @param {HTMLElement} parentEditor - Editor container to append the section to.
 * @param {Object} att - The (working) attribute definition for the column.
 * @param {number} attIdx - Column index.
 * @param {Object} pending - Pending-changes map keyed by column index.
 * @param {function():void} ensure - Ensures a pending-change slot for this column.
 * @param {function():void} rerender - Re-renders the editor.
 * @param {{st: Object, makeSection: function, makeField: function}} ctx - Editor-scope helpers.
 */
export function buildDerivedSectionImpl(parentEditor, att, attIdx, pending, ensure, rerender, ctx) {
  const { st, makeSection, makeField } = ctx;
    const canAuthor = canAuthorDerived();
    const isDerived = isDerivedAtt(att);

    parentEditor.appendChild(makeSection(t('relation.structure.sec_derived'), true, (body) => {
      // RBAC-denied: no authoring controls, just status.
      if (!canAuthor) {
        if (isDerived) {
          const badge = document.createElement('div');
          badge.className = 'structure-badge structure-badge-derived';
          badge.textContent = t('relation.structure.dv_is_derived');
          body.appendChild(badge);
        }
        const denied = document.createElement('div');
        denied.className = 'structure-section-hint';
        denied.textContent = t('relation.structure.dv_rbac_denied');
        body.appendChild(denied);
        return;
      }

      const note = document.createElement('div');
      note.className = 'structure-section-hint';
      note.textContent = t('relation.structure.dv_note');
      body.appendChild(note);

      // Enable / disable the calculated column (toggles the 'derived' kind).
      makeField(body, t('relation.structure.dv_enable'), 'checkbox', isDerived, (val) => {
        ensure();
        let kinds = Array.isArray(pending[attIdx].att.attribute_kind)
          ? pending[attIdx].att.attribute_kind.slice()
          : (Array.isArray(att.attribute_kind) ? att.attribute_kind.slice() : []);
        if (val) {
          kinds = ['derived'];
          if (!pending[attIdx].att.derived) {
            const existing = getDerivedConfig(att);
            pending[attIdx].att.derived = existing
              ? JSON.parse(JSON.stringify(existing))
              : JSON.parse(JSON.stringify(DEFAULT_DERIVED_CONFIG));
          }
        } else {
          const cfgNow = getDerivedConfig(att);
          kinds = kinds.filter(k => k !== 'derived');
          if (kinds.length === 0) {
            kinds = [getAttKindFromType((cfgNow && cfgNow.type) || 'string')];
          }
          pending[attIdx].att.derived = undefined;
        }
        pending[attIdx].att.attribute_kind = kinds;
        rerender();
      });

      if (!isDerived) return;

      // Working copy of the resolved config; persisted back on every change.
      const cfg = { ...DEFAULT_DERIVED_CONFIG, ...(getDerivedConfig(att) || {}) };
      const rawDeps = (cfg.dependencies && typeof cfg.dependencies === 'object') ? cfg.dependencies : {};
      cfg.dependencies = {
        atts: Array.isArray(rawDeps.atts) ? rawDeps.atts.slice() : [],
        relations: Array.isArray(rawDeps.relations) ? rawDeps.relations.slice() : []
      };
      cfg.options = (cfg.options && typeof cfg.options === 'object')
        ? JSON.parse(JSON.stringify(cfg.options))
        : {};

      const persist = () => {
        ensure();
        pending[attIdx].att.derived = {
          mode: cfg.mode,
          expression: cfg.expression || '',
          fn: cfg.fn || '',
          formula: cfg.formula || '',
          type: cfg.type || 'string',
          options: JSON.parse(JSON.stringify(cfg.options || {})),
          use_ui_state: !!cfg.use_ui_state,
          cache: !!cfg.cache,
          dependencies: {
            atts: cfg.dependencies.atts.slice(),
            relations: cfg.dependencies.relations.slice()
          }
        };
        // Keep the column flagged as derived even if attribute_kind wasn't touched.
        let kinds = Array.isArray(pending[attIdx].att.attribute_kind)
          ? pending[attIdx].att.attribute_kind
          : (Array.isArray(att.attribute_kind) ? att.attribute_kind.slice() : ['derived']);
        if (!kinds.includes('derived')) kinds = ['derived'];
        pending[attIdx].att.attribute_kind = kinds;
      };

      /** Builds a labelled multi-line textarea field; returns the textarea element. */
      const makeTextarea = (label, value, hint, onInput) => {
        const field = document.createElement('div');
        field.className = 'structure-field';
        const lbl = document.createElement('label');
        lbl.textContent = label;
        field.appendChild(lbl);
        const ta = document.createElement('textarea');
        ta.className = 'structure-json-textarea';
        ta.rows = 3;
        ta.value = value != null ? value : '';
        ta.addEventListener('input', () => onInput(ta.value));
        field.appendChild(ta);
        if (hint) {
          const h = document.createElement('div');
          h.className = 'structure-section-hint';
          h.textContent = hint;
          field.appendChild(h);
        }
        body.appendChild(field);
        return ta;
      };

      // Mode toggle: mathjs expression, JS function body, or spreadsheet formula.
      makeField(body, t('relation.structure.dv_mode'), 'select', [cfg.mode, ['expression', 'function', 'spreadsheet']], (val) => {
        cfg.mode = val;
        persist();
        rerender();
      });

      // The live preview panel, populated by runPreview() below. Declared here so
      // the formula textarea input handler can refresh it on every keystroke.
      let runPreview = () => {};
      // Inline validation (mirrors the save-time validateDerivedConfig checks),
      // assigned once the formula + dependency error slots exist below. Declared
      // here so the formula input handlers can call it on every keystroke.
      let validateInline = () => {};

      let formulaTa;
      if (cfg.mode === 'spreadsheet') {
        const scopeWarn = document.createElement('div');
        scopeWarn.className = 'structure-derived-scope-warning';
        scopeWarn.dataset.testid = 'text-structure-derived-scope';
        scopeWarn.textContent = t('relation.structure.dv_scope_warning');
        body.appendChild(scopeWarn);
        formulaTa = makeTextarea(t('relation.structure.dv_formula'), cfg.formula || '', t('relation.structure.dv_formula_hint'), (v) => {
          cfg.formula = lowerSameRowReferencesToAttributeKeys(v, st, { anchorRow: 1 });
          persist();
          runPreview();
          validateInline();
        });
      } else if (cfg.mode === 'function') {
        formulaTa = makeTextarea(t('relation.structure.dv_fn'), cfg.fn || '', t('relation.structure.dv_fn_hint'), (v) => {
          cfg.fn = v;
          persist();
          runPreview();
          validateInline();
        });
      } else {
        formulaTa = makeTextarea(t('relation.structure.dv_expr'), cfg.expression || '', t('relation.structure.dv_expr_hint'), (v) => {
          cfg.expression = v;
          persist();
          runPreview();
          validateInline();
        });
      }
      // Inline error slot for the formula textarea, placed right under it.
      const formulaErr = document.createElement('div');
      formulaErr.className = 'structure-json-error';
      formulaErr.style.display = 'none';
      formulaTa.insertAdjacentElement('afterend', formulaErr);

      // ---- Example snippets (copyable into the formula) -----------------------
      const EXAMPLES = {
        expression: [
          { code: 'price * quantity', descKey: 'relation.structure.dv_ex_mult' },
          { code: 'round(amount * 1.23, 2)', descKey: 'relation.structure.dv_ex_tax' },
          { code: 'name + " (" + code + ")"', descKey: 'relation.structure.dv_ex_concat' }
        ],
        function: [
          { code: 'return ctx.record.price * ctx.record.quantity;', descKey: 'relation.structure.dv_ex_fn_mult' },
          { code: 'const r = ctx.record;\nreturn r.quantity > 0 ? r.total / r.quantity : 0;', descKey: 'relation.structure.dv_ex_fn_cond' },
          { code: 'return ctx.records.length;', descKey: 'relation.structure.dv_ex_fn_count' }
        ],
        spreadsheet: [
          { code: '=A1*B1', descKey: 'relation.structure.dv_ex_ss_mult' },
          { code: '=SUM(A1:B1)', descKey: 'relation.structure.dv_ex_ss_sum' },
          { code: '=IF(B1<>0, A1/B1, 0)', descKey: 'relation.structure.dv_ex_ss_if' }
        ]
      };
      const exWrap = document.createElement('div');
      exWrap.className = 'structure-dv-examples';
      const exTitle = document.createElement('div');
      exTitle.className = 'structure-section-hint';
      exTitle.textContent = t('relation.structure.dv_examples');
      exWrap.appendChild(exTitle);
      (EXAMPLES[cfg.mode] || EXAMPLES.expression).forEach(ex => {
        const exRow = document.createElement('div');
        exRow.className = 'structure-dv-example';
        const codeEl = document.createElement('code');
        codeEl.className = 'structure-dv-example-code';
        codeEl.textContent = ex.code;
        codeEl.title = t(ex.descKey);
        exRow.appendChild(codeEl);
        const insertBtn = document.createElement('button');
        insertBtn.type = 'button';
        insertBtn.className = 'structure-dv-example-insert';
        insertBtn.textContent = t('relation.structure.dv_example_insert');
        insertBtn.addEventListener('click', () => {
          if (formulaTa) formulaTa.value = ex.code;
          if (cfg.mode === 'spreadsheet') cfg.formula = ex.code;
          else if (cfg.mode === 'function') cfg.fn = ex.code;
          else cfg.expression = ex.code;
          persist();
          runPreview();
          validateInline();
        });
        exRow.appendChild(insertBtn);
        const desc = document.createElement('div');
        desc.className = 'structure-dv-example-desc';
        desc.textContent = t(ex.descKey);
        exRow.appendChild(desc);
        exWrap.appendChild(exRow);
      });
      body.appendChild(exWrap);

      // ---- Live preview against a chosen row ----------------------------------
      // Built by the module-scope buildDerivedPreviewRow so the row-selector
      // navigation can be exercised in DOM-level tests. The returned runPreview
      // is wired into the outer `runPreview` so formula/type edits refresh it.
      runPreview = buildDerivedPreviewRow(body, st, attIdx, cfg).runPreview;

      // ---- Per-record overrides panel (spreadsheet mode) ----------------------
      if (cfg.mode === 'spreadsheet') {
        const colKey = (st && st.columnNames && st.columnNames[attIdx]) || '';
        const ovWrap = document.createElement('div');
        ovWrap.className = 'structure-dv-overrides';
        ovWrap.dataset.testid = 'panel-structure-derived-overrides';

        const renderOverridesPanel = () => {
          ovWrap.innerHTML = '';
          const entries = listDerivedRecordOverrides(cfg);
          const header = document.createElement('div');
          header.className = 'structure-dv-overrides-header';
          const title = document.createElement('strong');
          title.textContent = `${t('relation.structure.dv_overrides_title')} (${entries.length})`;
          header.appendChild(title);

          const actions = document.createElement('div');
          actions.className = 'structure-dv-overrides-actions';

          const copyBtn = document.createElement('button');
          copyBtn.type = 'button';
          copyBtn.dataset.testid = 'button-structure-overrides-copy';
          copyBtn.textContent = t('relation.structure.dv_overrides_copy');
          copyBtn.disabled = entries.length === 0;
          copyBtn.addEventListener('click', () => {
            const snap = copyDerivedOverrides(cfg);
            if (snap) {
              st._copiedDerivedOverrides = snap;
              showToast(t('relation.structure.dv_overrides_copied'), 'info');
              renderOverridesPanel();
            }
          });
          actions.appendChild(copyBtn);

          const restoreBtn = document.createElement('button');
          restoreBtn.type = 'button';
          restoreBtn.dataset.testid = 'button-structure-overrides-restore';
          restoreBtn.textContent = t('relation.structure.dv_overrides_restore');
          restoreBtn.disabled = !st._copiedDerivedOverrides;
          restoreBtn.addEventListener('click', () => {
            if (!st._copiedDerivedOverrides) return;
            restoreDerivedOverrides(cfg, st._copiedDerivedOverrides, colKey);
            persist();
            runPreview();
            showToast(t('relation.structure.dv_overrides_restored'), 'success');
            renderOverridesPanel();
          });
          actions.appendChild(restoreBtn);

          const cleanOrphansBtn = document.createElement('button');
          cleanOrphansBtn.type = 'button';
          cleanOrphansBtn.dataset.testid = 'button-structure-overrides-cleanup';
          cleanOrphansBtn.textContent = t('relation.structure.dv_overrides_cleanup');
          cleanOrphansBtn.disabled = entries.length === 0;
          cleanOrphansBtn.addEventListener('click', () => {
            const liveIds = new Set();
            const items = (st && st.relation && Array.isArray(st.relation.items)) ? st.relation.items : [];
            for (let i = 0; i < items.length; i++) {
              const id = getStableRecordIdForRow(st, i);
              if (id) liveIds.add(id);
            }
            const block = normalizeDerivedOverrides(cfg.options);
            let removed = 0;
            for (const recId of Object.keys(block.entries)) {
              if (!liveIds.has(recId)) {
                delete block.entries[recId];
                removed += 1;
              }
            }
            restoreDerivedOverrides(cfg, block, colKey);
            persist();
            runPreview();
            showToast(tf('relation.structure.dv_overrides_cleaned', { count: removed }), 'info');
            renderOverridesPanel();
          });
          actions.appendChild(cleanOrphansBtn);

          const clearAllBtn = document.createElement('button');
          clearAllBtn.type = 'button';
          clearAllBtn.dataset.testid = 'button-structure-overrides-clear-all';
          clearAllBtn.textContent = t('relation.structure.dv_overrides_clear_all');
          clearAllBtn.disabled = entries.length === 0;
          clearAllBtn.addEventListener('click', () => {
            const count = entries.length;
            restoreDerivedOverrides(cfg, null, colKey);
            persist();
            runPreview();
            showToast(tf('relation.structure.dv_overrides_cleaned', { count }), 'info');
            renderOverridesPanel();
          });
          actions.appendChild(clearAllBtn);

          header.appendChild(actions);
          ovWrap.appendChild(header);

          if (entries.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'structure-section-hint';
            empty.textContent = t('relation.structure.dv_overrides_empty');
            ovWrap.appendChild(empty);
          } else {
            entries.forEach((entry) => {
              const rowEl = document.createElement('div');
              rowEl.className = 'structure-dv-override-row';
              rowEl.dataset.recordId = entry.recordId;
              const info = document.createElement('span');
              info.textContent = `#${entry.recordId}: ${entry.formula}`;
              rowEl.appendChild(info);
              const rmBtn = document.createElement('button');
              rmBtn.type = 'button';
              rmBtn.dataset.testid = `button-structure-override-inherit-${entry.recordId}`;
              rmBtn.textContent = t('relation.structure.dv_overrides_inherit');
              rmBtn.addEventListener('click', () => {
                const block = normalizeDerivedOverrides(cfg.options);
                delete block.entries[entry.recordId];
                restoreDerivedOverrides(cfg, block, colKey);
                persist();
                runPreview();
                renderOverridesPanel();
              });
              rowEl.appendChild(rmBtn);
              ovWrap.appendChild(rowEl);
            });
          }
        };

        renderOverridesPanel();
        body.appendChild(ovWrap);
      }

      // Presentation type used to render the computed value.
      const presTypes = ['string', 'textarea', 'int', 'float', 'boolean', 'date', 'datetime', 'time', 'color', 'email', 'tel', 'url', 'html', 'select'];
      if (cfg.type && !presTypes.includes(cfg.type)) presTypes.unshift(cfg.type);
      makeField(body, t('relation.structure.dv_type'), 'select', [cfg.type || 'string', presTypes], (val) => {
        cfg.type = val;
        persist();
        runPreview();
      });

      // Presentation options (JSON), forwarded to the renderer.
      const optField = document.createElement('div');
      optField.className = 'structure-field';
      const optLbl = document.createElement('label');
      optLbl.textContent = t('relation.structure.dv_options');
      optField.appendChild(optLbl);
      const optTa = document.createElement('textarea');
      optTa.className = 'structure-json-textarea';
      optTa.rows = 2;
      optTa.value = (cfg.options && Object.keys(cfg.options).length) ? JSON.stringify(cfg.options, null, 2) : '';
      const optErr = document.createElement('div');
      optErr.className = 'structure-json-error';
      optErr.style.display = 'none';
      optTa.addEventListener('input', () => {
        if (optTa.value.trim() === '') {
          cfg.options = {};
          optTa.classList.remove('structure-json-invalid');
          optErr.style.display = 'none';
          persist();
          runPreview();
          return;
        }
        try {
          const parsed = JSON.parse(optTa.value);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            cfg.options = parsed;
            optTa.classList.remove('structure-json-invalid');
            optErr.style.display = 'none';
            persist();
            runPreview();
          } else {
            throw new Error('options must be an object');
          }
        } catch (e) {
          optTa.classList.add('structure-json-invalid');
          optErr.textContent = tf('relation.structure.json_error', { msg: e.message });
          optErr.style.display = '';
        }
      });
      optField.appendChild(optTa);
      optField.appendChild(optErr);
      body.appendChild(optField);

      // Expose live UI state on the context.
      makeField(body, t('relation.structure.dv_use_ui_state'), 'checkbox', cfg.use_ui_state, (val) => {
        cfg.use_ui_state = val;
        persist();
      });

      // Optional caching keyed by declared dependencies.
      makeField(body, t('relation.structure.dv_cache'), 'checkbox', cfg.cache, (val) => {
        cfg.cache = val;
        persist();
      });

      const depHint = document.createElement('div');
      depHint.className = 'structure-section-hint';
      depHint.textContent = t('relation.structure.dv_dep_hint');
      body.appendChild(depHint);

      // Dependency fields built manually (instead of makeField) so each can carry
      // its own inline error slot, flagging atts/relations that don't resolve.
      const makeDepField = (label, value, onInput) => {
        const field = document.createElement('div');
        field.className = 'structure-field';
        const lbl = document.createElement('label');
        lbl.textContent = label;
        field.appendChild(lbl);
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'structure-json-textarea';
        input.value = value != null ? value : '';
        input.addEventListener('input', () => onInput(input.value));
        field.appendChild(input);
        const err = document.createElement('div');
        err.className = 'structure-json-error';
        err.style.display = 'none';
        field.appendChild(err);
        body.appendChild(field);
        return { input, err };
      };

      const depAtt = makeDepField(t('relation.structure.dv_dep_atts'), cfg.dependencies.atts.join(', '), (val) => {
        cfg.dependencies.atts = String(val).split(',').map(s => s.trim()).filter(s => s !== '');
        persist();
        validateInline();
      });
      const depRel = makeDepField(t('relation.structure.dv_dep_relations'), cfg.dependencies.relations.join(', '), (val) => {
        cfg.dependencies.relations = String(val).split(',').map(s => s.trim()).filter(s => s !== '');
        persist();
        validateInline();
      });

      // Wire up inline validation now that every error slot exists. Mirrors the
      // save-time getDerivedSaveErrors mapping, but groups messages per field and
      // (like the JSON-options field) stays silent when the formula is simply empty.
      validateInline = () => {
        const colNames = Object.keys((st.relation && st.relation.columns) || {});
        const targetColName = (st.columnNames && st.columnNames[attIdx]) || colNames[attIdx];
        const fieldLabel = _deps.getAttDisplayName ? getAttDisplayName(st, attIdx) : targetColName;
        const res = validateDerivedConfig(cfg, {
          columnNames: colNames,
          st,
          targetColIdx: attIdx,
          targetColName,
          fieldLabel
        });
        const formulaMsgs = [];
        const depAttMsgs = [];
        const depRelMsgs = [];
        res.errors.forEach(e => {
          if (e.field === 'formula') {
            if (e.code !== 'empty' && e.message !== 'empty') formulaMsgs.push(formatSpreadsheetFormulaError(e));
          } else if (e.field === 'expression') {
            if (e.message !== 'empty') formulaMsgs.push(tf('relation.structure.dv_err_expr', { msg: e.message }));
          } else if (e.field === 'fn') {
            if (e.message !== 'empty') formulaMsgs.push(tf('relation.structure.dv_err_fn', { msg: e.message }));
          } else if (e.field === 'dep_att') {
            depAttMsgs.push(tf('relation.structure.dv_err_dep_att', { name: e.message }));
          } else if (e.field === 'dep_rel') {
            depRelMsgs.push(tf('relation.structure.dv_err_dep_rel', { name: e.message }));
          }
        });
        const applyErr = (el, errEl, msgs) => {
          if (msgs.length) {
            el.classList.add('structure-json-invalid');
            errEl.textContent = msgs.join('\n');
            errEl.style.display = '';
          } else {
            el.classList.remove('structure-json-invalid');
            errEl.style.display = 'none';
          }
        };
        applyErr(formulaTa, formulaErr, formulaMsgs);
        applyErr(depAtt.input, depAtt.err, depAttMsgs);
        applyErr(depRel.input, depRel.err, depRelMsgs);
      };
      validateInline();
    }));
}

/**
 * Builds the "Field Validations" section exposing the att.validations[] rule
 * descriptors (type + severity + per-type params). Extracted to module scope
 * (from the renderColumnEditor closure) so the rule-type-switch param carry-over
 * behavior can be exercised in DOM-level tests. ctx supplies the editor-scope
 * makeSection / makeField helpers.
 */
export function buildFieldValidationsSectionImpl(parentEditor, att, attIdx, pending, ensure, stRef, rowRef, ctx) {
  const { makeSection, makeField } = ctx;
  const ruleTypes = getSupportedRuleTypes();
  const severities = [SEVERITY.ERROR, SEVERITY.WARNING, SEVERITY.CORRECTION];
  const colNames = (stRef.columnNames || []).filter(cn => cn !== rowRef.name);
    const PARAM_DEFS = {
      required_if: [{ key: 'field', kind: 'col' }, { key: 'op', kind: 'text' }, { key: 'value', kind: 'text' }],
      length: [{ key: 'min', kind: 'number' }, { key: 'max', kind: 'number' }],
      range: [{ key: 'min', kind: 'number' }, { key: 'max', kind: 'number' }],
      regex: [{ key: 'pattern', kind: 'text' }, { key: 'flags', kind: 'text' }],
      compare_field: [{ key: 'field', kind: 'col' }, { key: 'op', kind: 'text' }],
      in_list: [{ key: 'values', kind: 'list' }],
      not_in_list: [{ key: 'values', kind: 'list' }],
      trim: [{ key: 'collapse', kind: 'checkbox' }]
    };
    const ruleTypeLabel = (rt) => {
      const k = 'relation.structure.fvt_' + rt;
      const tr = t(k);
      return tr === k ? rt : tr;
    };
    const sevLabel = (s) => t('relation.structure.fv_sev_' + s);

    parentEditor.appendChild(makeSection(t('relation.structure.sec_fieldval'), true, (body) => {
      let rules = Array.isArray(att?.validations) ? JSON.parse(JSON.stringify(att.validations)) : [];
      const listWrap = document.createElement('div');
      listWrap.className = 'structure-fv-list';
      body.appendChild(listWrap);

      const persist = () => {
        ensure();
        pending[attIdx].att.validations = rules.map(r => JSON.parse(JSON.stringify(r)));
      };

      const renderRules = () => {
        listWrap.innerHTML = '';
        if (rules.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'structure-fv-empty';
          empty.textContent = t('relation.structure.fv_empty');
          listWrap.appendChild(empty);
        }
        rules.forEach((rule, ri) => {
          const card = document.createElement('div');
          card.className = 'structure-fv-rule';

          const head = document.createElement('div');
          head.className = 'structure-fv-rule-head';

          const typeSel = document.createElement('select');
          typeSel.className = 'structure-fv-type';
          ruleTypes.forEach(rt => {
            const o = document.createElement('option');
            o.value = rt; o.textContent = ruleTypeLabel(rt);
            if (rt === rule.type) o.selected = true;
            typeSel.appendChild(o);
          });
          typeSel.addEventListener('change', () => {
            const rebuilt = { type: typeSel.value, severity: rule.severity || SEVERITY.ERROR };
            if (rule.message !== undefined) rebuilt.message = rule.message;
            const oldParams = PARAM_DEFS[rule.type] || [];
            const newParams = PARAM_DEFS[typeSel.value] || [];
            newParams.forEach(np => {
              const op = oldParams.find(o => o.key === np.key && o.kind === np.kind);
              if (op && rule[np.key] !== undefined) rebuilt[np.key] = rule[np.key];
            });
            rules[ri] = rebuilt;
            persist(); renderRules();
          });
          head.appendChild(typeSel);

          const sevSel = document.createElement('select');
          sevSel.className = 'structure-fv-severity';
          severities.forEach(s => {
            const o = document.createElement('option');
            o.value = s; o.textContent = sevLabel(s);
            if (s === (rule.severity || SEVERITY.ERROR)) o.selected = true;
            sevSel.appendChild(o);
          });
          sevSel.addEventListener('change', () => { rules[ri].severity = sevSel.value; persist(); });
          head.appendChild(sevSel);

          const del = document.createElement('button');
          del.type = 'button';
          del.className = 'structure-fv-del';
          del.textContent = '✕';
          del.addEventListener('click', () => { rules.splice(ri, 1); persist(); renderRules(); });
          head.appendChild(del);

          card.appendChild(head);

          const params = PARAM_DEFS[rule.type] || [];
          params.forEach(p => {
            const pField = document.createElement('div');
            pField.className = 'structure-field';
            const pLabel = document.createElement('label');
            pLabel.textContent = t('relation.structure.fv_' + p.key);
            pField.appendChild(pLabel);
            if (p.kind === 'checkbox') {
              const inp = document.createElement('input');
              inp.type = 'checkbox';
              inp.checked = !!rule[p.key];
              inp.addEventListener('change', () => { rules[ri][p.key] = inp.checked; persist(); });
              pField.appendChild(inp);
            } else if (p.kind === 'col') {
              const sel = document.createElement('select');
              const empt = document.createElement('option');
              empt.value = ''; empt.textContent = '—';
              sel.appendChild(empt);
              colNames.forEach(cn => {
                const o = document.createElement('option');
                o.value = cn; o.textContent = cn;
                if (cn === rule[p.key]) o.selected = true;
                sel.appendChild(o);
              });
              sel.addEventListener('change', () => { rules[ri][p.key] = sel.value || undefined; persist(); });
              pField.appendChild(sel);
            } else if (p.kind === 'list') {
              const inp = document.createElement('input');
              inp.type = 'text';
              inp.value = Array.isArray(rule[p.key]) ? rule[p.key].join(', ') : '';
              inp.addEventListener('input', () => {
                rules[ri][p.key] = inp.value.split(',').map(s => s.trim()).filter(s => s !== '');
                persist();
              });
              pField.appendChild(inp);
            } else {
              const inp = document.createElement('input');
              inp.type = p.kind === 'number' ? 'number' : 'text';
              if (p.kind === 'number') inp.step = 'any';
              inp.value = rule[p.key] !== undefined && rule[p.key] !== null ? rule[p.key] : '';
              inp.addEventListener('input', () => {
                if (p.kind === 'number') rules[ri][p.key] = inp.value === '' ? undefined : Number(inp.value);
                else rules[ri][p.key] = inp.value || undefined;
                persist();
              });
              pField.appendChild(inp);
            }
            card.appendChild(pField);
          });

          makeField(card, t('relation.structure.fv_message'), 'i18n', rule.message || {}, (val) => {
            rules[ri].message = val;
            persist();
          });

          listWrap.appendChild(card);
        });
      };

      renderRules();

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'structure-fv-add';
      addBtn.textContent = t('relation.structure.fv_add_rule');
      addBtn.addEventListener('click', () => {
        rules.push({ type: ruleTypes[0] || 'required', severity: SEVERITY.ERROR });
        persist(); renderRules();
      });
      body.appendChild(addBtn);
    }));
}

  export function renderColumnEditor(row, idx, st, structureRows, pendingChanges, reRender, onPanelSave, onPanelCancel) {
  const editor = document.createElement('div');
  editor.className = 'structure-att-editor';
  const isMobileEditor = window.innerWidth <= 480;

  const changes = pendingChanges[idx] || {};
  const currentKind = changes.kind || row.kind;
  const currentInternalType = resolveKindType(currentKind);
  const currentAtt = row.att ? { ...row.att, ...(changes.att || {}) } : null;
  const isAtt = row.isAtt || !!changes.convertToAtt;

  const title = document.createElement('div');
  title.style.cssText = 'font-weight:600;font-size:var(--text-base);margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;';
  title.innerHTML = '<span>' + escapeHtml(tf('relation.structure.col_title', { name: row.name })) + '</span>';

  if (isMobileEditor) {
    editor.appendChild(title);
    const mobileFields = document.createElement('div');
    mobileFields.className = 'structure-mobile-fields';

    /** @param {string} label - Field label text. @param {HTMLElement} inputEl - The input element to display. @returns {HTMLDivElement} A compact mobile field wrapper with label and input. */
    const makeMobileField = (label, inputEl) => {
      const wrap = document.createElement('div');
      wrap.className = 'structure-mobile-field';
      const lbl = document.createElement('label');
      lbl.textContent = label;
      wrap.appendChild(lbl);
      wrap.appendChild(inputEl);
      return wrap;
    };

    const orderInput = document.createElement('input');
    orderInput.type = 'number';
    orderInput.min = '0';
    orderInput.max = String(structureRows.length - 1);
    orderInput.value = changes.newOrder !== undefined ? changes.newOrder : row.order;
    orderInput.addEventListener('change', () => {
      if (!pendingChanges[idx]) pendingChanges[idx] = {};
      pendingChanges[idx].newOrder = parseInt(orderInput.value) || 0;
    });
    mobileFields.appendChild(makeMobileField(t('relation.structure.th_order') || '#', orderInput));

    editor.appendChild(mobileFields);
  }

  if (!isAtt) {
    const convertBtn = document.createElement('button');
    convertBtn.textContent = t('relation.misc.convert_att_object');
    convertBtn.className = 'structure-btn-apply';
    convertBtn.style.fontSize = '11px';
    convertBtn.addEventListener('click', () => {
      if (!pendingChanges[idx]) pendingChanges[idx] = {};
      pendingChanges[idx].convertToAtt = true;
      pendingChanges[idx].att = { ...DEFAULT_ATT, attribute_kind: [getAttKindFromType(row.kind)] };
      reRender();
    });
    title.appendChild(convertBtn);
  }
  editor.appendChild(title);

  /** @param {string} label - Section header text. @param {boolean} collapsed - Whether the section starts collapsed. @param {function(HTMLDivElement):void} buildBody - Callback to populate the section body. @returns {HTMLDivElement} A collapsible section with header toggle. */
  const makeSection = (label, collapsed, buildBody) => {
    const section = document.createElement('div');
    section.className = 'structure-section' + (collapsed ? ' collapsed' : '');
    const header = document.createElement('div');
    header.className = 'structure-section-header';
    header.innerHTML = '<span class="section-arrow">▼</span> ' + label;
    header.addEventListener('click', () => {
      section.classList.toggle('collapsed');
    });
    section.appendChild(header);
    const body = document.createElement('div');
    body.className = 'structure-section-body';
    buildBody(body);
    section.appendChild(body);
    return section;
  };

  /** @param {HTMLElement} parent - Container to append the field to. @param {string} label - Field label text. @param {string} type - Input type: 'checkbox', 'select', 'i18n', 'number', or 'text'. @param {*} value - Current value (for select: [currentVal, options[]]). @param {function(*):void} onInput - Callback on value change. @returns {HTMLDivElement} The field wrapper element. */
  const makeField = (parent, label, type, value, onInput) => {
    const field = document.createElement('div');
    field.className = 'structure-field';
    const lbl = document.createElement('label');
    lbl.textContent = label;
    field.appendChild(lbl);

    if (type === 'checkbox') {
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = !!value;
      input.addEventListener('change', () => onInput(input.checked));
      field.appendChild(input);
    } else if (type === 'select' && Array.isArray(value)) {
      const select = document.createElement('select');
      const currentVal = value[0];
      const options = value[1];
      options.forEach(opt => {
        const option = document.createElement('option');
        option.value = opt;
        option.textContent = opt;
        if (opt === currentVal) option.selected = true;
        select.appendChild(option);
      });
      select.addEventListener('change', () => onInput(select.value));
      field.appendChild(select);
    } else if (type === 'i18n') {
      const i18nLangs = ['pt', 'en', 'es', 'fr', 'it', 'de'];
      const i18nObj = (value && typeof value === 'object' && !Array.isArray(value)) ? value : (typeof value === 'string' && value ? { [window.currentLang || 'pt']: value } : {});
      const i18nContainer = document.createElement('div');
      i18nContainer.className = 'structure-i18n-container';
      i18nLangs.forEach(lang => {
        const row = document.createElement('div');
        row.className = 'structure-i18n-row';
        const langLabel = document.createElement('span');
        langLabel.className = 'structure-i18n-lang';
        langLabel.textContent = lang;
        row.appendChild(langLabel);
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'structure-i18n-input';
        input.value = i18nObj[lang] || '';
        input.placeholder = lang;
        input.addEventListener('input', () => {
          const updated = {};
          i18nContainer.querySelectorAll('.structure-i18n-row').forEach(r => {
            const lg = r.querySelector('.structure-i18n-lang').textContent;
            const v = r.querySelector('.structure-i18n-input').value;
            if (v) updated[lg] = v;
          });
          onInput(Object.keys(updated).length > 0 ? updated : undefined);
        });
        row.appendChild(input);
        i18nContainer.appendChild(row);
      });
      field.appendChild(i18nContainer);
    } else {
      const input = document.createElement('input');
      input.type = type === 'number' ? 'number' : 'text';
      if (type === 'number') input.step = 'any';
      input.value = value !== null && value !== undefined ? value : '';
      input.addEventListener('input', () => {
        if (type === 'number') {
          onInput(input.value === '' ? null : Number(input.value));
        } else {
          onInput(input.value);
        }
      });
      field.appendChild(input);
    }
    parent.appendChild(field);
    return field;
  };

  /**
   * Builds a guided, field-by-field editor for a bundle attribute's members,
   * replacing the raw-JSON textarea. Renders one row per member with inputs for
   * name, label, kind (leaf kinds only — container kinds are excluded), the
   * "omit label in composite" flag, and a "nested bundle" toggle. Toggling
   * "nested bundle" forces the member kind to 'bundle' and reveals a recursive
   * sub-member editor. Members can be added, removed, and reordered (up/down).
   *
   * The persisted shape matches what core renderers/editors consume
   * (`att.bundle.members = [{ name, label, attribute_kind, omit_label_in_composite, members? }]`),
   * i.e. the same shape the JSON editor produced.
   *
   * @param {HTMLElement} parent - Container to append the editor to
   * @param {Array} curVal - Current member descriptor list (att.bundle.members)
   * @param {function(Array):void} persist - Persists the new members array
   */

  /**
   * Builds the "Field Validations" section exposing the att.validations[] rule
   * descriptors (type + severity + per-type params). Reflects existing field
   * validation engine config; does not reimplement validation logic.
   */
  const buildFieldValidationsSection = (parentEditor, att, attIdx, pending, ensure, stRef, rowRef) => {
      buildFieldValidationsSectionImpl(parentEditor, att, attIdx, pending, ensure, stRef, rowRef, { makeSection, makeField });
    };
  
  /**
   * Builds the "DataPot (Epistemic Layer)" section exposing the boolean
   * datapot_* flags from DEFAULT_ATT. Reflects existing flags only.
   */
  const buildDataPotSection = (parentEditor, att, attIdx, pending, ensure) => {
    const flagDefs = [
      { flag: 'datapot_show_attribute_details', key: 'relation.structure.dp_show_details' },
      { flag: 'datapot_temporal', key: 'relation.structure.dp_temporal' },
      { flag: 'datapot_objective', key: 'relation.structure.dp_objective' },
      { flag: 'datapot_subjective', key: 'relation.structure.dp_subjective' },
      { flag: 'datapot_subjective_fuzzy_belief', key: 'relation.structure.dp_fuzzy' },
      { flag: 'datapot_subjective_justified', key: 'relation.structure.dp_justified' },
      { flag: 'datapot_subjective_justified_fuzzy_belief', key: 'relation.structure.dp_justified_fuzzy' }
    ];
    parentEditor.appendChild(makeSection(t('relation.structure.sec_datapot'), true, (body) => {
      const hint = document.createElement('div');
      hint.className = 'structure-section-hint';
      hint.textContent = t('relation.structure.dp_hint');
      body.appendChild(hint);
      flagDefs.forEach(def => {
        makeField(body, t(def.key), 'checkbox', att?.[def.flag] || false, (val) => {
          ensure();
          pending[attIdx].att[def.flag] = val;
        });
      });
    }));
  };

  /**
   * Builds the "Multi-Kind Variants" section, editing the attribute_kind[] array.
   * 2+ kinds make the attribute multi-kind. Reflects existing multi-kind shape.
   */
  const buildMultiKindSection = (parentEditor, att, attIdx, pending, ensure, rerender) => {
    if (!att) return;
    const variantOptions = getStructureKindOptions('variants');
    parentEditor.appendChild(makeSection(t('relation.structure.sec_multikind'), true, (body) => {
      let kinds = Array.isArray(att.attribute_kind) ? att.attribute_kind.slice() : [];

      const intro = document.createElement('div');
      intro.className = 'structure-section-hint';
      intro.textContent = t('relation.structure.mk_intro');
      body.appendChild(intro);

      if (isMultiKind(att)) {
        const badge = document.createElement('div');
        badge.className = 'structure-badge structure-badge-multikind';
        badge.textContent = t('relation.structure.mk_is_multi');
        body.appendChild(badge);
        const active = document.createElement('div');
        active.className = 'structure-section-hint';
        const activeKind = getActiveKind(att) || '';
        active.textContent = t('relation.structure.mk_active') + ': ' + (activeKind ? translateKind(activeKind) : '');
        body.appendChild(active);
      }

      const listWrap = document.createElement('div');
      listWrap.className = 'structure-mk-list';
      body.appendChild(listWrap);

      const persist = () => {
        ensure();
        pending[attIdx].att.attribute_kind = kinds.slice();
      };

      const renderKinds = () => {
        listWrap.innerHTML = '';
        kinds.forEach((k, ki) => {
          const chip = document.createElement('span');
          chip.className = 'structure-mk-chip';
          chip.dataset.kind = k;
          chip.textContent = translateKind(k);
          const del = document.createElement('button');
          del.type = 'button';
          del.textContent = '✕';
          del.addEventListener('click', () => {
            if (kinds.length <= 1) return;
            kinds.splice(ki, 1); persist(); renderKinds();
          });
          chip.appendChild(del);
          listWrap.appendChild(chip);
        });
      };
      renderKinds();

      const addRow = document.createElement('div');
      addRow.className = 'structure-field';
      const addSel = document.createElement('select');
      addSel.setAttribute('data-kind-context', 'variants');
      variantOptions.forEach(opt => {
        const o = document.createElement('option');
        o.value = opt.id;
        o.textContent = opt.label;
        o.dataset.internalType = opt.internalType;
        addSel.appendChild(o);
      });
      addRow.appendChild(addSel);
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'structure-mk-add';
      addBtn.textContent = t('relation.structure.mk_add');
      addBtn.addEventListener('click', () => {
        const k = addSel.value;
        if (k && !kinds.includes(k)) { kinds.push(k); persist(); renderKinds(); }
      });
      addRow.appendChild(addBtn);
      body.appendChild(addRow);
    }));
  };

  /**
   * Builds the "Derived / Calculated" section. This is the self-serve authoring UI
   * for the derived-field engine (core/derived.js): it round-trips the full
   * att.derived config (mode, expression/fn, presentation type/options, use_ui_state,
   * cache and declared dependencies) and toggles the 'derived' attribute_kind.
   *
   * Authoring is a client-side code-execution vector, so every editing control is
   * hidden when canAuthorDerived() (RBAC feature/derived_authoring/create) returns
   * false; in that case only a read-only status note is shown.
   */
  const buildDerivedSection = (parentEditor, att, attIdx, pending, ensure, rerender) =>
    buildDerivedSectionImpl(parentEditor, att, attIdx, pending, ensure, rerender, { st, makeSection, makeField });

  /**
   * Builds the "Integrity" section, running checkRelationIntegrity and showing
   * the issues that mention this column. Reflects existing integrity checks.
   */
  const buildIntegritySection = (parentEditor, stRef, rowRef) => {
    parentEditor.appendChild(makeSection(t('relation.structure.sec_integrity'), true, (body) => {
      const renderResults = () => {
        let report;
        try { report = checkRelationIntegrity(stRef.relation); }
        catch (e) { report = { issues: [], warnings: [], info: [] }; }
        const all = []
          .concat((report.issues || []).map(x => ({ ...x, sev: 'error' })))
          .concat((report.warnings || []).map(x => ({ ...x, sev: 'warning' })))
          .concat((report.info || []).map(x => ({ ...x, sev: 'info' })));
        const colName = rowRef.name;
        const mine = all.filter(x => x && typeof x.msg === 'string' && x.msg.indexOf('"' + colName + '"') !== -1);
        const existing = body.querySelector('.structure-integrity-results');
        if (existing) existing.remove();
        const wrap = document.createElement('div');
        wrap.className = 'structure-integrity-results';
        if (mine.length === 0) {
          const ok = document.createElement('div');
          ok.className = 'structure-section-hint';
          ok.textContent = t('relation.structure.integrity_none');
          wrap.appendChild(ok);
        } else {
          mine.forEach(item => {
            const line = document.createElement('div');
            line.className = 'structure-integrity-item structure-integrity-' + item.sev;
            line.textContent = item.msg;
            wrap.appendChild(line);
          });
        }
        body.appendChild(wrap);
      };
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'structure-integrity-btn';
      btn.textContent = t('relation.structure.integrity_check_btn');
      btn.addEventListener('click', renderResults);
      body.appendChild(btn);
      renderResults();
    }));
  };

  /** Ensures pendingChanges[idx] and pendingChanges[idx].att exist, initializing them as empty objects if absent. */
  const ensureChanges = () => {
    if (!pendingChanges[idx]) pendingChanges[idx] = {};
    if (!pendingChanges[idx].att) pendingChanges[idx].att = {};
  };

  editor.appendChild(makeSection(t('relation.structure.sec_general'), false, (body) => {
    makeField(body, t('relation.structure.fld_name_readonly'), 'text', row.name, () => {});
    body.querySelector('.structure-field:last-child input').disabled = true;

    const kindField = document.createElement('div');
    kindField.className = 'structure-field structure-field-kind';
    const kindLbl = document.createElement('label');
    kindLbl.textContent = t('relation.structure.fld_kind');
    kindField.appendChild(kindLbl);
    const detailKindControl = buildKindSelect(currentKind, (val) => {
      if (val === row.originalKind) {
        if (pendingChanges[idx]) {
          delete pendingChanges[idx].kind;
          if (Object.keys(pendingChanges[idx]).length === 0) delete pendingChanges[idx];
        }
      } else {
        if (!pendingChanges[idx]) pendingChanges[idx] = {};
        pendingChanges[idx].kind = val;
      }
      reRender();
    }, { context: 'detail' });
    kindField.appendChild(detailKindControl);
    body.appendChild(kindField);

    if (isAtt) {
      const kindKey = changes.kind || getActiveKind(currentAtt) || currentKind || '';
      makeField(body, t('relation.structure.fld_display_name'), 'i18n', currentAtt?.name || {}, (val) => {
        ensureChanges();
        pendingChanges[idx].att.name = val;
      });
      makeField(body, t('relation.structure.fld_short_name'), 'i18n', currentAtt?.short_name || {}, (val) => {
        ensureChanges();
        pendingChanges[idx].att.short_name = val;
      });
      makeField(body, t('relation.structure.fld_description'), 'i18n', currentAtt?.description || {}, (val) => {
        ensureChanges();
        pendingChanges[idx].att.description = val;
      });
      makeField(body, t('relation.structure.fld_multiple'), 'checkbox', currentAtt?.multiple || false, (val) => {
        ensureChanges();
        pendingChanges[idx].att.multiple = val;
      });
      makeField(body, t('relation.structure.fld_readonly'), 'checkbox', currentAtt?.readonly || false, (val) => {
        ensureChanges();
        pendingChanges[idx].att.readonly = val;
      });
      makeField(body, t('relation.structure.fld_interface_width'), 'select', [currentAtt?.interface_width || '', ['', 'tiny', 'short', 'doubleshort', 'long']], (val) => {
        ensureChanges();
        pendingChanges[idx].att.interface_width = val || undefined;
      });
      makeField(body, t('relation.structure.unique_in_relation') || 'Unique in Relation', 'checkbox', currentAtt?.unique_in_relation || false, (val) => {
        ensureChanges();
        pendingChanges[idx].att.unique_in_relation = val;
      });
      makeField(body, t('relation.structure.unique_in_multiple') || 'Unique in Multiple', 'checkbox', currentAtt?.unique_in_multiple || false, (val) => {
        ensureChanges();
        pendingChanges[idx].att.unique_in_multiple = val;
      });
      makeField(body, t('relation.structure.validation_regex') || 'Validation Regex', 'text', currentAtt?.validation_regex || '', (val) => {
        ensureChanges();
        pendingChanges[idx].att.validation_regex = val || null;
      });

      const groupColumnNames = st.columnNames.filter((cn, ci) => {
        var ca = st.columnAtts[ci];
        if (!ca || typeof ca !== 'object' || !Array.isArray(ca.attribute_kind)) return false;
        var ak = getActiveKind(ca);
        return isContainerKind(ak) && cn !== row.name;
      });
      var inGroupOptions = ['', ...groupColumnNames];
      makeField(body, t('relation.att.in_group') || 'In Group', 'select', [currentAtt?.in_group || '', inGroupOptions], (val) => {
        ensureChanges();
        pendingChanges[idx].att.in_group = val || '';
        resolveGroupDynamicItems(st);
      });

      if (kindKey === 'group' || kindKey === 'tabsheet' || kindKey === 'accordion') {
        var dynamicItems = currentAtt?.[kindKey]?.dynamic_items || [];
        var diField = document.createElement('div');
        diField.className = 'structure-field';
        var diLabel = document.createElement('label');
        diLabel.textContent = t('relation.' + kindKey + '.dynamic_items') || t('relation.group.dynamic_items') || 'Grouped Attributes';
        diField.appendChild(diLabel);
        var diValue = document.createElement('span');
        diValue.style.cssText = 'font-size:var(--text-base);color:var(--text-muted);';
        diValue.textContent = dynamicItems.length > 0 ? dynamicItems.join(', ') : (t('relation.' + kindKey + '.empty') || t('relation.group.empty') || 'No attributes in this group');
        diField.appendChild(diValue);
        body.appendChild(diField);
      }

      if (kindKey === 'bundle') {
        var bundleMembers = (currentAtt?.bundle && Array.isArray(currentAtt.bundle.members)) ? currentAtt.bundle.members : [];
        var bmField = document.createElement('div');
        bmField.className = 'structure-field';
        var bmLabel = document.createElement('label');
        bmLabel.textContent = t('relation.structure.bundle_members');
        bmField.appendChild(bmLabel);
        var bmValue = document.createElement('span');
        bmValue.style.cssText = 'font-size:var(--text-base);color:var(--text-muted);';
        var bmNames = bundleMembers.map(function(m) {
          if (typeof m === 'string') return m;
          return (m && (m.name || m.key || m.label)) || '?';
        });
        bmValue.textContent = bmNames.length > 0 ? bmNames.join(', ') : t('relation.structure.no_members');
        bmField.appendChild(bmValue);
        body.appendChild(bmField);
      }

      const isCollection = currentAtt?.multiple === true || /^multi_/.test(kindKey) || ['set', 'bag', 'tuple', 'multi'].indexOf(kindKey) !== -1;
      if (isCollection) {
        const elemOptions = ['', 'string', 'int', 'float', 'boolean', 'date', 'datetime', 'time', 'select', 'color', 'email', 'url', 'tel'];
        makeField(body, t('relation.structure.element_kind'), 'select', [currentAtt?.element_kind || '', elemOptions], (val) => {
          ensureChanges();
          pendingChanges[idx].att.element_kind = val || undefined;
        });
      }
    }
  }));

  if (isAtt) {
    const kindKey = changes.kind || getActiveKind(currentAtt) || currentKind || '';
    const kindSubObj = currentAtt?.[kindKey];
    const KIND_FIELD_DEFS = {
      number: [
        { key: 'group', label: 'Group', type: 'select', options: ['N', 'N0', 'Z', 'Z+', 'Z-', 'Z0+', 'Z0-', 'Q', 'Q+', 'Q-', 'Q0+', 'Q0-', 'R', 'R+', 'R-', 'R0+', 'R0-', 'C'] },
        { key: 'min', label: 'Min', type: 'number' },
        { key: 'max', label: 'Max', type: 'number' },
        { key: 'step', label: 'Step', type: 'number' },
        { key: 'decimal_units', label: 'Decimal Units', type: 'number' },
        { key: 'continuous', label: 'Continuous', type: 'tristate' },
        { key: 'autoincrement', label: 'Autoincrement', type: 'checkbox' },
        { key: 'show_thousands_separator', label: 'Thousands Separator', type: 'checkbox' },
        { key: 'show_spin_buttons', label: 'Spin Buttons', type: 'checkbox' },
        { key: 'associated_error', label: 'Associated Error', type: 'text' }
      ],
      range: [
        { key: 'min', label: 'Min', type: 'number' },
        { key: 'max', label: 'Max', type: 'number' },
        { key: 'step', label: 'Step', type: 'number' }
      ],
      date: [
        { key: 'calendar_s', label: 'Calendars', type: 'json' }
      ],
      pointer: [
        { key: 'entity', label: 'Entity', type: 'text' },
        { key: 'display_atts', label: 'Display Atts', type: 'json' }
      ],
      lookup: [
        { key: 'path', label: 'Path', type: 'text' },
        { key: 'editable', label: 'Editable', type: 'checkbox' },
        { key: 'eligibility', label: 'Eligibility Rules', type: 'lookup_eligibility' }
      ],
      select: [
        { key: 'options', label: 'Options', type: 'json' }
      ],
      fid: [
        { key: 'segments', label: 'Segments', type: 'json' },
        { key: 'scope', label: 'Scope', type: 'text' }
      ],
      code: [
        { key: 'language', label: 'Language', type: 'select', options: ['javascript', 'python'] },
        { key: 'function_name', label: 'Function Name', type: 'text' },
        { key: 'parameters', label: 'Parameters', type: 'text' },
        { key: 'return_type', label: 'Return Type', type: 'text' }
      ],
      group: [
        { key: 'orientation', label: 'Orientation', type: 'select', options: ['horizontal', 'vertical'] }
      ],
      tabsheet: [
        { key: 'position', label: 'Tab Position', type: 'select', options: ['top', 'left'] }
      ],
      accordion: [
        { key: 'collapsed', label: 'Collapsed', type: 'checkbox' }
      ],
      bundle: [
        { key: 'orientation', label: 'Orientation', type: 'select', options: ['horizontal', 'vertical'] },
        { key: 'layout', label: 'Layout', type: 'select', options: ['inline', 'stacked'] },
        { key: 'members', label: 'Members', type: 'bundle_members' }
      ]
    };

    const fieldDefs = KIND_FIELD_DEFS[kindKey];
    if (fieldDefs && fieldDefs.length > 0) {
      editor.appendChild(makeSection(tf('relation.structure.sec_kind_props', { kind: translateKind(kindKey) }), false, (body) => {
        const subData = kindSubObj || {};
        const ensureKindChanges = () => {
          ensureChanges();
          if (!pendingChanges[idx].att[kindKey]) {
            pendingChanges[idx].att[kindKey] = { ...subData };
          }
        };
        // Set by the lookup_eligibility editor; called when the lookup "Path"
        // field changes so the target-filter column dropdowns refresh live.
        let refreshLookupFilters = null;
        fieldDefs.forEach(def => {
          const curVal = subData[def.key];
          if (def.type === 'select') {
            const allOpts = ['', ...(def.options || [])];
            makeField(body, def.label, 'select', [curVal || '', allOpts], (val) => {
              ensureKindChanges();
              pendingChanges[idx].att[kindKey][def.key] = val || null;
            });
          } else if (def.type === 'checkbox') {
            makeField(body, def.label, 'checkbox', !!curVal, (val) => {
              ensureKindChanges();
              pendingChanges[idx].att[kindKey][def.key] = val;
            });
          } else if (def.type === 'number') {
            makeField(body, def.label, 'number', curVal != null ? curVal : '', (val) => {
              ensureKindChanges();
              pendingChanges[idx].att[kindKey][def.key] = val;
            });
          } else if (def.type === 'tristate') {
            makeField(body, def.label, 'select', [curVal === null || curVal === undefined ? '' : String(curVal), ['', 'true', 'false']], (val) => {
              ensureKindChanges();
              pendingChanges[idx].att[kindKey][def.key] = val === '' ? null : val === 'true';
            });
          } else if (def.type === 'lookup_eligibility') {
            refreshLookupFilters = buildLookupEligibilityEditor(body, curVal, st, () => {
              const p = pendingChanges[idx]?.att?.lookup;
              return (p && typeof p.path === 'string') ? p.path : (subData.path || '');
            }, (elig) => {
              ensureKindChanges();
              pendingChanges[idx].att[kindKey][def.key] = elig;
            });
          } else if (def.type === 'bundle_members') {
            buildBundleMembersEditor(body, curVal, (mem) => {
              ensureKindChanges();
              pendingChanges[idx].att[kindKey][def.key] = mem;
            });
          } else if (def.type === 'json') {
            const jsonField = document.createElement('div');
            jsonField.className = 'structure-field';
            const jLbl = document.createElement('label');
            jLbl.textContent = def.label;
            jsonField.appendChild(jLbl);
            const textarea = document.createElement('textarea');
            textarea.className = 'structure-json-textarea';
            textarea.rows = 4;
            textarea.value = curVal != null ? JSON.stringify(curVal, null, 2) : '';
            const jsonErr = document.createElement('div');
            jsonErr.className = 'structure-json-error';
            jsonErr.style.display = 'none';
            textarea.addEventListener('input', () => {
              ensureKindChanges();
              if (textarea.value.trim() === '') {
                pendingChanges[idx].att[kindKey][def.key] = null;
                textarea.classList.remove('structure-json-invalid');
                jsonErr.style.display = 'none';
                return;
              }
              try {
                pendingChanges[idx].att[kindKey][def.key] = JSON.parse(textarea.value);
                textarea.classList.remove('structure-json-invalid');
                jsonErr.style.display = 'none';
              } catch (e) {
                textarea.classList.add('structure-json-invalid');
                jsonErr.textContent = tf('relation.structure.json_error', { msg: e.message });
                jsonErr.style.display = '';
              }
            });
            jsonField.appendChild(textarea);
            jsonField.appendChild(jsonErr);
            body.appendChild(jsonField);
          } else {
            makeField(body, def.label, 'text', curVal != null ? String(curVal) : '', (val) => {
              ensureKindChanges();
              pendingChanges[idx].att[kindKey][def.key] = val || null;
              if (kindKey === 'lookup' && def.key === 'path' && typeof refreshLookupFilters === 'function') {
                refreshLookupFilters();
              }
            });
          }
        });
      }));
    }

    if (DEMO_DISTRIBUTION_KINDS.has(currentInternalType)) {
      editor.appendChild(makeSection(t('relation.structure.sec_demo_dist'), true, (body) => {
        const hint = document.createElement('div');
        hint.className = 'structure-section-hint';
        hint.textContent = t('relation.structure.demo_dist_hint');
        body.appendChild(hint);

        const content = document.createElement('div');
        content.className = 'structure-demo-dist';
        body.appendChild(content);

        const renderContent = () => {
          content.innerHTML = '';
          const pendingHas = pendingChanges[idx] && pendingChanges[idx].att &&
            Object.prototype.hasOwnProperty.call(pendingChanges[idx].att, 'demo_data_distributions');
          const dists = pendingHas
            ? pendingChanges[idx].att.demo_data_distributions
            : (currentAtt ? currentAtt.demo_data_distributions : null);
          const presets = Array.isArray(dists) ? dists : [];

          const numCfg = (currentAtt && currentAtt.number) || {};

          // Editable distribution-rows mix, sharing its UI with the "Generate
          // data" dialog. Edits stage onto pendingChanges and persist via the
          // normal structure save path (applyAllStructureChanges).
          let distEditor;
          distEditor = createDistributionRowsEditor({
            distNames: getDistributionNames(),
            presets,
            numberMin: numCfg.min != null ? numCfg.min : null,
            numberMax: numCfg.max != null ? numCfg.max : null,
            getDistributionParams,
            getDistributionRangeWarning,
            t,
            tf,
            onChange: () => {
              ensureChanges();
              const out = distEditor.getDistributions();
              pendingChanges[idx].att.demo_data_distributions = out.length > 0 ? out : null;
            }
          });
          distEditor.element.style.paddingLeft = '0';
          content.appendChild(distEditor.element);

          const clearBtn = document.createElement('button');
          clearBtn.type = 'button';
          clearBtn.className = 'structure-demo-dist-clear';
          clearBtn.textContent = t('relation.structure.demo_dist_clear');
          clearBtn.addEventListener('click', () => {
            ensureChanges();
            pendingChanges[idx].att.demo_data_distributions = null;
            renderContent();
          });
          content.appendChild(clearBtn);
        };

        renderContent();
      }));
    }

    editor.appendChild(makeSection(t('relation.structure.sec_visibility'), true, (body) => {
      const visFlags = [
        'visible', 'visible_in_view', 'visible_in_edit', 'visible_in_new',
        'visible_in_delete', 'visible_in_copy', 'visible_in_advanced_search',
        'visible_in_multi_view', 'visible_in_multi_edit', 'visible_in_multi_delete',
        'visible_in_multi_copy', 'visible_in_export_csv', 'visible_in_export_excel',
        'visible_in_export_xml', 'visible_in_export_pdf'
      ];
      visFlags.forEach(flag => {
        const val = currentAtt?.[flag] !== undefined ? currentAtt[flag] : true;
        makeField(body, flag.replace('visible_in_', '').replace('visible', 'visible (global)'), 'checkbox', val, (v) => {
          ensureChanges();
          pendingChanges[idx].att[flag] = v;
        });
      });
    }));

    editor.appendChild(makeSection(t('relation.structure.sec_validation'), true, (body) => {
      makeField(body, t('relation.structure.fld_mandatory'), 'checkbox', currentAtt?.mandatory || false, (val) => {
        ensureChanges();
        pendingChanges[idx].att.mandatory = val;
      });
      makeField(body, t('relation.structure.fld_recommended'), 'checkbox', isAttributeRecommended(currentAtt), (val) => {
        ensureChanges();
        pendingChanges[idx].att.recommended = val;
      });
      makeField(body, t('relation.structure.fld_min_length'), 'number', currentAtt?.length_min || '', (val) => {
        ensureChanges();
        pendingChanges[idx].att.length_min = val;
      });
      makeField(body, t('relation.structure.fld_max_length'), 'number', currentAtt?.length_max || '', (val) => {
        ensureChanges();
        pendingChanges[idx].att.length_max = val;
      });
    }));

    buildFieldValidationsSection(editor, currentAtt, idx, pendingChanges, ensureChanges, st, row);

    buildDataPotSection(editor, currentAtt, idx, pendingChanges, ensureChanges);

    buildMultiKindSection(editor, currentAtt, idx, pendingChanges, ensureChanges, reRender);

    buildDerivedSection(editor, currentAtt, idx, pendingChanges, ensureChanges, reRender);

    editor.appendChild(makeSection(t('relation.structure.sec_display'), true, (body) => {
      makeField(body, t('relation.structure.fld_prefix'), 'text', currentAtt?.prefix || '', (val) => {
        ensureChanges();
        pendingChanges[idx].att.prefix = val;
      });
      makeField(body, t('relation.structure.fld_suffix'), 'text', currentAtt?.suffix || '', (val) => {
        ensureChanges();
        pendingChanges[idx].att.suffix = val;
      });
      makeField(body, t('relation.structure.fld_label_prefix'), 'text', currentAtt?.label_prefix || '', (val) => {
        ensureChanges();
        pendingChanges[idx].att.label_prefix = val;
      });
      makeField(body, t('relation.structure.fld_label_suffix'), 'text', currentAtt?.label_suffix || '', (val) => {
        ensureChanges();
        pendingChanges[idx].att.label_suffix = val;
      });
      makeField(body, t('relation.structure.fld_show_label'), 'checkbox', currentAtt?.show_label !== false, (val) => {
        ensureChanges();
        pendingChanges[idx].att.show_label = val;
      });
      makeField(body, t('relation.structure.fld_omit_label_in_composite'), 'checkbox', currentAtt?.omit_label_in_composite === true, (val) => {
        ensureChanges();
        pendingChanges[idx].att.omit_label_in_composite = val;
      });
      makeField(body, t('relation.structure.fld_display_orientation'), 'select', [currentAtt?.display_orientation || '', ['', 'horizontal', 'vertical']], (val) => {
        ensureChanges();
        pendingChanges[idx].att.display_orientation = val || undefined;
      });
    }));

    buildIntegritySection(editor, st, row);

    // ---- Conditional Visibility (ShowHide) + SetValue ----
    const allColumnNames = st.columnNames.slice();

    /**
     * Returns the pickable value options for a column, or null when the column is
     * open-ended (free text). Covers select/radio (inline or external source),
     * boolean (true/false), and lookup (distinct values present in the data).
     * @param {string} colName - Column name.
     * @returns {Array<{value:string,label:string}>|null}
     */
    const getValueOptionsForColumn = (colName) =>
      getValueOptionsForColumnImpl(st, colName, {
        getAtt,
        isLookupAtt: isLookupAttDep,
        t
      });

    // Thin alias over the module-level implementation; supplies the editor's
    // column metadata (names + per-column value options) as ctx so the value
    // control switching can be unit-tested in isolation.
    const buildConditionListEditor = (parent, conditions, onChange) =>
      buildConditionListEditorImpl(parent, conditions, onChange, { allColumnNames, getValueOptionsForColumn });

    editor.appendChild(makeSection(t('relation.conditional.showhide_section') || 'Conditional Visibility', true, (body) => {
      const sh = (currentAtt && currentAtt.showhide && typeof currentAtt.showhide === 'object') ? currentAtt.showhide : null;
      const state = {
        is_show: sh ? sh.is_show !== false : true,
        conditions_and: sh && Array.isArray(sh.conditions_and) ? sh.conditions_and.slice() : [],
        conditions_or: sh && Array.isArray(sh.conditions_or) ? sh.conditions_or.slice() : []
      };

      const commit = () => {
        ensureChanges();
        const hasConds = state.conditions_and.length > 0 || state.conditions_or.length > 0;
        if (!hasConds && state.is_show === true) {
          pendingChanges[idx].att.showhide = undefined;
        } else {
          pendingChanges[idx].att.showhide = {
            is_show: state.is_show,
            conditions_and: state.conditions_and,
            conditions_or: state.conditions_or
          };
        }
      };

      makeField(body, t('relation.conditional.is_show') || 'Is Show (starts hidden, shows when met)', 'checkbox', state.is_show, (val) => {
        state.is_show = val;
        commit();
      });

      const andLabel = document.createElement('div');
      andLabel.style.cssText = 'font-size:var(--text-sm);font-weight:600;margin:6px 0 2px;';
      andLabel.textContent = t('relation.conditional.conditions_and') || 'Conditions (AND — all must match)';
      body.appendChild(andLabel);
      buildConditionListEditor(body, state.conditions_and, (arr) => { state.conditions_and = arr; commit(); });

      const orLabel = document.createElement('div');
      orLabel.style.cssText = 'font-size:var(--text-sm);font-weight:600;margin:8px 0 2px;';
      orLabel.textContent = t('relation.conditional.conditions_or') || 'Conditions (OR — any must match)';
      body.appendChild(orLabel);
      buildConditionListEditor(body, state.conditions_or, (arr) => { state.conditions_or = arr; commit(); });
    }));

    buildSetValueSectionImpl(editor, currentAtt, idx, pendingChanges, ensureChanges, { allColumnNames, getValueOptionsForColumn, makeSection });

    const kindSpecificKinds = ['select', 'radio', 'range', 'pointer', 'association'];
    if (currentKind === 'association' || kindSpecificKinds.includes(currentInternalType)) {
      editor.appendChild(makeSection('Kind-specific (' + translateKind(currentKind) + ')', false, (body) => {
        body.style.display = 'flex';
        body.style.flexDirection = 'column';
        body.style.gap = '8px';

        if (currentInternalType === 'select' || currentInternalType === 'radio') {
          const currentSrc = currentAtt?.options_source || null;
          const srcToggleDiv = document.createElement('div');
          srcToggleDiv.style.cssText = 'display:flex;gap:12px;align-items:center;margin-bottom:6px;';
          const srcLabelInline = document.createElement('label');
          srcLabelInline.style.cssText = 'font-size:var(--text-sm);display:flex;align-items:center;gap:4px;cursor:pointer;';
          const srcRadioInline = document.createElement('input');
          srcRadioInline.type = 'radio';
          srcRadioInline.name = 'opts_source_' + idx;
          srcRadioInline.checked = !currentSrc;
          srcLabelInline.appendChild(srcRadioInline);
          srcLabelInline.appendChild(document.createTextNode(t('relation.options_source.inline') || 'Inline options'));
          const srcLabelExt = document.createElement('label');
          srcLabelExt.style.cssText = 'font-size:var(--text-sm);display:flex;align-items:center;gap:4px;cursor:pointer;';
          const srcRadioExt = document.createElement('input');
          srcRadioExt.type = 'radio';
          srcRadioExt.name = 'opts_source_' + idx;
          srcRadioExt.checked = !!currentSrc;
          srcLabelExt.appendChild(srcRadioExt);
          srcLabelExt.appendChild(document.createTextNode(t('relation.options_source.external') || 'External source'));
          srcToggleDiv.appendChild(srcLabelInline);
          srcToggleDiv.appendChild(srcLabelExt);
          body.appendChild(srcToggleDiv);

          const srcConfigDiv = document.createElement('div');
          srcConfigDiv.style.cssText = 'display:' + (currentSrc ? 'flex' : 'none') + ';flex-direction:column;gap:4px;padding:4px 0;';
          const srcEntitySelect = document.createElement('select');
          srcEntitySelect.style.cssText = 'font-size:var(--text-base);padding:2px 6px;';
          ['text_options', 'color_options'].forEach(ent => {
            const o = document.createElement('option');
            o.value = ent;
            o.textContent = ent === 'text_options' ? 'TextOptions' : 'ColorOptions';
            if (currentSrc?.entity === ent) o.selected = true;
            srcEntitySelect.appendChild(o);
          });
          const srcNameInput = document.createElement('input');
          srcNameInput.type = 'text';
          srcNameInput.placeholder = t('relation.options_source.name') || 'Option set name';
          srcNameInput.value = currentSrc?.name || '';
          srcNameInput.style.cssText = 'font-size:var(--text-base);padding:2px 6px;';
          const srcEntityLabel = document.createElement('label');
          srcEntityLabel.style.cssText = 'font-size:var(--text-sm);';
          srcEntityLabel.textContent = t('relation.options_source.entity') || 'Source type';
          srcEntityLabel.appendChild(srcEntitySelect);
          const srcNameLabel = document.createElement('label');
          srcNameLabel.style.cssText = 'font-size:var(--text-sm);';
          srcNameLabel.textContent = t('relation.options_source.name') || 'Option set name';
          srcNameLabel.appendChild(srcNameInput);
          srcConfigDiv.appendChild(srcEntityLabel);
          srcConfigDiv.appendChild(srcNameLabel);
          body.appendChild(srcConfigDiv);

          const inlineWrap = document.createElement('div');
          inlineWrap.style.display = currentSrc ? 'none' : '';

          const commitSource = () => {
            ensureChanges();
            if (srcRadioExt.checked) {
              pendingChanges[idx].att.options_source = { entity: srcEntitySelect.value, name: srcNameInput.value };
              srcConfigDiv.style.display = 'flex';
              inlineWrap.style.display = 'none';
            } else {
              pendingChanges[idx].att.options_source = null;
              srcConfigDiv.style.display = 'none';
              inlineWrap.style.display = '';
            }
          };
          srcRadioInline.addEventListener('change', commitSource);
          srcRadioExt.addEventListener('change', commitSource);
          srcEntitySelect.addEventListener('change', commitSource);
          srcNameInput.addEventListener('input', commitSource);

          const optLabel = document.createElement('label');
          optLabel.textContent = t('relation.misc.options_key_label');
          optLabel.style.cssText = 'font-size:var(--text-sm);color:var(--muted-foreground,#888);font-weight:500;';
          inlineWrap.appendChild(optLabel);

          const currentOptions = currentAtt?.options || {};
          const i18nLangs = ['pt', 'en', 'es', 'fr', 'it', 'de'];

          /** @param {Object|Array} opts - Options in any supported format (array of strings, array of {key,label}, or {key: value} object). @returns {Array<{key:string, items:Array<{key:string, i18n:Object}>}>} Normalized options structure for the editor. */
          function normalizeOptions(opts) {
            const defLang = window.currentLang || 'pt';
            if (Array.isArray(opts)) {
              return opts.map(o => {
                if (typeof o === 'string') return { key: o, items: [{ key: o, i18n: { [defLang]: o } }] };
                if (o.key && o.items) return o;
                if (o.key && o.label) {
                  const i18n = typeof o.label === 'object' ? o.label : { [defLang]: String(o.label) };
                  return { key: o.key, items: [{ key: o.key, i18n }] };
                }
                return { key: String(o), items: [{ key: String(o), i18n: { [defLang]: String(o) } }] };
              });
            }
            return Object.entries(opts).map(([k, v]) => {
              if (Array.isArray(v)) {
                const items = v.map(item => {
                  if (typeof item === 'object' && item !== null) {
                    const entries = Object.entries(item);
                    if (entries.length === 1) {
                      const itemVal = entries[0][1];
                      const i18n = typeof itemVal === 'object' && itemVal !== null ? itemVal : { [defLang]: String(itemVal) };
                      return { key: entries[0][0], i18n };
                    }
                    return { key: JSON.stringify(item), i18n: {} };
                  }
                  return { key: String(item), i18n: { [defLang]: String(item) } };
                });
                return { key: k, items };
              }
              if (typeof v === 'object' && v !== null) {
                return { key: k, items: [{ key: k, i18n: v }] };
              }
              return { key: k, items: [{ key: k, i18n: { [defLang]: String(v) } }] };
            });
          }

          /** @param {Array<{key:string, items:Array<{key:string, i18n:Object}>}>} optEntries - Normalized options entries. @returns {Object} Options in the stored format: {key: [{itemKey: {lang: label}}]}. */
          function serializeOptions(optEntries) {
            const result = {};
            optEntries.forEach(entry => {
              if (!entry.key) return;
              result[entry.key] = entry.items.map(item => {
                const obj = {};
                obj[item.key || entry.key] = { ...item.i18n };
                return obj;
              });
            });
            return result;
          }

          const optEntries = normalizeOptions(currentOptions);

          /** @param {Array<{key:string, items:Array<{key:string, i18n:Object}>}>} entries - Normalized options entries. @returns {HTMLDivElement} Interactive options editor DOM with add/remove entry/item controls and i18n inputs. */
          function buildOptionsEditor(entries) {
            const container = document.createElement('div');
            container.className = 'structure-options-entries';

            entries.forEach((entry, eIdx) => {
              const entryDiv = document.createElement('div');
              entryDiv.className = 'structure-options-entry';

              const entryHeader = document.createElement('div');
              entryHeader.className = 'structure-options-entry-header';
              const keyInput = document.createElement('input');
              keyInput.type = 'text';
              keyInput.className = 'structure-options-key-input';
              keyInput.placeholder = t('relation.assoc.key_placeholder');
              keyInput.value = entry.key || '';
              keyInput.addEventListener('input', () => {
                entries[eIdx].key = keyInput.value;
                commitOptions();
              });
              entryHeader.appendChild(keyInput);

              const addItemBtn = document.createElement('button');
              addItemBtn.type = 'button';
              addItemBtn.className = 'structure-btn-apply';
              addItemBtn.style.cssText = 'font-size:var(--text-xs);padding:1px 6px;';
              addItemBtn.textContent = '+';
              addItemBtn.title = t('relation.structure.options_add_item');
              addItemBtn.addEventListener('click', () => {
                entries[eIdx].items.push({ key: '', i18n: {} });
                rebuildEditor();
                commitOptions();
              });
              entryHeader.appendChild(addItemBtn);

              const removeEntryBtn = document.createElement('button');
              removeEntryBtn.type = 'button';
              removeEntryBtn.className = 'multi-input-remove';
              removeEntryBtn.innerHTML = '✕';
              removeEntryBtn.title = t('relation.multi.remove');
              removeEntryBtn.addEventListener('click', () => {
                entries.splice(eIdx, 1);
                rebuildEditor();
                commitOptions();
              });
              entryHeader.appendChild(removeEntryBtn);
              entryDiv.appendChild(entryHeader);

              entry.items.forEach((item, iIdx) => {
                const itemDiv = document.createElement('div');
                itemDiv.className = 'structure-options-item';

                const itemKeyInput = document.createElement('input');
                itemKeyInput.type = 'text';
                itemKeyInput.className = 'structure-options-item-key';
                itemKeyInput.placeholder = t('relation.structure.options_item_key');
                itemKeyInput.value = item.key || '';
                itemKeyInput.addEventListener('input', () => {
                  entries[eIdx].items[iIdx].key = itemKeyInput.value;
                  commitOptions();
                });
                itemDiv.appendChild(itemKeyInput);

                const i18nContainer = document.createElement('div');
                i18nContainer.className = 'structure-i18n-container';
                i18nLangs.forEach(lang => {
                  const langRow = document.createElement('div');
                  langRow.className = 'structure-i18n-row';
                  const langLabel = document.createElement('span');
                  langLabel.className = 'structure-i18n-lang';
                  langLabel.textContent = lang;
                  langRow.appendChild(langLabel);
                  const langInput = document.createElement('input');
                  langInput.type = 'text';
                  langInput.className = 'structure-i18n-input';
                  langInput.value = item.i18n?.[lang] || '';
                  langInput.placeholder = lang;
                  langInput.addEventListener('input', () => {
                    if (!entries[eIdx].items[iIdx].i18n) entries[eIdx].items[iIdx].i18n = {};
                    entries[eIdx].items[iIdx].i18n[lang] = langInput.value;
                    commitOptions();
                  });
                  langRow.appendChild(langInput);
                  i18nContainer.appendChild(langRow);
                });
                itemDiv.appendChild(i18nContainer);

                if (entry.items.length > 1) {
                  const removeItemBtn = document.createElement('button');
                  removeItemBtn.type = 'button';
                  removeItemBtn.className = 'multi-input-remove';
                  removeItemBtn.style.cssText = 'align-self:flex-start;margin-top:2px;';
                  removeItemBtn.innerHTML = '✕';
                  removeItemBtn.title = t('relation.multi.remove');
                  removeItemBtn.addEventListener('click', () => {
                    entries[eIdx].items.splice(iIdx, 1);
                    rebuildEditor();
                    commitOptions();
                  });
                  itemDiv.appendChild(removeItemBtn);
                }
                entryDiv.appendChild(itemDiv);
              });

              container.appendChild(entryDiv);
            });

            const addEntryBtn = document.createElement('button');
            addEntryBtn.type = 'button';
            addEntryBtn.className = 'structure-btn-apply';
            addEntryBtn.style.cssText = 'font-size:var(--text-sm);margin-top:4px;padding:2px 10px;align-self:flex-start;';
            addEntryBtn.textContent = '+ ' + t('relation.structure.options_add_entry');
            addEntryBtn.addEventListener('click', () => {
              entries.push({ key: '', items: [{ key: '', i18n: {} }] });
              rebuildEditor();
              commitOptions();
            });
            container.appendChild(addEntryBtn);

            return container;
          }

          let editorContainer = buildOptionsEditor(optEntries);
          inlineWrap.appendChild(editorContainer);

          /** Replaces the current options editor DOM with a freshly built one reflecting the current entries state. */
          function rebuildEditor() {
            const newEditor = buildOptionsEditor(optEntries);
            editorContainer.replaceWith(newEditor);
            editorContainer = newEditor;
          }

          /** Serializes the current options entries and writes them to pendingChanges[idx].att.options. */
          function commitOptions() {
            ensureChanges();
            pendingChanges[idx].att.options = serializeOptions(optEntries);
          }

          const colName = row.name;
          const externalOpts = st.options?.[colName];
          if (externalOpts && typeof externalOpts === 'object' && Object.keys(externalOpts).length > 0 && (!currentAtt?.options || Object.keys(currentAtt.options).length === 0)) {
            const migrateInfo = document.createElement('div');
            migrateInfo.style.cssText = 'font-size:var(--text-sm);color:var(--warning-foreground, #b58900);background:var(--warning-bg, #fff8e1);padding:6px 8px;border-radius:4px;margin-top:4px;';
            migrateInfo.textContent = tf('relation.misc.options_migrate_warning', { col: colName });
            const migrateBtn = document.createElement('button');
            migrateBtn.textContent = t('relation.misc.options_migrate_btn');
            migrateBtn.className = 'structure-btn-apply';
            migrateBtn.style.cssText = 'font-size:var(--text-sm);margin-left:8px;padding:2px 8px;';
            migrateBtn.addEventListener('click', () => {
              ensureChanges();
              pendingChanges[idx].att.options = { ...externalOpts };
              reRender();
            });
            migrateInfo.appendChild(migrateBtn);
            inlineWrap.appendChild(migrateInfo);
          }
          body.appendChild(inlineWrap);
        }

        if (currentKind === 'range') {
          makeField(body, 'Min', 'number', currentAtt?.range?.min ?? 0, (val) => {
            ensureChanges();
            if (!pendingChanges[idx].att.range) pendingChanges[idx].att.range = { ...(currentAtt?.range || {}) };
            pendingChanges[idx].att.range.min = val;
          });
          makeField(body, 'Max', 'number', currentAtt?.range?.max ?? 100, (val) => {
            ensureChanges();
            if (!pendingChanges[idx].att.range) pendingChanges[idx].att.range = { ...(currentAtt?.range || {}) };
            pendingChanges[idx].att.range.max = val;
          });
        }

        if (currentKind === 'pointer') {
          const pc = currentAtt?.pointer || {};
          const targetInfo = document.createElement('div');
          targetInfo.style.cssText = 'font-size:var(--text-sm);color:var(--muted-foreground,#888);';
          targetInfo.textContent = t('relation.assoc.targets') + (pc.targets ? pc.targets.map(t => t.target_entity).join(', ') : 'none');
          body.appendChild(targetInfo);

          makeField(body, t('relation.association.allow_new') || 'Allow New', 'checkbox', pc.allow_new || false, (val) => {
            ensureChanges();
            if (!pendingChanges[idx].att.pointer) pendingChanges[idx].att.pointer = { ...pc };
            pendingChanges[idx].att.pointer.allow_new = val;
          });
          makeField(body, t('relation.association.allow_new_fast') || 'Allow New Fast', 'checkbox', pc.allow_new_fast || false, (val) => {
            ensureChanges();
            if (!pendingChanges[idx].att.pointer) pendingChanges[idx].att.pointer = { ...pc };
            pendingChanges[idx].att.pointer.allow_new_fast = val;
          });

          const ptrFiltersInfo = document.createElement('div');
          ptrFiltersInfo.style.cssText = 'font-size:var(--text-sm);color:var(--muted-foreground,#888);margin-top:4px;';
          const ptrFilterCount = pc.filters ? Object.keys(pc.filters).length : 0;
          ptrFiltersInfo.textContent = (t('relation.association.filters') || 'Selection Filters') + ': ' + ptrFilterCount;
          body.appendChild(ptrFiltersInfo);

          const ptrFiltersTextarea = document.createElement('textarea');
          ptrFiltersTextarea.style.cssText = 'width:100%;height:60px;font-size:var(--text-sm);font-family:var(--font-mono);resize:vertical;';
          ptrFiltersTextarea.value = ptrFilterCount > 0 ? JSON.stringify(pc.filters, null, 2) : '';
          ptrFiltersTextarea.placeholder = '{"column_name": {"type": "values", "values": [...]}}';
          ptrFiltersTextarea.addEventListener('change', () => {
            ensureChanges();
            if (!pendingChanges[idx].att.pointer) pendingChanges[idx].att.pointer = { ...pc };
            try {
              pendingChanges[idx].att.pointer.filters = ptrFiltersTextarea.value.trim() ? JSON.parse(ptrFiltersTextarea.value) : {};
            } catch(e) {
              pendingChanges[idx].att.pointer.filters = pc.filters || {};
            }
          });
          body.appendChild(ptrFiltersTextarea);
        }

        if (currentKind === 'association') {
          const ac = currentAtt?.association || {};
          const assocInfo = document.createElement('div');
          assocInfo.style.cssText = 'font-size:var(--text-sm);color:var(--muted-foreground,#888);';
          assocInfo.textContent = t('relation.assoc.counterparts') + (ac.counterparts ? ac.counterparts.join(', ') : 'none');
          body.appendChild(assocInfo);

          makeField(body, t('relation.association.allow_new') || 'Allow New', 'checkbox', ac.allow_new || false, (val) => {
            ensureChanges();
            if (!pendingChanges[idx].att.association) pendingChanges[idx].att.association = { ...ac };
            pendingChanges[idx].att.association.allow_new = val;
          });
          makeField(body, t('relation.association.allow_new_fast') || 'Allow New Fast', 'checkbox', ac.allow_new_fast || false, (val) => {
            ensureChanges();
            if (!pendingChanges[idx].att.association) pendingChanges[idx].att.association = { ...ac };
            pendingChanges[idx].att.association.allow_new_fast = val;
          });

          const assocFiltersInfo = document.createElement('div');
          assocFiltersInfo.style.cssText = 'font-size:var(--text-sm);color:var(--muted-foreground,#888);margin-top:4px;';
          const assocFilterCount = ac.filters ? Object.keys(ac.filters).length : 0;
          assocFiltersInfo.textContent = (t('relation.association.filters') || 'Selection Filters') + ': ' + assocFilterCount;
          body.appendChild(assocFiltersInfo);

          const assocFiltersTextarea = document.createElement('textarea');
          assocFiltersTextarea.style.cssText = 'width:100%;height:60px;font-size:var(--text-sm);font-family:var(--font-mono);resize:vertical;';
          assocFiltersTextarea.value = assocFilterCount > 0 ? JSON.stringify(ac.filters, null, 2) : '';
          assocFiltersTextarea.placeholder = '{"column_name": {"type": "values", "values": [...]}}';
          assocFiltersTextarea.addEventListener('change', () => {
            ensureChanges();
            if (!pendingChanges[idx].att.association) pendingChanges[idx].att.association = { ...ac };
            try {
              pendingChanges[idx].att.association.filters = assocFiltersTextarea.value.trim() ? JSON.parse(assocFiltersTextarea.value) : {};
            } catch(e) {
              pendingChanges[idx].att.association.filters = ac.filters || {};
            }
          });
          body.appendChild(assocFiltersTextarea);
        }
      }));
    }
  }

  const kindChanged = pendingChanges[idx]?.kind && pendingChanges[idx].kind !== row.originalKind;

  if (kindChanged) {
    const convInfo = canConvertKind(row.originalKind, pendingChanges[idx].kind);
    const infoDiv = document.createElement('div');
    infoDiv.style.cssText = 'margin-top:8px;padding:6px 10px;border-radius:4px;font-size:var(--text-base);';
    if (!convInfo.possible) {
      infoDiv.className = 'structure-conversion-info impossible';
      infoDiv.textContent = tf('relation.misc.conversion_not_possible', {from: row.originalKind, to: pendingChanges[idx].kind});
    } else if (!convInfo.lossless) {
      infoDiv.className = 'structure-conversion-info lossy';
      infoDiv.textContent = tf('relation.misc.conversion_lose_precision', {from: row.originalKind, to: pendingChanges[idx].kind});
    } else {
      infoDiv.className = 'structure-conversion-info lossless';
      infoDiv.textContent = tf('relation.misc.conversion_lossless', {from: row.originalKind, to: pendingChanges[idx].kind});
    }
    editor.appendChild(infoDiv);
  }

  const panelActions = document.createElement('div');
  panelActions.className = 'structure-att-panel-actions';

  const panelSaveBtn = document.createElement('button');
  panelSaveBtn.className = 'structure-btn-apply';
  panelSaveBtn.innerHTML = '✓ ' + t('relation.structure.panel_save');
  panelSaveBtn.addEventListener('click', () => {
    if (typeof onPanelSave === 'function') onPanelSave();
  });

  const panelCancelBtn = document.createElement('button');
  panelCancelBtn.className = 'structure-btn-cancel';
  panelCancelBtn.innerHTML = '✗ ' + t('relation.structure.panel_cancel');
  panelCancelBtn.addEventListener('click', () => {
    if (typeof onPanelCancel === 'function') onPanelCancel();
  });

  panelActions.appendChild(panelSaveBtn);
  panelActions.appendChild(panelCancelBtn);
  editor.appendChild(panelActions);

  return editor;
}

/**
 * Applies a single column's pending changes to the relation state.
 * Handles the following change types in order:
 * 1. Kind change: converts all item values via convertValueForKindChange and updates
 *    the column definition (att object's attribute_kind or simple type string).
 * 2. Convert to att: wraps a simple column type into a full att object with DEFAULT_ATT.
 * 3. Att property changes: merges pending att properties into the existing att object.
 * 4. Display name / short name changes: updates att.name and att.short_name.
 * 5. Multiple flag change: sets att.multiple (promotes to att object if needed).
 * 6. Column rename: rebuilds the columns object with the new key, preserving order,
 *    and renames the key in all item rows.
 *
 * Note: Column rename does not update references from other columns (e.g., in_group,
 * pointer targets, association counterparts) — those must be updated separately.
 *
 * @param {number} idx - The row index (used for context, not directly for column lookup).
 * @param {Object} row - The structure row descriptor (provides row.name, row.originalKind).
 * @param {Object} st - The relation state object to mutate.
 * @param {Object} changes - The pending changes object for this row.
 */
export function applySingleStructureChange(idx, row, st, changes) {
  if (!changes) return;

  const colName = row.name;

  if (changes.kind && changes.kind !== row.originalKind) {
    const newKind = changes.kind;
    const oldKind = row.originalKind;
    const oldInternalType = resolveKindType(oldKind);
    const newInternalType = resolveKindType(newKind);

    if (oldInternalType !== newInternalType) {
      st.relation.items.forEach(item => {
        const key = Array.isArray(item) ? idx : colName;
        if (item[key] !== undefined) {
          item[key] = convertValueForKindChange(item[key], oldInternalType, newInternalType);
        }
      });
    }

    if (st.relation.columns[colName]) {
      if (isAttObject(st.relation.columns[colName])) {
        st.relation.columns[colName].attribute_kind = [newKind];
        if (st.relation.columns[colName]._active_kind !== undefined) {
          st.relation.columns[colName]._active_kind = newKind;
        }
      } else {
        st.relation.columns[colName] = newKind;
      }
    }
  }

  if (changes.convertToAtt) {
    const currentType = changes.kind || row.originalKind;
    const newAtt = { ...DEFAULT_ATT, attribute_kind: [getAttKindFromType(currentType)] };
    if (changes.att) Object.assign(newAtt, changes.att);
    st.relation.columns[colName] = newAtt;
  } else if (changes.att && isAttObject(st.relation.columns[colName])) {
    Object.assign(st.relation.columns[colName], changes.att);
  }

  if (changes.newDisplayName !== undefined && isAttObject(st.relation.columns[colName])) {
    st.relation.columns[colName].name = changes.newDisplayName;
  }
  if (changes.newShortName !== undefined && isAttObject(st.relation.columns[colName])) {
    st.relation.columns[colName].short_name = changes.newShortName;
  }
  if (changes.newMultiple !== undefined) {
    if (!isAttObject(st.relation.columns[colName])) {
      const currentType = changes.kind || row.originalKind;
      st.relation.columns[colName] = { ...DEFAULT_ATT, attribute_kind: [getAttKindFromType(currentType)] };
    }
    st.relation.columns[colName].multiple = changes.newMultiple;
  }

  if (changes.newName && changes.newName !== colName) {
    const newName = changes.newName.trim();
    if (newName && !st.relation.columns[newName]) {
      const newColumns = {};
      for (const [k, v] of Object.entries(st.relation.columns)) {
        if (k === colName) newColumns[newName] = v;
        else newColumns[k] = v;
      }
      st.relation.columns = newColumns;
      st.relation.items.forEach(item => {
        if (colName in item) {
          item[newName] = item[colName];
          delete item[colName];
        }
      });
    }
  }
}

/**
 * Maps validateDerivedConfig() failures for a single attribute into
 * human-readable, localized save-error messages. Returns an empty array when
 * the att is not a derived/calculated column or when its config is valid.
 *
 * Extracted to module scope (out of the structure editor closure) so the
 * save-time gate that blocks broken calculated columns can be exercised in
 * unit tests without standing up the full editor DOM.
 *
 * @param {Object} att - The attribute config the pending change would write.
 * @param {string[]} columnNames - Sibling column names used to resolve declared att dependencies.
 * @returns {string[]} Localized error messages (empty when valid / not derived).
 */
export function getDerivedSaveErrorsFor(att, columnNames, st, colIdx) {
  if (!att || !isDerivedAtt(att)) return [];
  const cfg = getDerivedConfig(att);
  const cols = columnNames || [];
  const targetColName = (st?.columnNames && Number.isInteger(colIdx)) ? st.columnNames[colIdx] : cols[colIdx];
  const fieldLabel = (st && Number.isInteger(colIdx) && _deps.getAttDisplayName)
    ? getAttDisplayName(st, colIdx)
    : targetColName;
  const res = validateDerivedConfig(cfg, {
    columnNames: cols,
    st,
    targetColIdx: Number.isInteger(colIdx) ? colIdx : undefined,
    targetColName,
    fieldLabel
  });
  if (res.valid) return [];
  return res.errors.map(e => {
    if (e.field === 'formula') return formatSpreadsheetFormulaError(e);
    if (e.field === 'expression') {
      return e.message === 'empty'
        ? t('relation.structure.dv_err_expr_empty')
        : tf('relation.structure.dv_err_expr', { msg: e.message });
    }
    if (e.field === 'fn') {
      return e.message === 'empty'
        ? t('relation.structure.dv_err_fn_empty')
        : tf('relation.structure.dv_err_fn', { msg: e.message });
    }
    if (e.field === 'dep_att') return tf('relation.structure.dv_err_dep_att', { name: e.message });
    if (e.field === 'dep_rel') return tf('relation.structure.dv_err_dep_rel', { name: e.message });
    return e.message;
  });
}

/**
 * Detects a circular IS-A (is_a) inheritance loop that a pending structure change
 * would introduce through the *data-cell* path — i.e. by editing the `is_a`
 * column's `default_value` (the parent entity name) in the column editor, rather
 * than through the relation-settings "Parent Entity (Is A)" dropdown. The settings
 * dropdown is already guarded in buildRelOptionsPanel's Apply handler; this is the
 * mirror guard for the column/att editor so the same loop can't slip in via the
 * column's default_value and then get silently truncated mid-walk at runtime.
 *
 * The parent is read from the is_a column's `default_value` only when the relation
 * has no explicit `rel_options.is_a_parent` override, because `getIsAChain`
 * ignores the column's default_value whenever that override is present.
 *
 * @param {Object} st - The relation state object.
 * @param {Array} structureRows - Current structure row descriptors.
 * @param {Object} changes - A single pending change set for one row.
 * @param {number} rowIdx - Index of the row the change targets.
 * @returns {string[]} Human-readable error messages (empty when no cycle).
 */
export function getIsACycleSaveErrorsFor(st, structureRows, changes, rowIdx) {
  if (!st || !st.relation || !changes) return [];
  const ro = (st.relation.rel_options && typeof st.relation.rel_options === 'object') ? st.relation.rel_options : {};
  const defaultRo = DEFAULT_REL_OPTIONS || {};
  const showIsA = ro.show_is_a !== undefined ? ro.show_is_a : defaultRo.show_is_a;
  if (!showIsA) return [];
  // An explicit settings-panel parent wins in getIsAChain, so the column's
  // default_value is dead in that case — nothing to guard here.
  if (ro.is_a_parent) return [];
  const childName = st.relation.name;
  if (!childName) return [];
  const row = structureRows && structureRows[rowIdx];
  if (!row) return [];
  const isACol = ro.is_a_column || defaultRo.is_a_column || 'is_a';
  // The change may rename the column; guard on the name it will end up with.
  const resultName = (changes.newName !== undefined && changes.newName !== null && changes.newName !== '')
    ? changes.newName
    : row.name;
  if (resultName !== isACol) return [];
  const baseAtt = (row.att && typeof row.att === 'object') ? row.att : {};
  const effAtt = { ...baseAtt, ...((changes.att && typeof changes.att === 'object') ? changes.att : {}) };
  const parentName = effAtt.default_value;
  if (!parentName || typeof parentName !== 'string') return [];
  if (wouldCreateIsACycle(childName, parentName)) {
    return [tf('relation.structure.is_a_cycle_parent', { parent: parentName, child: childName })];
  }
  return [];
}

/**
 * Detects out-of-range lookup eligibility filter values that a pending structure
 * change would write. A lookup attribute's `lookup.eligibility.target_filters`
 * each reference a column on the lookup's first-hop target entity; when that
 * column is option-backed (enum/select) the filter value must be one of the
 * column's option keys, otherwise the rule can never match at runtime and the
 * eligibility check silently filters out every candidate.
 *
 * This mirrors the inline out-of-range warning the eligibility editor shows, but
 * at save time, so a dead rule cannot slip through any edit path (column dropdown
 * change, operator change, or a target entity whose option set drifted after the
 * rule was authored). Scalar/free-text target columns are never flagged.
 *
 * @param {Object} st - The relation state object (resolves the target entity).
 * @param {Object} att - The attribute config the pending change would write.
 * @returns {string[]} Localized error messages (empty when valid / not a lookup).
 */
export function getLookupFilterValueSaveErrorsFor(st, att) {
  if (!st || !att || typeof att !== 'object') return [];
  const cfg = att.lookup;
  if (!cfg || typeof cfg !== 'object' || !cfg.path) return [];
  const elig = cfg.eligibility;
  if (!elig || typeof elig !== 'object' || !Array.isArray(elig.target_filters)) return [];
  const errors = [];
  for (const f of elig.target_filters) {
    if (!f || !f.column) continue;
    const op = f.op || 'eq';
    if (op === 'truthy' || op === 'falsy') continue;
    const optionKeys = getLookupTargetColumnOptionKeys(st, cfg.path, f.column);
    if (!optionKeys) continue;
    const bad = getOutOfRangeFilterValues(op, f.value, optionKeys);
    if (bad.length) {
      errors.push(tf('relation.structure.lookup_filter_value_out_of_range', {
        val: bad.join(', '), col: f.column
      }));
    }
  }
  return errors;
}

/**
 * Gates a single row's pending structure changes on the derived-column save
 * check (and the IS-A cycle guard), then applies them only when valid. When the
 * pending change targets a derived (calculated) attribute whose config would
 * throw at render time — an unparseable expression/function body, an empty
 * formula, or declared dependency atts/relations that don't exist — or when it
 * would close a circular is_a inheritance loop via the is_a column's
 * default_value, the change is refused and NOTHING is written to the relation;
 * the errors are returned instead.
 *
 * This is the single source of truth for the editor's save gate so that both
 * hand-edits and any other caller route broken calculated columns through the
 * same block, and so the behavior can be unit-tested.
 *
 * @param {Object} st - The relation state object to mutate on success.
 * @param {Array} structureRows - Current structure row descriptors.
 * @param {number} rowIdx - Index of the row being saved.
 * @param {Object} rowChanges - The pending change set for that row.
 * @returns {{applied: boolean, errors: string[]}} applied=false (with errors) when blocked; applied=true (errors=[]) when written.
 */
export function applyValidatedRowChanges(st, structureRows, rowIdx, rowChanges) {
  if (!rowChanges) return { applied: false, errors: [] };
  const colNames = Object.keys((st && st.relation && st.relation.columns) || {});
  const errors = getDerivedSaveErrorsFor(rowChanges.att, colNames, st, rowIdx);
  if (errors.length) return { applied: false, errors };
  const cycleErrors = getIsACycleSaveErrorsFor(st, structureRows, rowChanges, rowIdx);
  if (cycleErrors.length) return { applied: false, errors: cycleErrors };
  const lookupErrors = getLookupFilterValueSaveErrorsFor(st, rowChanges.att);
  if (lookupErrors.length) return { applied: false, errors: lookupErrors };
  applyAllStructureChanges(st, structureRows, { [rowIdx]: rowChanges });
  return { applied: true, errors: [] };
}

/**
 * Gates the bulk "Apply all" path on the derived-column save check, then applies
 * every pending change together only when ALL of them are valid. When ANY pending
 * change targets a broken derived (calculated) attribute — an unparseable
 * expression/function body, an empty formula, or declared dependency
 * atts/relations that don't exist — the whole batch is refused and NOTHING is
 * written to the relation; the errors are returned instead.
 *
 * This mirrors applyValidatedRowChanges for the single-row gate and is the single
 * source of truth for the bulk apply gate, so the all-or-nothing block can be
 * unit-tested without standing up the editor DOM.
 *
 * @param {Object} st - The relation state object to mutate on success.
 * @param {Array} structureRows - Current structure row descriptors.
 * @param {Object} pendingChanges - Map of row index (string) to change objects.
 * @returns {{applied: boolean, errors: string[]}} applied=false (with errors) when any change is blocked; applied=true (errors=[]) when all are written.
 */
export function applyValidatedAllChanges(st, structureRows, pendingChanges) {
  const colNames = Object.keys((st && st.relation && st.relation.columns) || {});
  for (const [idxStr, changes] of Object.entries(pendingChanges || {})) {
    if (!changes) continue;
    const rowIdx = parseInt(idxStr, 10);
    const errors = getDerivedSaveErrorsFor(changes.att, colNames, st, rowIdx);
    if (errors.length) return { applied: false, errors };
    const cycleErrors = getIsACycleSaveErrorsFor(st, structureRows, changes, rowIdx);
    if (cycleErrors.length) return { applied: false, errors: cycleErrors };
    const lookupErrors = getLookupFilterValueSaveErrorsFor(st, changes.att);
    if (lookupErrors.length) return { applied: false, errors: lookupErrors };
  }
  applyAllStructureChanges(st, structureRows, pendingChanges);
  return { applied: true, errors: [] };
}

/**
 * Applies all pending structure changes across all columns.
 * First applies per-column changes (kind, att, name, display name, etc.) via
 * applySingleStructureChange for each entry in pendingChanges. Then processes
 * column reordering: collects all rows with newOrder values, sorts them by
 * target index, and splices columns into their new positions. Finally re-resolves
 * column metadata (names, types, atts) and rebuilds column dependencies.
 *
 * Order changes are applied after all other changes to ensure renamed columns
 * are in place before reordering.
 *
 * @param {Object} st - The relation state object to mutate.
 * @param {Array} structureRows - The current structure row descriptors.
 * @param {Object} pendingChanges - Map of row index (string) to change objects.
 */
export function applyAllStructureChanges(st, structureRows, pendingChanges) {
  for (const [idxStr, changes] of Object.entries(pendingChanges)) {
    const idx = parseInt(idxStr);
    if (isNaN(idx) || !structureRows[idx] || !changes) continue;
    applySingleStructureChange(idx, structureRows[idx], st, changes);
  }

  const orderChanges = [];
  for (const [idxStr, changes] of Object.entries(pendingChanges)) {
    if (changes && changes.newOrder !== undefined) {
      const idx = parseInt(idxStr);
      orderChanges.push({ fromIdx: idx, toIdx: changes.newOrder, name: structureRows[idx].name });
    }
  }

  if (orderChanges.length > 0) {
    const colNames = Object.keys(st.relation.columns);
    const reordered = [...colNames];

    orderChanges.sort((a, b) => a.toIdx - b.toIdx);
    orderChanges.forEach(oc => {
      const currentPos = reordered.indexOf(oc.name);
      if (currentPos === -1) return;
      reordered.splice(currentPos, 1);
      const insertAt = Math.max(0, Math.min(reordered.length, oc.toIdx));
      reordered.splice(insertAt, 0, oc.name);
    });

    const newColumns = {};
    reordered.forEach(name => {
      newColumns[name] = st.relation.columns[name];
    });
    st.relation.columns = newColumns;
  }

  const resolved = resolveAttColumns(st.relation.columns);
  st.columnNames = resolved.names;
  st.columnTypes = resolved.types;
  st.columnAtts = resolved.atts;
  buildColumnDependencies(st);
  clearDerivedCache(st);
  if (_deps.clearDerivedCache) _deps.clearDerivedCache(st);
  if (_deps.outputRelationState) _deps.outputRelationState(st);
}

/**
 * Initializes the diagram/clustering view within the analysis panel.
 * Renders the clustering diagram via renderDiagram, sets up click handlers
 * via setupDiagramClickHandler, and wires up the "Run Clustering" and
 * "Add Clusters as Column" buttons with fresh event listeners (using
 * cloneNode to remove any previously attached handlers).
 * @param {Object} [st=state] - The relation state object. Defaults to the global state.
 */
export function initDiagramView(st = state) {
  renderDiagram(st);
  setupDiagramClickHandler(st);
  
  const diagramView = st.container ? st.container.querySelector('.view-analysis .analysis-clustering') : el('.view-analysis .analysis-clustering');
  if (!diagramView) return;
  
  const clusterBtn = diagramView.querySelector('.btn-run-clustering');
  if (clusterBtn) {
    const newBtn = clusterBtn.cloneNode(true);
    clusterBtn.parentNode.replaceChild(newBtn, clusterBtn);
    newBtn.addEventListener('click', () => runClustering(st));
  }
  const clustersColBtn = diagramView.querySelector('.btn-clusters-as-column');
  if (clustersColBtn) {
    const newBtn2 = clustersColBtn.cloneNode(true);
    clustersColBtn.parentNode.replaceChild(newBtn2, clustersColBtn);
    newBtn2.addEventListener('click', () => addClustersAsColumn(st));
  }
}
