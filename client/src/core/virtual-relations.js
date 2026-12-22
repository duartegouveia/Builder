/**
 * Virtual (editable join) relations.
 *
 * An advanced-search join can produce a first-class VIRTUAL relation: a composite
 * table whose rows place columns from several source relations side-by-side. The
 * virtual relation stores NO own data — it mirrors the originals. Each virtual
 * column and cell carries provenance (which source relation, which source record,
 * which source field) so edits/creates/deletes write back to the ORIGINAL source
 * relations and flow through the existing diff-based sync mechanism.
 *
 * Columns whose provenance is lost (group by, aggregations, derived) are rendered
 * read-only. Editing a record that is shared across several composite rows warns
 * how many rows are affected.
 *
 * Uses a dependency-injection pattern (`_deps`) to reach the heavy
 * relation-builder helpers without creating circular imports.
 */

import { stampAuditFields } from './audit.js';
import { logOperation } from './utils.js';
import { relationsRegistry } from './state.js';
import { checkPermission as rbacCheckPermission } from './rbac.js';
import { isAssociationAtt, buildImportedAssociation } from './associations.js';

import { sameKey } from './search-keys.js';
import { joinIssue } from '../ui/search-validation.js';
import { getFieldRefValue } from '../ui/field-tree-selector.js';

let _deps = {};

/**
 * Injects dependencies from the main relation-builder module.
 * @param {Object} deps - { getAllEntities, resolveAttColumns, renderTable, recomputeRelation, t, tf, showToast, checkPermission, syncCounterpartAssociation }
 */
export function setVirtualRelationsDeps(deps) {
  _deps = deps || {};
}

function getAllEntities() { return _deps.getAllEntities ? _deps.getAllEntities() : {}; }
/**
 * RBAC permission gate. Uses the injected checkPermission when provided (tests),
 * otherwise the real RBAC engine (which fails open when no RBAC is configured).
 */
function checkPermission(resourceType, resourceId, action, username) {
  const fn = _deps.checkPermission || rbacCheckPermission;
  try { return fn(resourceType, resourceId, action, username); } catch (_) { return true; }
}
/** @returns {string|undefined} The current user, for RBAC checks. */
function currentUser() { return (typeof window !== 'undefined' && window.currentUser) || undefined; }
/** @returns {boolean} Whether a source relation is configured read-only. */
function isSourceReadOnly(srcRel) {
  return !!(srcRel && srcRel.rel_options && srcRel.rel_options.editable === false);
}
function resolveAttColumns(cols) { return _deps.resolveAttColumns ? _deps.resolveAttColumns(cols) : { names: [], types: [], atts: [] }; }
function renderTable(st) { if (_deps.renderTable) _deps.renderTable(st); }
function recomputeRelation(st) { if (_deps.recomputeRelation) try { _deps.recomputeRelation(st); } catch (_) {} }
function t(k) { return (_deps.t || (typeof window !== 'undefined' && window.t) || function (x) { return x; })(k); }
function tf(k, p) { return (_deps.tf || (typeof window !== 'undefined' && window.tf) || function (x) { return x; })(k, p); }
function showToast(msg, type) { if (_deps.showToast) _deps.showToast(msg, type); }

/** Column kinds whose value can be safely written back to a source scalar cell. */
const WRITABLE_KINDS = new Set([
  'string', 'textarea', 'int', 'float', 'number', 'boolean', 'date', 'datetime',
  'time', 'select', 'radio', 'color', 'password', 'email', 'tel', 'url', 'search',
  'range', 'html', 'guid', 'ulid', 'isbn', 'fid'
]);

/**
 * Builds a lightweight state-like object for a source relation so audit/log
 * helpers (which expect st.columnNames / st.columnAtts / st.relation) work.
 * @param {string} relationName
 * @param {Object} srcRel - The source relation object from the entity registry.
 * @param {Object} [resolved] - Pre-resolved column info; computed if omitted.
 * @returns {Object} A minimal relation state.
 */
function makeSourceState(relationName, srcRel, resolved) {
  const r = resolved || resolveAttColumns(srcRel.columns || {});
  return {
    uid: 'virtual-src:' + relationName,
    relation: srcRel,
    columnNames: r.names,
    columnTypes: r.types,
    columnAtts: r.atts
  };
}

/** @returns {number} index of the 'id' column for a resolved relation, or -1. */
function idColumnIndex(resolved) {
  return resolved.types.indexOf('id');
}

/**
 * Stable identity for an overwritable source record, used to build the
 * per-record/per-column overwrite allowlist key (see {@link overwriteKey}).
 *
 * With an id column the id value identifies the record. WITHOUT one, every
 * ID-less record would otherwise collapse to the same identity (`null`), so
 * deselecting one such record in the overwrite-confirm dialog would spare every
 * other ID-less record of that relation. We fall back to the record's position in
 * the source `items` array, which is stable across an import batch: the upsert
 * only mutates matched rows in place and appends brand-new ones — it never
 * reorders or deletes — so a pre-existing record keeps its index between the
 * dry-run preview and the commit. The `@idx:` prefix keeps the synthetic id in a
 * namespace distinct from any real id (only used when there is no id column at
 * all) and free of NUL separators so it survives DOM round-trips.
 * @param {number} idIdx - Index of the id column, or < 0 when there is none.
 * @param {Array} row - The matched source record.
 * @param {number} rowIdx - The record's position in the source `items` array.
 * @returns {*}
 */
function recordOverwriteId(idIdx, row, rowIdx) {
  return idIdx >= 0 ? row[idIdx] : ('@idx:' + rowIdx);
}

/**
 * Builds a human-recognizable label for a source record that has NO id column,
 * so the overwrite-confirm dialog can show something meaningful instead of the
 * synthetic `@idx:N` identity. The matched value comes first (it is what the user
 * keyed the upsert on), followed by the next non-empty field values, capped so the
 * label stays short. Returns null when the record carries no displayable value.
 * Only the displayed label is derived here — the record's internal identity used
 * for the overwrite allowlist ({@link recordOverwriteId}) is left untouched.
 * @param {{names:Array<string>}} resolved - Resolved source columns.
 * @param {Array} row - The matched source record.
 * @param {number} matchColIdx - Index of the column the upsert matched on.
 * @param {number} idIdx - Index of the id column, or < 0 when there is none.
 * @returns {string|null}
 */
function friendlyRecordLabel(resolved, row, matchColIdx, idIdx) {
  if (!row) return null;
  const parts = [];
  const push = (i) => {
    if (i == null || i < 0) return;
    const val = row[i];
    if (val == null || String(val) === '') return;
    parts.push(String(val));
  };
  push(matchColIdx);
  for (let i = 0; i < row.length && parts.length < 3; i++) {
    if (i === idIdx || i === matchColIdx) continue;
    push(i);
  }
  return parts.length ? parts.join(' · ') : null;
}

/**
 * Finds the currently-open relation instance (if any) for a relation name so it
 * can be re-rendered and have its pending sync ops recomputed after write-back.
 * @param {string} relationName
 * @returns {Object|null} The open relation state, or null.
 */
function findOpenInstance(relationName) {
  for (const st of relationsRegistry) {
    if (st && st.relation && !st.relation._virtual && st.relation.name === relationName) return st;
  }
  return null;
}

/**
 * Whether a source column at `srcColIdx` (resolved kind) can be edited via the
 * virtual view. id and non-scalar/derived kinds are read-only.
 * @param {string} kind
 * @param {Object|null} att
 * @returns {{editable:boolean, reason:string|null, importable:boolean}}
 */
function columnEditability(kind, att) {
  if (kind === 'id') return { editable: false, reason: 'id', importable: false };
  if (att && att.readonly) return { editable: false, reason: 'source_readonly', importable: false };
  if (att && (att.derived || att.expression || att.formula)) return { editable: false, reason: 'derived', importable: false };
  if (!WRITABLE_KINDS.has(kind)) {
    // Association columns are not freely inline-editable, but a picked/typed
    // counterpart id CAN be supplied at import time and converted into a
    // first-class association object (see convertImportedAssociationValue).
    if (isAssociationAtt(att)) return { editable: false, reason: 'complex_type', importable: true };
    return { editable: false, reason: 'complex_type', importable: false };
  }
  return { editable: true, reason: null, importable: true };
}

/**
 * Clones a source column definition for the virtual relation, forcing read-only
 * when provenance/editability is lost.
 * @param {Object} srcRel - Source relation (for its `columns` map).
 * @param {string} srcColName - Source column key.
 * @param {boolean} editable - Whether the virtual column is editable.
 * @returns {*} A column definition (att object or string kind).
 */
function cloneColumnDef(srcRel, srcColName, editable) {
  const def = srcRel.columns ? srcRel.columns[srcColName] : null;
  if (def && typeof def === 'object') {
    const copy = { ...def };
    if (!editable) copy.readonly = true;
    return copy;
  }
  // Plain string kind. Wrap into an att object only when we must force read-only.
  if (!editable) return { attribute_kind: [def || 'string'], readonly: true };
  return def || 'string';
}

/**
 * Joins the current virtual context with a target relation, producing composite
 * rows and extended provenance.
 *
 * @param {Object} vctx - Current context:
 *   { names, defs, items, colProv, rowProv, segments, usedNames }
 * @param {Object} joinOp - { joinType, withRelation, onColumns:[{left,right}] }
 * @returns {Object} A new virtual context.
 */
function joinContext(vctx, joinOp) {
  const rightName = joinOp.withRelation;
  const rightRel = getAllEntities()[rightName];
  if (!rightRel?.columns || !Array.isArray(rightRel.items)) {
    throw new Error(tf('relation.virtual.err_no_relation', { name: rightName || '?' }));
  }
  const rightResolved = resolveAttColumns(rightRel.columns || {});
  const rightIdIdx = idColumnIndex(rightResolved);
  const joinType = joinOp.joinType;
  const left = { columnNames: vctx.names, columnTypes: vctx.types, relation: { columns: Object.fromEntries(vctx.names.map((name,i) => [name, vctx.defs[i]])) } };
  const right = makeSourceState(rightName, rightRel, rightResolved);
  const issue = joinIssue(left, right, joinOp, t);
  if (issue) throw new Error(issue);
  const onColumns = joinType === 'cross' ? [] : joinOp.onColumns;
  const matchesPair = (l, r) => onColumns.every(m => sameKey(getFieldRefValue(l, m.left, left), getFieldRefValue(r, m.right, right)));
  const segmentId = vctx.segments.length;

  // Build right-side column metadata (names disambiguated against existing ones).
  const rightCols = rightResolved.names.map((name, i) => {
    const ed = columnEditability(rightResolved.types[i], rightResolved.atts[i]);
    let vname = name;
    if (vctx.usedNames.has(vname)) vname = rightName + '.' + name;
    let guard = 2;
    while (vctx.usedNames.has(vname)) { vname = rightName + '.' + name + '#' + guard; guard++; }
    vctx.usedNames.add(vname);
    return {
      vname,
      def: cloneColumnDef(rightRel, name, ed.editable),
      prov: { segmentId, relationName: rightName, sourceColIdx: i, sourceColName: name, editable: ed.editable, reason: ed.reason, importable: ed.importable }
    };
  });

  const emptyRight = rightResolved.names.map(() => null);
  const newItems = [];
  const newRowProv = [];

  const pushCombined = (leftValues, leftProv, rRow) => {
    const rId = (rRow && rightIdIdx >= 0) ? rRow[rightIdIdx] : null;
    const rValues = rRow ? rightResolved.names.map((_, i) => rRow[i]) : emptyRight.slice();
    newItems.push([...leftValues, ...rValues]);
    const prov = leftProv.slice();
    prov[segmentId] = rRow ? { relationName: rightName, recordId: rId } : null;
    newRowProv.push(prov);
  };

  if (joinType === 'cross') {
    vctx.items.forEach((leftValues, li) => {
      rightRel.items.forEach(rRow => pushCombined(leftValues, vctx.rowProv[li], rRow));
    });
  } else if (joinType === 'right') {
    // Emit one composite row per right record, attaching a matching left if any.
    rightRel.items.forEach(rRow => {
      let found = false;
      vctx.items.forEach((row, i) => {
        if (!matchesPair(row, rRow)) return;
        found = true;
        pushCombined(row, vctx.rowProv[i], rRow);
      });
      if (!found) {
        const nullLeftValues = vctx.names.map(() => null);
        const nullLeftProv = vctx.segments.map(() => null);
        pushCombined(nullLeftValues, nullLeftProv, rRow);
      }
    });
  } else {
    // inner / left
    vctx.items.forEach((leftValues, li) => {
      const matches = rightRel.items.filter(row => matchesPair(leftValues, row));
      if (matches.length > 0) {
        matches.forEach(rRow => pushCombined(leftValues, vctx.rowProv[li], rRow));
      } else if (joinType === 'left') {
        pushCombined(leftValues, vctx.rowProv[li], null);
      }
    });
  }

  return {
    types: [...vctx.types, ...rightResolved.types],
    names: [...vctx.names, ...rightCols.map(c => c.vname)],
    defs: [...vctx.defs, ...rightCols.map(c => c.def)],
    colProv: [...vctx.colProv, ...rightCols.map(c => c.prov)],
    items: newItems,
    rowProv: newRowProv,
    segments: [...vctx.segments, { id: segmentId, relationName: rightName, idColIdx: rightIdIdx }],
    usedNames: vctx.usedNames,
    joinKeys: [...(vctx.joinKeys || []), { segmentId, onColumns, joinType }]
  };
}

/**
 * Builds an editable virtual relation from a pipeline that contains at least one
 * join. Filters/sets preceding the first join narrow the left (base) side; each
 * join op appends a source relation's columns as a new provenance segment. If a
 * group-by op appears anywhere, the resulting columns lose provenance and the
 * whole virtual relation is marked read-only.
 *
 * @param {Object} st - The base relation state.
 * @param {Array} pipeline - Advanced-search pipeline ops.
 * @param {string} mode - 'subtractive' | 'additive' (only subtractive narrowing supported for the base).
 * @returns {{ ok:boolean, relation?:Object, error?:string }}
 */
export function buildVirtualRelationFromPipeline(st, pipeline, mode) {
  const ops = pipeline || [];
  const firstJoinIdx = ops.findIndex(o => o && o.type === 'join');
  if (firstJoinIdx === -1) {
    return { ok: false, error: t('relation.virtual.err_no_join') };
  }

  // 1) Narrow the base/left side using filter/set ops that precede the first join.
  const preOps = ops.slice(0, firstJoinIdx).filter(o => o.type === 'filter' || o.type === 'set' || !o.type);
  const items = st.relation.items.slice();
  const working = { ...st, relation: { ...st.relation, items } };
  const context = { items, virtualRowOrigins: new Map() };
  let leftIndices = items.map((_, i) => i);
  if (_deps.executePipelineOp && preOps.length > 0) {
    for (const op of preOps) {
      leftIndices = _deps.executePipelineOp(working, op, leftIndices, context);
    }
  }

  const baseName = st.relation.name || t('relation.virtual.base');
  const baseIdIdx = st.columnTypes.indexOf('id');
  const usedNames = new Set();

  const baseNames = [];
  const baseDefs = [];
  const baseColProv = [];
  st.columnNames.forEach((name, i) => {
    let vname = name;
    while (usedNames.has(vname)) vname = baseName + '.' + vname;
    usedNames.add(vname);
    const ed = columnEditability(st.columnTypes[i], st.columnAtts ? st.columnAtts[i] : null);
    baseNames.push(vname);
    baseDefs.push(cloneColumnDef(st.relation, name, ed.editable));
    baseColProv.push({ segmentId: 0, relationName: baseName, sourceColIdx: i, sourceColName: name, editable: ed.editable, reason: ed.reason, importable: ed.importable });
  });

  let vctx = {
    names: baseNames,
    types: st.columnTypes,
    defs: baseDefs,
    colProv: baseColProv,
    items: leftIndices.map(i => items[i].slice()),
    rowProv: leftIndices.map(i => [i >= st.relation.items.length ? null : { relationName: baseName, recordId: baseIdIdx >= 0 ? items[i][baseIdIdx] : null }]),
    segments: [{ id: 0, relationName: baseName, idColIdx: baseIdIdx }],
    usedNames,
    joinKeys: []
  };

  // 2) Apply each join (and detect provenance-losing group-by ops).
  const provenanceLost = ops.some(op => op.type === 'groupby');
  try {
    for (let k = firstJoinIdx; k < ops.length; k++) {
      const op = ops[k];
      if (op.type === 'join') vctx = joinContext(vctx, op);
    }
  } catch (e) {
    return { ok: false, error: e.message || String(e) };
  }

  // 3) Assemble the relation object.
  const columns = {};
  vctx.names.forEach((name, i) => {
    let def = vctx.defs[i];
    if (provenanceLost) {
      vctx.colProv[i].editable = false;
      vctx.colProv[i].importable = false;
      vctx.colProv[i].reason = vctx.colProv[i].reason || 'aggregation';
      if (def && typeof def === 'object') def = { ...def, readonly: true };
      else def = { attribute_kind: [def || 'string'], readonly: true };
    }
    columns[name] = def;
  });

  const relName = vctx.segments.map(s => s.relationName).join(' ⋈ ');
  const relation = {
    pot: 'relation',
    name: relName,
    columns,
    items: vctx.items,
    log: [],
    rel_options: {
      editable: true,
      show_id: true,
      general_view_options: ['Table', 'Cards'],
      general_always_visible_options: ['New', 'Edit', 'Delete', 'View']
    },
    _virtual: {
      base: baseName,
      segments: vctx.segments,
      colProv: vctx.colProv,
      rowProv: vctx.rowProv,
      joinKeys: vctx.joinKeys,
      provenanceLost
    }
  };

  return { ok: true, relation };
}

/** @returns {boolean} Whether `rel` is an editable virtual relation. */
export function isVirtualRelation(rel) {
  return !!(rel && rel._virtual);
}

/**
 * Resolves the provenance of a virtual cell.
 * @param {Object} rel - Virtual relation.
 * @param {number} rowIdx
 * @param {number} colIdx
 * @returns {{editable:boolean, reason:string|null, relationName?:string, recordId?:*, sourceColIdx?:number, sourceColName?:string}}
 */
export function getVirtualCellProvenance(rel, rowIdx, colIdx) {
  const v = rel && rel._virtual;
  if (!v) return { editable: false, reason: 'not_virtual' };
  const cp = v.colProv[colIdx];
  if (!cp) return { editable: false, reason: 'no_column' };
  if (!cp.editable) return { editable: false, reason: cp.reason || 'readonly' };
  const prov = (v.rowProv[rowIdx] || [])[cp.segmentId];
  if (!prov || prov.recordId == null) return { editable: false, reason: 'no_record' };
  return {
    editable: true, reason: null,
    relationName: prov.relationName, recordId: prov.recordId,
    sourceColIdx: cp.sourceColIdx, sourceColName: cp.sourceColName, segmentId: cp.segmentId
  };
}

/**
 * Counts how many composite rows reference the same source record as the cell at
 * (rowIdx, colIdx) — i.e. how many virtual rows an edit to that record affects.
 * @param {Object} rel - Virtual relation.
 * @param {number} rowIdx
 * @param {number} colIdx
 * @returns {number}
 */
export function countVirtualSharedImpact(rel, rowIdx, colIdx) {
  const prov = getVirtualCellProvenance(rel, rowIdx, colIdx);
  if (!prov.editable) return 0;
  const v = rel._virtual;
  let count = 0;
  for (let r = 0; r < v.rowProv.length; r++) {
    const p = (v.rowProv[r] || [])[prov.segmentId];
    if (p && p.relationName === prov.relationName && String(p.recordId) === String(prov.recordId)) count++;
  }
  return count;
}

/**
 * Mirrors a written-back value into every virtual row/column that shares the same
 * source record + source field, keeping the virtual view consistent.
 * @returns {number} Number of virtual cells updated.
 */
function mirrorVirtualValue(rel, relationName, recordId, sourceColIdx, segmentId, newValue) {
  const v = rel._virtual;
  let updated = 0;
  for (let r = 0; r < v.rowProv.length; r++) {
    const p = (v.rowProv[r] || [])[segmentId];
    if (!p || p.relationName !== relationName || String(p.recordId) !== String(recordId)) continue;
    for (let c = 0; c < v.colProv.length; c++) {
      const cp = v.colProv[c];
      if (cp.segmentId === segmentId && cp.sourceColIdx === sourceColIdx) {
        rel.items[r][c] = newValue;
        updated++;
      }
    }
  }
  return updated;
}

/**
 * Resolves the virtual column index for one side of a join-key mapping.
 *  - 'left'  : the stored index is already a virtual column index, because the
 *              left side of a join references the cumulative left-hand columns,
 *              which map 1:1 onto the final virtual column indices.
 *  - 'right' : the stored index is a SOURCE column index within the joined
 *              segment's relation, so we look it up in colProv.
 * @returns {number} The virtual column index, or -1 if not found.
 */
function joinKeySideVColIdx(v, segmentId, side, idx) {
  if (idx == null) return -1;
  if (side === 'left') return idx;
  for (let c = 0; c < v.colProv.length; c++) {
    const cp = v.colProv[c];
    if (cp && cp.segmentId === segmentId && cp.sourceColIdx === idx) return c;
  }
  return -1;
}

/**
 * Lists the join-key pairings the virtual column `colIdx` participates in. For
 * each mapping where `colIdx` is one side of the join, returns the paired
 * (counterpart) virtual column index — the column that must stay equal for the
 * join to keep matching.
 * @param {Object} rel - Virtual relation.
 * @param {number} colIdx
 * @returns {Array<{pairedColIdx:number}>}
 */
export function getVirtualJoinKeyLinks(rel, colIdx) {
  const v = rel && rel._virtual;
  if (!v) return [];
  const links = [];
  (v.joinKeys || []).forEach(jk => {
    (jk.onColumns || []).forEach(m => {
      if (!m || m.left == null || m.right == null) return;
      const leftV = joinKeySideVColIdx(v, jk.segmentId, 'left', m.left);
      const rightV = joinKeySideVColIdx(v, jk.segmentId, 'right', m.right);
      if (colIdx === leftV && rightV >= 0 && rightV !== leftV) links.push({ pairedColIdx: rightV });
      else if (colIdx === rightV && leftV >= 0 && leftV !== rightV) links.push({ pairedColIdx: leftV });
    });
  });
  return links;
}

/**
 * Describes whether editing the cell at (rowIdx, colIdx) touches a join key and,
 * if so, whether the change can be cascaded to the linked record(s) to keep the
 * join consistent. Pure (no mutation) — used by the UI to warn/confirm before a
 * write.
 * @param {Object} rel - Virtual relation.
 * @param {number} rowIdx
 * @param {number} colIdx
 * @returns {{isJoinKey:boolean, cascadable:boolean, breaks:boolean,
 *   pairs:Array<{relationName:string, sourceColName:string, recordCount:number, editable:boolean}>}}
 */
export function describeVirtualJoinKeyEdit(rel, rowIdx, colIdx) {
  const out = { isJoinKey: false, cascadable: false, breaks: false, pairs: [] };
  const v = rel && rel._virtual;
  if (!v) return out;
  const prov = getVirtualCellProvenance(rel, rowIdx, colIdx);
  if (!prov.editable) return out;
  const links = getVirtualJoinKeyLinks(rel, colIdx);
  if (links.length === 0) return out;
  out.isJoinKey = true;
  links.forEach(link => {
    const pairedCp = v.colProv[link.pairedColIdx];
    if (!pairedCp) return;
    const records = new Set();
    for (let r = 0; r < v.rowProv.length; r++) {
      const editedP = (v.rowProv[r] || [])[prov.segmentId];
      if (!editedP || editedP.relationName !== prov.relationName || String(editedP.recordId) !== String(prov.recordId)) continue;
      const pairedP = (v.rowProv[r] || [])[pairedCp.segmentId];
      if (pairedP && pairedP.recordId != null) records.add(pairedP.relationName + '\u0000' + pairedP.recordId);
    }
    if (records.size === 0) return;
    const editable = !!pairedCp.editable;
    out.pairs.push({ relationName: pairedCp.relationName, sourceColName: pairedCp.sourceColName, recordCount: records.size, editable });
    if (editable) out.cascadable = true; else out.breaks = true;
  });
  return out;
}

/**
 * Cascades a join-key value change to the counterpart (paired) source records so
 * the join keeps matching. For every virtual row that references the edited
 * record, the paired column's linked source record is updated to `newValue`
 * (stamped, logged and mirrored). Counterpart columns that are not editable
 * (e.g. an id / derived column) cannot be rewritten safely, so they are skipped
 * and reported via `broke`.
 *
 * @param {Object} rel - Virtual relation.
 * @param {number} colIdx - The edited virtual column.
 * @param {Object} prov - Provenance of the edited cell (segmentId, relationName, recordId, sourceColIdx).
 * @param {*} newValue
 * @param {boolean} doCascade - When false, no counterpart is written (link breaks).
 * @returns {{isJoinKey:boolean, cascaded:number, relations:Array<string>, broke:boolean}}
 */
function cascadeJoinKeyValue(rel, colIdx, prov, newValue, doCascade) {
  const v = rel._virtual;
  const links = getVirtualJoinKeyLinks(rel, colIdx);
  const result = { isJoinKey: links.length > 0, cascaded: 0, relations: [], broke: false };
  if (links.length === 0) return result;

  const relSet = new Set();
  const processed = new Set();

  links.forEach(link => {
    const pairedCp = v.colProv[link.pairedColIdx];
    if (!pairedCp) return;
    const pairedEditable = !!pairedCp.editable;

    for (let r = 0; r < v.rowProv.length; r++) {
      const editedP = (v.rowProv[r] || [])[prov.segmentId];
      if (!editedP || editedP.relationName !== prov.relationName || String(editedP.recordId) !== String(prov.recordId)) continue;
      const pairedP = (v.rowProv[r] || [])[pairedCp.segmentId];
      if (!pairedP || pairedP.recordId == null) continue;

      // Skip the edited cell itself (self-join referencing the same record/column).
      if (pairedP.relationName === prov.relationName && String(pairedP.recordId) === String(prov.recordId) && pairedCp.sourceColIdx === prov.sourceColIdx) continue;

      if (!pairedEditable || !doCascade) { result.broke = true; continue; }

      const key = pairedP.relationName + '\u0000' + pairedP.recordId + '\u0000' + pairedCp.sourceColIdx;
      if (processed.has(key)) continue;
      processed.add(key);

      const pairedRel = getAllEntities()[pairedP.relationName];
      if (!pairedRel || !pairedRel.items) continue;
      const pairedResolved = resolveAttColumns(pairedRel.columns || {});
      const pairedIdIdx = idColumnIndex(pairedResolved);
      const pairedRow = pairedRel.items.find(rr => pairedIdIdx >= 0 && String(rr[pairedIdIdx]) === String(pairedP.recordId));
      if (!pairedRow) continue;

      const oldPaired = pairedRow[pairedCp.sourceColIdx];
      if (String(oldPaired ?? '') === String(newValue ?? '')) continue; // already consistent

      pairedRow[pairedCp.sourceColIdx] = newValue;
      const pSt = makeSourceState(pairedP.relationName, pairedRel, pairedResolved);
      try { stampAuditFields(pSt, pairedRow, false); } catch (_) {}
      logOperation(pSt, {
        op: 'virtual_writeback', id: pairedP.recordId,
        column: pairedCp.sourceColName, old: oldPaired, new: newValue, joinKeyCascade: true
      });

      mirrorVirtualValue(rel, pairedP.relationName, pairedP.recordId, pairedCp.sourceColIdx, pairedCp.segmentId, newValue);
      result.cascaded++;
      relSet.add(pairedP.relationName);

      const openPaired = findOpenInstance(pairedP.relationName);
      if (openPaired) { renderTable(openPaired); recomputeRelation(openPaired); }
    }
  });

  result.relations = Array.from(relSet);
  return result;
}

/**
 * Writes a single virtual cell value back to its source relation record, stamps
 * audit fields, logs the operation, mirrors the value across shared virtual rows,
 * and re-renders/recomputes any open source instance.
 *
 * When the edited cell is a JOIN KEY (a column the join was built on), changing
 * only the source record would silently desynchronise the linked record(s): the
 * two records would stop matching and the join would go stale. To prevent this,
 * the new value is cascaded into the paired join column on every linked source
 * record so the join stays consistent. If a paired column cannot be rewritten
 * safely (e.g. it is an id/derived/read-only column), the cascade is skipped and
 * the caller is told the link will break (via `joinKeyBroke`) so it can warn the
 * user. Pass `opts.cascadeJoinKeys === false` to suppress the cascade (the result
 * then reports `joinKeyBroke: true` when a join key was edited).
 *
 * @param {Object} rel - Virtual relation.
 * @param {number} rowIdx
 * @param {number} colIdx
 * @param {*} newValue
 * @param {{cascadeJoinKeys?:boolean}} [opts]
 * @returns {{ok:boolean, reason?:string, relationName?:string, affectedRows?:number,
 *   joinKey?:boolean, joinKeyCascaded?:number, joinKeyRelations?:Array<string>, joinKeyBroke?:boolean}}
 */
export function writeBackVirtualCell(rel, rowIdx, colIdx, newValue, opts) {
  const cascadeJoinKeys = !(opts && opts.cascadeJoinKeys === false);
  const prov = getVirtualCellProvenance(rel, rowIdx, colIdx);
  if (!prov.editable) return { ok: false, reason: prov.reason };

  const srcRel = getAllEntities()[prov.relationName];
  if (!srcRel || !srcRel.items) return { ok: false, reason: 'no_relation' };
  const resolved = resolveAttColumns(srcRel.columns || {});
  const idIdx = idColumnIndex(resolved);
  const srcRow = srcRel.items.find(r => idIdx >= 0 && String(r[idIdx]) === String(prov.recordId));
  if (!srcRow) return { ok: false, reason: 'record_missing' };

  const oldValue = srcRow[prov.sourceColIdx];
  if (oldValue === newValue) {
    return { ok: true, relationName: prov.relationName, affectedRows: 0 };
  }

  srcRow[prov.sourceColIdx] = newValue;
  const srcSt = makeSourceState(prov.relationName, srcRel, resolved);
  try { stampAuditFields(srcSt, srcRow, false); } catch (_) {}
  logOperation(srcSt, {
    op: 'virtual_writeback', id: prov.recordId,
    column: prov.sourceColName, old: oldValue, new: newValue
  });

  const affectedRows = mirrorVirtualValue(rel, prov.relationName, prov.recordId, prov.sourceColIdx, prov.segmentId, newValue);

  // Keep any join the edited column is a key of consistent by cascading the new
  // value into the linked counterpart record(s).
  const jk = cascadeJoinKeyValue(rel, colIdx, prov, newValue, cascadeJoinKeys);

  const open = findOpenInstance(prov.relationName);
  if (open) { renderTable(open); recomputeRelation(open); }

  const result = { ok: true, relationName: prov.relationName, affectedRows };
  if (jk.isJoinKey) {
    result.joinKey = true;
    result.joinKeyCascaded = jk.cascaded;
    result.joinKeyRelations = jk.relations;
    result.joinKeyBroke = jk.broke;
  }
  return result;
}

/**
 * Builds, per source segment, the choice options the new-record form needs to let
 * the user pick "create new" vs "use existing" and select an existing record.
 *
 * @param {Object} rel - Virtual relation.
 * @returns {Array<{segmentId:number, relationName:string, idColIdx:number, records:Array<{id:*, label:string}>}>}
 */
export function getVirtualSegmentChoices(rel) {
  const v = rel && rel._virtual;
  if (!v) return [];
  const entities = getAllEntities();
  return v.segments.map(seg => {
    const srcRel = entities[seg.relationName];
    const resolved = srcRel ? resolveAttColumns(srcRel.columns || {}) : { names: [], types: [] };
    const idIdx = idColumnIndex(resolved);
    // Pick a human-friendly label column: first writable string-ish, non-id column.
    let labelIdx = -1;
    for (let i = 0; i < resolved.types.length; i++) {
      if (i === idIdx) continue;
      const tp = resolved.types[i];
      if (tp === 'string' || tp === 'textarea' || tp === 'email' || tp === 'url') { labelIdx = i; break; }
    }
    const items = (srcRel && srcRel.items) ? srcRel.items : [];
    const records = items.map(r => {
      const id = idIdx >= 0 ? r[idIdx] : null;
      let label = labelIdx >= 0 ? r[labelIdx] : '';
      if (label && typeof label === 'object') label = '';
      return { id, label: String(label == null ? '' : label) };
    });
    return { segmentId: seg.id, relationName: seg.relationName, idColIdx: idIdx, records };
  });
}

/**
 * Creates a new record in each source segment of a virtual relation from a full
 * virtual row of values, OR links a segment to an ALREADY-EXISTING source record,
 * links them through the stored join keys, appends a new composite row +
 * provenance, and re-renders/recomputes open source instances.
 *
 * A segment can be resolved to an existing record two ways via `segmentChoices`:
 *   - `{ mode:'existing', recordId }` — link to a record chosen explicitly (used
 *     by the new-record form's per-segment chooser).
 *   - `{ mode:'match', matchColIdx, update? }` — match against existing records by
 *     the imported value of that source column (used by file import). A miss or
 *     empty value falls back to creating a new record. (A bare number is treated
 *     as a `match` column index for backward compatibility.) When `update` is
 *     true the matched record's other mapped editable columns are overwritten
 *     with the imported values (upsert); otherwise the record is left untouched.
 *
 * Existing records are never mutated by the link step: when one side is created
 * and the other is an existing record, the join column is written only on the
 * newly-created side so it matches the existing record.
 *
 * Builds the canonical key identifying one overwritable (record, column) pair so
 * the overwrite-confirmation dialog and the upsert write-back agree on exactly
 * which changes the user allowed. Must match how {@link previewVirtualUpdate}
 * reports records/columns (recordId from {@link recordOverwriteId} — the id
 * column value, or the source row index for ID-less relations — and column from
 * `sourceColName`).
 * @param {string} relationName
 * @param {*} recordId
 * @param {string} columnName
 * @returns {string}
 */
export function overwriteKey(relationName, recordId, columnName) {
  return relationName + '\u0000' + recordId + '\u0000' + columnName;
}

/**
 * Writes one editable virtual cell value into a source record cell, converting a
 * picked/typed counterpart id on an association column into a first-class
 * association relation object (the same shape the edit form produces). Mirrors
 * the regular import path's {@link resolveImportAssociationCells}. Non-association
 * cells, already-object cells, and null/unresolvable values pass through unchanged.
 *
 * @param {{atts?:Array}} resolved - The source relation's resolved columns.
 * @param {number} sourceColIdx - Index of the column being written.
 * @param {*} val - The imported value (a plain id string for associations).
 * @param {Array} [syncOut] - Collects per-link counterpart metadata for a later
 *   bidirectional sync ({counterpartName, counterpartAttName, foreignKey}).
 * @returns {*} The value to store (an association object, or the original value).
 */
function convertImportedAssociationValue(resolved, sourceColIdx, val, syncOut) {
  if (val == null || typeof val === 'object') return val;
  const att = resolved && Array.isArray(resolved.atts) ? resolved.atts[sourceColIdx] : null;
  if (!isAssociationAtt(att)) return val;
  const built = buildImportedAssociation(att, val);
  if (!built) return val;
  if (syncOut) {
    syncOut.push({
      counterpartName: built.counterpartName,
      counterpartAttName: built.counterpartAttName,
      foreignKey: built.foreignKey,
    });
  }
  return built.relation;
}

/**
 * Bidirectionally syncs the counterpart side of associations created on imported
 * source records, mirroring the edit-form / regular-import save path. No-op when
 * no `syncCounterpartAssociation` hook is injected (e.g. pure unit tests).
 *
 * @param {Array<{relationName:string, recordId:*, assocSync?:Array}>} created -
 *   The per-segment created/updated records, each carrying its `assocSync` meta.
 */
function syncImportedVirtualAssociations(created) {
  const sync = _deps.syncCounterpartAssociation;
  if (typeof sync !== 'function') return;
  created.forEach(c => {
    if (!c || !Array.isArray(c.assocSync) || c.assocSync.length === 0) return;
    const myRowId = String(c.recordId);
    c.assocSync.forEach(meta => {
      try {
        sync(meta.counterpartName, meta.foreignKey, c.relationName, myRowId, 'add', meta.counterpartAttName);
      } catch (_) {}
    });
  });
}

/**
 * @param {Object} rel - Virtual relation.
 * @param {Array} virtualRow - Values aligned to rel columns (editable cells used).
 * @param {Object<number,(number|{mode:string, recordId?:*, matchColIdx?:number})>} [segmentChoices]
 *   Per-segment choice keyed by segmentId (see modes above). Missing entries
 *   create a new record.
 * @param {Set<string>} [overwriteAllow]
 *   Optional per-record/per-column allowlist for the upsert (`update`) branch.
 *   When provided, a matched record's column is overwritten ONLY if its key
 *   (see {@link overwriteKey}) is present in the set. This lets the import
 *   overwrite-confirmation dialog let the user deselect specific records/fields
 *   they don't want changed. When omitted, every changed column is written
 *   (the previous all-or-nothing behaviour). New-record creation and linking
 *   are never affected by this allowlist.
 * @returns {{ok:boolean, reason?:string, created?:Array<{relationName:string,recordId:*,existing:boolean,matched:boolean}>, newCount?:number, existingCount?:number, matchedCount?:number}}
 */
export function createVirtualRecord(rel, virtualRow, segmentChoices, overwriteAllow) {
  const v = rel._virtual;
  if (!v) return { ok: false, reason: 'not_virtual' };
  if (v.provenanceLost) return { ok: false, reason: 'provenance_lost' };

  const choices = segmentChoices || {};
  const created = [];

  // Build/resolve one record per segment: a brand-new record from the editable
  // columns, a user-chosen existing record ('existing'), or an existing record
  // matched by a column value ('match', used by file import).
  for (const seg of v.segments) {
    const srcRel = getAllEntities()[seg.relationName];
    if (!srcRel || !srcRel.items) return { ok: false, reason: 'no_relation' };
    const resolved = resolveAttColumns(srcRel.columns || {});
    const idIdx = idColumnIndex(resolved);

    // Normalize the per-segment choice. A bare number means "match by column".
    let choice = choices[seg.id];
    if (typeof choice === 'number') choice = { mode: 'match', matchColIdx: choice };

    // (a) Explicit existing record chosen in the form.
    if (choice && choice.mode === 'existing') {
      const existingRow = srcRel.items.find(r => idIdx >= 0 && String(r[idIdx]) === String(choice.recordId));
      if (!existingRow) return { ok: false, reason: 'record_missing' };
      created.push({ relationName: seg.relationName, recordId: idIdx >= 0 ? existingRow[idIdx] : choice.recordId, row: existingRow, resolved, idIdx, existing: true, matched: false });
      continue;
    }

    // (b) Match an existing record by a column value (file import).
    if (choice && choice.mode === 'match' && choice.matchColIdx != null && choice.matchColIdx >= 0) {
      const matchColIdx = choice.matchColIdx;
      // Resolve the imported value for the match column from the virtual row.
      let matchVal;
      let haveMatchVal = false;
      v.colProv.forEach((cp, c) => {
        if (cp.segmentId === seg.id && cp.sourceColIdx === matchColIdx) { matchVal = virtualRow[c]; haveMatchVal = true; }
      });
      if (haveMatchVal && matchVal != null && String(matchVal) !== '') {
        const existingIdx = srcRel.items.findIndex(r => String(r[matchColIdx] ?? '') === String(matchVal));
        const existing = existingIdx >= 0 ? srcRel.items[existingIdx] : null;
        if (existing) {
          let updated = false;
          const assocSync = [];
          // Upsert: optionally overwrite the matched record's other editable
          // columns with the imported values. Only columns that actually carry
          // an imported value are written, so unmapped fields are left intact.
          if (choice.update) {
            // Identity must agree with previewVirtualUpdate (which builds the
            // overwrite allowlist) — including the ID-less fallback to row index.
            const recId = recordOverwriteId(idIdx, existing, existingIdx);
            v.colProv.forEach((cp, c) => {
              if (cp.segmentId !== seg.id || (!cp.editable && !cp.importable)) return;
              if (cp.sourceColIdx === idIdx) return;       // never touch the id
              if (cp.sourceColIdx === matchColIdx) return; // match key already equal
              const val = virtualRow[c];
              if (val == null) return;                     // skip unmapped columns
              if (String(existing[cp.sourceColIdx] ?? '') !== String(val)) {
                // Respect the per-record/per-column allowlist when one is supplied:
                // skip columns the user deselected in the overwrite-confirm dialog.
                if (overwriteAllow) {
                  const colName = cp.sourceColName || ('#' + cp.sourceColIdx);
                  if (!overwriteAllow.has(overwriteKey(seg.relationName, recId, colName))) return;
                }
                // Imported counterpart ids on association columns become first-class
                // association objects (collects counterpart-sync metadata).
                existing[cp.sourceColIdx] = convertImportedAssociationValue(resolved, cp.sourceColIdx, val, assocSync);
                updated = true;
              }
            });
            if (updated) {
              const srcSt = makeSourceState(seg.relationName, srcRel, resolved);
              try { stampAuditFields(srcSt, existing, false); } catch (_) {}
              logOperation(srcSt, { op: 'virtual_update', id: idIdx >= 0 ? existing[idIdx] : null });
            }
          }
          created.push({ relationName: seg.relationName, recordId: idIdx >= 0 ? existing[idIdx] : null, row: existing, resolved, idIdx, existing: true, matched: true, updated, assocSync });
          continue;
        }
      }
      // miss / empty value → fall through and create a new record.
    }

    const newRow = resolved.names.map(() => null);

    // Negative local id (mirrors getNextNegativeId semantics).
    if (idIdx >= 0) {
      let minId = 0;
      srcRel.items.forEach(r => { const n = parseInt(r[idIdx]); if (!isNaN(n) && n < minId) minId = n; });
      newRow[idIdx] = minId - 1;
    }

    // Copy editable virtual cell values into the matching source columns,
    // converting picked counterpart ids on association columns into first-class
    // association objects (collects counterpart-sync metadata).
    const assocSync = [];
    v.colProv.forEach((cp, c) => {
      if (cp.segmentId === seg.id && (cp.editable || cp.importable)) {
        newRow[cp.sourceColIdx] = convertImportedAssociationValue(resolved, cp.sourceColIdx, virtualRow[c], assocSync);
      }
    });

    srcRel.items.push(newRow);
    const srcSt = makeSourceState(seg.relationName, srcRel, resolved);
    try { stampAuditFields(srcSt, newRow, true); } catch (_) {}
    logOperation(srcSt, { op: 'virtual_create', id: idIdx >= 0 ? newRow[idIdx] : null });

    created.push({ relationName: seg.relationName, recordId: idIdx >= 0 ? newRow[idIdx] : null, row: newRow, resolved, idIdx, existing: false, matched: false, assocSync });
  }

  // Link segments through join keys. `created` is built in segment order, so
  // created[segmentId] is the record for that segment (handles self-joins too).
  // `existing` covers both explicit-existing and matched records, so an existing
  // record is never mutated by the link step.
  (v.joinKeys || []).forEach(jk => {
    const baseCreated = created[0];
    const segCreated = created[jk.segmentId];
    if (!baseCreated || !segCreated) return;
    (jk.onColumns || []).forEach(m => {
      if (segCreated.existing && baseCreated.existing) return; // both existing: don't mutate either
      if (segCreated.existing) {
        // base new, segment existing: match the new base to the existing record.
        if (segCreated.row[m.right] != null) baseCreated.row[m.left] = segCreated.row[m.right];
      } else {
        // segment new (base new or existing): match the new segment to the base.
        if (baseCreated.row[m.left] != null) segCreated.row[m.right] = baseCreated.row[m.left];
      }
    });
  });

  // Append the composite row + provenance to the virtual view (by segment index).
  const compositeRow = [];
  v.colProv.forEach((cp) => {
    const c = created[cp.segmentId];
    compositeRow.push(c ? c.row[cp.sourceColIdx] : null);
  });
  rel.items.push(compositeRow);
  const rowProv = v.segments.map((seg, i) => {
    const c = created[i];
    return c ? { relationName: seg.relationName, recordId: c.recordId } : null;
  });
  v.rowProv.push(rowProv);

  // Bidirectionally sync the counterpart side of any imported associations,
  // mirroring the edit-form / regular-import save path. Source record ids are
  // final by now (new records carry their assigned negative local id).
  syncImportedVirtualAssociations(created);

  // Re-render any open source instances.
  v.segments.forEach(seg => {
    const open = findOpenInstance(seg.relationName);
    if (open) { renderTable(open); recomputeRelation(open); }
  });

  const newCount = created.filter(c => !c.existing).length;
  const existingCount = created.filter(c => c.existing).length;
  const matchedCount = created.filter(c => c.matched).length;
  const updatedCount = created.filter(c => c.updated).length;
  return {
    ok: true,
    created: created.map(c => ({ relationName: c.relationName, recordId: c.recordId, existing: c.existing, matched: c.matched, updated: !!c.updated })),
    newCount,
    existingCount,
    matchedCount,
    updatedCount
  };
}

/**
 * Dry-runs the "match and update" (upsert) branch of {@link createVirtualRecord}
 * for a single virtual row WITHOUT mutating any source record. It mirrors exactly
 * the conditions under which an existing record would be overwritten, so callers
 * (e.g. file import) can warn the user how many records will change — and show a
 * per-field diff — before anything is committed.
 *
 * Only segments whose choice is `{ mode:'match', update:true }` are considered.
 * A record is reported only when it is actually found AND at least one editable,
 * mapped column (other than the id and the match key) would change value.
 *
 * @param {Object} rel - Virtual relation.
 * @param {Array} virtualRow - Values aligned to rel columns (editable cells used).
 * @param {Object<number,(number|{mode:string, matchColIdx?:number, update?:boolean})>} [segmentChoices]
 * @returns {Array<{relationName:string, recordId:*, displayId?:string, changes:Array<{column:string, old:*, new:*}>}>}
 *   One entry per source record that would be updated by this row. ID-less records
 *   also carry a `displayId` — a friendly label for the overwrite dialog — while
 *   `recordId` keeps the synthetic identity used by the overwrite allowlist.
 */
export function previewVirtualUpdate(rel, virtualRow, segmentChoices) {
  const v = rel && rel._virtual;
  if (!v || v.provenanceLost) return [];

  const choices = segmentChoices || {};
  const updates = [];

  for (const seg of v.segments) {
    let choice = choices[seg.id];
    if (typeof choice === 'number') choice = { mode: 'match', matchColIdx: choice };
    if (!(choice && choice.mode === 'match' && choice.update && choice.matchColIdx != null && choice.matchColIdx >= 0)) continue;

    const srcRel = getAllEntities()[seg.relationName];
    if (!srcRel || !srcRel.items) continue;
    const resolved = resolveAttColumns(srcRel.columns || {});
    const idIdx = idColumnIndex(resolved);
    const matchColIdx = choice.matchColIdx;

    // Resolve the imported value for the match column from the virtual row.
    let matchVal;
    let haveMatchVal = false;
    v.colProv.forEach((cp, c) => {
      if (cp.segmentId === seg.id && cp.sourceColIdx === matchColIdx) { matchVal = virtualRow[c]; haveMatchVal = true; }
    });
    if (!(haveMatchVal && matchVal != null && String(matchVal) !== '')) continue;

    const existingIdx = srcRel.items.findIndex(r => String(r[matchColIdx] ?? '') === String(matchVal));
    if (existingIdx < 0) continue;
    const existing = srcRel.items[existingIdx];

    // Compute the would-be changes using the SAME rules as createVirtualRecord's
    // upsert branch: skip the id, skip the (already-equal) match key, skip unmapped
    // columns, and only report columns whose value actually differs.
    const changes = [];
    v.colProv.forEach((cp, c) => {
      if (cp.segmentId !== seg.id || !cp.editable) return;
      if (cp.sourceColIdx === idIdx) return;
      if (cp.sourceColIdx === matchColIdx) return;
      const val = virtualRow[c];
      if (val == null) return;
      if (String(existing[cp.sourceColIdx] ?? '') !== String(val)) {
        changes.push({ column: cp.sourceColName || ('#' + cp.sourceColIdx), old: existing[cp.sourceColIdx], new: val });
      }
    });

    if (changes.length > 0) {
      // Identity must agree with createVirtualRecord's upsert branch (which checks
      // the allowlist) — including the ID-less fallback to row index so each
      // ID-less record is tracked individually in the overwrite dialog.
      const entry = { relationName: seg.relationName, recordId: recordOverwriteId(idIdx, existing, existingIdx), changes };
      // ID-less records have a synthetic `@idx:N` recordId that means nothing to a
      // user, so carry a friendly label for display (the allowlist still keys off
      // recordId, so preview/write-back agreement is preserved).
      if (idIdx < 0) {
        const label = friendlyRecordLabel(resolved, existing, matchColIdx, idIdx);
        if (label != null) entry.displayId = label;
      }
      updates.push(entry);
    }
  }

  return updates;
}

/**
 * Deletes the composite row's records from the source relations. A source record
 * is removed only when NO other virtual row still references it — for every
 * segment, including the base (segment 0). Any record shared by another row
 * (base or related) is left intact (disassociated) so the surviving rows are
 * never left pointing at a deleted record.
 *
 * Before mutating anything, every source record that WOULD be deleted is checked
 * against RBAC (the current user must hold `delete` permission on the source
 * relation) and against the source relation's read-only flag. If any target is
 * not permitted, the whole delete is refused — nothing is mutated and an
 * `{ ok:false, reason }` is returned so the caller can surface an error.
 *
 * @param {Object} rel - Virtual relation.
 * @param {number} rowIdx
 * @returns {{ok:boolean, reason?:string, relationName?:string, deleted?:Array<{relationName:string,recordId:*}>}}
 */
export function deleteVirtualRecord(rel, rowIdx) {
  const v = rel && rel._virtual;
  if (!v) return { ok: false, reason: 'not_virtual' };
  const rowProv = v.rowProv[rowIdx];
  if (!rowProv) return { ok: false, reason: 'no_row' };

  const user = currentUser();

  // Pass 1: resolve which source records WOULD be deleted and verify each is
  // permitted (no mutation yet, so a denial leaves everything untouched).
  const targets = [];
  for (let segIdx = 0; segIdx < v.segments.length; segIdx++) {
    const prov = rowProv[segIdx];
    if (!prov || prov.recordId == null) continue;

    // Count how many OTHER virtual rows reference this same record.
    let others = 0;
    for (let r = 0; r < v.rowProv.length; r++) {
      if (r === rowIdx) continue;
      const p = (v.rowProv[r] || [])[segIdx];
      if (p && p.relationName === prov.relationName && String(p.recordId) === String(prov.recordId)) others++;
    }
    // Delete a record only when NO other virtual row still references it — for
    // every segment, including the base (segment 0). A record shared by another
    // row (base or related) is disassociated (kept) so the surviving rows are
    // never left pointing at a deleted record.
    if (others !== 0) continue;

    const srcRel = getAllEntities()[prov.relationName];
    if (!srcRel || !srcRel.items) continue;

    // A read-only source relation cannot have records removed through the join.
    if (isSourceReadOnly(srcRel)) {
      return { ok: false, reason: 'source_readonly', relationName: prov.relationName };
    }
    // RBAC: the current user/role must be allowed to delete from this relation.
    if (!checkPermission('relation', prov.relationName, 'delete', user)) {
      return { ok: false, reason: 'permission_denied', relationName: prov.relationName };
    }

    targets.push({ prov, srcRel });
  }

  // Pass 2: every target is permitted — perform the deletions.
  const deleted = [];
  targets.forEach(({ prov, srcRel }) => {
    const resolved = resolveAttColumns(srcRel.columns || {});
    const idIdx = idColumnIndex(resolved);
    const at = srcRel.items.findIndex(r => idIdx >= 0 && String(r[idIdx]) === String(prov.recordId));
    if (at >= 0) {
      srcRel.items.splice(at, 1);
      const srcSt = makeSourceState(prov.relationName, srcRel, resolved);
      logOperation(srcSt, { op: 'virtual_delete', id: prov.recordId });
      deleted.push({ relationName: prov.relationName, recordId: prov.recordId });
      const open = findOpenInstance(prov.relationName);
      if (open) { renderTable(open); recomputeRelation(open); }
    }
  });

  // Remove the composite row + provenance from the virtual view.
  rel.items.splice(rowIdx, 1);
  v.rowProv.splice(rowIdx, 1);

  return { ok: true, deleted };
}

/**
 * Produces a human-readable summary of a virtual relation's provenance for UI.
 * @param {Object} rel - Virtual relation.
 * @returns {{sources:string[], readonlyColumns:string[], editableColumns:string[], readonlyDetails:Array<{name:string, reason:string}>}}
 */
export function describeVirtualProvenance(rel) {
  const v = rel && rel._virtual;
  if (!v) return { sources: [], readonlyColumns: [], editableColumns: [], readonlyDetails: [] };
  const names = Object.keys(rel.columns);
  const readonlyColumns = [];
  const editableColumns = [];
  const readonlyDetails = [];
  v.colProv.forEach((cp, i) => {
    if (cp.editable) {
      editableColumns.push(names[i]);
    } else {
      readonlyColumns.push(names[i]);
      readonlyDetails.push({ name: names[i], reason: cp.reason || 'readonly' });
    }
  });
  return {
    sources: v.segments.map(s => s.relationName),
    readonlyColumns,
    editableColumns,
    readonlyDetails
  };
}
