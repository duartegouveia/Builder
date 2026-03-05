/**
 * @module core/templates
 * @description Template mode management for relation entities.
 *
 * Implements a "template mode" pattern where users can create named sets of rows
 * (template_items) that serve as reusable record blueprints. When template mode is
 * active, `st.relation.items` is swapped to point at the template's row array, so all
 * existing table operations (add, edit, delete) work transparently on template data.
 *
 * Key patterns:
 * - **Reference-swap**: `enterTemplateMode` saves the real `items` array reference in
 *   `_baseItems` and replaces `items` with the template array. `exitTemplateMode` reverses
 *   the swap. This is a shallow reference swap — no deep cloning occurs.
 * - **Dependency injection**: External functions (generateGuid, renderTable, etc.) are
 *   injected via `setTemplateDeps` to avoid circular imports with relation-builder.
 * - **Global state**: `window.templateName` tracks the active template name globally,
 *   which means only one template mode can be active at a time across all entities.
 *
 * Potential issues flagged:
 * - DATA CORRUPTION RISK: `enterTemplateMode` does a shallow reference swap. If any code
 *   holds a stale reference to the original `items` array and mutates it, changes may be
 *   lost or applied to the wrong dataset.
 * - NO DEEP CLONE in `applyTemplate`: rows are shallow-copied with spread (`[...templateRow]`).
 *   If row cells contain objects/arrays (e.g., association values), both template and applied
 *   rows will share the same nested references.
 * - `_baseItems` is never cleaned up: after `exitTemplateMode`, `_baseItems` remains on the
 *   relation object. Re-entering template mode will skip saving `_baseItems` if it already
 *   exists, which is correct but relies on the reference still being valid.
 * - `window.templateName` is global: switching entities while in template mode does not
 *   auto-exit, potentially causing `syncItemsForMode` to operate on the wrong entity.
 * - `totalRecords` is computed in `showTemplateApplyDialog` but never used (dead code).
 */

/** @type {Object} Injected dependencies from the host module */
let _deps = {};

/**
 * Injects external dependencies needed by this module.
 * Uses the dependency-injection pattern to break circular imports with relation-builder.
 * @param {Object} deps - Dependency map containing: all_entities, getNextNegativeId,
 *   generateGuid, generateUlid, generateFid, resolveColumnKind, showToast, renderTable
 */
export function setTemplateDeps(deps) {
  _deps = deps;
}

/**
 * Returns the global entity map from injected deps.
 * @returns {Object} Map of entity name → entity state objects
 */
function getAllEntities() { return _deps.all_entities || {}; }

/**
 * Generates a new negative ID for template-applied rows (avoids collision with real IDs).
 * Falls back to `-Date.now()` string if dep not injected.
 * @returns {string} A negative numeric string ID
 */
function getNextNegativeId() { return _deps.getNextNegativeId ? _deps.getNextNegativeId() : String(-Date.now()); }

/**
 * Generates a new GUID. Falls back to `crypto.randomUUID()` if dep not injected.
 * @returns {string} A UUID v4 string
 */
function generateGuid() { return _deps.generateGuid ? _deps.generateGuid() : crypto.randomUUID(); }

/**
 * Generates a new ULID. Returns empty string if dep not injected.
 * @returns {string} A ULID string or empty string
 */
function generateUlid() { return _deps.generateUlid ? _deps.generateUlid() : ''; }

/**
 * Generates a formatted ID (FID) based on column config and relation context.
 * Returns empty string if dep not injected.
 * @param {Object} cfg - FID configuration object
 * @param {Object} rel - The relation object (used for sequence counters)
 * @returns {string} A formatted ID string or empty string
 */
function generateFid(cfg, rel) { return _deps.generateFid ? _deps.generateFid(cfg, rel) : ''; }

/**
 * Resolves the effective kind of a column definition.
 * Falls back to 'string' if dep not injected.
 * @param {*} colValue - Column definition (string kind name or object with attribute_kind)
 * @returns {string} The resolved kind name
 */
function resolveColumnKind(colValue) { return _deps.resolveColumnKind ? _deps.resolveColumnKind(colValue) : 'string'; }

/**
 * Displays a toast notification. No-op if dep not injected.
 * @param {string} msg - Toast message text
 * @param {string} type - Toast type ('success', 'info', 'error', etc.)
 */
function showToast(msg, type) { if (_deps.showToast) _deps.showToast(msg, type); }

/**
 * Re-renders the table for the given state. No-op if dep not injected.
 * @param {Object} st - Relation state object
 */
function renderTable(st) { if (_deps.renderTable) _deps.renderTable(st); }

/**
 * Translation helper — delegates to `window.t()` or returns the key as-is.
 * @param {string} k - Translation key
 * @returns {string} Translated string or the key itself
 */
function t(k) { return (window.t || function(x) { return x; })(k); }

/**
 * Formatted translation helper — delegates to `window.tf()` for interpolated translations.
 * @param {string} k - Translation key
 * @param {Object} v - Interpolation values
 * @returns {string} Translated and interpolated string
 */
function tf(k, v) { return (window.tf || function(x) { return x; })(k, v); }

if (typeof window !== 'undefined' && window.templateName === undefined) {
  window.templateName = '';
}

/**
 * Checks whether the application is currently in template mode.
 * Template mode is tracked via the global `window.templateName` — non-empty means active.
 * @returns {boolean} True if a template is currently active
 */
export function isTemplateMode() {
  return typeof window !== 'undefined' && window.templateName !== '' && window.templateName != null;
}

/**
 * Returns the active items array depending on whether template mode is active.
 * In template mode, returns (and lazily initializes) the template's item array.
 * In normal mode, returns `st.relation.items`.
 *
 * NOTE: Mutates `st.relation` by creating `template_items` and sub-arrays if missing.
 *
 * @param {Object} st - Relation state object with `st.relation.items` and optional `st.relation.template_items`
 * @returns {Array} The active items array (real or template)
 */
export function getActiveItems(st) {
  if (!st || !st.relation) return [];
  if (isTemplateMode()) {
    if (!st.relation.template_items) st.relation.template_items = {};
    if (!st.relation.template_items[window.templateName]) {
      st.relation.template_items[window.templateName] = [];
    }
    return st.relation.template_items[window.templateName];
  }
  return st.relation.items;
}

/**
 * Replaces the active items array depending on the current mode.
 * In template mode, sets the template's item array. In normal mode, sets `st.relation.items`.
 *
 * @param {Object} st - Relation state object
 * @param {Array} items - The new items array to assign
 */
export function setActiveItems(st, items) {
  if (!st || !st.relation) return;
  if (isTemplateMode()) {
    if (!st.relation.template_items) st.relation.template_items = {};
    st.relation.template_items[window.templateName] = items;
  } else {
    st.relation.items = items;
  }
}

/**
 * Returns the list of template names defined on a single entity's relation.
 * @param {Object} st - Relation state object
 * @returns {string[]} Array of template names, or empty array if none
 */
export function getTemplateNames(st) {
  if (!st || !st.relation || !st.relation.template_items) return [];
  return Object.keys(st.relation.template_items);
}

/**
 * Collects all unique template names across every entity in the system.
 * Iterates all entities from `_deps.all_entities`, handling both `entitySt.relation`
 * and direct `entitySt` structures (dual-format tolerance).
 * @returns {string[]} Deduplicated array of template names across all entities
 */
export function getTemplateNamesAcrossAllEntities() {
  const all = getAllEntities();
  const names = new Set();
  for (const [entityName, entitySt] of Object.entries(all)) {
    const rel = entitySt.relation || entitySt;
    if (rel && rel.template_items) {
      for (const name of Object.keys(rel.template_items)) {
        names.add(name);
      }
    }
  }
  return [...names];
}

/**
 * Gathers summary info about a specific template across all entities.
 * Returns which entities have rows for this template and how many.
 * Skips entities with zero template rows.
 * @param {string} templateName - The template name to look up
 * @returns {Array<{entity: string, count: number}>} Per-entity record counts
 */
export function getTemplateInfo(templateName) {
  const all = getAllEntities();
  const info = [];
  for (const [entityName, entitySt] of Object.entries(all)) {
    const rel = entitySt.relation || entitySt;
    if (rel && rel.template_items && rel.template_items[templateName]) {
      const items = rel.template_items[templateName];
      if (items.length > 0) {
        info.push({ entity: entityName, count: items.length });
      }
    }
  }
  return info;
}

/**
 * Ensures the `template_items` map exists on a relation object.
 * Mutates `rel` in place by adding an empty object if missing.
 * @param {Object} rel - Relation object (st.relation)
 */
export function ensureTemplateItems(rel) {
  if (!rel.template_items) rel.template_items = {};
}

/**
 * Applies a named template by copying its rows into each entity's real `items` array.
 * For each template row:
 * 1. Shallow-copies the row array (`[...templateRow]`)
 * 2. Regenerates identity columns (id, guid, ulid, fid) so applied rows get unique IDs
 * 3. Stamps `_template_source` column (if present) with the template name
 * 4. Pushes the new row into `rel.items`
 *
 * ISSUE: Only shallow-copies rows — nested objects/arrays in cells are shared between
 * template and applied rows. Consider using `structuredClone` for full isolation.
 *
 * @param {string} templateName - The template to apply
 * @returns {{totalCreated: number, entityCount: number}} Summary of rows created and entities affected
 */
export function applyTemplate(templateName) {
  const all = getAllEntities();
  let totalCreated = 0;
  let entityCount = 0;

  for (const [entityName, entitySt] of Object.entries(all)) {
    const rel = entitySt.relation || entitySt;
    if (!rel || !rel.template_items || !rel.template_items[templateName]) continue;
    const templateRows = rel.template_items[templateName];
    if (!templateRows || templateRows.length === 0) continue;

    if (!rel.items) rel.items = [];
    const cols = rel.columns || {};
    const colNames = Object.keys(cols);

    for (const templateRow of templateRows) {
      const newRow = [...templateRow];

      for (let i = 0; i < colNames.length; i++) {
        const colDef = cols[colNames[i]];
        const kind = resolveColumnKind(colDef);
        if (kind === 'id') {
          newRow[i] = getNextNegativeId();
        } else if (kind === 'guid') {
          newRow[i] = generateGuid();
        } else if (kind === 'ulid') {
          newRow[i] = generateUlid();
        } else if (kind === 'fid') {
          const fidCfg = (typeof colDef === 'object' && colDef.fid) ? colDef.fid : null;
          if (fidCfg) {
            newRow[i] = generateFid(fidCfg, rel);
          }
        }
      }

      const tsIdx = colNames.indexOf('_template_source');
      if (tsIdx !== -1) {
        newRow[tsIdx] = templateName;
      }

      rel.items.push(newRow);
      totalCreated++;
    }
    entityCount++;
  }

  return { totalCreated, entityCount };
}

/**
 * Enters template mode for a given state and template name.
 * Performs a reference-swap: saves the current `items` in `_baseItems`, then points
 * `items` at the template's row array. Sets `window.templateName` globally.
 *
 * ISSUE: If called while already in template mode for a different template, `_baseItems`
 * will NOT be updated (guard: `if (!st.relation._baseItems)`), which is correct — it
 * preserves the original real items. However, this means template-to-template switching
 * leaves the intermediate template's items orphaned in `items` until `syncItemsForMode`
 * or `exitTemplateMode` is called.
 *
 * @param {Object} st - Relation state object
 * @param {string} templateName - Name of the template to activate
 */
export function enterTemplateMode(st, templateName) {
  if (!templateName) return;
  ensureTemplateItems(st.relation);
  if (!st.relation.template_items[templateName]) {
    st.relation.template_items[templateName] = [];
  }
  if (!st.relation._baseItems) {
    st.relation._baseItems = st.relation.items;
  }
  window.templateName = templateName;
  st.relation.items = st.relation.template_items[templateName];
  document.documentElement.setAttribute('data-template-mode', 'active');
  renderTemplateTopBar(st);
}

/**
 * Exits template mode by restoring `items` from `_baseItems` and clearing the global
 * template name. Does NOT delete `_baseItems` from the relation (kept for potential re-entry).
 *
 * ISSUE: Does not validate `st` or `st.relation` — will throw if called with null/undefined.
 * Contrast with `syncItemsForMode` which has null guards.
 *
 * @param {Object} st - Relation state object
 */
export function exitTemplateMode(st) {
  if (st.relation._baseItems) {
    st.relation.items = st.relation._baseItems;
  }
  window.templateName = '';
  document.documentElement.removeAttribute('data-template-mode');
  hideTemplateTopBar();
}

/**
 * Synchronizes `st.relation.items` to match the current mode (template or normal).
 * Called when re-rendering or switching context to ensure `items` points to the correct
 * array. Essentially a defensive re-application of the reference-swap.
 *
 * In template mode: saves `_baseItems` if needed, points `items` at the template array.
 * In normal mode: restores `items` from `_baseItems` if it exists.
 *
 * @param {Object} st - Relation state object (null-safe)
 */
export function syncItemsForMode(st) {
  if (!st || !st.relation) return;
  if (isTemplateMode()) {
    ensureTemplateItems(st.relation);
    if (!st.relation._baseItems) {
      st.relation._baseItems = st.relation.items;
    }
    if (!st.relation.template_items[window.templateName]) {
      st.relation.template_items[window.templateName] = [];
    }
    st.relation.items = st.relation.template_items[window.templateName];
    if (!document.documentElement.hasAttribute('data-template-mode')) {
      document.documentElement.setAttribute('data-template-mode', 'active');
    }
    var bar = document.getElementById('template-top-bar');
    if (bar) bar.style.display = 'flex';
  } else {
    if (st.relation._baseItems) {
      st.relation.items = st.relation._baseItems;
    }
    if (document.documentElement.hasAttribute('data-template-mode')) {
      document.documentElement.removeAttribute('data-template-mode');
    }
    hideTemplateTopBar();
  }
}

/**
 * Displays a modal dialog for entering template mode.
 * Offers two options: select an existing template from a dropdown, or type a new
 * template name. On confirm, calls `enterTemplateMode` and re-renders the table.
 *
 * UI pattern: Creates a full-screen overlay with centered dialog, built entirely
 * via DOM API (no innerHTML). Dismissible by clicking the overlay backdrop.
 *
 * ISSUE: The `selectedName` variable is shared between the select dropdown and the
 * text input. If user selects from dropdown then types in the input, the input wins
 * (last-write). However, selecting from dropdown after typing does NOT clear the
 * input's visual value, which could confuse users about which name will be used.
 *
 * @param {Object} st - Relation state object
 */
function showNewTemplateNameDialog(callback) {
  var overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;';

  var dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--surface-raised,#fff);border-radius:8px;padding:20px;min-width:380px;max-width:500px;box-shadow:0 4px 24px rgba(0,0,0,0.2);color:var(--foreground,#333);';

  var title = document.createElement('h3');
  title.style.cssText = 'margin:0 0 16px 0;';
  title.textContent = t('relation.template.create_new');
  dialog.appendChild(title);

  var inputLabel = document.createElement('div');
  inputLabel.style.cssText = 'margin-bottom:6px;font-size:13px;color:var(--text-muted,#666);';
  inputLabel.textContent = t('relation.template.new_name_prompt');
  dialog.appendChild(inputLabel);

  var nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.setAttribute('data-testid', 'input-template-new-name');
  nameInput.placeholder = t('relation.template.template_name');
  nameInput.style.cssText = 'width:100%;padding:6px 8px;border:1px solid var(--border-subtle,#ccc);border-radius:4px;box-sizing:border-box;background:var(--input-bg,#fff);color:var(--foreground,#333);';
  dialog.appendChild(nameInput);

  var btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:16px;';

  var cancelBtn = document.createElement('button');
  cancelBtn.setAttribute('data-testid', 'button-template-new-cancel');
  cancelBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:1px solid var(--border-subtle,#ccc);background:var(--surface-base,#fff);cursor:pointer;color:var(--foreground,#333);';
  cancelBtn.textContent = t('relation.structure.ro_cancel');
  cancelBtn.addEventListener('click', function() { overlay.remove(); });

  var confirmBtn = document.createElement('button');
  confirmBtn.setAttribute('data-testid', 'button-template-new-confirm');
  confirmBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:none;background:var(--color-1,#4a90d9);color:#fff;cursor:pointer;';
  confirmBtn.textContent = t('relation.template.enter_mode');
  confirmBtn.addEventListener('click', function() {
    var val = nameInput.value.trim();
    if (!val) return;
    overlay.remove();
    callback(val);
  });

  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(confirmBtn);
  dialog.appendChild(btnRow);

  overlay.appendChild(dialog);
  overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
  nameInput.focus();
}

export function showTemplateEnterDialog(st) {
  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;';

  const dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--surface-raised,#fff);border-radius:8px;padding:20px;min-width:380px;max-width:500px;box-shadow:0 4px 24px rgba(0,0,0,0.2);color:var(--foreground,#333);';

  const title = document.createElement('h3');
  title.style.cssText = 'margin:0 0 16px 0;';
  title.textContent = t('relation.template.enter_mode');
  dialog.appendChild(title);

  const existingNames = getTemplateNamesAcrossAllEntities();

  let selectedName = '';

  const newLabel = document.createElement('div');
  newLabel.style.cssText = 'margin-bottom:6px;font-size:13px;color:var(--text-muted,#666);';
  newLabel.textContent = t('relation.template.or_create_new');
  dialog.appendChild(newLabel);

  const newInput = document.createElement('input');
  newInput.type = 'text';
  newInput.placeholder = t('relation.template.template_name');
  newInput.style.cssText = 'width:100%;padding:6px 8px;border:1px solid var(--border-subtle,#ccc);border-radius:4px;box-sizing:border-box;margin-bottom:12px;background:var(--input-bg,#fff);color:var(--foreground,#333);';
  newInput.addEventListener('input', () => {
    if (newInput.value.trim()) selectedName = newInput.value.trim();
  });
  dialog.appendChild(newInput);

  if (existingNames.length > 0) {
    const selectLabel = document.createElement('div');
    selectLabel.style.cssText = 'margin-bottom:6px;font-size:13px;color:var(--text-muted,#666);';
    selectLabel.textContent = t('relation.template.select_existing');
    dialog.appendChild(selectLabel);

    const select = document.createElement('select');
    select.style.cssText = 'width:100%;padding:6px 8px;border:1px solid var(--border-subtle,#ccc);border-radius:4px;margin-bottom:12px;background:var(--input-bg,#fff);color:var(--foreground,#333);';
    const emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = '—';
    select.appendChild(emptyOpt);
    for (const name of existingNames) {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      select.appendChild(opt);
    }
    select.addEventListener('change', () => { selectedName = select.value; });
    dialog.appendChild(select);
  }

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:16px;';

  const cancelBtn = document.createElement('button');
  cancelBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:1px solid var(--border-subtle,#ccc);background:var(--surface-base,#fff);cursor:pointer;color:var(--foreground,#333);';
  cancelBtn.textContent = t('relation.structure.ro_cancel');
  cancelBtn.addEventListener('click', () => overlay.remove());

  const confirmBtn = document.createElement('button');
  confirmBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:none;background:var(--color-1,#4a90d9);color:#fff;cursor:pointer;';
  confirmBtn.textContent = t('relation.template.enter_mode');
  confirmBtn.addEventListener('click', () => {
    if (!selectedName) return;
    enterTemplateMode(st, selectedName);
    overlay.remove();
    renderTable(st);
  });

  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(confirmBtn);
  dialog.appendChild(btnRow);

  overlay.appendChild(dialog);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
  newInput.focus();
}

/**
 * Displays a modal dialog for applying an existing template to real data.
 * Shows a selectable list of all templates across entities, with per-entity record counts.
 * Skips the currently active template (if in template mode) to prevent self-application.
 * On confirm, calls `applyTemplate` which copies template rows into real `items` arrays
 * with regenerated identity columns, then shows a success toast and re-renders.
 *
 * ISSUE: `totalRecords` (line computing `info.reduce(...)`) is calculated but never used
 * — this is dead code that could be removed or used for display.
 *
 * @param {Object} st - Relation state object
 */
export function renderTemplateTopBar(st) {
  var bar = document.getElementById('template-top-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'template-top-bar';
    bar.className = 'template-top-bar';
    bar.setAttribute('data-testid', 'template-top-bar');
    document.body.insertBefore(bar, document.body.firstChild);
  }
  bar.innerHTML = '';
  bar.style.display = 'flex';

  var iconLabel = document.createElement('span');
  iconLabel.className = 'template-top-bar-label';
  iconLabel.setAttribute('data-testid', 'text-template-label');
  iconLabel.textContent = '📐 ' + t('relation.template.data_template_label');
  bar.appendChild(iconLabel);

  var nameEl = document.createElement('strong');
  nameEl.className = 'template-top-bar-name';
  nameEl.setAttribute('data-testid', 'text-template-name');
  nameEl.textContent = window.templateName || '';
  bar.appendChild(nameEl);

  var allNames = getTemplateNamesAcrossAllEntities();

  if (allNames.length > 1) {
    var switchLabel = document.createElement('span');
    switchLabel.className = 'template-top-bar-switch-label';
    switchLabel.textContent = t('relation.template.switch_to');
    bar.appendChild(switchLabel);

    var select = document.createElement('select');
    select.className = 'template-top-bar-select';
    select.setAttribute('data-testid', 'select-template-switch');
    for (var i = 0; i < allNames.length; i++) {
      var opt = document.createElement('option');
      opt.value = allNames[i];
      opt.textContent = allNames[i];
      if (allNames[i] === window.templateName) opt.selected = true;
      select.appendChild(opt);
    }
    select.addEventListener('change', function() {
      var newName = select.value;
      if (newName && newName !== window.templateName) {
        exitTemplateMode(st);
        enterTemplateMode(st, newName);
        renderTable(st);
      }
    });
    bar.appendChild(select);
  }

  var newBtn = document.createElement('button');
  newBtn.className = 'template-new-btn';
  newBtn.setAttribute('data-testid', 'button-template-new');
  newBtn.textContent = '+ ' + t('relation.template.new_name');
  newBtn.addEventListener('click', function() {
    showNewTemplateNameDialog(function(newName) {
      exitTemplateMode(st);
      enterTemplateMode(st, newName);
      renderTable(st);
    });
  });
  bar.appendChild(newBtn);

  var exitBtn = document.createElement('button');
  exitBtn.className = 'template-exit-btn';
  exitBtn.setAttribute('data-testid', 'button-template-exit');
  exitBtn.textContent = '✕ ' + t('relation.template.exit_mode');
  exitBtn.addEventListener('click', function() {
    exitTemplateMode(st);
    hideTemplateTopBar();
    renderTable(st);
  });
  bar.appendChild(exitBtn);
}

export function hideTemplateTopBar() {
  var bar = document.getElementById('template-top-bar');
  if (bar) bar.style.display = 'none';
}

export function showTemplateApplyDialog(st) {
  const allNames = getTemplateNamesAcrossAllEntities();
  if (allNames.length === 0) {
    showToast(t('relation.template.no_templates'), 'info');
    return;
  }

  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;';

  const dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--surface-raised,#fff);border-radius:8px;padding:20px;min-width:400px;max-width:600px;max-height:80vh;overflow-y:auto;box-shadow:0 4px 24px rgba(0,0,0,0.2);';

  const title = document.createElement('h3');
  title.style.cssText = 'margin:0 0 16px 0;';
  title.textContent = t('relation.template.apply');
  dialog.appendChild(title);

  let selectedTemplate = '';

  for (const name of allNames) {
    if (isTemplateMode() && name === window.templateName) continue;
    const info = getTemplateInfo(name);
    const totalRecords = info.reduce((sum, i) => sum + i.count, 0);

    const item = document.createElement('div');
    item.style.cssText = 'padding:10px 12px;margin:4px 0;border-radius:6px;cursor:pointer;border:1px solid var(--border-subtle,#ddd);';

    const nameEl = document.createElement('div');
    nameEl.style.cssText = 'font-weight:600;margin-bottom:4px;';
    nameEl.textContent = name;
    item.appendChild(nameEl);

    for (const entry of info) {
      const detail = document.createElement('div');
      detail.style.cssText = 'font-size:12px;color:var(--text-muted,#666);padding-left:8px;';
      detail.textContent = tf('relation.template.records_in', { count: entry.count, entity: entry.entity });
      item.appendChild(detail);
    }

    item.addEventListener('click', () => {
      dialog.querySelectorAll('.template-selected').forEach(el => {
        el.classList.remove('template-selected');
        el.style.background = '';
        el.style.borderColor = 'var(--border-subtle,#ddd)';
      });
      item.classList.add('template-selected');
      item.style.background = 'var(--surface-subtle,#f0f0f0)';
      item.style.borderColor = 'var(--border-strong,#999)';
      selectedTemplate = name;
    });

    dialog.appendChild(item);
  }

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:16px;';

  const cancelBtn = document.createElement('button');
  cancelBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:1px solid var(--border-subtle,#ccc);background:var(--surface-base,#fff);cursor:pointer;';
  cancelBtn.textContent = t('relation.structure.ro_cancel');
  cancelBtn.addEventListener('click', () => overlay.remove());

  const confirmBtn = document.createElement('button');
  confirmBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:none;background:var(--color-1,#4a90d9);color:#fff;cursor:pointer;';
  confirmBtn.textContent = t('relation.template.apply');
  confirmBtn.addEventListener('click', () => {
    if (!selectedTemplate) return;
    const result = applyTemplate(selectedTemplate);
    overlay.remove();
    showToast(tf('relation.template.applied_success', { count: result.totalCreated, entities: result.entityCount }), 'success');
    renderTable(st);
  });

  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(confirmBtn);
  dialog.appendChild(btnRow);

  overlay.appendChild(dialog);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
}
