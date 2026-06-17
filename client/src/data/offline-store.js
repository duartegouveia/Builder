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

export function isOfflineStoreAvailable() {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  } catch (e) {
    return false;
  }
}

function openDb() {
  if (_dbPromise) return _dbPromise;
  _dbPromise = new Promise((resolve, reject) => {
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
  return runRequest(STORE_RELATIONS, 'readwrite', (store) =>
    store.put({ name, data, savedAt: Date.now() })
  )
    .then(() => true)
    .catch(() => false);
}

const _saveTimers = new Map();
/**
 * Debounced per-relation save. Coalesces rapid edits (e.g. repeated
 * updateJsonOutput flushes) into a single write ~600ms after the last change.
 */
export function scheduleSaveRelation(name, data) {
  if (!name || !isValidRelation(data) || !isOfflineStoreAvailable()) return;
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
  return openDb()
    .then(
      (db) =>
        new Promise((resolve, reject) => {
          let count = 0;
          const tx = db.transaction(STORE_RELATIONS, 'readwrite');
          const store = tx.objectStore(STORE_RELATIONS);
          entries.forEach((e) => {
            if (e && e.name && isValidRelation(e.data)) {
              store.put({ name: e.name, data: e.data, savedAt: Date.now() });
              count += 1;
            }
          });
          tx.oncomplete = () => resolve(count);
          tx.onerror = () => reject(tx.error);
          tx.onabort = () => reject(tx.error);
        })
    )
    .catch(() => 0);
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
    .then(() => true)
    .catch(() => false);
}

/**
 * Hydrate the given entity registry with saved relations, overriding bundled
 * defaults so the user's offline edits win. Returns the number applied.
 */
export function hydrateEntities(registry) {
  if (!registry || typeof registry !== 'object') return Promise.resolve(0);
  return loadAllRelations()
    .then((rows) => {
      let applied = 0;
      rows.forEach((row) => {
        if (row && row.name && isValidRelation(row.data)) {
          registry[row.name] = row.data;
          applied += 1;
        }
      });
      return applied;
    })
    .catch(() => 0);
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
