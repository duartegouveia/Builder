/**
 * @file bundle-storage.js
 * @description Storage abstraction layer for `bundle` (composite data) attributes.
 *
 * A bundle value is always a *uniform nested object* `{ member: value, ... }` in memory and in the
 * UI/render layer — those layers never need to know how it is persisted. This adapter is the single
 * frontier that translates that uniform object to/from a concrete storage shape:
 *
 *   - `'object'` mode (default): persist the nested object as-is (object DB / JSONB column). No-op.
 *   - `'relational'` mode: persist as flattened columns using dot-path keys (`bundle.member`,
 *     `bundle.sub.leaf`), suitable for a relational backend with one column per leaf.
 *
 * The mode is selected here, in one place, so switching storage strategy never touches the UI,
 * the render layer, or the editors.
 */

/** @type {('object'|'relational')} Current persistence mode for bundle values. */
let _bundleStorageMode = 'object';

/** Default separator for flattened dot-path keys. */
const SEP = '.';

/** localStorage key persisting the user-selected bundle storage mode. */
export const BUNDLE_STORAGE_PREF_KEY = 'relation_bundle_storage';

/**
 * Returns the active bundle storage mode.
 * @returns {('object'|'relational')}
 */
export function getBundleStorageMode() {
  return _bundleStorageMode;
}

/**
 * Sets the active bundle storage mode. Invalid values are ignored.
 * @param {('object'|'relational')} mode
 */
export function setBundleStorageMode(mode) {
  if (mode === 'object' || mode === 'relational') {
    _bundleStorageMode = mode;
  }
}

/**
 * Initializes the active bundle storage mode from the persisted user preference
 * in `localStorage`. Safe to call in non-browser contexts (no-op if localStorage
 * is unavailable). Invalid/missing values leave the default (`'object'`) intact.
 * @returns {('object'|'relational')} The resolved active mode.
 */
export function initBundleStorageModeFromStorage() {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(BUNDLE_STORAGE_PREF_KEY);
      if (saved === 'object' || saved === 'relational') {
        _bundleStorageMode = saved;
      }
    }
  } catch (_e) {
    /* localStorage may be unavailable (private mode, SSR, tests) — keep default. */
  }
  return _bundleStorageMode;
}

/**
 * Resolves the effective bundle storage mode for a single relation. A relation may override the
 * global preference via `rel_options.composite_storage_mode`. When the override is absent or set to
 * the sentinel `'default'`, the active global mode is used.
 * @param {Object} [relOptions] - A relation's `rel_options` object.
 * @returns {('object'|'relational')} The effective storage mode for that relation.
 */
export function resolveBundleStorageMode(relOptions) {
  const override = relOptions && relOptions.composite_storage_mode;
  if (override === 'object' || override === 'relational') return override;
  return _bundleStorageMode;
}

/**
 * Flattens a uniform bundle object into a flat map of dot-path keys.
 * Nested bundle members (plain objects) recurse; arrays and scalars are leaves.
 * @param {Object} value - Uniform bundle object `{member: value, ...}`
 * @param {string} [prefix] - Key prefix for recursion
 * @param {Object} [out] - Accumulator
 * @returns {Object} Flat map `{ 'a.b': value, ... }`
 */
export function flattenBundle(value, prefix, out) {
  const result = out || {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    if (prefix) result[prefix] = value;
    return result;
  }
  Object.keys(value).forEach((key) => {
    const child = value[key];
    const path = prefix ? prefix + SEP + key : key;
    if (child && typeof child === 'object' && !Array.isArray(child)) {
      flattenBundle(child, path, result);
    } else {
      result[path] = child;
    }
  });
  return result;
}

/**
 * Reconstructs a uniform bundle object from a flat map of dot-path keys.
 * Inverse of {@link flattenBundle}.
 * @param {Object} flat - Flat map `{ 'a.b': value, ... }`
 * @returns {Object} Uniform nested object
 */
export function nestBundle(flat) {
  const result = {};
  if (!flat || typeof flat !== 'object') return result;
  Object.keys(flat).forEach((path) => {
    const segs = path.split(SEP);
    let cursor = result;
    for (let i = 0; i < segs.length - 1; i++) {
      const seg = segs[i];
      if (!cursor[seg] || typeof cursor[seg] !== 'object' || Array.isArray(cursor[seg])) {
        cursor[seg] = {};
      }
      cursor = cursor[seg];
    }
    cursor[segs[segs.length - 1]] = flat[path];
  });
  return result;
}

/**
 * Converts an in-memory uniform bundle value into its storage representation according to the
 * active mode. UI/render code never calls this — only the persistence frontier does.
 * @param {Object} value - Uniform bundle object
 * @param {('object'|'relational')} [mode] - Override mode (defaults to active mode)
 * @returns {Object} Storage representation (nested object or flat map)
 */
export function bundleToStorage(value, mode) {
  const m = mode || _bundleStorageMode;
  if (m === 'relational') return flattenBundle(value);
  return value;
}

/**
 * Converts a stored bundle representation back into the uniform in-memory object.
 * Inverse of {@link bundleToStorage}.
 * @param {Object} stored - Storage representation
 * @param {('object'|'relational')} [mode] - Override mode (defaults to active mode)
 * @returns {Object} Uniform bundle object
 */
export function bundleFromStorage(stored, mode) {
  const m = mode || _bundleStorageMode;
  if (m === 'relational') return nestBundle(stored);
  return stored;
}

/** @returns {boolean} True if a column att definition is a bundle kind. */
function isBundleAtt(att) {
  if (!att || typeof att !== 'object') return false;
  const ak = att.attribute_kind;
  if (Array.isArray(ak)) return ak.indexOf('bundle') !== -1;
  return ak === 'bundle' || att.kind === 'bundle';
}

/**
 * Applies the active bundle storage mode to a relation output object in-place. This is the single
 * persistence frontier: it converts every bundle cell from the uniform in-memory object to the
 * configured storage shape. In `'object'` mode it is a no-op, so it is always safe to call.
 * @param {Object} output - A relation output object (`{columns, items}`)
 * @param {('object'|'relational')} [mode] - Override mode (defaults to active mode)
 */
export function applyBundleStorageToOutput(output, mode) {
  const m = mode || _bundleStorageMode;
  if (m !== 'relational') return;
  if (!output || !output.columns || !Array.isArray(output.items)) return;
  const colNames = Object.keys(output.columns);
  const bundleCols = [];
  colNames.forEach((name, idx) => {
    if (isBundleAtt(output.columns[name])) bundleCols.push(idx);
  });
  if (bundleCols.length === 0) return;
  output.items.forEach((row) => {
    if (!Array.isArray(row)) return;
    bundleCols.forEach((ci) => {
      if (row[ci] && typeof row[ci] === 'object' && !Array.isArray(row[ci])) {
        row[ci] = bundleToStorage(row[ci], m);
      }
    });
  });
}

/**
 * Applies the active bundle storage mode to a relation *input* object in-place — the inverse of
 * {@link applyBundleStorageToOutput}. When loading data that was persisted in `'relational'` mode,
 * every bundle cell is a flat dot-path map; this reconstructs the uniform nested object the UI,
 * render layer, and editors expect. In `'object'` mode it is a no-op, so it is always safe to call.
 * @param {Object} input - A relation input object (`{columns, items}`)
 * @param {('object'|'relational')} [mode] - Override mode (defaults to active mode)
 */
export function applyBundleStorageFromInput(input, mode) {
  const m = mode || _bundleStorageMode;
  if (m !== 'relational') return;
  if (!input || !input.columns || !Array.isArray(input.items)) return;
  const colNames = Object.keys(input.columns);
  const bundleCols = [];
  colNames.forEach((name, idx) => {
    if (isBundleAtt(input.columns[name])) bundleCols.push(idx);
  });
  if (bundleCols.length === 0) return;
  input.items.forEach((row) => {
    if (!Array.isArray(row)) return;
    bundleCols.forEach((ci) => {
      if (row[ci] && typeof row[ci] === 'object' && !Array.isArray(row[ci])) {
        row[ci] = bundleFromStorage(row[ci], m);
      }
    });
  });
}
