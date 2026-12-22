/** One active editor; mounted instances use a private relation facade so that
 * the registry, offline storage and other views keep their real rows. */
import { checkPermission } from './rbac.js';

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
  if (!isTemplateMode()) editor = null;
}

/**
 * Returns the global entity map from injected deps.
 * @returns {Object} Map of entity name → entity state objects
 */
function getAllEntities(st) {
  const all = _deps.all_entities || {};
  const local = editor && st?.relation === editor.draft ? editor.base : st?.relation;
  // An embedded instance may be a private copy or absent from the registry.
  if (!local?.name || all[local.name] === local || all[local.name]?.relation === local) return all;
  if (Object.values(all).some(e => (e.relation || e) === local)) return all;
  return { ...all, [local.name]: local };
}

/**
 * Generates a new negative ID for template-applied rows (avoids collision with real IDs).
 * Falls back to `-Date.now()` string if dep not injected.
 * @returns {string} A negative numeric string ID
 */
function getNextNegativeId(st) { return _deps.getNextNegativeId ? _deps.getNextNegativeId(st) : String(-Date.now()); }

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
function showToast(...args) { _deps.showToast?.(...args); }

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
let editor = null;
export function isTemplateMode(st) {
  if (st && editor && editor.draft !== st.relation) return false;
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
  if (isTemplateMode(st)) {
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
  if (isTemplateMode(st)) {
    if (!st.relation.template_items) st.relation.template_items = {};
    const rows = isolateRows(items, st.relation._baseItems || st.relation.items);
    st.relation.template_items[window.templateName] = rows;
    if (editor) st.relation.items = rows;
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
export function getTemplateNamesAcrossAllEntities(st) {
  const all = getAllEntities(st);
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
function targets(name, st) {
  const seen = new Set();
  const list = [];
  for (const [key, entitySt] of Object.entries(getAllEntities(st))) {
    const rel = entitySt.relation || entitySt;
    const rows = rel.template_items?.[name];
    if (!Array.isArray(rows) || !rows.length || seen.has(rel)) continue;
    seen.add(rel);
    list.push({ entity: rel.name || key, count: rows.length, rel, entitySt, templateRows: rows });
  }
  return list;
}

export function getTemplateInfo(name, st) {
  return targets(name, st).map(({ entity, count }) => ({ entity, count }));
}

function canApply(name, st) {
  if (isTemplateMode(st) || (isTemplateMode() && ownerVisible()) || !canManageTemplates(st) || st?.rel_options?.show_templates === false) return false;
  const list = targets(name, st);
  return list.length > 0 && list.every(({ rel, templateRows }) =>
    !rel._baseItems && rel.items !== templateRows && canManageTemplates({ relation: rel }));
}

export function templateActionDisabled(st, action) {
  if (action === 'template-exit') return !st?.relation || !isTemplateMode(st);
  if (st?.rel_options?.show_templates === false || !canManageTemplates(st)) return true;
  if (action === 'template-apply') return !getTemplateNamesAcrossAllEntities(st).some(name => canApply(name, st));
  return isTemplateMode() && !isTemplateMode(st) && ownerVisible();
}

// A closed nested instance must not lock the remaining toolbars. Only an
// explicit request to edit another template can take over its editor.
function ownerVisible() {
  const container = editor?.st.container;
  return !container || (container.isConnected !== false && editor.bar?.isConnected !== false);
}

function refreshMountedCommands(st) {
  refreshTemplateCommands(st);
  for (const view of _deps.relationInstances?.values() || []) {
    if (view !== st && view.container?.isConnected) refreshTemplateCommands(view);
  }
}

export function refreshTemplateCommands(st) {
  const tabs = st.container?.querySelector?.('.view-tabs');
  for (const btn of tabs?.querySelectorAll?.('[data-action^="template-"]') || []) {
    btn.disabled = templateActionDisabled(st, btn.dataset.action);
    if (btn.dataset.action === 'template-enter') {
      btn.textContent = '📐 ' + (getTemplateNamesAcrossAllEntities(st).length
        ? t('relation.template.enter_mode') : t('relation.template.create_new'));
    }
  }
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
 * localStorage key under which all data templates are persisted. The stored value
 * is a JSON map of `{ [entityName]: template_items }`, where `template_items`
 * mirrors the in-memory shape (`{ [templateName]: array of row arrays }`).
 */
const TEMPLATES_STORAGE_KEY = 'relbuilder_templates_v1';

/**
 * Reads and parses the persisted templates store from localStorage.
 * @returns {Object} The stored `{ entityName: template_items }` map, or `{}` if
 *   nothing is stored or the value is unreadable/corrupt.
 */
function readTemplatesStore() {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(TEMPLATES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
  } catch (_e) {
    return {};
  }
}

/**
 * Serializes and writes the templates store to localStorage. Silently ignores
 * quota/access errors so a failed write never breaks the UI.
 * @param {Object} store - The `{ entityName: template_items }` map to persist.
 */
function writeTemplatesStore(store) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(store));
  } catch (_e) {
    /* ignore quota / access errors */
  }
}

/**
 * Snapshots every loaded entity's `template_items` into localStorage so created,
 * renamed, deleted, and row-edited templates survive a page reload. Keyed by
 * relation name so the snapshot matches what {@link restoreTemplatesForRelation}
 * looks up on reload.
 *
 * The existing store is *merged* rather than overwritten: only currently-loaded
 * entities are updated, so persisted templates for lazily-loaded entities (e.g.
 * schema entities not yet opened) are preserved. A loaded entity whose templates
 * have all been removed drops out of the store.
 */
export function persistTemplates(st = editor?.st) {
  const all = getAllEntities(st);
  const store = readTemplatesStore();
  for (const [entityName, entitySt] of Object.entries(all)) {
    const rel = entitySt.relation || entitySt;
    if (!rel) continue;
    const key = rel.name || entityName;
    const names = rel.template_items ? Object.keys(rel.template_items) : [];
    if (names.length === 0) {
      delete store[key];
    } else {
      store[key] = rel.template_items;
    }
  }
  writeTemplatesStore(store);
}

/**
 * Restores any persisted templates for a single relation, merging the stored
 * `template_items` into `rel.template_items`. Called when a relation instance is
 * initialized so templates reappear after a reload. Stored templates win over the
 * (typically empty) in-memory map; existing in-memory templates are kept if the
 * store has no entry for that name.
 * @param {Object} rel - Relation object (st.relation) to restore into.
 */
export function restoreTemplatesForRelation(rel) {
  if (!rel || !rel.name) return;
  const store = readTemplatesStore();
  const saved = store[rel.name];
  if (!saved || typeof saved !== 'object') return;
  if (!rel.template_items) rel.template_items = {};
  for (const [tname, rows] of Object.entries(saved)) {
    if (Array.isArray(rows)) rel.template_items[tname] = rows;
  }
}

/**
 * Deep-clones a single cell value so applied rows never share nested object/array
 * references with the template row. This is essential for `bundle` cells (structured
 * objects) and association/pointer cells (arrays/objects): a shallow spread would make
 * the template and every applied row mutate the same nested structure.
 *
 * Primitives are returned as-is. Uses `structuredClone` when available, falling back to
 * a JSON round-trip. Never silently share an uncloneable object.
 *
 * @param {*} v - The cell value to clone.
 * @returns {*} A deep copy (for objects/arrays) or the original primitive.
 */
function deepCloneCell(v) {
  if (v === null || typeof v !== 'object') return v;
  try {
    if (typeof structuredClone === 'function') return structuredClone(v);
  } catch (e) { /* fall through to JSON */ }
  return JSON.parse(JSON.stringify(v));
}

/**
 * Determines whether a column definition represents a derived/calculated column.
 * Derived columns must NOT be copied as fixed values when a template is applied —
 * they should be left empty so the derived-field engine recalculates them in the
 * applied (real) context. Detection is intentionally permissive so it keeps working
 * regardless of how the derived motor flags its columns.
 *
 * @param {*} colDef - The raw column definition (att object or kind string).
 * @returns {boolean} True if the column is derived/calculated.
 */
function isDerivedColumn(colDef) {
  if (colDef === 'derived') return true;
  if (!colDef || typeof colDef !== 'object') return false;
  if (colDef.derived || colDef.formula || colDef.expression) return true;
  if (resolveColumnKind(colDef) === 'derived') return true;
  return false;
}

/**
 * Applies a named template by copying its rows into each entity's real `items` array.
 * For each template row:
 * 1. Deep-clones every cell (`deepCloneCell`) so nested objects/arrays — including
 *    `bundle` structured values — are fully isolated from the template row.
 * 2. Regenerates identity columns (id, guid, ulid, fid) so applied rows get unique IDs.
 * 3. Clears derived/calculated columns so they recompute in the real context instead of
 *    carrying a stale fixed value.
 * 4. Leaves `group` columns untouched — they are layout containers and hold no own data.
 * 5. Stamps `_template_source` column (if present) with the template name.
 * 6. Pushes the new row into `rel.items`.
 *
 * @param {string} templateName - The template to apply
 * @returns {{totalCreated: number, entityCount: number}} Summary of rows created and entities affected
 */
export function applyTemplate(templateName, st, created = new Map()) {
  let totalCreated = 0;
  let entityCount = 0;
  if (!canApply(templateName, st)) return { totalCreated, entityCount };
  for (const { rel, entitySt, templateRows } of targets(templateName, st)) {
    const added = new Set();
    created.set(rel, added);
    const staged = [...(rel.items || [])];
    const cols = rel.columns || {};
    const colNames = Object.keys(cols);

    // Generate ids against the growing batch without partially committing it.
    const idState = {
      columnTypes: entitySt.columnTypes || colNames.map(n => resolveColumnKind(cols[n])),
      relation: { ...rel, items: staged }
    };

    for (const templateRow of templateRows) {
      const newRow = templateRow.map(deepCloneCell);

      for (let i = 0; i < colNames.length; i++) {
        const colDef = cols[colNames[i]];
        const kind = resolveColumnKind(colDef);
        if (kind === 'id') {
          newRow[i] = getNextNegativeId(idState);
        } else if (kind === 'guid') {
          newRow[i] = generateGuid();
        } else if (kind === 'ulid') {
          newRow[i] = generateUlid();
        } else if (kind === 'fid') {
          const fidCfg = (typeof colDef === 'object' && colDef.fid) ? colDef.fid : null;
          if (fidCfg) {
            newRow[i] = generateFid(fidCfg, rel);
          }
        } else if (isDerivedColumn(colDef)) {
          newRow[i] = null;
        }
      }

      const tsIdx = colNames.indexOf('_template_source');
      if (tsIdx !== -1) {
        newRow[tsIdx] = templateName;
      }

      staged.push(newRow);
      added.add(newRow);
      totalCreated++;
    }
    entityCount++;
  }

  for (const [rel, added] of created) {
    rel.items ||= [];
    for (const row of added) rel.items.push(row);
  }
  return { totalCreated, entityCount };
}

/**
 * Deletes a named template across every entity that defines it. If the deleted template
 * is currently active, template mode is exited first (on the provided state) so the UI
 * does not remain bound to a now-missing array.
 *
 * @param {string} templateName - The template to delete.
 * @param {Object} [st] - Optional active relation state, used to exit mode if needed.
 * @returns {number} The number of entities the template was removed from.
 */
export function deleteTemplate(templateName, st) {
  if (!templateName) return 0;
  const activeName = (typeof window !== 'undefined') ? window.templateName : '';
  if (isTemplateMode(st) && activeName === templateName && st) {
    exitTemplateMode(st);
  }
  const all = getAllEntities(st);
  let removed = 0;
  for (const [, entitySt] of Object.entries(all)) {
    const rel = entitySt.relation || entitySt;
    if (rel && rel.template_items && rel.template_items[templateName]) {
      delete rel.template_items[templateName];
      removed++;
    }
  }
  if (removed > 0) persistTemplates(st);
  return removed;
}

/**
 * Renames a template across every entity that defines it. If the target name already
 * exists on an entity, the rows are merged (appended) into the existing target array.
 * If the renamed template is currently active, the global active name is updated.
 *
 * @param {string} oldName - The current template name.
 * @param {string} newName - The new template name.
 * @returns {boolean} True if the rename touched at least one entity.
 */
export function renameTemplate(oldName, newName, st) {
  if (!oldName || !newName || oldName === newName) return false;
  const all = getAllEntities(st);
  let changed = false;
  for (const [, entitySt] of Object.entries(all)) {
    const rel = entitySt.relation || entitySt;
    if (!rel || !rel.template_items || !rel.template_items[oldName]) continue;
    const rows = rel.template_items[oldName];
    if (rel.template_items[newName]) {
      rel.template_items[newName] = rel.template_items[newName].concat(rows);
    } else {
      rel.template_items[newName] = rows;
    }
    delete rel.template_items[oldName];
    changed = true;
  }
  if (changed && typeof window !== 'undefined' && window.templateName === oldName) {
    window.templateName = newName;
    if (editor) {
      editor.name = newName;
      if (editor.base === editor.draft) editor.draft.items = editor.base.template_items[newName];
    }
  }
  if (changed) persistTemplates(st);
  return changed;
}

/**
 * Checks whether the current user is allowed to model/manage templates for a relation.
 * Templates are a modeling concern, so they are gated behind the relation's `update`
 * permission. `checkPermission` defaults to open when no RBAC data is configured.
 *
 * @param {Object} st - Relation state object.
 * @returns {boolean} True if the user may create/rename/delete/apply templates.
 */
export function canManageTemplates(st) {
  const username = (typeof window !== 'undefined' && window.currentUser) || '';
  if (!username) return true;
  const entityName = st && st.relation && st.relation.name ? st.relation.name : '';
  if (!entityName) return true;
  return checkPermission('relation', entityName, 'update', username);
}

// Preserve a template array's identity, but detach even partially shared rows.
function isolateRows(rows, originals) {
  if (!Array.isArray(rows)) return [];
  if (rows === originals) return deepCloneCell(rows);
  rows.forEach((row, i) => { rows[i] = deepCloneCell(row); });
  return rows;
}

function bindRelation(st, relation) {
  const previous = st.relation;
  st.relation = relation;
  // Main toolbar and nested dispatch may use different handles for the same instance.
  for (const other of [_deps.state, _deps.relationInstances?.get(st.uid)]) {
    if (other?.relation === previous && other.container === st.container) other.relation = relation;
  }
  _deps.resetRows?.(st);
}

export function enterTemplateMode(st, templateName) {
  if (!templateName || !st?.relation || templateActionDisabled(st, 'template-enter')) return;
  if (editor && isTemplateMode()) {
    if (isTemplateMode(st)) exitTemplateMode(st);
    else {
      // The original instance has been unmounted. Its base never left the registry.
      persistTemplates(editor.st);
      editor = null;
      window.templateName = '';
    }
  }
  const base = st.relation;
  ensureTemplateItems(base);
  const rows = isolateRows(base.template_items[templateName], base.items);
  Object.defineProperty(base.template_items, templateName, { value: rows, writable: true, enumerable: true, configurable: true });
  const draft = st.container ? { ...base, log: [] } : base;
  if (draft !== base) delete draft._virtual;
  Object.defineProperty(draft, '_baseItems', { value: base.items || [], configurable: true });
  const session = { st, base, draft, name: templateName };
  if (draft === base) draft.items = rows;
  else {
    // Some operations replace items rather than mutating the array in place.
    Object.defineProperty(draft, 'items', {
      enumerable: true,
      get() { return base.template_items[session.name]; },
      set(value) { base.template_items[session.name] = value; }
    });
  }
  editor = session;
  window.templateName = templateName;
  bindRelation(st, draft);
  persistTemplates();
  renderTemplateTopBar(st);
  refreshMountedCommands(st);
}

export function exitTemplateMode(st) {
  if (!st?.relation || !isTemplateMode(st)) return;
  const draft = st.relation;
  persistTemplates(st);
  hideTemplateTopBar(st);
  const base = editor?.base || draft;
  if (base === draft && draft._baseItems) base.items = draft._baseItems;
  delete draft._baseItems;
  window.templateName = '';
  editor = null;
  bindRelation(st, base);
  refreshMountedCommands(st);
}

export function syncItemsForMode(st) {
  if (!st?.relation) return;
  const rel = st.relation;
  if (isTemplateMode(st)) {
    if (!editor) enterTemplateMode(st, window.templateName);
    else if (editor.draft === editor.base) rel.items = getActiveItems(st);
  } else if (!isTemplateMode() && rel._baseItems) {
    rel.items = rel._baseItems;
    delete rel._baseItems;
  }
}

function showNewTemplateNameDialog(callback) {
  var overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;';

  var dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--surface-raised,#fff);border-radius:8px;padding:20px;width:min(92vw,500px);box-sizing:border-box;box-shadow:0 4px 24px rgba(0,0,0,0.2);color:var(--foreground,#333);';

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
  if (templateActionDisabled(st, 'template-enter')) return;
  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;';

  const dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--surface-raised,#fff);border-radius:8px;padding:20px;width:min(92vw,500px);box-sizing:border-box;box-shadow:0 4px 24px rgba(0,0,0,0.2);color:var(--foreground,#333);';

  const title = document.createElement('h3');
  title.style.cssText = 'margin:0 0 16px 0;';
  title.textContent = t('relation.template.enter_mode');
  dialog.appendChild(title);

  const existingNames = getTemplateNamesAcrossAllEntities(st);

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
    selectedName = newInput.value.trim();
    const current = dialog.querySelector('select');
    if (current) current.value = '';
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
    select.addEventListener('change', () => { newInput.value = ''; selectedName = select.value; });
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

export function renderTemplateTopBar(st) {
  if (!isTemplateMode(st)) return;
  const tabs = st.container?.querySelector?.('.view-tabs');
  if (!tabs) return;
  let bar = tabs.parentElement.querySelector(':scope > .template-top-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.className = 'template-top-bar';
    bar.setAttribute('data-testid', 'template-top-bar');
    bar.setAttribute('role', 'region');
    tabs.after(bar);
  }
  if (editor) editor.bar = bar;
  bar.setAttribute('aria-label', window.templateName);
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
  const explanation = document.createElement('span');
  explanation.textContent = t('relation.template.examples_only');
  bar.appendChild(explanation);
  if (st.rel_options?.uiState?.currentView === 'structure') {
    const note = document.createElement('strong');
    note.textContent = t('relation.template.schema_scope');
    bar.appendChild(note);
  }

  var allNames = getTemplateNamesAcrossAllEntities(st);

  if (allNames.length > 1 && canManageTemplates(st)) {
    var switchLabel = document.createElement('span');
    switchLabel.className = 'template-top-bar-switch-label';
    switchLabel.textContent = t('relation.template.switch_to');
    bar.appendChild(switchLabel);

    var select = document.createElement('select');
    select.className = 'template-top-bar-select';
    select.setAttribute('aria-label', switchLabel.textContent);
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
  if (canManageTemplates(st)) bar.appendChild(newBtn);

  var exitBtn = document.createElement('button');
  exitBtn.className = 'template-exit-btn';
  exitBtn.setAttribute('data-testid', 'button-template-exit');
  exitBtn.textContent = '✕ ' + t('relation.template.exit_mode');
  exitBtn.addEventListener('click', function() {
    exitTemplateMode(st);
    renderTable(st);
  });
  bar.appendChild(exitBtn);
}

export function hideTemplateTopBar(st = editor?.st) {
  st?.container?.querySelector?.('.view-tabs')?.parentElement.querySelector(':scope > .template-top-bar')?.remove();
}

function refreshApplication(st, created) {
  for (const rel of created.keys()) _deps.saveRealRelation?.(rel);
  const views = new Set([st, ...(_deps.relationInstances?.values() || [])]);
  for (const view of views) {
    if (view.container?.isConnected === false) continue;
    if (created.has(view.relation)) {
      if (_deps.notifyRelationMutated) _deps.notifyRelationMutated(view);
      else renderTable(view);
    }
  }
}

function undoApplication(st, created) {
  for (const [rel, added] of created) {
    for (let i = rel.items.length - 1; i >= 0; i--) {
      if (added.has(rel.items[i])) rel.items.splice(i, 1);
    }
  }
  refreshApplication(st, created);
  created.clear();
}

export function showTemplateApplyDialog(st, onlyName) {
  const allNames = (onlyName ? [onlyName] : getTemplateNamesAcrossAllEntities(st)).filter(name => canApply(name, st));
  if (allNames.length === 0) {
    showToast(t('relation.template.no_templates'), 'info');
    return;
  }

  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;';

  const dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--surface-raised,#fff);border-radius:8px;padding:20px;width:min(92vw,520px);box-sizing:border-box;max-height:80vh;overflow-y:auto;box-shadow:0 4px 24px rgba(0,0,0,0.2);';

  const title = document.createElement('h3');
  title.style.cssText = 'margin:0 0 16px 0;';
  dialog.dataset.testid = 'dialog-template-apply';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-label', t('relation.template.apply'));
  dialog.addEventListener('keydown', e => { if (e.key === 'Escape') overlay.remove(); });
  title.textContent = t('relation.template.apply');
  dialog.appendChild(title);

  let selectedTemplate = '';
  const previews = new Map();
  const confirmBtn = document.createElement('button');
  confirmBtn.disabled = true;

  const selectItem = (item, name) => {
    dialog.querySelectorAll('.template-selected').forEach(el => {
      el.classList.remove('template-selected');
      el.setAttribute('aria-pressed', 'false');
      el.style.background = '';
      el.style.borderColor = 'var(--border-subtle,#ddd)';
    });
    item.classList.add('template-selected');
    item.setAttribute('aria-pressed', 'true');
    item.style.background = 'var(--surface-subtle,#f0f0f0)';
    item.style.borderColor = 'var(--border-strong,#999)';
    selectedTemplate = name;
    confirmBtn.disabled = false;
  };

  const selectableItems = [];

  for (const name of allNames) {
    previews.set(name, targets(name, st));
    const info = previews.get(name);
    const totalRecords = info.reduce((sum, i) => sum + i.count, 0);

    const item = document.createElement('button');
    item.setAttribute('aria-pressed', 'false');
    item.style.cssText = 'display:block;width:100%;text-align:left;color:inherit;background:transparent;padding:10px 12px;margin:4px 0;border-radius:6px;cursor:pointer;border:1px solid var(--border-subtle,#ddd);';

    const nameEl = document.createElement('div');
    nameEl.style.cssText = 'font-weight:600;margin-bottom:4px;';
    nameEl.textContent = name;
    item.appendChild(nameEl);

    for (const entry of info) {
      const detail = document.createElement('div');
      detail.style.cssText = 'font-size:12px;color:var(--text-muted,#666);padding-left:8px;';
      detail.textContent = `${entry.entity}: +${entry.count}`;
      item.appendChild(detail);
    }

    const summary = document.createElement('strong');
    summary.textContent = tf('relation.template.append_summary', { count: totalRecords });
    item.appendChild(summary);
    item.addEventListener('click', () => {
      selectItem(item, name);
    });

    dialog.appendChild(item);
    selectableItems.push({ item, name });
  }

  if (selectableItems.length === 1) {
    selectItem(selectableItems[0].item, selectableItems[0].name);
  }

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:16px;';

  const cancelBtn = document.createElement('button');
  cancelBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:1px solid var(--border-subtle,#ccc);background:var(--surface-base,#fff);cursor:pointer;';
  cancelBtn.textContent = t('relation.structure.ro_cancel');
  cancelBtn.addEventListener('click', () => overlay.remove());

  cancelBtn.dataset.testid = 'button-template-apply-cancel';
  confirmBtn.dataset.testid = 'button-template-apply-confirm';
  confirmBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:none;background:var(--color-1,#4a90d9);color:#fff;cursor:pointer;';
  confirmBtn.textContent = t('relation.template.apply');
  confirmBtn.addEventListener('click', () => {
    if (!selectedTemplate || !overlay.isConnected) return;
    const preview = previews.get(selectedTemplate);
    const current = targets(selectedTemplate, st);
    overlay.remove();
    if (preview.length !== current.length || preview.some(({ rel, count }, i) =>
      current[i].rel !== rel || current[i].count !== count)) {
      showTemplateApplyDialog(st, selectedTemplate);
      return;
    }
    const created = new Map();
    const result = applyTemplate(selectedTemplate, st, created);
    if (!result.totalCreated) return;
    refreshApplication(st, created);
    showToast(tf('relation.template.applied_success', { count: result.totalCreated, entities: result.entityCount }), 'success', 12000, {
      actionLabel: t('relation.toast.undo'), onAction: () => undoApplication(st, created)
    });
  });

  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(confirmBtn);
  dialog.appendChild(btnRow);

  overlay.appendChild(dialog);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
  cancelBtn.focus();
}

/**
 * Central, discoverable management dialog for data templates.
 *
 * Unlike the scattered enter/apply dialogs, this is a single hub where the user can:
 * list every named template (with per-entity record counts and an "active" badge),
 * create a new template, and per template: edit (enter template mode), apply, rename,
 * or delete. All mutating actions are gated behind {@link canManageTemplates} (RBAC).
 *
 * The dialog re-renders its list in place after each mutation so state stays in sync.
 *
 * @param {Object} st - Relation state object (used for enter/exit mode + re-render).
 */
export function showTemplateManageDialog(st) {
  if (templateActionDisabled(st, 'template-manage')) {
    showToast(t('relation.template.no_permission'), 'error');
    return;
  }

  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;';

  const dialog = document.createElement('div');
  dialog.setAttribute('data-testid', 'dialog-template-manage');
  dialog.style.cssText = 'background:var(--surface-raised,#fff);border-radius:8px;padding:20px;width:min(92vw,600px);box-sizing:border-box;max-height:84vh;overflow-y:auto;box-shadow:0 4px 24px rgba(0,0,0,0.2);color:var(--foreground,#333);';
  dialog.addEventListener('click', (e) => e.stopPropagation());

  const title = document.createElement('h3');
  title.style.cssText = 'margin:0 0 16px 0;';
  title.textContent = t('relation.template.manage');
  dialog.appendChild(title);

  const listWrap = document.createElement('div');
  listWrap.setAttribute('data-testid', 'list-templates');
  dialog.appendChild(listWrap);

  /** Re-renders the list of templates inside listWrap. */
  function renderList() {
    listWrap.innerHTML = '';
    const names = getTemplateNamesAcrossAllEntities(st);
    if (names.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'padding:12px;color:var(--text-muted,#666);font-size:13px;';
      empty.setAttribute('data-testid', 'text-no-templates');
      empty.textContent = t('relation.template.no_templates');
      listWrap.appendChild(empty);
      return;
    }
    for (const name of names) {
      const isActive = isTemplateMode(st) && window.templateName === name;
      const info = getTemplateInfo(name, st);
      const total = info.reduce((s, i) => s + i.count, 0);

      const item = document.createElement('div');
      item.setAttribute('data-testid', 'item-template-' + name);
      item.style.cssText = 'padding:10px 12px;margin:6px 0;border-radius:6px;border:1px solid ' + (isActive ? 'var(--color-1,#4a90d9)' : 'var(--border-subtle,#ddd)') + ';';

      const headRow = document.createElement('div');
      headRow.style.cssText = 'display:flex;align-items:center;gap:8px;margin-bottom:6px;';

      const nameEl = document.createElement('span');
      nameEl.style.cssText = 'font-weight:600;';
      nameEl.textContent = name;
      headRow.appendChild(nameEl);

      if (isActive) {
        const badge = document.createElement('span');
        badge.setAttribute('data-testid', 'badge-active-' + name);
        badge.style.cssText = 'font-size:11px;padding:1px 8px;border-radius:10px;background:var(--color-1,#4a90d9);color:#fff;';
        badge.textContent = t('relation.template.active');
        headRow.appendChild(badge);
      }

      const countEl = document.createElement('span');
      countEl.style.cssText = 'font-size:12px;color:var(--text-muted,#666);margin-left:auto;';
      countEl.textContent = tf('relation.template.total_records', { count: total, entities: info.length });
      headRow.appendChild(countEl);

      item.appendChild(headRow);

      const btnRow = document.createElement('div');
      btnRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;';

      const editBtn = document.createElement('button');
      editBtn.setAttribute('data-testid', 'button-template-edit-' + name);
      editBtn.style.cssText = 'padding:4px 10px;border-radius:4px;border:1px solid var(--border-subtle,#ccc);background:var(--surface-base,#fff);cursor:pointer;color:var(--foreground,#333);font-size:12px;';
      editBtn.textContent = '📐 ' + t('relation.template.edit');
      editBtn.addEventListener('click', () => {
        if (isTemplateMode()) exitTemplateMode(st);
        enterTemplateMode(st, name);
        overlay.remove();
        renderTable(st);
      });
      btnRow.appendChild(editBtn);

      const applyBtn = document.createElement('button');
      applyBtn.setAttribute('data-testid', 'button-template-apply-' + name);
      applyBtn.style.cssText = 'padding:4px 10px;border-radius:4px;border:1px solid var(--border-subtle,#ccc);background:var(--surface-base,#fff);cursor:pointer;color:var(--foreground,#333);font-size:12px;';
      applyBtn.textContent = '📋 ' + t('relation.template.apply');
      applyBtn.disabled = !canApply(name, st);
      if (isActive) applyBtn.style.opacity = '0.5';
      applyBtn.addEventListener('click', () => {
        overlay.remove();
        showTemplateApplyDialog(st, name);
      });
      btnRow.appendChild(applyBtn);

      const renameBtn = document.createElement('button');
      renameBtn.setAttribute('data-testid', 'button-template-rename-' + name);
      renameBtn.style.cssText = 'padding:4px 10px;border-radius:4px;border:1px solid var(--border-subtle,#ccc);background:var(--surface-base,#fff);cursor:pointer;color:var(--foreground,#333);font-size:12px;';
      renameBtn.textContent = '✏️ ' + t('relation.template.rename');
      renameBtn.addEventListener('click', () => {
        showNewTemplateNameDialog(function(newName) {
          if (newName === name) return;
          if (renameTemplate(name, newName, st)) {
            showToast(t('relation.template.renamed'), 'success');
            renderTable(st);
            refreshMountedCommands(st);
            renderList();
          }
        });
      });
      btnRow.appendChild(renameBtn);

      const deleteBtn = document.createElement('button');
      deleteBtn.setAttribute('data-testid', 'button-template-delete-' + name);
      deleteBtn.style.cssText = 'padding:4px 10px;border-radius:4px;border:1px solid var(--danger,#dc2626);background:var(--surface-base,#fff);cursor:pointer;color:var(--danger,#dc2626);font-size:12px;';
      deleteBtn.textContent = '🗑️ ' + t('relation.template.delete');
      deleteBtn.addEventListener('click', () => {
        if (!confirm(tf('relation.template.confirm_delete', { name: name }))) return;
        deleteTemplate(name, st);
        showToast(t('relation.template.deleted'), 'success');
        renderTable(st);
        refreshMountedCommands(st);
        renderList();
      });
      btnRow.appendChild(deleteBtn);

      item.appendChild(btnRow);
      listWrap.appendChild(item);
    }
  }
  renderList();

  const createRow = document.createElement('div');
  createRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:16px;padding-top:12px;border-top:1px solid var(--border-subtle,#eee);';

  const createInput = document.createElement('input');
  createInput.type = 'text';
  createInput.setAttribute('data-testid', 'input-template-create');
  createInput.placeholder = t('relation.template.template_name');
  createInput.style.cssText = 'flex:1;padding:6px 8px;border:1px solid var(--border-subtle,#ccc);border-radius:4px;background:var(--input-bg,#fff);color:var(--foreground,#333);';
  createRow.appendChild(createInput);

  const createBtn = document.createElement('button');
  createBtn.setAttribute('data-testid', 'button-template-create');
  createBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:none;background:var(--color-1,#4a90d9);color:#fff;cursor:pointer;';
  createBtn.textContent = '+ ' + t('relation.template.create_new');
  createBtn.addEventListener('click', () => {
    const val = createInput.value.trim();
    if (!val) return;
    if (isTemplateMode()) exitTemplateMode(st);
    enterTemplateMode(st, val);
    overlay.remove();
    renderTable(st);
  });
  createRow.appendChild(createBtn);
  dialog.appendChild(createRow);

  const footer = document.createElement('div');
  footer.style.cssText = 'display:flex;justify-content:flex-end;margin-top:16px;';
  const closeBtn = document.createElement('button');
  closeBtn.setAttribute('data-testid', 'button-template-manage-close');
  closeBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:1px solid var(--border-subtle,#ccc);background:var(--surface-base,#fff);cursor:pointer;color:var(--foreground,#333);';
  closeBtn.textContent = t('relation.structure.ro_cancel');
  closeBtn.addEventListener('click', () => overlay.remove());
  footer.appendChild(closeBtn);
  dialog.appendChild(footer);

  overlay.appendChild(dialog);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
  createInput.focus();
}
