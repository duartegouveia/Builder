import { ownedElement } from './view-scope.js';
import { state, serializeUiState, deserializeUiState, getUiState, setCurrentView } from '../core/state.js';
import { components, snapshotSchema, previewSavedSnapshot, revision } from './saved-preview.js';
import { DEFAULT_UI_STATE, DEFAULT_REL_OPTIONS } from '../core/constants.js';

let _deps = {};
const initialized = new WeakMap();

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
  if (st.container) return ownedElement(st.container, selector);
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
  const panel = elMain('.saved-panel', st);
  if (!panel) return;

  if (!st.relation.saved) st.relation.saved = [];
  if (initialized.get(panel) === st) {
    renderSavedViewsList(st);
    return;
  }
  initialized.set(panel, st);

  const nameInput = panel.querySelector('.saved-name-input');
  const chkFormat = panel.querySelector('.saved-chk-format');
  const chkRecords = panel.querySelector('.saved-chk-records');
  const chkLog = panel.querySelector('.saved-chk-log');
  const scopeSelect = panel.querySelector('.saved-scope-select');
  const saveBtn = panel.querySelector('.btn-save-view');

  const updateSaveBtnState = () => {
    const anyChecked = (chkFormat?.checked ?? true) || (chkRecords && chkRecords.checked) || (chkLog && chkLog.checked);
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
      const includeRecords = !!chkRecords?.checked;
      const includeLog = !!chkLog?.checked;
      if (!includeFormat && !includeRecords && !includeLog) {
        if (_deps.showToast) _deps.showToast(t('relation.saved.select_at_least_one'), 'warning');
        return;
      }
      const scope = scopeSelect?.value || 'you';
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
      if (exists) st.relation.saved = st.relation.saved.filter(s => !matchesIdentity(s));
      st.relation.saved.push(entry);
      nameInput.value = '';
      const savedScope = (scope === 'you') ? 'you' : 'everyone';
      const matchingRadio = panel.querySelector(`.saved-scope-radio[value="${savedScope}"]`);
      if (matchingRadio) matchingRadio.checked = true;
      const searches = panel.querySelector('.saved-kind-radio[value="searches"]');
      if (searches?.checked) panel.querySelector('.saved-kind-radio[value="views"]').checked = true;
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

export function createSavedSnapshot(st, type) {
  return createSavedSnapshotMulti(st, components({ type }));
}

export function createSavedSnapshotMulti(st, includes) {
  const snapshot = { schema: snapshotSchema(st.relation) };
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
    colCount: snapshot?.columns ? Object.keys(snapshot.columns).length : snapshot?.schema?.columns.length ?? 0,
    logCount: snapshot && snapshot.log ? snapshot.log.length : 0
  };
}

// Only one in-memory undo per relation. Never include it in JSON or offline data.
const undoByRelation = new WeakMap();

function refresh(st) {
  _deps.applyFilters?.(st);
  _deps.applySorting?.(st);
  const views = (st.rel_options.general_view_options || DEFAULT_REL_OPTIONS.general_view_options).map(v => v.toLowerCase());
  const target = ['table', 'cards', 'spreadsheet'].find(v => views.includes(v)) || views[0] || 'table';
  if (!st.container) return _deps.switchView?.(target);
  const input = st.container.querySelector('.quick-search-input');
  if (input) input.value = st.rel_options.uiState?.quickSearchText || '';
  setCurrentView(st, target);
  _deps.switchViewForInstance?.(st, target);
  st.container.querySelectorAll('.view-tab').forEach(tab => tab.classList.toggle('active', tab.dataset.view === target));
}

function applyParts(st, inc, data) {
  const previous = { items: st.relation.items, log: st.relation.log, uiState: st.rel_options.uiState };
  try {
    if (inc.format) st.rel_options.uiState = deserializeUiState({ ...DEFAULT_UI_STATE, ...data.uiState });
    if (inc.records) st.relation.items = structuredClone(data.items);
    if (inc.log) st.relation.log = structuredClone(data.log);
    refresh(st);
    return true;
  } catch (err) {
    if (inc.records) st.relation.items = previous.items;
    if (inc.log) st.relation.log = previous.log;
    st.rel_options.uiState = previous.uiState;
    console.error(err);
    return false;
  }
}

export function undoSavedSnapshot(st) {
  const undo = undoByRelation.get(st.relation);
  if (!undo || undo.owner !== st || undo.user !== window.currentUser || revision(st, undo.inc) !== undo.revision) {
    _deps.showToast?.(t('relation.saved.stale'), 'warning');
    return false;
  }
  if (!applyParts(st, undo.inc, undo.data)) {
    _deps.showToast?.(t('relation.saved.invalid'), 'error');
    return false;
  }
  undoByRelation.delete(st.relation);
  undo.banner?.remove();
  return true;
}

function showUndo(st, undo, entry) {
  const host = st.container?.querySelector('.view-tabs') || st.container?.querySelector('.saved-panel');
  if (!host) return;
  const banner = document.createElement('div');
  banner.className = 'saved-undo';
  banner.setAttribute('role', 'status');
  banner.dataset.testid = 'saved-manual-restore-banner';
  banner.dataset.restoreSource = 'saved-snapshot';
  const title = document.createElement('strong');
  title.className = 'saved-undo-title';
  title.textContent = entry?.name
    ? tf('relation.saved.manual_restore_notice', { name: entry.name })
    : t('relation.saved.manual_restore_generic');
  const hint = document.createElement('span');
  hint.className = 'saved-undo-hint';
  hint.textContent = t('relation.saved.undo_hint');
  const button = document.createElement('button');
  button.className = 'btn btn-outline btn-sm';
  button.textContent = t('relation.saved.undo');
  button.onclick = () => {
    if (!undoSavedSnapshot(st)) banner.remove();
  };
  banner.append(title, hint, button);
  host.after(banner);
  undo.banner = banner;
}

/** Commit a confirmed restore, rechecking the entry and live state before writing. */
export function restoreSavedSnapshot(st, entry, expected) {
  const plan = previewSavedSnapshot(st, entry);
  if (plan.error) return plan.error;
  if (expected && (expected.relation !== st.relation || expected.revision !== plan.revision ||
      expected.entry !== JSON.stringify(entry) || expected.user !== window.currentUser ||
      !st.relation.saved?.includes(entry))) return 'relation.saved.stale';
  const { inc, data } = plan;
  const undo = { owner: st, user: window.currentUser, inc: { ...inc }, data: createSavedSnapshotMulti(st, inc) };
  if (!applyParts(st, inc, data)) return 'relation.saved.invalid';
  undo.revision = revision(st, inc);
  undoByRelation.get(st.relation)?.banner?.remove();
  undoByRelation.set(st.relation, undo);
  showUndo(st, undo, entry);
  if (inc.format && !inc.records) _deps.showToast?.(t('relation.toast.format_restored'), 'info');
  if (inc.log) _deps.showToast?.(tf('relation.toast.log_restored', { count: data.log.length }), 'info');
  return null;
}

function labels(inc) {
  return [inc.format && t('relation.saved.type_format'), inc.records && t('relation.saved.type_records'),
    inc.log && t('relation.saved.type_log')].filter(Boolean).join(' + ');
}

function timestamp(datetime) {
  const date = new Date(datetime || '');
  if (!Number.isFinite(date.getTime())) return t('relation.saved.unknown');
  const seconds = (date.getTime() - Date.now()) / 1000;
  const [unit, size] = [['day',86400], ['hour',3600], ['minute',60], ['second',1]].find(([,n]) => Math.abs(seconds) >= n) || ['second',1];
  const age = new Intl.RelativeTimeFormat(getUserLocale(), { numeric: 'auto' }).format(Math.trunc(seconds / size), unit);
  return `${date.toLocaleString(getUserLocale())} · ${age}`;
}

function showPreview(st, entry) {
  const plan = previewSavedSnapshot(st, entry);
  const expected = { revision: plan.revision, relation: st.relation, entry: JSON.stringify(entry), user: window.currentUser };
  const dialog = document.createElement('dialog');
  dialog.className = 'saved-preview';
  dialog.setAttribute('aria-label', t('relation.saved.review'));
  function line(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    dialog.append(node);
    return node;
  }
  const close = line('button', '×');
  close.className = 'btn-close-detail-panel';
  close.setAttribute('aria-label', t('relation.common.close'));
  line('h2', t('relation.saved.review'));
  line('strong', `${plan.current.relation || '—'} · ${entry.name}`);
  line('p', timestamp(entry.datetime));
  line('p', `${t('relation.saved.replace')}: ${labels(plan.inc)}`);
  line('p', `${t('relation.saved.schema')}: ${plan.current.version} → ${plan.version ?? t('relation.saved.unknown')}`);
  if (plan.after !== undefined) {
    line('strong', `${t('relation.saved.type_records')}: ${plan.before} → ${plan.after}`);
    if (plan.diff) {
      line('p', `${t('relation.saved.restore_ids')}: ${plan.diff.restore.join(', ') || '—'}`);
      line('p', `${t('relation.saved.change_ids')}: ${plan.diff.change.join(', ') || '—'}`);
      line('p', `${t('relation.saved.remove_ids')}: ${plan.diff.remove.join(', ') || '—'}`);
    }
  }
  const error = line('p', plan.error ? t(plan.error) : '');
  error.setAttribute('role', 'alert');
  const footer = line('footer', '');
  const cancel = document.createElement('button');
  cancel.textContent = t('relation.common.cancel');
  cancel.className = 'btn btn-outline';
  cancel.autofocus = true;
  const confirm = document.createElement('button');
  confirm.textContent = t('relation.saved.restore_btn');
  confirm.className = 'btn btn-primary';
  confirm.disabled = !!plan.error;
  footer.append(cancel, confirm);
  cancel.onclick = close.onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  confirm.onclick = () => {
    if (!dialog.open || confirm.disabled) return;
    const issue = restoreSavedSnapshot(st, entry, expected);
    if (issue) {
      confirm.disabled = true;
      error.textContent = t(issue);
    } else dialog.close();
  };
  document.body.append(dialog);
  dialog.showModal();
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

export function renderSavedViewsList(st) {
  const container = elMain('.saved-views-list', st);
  if (!container) return;

  const allSaved = st.relation.saved || [];
  const allSearches = (st.rel_options && st.rel_options.savedSearches) || [];

  const savedPanel = container.closest('.saved-panel');
  const scopeRadio = savedPanel ? savedPanel.querySelector('.saved-scope-radio:checked') : null;
  const scopeFilter = scopeRadio ? scopeRadio.value : 'you';
  const kindRadio = savedPanel ? savedPanel.querySelector('.saved-kind-radio:checked') : null;
  const kindFilter = kindRadio ? kindRadio.value : 'all';
  const currentUser = window.currentUser || '';
  const visible = s => (s.scope || 'you') === scopeFilter &&
    (scopeFilter === 'everyone' || (s.user ?? s.createdBy ?? (s.scope ? '' : currentUser)) === currentUser);
  let saved = allSaved.filter(visible).map(e => ({ ...e, scope: e.scope || 'you', kind: 'view', _raw: e }))
    .concat(allSearches.filter(visible).map(e => ({ ...e, scope: e.scope || 'you', kind: 'search', _raw: e })));

  if (kindFilter === 'views') {
    saved = saved.filter(e => e.kind !== 'search');
  } else if (kindFilter === 'searches') {
    saved = saved.filter(e => e.kind === 'search');
  }

  if (saved.length === 0) {
    container.innerHTML = '<p class="saved-empty-msg">' + t('relation.saved.no_saved_views') + '</p>';
    return;
  }

  const scopeLabels = { you: t('relation.saved.scope_you_label'), everyone: t('relation.saved.scope_everyone_label') };
  const typeIcons = {
    format: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m3 15 2 2 4-4"/></svg>',
    records: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg>',
    both: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>',
    all: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>',
    log: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8v4l3 3"/><circle cx="12" cy="12" r="10"/></svg>'
  };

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

  const list = document.createElement('div');
  list.className = 'saved-items';
  saved.forEach((entry, idx) => {
    const search = entry.kind === 'search';
    const inc = components(entry);
    const details = [st.relation.name || '—', scopeLabels[entry.scope], timestamp(entry.datetime)];
    if (entry.createdBy) details.push(tf('relation.saved.saved_by', { user: entry.createdBy }));
    if (search) {
      details.unshift(t('relation.saved.type_search'), tf('relation.saved.ops_count', { count: entry.pipeline?.length || 0 }));
    } else {
      let meta = entry.meta;
      if (!meta) {
        try { meta = computeSnapshotMeta(JSON.parse(entry.data)); } catch { meta = {}; }
      }
      const counts = [];
      if (inc.records) counts.push(tf('relation.saved.rows', { count: meta.rowCount ?? '—' }));
      if (inc.format || inc.records) counts.push(tf('relation.saved.cols', { count: meta.colCount || (inc.format ? 0 : '—') }));
      if (inc.log) counts.push(tf('relation.saved.ops_count', { count: meta.logCount ?? '—' }));
      details.unshift(inc.records ? t('relation.saved.photo') : t('relation.saved.working'), labels(inc), counts.join(', '));
    }
    const action = search ? t('relation.saved.open_search') : t('relation.saved.review');
    const item = document.createElement('div');
    item.className = 'saved-item';
    item.dataset.savedIdx = idx;
    item.title = action;
    item.innerHTML = `<div class="saved-item-info"><span class="saved-item-name"></span>
      <span class="saved-item-meta">${search ? searchIcon : getIncludesIcon(entry)}</span></div>
      <div class="saved-item-actions"><button class="btn-restore-saved" data-saved-idx="${idx}"></button>
      <button class="btn-delete-saved" data-saved-idx="${idx}">×</button></div>`;
    item.querySelector('.saved-item-name').textContent = entry.name;
    item.querySelector('.saved-item-meta').append(details.join(' · '));
    const btn = item.querySelector('.btn-restore-saved');
    btn.textContent = btn.title = action;
    item.querySelector('.btn-delete-saved').title = t('relation.saved.delete_btn');
    item.querySelector('.btn-delete-saved').setAttribute('aria-label', t('relation.saved.delete_btn'));
    list.append(item);
  });
  container.replaceChildren(list);

  function handleRestore(idx) {
    if (idx < 0 || idx >= saved.length) return;
    const entry = saved[idx];
    if (currentUser !== (window.currentUser || '')) return renderSavedViewsList(st);
    if (entry.kind === 'search') {
      if (_deps.loadAdvancedSearch && _deps.showAdvancedSearchPanel) {
        const loaded = _deps.loadAdvancedSearch(st, entry.name, entry.scope, entry.user);
        if (!loaded) {
          if (_deps.showToast) _deps.showToast(tf('relation.toast.search_load_failed', {name: entry.name}), 'error');
          return;
        }
        refresh(st);
        _deps.showAdvancedSearchPanel(st);
        if (_deps.showToast) _deps.showToast(tf('relation.toast.search_loaded', {name: entry.name}), 'success');
      }
      return;
    }
    showPreview(st, entry._raw);
  }

  container.querySelectorAll('.saved-item').forEach(item => {
    item.addEventListener('dblclick', e => { if (!e.target.closest('button')) handleRestore(Number(item.dataset.savedIdx)); });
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
      st.relation.saved = st.relation.saved.filter(item => item !== entry._raw);
      renderSavedViewsList(st);
      if (_deps.showToast) _deps.showToast(t('relation.toast.view_deleted'), 'success');
    });
  });
}
