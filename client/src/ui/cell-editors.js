/**
 * @file cell-editors.js
 * Input factory module for all column/attribute types in the relation builder.
 * Provides `createInputForType` — the central factory that produces DOM elements
 * for both read-only display and editable input of every supported att kind
 * (string, number, boolean, date, color, code, credit_card, bank_account, isbn,
 * regex, guid, ulid, fid, pointer, relation/association, i18n, object, file, etc.).
 *
 * Uses a dependency-injection pattern (`_deps`) to avoid circular imports with
 * the main relation-builder module. Helper wrappers delegate to injected functions
 * for translation, option resolution, calendar rendering, association/pointer cells,
 * toast notifications, audit logging, and att property application.
 *
 * Also exports utility functions: `getInputType`, `getInputSizeClass`, `formatValueForInput`.
 */

import { generateGuid } from '../kinds/guid.js';
import { generateUlid, ulidTimestamp } from '../kinds/ulid.js';
import { detectCardNetwork, validateLuhn, formatCardNumber, maskCardNumber, parseCreditCardValue, CARD_NETWORK_SYMBOLS } from '../kinds/credit-card.js';
import { validateIBAN, formatIBAN, getIBANCountry, validateBIC, deriveBankName, parseBankAccountValue, COUNTRY_FLAGS } from '../kinds/bank-account.js';
import { validateISBN, isbn10to13, isbn13to10, formatISBN, getISBNBookstoreLinks } from '../kinds/isbn.js';
import { validateRegExpPattern, testRegExpPattern } from '../kinds/regexp.js';
import { fidToNatoPhonetic, generateFid } from '../kinds/fid.js';
import { getNumberConfig, isNumberContinuous, parseNumberInput, formatNumberValue, validateNumberValue, formatValidationError, isNumberAttColumn } from '../core/validation.js';
import { isAssociationAtt } from '../core/associations.js';
import { escapeHtml } from '../core/utils.js';

let _deps = {};

/**
 * Injects external dependencies into this module to avoid circular imports.
 * Called once during relation-builder initialization. The `deps` object provides
 * functions like getAtt, getColumnOptions, buildCalendarDateInput, showToast, etc.
 * @param {Object} deps - Map of dependency name to function reference.
 */
export function setCellEditorDeps(deps) {
  _deps = deps;
}

/** @param {string} k - Translation key. @returns {string} Translated string via window.t or identity fallback. */
function t(k) { return (window.t || function(x) { return x; })(k); }
/** @param {string} k - Translation key. @param {Object} p - Interpolation params. @returns {string} Translated string with params via window.tf or identity fallback. */
function tf(k, p) { return (window.tf || function(x) { return x; })(k, p); }

/** @param {Object} st - Relation state. @param {number} colIdx - Column index. @returns {Object|null} Attribute definition for the given column. Delegates to _deps.getAtt. */
function getAtt(st, colIdx) { return _deps.getAtt ? _deps.getAtt(st, colIdx) : null; }
/** @param {Object} st - Relation state. @param {string} colName - Column name. @returns {Object} Column options map (key→display HTML). Delegates to _deps.getColumnOptions. */
function getColumnOptions(st, colName) { return _deps.getColumnOptions ? _deps.getColumnOptions(st, colName) : {}; }
/** @param {Object} opts - Raw options object. @returns {Object} Options resolved for display (e.g. with color swatches). Delegates to _deps.resolveOptionsForDisplay. */
function resolveOptionsForDisplay(opts) { return _deps.resolveOptionsForDisplay ? _deps.resolveOptionsForDisplay(opts) : opts; }
/** @param {HTMLElement} container - DOM container. @param {Object} options - Accordion config. Builds an accordion select widget. Delegates to _deps.buildAccordionSelectWidget. */
function buildAccordionSelectWidget(container, options) { if (_deps.buildAccordionSelectWidget) return _deps.buildAccordionSelectWidget(container, options); }
/** @param {*} value - Current date value. @param {Object} cfg - Date/calendar config. @param {boolean} editable - Edit mode flag. @param {Function} onChange - Change callback. @returns {HTMLElement} Calendar date input element. Delegates to _deps.buildCalendarDateInput. */
function buildCalendarDateInput(value, cfg, editable, onChange) { return _deps.buildCalendarDateInput ? _deps.buildCalendarDateInput(value, cfg, editable, onChange) : document.createElement('span'); }
/** @param {*} value - Multi-value array. @param {number} rowIdx - Row index. @param {number} colIdx - Column index. @param {boolean} editable - Edit mode. @param {Object} st - Relation state. @returns {HTMLElement} Multi-input widget. Delegates to _deps.buildMultiInput. */
function buildMultiInput(value, rowIdx, colIdx, editable, st) { return _deps.buildMultiInput ? _deps.buildMultiInput(value, rowIdx, colIdx, editable, st) : document.createElement('div'); }
/** @param {*} value - Association value. @param {number} rowIdx @param {number} colIdx @param {boolean} editable @param {Object} st @returns {HTMLElement} Association cell widget. Delegates to _deps.buildAssociationCell. */
function buildAssociationCell(value, rowIdx, colIdx, editable, st, rowRef) { return _deps.buildAssociationCell ? _deps.buildAssociationCell(value, rowIdx, colIdx, editable, st, rowRef) : document.createElement('div'); }
/** @param {*} value - Pointer value. @param {number} rowIdx @param {number} colIdx @param {boolean} editable @param {Object} st @returns {HTMLElement} Pointer cell widget. Delegates to _deps.buildPointerCell. */
function buildPointerCell(value, rowIdx, colIdx, editable, st) { return _deps.buildPointerCell ? _deps.buildPointerCell(value, rowIdx, colIdx, editable, st) : document.createElement('div'); }
/** @param {string} hex - Hex color code. @returns {string|null} Named color name if recognized. Delegates to _deps.getNamedColorName. */
function getNamedColorName(hex) { return _deps.getNamedColorName ? _deps.getNamedColorName(hex) : null; }
/** @param {number} colIdx @param {Object} st @returns {boolean} Whether the column is a date-kind attribute. Delegates to _deps.isAttDateColumn. */
function isAttDateColumn(colIdx, st) { return _deps.isAttDateColumn ? _deps.isAttDateColumn(colIdx, st) : false; }
/** @param {*} value - Raw date value. @returns {number|null} Numeric date representation. Delegates to _deps.getAttDateNumeric. */
function getAttDateNumeric(value) { return _deps.getAttDateNumeric ? _deps.getAttDateNumeric(value) : null; }
/** @param {number} numeric - Numeric date. @returns {string} Gregorian display string. Delegates to _deps.numericToGregorianDisplay. */
function numericToGregorianDisplay(numeric) { return _deps.numericToGregorianDisplay ? _deps.numericToGregorianDisplay(numeric) : ''; }
/** @param {number} colIdx @param {Object} st @returns {Object|null} Date configuration for the column. Delegates to _deps.getColumnDateConfig. */
function getColumnDateConfig(colIdx, st) { return _deps.getColumnDateConfig ? _deps.getColumnDateConfig(colIdx, st) : null; }
/** @param {string} type - Attribute kind string. @returns {boolean} True if the type starts with 'multi_'. */
function isMultiType(type) { return typeof type === 'string' && type.startsWith('multi_'); }
/** @param {string} type - Attribute kind string. @returns {string} Base type with 'multi_' prefix stripped, or original type if not multi. */
function getMultiBaseType(type) { return isMultiType(type) ? type.substring(6) : type; }
/** @param {string} type - Kind string. @param {Object} att - Attribute definition. @returns {boolean} True if the attribute uses multi-value behavior (multi_ prefix or att.multiple). */
function isMultiBehavior(type, att) { return isMultiType(type) || (att && att.multiple === true); }
/** @param {string} msg - Toast message. @param {string} type - Toast type ('error'|'success'|'info'). Shows a toast notification. Delegates to _deps.showToast. */
function showToast(msg, type) { if (_deps.showToast) _deps.showToast(msg, type); }
/** @param {Object} st - Relation state. @param {Object} data - Audit log entry data. Logs an operation for the audit trail. Delegates to _deps.logOperation. */
function logOperation(st, data) { if (_deps.logOperation) _deps.logOperation(st, data); }
/** @param {Object} st - Relation state. @param {Array} row - Row data array. @returns {*} Row identifier. Delegates to _deps.getRowId. */
function getRowId(st, row) { return _deps.getRowId ? _deps.getRowId(st, row) : null; }
/** @param {HTMLElement} input - Input element. @param {Object} st @param {number} colIdx. Applies attribute-level input properties (placeholder, maxlength, etc.). Delegates to _deps.applyAttInputProps. */
function applyAttInputProps(input, st, colIdx) { if (_deps.applyAttInputProps) _deps.applyAttInputProps(input, st, colIdx); }
/** @param {HTMLElement} wrapper - Wrapper element. @param {Object} st @param {number} colIdx. @returns {HTMLElement} Wrapper with att-level properties applied. Delegates to _deps.wrapWithAttProps. */
function wrapWithAttProps(wrapper, st, colIdx) { return _deps.wrapWithAttProps ? _deps.wrapWithAttProps(wrapper, st, colIdx) : wrapper; }
/** @param {*} value - i18n object or plain value. @returns {*} Resolved text for the current language. Delegates to _deps.getI18nText. */
function getI18nText(value) { return _deps.getI18nText ? _deps.getI18nText(value) : value; }

/**
 * Central input factory — creates the appropriate DOM element(s) for displaying or editing
 * a cell value based on its attribute kind/type. This is the main entry point used by
 * row-operations.js and other UI modules to produce form inputs and read-only displays.
 *
 * Pattern: Two-phase branching. First, if `!editable`, renders read-only displays (spans,
 * badges, swatches) for each type. Then, if editable, renders full interactive inputs
 * (text inputs, selects, textareas, specialized forms for code/credit_card/bank_account/
 * isbn/regex, color pickers, number inputs with validation, calendar date pickers, etc.).
 *
 * For complex types (code, credit_card, bank_account, regex), builds a multi-field form
 * with local mutable state object, attaching a `_getXxxValue()` method to the form element
 * so callers can extract the structured value on save.
 *
 * Handles multi-value arrays, number validation with on-blur feedback and toast errors,
 * date columns via calendar engine, association/pointer delegation, and fallback to
 * generic text input for unrecognized types. Applies att-level input properties (placeholder,
 * maxlength, etc.) via `applyAttInputProps` and wraps the result via `wrapWithAttProps`.
 *
 * @param {string} type - The attribute kind/type string (e.g. 'string', 'number', 'boolean',
 *   'select', 'radio', 'textarea', 'color', 'date', 'datetime', 'code', 'credit_card',
 *   'bank_account', 'isbn', 'regular_expression', 'guid', 'ulid', 'fid', 'pointer',
 *   'relation', 'i18n', 'object', 'file', 'html', 'password', 'multi_*', etc.).
 * @param {*} value - The current cell value (type varies per kind).
 * @param {number} rowIdx - Row index in the relation's items array (-1 for new row).
 * @param {number} colIdx - Column index in the relation's columnNames array.
 * @param {boolean} editable - Whether to render an editable input or read-only display.
 * @param {Object} st - Relation instance state object. Required; cell rendering always
 *   operates on the supplied instance so multiple relations can be open at once.
 * @returns {HTMLElement} A wrapper div containing the appropriate input or display element(s).
 */
export function createInputForType(type, value, rowIdx, colIdx, editable, st, presentationOpts = null, editorContext = null) {
  const wrapper = document.createElement('div');
  wrapper.className = 'relation-cell-input';

  // Presentation override for read-only derived (calculated) cells: the column has no
  // live `att.number`/`att.options`, so its formatting (decimals, separators, currency
  // prefix/suffix, select labels) is authored on `att.derived.options` and passed in
  // here. For a number-typed cell it merges over the att's number config; for a
  // select/radio cell it supplies the option→label map.
  const _presOpts = (presentationOpts && typeof presentationOpts === 'object' && Object.keys(presentationOpts).length) ? presentationOpts : null;

  if (!editable) {
    if (type === 'boolean') {
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.dataset.row = rowIdx;
      checkbox.dataset.col = colIdx;
      checkbox.className = 'bool-tristate';
      if (value === true) {
        checkbox.checked = true;
        checkbox.classList.add('bool-tristate-true');
      } else if (value === false) {
        checkbox.checked = false;
        checkbox.classList.add('bool-tristate-false');
      } else {
        checkbox.checked = false;
        checkbox.indeterminate = true;
        checkbox.classList.add('bool-tristate-null');
      }
      wrapper.appendChild(checkbox);
      return wrapper;
    }
    
    if (type === 'select' || type === 'radio') {
      const colName = st.columnNames[colIdx];
      const colOptions = _presOpts ? resolveOptionsForDisplay(_presOpts) : getColumnOptions(st, colName);
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly ' + (type === 'radio' ? 'radio-display' : 'select-display');
      if (colOptions && colOptions[value] !== undefined) {
        span.innerHTML = colOptions[value];
      } else if (value !== null && value !== undefined) {
        span.textContent = value;
      } else {
        span.textContent = '—';
      }
      wrapper.appendChild(span);
      return wrapper;
    }

    if (type === 'password') {
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly password-cell-mask';
      span.textContent = value ? '••••••••' : '—';
      wrapper.appendChild(span);
      return wrapper;
    }

    if (type === 'guid') {
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly guid-cell-display';
      span.textContent = value || '—';
      span.title = value || '';
      wrapper.appendChild(span);
      return wrapper;
    }

    if (type === 'ulid') {
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly ulid-cell-display';
      span.textContent = value || '—';
      const ts = value ? ulidTimestamp(String(value)) : null;
      span.title = ts ? `${value} (${ts.toISOString()})` : (value || '');
      wrapper.appendChild(span);
      return wrapper;
    }

    if (type === 'fid') {
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly fid-cell-display';
      span.textContent = value || '—';
      span.title = value ? fidToNatoPhonetic(String(value)) : '';
      wrapper.appendChild(span);
      return wrapper;
    }

    if (type === 'code') {
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly code-cell-display';
      const codeVal = (value && typeof value === 'object') ? value : { code: String(value || ''), language: 'javascript' };
      const preview = (codeVal.code || '').split('\n')[0] || '—';
      const lang = codeVal.language || 'javascript';
      span.innerHTML = '<span class="code-lang-badge">' + escapeHtml(lang) + '</span> <code>' + escapeHtml(preview.substring(0, 40)) + '</code>';
      span.title = (codeVal.code || '').substring(0, 200);
      wrapper.appendChild(span);
      return wrapper;
    }

    if (type === 'credit_card') {
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly credit-card-cell-display';
      if (value && typeof value === 'object') {
        const cc = parseCreditCardValue(value);
        const networkSym = CARD_NETWORK_SYMBOLS[cc.card_network] || '💳';
        const display = cc.masked_number || ('**** ' + (cc.last4 || ''));
        const expiry = cc.expiry_month && cc.expiry_year ? String(cc.expiry_month).padStart(2, '0') + '/' + String(cc.expiry_year).slice(-2) : '';
        span.innerHTML = networkSym + ' ' + escapeHtml(display);
        span.title = (cc.cardholder_name || '') + (expiry ? ' ' + expiry : '');
      } else {
        span.textContent = '—';
      }
      wrapper.appendChild(span);
      return wrapper;
    }

    if (type === 'bank_account') {
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly bank-account-cell-display';
      if (value && typeof value === 'object') {
        const ba = parseBankAccountValue(value);
        const cc = getIBANCountry(ba.iban);
        const flag = COUNTRY_FLAGS[cc] || '';
        const formatted = formatIBAN(ba.iban);
        span.innerHTML = flag + ' ' + escapeHtml(formatted);
        span.title = (ba.bank_name || '') + ' ' + (ba.account_holder || '');
      } else {
        span.textContent = '—';
      }
      wrapper.appendChild(span);
      return wrapper;
    }

    if (type === 'regular_expression') {
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly regex-cell-display';
      if (value && typeof value === 'object') {
        span.textContent = '/' + (value.pattern || '') + '/' + (value.flags || '');
      } else if (value) {
        span.textContent = String(value);
      } else {
        span.textContent = '—';
      }
      wrapper.appendChild(span);
      return wrapper;
    }

    if (type === 'isbn') {
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly isbn-cell-display';
      if (value) {
        const formatted = formatISBN(String(value));
        const valid = validateISBN(String(value));
        if (!valid) span.classList.add('isbn-invalid');
        span.textContent = formatted;
        span.title = formatted;
      } else {
        span.textContent = '—';
      }
      wrapper.appendChild(span);
      return wrapper;
    }

    if (type === 'color') {
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly';
      if (value) {
        const cn = getNamedColorName(value);
        const ct = cn ? escapeHtml(cn + ' (' + value + ')') : escapeHtml(value);
        span.innerHTML = '<span class="color-cell-swatch" style="background:' + escapeHtml(value) + '" title="' + ct + '"></span>' + escapeHtml(value);
      } else {
        span.textContent = '—';
      }
      wrapper.appendChild(span);
      return wrapper;
    }

    if (type === 'file') {
      const btn = document.createElement('button');
      btn.className = 'relation-cell-btn';
      const count = value?.items?.length || 0;
      btn.innerHTML = '📎 ' + count;
      btn.title = tf('relation.assoc.view_files', {count: count});
      btn.dataset.row = rowIdx;
      btn.dataset.col = colIdx;
      wrapper.appendChild(btn);
      return wrapper;
    }
    
    if (type === 'pointer') {
      const att = getAtt(st, colIdx);
      return buildPointerCell(value, rowIdx, colIdx, false, st);
    }
    
    if (type === 'relation') {
      const att = getAtt(st, colIdx);
      if (isAssociationAtt(att)) {
        return buildAssociationCell(value, rowIdx, colIdx, false, st);
      }
      const btn = document.createElement('button');
      btn.className = 'relation-cell-btn';
      const count = value?.items?.length || 0;
      btn.innerHTML = `📋 ${count}`;
      btn.title = `View nested relation (${count} rows)`;
      btn.dataset.row = rowIdx;
      btn.dataset.col = colIdx;
      wrapper.appendChild(btn);
      return wrapper;
    }
    
    if (type === 'i18n' && value && typeof value === 'object') {
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly';
      const entries = Object.entries(value);
      span.innerHTML = entries.map(([k, v]) => '<b>' + escapeHtml(k) + '</b>: ' + escapeHtml(String(v))).join('<br>');
      wrapper.appendChild(span);
      return wrapper;
    }

    if (type === 'object' && value && typeof value === 'object') {
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly';
      const entries = Object.entries(value);
      span.innerHTML = entries.map(([k, v]) => {
        const display = Array.isArray(v) ? '[' + v.join(', ') + ']' : (typeof v === 'object' && v !== null ? '{...}' : String(v));
        return '<b>' + escapeHtml(k) + '</b>: ' + escapeHtml(display);
      }).join('<br>');
      wrapper.appendChild(span);
      return wrapper;
    }

    if (Array.isArray(value)) {
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly';
      const att = getAtt(st, colIdx);
      const baseType = isMultiType(type) ? getMultiBaseType(type) : type;
      span.innerHTML = value.map(v => {
        if (v && typeof v === 'object' && 'value' in v && (baseType === 'number' || baseType === 'int' || baseType === 'float')) {
          const cfg = _presOpts ? { ...getNumberConfig(att), ..._presOpts } : getNumberConfig(att);
          return escapeHtml(formatNumberValue(v, cfg) || String(v.value ?? ''));
        }
        return escapeHtml(String(v ?? ''));
      }).join('<br>');
      wrapper.appendChild(span);
      return wrapper;
    }

    if (type === 'number' || isNumberAttColumn(colIdx, st)) {
      const att = getAtt(st, colIdx);
      const cfg = _presOpts ? { ...getNumberConfig(att), ..._presOpts } : getNumberConfig(att);
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly number-cell-display';
      if (value && typeof value === 'object' && 'value' in value) {
        span.textContent = formatNumberValue(value, cfg) || '—';
      } else if (typeof value === 'number' || typeof value === 'string') {
        const numObj = parseNumberInput(value, cfg);
        span.textContent = formatNumberValue(numObj, cfg) || '—';
      } else {
        span.textContent = '—';
      }
      wrapper.appendChild(span);
      return wrapper;
    }

    if (isAttDateColumn(colIdx, st)) {
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly date-value';
      const numeric = getAttDateNumeric(value);
      span.textContent = numeric !== null ? numericToGregorianDisplay(numeric) : '—';
      wrapper.appendChild(span);
      return wrapper;
    }

    if (type === 'html') {
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly html-rendered-value';
      span.innerHTML = value || '—';
      wrapper.appendChild(span);
      return wrapper;
    }

    // Generic read-only fallback for all remaining basic types (string, email, tel, url,
    // int, float, range, search, date/datetime/time, password-less text, etc.). Specialized
    // types are handled by the dedicated branches above; everything else renders here.
    const span = document.createElement('span');
    span.className = 'relation-cell-readonly';
    if (type === 'textarea') {
      span.className = 'relation-cell-multiline';
      span.textContent = value || '—';
    } else if (value && typeof value === 'object') {
      try { span.textContent = JSON.stringify(value); } catch(e) { span.textContent = '—'; }
    } else {
      span.textContent = value !== null && value !== undefined ? String(value) : '—';
    }
    wrapper.appendChild(span);
    return wrapper;
  }
  
  if (type === 'guid') {
    const inputWrap = document.createElement('div');
    inputWrap.className = 'guid-input-wrapper';
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.value = value || '';
    inp.readOnly = true;
    inp.maxLength = 36;
    inp.className = 'guid-cell-display';
    inp.placeholder = 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx';
    inp.dataset.row = rowIdx;
    inp.dataset.col = colIdx;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'guid-generate-btn';
    btn.textContent = '🔄';
    btn.title = t('relation.guid.generate');
    btn.addEventListener('click', () => { inp.value = generateGuid(); inp.dispatchEvent(new Event('input', { bubbles: true })); });
    inputWrap.appendChild(inp);
    inputWrap.appendChild(btn);
    wrapper.appendChild(inputWrap);
    return wrapper;
  }
  if (type === 'ulid') {
    const inputWrap = document.createElement('div');
    inputWrap.className = 'ulid-input-wrapper';
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.value = value || '';
    inp.readOnly = true;
    inp.maxLength = 26;
    inp.className = 'ulid-cell-display';
    inp.placeholder = 'CROCKFORD-BASE32-26-CHARS';
    inp.dataset.row = rowIdx;
    inp.dataset.col = colIdx;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ulid-generate-btn';
    btn.textContent = '🔄';
    btn.title = t('relation.ulid.generate');
    btn.addEventListener('click', () => { inp.value = generateUlid(); inp.dispatchEvent(new Event('input', { bubbles: true })); });
    inputWrap.appendChild(inp);
    inputWrap.appendChild(btn);
    wrapper.appendChild(inputWrap);
    return wrapper;
  }
  if (type === 'fid') {
    const inputWrap = document.createElement('div');
    inputWrap.className = 'fid-input-wrapper';
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.value = value || '';
    inp.readOnly = true;
    inp.className = 'fid-cell-display';
    inp.placeholder = t('relation.fid.placeholder') || 'ID-0001';
    inp.dataset.row = rowIdx;
    inp.dataset.col = colIdx;
    inp.title = value ? fidToNatoPhonetic(String(value)) : '';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fid-generate-btn';
    btn.textContent = '🔄';
    btn.title = t('relation.fid.regenerate') || 'Regenerate FID';
    btn.addEventListener('click', () => {
      const newFid = generateFid(st, colIdx, null);
      inp.value = newFid;
      inp.title = fidToNatoPhonetic(newFid);
      natoTip.textContent = fidToNatoPhonetic(newFid);
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    });
    inputWrap.appendChild(inp);
    inputWrap.appendChild(btn);
    const natoTip = document.createElement('small');
    natoTip.className = 'fid-nato-tooltip';
    natoTip.textContent = value ? fidToNatoPhonetic(String(value)) : '';
    inputWrap.appendChild(natoTip);
    wrapper.appendChild(inputWrap);
    return wrapper;
  }
  if (type === 'code') {
    const codeVal = (value && typeof value === 'object') ? value : { code: String(value || ''), language: 'javascript' };
    const rawCode = codeVal.code || '';
    const normalizedCode = typeof rawCode === 'string' ? rawCode.replace(/\\n/g, '\n').replace(/\\t/g, '\t') : rawCode;
    const rawParams = codeVal.parameters;
    const parsedParams = Array.isArray(rawParams) ? rawParams : (typeof rawParams === 'string' && rawParams ? rawParams.split(',').map(s => ({ name: s.trim(), type: '', test_value: '' })) : []);
    const codeState = {
      code: normalizedCode,
      language: codeVal.language || 'javascript',
      function_name: codeVal.function_name || '',
      parameters: parsedParams,
      return_type: codeVal.return_type || '',
      expected_result: codeVal.expected_result !== undefined ? codeVal.expected_result : ''
    };
    const form = document.createElement('div');
    form.className = 'code-editor-form';
    form.dataset.row = rowIdx;
    form.dataset.col = colIdx;
    const langSelect = document.createElement('select');
    langSelect.className = 'code-language-select';
    langSelect.dataset.testid = 'select-code-language';
    ['javascript', 'python'].forEach(lang => {
      const opt = document.createElement('option');
      opt.value = lang;
      opt.textContent = lang.charAt(0).toUpperCase() + lang.slice(1);
      if (lang === codeState.language) opt.selected = true;
      langSelect.appendChild(opt);
    });
    const langLabel = document.createElement('label');
    langLabel.textContent = t('relation.code.language') || 'Language';
    langLabel.appendChild(langSelect);
    form.appendChild(langLabel);
    const fnNameInput = document.createElement('input');
    fnNameInput.type = 'text';
    fnNameInput.value = codeState.function_name;
    fnNameInput.placeholder = t('relation.code.function_name') || 'Function Name';
    fnNameInput.className = 'code-fn-name-input';
    fnNameInput.addEventListener('input', () => { codeState.function_name = fnNameInput.value; });
    const fnNameLabel = document.createElement('label');
    fnNameLabel.textContent = t('relation.code.function_name') || 'Function Name';
    fnNameLabel.appendChild(fnNameInput);
    form.appendChild(fnNameLabel);
    const paramsSection = document.createElement('div');
    paramsSection.className = 'code-params-section';
    const paramsLabel = document.createElement('label');
    paramsLabel.textContent = t('relation.code.parameters') || 'Parameters';
    paramsSection.appendChild(paramsLabel);
    const paramsList = document.createElement('div');
    paramsList.className = 'code-params-list';
    /**
     * Renders the editable parameter list for the code editor form.
     * Clears and rebuilds `paramsList` DOM from `codeState.parameters`.
     * Each parameter row has name, type, and test_value inputs plus a remove button.
     * Called initially and after any add/remove parameter action.
     * @inner
     */
    function renderParams() {
      paramsList.innerHTML = '';
      (codeState.parameters || []).forEach((p, i) => {
        const row = document.createElement('div');
        row.className = 'code-param-row';
        const nameInp = document.createElement('input');
        nameInp.type = 'text';
        nameInp.value = p.name || '';
        nameInp.placeholder = t('relation.code.param_name') || 'name';
        nameInp.className = 'code-param-name';
        nameInp.addEventListener('input', () => { codeState.parameters[i].name = nameInp.value; });
        const typeInp = document.createElement('input');
        typeInp.type = 'text';
        typeInp.value = p.type || '';
        typeInp.placeholder = t('relation.code.param_type') || 'type';
        typeInp.className = 'code-param-type';
        typeInp.addEventListener('input', () => { codeState.parameters[i].type = typeInp.value; });
        const valInp = document.createElement('input');
        valInp.type = 'text';
        valInp.value = p.test_value !== undefined ? String(p.test_value) : '';
        valInp.placeholder = t('relation.code.param_test_value') || 'test value';
        valInp.className = 'code-param-test-value';
        valInp.addEventListener('input', () => { codeState.parameters[i].test_value = valInp.value; });
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'btn btn-xs btn-outline code-param-remove';
        removeBtn.textContent = '✕';
        removeBtn.title = t('relation.code.remove_param') || 'Remove parameter';
        removeBtn.addEventListener('click', () => { codeState.parameters.splice(i, 1); renderParams(); });
        row.appendChild(nameInp);
        row.appendChild(typeInp);
        row.appendChild(valInp);
        row.appendChild(removeBtn);
        paramsList.appendChild(row);
      });
    }
    renderParams();
    paramsSection.appendChild(paramsList);
    const addParamBtn = document.createElement('button');
    addParamBtn.type = 'button';
    addParamBtn.className = 'btn btn-xs btn-outline code-add-param-btn';
    addParamBtn.textContent = '+ ' + (t('relation.code.add_param') || 'Add Parameter');
    addParamBtn.dataset.testid = 'button-add-param';
    addParamBtn.addEventListener('click', () => { codeState.parameters.push({ name: '', type: '', test_value: '' }); renderParams(); });
    paramsSection.appendChild(addParamBtn);
    form.appendChild(paramsSection);
    const returnLabel = document.createElement('label');
    returnLabel.textContent = t('relation.code.return_type') || 'Return Type';
    const returnInput = document.createElement('input');
    returnInput.type = 'text';
    returnInput.value = codeState.return_type;
    returnInput.placeholder = t('relation.code.return_type') || 'Return Type';
    returnInput.className = 'code-return-type-input';
    returnInput.addEventListener('input', () => { codeState.return_type = returnInput.value; });
    returnLabel.appendChild(returnInput);
    form.appendChild(returnLabel);
    const codeArea = document.createElement('textarea');
    codeArea.className = 'code-editor-textarea';
    codeArea.value = codeState.code;
    codeArea.rows = 10;
    codeArea.spellcheck = false;
    codeArea.style.fontFamily = "'Courier New', monospace";
    codeArea.style.fontSize = '13px';
    codeArea.style.tabSize = '2';
    codeArea.dataset.testid = 'textarea-code-editor';
    codeArea.addEventListener('input', () => { codeState.code = codeArea.value; });
    codeArea.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = codeArea.selectionStart;
        const end = codeArea.selectionEnd;
        codeArea.value = codeArea.value.substring(0, start) + '  ' + codeArea.value.substring(end);
        codeArea.selectionStart = codeArea.selectionEnd = start + 2;
        codeState.code = codeArea.value;
      }
    });
    langSelect.addEventListener('change', () => { codeState.language = langSelect.value; });
    form.appendChild(codeArea);
    const testSection = document.createElement('div');
    testSection.className = 'code-test-section';
    const expectedLabel = document.createElement('label');
    expectedLabel.textContent = t('relation.code.expected_result') || 'Expected Result';
    const expectedInput = document.createElement('input');
    expectedInput.type = 'text';
    expectedInput.value = codeState.expected_result !== undefined ? String(codeState.expected_result) : '';
    expectedInput.placeholder = t('relation.code.expected_placeholder') || 'Expected return value...';
    expectedInput.className = 'code-expected-input';
    expectedInput.addEventListener('input', () => { codeState.expected_result = expectedInput.value; });
    expectedLabel.appendChild(expectedInput);
    testSection.appendChild(expectedLabel);
    const runBtn = document.createElement('button');
    runBtn.type = 'button';
    runBtn.className = 'btn btn-sm btn-outline code-run-btn';
    runBtn.textContent = '▶ ' + (t('relation.code.run_test') || 'Run Test');
    runBtn.dataset.testid = 'button-code-run-test';
    const testResultEl = document.createElement('div');
    testResultEl.className = 'code-test-result';
    runBtn.addEventListener('click', () => {
      try {
        const paramNames = (codeState.parameters || []).map(p => p.name).filter(Boolean);
        const paramValues = (codeState.parameters || []).map(p => {
          const v = p.test_value;
          if (v === '' || v === undefined) return undefined;
          try { return JSON.parse(v); } catch(e) { return v; }
        });
        const fnBody = codeState.code;
        const fn = new Function(...paramNames, fnBody);
        const result = fn(...paramValues);
        const resultStr = result === undefined ? 'undefined' : JSON.stringify(result);
        const expected = codeState.expected_result;
        if (expected !== '' && expected !== undefined) {
          let expectedParsed;
          try { expectedParsed = JSON.parse(expected); } catch(e) { expectedParsed = expected; }
          const match = JSON.stringify(result) === JSON.stringify(expectedParsed) || String(result) === String(expected);
          testResultEl.className = 'code-test-result ' + (match ? 'code-test-pass' : 'code-test-fail');
          testResultEl.textContent = (match ? '✓ ' : '✗ ') + resultStr;
        } else {
          testResultEl.className = 'code-test-result code-test-neutral';
          testResultEl.textContent = '→ ' + resultStr;
        }
      } catch(err) {
        testResultEl.className = 'code-test-result code-test-fail';
        testResultEl.textContent = '⚠ ' + err.message;
      }
    });
    testSection.appendChild(runBtn);
    testSection.appendChild(testResultEl);
    form.appendChild(testSection);
    form._getCodeValue = () => ({
      code: codeState.code,
      language: codeState.language,
      function_name: codeState.function_name,
      parameters: codeState.parameters,
      return_type: codeState.return_type,
      expected_result: codeState.expected_result
    });
    wrapper.appendChild(form);
    return wrapper;
  }
  if (type === 'credit_card') {
    const cc = parseCreditCardValue(value);
    const form = document.createElement('div');
    form.className = 'credit-card-form';
    form.dataset.row = rowIdx;
    form.dataset.col = colIdx;
    const ccState = { pan: '', masked_number: cc.masked_number, last4: cc.last4, cardholder_name: cc.cardholder_name, card_network: cc.card_network, expiry_month: cc.expiry_month, expiry_year: cc.expiry_year, payment_token: cc.payment_token };
    const panLabel = document.createElement('label');
    panLabel.textContent = t('relation.credit_card.card_number') || 'Card Number';
    const panInput = document.createElement('input');
    panInput.type = 'text';
    panInput.className = 'credit-card-number-input';
    panInput.maxLength = 23;
    panInput.placeholder = cc.masked_number || '0000 0000 0000 0000';
    panInput.dataset.testid = 'input-credit-card-pan';
    panInput.addEventListener('input', () => {
      const raw = panInput.value.replace(/\D/g, '');
      panInput.value = formatCardNumber(raw);
      ccState.pan = raw;
      const detected = detectCardNetwork(raw);
      if (detected !== 'other') { networkSelect.value = detected; ccState.card_network = detected; }
    });
    panInput.addEventListener('blur', () => {
      if (ccState.pan && ccState.pan.length >= 12) {
        if (!validateLuhn(ccState.pan)) {
          panInput.classList.add('input-error');
          panInput.title = t('relation.credit_card.invalid_luhn') || 'Invalid card number';
        } else {
          panInput.classList.remove('input-error');
          panInput.title = '';
          ccState.masked_number = maskCardNumber(ccState.pan);
          ccState.last4 = ccState.pan.slice(-4);
          ccState.card_network = detectCardNetwork(ccState.pan);
          networkSelect.value = ccState.card_network;
        }
      }
    });
    const pciNotice = document.createElement('small');
    pciNotice.className = 'credit-card-pci-notice';
    pciNotice.textContent = t('relation.credit_card.pci_warning') || 'Full number is not stored (PCI DSS)';
    const holderLabel = document.createElement('label');
    holderLabel.textContent = t('relation.credit_card.cardholder') || 'Cardholder Name';
    const holderInput = document.createElement('input');
    holderInput.type = 'text';
    holderInput.value = cc.cardholder_name;
    holderInput.placeholder = 'CARDHOLDER NAME';
    holderInput.dataset.testid = 'input-credit-card-holder';
    holderInput.addEventListener('input', () => { holderInput.value = holderInput.value.toUpperCase(); ccState.cardholder_name = holderInput.value; });
    const networkLabel = document.createElement('label');
    networkLabel.textContent = t('relation.credit_card.network') || 'Network';
    const networkSelect = document.createElement('select');
    networkSelect.dataset.testid = 'select-credit-card-network';
    ['visa', 'mastercard', 'amex', 'discover', 'jcb', 'unionpay', 'diners', 'maestro', 'other'].forEach(n => {
      const opt = document.createElement('option');
      opt.value = n;
      opt.textContent = n.charAt(0).toUpperCase() + n.slice(1);
      if (n === cc.card_network) opt.selected = true;
      networkSelect.appendChild(opt);
    });
    networkSelect.addEventListener('change', () => { ccState.card_network = networkSelect.value; });
    const expiryWrap = document.createElement('div');
    expiryWrap.className = 'credit-card-expiry';
    const expiryLabel = document.createElement('label');
    expiryLabel.textContent = t('relation.credit_card.expiry') || 'Expiry';
    const monthInput = document.createElement('input');
    monthInput.type = 'number';
    monthInput.min = 1;
    monthInput.max = 12;
    monthInput.value = cc.expiry_month || '';
    monthInput.placeholder = 'MM';
    monthInput.style.width = '50px';
    monthInput.dataset.testid = 'input-credit-card-month';
    monthInput.addEventListener('input', () => { ccState.expiry_month = parseInt(monthInput.value, 10) || null; });
    const yearInput = document.createElement('input');
    yearInput.type = 'number';
    yearInput.min = 2020;
    yearInput.max = 2099;
    yearInput.value = cc.expiry_year || '';
    yearInput.placeholder = 'YYYY';
    yearInput.style.width = '70px';
    yearInput.dataset.testid = 'input-credit-card-year';
    yearInput.addEventListener('input', () => { ccState.expiry_year = parseInt(yearInput.value, 10) || null; });
    expiryWrap.appendChild(expiryLabel);
    expiryWrap.appendChild(monthInput);
    expiryWrap.appendChild(document.createTextNode(' / '));
    expiryWrap.appendChild(yearInput);
    const tokenLabel = document.createElement('label');
    tokenLabel.textContent = t('relation.credit_card.token') || 'Payment Token';
    const tokenInput = document.createElement('input');
    tokenInput.type = 'text';
    tokenInput.value = cc.payment_token || '';
    tokenInput.placeholder = 'token (optional)';
    tokenInput.dataset.testid = 'input-credit-card-token';
    tokenInput.addEventListener('input', () => { ccState.payment_token = tokenInput.value; });
    form.appendChild(panLabel);
    form.appendChild(panInput);
    form.appendChild(pciNotice);
    form.appendChild(holderLabel);
    form.appendChild(holderInput);
    form.appendChild(networkLabel);
    form.appendChild(networkSelect);
    form.appendChild(expiryWrap);
    form.appendChild(tokenLabel);
    form.appendChild(tokenInput);
    form._getCreditCardValue = () => ({
      masked_number: ccState.masked_number,
      last4: ccState.last4,
      cardholder_name: ccState.cardholder_name,
      card_network: ccState.card_network,
      expiry_month: ccState.expiry_month,
      expiry_year: ccState.expiry_year,
      payment_token: ccState.payment_token
    });
    wrapper.appendChild(form);
    return wrapper;
  }
  if (type === 'bank_account') {
    const ba = parseBankAccountValue(value);
    const form = document.createElement('div');
    form.className = 'bank-account-form';
    form.dataset.row = rowIdx;
    form.dataset.col = colIdx;
    const baState = { ...ba };
    const ibanLabel = document.createElement('label');
    ibanLabel.textContent = t('relation.bank_account.iban') || 'IBAN';
    const ibanInput = document.createElement('input');
    ibanInput.type = 'text';
    ibanInput.value = formatIBAN(ba.iban);
    ibanInput.placeholder = 'XX00 0000 0000 0000 0000 00';
    ibanInput.dataset.testid = 'input-bank-account-iban';
    ibanInput.addEventListener('input', () => {
      const raw = ibanInput.value.replace(/\s/g, '').toUpperCase();
      ibanInput.value = formatIBAN(raw);
      baState.iban = raw;
    });
    ibanInput.addEventListener('blur', () => {
      if (baState.iban && !validateIBAN(baState.iban)) {
        ibanInput.classList.add('input-error');
        ibanInput.title = t('relation.bank_account.invalid_iban') || 'Invalid IBAN';
      } else {
        ibanInput.classList.remove('input-error');
        ibanInput.title = '';
      }
    });
    const bicLabel = document.createElement('label');
    bicLabel.textContent = t('relation.bank_account.bic') || 'BIC/SWIFT';
    const bicInput = document.createElement('input');
    bicInput.type = 'text';
    bicInput.value = ba.bic_swift;
    bicInput.maxLength = 11;
    bicInput.placeholder = 'BANKCCLL(XXX)';
    bicInput.dataset.testid = 'input-bank-account-bic';
    bicInput.addEventListener('input', () => {
      bicInput.value = bicInput.value.toUpperCase();
      baState.bic_swift = bicInput.value;
      const derived = deriveBankName(bicInput.value);
      if (derived && !bankNameInput.value) { bankNameInput.value = derived; baState.bank_name = derived; }
    });
    bicInput.addEventListener('blur', () => {
      if (baState.bic_swift && !validateBIC(baState.bic_swift)) {
        bicInput.classList.add('input-error');
        bicInput.title = t('relation.bank_account.invalid_bic') || 'Invalid BIC/SWIFT';
      } else {
        bicInput.classList.remove('input-error');
        bicInput.title = '';
      }
    });
    const bankNameLabel = document.createElement('label');
    bankNameLabel.textContent = t('relation.bank_account.bank_name') || 'Bank Name';
    const bankNameInput = document.createElement('input');
    bankNameInput.type = 'text';
    bankNameInput.value = ba.bank_name;
    bankNameInput.dataset.testid = 'input-bank-account-name';
    bankNameInput.addEventListener('input', () => { baState.bank_name = bankNameInput.value; });
    const holderLabel = document.createElement('label');
    holderLabel.textContent = t('relation.bank_account.holder') || 'Account Holder';
    const holderInput = document.createElement('input');
    holderInput.type = 'text';
    holderInput.value = ba.account_holder;
    holderInput.dataset.testid = 'input-bank-account-holder';
    holderInput.addEventListener('input', () => { baState.account_holder = holderInput.value; });
    const typeLabel = document.createElement('label');
    typeLabel.textContent = t('relation.bank_account.account_type') || 'Account Type';
    const typeSelect = document.createElement('select');
    typeSelect.dataset.testid = 'select-bank-account-type';
    ['current', 'savings', 'business', 'joint', 'other'].forEach(tp => {
      const opt = document.createElement('option');
      opt.value = tp;
      opt.textContent = t('relation.bank_account.type_' + tp) || tp;
      if (tp === ba.account_type) opt.selected = true;
      typeSelect.appendChild(opt);
    });
    typeSelect.addEventListener('change', () => { baState.account_type = typeSelect.value; });
    const currLabel = document.createElement('label');
    currLabel.textContent = t('relation.bank_account.currency') || 'Currency';
    const currInput = document.createElement('input');
    currInput.type = 'text';
    currInput.value = ba.currency;
    currInput.maxLength = 3;
    currInput.placeholder = 'EUR';
    currInput.dataset.testid = 'input-bank-account-currency';
    currInput.addEventListener('input', () => { currInput.value = currInput.value.toUpperCase(); baState.currency = currInput.value; });
    form.appendChild(ibanLabel);
    form.appendChild(ibanInput);
    form.appendChild(bicLabel);
    form.appendChild(bicInput);
    form.appendChild(bankNameLabel);
    form.appendChild(bankNameInput);
    form.appendChild(holderLabel);
    form.appendChild(holderInput);
    form.appendChild(typeLabel);
    form.appendChild(typeSelect);
    form.appendChild(currLabel);
    form.appendChild(currInput);
    form._getBankAccountValue = () => ({ ...baState });
    wrapper.appendChild(form);
    return wrapper;
  }
  if (type === 'isbn') {
    const isbnWrap = document.createElement('div');
    isbnWrap.className = 'isbn-input-wrapper';
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.value = value ? formatISBN(String(value)) : '';
    inp.maxLength = 17;
    inp.placeholder = '978-0-00-000000-0';
    inp.dataset.row = rowIdx;
    inp.dataset.col = colIdx;
    inp.dataset.testid = 'input-isbn';
    inp.addEventListener('blur', () => {
      const raw = inp.value.replace(/[-\s]/g, '');
      if (raw && !validateISBN(raw)) {
        inp.classList.add('input-error');
        inp.title = t('relation.isbn.invalid') || 'Invalid ISBN';
      } else {
        inp.classList.remove('input-error');
        inp.title = '';
      }
    });
    const convertBtn = document.createElement('button');
    convertBtn.type = 'button';
    convertBtn.className = 'isbn-convert-btn';
    convertBtn.textContent = '⇄';
    convertBtn.title = t('relation.isbn.convert') || 'Convert ISBN-10 ↔ ISBN-13';
    convertBtn.addEventListener('click', () => {
      const raw = inp.value.replace(/[-\s]/g, '');
      let converted = null;
      if (raw.length === 10) converted = isbn10to13(raw);
      else if (raw.length === 13) converted = isbn13to10(raw);
      if (converted) { inp.value = formatISBN(converted); inp.dispatchEvent(new Event('input', { bubbles: true })); }
    });
    const linksBtn = document.createElement('button');
    linksBtn.type = 'button';
    linksBtn.className = 'isbn-links-btn';
    linksBtn.textContent = '🔗';
    linksBtn.title = t('relation.isbn.bookstores') || 'Bookstore Links';
    linksBtn.addEventListener('click', () => {
      const raw = inp.value.replace(/[-\s]/g, '');
      if (!raw) return;
      const isbnAtt = st ? getAtt(st, colIdx) : null;
      const links = getISBNBookstoreLinks(raw, isbnAtt);
      const popup = document.createElement('div');
      popup.className = 'isbn-links-popup';
      Object.entries(links).forEach(([name, url]) => {
        const a = document.createElement('a');
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = name.replace(/_/g, ' ');
        popup.appendChild(a);
      });
      const closeP = (e) => { if (!popup.contains(e.target)) { popup.remove(); document.removeEventListener('click', closeP); } };
      document.addEventListener('click', closeP);
      isbnWrap.appendChild(popup);
    });
    isbnWrap.appendChild(inp);
    isbnWrap.appendChild(convertBtn);
    isbnWrap.appendChild(linksBtn);
    wrapper.appendChild(isbnWrap);
    return wrapper;
  }
  if (type === 'regular_expression') {
    const reVal = typeof value === 'object' && value ? value : { pattern: value ? String(value) : '', flags: '', test_cases: [] };
    const form = document.createElement('div');
    form.className = 'regex-form';
    form.dataset.row = rowIdx;
    form.dataset.col = colIdx;
    const reState = { pattern: reVal.pattern || '', flags: reVal.flags || '', test_cases: reVal.test_cases || [] };
    const patternLabel = document.createElement('label');
    patternLabel.textContent = t('relation.regex.pattern') || 'Pattern';
    const patternInput = document.createElement('input');
    patternInput.type = 'text';
    patternInput.value = reState.pattern;
    patternInput.placeholder = '^[a-z]+$';
    patternInput.dataset.testid = 'input-regex-pattern';
    patternInput.addEventListener('input', () => {
      reState.pattern = patternInput.value;
      if (!validateRegExpPattern(patternInput.value)) {
        patternInput.classList.add('input-error');
      } else {
        patternInput.classList.remove('input-error');
      }
      updateTestResults();
    });
    const flagsLabel = document.createElement('label');
    flagsLabel.textContent = t('relation.regex.flags') || 'Flags';
    const flagsContainer = document.createElement('div');
    flagsContainer.className = 'regex-flags-container';
    const REGEX_FLAGS = [
      { flag: 'g', i18n: 'relation.regex.flag_g', fallback: 'global' },
      { flag: 'i', i18n: 'relation.regex.flag_i', fallback: 'ignore case' },
      { flag: 'm', i18n: 'relation.regex.flag_m', fallback: 'multiline' },
      { flag: 's', i18n: 'relation.regex.flag_s', fallback: 'dot matches \\n' },
      { flag: 'u', i18n: 'relation.regex.flag_u', fallback: 'unicode' },
      { flag: 'v', i18n: 'relation.regex.flag_v', fallback: 'unicode sets' },
      { flag: 'y', i18n: 'relation.regex.flag_y', fallback: 'sticky' },
      { flag: 'd', i18n: 'relation.regex.flag_d', fallback: 'indices' }
    ];
    /**
     * Rebuilds the regex flags string from the current state of flag checkboxes.
     * Iterates all checkbox inputs in `flagsContainer`, concatenates checked flag
     * characters into `reState.flags`, then triggers `updateTestResults`.
     * @inner
     */
    function rebuildFlagsFromCheckboxes() {
      let flags = '';
      flagsContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => { if (cb.checked) flags += cb.dataset.flag; });
      reState.flags = flags;
      updateTestResults();
    }
    REGEX_FLAGS.forEach(f => {
      const cbLabel = document.createElement('label');
      cbLabel.className = 'regex-flag-label';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.dataset.flag = f.flag;
      cb.dataset.testid = 'checkbox-regex-flag-' + f.flag;
      cb.checked = reState.flags.includes(f.flag);
      cb.addEventListener('change', rebuildFlagsFromCheckboxes);
      cbLabel.appendChild(cb);
      const flagText = document.createElement('span');
      flagText.className = 'regex-flag-code';
      flagText.textContent = f.flag;
      cbLabel.appendChild(flagText);
      const descText = document.createElement('span');
      descText.className = 'regex-flag-desc';
      descText.textContent = t(f.i18n) || f.fallback;
      cbLabel.appendChild(descText);
      flagsContainer.appendChild(cbLabel);
    });
    const testArea = document.createElement('div');
    testArea.className = 'regex-test-area';
    const testLabel = document.createElement('label');
    testLabel.textContent = t('relation.regex.test_string') || 'Test';
    const testInput = document.createElement('input');
    testInput.type = 'text';
    testInput.placeholder = t('relation.regex.test_placeholder') || 'Type text to test...';
    testInput.dataset.testid = 'input-regex-test';
    const testResult = document.createElement('span');
    testResult.className = 'regex-test-result';
    /**
     * Tests the current regex pattern and flags against the test input string.
     * Updates `testResult` element with match/no-match/error indicator.
     * Called on pattern change, flag toggle, and test input change.
     * @inner
     */
    function updateTestResults() {
      if (!testInput.value) { testResult.textContent = ''; return; }
      const result = testRegExpPattern(reState.pattern, reState.flags, testInput.value);
      if (result.error) { testResult.textContent = '⚠ ' + result.error; testResult.className = 'regex-test-result regex-error'; }
      else if (result.match) { testResult.textContent = '✓'; testResult.className = 'regex-test-result regex-match'; }
      else { testResult.textContent = '✗'; testResult.className = 'regex-test-result regex-no-match'; }
    }
    testInput.addEventListener('input', updateTestResults);
    testArea.appendChild(testLabel);
    testArea.appendChild(testInput);
    testArea.appendChild(testResult);
    form.appendChild(patternLabel);
    form.appendChild(patternInput);
    form.appendChild(flagsLabel);
    form.appendChild(flagsContainer);
    form.appendChild(testArea);
    form._getRegexValue = () => ({ pattern: reState.pattern, flags: reState.flags, test_cases: reState.test_cases });
    wrapper.appendChild(form);
    return wrapper;
  }

  if (type === 'pointer') {
    return buildPointerCell(value, rowIdx, colIdx, true, st);
  } else if (type === 'relation') {
    const att = getAtt(st, colIdx);
    if (isAssociationAtt(att)) {
      return buildAssociationCell(value, rowIdx, colIdx, true, st, editorContext && editorContext.rowRef);
    }
    const btn = document.createElement('button');
    btn.className = 'relation-cell-btn';
    const count = value?.items?.length || 0;
    btn.innerHTML = `📋 ${count}`;
    btn.title = `View nested relation (${count} rows)`;
    btn.dataset.row = rowIdx;
    btn.dataset.col = colIdx;
    wrapper.appendChild(btn);
  } else if (type === 'boolean') {
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.dataset.row = rowIdx;
    checkbox.dataset.col = colIdx;
    checkbox.className = 'bool-tristate';
    if (value === true) {
      checkbox.checked = true;
      checkbox.classList.add('bool-tristate-true');
    } else if (value === false) {
      checkbox.checked = false;
      checkbox.classList.add('bool-tristate-false');
    } else {
      checkbox.checked = false;
      checkbox.indeterminate = true;
      checkbox.classList.add('bool-tristate-null');
    }
    wrapper.appendChild(checkbox);
  } else if (type === 'textarea') {
    const textarea = document.createElement('textarea');
    textarea.value = value || '';
    textarea.dataset.row = rowIdx;
    textarea.dataset.col = colIdx;
    textarea.className = 'relation-textarea';
    textarea.rows = 2;
    applyAttInputProps(textarea, st, colIdx);
    wrapper.appendChild(textarea);
  } else if (type === 'select') {
    const colName = st.columnNames[colIdx];
    const colOptions = getColumnOptions(st, colName);
    const select = document.createElement('select');
    select.dataset.row = rowIdx;
    select.dataset.col = colIdx;
    select.className = 'relation-select input-size-long';
    
    const emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = t('relation.common.select_placeholder');
    select.appendChild(emptyOpt);
    
    for (const [key, html] of Object.entries(colOptions)) {
      if (key.startsWith('---')) {
        const sep = document.createElement('option');
        sep.disabled = true;
        sep.textContent = html;
        sep.style.fontWeight = '600';
        select.appendChild(sep);
        continue;
      }
      const opt = document.createElement('option');
      opt.value = key;
      opt.innerHTML = html;
      if (value === key) opt.selected = true;
      select.appendChild(opt);
    }
    
    wrapper.appendChild(select);
  } else if (type === 'radio') {
    const colName = st.columnNames[colIdx];
    const colOptions = getColumnOptions(st, colName);
    const group = document.createElement('div');
    group.className = 'relation-radio-group input-size-long';
    group.dataset.row = rowIdx;
    group.dataset.col = colIdx;
    for (const [key, html] of Object.entries(colOptions)) {
      const lbl = document.createElement('label');
      const rb = document.createElement('input');
      rb.type = 'radio';
      rb.name = 'radio_' + colIdx + '_' + rowIdx;
      rb.value = key;
      if (value === key) rb.checked = true;
      lbl.appendChild(rb);
      const span = document.createElement('span');
      span.innerHTML = html;
      lbl.appendChild(span);
      group.appendChild(lbl);
    }
    wrapper.appendChild(group);
  } else if (type === 'file') {
    const btn = document.createElement('button');
    btn.className = 'relation-cell-btn';
    const count = value?.items?.length || 0;
    btn.innerHTML = '📎 ' + count;
    btn.title = 'View files (' + count + ')';
    btn.dataset.row = rowIdx;
    btn.dataset.col = colIdx;
    wrapper.appendChild(btn);
  } else if (type === 'i18n') {
    const editor = document.createElement('div');
    editor.className = 'i18n-editor';
    editor.dataset.col = colIdx;
    editor.dataset.values = JSON.stringify(value && typeof value === 'object' ? value : {});
    wrapper.appendChild(editor);
  } else if (type === 'object') {
    const editor = document.createElement('div');
    editor.className = 'object-editor';
    editor.dataset.col = colIdx;
    editor.dataset.values = JSON.stringify(value && typeof value === 'object' ? value : {});
    wrapper.appendChild(editor);
  } else if (type === 'number' || isNumberAttColumn(colIdx, st)) {
    const att = getAtt(st, colIdx);
    const cfg = getNumberConfig(att);
    const numObj = (value && typeof value === 'object' && 'value' in value) ? value : parseNumberInput(value, cfg);
    const inputDiv = document.createElement('div');
    inputDiv.className = 'number-input-wrapper';
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'number-input input-size-medium';
    input.value = numObj.input || '';
    input.placeholder = cfg.group || 'R';
    input.dataset.row = rowIdx;
    input.dataset.col = colIdx;
    const useSpinButtons = cfg.show_spin_buttons && isNumberContinuous(cfg);
    if (useSpinButtons) {
      input.type = 'number';
      if (cfg.step) input.step = cfg.step;
      else if (cfg.decimal_units !== null && cfg.decimal_units !== undefined) input.step = Math.pow(10, -cfg.decimal_units);
      else input.step = 'any';
      if (cfg.min !== null) input.min = cfg.min;
      if (cfg.max !== null) input.max = cfg.max;
      input.value = numObj.value !== null ? numObj.value : '';
    }
    input.addEventListener('blur', () => {
      const raw = input.value.trim();
      if (!raw) {
        input.classList.remove('number-input-invalid');
        input.title = '';
        return;
      }
      const parsed = parseNumberInput(raw, cfg);
      if (parsed.value === null) {
        input.classList.add('number-input-invalid');
        const msg = formatValidationError('value_parse_error', cfg);
        input.title = msg;
        showToast(msg, 'error');
        return;
      }
      const valErrors = validateNumberValue(parsed, cfg);
      if (valErrors.length > 0) {
        input.classList.add('number-input-invalid');
        const msgs = valErrors.map(e => formatValidationError(e, cfg));
        input.title = msgs.join(', ');
        showToast(msgs.join('\n'), 'error');
      } else {
        input.classList.remove('number-input-invalid');
        input.title = '';
        if (!useSpinButtons) {
          input.value = formatNumberValue(parsed, cfg);
        }
      }
    });
    inputDiv.appendChild(input);
    if (numObj.error !== null && numObj.error !== undefined) {
      const errSpan = document.createElement('span');
      errSpan.className = 'number-error-display';
      errSpan.textContent = ' \u00B1 ' + (typeof numObj.error === 'object' ? formatNumberValue({ value: numObj.error, error: null }, cfg) : numObj.error);
      inputDiv.appendChild(errSpan);
    }
    const validationErrors = validateNumberValue(numObj, cfg);
    if (validationErrors.length > 0) {
      input.classList.add('number-input-invalid');
      input.title = validationErrors.map(e => formatValidationError(e, cfg)).join(', ');
    }
    wrapper.appendChild(inputDiv);
  } else if (isAttDateColumn(colIdx, st)) {
    const dateCfg = getColumnDateConfig(colIdx, st);
    if (dateCfg) {
      const calInput = buildCalendarDateInput(value, dateCfg, editable, (newVal) => {
        if (editorContext && typeof editorContext.onValueChange === 'function') {
          editorContext.onValueChange(newVal);
        } else if (rowIdx >= 0 && st.relation.items[rowIdx]) {
          st.relation.items[rowIdx][colIdx] = newVal;
          logOperation(st, { op: 'inline_edit', id: getRowId(st, st.relation.items[rowIdx]), column: st.columnNames[colIdx], old: value, new: newVal });
        }
      });
      wrapper.appendChild(calInput);
    } else {
      const span = document.createElement('span');
      span.className = 'relation-cell-readonly';
      const numeric = getAttDateNumeric(value);
      span.textContent = numeric !== null ? numericToGregorianDisplay(numeric) : '—';
      wrapper.appendChild(span);
    }
  } else if (type === 'color') {
    const colorRow = document.createElement('div');
    colorRow.className = 'color-inline-row';
    const input = document.createElement('input');
    input.type = 'color';
    input.value = value || '#000000';
    input.dataset.row = rowIdx;
    input.dataset.col = colIdx;
    input.className = 'relation-input color-inline-input';
    colorRow.appendChild(input);
    const paletteBtn = document.createElement('button');
    paletteBtn.type = 'button';
    paletteBtn.className = 'color-inline-icon-btn color-edit-palette-btn';
    paletteBtn.dataset.col = colIdx;
    paletteBtn.title = t('relation.color.palette');
    paletteBtn.textContent = '🎨';
    paletteBtn.dataset.testid = 'button-color-palette-inline-' + colIdx;
    colorRow.appendChild(paletteBtn);
    const namedBtn = document.createElement('button');
    namedBtn.type = 'button';
    namedBtn.className = 'color-inline-icon-btn color-edit-named-btn';
    namedBtn.dataset.col = colIdx;
    namedBtn.title = t('relation.color.named_colors');
    namedBtn.textContent = '📛';
    namedBtn.dataset.testid = 'button-color-named-inline-' + colIdx;
    colorRow.appendChild(namedBtn);
    wrapper.appendChild(colorRow);
  } else {
    // Generic editable fallback for all remaining basic types. getInputType() maps the kind
    // to the right native HTML input type (text/number/date/email/tel/url/search/...), so
    // basic-type editing is complete here without a dedicated branch per kind.
    const input = document.createElement('input');
    input.type = getInputType(type);
    input.value = formatValueForInput(type, value);
    input.dataset.row = rowIdx;
    input.dataset.col = colIdx;
    input.className = 'relation-input ' + getInputSizeClass(type);
    if (type === 'int' || type === 'float' || type === 'range') {
      input.step = type === 'int' ? '1' : '0.001';
    }
    applyAttInputProps(input, st, colIdx);
    wrapper.appendChild(input);
  }
  
  return wrapWithAttProps(wrapper, st, colIdx);
}

/**
 * Maps an attribute kind/type string to the corresponding HTML input `type` attribute value.
 * Used by the fallback branch of `createInputForType` to set the correct native input type
 * for standard HTML5 input types (number, date, datetime-local, time, password, email,
 * tel, url, search, color). Defaults to 'text' for unrecognized types.
 *
 * @param {string} type - The attribute kind string.
 * @returns {string} HTML input type attribute value.
 */
export function getInputType(type) {
  switch (type) {
    case 'int':
    case 'float':
      return 'number';
    case 'date':
      return 'date';
    case 'datetime':
      return 'datetime-local';
    case 'time':
      return 'time';
    case 'password':
      return 'password';
    case 'email':
      return 'email';
    case 'tel':
      return 'tel';
    case 'url':
      return 'url';
    case 'search':
      return 'search';
    case 'color':
      return 'color';
    case 'range':
      return 'number';
    default:
      return 'text';
  }
}

/**
 * Returns a CSS size class for the input element based on the attribute kind.
 * Used by the fallback branch of `createInputForType` to apply width constraints.
 * Short types (int, float, color) get 'input-size-short', date/time types get
 * 'input-size-doubleshort', and everything else gets 'input-size-long'.
 *
 * @param {string} type - The attribute kind string.
 * @returns {string} CSS class name for input sizing.
 */
export function getInputSizeClass(type) {
  switch (type) {
    case 'int':
    case 'float':
    case 'color':
      return 'input-size-short';
    case 'date':
    case 'datetime':
    case 'time':
      return 'input-size-doubleshort';
    default:
      return 'input-size-long';
  }
}

/**
 * Formats a raw cell value into a string suitable for setting as an HTML input's `.value`.
 * Handles null/undefined (returns empty string) and datetime values (replaces space with 'T'
 * to match the `datetime-local` input format). All other values are coerced to String.
 *
 * @param {string} type - The attribute kind string.
 * @param {*} value - The raw cell value.
 * @returns {string} Formatted string for the input element's value attribute.
 */
export function formatValueForInput(type, value) {
  if (value === null || value === undefined) return '';
  if (type === 'datetime' && typeof value === 'string') {
    return value.replace(' ', 'T');
  }
  return String(value);
}
