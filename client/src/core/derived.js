/**
 * @module core/derived
 * @description Unified derived-column engine.
 *
 * The Relation Builder has three kinds of "derived" (calculated, read-only) columns:
 *   - lookup        — value pulled by traversing an association chain (core/lookups.js)
 *   - derived       — a generic JS function (or, in simple mode, a mathjs expression)
 *                     authored at modeling time
 *   - hierarchy     — count/childs columns computed from the parent/child graph
 *                     (core/hierarchy.js)
 *
 * They all share ONE calc/recalc entry point — {@link resolveDerivedCell} — so every
 * view (table, cards, row-operations) resolves a derived cell the same way, and there
 * is a single place to add caching, error handling and presentation rules.
 *
 * Design:
 * - A generic derived field's canonical form is a JS function; the simple mode is a
 *   mathjs expression (a one-line function). The function receives a rich context that
 *   identifies WHERE we are (entity X / field Y / record Z) and gives global access to
 *   the data (the record, the record set, and other relations), plus optional uiState.
 * - The returned value is the value to DISPLAY: it is rendered with the att's
 *   presentation `type`/`options`. A derived field has no appearance of its own and is
 *   ALWAYS read-only.
 * - Recompute covers three scopes naturally because resolution happens at render time
 *   against live data: a field may depend only on the record (Z), on the whole record
 *   set (X), or on other relations.
 * - Caching is OPTIONAL and keyed by DECLARED dependencies (because automatic fine-grained
 *   dependency detection on arbitrary JS is unreliable). The cache is only an
 *   optimization — it never changes the result; a changed declared dependency yields a
 *   different cache key and therefore a recompute.
 * - Evaluation errors (unsupported operator, thrown exception) fail EXPLICITLY: the
 *   result carries an `error` string that the views surface in the field, instead of
 *   silently producing an empty value or breaking the view.
 * - Authoring derived functions is a code-execution vector, so it is gated by RBAC via
 *   {@link canAuthorDerived} (resource `feature/derived_authoring`, action `create`).
 *
 * Dependencies are injected via {@link setDerivedDeps} to avoid circular imports.
 */

import { evaluate, parse } from 'mathjs';
import { DEFAULT_DERIVED_CONFIG } from './constants.js';
import { getRowId } from './utils.js';

/** Schema version for per-record calculated overrides stored under `att.derived.options.record_overrides`. */
export const DERIVED_OVERRIDES_SCHEMA_VERSION = 1;

/**
 * @private
 * Injected dependency container. Expected shape:
 *   { all_entities, getAtt, resolveLookupPath, isLookupAtt, getLookupConfig,
 *     resolveColumnKind, checkPermission, getUiState }
 * @type {Object}
 */
let _deps = {};

/**
 * Injects external dependencies. Called once during bootstrap (relation-builder.js).
 * @param {Object} deps - Dependency map (see module notes for shape).
 */
export function setDerivedDeps(deps) {
  _deps = deps || {};
}

/**
 * Predicate: whether an attribute definition has the 'derived' kind.
 * @param {*} att - Attribute definition.
 * @returns {boolean}
 */
export function isDerivedAtt(att) {
  if (!att || typeof att !== 'object') return false;
  return Array.isArray(att.attribute_kind) && att.attribute_kind.includes('derived');
}

/**
 * Returns the effective derived config for an att, merging `att.derived` over
 * {@link DEFAULT_DERIVED_CONFIG} (dependencies merged one level deep).
 * @param {Object} att - Attribute definition.
 * @returns {Object|null} Config object, or null if the att is not a derived att.
 */
export function getDerivedConfig(att) {
  if (!isDerivedAtt(att)) return null;
  const raw = (att.derived && typeof att.derived === 'object') ? att.derived : {};
  const rawDeps = (raw.dependencies && typeof raw.dependencies === 'object') ? raw.dependencies : {};
  const rawOptions = (raw.options && typeof raw.options === 'object') ? raw.options : {};
  return {
    ...DEFAULT_DERIVED_CONFIG,
    ...raw,
    options: rawOptions,
    dependencies: {
      atts: Array.isArray(rawDeps.atts) ? rawDeps.atts : [],
      relations: Array.isArray(rawDeps.relations) ? rawDeps.relations : []
    }
  };
}

// ---------------------------------------------------------------------------
// Versioned per-record calculated overrides (keyed by stable record ID +
// attribute key, never by row number). Stored under
// `att.derived.options.record_overrides`.
// ---------------------------------------------------------------------------

/**
 * Normalizes a `record_overrides` block from a derived options object (or raw
 * overrides container) into `{ version: 1, entries: { [recordId]: { formula, attribute, updatedAt? } } }`.
 * Never mutates its input.
 * @param {Object|null|undefined} optionsOrBlock
 * @returns {{ version: number, entries: Object<string, { formula: string, attribute: string, updatedAt?: string }> }}
 */
export function normalizeDerivedOverrides(optionsOrBlock) {
  const block = (optionsOrBlock && typeof optionsOrBlock === 'object')
    ? ('record_overrides' in optionsOrBlock ? optionsOrBlock.record_overrides : optionsOrBlock)
    : null;
  const rawEntries = (block && typeof block === 'object' && block.entries && typeof block.entries === 'object')
    ? block.entries
    : {};
  const entries = {};
  for (const [recKey, val] of Object.entries(rawEntries)) {
    const idKey = String(recKey || '').trim();
    if (!idKey || !val || typeof val !== 'object') continue;
    const formula = String(val.formula || '').trim();
    if (!formula) continue;
    const entry = {
      formula,
      attribute: String(val.attribute || '').trim()
    };
    if (val.updatedAt) entry.updatedAt = String(val.updatedAt);
    entries[idKey] = entry;
  }
  return {
    version: DERIVED_OVERRIDES_SCHEMA_VERSION,
    entries
  };
}

/**
 * Resolves the stable record ID for a row index in `st`. Returns `null` when
 * the record has no stable identifier (empty/null/undefined).
 * @param {Object} st
 * @param {number} rowIdx
 * @returns {string|null}
 */
export function getStableRecordIdForRow(st, rowIdx) {
  const items = st && st.relation && Array.isArray(st.relation.items) ? st.relation.items : [];
  if (!Number.isInteger(rowIdx) || rowIdx < 0 || rowIdx >= items.length) return null;
  const id = getRowId(st, items[rowIdx]);
  if (id === null || id === undefined) return null;
  const s = String(id).trim();
  return s === '' ? null : s;
}

/**
 * Looks up a per-record calculated override for `(recordId, attrKey)` inside a
 * derived config (or options object). Returns null when inherited.
 * @param {Object|null} cfgOrOptions
 * @param {string|number|null} recordId
 * @param {string} [attrKey]
 * @returns {{ formula: string, attribute: string, updatedAt?: string }|null}
 */
export function getDerivedRecordOverride(cfgOrOptions, recordId, attrKey) {
  if (recordId === null || recordId === undefined) return null;
  const idKey = String(recordId).trim();
  if (!idKey) return null;
  const opts = (cfgOrOptions && typeof cfgOrOptions === 'object')
    ? ('options' in cfgOrOptions ? cfgOrOptions.options : cfgOrOptions)
    : null;
  const block = opts && typeof opts === 'object' ? opts.record_overrides : null;
  if (!block || typeof block !== 'object' || !block.entries || typeof block.entries !== 'object') return null;
  const entry = block.entries[idKey];
  if (!entry || typeof entry !== 'object') return null;
  const formula = String(entry.formula || '').trim();
  if (!formula) return null;
  if (attrKey && entry.attribute && entry.attribute !== attrKey) return null;
  return {
    formula,
    attribute: entry.attribute || String(attrKey || ''),
    ...(entry.updatedAt ? { updatedAt: entry.updatedAt } : {})
  };
}

/**
 * Lists all per-record overrides stored on a derived config or options object.
 * @param {Object|null} cfgOrOptions
 * @returns {Array<{ recordId: string, formula: string, attribute: string, updatedAt?: string }>}
 */
export function listDerivedRecordOverrides(cfgOrOptions) {
  const opts = (cfgOrOptions && typeof cfgOrOptions === 'object')
    ? ('options' in cfgOrOptions ? cfgOrOptions.options : cfgOrOptions)
    : null;
  const normalized = normalizeDerivedOverrides(opts);
  return Object.entries(normalized.entries).map(([recordId, entry]) => ({
    recordId,
    formula: entry.formula,
    attribute: entry.attribute,
    ...(entry.updatedAt ? { updatedAt: entry.updatedAt } : {})
  }));
}

/**
 * Deep-copies the versioned `record_overrides` block from a derived config or
 * options object. Returns null when no overrides exist.
 * @param {Object|null} cfgOrOptions
 * @returns {{ version: number, entries: Object }|null}
 */
export function copyDerivedOverrides(cfgOrOptions) {
  const opts = (cfgOrOptions && typeof cfgOrOptions === 'object')
    ? ('options' in cfgOrOptions ? cfgOrOptions.options : cfgOrOptions)
    : null;
  const normalized = normalizeDerivedOverrides(opts);
  if (Object.keys(normalized.entries).length === 0) return null;
  return JSON.parse(JSON.stringify(normalized));
}

/**
 * Restores a previously copied `record_overrides` snapshot onto a derived config
 * object (mutating `targetCfg.options.record_overrides`). Passing `null` or an
 * empty snapshot clears `record_overrides`.
 * @param {Object} targetCfg
 * @param {Object|null} snapshot
 * @param {string} [attrKey]
 * @returns {{ version: number, entries: Object }|null}
 */
export function restoreDerivedOverrides(targetCfg, snapshot, attrKey) {
  if (!targetCfg || typeof targetCfg !== 'object') return null;
  if (!targetCfg.options || typeof targetCfg.options !== 'object') targetCfg.options = {};
  const normalized = normalizeDerivedOverrides(snapshot);
  if (attrKey) {
    for (const entry of Object.values(normalized.entries)) {
      entry.attribute = String(attrKey);
    }
  }
  if (Object.keys(normalized.entries).length === 0) {
    delete targetCfg.options.record_overrides;
    return null;
  }
  targetCfg.options.record_overrides = normalized;
  return normalized;
}

/**
 * @private Mirrors updated `record_overrides` onto both `st.columnAtts[colIdx]`
 * and `st.relation.columns[colName]` so live state and persisted schema stay in sync.
 */
function syncOverridesToRelationColumn(st, colIdx, colName, block) {
  const att = _deps.getAtt ? _deps.getAtt(st, colIdx) : (st.columnAtts && st.columnAtts[colIdx]);
  const rawCol = st && st.relation && st.relation.columns && colName ? st.relation.columns[colName] : null;
  const targets = [];
  if (att && typeof att === 'object' && att.derived && typeof att.derived === 'object') targets.push(att.derived);
  if (rawCol && typeof rawCol === 'object' && rawCol.derived && typeof rawCol.derived === 'object' && rawCol.derived !== (att && att.derived)) {
    targets.push(rawCol.derived);
  }
  for (const d of targets) {
    if (!d.options || typeof d.options !== 'object') d.options = {};
    if (block && Object.keys(block.entries || {}).length > 0) {
      d.options.record_overrides = JSON.parse(JSON.stringify(block));
    } else {
      delete d.options.record_overrides;
    }
  }
}

/**
 * Sets a per-record calculated override keyed by stable record ID + attribute key.
 * Rejects ID columns, non-derived columns (never implicitly converts a normal column),
 * records without a stable ID, and empty formulas.
 * @param {Object} st
 * @param {number} colIdx
 * @param {number} rowIdx
 * @param {{ formula: string }} spec
 * @returns {{ ok: boolean, code?: string, recordId?: string, attribute?: string, entry?: Object }}
 */
export function setDerivedRecordOverride(st, colIdx, rowIdx, spec) {
  if (!st || !st.relation) return { ok: false, code: 'invalid_state' };
  const colName = st.columnNames && st.columnNames[colIdx];
  if (!colName) return { ok: false, code: 'invalid_column' };
  const colType = st.columnTypes && st.columnTypes[colIdx];
  const att = _deps.getAtt ? _deps.getAtt(st, colIdx) : (st.columnAtts && st.columnAtts[colIdx]);
  if (colType === 'id' || (att && Array.isArray(att.attribute_kind) && att.attribute_kind.includes('id'))) {
    return { ok: false, code: 'id_column' };
  }
  if (!isDerivedAtt(att)) {
    return { ok: false, code: 'not_derived' };
  }
  const recordId = getStableRecordIdForRow(st, rowIdx);
  if (!recordId) {
    return { ok: false, code: 'missing_record_id' };
  }
  const formula = String((spec && spec.formula) || '').trim();
  if (!formula || formula === '=') {
    return { ok: false, code: 'empty' };
  }
  const cfg = getDerivedConfig(att);
  const block = normalizeDerivedOverrides(cfg && cfg.options);
  const entry = {
    formula,
    attribute: colName,
    updatedAt: new Date().toISOString()
  };
  block.entries[recordId] = entry;
  syncOverridesToRelationColumn(st, colIdx, colName, block);
  clearDerivedCache(st);
  return { ok: true, recordId, attribute: colName, entry };
}

/**
 * Removes a per-record calculated override ("Voltar a herdar") by row index or
 * explicit stable record ID, restoring inheritance of the column rule.
 * @param {Object} st
 * @param {number} colIdx
 * @param {number|string} rowIdxOrRecordId
 * @param {{ byRecordId?: boolean }} [opts]
 * @returns {{ ok: boolean, removed: boolean, recordId: string|null, code?: string }}
 */
export function removeDerivedRecordOverride(st, colIdx, rowIdxOrRecordId, opts = {}) {
  if (!st || !st.relation) return { ok: false, removed: false, recordId: null, code: 'invalid_state' };
  const colName = st.columnNames && st.columnNames[colIdx];
  const att = _deps.getAtt ? _deps.getAtt(st, colIdx) : (st.columnAtts && st.columnAtts[colIdx]);
  if (!colName || !isDerivedAtt(att)) return { ok: false, removed: false, recordId: null, code: 'not_derived' };
  const recordId = opts.byRecordId
    ? (rowIdxOrRecordId == null ? null : String(rowIdxOrRecordId).trim() || null)
    : getStableRecordIdForRow(st, rowIdxOrRecordId);
  if (!recordId) return { ok: false, removed: false, recordId: null, code: 'missing_record_id' };

  const cfg = getDerivedConfig(att);
  const block = normalizeDerivedOverrides(cfg && cfg.options);
  const existed = Object.prototype.hasOwnProperty.call(block.entries, recordId);
  if (existed) {
    delete block.entries[recordId];
    syncOverridesToRelationColumn(st, colIdx, colName, block);
    clearDerivedCache(st);
  }
  return { ok: true, removed: existed, recordId };
}

/**
 * Cleans up orphan per-record overrides whose record IDs no longer exist in
 * `st.relation.items` (or clears all overrides when `opts.all === true`).
 * @param {Object} st
 * @param {number|null} [colIdx=null] - Specific column index, or null for all derived columns.
 * @param {{ all?: boolean }} [opts]
 * @returns {{ removedCount: number, removedByCol: Object<string, string[]> }}
 */
export function cleanupDerivedOverrides(st, colIdx = null, opts = {}) {
  const removedByCol = {};
  let removedCount = 0;
  if (!st || !st.relation || !Array.isArray(st.columnNames)) {
    return { removedCount: 0, removedByCol };
  }
  const liveIds = new Set();
  if (!opts.all) {
    const items = Array.isArray(st.relation.items) ? st.relation.items : [];
    for (let i = 0; i < items.length; i++) {
      const id = getStableRecordIdForRow(st, i);
      if (id) liveIds.add(id);
    }
  }
  const indices = Number.isInteger(colIdx) ? [colIdx] : st.columnNames.map((_, i) => i);
  for (const ci of indices) {
    const colName = st.columnNames[ci];
    const att = _deps.getAtt ? _deps.getAtt(st, ci) : (st.columnAtts && st.columnAtts[ci]);
    if (!colName || !isDerivedAtt(att)) continue;
    const cfg = getDerivedConfig(att);
    const block = normalizeDerivedOverrides(cfg && cfg.options);
    const removedHere = [];
    for (const recId of Object.keys(block.entries)) {
      if (opts.all || !liveIds.has(recId)) {
        delete block.entries[recId];
        removedHere.push(recId);
      }
    }
    if (removedHere.length > 0) {
      syncOverridesToRelationColumn(st, ci, colName, block);
      removedByCol[colName] = removedHere;
      removedCount += removedHere.length;
    }
  }
  if (removedCount > 0) clearDerivedCache(st);
  return { removedCount, removedByCol };
}

/**
 * Validates a derived config at SAVE time WITHOUT executing it. Reuses the same
 * compile/scope rules the engine applies at render time, so a column that would
 * throw an error in the view — an unparseable mathjs expression, a JS function
 * body with a syntax error, an empty formula, or declared dependencies that
 * reference attributes/relations that don't exist — can be blocked before it is
 * persisted, instead of only surfacing later as inline cell errors.
 *
 * Compile checks:
 *   - expression mode: parsed with mathjs `parse` (syntax-only, no evaluation).
 *   - function mode: compiled with the Function constructor exactly as
 *     {@link evaluateFunctionBody} would (including the implicit `return` wrap),
 *     so a syntactically broken body is caught without running user code.
 *
 * Dependency checks:
 *   - dependencies.atts must resolve against `opts.columnNames` (the host
 *     relation's column keys) when provided.
 *   - dependencies.relations must resolve against the injected `all_entities`.
 *
 * @param {Object} cfg - Derived config (as produced by {@link getDerivedConfig}
 *   or the authoring editor).
 * @param {Object} [opts] - { columnNames?: string[] } column keys of the host
 *   relation, used to resolve dependency atts. When omitted, att dependencies are
 *   not checked (relations are still checked against injected all_entities).
 * @returns {{ valid: boolean, errors: Array<{ field: ('expression'|'fn'|'dep_att'|'dep_rel'), message: string }> }}
 */
export function validateDerivedConfig(cfg, opts = {}) {
  const errors = [];
  if (!cfg || typeof cfg !== 'object') return { valid: true, errors };

  if (cfg.mode === 'spreadsheet') {
    const raw = String(cfg.formula || '').trim();
    if (!raw || raw === '=') {
      errors.push({ field: 'formula', code: 'empty', message: 'empty' });
    } else if (_deps.validateSpreadsheetFormula) {
      const ssRes = _deps.validateSpreadsheetFormula(opts.st || null, cfg, opts);
      if (ssRes && !ssRes.valid && Array.isArray(ssRes.errors)) {
        for (const err of ssRes.errors) errors.push({ ...err, field: 'formula' });
      }
    }
  } else if (cfg.mode === 'function') {
    const body = String(cfg.fn || '').trim();
    if (!body) {
      errors.push({ field: 'fn', message: 'empty' });
    } else {
      const src = /\breturn\b/.test(body) ? body : ('return (' + body + ');');
      try {
        // eslint-disable-next-line no-new-func
        new Function('ctx', 'context', '"use strict";\n' + src);
      } catch (e) {
        errors.push({ field: 'fn', message: (e && e.message) ? e.message : String(e) });
      }
    }
  } else {
    const expr = String(cfg.expression || '').trim();
    if (!expr) {
      errors.push({ field: 'expression', message: 'empty' });
    } else {
      try {
        parse(expr);
      } catch (e) {
        errors.push({ field: 'expression', message: (e && e.message) ? e.message : String(e) });
      }
    }
  }

  const deps = (cfg.dependencies && typeof cfg.dependencies === 'object') ? cfg.dependencies : {};
  const atts = Array.isArray(deps.atts) ? deps.atts : [];
  const rels = Array.isArray(deps.relations) ? deps.relations : [];

  if (Array.isArray(opts.columnNames)) {
    for (const a of atts) {
      if (!opts.columnNames.includes(a)) errors.push({ field: 'dep_att', message: a });
    }
  }
  const all = _deps.all_entities || {};
  for (const r of rels) {
    if (!all[r]) errors.push({ field: 'dep_rel', message: r });
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Classifies a column's derived nature for the unified calc path.
 * @param {Object} att - Attribute definition.
 * @returns {('lookup'|'derived'|null)} The derived kind, or null when not derived.
 */
export function getDerivedKind(att) {
  if (_deps.isLookupAtt && _deps.isLookupAtt(att)) return 'lookup';
  if (isDerivedAtt(att)) return 'derived';
  return null;
}

/**
 * Whether a column at colIdx is a (unified) derived column. Derived columns are
 * always read-only.
 * @param {Object} st - Relation state.
 * @param {number} colIdx - Column index.
 * @returns {boolean}
 */
export function isDerivedColumn(st, colIdx) {
  const att = _deps.getAtt ? _deps.getAtt(st, colIdx) : null;
  return getDerivedKind(att) !== null;
}

/**
 * @private
 * Converts a positional row array into a plain object keyed by column name.
 * @param {Object} columns - Column definitions keyed by name (preserves order).
 * @param {Array} row - Row data array.
 * @returns {Object}
 */
function rowToObject(columns, row) {
  const out = {};
  if (!row) return out;
  const names = Object.keys(columns || {});
  for (let i = 0; i < names.length; i++) out[names[i]] = row[i];
  return out;
}

/**
 * @private
 * Builds the "relations" accessor exposed on the derived context, giving the
 * function global read access to other tables/relations.
 * @returns {{ all_entities: Object, get: function(string): (Object|null), names: function(): string[] }}
 */
function buildRelationsAccessor() {
  const all = _deps.all_entities || {};
  return {
    all_entities: all,
    names() { return Object.keys(all); },
    get(name) {
      const e = all[name];
      if (!e) return null;
      const cols = e.columns || {};
      return {
        name,
        columns: cols,
        items: (e.items || []).map(r => rowToObject(cols, r))
      };
    }
  };
}

/**
 * @private
 * Builds the context object passed to a derived function. Identifies where we are
 * (entity X, field Y, record Z) and gives global access to data.
 * @param {Object} st - Relation state.
 * @param {number} rowIdx - Row index.
 * @param {number} colIdx - Column index.
 * @param {Object} att - The derived att.
 * @param {Object} cfg - Resolved derived config.
 * @returns {Object} The derived context.
 */
function buildDerivedContext(st, rowIdx, colIdx, att, cfg) {
  const cols = st.relation.columns || {};
  const items = st.relation.items || [];
  const record = rowToObject(cols, items[rowIdx]);
  Object.defineProperty(record, '_index', { value: rowIdx, enumerable: false });
  const records = items.map(r => rowToObject(cols, r));
  let uiState = null;
  if (cfg.use_ui_state) {
    if (st.uiState) uiState = st.uiState;
    else if (_deps.getUiState) { try { uiState = _deps.getUiState(st); } catch (e) { uiState = null; } }
  }
  return {
    entity: { name: st.relation.name || '', columns: cols },
    field: {
      name: (st.columnNames && st.columnNames[colIdx]) || '',
      att,
      type: cfg.type,
      options: cfg.options || {}
    },
    record,
    records,
    relations: buildRelationsAccessor(),
    uiState
  };
}

/**
 * @private
 * Evaluates a mathjs expression (simple mode) against the record's scalar fields.
 * The record, records and relations are also available as scope variables for
 * expressions that reference them by name.
 * @param {string} expr - mathjs expression string.
 * @param {Object} ctx - Derived context.
 * @returns {*} Evaluated value.
 */
function evaluateExpression(expr, ctx) {
  const scope = {};
  for (const [k, v] of Object.entries(ctx.record)) {
    if (v == null || typeof v !== 'object') scope[k] = v;
  }
  scope.record = ctx.record;
  scope.records = ctx.records;
  return evaluate(expr, scope);
}

/**
 * @private
 * Evaluates a general JS function body. The body receives the context as `ctx`
 * (and `context`). A body without a `return` is treated as a single expression.
 * @param {string} body - Function body string.
 * @param {Object} ctx - Derived context.
 * @returns {*} Returned value.
 */
function evaluateFunctionBody(body, ctx) {
  const src = /\breturn\b/.test(body) ? body : ('return (' + body + ');');
  // eslint-disable-next-line no-new-func
  const fn = new Function('ctx', 'context', '"use strict";\n' + src);
  return fn(ctx, ctx);
}

/**
 * @private
 * Runs the derived engine for one cell with explicit error handling.
 * @returns {{ kind:'derived', value:*, type:string, error:(string|null), readonly:true }}
 */
function computeDerivedResult(st, rowIdx, colIdx, att, cfg) {
  // Spreadsheet (per-column Excel-style) formulas are delegated to the spreadsheet
  // engine, which owns the A1/L#C# address space in current sort order. Keeping
  // them on the unified derived path means a formula column renders read-only the
  // same way in both the Table and Spreadsheet views.
  if (cfg.mode === 'spreadsheet') {
    if (_deps.evaluateSpreadsheet) {
      const colName = (st.columnNames && st.columnNames[colIdx]) || '';
      const recordId = getStableRecordIdForRow(st, rowIdx);
      const override = recordId ? getDerivedRecordOverride(cfg, recordId, colName) : null;
      const evalCfg = override
        ? { ...cfg, formula: override.formula, _isRecordOverride: true, _overrideRecordId: recordId }
        : cfg;
      const r = _deps.evaluateSpreadsheet(st, rowIdx, colIdx, evalCfg);
      return {
        kind: 'derived',
        value: r.error ? null : r.value,
        type: r.type || 'number',
        options: r.options || {},
        error: r.error || null,
        readonly: true,
        isOverride: !!override,
        overrideRecordId: override ? recordId : null
      };
    }
    return { kind: 'derived', value: null, type: cfg.type || 'number', options: cfg.options || {}, error: 'spreadsheet engine unavailable', readonly: true, isOverride: false, overrideRecordId: null };
  }

  let value = null;
  let error = null;
  try {
    const ctx = buildDerivedContext(st, rowIdx, colIdx, att, cfg);
    if (cfg.mode === 'function') {
      const body = String(cfg.fn || '').trim();
      if (!body) throw new Error('derived: no function body defined');
      value = evaluateFunctionBody(body, ctx);
    } else {
      const expr = String(cfg.expression || '').trim();
      if (!expr) throw new Error('derived: no expression defined');
      value = evaluateExpression(expr, ctx);
    }
  } catch (e) {
    error = (e && e.message) ? e.message : String(e);
    value = null;
  }
  const options = (cfg.options && typeof cfg.options === 'object') ? cfg.options : {};
  return { kind: 'derived', value, type: cfg.type || 'string', options, error, readonly: true };
}

/**
 * @private
 * Computes a stable signature from the DECLARED dependencies of a derived field,
 * used as part of the cache key. Returns null when nothing is declared (which
 * disables caching for that field — recompute on demand).
 * @returns {string|null}
 */
function dependencySignature(st, rowIdx, cfg) {
  const deps = cfg.dependencies || {};
  const atts = Array.isArray(deps.atts) ? deps.atts : [];
  const rels = Array.isArray(deps.relations) ? deps.relations : [];
  if (atts.length === 0 && rels.length === 0) return null;
  const row = (st.relation.items || [])[rowIdx];
  const names = st.columnNames || [];
  const parts = [];
  for (const a of atts) {
    const i = names.indexOf(a);
    let v;
    try { v = JSON.stringify(i >= 0 && row ? row[i] : undefined); } catch (e) { v = '∅'; }
    parts.push(a + '=' + v);
  }
  const all = _deps.all_entities || {};
  for (const r of rels) {
    const e = all[r];
    parts.push(r + '#' + ((e && Array.isArray(e.items)) ? e.items.length : 0));
  }
  return parts.join('|');
}

const _CACHE_MAX = 5000;

/**
 * Unified resolver for a derived cell (lookup OR generic derived). Returns null for
 * non-derived columns so callers fall back to the normal value path.
 *
 * The result always carries the presentation `type` to render with and is read-only.
 * For generic derived fields, evaluation errors are returned in `error` (not thrown).
 * Optional caching (when `att.derived.cache` is true and dependencies are declared)
 * is applied transparently here.
 *
 * @param {Object} st - Relation state.
 * @param {number} rowIdx - Row index in st.relation.items.
 * @param {number} colIdx - Column index.
 * @returns {{ kind:string, value:*, type:string, error:(string|null), readonly:boolean }|null}
 */
export function resolveDerivedCell(st, rowIdx, colIdx) {
  if (!st || !st.relation) return null;
  const att = _deps.getAtt ? _deps.getAtt(st, colIdx) : null;
  const kind = getDerivedKind(att);
  if (kind === null) return null;

  if (kind === 'lookup') {
    const cfg = _deps.getLookupConfig(att);
    const resolved = _deps.resolveLookupPath(st, rowIdx, (cfg && cfg.path) || '');
    const lkErr = resolved.error || null;
    const showable = lkErr && (lkErr.severity === 'error' || lkErr.severity === 'warning');
    return {
      kind: 'lookup',
      value: resolved.value,
      type: resolved.targetType || 'string',
      error: null,
      errorInfo: showable ? lkErr : null,
      readonly: true
    };
  }

  // kind === 'derived'
  const cfg = getDerivedConfig(att);
  if (!cfg.cache) return computeDerivedResult(st, rowIdx, colIdx, att, cfg);

  const sig = dependencySignature(st, rowIdx, cfg);
  if (sig == null) return computeDerivedResult(st, rowIdx, colIdx, att, cfg);

  const colName = (st.columnNames && st.columnNames[colIdx]) || '';
  const recordId = getStableRecordIdForRow(st, rowIdx);
  const override = recordId ? getDerivedRecordOverride(cfg, recordId, colName) : null;
  const overrideSig = override ? ('|ov=' + override.formula) : '';
  const ver = st._derivedVersion || 0;

  const cache = st._derivedCache || (st._derivedCache = new Map());
  const key = ver + ':' + colIdx + ':' + rowIdx + ':' + sig + overrideSig;
  if (cache.has(key)) return cache.get(key);
  const result = computeDerivedResult(st, rowIdx, colIdx, att, cfg);
  // Never cache error results so broken references/cycles always surface freshly
  // and never reuse a stale cached value.
  if (!result.error) {
    if (cache.size >= _CACHE_MAX) cache.clear();
    cache.set(key, result);
  }
  return result;
}

/**
 * Computes a one-off preview of a derived cell against a sample row using an
 * IN-PROGRESS config (not yet persisted to the att). Used by the authoring UI to
 * show a live result/error as the expression/function is edited.
 *
 * Unlike {@link resolveDerivedCell} this never reads the saved att.derived: the
 * caller passes the working config directly. Caching is intentionally bypassed.
 *
 * @param {Object} st - Relation state.
 * @param {number} colIdx - Column index (used only for the field name in context).
 * @param {Object} cfg - Working derived config (mode, expression/fn, type, options, ...).
 * @param {number} [rowIdx=0] - Row index to evaluate against (defaults to the first row).
 * @returns {{ value:*, type:string, error:(string|null), empty:boolean, rowIdx:number }}
 */
export function previewDerivedCell(st, colIdx, cfg, rowIdx = 0) {
  const merged = { ...DEFAULT_DERIVED_CONFIG, ...(cfg || {}) };
  const type = merged.type || 'string';
  if (!st || !st.relation) {
    return { value: null, type, error: null, empty: true, rowIdx: -1 };
  }
  const items = st.relation.items || [];
  if (items.length === 0) {
    return { value: null, type, error: null, empty: true, rowIdx: -1 };
  }
  const ri = (Number.isInteger(rowIdx) && rowIdx >= 0 && rowIdx < items.length) ? rowIdx : 0;
  const res = computeDerivedResult(st, ri, colIdx, null, merged);
  return { value: res.value, type: res.type, options: res.options, error: res.error, empty: false, rowIdx: ri };
}

/**
 * Clears the optional derived-value cache for a relation. Safe to call any time:
 * the cache is only an optimization. Callers may invoke this after bulk data
 * mutations to force recompute, though declared-dependency keying already keeps
 * results correct without it.
 * @param {Object} st - Relation state.
 */
export function clearDerivedCache(st) {
  if (!st) return;
  if (st._derivedCache) st._derivedCache.clear();
  if (st._ssParserCache) st._ssParserCache = null;
  st._derivedVersion = (st._derivedVersion || 0) + 1;
}

/**
 * RBAC gate for AUTHORING derived functions (a client-side code-execution vector).
 * Returns true when the user may create/edit derived functions. Defaults to allow
 * when no RBAC rule denies it (consistent with the rest of the RBAC model).
 *
 * @param {string} [username] - Username; defaults to window.currentUser.
 * @returns {boolean}
 */
export function canAuthorDerived(username) {
  const u = username || (typeof window !== 'undefined' ? window.currentUser : '') || '';
  if (_deps.checkPermission) return _deps.checkPermission('feature', 'derived_authoring', 'create', u);
  return true;
}
