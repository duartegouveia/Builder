/**
 * @module conditional
 * @description Conditional Visibility (ShowHide) and SetValue engine for Relation Builder attributes.
 *
 * Each `att` may carry two optional sub-objects:
 *
 *   showhide: {
 *     is_show: true,                                  // default true
 *     conditions_and: [ { column, value: [] } ],      // ALL must match
 *     conditions_or:  [ { column, value: [] } ]       // ANY must match
 *   }
 *
 *   setvalue: [
 *     {
 *       conditions_and: [ { column, value: [] } ],
 *       conditions_or:  [ { column, value: [] } ],
 *       actions: [ { target: "colName", action: "set"|"clear", value: <any> } ]
 *     }
 *   ]
 *
 * Semantics (showhide), per docs/01_Requisitos_RelationBuilder_showhide.md:
 *   - is_show:true  → field starts hidden, becomes visible when conditions are met.
 *   - is_show:false → field starts visible, becomes hidden when conditions are met.
 *   - A condition with an empty `value` array is ignored.
 *   - If, after ignoring empties, there are no conditions at all, the field is left visible.
 *
 * Semantics (setvalue):
 *   - When any column referenced by a rule's conditions changes, each rule is re-evaluated.
 *   - When a rule's conditions are met, its actions are applied: `set` writes a value into
 *     the target field, `clear` empties it. Targets that are lookup attributes write back to
 *     the resolved record of the other entity (explicit, validated, with a toast notification).
 *
 * Architecture: pure evaluation functions plus DOM helpers. Cross-entity write-back and toasts
 * are injected via `setConditionalDeps` to avoid circular imports with relation-builder.js.
 */

/** @type {Object} Injected dependencies (set by relation-builder.js via setConditionalDeps). */
let _deps = {};

/**
 * @function setConditionalDeps
 * @description Registers cross-module dependencies used by the conditional engine.
 * @param {Object} deps - { all_entities, resolveLookupPath, isLookupAtt, getLookupConfig,
 *                          formatValueForViewDisplay, showToast }
 */
export function setConditionalDeps(deps) {
  _deps = { ..._deps, ...deps };
}

/** @function _t @description Translation shortcut — delegates to global `window.t`. */
function _t(k) {
  return (typeof window !== 'undefined' && window.t) ? window.t(k) : k;
}

/**
 * @function getAttLocal
 * @description Returns the attribute object for a column, or null when the column is a plain type.
 * @param {Object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {Object|null}
 */
function getAttLocal(st, colIdx) {
  const a = st && st.columnAtts ? st.columnAtts[colIdx] : null;
  if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
  return a;
}

/**
 * @function getShowHideConfig
 * @description Returns the normalized showhide config of an attribute, or null when absent.
 * @param {Object} att - Attribute object
 * @returns {{is_show:boolean, conditions_and:Array, conditions_or:Array}|null}
 */
export function getShowHideConfig(att) {
  if (!att || typeof att !== 'object') return null;
  const sh = att.showhide;
  if (!sh || typeof sh !== 'object') return null;
  return {
    is_show: sh.is_show !== false,
    conditions_and: Array.isArray(sh.conditions_and) ? sh.conditions_and : [],
    conditions_or: Array.isArray(sh.conditions_or) ? sh.conditions_or : []
  };
}

/**
 * @function getSetValueRules
 * @description Returns the setvalue rule array of an attribute, or null when absent/empty.
 * @param {Object} att - Attribute object
 * @returns {Array|null}
 */
export function getSetValueRules(att) {
  if (!att || typeof att !== 'object') return null;
  const sv = att.setvalue;
  if (!Array.isArray(sv) || sv.length === 0) return null;
  return sv;
}

/**
 * @function valueMatches
 * @description Tests whether the current value matches any of the allowed values.
 * Comparison is string-normalized; array current values match if any element matches.
 * @param {*} current - Current column value (scalar or array)
 * @param {Array} allowed - Allowed values
 * @returns {boolean|null} true/false, or null when the condition should be ignored (empty allowed)
 */
function valueMatches(current, allowed) {
  if (!Array.isArray(allowed) || allowed.length === 0) return null;
  const norm = (v) => (v === null || v === undefined) ? '' : String(v);
  const allowedNorm = allowed.map(norm);
  if (Array.isArray(current)) {
    return current.some((c) => allowedNorm.includes(norm(c)));
  }
  return allowedNorm.includes(norm(current));
}

/**
 * @function evalConditionList
 * @description Evaluates a list of {column,value} conditions, returning the boolean result
 * for each non-ignored condition (empty value arrays and unknown columns are skipped).
 * @param {Array} list - Condition list
 * @param {function(number):*} resolver - Resolves the current value for a column index
 * @param {Object} st - Relation state
 * @returns {boolean[]}
 */
function evalConditionList(list, resolver, st) {
  const out = [];
  if (!Array.isArray(list)) return out;
  for (const cond of list) {
    if (!cond || !cond.column) continue;
    const colIdx = st.columnNames.indexOf(cond.column);
    if (colIdx < 0) continue;
    const m = valueMatches(resolver(colIdx), cond.value);
    if (m === null) continue;
    out.push(m);
  }
  return out;
}

/**
 * @function evaluateConditionGroup
 * @description Evaluates an AND/OR condition group.
 * @param {Array} conditionsAnd - AND conditions
 * @param {Array} conditionsOr - OR conditions
 * @param {function(number):*} resolver - Resolves the current value for a column index
 * @param {Object} st - Relation state
 * @returns {boolean|null} The combined result, or null when there are no effective conditions.
 */
export function evaluateConditionGroup(conditionsAnd, conditionsOr, resolver, st) {
  const andRes = evalConditionList(conditionsAnd, resolver, st);
  const orRes = evalConditionList(conditionsOr, resolver, st);
  if (andRes.length === 0 && orRes.length === 0) return null;
  let result = true;
  if (andRes.length > 0) result = andRes.every(Boolean);
  if (orRes.length > 0) {
    const orResult = orRes.some(Boolean);
    result = andRes.length > 0 ? (result && orResult) : orResult;
  }
  return result;
}

/**
 * @function isFieldHidden
 * @description Determines whether a field should currently be hidden based on its showhide config.
 * @param {Object} st - Relation state
 * @param {number} colIdx - Column index
 * @param {function(number):*} resolver - Resolves the current value for a column index
 * @returns {boolean} True when the field should be hidden.
 */
export function isFieldHidden(st, colIdx, resolver) {
  const att = getAttLocal(st, colIdx);
  const sh = getShowHideConfig(att);
  if (!sh) return false;
  const met = evaluateConditionGroup(sh.conditions_and, sh.conditions_or, resolver, st);
  if (met === null) return false;
  // is_show true: visible when met → hidden when NOT met
  // is_show false: hidden when met
  return sh.is_show ? !met : met;
}

/**
 * @function collectConditionColumns
 * @description Collects the distinct column names referenced by a condition group.
 * @param {Array} conditionsAnd
 * @param {Array} conditionsOr
 * @returns {string[]}
 */
function collectConditionColumns(conditionsAnd, conditionsOr) {
  const names = new Set();
  [conditionsAnd, conditionsOr].forEach((list) => {
    if (!Array.isArray(list)) return;
    list.forEach((c) => { if (c && c.column) names.add(c.column); });
  });
  return [...names];
}

/**
 * @function buildConditionalDependencies
 * @description Builds the dependency maps from source column names to the column indices whose
 * showhide visibility / setvalue rules depend on them. Stored in-place on st.conditionalDependencies.
 * @param {Object} st - Relation state
 */
export function buildConditionalDependencies(st) {
  const showhide = {};
  const setvalue = {};
  for (let colIdx = 0; colIdx < st.columnNames.length; colIdx++) {
    const att = getAttLocal(st, colIdx);
    if (!att) continue;

    const sh = getShowHideConfig(att);
    if (sh) {
      const cols = collectConditionColumns(sh.conditions_and, sh.conditions_or);
      for (const cn of cols) {
        if (!showhide[cn]) showhide[cn] = [];
        if (!showhide[cn].includes(colIdx)) showhide[cn].push(colIdx);
      }
    }

    const rules = getSetValueRules(att);
    if (rules) {
      for (const rule of rules) {
        if (!rule) continue;
        const cols = collectConditionColumns(rule.conditions_and, rule.conditions_or);
        for (const cn of cols) {
          if (!setvalue[cn]) setvalue[cn] = [];
          if (!setvalue[cn].includes(colIdx)) setvalue[cn].push(colIdx);
        }
      }
    }
  }
  st.conditionalDependencies = { showhide, setvalue };
}

/**
 * @function hasConditionalConfig
 * @description Returns true when any attribute in the relation declares showhide or setvalue config.
 * @param {Object} st - Relation state
 * @returns {boolean}
 */
export function hasConditionalConfig(st) {
  for (let colIdx = 0; colIdx < st.columnNames.length; colIdx++) {
    const att = getAttLocal(st, colIdx);
    if (getShowHideConfig(att) || getSetValueRules(att)) return true;
  }
  return false;
}

/* --------------------------------------------------------------------------
 * DOM helpers
 * ------------------------------------------------------------------------ */

/**
 * @function findFieldWrapper
 * @description Finds the outer `.row-field` wrapper element for a column inside a form container.
 * @param {HTMLElement} container - Form container
 * @param {number} colIdx - Column index
 * @returns {HTMLElement|null}
 */
function findFieldWrapper(container, colIdx) {
  const direct = container.querySelector(`[data-field-col="${colIdx}"]`);
  if (direct) return direct;
  const anchor = container.querySelector(`[data-col="${colIdx}"], [data-lookup-col="${colIdx}"]`);
  if (anchor) {
    if (anchor.classList && anchor.classList.contains('row-field')) return anchor;
    const closest = anchor.closest ? anchor.closest('.row-field') : null;
    if (closest) return closest;
  }
  return null;
}

/**
 * @function readDomValue
 * @description Reads the current value of a column from the form DOM.
 * @param {HTMLElement} container - Form container
 * @param {Object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {*} The DOM value, or undefined when the field is not present.
 */
export function readDomValue(container, st, colIdx) {
  const els = container.querySelectorAll(`[data-col="${colIdx}"]`);
  if (!els.length) return undefined;
  for (const el of els) {
    const tag = el.tagName;
    if (tag === 'SELECT' || tag === 'TEXTAREA') return el.value;
    if (tag === 'INPUT') {
      if (el.type === 'checkbox') return el.checked;
      if (el.type === 'radio') continue;
      return el.value;
    }
  }
  const radio = container.querySelector(`[data-col="${colIdx}"] input[type="radio"]:checked`);
  if (radio) return radio.value;
  const inner = els[0].querySelector ? els[0].querySelector('input, select, textarea') : null;
  if (inner) return inner.type === 'checkbox' ? inner.checked : inner.value;
  return undefined;
}

/**
 * @function makeDomResolver
 * @description Builds a value resolver that reads from the DOM first, falling back to the row value.
 * @param {HTMLElement} container - Form container
 * @param {Object} st - Relation state
 * @param {Array} row - Row data array
 * @returns {function(number):*}
 */
function makeDomResolver(container, st, row) {
  return (colIdx) => {
    const domVal = readDomValue(container, st, colIdx);
    if (domVal !== undefined) return domVal;
    return row ? row[colIdx] : undefined;
  };
}

/**
 * @function writeDomValue
 * @description Writes a value into a column's form control, dispatching input/change so dependent
 * rules cascade. Returns true if a control was updated.
 * @param {HTMLElement} container - Form container
 * @param {Object} st - Relation state
 * @param {number} colIdx - Column index
 * @param {*} value - Value to write (null/undefined clears)
 * @returns {boolean}
 */
function writeDomValue(container, st, colIdx, value) {
  const els = container.querySelectorAll(`[data-col="${colIdx}"]`);
  if (els.length) {
    for (const el of els) {
      const tag = el.tagName;
      if (tag === 'SELECT' || tag === 'TEXTAREA') {
        const next = value == null ? '' : String(value);
        if (el.value === next) return true;
        el.value = next;
        el.dispatchEvent(new Event(tag === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        return true;
      }
      if (tag === 'INPUT') {
        if (el.type === 'checkbox') {
          const next = !!value;
          if (el.checked === next) return true;
          el.checked = next;
          el.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        }
        if (el.type === 'radio') continue;
        const next = value == null ? '' : String(value);
        if (el.value === next) return true;
        el.value = next;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      }
    }
  }
  const radios = container.querySelectorAll(`[data-col="${colIdx}"] input[type="radio"]`);
  if (radios.length) {
    radios.forEach((r) => { r.checked = (String(r.value) === String(value == null ? '' : value)); });
    radios[0].dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  return false;
}

/**
 * @function applyLookupWriteBack
 * @description Applies a setvalue action whose target is a lookup attribute, writing the value back
 * to the resolved record of the other entity. Explicit and validated: shows a toast describing the
 * cross-entity impact, or a warning when the target cannot be resolved.
 * @param {Object} st - Relation state
 * @param {Array} row - Row data array
 * @param {number} targetColIdx - Lookup column index
 * @param {*} value - Value to write (null clears)
 * @param {HTMLElement} container - Form container (for display refresh)
 */
function applyLookupWriteBack(st, row, targetColIdx, value, container) {
  const toast = _deps.showToast || function () {};
  const att = getAttLocal(st, targetColIdx);
  if (!_deps.isLookupAtt || !_deps.getLookupConfig || !_deps.resolveLookupPath || !_deps.isLookupAtt(att)) {
    toast(_t('relation.conditional.setvalue_lookup_unavailable'), 'warning');
    return;
  }
  const cfg = _deps.getLookupConfig(att);
  if (!cfg || cfg.editable !== true) {
    toast(_t('relation.conditional.setvalue_lookup_readonly'), 'warning');
    return;
  }
  let rowIdx = st.relation.items.indexOf(row);
  const isNewRow = rowIdx < 0;
  if (isNewRow) {
    st.relation.items.push(row);
    rowIdx = st.relation.items.length - 1;
  }
  let resolved = null;
  try {
    resolved = _deps.resolveLookupPath(st, rowIdx, cfg.path);
  } catch (e) {
    resolved = null;
  }
  if (isNewRow) st.relation.items.pop();

  if (!resolved || !resolved.targetRow || resolved.targetColIdx == null || resolved.targetColIdx < 0) {
    toast(_t('relation.conditional.setvalue_lookup_unresolved'), 'warning');
    return;
  }
  resolved.targetRow[resolved.targetColIdx] = (value == null ? null : value);

  // Refresh the displayed lookup value in the form.
  const lookupField = container.querySelector(`[data-lookup-col="${targetColIdx}"]`);
  if (lookupField) {
    const resolvedType = resolved.targetType || 'string';
    const valueEl = lookupField.querySelector('.row-field-value');
    if (valueEl && _deps.formatValueForViewDisplay) {
      valueEl.innerHTML = _deps.formatValueForViewDisplay(value == null ? null : value, resolvedType, st, targetColIdx);
    }
    const inputEl = lookupField.querySelector(`[data-col="${targetColIdx}"]`);
    if (inputEl) inputEl.value = value == null ? '' : value;
  }
  const targetEntity = resolved.targetEntity || resolved.entity || '';
  toast(
    (_t('relation.conditional.setvalue_lookup_applied') || 'Cross-entity value updated') +
    (targetEntity ? ' (' + targetEntity + ')' : ''),
    'info'
  );
}

/**
 * @function applySetValueRulesFor
 * @description Re-evaluates the setvalue rules owned by an attribute and applies matching actions.
 * @param {HTMLElement} container - Form container
 * @param {Object} st - Relation state
 * @param {Array} row - Row data array
 * @param {number} ownerColIdx - Column index whose att owns the setvalue rules
 */
function applySetValueRulesFor(container, st, row, ownerColIdx) {
  const att = getAttLocal(st, ownerColIdx);
  const rules = getSetValueRules(att);
  if (!rules) return;
  const resolver = makeDomResolver(container, st, row);

  for (const rule of rules) {
    if (!rule) continue;
    const met = evaluateConditionGroup(rule.conditions_and, rule.conditions_or, resolver, st);
    if (met !== true) continue;
    const actions = Array.isArray(rule.actions) ? rule.actions : [];
    for (const action of actions) {
      if (!action || !action.target) continue;
      const targetIdx = st.columnNames.indexOf(action.target);
      if (targetIdx < 0) continue;
      const value = action.action === 'clear' ? null : action.value;
      const targetAtt = getAttLocal(st, targetIdx);
      const isLookupTarget = _deps.isLookupAtt && _deps.isLookupAtt(targetAtt);
      if (isLookupTarget) {
        applyLookupWriteBack(st, row, targetIdx, value, container);
      } else {
        writeDomValue(container, st, targetIdx, value);
      }
    }
  }
}

/**
 * @function applyConditionalVisibility
 * @description Applies showhide visibility to all fields in the form, reading current values.
 * @param {HTMLElement} container - Form container
 * @param {Object} st - Relation state
 * @param {Array} row - Row data array
 */
export function applyConditionalVisibility(container, st, row) {
  const resolver = makeDomResolver(container, st, row);
  for (let colIdx = 0; colIdx < st.columnNames.length; colIdx++) {
    const att = getAttLocal(st, colIdx);
    if (!getShowHideConfig(att)) continue;
    const wrapper = findFieldWrapper(container, colIdx);
    if (!wrapper) continue;
    const hidden = isFieldHidden(st, colIdx, resolver);
    wrapper.style.display = hidden ? 'none' : '';
    wrapper.classList.toggle('row-field-conditionally-hidden', hidden);
  }
}

/**
 * @function initConditionalRules
 * @description Entry point: builds dependencies, applies initial visibility, and attaches listeners
 * to source columns so showhide visibility and setvalue actions update in real time.
 * @param {HTMLElement} container - Form container
 * @param {Object} st - Relation state
 * @param {Array} row - Row data array
 */
export function initConditionalRules(container, st, row) {
  if (!container || !st) return;
  buildConditionalDependencies(st);
  const deps = st.conditionalDependencies || { showhide: {}, setvalue: {} };

  applyConditionalVisibility(container, st, row);

  const sourceNames = new Set([
    ...Object.keys(deps.showhide || {}),
    ...Object.keys(deps.setvalue || {})
  ]);
  if (sourceNames.size === 0) return;

  for (const sourceName of sourceNames) {
    const sourceColIdx = st.columnNames.indexOf(sourceName);
    if (sourceColIdx < 0) continue;
    const controls = container.querySelectorAll(
      `[data-col="${sourceColIdx}"], [data-col="${sourceColIdx}"] input`
    );
    if (!controls.length) continue;

    const handler = () => {
      // Re-apply showhide for all showhide-affected fields (cheap, full pass).
      applyConditionalVisibility(container, st, row);
      // Apply setvalue rules owned by attributes that depend on this source.
      const owners = (deps.setvalue && deps.setvalue[sourceName]) || [];
      for (const ownerColIdx of owners) {
        applySetValueRulesFor(container, st, row, ownerColIdx);
      }
    };

    controls.forEach((ctrl) => {
      ctrl.addEventListener('input', handler);
      ctrl.addEventListener('change', handler);
    });
  }
}
