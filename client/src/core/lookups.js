import { DEFAULT_ATT } from './constants.js';

let _deps = {};

export function setLookupDeps(deps) {
  _deps = deps;
}

function _allEntities() { return _deps.all_entities || {}; }
function _isAssociationAtt(att) { return _deps.isAssociationAtt ? _deps.isAssociationAtt(att) : false; }
function _getAssociationConfig(att) { return _deps.getAssociationConfig ? _deps.getAssociationConfig(att) : null; }
function _resolveColumnKind(colValue) { return _deps.resolveColumnKind ? _deps.resolveColumnKind(colValue) : 'string'; }
function _isAttObject(colValue) { return _deps.isAttObject ? _deps.isAttObject(colValue) : false; }

export function isLookupAtt(att) {
  if (!att || typeof att !== 'object') return false;
  return Array.isArray(att.attribute_kind) && att.attribute_kind.includes('lookup');
}

export function getLookupConfig(att) {
  if (!isLookupAtt(att)) return null;
  return att.lookup || { path: '', editable: false };
}

export function validateLookupPaths(relationName, columnNames, columns) {
  const all_entities = _allEntities();
  for (let i = 0; i < columnNames.length; i++) {
    const colName = columnNames[i];
    const colDef = columns[colName];
    if (!colDef || typeof colDef !== 'object') continue;
    if (!isLookupAtt(colDef)) continue;
    const lookupCfg = getLookupConfig(colDef);
    if (!lookupCfg || !lookupCfg.path) {
      console.error(`[Relation "${relationName}"] Lookup "${colName}": no path defined.`);
      continue;
    }
    const segments = lookupCfg.path.split('.');
    if (segments.length < 2) {
      console.error(`[Relation "${relationName}"] Lookup "${colName}": path "${lookupCfg.path}" must have at least 2 segments (association.attribute).`);
      continue;
    }
    let currentColumns = columns;
    let currentEntityName = relationName;
    for (let s = 0; s < segments.length; s++) {
      const seg = segments[s];
      const isLast = s === segments.length - 1;
      if (!currentColumns || !currentColumns[seg]) {
        console.error(`[Relation "${relationName}"] Lookup "${colName}": attribute "${seg}" not found in entity "${currentEntityName}" (path: "${lookupCfg.path}").`);
        break;
      }
      if (!isLast) {
        const segDef = currentColumns[seg];
        if (!_isAssociationAtt(segDef)) {
          console.error(`[Relation "${relationName}"] Lookup "${colName}": intermediate segment "${seg}" in entity "${currentEntityName}" is not an association (path: "${lookupCfg.path}").`);
          break;
        }
        const segCfg = _getAssociationConfig(segDef);
        if (!segCfg || segCfg.cardinality_max !== 1) {
          console.error(`[Relation "${relationName}"] Lookup "${colName}": intermediate association "${seg}" in entity "${currentEntityName}" must have cardinality_max=1 (path: "${lookupCfg.path}").`);
          break;
        }
        if (segCfg.counterparts && segCfg.counterparts.length > 0) {
          const cpDef = segCfg.counterparts[0];
          const cpEntityName = typeof cpDef === 'string' ? cpDef : cpDef.counterpart_entity;
          const cpJson = all_entities[cpEntityName];
          if (!cpJson) {
            console.error(`[Relation "${relationName}"] Lookup "${colName}": counterpart entity "${cpEntityName}" for segment "${seg}" not found in all_entities (path: "${lookupCfg.path}").`);
            break;
          }
          currentColumns = cpJson.columns;
          currentEntityName = cpEntityName;
        } else {
          console.error(`[Relation "${relationName}"] Lookup "${colName}": association "${seg}" in entity "${currentEntityName}" has no counterparts defined (path: "${lookupCfg.path}").`);
          break;
        }
      }
    }
  }
}

export function resolveLookupPath(st, rowIdx, path) {
  const all_entities = _allEntities();
  const EMPTY = { value: '', targetEntity: null, targetRow: null, targetColIdx: -1, targetColDef: null, targetType: null };
  if (!path || typeof path !== 'string') return EMPTY;

  const segments = path.split('.');
  let currentEntity = st.relation;
  let currentRow = st.relation.items[rowIdx];
  if (!currentRow) return EMPTY;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const isLast = i === segments.length - 1;

    const colNames = Object.keys(currentEntity.columns);
    const segColIdx = colNames.indexOf(seg);
    if (segColIdx < 0) return EMPTY;

    const colDef = currentEntity.columns[seg];
    const colType = _resolveColumnKind(colDef);

    if (isLast) {
      return {
        value: currentRow[segColIdx],
        targetEntity: currentEntity,
        targetRow: currentRow,
        targetColIdx: segColIdx,
        targetColDef: colDef,
        targetType: colType,
        targetColName: seg
      };
    }

    const att = _isAttObject(colDef) ? { ...DEFAULT_ATT, ...colDef } : null;
    if (!_isAssociationAtt(att)) return EMPTY;
    const cfg = _getAssociationConfig(att);
    if (!cfg || cfg.cardinality_max !== 1) return EMPTY;

    const assocVal = currentRow[segColIdx];
    if (!assocVal || !assocVal.items || assocVal.items.length === 0) return EMPTY;

    const foreignKey = String(assocVal.items[0][2]);
    const counterpartDef = cfg.counterparts && cfg.counterparts[0];
    if (!counterpartDef) return EMPTY;

    const counterpartName = typeof counterpartDef === 'string' ? counterpartDef : counterpartDef.counterpart_entity;
    const counterpartJson = all_entities[counterpartName];
    if (!counterpartJson) return EMPTY;

    const cpColEntries = Object.entries(counterpartJson.columns);
    const cpIdColIdx = cpColEntries.findIndex(([n, t]) => {
      if (typeof t === 'string' && t === 'id') return true;
      if (typeof t === 'object' && t !== null && Array.isArray(t.attribute_kind) && t.attribute_kind.includes('id')) return true;
      return false;
    });
    if (cpIdColIdx < 0) return EMPTY;

    const targetRow = (counterpartJson.items || []).find(r => String(r[cpIdColIdx]) === foreignKey);
    if (!targetRow) return EMPTY;

    currentEntity = counterpartJson;
    currentRow = targetRow;
  }

  return EMPTY;
}

export function resolveLookupColumnDef(st, path) {
  const all_entities = _allEntities();
  const EMPTY_DEF = { targetType: null, targetColDef: null, targetColName: null };
  if (!path || typeof path !== 'string') return EMPTY_DEF;

  const segments = path.split('.');
  let currentEntity = st.relation;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const isLast = i === segments.length - 1;

    const colNames = Object.keys(currentEntity.columns);
    const segColIdx = colNames.indexOf(seg);
    if (segColIdx < 0) return EMPTY_DEF;

    const colDef = currentEntity.columns[seg];
    const colType = _resolveColumnKind(colDef);

    if (isLast) {
      return { targetType: colType, targetColDef: colDef, targetColName: seg };
    }

    const att = _isAttObject(colDef) ? { ...DEFAULT_ATT, ...colDef } : null;
    if (!_isAssociationAtt(att)) return EMPTY_DEF;
    const cfg = _getAssociationConfig(att);
    if (!cfg || cfg.cardinality_max !== 1) return EMPTY_DEF;

    const counterpartDef = cfg.counterparts && cfg.counterparts[0];
    if (!counterpartDef) return EMPTY_DEF;

    const counterpartName = typeof counterpartDef === 'string' ? counterpartDef : counterpartDef.counterpart_entity;
    const counterpartJson = all_entities[counterpartName];
    if (!counterpartJson) return EMPTY_DEF;

    currentEntity = counterpartJson;
  }

  return EMPTY_DEF;
}
