/**
 * @file client/src/ui/feedback-manager.js — Management view for received feedback.
 *
 * Fetches feedback from the isolated `/api/feedback` server module and renders
 * a filterable table (by type, relation/context, and lifecycle state). Admins
 * can change the state of each item, which PATCHes back to the server.
 */

let _deps = {};

export function setFeedbackManagerDeps(deps) {
  _deps = deps;
}

function t(k) { return (window.t || function(x) { return x; })(k); }

const TYPES = ['error', 'display_issue', 'malfunction', 'improvement', 'praise'];
const STATES = ['new', 'triaged', 'resolved', 'dismissed'];

function typeLabel(type) {
  return t('relation.feedback.type_' + type) || type;
}

function stateLabel(state) {
  return t('relation.feedback.state_' + state) || state;
}

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

export function showFeedbackManager() {
  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:10000;display:flex;align-items:center;justify-content:center;';

  const dialog = document.createElement('div');
  dialog.className = 'feedback-manager-dialog';
  dialog.style.cssText = 'background:var(--surface-raised,#fff);border-radius:8px;padding:24px;width:94vw;max-width:1000px;max-height:88vh;overflow:auto;box-shadow:0 4px 24px rgba(0,0,0,0.2);box-sizing:border-box;color:var(--foreground);';

  const typeFilterOptions = ['<option value="">' + escapeHtml(t('relation.feedback.filter_all')) + '</option>']
    .concat(TYPES.map(tp => '<option value="' + tp + '">' + escapeHtml(typeLabel(tp)) + '</option>')).join('');
  const stateFilterOptions = ['<option value="">' + escapeHtml(t('relation.feedback.filter_all')) + '</option>']
    .concat(STATES.map(s => '<option value="' + s + '">' + escapeHtml(stateLabel(s)) + '</option>')).join('');

  dialog.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">' +
      '<h3 style="margin:0;color:var(--title-color);">💬 ' + escapeHtml(t('relation.feedback.manage_title')) + '</h3>' +
      '<button class="fm-close" style="padding:4px 12px;border:1px solid var(--border-subtle);border-radius:4px;background:var(--surface-base);color:var(--foreground);cursor:pointer;" data-testid="feedback-manager-close">✕</button>' +
    '</div>' +
    '<div class="fm-summary" data-testid="feedback-manager-summary" style="margin-bottom:12px;font-size:0.85rem;color:var(--muted-foreground,#666);"></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:12px;margin-bottom:16px;align-items:flex-end;">' +
      '<div><label style="display:block;margin-bottom:4px;font-weight:600;font-size:0.8rem;">' + escapeHtml(t('relation.feedback.type')) + '</label>' +
        '<select class="fm-filter-type" data-testid="feedback-filter-type" style="padding:6px 10px;border:1px solid var(--border-subtle);border-radius:4px;background:var(--surface-base);color:var(--foreground);">' + typeFilterOptions + '</select></div>' +
      '<div><label style="display:block;margin-bottom:4px;font-weight:600;font-size:0.8rem;">' + escapeHtml(t('relation.feedback.state')) + '</label>' +
        '<select class="fm-filter-state" data-testid="feedback-filter-state" style="padding:6px 10px;border:1px solid var(--border-subtle);border-radius:4px;background:var(--surface-base);color:var(--foreground);">' + stateFilterOptions + '</select></div>' +
      '<div style="flex:1;min-width:160px;"><label style="display:block;margin-bottom:4px;font-weight:600;font-size:0.8rem;">' + escapeHtml(t('relation.feedback.context')) + '</label>' +
        '<input type="text" class="fm-filter-context" data-testid="feedback-filter-context" placeholder="' + escapeHtml(t('relation.feedback.filter_context_placeholder')) + '" style="width:100%;padding:6px 10px;border:1px solid var(--border-subtle);border-radius:4px;background:var(--surface-base);color:var(--foreground);box-sizing:border-box;"></div>' +
      '<button class="fm-refresh" data-testid="feedback-manager-refresh" style="padding:6px 16px;border:none;border-radius:4px;background:var(--primary-600,#4f46e5);color:#fff;cursor:pointer;font-weight:600;">' + escapeHtml(t('relation.feedback.refresh')) + '</button>' +
      '<button class="fm-open-relation" data-testid="feedback-open-relation" disabled style="padding:6px 16px;border:1px solid var(--border-subtle);border-radius:4px;background:var(--surface-base);color:var(--foreground);cursor:pointer;font-weight:600;">' + escapeHtml(t('relation.feedback.open_as_relation')) + '</button>' +
    '</div>' +
    '<div class="fm-list" data-testid="feedback-manager-list"></div>';

  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  const listEl = dialog.querySelector('.fm-list');
  const summaryEl = dialog.querySelector('.fm-summary');
  const typeSel = dialog.querySelector('.fm-filter-type');
  const stateSel = dialog.querySelector('.fm-filter-state');
  const contextInput = dialog.querySelector('.fm-filter-context');
  const openRelationBtn = dialog.querySelector('.fm-open-relation');

  let _debounce = null;
  let requestId = 0;
  let loadState = 'loading';
  let lastItems = null;
  let lastFilterSignature = null;
  let renderGeneration = 0;
  let patchSeq = 0;
  const confirmedStatesById = new Map();
  const activePatchSeqBySel = new WeakMap();

  function getFilterState() {
    const type = typeSel.value || '';
    const state = stateSel.value || '';
    const context = contextInput.value.trim();
    const params = new URLSearchParams();
    if (type) params.set('type', type);
    if (state) params.set('state', state);
    if (context) params.set('context', context);
    return {
      qs: params.toString(),
      signature: JSON.stringify([type, state, context])
    };
  }

  function syncOpenRelationButton() {
    const { signature } = getFilterState();
    const ready =
      loadState === 'loaded' &&
      Array.isArray(lastItems) &&
      lastFilterSignature === signature;
    openRelationBtn.disabled = !ready;
  }

  function invalidateForLoading() {
    requestId += 1;
    renderGeneration += 1;
    loadState = 'loading';
    lastItems = null;
    lastFilterSignature = null;
    summaryEl.textContent = '';
    listEl.innerHTML = '<p style="padding:24px;text-align:center;color:var(--muted-foreground,#888);" data-testid="feedback-manager-loading">' + escapeHtml(t('relation.feedback.loading')) + '</p>';
    syncOpenRelationButton();
    return requestId;
  }

  function closeDialog() {
    if (_debounce) {
      clearTimeout(_debounce);
      _debounce = null;
    }
    requestId += 1;
    renderGeneration += 1;
    overlay.remove();
  }

  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeDialog(); });
  dialog.querySelector('.fm-close').addEventListener('click', closeDialog);

  function renderItems(items) {
    renderGeneration++;
    confirmedStatesById.clear();

    if (!items || items.length === 0) {
      listEl.innerHTML = '<p style="padding:24px;text-align:center;color:var(--muted-foreground,#888);" data-testid="feedback-manager-empty">' + escapeHtml(t('relation.feedback.empty')) + '</p>';
      return;
    }
    const rows = items.map(it => {
      const itemId = String(it.id);
      const confirmedState = String(it.state || '');
      confirmedStatesById.set(itemId, confirmedState);
      const stateOptions = STATES.map(s =>
        '<option value="' + s + '"' + (s === confirmedState ? ' selected' : '') + '>' + escapeHtml(stateLabel(s)) + '</option>'
      ).join('');
      return '<tr data-testid="feedback-row-' + escapeHtml(itemId) + '" style="border-bottom:1px solid var(--border-subtle);">' +
        '<td style="padding:8px;white-space:nowrap;font-size:0.8rem;">' + escapeHtml(formatDate(it.dateTime)) + '</td>' +
        '<td style="padding:8px;font-size:0.85rem;">' + escapeHtml(it.username) + '</td>' +
        '<td style="padding:8px;font-size:0.85rem;">' + escapeHtml(typeLabel(it.type)) + '</td>' +
        '<td style="padding:8px;font-size:0.85rem;">' + escapeHtml(it.context) + '</td>' +
        '<td style="padding:8px;font-size:0.85rem;white-space:pre-wrap;">' + escapeHtml(it.content) + '</td>' +
        '<td style="padding:8px;"><select class="fm-state-select" data-id="' + escapeHtml(itemId) + '" data-confirmed-state="' + escapeHtml(confirmedState) + '" data-testid="feedback-state-' + escapeHtml(itemId) + '" style="padding:4px 8px;border:1px solid var(--border-subtle);border-radius:4px;background:var(--surface-base);color:var(--foreground);">' + stateOptions + '</select></td>' +
        '</tr>';
    }).join('');
    listEl.innerHTML =
      '<table style="width:100%;border-collapse:collapse;">' +
        '<thead><tr style="text-align:left;border-bottom:2px solid var(--border-subtle);">' +
          '<th style="padding:8px;font-size:0.8rem;">' + escapeHtml(t('relation.feedback.date')) + '</th>' +
          '<th style="padding:8px;font-size:0.8rem;">' + escapeHtml(t('relation.entity.username')) + '</th>' +
          '<th style="padding:8px;font-size:0.8rem;">' + escapeHtml(t('relation.feedback.type')) + '</th>' +
          '<th style="padding:8px;font-size:0.8rem;">' + escapeHtml(t('relation.feedback.context')) + '</th>' +
          '<th style="padding:8px;font-size:0.8rem;">' + escapeHtml(t('relation.feedback.content')) + '</th>' +
          '<th style="padding:8px;font-size:0.8rem;">' + escapeHtml(t('relation.feedback.state')) + '</th>' +
        '</tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table>';

    const currentRenderGen = renderGeneration;

    listEl.querySelectorAll('.fm-state-select').forEach(sel => {
      sel.addEventListener('change', () => {
        const id = sel.getAttribute('data-id');
        const newState = sel.value;
        const reqRenderGen = currentRenderGen;
        const reqPatchSeq = ++patchSeq;
        activePatchSeqBySel.set(sel, reqPatchSeq);
        sel.disabled = true;

        function isCurrentRequest() {
          if (reqRenderGen !== renderGeneration) return false;
          if (activePatchSeqBySel.get(sel) !== reqPatchSeq) return false;
          if (!overlay.isConnected || !listEl.contains(sel)) return false;
          if (sel.getAttribute('data-id') !== id) return false;
          return true;
        }

        fetch('/api/feedback/' + encodeURIComponent(id), {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state: newState })
        }).then(res => {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        }).then(data => {
          if (!isCurrentRequest()) return;
          if (data && data.ok === false) {
            throw new Error(data.error || 'state update rejected');
          }
          const serverState = (data && data.item && typeof data.item.state === 'string')
            ? data.item.state
            : (data && typeof data.state === 'string' ? data.state : newState);
          confirmedStatesById.set(id, serverState);
          sel.dataset.confirmedState = serverState;
          sel.value = serverState;
          sel.disabled = false;
          if (_deps.showToast) _deps.showToast(t('relation.feedback.state_updated'), 'success');
          load();
        }).catch(err => {
          if (!isCurrentRequest()) return;
          const confirmed = confirmedStatesById.has(id)
            ? confirmedStatesById.get(id)
            : (sel.dataset.confirmedState || '');
          sel.value = confirmed;
          sel.disabled = false;
          if (typeof sel.focus === 'function') sel.focus();
          if (_deps.showToast) _deps.showToast(t('relation.feedback.state_update_error'), 'error');
          console.error('[feedback-manager] state update failed:', err);
        });
      });
    });
  }

  function renderSummary(summary) {
    if (!summary) { summaryEl.textContent = ''; return; }
    summaryEl.textContent = (t('relation.feedback.total') || 'Total') + ': ' + (summary.total || 0);
  }

  function load() {
    if (_debounce) {
      clearTimeout(_debounce);
      _debounce = null;
    }
    const currentReqId = invalidateForLoading();
    const { qs, signature } = getFilterState();
    fetch('/api/feedback' + (qs ? '?' + qs : ''))
      .then(res => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(data => {
        if (currentReqId !== requestId || getFilterState().signature !== signature || !overlay.isConnected) return;
        const items = Array.isArray(data && data.items) ? data.items : [];
        lastItems = structuredClone(items);
        lastFilterSignature = signature;
        loadState = 'loaded';
        renderSummary(data && data.summary);
        renderItems(lastItems);
        syncOpenRelationButton();
      })
      .catch(err => {
        if (currentReqId !== requestId || getFilterState().signature !== signature || !overlay.isConnected) return;
        loadState = 'error';
        lastItems = null;
        lastFilterSignature = null;
        summaryEl.textContent = '';
        listEl.innerHTML = '<p style="padding:24px;text-align:center;color:#e53935;" data-testid="feedback-manager-error">' + escapeHtml(t('relation.feedback.load_error')) + '</p>';
        syncOpenRelationButton();
        console.error('[feedback-manager] load failed:', err);
      });
  }

  dialog.querySelector('.fm-refresh').addEventListener('click', load);

  openRelationBtn.addEventListener('click', () => {
    const { signature } = getFilterState();
    if (loadState !== 'loaded' || !Array.isArray(lastItems) || lastFilterSignature !== signature) {
      return;
    }
    if (typeof _deps.openAsRelation !== 'function') {
      if (_deps.showToast) _deps.showToast(t('relation.feedback.load_error'), 'error');
      return;
    }
    const clonedItems = structuredClone(lastItems);
    try {
      const result = _deps.openAsRelation(clonedItems);
      if (result && typeof result.then === 'function') {
        openRelationBtn.disabled = true;
        Promise.resolve(result).then(() => {
          closeDialog();
        }).catch(err => {
          syncOpenRelationButton();
          if (_deps.showToast) _deps.showToast(t('relation.feedback.load_error'), 'error');
          console.error('[feedback-manager] open as relation failed:', err);
        });
      } else {
        closeDialog();
      }
    } catch (err) {
      if (_deps.showToast) _deps.showToast(t('relation.feedback.load_error'), 'error');
      console.error('[feedback-manager] open as relation failed:', err);
    }
  });
  typeSel.addEventListener('change', load);
  stateSel.addEventListener('change', load);
  contextInput.addEventListener('input', () => {
    if (_debounce) clearTimeout(_debounce);
    invalidateForLoading();
    _debounce = setTimeout(() => {
      _debounce = null;
      load();
    }, 300);
  });

  load();
}
