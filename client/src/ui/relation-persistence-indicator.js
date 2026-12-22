/**
 * @module ui/relation-persistence-indicator
 * @description Reactive status indicator displayed beside the main relation header
 * showing where the relation's data came from and its persistence/sync state:
 *   - "Dados locais recuperados neste navegador" (+ formatted save date when available)
 *   - "Alterações pendentes" (only when the pending-op queue confirms unsent ops)
 *   - "Sincronizado" (only after actual server ack confirmation, never from IDB writes)
 *   - "Apenas nesta sessão" (when IndexedDB is unavailable or local persistence failed)
 *
 * Manual snapshot restores from the Guardadas tab remain visually and conceptually
 * separate (handled by `views/saved.js` with its own banner) and never trigger the
 * browser local-recovery label.
 */

import { getRelationOfflineStatus, subscribeOfflineStatus } from '../data/offline-store.js';
import { getRelationSyncStatus, subscribePending } from '../data/sync-pending.js';

const INDICATOR_ID = 'relation-persistence-status';
const STYLE_ID = 'relation-persistence-status-styles';

function tt(key, fallback) {
  if (typeof window !== 'undefined' && typeof window.t === 'function') {
    const v = window.t(key);
    if (v && v !== key) return v;
  }
  return fallback;
}

function ttf(key, vars, fallback) {
  if (typeof window !== 'undefined' && typeof window.tf === 'function') {
    const v = window.tf(key, vars);
    if (v && v !== key) return v;
  }
  return fallback;
}

function getActiveLocale() {
  const lang = (typeof window !== 'undefined' && window.currentLang) ? window.currentLang : 'pt';
  return lang || 'pt';
}

export function formatPersistenceDate(timestamp) {
  if (!Number.isFinite(timestamp)) return '';
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(getActiveLocale(), {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(date);
  } catch (e) {
    try {
      return date.toLocaleString(getActiveLocale());
    } catch (_) {
      return date.toISOString();
    }
  }
}

function injectStyles(doc) {
  if (!doc || !doc.head || doc.getElementById(STYLE_ID)) return;
  const s = doc.createElement('style');
  s.id = STYLE_ID;
  s.textContent = `
#${INDICATOR_ID}{display:flex;flex-wrap:wrap;align-items:center;gap:.45rem;margin:-.5rem 0 .85rem 0;font-size:.82rem;line-height:1.35}
#${INDICATOR_ID}[hidden]{display:none}
#${INDICATOR_ID} .persistence-pill{display:inline-flex;align-items:center;gap:.35rem;padding:.2rem .6rem;border-radius:999px;font-weight:500;border:1px solid transparent}
#${INDICATOR_ID} .persistence-pill[data-status="local-recovered"]{background:#e0f2fe;color:#075985;border-color:#bae6fd}
#${INDICATOR_ID} .persistence-pill[data-status="pending"]{background:#fef3c7;color:#92400e;border-color:#fde68a}
#${INDICATOR_ID} .persistence-pill[data-status="synced"]{background:#dcfce7;color:#166534;border-color:#bbf7d0}
#${INDICATOR_ID} .persistence-pill[data-status="session-only"]{background:#fee2e2;color:#991b1b;border-color:#fecaca}
`;
  doc.head.appendChild(s);
}

/**
 * Pure computation of the badges to display for a relation state.
 * Exposed for unit testing without DOM coupling.
 */
export function computeRelationPersistenceModel(st, deps = {}) {
  const getOffline = deps.getRelationOfflineStatus || getRelationOfflineStatus;
  const getSync = deps.getRelationSyncStatus || getRelationSyncStatus;
  if (!st || !st.relation) {
    return { visible: false, origin: 'none', sync: 'unsynced', badges: [] };
  }
  const relName = st.relation.name || null;
  const offline = getOffline(relName);
  const sync = getSync(st);

  const badges = [];
  let origin = 'catalog';

  if (offline.sessionOnly) {
    origin = 'session-only';
    badges.push({
      status: 'session-only',
      testId: 'persistence-badge-session-only',
      text: tt('relation.persistence.session_only', 'Apenas nesta sessão'),
    });
  } else if (offline.recoveredFromLocal) {
    origin = 'local-recovered';
    const formattedDate = formatPersistenceDate(offline.savedAt);
    const text = formattedDate
      ? ttf(
          'relation.persistence.local_recovered_at',
          { date: formattedDate },
          `Dados locais recuperados neste navegador (${formattedDate})`
        )
      : tt('relation.persistence.local_recovered', 'Dados locais recuperados neste navegador');
    badges.push({
      status: 'local-recovered',
      testId: 'persistence-badge-local-recovered',
      text,
      savedAt: offline.savedAt,
    });
  }

  if (sync.status === 'pending') {
    badges.push({
      status: 'pending',
      testId: 'persistence-badge-pending',
      text: tt('relation.persistence.pending_changes', 'Alterações pendentes'),
      pendingCount: sync.pendingCount,
    });
  } else if (sync.status === 'synced') {
    badges.push({
      status: 'synced',
      testId: 'persistence-badge-synced',
      text: tt('relation.persistence.synced', 'Sincronizado'),
      lastSyncedAt: sync.lastSyncedAt,
    });
  }

  return {
    visible: badges.length > 0,
    origin,
    sync: sync.status,
    badges,
  };
}

function ensureIndicatorElement(doc) {
  const mainContainer = doc.querySelector('.relation-main-instance');
  const h2 = doc.getElementById('relation-title-h2');
  let el = doc.getElementById(INDICATOR_ID);
  if (el) {
    if (h2 && h2.parentNode && el.previousElementSibling !== h2) {
      h2.insertAdjacentElement('afterend', el);
    }
    return el;
  }
  if (!mainContainer || !mainContainer.parentNode) return null;
  el = doc.createElement('div');
  el.id = INDICATOR_ID;
  el.className = 'relation-persistence-status';
  el.dataset.testid = 'relation-persistence-status';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  if (h2 && h2.parentNode === mainContainer.parentNode) {
    h2.insertAdjacentElement('afterend', el);
  } else {
    mainContainer.parentNode.insertBefore(el, mainContainer);
  }
  return el;
}

export function renderRelationPersistenceIndicator(st, options = {}) {
  const doc = options.doc || (typeof document !== 'undefined' ? document : null);
  if (!doc) return null;
  injectStyles(doc);
  const el = ensureIndicatorElement(doc);
  if (!el) return null;

  const model = computeRelationPersistenceModel(st, options.deps);
  el.dataset.origin = model.origin;
  el.dataset.sync = model.sync;
  el.hidden = !model.visible;

  el.textContent = '';
  for (const badge of model.badges) {
    const pill = doc.createElement('span');
    pill.className = 'persistence-pill';
    pill.dataset.status = badge.status;
    pill.dataset.testid = badge.testId;
    pill.textContent = badge.text;
    el.appendChild(pill);
  }
  return model;
}

/**
 * Subscribe the indicator to offline-store, sync-pending, and languageChanged events.
 * Returns a cleanup function.
 */
export function initRelationPersistenceIndicator(getState, options = {}) {
  const doc = options.doc || (typeof document !== 'undefined' ? document : null);
  const win = options.win || (typeof window !== 'undefined' ? window : null);
  const render = () => {
    try {
      const current = typeof getState === 'function' ? getState() : null;
      renderRelationPersistenceIndicator(current, { doc, deps: options.deps });
    } catch (e) {
      /* ignore */
    }
  };

  const unsubOffline = subscribeOfflineStatus(render);
  const unsubPending = subscribePending(render);
  if (win && typeof win.addEventListener === 'function') {
    win.addEventListener('languageChanged', render);
  }

  render();

  return function destroyRelationPersistenceIndicator() {
    unsubOffline();
    unsubPending();
    if (win && typeof win.removeEventListener === 'function') {
      win.removeEventListener('languageChanged', render);
    }
  };
}
