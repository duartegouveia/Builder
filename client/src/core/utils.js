// ─── Utility Functions ────────────────────────────────────────────────

import { ALL_LANGUAGES } from './constants.js';

export function isI18nObject(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const keys = Object.keys(obj);
  if (keys.length === 0) return false;
  return keys.every(k => k.length === 2 && ALL_LANGUAGES[k] !== undefined);
}

export function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  const str = String(text);
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

export function escapeAttr(text) {
  if (text === null || text === undefined) return '';
  return String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function getRelativeLuminance(hexColor) {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16) / 255;
  const g = parseInt(hex.substr(2, 2), 16) / 255;
  const b = parseInt(hex.substr(4, 2), 16) / 255;

  const rLin = r <= 0.04045 ? r / 12.92 : Math.pow((r + 0.055) / 1.055, 2.4);
  const gLin = g <= 0.04045 ? g / 12.92 : Math.pow((g + 0.055) / 1.055, 2.4);
  const bLin = b <= 0.04045 ? b / 12.92 : Math.pow((b + 0.055) / 1.055, 2.4);

  return 0.2126 * rLin + 0.7152 * gLin + 0.0722 * bLin;
}

export function getWcagContrastRatio(hexColor, textColor) {
  const l1 = getRelativeLuminance(hexColor);
  const l2 = getRelativeLuminance(textColor);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getContrastTextColor(hexColor) {
  if (!hexColor || !hexColor.startsWith('#')) return null;

  const bgLum = getRelativeLuminance(hexColor);
  const whiteLum = 1.0;
  const blackLum = 0.0;

  const contrastWithWhite = (Math.max(bgLum, whiteLum) + 0.05) / (Math.min(bgLum, whiteLum) + 0.05);
  const contrastWithBlack = (Math.max(bgLum, blackLum) + 0.05) / (Math.min(bgLum, blackLum) + 0.05);

  return contrastWithWhite > contrastWithBlack ? '#ffffff' : '#000000';
}

export function computeQuartile(sortedArr, p) {
  if (!sortedArr || sortedArr.length === 0) return null;
  if (sortedArr.length === 1) return sortedArr[0];
  
  const pos = (sortedArr.length - 1) * p;
  const lower = Math.floor(pos);
  const upper = Math.ceil(pos);
  const fraction = pos - lower;
  
  if (lower === upper) return sortedArr[lower];
  return sortedArr[lower] + fraction * (sortedArr[upper] - sortedArr[lower]);
}

// Generate unique ID for relation instance
export function generateUID() {
  return 'r' + Math.random().toString(36).substr(2, 9);
}

// Default rel_options (relation-level configuration, persisted in JSON)
export function resolveSingleItemMode(raw) {
  if (Array.isArray(raw)) return raw[0] || 'dialog';
  return raw || 'dialog';
}

export function logOperation(st, op) {
  if (!st.relation.log) st.relation.log = [];
  st.relation.log.push({ pot: 'relation_op', timestamp: new Date().toISOString(), ...op });
}

export function buildRowRecord(st, row) {
  const record = {};
  st.columnNames.forEach((name, i) => {
    record[name] = row[i];
  });
  return record;
}

export function getRowId(st, row) {
  const idColIdx = st.columnTypes.findIndex(t => t === 'id');
  return idColIdx !== -1 ? row[idColIdx] : null;
}

export function getRowIdByIdx(st, rowIdx) {
  const row = st.relation.items[rowIdx];
  return row ? getRowId(st, row) : null;
}

export function resolveGroupDynamicItems(st) {
  var cols = st.relation ? st.relation.columns : null;
  if (!cols) return;
  var names = st.columnNames;
  if (!names) return;
  for (var i = 0; i < names.length; i++) {
    var colDef = cols[names[i]];
    if (!colDef || typeof colDef !== 'object') continue;
    var kinds = colDef.attribute_kind;
    if (!Array.isArray(kinds)) continue;
    var activeKind = colDef._active_kind || kinds[0];
    if (activeKind === 'group') {
      if (!colDef.group) colDef.group = { orientation: 'horizontal', dynamic_items: [] };
      colDef.group.dynamic_items = [];
    }
  }
  for (var i = 0; i < names.length; i++) {
    var colDef = cols[names[i]];
    if (!colDef || typeof colDef !== 'object') continue;
    var inGroup = colDef.in_group;
    if (!inGroup || typeof inGroup !== 'string' || inGroup === '') continue;
    var targetDef = cols[inGroup];
    if (!targetDef || typeof targetDef !== 'object') continue;
    var targetKinds = targetDef.attribute_kind;
    if (!Array.isArray(targetKinds)) continue;
    var targetActiveKind = targetDef._active_kind || targetKinds[0];
    if (targetActiveKind !== 'group') continue;
    if (inGroup === names[i]) continue;
    if (!targetDef.group) targetDef.group = { orientation: 'horizontal', dynamic_items: [] };
    targetDef.group.dynamic_items.push(names[i]);
  }
}

