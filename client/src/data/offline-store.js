/**
 * @module data/offline-store
 * @description IndexedDB-backed local store for offline relation data.
 *
 * Why IndexedDB and not localStorage: localStorage is capped at ~5-10 MB per
 * origin, is string-only and synchronous (blocks the UI). IndexedDB allows far
 * larger quotas (a fraction of free disk), stores structured objects directly
 * and is asynchronous. Browsers may evict IndexedDB under storage pressure, so
 * callers can request persistent storage (and installing the PWA further
 * protects it from eviction).
 *
 * Data model: one object store `relations` keyed by entity `name`, each record
 * `{ name, data, savedAt }` where `data` is the full relation object (structure
 * + items, including the user's edits). Persistence is lazy by default — a
 * relation is saved as it is opened/edited — with an explicit "download all"
 * path (saveManyRelations) for full offline browsing.
 *
 * All operations fail soft: if IndexedDB is unavailable (private mode, blocked,
 * unsupported), reads resolve to empty/null and writes resolve silently, so the
 * app keeps working with its in-memory/bundled data.
 */

const DB_NAME = 'relbuilder_offline';
const DB_VERSION = 1;
const STORE_RELATIONS = 'relations';

let _dbPromise = null;

// In-memory persistence metadata per relation (never persisted or added to IDB keys).
const _recoveredRelations = new Map(); // name -> { savedAt: number | null, recoveredAt: number }
const _savedRelations = new Map();     // name -> { savedAt: number }
const _failedRelations = new Set();    // relation names whose last save failed
let _persistenceUnavailable = false;
const _statusSubscribers = new Set();

function notifyOfflineStatus(detail) {
  _statusSubscribers.forEach((fn) => {
    try { fn(detail); } catch (e) { /* ignore */ }
  });
}

export function subscribeOfflineStatus(fn) {
  if (typeof fn !== 'function') return () => {};
  _statusSubscribers.add(fn);
  return () => _statusSubscribers.delete(fn);
}

export function isOfflineStoreAvailable() {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  } catch (e) {
    return false;
  }
}

export function getRelationOfflineStatus(name) {
  const idbAvailable = isOfflineStoreAvailable();
  const unavailable = !idbAvailable || _persistenceUnavailable;
  const recoveredEntry = name ? _recoveredRelations.get(name) : null;
  const savedEntry = name ? _savedRelations.get(name) : null;
  const failed = unavailable || Boolean(name && _failedRelations.has(name));
  const savedAt = savedEntry
    ? savedEntry.savedAt
    : (recoveredEntry ? recoveredEntry.savedAt : null);
  return {
    name: name || null,
    available: !unavailable,
    recoveredFromLocal: Boolean(recoveredEntry),
    recoveredSavedAt: recoveredEntry ? recoveredEntry.savedAt : null,
    savedAt: Number.isFinite(savedAt) ? savedAt : null,
    persistenceFailed: failed,
    sessionOnly: failed,
  };
}

export function getOfflineStoreSummary() {
  const idbAvailable = isOfflineStoreAvailable();
  const unavailable = !idbAvailable || _persistenceUnavailable;
  return {
    available: !unavailable,
    persistenceUnavailable: unavailable,
    recoveredNames: Array.from(_recoveredRelations.keys()),
    failedNames: Array.from(_failedRelations),
  };
}

function openDb() {
  if (_dbPromise) return _dbPromise;
  const p = new Promise((resolve, reject) => {
    if (!isOfflineStoreAvailable()) {
      reject(new Error('indexeddb-unavailable'));
      return;
    }
    let req;
    try {
      req = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (e) {
      reject(e);
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_RELATIONS)) {
        db.createObjectStore(STORE_RELATIONS, { keyPath: 'name' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('indexeddb-blocked'));
  });
  _dbPromise = p.catch((err) => {
    if (_dbPromise === p) _dbPromise = null;
    throw err;
  });
  return _dbPromise;
}

function runRequest(storeName, mode, fn) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        let result;
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        try {
          const req = fn(store);
          if (req && 'onsuccess' in req) {
            req.onsuccess = () => {
              result = req.result;
            };
            req.onerror = () => reject(req.error);
          }
        } catch (e) {
          reject(e);
          return;
        }
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      })
  );
}

function isValidRelation(data) {
  return !!(data && typeof data === 'object' && data.name && (data.pot === 'relation' || Array.isArray(data.items)));
}

/** Persist a single relation immediately. Fails soft. */
export function saveRelation(name, data) {
  if (!name || !isValidRelation(data)) return Promise.resolve(false);
  if (!isOfflineStoreAvailable()) {
    _persistenceUnavailable = true;
    _failedRelations.add(name);
    notifyOfflineStatus({ type: 'save-failed', name, reason: 'unavailable' });
    return Promise.resolve(false);
  }
  const savedAt = Date.now();
  return runRequest(STORE_RELATIONS, 'readwrite', (store) =>
    store.put({ name, data, savedAt })
  )
    .then(() => {
      _persistenceUnavailable = false;
      _failedRelations.delete(name);
      _savedRelations.set(name, { savedAt });
      notifyOfflineStatus({ type: 'saved', name, savedAt });
      return true;
    })
    .catch(() => {
      _failedRelations.add(name);
      notifyOfflineStatus({ type: 'save-failed', name, reason: 'error' });
      return false;
    });
}

const _saveTimers = new Map();
/**
 * Debounced per-relation save. Coalesces rapid edits (e.g. repeated
 * updateJsonOutput flushes) into a single write ~600ms after the last change.
 */
export function scheduleSaveRelation(name, data) {
  if (!name || !isValidRelation(data)) return;
  if (!isOfflineStoreAvailable()) {
    _persistenceUnavailable = true;
    _failedRelations.add(name);
    notifyOfflineStatus({ type: 'save-failed', name, reason: 'unavailable' });
    return;
  }
  if (_saveTimers.has(name)) clearTimeout(_saveTimers.get(name));
  const timer = setTimeout(() => {
    _saveTimers.delete(name);
    saveRelation(name, data);
  }, 600);
  _saveTimers.set(name, timer);
}

/** Persist many relations in one transaction (used by "download all"). */
export function saveManyRelations(entries) {
  if (!Array.isArray(entries) || entries.length === 0) return Promise.resolve(0);
  if (!isOfflineStoreAvailable()) {
    _persistenceUnavailable = true;
    notifyOfflineStatus({ type: 'save-many-failed', reason: 'unavailable' });
    return Promise.resolve(0);
  }
  const savedAt = Date.now();
  const savedNames = [];
  return openDb()
    .then(
      (db) =>
        new Promise((resolve, reject) => {
          let count = 0;
          const tx = db.transaction(STORE_RELATIONS, 'readwrite');
          const store = tx.objectStore(STORE_RELATIONS);
          entries.forEach((e) => {
            if (e && e.name && isValidRelation(e.data)) {
              store.put({ name: e.name, data: e.data, savedAt });
              savedNames.push(e.name);
              count += 1;
            }
          });
          tx.oncomplete = () => resolve(count);
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        })
    )
    .then((count) => {
      _persistenceUnavailable = false;
      savedNames.forEach((name) => {
        _failedRelations.delete(name);
        _savedRelations.set(name, { savedAt });
      });
      notifyOfflineStatus({ type: 'saved-many', count, savedAt });
      return count;
    })
    .catch(() => {
      if (savedNames.length === 0) _persistenceUnavailable = true;
      savedNames.forEach((name) => _failedRelations.add(name));
      notifyOfflineStatus({ type: 'save-many-failed', reason: 'error' });
      return 0;
    });
}

/** Read all saved relations: [{ name, data, savedAt }]. Fails soft to []. */
export function loadAllRelations() {
  return runRequest(STORE_RELATIONS, 'readonly', (store) => store.getAll())
    .then((rows) => rows || [])
    .catch(() => []);
}

/** Count of saved relations. Fails soft to 0. */
export function getSavedCount() {
  return runRequest(STORE_RELATIONS, 'readonly', (store) => store.count())
    .then((n) => n || 0)
    .catch(() => 0);
}

/** Delete all offline data. Fails soft. */
export function clearOfflineData() {
  return runRequest(STORE_RELATIONS, 'readwrite', (store) => store.clear())
    .then(() => {
      _recoveredRelations.clear();
      _savedRelations.clear();
      _failedRelations.clear();
      notifyOfflineStatus({ type: 'cleared' });
      return true;
    })
    .catch(() => false);
}

/**
 * Hydrate the given entity registry with saved relations, overriding bundled
 * defaults so the user's offline edits win. Returns the number applied.
 */
export function hydrateEntities(registry) {
  if (!registry || typeof registry !== 'object') return Promise.resolve(0);
  if (!isOfflineStoreAvailable()) {
    _persistenceUnavailable = true;
    notifyOfflineStatus({ type: 'hydrate-failed', reason: 'unavailable' });
    return Promise.resolve(0);
  }
  return runRequest(STORE_RELATIONS, 'readonly', (store) => store.getAll())
    .then((rows) => {
      _persistenceUnavailable = false;
      let applied = 0;
      const recoveredAt = Date.now();
      (rows || []).forEach((row) => {
        if (row && row.name && isValidRelation(row.data)) {
          registry[row.name] = row.data;
          const savedAt = Number.isFinite(row.savedAt) ? row.savedAt : null;
          _recoveredRelations.set(row.name, { savedAt, recoveredAt });
          if (savedAt !== null) {
            _savedRelations.set(row.name, { savedAt });
          }
          _failedRelations.delete(row.name);
          applied += 1;
        }
      });
      notifyOfflineStatus({ type: 'hydrated', applied });
      return applied;
    })
    .catch(() => {
      _persistenceUnavailable = true;
      notifyOfflineStatus({ type: 'hydrate-failed', reason: 'error' });
      return 0;
    });
}

/**
 * Test-only reset for in-memory offline-store state and timers.
 */
export function _resetOfflineStoreForTests() {
  _dbPromise = null;
  _saveTimers.forEach((timer) => clearTimeout(timer));
  _saveTimers.clear();
  _recoveredRelations.clear();
  _savedRelations.clear();
  _failedRelations.clear();
  _persistenceUnavailable = false;
  _statusSubscribers.clear();
}

/**
 * Ask the browser to keep our storage from being evicted under pressure.
 * Best-effort; resolves to whether persistence is granted.
 */
export function requestPersistentStorage() {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      return navigator.storage.persist().catch(() => false);
    }
  } catch (e) {
    /* ignore */
  }
  return Promise.resolve(false);
}
