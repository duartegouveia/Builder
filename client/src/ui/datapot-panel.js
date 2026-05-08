// ─── DataPot UI panel (slice 8) ──────────────────────────────────────────
// Shared record-level DataPot panel + per-attribute caret with overrides for
// the new/edit forms in Relation Builder.
//
// What this module owns:
//   * `getDatapotRegistry()` — singleton in-memory registry of op logs (one
//     per relation), shared across the whole client. Mirrors the master
//     plan's "log de operações em memória".
//   * `collectDatapotAttributes(st, mode)` — visits the columns visible in
//     the current operation and returns the ones that have at least one
//     `datapot_*` flag enabled.
//   * `buildDatapotPanelHtml(attrs)` — record-level form HTML hosting:
//       - btime input with moment vs interval toggle and -∞ / +∞ checkboxes
//         (only when at least one attribute is `datapot_temporal`).
//       - shared actors saying / believing / knowing + default
//         `approval_threshold` (only when at least one attribute is
//         `datapot_subjective`).
//   * `buildDatapotCaretHtml(att, colIdx)` — per-attribute caret revealing
//     overrides for actors / threshold (NOT btime — btime stays at the
//     record level). Only emitted when `datapot_show_attribute_details`.
//   * `initDatapotPanel(container)` — wires up toggle / checkbox / caret
//     interactions on the rendered panel.
//   * `collectDatapotState(container, attrs)` — extracts the current panel
//     state into `{ btime, sharedActors, perAttribute }`, ready to be fed
//     to `setOp`.
//   * `recordDatapotSets(...)` — for each datapot-active attribute, builds
//     the right combination of overrides + shared values and calls the
//     slice-2/4 `setOp` constructor.
//
// What this module does NOT own:
//   * Op-log persistence (slice 12).
//   * View / multi_view UI for op history (slice 9).
//   * Pending-acts inbox (slice 10) and timeline (slice 11).
//   * Belief / justified op forms (slices 6 & 7) — only `set` is wired here.

import {
  createDatapotRegistry,
  getOrCreateRelationLog,
  setOp,
  makeDatapotRef
} from '../data/datapot.js';

/** Translation shortcut — delegates to global `window.t`. */
function t(k, fallback) {
  if (typeof window !== 'undefined' && typeof window.t === 'function') {
    const v = window.t(k);
    if (v && v !== k) return v;
  }
  return fallback != null ? fallback : k;
}

function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

let _registry = null;

/**
 * Returns the process-wide datapot registry, creating it on first access.
 * Slice-12 sync work will replace its contents but the public surface here
 * is stable: callers ask for the relation log lazily via the registry.
 *
 * @returns {Object} registry created by `createDatapotRegistry`.
 */
export function getDatapotRegistry() {
  if (!_registry) _registry = createDatapotRegistry();
  return _registry;
}

/**
 * Returns the per-relation op log for `st`. The relation key prefers the
 * runtime instance uid (`st.uid`) over the relation `name` so two instances
 * of the same relation kept open in parallel get distinct logs (slice-12
 * sync will reconcile when persistence lands).
 *
 * @param {Object} st Relation state.
 * @returns {Object} op log structure (`createOpLog` shape).
 */
export function getRelationDatapotLog(st) {
  const rel = (st && (st.uid || (st.relation && st.relation.name))) || 'default';
  return getOrCreateRelationLog(getDatapotRegistry(), rel);
}

/**
 * Returns true if `att` carries any of the seven `datapot_*` behavioural
 * flags. `datapot_show_attribute_details` is intentionally excluded — it
 * only governs whether the caret is shown, not whether ops are recorded.
 *
 * @param {Object} att Attribute config.
 * @returns {boolean}
 */
export function attHasDatapotBehaviour(att) {
  if (!att || typeof att !== 'object') return false;
  return att.datapot_temporal === true ||
         att.datapot_objective === true ||
         att.datapot_subjective === true ||
         att.datapot_subjective_fuzzy_belief === true ||
         att.datapot_subjective_justified === true ||
         att.datapot_subjective_justified_fuzzy_belief === true;
}

/**
 * Walks the columns of `st` and returns those that have any active
 * `datapot_*` flag, plus the metadata the panel/caret renderers need.
 *
 * @param {Object} st         Relation state.
 * @param {string} [_mode]    Reserved for slice-9 view/multi_view.
 * @returns {Array<{colIdx:number, name:string, displayName:string,
 *                  att:Object, flags:Object, showDetails:boolean}>}
 */
export function collectDatapotAttributes(st, _mode) {
  const out = [];
  if (!st || !Array.isArray(st.columnNames)) return out;
  for (let i = 0; i < st.columnNames.length; i++) {
    const att = st.columnAtts ? st.columnAtts[i] : null;
    if (!att || typeof att === 'string') continue;
    if (!attHasDatapotBehaviour(att)) continue;
    out.push({
      colIdx: i,
      name: st.columnNames[i],
      displayName: (typeof window !== 'undefined' && window.getAttFullName)
        ? window.getAttFullName(st, i) : st.columnNames[i],
      att,
      flags: (function() {
        const fuzzy = att.datapot_subjective_fuzzy_belief === true;
        const justified = att.datapot_subjective_justified === true ||
                          att.datapot_subjective_justified_fuzzy_belief === true;
        return {
          temporal: att.datapot_temporal === true,
          objective: att.datapot_objective === true,
          subjective: att.datapot_subjective === true || fuzzy || justified,
          fuzzy,
          justified
        };
      })(),
      showDetails: att.datapot_show_attribute_details === true
    });
  }
  return out;
}

/**
 * Aggregated capability flags across every datapot-active attribute. Drives
 * which sub-sections of the shared panel are rendered.
 *
 * @param {Array} attrs Output of `collectDatapotAttributes`.
 * @returns {{anyTemporal:boolean, anySubjective:boolean, anyObjective:boolean}}
 */
export function summarizeDatapotAttributes(attrs) {
  let anyTemporal = false, anySubjective = false, anyObjective = false;
  for (const a of attrs) {
    if (a.flags.temporal) anyTemporal = true;
    if (a.flags.subjective) anySubjective = true;
    if (a.flags.objective) anyObjective = true;
  }
  return { anyTemporal, anySubjective, anyObjective };
}

/** Default subjective threshold mirrors `setOp` / `validateApprovalThreshold`. */
const DEFAULT_THRESHOLD = 100;

/**
 * Renders the shared record-level DataPot panel HTML. Sections are emitted
 * conditionally based on which capability flags are present anywhere in
 * the active attributes (per the master plan: temporal section iff any
 * attribute is `datapot_temporal`, actors+threshold section iff any is
 * `datapot_subjective`).
 *
 * Returns an empty string if `attrs` is empty so the form stays unchanged
 * for relations with no datapot-flagged attributes.
 *
 * @param {Array} attrs Output of `collectDatapotAttributes`.
 * @returns {string} HTML.
 */
export function buildDatapotPanelHtml(attrs) {
  if (!attrs || attrs.length === 0) return '';
  const summary = summarizeDatapotAttributes(attrs);

  let html = '<div class="datapot-shared-panel" data-testid="datapot-shared-panel">';
  html += '<div class="datapot-shared-panel-header">';
  html += '<button type="button" class="datapot-shared-toggle" data-testid="button-datapot-shared-toggle" aria-expanded="false">';
  html += '<span class="datapot-caret">▸</span> ';
  html += escapeHtml(t('relation.datapot.shared_panel', 'DataPot — opções partilhadas do registo'));
  html += '</button>';
  html += '</div>';
  html += '<div class="datapot-shared-panel-body" hidden>';

  if (summary.anyTemporal) {
    html += '<fieldset class="datapot-section datapot-section-btime" data-testid="datapot-btime-section">';
    html += '<legend>' + escapeHtml(t('relation.datapot.btime', 'btime (validade no tempo)')) + '</legend>';
    html += '<div class="datapot-btime-mode">';
    html += '<label><input type="radio" name="datapot-btime-mode" value="moment" checked data-testid="radio-btime-moment"> ' +
      escapeHtml(t('relation.datapot.btime_moment', 'momento')) + '</label>';
    html += '<label><input type="radio" name="datapot-btime-mode" value="interval" data-testid="radio-btime-interval"> ' +
      escapeHtml(t('relation.datapot.btime_interval', 'intervalo')) + '</label>';
    html += '</div>';
    html += '<div class="datapot-btime-fields" data-mode="moment">';
    html += '<label class="datapot-btime-at"><span>' + escapeHtml(t('relation.datapot.btime_at', 'em')) + '</span>' +
      '<input type="datetime-local" class="datapot-btime-at-input" data-testid="input-btime-at"></label>';
    html += '<label class="datapot-btime-since" hidden><span>' + escapeHtml(t('relation.datapot.btime_since', 'desde')) + '</span>' +
      '<input type="datetime-local" class="datapot-btime-since-input" data-testid="input-btime-since"></label>';
    html += '<label class="datapot-btime-since-inf" hidden><input type="checkbox" class="datapot-btime-since-infinite" data-testid="check-btime-since-infinite"> ' +
      escapeHtml(t('relation.datapot.btime_since_inf', 'desde sempre (-∞)')) + '</label>';
    html += '<label class="datapot-btime-until" hidden><span>' + escapeHtml(t('relation.datapot.btime_until', 'até')) + '</span>' +
      '<input type="datetime-local" class="datapot-btime-until-input" data-testid="input-btime-until"></label>';
    html += '<label class="datapot-btime-until-inf" hidden><input type="checkbox" class="datapot-btime-until-infinite" data-testid="check-btime-until-infinite"> ' +
      escapeHtml(t('relation.datapot.btime_until_inf', 'para sempre (+∞)')) + '</label>';
    html += '</div>';
    html += '</fieldset>';
  }

  if (summary.anySubjective) {
    html += '<fieldset class="datapot-section datapot-section-actors" data-testid="datapot-actors-section">';
    html += '<legend>' + escapeHtml(t('relation.datapot.actors', 'Actores partilhados')) + '</legend>';
    html += buildActorsAndThresholdHtml('shared', null);
    html += '</fieldset>';
  }

  if (!summary.anyTemporal && !summary.anySubjective && summary.anyObjective) {
    html += '<div class="datapot-section datapot-objective-only" data-testid="datapot-objective-only-note">' +
      escapeHtml(t('relation.datapot.objective_only',
        'Atributos objective apenas: sem controlos partilhados (btime/actores/threshold).')) +
      '</div>';
  }

  html += '</div></div>';
  return html;
}

/**
 * Builds the actor inputs (saying / believing / knowing) plus an
 * `approval_threshold` numeric input. Reused for both the shared panel and
 * each per-attribute caret. `scope` is either `'shared'` or `'att-<colIdx>'`
 * and is used to disambiguate radio names.
 *
 * Actors are accepted as comma-separated strings to keep the UI lightweight
 * — the master plan's full actor picker is out of scope for slice 8.
 *
 * @param {string} scope     Either `'shared'` or `'att-<colIdx>'`.
 * @param {number|null} colIdx Column index for per-attribute scope, else null.
 * @returns {string} HTML.
 */
function buildActorsAndThresholdHtml(scope, colIdx) {
  const ds = colIdx == null ? '' : ` data-col="${colIdx}"`;
  const idPrefix = colIdx == null ? 'shared' : ('att-' + colIdx);
  let html = '<div class="datapot-actors-grid">';
  html += '<label><span>' + escapeHtml(t('relation.datapot.actors_saying', 'actors_saying')) + '</span>' +
    `<input type="text" class="datapot-actors-saying" placeholder="alice, bob"${ds} data-testid="input-actors-saying-${idPrefix}"></label>`;
  html += '<label><span>' + escapeHtml(t('relation.datapot.actors_believing', 'actors_believing')) + '</span>' +
    `<input type="text" class="datapot-actors-believing" placeholder="alice, bob"${ds} data-testid="input-actors-believing-${idPrefix}"></label>`;
  html += '<label><span>' + escapeHtml(t('relation.datapot.actors_knowing', 'actors_knowing')) + '</span>' +
    `<input type="text" class="datapot-actors-knowing" placeholder="alice, bob"${ds} data-testid="input-actors-knowing-${idPrefix}"></label>`;
  html += '<label><span>' + escapeHtml(t('relation.datapot.actor', 'actor (registador)')) + '</span>' +
    `<input type="text" class="datapot-actor" placeholder="alice"${ds} data-testid="input-actor-${idPrefix}"></label>`;
  html += '<label><span>' + escapeHtml(t('relation.datapot.threshold', 'approval_threshold (%)')) + '</span>' +
    `<input type="number" class="datapot-threshold" min="0" max="100" step="0.01" placeholder="${DEFAULT_THRESHOLD}"${ds} data-testid="input-threshold-${idPrefix}"></label>`;
  html += '</div>';
  return html;
}

/**
 * Per-attribute caret HTML revealing override fields for actors / threshold
 * (no btime). Only emitted when both:
 *   - the attribute is `datapot_subjective` (objective-only attributes have
 *     nothing to override at this slice — there's no btime per attribute);
 *   - and `datapot_show_attribute_details=true`.
 *
 * Objective-only attributes that opt into the caret still get a stub block
 * so the UI explicitly reflects the "no overrides" state instead of being
 * silently empty.
 *
 * @param {Object} att     Attribute config.
 * @param {number} colIdx  Column index.
 * @returns {string} HTML, or `''` when the caret should not appear.
 */
export function buildDatapotCaretHtml(att, colIdx) {
  if (!att || att.datapot_show_attribute_details !== true) return '';
  if (!attHasDatapotBehaviour(att)) return '';
  const isSubjective = att.datapot_subjective === true;
  let html = `<div class="datapot-att-details" data-col="${colIdx}" data-testid="datapot-att-details-${colIdx}">`;
  html += `<button type="button" class="datapot-att-toggle" data-testid="button-datapot-att-toggle-${colIdx}" aria-expanded="false">`;
  html += '<span class="datapot-caret">^</span> ';
  html += escapeHtml(t('relation.datapot.att_details', 'detalhes datapot'));
  html += '</button>';
  html += '<div class="datapot-att-body" hidden>';
  if (isSubjective) {
    html += '<div class="datapot-att-hint">' +
      escapeHtml(t('relation.datapot.att_overrides_hint',
        'Sobrepõem o painel partilhado. btime mantém-se ao nível do registo.')) +
      '</div>';
    html += buildActorsAndThresholdHtml('att-' + colIdx, colIdx);
  } else {
    html += '<div class="datapot-att-hint">' +
      escapeHtml(t('relation.datapot.att_objective_only',
        'Atributo objective: sem actores nem threshold.')) +
      '</div>';
  }
  html += '</div></div>';
  return html;
}

/**
 * Wires the panel: caret toggles, btime mode switching, and -∞/+∞ checkbox
 * visibility. Idempotent — safe to call after each re-render.
 *
 * @param {HTMLElement} root Container holding the panel/carets.
 */
export function initDatapotPanel(root) {
  if (!root) return;

  const sharedToggle = root.querySelector('.datapot-shared-toggle');
  if (sharedToggle && !sharedToggle._wired) {
    sharedToggle._wired = true;
    sharedToggle.addEventListener('click', () => {
      const body = root.querySelector('.datapot-shared-panel-body');
      if (!body) return;
      const isOpen = !body.hasAttribute('hidden');
      if (isOpen) body.setAttribute('hidden', '');
      else body.removeAttribute('hidden');
      sharedToggle.setAttribute('aria-expanded', String(!isOpen));
      const caret = sharedToggle.querySelector('.datapot-caret');
      if (caret) caret.textContent = isOpen ? '▸' : '▾';
    });
  }

  root.querySelectorAll('.datapot-att-toggle').forEach(btn => {
    if (btn._wired) return;
    btn._wired = true;
    btn.addEventListener('click', () => {
      const wrap = btn.closest('.datapot-att-details');
      if (!wrap) return;
      const body = wrap.querySelector('.datapot-att-body');
      if (!body) return;
      const isOpen = !body.hasAttribute('hidden');
      if (isOpen) body.setAttribute('hidden', '');
      else body.removeAttribute('hidden');
      btn.setAttribute('aria-expanded', String(!isOpen));
    });
  });

  const modeRadios = root.querySelectorAll('input[name="datapot-btime-mode"]');
  const updateBtimeMode = () => {
    const checked = root.querySelector('input[name="datapot-btime-mode"]:checked');
    const mode = checked ? checked.value : 'moment';
    const fields = root.querySelector('.datapot-btime-fields');
    if (!fields) return;
    fields.dataset.mode = mode;
    const at = fields.querySelector('.datapot-btime-at');
    const since = fields.querySelector('.datapot-btime-since');
    const sinceInf = fields.querySelector('.datapot-btime-since-inf');
    const until = fields.querySelector('.datapot-btime-until');
    const untilInf = fields.querySelector('.datapot-btime-until-inf');
    const setHidden = (el, hidden) => { if (!el) return; if (hidden) el.setAttribute('hidden', ''); else el.removeAttribute('hidden'); };
    if (mode === 'moment') {
      setHidden(at, false);
      setHidden(since, true); setHidden(sinceInf, true);
      setHidden(until, true); setHidden(untilInf, true);
    } else {
      setHidden(at, true);
      setHidden(since, false); setHidden(sinceInf, false);
      setHidden(until, false); setHidden(untilInf, false);
    }
    applyInfiniteCheckboxes(root);
  };
  modeRadios.forEach(r => {
    if (r._wired) return; r._wired = true;
    r.addEventListener('change', updateBtimeMode);
  });

  const sinceInf = root.querySelector('.datapot-btime-since-infinite');
  const untilInf = root.querySelector('.datapot-btime-until-infinite');
  if (sinceInf && !sinceInf._wired) {
    sinceInf._wired = true;
    sinceInf.addEventListener('change', () => applyInfiniteCheckboxes(root));
  }
  if (untilInf && !untilInf._wired) {
    untilInf._wired = true;
    untilInf.addEventListener('change', () => applyInfiniteCheckboxes(root));
  }
  updateBtimeMode();
}

/**
 * Mirrors the master-plan rule: when the -∞ / +∞ checkbox is checked,
 * hide the matching datetime input (it will be persisted as `null`).
 *
 * @param {HTMLElement} root
 */
function applyInfiniteCheckboxes(root) {
  const fields = root.querySelector('.datapot-btime-fields');
  if (!fields || fields.dataset.mode !== 'interval') return;
  const sinceInf = fields.querySelector('.datapot-btime-since-infinite');
  const untilInf = fields.querySelector('.datapot-btime-until-infinite');
  const sinceInput = fields.querySelector('.datapot-btime-since-input');
  const untilInput = fields.querySelector('.datapot-btime-until-input');
  if (sinceInput) {
    if (sinceInf && sinceInf.checked) sinceInput.setAttribute('hidden', '');
    else sinceInput.removeAttribute('hidden');
  }
  if (untilInput) {
    if (untilInf && untilInf.checked) untilInput.setAttribute('hidden', '');
    else untilInput.removeAttribute('hidden');
  }
}

/**
 * Parses a comma-separated actor input. Empty / whitespace-only entries are
 * dropped. Returns `undefined` (not `[]`) when the input is empty so the
 * caller can decide whether to omit the field entirely (which `setOp`
 * interprets as "not supplied" rather than "no actors").
 *
 * @param {(HTMLInputElement|null)} input
 * @returns {(string[]|undefined)}
 */
function parseActorList(input) {
  if (!input) return undefined;
  const raw = String(input.value || '').trim();
  if (!raw) return undefined;
  const parts = raw.split(',').map(s => s.trim()).filter(Boolean);
  return parts.length > 0 ? parts : undefined;
}

function readScalar(input) {
  if (!input) return undefined;
  const v = String(input.value || '').trim();
  return v === '' ? undefined : v;
}

function readNumber(input) {
  if (!input) return undefined;
  const v = String(input.value || '').trim();
  if (v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Converts a `<input type="datetime-local">` value (`YYYY-MM-DDTHH:MM`) to
 * a full ISO string; returns `undefined` for an empty input.
 *
 * @param {(HTMLInputElement|null)} input
 * @returns {(string|undefined)}
 */
function readDateTimeLocal(input) {
  if (!input) return undefined;
  const v = String(input.value || '').trim();
  if (!v) return undefined;
  const ms = Date.parse(v);
  if (!Number.isFinite(ms)) return undefined;
  return new Date(ms).toISOString();
}

/**
 * Reads the shared panel + every per-attribute caret into a normalized
 * snapshot ready to be combined with `setOp` payloads.
 *
 * Shape:
 *   {
 *     btime: { mode:'moment'|'interval', at?:string, since?:string|null,
 *              until?:string|null } | null,
 *     sharedActors: { actors_saying?, actors_believing?, actors_knowing?,
 *                     actor?, approval_threshold? },
 *     perAttribute: { [colIdx]: { actors_saying?, actors_believing?,
 *                                 actors_knowing?, actor?,
 *                                 approval_threshold? } }
 *   }
 *
 * @param {HTMLElement} root  Container holding the panel/carets.
 * @param {Array}       attrs Output of `collectDatapotAttributes`.
 * @returns {Object}
 */
export function collectDatapotState(root, attrs) {
  const out = { btime: null, sharedActors: {}, perAttribute: {} };
  if (!root) return out;
  const summary = summarizeDatapotAttributes(attrs || []);

  if (summary.anyTemporal) {
    const checked = root.querySelector('input[name="datapot-btime-mode"]:checked');
    const mode = checked ? checked.value : 'moment';
    if (mode === 'moment') {
      const at = readDateTimeLocal(root.querySelector('.datapot-btime-at-input'));
      out.btime = at ? { mode: 'moment', at } : null;
    } else {
      const sinceInf = root.querySelector('.datapot-btime-since-infinite');
      const untilInf = root.querySelector('.datapot-btime-until-infinite');
      const since = (sinceInf && sinceInf.checked)
        ? null : readDateTimeLocal(root.querySelector('.datapot-btime-since-input'));
      const until = (untilInf && untilInf.checked)
        ? null : readDateTimeLocal(root.querySelector('.datapot-btime-until-input'));
      const hasSince = since !== undefined;
      const hasUntil = until !== undefined;
      if (hasSince || hasUntil) {
        out.btime = {
          mode: 'interval',
          since: hasSince ? since : null,
          until: hasUntil ? until : null
        };
      }
    }
  }

  if (summary.anySubjective) {
    const sharedRoot = root.querySelector('.datapot-section-actors');
    if (sharedRoot) {
      out.sharedActors = readActorsBlock(sharedRoot);
    }
  }

  for (const a of attrs) {
    const wrap = root.querySelector(`.datapot-att-details[data-col="${a.colIdx}"] .datapot-att-body`);
    if (!wrap) continue;
    if (a.flags.subjective) {
      out.perAttribute[a.colIdx] = readActorsBlock(wrap);
    }
  }
  return out;
}

function readActorsBlock(scope) {
  return {
    actors_saying: parseActorList(scope.querySelector('.datapot-actors-saying')),
    actors_believing: parseActorList(scope.querySelector('.datapot-actors-believing')),
    actors_knowing: parseActorList(scope.querySelector('.datapot-actors-knowing')),
    actor: readScalar(scope.querySelector('.datapot-actor')),
    approval_threshold: readNumber(scope.querySelector('.datapot-threshold'))
  };
}

/**
 * Merges shared and per-attribute subjective fields. Per-attribute entries
 * (when present and non-empty) override the shared ones; empty entries fall
 * back to the shared value.
 *
 * @param {Object} shared
 * @param {Object|undefined} override
 * @returns {Object}
 */
function mergeActors(shared, override) {
  const out = {};
  const keys = ['actors_saying', 'actors_believing', 'actors_knowing', 'actor', 'approval_threshold'];
  for (const k of keys) {
    if (override && override[k] !== undefined) out[k] = override[k];
    else if (shared && shared[k] !== undefined) out[k] = shared[k];
  }
  return out;
}

/**
 * For each datapot-active attribute that resolved to a non-undefined value
 * in `row`, calls `setOp` against the relation's op log with the right
 * combination of overrides + shared values.
 *
 * Failures on individual attributes are caught and forwarded to the caller
 * via the `onError` callback so one malformed attribute cannot block the
 * record save itself; the caller can decide whether to surface the errors
 * via toast.
 *
 * @param {Object} st            Relation state.
 * @param {(string|number)} recordId  Negative or positive record id.
 * @param {Array}  row           Row values (parallel to `st.columnNames`).
 * @param {Array}  attrs         Output of `collectDatapotAttributes`.
 * @param {Object} datapotState  Output of `collectDatapotState`.
 * @param {(err:Error, attr:Object) => void} [onError]
 * @returns {Object[]} The created `set` ops.
 */
export function recordDatapotSets(st, recordId, row, attrs, datapotState, onError) {
  if (!attrs || attrs.length === 0) return [];
  const log = getRelationDatapotLog(st);
  const relName = (st && st.relation && st.relation.name) || (st && st.uid) || 'relation';
  const created = [];
  const btime = datapotState && datapotState.btime;
  const shared = (datapotState && datapotState.sharedActors) || {};
  for (const a of attrs) {
    const value = row[a.colIdx];
    if (value === undefined) continue;
    const spec = {
      datapot_ref: makeDatapotRef(relName, recordId, a.name),
      attributeFlags: a.att,
      value
    };
    if (a.flags.temporal && btime) {
      if (btime.mode === 'moment' && btime.at) {
        spec.btime = { since: btime.at, until: btime.at };
      } else if (btime.mode === 'interval') {
        spec.btime = { since: btime.since, until: btime.until };
      }
    }
    if (a.flags.subjective) {
      const merged = mergeActors(shared, datapotState && datapotState.perAttribute[a.colIdx]);
      if (merged.actors_saying !== undefined) spec.actors_saying = merged.actors_saying;
      if (merged.actors_believing !== undefined) spec.actors_believing = merged.actors_believing;
      if (merged.actors_knowing !== undefined) spec.actors_knowing = merged.actors_knowing;
      if (merged.actor !== undefined) spec.actor = merged.actor;
      if (merged.approval_threshold !== undefined) spec.approval_threshold = merged.approval_threshold;
    }
    try {
      const op = setOp(log, spec);
      created.push(op);
    } catch (err) {
      if (typeof onError === 'function') onError(err, a);
    }
  }
  return created;
}
