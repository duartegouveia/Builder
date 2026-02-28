import { state, serializeUiState, deserializeUiState, getUiState, setCurrentView } from '../core/state.js';
import { DEFAULT_REL_OPTIONS } from '../core/constants.js';

let _deps = {};

export function setSavedDeps(deps) {
  _deps = deps;
}

function t(key) { return window.t ? window.t(key) : key; }
function tf(key, vars) { return window.tf ? window.tf(key, vars) : key; }

function elMain(selector, st = state) {
  if (st.container) return st.container.querySelector(selector);
  const main = document.querySelector('.relation-main');
  return main ? main.querySelector(selector) : document.querySelector(selector);
}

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
      const exists = st.relation.saved.find(s => s.name === name);
      if (exists) {
        if (!confirm(tf('relation.saved.view_exists_confirm', {name: name}))) return;
        st.relation.saved = st.relation.saved.filter(s => s.name !== name);
      }
      const scope = scopeSelect.value;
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
        data: JSON.stringify(snapshot)
      };
      if (scope === 'you') entry.user = window.currentUser || '';
      st.relation.saved.push(entry);
      nameInput.value = '';
      const savedScope = (scope === 'you') ? 'you' : 'everyone';
      const matchingRadio = panel.querySelector(`.saved-scope-radio[value="${savedScope}"]`);
      if (matchingRadio) matchingRadio.checked = true;
      renderSavedViewsList(st);
      updateSaveBtnState();
      if (_deps.showToast) _deps.showToast(t('relation.toast.view_saved'), 'success');
    });
  }

  renderSavedViewsList(st);

  panel.querySelectorAll('.saved-scope-radio').forEach(radio => {
    radio.addEventListener('change', () => renderSavedViewsList(st));
  });
}

export function createSavedSnapshot(st, type) {
  const snapshot = {};
  if (type === 'format' || type === 'both') {
    snapshot.uiState = serializeUiState(getUiState(st));
    snapshot.columns = JSON.parse(JSON.stringify(st.relation.columns));
  }
  if (type === 'records' || type === 'both') {
    snapshot.items = JSON.parse(JSON.stringify(st.relation.items));
  }
  if (type === 'log') {
    snapshot.log = JSON.parse(JSON.stringify(st.relation.log || []));
  }
  return snapshot;
}

export function createSavedSnapshotMulti(st, includes) {
  const snapshot = {};
  if (includes.format) {
    snapshot.uiState = serializeUiState(getUiState(st));
    snapshot.columns = JSON.parse(JSON.stringify(st.relation.columns));
  }
  if (includes.records) {
    snapshot.items = JSON.parse(JSON.stringify(st.relation.items));
  }
  if (includes.log) {
    snapshot.log = JSON.parse(JSON.stringify(st.relation.log || []));
  }
  return snapshot;
}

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
      st.relation.columns = JSON.parse(JSON.stringify(snapshot.columns));
      st.columnNames = Object.keys(st.relation.columns);
      st.columnTypes = Object.values(st.relation.columns);
    }
  }
  if (restoreRecords) {
    if (snapshot.items) {
      st.relation.items = JSON.parse(JSON.stringify(snapshot.items));
    }
  }
  if (restoreLog) {
    if (snapshot.log) {
      st.relation.log = JSON.parse(JSON.stringify(snapshot.log));
      if (_deps.showToast) _deps.showToast(tf('relation.toast.log_restored', {count: snapshot.log.length}), 'info');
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

export function deleteSavedView(st, name) {
  st.relation.saved = st.relation.saved.filter(s => s.name !== name);
  renderSavedViewsList(st);
}

export function renderSavedViewsList(st) {
  const container = st.container ? st.container.querySelector('.saved-views-list') : elMain('.saved-views-list', st);
  if (!container) return;

  const allSaved = st.relation.saved || [];
  
  const savedPanel = container.closest('.saved-panel');
  const scopeRadio = savedPanel ? savedPanel.querySelector('.saved-scope-radio:checked') : null;
  const scopeFilter = scopeRadio ? scopeRadio.value : 'everyone';
  const currentUser = window.currentUser || '';
  let saved;
  if (scopeFilter === 'you') {
    saved = allSaved.filter(s => s.scope === 'you' && s.user === currentUser);
  } else {
    saved = allSaved.filter(s => s.scope === 'everyone');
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

  function getIncludesIcon(entry) {
    if (entry.includes) {
      if (entry.includes.format && entry.includes.records) return typeIcons['both'];
      if (entry.includes.format) return typeIcons['format'];
      if (entry.includes.records) return typeIcons['records'];
      return typeIcons['log'];
    }
    return typeIcons[entry.type] || '';
  }

  let html = '<div class="saved-items">';
  saved.forEach((entry, idx) => {
    const d = new Date(entry.datetime);
    const dateStr = d.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const timeStr = d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
    let extraMeta = '';
    const inc = entry.includes || {};
    const hasLog = inc.log || entry.type === 'log' || entry.type === 'all';
    const hasRecords = inc.records || entry.type === 'records' || entry.type === 'both' || entry.type === 'all';
    const hasFormat = inc.format || entry.type === 'format' || entry.type === 'both' || entry.type === 'all';
    if (hasLog) {
      try { const logLen = (JSON.parse(entry.data).log || []).length; if (logLen > 0) extraMeta += ` (${logLen} ops)`; } catch(e) {}
    }
    if (hasRecords) {
      try {
        const parsed = JSON.parse(entry.data);
        const itemCount = parsed.items ? parsed.items.length : 0;
        const colCount = parsed.columns ? Object.keys(parsed.columns).length : 0;
        if (itemCount > 0) extraMeta += ` (${itemCount} rows`;
        if (colCount > 0) extraMeta += `, ${colCount} cols`;
        if (itemCount > 0 || colCount > 0) extraMeta += ')';
      } catch(e) {}
    }
    html += `
      <div class="saved-item" data-saved-idx="${idx}" title="${t('relation.saved.dblclick_restore_label')}">
        <div class="saved-item-info">
          <span class="saved-item-name">${entry.name}</span>
          <span class="saved-item-meta">
            ${getIncludesIcon(entry)} ${getIncludesLabel(entry)}${extraMeta}
            &middot; ${scopeLabels[entry.scope] || entry.scope}
            &middot; ${dateStr} ${timeStr}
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

  container.querySelectorAll('.saved-item').forEach(item => {
    item.addEventListener('dblclick', () => {
      const idx = parseInt(item.dataset.savedIdx);
      if (idx >= 0 && idx < saved.length) {
        restoreSavedSnapshot(st, saved[idx]);
        if (_deps.showToast) _deps.showToast(t('relation.toast.view_restored'), 'success');
      }
    });
  });

  container.querySelectorAll('.btn-restore-saved').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.savedIdx);
      if (idx >= 0 && idx < saved.length) {
        restoreSavedSnapshot(st, saved[idx]);
        if (_deps.showToast) _deps.showToast(t('relation.toast.view_restored'), 'success');
      }
    });
  });

  container.querySelectorAll('.btn-delete-saved').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.savedIdx);
      if (idx >= 0 && idx < saved.length) {
        if (confirm(tf('relation.confirm.delete_view', {name: saved[idx].name}))) {
          deleteSavedView(st, saved[idx].name);
          if (_deps.showToast) _deps.showToast(t('relation.toast.view_deleted'), 'success');
        }
      }
    });
  });
}
