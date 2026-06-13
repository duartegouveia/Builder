import { state, serializeUiState, deserializeUiState, getUiState, setCurrentView } from '../core/state.js';
import { DEFAULT_REL_OPTIONS } from '../core/constants.js';

let _deps = {};

/**
 * Sets the external dependency functions used by this module.
 * Dependencies may include: showToast, applyFilters, applySorting, switchView, switchViewForInstance.
 * Uses the shared _deps injection pattern consistent across the codebase.
 * @param {Object} deps - Map of dependency name to function reference.
 */
export function setSavedDeps(deps) {
  _deps = deps;
}

/**
 * Translation helper — delegates to the global `window.t()` function.
 * Falls back to returning the raw key if `window.t` is not available.
 * @param {string} key - Translation key (e.g. 'relation.saved.no_saved_views').
 * @returns {string} Translated string or the key itself as fallback.
 */
function t(key) { return window.t ? window.t(key) : key; }

/**
 * Interpolated translation helper — delegates to the global `window.tf()` function.
 * Falls back to returning the raw key if `window.tf` is not available.
 * @param {string} key - Translation key with placeholders.
 * @param {Object} vars - Map of placeholder names to values.
 * @returns {string} Translated and interpolated string or the key itself as fallback.
 */
function tf(key, vars) { return window.tf ? window.tf(key, vars) : key; }

/**
 * Resolves the locale to use for date/number formatting from the user's chosen
 * language (`window.currentLang`, a 2-char code such as 'pt', 'en', 'fr').
 * `Intl`/`toLocale*` accept bare language codes, so no region mapping is needed.
 * @returns {string} BCP-47-compatible locale tag (defaults to 'pt').
 */
function getUserLocale() {
  return (typeof window !== 'undefined' && window.currentLang) ? window.currentLang : 'pt';
}

/**
 * Deep-clones a JSON-serializable value. Prefers the native `structuredClone`
 * (faster and far lighter on memory than the `JSON.parse(JSON.stringify())`
 * round-trip) and falls back to the JSON round-trip on older runtimes.
 * @param {*} value - The value to clone.
 * @returns {*} A deep copy of `value`.
 */
function deepClone(value) {
  if (typeof structuredClone === 'function') {
    try { return structuredClone(value); } catch (_e) { /* fall through */ }
  }
  return JSON.parse(JSON.stringify(value));
}

/**
 * Scoped DOM query helper — queries within the instance container if available,
 * otherwise falls back to `.relation-main` or `document`.
 * @param {string} selector - CSS selector to query.
 * @param {Object} [st=state] - Relation state object (may contain `.container`).
 * @returns {Element|null} The matched DOM element or null.
 */
function elMain(selector, st = state) {
  if (st.container) return st.container.querySelector(selector);
  const main = document.querySelector('.relation-main');
  return main ? main.querySelector(selector) : document.querySelector(selector);
}

/**
 * Builds the localStorage key used to persist the Saved tab filter
 * choices (scope + kind radios) per user and per relation.
 */
function savedFiltersStorageKey(st) {
  const user = window.currentUser || '';
  const relName = (st && st.relation && st.relation.name) || '';
  return `relation:savedFilters:${user}:${relName}`;
}

/**
 * Reads the persisted Saved tab filter selection from localStorage.
 * Returns an object `{ scope, kind }` with valid values, or null if
 * none stored / unreadable.
 */
function loadSavedFilters(st) {
  try {
    const raw = localStorage.getItem(savedFiltersStorageKey(st));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const scope = (parsed && (parsed.scope === 'you' || parsed.scope === 'everyone')) ? parsed.scope : null;
    const kind = (parsed && (parsed.kind === 'all' || parsed.kind === 'views' || parsed.kind === 'searches')) ? parsed.kind : null;
    if (!scope && !kind) return null;
    return { scope, kind };
  } catch (_e) {
    return null;
  }
}

/**
 * Persists the current Saved tab filter selection (scope + kind) to
 * localStorage so it can be restored next time the panel opens.
 */
function persistSavedFilters(st, panel) {
  try {
    const scopeRadio = panel.querySelector('.saved-scope-radio:checked');
    const kindRadio = panel.querySelector('.saved-kind-radio:checked');
    const data = {
      scope: scopeRadio ? scopeRadio.value : 'you',
      kind: kindRadio ? kindRadio.value : 'all'
    };
    localStorage.setItem(savedFiltersStorageKey(st), JSON.stringify(data));
  } catch (_e) {
    /* ignore quota / access errors */
  }
}

/**
 * Initializes the Saved Views panel: binds event listeners for checkboxes, name input,
 * save button, and scope radio filters.
 *
 * Workflow:
 * 1. Locates the `.saved-panel` in the DOM (scoped to the instance container).
 * 2. Ensures `st.relation.saved` array exists.
 * 3. Binds change/input listeners on format/records/log checkboxes and name input
 *    to update save button enabled state via `updateSaveBtnState`.
 * 4. Clones the save button (to remove any prior listeners) and attaches the save handler:
 *    - Validates name is non-empty
 *    - Validates at least one checkbox is checked
 *    - Handles duplicate name via confirm dialog (overwrites if confirmed)
 *    - Creates a snapshot via `createSavedSnapshotMulti`
 *    - Determines entry type from checkbox combination
 *    - Pushes the entry to `st.relation.saved`
 *    - Re-renders the saved views list
 * 5. Renders the existing saved views list.
 * 6. Binds scope radio change to re-render list (filtering by 'you' vs 'everyone').
 *
 * @param {Object} [st=state] - Relation state object.
 */
export function initSavedView(st = state) {
  const panel = st.container ? st.container.querySelector('.saved-panel') : elMain('.saved-panel', st);
  if (!panel) return;

  if (!st.relation.saved) st.relation.saved = [];

  const nameInput = panel.querySelector('.saved-name-input');
  const chkFormat = panel.querySelector('.saved-chk-format');
  const chkRecords = panel.querySelector('.saved-chk-records');
  const chkLog = panel.querySelector('.saved-chk-log');
  const scopeSelect = panel.querySelector('.saved-scope-select');
  const saveBtn = panel.querySelector('.btn-save-view');

  const updateSaveBtnState = () => {
    const anyChecked = (chkFormat && chkFormat.checked) || (chkRecords && chkRecords.checked) || (chkLog && chkLog.checked);
    const hasName = nameInput && nameInput.value.trim().length > 0;
    const canSave = anyChecked && hasName;
    const btn = panel.querySelector('.btn-save-view');
    if (btn) {
      btn.disabled = !canSave;
      btn.style.opacity = canSave ? '' : '0.5';
      btn.style.pointerEvents = canSave ? '' : 'none';
    }
  };
  [chkFormat, chkRecords, chkLog].forEach(chk => {
    if (chk) chk.addEventListener('change', updateSaveBtnState);
  });
  if (nameInput) nameInput.addEventListener('input', updateSaveBtnState);
  updateSaveBtnState();

  if (saveBtn) {
    const newBtn = saveBtn.cloneNode(true);
    saveBtn.parentNode.replaceChild(newBtn, saveBtn);
    newBtn.addEventListener('click', () => {
      const name = nameInput.value.trim();
      if (!name) {
        nameInput.classList.add('input-error');
        setTimeout(() => nameInput.classList.remove('input-error'), 1500);
        return;
      }
      const includeFormat = chkFormat ? chkFormat.checked : true;
      const includeRecords = chkRecords ? chkRecords.checked : true;
      const includeLog = chkLog ? chkLog.checked : true;
      if (!includeFormat && !includeRecords && !includeLog) {
        if (_deps.showToast) _deps.showToast(t('relation.saved.select_at_least_one'), 'warning');
        return;
      }
      const scope = scopeSelect.value;
      const currentUser = window.currentUser || '';
      const matchesIdentity = (s) => {
        if (s.name !== name) return false;
        const sScope = s.scope || 'you';
        if (sScope !== scope) return false;
        if (sScope === 'everyone') return true;
        return (s.user || '') === currentUser;
      };
      const exists = st.relation.saved.find(matchesIdentity);
      let priorCreatedBy = '';
      if (exists) {
        if (!confirm(tf('relation.saved.view_exists_confirm', {name: name}))) return;
        priorCreatedBy = exists.createdBy || '';
        st.relation.saved = st.relation.saved.filter(s => !matchesIdentity(s));
      }
      const includes = { format: includeFormat, records: includeRecords, log: includeLog };
      const snapshot = createSavedSnapshotMulti(st, includes);
      const type = includeFormat && includeRecords && includeLog ? 'all' :
                   includeFormat && includeRecords ? 'both' :
                   includeFormat ? 'format' :
                   includeRecords ? 'records' : 'log';
      const entry = {
        name,
        datetime: new Date().toISOString(),
        type,
        includes,
        scope,
        createdBy: priorCreatedBy || currentUser,
        meta: computeSnapshotMeta(snapshot),
        data: JSON.stringify(snapshot)
      };
      if (scope === 'you') entry.user = currentUser;
      st.relation.saved.push(entry);
      nameInput.value = '';
      const savedScope = (scope === 'you') ? 'you' : 'everyone';
      const matchingRadio = panel.querySelector(`.saved-scope-radio[value="${savedScope}"]`);
      if (matchingRadio) matchingRadio.checked = true;
      persistSavedFilters(st, panel);
      renderSavedViewsList(st);
      updateSaveBtnState();
      if (_deps.showToast) _deps.showToast(t('relation.toast.view_saved'), 'success');
    });
  }

  const stored = loadSavedFilters(st);
  if (stored) {
    if (stored.scope) {
      const sr = panel.querySelector(`.saved-scope-radio[value="${stored.scope}"]`);
      if (sr) sr.checked = true;
    }
    if (stored.kind) {
      const kr = panel.querySelector(`.saved-kind-radio[value="${stored.kind}"]`);
      if (kr) kr.checked = true;
    }
  }

  renderSavedViewsList(st);

  panel.querySelectorAll('.saved-scope-radio').forEach(radio => {
    radio.addEventListener('change', () => {
      persistSavedFilters(st, panel);
      renderSavedViewsList(st);
    });
  });
  panel.querySelectorAll('.saved-kind-radio').forEach(radio => {
    radio.addEventListener('change', () => {
      persistSavedFilters(st, panel);
      renderSavedViewsList(st);
    });
  });
}

/**
 * Creates a saved snapshot of the current relation state based on a legacy `type` flag.
 * Superseded by `createSavedSnapshotMulti` but retained for backward compatibility with older saved views.
 *
 * Type-based snapshot creation (deprecated approach):
 * - 'format': Captures column definitions and UI layout (widths, sort order, visibility)
 * - 'records': Captures the items array (all rows)
 * - 'both': Captures both format and records
 * - 'log': Captures the operation audit log
 * 
 * Serialization strategy:
 * - UI state is serialized via serializeUiState() for JSON compatibility
 * - Columns and items are deep-cloned via JSON.parse(JSON.stringify()) to prevent mutations
 * - Log entries are deep-cloned similarly
 * 
 * Pattern note: This function uses the same deep-clone approach as createSavedSnapshotMulti,
 * ensuring snapshot isolation from the live state.
 *
 * @param {Object} st - Relation state object containing relation, rel_options properties.
 * @param {string} type - One of 'format', 'records', 'both', 'log'.
 * @returns {Object} Snapshot object with optional `uiState`, `columns`, `items`, `log` properties.
 */
export function createSavedSnapshot(st, type) {
  const snapshot = {};
  if (type === 'format' || type === 'both') {
    snapshot.uiState = serializeUiState(getUiState(st));
    snapshot.columns = deepClone(st.relation.columns);
  }
  if (type === 'records' || type === 'both') {
    snapshot.items = deepClone(st.relation.items);
  }
  if (type === 'log') {
    snapshot.log = deepClone(st.relation.log || []);
  }
  return snapshot;
}

/**
 * Creates a saved snapshot using an explicit includes map, allowing any combination
 * of format, records, and log to be captured independently.
 * 
 * Modern approach to snapshot creation with explicit boolean flags for each component:
 * - includes.format: Save UI layout (columns, widths, sort, selection) + column definitions (kind, config, validation)
 * - includes.records: Save all table rows/items
 * - includes.log: Save operation history/audit trail
 *
 * Deep cloning strategy:
 * - Uses `JSON.parse(JSON.stringify(...))` for format safety and mutation prevention
 * - All components are independently optional — any combination of flags can be true
 * - Snapshot data is isolated from live state — mutations to snapshot won't affect original
 * - If log is missing in state, defaults to empty array `[]`
 *
 * Usage pattern:
 * ```
 * const includes = { format: true, records: true, log: false };
 * const snapshot = createSavedSnapshotMulti(st, includes);
 * const entry = {
 *   name: 'My View',
 *   data: JSON.stringify(snapshot),
 *   includes: includes,
 *   ...
 * };
 * ```
 *
 * @param {Object} st - Relation state object containing relation, rel_options, columnNames.
 * @param {Object} includes - Object with boolean flags: `{ format?: bool, records?: bool, log?: bool }`.
 * @returns {Object} Snapshot object with optional `uiState`, `columns`, `items`, `log` properties (only included if their flags are true).
 */
export function createSavedSnapshotMulti(st, includes) {
  const snapshot = {};
  if (includes.format) {
    snapshot.uiState = serializeUiState(getUiState(st));
    snapshot.columns = deepClone(st.relation.columns);
  }
  if (includes.records) {
    snapshot.items = deepClone(st.relation.items);
  }
  if (includes.log) {
    snapshot.log = deepClone(st.relation.log || []);
  }
  return snapshot;
}

/**
 * Computes lightweight count metadata for a snapshot so the saved-views list can
 * render row/column/log counts without re-parsing the full serialized snapshot
 * JSON on every render.
 * @param {Object} snapshot - Snapshot object from `createSavedSnapshotMulti`.
 * @returns {{rowCount:number, colCount:number, logCount:number}} Cached counts.
 */
export function computeSnapshotMeta(snapshot) {
  return {
    rowCount: snapshot && snapshot.items ? snapshot.items.length : 0,
    colCount: snapshot && snapshot.columns ? Object.keys(snapshot.columns).length : 0,
    logCount: snapshot && snapshot.log ? snapshot.log.length : 0
  };
}

/**
 * Restores a previously saved snapshot into the current relation state.
 *
 * State mutation pattern: This function directly mutates `st` in place. It does NOT create a new
 * state object — it replaces properties of the existing state. This allows the UI to react to changes
 * through the existing reactive bindings.
 *
 * Backward compatibility:
 * - Handles both legacy `type`-based entries (format/records/both/log/all) and modern `includes`-based entries
 * - `includes` takes precedence if present; fallback to `type` field for older saved snapshots
 * - Both approaches are treated identically in the restoration logic
 * 
 * Restoration flow:
 * 1. Parse the serialized snapshot JSON from savedEntry.data
 * 2. Determine which components to restore (format, records, log) based on includes flags OR legacy type
 * 3. If restoring format:
 *    - Deserialize UI state (layout, column widths, sort order, selections)
 *    - Deep-clone columns back into st.relation.columns
 *    - Rebuild st.columnNames and st.columnTypes from the restored columns
 * 4. If restoring records:
 *    - Deep-clone items array back into st.relation.items
 * 5. If restoring log:
 *    - Deep-clone log array back into st.relation.log
 *    - Display toast showing operation count
 * 6. Re-apply active filters and sorting to the restored data (via _deps.applyFilters/applySorting)
 * 7. Determine appropriate view:
 *    - Prefer 'table' if available in general_view_options
 *    - Fall back to 'cards' if table unavailable
 *    - Fall back to first available view option
 *    - Default to 'table' if no options found
 * 8. Switch view and update view tab active states
 *
 * Caveats & issues:
 * - Column order depends on Object.keys iteration order. In practice, modern JS preserves insertion order.
 * - columnNames and columnTypes are rebuilt as arrays, losing any map structure if present.
 * - Large snapshots (millions of rows) will cause noticeable pause during JSON.parse + object assignment.
 * - No validation that snapshot data is well-formed — JSON.parse will throw if corrupted.
 * - Toast messages use hardcoded locale (e.g., 'pt-PT' in date formatting), not the current language setting.
 *
 * @param {Object} st - Relation state object to restore into (mutated in place).
 * @param {Object} savedEntry - Saved entry object with properties:
 *   - data: string (JSON-serialized snapshot)
 *   - type: string (legacy field: 'format', 'records', 'both', 'log', 'all')
 *   - includes: object (modern field: { format?: bool, records?: bool, log?: bool })
 * @returns {void}
 */
export function restoreSavedSnapshot(st, savedEntry) {
  const snapshot = JSON.parse(savedEntry.data);
  const type = savedEntry.type;
  const inc = savedEntry.includes || {};
  const restoreFormat = inc.format || type === 'format' || type === 'both' || type === 'all';
  const restoreRecords = inc.records || type === 'records' || type === 'both' || type === 'all';
  const restoreLog = inc.log || type === 'log' || type === 'all';

  if (restoreFormat) {
    if (snapshot.uiState) {
      st.rel_options.uiState = deserializeUiState(snapshot.uiState);
    }
    if (snapshot.columns) {
      st.relation.columns = deepClone(snapshot.columns);
      st.columnNames = Object.keys(st.relation.columns);
      st.columnTypes = Object.values(st.relation.columns);
    }
  }
  if (restoreRecords) {
    if (snapshot.items) {
      st.relation.items = deepClone(snapshot.items);
    }
  }
  if (restoreLog) {
    if (snapshot.log) {
      st.relation.log = deepClone(snapshot.log);
      if (_deps.showToast) _deps.showToast(tf('relation.toast.log_restored', {count: snapshot.log.length}), 'info');
    }
  }

  // Snapshot semantics: "records" views replace the live data with a point-in-time
  // copy that can be stale, so warn explicitly; "format-only" views simply re-apply
  // layout/formatting to whatever data is currently loaded.
  if (_deps.showToast) {
    if (restoreRecords && snapshot.items) {
      const d = new Date(savedEntry.datetime);
      const when = isNaN(d.getTime()) ? '' : d.toLocaleString(getUserLocale());
      _deps.showToast(tf('relation.toast.records_snapshot_restored', {when}), 'warning');
    } else if (restoreFormat && !restoreRecords) {
      _deps.showToast(t('relation.toast.format_restored'), 'info');
    }
  }

  const itemCount = (st.relation.items || []).length;
  if (_deps.applyFilters) _deps.applyFilters(st);
  if (_deps.applySorting) _deps.applySorting(st);
  const viewOpts = st.rel_options.general_view_options || DEFAULT_REL_OPTIONS.general_view_options;
  const hasTable = viewOpts.some(v => v.toLowerCase() === 'table');
  const hasCards = viewOpts.some(v => v.toLowerCase() === 'cards');
  const targetView = hasTable ? 'table' : hasCards ? 'cards' : (viewOpts[0]?.toLowerCase() || 'table');
  if (st.container) {
    setCurrentView(st, targetView);
    if (_deps.switchViewForInstance) _deps.switchViewForInstance(st, targetView);
    st.container.querySelectorAll('.view-tab').forEach(t => {
      t.classList.toggle('active', t.dataset.view === targetView);
    });
  } else {
    if (_deps.switchView) _deps.switchView(targetView);
  }
}

/**
 * Deletes a saved view entry by name from the relation state and re-renders the list.
 * 
 * Simple deletion operation that:
 * 1. Filters out the saved entry matching the given name (case-sensitive comparison)
 * 2. Reassigns st.relation.saved to the filtered array (mutation)
 * 3. Triggers a re-render of the saved views list
 * 
 * Assumption: Entry names are unique within st.relation.saved. If duplicates exist,
 * ALL entries with matching names will be deleted.
 *
 * @param {Object} st - Relation state object containing st.relation.saved array.
 * @param {string} name - The exact name of the saved view to delete (case-sensitive).
 * @returns {void}
 */
export function deleteSavedView(st, name, scope, user) {
  if (scope === undefined) {
    st.relation.saved = st.relation.saved.filter(s => s.name !== name);
  } else {
    st.relation.saved = st.relation.saved.filter(s => {
      if (s.name !== name) return true;
      const sScope = s.scope || 'you';
      if (sScope !== scope) return true;
      if (sScope === 'everyone') return false;
      return (s.user || '') !== (user || '');
    });
  }
  renderSavedViewsList(st);
}

/**
 * Renders the list of saved views in the `.saved-views-list` container.
 * 
 * This is the main rendering function for the saved views UI. It handles:
 * - Filtering entries by scope (user-private vs shared)
 * - Generating HTML for each saved entry with metadata
 * - Binding event listeners for restore/delete actions
 * - Empty state message when no matches
 *
 * Rendering workflow:
 * 1. Locate the `.saved-views-list` DOM element (respecting container scope)
 * 2. Read the currently selected scope filter from radio buttons ('you' or 'everyone')
 * 3. Filter st.relation.saved array:
 *    - If scope='you': show entries where scope='you' AND user === currentUser
 *    - If scope='everyone': show entries where scope='everyone'
 * 4. If no matches, render empty message and return early
 * 5. Build type/scope label and icon maps (translated via t())
 * 6. For each matching entry:
 *    - Parse snapshot.data to extract metadata: log count, row count, column count
 *    - Format datetime using pt-PT locale (hardcoded, not language-aware)
 *    - Generate HTML card with: name, icon, type label, metadata, scope, datetime, action buttons
 * 7. Insert generated HTML into container
 * 8. Bind event listeners to all saved items and buttons:
 *    - Double-click or restore button click → restoreSavedSnapshot()
 *    - Delete button click → confirm dialog → deleteSavedView()
 *    - e.stopPropagation() used to prevent double-click from firing restore when clicking delete
 *
 * Performance considerations:
 * - Each entry's snapshot.data is parsed (JSON.parse) to extract metadata, which is O(n) per entry
 * - For large snapshots (MB+ sizes), this parsing can cause UI lag
 * - Issue: Metadata (row count, col count, log count) should be cached at save time instead of parsed on render
 * - Event listeners are re-bound on every render (not delegated) — inefficient for many entries
 * 
 * Index mismatch caveat:
 * - HTML uses data-saved-idx="${idx}" which refers to the filtered `saved` array index (0-based)
 * - Deletion uses saved[idx].name, which correctly looks up the entry in the filtered array
 * - However, if scope filter changes between render and delete click, index mismatch could occur
 * - Current code mitigates this by checking `idx >= 0 && idx < saved.length` before access
 * 
 * Scope filtering logic:
 * - The scope radio button's value is read dynamically on each render
 * - Allows users to switch between 'you' and 'everyone' without re-initializing
 * - User scope entries must have: scope='you' AND user === window.currentUser
 * - If window.currentUser changes during session, entries become invisible without re-render
 *
 * @param {Object} st - Relation state object containing:
 *   - st.relation.saved: Array of saved entries (each with name, datetime, type, includes, scope, data, [user])
 *   - st.container: Optional DOM container (if present, used to scope element queries)
 * @returns {void}
 */
export function renderSavedViewsList(st) {
  const container = st.container ? st.container.querySelector('.saved-views-list') : elMain('.saved-views-list', st);
  if (!container) return;

  const allSaved = st.relation.saved || [];
  const allSearches = (st.rel_options && st.rel_options.savedSearches) || [];

  const savedPanel = container.closest('.saved-panel');
  const scopeRadio = savedPanel ? savedPanel.querySelector('.saved-scope-radio:checked') : null;
  const scopeFilter = scopeRadio ? scopeRadio.value : 'everyone';
  const kindRadio = savedPanel ? savedPanel.querySelector('.saved-kind-radio:checked') : null;
  const kindFilter = kindRadio ? kindRadio.value : 'all';
  const currentUser = window.currentUser || '';
  let saved;
  if (scopeFilter === 'you') {
    saved = allSaved.filter(s => s.scope === 'you' && s.user === currentUser);
  } else {
    saved = allSaved.filter(s => s.scope === 'everyone');
  }

  const visibleSearches = allSearches.filter(s => {
    const sc = s.scope || 'you';
    if (scopeFilter === 'you') {
      if (sc !== 'you') return false;
      if (!s.scope && !s.user) return true;
      return (s.user || '') === currentUser;
    }
    return sc === 'everyone';
  }).map((s, idx) => ({
    kind: 'search',
    searchIdx: idx,
    name: s.name,
    datetime: s.datetime || new Date().toISOString(),
    scope: s.scope || 'you',
    user: s.user || '',
    createdBy: s.createdBy || s.user || '',
    _raw: s
  }));
  saved = saved.map(e => ({ ...e, kind: 'view' })).concat(visibleSearches);

  if (kindFilter === 'views') {
    saved = saved.filter(e => e.kind !== 'search');
  } else if (kindFilter === 'searches') {
    saved = saved.filter(e => e.kind === 'search');
  }

  if (saved.length === 0) {
    container.innerHTML = '<p class="saved-empty-msg">' + t('relation.saved.no_saved_views') + '</p>';
    return;
  }

  const typeLabels = { format: t('relation.saved.type_format_label'), records: t('relation.saved.type_records_label'), both: t('relation.saved.type_both_label'), log: t('relation.saved.type_log_label'), all: t('relation.saved.type_both_label') };
  const scopeLabels = { you: t('relation.saved.scope_you_label'), everyone: t('relation.saved.scope_everyone_label') };
  const typeIcons = {
    format: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m3 15 2 2 4-4"/></svg>',
    records: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg>',
    both: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>',
    all: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>',
    log: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8v4l3 3"/><circle cx="12" cy="12" r="10"/></svg>'
  };

  /**
   * Builds a human-readable label describing what a saved entry includes.
   * 
   * Backward-compatible label generation:
   * - If entry has modern `includes` object: build label from boolean flags
   *   - Iterates through format, records, log and translates each enabled component
   *   - Joins components with ' + ' separator
   *   - Example: "Format + Records" or just "Log"
   * - If entry uses legacy `type` field: look up pre-calculated type label
   *   - Falls back to the type value itself if not in typeLabels map
   * 
   * Translation: All component names are translated via t() for current language.
   * 
   * @param {Object} entry - A saved view entry with properties: includes (object or undefined) and type (string)
   * @returns {string} Human-readable label (e.g., "Format + Records + Log" or "Format and Records Combined")
   */
  function getIncludesLabel(entry) {
    if (entry.includes) {
      const parts = [];
      if (entry.includes.format) parts.push(t('relation.saved.type_format'));
      if (entry.includes.records) parts.push(t('relation.saved.type_records'));
      if (entry.includes.log) parts.push(t('relation.saved.type_log'));
      return parts.join(' + ');
    }
    return typeLabels[entry.type] || entry.type;
  }

  /**
   * Returns the appropriate SVG icon for a saved entry based on its includes/type.
   * 
   * Icon selection logic:
   * - Modern entries (with includes object):
   *   - Both format AND records: use 'both' icon (spreadsheet/table icon)
   *   - Format only: use 'format' icon (document with checkmark)
   *   - Records only: use 'records' icon (database icon)
   *   - Log only: use 'log' icon (clock/history icon)
   * - Legacy entries (type-based): look up icon in typeIcons map
   *   - If type not found, return empty string
   * 
   * Icon maps have these keys:
   * - 'format': Document with checkmark (layout/columns)
   * - 'records': Database/table icon (rows/items)
   * - 'both': Spreadsheet/table icon (layout + data)
   * - 'all': Same as 'both' (for backward compatibility with legacy 'all' type)
   * - 'log': Clock/timer icon (history/audit)
   * 
   * @param {Object} entry - A saved view entry with properties: includes (object or undefined) and type (string)
   * @returns {string} SVG markup string (inline SVG code) or empty string if icon not found
   */
  function getIncludesIcon(entry) {
    if (entry.includes) {
      if (entry.includes.format && entry.includes.records) return typeIcons['both'];
      if (entry.includes.format) return typeIcons['format'];
      if (entry.includes.records) return typeIcons['records'];
      return typeIcons['log'];
    }
    return typeIcons[entry.type] || '';
  }

  const searchIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';

  let html = '<div class="saved-items">';
  saved.forEach((entry, idx) => {
    const d = new Date(entry.datetime);
    const userLocale = getUserLocale();
    const dateStr = d.toLocaleDateString(userLocale, { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = d.toLocaleTimeString(userLocale, { hour: '2-digit', minute: '2-digit' });
    if (entry.kind === 'search') {
      const searchLabel = t('relation.saved.type_search');
      const opCount = (entry._raw.pipeline || []).length;
      const extra = opCount > 0 ? ' ' + tf('relation.saved.ops_count', {count: opCount}) : '';
      html += `
        <div class="saved-item" data-saved-idx="${idx}" title="${t('relation.saved.dblclick_restore_label')}">
          <div class="saved-item-info">
            <span class="saved-item-name">${entry.name}</span>
            <span class="saved-item-meta">
              ${searchIcon} ${searchLabel}${extra}
              &middot; ${scopeLabels[entry.scope] || entry.scope}
              &middot; ${dateStr} ${timeStr}
              ${entry.scope === 'everyone' && entry.createdBy ? '&middot; ' + tf('relation.saved.saved_by', {user: entry.createdBy}) : ''}
            </span>
          </div>
          <div class="saved-item-actions">
            <button class="btn-restore-saved" data-saved-idx="${idx}" title="${t('relation.saved.restore_btn')}">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
            </button>
            <button class="btn-delete-saved" data-saved-idx="${idx}" title="${t('relation.saved.delete_btn')}">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
            </button>
          </div>
        </div>`;
      return;
    }
    let extraMeta = '';
    const inc = entry.includes || {};
    const hasLog = inc.log || entry.type === 'log' || entry.type === 'all';
    const hasRecords = inc.records || entry.type === 'records' || entry.type === 'both' || entry.type === 'all';
    const hasFormat = inc.format || entry.type === 'format' || entry.type === 'both' || entry.type === 'all';
    // Prefer the counts cached at save time; only parse the full snapshot JSON
    // as a fallback for older entries saved before `meta` existed.
    let meta = entry.meta;
    if (!meta && (hasLog || hasRecords)) {
      try {
        const parsed = JSON.parse(entry.data);
        meta = {
          rowCount: parsed.items ? parsed.items.length : 0,
          colCount: parsed.columns ? Object.keys(parsed.columns).length : 0,
          logCount: parsed.log ? parsed.log.length : 0
        };
      } catch(e) { meta = { rowCount: 0, colCount: 0, logCount: 0 }; }
    }
    if (hasLog && meta && meta.logCount > 0) {
      extraMeta += ` (${meta.logCount} ops)`;
    }
    if (hasRecords && meta) {
      const itemCount = meta.rowCount || 0;
      const colCount = meta.colCount || 0;
      if (itemCount > 0) extraMeta += ` (${itemCount} rows`;
      if (colCount > 0) extraMeta += `, ${colCount} cols`;
      if (itemCount > 0 || colCount > 0) extraMeta += ')';
    }
    html += `
      <div class="saved-item" data-saved-idx="${idx}" title="${t('relation.saved.dblclick_restore_label')}">
        <div class="saved-item-info">
          <span class="saved-item-name">${entry.name}</span>
          <span class="saved-item-meta">
            ${getIncludesIcon(entry)} ${getIncludesLabel(entry)}${extraMeta}
            &middot; ${scopeLabels[entry.scope] || entry.scope}
            &middot; ${dateStr} ${timeStr}
            ${entry.scope === 'everyone' && entry.createdBy ? '&middot; ' + tf('relation.saved.saved_by', {user: entry.createdBy}) : ''}
          </span>
        </div>
        <div class="saved-item-actions">
          <button class="btn-restore-saved" data-saved-idx="${idx}" title="${t('relation.saved.restore_btn')}">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
          </button>
          <button class="btn-delete-saved" data-saved-idx="${idx}" title="${t('relation.saved.delete_btn')}">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
          </button>
        </div>
      </div>`;
  });
  html += '</div>';
  container.innerHTML = html;

  function handleRestore(idx) {
    if (idx < 0 || idx >= saved.length) return;
    const entry = saved[idx];
    if (entry.kind === 'search') {
      if (_deps.loadAdvancedSearch && _deps.showAdvancedSearchPanel) {
        const loaded = _deps.loadAdvancedSearch(st, entry.name, entry.scope, entry.user);
        if (!loaded) {
          if (_deps.showToast) _deps.showToast(tf('relation.toast.search_load_failed', {name: entry.name}), 'error');
          return;
        }
        _deps.showAdvancedSearchPanel(st);
        if (_deps.showToast) _deps.showToast(tf('relation.toast.search_loaded', {name: entry.name}), 'success');
      }
      return;
    }
    // restoreSavedSnapshot emits context-specific feedback (stale-records warning,
    // format-applied info, or log-restored info), so no generic toast is needed.
    restoreSavedSnapshot(st, entry);
  }

  container.querySelectorAll('.saved-item').forEach(item => {
    item.addEventListener('dblclick', () => handleRestore(parseInt(item.dataset.savedIdx)));
  });

  container.querySelectorAll('.btn-restore-saved').forEach(btn => {
    btn.addEventListener('click', (e) => { e.stopPropagation(); handleRestore(parseInt(btn.dataset.savedIdx)); });
  });

  container.querySelectorAll('.btn-delete-saved').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.savedIdx);
      if (idx < 0 || idx >= saved.length) return;
      const entry = saved[idx];
      if (!confirm(tf('relation.confirm.delete_view', {name: entry.name}))) return;
      if (entry.kind === 'search') {
        if (_deps.deleteAdvancedSearch) {
          _deps.deleteAdvancedSearch(st, entry.name, entry.scope, entry.user);
          renderSavedViewsList(st);
          if (_deps.showToast) _deps.showToast(tf('relation.toast.search_deleted', {name: entry.name}), 'success');
        }
        return;
      }
      deleteSavedView(st, entry.name, entry.scope, entry.user);
      if (_deps.showToast) _deps.showToast(t('relation.toast.view_deleted'), 'success');
    });
  });
}
