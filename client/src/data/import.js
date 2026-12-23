// ─── Import from File ───────────────────────────────────────────────────
import { UnclosedCSVFieldError, parseCSV, parseJSONFile, parseXMLFile, parseHTMLFile, parseExcelXML } from './parsers.js';
import { exportToCSV, downloadFile } from './export.js';
import { evaluateRow } from '../core/field-validation.js';
import { parseSpreadsheetCellValue } from '../ui/row-operations.js';
import { getAtt, resolveColumnKind } from '../core/column-introspection.js';
import { getAttDisplayName } from '../core/attribute-display.js';
import { getValueOptionsForColumn, getAssociationRecordOptions } from '../core/options.js';
import { isLookupAtt } from '../core/lookups.js';
import { isAssociationAtt, getAssociationConfig, buildImportedAssociation } from '../core/associations.js';
import { resolveKindType } from '../core/kind-registry.js';

/**
 * Runs the severity-based field-validation engine on a single imported row.
 * Corrections are applied in place (mutating `row`); rows with errors are flagged.
 *
 * @param {Object} st - Relation state.
 * @param {Array} row - The imported row array (mutated when corrections apply).
 * @returns {{hasErrors:boolean, corrected:boolean, errors:Array}}
 */
export function validateImportedRow(st, row) {
  const vr = evaluateRow(st, row, {
    excludeRowIdx: -1,
    getAtt: (s, c) => getAtt(s, c),
    getLabel: (s, c) => getAttDisplayName(s, c),
  });
  return {
    hasErrors: vr.hasErrors,
    corrected: vr.corrections.length > 0,
    warned: vr.warnings.length > 0,
    warnings: vr.warnings,
    errors: vr.errors,
  };
}

/**
 * Turns plain-string association cells in a freshly-built import row into
 * first-class association relation objects (see {@link buildImportedAssociation}),
 * so imported links behave and render like associations created through the main
 * edit form (resolved display label, bidirectional counterpart sync).
 *
 * Mutates `row` in place. The row is converted only after it has passed
 * validation (the dropdown/typed value validates as the raw counterpart id, the
 * same path a typed id takes), and the row id must already be assigned so the
 * returned metadata can drive a correct bidirectional sync.
 *
 * @param {Object} st - Relation state.
 * @param {Array} row - The import row (mutated: association cells become objects).
 * @returns {Array<{colIdx:number, counterpartName:string, counterpartAttName:(string|null), foreignKey:string}>}
 *   Per-column association metadata for post-append bidirectional counterpart sync.
 */
export function resolveImportAssociationCells(st, row) {
  const out = [];
  if (!st || !Array.isArray(row)) return out;
  const colCount = Array.isArray(st.columnNames) ? st.columnNames.length : row.length;
  for (let colIdx = 0; colIdx < colCount; colIdx++) {
    const val = row[colIdx];
    // Already an object (existing association / nothing to convert).
    if (val == null || typeof val === 'object') continue;
    const att = getAtt(st, colIdx);
    if (!isAssociationAtt(att)) continue;
    const built = buildImportedAssociation(att, val);
    if (!built) {
      // Association column with an empty/unresolvable id → store no link.
      if (String(val).trim() === '') row[colIdx] = '';
      continue;
    }
    row[colIdx] = built.relation;
    out.push({
      colIdx,
      counterpartName: built.counterpartName,
      counterpartAttName: built.counterpartAttName,
      foreignKey: built.foreignKey,
    });
  }
  return out;
}

/**
 * Bidirectionally syncs the counterpart side of each association created on an
 * imported row, mirroring the new-row save path in the edit form. No-op when no
 * `syncCounterpartAssociation` hook is injected (e.g. pure unit tests).
 *
 * @param {Object} st - Relation state.
 * @param {Array} row - The committed import row (id already assigned, in items).
 * @param {Array} assocMeta - Output of {@link resolveImportAssociationCells}.
 * @param {Function} [syncCounterpartAssociation] - DOM-side counterpart sync hook.
 */
export function syncImportedAssociations(st, row, assocMeta, syncCounterpartAssociation) {
  if (typeof syncCounterpartAssociation !== 'function' || !assocMeta || assocMeta.length === 0) return;
  const myEntityName = (st.relation && st.relation.name) || '';
  const myRowId = String(row[0]);
  assocMeta.forEach(meta => {
    syncCounterpartAssociation(meta.counterpartName, meta.foreignKey, myEntityName, myRowId, 'add', meta.counterpartAttName);
  });
}

function _tf(key, vars, fallback) {
  const fn = (typeof tf === 'function' && tf) || (typeof globalThis.window?.tf === 'function' && globalThis.window.tf);
  if (fn) {
    const res = fn(key, vars);
    if (res && res !== key) return res;
  }
  return fallback.replace(/\{(\w+)\}/g, (_, k) => (vars && vars[k] !== undefined ? String(vars[k]) : ''));
}

function isPlainObject(v) {
  return Object.prototype.toString.call(v) === '[object Object]';
}

export function validateNestedRelationValue(obj, colName, rowNum) {
  const row = rowNum ?? '?';
  const column = colName || '';
  if (!isPlainObject(obj) || obj.pot !== 'relation') {
    return {
      ok: false,
      code: 'invalid_pot',
      message: _tf(
        'relation.import.relation_invalid_pot',
        { row, column },
        'Row {row}, column "{column}": nested relation must have pot set to "relation". Fix the JSON or re-export using reversible CSV.',
      ),
    };
  }
  if (!isPlainObject(obj.columns)) {
    return {
      ok: false,
      code: 'invalid_columns',
      message: _tf(
        'relation.import.relation_invalid_columns',
        { row, column },
        'Row {row}, column "{column}": nested relation must define "columns" as an object. Fix the JSON or re-export using reversible CSV.',
      ),
    };
  }
  if (!Array.isArray(obj.items)) {
    return {
      ok: false,
      code: 'invalid_items',
      message: _tf(
        'relation.import.relation_invalid_items',
        { row, column },
        'Row {row}, column "{column}": nested relation must define "items" as an array of arrays. Fix the JSON or re-export using reversible CSV.',
      ),
    };
  }
  const colEntries = Object.entries(obj.columns);
  const expectedWidth = colEntries.length;
  for (let i = 0; i < obj.items.length; i++) {
    const childRow = obj.items[i];
    if (!Array.isArray(childRow)) {
      return {
        ok: false,
        code: 'invalid_items',
        message: _tf(
          'relation.import.relation_invalid_items',
          { row, column },
          'Row {row}, column "{column}": nested relation must define "items" as an array of arrays. Fix the JSON or re-export using reversible CSV.',
        ),
      };
    }
    if (childRow.length !== expectedWidth) {
      return {
        ok: false,
        code: 'invalid_row_width',
        message: _tf(
          'relation.import.relation_invalid_row_width',
          { row, column, childRow: i + 1, found: childRow.length, expected: expectedWidth },
          'Row {row}, column "{column}": child row #{childRow} has {found} value(s), but "columns" defines {expected}. Fix the child row or re-export using reversible CSV.',
        ),
      };
    }
    for (let c = 0; c < colEntries.length; c++) {
      const [childColName, childColDef] = colEntries[c];
      if (resolveColumnKind(childColDef) !== 'relation') continue;
      const cell = childRow[c];
      if (cell == null) continue;
      if (typeof cell === 'string' && cell.trim() === '[Relation]') {
        return {
          ok: false,
          code: 'legacy_relation_placeholder',
          message: _tf(
            'relation.import.relation_legacy_placeholder',
            { row, column: `${column}.${childColName}` },
            'Row {row}, column "{column}": legacy [Relation] placeholder does not contain nested records and cannot be imported. Re-export using reversible CSV or replace with valid relation JSON.',
          ),
        };
      }
      if (typeof cell === 'object') {
        const nested = validateNestedRelationValue(cell, `${column}.${childColName}`, rowNum);
        if (!nested.ok) return nested;
      }
    }
  }
  return { ok: true, value: obj };
}

export function parseNestedRelationCell(raw, { colName, att, rowNum } = {}) {
  const row = rowNum ?? '?';
  const column = colName || '';
  const isAssoc = isAssociationAtt(att);
  if (raw === null || raw === undefined) return { ok: true, value: null };
  if (typeof raw === 'object') return validateNestedRelationValue(raw, column, rowNum);
  if (typeof raw !== 'string') {
    return {
      ok: false,
      code: 'invalid_pot',
      message: _tf(
        'relation.import.relation_invalid_pot',
        { row, column },
        'Row {row}, column "{column}": nested relation must have pot set to "relation". Fix the JSON or re-export using reversible CSV.',
      ),
    };
  }
  const trimmed = raw.trim();
  if (trimmed === '') return { ok: true, value: isAssoc ? '' : null };
  if (trimmed === '[Relation]') {
    return {
      ok: false,
      code: 'legacy_relation_placeholder',
      message: _tf(
        'relation.import.relation_legacy_placeholder',
        { row, column },
        'Row {row}, column "{column}": legacy [Relation] placeholder does not contain nested records and cannot be imported. Re-export using reversible CSV or replace with valid relation JSON.',
      ),
    };
  }
  if (isAssoc && !trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    return { ok: true, value: raw };
  }
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      code: 'invalid_json',
      message: _tf(
        'relation.import.relation_invalid_json',
        { row, column },
        'Row {row}, column "{column}": invalid nested relation JSON. Fix the JSON syntax or re-export using reversible CSV.',
      ),
    };
  }
  return validateNestedRelationValue(parsed, column, rowNum);
}

export function getIdColumnContract(st, idColIdx) {
  if (!st || !st.relation || !st.relation.columns || idColIdx < 0) return null;
  const colNames = Object.keys(st.relation.columns);
  const colName = colNames[idColIdx];
  const colDef = colName ? st.relation.columns[colName] : null;
  const att = getAtt(st, idColIdx) || (colDef && typeof colDef === 'object' ? colDef : null);
  if (att && typeof att === 'object') {
    const explicitType = att.id_type || att.value_type || att.data_type || (att.type && att.type !== 'id' ? att.type : null);
    if (explicitType === 'number' || explicitType === 'int' || explicitType === 'integer' || explicitType === 'numeric' || att.numeric === true) {
      return 'numeric';
    }
    if (explicitType === 'string' || explicitType === 'text') return 'string';
    if (Array.isArray(att.attribute_kind)) {
      if (att.attribute_kind.some(k => k === 'int' || k === 'integer' || k === 'number')) {
        return 'numeric';
      }
      if (att.attribute_kind.some(k => k === 'string' || k === 'text')) {
        return 'string';
      }
    }
  }
  const existing = (st.relation.items || [])
    .map(r => (Array.isArray(r) ? r[idColIdx] : null))
    .filter(v => v !== null && v !== undefined && v !== '');
  if (existing.length === 0) return null;
  if (existing.every(v => typeof v === 'number' && Number.isSafeInteger(v))) {
    return 'numeric';
  }
  if (existing.every(v => typeof v === 'string')) {
    return 'string';
  }
  return null;
}

function normalizeIdContractChoice(choice) {
  return (choice === 'numeric' || choice === 'string') ? choice : null;
}

function resolveIdContractForFields(st, fields, idColIdx, idContractChoice = null) {
  const mappedIdField = fields.find(f => resolveColumnKind(f.kind) === 'id') || null;
  const targetIdx = mappedIdField ? mappedIdField.destIdx : idColIdx;
  const autoContract = targetIdx >= 0 ? getIdColumnContract(st, targetIdx) : null;
  const explicitChoice = normalizeIdContractChoice(idContractChoice);
  const effectiveContract = autoContract || explicitChoice;
  const needsChoice = !!mappedIdField && !autoContract;
  return { mappedIdField, autoContract, effectiveContract, needsChoice };
}

export function canonicalIdKey(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s === '' ? null : s;
}

export function normalizeImportId(raw, contract, colName, rowNum) {
  if (contract !== 'numeric' && contract !== 'string') {
    return {
      ok: false,
      code: 'id_contract_required',
      message: _tf(
        'relation.import.id_contract_required_error',
        { row: rowNum ?? '?', column: colName || '' },
        'Row {row}, column "{column}": choose whether IDs should be imported as Text or Integer before importing.',
      ),
    };
  }
  if (raw === null || raw === undefined) return { ok: true, value: '' };
  if (contract === 'numeric') {
    if (typeof raw === 'number') {
      if (!Number.isSafeInteger(raw)) {
        return {
          ok: false,
          code: 'invalid_numeric_id',
          message: _tf(
            'relation.import.id_invalid_numeric',
            { row: rowNum ?? '?', column: colName || '', value: String(raw) },
            'Row {row}, column "{column}": ID "{value}" is not a valid integer for this column. Provide a safe integer without leading zeros or decimals, or leave it blank to auto-generate.',
          ),
        };
      }
      return { ok: true, value: raw === 0 ? 0 : raw };
    }
    const trimmed = typeof raw === 'string' ? raw.trim() : String(raw).trim();
    if (trimmed === '') return { ok: true, value: '' };
    if (!/^(?:0|-?[1-9]\d*)$/.test(trimmed)) {
      return {
        ok: false,
        code: 'invalid_numeric_id',
        message: _tf(
          'relation.import.id_invalid_numeric',
          { row: rowNum ?? '?', column: colName || '', value: trimmed },
          'Row {row}, column "{column}": ID "{value}" is not a valid integer for this column. Provide a safe integer without leading zeros or decimals, or leave it blank to auto-generate.',
        ),
      };
    }
    const num = Number(trimmed);
    if (!Number.isSafeInteger(num)) {
      return {
        ok: false,
        code: 'invalid_numeric_id',
        message: _tf(
          'relation.import.id_invalid_numeric',
          { row: rowNum ?? '?', column: colName || '', value: trimmed },
          'Row {row}, column "{column}": ID "{value}" is not a valid integer for this column. Provide a safe integer without leading zeros or decimals, or leave it blank to auto-generate.',
        ),
      };
    }
    return { ok: true, value: num };
  }
  const trimmed = typeof raw === 'string' ? raw.trim() : String(raw).trim();
  if (trimmed === '') return { ok: true, value: '' };
  return { ok: true, value: trimmed };
}

// Validation applies corrections in place. Keep both its candidate and its
// comparison set private until the destination has been confirmed.
function importDraft(st) {
  const columns = Object.values(st.relation.columns);
  return { ...st, columnNames: Object.keys(st.relation.columns),
    columnTypes: columns.map(resolveColumnKind), columnAtts: st.columnAtts || columns,
    relation: { ...st.relation, items: (st.relation.items || []).slice() } };
}

function prepareImportRow(draft, srcRow, fields, convertValue, join = false, rowNum = null, idContract = null) {
  const payload = new Array(draft.columnNames.length).fill(join ? null : '');
  let failed;
  const cellErrors = [];
  for (const { srcIdx, destIdx, destCol, kind } of fields) {
    const rawInput = srcRow[srcIdx];
    let raw = rawInput ?? '';
    const type = resolveColumnKind(kind);
    const displayCol = columnDisplayName(draft, destCol);
    try {
      if (type === 'relation') {
        const candidate = convertValue ? convertValue(rawInput === undefined ? '' : rawInput, type) : rawInput;
        const parsedRel = parseNestedRelationCell(candidate, { colName: displayCol, att: getAtt(draft, destIdx), rowNum });
        if (!parsedRel.ok) {
          cellErrors.push({ field: destCol, message: parsedRel.message });
          continue;
        }
        payload[destIdx] = parsedRel.value;
      } else if (type === 'id') {
        const candidate = convertValue ? convertValue(rawInput === undefined ? '' : rawInput, type) : rawInput;
        const contract = getIdColumnContract(draft, destIdx) || normalizeIdContractChoice(idContract);
        const norm = normalizeImportId(candidate, contract, displayCol, rowNum);
        if (!norm.ok) {
          cellErrors.push({ field: destCol, message: norm.message });
          continue;
        }
        const key = canonicalIdKey(norm.value);
        if (key !== null) {
          const collides = (draft.relation.items || []).some(existingRow =>
            Array.isArray(existingRow) && canonicalIdKey(existingRow[destIdx]) === key,
          );
          if (collides) {
            cellErrors.push({
              field: destCol,
              message: _tf(
                'relation.import.id_collision',
                { row: rowNum ?? '?', column: displayCol, id: key },
                'Row {row}, column "{column}": ID collision for "{id}" (already exists in current records or in this file). Change the ID to a unique value or leave it blank to auto-generate.',
              ),
            });
            continue;
          }
        }
        payload[destIdx] = norm.value;
      } else if (convertValue) {
        payload[destIdx] = convertValue(raw, type);
      } else {
        // CSV exports JS decimals with a dot even in comma-decimal locales.
        if (['float', 'range'].includes(type) && globalThis.window?.decimalSeparator === ',') {
          raw = String(raw).trim().replace(/^([+-]?\d+)\.(\d+)([eE][+-]?\d+)?$/, '$1,$2$3');
        }
        const parsed = parseSpreadsheetCellValue(draft, destIdx, raw);
        if (parsed.error) throw new Error(parsed.error);
        payload[destIdx] = parsed.value;
      }
    } catch {
      failed ||= destCol;
    }
  }
  if (cellErrors.length > 0) {
    return {
      ok: false,
      payload,
      reason: 'validation_error',
      detail: cellErrors[0].message,
      column: cellErrors[0].field,
      errors: cellErrors,
    };
  }
  if (failed) return { ok:false, payload, reason:'conversion_error', detail:failed, column:failed };
  const vr = validateImportedRow(draft, payload);
  if (vr.hasErrors) return { ok:false, payload, reason:'validation_error', detail:vr.errors[0]?.message || '', column:firstErrorColumn(vr.errors), errors:vr.errors };
  return { ok:true, payload, corrected:vr.corrected, warned:vr.warned, warnings:vr.warnings };
}

function regularFields(st, mapping) {
  const names = Object.keys(st.relation.columns);
  const destKinds = Object.values(st.relation.columns);
  const idColIdx = destKinds.findIndex(k => resolveColumnKind(k) === 'id');
  const fields = [];
  for (const {srcIdx, destSelect} of mapping) {
    const destCol = destSelect.value;
    const destIdx = names.indexOf(destCol);
    if (!destCol || destIdx < 0) continue;
    fields.push({srcIdx, destCol, destIdx, kind:destKinds[destIdx]});
  }
  return { fields, idColIdx };
}

// Allocate fresh contiguous IDs for rows whose ID cell is empty, honoring the
// ID column contract (string vs numeric) and canonical ID uniqueness.
function assignImportIds(st, idColIdx, rows, idContract = null) {
  if (idColIdx < 0) return;
  const contract = getIdColumnContract(st, idColIdx) || normalizeIdContractChoice(idContract) || 'string';
  const used = new Set();
  for (const row of (st.relation.items || [])) {
    const key = canonicalIdKey(row[idColIdx]);
    if (key !== null) used.add(key);
  }
  let next = (st.relation.items || []).reduce((max, row) => {
    const id = Number(row[idColIdx]);
    return Number.isSafeInteger(id) && id < Number.MAX_SAFE_INTEGER ? Math.max(max, id) : max;
  }, 0) + 1;
  for (const row of rows) {
    const key = canonicalIdKey(row[idColIdx]);
    if (key === null || used.has(key)) {
      while (used.has(String(next))) next = next >= Number.MAX_SAFE_INTEGER ? 1 : next + 1;
      row[idColIdx] = contract === 'numeric' ? next : String(next);
      next = next >= Number.MAX_SAFE_INTEGER ? 1 : next + 1;
    }
    const assignedKey = canonicalIdKey(row[idColIdx]);
    if (assignedKey !== null) used.add(assignedKey);
  }
}

/**
 * Imports parsed rows into a regular (non-virtual) relation.
 *
 * For each source row it maps source columns to destination columns, converts
 * the values, runs the severity-based field validation (auto-applying
 * corrections in place and rejecting rows that have errors), and appends each
 * accepted row to `st.relation.items` with a contiguous id. Pure and
 * dependency-injected so it can be unit-tested without a DOM.
 *
 * @param {Object} st - Relation state (mutated: accepted rows are pushed).
 * @param {{rows:Array<Array>}} table - Parsed table whose `rows` are imported.
 * @param {Array<{srcIdx:number, destSelect:{value:string}}>} columnMapping -
 *   Source-column → destination-column mapping (destSelect.value is the dest name).
 * @param {{convertValue?:Function, syncCounterpartAssociation?:Function, idContract?:'string'|'numeric'}} [deps]
 *   `convertValue(value, kind)`, optional `syncCounterpartAssociation(...)` hooks,
 *   and explicit `idContract` when the destination ID column contract cannot be determined safely.
 * @returns {{imported:number, corrected:number, warned:number, rejected:number, sampleErrors:Array, sampleWarnings:Array, needsIdContract?:boolean}}
 */
export function importRowsIntoRelation(st, table, columnMapping, deps) {
  const convertValue = deps && deps.convertValue;
  const syncCounterpartAssociation = deps && deps.syncCounterpartAssociation;
  const { fields, idColIdx } = regularFields(st, columnMapping);
  const { mappedIdField, effectiveContract, needsChoice } = resolveIdContractForFields(
    st,
    fields,
    idColIdx,
    deps && deps.idContract,
  );
  if (needsChoice && !effectiveContract) {
    const colName = mappedIdField ? columnDisplayName(st, mappedIdField.destCol) : '';
    const msg = _tf(
      'relation.import.id_contract_required_api',
      { column: colName },
      'Column "{column}": the key type (Text or Integer) cannot be determined safely from the destination. Specify the contract explicitly before importing.',
    );
    return {
      imported: 0,
      corrected: 0,
      warned: 0,
      rejected: Array.isArray(table?.rows) ? table.rows.length : 0,
      sampleErrors: [{ field: mappedIdField ? mappedIdField.destCol : null, code: 'id_contract_required', message: msg }],
      sampleWarnings: [],
      needsIdContract: true,
    };
  }
  const draft = importDraft(st);
  const accepted = [];
  let imported = 0;
  let corrected = 0;
  let warned = 0;
  let rejected = 0;
  const sampleErrors = [];
  const sampleWarnings = [];

  table.rows.forEach((srcRow, rowIdx) => {
    const vres = prepareImportRow(draft, srcRow, fields, convertValue, false, rowIdx + 1, effectiveContract);
    if (!vres.ok) {
      rejected++;
      if (sampleErrors.length < 5) sampleErrors.push(...(vres.errors || [{field:vres.column, message:vres.detail}]));
      return;
    }
    accepted.push(vres.payload);
    draft.relation.items.push(vres.payload);
    if (vres.corrected) corrected++;
    if (vres.warned) {
      warned++;
      if (sampleWarnings.length < 5) sampleWarnings.push(...vres.warnings);
    }

  });
  assignImportIds(st, idColIdx, accepted, effectiveContract);
  accepted.forEach(newRow => {
    // Turn picked/typed counterpart ids on association columns into proper
    // association relation objects, then sync the counterpart side bidirectionally.
    const assocMeta = resolveImportAssociationCells(st, newRow);
    st.relation.items.push(newRow);
    syncImportedAssociations(st, newRow, assocMeta, syncCounterpartAssociation);
    imported++;
  });

  return { imported, corrected, warned, rejected, sampleErrors, sampleWarnings };
}

/**
 * Converts, validates and routes a single source row into a join's source
 * relations. No mutation happens on failure (conversion/validation/write-back),
 * so a failed row can be safely edited and reprocessed. Pure and
 * dependency-injected so it can be unit-tested without a DOM.
 *
 * @param {Object} st - Relation state (st.relation is the virtual relation).
 * @param {Array} srcRow - Raw source values aligned to the parsed table headers.
 * @param {Array<{srcIdx:number, destCol:string, destIdx:number, kind:string}>} joinFields -
 *   Mapped, editable destination fields for the join import.
 * @param {Object} matchConfig - Per-segment match configuration.
 * @param {{convertValue?:Function, createVirtualRecord:Function}} deps
 * @returns {{ok:boolean, reason?:string, detail?:string, errors?:Array, corrected?:boolean, matched?:boolean}}
 */
export function processJoinRow(st, srcRow, joinFields, matchConfig, deps) {
  const convertValue = deps && deps.convertValue;
  const createVirtualRecord = deps && deps.createVirtualRecord;
  const vres = prepareImportRow(importDraft(st), srcRow, joinFields, convertValue, true);
  if (!vres.ok) return vres;
  const newRow = vres.payload;
  const res = createVirtualRecord(st.relation, newRow, matchConfig);
  if (res && res.ok) {
    return { ok: true, corrected: vres.corrected, warned: vres.warned, warnings: vres.warnings, matched: Array.isArray(res.created) && res.created.some(c => c && c.matched), updated: res.updatedCount > 0 };
  }
  return { ok: false, reason: (res && res.reason) || 'unknown' };
}

/**
 * Imports parsed rows into a virtual (join) relation by routing each row to its
 * source relations via {@link processJoinRow}. Returns the success/correction/
 * match counts plus the per-row failures (each keeping its raw source row) so
 * callers can report results and offer a per-row retry. Pure and DI.
 *
 * @param {Object} st - Relation state (st.relation is the virtual relation).
 * @param {{rows:Array<Array>}} table - Parsed table whose `rows` are imported.
 * @param {Array} joinFields - Mapped editable destination fields for the join.
 * @param {Object} matchConfig - Per-segment match configuration.
 * @param {{convertValue?:Function, createVirtualRecord:Function}} deps
 * @returns {{imported:number, corrected:number, warned:number, matched:number, updated:number, failures:Array, sampleErrors:Array, sampleWarnings:Array}}
 */
export function importRowsIntoJoin(st, table, joinFields, matchConfig, deps) {
  let imported = 0;
  let corrected = 0;
  let warned = 0;
  let matched = 0;
  let updated = 0;
  const failures = [];
  const sampleErrors = [];
  const sampleWarnings = [];

  table.rows.forEach((srcRow, rowIdx) => {
    const res = processJoinRow(st, srcRow, joinFields, matchConfig, deps);
    if (res.ok) {
      imported++;
      if (res.corrected) corrected++;
      if (res.warned) {
        warned++;
        if (res.warnings && sampleWarnings.length < 5) sampleWarnings.push(...res.warnings);
      }
      if (res.matched) matched++;
      if (res.updated) updated++;
    } else {
      if (res.errors && sampleErrors.length < 5) sampleErrors.push(...res.errors);
      // Keep the raw source row so the user can edit and retry just this row.
      failures.push({ index: rowIdx + 1, reason: res.reason, detail: res.detail, column: res.column, srcRow: srcRow.slice() });
    }
  });

  return { imported, corrected, warned, matched, updated, failures, sampleErrors, sampleWarnings };
}

/**
 * Surfaces a post-import summary describing how many rows were imported,
 * auto-corrected, and rejected for validation errors.
 *
 * @param {number} imported - Count of rows accepted.
 * @param {number} corrected - Count of accepted rows that had auto-corrections.
 * @param {number} rejected - Count of rows skipped due to validation errors.
 * @param {Array} sampleErrors - A few representative error result objects.
 * @param {number} [warned] - Count of accepted rows that carried warnings.
 * @param {Array} [sampleWarnings] - A few representative warning result objects.
 */
function reportImportSummary(imported, corrected, rejected, sampleErrors, warned, sampleWarnings) {
  if (imported > 0) {
    _rb('showToast')(tf('relation.import.summary', { imported, corrected, rejected }),
      rejected > 0 ? 'warning' : 'success');
  } else if (rejected > 0) {
    _rb('showToast')(tf('relation.import.all_rejected', { rejected }), 'error');
  }
  if (rejected > 0 && sampleErrors && sampleErrors.length) {
    const msgs = sampleErrors.slice(0, 5).map(r => r.message).filter(Boolean);
    if (msgs.length) _rb('showToast')(msgs.join('\n'), 'error');
  }
  // Warnings never block an import — surface them so the user learns about
  // suspicious-but-allowed values they just imported.
  if (warned > 0) {
    _rb('showToast')(tf('relation.import.summary_warned', { warned }), 'warning');
    if (sampleWarnings && sampleWarnings.length) {
      const msgs = sampleWarnings.slice(0, 5).map(r => r.message).filter(Boolean);
      if (msgs.length) _rb('showToast')(msgs.join('\n'), 'warning');
    }
  }
}

/**
 * Retrieves a named function from the global `window._rb` registry.
 * Used as a dependency-injection bridge to access relation-builder functions
 * (e.g. showToast, renderTable, convertValue, logOperation) without direct imports.
 *
 * @param {string} name - The function name to look up in `window._rb`.
 * @returns {Function|undefined} The registered function, or undefined if not found.
 *
 * Pattern: Service-locator via global registry.
 * Note: No guard against missing functions — callers will throw if _rb[name] is undefined.
 */
function _rb(name) { return window._rb && window._rb[name]; }

/**
 * Returns the name of the first column an import failure can be attributed to,
 * or '' when the failure is row-level (no single offending column). Validation
 * results carry the offending column on `field` (the column name).
 * @param {Array<{field?:string}>} errors - Validation error results.
 * @returns {string}
 */
function firstErrorColumn(errors) {
  if (!Array.isArray(errors)) return '';
  for (const e of errors) {
    if (e && e.field) return e.field;
  }
  return '';
}

/**
 * Resolves the user-facing display name (i18n-aware, as shown in the table
 * header) for a destination column given its raw internal name. Falls back to
 * the raw name when the column can't be located or has no display name.
 * @param {Object} st - Relation state.
 * @param {string} colName - Raw destination column name.
 * @returns {string}
 */
export function columnDisplayName(st, colName) {
  if (!colName) return colName || '';
  const cols = (st && st.relation && st.relation.columns) ? Object.keys(st.relation.columns) : [];
  const idx = cols.indexOf(colName);
  if (idx >= 0) {
    const disp = getAttDisplayName(st, idx);
    if (disp) return disp;
  }
  return colName;
}

/**
 * Splits an import failure's reasons into per-field messages (keyed by the
 * destination column name) and row-level messages (not attributable to a single
 * field, e.g. composite candidate-key violations or match/unknown failures), so
 * the review UI can flag the exact offending input(s) instead of one combined
 * line.
 * @param {{reason?:string, detail?:string, column?:string, errors?:Array<{field?:string, message?:string}>}} failure
 * @param {Function} reasonText - `(failure) => string` friendly, translated reason.
 * @returns {{byCol: Map<string, string[]>, rowLevel: string[]}}
 */
export function collectFailureMessages(failure, reasonText) {
  const byCol = new Map();
  const rowLevel = [];
  const addCol = (col, msg) => {
    if (!col || !msg) return;
    if (!byCol.has(col)) byCol.set(col, []);
    byCol.get(col).push(msg);
  };
  if (failure && Array.isArray(failure.errors) && failure.errors.length > 0) {
    failure.errors.forEach((e) => {
      if (!e) return;
      const msg = e.message || '';
      if (e.field) addCol(e.field, msg);
      else if (msg) rowLevel.push(msg);
    });
  } else if (failure && (failure.reason === 'conversion_error' || failure.reason === 'validation_error') && failure.column) {
    // Conversion failures (and validation failures that lack a granular per-field
    // `errors` list, as produced by the live import flow) carry the offending
    // destination column on `column`. Flag that column with the friendly reason so
    // the per-field highlight still points at the exact input to fix. `column` is
    // refreshed on every re-validate pass, so the highlight follows the offending
    // field even when it changes between passes.
    addCol(failure.column, typeof reasonText === 'function' ? reasonText(failure) : (failure.detail || ''));
  }
  return { byCol, rowLevel };
}

/**
 * Wraps a dry-run failure's granular `errors` (the per-field `{field, message}`
 * list `prepareRow` returns for validation failures) so the review can flag EVERY
 * offending field at once while keeping the surfaced wording user-friendly: each
 * raw validation message is re-phrased through the flow's translated `reasonText`
 * (so "name is required" reads the same way as the single-line reason did),
 * rather than leaking the raw validator string into the UI.
 *
 * Returns `undefined` when there is no per-field list (e.g. conversion failures,
 * which only carry an offending `column`); the caller then keeps the existing
 * single-column behavior via {@link collectFailureMessages}.
 *
 * @param {{reason?:string, errors?:Array<{field?:string, message?:string}>}} res
 * @param {Function} reasonText - `(failure) => string` friendly, translated reason.
 * @returns {Array<{field:*, message:string}>|undefined}
 */
function friendlyFieldErrors(res, reasonText) {
  if (!res || !Array.isArray(res.errors) || res.errors.length === 0) return undefined;
  return res.errors.map((e) => ({
    field: e && e.field,
    message: typeof reasonText === 'function'
      ? reasonText({ reason: res.reason, detail: (e && e.message) || '', column: e && e.field })
      : ((e && e.message) || ''),
  }));
}

/**
 * Escapes a value for safe insertion into an HTML attribute (double-quoted).
 * @param {*} s
 * @returns {string}
 */
function escapeAttr(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Normalizes an arbitrary date-like value to an `yyyy-mm-dd` string suitable for
 * a native `<input type="date">`. Returns '' when the value is empty or cannot
 * be parsed (so the caller can decide to fall back to a plain text input rather
 * than silently dropping a value the date picker would refuse).
 * @param {*} s - Raw value.
 * @returns {string} ISO date string, or '' when not normalizable.
 */
function toISODate(s) {
  const str = String(s == null ? '' : s).trim();
  if (!str) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return '';
}

/**
 * Builds the inline editor HTML for a single import-review field, matching the
 * destination column's kind so corrections are guided rather than free-typed:
 *   - option-backed columns (select / radio / boolean / lookup) → a dropdown
 *   - date columns → a native date picker
 *   - numeric columns → a number input
 *   - everything else (and un-normalizable dates) → a plain text input (the
 *     previous behavior).
 *
 * Every variant carries the `import-retry-input` class and `data-field-idx`
 * attribute so {@link showImportReview}'s `captureEdits` reads each one back
 * uniformly via `.value` and the edited value flows through the same
 * convert + validate path as the initial import.
 *
 * When the field is flagged invalid, every variant gains the
 * `import-retry-input-error` class plus `aria-invalid`/`aria-describedby` so the
 * per-field error styling and the shared scroll/focus helper keep working
 * regardless of which editor kind is rendered.
 *
 * @param {Object} st - Relation state.
 * @param {{srcIdx:number, destCol:string, kind:*}} field - Mapped destination field.
 * @param {*} raw - Current source value for this field.
 * @param {number} rowIndex - 1-based failing-row index (for stable test ids).
 * @param {{invalid?:boolean, errId?:string, t?:function(string):string}} [opts] -
 *   Per-field error state, plus an optional translation function for option
 *   labels (boolean yes/no). Defaults to the global `window.t`, then identity;
 *   injecting it avoids depending on mutable global state (e.g. in tests).
 * @returns {string} HTML string for the editor element.
 */
export function buildRetryInputHtml(st, field, raw, rowIndex, opts = {}) {
  const rawStr = raw == null ? '' : String(raw);
  const invalid = !!opts.invalid;
  const errId = opts.errId || '';
  const cls = `import-retry-input${invalid ? ' import-retry-input-error' : ''}`;
  const ariaAttrs = invalid ? ` aria-invalid="true" aria-describedby="${errId}"` : '';
  const idAttrs = `class="${cls}" data-field-idx="${field.srcIdx}" data-testid="input-retry-${rowIndex}-${field.srcIdx}"${ariaAttrs}`;

  // Option-backed columns (select / radio / boolean / lookup) → dropdown.
  // The translation function is injectable (opts.t) so callers/tests can supply
  // an isolated stub instead of relying on a mutable global `window.t`; it falls
  // back to the global in production and to identity when neither is available.
  const t = typeof opts.t === 'function'
    ? opts.t
    : ((typeof window !== 'undefined' && typeof window.t === 'function') ? window.t : (k) => k);
  let options = null;
  try {
    options = getValueOptionsForColumn(st, field.destCol, { getAtt, isLookupAtt, t });
  } catch (e) {
    options = null;
  }
  if (Array.isArray(options) && options.length) {
    const hasCurrent = options.some(o => String(o.value) === rawStr);
    let html = `<select ${idAttrs}>`;
    html += `<option value=""${rawStr === '' ? ' selected' : ''}></option>`;
    // Preserve a current value that isn't among the offered options so the user
    // can still see (and keep) it rather than having it silently reset.
    if (!hasCurrent && rawStr !== '') {
      html += `<option value="${escapeAttr(rawStr)}" selected>${escapeAttr(rawStr)}</option>`;
    }
    options.forEach(o => {
      const val = String(o.value);
      const sel = val === rawStr ? ' selected' : '';
      html += `<option value="${escapeAttr(val)}"${sel}>${escapeAttr(o.label)}</option>`;
    });
    html += `</select>`;
    return html;
  }

  // Association / relation columns → a dropdown of existing source records so the
  // user picks a linked record instead of free-typing its id. The option value
  // is the counterpart record's id (the foreign key an association stores), so a
  // picked value converts/validates through the same path as a typed one. Falls
  // back to a text input when the column has no available source records.
  let assocRecords = null;
  try {
    assocRecords = getAssociationRecordOptions(st, field.destCol, { getAtt, isAssociationAtt, getAssociationConfig });
  } catch (e) {
    assocRecords = null;
  }
  if (Array.isArray(assocRecords) && assocRecords.length) {
    // Searchable combobox: a visible text input filters the record list by its
    // display label, while a sibling hidden input carries the picked record id.
    // The hidden input keeps the `import-retry-input` class + `data-field-idx` so
    // captureEdits reads the id back exactly as it did from the old <select>.
    const current = assocRecords.find(o => String(o.value) === rawStr);
    // Pre-fill the search box with the current record's label (or the raw id when
    // it isn't among the offered records) so an existing pick stays visible.
    const currentLabel = current ? current.label : (rawStr !== '' ? rawStr : '');
    const tt = (k, fb) => { try { const v = window.t && window.t(k); return v && v !== k ? v : fb; } catch (e) { return fb; } };
    const placeholder = tt('relation.import.assoc_search_placeholder', 'Search record...');
    const noneLabel = tt('relation.import.assoc_none', '(none)');
    const noMatch = tt('relation.import.assoc_no_match', 'No matches');
    const searchCls = `import-retry-assoc-search${invalid ? ' import-retry-input-error' : ''}`;
    const searchId = `search-retry-${rowIndex}-${field.srcIdx}`;

    let opts = `<li class="import-retry-assoc-option" role="option" data-value="" data-label="">${escapeAttr(noneLabel)}</li>`;
    // Preserve a current value that isn't among the offered records so the user
    // can still see (and keep) it rather than having it silently reset.
    if (!current && rawStr !== '') {
      opts += `<li class="import-retry-assoc-option" role="option" aria-selected="true" data-value="${escapeAttr(rawStr)}" data-label="${escapeAttr(rawStr)}">${escapeAttr(rawStr)}</li>`;
    }
    assocRecords.forEach(o => {
      const val = String(o.value);
      const sel = val === rawStr ? ' aria-selected="true"' : '';
      opts += `<li class="import-retry-assoc-option" role="option"${sel} data-value="${escapeAttr(val)}" data-label="${escapeAttr(o.label)}">${escapeAttr(o.label)}</li>`;
    });

    // The hidden input is the value carrier captureEdits reads; the search input
    // carries the error styling + aria so the per-field error UI stays visible.
    const ariaSearch = invalid ? ` aria-invalid="true" aria-describedby="${errId}"` : '';
    return `<div class="import-retry-assoc" data-testid="picker-retry-${rowIndex}-${field.srcIdx}">`
      + `<input type="text" class="${searchCls}" role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off" placeholder="${escapeAttr(placeholder)}" value="${escapeAttr(currentLabel)}" data-testid="${searchId}"${ariaSearch}>`
      + `<input type="hidden" class="import-retry-input" data-field-idx="${field.srcIdx}" data-testid="input-retry-${rowIndex}-${field.srcIdx}" value="${escapeAttr(rawStr)}">`
      + `<ul class="import-retry-assoc-list" role="listbox" data-empty-label="${escapeAttr(noMatch)}" hidden>${opts}</ul>`
      + `</div>`;
  }

  // Type-specific inputs for kinds without an option set. `field.kind` is the
  // raw kind for regular imports and the resolved type token for joins, so
  // normalize both through resolveKindType.
  const editorType = resolveKindType(resolveColumnKind(field.kind));
  if (/[\r\n]/.test(rawStr)) return `<textarea ${idAttrs}>\n${escapeAttr(rawStr)}</textarea>`;
  if (editorType === 'date') {
    const iso = toISODate(rawStr);
    if (rawStr === '' || iso) return `<input type="date" ${idAttrs} value="${escapeAttr(iso)}">`;
    // Non-normalizable date: keep it as editable text so the value isn't lost.
    return `<input type="text" ${idAttrs} value="${escapeAttr(rawStr)}">`;
  }
  if (['number', 'int', 'float', 'range'].includes(editorType)) {
    // A native number input silently blanks any value it can't represent. Since
    // failed rows often carry exactly such values, only use it when the current
    // value is empty or numeric; otherwise fall back to text so the original
    // value stays visible and isn't lost on re-validate/confirm.
    if (rawStr === '' || !isNaN(Number(rawStr))) {
      return `<input type="number" step="any" ${idAttrs} value="${escapeAttr(rawStr)}">`;
    }
    return `<input type="text" ${idAttrs} value="${escapeAttr(rawStr)}">`;
  }
  return `<input type="text" ${idAttrs} value="${escapeAttr(rawStr)}">`;
}


/**
 * Wires up the searchable association combobox(es) emitted by
 * {@link buildRetryInputHtml} inside a freshly-rendered review container.
 *
 * Each `.import-retry-assoc` holds a visible search input, a hidden value input
 * (the `.import-retry-input` captureEdits reads), and a `<ul>` of options. This
 * function makes the search input filter the options by their `data-label`,
 * lets the user pick one with mouse or keyboard, and writes the chosen record's
 * id into the hidden input. Typing a label that exactly matches an option also
 * resolves the id, so a user can type-and-tab without an explicit click; any
 * other typed text clears the id (so a stale pick is never silently kept).
 *
 * Idempotent: pickers already wired (flagged via `dataset.wired`) are skipped,
 * so it is safe to call after every re-render.
 *
 * @param {HTMLElement} root - The container holding the rendered review rows.
 */
export function wireRetryAssocPickers(root) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  root.querySelectorAll('.import-retry-assoc').forEach(picker => {
    if (picker.dataset && picker.dataset.wired === '1') return;
    const search = picker.querySelector('.import-retry-assoc-search');
    const hidden = picker.querySelector('.import-retry-input');
    const list = picker.querySelector('.import-retry-assoc-list');
    if (!search || !hidden || !list) return;
    if (picker.dataset) picker.dataset.wired = '1';

    const options = Array.from(list.querySelectorAll('.import-retry-assoc-option'));
    let activeIdx = -1;

    const visibleOptions = () => options.filter(o => !o.hidden);
    function clearActive() {
      options.forEach(o => o.classList.remove('import-retry-assoc-option-active'));
    }
    function setActive(idx) {
      clearActive();
      const vis = visibleOptions();
      if (idx < 0 || idx >= vis.length) { activeIdx = -1; return; }
      activeIdx = idx;
      const el = vis[idx];
      el.classList.add('import-retry-assoc-option-active');
      if (typeof el.scrollIntoView === 'function') {
        try { el.scrollIntoView({ block: 'nearest' }); } catch (e) { /* jsdom */ }
      }
    }
    function open() { list.hidden = false; search.setAttribute('aria-expanded', 'true'); }
    function close() { list.hidden = true; search.setAttribute('aria-expanded', 'false'); activeIdx = -1; clearActive(); }

    // Filters the option list by the current query and resolves the hidden id
    // when the typed text exactly matches a label (case-insensitive). The
    // "(none)" option is always shown so the user can clear the value.
    function applyFilter() {
      const q = search.value.trim().toLowerCase();
      let exactVal = null;
      let exactSeen = false;
      options.forEach(o => {
        const isNone = (o.getAttribute('data-value') || '') === '';
        const label = (o.getAttribute('data-label') || '').toLowerCase();
        const match = isNone || q === '' || label.includes(q);
        o.hidden = !match;
        if (!isNone && q !== '' && label === q && !exactSeen) { exactVal = o.getAttribute('data-value'); exactSeen = true; }
      });
      // Reflect the typed text in the hidden id: exact label → its id, blank →
      // cleared, anything else → cleared (forces an explicit pick).
      hidden.value = q === '' ? '' : (exactVal != null ? exactVal : '');
    }

    function choose(opt) {
      if (!opt) return;
      const val = opt.getAttribute('data-value') || '';
      hidden.value = val;
      search.value = val === '' ? '' : (opt.getAttribute('data-label') || '');
      options.forEach(o => o.setAttribute('aria-selected', o === opt ? 'true' : 'false'));
      close();
    }

    search.addEventListener('focus', () => { applyFilter(); open(); });
    search.addEventListener('input', () => { applyFilter(); open(); setActive(-1); });
    search.addEventListener('blur', () => { setTimeout(close, 150); });
    search.addEventListener('keydown', (e) => {
      const vis = visibleOptions();
      if (e.key === 'ArrowDown') {
        e.preventDefault(); if (list.hidden) open();
        setActive(activeIdx < vis.length - 1 ? activeIdx + 1 : 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault(); if (list.hidden) open();
        setActive(activeIdx > 0 ? activeIdx - 1 : vis.length - 1);
      } else if (e.key === 'Enter') {
        if (!list.hidden && activeIdx >= 0 && activeIdx < vis.length) { e.preventDefault(); choose(vis[activeIdx]); }
      } else if (e.key === 'Escape') {
        if (!list.hidden) { e.preventDefault(); close(); }
      }
    });

    // mousedown (not click) so the option is chosen before the input's blur
    // closes the list.
    options.forEach(opt => {
      opt.addEventListener('mousedown', (e) => { e.preventDefault(); choose(opt); });
    });
  });
}


/**
 * Opens a modal dialog for importing data from files (CSV, TSV, TXT, JSON, XML, HTML, XLS).
 * The dialog provides a multi-step workflow:
 *   1. File upload via drag-and-drop or file picker
 *   2. Table selection (when a file contains multiple tables)
 *   3. Data preview (first 10 rows)
 *   4. Column mapping (source columns → destination relation columns)
 *   5. Optional text editing of parsed data
 *   6. Confirmation and row insertion
 *
 * @param {Object} st - The relation state object containing `st.relation.columns` (column definitions)
 *   and `st.relation.items` (data rows). Rows are appended in-place on confirm.
 *
 * Pattern: Single-function dialog builder with nested closures for state management.
 * All sub-functions (processFile, selectTable, showPreview, buildMapping, findBestColumnMatch)
 * are closures sharing the dialog's local state (parsedTables, currentTable, columnMapping).
 *
 * Issues / Observations:
 * - The text-edit toggle reuses `t('relation.assoc.edit_text')` and `t('relation.assoc.update_from_edit')`
 *   which are association-related translation keys — should have dedicated import-specific keys.
 * - No validation that mapped destination columns are unique (two source columns could map to the
 *   same destination, causing silent data overwrites within a row).
 * - No undo mechanism after import confirmation.
 * - The file size display uses KB with 1 decimal, which may be misleading for very large files.
 */
export function showImportDialog(st) {
  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay';
  overlay.style.zIndex = '100001';

  const dialog = document.createElement('div');
  dialog.className = 'import-dialog';

  dialog.innerHTML = `
    <div class="import-dialog-header">
      <h3>${t('relation.import.title')}</h3>
      <button class="btn btn-outline import-close">✕</button>
    </div>
    <div class="import-dialog-body">
      <div class="import-step import-step-upload">
        <label class="import-label">${t('relation.import.select_file')}</label>
        <div class="import-dropzone" data-testid="import-dropzone">
          <span class="import-dropzone-text">${t('relation.import.dropzone_text')}</span>
          <input type="file" class="import-file-input" accept=".csv,.tsv,.txt,.xls,.xml,.html,.htm,.json" style="display:none">
        </div>
        <div class="import-file-info" style="display:none"></div>
      </div>
      <div class="import-step import-step-tables" style="display:none">
        <label class="import-label">${t('relation.import.tables_found')}</label>
        <select class="import-table-select"></select>
      </div>
      <div class="import-step import-step-preview" style="display:none">
        <label class="import-label">${t('relation.import.preview_label')} · ${t('relation.import.comparison')}</label>
        <div class="import-id-contract-wrap" style="display:none"></div>
        <div class="import-preview-table-wrap"></div>
      </div>
      <div class="import-step import-step-mapping" style="display:none">
        <label class="import-label">${t('relation.import.column_mapping')}</label>
        <div class="import-mapping-body"></div>
      </div>
      <div class="import-step import-step-text" style="display:none">
        <label class="import-label">${t('relation.import.edit_data_text')}</label>
        <textarea class="import-text-area" rows="10" spellcheck="false"></textarea>
      </div>
    </div>
    <div class="import-dialog-footer">
      <button class="btn btn-outline import-cancel">${t('relation.common.cancel')}</button>
      <button class="btn btn-outline import-edit-text" style="display:none">${t('relation.import.edit_text_btn')}</button>
      <button class="btn btn-primary import-confirm" style="display:none">${t('relation.import.confirm_btn')}</button>
    </div>
  `;

  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  const closeDialog = () => overlay.remove();
  overlay.addEventListener('click', e => { if (e.target === overlay) closeDialog(); });
  dialog.querySelector('.import-close').addEventListener('click', closeDialog);
  dialog.querySelector('.import-cancel').addEventListener('click', closeDialog);

  const dropzone = dialog.querySelector('.import-dropzone');
  const fileInput = dialog.querySelector('.import-file-input');
  const fileInfo = dialog.querySelector('.import-file-info');
  const stepTables = dialog.querySelector('.import-step-tables');
  const tableSelect = dialog.querySelector('.import-table-select');
  const stepPreview = dialog.querySelector('.import-step-preview');
  const idContractWrap = dialog.querySelector('.import-id-contract-wrap');
  const previewWrap = dialog.querySelector('.import-preview-table-wrap');
  const stepMapping = dialog.querySelector('.import-step-mapping');
  const mappingBody = dialog.querySelector('.import-mapping-body');
  const stepText = dialog.querySelector('.import-step-text');
  const textArea = dialog.querySelector('.import-text-area');
  const editTextBtn = dialog.querySelector('.import-edit-text');
  const confirmBtn = dialog.querySelector('.import-confirm');

  const destination = st.relation;
  const destinationName = destination.name || st.uid || '—';
  const schema = Object.entries(destination.columns);
  const destinationValid = () => overlay.isConnected && st.relation === destination &&
    (destination.name || st.uid || '—') === destinationName && schema.length === Object.keys(destination.columns).length &&
    Object.entries(destination.columns).every(([name, kind], i) => name === schema[i][0] && kind === schema[i][1]);
  let reviewedRows = [];
  let reviewedMapping = [];
  let reviewedItems;
  let chosenIdContract = null;
  let reviewedIdContract = null;
  const mappingValues = () => columnMapping.map(m => m.destSelect.value);
  let readVersion = 0;
  let parsedTables = [];
  let currentTable = null;
  let columnMapping = [];
  // For join (virtual) imports: per-segment-id source-column index to match
  // existing records by (instead of always creating a new record).
  let matchBySegment = {};

  function reportFileError(err) {
    const message = err instanceof UnclosedCSVFieldError
      ? tf('relation.import.csv_unclosed_field', {line: err.line})
      : tf('relation.toast.file_error', {msg: err.message});
    _rb('showToast')(message, 'error');
  }

  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('dragover'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone.addEventListener('drop', e => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) processFile(e.dataTransfer.files[0]);
  });
  fileInput.addEventListener('change', () => { if (fileInput.files.length > 0) processFile(fileInput.files[0]); });

  /**
   * Reads and parses an uploaded file based on its extension, delegating to the
   * appropriate parser from `parsers.js`. Supports CSV/TSV/TXT, JSON, XML, HTML, and
   * Excel XML (.xls) formats. XLSX is explicitly rejected.
   *
   * After parsing, if multiple tables are found, shows a table selector dropdown.
   * Always selects the first table by default.
   *
   * @param {File} file - The File object from the file input or drag-and-drop.
   *
   * Note: Uses `file.text()` (modern API) — no fallback for older browsers.
   * Note: The `parsedTables.forEach` callback shadows the global `t` function with the
   *   loop variable name `t`, which works but could confuse readers.
   */
  async function processFile(file) {
    const version = ++readVersion;
    // A failed or superseded read must never leave a previous import actionable.
    currentTable = null;
    parsedTables = [];
    columnMapping = [];
    reviewedRows = [];
    reviewedMapping = [];
    reviewedItems = undefined;
    chosenIdContract = null;
    reviewedIdContract = null;
    matchBySegment = {};
    confirmBtn.disabled = true;
    for (const el of [stepTables, stepPreview, idContractWrap, stepMapping, stepText, editTextBtn, confirmBtn]) {
      el.style.display = 'none';
    }
    for (const el of [tableSelect, idContractWrap, previewWrap, mappingBody]) el.replaceChildren();
    textArea.value = '';
    editTextBtn.textContent = t('relation.import.edit_text_btn');
    const ext = file.name.split('.').pop().toLowerCase();
    fileInfo.style.display = '';
    fileInfo.textContent = tf('relation.import.file_info', {name: file.name, size: (file.size / 1024).toFixed(1)});
    dropzone.style.display = 'none';

    try {
      const text = await file.text();
      if (version !== readVersion) return;

      if (ext === 'csv' || ext === 'tsv' || ext === 'txt') {
        parsedTables = parseCSV(text, ext === 'tsv' ? '\t' : null);
      } else if (ext === 'json') {
        parsedTables = parseJSONFile(text);
      } else if (ext === 'xml') {
        parsedTables = parseXMLFile(text);
      } else if (ext === 'html' || ext === 'htm') {
        parsedTables = parseHTMLFile(text);
      } else if (ext === 'xlsx') {
        _rb('showToast')(t('relation.toast.xlsx_not_supported'), 'error');
        return;
      } else if (ext === 'xls') {
        parsedTables = parseExcelXML(text);
      } else {
        _rb('showToast')(tf('relation.toast.format_not_supported', {ext}), 'error');
        return;
      }

      if (parsedTables.length === 0) {
        _rb('showToast')(t('relation.toast.no_tables_found'), 'warning');
        return;
      }

      if (parsedTables.length > 1) {
        stepTables.style.display = '';
        tableSelect.innerHTML = '';
        parsedTables.forEach((t, i) => {
          const opt = document.createElement('option');
          opt.value = i;
          opt.textContent = t.name || `Tabela ${i + 1} (${t.rows.length} registos)`;
          tableSelect.appendChild(opt);
        });
        tableSelect.addEventListener('change', () => selectTable(parseInt(tableSelect.value)));
      }

      selectTable(0);
    } catch (err) {
      if (version !== readVersion) return;
      fileInput.value = '';
      dropzone.style.display = '';
      reportFileError(err);
    }
  }

  /**
   * Selects a parsed table by index and triggers preview rendering and column mapping.
   * Shows the edit-text and confirm buttons.
   *
   * @param {number} idx - Zero-based index into the `parsedTables` array.
   */
  function selectTable(idx) {
    currentTable = parsedTables[idx];
    if (!currentTable) return;

    chosenIdContract = null;
    reviewedIdContract = null;
    buildMapping(currentTable);
    showPreview(currentTable);
    editTextBtn.style.display = '';
    confirmBtn.style.display = '';
  }

  // Preview only converts and validates. No sync, write-back, log or render hooks.
  function showPreview(table) {
    stepPreview.style.display = '';
    const join = !!_rb('isVirtualRelation')?.(st.relation);
    const { fields, idColIdx } = join ? computeJoinFields() : computeRegularFields();
    const idContractInfo = join
      ? { mappedIdField: null, autoContract: null, effectiveContract: null, needsChoice: false }
      : resolveIdContractForFields(st, fields, idColIdx, chosenIdContract);
    const { mappedIdField, effectiveContract, needsChoice } = idContractInfo;
    const idContractBlocked = !join && needsChoice && !effectiveContract;

    if (needsChoice && mappedIdField) {
      const displayCol = columnDisplayName(st, mappedIdField.destCol);
      idContractWrap.style.display = '';
      idContractWrap.innerHTML = `
        <fieldset class="import-id-contract-box${idContractBlocked ? ' import-id-contract-pending' : ''}" data-testid="import-id-contract-picker">
          <legend class="import-id-contract-title">${escapeAttr(tf('relation.import.id_contract_title', { column: displayCol }))}</legend>
          <p class="import-id-contract-prompt">${escapeAttr(t('relation.import.id_contract_prompt'))}</p>
          <div class="import-id-contract-options">
            <label class="import-id-contract-option${chosenIdContract === 'string' ? ' is-selected' : ''}">
              <input type="radio" name="import-id-contract" value="string"${chosenIdContract === 'string' ? ' checked' : ''} data-testid="radio-import-id-contract-string">
              <span class="import-id-contract-option-body">
                <span class="import-id-contract-option-label">${escapeAttr(t('relation.import.id_contract_text_label'))}</span>
                <span class="import-id-contract-option-hint">${escapeAttr(t('relation.import.id_contract_text_hint'))}</span>
              </span>
            </label>
            <label class="import-id-contract-option${chosenIdContract === 'numeric' ? ' is-selected' : ''}">
              <input type="radio" name="import-id-contract" value="numeric"${chosenIdContract === 'numeric' ? ' checked' : ''} data-testid="radio-import-id-contract-numeric">
              <span class="import-id-contract-option-body">
                <span class="import-id-contract-option-label">${escapeAttr(t('relation.import.id_contract_integer_label'))}</span>
                <span class="import-id-contract-option-hint">${escapeAttr(t('relation.import.id_contract_integer_hint'))}</span>
              </span>
            </label>
          </div>
          <p class="import-id-contract-warning">${escapeAttr(t('relation.import.id_contract_json_hint'))}</p>
          ${idContractBlocked ? `<p class="import-id-contract-required" data-testid="text-import-id-contract-required">${escapeAttr(t('relation.import.id_contract_required_notice'))}</p>` : ''}
        </fieldset>
      `;
      idContractWrap.querySelectorAll('input[name="import-id-contract"]').forEach(radio => {
        radio.addEventListener('change', () => {
          chosenIdContract = radio.value === 'numeric' ? 'numeric' : 'string';
          showPreview(table);
        });
      });
    } else {
      idContractWrap.style.display = 'none';
      idContractWrap.replaceChildren();
    }

    const draft = importDraft(st);
    const converted = table.rows.map((row, rowIdx) => {
      const result = prepareImportRow(draft, row, fields, _rb('convertValue'), join, rowIdx + 1, effectiveContract);
      if (result.ok && !join) draft.relation.items.push(result.payload);
      return result;
    });
    if (!join) assignImportIds(st, idColIdx, converted.filter(r => r.ok).map(r => r.payload), effectiveContract);
    reviewedRows = converted;
    reviewedMapping = mappingValues();
    reviewedItems = destination.items.slice();
    reviewedIdContract = effectiveContract;
    const invalid = converted.filter(r => !r.ok).length;
    const unknown = table.headers.filter(h => !draft.columnNames.some(n => n.toLowerCase() === h.toLowerCase()));
    const mapped = new Map(fields.map(f => [f.srcIdx, f]));
    const display = v => escapeAttr(JSON.stringify(v) ?? '');
    let html = `<div>${t('relation.output.records')}: ${converted.length} · ${t('relation.import.unknown_headers')}: ${escapeAttr(unknown.join(', ') || '—')} · ${t('relation.import.invalid_rows')}: ${invalid}</div>
      <table class="import-preview-table"><thead><tr><th>#</th>`;
    table.headers.forEach((h,i) => {
      const f = mapped.get(i);
      html += `<th>${escapeAttr(h)} → ${f ? escapeAttr(f.destCol + ' (' + resolveColumnKind(f.kind) + ')') : t('relation.import.ignore_column')}</th>`;
    });
    html += '</tr></thead><tbody>';
    converted.forEach((r,i) => {
      if (i >= 10 && r.ok) return;
      const reason = r.ok ? '' : (join ? joinReasonText(r) : regularReasonText(r));
      html += `<tr><td>${i+1} ${escapeAttr(reason)}</td>`;
      table.headers.forEach((_,j) => {
        const f = mapped.get(j);
        const hasFieldErr = f && !r.ok && (
          (r.reason === 'conversion_error' && r.column === f.destCol) ||
          (Array.isArray(r.errors) && r.errors.some(e => e && e.field === f.destCol))
        );
        const after = !f ? '—' : (hasFieldErr ? '×' : display(r.payload[f.destIdx]));
        html += `<td>${display(table.rows[i][j])} → ${after}</td>`;
      });
      html += '</tr>';
    });
    previewWrap.innerHTML = html + '</tbody></table>';
    confirmBtn.disabled = !fields.length || !converted.length || stepText.style.display !== 'none' || idContractBlocked;
    confirmBtn.textContent = `${t('relation.common.confirm')}: ${t('relation.import.confirm_btn')} → ${destinationName}`;
  }

  /**
   * Builds the column-mapping UI, creating one row per source column with a dropdown
   * to select the corresponding destination column in the relation. Uses `findBestColumnMatch`
   * to auto-select the most likely destination column based on name similarity.
   *
   * Each mapping row shows: source column name → destination dropdown → kind indicator.
   * The `columnMapping` array is populated with `{ srcIdx, srcCol, destSelect }` entries
   * for use during the confirm step.
   *
   * @param {Object} table - Parsed table object with `headers` (string[]).
   *
   * Note: The "(ignorar)" skip option is hardcoded in Portuguese.
   * Note: Destination columns are identified by `Object.keys(st.relation.columns)` which
   *   gives column names, while kinds come from `Object.values(st.relation.columns)`.
   *   This assumes `columns` is an ordered object (valid in modern JS engines).
   */
  function buildMapping(table) {
    stepMapping.style.display = '';
    const destCols = Object.keys(st.relation.columns);
    const destKinds = Object.values(st.relation.columns);
    const isVirtual = !!(_rb('isVirtualRelation') && _rb('isVirtualRelation')(st.relation));
    const colProv = (isVirtual && st.relation._virtual) ? st.relation._virtual.colProv : null;
    const resolveKind = _rb('resolveColumnKind') || resolveColumnKind;
    columnMapping = [];

    // Resolve a human-readable kind label and (for joins) the source entity per
    // destination column. For join relations, only editable columns can receive
    // imported values (read-only/derived/id/aggregated columns are excluded), so
    // each imported row can be routed back to the correct source relations.
    const destInfo = destCols.map((dc, di) => {
      const kind = resolveKind(destKinds[di]);
      let editable = true;
      let importable = true;
      let entity = '';
      if (isVirtual && colProv && colProv[di]) {
        editable = colProv[di].editable !== false;
        // Association columns are not inline-editable but CAN receive imported
        // counterpart ids (converted to first-class links by createVirtualRecord).
        importable = editable || colProv[di].importable === true;
        entity = colProv[di].relationName || '';
      }
      return { name: dc, kind, editable, importable, entity };
    });
    const selectableCols = destInfo.filter(d => d.importable && (d.kind !== 'id' || !isVirtual)).map(d => d.name);
    const labelFor = (info) => {
      let label = `${info.name} (${info.kind})`;
      if (isVirtual && info.entity) label += ` — ${info.entity}`;
      return label;
    };

    mappingBody.innerHTML = '';
    matchBySegment = {};

    if (isVirtual) {
      const notice = document.createElement('div');
      notice.className = 'import-mapping-notice';
      notice.setAttribute('data-testid', 'import-join-notice');
      notice.textContent = t('relation.import.join_notice');
      mappingBody.appendChild(notice);

      // Per-segment "match existing by column" options. For each source segment,
      // let the user pick a column to match imported rows against existing
      // records; matched rows link to the existing record instead of creating.
      const segments = (st.relation._virtual && st.relation._virtual.segments) || [];
      if (colProv && segments.length > 0) {
        const segNameCount = {};
        segments.forEach(s => { segNameCount[s.relationName] = (segNameCount[s.relationName] || 0) + 1; });

        const matchWrap = document.createElement('div');
        matchWrap.className = 'import-match-wrap';
        matchWrap.setAttribute('data-testid', 'import-match-wrap');

        const matchLabel = document.createElement('div');
        matchLabel.className = 'import-match-title';
        matchLabel.textContent = t('relation.import.match_title');
        matchWrap.appendChild(matchLabel);

        segments.forEach(seg => {
          // Editable columns belonging to this segment can serve as a match key.
          const segCols = [];
          colProv.forEach((cp, di) => {
            if (cp && cp.segmentId === seg.id && cp.editable !== false && cp.sourceColIdx != null) {
              segCols.push({ idx: cp.sourceColIdx, name: cp.sourceColName || destCols[di] });
            }
          });
          if (segCols.length === 0) return;

          const segName = segNameCount[seg.relationName] > 1 ? `${seg.relationName} #${seg.id}` : seg.relationName;
          const row = document.createElement('div');
          row.className = 'import-match-row';

          const segLabel = document.createElement('span');
          segLabel.className = 'import-match-seg';
          segLabel.textContent = segName;

          const select = document.createElement('select');
          select.className = 'import-match-select';
          select.setAttribute('data-testid', `import-match-select-${seg.id}`);
          const createOpt = document.createElement('option');
          createOpt.value = '';
          createOpt.textContent = t('relation.import.match_create_new');
          select.appendChild(createOpt);
          segCols.forEach(col => {
            const opt = document.createElement('option');
            opt.value = String(col.idx);
            opt.textContent = tf('relation.import.match_by_column', { column: col.name });
            select.appendChild(opt);
          });
          // Secondary choice: when matching, "link only" vs "link and update".
          const updateSelect = document.createElement('select');
          updateSelect.className = 'import-match-update-select';
          updateSelect.setAttribute('data-testid', `import-match-update-select-${seg.id}`);
          const linkOnlyOpt = document.createElement('option');
          linkOnlyOpt.value = 'link';
          linkOnlyOpt.textContent = t('relation.import.match_link_only');
          updateSelect.appendChild(linkOnlyOpt);
          const linkUpdateOpt = document.createElement('option');
          linkUpdateOpt.value = 'update';
          linkUpdateOpt.textContent = t('relation.import.match_link_update');
          updateSelect.appendChild(linkUpdateOpt);
          updateSelect.style.display = 'none';

          const applyChoice = () => {
            if (select.value === '') {
              delete matchBySegment[seg.id];
              updateSelect.style.display = 'none';
            } else {
              updateSelect.style.display = '';
              matchBySegment[seg.id] = {
                mode: 'match',
                matchColIdx: parseInt(select.value, 10),
                update: updateSelect.value === 'update'
              };
            }
          };
          select.addEventListener('change', applyChoice);
          updateSelect.addEventListener('change', applyChoice);

          row.appendChild(segLabel);
          row.appendChild(select);
          row.appendChild(updateSelect);
          matchWrap.appendChild(row);
        });

        if (matchWrap.querySelector('.import-match-row')) mappingBody.appendChild(matchWrap);
      }
    }

    table.headers.forEach((srcCol, srcIdx) => {
      const bestMatch = findBestColumnMatch(srcCol, selectableCols.filter(name =>
        resolveKind(st.relation.columns[name]) !== 'id' || name.toLowerCase() === srcCol.toLowerCase()));
      const mapRow = document.createElement('div');
      mapRow.className = 'import-mapping-row';

      const srcLabel = document.createElement('span');
      srcLabel.className = 'import-mapping-src';
      srcLabel.textContent = srcCol;

      const arrow = document.createElement('span');
      arrow.className = 'import-mapping-arrow';
      arrow.textContent = '→';

      const destSelect = document.createElement('select');
      destSelect.className = 'import-mapping-dest';
      const ignoreOpt = document.createElement('option');
      ignoreOpt.value = '';
      ignoreOpt.textContent = t('relation.import.ignore_column');
      destSelect.appendChild(ignoreOpt);
      destInfo.forEach((info) => {
        if (!selectableCols.includes(info.name)) return;
        const opt = document.createElement('option');
        opt.value = info.name;
        opt.textContent = labelFor(info);
        if (info.name === bestMatch) opt.selected = true;
        destSelect.appendChild(opt);
      });

      const convertLabel = document.createElement('span');
      convertLabel.className = 'import-mapping-convert';
      if (bestMatch) {
        const info = destInfo[destCols.indexOf(bestMatch)];
        if (info) convertLabel.textContent = `→ ${info.kind}`;
      }

      destSelect.addEventListener('change', () => {
        chosenIdContract = null;
        reviewedIdContract = null;
        showPreview(table);
        const selectedDest = destSelect.value;
        if (selectedDest) {
          const info = destInfo[destCols.indexOf(selectedDest)];
          convertLabel.textContent = info ? `→ ${info.kind}` : '';
        } else {
          convertLabel.textContent = '';
        }
      });

      mapRow.appendChild(srcLabel);
      mapRow.appendChild(arrow);
      mapRow.appendChild(destSelect);
      mapRow.appendChild(convertLabel);
      mappingBody.appendChild(mapRow);

      columnMapping.push({ srcIdx, srcCol, destSelect });
    });
  }

  /**
   * Finds the best-matching destination column for a given source column name using
   * case-insensitive, punctuation-stripped string comparison. Exact matches score 100;
   * substring containment scores 50+ proportional to length ratio.
   *
   * @param {string} srcCol - Source column name from the imported file.
   * @param {string[]} destCols - Array of destination column names in the relation.
   * @returns {string|null} The best-matching destination column name, or null if no
   *   match scores >= 40.
   *
   * Note: The algorithm is simple substring matching — it does not use edit distance
   * or fuzzy matching, so "first_name" won't match "nome" across languages.
   * Note: Strips underscores, hyphens, and spaces but not other punctuation.
   */
  function findBestColumnMatch(srcCol, destCols) {
    const srcLower = srcCol.toLowerCase().replace(/[_\-\s]/g, '');
    let bestMatch = null;
    let bestScore = 0;
    destCols.forEach(dc => {
      const dcLower = dc.toLowerCase().replace(/[_\-\s]/g, '');
      if (srcLower === dcLower) { bestMatch = dc; bestScore = 100; return; }
      if (dcLower.includes(srcLower) || srcLower.includes(dcLower)) {
        const score = 50 + (Math.min(srcLower.length, dcLower.length) / Math.max(srcLower.length, dcLower.length)) * 30;
        if (score > bestScore) { bestMatch = dc; bestScore = score; }
      }
    });
    return bestScore >= 40 ? bestMatch : null;
  }

  editTextBtn.addEventListener('click', () => {
    if (stepText.style.display === 'none') {
      stepText.style.display = '';
      if (currentTable) {
        textArea.value = exportToCSV(currentTable.rows, currentTable.headers);
        confirmBtn.disabled = true;
      }
      editTextBtn.textContent = t('relation.assoc.update_from_edit');
    } else {
      try {
        const [edited] = parseCSV(textArea.value);
        if (!edited) return;
        stepText.style.display = 'none';
        currentTable = edited;
        chosenIdContract = null;
        reviewedIdContract = null;
        buildMapping(currentTable);
        showPreview(currentTable);
      } catch (err) {
        reportFileError(err);
        return;
      }
      stepText.style.display = 'none';
      editTextBtn.textContent = t('relation.assoc.edit_text');
    }
  });

  /**
   * Imports rows into a JOIN (virtual) relation by routing each mapped row back to
   * its source relations via the write-back machinery (`createVirtualRecord`).
   * Only editable columns are written; ids/links are generated by the write-back.
   * Reports clear per-batch success/failure counts.
   */
  /**
   * Computes the mapped, editable, non-id destination fields for a join import.
   * Each field carries the source column index, destination column name/index and
   * resolved kind, so a single source row can be converted and routed consistently
   * by both the initial import and the per-row retry flow.
   * @returns {{destCols:string[], fields:Array<{srcIdx:number, destCol:string, destIdx:number, kind:string}>}}
   */
  function computeJoinFields() {
    const destCols = Object.keys(st.relation.columns);
    const destKinds = Object.values(st.relation.columns);
    const resolveKind = _rb('resolveColumnKind') || resolveColumnKind;
    const colProv = st.relation._virtual ? st.relation._virtual.colProv : null;
    const fields = [];
    columnMapping.forEach(({ srcIdx, destSelect }) => {
      const destCol = destSelect.value;
      if (!destCol) return;
      const destIdx = destCols.indexOf(destCol);
      if (destIdx < 0) return;
      // Read-only columns are excluded UNLESS they are importable (association
      // columns accept a counterpart id that becomes a first-class link).
      if (colProv && colProv[destIdx] && colProv[destIdx].editable === false && colProv[destIdx].importable !== true) return;
      const kind = resolveKind(destKinds[destIdx]);
      if (kind === 'id') return;
      fields.push({ srcIdx, destCol, destIdx, kind });
    });
    return { destCols, fields };
  }

  /**
   * Builds the import "flow" object for a join (virtual) relation. The flow knows
   * how to dry-run a source row (convert + validate, NO write-back / mutation) and
   * how to commit a batch of already-prepared rows by routing them to their source
   * relations via `createVirtualRecord`. Returns `null` (after surfacing a toast)
   * when the relation cannot accept an import at all.
   * @returns {Object|null}
   */
  function buildJoinFlow() {
    const createVirtualRecord = _rb('createVirtualRecord');
    if (!createVirtualRecord) {
      _rb('showToast')(t('relation.virtual.err_create'), 'error');
      return null;
    }
    if (st.relation._virtual && st.relation._virtual.provenanceLost) {
      _rb('showToast')(t('relation.virtual.err_create_provenance_lost'), 'error');
      return null;
    }

    // Require at least one editable destination column to be mapped, otherwise
    // imported rows cannot be routed to any source relation.
    const fields = computeJoinFields().fields;
    if (fields.length === 0) {
      _rb('showToast')(t('relation.import.join_no_writable'), 'warning');
      return null;
    }

    // Snapshot the per-segment match configuration (segmentId → source-column idx).
    const matchConfig = { ...matchBySegment };
    // Whether any segment is set to "Link and update fields" (the upsert mode that
    // can overwrite existing records). Drives the pre-commit overwrite warning.
    const hasUpdateSegment = Object.values(matchConfig).some(c => c && c.mode === 'match' && c.update);
    const convertValue = _rb('convertValue');
    const importedMapping = {};
    columnMapping.forEach(({ srcIdx, destSelect }) => {
      if (destSelect.value) importedMapping[currentTable.headers[srcIdx] || ('col_' + srcIdx)] = destSelect.value;
    });

    return {
      fields,
      reasonText: joinReasonText,
      /**
       * Dry-run the upsert across the already-prepared rows (NO mutation) and return
       * the de-duplicated list of existing records that "Link and update fields"
       * would overwrite, each with its per-field diff. Returns [] when no segment is
       * in update mode, so callers can skip the overwrite warning entirely.
       * @param {Array<{payload:*}>} prepared
       * @returns {Array<{relationName:string, recordId:*, changes:Array<{column:string, old:*, new:*}>}>}
       */
      previewUpdates(prepared) {
        if (!hasUpdateSegment) return [];
        const previewVirtualUpdate = _rb('previewVirtualUpdate');
        if (!previewVirtualUpdate) return [];
        const byRecord = new Map();
        prepared.forEach(p => {
          const ups = previewVirtualUpdate(st.relation, p.payload, matchConfig) || [];
          ups.forEach(u => {
            const key = u.relationName + '\u0000' + u.recordId;
            const existing = byRecord.get(key);
            if (!existing) {
              byRecord.set(key, { relationName: u.relationName, recordId: u.recordId, displayId: u.displayId, changes: u.changes.slice() });
              return;
            }
            // Same record touched by several import rows: merge per-column (last wins).
            u.changes.forEach(ch => {
              const ix = existing.changes.findIndex(e => e.column === ch.column);
              if (ix >= 0) existing.changes[ix] = ch; else existing.changes.push(ch);
            });
          });
        });
        return Array.from(byRecord.values());
      },
      /**
       * Dry-run a source row: convert + validate (auto-correcting in place) without
       * routing it anywhere. Returns the prepared destination row on success.
       */
      prepareRow(srcRow, draft = importDraft(st)) {
        return prepareImportRow(draft, srcRow, fields, convertValue, true);
      },
      /**
       * Commit prepared rows by creating the underlying virtual records. Rows whose
       * write-back fails (rare — validation already passed) are returned so they can
       * be re-surfaced for review.
       */
      commit(prepared, overwriteAllow) {
        let imported = 0, corrected = 0, warned = 0, matched = 0, updated = 0;
        const commitFailures = [];
        const sampleWarnings = [];
        prepared.forEach((p, i) => {
          const res = createVirtualRecord(st.relation, p.payload, matchConfig, overwriteAllow);
          if (res && res.ok) {
            imported++;
            if (p.corrected) corrected++;
            if (p.warned) {
              warned++;
              if (p.warnings && sampleWarnings.length < 5) sampleWarnings.push(...p.warnings);
            }
            if (Array.isArray(res.created) && res.created.some(c => c && c.matched)) matched++;
            if (res.updatedCount > 0) updated++;
          } else {
            commitFailures.push({ index: p.index || (i + 1), reason: (res && res.reason) || 'unknown', srcRow: Array.isArray(p.srcRow) ? p.srcRow.slice() : [] });
          }
        });
        return { imported, corrected, warned, matched, updated, records: [], commitFailures, sampleWarnings };
      },
      /** Log the committed batch in the op-log so it mirrors `items`. */
      logImport(result, rejected) {
        if (result.imported > 0 || rejected > 0) {
          _rb('logOperation')(st, { op: 'import', count: result.imported, rejected: rejected, corrected: result.corrected, matched: result.matched, updated: result.updated, column_mapping: importedMapping, match_by_segment: matchConfig, virtual: true });
        }
      },
      /** Friendly per-flow summary toast(s) after the final commit. */
      reportSummary(result, rejected) {
        if (result.imported === 0 && rejected > 0) {
          _rb('showToast')(t('relation.import.join_all_failed'), 'error');
        } else if (rejected > 0) {
          _rb('showToast')(tf('relation.import.join_partial', { ok: result.imported, failed: rejected }), 'warning');
        } else if (result.updated > 0) {
          _rb('showToast')(tf('relation.import.join_imported_updated', { count: result.imported, updated: result.updated }), 'success');
        } else if (result.matched > 0) {
          _rb('showToast')(tf('relation.import.join_imported_matched', { count: result.imported, matched: result.matched }), 'success');
        } else {
          _rb('showToast')(tf('relation.import.join_imported', { count: result.imported }), 'success');
        }
        if (result.corrected > 0) {
          _rb('showToast')(tf('relation.import.summary_corrected', { corrected: result.corrected }), 'info');
        }
        if (result.warned > 0) {
          _rb('showToast')(tf('relation.import.summary_warned', { warned: result.warned }), 'warning');
          if (result.sampleWarnings && result.sampleWarnings.length) {
            const msgs = result.sampleWarnings.slice(0, 5).map(r => r.message).filter(Boolean);
            if (msgs.length) _rb('showToast')(msgs.join('\n'), 'warning');
          }
        }
      },
    };
  }

  /**
   * Maps a write-back failure reason code to a friendly, translated message.
   * @param {{index:number, reason:string, detail?:string}} failure
   * @returns {string}
   */
  function joinReasonText(failure) {
    const key = 'relation.import.join_reason_' + failure.reason;
    const fallback = 'relation.import.join_reason_unknown';
    if (failure.reason === 'conversion_error' && failure.detail) {
      return tf(key, { column: columnDisplayName(st, failure.detail) });
    }
    if (failure.reason === 'validation_error') {
      return failure.detail
        ? tf('relation.import.join_reason_validation_error', { detail: failure.detail })
        : t('relation.import.join_reason_validation_error_generic');
    }
    const text = t(key);
    return text === key ? t(fallback) : text;
  }

  /**
   * Runs an import "flow" (join or regular) with a PRE-COMMIT review. Every source
   * row is first dry-run validated (no mutation, no write-back). If every row is
   * valid the batch is committed immediately. If any row would be rejected, the
   * dialog switches to an editable review where the user fixes offending cells and
   * re-validates BEFORE anything is committed. Only on the final "Confirm import"
   * are the valid rows committed and the still-failing rows dropped.
   * @param {Object} flow - From {@link buildJoinFlow} / {@link buildRegularFlow}.
   */
  function runImportFlow(flow) {
    const prepared = [];
    const failures = [];
    currentTable.rows.forEach((srcRow, rowIdx) => {
      const res = reviewedRows[rowIdx];
      if (res.ok) {
        prepared.push({ index: rowIdx + 1, srcRow: srcRow.slice(), payload: res.payload, corrected: res.corrected, warned: res.warned, warnings: res.warnings });
      } else {
        failures.push({ index: rowIdx + 1, reason: res.reason, detail: res.detail, column: res.column, errors: friendlyFieldErrors(res, flow.reasonText), srcRow: srcRow.slice() });
      }
    });

    // Show the editable review whenever a row needs fixing OR a row passed but
    // carries warnings (suspicious-but-allowed values), so the user can review
    // and optionally correct the flagged cells before committing. A clean batch
    // with neither failures nor warnings commits immediately.
    const hasWarnings = prepared.some(p => p && p.warned);
    if (failures.length === 0 && !hasWarnings) {
      finalizeImport(flow, prepared, 0);
    } else {
      showImportReview(flow, prepared, failures);
    }
  }

  /**
   * Commits the prepared (valid) rows for a flow, drops the given number of
   * unfixable rows, reports the result and closes the dialog. If committing
   * surfaces late write-back failures (join only), those are re-opened for review.
   * @param {Object} flow
   * @param {Array<{index:number, srcRow:Array, payload:*, corrected:boolean}>} prepared
   * @param {number} droppedCount - Rows the user chose to leave unfixed.
   */
  function finalizeImport(flow, prepared, droppedCount) {
    // When "Link and update fields" is selected, dry-run the upsert and warn the
    // user how many existing records would be overwritten (with a per-field diff)
    // before committing anything. Cancelling leaves the dialog open and untouched.
    const updates = (typeof flow.previewUpdates === 'function') ? flow.previewUpdates(prepared) : [];
    if (updates && updates.length > 0) {
      showOverwriteConfirm(updates, (overwriteAllow) => commitImport(flow, prepared, droppedCount, overwriteAllow));
      return;
    }
    commitImport(flow, prepared, droppedCount);
  }

  /**
   * Commits the prepared (valid) rows for a flow, drops the given number of
   * unfixable rows, reports the result and closes the dialog. If committing
   * surfaces late write-back failures (join only), those are re-opened for review.
   * Split out of {@link finalizeImport} so the optional overwrite-confirmation step
   * can gate it without duplicating the commit logic.
   * @param {Object} flow
   * @param {Array<{index:number, srcRow:Array, payload:*, corrected:boolean}>} prepared
   * @param {number} droppedCount - Rows the user chose to leave unfixed.
   */
  function commitImport(flow, prepared, droppedCount, overwriteAllow) {
    if (!destinationValid()) return _rb('showToast')(t('relation.output.changed'), 'warning');
    const result = flow.commit(prepared, overwriteAllow);
    const rejected = droppedCount + result.commitFailures.length;
    flow.logImport(result, rejected);
    flow.reportSummary(result, rejected);
    const notify = _rb('notifyRelationMutated');
    if (typeof notify === 'function') notify(st);
    else _rb('renderTable')(st);

    if (result.commitFailures.length > 0) {
      // Rare: rows that passed validation but failed at write-back time. The valid
      // ones are already committed, so re-open review only for the stragglers.
      showImportReview(flow, [], result.commitFailures);
    } else {
      closeDialog();
    }
  }

  /**
   * Shows a modal warning listing the existing records the import is about to
   * overwrite (the "Link and update fields" upsert), with a per-field diff preview.
   * Every record AND every changed field carries a checkbox (all selected by
   * default). The user can deselect specific records/fields they don't want
   * touched; the summary count tracks the live selection. On confirm, only the
   * still-selected (record, field) pairs are written — `onConfirm` receives a
   * `Set` of allowlist keys (see {@link overwriteKey}) to thread through the
   * commit. Cancelling leaves the import dialog open and untouched.
   * @param {Array<{relationName:string, recordId:*, changes:Array<{column:string, old:*, new:*}>}>} updates
   * @param {function(Set<string>):void} onConfirm
   */
  function showOverwriteConfirm(updates, onConfirm) {
    // Canonical (record, column) key — must match the upsert write-back so the
    // allowlist the user builds here lines up with what createVirtualRecord skips.
    const mkKey = _rb('overwriteKey') || ((rel, id, col) => rel + '\u0000' + id + '\u0000' + col);

    const overlay = document.createElement('div');
    overlay.className = 'confirm-dialog-overlay';
    overlay.style.zIndex = '100002';
    overlay.setAttribute('data-testid', 'import-overwrite-overlay');

    const dialog = document.createElement('div');
    dialog.className = 'import-dialog';

    const rowsHtml = updates.map((u, ri) => {
      const changesHtml = u.changes.map((ch, ci) => {
        return `
        <li class="import-overwrite-change">
          <label class="import-overwrite-fieldlabel">
            <input type="checkbox" class="import-overwrite-field-cb" data-rec="${ri}" data-ci="${ci}" checked data-testid="checkbox-import-overwrite-field-${ri}-${ci}">
            <span class="import-overwrite-col">${escapeAttr(ch.column)}</span>
            <span class="import-overwrite-old">${escapeAttr(ch.old == null ? '' : ch.old)}</span>
            <span class="import-overwrite-arrow">→</span>
            <span class="import-overwrite-new">${escapeAttr(ch.new == null ? '' : ch.new)}</span>
          </label>
        </li>`;
      }).join('');
      return `
        <li class="import-overwrite-record" data-testid="import-overwrite-record-${escapeAttr(u.recordId)}">
          <div class="import-overwrite-recordhead">
            <label class="import-overwrite-recordlabel">
              <input type="checkbox" class="import-overwrite-record-cb" data-rec="${ri}" checked data-testid="checkbox-import-overwrite-record-${ri}">
              <span class="import-overwrite-relname">${escapeAttr(u.relationName)}</span>
              <span class="import-overwrite-recid">${tf('relation.import.overwrite_record_label', { id: escapeAttr(u.displayId != null ? u.displayId : u.recordId) })}</span>
            </label>
          </div>
          <ul class="import-overwrite-changes">${changesHtml}</ul>
        </li>`;
    }).join('');

    dialog.innerHTML = `
      <div class="import-dialog-header">
        <h3>${t('relation.import.overwrite_title')}</h3>
        <button class="btn btn-outline import-overwrite-close">✕</button>
      </div>
      <div class="import-dialog-body">
        <label class="import-overwrite-selectall">
          <input type="checkbox" class="import-overwrite-all-cb" checked data-testid="checkbox-import-overwrite-all">
          <span>${t('relation.import.overwrite_select_all')}</span>
        </label>
        <p class="import-overwrite-summary" data-testid="text-import-overwrite-summary"></p>
        <ul class="import-overwrite-list" data-testid="list-import-overwrite">${rowsHtml}</ul>
      </div>
      <div class="import-dialog-footer">
        <button class="btn btn-outline import-overwrite-cancel" data-testid="button-import-overwrite-cancel">${t('relation.common.cancel')}</button>
        <button class="btn btn-primary import-overwrite-confirm" data-testid="button-import-overwrite-confirm">${t('relation.import.overwrite_confirm_btn')}</button>
      </div>
    `;

    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    const fieldCbs = Array.from(dialog.querySelectorAll('.import-overwrite-field-cb'));
    const recordCbs = Array.from(dialog.querySelectorAll('.import-overwrite-record-cb'));
    const allCb = dialog.querySelector('.import-overwrite-all-cb');
    const summaryEl = dialog.querySelector('.import-overwrite-summary');
    const confirmBtn = dialog.querySelector('.import-overwrite-confirm');

    /** Field checkboxes belonging to a given record index. */
    const fieldsOfRecord = ri => fieldCbs.filter(cb => cb.getAttribute('data-rec') === String(ri));

    // Recompute the live selection: per-record + master checkbox tri-state, the
    // summary count, and whether confirm is enabled (≥1 field still selected).
    function refresh() {
      recordCbs.forEach(rcb => {
        const ri = rcb.getAttribute('data-rec');
        const kids = fieldsOfRecord(ri);
        const checked = kids.filter(c => c.checked).length;
        rcb.checked = checked > 0;
        rcb.indeterminate = checked > 0 && checked < kids.length;
      });

      const selectedFields = fieldCbs.filter(c => c.checked).length;
      const selectedRecords = recordCbs.filter(rcb => fieldsOfRecord(rcb.getAttribute('data-rec')).some(c => c.checked)).length;

      const totalChecked = fieldCbs.filter(c => c.checked).length;
      allCb.checked = totalChecked > 0;
      allCb.indeterminate = totalChecked > 0 && totalChecked < fieldCbs.length;

      summaryEl.textContent = selectedFields === 0
        ? t('relation.import.overwrite_none_selected')
        : tf('relation.import.overwrite_summary', { records: selectedRecords, fields: selectedFields });

      confirmBtn.disabled = selectedFields === 0;
      confirmBtn.classList.toggle('is-disabled', selectedFields === 0);
    }

    fieldCbs.forEach(cb => cb.addEventListener('change', refresh));
    recordCbs.forEach(rcb => rcb.addEventListener('change', () => {
      fieldsOfRecord(rcb.getAttribute('data-rec')).forEach(c => { c.checked = rcb.checked; });
      refresh();
    }));
    allCb.addEventListener('change', () => {
      fieldCbs.forEach(c => { c.checked = allCb.checked; });
      refresh();
    });
    refresh();

    const close = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    dialog.querySelector('.import-overwrite-close').addEventListener('click', close);
    dialog.querySelector('.import-overwrite-cancel').addEventListener('click', close);
    confirmBtn.addEventListener('click', () => {
      if (confirmBtn.disabled) return;
      // Rebuild each allow key in JS from the in-memory `updates` data rather than
      // reading it back from a DOM attribute: the key contains NUL (\u0000)
      // separators (see overwriteKey), and the HTML parser rewrites NUL to U+FFFD
      // when a string carrying it is round-tripped through an attribute via
      // innerHTML — which would make the allowlist never match the write-back keys
      // and silently skip every overwrite.
      const allow = new Set(fieldCbs.filter(c => c.checked).map(c => {
        const ri = parseInt(c.getAttribute('data-rec'), 10);
        const ci = parseInt(c.getAttribute('data-ci'), 10);
        const u = updates[ri];
        const ch = u && u.changes[ci];
        return ch ? mkKey(u.relationName, u.recordId, ch.column) : null;
      }).filter(Boolean));
      close();
      onConfirm(allow);
    });
  }

  /**
   * Replaces the import dialog body with an editable PRE-COMMIT review. Rows that
   * would be rejected are listed with their number, the friendly reason, and an
   * inline input for every mapped field. "Re-validate" re-checks the edited rows
   * (moving now-valid ones into the ready set) without committing anything;
   * "Confirm import" commits the ready rows and drops any still-failing rows.
   * @param {Object} flow
   * @param {Array<{index:number, srcRow:Array, payload:*, corrected:boolean}>} prepared - Already-valid rows.
   * @param {Array<{index:number, reason:string, detail?:string, srcRow:Array}>} initialFailures
   */
  function showImportReview(flow, prepared, initialFailures) {
    const { fields, reasonText } = flow;
    const body = dialog.querySelector('.import-dialog-body');
    const footer = dialog.querySelector('.import-dialog-footer');
    if (!body) { finalizeImport(flow, prepared, initialFailures.length); return; }

    const readyRows = prepared.slice();
    let currentFailures = initialFailures;

    // True when a ready row is currently flagged in the warnings section — it
    // carries warnings and/or edit-introduced errors that the user can still fix.
    function isFlaggedWarned(r) {
      return !!(r && (
        (r.warned && Array.isArray(r.warnings) && r.warnings.length > 0) ||
        (Array.isArray(r.editErrors) && r.editErrors.length > 0)
      ));
    }

    // Per-field re-validate feedback. After a Re-validate pass this maps a
    // `${rowIndex}::${destCol}` key to one of 'resolved' | 'warned' | 'errored',
    // so each previously-flagged input can show an inline cue (a green check when
    // the edit fixed it, an amber mark when it is still warned, a red mark when
    // the edit introduced/kept an error). It is empty on the first render and
    // rebuilt on every doRevalidate, so cues only appear after a re-validate.
    const fieldStatuses = new Map();
    const fieldStatusKey = (rowIndex, col) => `${rowIndex}::${col}`;

    // Snapshots which destination fields are currently flagged across BOTH the
    // rejected (failure) list and the warned rows, keyed by `${rowIndex}::${col}`
    // with the worst status seen for that field ('errored' beats 'warned'). Used
    // to diff the before/after state of a re-validate pass.
    function collectFlaggedFields() {
      const map = new Map();
      const mark = (rowIndex, col, status) => {
        if (col == null || col === '') return;
        const key = fieldStatusKey(rowIndex, col);
        if (map.get(key) === 'errored') return; // errored is sticky
        map.set(key, status);
      };
      currentFailures.forEach(f => {
        const { byCol } = collectFailureMessages(f, reasonText);
        byCol.forEach((_msgs, col) => mark(f.index, col, 'errored'));
      });
      readyRows.forEach(r => {
        if (!isFlaggedWarned(r)) return;
        (Array.isArray(r.warnings) ? r.warnings : []).forEach(w => { if (w && w.field) mark(r.index, w.field, 'warned'); });
        (Array.isArray(r.editErrors) ? r.editErrors : []).forEach(e => { if (e && e.field) mark(r.index, e.field, 'errored'); });
      });
      return map;
    }

    // Builds the small inline status cue (icon + label) shown next to a field's
    // editor after a re-validate. `status` is one of the collectFlaggedFields
    // values, plus 'resolved' for a previously-flagged field that is now clean.
    function fieldStatusBadge(rowIndex, fieldIdx, status) {
      const meta = {
        resolved: { cls: 'import-field-status-resolved', icon: '✓', key: 'relation.import.field_status_resolved' },
        warned: { cls: 'import-field-status-warned', icon: '!', key: 'relation.import.field_status_warned' },
        errored: { cls: 'import-field-status-errored', icon: '✕', key: 'relation.import.field_status_errored' },
      }[status];
      if (!meta) return '';
      const label = t(meta.key);
      return `<span class="import-field-status ${meta.cls}" data-testid="status-import-field-${rowIndex}-${fieldIdx}" data-status="${status}" title="${escapeAttr(label)}">`
        + `<span class="import-field-status-icon" aria-hidden="true">${meta.icon}</span>`
        + `<span class="import-field-status-text">${escapeAttr(label)}</span>`
        + `</span>`;
    }

    // Pull the user's edited values out of the rendered inputs back into each
    // row's source row, so edits survive a re-render and the re-validate pass.
    // Covers BOTH rejected rows (the failure list) and warned rows (the warnings
    // section), since both now expose editable inputs.
    function captureEdits() {
      const listEl = body.querySelector('.import-results-list');
      if (listEl) {
        listEl.querySelectorAll('.import-results-row').forEach(rowEl => {
          const fi = parseInt(rowEl.getAttribute('data-fi'), 10);
          const f = currentFailures[fi];
          if (!f) return;
          rowEl.querySelectorAll('.import-retry-input').forEach(inp => {
            const idx = parseInt(inp.getAttribute('data-field-idx'), 10);
            if (isNaN(idx)) return;
            while (f.srcRow.length <= idx) f.srcRow.push('');
            if (inp.tagName !== 'TEXTAREA' || inp.value !== inp.defaultValue) f.srcRow[idx] = inp.value;
          });
        });
      }
      // Warned rows are keyed by their stable source-row index (`data-ri`) since
      // they live in the ever-growing readyRows set, not a positional list.
      body.querySelectorAll('.import-warned-row').forEach(rowEl => {
        const ri = parseInt(rowEl.getAttribute('data-ri'), 10);
        if (isNaN(ri)) return;
        const r = readyRows.find(x => x && x.index === ri);
        if (!r) return;
        rowEl.querySelectorAll('.import-retry-input').forEach(inp => {
          const idx = parseInt(inp.getAttribute('data-field-idx'), 10);
          if (isNaN(idx)) return;
          while (r.srcRow.length <= idx) r.srcRow.push('');
          if (inp.tagName !== 'TEXTAREA' || inp.value !== inp.defaultValue) r.srcRow[idx] = inp.value;
        });
      });
    }

    // Re-run the dry-run validation on each flagged warned row after edits. A
    // warned row is ALREADY committable, so its valid `payload` is only replaced
    // when the edit still validates: an edit that re-validates clears resolved
    // warnings (and can surface new ones); an edit that would now error keeps the
    // last good payload (the row stays committable — warnings never block) while
    // surfacing the error inline so the user knows it wasn't applied.
    // Returns counts so the caller can report progress.
    function revalidateWarned() {
      let resolved = 0, stillWarned = 0, errored = 0;
      readyRows.forEach(r => {
        if (!isFlaggedWarned(r)) return;
        const res = flow.prepareRow(r.srcRow);
        if (res.ok) {
          r.payload = res.payload;
          r.corrected = res.corrected;
          r.warned = res.warned;
          r.warnings = res.warnings || [];
          r.editErrors = null;
          if (res.warned) stillWarned++; else resolved++;
        } else {
          r.editErrors = friendlyFieldErrors(res, reasonText)
            || [{ field: res.column || null, message: typeof reasonText === 'function' ? reasonText(res) : (res.detail || '') }];
          errored++;
        }
      });
      return { resolved, stillWarned, errored };
    }

    // Re-run the dry-run validation on the edited rows. Nothing is committed here;
    // rejected rows that now pass move into the ready set, the rest stay listed for
    // editing, and warned rows have their warnings refreshed in place.
    function doRevalidate() {
      // Snapshot which fields are flagged BEFORE re-validating so we can tell, per
      // field, which ones the edits resolved versus which are still/now flagged.
      const before = collectFlaggedFields();
      captureEdits();
      let fixed = 0;
      const remaining = [];
      const draft = importDraft(st);
      readyRows.forEach(r => { if (r && r.payload) draft.relation.items.push(r.payload); });
      currentFailures.forEach(f => {
        const res = flow.prepareRow(f.srcRow, draft, f.index);
        if (res.ok) {
          fixed++;
          draft.relation.items.push(res.payload);
          readyRows.push({ index: f.index, srcRow: f.srcRow.slice(), payload: res.payload, corrected: res.corrected, warned: res.warned, warnings: res.warnings, editErrors: null });
        } else {
          f.reason = res.reason;
          f.detail = res.detail;
          f.column = res.column;
          f.errors = friendlyFieldErrors(res, reasonText);
          remaining.push(f);
        }
      });
      currentFailures = remaining;

      const w = revalidateWarned();

      if (fixed > 0) {
        _rb('showToast')(tf('relation.import.review_revalidate_result', { ok: fixed, failed: remaining.length }),
          remaining.length > 0 ? 'warning' : 'success');
      } else if (w.resolved > 0 || w.stillWarned > 0 || w.errored > 0) {
        // Warned-only re-validation: report how many warnings were cleared vs. how
        // many rows are still flagged (still warned or now showing an edit error).
        _rb('showToast')(tf('relation.import.review_revalidate_warnings', { cleared: w.resolved, remaining: w.stillWarned + w.errored }),
          (w.stillWarned + w.errored) > 0 ? 'warning' : 'success');
      } else {
        _rb('showToast')(t('relation.import.review_revalidate_none'), 'error');
      }

      // Diff the before/after flagged sets to drive the per-field inline cues:
      // a field still flagged keeps its current ('warned'/'errored') status; a
      // field that was flagged before but is now clean is marked 'resolved'.
      fieldStatuses.clear();
      const after = collectFlaggedFields();
      new Set([...before.keys(), ...after.keys()]).forEach(key => {
        if (after.has(key)) fieldStatuses.set(key, after.get(key));
        else if (before.has(key)) fieldStatuses.set(key, 'resolved');
      });

      renderReview();
    }

    // Builds the inline "warnings" section: ready rows that passed validation but
    // carry warnings (suspicious-but-allowed values). Each warned row is listed
    // with a per-row warning count badge and, per flagged field, an editable input
    // (reusing the rejected-row retry machinery) plus the offending field name and
    // message. These rows stay committable — warnings never block — but the user
    // can fix and re-validate the flagged values before committing.
    function warnedRowsHtml() {
      const warned = readyRows.filter(isFlaggedWarned);
      if (warned.length === 0) return '';
      const items = warned.map(r => {
        const warnings = Array.isArray(r.warnings) ? r.warnings : [];
        const editErrors = Array.isArray(r.editErrors) ? r.editErrors : [];
        // Render one editable input per flagged field, dedup'd across warnings.
        const seenFields = new Set();
        const renderEditor = (col) => {
          const field = col ? fields.find(f => f.destCol === col) : null;
          if (!field || seenFields.has(col)) return '';
          seenFields.add(col);
          const raw = field.srcIdx < r.srcRow.length ? r.srcRow[field.srcIdx] : '';
          const errMsgs = editErrors.filter(e => e && e.field === col).map(e => e.message || '');
          const invalid = errMsgs.length > 0;
          const errId = `text-warn-error-${r.index}-${field.srcIdx}`;
          const errHtml = invalid
            ? `<span class="import-retry-field-error" id="${errId}" data-testid="${errId}">${errMsgs.map(escapeAttr).join(' ')}</span>`
            : '';
          const statusHtml = fieldStatusBadge(r.index, field.srcIdx, fieldStatuses.get(fieldStatusKey(r.index, col)));
          return `<div class="import-warned-field-editor${invalid ? ' import-retry-field-invalid row-field-validation-error' : ''}">${buildRetryInputHtml(st, field, raw, r.index, { invalid, errId })}${statusHtml}${errHtml}</div>`;
        };
        const fieldsHtml = warnings.map((w, wi) => {
          const col = w && w.field ? w.field : null;
          const label = col ? escapeAttr(columnDisplayName(st, col)) : '';
          const labelHtml = label ? `<span class="import-warned-field-label">${label}</span>` : '';
          const msg = escapeAttr(w && w.message ? w.message : '');
          const editorHtml = renderEditor(col);
          const editableCls = editorHtml ? ' import-warned-field-editable' : '';
          return `<li class="import-warned-field${editableCls}" data-testid="text-import-warning-${r.index}-${wi}"><div class="import-warned-field-head">${labelHtml}<span class="import-warned-field-msg">${msg}</span></div>${editorHtml}</li>`;
        }).join('');
        // Surface any edit-introduced errors whose field wasn't already shown by a
        // warning above (e.g. a cross-field error triggered by the edit), so the
        // user still sees and can fix them. The row stays committable regardless.
        const leftoverErrs = editErrors.filter(e => e && (!e.field || !seenFields.has(e.field)));
        const errsHtml = leftoverErrs.map((e, ei) => {
          const col = e.field || null;
          const label = col ? escapeAttr(columnDisplayName(st, col)) : '';
          const labelHtml = label ? `<span class="import-warned-field-label">${label}</span>` : '';
          const editorHtml = renderEditor(col);
          const errId = `text-warn-error-${r.index}-x${ei}`;
          const errSpan = `<span class="import-retry-field-error" id="${errId}" data-testid="${errId}">${escapeAttr(e.message || '')}</span>`;
          return `<li class="import-warned-field import-warned-field-error${editorHtml ? ' import-warned-field-editable' : ''}" data-testid="text-import-warning-error-${r.index}-${ei}"><div class="import-warned-field-head">${labelHtml}</div>${editorHtml || errSpan}</li>`;
        }).join('');
        // After a Re-validate, keep showing fields that this row's edit just
        // resolved (now clean, so they no longer appear as warnings/errors above)
        // with a green "resolved" cue, so the user sees confirmation per field on
        // a row that is still flagged for some OTHER field.
        const resolvedCols = [];
        fieldStatuses.forEach((status, key) => {
          if (status !== 'resolved') return;
          const sep = key.indexOf('::');
          if (sep < 0 || parseInt(key.slice(0, sep), 10) !== r.index) return;
          const col = key.slice(sep + 2);
          if (col && !seenFields.has(col)) resolvedCols.push(col);
        });
        const resolvedHtml = resolvedCols.map((col, ri) => {
          const label = escapeAttr(columnDisplayName(st, col));
          const labelHtml = label ? `<span class="import-warned-field-label">${label}</span>` : '';
          const editorHtml = renderEditor(col);
          return `<li class="import-warned-field import-warned-field-resolved${editorHtml ? ' import-warned-field-editable' : ''}" data-testid="text-import-warning-resolved-${r.index}-${ri}"><div class="import-warned-field-head">${labelHtml}</div>${editorHtml}</li>`;
        }).join('');
        const count = warnings.length || leftoverErrs.length;
        // Beyond the flagged field(s), expose every other column of this row as an
        // editable input too, so the user can fix a neighbouring typo (a name, a
        // date) during review without cancelling the whole import. These carry no
        // warning/error; `seenFields` already holds the flagged columns rendered
        // above, so we skip them here to avoid duplicate editors.
        const otherFieldsHtml = fields.map(field => {
          if (!field || seenFields.has(field.destCol)) return '';
          const raw = field.srcIdx < r.srcRow.length ? r.srcRow[field.srcIdx] : '';
          return `
            <label class="import-retry-field">
              <span class="import-retry-field-label">${escapeAttr(getAttDisplayName(st, field.destIdx) || field.destCol)}</span>
              ${buildRetryInputHtml(st, field, raw, r.index, {})}
            </label>`;
        }).join('');
        const otherFieldsBlock = otherFieldsHtml
          ? `<details class="import-warned-other"><summary class="import-warned-other-summary">${t('relation.import.review_other_fields')}</summary><div class="import-retry-fields import-warned-other-fields">${otherFieldsHtml}</div></details>`
          : '';
        return `
          <li class="import-warned-row" data-ri="${r.index}" data-testid="row-import-warning-${r.index}">
            <div class="import-results-rowhead">
              <span class="import-results-rownum import-warned-rownum">${tf('relation.import.join_row_label', { n: r.index })}</span>
              <span class="import-warned-badge" data-testid="badge-import-warning-${r.index}">${tf('relation.integrity.warning_count', { count })}</span>
            </div>
            <ul class="import-warned-fields">${fieldsHtml}${errsHtml}${resolvedHtml}</ul>
            ${otherFieldsBlock}
          </li>`;
      }).join('');
      return `
        <div class="import-warned-section">
          <label class="import-label">${t('relation.import.review_warnings_title')}</label>
          <p class="import-results-hint import-warned-hint">${t('relation.import.review_warnings_hint')}</p>
          <ul class="import-warned-list" data-testid="list-import-warnings">${items}</ul>
        </div>`;
    }

    function renderReview() {
      // Everything is valid now — show a ready-to-confirm state. Rows that passed
      // but carry warnings are still flagged inline so the user can review them.
      if (currentFailures.length === 0) {
        body.innerHTML = `
          <div class="import-step import-step-results">
            <p class="import-results-summary" data-testid="text-import-results-summary">${tf('relation.import.review_all_ready', { ok: readyRows.length })}</p>
            ${warnedRowsHtml()}
          </div>
        `;
        if (footer) {
          // Offer a Re-validate button whenever a warned row is still flagged, so
          // the user can apply and re-check edits to the warning fields before
          // committing (there is no failure list to host the button otherwise).
          const hasFlaggedWarned = readyRows.some(isFlaggedWarned);
          footer.innerHTML = `
            <button class="btn btn-outline import-results-close" data-testid="button-import-results-close">${t('relation.import.results_close_btn')}</button>
            ${hasFlaggedWarned ? `<button class="btn btn-secondary import-revalidate-btn" data-testid="button-import-revalidate">${t('relation.import.revalidate_btn')}</button>` : ''}
            <button class="btn btn-primary import-confirm-btn" data-testid="button-import-review-confirm">${escapeAttr(confirmBtn.textContent)}</button>
          `;
          const closeResultsBtn = footer.querySelector('.import-results-close');
          if (closeResultsBtn) closeResultsBtn.addEventListener('click', closeDialog);
          const revalidateBtn = footer.querySelector('.import-revalidate-btn');
          if (revalidateBtn) revalidateBtn.addEventListener('click', doRevalidate);
          const confirmReviewBtn = footer.querySelector('.import-confirm-btn');
          // Apply any last-minute warned-field edits (capture + re-validate) before
          // committing, so a fix typed without clicking Re-validate still takes.
          if (confirmReviewBtn) confirmReviewBtn.addEventListener('click', () => { captureEdits(); revalidateWarned(); finalizeImport(flow, readyRows, 0); });
        }
        // Warned rows now expose full-row editors (including association pickers in
        // the "other fields" block), so wire them up here too — this path has no
        // failure list, so the wiring at the end of renderReview never runs.
        wireRetryAssocPickers(body);
        return;
      }

      // Tally how many rejected rows are whole-row (row-level) failures vs. how
      // many point at a specific bad field, so the summary can help users triage.
      let rowLevelCount = 0;
      let fieldLevelCount = 0;
      const rowsHtml = currentFailures.map((f, fi) => {
        // Split the failure into per-field messages and row-level messages so the
        // exact offending input(s) can be flagged instead of one combined line.
        const { byCol, rowLevel } = collectFailureMessages(f, reasonText);
        const inputs = fields.map(field => {
          const raw = field.srcIdx < f.srcRow.length ? f.srcRow[field.srcIdx] : '';
          const msgs = byCol.get(field.destCol) || [];
          const invalid = msgs.length > 0;
          const errId = `text-retry-error-${f.index}-${field.srcIdx}`;
          const errHtml = invalid
            ? `<span class="import-retry-field-error" id="${errId}" data-testid="${errId}">${msgs.map(escapeAttr).join(' ')}</span>`
            : '';
          const statusHtml = fieldStatusBadge(f.index, field.srcIdx, fieldStatuses.get(fieldStatusKey(f.index, field.destCol)));
          // `row-field-validation-error` keeps the shared scroll/focus helper able
          // to jump to the offending field(s); `import-retry-field-invalid` drives
          // the per-field error styling.
          return `
            <label class="import-retry-field${invalid ? ' import-retry-field-invalid row-field-validation-error' : ''}">
              <span class="import-retry-field-label">${escapeAttr(getAttDisplayName(st, field.destIdx) || field.destCol)}</span>
              ${buildRetryInputHtml(st, field, raw, f.index, { invalid, errId })}
              ${statusHtml}
              ${errHtml}
            </label>`;
        }).join('');
        // Row-level reasons (no single offending field). When NOTHING ties to a
        // field (e.g. match/unknown failures) fall back to the friendly reason.
        const headReasons = rowLevel.length > 0
          ? rowLevel
          : (byCol.size === 0 ? [reasonText(f)] : []);
        const reasonHtml = headReasons.length > 0
          ? `<span class="import-results-reason" data-testid="text-import-failure-reason-${f.index}">${headReasons.map(escapeAttr).join(' ')}</span>`
          : '';
        // A failure with no per-field flag is a row-level error (uniqueness,
        // cross-field, match/unknown). Mark the row so the shared scroll helper
        // can still jump to it when no specific input is flagged.
        const isRowLevel = byCol.size === 0;
        if (isRowLevel) rowLevelCount++; else fieldLevelCount++;
        // Tag whole-row failures with a small badge so the user can tell, at a
        // glance, which rows are "fix one field" vs. "whole-row" problems.
        const levelBadge = isRowLevel
          ? `<span class="import-level-badge import-level-badge-row" data-testid="badge-import-rowlevel-${f.index}">${t('relation.import.row_level_badge')}</span>`
          : `<span class="import-level-badge import-level-badge-field" data-testid="badge-import-fieldlevel-${f.index}">${t('relation.import.field_level_badge')}</span>`;
        return `
          <li class="import-results-row${isRowLevel ? ' row-level-validation-error' : ''}" data-fi="${fi}" data-testid="row-import-failure-${f.index}">
            <div class="import-results-rowhead">
              <span class="import-results-rownum">${tf('relation.import.join_row_label', { n: f.index })}</span>
              ${levelBadge}
              ${reasonHtml}
            </div>
            <div class="import-retry-fields">${inputs}</div>
          </li>`;
      }).join('');

      // Show the row-level vs. field-level split so users can triage faster.
      const breakdownHtml = `<p class="import-results-breakdown" data-testid="text-import-results-breakdown">${tf('relation.import.review_breakdown', { rowLevel: rowLevelCount, fieldLevel: fieldLevelCount })}</p>`;

      body.innerHTML = `
        <div class="import-step import-step-results">
          <p class="import-results-summary" data-testid="text-import-results-summary">${tf('relation.import.review_summary', { ok: readyRows.length, failed: currentFailures.length })}</p>
          ${breakdownHtml}
          <p class="import-results-hint">${t('relation.import.review_hint')}</p>
          <label class="import-label">${t('relation.import.join_failed_rows_title')}</label>
          <ul class="import-results-list" data-testid="list-import-failures">${rowsHtml}</ul>
          ${warnedRowsHtml()}
        </div>
      `;

      if (footer) {
        footer.innerHTML = `
          <button class="btn btn-outline import-results-close" data-testid="button-import-results-close">${t('relation.import.results_close_btn')}</button>
          <button class="btn btn-secondary import-results-download" data-testid="button-import-results-download">${t('relation.import.download_failures_btn')}</button>
          <button class="btn btn-secondary import-revalidate-btn" data-testid="button-import-revalidate">${t('relation.import.revalidate_btn')}</button>
          <button class="btn btn-primary import-confirm-btn" data-testid="button-import-review-confirm">${escapeAttr(confirmBtn.textContent)}</button>
        `;
        const closeResultsBtn = footer.querySelector('.import-results-close');
        if (closeResultsBtn) closeResultsBtn.addEventListener('click', closeDialog);
        const downloadBtn = footer.querySelector('.import-results-download');
        if (downloadBtn) downloadBtn.addEventListener('click', () => { captureEdits(); downloadImportFailures(currentFailures, reasonText); });
        const revalidateBtn = footer.querySelector('.import-revalidate-btn');
        if (revalidateBtn) revalidateBtn.addEventListener('click', doRevalidate);
        const confirmReviewBtn = footer.querySelector('.import-confirm-btn');
        // Apply any last-minute warned-field edits too (revalidateWarned), so a fix
        // typed in the warnings section without clicking Re-validate still takes.
        if (confirmReviewBtn) confirmReviewBtn.addEventListener('click', () => { captureEdits(); revalidateWarned(); finalizeImport(flow, readyRows, currentFailures.length); });
      }

      // Make every searchable association picker in the freshly-rendered rows
      // type-to-filter and pick-able (writing the record id into its hidden input).
      wireRetryAssocPickers(body);

      // Jump to the first rejected row's offending field (mirrors the save flow),
      // scrolling it into view and focusing it so the user can fix it immediately.
      const scrollFirstError = _rb('scrollFirstErrorIntoView');
      if (scrollFirstError) scrollFirstError(body);
    }

    renderReview();
  }

  /**
   * Builds and downloads a CSV report of the failed rows from an import.
   * Each line contains the row number, the friendly (translated) failure reason,
   * and the original source-row values exactly as they appeared in the imported
   * file (so the user can fix them offline and retry).
   * @param {Array<{index:number, reason:string, detail?:string, srcRow?:Array}>} failures
   * @param {Function} reasonText - `(failure) => string` friendly, translated reason.
   */
  function downloadImportFailures(failures, reasonText) {
    const srcHeaders = (currentTable && Array.isArray(currentTable.headers)) ? currentTable.headers : [];
    const srcRows = (currentTable && Array.isArray(currentTable.rows)) ? currentTable.rows : [];
    const columnNames = [
      t('relation.import.failures_csv_row'),
      t('relation.import.failures_csv_reason'),
      t('relation.import.failures_csv_level'),
      t('relation.import.failures_csv_column'),
      ...srcHeaders,
    ];
    const items = failures.map(f => {
      // Prefer the failure's own (possibly inline-edited) source row; fall back
      // to the originally parsed row when no edited copy is available.
      const original = (Array.isArray(f.srcRow) ? f.srcRow : srcRows[f.index - 1]) || [];
      // Mirror the on-screen badge: a failure with no per-field flag is a
      // whole-row problem (uniqueness/cross-field/match), otherwise it's a
      // field-level problem. Reuse `collectFailureMessages` + the same
      // `byCol.size === 0` signal renderReview uses for the badge.
      const { byCol } = collectFailureMessages(f, reasonText);
      const levelLabel = byCol.size === 0
        ? t('relation.import.row_level_badge')
        : t('relation.import.field_level_badge');
      return [f.index, reasonText(f), levelLabel, columnDisplayName(st, f.column), ...srcHeaders.map((_, i) => original[i])];
    });
    const csv = exportToCSV(items, columnNames);
    const relName = (st.relation && st.relation.name) ? st.relation.name : 'import';
    const filename = relName + '-' + t('relation.import.failures_csv_filename') + '.csv';
    downloadFile('\uFEFF' + csv, filename, 'text/csv;charset=utf-8');
  }

  /**
   * Maps a regular (non-join) import failure reason code to a friendly,
   * translated message. Regular imports only fail on value conversion or
   * field validation; the reason keys are shared with the join flow because
   * their wording is generic.
   * @param {{reason:string, detail?:string}} failure
   * @returns {string}
   */
  function regularReasonText(failure) {
    if (failure.reason === 'conversion_error' && failure.detail) {
      return tf('relation.import.join_reason_conversion_error', { column: columnDisplayName(st, failure.detail) });
    }
    if (failure.reason === 'validation_error') {
      return failure.detail
        ? tf('relation.import.join_reason_validation_error', { detail: failure.detail })
        : t('relation.import.join_reason_validation_error_generic');
    }
    return t('relation.import.join_reason_unknown');
  }

  /**
   * Computes the mapped destination fields for a regular import. Each
   * field carries the source column index, destination column name/index and the
   * raw destination kind, so a single source row can be converted consistently by
   * both the initial import and the per-row retry flow.
   * @returns {{idColIdx:number, fields:Array<{srcIdx:number, destCol:string, destIdx:number, kind:*}>}}
   */
  function computeRegularFields() {
    return regularFields(st, columnMapping);
  }

  /**
   * Builds the import "flow" object for a regular (non-join) relation. The flow
   * dry-runs a source row (convert + validate, NO mutation) and commits a batch of
   * already-prepared rows by assigning contiguous ids and appending them to
   * `st.relation.items`.
   * @returns {Object}
   */
  function buildRegularFlow() {
    const { idColIdx, fields } = computeRegularFields();
    const { effectiveContract, needsChoice } = resolveIdContractForFields(st, fields, idColIdx, chosenIdContract);
    if (needsChoice && !effectiveContract) return null;
    const convertValue = _rb('convertValue');
    const importedMapping = {};
    columnMapping.forEach(({ srcIdx, destSelect }) => {
      if (destSelect.value) importedMapping[currentTable.headers[srcIdx] || ('col_' + srcIdx)] = destSelect.value;
    });

    return {
      fields,
      reasonText: regularReasonText,
      /**
       * Dry-run a source row: convert + validate (auto-correcting in place) without
       * touching `st.relation.items`. Returns the prepared row on success.
       */
      prepareRow(srcRow, draft = importDraft(st), rowNum = null) {
        return prepareImportRow(draft, srcRow, fields, convertValue, false, rowNum, effectiveContract);
      },
      /** Commit prepared rows: assign contiguous ids and append them. */
      commit(prepared) {
        const buildRowRecord = _rb('buildRowRecord');
        const syncCounterpartAssociation = _rb('syncCounterpartAssociation');
        assignImportIds(st, idColIdx, prepared.map(p => p.payload), effectiveContract);
        let corrected = 0;
        let warned = 0;
        const records = [];
        const sampleWarnings = [];
        prepared.forEach(p => {
          const newRow = p.payload;
          // Turn picked/typed counterpart ids on association columns into proper
          // association relation objects, then sync the counterpart side.
          const assocMeta = resolveImportAssociationCells(st, newRow);
          st.relation.items.push(newRow);
          syncImportedAssociations(st, newRow, assocMeta, syncCounterpartAssociation);
          if (p.corrected) corrected++;
          if (p.warned) {
            warned++;
            if (p.warnings && sampleWarnings.length < 5) sampleWarnings.push(...p.warnings);
          }
          if (buildRowRecord) records.push(buildRowRecord(st, newRow));
        });
        return { imported: prepared.length, corrected, warned, matched: 0, records, commitFailures: [], sampleWarnings };
      },
      /** Log the committed batch in the op-log so it mirrors `items`. */
      logImport(result, rejected) {
        if (result.imported > 0 || rejected > 0) {
          _rb('logOperation')(st, { op: 'import', count: result.imported, corrected: result.corrected, rejected: rejected, column_mapping: importedMapping, records: result.records });
        }
      },
      /** Friendly summary toast(s) after the final commit. */
      reportSummary(result, rejected) {
        reportImportSummary(result.imported, result.corrected, rejected, [], result.warned, result.sampleWarnings);
      },
    };
  }

  confirmBtn.addEventListener('click', () => {
    if (!currentTable || confirmBtn.disabled) return;
    if (!destinationValid()) return _rb('showToast')(t('relation.output.changed'), 'warning');
    const isVirtual = !!(_rb('isVirtualRelation') && _rb('isVirtualRelation')(st.relation));
    if (!isVirtual) {
      const { idColIdx, fields } = computeRegularFields();
      const { effectiveContract, needsChoice } = resolveIdContractForFields(st, fields, idColIdx, chosenIdContract);
      if (needsChoice && !effectiveContract) {
        showPreview(currentTable);
        return;
      }
      if (effectiveContract !== reviewedIdContract) {
        showPreview(currentTable);
        return _rb('showToast')(t('relation.output.changed'), 'warning');
      }
    }
    if (mappingValues().some((v,i) => v !== reviewedMapping[i]) ||
        reviewedItems.length !== destination.items.length || reviewedItems.some((row,i) => row !== destination.items[i])) {
      showPreview(currentTable);
      return _rb('showToast')(t('relation.output.changed'), 'warning');
    }
    const flow = isVirtual
      ? buildJoinFlow()
      : buildRegularFlow();
    // buildJoinFlow returns null (after a toast) when the relation cannot import.
    if (!flow) return;

    runImportFlow(flow);
  });
}
