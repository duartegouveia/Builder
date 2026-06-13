/**
 * @file datapot-inbox.js — Pending-approvals inbox (DataPot slice 10).
 *
 * Self-contained module that mirrors the `sync-panel.js` header-panel
 * pattern:
 *   1. Inserts a "Pendências sociais" button next to the Sincronizar button
 *      in the Relation Builder header, carrying a count badge of how many
 *      subjective ops are waiting for the *current user's* accept/reject.
 *   2. Opens a modal panel listing, grouped per relation (so it is both a
 *      per-relation and a whole-application view), every `set` / `belief` /
 *      `justified` op where the current user is an `actors_saying` member
 *      whose decision is still `pending`.
 *   3. For each entry it shows the relation/entity, the record (with a link
 *      that opens that record's edit form), the attribute, op type and the
 *      proposed value/text, the decision tally against `approval_threshold`,
 *      plus the value history (time_blocks), the recorded beliefs and the
 *      justification tree of the datapot.
 *   4. Inline `accept` / `reject` buttons call `acceptOp` / `rejectOp` and
 *      re-render; when the threshold is met the op becomes `valid` and
 *      starts affecting `get` / `getTimeBlocks` (the history section reflects
 *      this on the next render).
 *   5. Inline forms let the user attach a `belief` (truth/falsehood) — only
 *      when the target is a `set` op and the attribute enables fuzzy belief —
 *      or a `justified` (free text) — when the attribute enables
 *      justification — directly from the list.
 *
 * The op logs live in the shared in-memory registry owned by
 * `datapot-panel.js`; this module never persists anything (sync is slice 12).
 */

import {
  OP_TYPES,
  computeDecisions,
  acceptOp,
  rejectOp,
  beliefOp,
  justifiedOp,
  getTimeBlocks,
  getValidBeliefsByParent,
  getJustificationSubtree
} from '../data/datapot.js';
import { getRelationDatapotLog } from './datapot-panel.js';
import { relationsRegistry } from '../core/state.js';
import { showRowEditDialog } from './row-operations.js';
import { getRowId } from '../core/utils.js';

const PANEL_ID = 'datapot-inbox-overlay';
const BTN_ID = 'datapot-inbox-btn';

/** Translation shortcut with fallback — delegates to global `window.t`. */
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

/** Returns the active user used as the deciding actor. */
function currentUser() {
  if (typeof window !== 'undefined' && window.currentUser) return window.currentUser;
  return 'DuarteGouveia';
}

/** Renders an arbitrary cell value into a short, human-readable string. */
function valueToText(v) {
  if (v == null) return '∅';
  if (typeof v === 'object') {
    try { return JSON.stringify(v); } catch (_) { return String(v); }
  }
  return String(v);
}

/** Renders a btime endpoint (ISO string or null) for the history view. */
function endpointToText(t, isSince) {
  if (t == null) return isSince ? '-∞' : '+∞';
  return t;
}

/**
 * Resolves the attribute config object for a given attribute name within a
 * relation state, or `null` if not found.
 *
 * @param {Object} st
 * @param {string} attribute
 * @returns {(Object|null)}
 */
function attForName(st, attribute) {
  if (!st || !Array.isArray(st.columnNames)) return null;
  const idx = st.columnNames.indexOf(attribute);
  if (idx < 0) return null;
  const att = st.columnAtts ? st.columnAtts[idx] : null;
  return att && typeof att === 'object' ? att : null;
}

/** Resolves the display (full) name of an attribute. */
function attDisplayName(st, attribute) {
  if (!st || !Array.isArray(st.columnNames)) return attribute;
  const idx = st.columnNames.indexOf(attribute);
  if (idx < 0) return attribute;
  if (typeof window !== 'undefined' && typeof window.getAttFullName === 'function') {
    try { return window.getAttFullName(st, idx) || attribute; } catch (_) {}
  }
  return st.columnNames[idx] || attribute;
}

/**
 * Finds the row index of a record within a relation by its id, or -1.
 *
 * @param {Object} st
 * @param {(string|number)} recordId
 * @returns {number}
 */
function rowIdxForRecord(st, recordId) {
  if (!st || !st.relation || !Array.isArray(st.relation.items)) return -1;
  for (let i = 0; i < st.relation.items.length; i++) {
    if (String(getRowId(st, st.relation.items[i])) === String(recordId)) return i;
  }
  return -1;
}

/**
 * Builds a short human label for a record: prefers a name/title/label column,
 * else the first non-id column value, else the raw id.
 *
 * @param {Object} st
 * @param {number} rowIdx
 * @param {(string|number)} recordId
 * @returns {string}
 */
function recordLabel(st, rowIdx, recordId) {
  if (rowIdx < 0 || !st || !st.relation) return '#' + recordId;
  const row = st.relation.items[rowIdx];
  if (!row || !Array.isArray(st.columnNames)) return '#' + recordId;
  let labelIdx = -1;
  for (let i = 0; i < st.columnNames.length; i++) {
    if (/name|title|label|nome|titulo/i.test(st.columnNames[i]) &&
        st.columnTypes && st.columnTypes[i] !== 'id') { labelIdx = i; break; }
  }
  if (labelIdx < 0) {
    for (let i = 0; i < st.columnNames.length; i++) {
      if (st.columnTypes && st.columnTypes[i] === 'id') continue;
      if (row[i] != null && row[i] !== '') { labelIdx = i; break; }
    }
  }
  const base = '#' + recordId;
  if (labelIdx < 0) return base;
  const txt = valueToText(row[labelIdx]);
  return txt && txt !== '∅' ? base + ' · ' + txt : base;
}

/**
 * Walks every open relation and collects the ops that are waiting on the
 * current user's accept/reject (the user is an `actors_saying` member whose
 * decision is still `pending`). Logs shared by multiple open instances are
 * visited once.
 *
 * @returns {Array<Object>} Inbox items grouped-friendly entries.
 */
export function collectInboxItems() {
  const me = currentUser();
  const seenLogs = new Set();
  const items = [];
  for (const st of relationsRegistry) {
    if (!st || !st.relation) continue;
    const log = getRelationDatapotLog(st);
    if (!log || seenLogs.has(log)) continue;
    seenLogs.add(log);
    const relName = (st.relation && st.relation.name) || st.uid || 'relation';
    for (const op of log.ops) {
      if (op.op_type !== OP_TYPES.SET &&
          op.op_type !== OP_TYPES.BELIEF &&
          op.op_type !== OP_TYPES.JUSTIFIED) continue;
      if (!Array.isArray(op.actors_saying) || op.actors_saying.length === 0) continue;
      const info = computeDecisions(log, op.id);
      if (info.decisions[me] !== 'pending') continue;
      const recordId = op.datapot_ref.record;
      const attribute = op.datapot_ref.attribute;
      const rowIdx = rowIdxForRecord(st, recordId);
      items.push({
        st,
        log,
        op,
        relName,
        recordId,
        attribute,
        rowIdx,
        recordLabel: recordLabel(st, rowIdx, recordId),
        attDisplay: attDisplayName(st, attribute),
        decisions: info
      });
    }
  }
  return items;
}

/** Total number of inbox items waiting on the current user. */
export function getInboxCount() {
  try { return collectInboxItems().length; } catch (_) { return 0; }
}

const _subscribers = new Set();
let _pollHandle = null;
let _lastCount = -1;

function notify() {
  for (const fn of _subscribers) { try { fn(); } catch (_) {} }
}

/** Subscribe to inbox-count changes (used by the badge). */
export function subscribeInbox(fn) {
  if (typeof fn === 'function') _subscribers.add(fn);
  return () => _subscribers.delete(fn);
}

function injectStyles() {
  if (document.getElementById('datapot-inbox-styles')) return;
  const s = document.createElement('style');
  s.id = 'datapot-inbox-styles';
  s.textContent = `
#${BTN_ID}{position:relative;font-size:1.2rem;line-height:1}
#${BTN_ID} .dpi-badge{position:absolute;top:-4px;right:-4px;background:#7c3aed;color:#fff;font-size:.65rem;font-weight:700;border-radius:999px;min-width:16px;height:16px;padding:0 4px;display:inline-flex;align-items:center;justify-content:center;line-height:1}
#${BTN_ID} .dpi-badge[hidden]{display:none}
#${PANEL_ID}{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:flex-start;justify-content:center;padding:4vh 2vw;overflow-y:auto}
#${PANEL_ID} .dpi-dialog{background:var(--card,#fff);color:var(--foreground,#111);width:min(920px,96vw);max-height:92vh;border-radius:.5rem;box-shadow:0 10px 30px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden}
#${PANEL_ID} .dpi-header{display:flex;align-items:center;justify-content:space-between;padding:.75rem 1rem;border-bottom:1px solid var(--border,#e5e7eb)}
#${PANEL_ID} .dpi-header h2{margin:0;font-size:1.1rem;font-weight:600;display:flex;align-items:center;gap:.5rem}
#${PANEL_ID} .dpi-header-actions{display:flex;gap:.5rem;align-items:center}
#${PANEL_ID} .dpi-me{font-size:.8rem;color:var(--muted-foreground,#6b7280)}
#${PANEL_ID} .dpi-body{padding:.75rem 1rem;overflow-y:auto;flex:1}
#${PANEL_ID} .dpi-empty{padding:2rem;text-align:center;color:var(--muted-foreground,#6b7280)}
#${PANEL_ID} .dpi-rel{border:1px solid var(--border,#e5e7eb);border-radius:.375rem;margin-bottom:.75rem;background:var(--background,#fafafa)}
#${PANEL_ID} .dpi-rel-head{display:flex;align-items:center;gap:.5rem;padding:.5rem .75rem;font-weight:600;border-bottom:1px solid var(--border,#e5e7eb)}
#${PANEL_ID} .dpi-rel-count{font-size:.7rem;background:#ede9fe;color:#5b21b6;padding:.1rem .45rem;border-radius:999px}
#${PANEL_ID} .dpi-item{padding:.6rem .75rem;border-bottom:1px solid var(--border,#f3f4f6)}
#${PANEL_ID} .dpi-item:last-child{border-bottom:0}
#${PANEL_ID} .dpi-item-top{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem;margin-bottom:.35rem}
#${PANEL_ID} .dpi-optype{font-size:.7rem;font-weight:700;text-transform:uppercase;padding:.1rem .4rem;border-radius:.25rem;background:#e0e7ff;color:#3730a3}
#${PANEL_ID} .dpi-optype.belief{background:#cffafe;color:#155e75}
#${PANEL_ID} .dpi-optype.justified{background:#fef9c3;color:#854d0e}
#${PANEL_ID} .dpi-att{font-weight:600}
#${PANEL_ID} .dpi-record-link{background:transparent;border:0;color:#2563eb;cursor:pointer;text-decoration:underline;padding:0;font-size:.85rem}
#${PANEL_ID} .dpi-value{font-family:ui-monospace,Menlo,monospace;font-size:.82rem;background:var(--card,#fff);border:1px solid var(--border,#e5e7eb);border-radius:.25rem;padding:.25rem .5rem;margin:.25rem 0;word-break:break-word}
#${PANEL_ID} .dpi-decisions{font-size:.78rem;color:var(--muted-foreground,#374151);margin:.25rem 0}
#${PANEL_ID} .dpi-validity{font-weight:700}
#${PANEL_ID} .dpi-validity.valid{color:#166534}
#${PANEL_ID} .dpi-validity.invalid{color:#991b1b}
#${PANEL_ID} .dpi-validity.pending{color:#92400e}
#${PANEL_ID} .dpi-actions{display:flex;gap:.4rem;flex-wrap:wrap;margin-top:.4rem}
#${PANEL_ID} button.dpi-accept{background:#16a34a;color:#fff;border:0;border-radius:.25rem;padding:.3rem .7rem;font-size:.8rem;cursor:pointer}
#${PANEL_ID} button.dpi-reject{background:#dc2626;color:#fff;border:0;border-radius:.25rem;padding:.3rem .7rem;font-size:.8rem;cursor:pointer}
#${PANEL_ID} button.dpi-sub{background:transparent;border:1px solid var(--border,#cbd5e1);color:var(--foreground,#111);border-radius:.25rem;padding:.3rem .6rem;font-size:.78rem;cursor:pointer}
#${PANEL_ID} .dpi-sections{margin-top:.45rem;display:flex;flex-direction:column;gap:.3rem}
#${PANEL_ID} details.dpi-sec{border:1px solid var(--border,#e5e7eb);border-radius:.25rem;background:var(--card,#fff)}
#${PANEL_ID} details.dpi-sec>summary{cursor:pointer;padding:.3rem .5rem;font-size:.78rem;font-weight:600;color:var(--muted-foreground,#374151)}
#${PANEL_ID} .dpi-sec-body{padding:.3rem .6rem;font-size:.78rem}
#${PANEL_ID} .dpi-blocks{list-style:none;margin:0;padding:0;font-family:ui-monospace,Menlo,monospace;font-size:.76rem}
#${PANEL_ID} .dpi-blocks li{padding:.15rem 0;border-bottom:1px dashed var(--border,#f3f4f6)}
#${PANEL_ID} .dpi-tree{list-style:none;margin:0;padding:0}
#${PANEL_ID} .dpi-tree li{padding:.1rem 0}
#${PANEL_ID} .dpi-addforms{margin-top:.4rem;display:flex;flex-direction:column;gap:.3rem}
#${PANEL_ID} .dpi-addform{display:none;gap:.4rem;align-items:center;flex-wrap:wrap;background:var(--muted,#f3f4f6);padding:.4rem .5rem;border-radius:.25rem}
#${PANEL_ID} .dpi-addform.open{display:flex}
#${PANEL_ID} .dpi-addform input,#${PANEL_ID} .dpi-addform textarea{font-size:.8rem;padding:.2rem .35rem;border:1px solid var(--border,#cbd5e1);border-radius:.2rem}
#${PANEL_ID} .dpi-addform textarea{flex:1;min-width:220px;min-height:2.2rem}
#${PANEL_ID} .dpi-addform label{font-size:.76rem;display:flex;align-items:center;gap:.25rem}
#${PANEL_ID} .dpi-addform input[type=number]{width:5rem}
#${PANEL_ID} button.dpi-save{background:#2563eb;color:#fff;border:0;border-radius:.25rem;padding:.3rem .7rem;font-size:.8rem;cursor:pointer}
#${PANEL_ID} .dpi-err{color:#991b1b;font-size:.78rem;margin-top:.3rem}
#${PANEL_ID} button.dpi-close{background:transparent;color:var(--foreground,#111);border:1px solid var(--border,#cbd5e1);border-radius:.25rem;padding:.3rem .6rem;font-size:.8rem;cursor:pointer}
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
  btn.dataset.testid = 'button-datapot-inbox';
  btn.title = tt('relation.datapot.inbox_title', 'Pendências sociais');
  btn.setAttribute('aria-label', tt('relation.datapot.inbox_title', 'Pendências sociais'));
  btn.innerHTML = '<span aria-hidden="true">📥</span><span class="dpi-badge" hidden>0</span>';
  btn.style.fontSize = '1.2rem';
  // Place it just before the Sincronizar button when present, else before prefs.
  const syncBtn = document.getElementById('sync-btn');
  const anchor = syncBtn || prefBtn;
  anchor.parentNode.insertBefore(btn, anchor);
  btn.addEventListener('click', openPanel);
  return btn;
}

function refreshBadge() {
  const btn = document.getElementById(BTN_ID);
  if (!btn) return;
  const badge = btn.querySelector('.dpi-badge');
  if (!badge) return;
  const count = getInboxCount();
  if (count !== _lastCount) { _lastCount = count; notify(); }
  if (count > 0) {
    badge.hidden = false;
    badge.textContent = count > 99 ? '99+' : String(count);
  } else {
    badge.hidden = true;
    badge.textContent = '0';
  }
}

function buildHistoryHtml(item) {
  const blocks = getTimeBlocks(item.log, item.recordId, item.attribute);
  const list = (Array.isArray(blocks) ? blocks : []).filter(b => b.value !== undefined);
  if (list.length === 0) {
    return '<div class="dpi-sec-body">' +
      escapeHtml(tt('relation.datapot.inbox_no_history',
        'Sem valores válidos ainda (esta proposta passa a contar quando for aceite).')) +
      '</div>';
  }
  const rows = list.map(b =>
    `<li>${escapeHtml(endpointToText(b.since, true))} → ${escapeHtml(endpointToText(b.until, false))} : ` +
    `<strong>${escapeHtml(valueToText(b.value))}</strong></li>`).join('');
  return `<div class="dpi-sec-body"><ul class="dpi-blocks">${rows}</ul></div>`;
}

function buildBeliefsHtml(item) {
  const byParent = getValidBeliefsByParent(item.log, item.recordId, item.attribute);
  const all = [];
  for (const k of Object.keys(byParent)) {
    for (const b of byParent[k]) all.push(b);
  }
  if (all.length === 0) {
    return '<div class="dpi-sec-body">' +
      escapeHtml(tt('relation.datapot.inbox_no_beliefs', 'Sem crenças registadas.')) + '</div>';
  }
  const rows = all.map(b =>
    `<li>truth ${escapeHtml(String(b.truth))} / falsehood ${escapeHtml(String(b.falsehood))}` +
    (b.actor ? ` <small>(${escapeHtml(String(b.actor))})</small>` : '') + '</li>').join('');
  return `<div class="dpi-sec-body"><ul class="dpi-blocks">${rows}</ul></div>`;
}

function renderJustifTree(nodes) {
  if (!nodes || nodes.length === 0) return '';
  let html = '<ul class="dpi-tree">';
  for (const n of nodes) {
    html += `<li>${'— '.repeat(Math.max(0, n.depth - 1))}` +
      `${escapeHtml(valueToText(n.op.text))}` +
      (n.op.actor ? ` <small>(${escapeHtml(String(n.op.actor))})</small>` : '') +
      renderJustifTree(n.children) + '</li>';
  }
  html += '</ul>';
  return html;
}

function buildJustifHtml(item) {
  const tree = getJustificationSubtree(item.log, item.op.id);
  if (!tree || tree.length === 0) {
    return '<div class="dpi-sec-body">' +
      escapeHtml(tt('relation.datapot.inbox_no_justif', 'Sem justificações.')) + '</div>';
  }
  return `<div class="dpi-sec-body">${renderJustifTree(tree)}</div>`;
}

function opValueText(op) {
  if (op.op_type === OP_TYPES.SET) return valueToText(op.value);
  if (op.op_type === OP_TYPES.BELIEF) return 'truth ' + op.truth + ' / falsehood ' + op.falsehood;
  if (op.op_type === OP_TYPES.JUSTIFIED) return valueToText(op.text);
  return '';
}

function buildItemHtml(item, idx) {
  const op = item.op;
  const d = item.decisions;
  const att = attForName(item.st, item.attribute);
  const canBelief = op.op_type === OP_TYPES.SET && att &&
    att.datapot_subjective_fuzzy_belief === true && att.datapot_subjective === true;
  const canJustified = att && att.datapot_subjective === true &&
    (att.datapot_subjective_justified === true ||
     att.datapot_subjective_justified_fuzzy_belief === true);

  const validityClass = d.validity;
  const validityLabel = tt('relation.datapot.validity_' + d.validity, d.validity);

  let html = `<div class="dpi-item" data-idx="${idx}" data-testid="dpi-item-${idx}">`;
  html += '<div class="dpi-item-top">';
  html += `<span class="dpi-optype ${escapeHtml(op.op_type)}">${escapeHtml(op.op_type)}</span>`;
  html += `<span class="dpi-att">${escapeHtml(item.attDisplay)}</span>`;
  html += `<span>·</span>`;
  if (item.rowIdx >= 0) {
    html += `<button type="button" class="dpi-record-link" data-idx="${idx}" data-testid="dpi-record-link-${idx}">${escapeHtml(item.recordLabel)}</button>`;
  } else {
    html += `<span title="${escapeHtml(tt('relation.datapot.inbox_record_unloaded', 'Registo não carregado nesta vista'))}">${escapeHtml(item.recordLabel)}</span>`;
  }
  html += '</div>';

  html += `<div class="dpi-value">${escapeHtml(opValueText(op))}</div>`;

  html += `<div class="dpi-decisions">` +
    escapeHtml(tt('relation.datapot.inbox_decisions', 'Decisões')) + ': ' +
    `✔ ${d.accepted} · ✘ ${d.rejected} · ⏳ ${d.pending} / ${d.total} · ` +
    escapeHtml(tt('relation.datapot.threshold_short', 'limiar')) + ` ${d.threshold}% · ` +
    `<span class="dpi-validity ${escapeHtml(validityClass)}">${escapeHtml(validityLabel)}</span>` +
    `</div>`;

  // Collapsible context sections: history, beliefs, justifications.
  html += '<div class="dpi-sections">';
  html += `<details class="dpi-sec"><summary>${escapeHtml(tt('relation.datapot.inbox_history', 'Histórico de valores'))}</summary>${buildHistoryHtml(item)}</details>`;
  html += `<details class="dpi-sec"><summary>${escapeHtml(tt('relation.datapot.inbox_beliefs', 'Crenças'))}</summary>${buildBeliefsHtml(item)}</details>`;
  html += `<details class="dpi-sec"><summary>${escapeHtml(tt('relation.datapot.inbox_justif', 'Justificações'))}</summary>${buildJustifHtml(item)}</details>`;
  html += '</div>';

  html += '<div class="dpi-actions">';
  html += `<button type="button" class="dpi-accept" data-idx="${idx}" data-testid="button-dpi-accept-${idx}">${escapeHtml(tt('relation.datapot.accept', 'Aceitar'))}</button>`;
  html += `<button type="button" class="dpi-reject" data-idx="${idx}" data-testid="button-dpi-reject-${idx}">${escapeHtml(tt('relation.datapot.reject', 'Rejeitar'))}</button>`;
  if (canBelief) {
    html += `<button type="button" class="dpi-sub dpi-toggle-belief" data-idx="${idx}" data-testid="button-dpi-add-belief-${idx}">${escapeHtml(tt('relation.datapot.add_belief', '+ crença'))}</button>`;
  }
  if (canJustified) {
    html += `<button type="button" class="dpi-sub dpi-toggle-justif" data-idx="${idx}" data-testid="button-dpi-add-justif-${idx}">${escapeHtml(tt('relation.datapot.add_justif', '+ justificação'))}</button>`;
  }
  html += '</div>';

  html += '<div class="dpi-addforms">';
  if (canBelief) {
    html += `<div class="dpi-addform dpi-belief-form" data-idx="${idx}">` +
      `<label>truth <input type="number" class="dpi-belief-truth" min="0" max="100" step="0.01" value="100" data-testid="input-dpi-belief-truth-${idx}"></label>` +
      `<label>falsehood <input type="number" class="dpi-belief-false" min="0" max="100" step="0.01" value="0" data-testid="input-dpi-belief-false-${idx}"></label>` +
      `<button type="button" class="dpi-save dpi-save-belief" data-idx="${idx}" data-testid="button-dpi-save-belief-${idx}">${escapeHtml(tt('relation.common.save', 'Gravar'))}</button>` +
      `</div>`;
  }
  if (canJustified) {
    html += `<div class="dpi-addform dpi-justif-form" data-idx="${idx}">` +
      `<textarea class="dpi-justif-text" placeholder="${escapeHtml(tt('relation.datapot.justif_placeholder', 'Porquê?'))}" data-testid="input-dpi-justif-text-${idx}"></textarea>` +
      `<button type="button" class="dpi-save dpi-save-justif" data-idx="${idx}" data-testid="button-dpi-save-justif-${idx}">${escapeHtml(tt('relation.common.save', 'Gravar'))}</button>` +
      `</div>`;
  }
  html += '</div>';
  html += `<div class="dpi-err" data-idx="${idx}" hidden></div>`;
  html += '</div>';
  return html;
}

let _items = [];

function buildPanelHtml() {
  _items = collectInboxItems();
  const me = currentUser();
  const total = _items.length;

  // Group by relation while keeping a flat index for event wiring.
  const byRel = new Map();
  _items.forEach((it, i) => {
    if (!byRel.has(it.relName)) byRel.set(it.relName, []);
    byRel.get(it.relName).push(i);
  });

  let body;
  if (total === 0) {
    body = `<div class="dpi-empty" data-testid="dpi-empty">${escapeHtml(tt('relation.datapot.inbox_empty', 'Nada a decidir de momento.'))}</div>`;
  } else {
    let sections = '';
    for (const [relName, idxs] of byRel) {
      sections += `<div class="dpi-rel" data-testid="dpi-rel-${escapeHtml(relName)}">`;
      sections += `<div class="dpi-rel-head"><span>${escapeHtml(relName)}</span><span class="dpi-rel-count">${idxs.length}</span></div>`;
      sections += idxs.map(i => buildItemHtml(_items[i], i)).join('');
      sections += '</div>';
    }
    body = sections;
  }

  return `
    <div class="dpi-dialog" role="dialog" aria-modal="true">
      <div class="dpi-header">
        <h2>${escapeHtml(tt('relation.datapot.inbox_title', 'Pendências sociais'))} <span class="dpi-rel-count">${total}</span></h2>
        <div class="dpi-header-actions">
          <span class="dpi-me">${escapeHtml(tt('relation.datapot.inbox_as', 'a decidir como'))}: <strong>${escapeHtml(me)}</strong></span>
          <button class="dpi-close" id="dpi-close-btn" data-testid="button-dpi-close">${escapeHtml(tt('relation.common.close', 'Fechar'))}</button>
        </div>
      </div>
      <div class="dpi-body">${body}</div>
    </div>`;
}

let _overlayEl = null;

function renderPanel() {
  if (!_overlayEl) return;
  _overlayEl.innerHTML = buildPanelHtml();
  wirePanelEvents();
}

function showItemError(idx, msg) {
  if (!_overlayEl) return;
  const el = _overlayEl.querySelector(`.dpi-err[data-idx="${idx}"]`);
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
}

function afterMutation() {
  renderPanel();
  refreshBadge();
}

function wirePanelEvents() {
  if (!_overlayEl) return;
  _overlayEl.querySelector('#dpi-close-btn')?.addEventListener('click', closePanel);
  _overlayEl.addEventListener('click', (e) => { if (e.target === _overlayEl) closePanel(); });

  _overlayEl.querySelectorAll('.dpi-record-link').forEach(b => {
    b.addEventListener('click', () => {
      const item = _items[Number(b.dataset.idx)];
      if (!item || item.rowIdx < 0) return;
      closePanel();
      try { showRowEditDialog(item.st, item.rowIdx); } catch (e) { /* ignore */ }
    });
  });

  _overlayEl.querySelectorAll('.dpi-accept').forEach(b => {
    b.addEventListener('click', () => {
      const item = _items[Number(b.dataset.idx)];
      if (!item) return;
      try {
        acceptOp(item.log, { parent_id: item.op.id, actor: currentUser() });
        afterMutation();
      } catch (e) { showItemError(b.dataset.idx, e.message || String(e)); }
    });
  });

  _overlayEl.querySelectorAll('.dpi-reject').forEach(b => {
    b.addEventListener('click', () => {
      const item = _items[Number(b.dataset.idx)];
      if (!item) return;
      try {
        rejectOp(item.log, { parent_id: item.op.id, actor: currentUser() });
        afterMutation();
      } catch (e) { showItemError(b.dataset.idx, e.message || String(e)); }
    });
  });

  _overlayEl.querySelectorAll('.dpi-toggle-belief').forEach(b => {
    b.addEventListener('click', () => {
      const form = _overlayEl.querySelector(`.dpi-belief-form[data-idx="${b.dataset.idx}"]`);
      if (form) form.classList.toggle('open');
    });
  });
  _overlayEl.querySelectorAll('.dpi-toggle-justif').forEach(b => {
    b.addEventListener('click', () => {
      const form = _overlayEl.querySelector(`.dpi-justif-form[data-idx="${b.dataset.idx}"]`);
      if (form) form.classList.toggle('open');
    });
  });

  _overlayEl.querySelectorAll('.dpi-save-belief').forEach(b => {
    b.addEventListener('click', () => {
      const idx = b.dataset.idx;
      const item = _items[Number(idx)];
      if (!item) return;
      const form = _overlayEl.querySelector(`.dpi-belief-form[data-idx="${idx}"]`);
      const truth = Number(form.querySelector('.dpi-belief-truth').value);
      const falsehood = Number(form.querySelector('.dpi-belief-false').value);
      const att = attForName(item.st, item.attribute);
      try {
        beliefOp(item.log, {
          datapot_ref: item.op.datapot_ref,
          attributeFlags: att,
          parent_id: item.op.id,
          truth,
          falsehood
        });
        afterMutation();
      } catch (e) { showItemError(idx, e.message || String(e)); }
    });
  });

  _overlayEl.querySelectorAll('.dpi-save-justif').forEach(b => {
    b.addEventListener('click', () => {
      const idx = b.dataset.idx;
      const item = _items[Number(idx)];
      if (!item) return;
      const form = _overlayEl.querySelector(`.dpi-justif-form[data-idx="${idx}"]`);
      const text = String(form.querySelector('.dpi-justif-text').value || '');
      const att = attForName(item.st, item.attribute);
      try {
        justifiedOp(item.log, {
          datapot_ref: item.op.datapot_ref,
          attributeFlags: att,
          parent_id: item.op.id,
          text
        });
        afterMutation();
      } catch (e) { showItemError(idx, e.message || String(e)); }
    });
  });
}

function openPanel() {
  injectStyles();
  if (_overlayEl) { renderPanel(); return; }
  _overlayEl = document.createElement('div');
  _overlayEl.id = PANEL_ID;
  _overlayEl.dataset.testid = 'dialog-datapot-inbox';
  document.body.appendChild(_overlayEl);
  renderPanel();
  document.addEventListener('keydown', escClose);
}

function closePanel() {
  if (_overlayEl) {
    _overlayEl.remove();
    _overlayEl = null;
  }
  document.removeEventListener('keydown', escClose);
}

function escClose(e) {
  if (e.key === 'Escape') closePanel();
}

/**
 * Public init — call once after the relation builder header exists and the
 * sync panel has been initialised (so the inbox button can sit next to it).
 */
export function initDatapotInbox() {
  injectStyles();
  ensureButton();
  refreshBadge();
  // Recompute periodically so accept/reject by others, or new subjective ops
  // recorded in the new/edit forms, are reflected on the badge.
  if (_pollHandle) clearInterval(_pollHandle);
  _pollHandle = setInterval(refreshBadge, 2000);

  window.addEventListener('languageChanged', () => {
    const btn = document.getElementById(BTN_ID);
    if (btn) btn.title = tt('relation.datapot.inbox_title', 'Pendências sociais');
    if (_overlayEl) renderPanel();
  });
}
