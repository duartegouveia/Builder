/**
 * @file actionpot-panel.js — header "Actionpots" button + modal panel.
 *
 * Lists the registered actionpot definitions and their concrete instances,
 * showing each instance's lifecycle state (created → collecting_params → ready
 * → running → done, plus pooled / deferred / cancelled) with state-coherent
 * actions (run / demand result / cancel).
 *
 * Introduces the process-wide singleton actionpot registry the panel reads
 * (`getActionpotRegistry()`), mirroring `getDatapotRegistry()`. Creating new
 * actionpot definitions is out of scope — nothing registers actionpots at
 * runtime yet, so the panel shows an empty state until something does.
 */

import {
  createActionpotRegistry,
  instancesForActionpot,
  runInstance,
  demandResult,
  cancelInstance,
  getResults,
  INSTANCE_STATES
} from '../data/actionpot.js';
import {
  tt, escapeHtml, ensurePotButton, createPotPanel, dialogShell
} from './pot-panel-base.js';

const BTN_ID = 'actionpots-btn';
const PANEL_ID = 'actionpots-panel-overlay';

let _registry = null;

/** Returns the process-wide actionpot registry, creating it on first access. */
export function getActionpotRegistry() {
  if (!_registry) _registry = createActionpotRegistry();
  return _registry;
}

const _open = new Set();

/** Full i18n keys per lifecycle state (literal map keeps the i18n guard happy). */
const STATE_LABEL_KEYS = {
  created: 'relation.actionpot.state_created',
  collecting_params: 'relation.actionpot.state_collecting_params',
  ready: 'relation.actionpot.state_ready',
  pooled: 'relation.actionpot.state_pooled',
  deferred: 'relation.actionpot.state_deferred',
  running: 'relation.actionpot.state_running',
  done: 'relation.actionpot.state_done',
  cancelled: 'relation.actionpot.state_cancelled'
};

const STATE_FALLBACK = {
  created: 'Created',
  collecting_params: 'Collecting params',
  ready: 'Ready',
  pooled: 'Pooled',
  deferred: 'Deferred',
  running: 'Running',
  done: 'Done',
  cancelled: 'Cancelled'
};

function stateLabel(state) {
  return tt(STATE_LABEL_KEYS[state] || '', STATE_FALLBACK[state] || state);
}

const TERMINAL_STATES = new Set([INSTANCE_STATES.DONE, INSTANCE_STATES.CANCELLED]);

/** Snapshot of all definitions and their instances from the singleton registry. */
function collectEntries() {
  const registry = getActionpotRegistry();
  const out = [];
  if (!registry || !(registry.actionpots instanceof Map)) return out;
  for (const [id, def] of registry.actionpots) {
    out.push({ id, def, instances: instancesForActionpot(registry, id) });
  }
  return out;
}

function buildInstanceRowHtml(inst) {
  const state = inst.state;
  const stateClass = ` state-${escapeHtml(state)}`;
  const resultCount = getResults(inst).length;
  const actions = [];
  if (state === INSTANCE_STATES.READY || state === INSTANCE_STATES.POOLED || state === INSTANCE_STATES.DEFERRED) {
    actions.push(`<button class="pot-btn-primary" data-act="run" data-inst="${escapeHtml(String(inst.id))}" data-testid="button-actionpot-run-${escapeHtml(String(inst.id))}">${escapeHtml(tt('relation.actionpot.action_run', 'Run'))}</button>`);
    actions.push(`<button class="pot-btn-secondary" data-act="demand" data-inst="${escapeHtml(String(inst.id))}" data-testid="button-actionpot-demand-${escapeHtml(String(inst.id))}">${escapeHtml(tt('relation.actionpot.action_demand', 'Demand result'))}</button>`);
  }
  if (!TERMINAL_STATES.has(state)) {
    actions.push(`<button class="pot-btn-secondary" data-act="cancel" data-inst="${escapeHtml(String(inst.id))}" data-testid="button-actionpot-cancel-${escapeHtml(String(inst.id))}">${escapeHtml(tt('relation.actionpot.action_cancel', 'Cancel'))}</button>`);
  }
  const demanded = inst.demanded
    ? ` · ${escapeHtml(tt('relation.actionpot.demanded', 'demanded'))}` : '';
  return `
    <li class="pot-row" data-testid="actionpot-instance-${escapeHtml(String(inst.id))}">
      <div class="pot-row-main">
        <div class="pot-row-title">${escapeHtml(tt('relation.actionpot.instance', 'Instance'))} #${escapeHtml(String(inst.id))}</div>
        <div class="pot-row-meta">${escapeHtml(tt('relation.actionpot.results', 'Results'))}: ${resultCount}${demanded}</div>
      </div>
      <div class="pot-row-actions">
        <span class="pot-tag${stateClass}" data-testid="actionpot-state-${escapeHtml(String(inst.id))}">${escapeHtml(stateLabel(state))}</span>
        ${actions.join('')}
      </div>
    </li>`;
}

function buildSectionHtml(entry, idx) {
  const def = entry.def;
  const openKey = String(entry.id);
  const openClass = _open.has(openKey) ? ' open' : '';
  const desc = def.description
    ? `<div class="pot-row-meta" style="margin:.25rem 0 .5rem">${escapeHtml(def.description)}</div>` : '';
  const paramCount = Array.isArray(def.params) ? def.params.length : 0;
  const reqCount = Array.isArray(def.params) ? def.params.filter((p) => p && p.required).length : 0;
  const meta = `<span class="pot-tag">${escapeHtml(tt('relation.actionpot.params', 'Params'))}: ${paramCount} (${reqCount} ${escapeHtml(tt('relation.actionpot.required', 'required'))})</span>`
    + `<span class="pot-tag">${escapeHtml(tt('relation.actionpot.default_mode', 'Default mode'))}: ${escapeHtml(String(def.defaultMode || ''))}</span>`;
  const instBody = entry.instances.length === 0
    ? `<p class="pot-empty" style="padding:1rem">${escapeHtml(tt('relation.actionpot.no_instances', 'No instances yet.'))}</p>`
    : `<ul class="pot-list">${entry.instances.map(buildInstanceRowHtml).join('')}</ul>`;
  return `
    <div class="pot-acc-item${openClass}" data-ap-key="${escapeHtml(openKey)}" data-testid="actionpot-section-${escapeHtml(String(idx))}">
      <div class="pot-acc-head">
        <span class="pot-acc-title"><span class="pot-acc-toggle"></span> ${escapeHtml(def.name || ('#' + entry.id))}</span>
        <span class="pot-acc-counts"><span class="pot-pill">${entry.instances.length}</span></span>
      </div>
      <div class="pot-acc-body">
        ${desc}
        <div class="pot-acc-counts" style="margin-bottom:.5rem">${meta}</div>
        <div class="pot-section-title">${escapeHtml(tt('relation.actionpot.instances', 'Instances'))}</div>
        ${instBody}
      </div>
    </div>`;
}

function render(overlay, ctl) {
  const entries = collectEntries();
  const liveKeys = new Set(entries.map((e) => String(e.id)));
  for (const k of Array.from(_open)) if (!liveKeys.has(k)) _open.delete(k);

  const body = entries.length === 0
    ? `<div class="pot-empty" data-testid="actionpots-empty">${escapeHtml(tt('relation.actionpot.empty', 'No actionpots registered yet. Registered actionpots and their instances will appear here.'))}</div>`
    : entries.map((e, i) => buildSectionHtml(e, i)).join('');

  overlay.innerHTML = dialogShell({
    title: tt('relation.actionpot.dialog_title', 'Actionpots'),
    count: entries.length,
    body,
    closeTestid: 'button-actionpots-close'
  });

  overlay.querySelectorAll('.pot-acc-head').forEach((h) => {
    h.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      const item = h.parentElement;
      const key = item.dataset.apKey;
      const nowOpen = item.classList.toggle('open');
      if (key) { if (nowOpen) _open.add(key); else _open.delete(key); }
    });
  });

  overlay.querySelectorAll('button[data-act]').forEach((b) => {
    b.addEventListener('click', async (e) => {
      e.stopPropagation();
      const registry = getActionpotRegistry();
      const instId = Number(b.dataset.inst);
      const act = b.dataset.act;
      try {
        if (act === 'run') await runInstance(registry, instId);
        else if (act === 'demand') await demandResult(registry, instId);
        else if (act === 'cancel') {
          const inst = registry.instances.get(instId);
          if (inst) cancelInstance(inst);
        }
      } catch (err) { /* state-machine guard errors are non-fatal here */ }
      ctl.render();
    });
  });
}

const _panel = createPotPanel({ panelId: PANEL_ID, testid: 'dialog-actionpots', render });

/** Public init — call once after the Relation Builder header exists. */
export function initActionpotsPanel() {
  ensurePotButton({
    btnId: BTN_ID,
    icon: '\u26A1',
    i18nKey: 'relation.actionpot.button_title',
    fallback: 'Actionpots',
    testid: 'button-actionpots',
    onClick: _panel.open
  });
  if (typeof window !== 'undefined') {
    window.addEventListener('languageChanged', () => {
      const btn = document.getElementById(BTN_ID);
      if (btn) {
        const label = tt('relation.actionpot.button_title', 'Actionpots');
        btn.title = label;
        btn.setAttribute('aria-label', label);
      }
      if (_panel.isOpen()) _panel.render();
    });
  }
}
