import { resolveKindType } from '../core/kind-registry.js';
import { getActiveKind } from '../core/column-introspection.js';
import { escapeHtml } from '../core/utils.js';

/**
 * Checks whether an attribute supports multiple kinds.
 * A multi-kind attribute has an `attribute_kind` array with 2 or more entries,
 * allowing the user to switch between different data types for the same field.
 *
 * @param {Object} att - The attribute configuration object.
 * @returns {boolean} True if the attribute has multiple kinds defined.
 */
export function isMultiKind(att) {
  return att && Array.isArray(att.attribute_kind) && att.attribute_kind.length >= 2;
}

/**
 * Returns the list of resolved kind names for a multi-kind attribute.
 * Each raw kind key is mapped through `ATT_KIND_MAP` to its canonical name;
 * if no mapping exists, the raw key is returned as-is.
 *
 * @param {Object} att - The attribute configuration object.
 * @returns {string[]} Array of resolved kind names, or empty array if not multi-kind.
 */
export function getMultiKindOptions(att) {
  if (!isMultiKind(att)) return [];
  return att.attribute_kind.map(k => resolveKindType(k));
}

/**
 * Sets the currently active kind on an attribute by storing it in `_active_kind`.
 * This is a transient runtime property (prefixed with `_`) used to track which
 * kind the user has selected in a multi-kind field.
 *
 * @param {Object} att - The attribute configuration object.
 * @param {string} kindName - The kind key to set as active.
 */
export function setActiveKind(att, kindName) {
  if (att) att._active_kind = kindName;
}

/**
 * Extracts the value for the currently active kind from a multi-kind cell value.
 * Multi-kind cells store their data as an object keyed by kind name (e.g.,
 * `{ string: "hello", number: 42 }`). This function retrieves the value for
 * the specified active kind.
 *
 * @param {*} cellValue - The cell's stored value (object for multi-kind, or primitive).
 * @param {string} activeKind - The kind key to look up.
 * @returns {*} The value for the active kind, or null if not found, or the
 *              raw cellValue if it's not an object (fallback for non-multi-kind data).
 */
export function getMultiKindActiveValue(cellValue, activeKind) {
  if (!cellValue || typeof cellValue !== 'object') return cellValue;
  return cellValue[activeKind] !== undefined ? cellValue[activeKind] : null;
}

/**
 * Sets a value for a specific kind within a multi-kind cell value object.
 * If the cellValue is not an object, it is replaced with a new empty object
 * before setting the value.
 *
 * @param {*} cellValue - The existing cell value (object or primitive).
 * @param {string} kind - The kind key to set.
 * @param {*} value - The value to store for this kind.
 * @returns {Object} The updated cell value object.
 */
export function setMultiKindValue(cellValue, kind, value) {
  if (!cellValue || typeof cellValue !== 'object') cellValue = {};
  cellValue[kind] = value;
  return cellValue;
}

/**
 * Cleans a multi-kind cell value for persistence by keeping only the active kind's data.
 * This prevents stale values from other kinds being saved unnecessarily.
 *
 * @param {*} cellValue - The cell's stored value object.
 * @param {string} activeKind - The currently active kind key.
 * @returns {*} An object containing only the active kind's value, or the raw
 *              cellValue if it's not an object.
 */
export function cleanMultiKindForSave(cellValue, activeKind) {
  if (!cellValue || typeof cellValue !== 'object') return cellValue;
  const result = {};
  if (activeKind && cellValue[activeKind] !== undefined) {
    result[activeKind] = cellValue[activeKind];
  }
  return result;
}

/**
 * Initializes multi-kind configuration on an attribute by deep-cloning all current
 * properties into `att.multikind.original`. This snapshot is used later by
 * `switchMultiKind` to restore the attribute's base configuration when switching
 * between kinds.
 *
 * Pattern: Uses JSON round-trip for deep cloning; falls back to shallow copy
 * if serialization fails (e.g., for properties containing DOM references or functions).
 *
 * Guard: Only runs once per attribute — skips if `att.multikind` already exists.
 *
 * @param {Object} att - The attribute configuration object.
 */
export function initMultiKindConfig(att) {
  if (!att || att.multikind || !isMultiKind(att)) return;
  att.multikind = { original: {} };
  const skip = new Set(['multikind', '_active_kind', 'attribute_kind', 'name']);
  for (const key in att) {
    if (!skip.has(key) && att.hasOwnProperty(key)) {
      try { att.multikind.original[key] = JSON.parse(JSON.stringify(att[key])); } catch(e) { att.multikind.original[key] = att[key]; }
    }
  }
}

/**
 * Switches a multi-kind attribute to a different kind by:
 * 1. Deleting all non-preserved properties from the attribute
 * 2. Restoring the original base configuration (from `multikind.original`)
 * 3. Overlaying any kind-specific overrides (from `multikind[newKind]`)
 * 4. Setting `_active_kind` to the new kind
 *
 * This effectively resets the attribute to its default state and then applies
 * any saved customizations for the target kind. The preserved properties
 * (`multikind`, `_active_kind`, `attribute_kind`, `name`) are never deleted.
 *
 * Pattern: Destructive mutation — modifies the attribute object in place by
 * deleting and re-assigning properties.
 *
 * @param {Object} att - The attribute configuration object with `multikind` initialized.
 * @param {string} newKind - The kind key to switch to.
 * @param {Object} st - The relation state object (currently unused but available for future use).
 * @param {number} colIdx - The column index (currently unused but available for future use).
 */
export function switchMultiKind(att, newKind, st, colIdx) {
  if (!att || !att.multikind) return;
  const preserve = new Set(['multikind', '_active_kind', 'attribute_kind', 'name']);
  for (const key in att) {
    if (!preserve.has(key) && att.hasOwnProperty(key)) {
      delete att[key];
    }
  }
  if (att.multikind.original) {
    for (const key in att.multikind.original) {
      try { att[key] = JSON.parse(JSON.stringify(att.multikind.original[key])); } catch(e) { att[key] = att.multikind.original[key]; }
    }
  }
  if (att.multikind[newKind]) {
    for (const key in att.multikind[newKind]) {
      att[key] = att.multikind[newKind][key];
    }
  }
  att._active_kind = newKind;
}

/**
 * Builds the HTML for the multi-kind selector bar UI component.
 * Renders a bar containing:
 * - A label showing the currently active kind name (translated via `window.t`)
 * - A dropdown button (▼) to toggle the kind selection menu
 * - A hidden dropdown menu listing all available kinds with translated names
 *
 * The active kind is highlighted with the `active` CSS class in the dropdown.
 * Uses `escapeHtml` for XSS protection on all user-facing text.
 *
 * @param {Object} att - The attribute configuration object.
 * @param {number} colIdx - The column index, used for data attributes and test IDs.
 * @returns {string} HTML string for the selector bar, or empty string if not multi-kind.
 */
export function buildMultiKindSelectorHtml(att, colIdx) {
  if (!isMultiKind(att)) return '';
  const kinds = att.attribute_kind;
  const activeKind = getActiveKind(att);
  const kindLabel = resolveKindType(activeKind);
  const translatedLabel = window.t ? window.t('relation.kind.' + activeKind) || kindLabel : kindLabel;
  let html = '<div class="multikind-selector-bar" data-col="' + colIdx + '" data-testid="multikind-bar-' + colIdx + '">';
  html += '<span class="multikind-active-label">' + escapeHtml(translatedLabel) + '</span>';
  html += '<button class="multikind-dropdown-btn" data-testid="multikind-dropdown-' + colIdx + '" title="Switch kind">&#9660;</button>';
  html += '<div class="multikind-dropdown-menu" style="display:none;">';
  kinds.forEach(function(k) {
    const kLabel = resolveKindType(k);
    const kTranslated = window.t ? window.t('relation.kind.' + k) || kLabel : kLabel;
    const isActive = k === activeKind ? ' active' : '';
    html += '<div class="multikind-option' + isActive + '" data-kind="' + escapeHtml(k) + '" data-testid="multikind-opt-' + k + '">' + escapeHtml(kTranslated) + '</div>';
  });
  html += '</div></div>';
  return html;
}

/**
 * Initializes event listeners on all multi-kind selector bars within a container.
 * For each `.multikind-selector-bar` element found:
 * - Attaches a click handler on the dropdown button to toggle menu visibility
 * - Attaches click handlers on each kind option to:
 *   1. Call `switchMultiKind` to update the attribute configuration
 *   2. Hide the dropdown menu
 *   3. Re-render the input area with the new kind's editor (via `createEditInputHtml`)
 *   4. Re-initialize relation field behaviors in the new input area
 *   5. Update the active label text with the translated kind name
 *   6. Update the `active` CSS class on menu options
 *
 * Dependencies are injected via the `deps` object to avoid circular imports:
 * - `getAtt`: Resolves column index to attribute config
 * - `createEditInputHtml`: Generates the HTML for an input field of a given kind
 * - `initRelationFieldsInContainer`: Initializes interactive behaviors on rendered fields
 *
 * @param {HTMLElement} container - The DOM container holding the selector bars.
 * @param {Object} st - The relation state object.
 * @param {Array} row - The current data row.
 * @param {Object} deps - Dependency injection object with `getAtt`, `createEditInputHtml`,
 *                        and `initRelationFieldsInContainer` functions.
 */
export function initMultiKindSelectors(container, st, row, deps) {
  const { getAtt, createEditInputHtml, initRelationFieldsInContainer } = deps;
  container.querySelectorAll('.multikind-selector-bar').forEach(function(bar) {
    const colIdx = parseInt(bar.dataset.col);
    const att = getAtt(st, colIdx);
    if (!att || !isMultiKind(att)) return;
    const dropdownBtn = bar.querySelector('.multikind-dropdown-btn');
    const menu = bar.querySelector('.multikind-dropdown-menu');
    if (dropdownBtn && menu) {
      dropdownBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
      });
      menu.querySelectorAll('.multikind-option').forEach(function(opt) {
        opt.addEventListener('click', function(e) {
          e.stopPropagation();
          const newKind = opt.dataset.kind;
          switchMultiKind(att, newKind, st, colIdx);
          menu.style.display = 'none';
          const fieldWrapper = bar.closest('.row-field');
          if (fieldWrapper) {
            const inputArea = fieldWrapper.querySelector('.multikind-input-area');
            if (inputArea) {
              const val = row[colIdx];
              const activeVal = getMultiKindActiveValue(val, newKind);
              inputArea.innerHTML = createEditInputHtml(newKind, activeVal, colIdx, st);
              initRelationFieldsInContainer(inputArea, st, row, 'edit');
            }
          }
          bar.querySelector('.multikind-active-label').textContent = window.t ? window.t('relation.kind.' + newKind) || newKind : newKind;
          bar.querySelectorAll('.multikind-option').forEach(function(o) { o.classList.toggle('active', o.dataset.kind === newKind); });
        });
      });
    }
  });
}

/**
 * Formats a collection value (tuple, set, or bag) for read-only display.
 * Each collection type uses distinct delimiters:
 * - **Tuple**: `(item1, item2, ...)` — ordered, allows duplicates
 * - **Set**: `{item1, item2, ...}` — unordered, unique values
 * - **Bag**: `⟅item1 ×count, ...⟆` — multiset with multiplicity counts
 *
 * Handles both array and object representations of values. For objects,
 * keys are sorted numerically to maintain consistent display order.
 *
 * @param {*} value - The collection value (array, object, or primitive).
 * @param {string} type - The collection type: `'tuple'`, `'set'`, or `'bag'`.
 * @returns {string} Formatted display string, or empty string for null/undefined.
 */
export function formatCollectionForDisplay(value, type) {
  if (value === null || value === undefined) return '';
  if (type === 'tuple') {
    if (typeof value === 'object' && !Array.isArray(value)) {
      const keys = Object.keys(value).sort(function(a, b) { return parseInt(a) - parseInt(b); });
      const items = keys.map(function(k) { return value[k] != null ? String(value[k]) : 'null'; });
      return '(' + items.join(', ') + ')';
    }
    if (Array.isArray(value)) return '(' + value.join(', ') + ')';
    return String(value);
  }
  if (type === 'set') {
    if (typeof value === 'object' && !Array.isArray(value)) {
      const keys = Object.keys(value).sort(function(a, b) { return parseInt(a) - parseInt(b); });
      const items = keys.map(function(k) { return value[k] != null ? String(value[k]) : 'null'; });
      return '{' + items.join(', ') + '}';
    }
    if (Array.isArray(value)) return '{' + value.join(', ') + '}';
    return String(value);
  }
  if (type === 'bag') {
    if (typeof value === 'object' && !Array.isArray(value)) {
      const keys = Object.keys(value).sort(function(a, b) { return parseInt(a) - parseInt(b); });
      const items = keys.map(function(k) {
        const entry = value[k];
        if (entry && typeof entry === 'object' && entry.value !== undefined) {
          return String(entry.value) + ' ×' + (entry.count || 1);
        }
        return String(entry);
      });
      return '⟅' + items.join(', ') + '⟆';
    }
    return String(value);
  }
  return String(value);
}

/**
 * Builds the HTML for an editable collection (tuple, set, or bag) field.
 * Renders a list of existing items with input fields and remove buttons,
 * plus an "Add" button to append new entries.
 *
 * For **bag** type items, each entry has both a value input and a count input
 * (displayed as `value ×count`). For **tuple** and **set** types, each entry
 * has only a value input.
 *
 * The editor stores `data-col` and `data-type` attributes for later retrieval
 * by `gatherCollectionValue` and `initCollectionEditors`.
 *
 * @param {*} value - The current collection value (array or object).
 * @param {string} type - The collection type: `'tuple'`, `'set'`, or `'bag'`.
 * @param {number} colIdx - The column index for data attributes and test IDs.
 * @param {Object} att - The attribute configuration (used for `element_kind`).
 * @returns {string} HTML string for the collection editor.
 */
export function buildCollectionEditor(value, type, colIdx, att) {
  const editorId = 'collection-editor-' + colIdx + '-' + Date.now();
  let html = '<div class="collection-editor" data-col="' + colIdx + '" data-type="' + type + '" id="' + editorId + '">';
  const items = [];
  if (Array.isArray(value)) {
    value.forEach(function(v) { items.push(v); });
  } else if (value && typeof value === 'object') {
    const keys = Object.keys(value).sort(function(a, b) { return parseInt(a) - parseInt(b); });
    keys.forEach(function(k) { items.push(value[k]); });
  }
  const elementKind = (att && att.element_kind) || 'string';
  items.forEach(function(item, idx) {
    let displayVal = '';
    if (type === 'bag' && item && typeof item === 'object' && item.value !== undefined) {
      displayVal = String(item.value);
      html += '<div class="collection-item" data-idx="' + idx + '">';
      html += '<input type="text" class="collection-item-value" value="' + escapeHtml(displayVal) + '" data-testid="collection-val-' + colIdx + '-' + idx + '" />';
      html += ' ×<input type="number" class="collection-item-count" value="' + (item.count || 1) + '" min="0" style="width:50px" data-testid="collection-count-' + colIdx + '-' + idx + '" />';
      html += '<button class="btn-collection-remove" data-testid="collection-remove-' + colIdx + '-' + idx + '">✕</button>';
      html += '</div>';
    } else {
      displayVal = item != null ? String(item) : '';
      html += '<div class="collection-item" data-idx="' + idx + '">';
      html += '<input type="text" class="collection-item-value" value="' + escapeHtml(displayVal) + '" data-testid="collection-val-' + colIdx + '-' + idx + '" />';
      html += '<button class="btn-collection-remove" data-testid="collection-remove-' + colIdx + '-' + idx + '">✕</button>';
      html += '</div>';
    }
  });
  html += '<button class="btn btn-sm btn-outline btn-collection-add" data-testid="collection-add-' + colIdx + '">+ Add</button>';
  html += '</div>';
  return html;
}

/**
 * Gathers the current values from a collection editor DOM element and writes
 * them back into the row data. The result is always an object keyed by
 * string-indexed positions.
 *
 * For **bag** type: each entry is stored as `{ value, count }`.
 * For **set** type: duplicate values are silently dropped to enforce uniqueness.
 * For **tuple** type: all values are stored as-is.
 *
 * Mutates `row[colIdx]` directly with the gathered result.
 *
 * @param {HTMLElement} editor - The `.collection-editor` DOM element.
 * @param {Array} row - The data row to update.
 * @param {number} colIdx - The column index to write into.
 * @param {string} type - The collection type: `'tuple'`, `'set'`, or `'bag'`.
 */
export function gatherCollectionValue(editor, row, colIdx, type) {
  const result = {};
  const items = editor.querySelectorAll('.collection-item');
  items.forEach(function(item, idx) {
    const valInput = item.querySelector('.collection-item-value');
    const val = valInput ? valInput.value : '';
    if (type === 'bag') {
      const countInput = item.querySelector('.collection-item-count');
      const count = countInput ? parseInt(countInput.value) || 0 : 1;
      result[String(idx)] = { value: val, count: count };
    } else if (type === 'set') {
      const existingVals = Object.values(result);
      if (!existingVals.includes(val)) {
        result[String(idx)] = val;
      }
    } else {
      result[String(idx)] = val;
    }
  });
  row[colIdx] = result;
}

/**
 * Initializes all collection editor instances within a container by attaching
 * event listeners for interactive editing. For each `.collection-editor` found:
 *
 * - **Remove buttons**: Clicking removes the item DOM element and re-gathers values.
 * - **Add button**: Appends a new empty item (with count input for bags), attaches
 *   remove and change listeners, and triggers a re-gather on value changes.
 * - **Value/count inputs**: Listens for `change` events to keep row data in sync.
 *
 * Uses event delegation within each editor. New items added dynamically get their
 * own event listeners attached immediately after creation.
 *
 * @param {HTMLElement} container - The DOM container holding collection editors.
 * @param {Object} st - The relation state object (currently unused but available).
 * @param {Array} row - The data row being edited.
 */
export function initCollectionEditors(container, st, row) {
  container.querySelectorAll('.collection-editor').forEach(function(editor) {
    const colIdx = parseInt(editor.dataset.col);
    const type = editor.dataset.type;
    editor.querySelectorAll('.btn-collection-remove').forEach(function(btn) {
      btn.addEventListener('click', function() {
        const item = btn.closest('.collection-item');
        if (item) item.remove();
        gatherCollectionValue(editor, row, colIdx, type);
      });
    });
    const addBtn = editor.querySelector('.btn-collection-add');
    if (addBtn) {
      addBtn.addEventListener('click', function() {
        const items = editor.querySelectorAll('.collection-item');
        const newIdx = items.length;
        const newItem = document.createElement('div');
        newItem.className = 'collection-item';
        newItem.dataset.idx = newIdx;
        if (type === 'bag') {
          newItem.innerHTML = '<input type="text" class="collection-item-value" value="" data-testid="collection-val-' + colIdx + '-' + newIdx + '" /> ×<input type="number" class="collection-item-count" value="1" min="0" style="width:50px" data-testid="collection-count-' + colIdx + '-' + newIdx + '" /><button class="btn-collection-remove" data-testid="collection-remove-' + colIdx + '-' + newIdx + '">✕</button>';
        } else {
          newItem.innerHTML = '<input type="text" class="collection-item-value" value="" data-testid="collection-val-' + colIdx + '-' + newIdx + '" /><button class="btn-collection-remove" data-testid="collection-remove-' + colIdx + '-' + newIdx + '">✕</button>';
        }
        addBtn.parentNode.insertBefore(newItem, addBtn);
        newItem.querySelector('.btn-collection-remove').addEventListener('click', function() {
          newItem.remove();
          gatherCollectionValue(editor, row, colIdx, type);
        });
        const valInput = newItem.querySelector('.collection-item-value');
        if (valInput) valInput.addEventListener('change', function() { gatherCollectionValue(editor, row, colIdx, type); });
        const countInput = newItem.querySelector('.collection-item-count');
        if (countInput) countInput.addEventListener('change', function() { gatherCollectionValue(editor, row, colIdx, type); });
      });
    }
    editor.querySelectorAll('.collection-item-value, .collection-item-count').forEach(function(inp) {
      inp.addEventListener('change', function() { gatherCollectionValue(editor, row, colIdx, type); });
    });
  });
}
