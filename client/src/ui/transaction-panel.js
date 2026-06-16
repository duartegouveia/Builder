/**
 * @file transaction-panel.js — header "Transactions" button + modal panel.
 *
 * Sits alongside the Datapots / Actionpots / Structurepots panels as the next
 * layer in the "pot" series. Reuses the shared scaffolding in
 * `pot-panel-base.js` (button injector, overlay lifecycle, `.pot-*` styles).
 *
 * No transaction engine exists yet, so the panel reads a process-wide
 * in-memory registry (`getTransactionRegistry()`) and shows an empty state
 * until something registers transactions — exactly like the Actionpots and
 * Structurepots panels behave before anything is registered.
 */

import {
  tt, escapeHtml, ensurePotButton, createPotPanel, dialogShell
} from './pot-panel-base.js';

const BTN_ID = 'transactions-btn';
const PANEL_ID = 'transactions-panel-overlay';

let _registry = null;

/**
 * Returns the process-wide transaction registry, creating it on first access.
 * Mirrors `getDatapotRegistry()` / `getActionpotRegistry()`. The shape is a
 * `{ transactions: Map<id, transaction> }` so a future engine can populate it
 * and the panel will list its entries without further changes.
 */
export function getTransactionRegistry() {
  if (!_registry) _registry = { transactions: new Map() };
  return _registry;
}

const _open = new Set();

/** Snapshot of all registered transactions from the singleton registry. */
function collectEntries() {
  const registry = getTransactionRegistry();
  const out = [];
  if (!registry || !(registry.transactions instanceof Map)) return out;
  for (const [id, tx] of registry.transactions) {
    out.push({ id, tx });
  }
  return out;
}

function buildSectionHtml(entry, idx) {
  const tx = entry.tx || {};
  const openKey = String(entry.id);
  const openClass = _open.has(openKey) ? ' open' : '';
  const desc = tx.description
    ? `<div class="pot-row-meta" style="margin:.25rem 0 .5rem">${escapeHtml(tx.description)}</div>` : '';
  const opCount = Array.isArray(tx.operations) ? tx.operations.length : 0;
  const status = tx.status
    ? `<span class="pot-tag">${escapeHtml(tt('relation.transaction.status', 'Status'))}: ${escapeHtml(String(tx.status))}</span>` : '';
  const meta = `<span class="pot-tag">${escapeHtml(tt('relation.transaction.operations', 'Operations'))}: ${opCount}</span>${status}`;
  return `
    <div class="pot-acc-item${openClass}" data-tx-key="${escapeHtml(openKey)}" data-testid="transaction-section-${escapeHtml(String(idx))}">
      <div class="pot-acc-head">
        <span class="pot-acc-title"><span class="pot-acc-toggle"></span> ${escapeHtml(tx.name || ('#' + entry.id))}</span>
        <span class="pot-acc-counts">${meta}</span>
      </div>
      <div class="pot-acc-body">
        ${desc}
        <div class="pot-acc-counts">${meta}</div>
      </div>
    </div>`;
}

function render(overlay, ctl) {
  const entries = collectEntries();
  const liveKeys = new Set(entries.map((e) => String(e.id)));
  for (const k of Array.from(_open)) if (!liveKeys.has(k)) _open.delete(k);

  const body = entries.length === 0
    ? `<div class="pot-empty" data-testid="transactions-empty">${escapeHtml(tt('relation.transaction.empty', 'No transactions registered yet. Registered transactions will appear here.'))}</div>`
    : entries.map((e, i) => buildSectionHtml(e, i)).join('');

  overlay.innerHTML = dialogShell({
    title: tt('relation.transaction.dialog_title', 'Transactions'),
    count: entries.length,
    body,
    closeTestid: 'button-transactions-close'
  });

  overlay.querySelectorAll('.pot-acc-head').forEach((h) => {
    h.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      const item = h.parentElement;
      const key = item.dataset.txKey;
      const nowOpen = item.classList.toggle('open');
      if (key) { if (nowOpen) _open.add(key); else _open.delete(key); }
    });
  });
}

const _panel = createPotPanel({ panelId: PANEL_ID, testid: 'dialog-transactions', render });

/** Public init — call once after the Relation Builder header exists. */
export function initTransactionsPanel() {
  ensurePotButton({
    btnId: BTN_ID,
    icon: '\uD83E\uDDFE',
    i18nKey: 'relation.transaction.button_title',
    fallback: 'Transactions',
    testid: 'button-transactions',
    onClick: _panel.open
  });
  if (typeof window !== 'undefined') {
    window.addEventListener('languageChanged', () => {
      const btn = document.getElementById(BTN_ID);
      if (btn) {
        const label = tt('relation.transaction.button_title', 'Transactions');
        btn.title = label;
        btn.setAttribute('aria-label', label);
      }
      if (_panel.isOpen()) _panel.render();
    });
  }
}
