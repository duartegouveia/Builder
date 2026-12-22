import { getAtt, isMultiBehavior, getMultiBaseType } from './column-introspection.js';
import { isAssociationAtt, getAssociationConfig, getAssociationEntity, getAssociationForeignKey } from './associations.js';
import { resolveAssociationFkLabel } from '../ui/cell-renderers.js';
import { escapeHtml, escapeAttr } from './utils.js';
import { getNumberConfig, formatNumberValue, parseNumberInput } from './validation.js';
import { getColumnOptions, getColumnOptionColors } from './options.js';
import { state } from './state.js';
import { getNamedColorName } from './attribute-display.js';
import { ulidTimestamp } from '../kinds/ulid.js';
import { parseCreditCardValue, CARD_NETWORK_SYMBOLS } from '../kinds/credit-card.js';
import { parseBankAccountValue, getIBANCountry, COUNTRY_FLAGS, formatIBAN } from '../kinds/bank-account.js';
import { formatISBN, validateISBN } from '../kinds/isbn.js';
import { fidToNatoPhonetic } from '../kinds/fid.js';

export function formatAssociationLabels(value, att) {
  const cfg = getAssociationConfig(att);
  return (value?.items || []).map(row => resolveAssociationFkLabel(
    getAssociationEntity(row, value) ?? '', String(getAssociationForeignKey(row, value) ?? ''), cfg
  ));
}

export function formatCellValue(value, type, colName, st) {
  if (value === null || value === undefined) return '';
  
  const colIdx = st ? st.columnNames.indexOf(colName) : -1;
  const att = colIdx >= 0 ? getAtt(st, colIdx) : null;
  if (isMultiBehavior(type, att)) {
    const baseType = getMultiBaseType(type);
    const arr = Array.isArray(value) ? value : [value];
    if (arr.length === 0) return '';
    return arr.map(v => formatCellValue(v, baseType, colName, null)).join('<br>');
  }
  
  if (type === 'relation') {
    if (st) {
      const colIdx = st.columnNames.indexOf(colName);
      const att = colIdx >= 0 && st.columnAtts ? st.columnAtts[colIdx] : null;
      if (isAssociationAtt(att)) {
        const items = value?.items || [];
        if (items.length === 0) return '<span class="assoc-cell-empty">—</span>';
        const labels = formatAssociationLabels(value, att);
        const tooltip = labels.join(', ');
        const display = labels.length === 1 ? labels[0] : labels.join(' · ');
        return `<span class="assoc-cell-summary" title="${escapeAttr(tooltip)}">${escapeHtml(display)}</span>`;
      }
    }
    const count = value?.items?.length || 0;
    return `<span class="relation-cell-icon" title="${count} rows">📋 ${count}</span>`;
  }
  if (type === 'boolean') {
    // Checkboxes are handled separately in renderTable to allow interaction
    if (value === true) return '<span class="bool-display bool-display-true">✓</span>';
    if (value === false) return '<span class="bool-display bool-display-false">✗</span>';
    return '<span class="bool-display bool-display-null">—</span>';
  }
  if (type === 'number') {
    const att = colIdx >= 0 ? getAtt(st, colIdx) : null;
    const cfg = getNumberConfig(att);
    if (value && typeof value === 'object' && 'input' in value) {
      const display = value.input || formatNumberValue(value, cfg);
      return '<span class="number-cell-display">' + escapeHtml(display) + '</span>';
    }
    if (typeof value === 'number' || typeof value === 'string') {
      const numObj = parseNumberInput(value, cfg);
      const display = numObj.input || formatNumberValue(numObj, cfg);
      return '<span class="number-cell-display">' + escapeHtml(display) + '</span>';
    }
    return '';
  }
  if (type === 'textarea') {
    return `<span class="multiline-preview">${String(value).substring(0, 50)}${value.length > 50 ? '...' : ''}</span>`;
  }
  if (type === 'select' || type === 'radio') {
    const colOptions = getColumnOptions(state, colName);
    if (colOptions && colOptions[value] !== undefined) {
      const cls = type === 'radio' ? 'radio-display' : 'select-display';
      const colColors = getColumnOptionColors(state, colName);
      const color = colColors ? colColors[value] : null;
      const dot = color ? `<span class="select-option-dot" style="background:${escapeAttr(String(color))}"></span>` : '';
      return `<span class="${cls}">${dot}${colOptions[value]}</span>`;
    }
    return `<span class="select-display-key">${value}</span>`;
  }
  if (type === 'password') {
    return '<span class="password-cell-mask">••••••••</span>';
  }
  if (type === 'color') {
    const colorName = getNamedColorName(String(value));
    const colorTip = colorName ? escapeHtml(colorName + ' (' + String(value) + ')') : escapeHtml(String(value));
    return '<span class="color-cell-swatch" style="background:' + escapeHtml(String(value)) + '" title="' + colorTip + '"></span>' + escapeHtml(String(value));
  }
  if (type === 'file') {
    const count = value?.items?.length || 0;
    return '<span class="relation-cell-icon" title="' + count + ' files">📎 ' + count + '</span>';
  }
  if (type === 'i18n' && value && typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length === 0) return '';
    return entries.map(([k, v]) => '<b>' + escapeHtml(k) + '</b>: ' + escapeHtml(String(v))).join('<br>');
  }
  if (type === 'object' && value && typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length === 0) return '';
    return entries.map(([k, v]) => {
      const display = Array.isArray(v) ? '[' + v.join(', ') + ']' : (typeof v === 'object' && v !== null ? '{...}' : String(v));
      return '<b>' + escapeHtml(k) + '</b>: ' + escapeHtml(display);
    }).join('<br>');
  }
  if (type === 'bundle') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return '<span class="assoc-cell-empty">—</span>';
    const entries = Object.entries(value);
    if (entries.length === 0) return '<span class="assoc-cell-empty">—</span>';
    const parts = entries.map(([k, v]) => {
      const display = (v !== null && typeof v === 'object') ? '{…}' : String(v);
      return escapeHtml(k) + ': ' + escapeHtml(display);
    });
    return '<span class="bundle-cell-summary" title="' + escapeHtml(parts.join(', ')) + '">' + parts.join(' · ') + '</span>';
  }
  if (type === 'url' && value) {
    return '<a href="' + escapeHtml(String(value)) + '" target="_blank" rel="noopener" title="' + escapeHtml(String(value)) + '">' + escapeHtml(String(value).substring(0, 40)) + (String(value).length > 40 ? '...' : '') + '</a>';
  }
  if (type === 'email' && value) {
    return '<a href="mailto:' + escapeHtml(String(value)) + '">' + escapeHtml(String(value)) + '</a>';
  }
  if (type === 'gps' && value) {
    const coords = String(value);
    return '<span class="gps-card-icon" data-coords="' + escapeHtml(coords) + '" title="' + escapeHtml(coords) + '">📍 ' + escapeHtml(coords.substring(0, 25)) + '</span>';
  }
  if (type === 'html' && value) {
    const stripped = String(value).replace(/<[^>]*>/g, '');
    const preview = stripped.substring(0, 50) + (stripped.length > 50 ? '...' : '');
    return '<span class="html-card-icon" data-html="' + escapeAttr(String(value)) + '" title="' + escapeHtml(preview) + '">📄 ' + escapeHtml(preview) + '</span>';
  }
  if (type === 'guid') {
    return value ? '<span class="guid-cell-display" title="' + escapeHtml(String(value)) + '">' + escapeHtml(String(value)) + '</span>' : '';
  }
  if (type === 'ulid') {
    const ts = value ? ulidTimestamp(String(value)) : null;
    const tip = ts ? escapeHtml(String(value) + ' (' + ts.toISOString() + ')') : escapeHtml(String(value || ''));
    return value ? '<span class="ulid-cell-display" title="' + tip + '">' + escapeHtml(String(value)) + '</span>' : '';
  }
  if (type === 'credit_card') {
    if (!value || typeof value !== 'object') return '';
    const cc = parseCreditCardValue(value);
    const networkSym = CARD_NETWORK_SYMBOLS[cc.card_network] || '💳';
    const display = cc.masked_number || ('**** ' + (cc.last4 || ''));
    const expiry = cc.expiry_month && cc.expiry_year ? String(cc.expiry_month).padStart(2, '0') + '/' + String(cc.expiry_year).slice(-2) : '';
    return '<span class="credit-card-cell-display" title="' + escapeHtml(cc.cardholder_name + (expiry ? ' ' + expiry : '')) + '">' + networkSym + ' ' + escapeHtml(display) + (cc.cardholder_name ? ' <small>' + escapeHtml(cc.cardholder_name) + '</small>' : '') + '</span>';
  }
  if (type === 'bank_account') {
    if (!value || typeof value !== 'object') return '';
    const ba = parseBankAccountValue(value);
    const cc = getIBANCountry(ba.iban);
    const flag = COUNTRY_FLAGS[cc] || '';
    const formatted = formatIBAN(ba.iban);
    return '<span class="bank-account-cell-display" title="' + escapeHtml((ba.bank_name || '') + ' ' + (ba.account_holder || '')) + '">' + flag + ' ' + escapeHtml(formatted) + (ba.bank_name ? ' <small>' + escapeHtml(ba.bank_name) + '</small>' : '') + '</span>';
  }
  if (type === 'isbn') {
    if (!value) return '';
    const formatted = formatISBN(String(value));
    const valid = validateISBN(String(value));
    return '<span class="isbn-cell-display' + (valid ? '' : ' isbn-invalid') + '" title="' + escapeHtml(formatted) + '">' + escapeHtml(formatted) + '</span>';
  }
  if (type === 'regular_expression') {
    if (!value) return '';
    const pattern = typeof value === 'object' ? (value.pattern || '') : String(value);
    const flags = typeof value === 'object' ? (value.flags || '') : '';
    return '<span class="regex-cell-display" title="' + escapeHtml('/' + pattern + '/' + flags) + '">/' + escapeHtml(pattern) + '/' + escapeHtml(flags) + '</span>';
  }
  if (type === 'fid') {
    if (!value) return '';
    const nato = fidToNatoPhonetic(String(value));
    return '<span class="fid-cell-display" title="' + escapeHtml(nato) + '">' + escapeHtml(String(value)) + '</span>';
  }
  if (type === 'code') {
    if (!value) return '';
    const codeVal = (value && typeof value === 'object') ? value : { code: String(value || ''), language: 'javascript' };
    const codeStr = codeVal.code || '';
    const lang = codeVal.language || 'javascript';
    const firstLine = codeStr.split('\n')[0] || '';
    const preview = firstLine.substring(0, 50) + (firstLine.length > 50 ? '...' : '');
    const badge = '<span class="code-lang-badge">' + escapeHtml(lang) + '</span>';
    return '<span class="code-cell-display" title="' + escapeHtml(codeStr.substring(0, 200)) + '">' + badge + ' <code>' + escapeHtml(preview) + '</code></span>';
  }
  if (type === 'button' && value) {
    return '<span class="button-card-icon" title="' + t('relation.cards.actions') + '">🔘</span>';
  }
  if (type === 'qr_code' && value) {
    return '<span class="qr-card-icon" data-qr="' + escapeHtml(String(value)) + '" title="' + escapeHtml(String(value)) + '"><canvas class="qr-card-canvas" width="64" height="64"></canvas><span class="qr-card-text">' + escapeHtml(String(value).substring(0, 20)) + (String(value).length > 20 ? '...' : '') + '</span></span>';
  }
  
  if (Array.isArray(value)) {
    return value.map(v => {
      if (v === null || v === undefined) return '';
      if (typeof v === 'object') { try { return escapeHtml(JSON.stringify(v)); } catch(e) { return escapeHtml(String(v)); } }
      return escapeHtml(String(v));
    }).join('<br>');
  }

  if (value && typeof value === 'object') {
    try { return escapeHtml(JSON.stringify(value)); } catch(e) { return escapeHtml(String(value)); }
  }

  return escapeHtml(String(value));
}
