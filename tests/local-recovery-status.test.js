/**
 * Unit + DOM tests for local browser recovery status, strict sync status,
 * persistence indicator UI, and separation from manual Guardadas snapshot restores.
 */

import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

import {
  hydrateEntities,
  saveRelation,
  saveManyRelations,
  scheduleSaveRelation,
  clearOfflineData,
  getRelationOfflineStatus,
  getOfflineStoreSummary,
  subscribeOfflineStatus,
  _resetOfflineStoreForTests,
} from '../client/src/data/offline-store.js';

import {
  recomputeRelation,
  applyAcks,
  setSyncError,
  getRelationSyncStatus,
  clearAllSyncState,
} from '../client/src/data/sync-pending.js';

import {
  computeRelationPersistenceModel,
  renderRelationPersistenceIndicator,
  initRelationPersistenceIndicator,
} from '../client/src/ui/relation-persistence-indicator.js';

import {
  createSavedSnapshotMulti,
  restoreSavedSnapshot,
  setSavedDeps,
} from '../client/src/views/saved.js';

// ─── Minimal in-memory IndexedDB fake ────────────────────────────────────────
function createFakeIndexedDB({ failOpen = false, failPut = false, initialRows = [] } = {}) {
  const rows = new Map();
  for (const r of initialRows) {
    rows.set(r.name, structuredClone(r));
  }
  const openedDbs = [];

  const api = {
    _rows: rows,
    _openedDbs: openedDbs,
    _failPut: failPut,
    open(name, version) {
      openedDbs.push({ name, version });
      const req = {};
      queueMicrotask(() => {
        if (failOpen) {
          req.error = new Error('IDB open blocked');
          req.onerror?.();
          return;
        }
        const db = {
          objectStoreNames: { contains: (s) => s === 'relations' },
          createObjectStore() {},
          transaction(storeName, mode) {
            assert.equal(storeName, 'relations');
            const tx = {};
            const store = {
              getAll() {
                const r = { onsuccess: null, onerror: null, result: undefined };
                queueMicrotask(() => {
                  r.result = Array.from(rows.values()).map((x) => structuredClone(x));
                  r.onsuccess?.();
                  tx.oncomplete?.();
                });
                return r;
              },
              count() {
                const r = { onsuccess: null, onerror: null, result: undefined };
                queueMicrotask(() => {
                  r.result = rows.size;
                  r.onsuccess?.();
                  tx.oncomplete?.();
                });
                return r;
              },
              put(record) {
                const r = { onsuccess: null, onerror: null, result: undefined };
                queueMicrotask(() => {
                  if (api._failPut) {
                    const err = new Error('QuotaExceededError');
                    r.error = err;
                    tx.error = err;
                    r.onerror?.();
                    tx.onerror?.();
                    return;
                  }
                  rows.set(record.name, structuredClone(record));
                  r.result = record.name;
                  r.onsuccess?.();
                  tx.oncomplete?.();
                });
                return r;
              },
              clear() {
                const r = { onsuccess: null, onerror: null, result: undefined };
                queueMicrotask(() => {
                  rows.clear();
                  r.result = undefined;
                  r.onsuccess?.();
                  tx.oncomplete?.();
                });
                return r;
              },
            };
            tx.objectStore = (s) => {
              assert.equal(s, 'relations');
              return store;
            };
            return tx;
          },
        };
        req.result = db;
        req.onsuccess?.();
      });
      return req;
    },
  };
  return api;
}

function installLocalStorage() {
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); },
  };
  return map;
}

function makeProductRelation(items = []) {
  return {
    pot: 'relation',
    name: 'all_product',
    title: { pt: 'Todos os Produtos', en: 'All Products' },
    columns: { ID: 'id', Name: 'string' },
    rel_options: {},
    items,
  };
}

function makeState(rel) {
  return {
    uid: 'rel_test_1',
    relation: rel,
    columnNames: Object.keys(rel.columns),
    columnTypes: Object.values(rel.columns),
    rel_options: rel.rel_options || {},
  };
}

const origIndexedDB = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origLocalStorage = globalThis.localStorage;

function setIndexedDB(value) {
  Object.defineProperty(globalThis, 'indexedDB', {
    value,
    configurable: true,
    writable: true,
  });
}

async function setupDomWithTranslations() {
  const dom = new JSDOM('<!doctype html><html><head></head><body><h2 id="relation-title-h2">Todos os Produtos</h2><div class="relation-main-instance"></div></body></html>');
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  // Load real translation dictionary onto this window.
  await import(`../client/src/relation-translations.js?cachebust=${Date.now()}_${Math.random()}`);
  dom.window.currentLang = 'pt';
  return dom;
}

beforeEach(() => {
  _resetOfflineStoreForTests();
  installLocalStorage();
  clearAllSyncState();
});

afterEach(() => {
  _resetOfflineStoreForTests();
  if (origIndexedDB) {
    Object.defineProperty(globalThis, 'indexedDB', origIndexedDB);
  } else {
    delete globalThis.indexedDB;
  }
  globalThis.window = origWindow;
  globalThis.document = origDocument;
  globalThis.localStorage = origLocalStorage;
});

test('offline-store: hydrateEntities records recovered relations with savedAt, keeps priority and DB keys unchanged', async () => {
  const savedAt = Date.UTC(2026, 11, 22, 10, 30, 0);
  const localData = makeProductRelation([[-1, 'P1'], [-2, 'P2']]);
  const fakeIdb = createFakeIndexedDB({
    initialRows: [{ name: 'all_product', data: localData, savedAt }],
  });
  setIndexedDB(fakeIdb);

  const registry = {
    all_product: makeProductRelation([]),
    product_category: { pot: 'relation', name: 'product_category', columns: { ID: 'id' }, items: [[1]] },
  };

  const events = [];
  const unsub = subscribeOfflineStatus((e) => events.push(e));
  const applied = await hydrateEntities(registry);
  unsub();

  assert.equal(applied, 1);
  assert.equal(fakeIdb._openedDbs[0].name, 'relbuilder_offline');
  assert.equal(fakeIdb._openedDbs[0].version, 1);
  // Local data overrides bundled catalog.
  assert.equal(registry.all_product.items.length, 2);

  const prodStatus = getRelationOfflineStatus('all_product');
  assert.equal(prodStatus.recoveredFromLocal, true);
  assert.equal(prodStatus.savedAt, savedAt);
  assert.equal(prodStatus.sessionOnly, false);

  const catStatus = getRelationOfflineStatus('product_category');
  assert.equal(catStatus.recoveredFromLocal, false);
  assert.equal(catStatus.savedAt, null);
  assert.equal(catStatus.sessionOnly, false);
  assert.ok(events.some((e) => e.type === 'hydrated' && e.applied === 1));
});

test('offline-store: saveRelation updates savedAt without marking non-recovered relations as recovered, and flags failures', async () => {
  const fakeIdb = createFakeIndexedDB();
  setIndexedDB(fakeIdb);

  const rel = makeProductRelation([[-1, 'P1']]);
  const ok = await saveRelation('all_product', rel);
  assert.equal(ok, true);

  const statusAfterSave = getRelationOfflineStatus('all_product');
  assert.equal(statusAfterSave.recoveredFromLocal, false);
  assert.equal(typeof statusAfterSave.savedAt, 'number');
  assert.equal(statusAfterSave.sessionOnly, false);

  // Simulate write failure (e.g. quota exceeded)
  fakeIdb._failPut = true;
  const failed = await saveRelation('all_product', rel);
  assert.equal(failed, false);

  const statusAfterFail = getRelationOfflineStatus('all_product');
  assert.equal(statusAfterFail.persistenceFailed, true);
  assert.equal(statusAfterFail.sessionOnly, true);

  // In-memory data untouched
  assert.equal(rel.items.length, 1);

  // Clear resets metadata when IDB recovers
  fakeIdb._failPut = false;
  await clearOfflineData();
  const statusAfterClear = getRelationOfflineStatus('all_product');
  assert.equal(statusAfterClear.recoveredFromLocal, false);
  assert.equal(statusAfterClear.savedAt, null);
  assert.equal(statusAfterClear.sessionOnly, false);
});

test('offline-store: unavailable IndexedDB signals sessionOnly without erasing memory', async () => {
  setIndexedDB(undefined);

  const rel = makeProductRelation([[-1, 'P1']]);
  const registry = { all_product: rel };
  const applied = await hydrateEntities(registry);
  assert.equal(applied, 0);
  assert.equal(registry.all_product.items.length, 1);

  const status = getRelationOfflineStatus('all_product');
  assert.equal(status.available, false);
  assert.equal(status.sessionOnly, true);
  assert.equal(status.recoveredFromLocal, false);

  // scheduleSaveRelation also flags sessionOnly cleanly without throwing
  scheduleSaveRelation('all_product', rel);
  assert.equal(getOfflineStoreSummary().persistenceUnavailable, true);
});

test('sync-pending: IDB write never marks synced; pending requires queued ops; synced requires server acks', async () => {
  const fakeIdb = createFakeIndexedDB();
  setIndexedDB(fakeIdb);

  const rel = makeProductRelation([]);
  const st = makeState(rel);

  // Initial empty state: unsynced, not pending
  recomputeRelation(st);
  let syncStatus = getRelationSyncStatus(st);
  assert.equal(syncStatus.status, 'unsynced');
  assert.equal(syncStatus.pendingCount, 0);

  // Writing to IndexedDB must NEVER mark synced
  await saveRelation('all_product', rel);
  syncStatus = getRelationSyncStatus(st);
  assert.equal(syncStatus.status, 'unsynced');

  // Add a local row -> pending
  rel.items.push([-1, 'Produto 1']);
  recomputeRelation(st);
  syncStatus = getRelationSyncStatus(st);
  assert.equal(syncStatus.status, 'pending');
  assert.equal(syncStatus.pendingCount, 1);

  // Saving to IndexedDB with pending row still stays pending, never synced
  await saveRelation('all_product', rel);
  syncStatus = getRelationSyncStatus(st);
  assert.equal(syncStatus.status, 'pending');

  // Empty acks do not falsely mark synced
  applyAcks('all_product', st, { created: [], updated: [], deleted: [] }, [], []);
  syncStatus = getRelationSyncStatus(st);
  assert.equal(syncStatus.status, 'pending');

  // Real server ack confirms creation -> synced
  applyAcks('all_product', st, { created: [{ localId: -1, serverId: 101, status: 'ok' }], updated: [], deleted: [] }, [], []);
  syncStatus = getRelationSyncStatus(st);
  assert.equal(syncStatus.status, 'synced');
  assert.equal(syncStatus.pendingCount, 0);
  assert.ok(syncStatus.lastSyncedAt);

  // Subsequent local edit returns status to pending
  rel.items.push([-2, 'Produto 2']);
  recomputeRelation(st);
  syncStatus = getRelationSyncStatus(st);
  assert.equal(syncStatus.status, 'pending');
  assert.equal(syncStatus.pendingCount, 1);

  // Sync error prevents showing synced even if queue were empty
  rel.items.pop();
  recomputeRelation(st);
  setSyncError('all_product', 'Network error');
  syncStatus = getRelationSyncStatus(st);
  assert.equal(syncStatus.status, 'unsynced');
});

test('persistence indicator DOM: renders exact pt labels, dates, reacts to state & language changes', async () => {
  const dom = await setupDomWithTranslations();
  const savedAt = Date.UTC(2026, 11, 22, 14, 15, 0);
  const fakeIdb = createFakeIndexedDB({
    initialRows: [{ name: 'all_product', data: makeProductRelation([[-1, 'P1']]), savedAt }],
  });
  setIndexedDB(fakeIdb);

  const registry = { all_product: makeProductRelation([]) };
  await hydrateEntities(registry);

  const st = makeState(registry.all_product);
  recomputeRelation(st);

  const cleanup = initRelationPersistenceIndicator(() => st, { doc: dom.window.document, win: dom.window });

  const indicator = dom.window.document.getElementById('relation-persistence-status');
  assert.ok(indicator, 'indicator element should be inserted next to relation header');
  assert.equal(indicator.hidden, false);
  assert.equal(indicator.dataset.origin, 'local-recovered');
  assert.equal(indicator.dataset.sync, 'pending');

  const recoveredPill = indicator.querySelector('[data-testid="persistence-badge-local-recovered"]');
  const pendingPill = indicator.querySelector('[data-testid="persistence-badge-pending"]');
  const syncedPill = indicator.querySelector('[data-testid="persistence-badge-synced"]');
  const sessionPill = indicator.querySelector('[data-testid="persistence-badge-session-only"]');

  assert.ok(recoveredPill.textContent.includes('Dados locais recuperados neste navegador'));
  assert.ok(recoveredPill.textContent.includes('2026') || recoveredPill.textContent.includes('26'), 'formatted date should be shown');
  assert.equal(pendingPill.textContent, 'Alterações pendentes');
  assert.equal(syncedPill, null);
  assert.equal(sessionPill, null);

  // Server ack -> switches from Alterações pendentes to Sincronizado
  applyAcks('all_product', st, { created: [{ localId: -1, serverId: 501, status: 'ok' }], updated: [], deleted: [] }, [], []);
  assert.equal(indicator.dataset.sync, 'synced');
  assert.equal(indicator.querySelector('[data-testid="persistence-badge-pending"]'), null);
  assert.equal(indicator.querySelector('[data-testid="persistence-badge-synced"]').textContent, 'Sincronizado');

  // Switch language to English and dispatch languageChanged
  dom.window.currentLang = 'en';
  dom.window.dispatchEvent(new dom.window.Event('languageChanged'));
  assert.ok(indicator.querySelector('[data-testid="persistence-badge-local-recovered"]').textContent.includes('Local data recovered in this browser'));
  assert.equal(indicator.querySelector('[data-testid="persistence-badge-synced"]').textContent, 'Synchronized');

  // Switch back to pt and simulate save failure -> Apenas nesta sessão
  dom.window.currentLang = 'pt';
  dom.window.dispatchEvent(new dom.window.Event('languageChanged'));
  fakeIdb._failPut = true;
  await saveRelation('all_product', st.relation);
  assert.equal(indicator.dataset.origin, 'session-only');
  assert.equal(indicator.querySelector('[data-testid="persistence-badge-session-only"]').textContent, 'Apenas nesta sessão');

  cleanup();
});

test('Guardadas manual snapshot restore stays separate from automatic browser recovery', async () => {
  const dom = await setupDomWithTranslations();
  const fakeIdb = createFakeIndexedDB();
  setIndexedDB(fakeIdb);

  const rel = makeProductRelation([[1, 'Original']]);
  rel.saved = [];
  const mainContainer = dom.window.document.querySelector('.relation-main-instance');
  const viewTabs = dom.window.document.createElement('div');
  viewTabs.className = 'view-tabs';
  mainContainer.appendChild(viewTabs);

  const st = {
    ...makeState(rel),
    container: mainContainer,
    rel_options: { uiState: {} },
  };
  setSavedDeps({
    showToast() {},
    switchViewForInstance() {},
  });

  // Fresh relation: not recovered from IndexedDB
  await hydrateEntities({ all_product: rel });
  renderRelationPersistenceIndicator(st, { doc: dom.window.document });
  const indicator = dom.window.document.getElementById('relation-persistence-status');
  assert.equal(indicator.hidden, true);
  assert.equal(indicator.querySelector('[data-testid="persistence-badge-local-recovered"]'), null);

  // Manual snapshot restore from Guardadas
  const snapData = createSavedSnapshotMulti(st, { records: true });
  rel.items = [[1, 'Alterado']];
  const snapshotEntry = {
    name: 'Versão de Ensaio',
    type: 'records',
    includes: { records: true },
    datetime: '2026-12-22T12:00:00.000Z',
    data: JSON.stringify(snapData),
  };
  rel.saved.push(snapshotEntry);
  const err = restoreSavedSnapshot(st, snapshotEntry);
  assert.equal(err, null);
  assert.deepEqual(rel.items, [[1, 'Original']]);

  // Guardadas renders its own distinct manual-restore banner
  const manualBanner = mainContainer.querySelector('[data-testid="saved-manual-restore-banner"]');
  assert.ok(manualBanner, 'Guardadas manual restore banner must appear');
  assert.equal(manualBanner.dataset.restoreSource, 'saved-snapshot');
  assert.ok(manualBanner.textContent.includes('Fotografia restaurada manualmente de Guardadas: Versão de Ensaio'));

  // Automatic browser recovery label MUST NOT be set by Guardadas restore
  assert.equal(getRelationOfflineStatus('all_product').recoveredFromLocal, false);
  const model = computeRelationPersistenceModel(st);
  assert.equal(model.origin, 'catalog');
  assert.equal(model.badges.some((b) => b.status === 'local-recovered'), false);
});
