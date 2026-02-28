import { DEFAULT_NUMBER_CONFIG, OBJECT_PROPERTY_DESCRIPTOR_DEFAULTS } from './constants.js';
import { validateGuid } from '../kinds/guid.js';
import { validateUlid } from '../kinds/ulid.js';
import { validateISBN } from '../kinds/isbn.js';
import { parseCreditCardValue } from '../kinds/credit-card.js';
import { validateIBAN, validateBIC, parseBankAccountValue } from '../kinds/bank-account.js';

const t = (k) => (window.t ? window.t(k) : k);
const tf = (k, v) => (window.tf ? window.tf(k, v) : k);

function validateUniqueInRelation(st, colIdx, value, excludeRowIdx) {
  if (value === null || value === undefined || value === '') return true;
  const strVal = String(value);
  for (let i = 0; i < st.relation.items.length; i++) {
    if (i === excludeRowIdx) continue;
    const rowVal = st.relation.items[i][colIdx];
    if (rowVal !== null && rowVal !== undefined && String(rowVal) === strVal) return false;
  }
  return true;
}

function validateUniqueInMultiple(values) {
  if (!Array.isArray(values)) return true;
  const seen = new Set();
  for (const v of values) {
    const key = String(v ?? '');
    if (key === '') continue;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

function validateCandidateKeys(st, row, excludeRowIdx) {
  const keys = st.relation.rel_options?.unique_candidate_keys;
  if (!keys || !Array.isArray(keys) || keys.length === 0) return null;
  for (const keyGroup of keys) {
    if (!Array.isArray(keyGroup) || keyGroup.length < 2) continue;
    const colIndices = keyGroup.map(name => st.columnNames.indexOf(name)).filter(i => i >= 0);
    if (colIndices.length < 2) continue;
    const rowVals = colIndices.map(ci => String(row[ci] ?? ''));
    for (let i = 0; i < st.relation.items.length; i++) {
      if (i === excludeRowIdx) continue;
      const other = st.relation.items[i];
      const otherVals = colIndices.map(ci => String(other[ci] ?? ''));
      if (rowVals.every((v, idx) => v === otherVals[idx])) {
        return keyGroup.join(', ');
      }
    }
  }
  return null;
}

function validateRegex(value, pattern) {
  if (!pattern || value === null || value === undefined || value === '') return true;
  try {
    return new RegExp(pattern).test(String(value));
  } catch (e) {
    return true;
  }
}

function runRowValidations(st, row, excludeRowIdx, getAttFn) {
  const errors = [];
  st.columnNames.forEach((colName, colIdx) => {
    const type = st.columnTypes[colIdx];
    if (type === 'id') return;
    const att = getAttFn(st, colIdx);
    const value = row[colIdx];
    if (att && att.unique_in_relation && !validateUniqueInRelation(st, colIdx, value, excludeRowIdx)) {
      errors.push(tf('relation.unique.duplicate_value', { col: colName }));
    }
    if (att && att.unique_in_multiple && Array.isArray(value) && !validateUniqueInMultiple(value)) {
      errors.push(t('relation.unique.duplicate_multi'));
    }
    if (att && att.validation_regex && !validateRegex(value, att.validation_regex)) {
      errors.push(tf('relation.validation.regex_fail', { pattern: att.validation_regex }));
    }
    if (type === 'guid' && value && !validateGuid(value)) {
      errors.push(t('relation.guid.invalid'));
    }
    if (type === 'ulid' && value && !validateUlid(value)) {
      errors.push(t('relation.ulid.invalid'));
    }
    if (type === 'isbn' && value && !validateISBN(String(value))) {
      errors.push(t('relation.isbn.invalid') || 'Invalid ISBN');
    }
    if (type === 'credit_card' && value && typeof value === 'object') {
      const cc = parseCreditCardValue(value);
      if (cc.last4 && cc.expiry_month && cc.expiry_year) {
        const now = new Date();
        const expDate = new Date(cc.expiry_year, cc.expiry_month, 0);
        if (expDate < now) errors.push(t('relation.credit_card.expired') || 'Card expired');
      }
    }
    if (type === 'bank_account' && value && typeof value === 'object') {
      const ba = parseBankAccountValue(value);
      if (ba.iban && !validateIBAN(ba.iban)) errors.push(t('relation.bank_account.invalid_iban') || 'Invalid IBAN');
      if (ba.bic_swift && !validateBIC(ba.bic_swift)) errors.push(t('relation.bank_account.invalid_bic') || 'Invalid BIC/SWIFT');
    }
  });
  const ckViolation = validateCandidateKeys(st, row, excludeRowIdx);
  if (ckViolation) {
    errors.push(tf('relation.unique.candidate_key_violation', { keys: ckViolation }));
  }
  return errors;
}

function getNumberConfig(att) {
  if (!att || !att.number) return { ...DEFAULT_NUMBER_CONFIG };
  return { ...DEFAULT_NUMBER_CONFIG, ...att.number };
}

function isNumberContinuousDefault(group) {
  if (!group) return true;
  if (group.startsWith('N') || group.startsWith('Z')) return false;
  return true;
}

function isNumberContinuous(cfg) {
  if (cfg.continuous !== null && cfg.continuous !== undefined) return cfg.continuous;
  return isNumberContinuousDefault(cfg.group);
}

function normalizeNumberStr(s) {
  const decSep = window.decimalSeparator || '.';
  if (decSep === ',') {
    s = s.replace(/\./g, '').replace(/,/g, '.');
  } else {
    s = s.replace(/,/g, '');
  }
  return s;
}

function parseBaseNumber(str) {
  str = str.trim();
  if (!str) return null;
  if (str.includes('/')) {
    const parts = str.split('/');
    if (parts.length === 2) {
      const num = parseFloat(normalizeNumberStr(parts[0]));
      const den = parseFloat(normalizeNumberStr(parts[1]));
      if (!isNaN(num) && !isNaN(den) && den !== 0) return num / den;
    }
    return null;
  }
  if (str.startsWith('0x') || str.startsWith('0X')) {
    const hex = str.substring(2);
    if (hex.includes('.')) {
      const hp = hex.split('.');
      const intPart = parseInt(hp[0] || '0', 16);
      let fracPart = 0;
      if (hp[1]) {
        for (let i = 0; i < hp[1].length; i++) {
          const d = parseInt(hp[1][i], 16);
          if (isNaN(d)) return null;
          fracPart += d / Math.pow(16, i + 1);
        }
      }
      return (str[0] === '-' ? -1 : 1) * (intPart + fracPart);
    }
    const v = parseInt(hex, 16);
    return isNaN(v) ? null : v;
  }
  if (str.startsWith('0o') || str.startsWith('0O')) {
    const oct = str.substring(2);
    if (oct.includes('.')) {
      const op = oct.split('.');
      const intPart = parseInt(op[0] || '0', 8);
      let fracPart = 0;
      if (op[1]) {
        for (let i = 0; i < op[1].length; i++) {
          const d = parseInt(op[1][i], 8);
          if (isNaN(d) || d >= 8) return null;
          fracPart += d / Math.pow(8, i + 1);
        }
      }
      return intPart + fracPart;
    }
    const v = parseInt(oct, 8);
    return isNaN(v) ? null : v;
  }
  if (str.startsWith('0b') || str.startsWith('0B')) {
    const bin = str.substring(2);
    if (bin.includes('.')) {
      const bp = bin.split('.');
      const intPart = parseInt(bp[0] || '0', 2);
      let fracPart = 0;
      if (bp[1]) {
        for (let i = 0; i < bp[1].length; i++) {
          const d = parseInt(bp[1][i], 2);
          if (isNaN(d) || d >= 2) return null;
          fracPart += d / Math.pow(2, i + 1);
        }
      }
      return intPart + fracPart;
    }
    const v = parseInt(bin, 2);
    return isNaN(v) ? null : v;
  }
  const normalized = normalizeNumberStr(str);
  const v = parseFloat(normalized);
  return isNaN(v) ? null : v;
}

function parseComplexNumber(str) {
  str = str.trim();
  if (!str) return null;
  const iIdx = str.indexOf('i');
  if (iIdx === -1) {
    const v = parseBaseNumber(str);
    return v !== null ? { re: v, im: 0 } : null;
  }
  if (iIdx === str.length - 1) {
    const before = str.substring(0, iIdx).trim();
    const plusIdx = Math.max(before.lastIndexOf('+'), before.lastIndexOf('-'));
    if (plusIdx > 0) {
      const realStr = before.substring(0, plusIdx).trim();
      const imagStr = before.substring(plusIdx).trim();
      const re = parseBaseNumber(realStr);
      const im = parseBaseNumber(imagStr || '1');
      if (re !== null && im !== null) return { re, im };
    }
    const im = parseBaseNumber(before || '1');
    if (im !== null) return { re: 0, im };
  }
  return null;
}

function parseNumberInput(inputStr, cfg) {
  if (inputStr === null || inputStr === undefined || inputStr === '') {
    return { input: '', value: null, error: null };
  }
  const raw = String(inputStr).trim();
  if (!raw) return { input: raw, value: null, error: null };

  const isComplex = cfg && cfg.group === 'C';
  const hasAssocError = cfg && cfg.associated_error;

  let mainPart = raw;
  let errorPart = null;

  if (hasAssocError) {
    const errMatch = raw.match(/^(.+?)\s*(?:\+\-|\-\+)\s*(.+)$/);
    if (errMatch) {
      mainPart = errMatch[1].trim();
      errorPart = errMatch[2].trim();
    }
  }

  let value = null;
  let error = null;

  if (isComplex) {
    const cVal = parseComplexNumber(mainPart);
    if (cVal !== null) {
      value = cVal;
      if (errorPart) {
        const cErr = parseComplexNumber(errorPart);
        if (cErr !== null) error = cErr;
      }
    }
  } else {
    value = parseBaseNumber(mainPart);
    if (errorPart) {
      error = parseBaseNumber(errorPart);
    }
  }

  if (value !== null && hasAssocError && cfg.associated_error !== 'input') {
    if (typeof value === 'number') {
      if (cfg.associated_error.endsWith('%')) {
        const pct = parseFloat(cfg.associated_error) / 100;
        error = Math.abs(value * pct);
      } else {
        const fixedErr = parseFloat(cfg.associated_error);
        if (!isNaN(fixedErr) && fixedErr > 0) {
          error = fixedErr;
          value = Math.round(value / fixedErr) * fixedErr;
        }
      }
    }
  }

  if (value !== null && cfg) {
    if (cfg.step && typeof value === 'number') {
      value = Math.round(value / cfg.step) * cfg.step;
    }
    if (cfg.decimal_units !== null && cfg.decimal_units !== undefined && typeof value === 'number') {
      value = parseFloat(value.toFixed(cfg.decimal_units));
    }
  }

  return { input: raw, value, error };
}

function formatNumberValue(numObj, cfg) {
  if (!numObj || numObj.value === null || numObj.value === undefined) return '';
  const isComplex = cfg && cfg.group === 'C';

  function fmtNum(v) {
    if (v === null || v === undefined) return '';
    let s;
    if (cfg && cfg.decimal_units !== null && cfg.decimal_units !== undefined) {
      s = v.toFixed(cfg.decimal_units);
    } else {
      s = String(v);
    }
    const decSep = window.decimalSeparator || '.';
    const thousSep = window.thousandsSeparator || ',';
    if (cfg && cfg.show_thousands_separator) {
      const parts = s.split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, thousSep);
      s = parts.join(decSep);
    } else if (decSep !== '.') {
      s = s.replace('.', decSep);
    }
    return s;
  }

  function fmtComplex(c) {
    if (!c || typeof c !== 'object') return fmtNum(c);
    const re = c.re || 0;
    const im = c.im || 0;
    if (im === 0) return fmtNum(re);
    if (re === 0) return fmtNum(im) + 'i';
    const sign = im >= 0 ? '+' : '';
    return fmtNum(re) + sign + fmtNum(im) + 'i';
  }

  let result;
  if (isComplex) {
    result = fmtComplex(numObj.value);
  } else {
    result = fmtNum(numObj.value);
  }

  if (numObj.error !== null && numObj.error !== undefined) {
    const errStr = isComplex ? fmtComplex(numObj.error) : fmtNum(numObj.error);
    result += ' \u00B1 ' + errStr;
  }

  return result;
}

function validateNumberValue(numObj, cfg) {
  if (!numObj || numObj.value === null) return [];
  const errors = [];
  const v = numObj.value;
  const g = cfg.group || 'R';
  const isComplex = g === 'C';

  if (isComplex) {
    return errors;
  }

  if (typeof v !== 'number') return errors;

  if (!isNumberContinuous(cfg) && !Number.isInteger(v)) {
    errors.push('value_not_integer');
  }

  if (g === 'N' && v < 1) errors.push('value_below_natural');
  if (g === 'N0' && v < 0) errors.push('value_negative');

  if (g.includes('+') && !g.includes('0') && v <= 0) errors.push('value_not_positive');
  if (g.includes('+') && g.includes('0') && v < 0) errors.push('value_negative');
  if (g.includes('-') && !g.includes('0') && v >= 0) errors.push('value_not_negative');
  if (g.includes('-') && g.includes('0') && v > 0) errors.push('value_positive');

  if (cfg.min !== null && cfg.min !== undefined && v < cfg.min) errors.push('value_below_min');
  if (cfg.max !== null && cfg.max !== undefined && v > cfg.max) errors.push('value_above_max');

  return errors;
}

function formatValidationError(errKey, cfg) {
  const g = cfg.group || 'R';
  if (errKey === 'value_below_min') return tf('relation.number.value_below_min', { min: cfg.min });
  if (errKey === 'value_above_max') return tf('relation.number.value_above_max', { max: cfg.max });
  if (errKey === 'value_parse_error') return tf('relation.number.value_parse_error', { group: g });
  if (errKey === 'value_not_continuous') return tf('relation.number.value_not_continuous', { group: g });
  return t('relation.number.' + errKey) || errKey;
}

function getNumberAutoincrement(st, colIdx, getAttFn) {
  const att = getAttFn(st, colIdx);
  if (!att) return null;
  const cfg = getNumberConfig(att);
  if (!cfg.autoincrement) return null;
  let max = cfg.autoincrement_max || 0;
  const colName = st.columnNames[colIdx];
  if (st.relation && st.relation.items) {
    for (const row of st.relation.items) {
      const cellVal = row[colIdx];
      const numVal = (cellVal && typeof cellVal === 'object' && cellVal.value !== undefined) ? cellVal.value : (typeof cellVal === 'number' ? cellVal : null);
      if (numVal !== null && typeof numVal === 'number' && numVal > max) max = numVal;
    }
  }
  const next = max + 1;
  if (att.number) att.number.autoincrement_max = next;
  else att.number = { ...DEFAULT_NUMBER_CONFIG, autoincrement_max: next };
  return next;
}

function isNumberAttColumn(colIdx, st) {
  if (!st || colIdx < 0) return false;
  const type = st.columnTypes ? st.columnTypes[colIdx] : null;
  return type === 'number';
}

function getObjectConfig(att) {
  if (!att || !att.object) return { ...OBJECT_PROPERTY_DESCRIPTOR_DEFAULTS };
  return { ...OBJECT_PROPERTY_DESCRIPTOR_DEFAULTS, ...att.object };
}

function validateObjectValue(value, objectConfig, depth) {
  depth = depth || 0;
  const errors = [];
  if (!value || typeof value !== 'object' || Array.isArray(value)) return errors;
  const config = objectConfig || OBJECT_PROPERTY_DESCRIPTOR_DEFAULTS;
  if (depth > (config.max_depth || 3)) {
    errors.push({ path: '', message: window.tf ? window.tf('relation.object.error_max_depth', { max: config.max_depth || 3 }) : 'Maximum depth exceeded' });
    return errors;
  }
  if (config.key_mode === 'fixed' && config.properties) {
    config.properties.forEach(prop => {
      if (prop.required && (value[prop.key] === undefined || value[prop.key] === null || value[prop.key] === '')) {
        errors.push({ path: prop.key, message: window.tf ? window.tf('relation.object.error_required_key', { key: prop.key }) : 'Required property missing: ' + prop.key });
      }
    });
    Object.keys(value).forEach(key => {
      if (!config.properties.find(p => p.key === key)) {
        errors.push({ path: key, message: window.tf ? window.tf('relation.object.error_unknown_key', { key: key }) : 'Unknown key: ' + key });
      }
    });
  }
  if (config.value_constraint === 'json_primitive') {
    Object.entries(value).forEach(([key, val]) => {
      if (val !== null && typeof val !== 'string' && typeof val !== 'number' && typeof val !== 'boolean') {
        errors.push({ path: key, message: window.t ? window.t('relation.object.error_invalid_json') : 'Not a valid JSON primitive' });
      }
    });
  }
  return errors;
}

export {
  validateUniqueInRelation,
  validateUniqueInMultiple,
  validateCandidateKeys,
  validateRegex,
  runRowValidations,
  getNumberConfig,
  isNumberContinuousDefault,
  isNumberContinuous,
  normalizeNumberStr,
  parseBaseNumber,
  parseComplexNumber,
  parseNumberInput,
  formatNumberValue,
  validateNumberValue,
  formatValidationError,
  getNumberAutoincrement,
  isNumberAttColumn,
  getObjectConfig,
  validateObjectValue
};
