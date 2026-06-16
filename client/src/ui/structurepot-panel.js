/**
 * @file structurepot-panel.js — header "Structurepots" button + modal panel.
 *
 * Lists the registered structurepots (sets + dimensions) and lets the user open
 * the existing graph view for each one, including its temporal "film" (play /
 * as-of slider) via `mountStructurepotView`.
 *
 * Introduces the process-wide singleton structurepot registry the panel reads
 * (`getStructurepotRegistry()`), mirroring `getDatapotRegistry()`. Creating new
 * structurepots is out of scope — nothing registers them at runtime yet, so the
 * panel shows an empty state until something does.
 */

import {
  createStructurepotRegistry,
  readEdges
} from '../data/structurepot.js';
import { mountStructurepotView } from '../views/structurepot-view.js';
import { relationsRegistry } from '../core/state.js';
import {
  tt, escapeHtml, ensurePotButton, createPotPanel, dialogShell
} from './pot-panel-base.js';

const BTN_ID = 'structurepots-btn';
const PANEL_ID = 'structurepots-panel-overlay';

let _registry = null;

/** Returns the process-wide structurepot registry, creating it on first access. */
export function getStructurepotRegistry() {
  if (!_registry) _registry = createStructurepotRegistry();
  return _registry;
}

const _open = new Set();
let _activeView = null; // controller returned by mountStructurepotView (has destroy()).

function destroyActiveView() {
  if (_activeView && typeof _activeView.destroy === 'function') {
    try { _activeView.destroy(); } catch (e) { /* ignore */ }
  }
  _activeView = null;
}

/** Resolves a dimension repository reference to a `{columns, items}` relation. */
function resolveRepoRelation(repoRef) {
  if (repoRef == null) return null;
  if (typeof repoRef === 'object' && repoRef.columns && Array.isArray(repoRef.items)) {
    return repoRef;
  }
  const wanted = String(repoRef);
  for (const st of relationsRegistry) {
    if (!st || !st.relation) continue;
    const rel = st.relation;
    if (rel.name === wanted || String(st.uid) === wanted) {
      if (rel.columns && Array.isArray(rel.items)) return rel;
    }
  }
  return null;
}

/** Gathers concrete edges across all of a structurepot's bound dimensions. */
function gatherEdges(sp) {
  const out = [];
  const dims = (sp && Array.isArray(sp.dimensions)) ? sp.dimensions : [];
  for (const dim of dims) {
    if (!dim || !dim.repository) continue;
    const repoRelation = resolveRepoRelation(dim.repository.repository);
    if (!repoRelation) continue;
    try {
      out.push(...readEdges(dim, repoRelation));
    } catch (e) { /* skip dimensions whose repo cannot be read */ }
  }
  return out;
}

/** Snapshot of all registered structurepots from the singleton registry. */
function collectEntries() {
  const registry = getStructurepotRegistry();
  const out = [];
  if (!registry || !(registry.structurepots instanceof Map)) return out;
  for (const [id, sp] of registry.structurepots) {
    out.push({ id, sp });
  }
  return out;
}

function buildSectionHtml(entry, idx) {
  const sp = entry.sp;
  const openKey = String(entry.id);
  const openClass = _open.has(openKey) ? ' open' : '';
  const setCount = Array.isArray(sp.sets) ? sp.sets.length : 0;
  const dimCount = Array.isArray(sp.dimensions) ? sp.dimensions.length : 0;
  const desc = sp.description
    ? `<div class="pot-row-meta" style="margin:.25rem 0 .5rem">${escapeHtml(sp.description)}</div>` : '';
  const meta = `<span class="pot-tag">${escapeHtml(tt('relation.structurepot.sets', 'Sets'))}: ${setCount}</span>`
    + `<span class="pot-tag">${escapeHtml(tt('relation.structurepot.dimensions', 'Dimensions'))}: ${dimCount}</span>`;
  return `
    <div class="pot-acc-item${openClass}" data-sp-key="${escapeHtml(openKey)}" data-testid="structurepot-section-${escapeHtml(String(idx))}">
      <div class="pot-acc-head">
        <span class="pot-acc-title"><span class="pot-acc-toggle"></span> ${escapeHtml(sp.name || ('#' + entry.id))}</span>
        <span class="pot-acc-counts">
          ${meta}
          <button class="pot-btn-primary" data-act="graph" data-sp="${escapeHtml(openKey)}" data-testid="button-structurepot-view-${escapeHtml(openKey)}">${escapeHtml(tt('relation.structurepot.view_graph', 'View graph'))}</button>
        </span>
      </div>
      <div class="pot-acc-body">
        ${desc}
        <div class="pot-acc-counts" style="margin-bottom:.5rem">${meta}</div>
        <div class="pot-graph-host" data-graph="${escapeHtml(openKey)}"></div>
      </div>
    </div>`;
}

function render(overlay, ctl) {
  destroyActiveView();
  const entries = collectEntries();
  const liveKeys = new Set(entries.map((e) => String(e.id)));
  for (const k of Array.from(_open)) if (!liveKeys.has(k)) _open.delete(k);

  const body = entries.length === 0
    ? `<div class="pot-empty" data-testid="structurepots-empty">${escapeHtml(tt('relation.structurepot.empty', 'No structurepots registered yet. Registered structurepots and their graphs will appear here.'))}</div>`
    : entries.map((e, i) => buildSectionHtml(e, i)).join('');

  overlay.innerHTML = dialogShell({
    title: tt('relation.structurepot.dialog_title', 'Structurepots'),
    count: entries.length,
    body,
    closeTestid: 'button-structurepots-close'
  });

  const byId = new Map(entries.map((e) => [String(e.id), e.sp]));

  function mountGraph(spKey) {
    const host = overlay.querySelector(`[data-graph="${spKey}"]`);
    const sp = byId.get(spKey);
    if (!host || !sp) return;
    destroyActiveView();
    host.innerHTML = '';
    try {
      _activeView = mountStructurepotView(host, sp, gatherEdges(sp), { width: 760, height: 460 });
    } catch (e) { /* mount is best-effort (e.g. no 2D context) */ }
  }

  overlay.querySelectorAll('.pot-acc-head').forEach((h) => {
    h.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      const item = h.parentElement;
      const key = item.dataset.spKey;
      const nowOpen = item.classList.toggle('open');
      if (key) {
        if (nowOpen) { _open.add(key); mountGraph(key); }
        else { _open.delete(key); destroyActiveView(); }
      }
    });
  });

  overlay.querySelectorAll('button[data-act="graph"]').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const key = b.dataset.sp;
      const item = overlay.querySelector(`.pot-acc-item[data-sp-key="${key}"]`);
      if (item && !item.classList.contains('open')) {
        item.classList.add('open');
        _open.add(key);
      }
      mountGraph(key);
    });
  });

  // Re-mount graphs for sections left open across a re-render.
  for (const key of _open) mountGraph(key);
}

const _panel = createPotPanel({
  panelId: PANEL_ID,
  testid: 'dialog-structurepots',
  render,
  onClose: destroyActiveView
});

/** Public init — call once after the Relation Builder header exists. */
export function initStructurepotsPanel() {
  ensurePotButton({
    btnId: BTN_ID,
    icon: '\uD83D\uDD78\uFE0F',
    i18nKey: 'relation.structurepot.button_title',
    fallback: 'Structurepots',
    testid: 'button-structurepots',
    onClick: _panel.open
  });
  if (typeof window !== 'undefined') {
    window.addEventListener('languageChanged', () => {
      const btn = document.getElementById(BTN_ID);
      if (btn) {
        const label = tt('relation.structurepot.button_title', 'Structurepots');
        btn.title = label;
        btn.setAttribute('aria-label', label);
      }
      if (_panel.isOpen()) _panel.render();
    });
  }
}
