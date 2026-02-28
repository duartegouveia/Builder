import { AUDIT_ATTRIBUTE_KINDS } from './constants.js';
import { escapeHtml } from './utils.js';

let _deps = {};

export function setAuditDeps(deps) {
  _deps = deps;
}

function getAtt(st, colIdx) {
  return _deps.getAtt ? _deps.getAtt(st, colIdx) : null;
}

function t(k) {
  return (_deps.t || function(x) { return x; })(k);
}

export function isAuditAtt(att) {
  if (!att || typeof att !== 'object') return false;
  return Array.isArray(att.attribute_kind) && att.attribute_kind.some(k => AUDIT_ATTRIBUTE_KINDS.includes(k));
}

export function getAuditKind(att) {
  if (!isAuditAtt(att)) return null;
  return att.attribute_kind.find(k => AUDIT_ATTRIBUTE_KINDS.includes(k));
}

export function isCreatedAudit(att) {
  const k = getAuditKind(att);
  return k === 'created_by' || k === 'created_when';
}

export function isModifiedAudit(att) {
  const k = getAuditKind(att);
  return k === 'last_modified_by' || k === 'last_modified_when';
}

export function getAuditColumnIndices(st) {
  const result = { created_by: -1, created_when: -1, last_modified_by: -1, last_modified_when: -1 };
  for (let i = 0; i < st.columnNames.length; i++) {
    const att = getAtt(st, i);
    const kind = getAuditKind(att);
    if (kind) result[kind] = i;
  }
  return result;
}

export function hasAnyAuditColumns(st) {
  for (let i = 0; i < st.columnNames.length; i++) {
    if (isAuditAtt(getAtt(st, i))) return true;
  }
  return false;
}

export function formatAuditDisplay(row, auditIndices) {
  const createdBy = auditIndices.created_by >= 0 ? row[auditIndices.created_by] : null;
  const createdWhen = auditIndices.created_when >= 0 ? row[auditIndices.created_when] : null;
  const modifiedBy = auditIndices.last_modified_by >= 0 ? row[auditIndices.last_modified_by] : null;
  const modifiedWhen = auditIndices.last_modified_when >= 0 ? row[auditIndices.last_modified_when] : null;

  const lines = [];

  const hasCreated = createdBy || createdWhen;
  if (hasCreated) {
    let line = t('relation.audit.created');
    if (createdWhen) line += ' ' + t('relation.audit.at') + ' ' + escapeHtml(String(createdWhen));
    if (createdBy) line += ' ' + t('relation.audit.by') + ' ' + escapeHtml(String(createdBy));
    lines.push(line);
  }

  const hasModified = modifiedBy || modifiedWhen;
  if (hasModified) {
    let line = t('relation.audit.last_modified');
    if (modifiedWhen) line += ' ' + t('relation.audit.at') + ' ' + escapeHtml(String(modifiedWhen));
    if (modifiedBy) line += ' ' + t('relation.audit.by') + ' ' + escapeHtml(String(modifiedBy));
    lines.push(line);
  }

  return lines;
}

export function stampAuditFields(st, row, isNew) {
  const auditIndices = getAuditColumnIndices(st);
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const user = window.currentUser || '';

  if (isNew) {
    if (auditIndices.created_by >= 0) row[auditIndices.created_by] = user;
    if (auditIndices.created_when >= 0) row[auditIndices.created_when] = now;
    if (auditIndices.last_modified_by >= 0) row[auditIndices.last_modified_by] = user;
    if (auditIndices.last_modified_when >= 0) row[auditIndices.last_modified_when] = now;
  } else {
    if (auditIndices.last_modified_by >= 0) row[auditIndices.last_modified_by] = user;
    if (auditIndices.last_modified_when >= 0) row[auditIndices.last_modified_when] = now;
  }
}
