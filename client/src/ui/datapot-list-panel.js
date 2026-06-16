/**
 * @file datapot-list-panel.js — header "Datapots" button + modal panel.
 *
 * Lists every datapot of the open relations — a datapot is a (record,
 * attribute) pair that has at least one operation in the singleton op-log
 * registry (`getDatapotRegistry()`). Datapots are grouped into one accordion
 * section per relation (mirroring the Sincronizar panel). Each datapot row
 * surfaces its op-type counts and reuses the existing epistemic timeline
 * surface (`mountDatapotTimeline`) for its history.
 *
 * Read-only listing: this panel does not create `set`/`belief`/… ops — the
 * field-level surfaces (datapot-panel.js / datapot-inbox.js) own authoring.
 */

import { getDatapotRegistry } from './datapot-panel.js';
import { mountDatapotTimeline } from './datapot-timeline.js';
import { relationsRegistry } from '../core/state.js';
import {
  tt, escapeHtml, ensurePotButton, createPotPanel, dialogShell
} from './pot-panel-base.js';

const BTN_ID = 'datapots-btn';
const PANEL_ID = 'datapots-panel-overlay';

const _open = new Set();
let _entries = [];

/** Maps a registry relation key (uid or name) to a human-readable name. */
function relationNameMap() {
  const map = new Map();
  for (const st of relationsRegistry) {
    if (!st || !st.relation) continue;
    const name = st.relation.name || '';
    if (st.uid != null) map.set(st.uid, name || String(st.uid));
    if (name) map.set(name, name);
  }
  return map;
}

/** Groups a relation op-log into distinct datapots (record + attribute). */
function enumerateDatapots(log) {
  const map = new Map();
  if (!log || !Array.isArray(log.ops)) return [];
  for (const op of log.ops) {
    const ref = op.datapot_ref || {};
    if (ref.record == null || ref.attribute == null) continue;
    const key = String(ref.record) + '\u0000' + String(ref.attribute);
    let e = map.get(key);
    if (!e) {
      e = { record: ref.record, attribute: ref.attribute, ops: [], opTypes: {}, latestAtime: null };
      map.set(key, e);
    }
    e.ops.push(op);
    const ty = op.op_type || 'unknown';
    e.opTypes[ty] = (e.opTypes[ty] || 0) + 1;
    if (op.atime != null && (e.latestAtime == null || op.atime > e.latestAtime)) {
      e.latestAtime = op.atime;
    }
  }
  return Array.from(map.values());
}

/** Collects the per-relation datapot entries from the singleton registry. */
function collectEntries() {
  const registry = getDatapotRegistry();
  const names = relationNameMap();
  const out = [];
  if (!registry || !(registry.logs instanceof Map)) return out;
  for (const [relKey, log] of registry.logs) {
    const datapots = enumerateDatapots(log);
    if (datapots.length === 0) continue;
    out.push({
      relKey: String(relKey),
      relName: names.get(relKey) || String(relKey),
      log,
      datapots
    });
  }
  return out;
}

function buildDatapotRowHtml(relIdx, dpIdx, dp) {
  const opCount = dp.ops.length;
  const typePills = Object.keys(dp.opTypes).sort()
    .map((ty) => `<span class="pot-tag">${escapeHtml(ty)} ${dp.opTypes[ty]}</span>`)
    .join('');
  const latest = dp.latestAtime
    ? `<div class="pot-row-meta">${escapeHtml(tt('relation.datapots.latest', 'Latest'))}: ${escapeHtml(String(dp.latestAtime))}</div>`
    : '';
  const recordLabel = tt('relation.datapots.record', 'Record');
  return `
    <li class="pot-row" data-testid="datapot-item-${escapeHtml(String(relIdx))}-${escapeHtml(String(dpIdx))}">
      <div class="pot-row-main">
        <div class="pot-row-title">${escapeHtml(recordLabel)} #${escapeHtml(String(dp.record))} · ${escapeHtml(String(dp.attribute))}</div>
        <div class="pot-row-meta">${escapeHtml(tt('relation.datapots.operations', 'Operations'))}: ${opCount}</div>
        <div class="pot-acc-counts" style="margin-top:.25rem">${typePills}</div>
        ${latest}
        <div class="pot-detail" data-tl="${escapeHtml(String(relIdx))}-${escapeHtml(String(dpIdx))}"></div>
      </div>
    </li>`;
}

function buildSectionHtml(entry, relIdx) {
  const openClass = _open.has(entry.relKey) ? ' open' : '';
  const rows = entry.datapots
    .map((dp, dpIdx) => buildDatapotRowHtml(relIdx, dpIdx, dp))
    .join('');
  return `
    <div class="pot-acc-item${openClass}" data-rel-key="${escapeHtml(entry.relKey)}" data-rel-idx="${escapeHtml(String(relIdx))}" data-testid="datapot-section-${escapeHtml(String(relIdx))}">
      <div class="pot-acc-head">
        <span class="pot-acc-title"><span class="pot-acc-toggle"></span> ${escapeHtml(entry.relName)}</span>
        <span class="pot-acc-counts"><span class="pot-pill">${entry.datapots.length}</span></span>
      </div>
      <div class="pot-acc-body">
        <ul class="pot-list">${rows}</ul>
      </div>
    </div>`;
}

function render(overlay, ctl) {
  _entries = collectEntries();
  const liveKeys = new Set(_entries.map((e) => e.relKey));
  for (const k of Array.from(_open)) if (!liveKeys.has(k)) _open.delete(k);

  const total = _entries.reduce((s, e) => s + e.datapots.length, 0);
  const body = _entries.length === 0
    ? `<div class="pot-empty" data-testid="datapots-empty">${escapeHtml(tt('relation.datapots.empty', 'No datapots recorded yet. Datapots appear here once attributes with an active DataPot layer record operations.'))}</div>`
    : _entries.map((e, i) => buildSectionHtml(e, i)).join('');

  overlay.innerHTML = dialogShell({
    title: tt('relation.datapots.dialog_title', 'Datapots'),
    count: total,
    body,
    closeTestid: 'button-datapots-close'
  });

  // Accordion toggles.
  overlay.querySelectorAll('.pot-acc-head').forEach((h) => {
    h.addEventListener('click', () => {
      const item = h.parentElement;
      const key = item.dataset.relKey;
      const nowOpen = item.classList.toggle('open');
      if (key) { if (nowOpen) _open.add(key); else _open.delete(key); }
    });
  });

  // Mount the existing timeline surface into each datapot detail slot.
  _entries.forEach((entry, relIdx) => {
    entry.datapots.forEach((dp, dpIdx) => {
      const host = overlay.querySelector(`[data-tl="${relIdx}-${dpIdx}"]`);
      if (!host) return;
      try {
        const section = mountDatapotTimeline({
          log: entry.log,
          record: dp.record,
          attribute: dp.attribute,
          displayName: String(dp.attribute)
        });
        host.appendChild(section);
      } catch (e) { /* timeline mount is best-effort */ }
    });
  });
}

const _panel = createPotPanel({ panelId: PANEL_ID, testid: 'dialog-datapots', render });

/** Public init — call once after the Relation Builder header exists. */
export function initDatapotsPanel() {
  ensurePotButton({
    btnId: BTN_ID,
    icon: '\uD83D\uDDC3\uFE0F',
    i18nKey: 'relation.datapots.button_title',
    fallback: 'Datapots',
    testid: 'button-datapots',
    onClick: _panel.open
  });
  if (typeof window !== 'undefined') {
    window.addEventListener('languageChanged', () => {
      const btn = document.getElementById(BTN_ID);
      if (btn) {
        const label = tt('relation.datapots.button_title', 'Datapots');
        btn.title = label;
        btn.setAttribute('aria-label', label);
      }
      if (_panel.isOpen()) _panel.render();
    });
  }
}
