/**
 * @file sync-panel.js — Sincronizar button + accordion panel UI.
 *
 * Self-contained module that:
 *   1. Inserts a "Sincronizar" button next to `#preferences-btn` in the
 *      Relation Builder header (with an i18n label, tooltip, and a count
 *      badge that updates whenever the pending state changes).
 *   2. Opens a modal panel containing one accordion section per relation
 *      that has pending ops, listing record-level mutations (created /
 *      updated / deleted) and DataPot ops grouped by op_type
 *      (set, belief, justified, accept, reject, refute, confirm).
 *   3. Wires per-relation and global "Sincronizar" actions to POST batched
 *      ops to `/api/sync/relations/:name/ops`. On success the returned
 *      acks are applied: created records have their negative localId
 *      remapped to the assigned serverId in the live state, acked ops are
 *      removed from the persisted queue, and the baseline is advanced.
 *   4. Surfaces sync errors inline per relation; keeps the rest of the app
 *      untouched.
 */

import {
  computeAllPending,
  getTotalPendingCount,
  applyAcks,
  setSyncError,
  subscribePending,
  buildClientOpId,
  recomputeRelation
} from '../data/sync-pending.js';
import { relationsRegistry } from '../core/state.js';

const PANEL_ID = 'sync-panel-overlay';
const BTN_ID = 'sync-btn';

function tt(key, fallback) {
  if (typeof window !== 'undefined' && typeof window.t === 'function') {
    const v = window.t(key);
    if (v && v !== key) return v;
  }
  return fallback;
}

function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function injectStyles() {
  if (document.getElementById('sync-panel-styles')) return;
  const s = document.createElement('style');
  s.id = 'sync-panel-styles';
  s.textContent = `
#${BTN_ID}{position:relative;font-size:1.2rem;line-height:1}
#${BTN_ID} .sync-badge{position:absolute;top:-4px;right:-4px;background:#e11d48;color:#fff;font-size:.65rem;font-weight:700;border-radius:999px;min-width:16px;height:16px;padding:0 4px;display:inline-flex;align-items:center;justify-content:center;line-height:1}
#${BTN_ID} .sync-badge[hidden]{display:none}
#${PANEL_ID}{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:flex-start;justify-content:center;padding:4vh 2vw;overflow-y:auto}
#${PANEL_ID} .sync-dialog{background:var(--card,#fff);color:var(--foreground,#111);width:min(880px,96vw);max-height:92vh;border-radius:.5rem;box-shadow:0 10px 30px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden}
#${PANEL_ID} .sync-header{display:flex;align-items:center;justify-content:space-between;padding:.75rem 1rem;border-bottom:1px solid var(--border,#e5e7eb)}
#${PANEL_ID} .sync-header h2{margin:0;font-size:1.1rem;font-weight:600}
#${PANEL_ID} .sync-header-actions{display:flex;gap:.5rem;align-items:center}
#${PANEL_ID} .sync-body{padding:.75rem 1rem;overflow-y:auto;flex:1}
#${PANEL_ID} .sync-empty{padding:2rem;text-align:center;color:var(--muted-foreground,#6b7280)}
#${PANEL_ID} .sync-acc-item{border:1px solid var(--border,#e5e7eb);border-radius:.375rem;margin-bottom:.5rem;background:var(--background,#fafafa)}
#${PANEL_ID} .sync-acc-head{display:flex;align-items:center;justify-content:space-between;padding:.5rem .75rem;cursor:pointer;user-select:none;gap:.5rem}
#${PANEL_ID} .sync-acc-head .sync-acc-title{font-weight:600;display:flex;align-items:center;gap:.5rem;flex:1;min-width:0}
#${PANEL_ID} .sync-acc-counts{display:flex;gap:.35rem;flex-wrap:wrap}
#${PANEL_ID} .sync-count-pill{font-size:.7rem;background:var(--muted,#eef2ff);color:var(--muted-foreground,#374151);padding:.1rem .45rem;border-radius:999px;white-space:nowrap}
#${PANEL_ID} .sync-count-pill.created{background:#dcfce7;color:#166534}
#${PANEL_ID} .sync-count-pill.updated{background:#fef3c7;color:#92400e}
#${PANEL_ID} .sync-count-pill.deleted{background:#fee2e2;color:#991b1b}
#${PANEL_ID} .sync-count-pill.dp{background:#e0e7ff;color:#3730a3}
#${PANEL_ID} .sync-acc-body{display:none;border-top:1px solid var(--border,#e5e7eb);padding:.5rem .75rem .75rem}
#${PANEL_ID} .sync-acc-item.open .sync-acc-body{display:block}
#${PANEL_ID} .sync-acc-item.open .sync-acc-toggle::before{content:"▼"}
#${PANEL_ID} .sync-acc-toggle::before{content:"▶";display:inline-block;width:1em;text-align:center}
#${PANEL_ID} .sync-grp{margin-top:.5rem}
#${PANEL_ID} .sync-grp h4{margin:.25rem 0;font-size:.85rem;font-weight:600;color:var(--muted-foreground,#374151)}
#${PANEL_ID} .sync-list{list-style:none;margin:0;padding:0;font-family:ui-monospace,Menlo,monospace;font-size:.78rem;max-height:200px;overflow:auto;background:var(--card,#fff);border:1px solid var(--border,#e5e7eb);border-radius:.25rem}
#${PANEL_ID} .sync-list li{padding:.2rem .5rem;border-bottom:1px solid var(--border,#f3f4f6)}
#${PANEL_ID} .sync-list li:last-child{border-bottom:0}
#${PANEL_ID} .sync-error{margin:.5rem 0;padding:.5rem .75rem;background:#fee2e2;color:#991b1b;border-radius:.25rem;font-size:.85rem}
#${PANEL_ID} .sync-pendencias{margin-top:1rem;padding:.75rem;background:var(--muted,#f3f4f6);border-radius:.375rem;font-size:.85rem}
#${PANEL_ID} .sync-pendencias h3{margin:0 0 .35rem;font-size:.95rem}
#${PANEL_ID} button.sync-btn-primary{background:#2563eb;color:#fff;border:0;border-radius:.25rem;padding:.35rem .75rem;font-size:.85rem;cursor:pointer}
#${PANEL_ID} button.sync-btn-primary:disabled{opacity:.6;cursor:not-allowed}
#${PANEL_ID} button.sync-btn-secondary{background:transparent;color:var(--foreground,#111);border:1px solid var(--border,#cbd5e1);border-radius:.25rem;padding:.3rem .6rem;font-size:.8rem;cursor:pointer}
`;
  document.head.appendChild(s);
}

function ensureButton() {
  const prefBtn = document.getElementById('preferences-btn');
  if (!prefBtn) return null;
  let btn = document.getElementById(BTN_ID);
  if (btn) return btn;
  btn = document.createElement('button');
  btn.id = BTN_ID;
  btn.className = 'header-control-btn';
  btn.dataset.testid = 'button-sync';
  btn.dataset.i18nAttr = 'title';
  btn.dataset.i18n = 'relation.sync.button_title';
  btn.title = tt('relation.sync.button_title', 'Sincronizar');
  btn.setAttribute('aria-label', tt('relation.sync.button_title', 'Sincronizar'));
  btn.innerHTML = '<span aria-hidden="true">🔄</span><span class="sync-badge" hidden>0</span>';
  prefBtn.parentNode.insertBefore(btn, prefBtn);
  btn.addEventListener('click', openPanel);
  return btn;
}

function refreshBadge() {
  const btn = document.getElementById(BTN_ID);
  if (!btn) return;
  const badge = btn.querySelector('.sync-badge');
  if (!badge) return;
  const count = getTotalPendingCount();
  if (count > 0) {
    badge.hidden = false;
    badge.textContent = count > 99 ? '99+' : String(count);
  } else {
    badge.hidden = true;
    badge.textContent = '0';
  }
}

function classifyQueue(queue) {
  const out = { created: [], updated: [], deleted: [] };
  for (const op of queue) {
    if (op.kind === 'create') out.created.push(op);
    else if (op.kind === 'update') out.updated.push(op);
    else if (op.kind === 'delete') out.deleted.push(op);
  }
  return out;
}

function groupDpByType(ops) {
  const out = {};
  for (const op of ops) {
    const t = op.op_type || 'unknown';
    if (!out[t]) out[t] = [];
    out[t].push(op);
  }
  return out;
}

function buildAccItemHtml(entry) {
  const { relName, queue, datapotOps, total, error } = entry;
  const records = classifyQueue(queue);
  const dpByType = groupDpByType(datapotOps);
  const created = records.created.length;
  const updated = records.updated.length;
  const deleted = records.deleted.length;
  const dpCount = datapotOps.length;
  const pills = [];
  if (created) pills.push(`<span class="sync-count-pill created">+${created}</span>`);
  if (updated) pills.push(`<span class="sync-count-pill updated">~${updated}</span>`);
  if (deleted) pills.push(`<span class="sync-count-pill deleted">-${deleted}</span>`);
  if (dpCount) pills.push(`<span class="sync-count-pill dp">DP ${dpCount}</span>`);
  pills.push(`<span class="sync-count-pill">total ${total}</span>`);

  const groups = [];
  if (records.created.length) {
    groups.push(`
      <div class="sync-grp">
        <h4>${escapeHtml(tt('relation.sync.records_created', 'Records created'))} (${records.created.length})</h4>
        <ul class="sync-list">${records.created.map(c => `<li>op#${escapeHtml(String(c.localOpId))} + lid=${escapeHtml(String(c.localId))} ${escapeHtml(JSON.stringify(c.record))} <small>${escapeHtml(c.atime || '')}</small></li>`).join('')}</ul>
      </div>`);
  }
  if (records.updated.length) {
    groups.push(`
      <div class="sync-grp">
        <h4>${escapeHtml(tt('relation.sync.records_updated', 'Records updated'))} (${records.updated.length})</h4>
        <ul class="sync-list">${records.updated.map(u => `<li>op#${escapeHtml(String(u.localOpId))} ~ id=${escapeHtml(String(u.recordId))} ${escapeHtml(JSON.stringify(u.record))} <small>${escapeHtml(u.atime || '')}</small></li>`).join('')}</ul>
      </div>`);
  }
  if (records.deleted.length) {
    groups.push(`
      <div class="sync-grp">
        <h4>${escapeHtml(tt('relation.sync.records_deleted', 'Records deleted'))} (${records.deleted.length})</h4>
        <ul class="sync-list">${records.deleted.map(d => `<li>op#${escapeHtml(String(d.localOpId))} - id=${escapeHtml(String(d.recordId))} <small>${escapeHtml(d.atime || '')}</small></li>`).join('')}</ul>
      </div>`);
  }
  Object.keys(dpByType).sort().forEach(type => {
    const ops = dpByType[type];
    groups.push(`
      <div class="sync-grp">
        <h4>${escapeHtml(tt('relation.sync.datapot_op', 'DataPot op'))}: <code>${escapeHtml(type)}</code> (${ops.length})</h4>
        <ul class="sync-list">${ops.map(op => `<li>op#${escapeHtml(String(op.id))} ${escapeHtml(JSON.stringify(op.datapot_ref))} ${escapeHtml(op.atime || '')}</li>`).join('')}</ul>
      </div>`);
  });

  const errBlock = error ? `<div class="sync-error" data-testid="sync-error-${escapeHtml(relName)}">${escapeHtml(error)}</div>` : '';

  const openClass = (_openSections.has(relName) || Boolean(error)) ? ' open' : '';
  return `
    <div class="sync-acc-item${openClass}" data-rel="${escapeHtml(relName)}" data-testid="sync-acc-${escapeHtml(relName)}">
      <div class="sync-acc-head">
        <span class="sync-acc-title"><span class="sync-acc-toggle"></span> ${escapeHtml(relName)}</span>
        <span class="sync-acc-counts">${pills.join('')}</span>
        <button class="sync-btn-primary sync-rel-btn" data-rel="${escapeHtml(relName)}" data-testid="button-sync-rel-${escapeHtml(relName)}">${escapeHtml(tt('relation.sync.sync_this', 'Sincronizar esta relation'))}</button>
      </div>
      <div class="sync-acc-body">
        ${errBlock}
        ${groups.join('') || `<p class="sync-empty">${escapeHtml(tt('relation.sync.no_pending_for_relation', 'No pending operations for this relation.'))}</p>`}
      </div>
    </div>`;
}

const _openSections = new Set();

function buildPanelHtml() {
  const all = computeAllPending().filter(e => e.total > 0 || Boolean(e.error));
  const liveNames = new Set(all.map(e => e.relName));
  for (const n of Array.from(_openSections)) {
    if (!liveNames.has(n)) _openSections.delete(n);
  }
  const total = all.reduce((s, e) => s + e.total, 0);
  const pendencias = `
    <div class="sync-pendencias">
      <h3>${escapeHtml(tt('relation.sync.pendencias_title', 'Pendências'))}</h3>
      <ul style="margin:0;padding-left:1.25rem">
        <li>${escapeHtml(tt('relation.sync.pendencia_datapot', 'Integrar a lógica do DataPot dentro das próprias Relations.'))}</li>
      </ul>
    </div>`;

  const body = all.length === 0
    ? `<div class="sync-empty" data-testid="sync-empty">${escapeHtml(tt('relation.sync.empty', 'No pending operations to synchronize.'))}</div>${pendencias}`
    : all.map(buildAccItemHtml).join('') + pendencias;

  return `
    <div class="sync-dialog" role="dialog" aria-modal="true">
      <div class="sync-header">
        <h2>${escapeHtml(tt('relation.sync.dialog_title', 'Sincronizar'))} <span class="sync-count-pill">${total}</span></h2>
        <div class="sync-header-actions">
          <button class="sync-btn-primary" id="sync-all-btn" data-testid="button-sync-all" ${total === 0 ? 'disabled' : ''}>${escapeHtml(tt('relation.sync.sync_all', 'Sincronizar tudo'))}</button>
          <button class="sync-btn-secondary" id="sync-close-btn" data-testid="button-sync-close">${escapeHtml(tt('relation.common.close', 'Close'))}</button>
        </div>
      </div>
      <div class="sync-body">${body}</div>
    </div>`;
}

let _overlayEl = null;

function renderPanel() {
  if (!_overlayEl) return;
  _overlayEl.innerHTML = buildPanelHtml();
  wirePanelEvents();
}

function wirePanelEvents() {
  if (!_overlayEl) return;
  _overlayEl.querySelectorAll('.sync-acc-head').forEach(h => {
    h.addEventListener('click', (e) => {
      if (e.target.closest('.sync-rel-btn')) return;
      const item = h.parentElement;
      const relName = item.dataset.rel;
      const nowOpen = item.classList.toggle('open');
      if (relName) {
        if (nowOpen) _openSections.add(relName);
        else _openSections.delete(relName);
      }
    });
  });
  const closeBtn = _overlayEl.querySelector('#sync-close-btn');
  closeBtn?.addEventListener('click', closePanel);
  _overlayEl.addEventListener('click', (e) => { if (e.target === _overlayEl) closePanel(); });

  _overlayEl.querySelector('#sync-all-btn')?.addEventListener('click', async () => {
    await syncAll();
    renderPanel();
    refreshBadge();
  });
  _overlayEl.querySelectorAll('.sync-rel-btn').forEach(b => {
    b.addEventListener('click', async (e) => {
      e.stopPropagation();
      const rel = b.dataset.rel;
      await syncRelationByName(rel);
      renderPanel();
      refreshBadge();
    });
  });
}

function openPanel() {
  injectStyles();
  if (_overlayEl) { renderPanel(); return; }
  _overlayEl = document.createElement('div');
  _overlayEl.id = PANEL_ID;
  _overlayEl.dataset.testid = 'dialog-sync';
  document.body.appendChild(_overlayEl);
  renderPanel();
  document.addEventListener('keydown', escClose);
}

function closePanel() {
  if (_overlayEl) {
    _overlayEl.remove();
    _overlayEl = null;
  }
  _openSections.clear();
  document.removeEventListener('keydown', escClose);
}

function escClose(e) {
  if (e.key === 'Escape') closePanel();
}

function buildPayload(entry) {
  const records = { created: [], updated: [], deleted: [] };
  for (const op of entry.queue) {
    const clientOpId = buildClientOpId(entry.relName, op.localOpId);
    if (op.kind === 'create') records.created.push({ clientOpId, localId: op.localId, record: op.record });
    else if (op.kind === 'update') records.updated.push({ clientOpId, id: op.recordId, record: op.record });
    else if (op.kind === 'delete') records.deleted.push({ clientOpId, id: op.recordId });
  }
  return {
    records,
    datapot: { all: entry.datapotOps }
  };
}

function snapshotRecordOps(records) {
  try {
    return JSON.parse(JSON.stringify(records));
  } catch (e) {
    return records;
  }
}

async function syncRelationByName(relName) {
  const all = computeAllPending();
  const entry = all.find(e => e.relName === relName);
  if (!entry || entry.total === 0) return;
  return syncEntry(entry);
}

async function syncEntry(entry) {
  const { relName, st, datapotOps } = entry;
  const payload = buildPayload(entry);
  const sentDpOpIds = (datapotOps || []).map(op => op.id);
  const sentRecordOps = snapshotRecordOps(payload.records);
  try {
    const resp = await fetch('/api/sync/relations/' + encodeURIComponent(relName) + '/ops', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error('HTTP ' + resp.status + ': ' + txt.slice(0, 200));
    }
    const data = await resp.json();
    if (!data || data.ok === false) {
      throw new Error((data && data.error) || 'Sync failed');
    }
    applyAcks(relName, st, data.recordAcks || {}, data.datapotAcks || [], sentDpOpIds, sentRecordOps);
  } catch (err) {
    setSyncError(relName, err.message || String(err));
  }
}

async function syncAll() {
  const all = computeAllPending().filter(e => e.total > 0);
  for (const entry of all) {
    // eslint-disable-next-line no-await-in-loop
    await syncEntry(entry);
  }
}

function recomputeAll() {
  for (const st of relationsRegistry) {
    if (st && st.relation) recomputeRelation(st);
  }
  refreshBadge();
  if (_overlayEl) renderPanel();
}

let _recomputeScheduled = false;
function scheduleRecompute() {
  if (_recomputeScheduled) return;
  _recomputeScheduled = true;
  setTimeout(() => { _recomputeScheduled = false; recomputeAll(); }, 250);
}

/**
 * Hook `relationsRegistry.push` so newly-registered relations are baselined
 * immediately at registration time (before any user interaction). This
 * guarantees pre-observation edits cannot be silently absorbed into the
 * baseline — the baseline is captured as the relation enters the registry.
 *
 * Pure additive: the registry remains a plain Array; only `.push` is wrapped.
 */
function installRegistryHook() {
  if (relationsRegistry.__syncHookInstalled) return;
  // Baseline anything already present at init time.
  relationsRegistry.forEach(st => { if (st && st.relation) recomputeRelation(st); });
  const origPush = relationsRegistry.push.bind(relationsRegistry);
  relationsRegistry.push = function (...items) {
    const r = origPush(...items);
    for (const st of items) {
      if (st && st.relation) {
        try { recomputeRelation(st); } catch (e) {}
      }
    }
    refreshBadge();
    return r;
  };
  Object.defineProperty(relationsRegistry, '__syncHookInstalled', { value: true });
}

/**
 * Public init — call once after the relation builder header exists.
 */
export function initSyncPanel() {
  injectStyles();
  ensureButton();
  installRegistryHook();
  refreshBadge();
  subscribePending(refreshBadge);

  // Event-driven recompute: any user input/change/click is a strong signal
  // that relation state may have just mutated. The op queue is idempotent
  // so triggering a recompute here is safe and cheap.
  ['input', 'change', 'click', 'keyup'].forEach(evt => {
    document.addEventListener(evt, scheduleRecompute, { capture: true, passive: true });
  });

  // Fallback periodic poll (covers programmatic mutations that fire no DOM
  // events, e.g. import/paste flows).
  setInterval(recomputeAll, 2000);

  window.addEventListener('languageChanged', () => {
    const btn = document.getElementById(BTN_ID);
    if (btn) btn.title = tt('relation.sync.button_title', 'Sincronizar');
    if (_overlayEl) renderPanel();
  });
}
