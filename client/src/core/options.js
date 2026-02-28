let _deps = {};

export function setOptionsDeps(deps) {
  _deps = deps;
}

function isAttObject(colValue) {
  return _deps.isAttObject ? _deps.isAttObject(colValue) : (colValue && typeof colValue === 'object' && Array.isArray(colValue.attribute_kind));
}

function getAllEntities() {
  return _deps.all_entities || {};
}

const _optionsSourceCache = new Map();

export function loadOptionsFromSource(att) {
  if (!att?.options_source?.entity || !att?.options_source?.name) return null;
  const { entity, name } = att.options_source;
  const cacheKey = entity + '::' + name;
  if (_optionsSourceCache.has(cacheKey)) return _optionsSourceCache.get(cacheKey);
  const all_entities = getAllEntities();
  const sourceRel = all_entities[entity];
  if (!sourceRel || !sourceRel.items) {
    console.warn('[options_source] Entity "' + entity + '" not found');
    return null;
  }
  const cols = Object.keys(sourceRel.columns || {});
  const nameIdx = cols.indexOf('name');
  const keyIdx = cols.indexOf('key');
  const valueIdx = cols.indexOf('value');
  const colorIdx = cols.indexOf('color');
  const activeIdx = cols.indexOf('active');
  const orderIdx = cols.indexOf('order');
  if (nameIdx < 0 || keyIdx < 0 || valueIdx < 0) return null;
  const lang = window.currentLang || 'pt';
  let filtered = sourceRel.items.filter(row => {
    if (String(row[nameIdx]) !== name) return false;
    if (activeIdx >= 0 && row[activeIdx] === false) return false;
    return true;
  });
  if (orderIdx >= 0) filtered.sort((a, b) => (a[orderIdx] || 0) - (b[orderIdx] || 0));
  const options = {};
  const colors = colorIdx >= 0 ? {} : null;
  for (const row of filtered) {
    const key = String(row[keyIdx] || '');
    const val = row[valueIdx];
    if (typeof val === 'object' && val !== null) {
      options[key] = val[lang] || val.en || val.pt || Object.values(val)[0] || key;
    } else {
      options[key] = val != null ? String(val) : key;
    }
    if (colors && colorIdx >= 0) {
      colors[key] = row[colorIdx] || null;
    }
  }
  const result = { options, colors };
  _optionsSourceCache.set(cacheKey, result);
  return result;
}

export function invalidateOptionsSourceCache(entity, name) {
  if (entity && name) {
    _optionsSourceCache.delete(entity + '::' + name);
  } else {
    _optionsSourceCache.clear();
  }
}

export function getResolvedOptions(att) {
  if (att?.options_source?.entity && att?.options_source?.name) {
    const loaded = loadOptionsFromSource(att);
    if (loaded) return loaded.options;
  }
  return att?.options || {};
}

export function getColumnOptions(st, colName) {
  const colDef = st.relation?.columns?.[colName];
  if (isAttObject(colDef)) {
    if (colDef.options_source?.entity && colDef.options_source?.name) {
      const loaded = loadOptionsFromSource(colDef);
      if (loaded) return loaded.options;
    }
    if (colDef.options && typeof colDef.options === 'object') {
      return resolveOptionsForDisplay(colDef.options);
    }
  }
  return st.options?.[colName] || {};
}

export function resolveOptionsForDisplay(opts) {
  if (!opts || typeof opts !== 'object') return {};
  const lang = window.currentLang || 'pt';
  const resolved = {};
  for (const [k, v] of Object.entries(opts)) {
    if (Array.isArray(v)) {
      const labels = v.map(item => {
        if (typeof item === 'object' && item !== null) {
          const entries = Object.entries(item);
          if (entries.length === 1) {
            const val = entries[0][1];
            if (typeof val === 'object' && val !== null) {
              return val[lang] || val.en || val.pt || Object.values(val)[0] || entries[0][0];
            }
            return String(val);
          }
        }
        return typeof item === 'string' ? item : String(item);
      });
      resolved[k] = labels.join(', ');
    } else if (v && typeof v === 'object' && !Array.isArray(v)) {
      resolved[k] = v[lang] || v.en || v.pt || Object.values(v)[0] || k;
    } else {
      resolved[k] = v;
    }
  }
  return resolved;
}

export function getRawOptions(st, colName) {
  const colDef = st.relation?.columns?.[colName];
  if (isAttObject(colDef) && colDef.options && typeof colDef.options === 'object') {
    return colDef.options;
  }
  return st.options?.[colName] || {};
}

export function getFixedOptions(st, colName) {
  if (!st || !colName) return [];
  const fixedData = st.options?.[colName + '_fixed'];
  if (!fixedData || typeof fixedData !== 'object') return [];
  const user = window.currentUser || '';
  let keys = null;
  if (user && Array.isArray(fixedData[user])) {
    keys = fixedData[user];
  } else if (Array.isArray(fixedData['all'])) {
    keys = fixedData['all'];
  }
  if (!keys || keys.length === 0) return [];
  const mainOpts = getRawOptions(st, colName);
  return keys.filter(k => k in mainOpts);
}

export function getRecentlyUsedOptions(st, colName, threshold) {
  if (!st || !colName) return [];
  if (threshold === undefined || threshold === null) threshold = 10;
  const mainOpts = getRawOptions(st, colName);
  const mainCount = Object.keys(mainOpts).length;
  if (threshold > 0 && mainCount <= threshold) return [];
  const recentData = st.options?.[colName + '_recently_used'];
  if (!recentData || typeof recentData !== 'object') return [];
  const user = window.currentUser || '';
  const userList = recentData[user];
  if (!Array.isArray(userList) || userList.length === 0) return [];
  return userList.filter(k => k in mainOpts).slice(0, 5);
}

export function getMostUsedOptions(st, colName, threshold, minRows) {
  if (!st || !colName) return [];
  if (threshold === undefined || threshold === null) threshold = 10;
  if (minRows === undefined || minRows === null) minRows = 20;
  const mainOpts = getRawOptions(st, colName);
  const mainCount = Object.keys(mainOpts).length;
  if (threshold > 0 && mainCount <= threshold) return [];
  const rows = st.relation?.items;
  if (minRows > 0 && (!rows || rows.length < minRows)) return [];
  const mostData = st.options?.[colName + '_most_used'];
  if (!Array.isArray(mostData) || mostData.length === 0) return [];
  return mostData.filter(k => k in mainOpts).slice(0, 5);
}

export function getSelectSupplementaryOptions(st, colName) {
  const mainOpts = getColumnOptions(st, colName);
  const fixed = getFixedOptions(st, colName);
  const recentlyUsed = getRecentlyUsedOptions(st, colName, 10);
  const mostUsed = getMostUsedOptions(st, colName, 10, 20);
  const hasAccordion = fixed.length > 0 || recentlyUsed.length > 0 || mostUsed.length > 0;
  return { fixed, recentlyUsed, mostUsed, mainOptions: mainOpts, hasAccordion };
}

export function getAssociationSupplementaryOptions(st, colName) {
  const fixed = getFixedOptions(st, colName);
  const recentlyUsed = getRecentlyUsedOptions(st, colName, 0);
  const mostUsed = getMostUsedOptions(st, colName, 0, 0);
  const hasAccordion = fixed.length > 0 || recentlyUsed.length > 0 || mostUsed.length > 0;
  return { fixed, recentlyUsed, mostUsed, hasAccordion };
}

export function updateRecentlyUsed(st, colName, selectedKey) {
  if (!st || !colName || selectedKey === undefined || selectedKey === null) return;
  if (!st.options) st.options = {};
  const recentKey = colName + '_recently_used';
  if (!st.options[recentKey] || typeof st.options[recentKey] !== 'object') {
    st.options[recentKey] = {};
  }
  const user = window.currentUser || '';
  if (!user) return;
  let userList = st.options[recentKey][user];
  if (!Array.isArray(userList)) userList = [];
  userList = userList.filter(k => k !== selectedKey);
  userList.unshift(selectedKey);
  userList = userList.slice(0, 5);
  st.options[recentKey][user] = userList;
}

export function recalcMostUsed(st, colName) {
  if (!st || !colName) return;
  const rows = st.relation?.items;
  if (!rows || rows.length === 0) return;
  if (!st.options) st.options = {};
  const colIdx = st.columnNames ? st.columnNames.indexOf(colName) : -1;
  if (colIdx < 0) return;
  const mainOpts = getRawOptions(st, colName);
  const mainKeys = new Set(Object.keys(mainOpts));
  if (mainKeys.size === 0) return;
  const counts = {};
  for (const row of rows) {
    const val = row[colIdx];
    if (val !== null && val !== undefined && val !== '') {
      const key = String(val);
      if (mainKeys.has(key)) {
        counts[key] = (counts[key] || 0) + 1;
      }
    }
  }
  const sorted = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(e => e[0]);
  st.options[colName + '_most_used'] = sorted;
}

export function updateSelectSupplementaryOnSave(st, savedRow) {
  if (!st || !st.columnNames || !savedRow) return;
  st.columnNames.forEach((colName, colIdx) => {
    const type = st.columnTypes[colIdx];
    if (type === 'select') {
      const mainOpts = getRawOptions(st, colName);
      if (Object.keys(mainOpts).length === 0) return;
      const val = savedRow[colIdx];
      if (val !== null && val !== undefined && val !== '') {
        updateRecentlyUsed(st, colName, String(val));
      }
      recalcMostUsed(st, colName);
    }
  });
}

export function recalcMostUsedForAllSelectColumns(st) {
  if (!st || !st.columnNames) return;
  st.columnNames.forEach((colName, colIdx) => {
    const type = st.columnTypes[colIdx];
    if (type === 'select') {
      const mainOpts = getRawOptions(st, colName);
      if (Object.keys(mainOpts).length > 0) {
        recalcMostUsed(st, colName);
      }
    }
  });
}
