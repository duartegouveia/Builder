/**
 * @module core/options
 * @description Option source loading, resolution, and supplementary options management.
 * Handles loading options from external entity sources, resolving i18n option labels,
 * managing fixed/recently-used/most-used option subsets, and cache invalidation.
 *
 * Pattern: Uses a dependency-injection pattern via `_deps` for accessing shared functions
 * (`isAttObject`) and global state (`all_entities`). A module-level Map is used for
 * caching option source lookups (`_optionsSourceCache`).
 *
 * Inspection notes:
 * - `loadOptionsFromSource` caches results indefinitely per session; if the source entity's
 *   items change without calling `invalidateOptionsSourceCache`, stale data is served.
 * - `resolveOptionsForDisplay` handles nested i18n objects and array values, but the array
 *   branch joins items with `', '` which may not be suitable for all display contexts.
 * - `getRecentlyUsedOptions` and `getMostUsedOptions` use threshold/minRows guards to avoid
 *   showing supplementary sections for small option sets — good UX practice.
 * - `updateRecentlyUsed` silently returns if no `currentUser` is set — could be surprising
 *   in anonymous/guest scenarios.
 * - `recalcMostUsed` iterates all rows on every call; for very large datasets this could be
 *   a performance concern, though it's mitigated by being called only on save.
 */

let _deps = {};

/**
 * Sets the external dependencies used by this module.
 * @param {Object} deps - Dependencies object.
 * @param {Function} [deps.isAttObject] - Predicate to check if a column value is an attribute object.
 * @param {Object} [deps.all_entities] - Map of all loaded entity states keyed by entity name.
 */
export function setOptionsDeps(deps) {
  _deps = deps;
}

/**
 * Checks whether a column value is an attribute object (has `attribute_kind` array).
 * Falls back to a structural check if `_deps.isAttObject` is not provided.
 * @param {*} colValue - The column definition value to check.
 * @returns {boolean} True if the value represents an attribute object.
 */
function isAttObject(colValue) {
  return _deps.isAttObject ? _deps.isAttObject(colValue) : (colValue && typeof colValue === 'object' && Array.isArray(colValue.attribute_kind));
}

/**
 * Returns all loaded entities from the injected dependencies.
 * @returns {Object} Map of entity name → entity state. Empty object if not available.
 */
function getAllEntities() {
  return _deps.all_entities || {};
}

/**
 * Reads the active language without assuming a global `window` exists.
 * Falls back to `'pt'` so the module works under Node tests with no DOM.
 * @returns {string} The current language code.
 */
function currentLang() {
  return (typeof window !== 'undefined' && window.currentLang) || 'pt';
}

/**
 * Reads the current user without assuming a global `window` exists.
 * Falls back to `''` so the module works under Node tests with no DOM.
 * @returns {string} The current user identifier, or empty string.
 */
function currentUser() {
  return (typeof window !== 'undefined' && window.currentUser) || '';
}

const _optionsSourceCache = new Map();

/**
 * Loads option key/value pairs from an external entity source.
 * Looks up the entity specified in `att.options_source`, finds rows matching
 * the source name, and builds an options map (key → display label) plus an
 * optional colors map.
 *
 * Expected source entity structure: columns named `name`, `key`, `value`
 * (required), plus optional `color`, `active`, `order`.
 *
 * Results are cached by `entity::name` key for the session lifetime.
 *
 * @param {Object} att - Attribute definition with `.options_source.entity` and `.options_source.name`.
 * @returns {Object|null} `{ options: {key: label}, colors: {key: color}|null }` or null if source not found.
 *
 * Note: The `value` column supports i18n objects (`{pt: '...', en: '...'}`) and
 * resolves to the current language via `window.currentLang`.
 * Note: Cache is never auto-invalidated — callers must use `invalidateOptionsSourceCache`
 * when source data changes.
 */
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
  const lang = currentLang();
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

/**
 * Invalidates cached option source data.
 * @param {string} [entity] - Entity name to invalidate. If both params provided, invalidates one entry.
 * @param {string} [name] - Option source name within the entity.
 * If either param is missing, clears the entire cache.
 */
export function invalidateOptionsSourceCache(entity, name) {
  if (entity && name) {
    _optionsSourceCache.delete(entity + '::' + name);
  } else {
    _optionsSourceCache.clear();
  }
}

/**
 * Returns the resolved options for an attribute, preferring external source over inline options.
 * Resolves `options_source` first; falls back to `att.options`.
 * @param {Object} att - Attribute definition.
 * @returns {Object} Options map `{key: displayLabel}`. Empty object if no options.
 */
export function getResolvedOptions(att) {
  if (att?.options_source?.entity && att?.options_source?.name) {
    const loaded = loadOptionsFromSource(att);
    if (loaded) return loaded.options;
  }
  return att?.options || {};
}

/**
 * Returns display-resolved options for a column within a relation state.
 * Checks external options_source first, then inline column options (with i18n resolution),
 * then falls back to `st.options[colName]`.
 * @param {Object} st - Relation state object.
 * @param {string} colName - Column name.
 * @returns {Object} Options map `{key: displayLabel}`.
 */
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

/**
 * Returns the per-key colors map for a column whose options come from an
 * external `options_source` (shared list). Inline option maps carry no colors,
 * so only the source-backed branch can produce a map.
 * @param {Object} st - Relation state object.
 * @param {string} colName - Column name.
 * @returns {Object|null} `{key: color}` map, or null when there is no source or no color column.
 */
export function getColumnOptionColors(st, colName) {
  const colDef = st.relation?.columns?.[colName];
  if (isAttObject(colDef) && colDef.options_source?.entity && colDef.options_source?.name) {
    const loaded = loadOptionsFromSource(colDef);
    if (loaded) return loaded.colors;
  }
  return null;
}

/**
 * Resolves the set of value options a column offers for a conditional rule's
 * value picker. The result drives whether the rule editor shows a dropdown
 * (when options are returned) or a free-text field (when `null` is returned).
 *
 * Resolution order:
 * - boolean columns → fixed `true`/`false` choices (labels via `deps.t`)
 * - select/radio (and any column with defined options) → its option keys
 * - lookup columns → distinct non-empty values already present in the data
 * - everything else → `null` (free text)
 *
 * @param {Object} st - Relation state (uses columnNames, columnTypes, relation.items).
 * @param {string} colName - The column to resolve options for.
 * @param {Object} [deps] - Injected accessors to avoid import cycles.
 * @param {function(Object, number):(Object|null)} [deps.getAtt] - Returns the att config for a column index.
 * @param {function(Object):boolean} [deps.isLookupAtt] - True when an att is a lookup kind.
 * @param {function(string):string} [deps.t] - Translation function for boolean labels.
 * @returns {Array<{value: string, label: string}>|null} Option list, or `null` for free text.
 */
export function getValueOptionsForColumn(st, colName, deps = {}) {
  if (!st || !Array.isArray(st.columnNames)) return null;
  const getAtt = typeof deps.getAtt === 'function' ? deps.getAtt : null;
  const isLookupAtt = typeof deps.isLookupAtt === 'function' ? deps.isLookupAtt : null;
  const t = typeof deps.t === 'function' ? deps.t : (k) => k;

  const colIdx = st.columnNames.indexOf(colName);
  if (colIdx < 0) return null;
  const type = st.columnTypes ? st.columnTypes[colIdx] : undefined;
  const att = getAtt ? getAtt(st, colIdx) : null;

  if (type === 'boolean') {
    return [
      { value: 'true', label: t('relation.common.yes') },
      { value: 'false', label: t('relation.common.no') }
    ];
  }

  const opts = getColumnOptions(st, colName) || {};
  const keys = Object.keys(opts);
  if (keys.length) {
    return keys.map(k => {
      const lbl = opts[k];
      return { value: k, label: (lbl != null && String(lbl) !== '') ? String(lbl) : k };
    });
  }

  if (att && isLookupAtt && isLookupAtt(att)) {
    const seen = new Set();
    const out = [];
    (st.relation?.items || []).forEach(rowArr => {
      const v = rowArr[colIdx];
      if (v === null || v === undefined || v === '') return;
      const key = String(v);
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ value: key, label: key });
    });
    if (out.length) return out;
  }

  return null;
}

/**
 * Resolves the list of existing source records that an association column can
 * link to, so the import review/retry step can offer a picker instead of a free
 * text input.
 *
 * Each counterpart entity of the association is scanned and its records are
 * returned as `{ value, label }` pairs where `value` is the record's id (the
 * foreign key an association stores) and `label` is a human-readable display
 * built from `counterpart_display_atts` when configured, falling back to a
 * `#id` / `entity #id` form. Records without a resolvable id are skipped and
 * duplicates (same entity + id) are de-duplicated.
 *
 * @param {Object} st - Relation state (uses columnNames).
 * @param {string} colName - The association column to resolve records for.
 * @param {Object} [deps] - Injected accessors to avoid import cycles.
 * @param {function(Object, number):(Object|null)} [deps.getAtt] - Returns the att config for a column index.
 * @param {function(Object):boolean} [deps.isAssociationAtt] - True when an att is an association kind.
 * @param {function(Object):(Object|null)} [deps.getAssociationConfig] - Returns the association sub-config of an att.
 * @returns {Array<{value: string, label: string}>|null} Source records, an empty
 *   array when the column is an association with no available records, or `null`
 *   when the column is not an association (so callers fall back to text input).
 */
export function getAssociationRecordOptions(st, colName, deps = {}) {
  if (!st || !Array.isArray(st.columnNames)) return null;
  const getAtt = typeof deps.getAtt === 'function' ? deps.getAtt : null;
  const isAssociationAtt = typeof deps.isAssociationAtt === 'function' ? deps.isAssociationAtt : null;
  const getAssociationConfig = typeof deps.getAssociationConfig === 'function' ? deps.getAssociationConfig : null;
  if (!getAtt || !isAssociationAtt || !getAssociationConfig) return null;

  const colIdx = st.columnNames.indexOf(colName);
  if (colIdx < 0) return null;
  const att = getAtt(st, colIdx);
  if (!isAssociationAtt(att)) return null;

  const config = getAssociationConfig(att);
  const counterparts = (config && Array.isArray(config.counterparts)) ? config.counterparts : [];
  if (counterparts.length === 0) return [];
  const single = counterparts.length === 1;

  const all = getAllEntities();
  const out = [];
  const seen = new Set();

  counterparts.forEach(cp => {
    const cpName = typeof cp === 'string' ? cp : (cp && cp.counterpart_entity);
    if (!cpName) return;
    const cpJson = all[cpName];
    if (!cpJson || !cpJson.columns || !Array.isArray(cpJson.items)) return;
    const cpColNames = Object.keys(cpJson.columns);
    const idIdx = cpColNames.findIndex(n => {
      const ct = cpJson.columns[n];
      return ct === 'id'
        || (ct && typeof ct === 'object'
          && (ct.kind === 'id' || (Array.isArray(ct.attribute_kind) && ct.attribute_kind.includes('id'))));
    });
    if (idIdx < 0) return;

    const displayAtts = (!single || (cp && typeof cp === 'object'))
      && Array.isArray(cp && cp.counterpart_display_atts)
      ? cp.counterpart_display_atts
      : [];

    cpJson.items.forEach(row => {
      const id = row[idIdx];
      if (id == null || String(id) === '') return;
      const key = cpName + '\u0000' + String(id);
      if (seen.has(key)) return;
      seen.add(key);

      let label = '';
      if (displayAtts.length > 0) {
        const vals = displayAtts.map(name => {
          const idx = cpColNames.indexOf(name);
          return idx >= 0 && row[idx] != null ? String(row[idx]) : '';
        }).filter(v => v !== '');
        if (vals.length > 0) label = vals.join('; ');
      }
      if (!label) label = single ? '#' + id : cpName + ' #' + id;

      out.push({ value: String(id), label });
    });
  });

  return out;
}

/**
 * Resolves raw option values for display, handling i18n objects and array values.
 *
 * Supports three value formats:
 * - Plain string/number: used as-is
 * - i18n object `{pt: '...', en: '...'}`: resolved to current language with fallback chain
 * - Array of objects (each with single key mapping to i18n object): joined with `', '`
 *
 * @param {Object} opts - Raw options map `{key: value}`.
 * @returns {Object} Resolved options map `{key: displayString}`.
 *
 * Note: The array branch uses a heuristic (single-entry objects) that may not match all
 * possible option formats. Non-matching items are stringified.
 */
export function resolveOptionsForDisplay(opts) {
  if (!opts || typeof opts !== 'object') return {};
  const lang = currentLang();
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

/**
 * Returns the raw (unresolved) options for a column, without i18n resolution.
 * Prefers inline column definition options over `st.options`.
 * @param {Object} st - Relation state object.
 * @param {string} colName - Column name.
 * @returns {Object} Raw options map.
 */
export function getRawOptions(st, colName) {
  const colDef = st.relation?.columns?.[colName];
  if (isAttObject(colDef) && colDef.options && typeof colDef.options === 'object') {
    return colDef.options;
  }
  return st.options?.[colName] || {};
}

/**
 * Returns the list of fixed (pinned) option keys for a column and current user.
 * Fixed options are stored at `st.options[colName + '_fixed']` as `{user: [keys], all: [keys]}`.
 * User-specific fixed keys take priority; falls back to the `'all'` key.
 * Only returns keys that exist in the column's raw options.
 * @param {Object} st - Relation state object.
 * @param {string} colName - Column name.
 * @returns {string[]} Array of valid fixed option keys.
 */
export function getFixedOptions(st, colName) {
  if (!st || !colName) return [];
  const fixedData = st.options?.[colName + '_fixed'];
  if (!fixedData || typeof fixedData !== 'object') return [];
  const user = currentUser();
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

/**
 * Returns recently-used option keys for a column and current user.
 * Stored at `st.options[colName + '_recently_used']` as `{user: [keys]}`.
 * Returns empty if the total option count is at or below `threshold`
 * (supplementary sections are unnecessary for small option sets).
 * @param {Object} st - Relation state object.
 * @param {string} colName - Column name.
 * @param {number} [threshold=10] - Minimum option count before showing recently-used.
 * @returns {string[]} Up to 5 recently-used option keys that exist in raw options.
 */
export function getRecentlyUsedOptions(st, colName, threshold) {
  if (!st || !colName) return [];
  if (threshold === undefined || threshold === null) threshold = 10;
  const mainOpts = getRawOptions(st, colName);
  const mainCount = Object.keys(mainOpts).length;
  if (threshold > 0 && mainCount <= threshold) return [];
  const recentData = st.options?.[colName + '_recently_used'];
  if (!recentData || typeof recentData !== 'object') return [];
  const user = currentUser();
  const userList = recentData[user];
  if (!Array.isArray(userList) || userList.length === 0) return [];
  return userList.filter(k => k in mainOpts).slice(0, 5);
}

/**
 * Returns most-used option keys for a column, based on pre-calculated frequency data.
 * Stored at `st.options[colName + '_most_used']` as `[keys]`.
 * Returns empty if option count ≤ `threshold` or row count < `minRows`.
 * @param {Object} st - Relation state object.
 * @param {string} colName - Column name.
 * @param {number} [threshold=10] - Minimum option count before showing most-used.
 * @param {number} [minRows=20] - Minimum row count before most-used is meaningful.
 * @returns {string[]} Up to 5 most-used option keys that exist in raw options.
 */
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

/**
 * Aggregates all supplementary option subsets (fixed, recently-used, most-used) for a
 * select-type column. Used by the select dropdown UI to render accordion sections.
 * Uses default thresholds: recently-used threshold=10, most-used threshold=10/minRows=20.
 * @param {Object} st - Relation state object.
 * @param {string} colName - Column name.
 * @returns {Object} `{ fixed, recentlyUsed, mostUsed, mainOptions, hasAccordion }`.
 */
export function getSelectSupplementaryOptions(st, colName) {
  const mainOpts = getColumnOptions(st, colName);
  const fixed = getFixedOptions(st, colName);
  const recentlyUsed = getRecentlyUsedOptions(st, colName, 10);
  const mostUsed = getMostUsedOptions(st, colName, 10, 20);
  const hasAccordion = fixed.length > 0 || recentlyUsed.length > 0 || mostUsed.length > 0;
  return { fixed, recentlyUsed, mostUsed, mainOptions: mainOpts, hasAccordion };
}

/**
 * Aggregates supplementary option subsets for association-type columns.
 * Uses threshold=0 (always show supplementary sections regardless of option count)
 * and minRows=0 (no minimum row requirement).
 * @param {Object} st - Relation state object.
 * @param {string} colName - Column name.
 * @returns {Object} `{ fixed, recentlyUsed, mostUsed, hasAccordion }`.
 *
 * Note: Unlike `getSelectSupplementaryOptions`, this does not return `mainOptions`
 * since associations handle their option display differently.
 */
export function getAssociationSupplementaryOptions(st, colName) {
  const fixed = getFixedOptions(st, colName);
  const recentlyUsed = getRecentlyUsedOptions(st, colName, 0);
  const mostUsed = getMostUsedOptions(st, colName, 0, 0);
  const hasAccordion = fixed.length > 0 || recentlyUsed.length > 0 || mostUsed.length > 0;
  return { fixed, recentlyUsed, mostUsed, hasAccordion };
}

/**
 * Records a selected option key as recently used for the current user.
 * Maintains a LIFO list of up to 5 entries per user per column.
 * Removes duplicates before prepending the new key.
 *
 * @param {Object} st - Relation state object (mutated in place).
 * @param {string} colName - Column name.
 * @param {string} selectedKey - The option key that was just selected.
 *
 * Note: Silently returns if `window.currentUser` is falsy — recently-used tracking
 * requires an identified user.
 */
export function updateRecentlyUsed(st, colName, selectedKey) {
  if (!st || !colName || selectedKey === undefined || selectedKey === null) return;
  if (!st.options) st.options = {};
  const recentKey = colName + '_recently_used';
  if (!st.options[recentKey] || typeof st.options[recentKey] !== 'object') {
    st.options[recentKey] = {};
  }
  const user = currentUser();
  if (!user) return;
  let userList = st.options[recentKey][user];
  if (!Array.isArray(userList)) userList = [];
  userList = userList.filter(k => k !== selectedKey);
  userList.unshift(selectedKey);
  userList = userList.slice(0, 5);
  st.options[recentKey][user] = userList;
}

/**
 * Recalculates the most-used option keys for a column by scanning all rows.
 * Counts occurrences of each option key across all items and stores the top 5
 * at `st.options[colName + '_most_used']`.
 *
 * @param {Object} st - Relation state object (mutated in place).
 * @param {string} colName - Column name.
 *
 * Note: Iterates all rows on every call — O(n) where n = row count.
 * Only counts values that exist as keys in the column's raw options map,
 * so free-text values or removed option keys are excluded.
 */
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

/**
 * Updates supplementary option tracking after a row is saved.
 * For each select-type column, updates recently-used (with the saved value)
 * and recalculates most-used frequencies.
 *
 * @param {Object} st - Relation state object (mutated in place).
 * @param {Array} savedRow - The saved row data array (indexed by column position).
 *
 * Note: Only processes columns with `type === 'select'` and non-empty raw options.
 * Called on every row save, triggering a full `recalcMostUsed` scan per select column —
 * acceptable for typical dataset sizes but could be batched for bulk operations.
 */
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

/**
 * Recalculates most-used option frequencies for all select-type columns in the relation.
 * Typically called once after bulk data changes (e.g., import, initial load).
 *
 * @param {Object} st - Relation state object (mutated in place).
 *
 * Note: Scans all rows once per select column — O(cols × rows).
 */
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
