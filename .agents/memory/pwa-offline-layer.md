---
name: PWA & offline layer
description: How the Relation Builder's installable PWA, IndexedDB offline data, and first-paint code-splitting fit together.
---

# PWA & offline layer

Keep classic browser scripts available before module execution in production.
**Why:** Vite dev serves source files that its build skips. A successful HTML health check previously masked a missing translation runtime and a stuck table.
**How to apply:** For new non-module script tags, verify JavaScript MIME types and rendered content against the compiled site, not just the preview.

Three cooperating but independent concerns; keep them decoupled.

## Service worker (code/offline caching)
- `client/public/sw.js` registered by `client/src/pwa.js` (an IIFE module loaded via `<script type="module" src="/src/pwa.js">` in EVERY `client/*.html`).
- Strategy: **cache-first** for content-hashed `/assets/`, `/icons/`, manifest (immutable URLs); **network-first w/ cache fallback** for HTML + dev `/src` so online always gets fresh code and HMR keeps working. Cross-origin GET (fonts) cache-first.
- `public/` is `client/public/` → copied to dist root with stable names, so `/sw.js`, `/manifest.webmanifest`, `/icons/*` are reachable at origin root. Bump `CACHE_VERSION` to invalidate.
- **Why network-first for HTML/src:** registering the SW in the Replit dev preview is fine precisely because online users never get stale code.

## Offline data (IndexedDB) — `client/src/data/offline-store.js`
- Object store `relations` keyed by entity `name`; record `{name, data, savedAt}`. **Fail-soft**: every op resolves empty/false when `indexedDB` is undefined (so node tests and private mode just no-op — this is why adding the import to relation-builder.js/app-init.js didn't break the 2206-test suite).
- Lazy by default: persisted on open (`loadRelationFromEntity`) and on the central mutation flush (`updateJsonOutput` in relation-builder.js, where `all_entities[name] = st.relation`), via debounced `scheduleSaveRelation`.
- Startup hydration: `init()` calls `hydrateEntities(all_entities)` and gates the FIRST default-relation load inside its `.finally()` — saved edits override bundled defaults without a flash. The rest of init stays synchronous (only the first render waits on the IDB read).
- "Download all data (offline)" Administration menu item (`menu-download-all-offline`) → `downloadAllOfflineData()` dynamic-imports schema-registry so the snapshot includes the lazy Schema.org entities, then `saveManyRelations` + `requestPersistentStorage`.
- **Deliberate scope:** sync pending-diff baseline stays in `localStorage` (`relbuilder_sync_v1`); only the data copy moved to IDB. Sync remains manual-only (Sincronizar panel) — no auto-sync was added.

## First-paint code-splitting
- **Biggest safe win:** `client/src/cdm/cdm-i18n.js` (~1.5MB incl. cdm-i18n-common) is ONLY used by `applyCdmI18n` in `cdm-menu.js`, which only runs on a CDM-entity click — NOT during menu build. Made `applyCdmI18n` async + `await import(...)`; entry chunk 3.7MB→2.5MB (gzip 814→580kB).
- **Second win — `cdm/cdm-entities.js` (~386KB):** had 3 static importers — relation-builder.js (DEAD/unused → removed), app-init.js (the `ALL_CDM_ENTITIES.forEach` registration), cdm-menu.js (`CDM_ENTITY_REGISTRY`, used only in the click handler). All 3 now dynamic-import: the menu click handler `import()`s the registry on demand; app-init registers the entities in a `requestIdleCallback` (setTimeout fallback) AFTER first paint; `downloadAllOfflineData` also `await import()`s them so the snapshot stays complete even before the idle registration runs. The CDM **menu bar** is built from a static `menuMapping` (no registry), so it stays eager. Entry chunk 2.5MB→2.1MB (gzip 580→540kB).
- **Why deferring CDM registration is safe:** the default first-paint relation never references CDM entities (they're only for cross-references + download-all), so registering them off the critical path doesn't affect initial render. In the menu click handler the matched `entityKey` is stable across the async `import()` because the loop `break`s immediately after starting it.
- **Why NOT the view modules:** cards/spreadsheet/structure/pivot/correlation/etc. are dispatched synchronously by `switchView` (view-render.js) and `switchViewForInstance`, and 6 test files assert synchronously right after switching. Deferring them requires an async switch flow + rewriting those tests — higher risk, intentionally left out (follow-up).
