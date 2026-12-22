# replit.md

## Overview
This project is a multi-tool web application providing scientific computing and input utilities. It offers advanced data management, scientific calculations, and specialized text input tools such as a Unicode Virtual Keyboard, an advanced Relation Builder for managing relational data, an Error Propagator for uncertainty analysis, and a Logic Builder for visual expression construction. The primary goal is to deliver robust, high-performance web tools for scientific computing and data management.

## User Preferences
Preferred communication style: Simple, everyday language.
- No TypeScript - plain JavaScript only
- No React or frontend frameworks - vanilla JS with DOM manipulation
- No Tailwind CSS - standard CSS only

## System Architecture

### Core Architecture
The application uses a vanilla HTML, JavaScript, and CSS frontend, bundled with Vite. It's a multi-page application with dedicated HTML files for each major tool. State is managed using plain JavaScript objects and render functions. The backend is a Node.js and Express.js RESTful API server, designed for future PostgreSQL integration with Drizzle ORM, currently using an in-memory storage solution.

### UI/UX and Theming
The application supports light and dark modes (Catppuccin-inspired) with persistence via `localStorage`. It features internationalization (i18n) for six languages with a robust translation system and fallback, and a UTC timezone selector. All user preferences (language, timezone, theme, visual style, font scale, decimal/thousands separators, color wheel) are accessible via a modal Preferences dialog. The CSS architecture is modular, leveraging centralized design tokens for colors, typography, spacing, and other visual properties, including a 5-color palette system and semantic role mapping.

### JavaScript Module Architecture
The JavaScript architecture is highly modular, with core modules for constants, state, utilities, color harmony, logging, validation, RBAC, math analysis, hierarchy management, and data management including export, import, parsers (CSV/JSON/XML/HTML/ExcelXML), and schema serialization. View modules handle pivot tables, correlation, clustering, matrix views, AI integration, and card rendering. UI modules provide color wheel, charts, menu engine, theme manager, advanced search, and lesson panels. Kind modules cover specialized data types like expressions, GUID, ULID, and RegExp. Schema.org modules provide comprehensive definitions for 916 entities, including hierarchy, i18n, and a central registry. Heavy modules like Schema.org entities and Virtual Keyboard dictionaries are lazy-loaded to improve mobile startup performance.

### Key Features
-   **Relation Builder**: An advanced data table interface with pagination, sorting, filtering, conditional formatting, grouping, nested relations, AI assistant, various data types, uniqueness constraints, derived columns, and multiple views (Table, Cards, Agenda, Pivot, Analysis, AI, Saved). It includes Role-Based Access Control (RBAC).
-   **Guided Tutorial System ("Aulas")**: An interactive lesson system with three difficulty levels, hierarchical lesson display, scoring, action completion tracking, and a demo mode with an animated phantom cursor.
-   **Virtual Keyboard**: Comprehensive Unicode character input with hierarchical browsing, transliteration, autocomplete, and mobile responsiveness.
-   **Agenda Calendar**: A comprehensive calendar interface with five view modes (year-grid, year-rows, month, week, day), dual-layer day cells, drill-down navigation, current date highlighting, and multi-calendar support for 12 calendar systems.
-   **CDM Menu**: A horizontal menu bar providing access to 43 Microsoft CDM applicationCommon entities, each represented as a loadable Relation Builder relation with fully typed and i18n-enabled columns.
-   **Touch-Friendly Tooltip System**: Global accessibility for touch devices, displaying custom tooltips on long-press.
-   **Sincronizar (Sync)**: A header button (next to the preferences gear) opens an accordion panel listing every pending record-level operation (create/update/delete) and DataPot op (`set`, `belief`, `justified`, `accept`, `reject`, `confirm`, `refute`) per relation. A badge shows the total pending count. Per-relation and global "Sincronizar" actions POST batched ops to an isolated `/api/sync` server module (`server/sync/`) that mirrors the DataPot op-log shape in memory. Pending state is computed by diffing each open relation against the last successful-sync snapshot persisted in `localStorage` (`relbuilder_sync_v1`).

## Camada Epistémica DataPot (direção escolhida)
- **Direção fixada**: integrar o DataPot nos atributos das Relations como uma **camada epistémica completa** — temporal (`btime`/`atime`), objective, subjective (atores saying/believing/knowing), atos sociais (`accept`/`reject` com `approval_threshold`), atos autónomos (`confirm`/`refute`), fuzzy belief (`truth`/`falsehood`) e justificação em árvore (`justified`), com timeline por atributo e sincronização in-memory ↔ servidor por troca de ids negativos. Cada par (registo, atributo com flag `datapot_*` ativa) é conceptualmente um datapot; um op-log por relation é a fonte de verdade e `items` torna-se uma projeção do log.
- **Plano-mestre**: `docs/datapot-epistemic-layer-master-plan.md` — fixa o modelo, a arquitetura e a sequência. Não é implementado de uma vez; está fatiado em 13 tarefas independentes (modelo em memória → `set` → time_blocks → subjective/sociais → `confirm`/`refute` → `belief` → `justified` → UI new/edit → UI view → pendências sociais → timeline → sincronização → i18n/docs).
- **Plano substituído**: a redução *set-only* em `docs/relations-set-only-datapot-plan.md` (Relations como DataPots só `set`, sem `btime` nem subjectividade) **não** é a direção pretendida e fica **superseded** por este plano-mestre.

### Ferramentas epistémicas (UI) e i18n
A camada epistémica DataPot expõe quatro superfícies de UI, todas agora totalmente traduzidas nos seis idiomas suportados (pt, en, es, fr, it, de):
- **Painel partilhado / carets por atributo** (`client/src/ui/datapot-panel.js`): controlos de `btime` (momento/intervalo, desde/até, ±∞), atores (`saying`/`believing`/`knowing`), `actor` registador e `approval_threshold`, mais o histórico epistémico em modo de visualização (validade, decisões, crenças `truth`/`falsehood` e árvore de justificações).
- **Timeline por atributo** (`client/src/ui/datapot-timeline.js`): zoom, pan, ajuste e viagem no tempo (`atime`) sobre os `time_blocks`.
- **Caixa de pendências sociais** (`client/src/ui/datapot-inbox.js`): inbox por relation com `accept`/`reject`, contagem de decisões contra o limiar, e formulários inline de crença e justificação.
- **Painel Sincronizar** (`client/src/ui/sync-panel.js`): lista de operações pendentes (registos + ops DataPot) por relation.
As chaves vivem em `client/src/relation-translations.js` sob os prefixos `relation.datapot.*` (incluindo `relation.datapot.timeline.*`) e `relation.sync.*`. Chaves dinâmicas seguem o padrão sufixo-por-valor: `validity_{valid|invalid|pending}`, `decision_{accepted|rejected|pending}` e `stance_{confirm|refute}`. Os módulos de UI continuam a passar um fallback pt/en a `t()`/`tt()`, pelo que qualquer chave em falta degrada de forma graciosa.

## Camada de Actionpots (assenta sobre os DataPots)
Um **actionpot** é uma forma evoluída de função: onde uma função clássica corre já com esforço máximo e devolve um único resultado, um actionpot é configurado como **classe** que descreve uma funcionalidade pretendida. O motor é um módulo próprio só-em-memória (`client/src/data/actionpot.js`) que **assenta por cima da camada DataPot** (reutiliza op-log, ids negativos, `setOp`, `getTimeBlocks`) **sem a duplicar**. Não há UI nem i18n nesta versão — apenas motor interno + API JS.
- **Definição (classe)**: nome, descrição, especificação de parâmetros (com quais são mínimos/obrigatórios para arrancar), modo de execução por omissão e histórico de durações (base do modo `scheduled`).
- **Estratégias (strategy pattern)**: várias implementações versionadas por actionpot, com paradigma/linguagem/pseudocódigo; `(id + version)` único. Só estratégias `js` correm de facto; `pseudocode`/`generated` guardam texto e nunca executam. Geração por IA é **generate-only** (pseudocódigo → IA → variante guardada, não executada).
- **Instâncias com máquina de estados**: `created → collecting_params → ready → running → done` (+ `pooled`/`deferred` para at_will/scheduled, e `cancelled`). Parâmetros passam-se de uma vez ou **incrementalmente**; a transição para `ready` é automática quando os mínimos ficam satisfeitos.
- **Modos de execução**: eager (arranca já), lazy (corre só quando o resultado é pedido via `demandResult`), at-will (pool com prioridades, drenada por `serviceScheduler` sob folga) e scheduled (lazy→eager quando a espera atinge média + 2×desvio-padrão do histórico). O tempo é lido por um **relógio injetável** (`registry.clock`) e avançado por um tick simulável (`serviceScheduler`).
- **Resultados por subscrição**: a estratégia produz 0..N resultados via `ctx.emit(value, {error})` (precisão crescente). Subscritores recebem por critério (`count` / `errorMargin`) e os **tardios** (mesmo após `done`) recebem o backlog por replay.
- **Datasets temporais**: uma instância liga datasets só-de-leitura com referência temporal (`atime` viaja no tempo, `btime` é o instante de validade), lidos via op-log dos DataPots (`ctx.dataset` / `ctx.readDataset`).
- **Efeitos simulados + accept + undo**: a execução **não muta** dados; declara efeitos (`ctx.effect`). Só ao **aceitar** (`acceptEffects`) é que viram operações `set` no op-log dos DataPots com o `btime` de execução. O **undo** (`undoEffect`) é um novo `set` com o valor anterior no mesmo `btime` (não é rollback transacional).
- **Plano-mestre e API JS**: `docs/actionpot-engine-master-plan.md` fixa o modelo, a arquitetura, a sequência de fatias e documenta a **API JS** completa do motor. Testes de integração ponta-a-ponta em `tests/actionpot-integration.test.js`; testes unitários por fatia em `tests/actionpot-*.test.js`.

## PWA & Offline
The Relation Builder is an installable Progressive Web App with offline support.
- **App shell / code caching**: `client/public/manifest.webmanifest` + `client/public/sw.js` (registered by `client/src/pwa.js`, loaded on every page). The service worker is cache-first for content-hashed `/assets/`, icons and the manifest (immutable), and network-first with cache fallback for HTML and dev `/src` modules so online users always get fresh code while offline users get the last-cached version. Bumping `CACHE_VERSION` in `sw.js` drops old caches on activate. Icons live in `client/public/icons/`.
- **Install button**: `#pwa-install-btn` in the Relation Builder header is hidden until the browser fires `beforeinstallprompt`; clicking it triggers the native install prompt (handled in `pwa.js`).
- **Offline data (IndexedDB)**: `client/src/data/offline-store.js` is a fail-soft IndexedDB wrapper (object store `relations` keyed by entity name). Persistence is **lazy by default** — a relation is saved as it is opened (`loadRelationFromEntity`) or edited (the `updateJsonOutput` flush in `relation-builder.js`), debounced. On startup `init()` hydrates `all_entities` from IndexedDB before the first render, so the user's offline edits win over bundled defaults. The Administration menu has a **"Download all data (offline)"** item that snapshots every entity (bundled + CDM + epistemic + lazily-loaded Schema.org) into IndexedDB and requests persistent storage for full offline browsing.
- **Manual-only sync**: there is no auto-sync. Server sync stays exactly as before — user-initiated via the Sincronizar panel. The IndexedDB copy is local persistence only and never triggers a network call. (The sync pending-diff baseline remains in `localStorage` under `relbuilder_sync_v1`.)
- **First-paint code-splitting**: the ~1.5MB CDM i18n table (`client/src/cdm/cdm-i18n.js`) is dynamic-imported only when a CDM entity is opened (`client/src/ui/cdm-menu.js`), keeping it out of the first-paint entry chunk (entry dropped from ~3.7MB to ~2.5MB). Schema.org entities and Virtual Keyboard dictionaries were already lazy-loaded.

## Verification, Tests & Database Schema
- **Deterministic installation**: All 760 package entries in `package-lock.json` use public `https://registry.npmjs.org/...` `resolved` URLs (no private packages or internal firewall hostnames). Inside Replit, `npm ci` still routes through the configured environment registry automatically while remaining portable for external authorized environments.
- **Static check & build**: `npm run check` runs `tsc --noEmit` using the root `tsconfig.json` (`strict: true`, `noEmit: true`, `allowJs: true`, `checkJs: false`). It type-checks the included TypeScript files (`server/**/*.ts` — `server/index.ts` — and `script/**/*.ts` — `script/build.ts`) while allowing `script/run-tests.js`, `drizzle.config.js`, and imported `.js` modules in the module graph without type-checking JS files (`checkJs` is intentionally disabled). Unused example templates under `server/replit_integrations/`, `client/replit_integrations/`, and `shared/models/` are excluded. `npm run build` runs `tsx script/build.ts` to bundle the Vite client (`dist/public`) and esbuild server (`dist/index.cjs`). Both `typescript` and `tsx` (plus `@types/node` and `@types/express`) are declared in `devDependencies`.
- **Separated test suites** (`script/run-tests.js`):
  - Discovery recursively scans `tests/` for `.test.js` and `.test.mjs` files while ignoring helper files (such as `tests/helpers/`). `tests/db-pool-cleanup-guard.test.js` shares the same discovery and DB-reachability logic.
  - `npm run test:unit` — pure JS / jsdom tests; does not require `DATABASE_URL`, `TEST_DATABASE_URL`, or Chromium (database URLs are stripped from child processes).
  - `npm run test:browser` — real-browser headless Chromium suites (`tests/*-browser.test.js`) covering seven areas (does not require database credentials):
    - Inline spreadsheet editing (`tests/spreadsheet-inline-edit-browser.test.js` — serves `dist/public/sheet-training.html`, requires `npm run build` beforehand and skips if `dist/public/sheet-training.html` is missing).
    - Spreadsheet training lessons 61–68 (`tests/lessons-sheet-browser.test.js` — serves `dist/public`, auto-runs `npx vite build` if stale or missing).
    - Local browser recovery & persistence indicators (`tests/local-recovery-browser.test.js` — runs disposable Chromium user-data profiles against an in-memory Vite server).
    - Merge ("Fundir") and Undo ("Anular") local persistence (`tests/merge-persistence-browser.test.js` — runs disposable Chromium user-data profiles against an in-memory Vite server).
    - Paper-form A4 print & PDF pagination (`tests/paper-form-print-browser.test.js` — additionally uses `pdfjs-dist`).
    - Spreadsheet decimal separators & Preferences dialog (`tests/spreadsheet-decimal-separators-browser.test.js` — serves `dist/public/relation.html` and `dist/public/sheet-training.html`, requires `npm run build` beforehand and skips if `dist/public/relation.html` is missing).
    - Spreadsheet inline-edit local persistence (`tests/spreadsheet-persistence-browser.test.js` — serves `dist/public/relation.html`, requires `npm run build` beforehand and skips if `dist/public/relation.html` is missing).
    - **Chromium requirements & skip behavior**: Chromium is resolved via `PUPPETEER_EXECUTABLE_PATH` or `PATH` (`chromium`, `chromium-browser`, `google-chrome`, `google-chrome-stable`) together with `puppeteer-core` and `pdfjs-dist`. When invoked directly, `npm run test:browser` blocks with an error before spawning tests if Chromium or browser dependencies are unavailable; in aggregate mode (`npm test`), `browser` is skipped and incomplete coverage is explicitly reported. Individual suites also auto-skip cleanly when prerequisites are missing (for example, missing `dist/public/sheet-training.html` for inline editing).
  - `npm run test:db` — PostgreSQL tests (every `.test.js` / `.test.mjs` that transitively imports `server/db.js`).
  - `npm test` — aggregate runner (`node script/run-tests.js all`) that runs `unit`, `browser`, and `db` under the same database safety checks. If Chromium is unavailable in aggregate mode, `browser` is skipped and incomplete coverage is explicitly reported.
- **PostgreSQL schema, safety guards & disposable DB workflow**:
  - The Drizzle schema lives in `shared/schema.js` (`users`, `decks`, `deck_favorites`, `deck_favorite_seen`, `progress`, `feedback`, `sync_relations`), configured via `drizzle.config.js` and `server/db.js`.
  - Both `npm run test:db` and `npm test` refuse to start before opening any connection if `TEST_DATABASE_URL` is unset/blank, if `NODE_ENV=production` or `REPLIT_DEPLOYMENT=1`, or if `TEST_DATABASE_URL` matches `PRODUCTION_DATABASE_URL` or `DATABASE_URL`. Database URLs and credentials are never printed in error messages or logs.
  - **Disposable PostgreSQL database flow**:
    1. Provision or create a separate disposable PostgreSQL database (for example, a dedicated Neon branch/database or a temporary database on a PostgreSQL server distinct from the application's `DATABASE_URL`).
    2. Export `TEST_DATABASE_URL` pointing to that disposable database.
    3. Initialize the schema on the disposable database before running DB or aggregate tests:
       `DATABASE_URL="$TEST_DATABASE_URL" npm run db:push`
    4. Run `npm run test:db` or `npm test` (the runner forwards `TEST_DATABASE_URL` as `DATABASE_URL` only to the DB test child process).
    5. Drop or discard the temporary database after verification.
  - **Local adapter connection requirements**: `drizzle.config.js` (`drizzle-kit push`) connects over standard PostgreSQL TCP, whereas `server/db.js` uses `@neondatabase/serverless` (`Pool` with `ws` as `neonConfig.webSocketConstructor`), which connects over **WebSocket** rather than raw TCP port 5432. Against Neon (or Replit's built-in PostgreSQL service), a disposable database URL works directly over WebSocket. Against a plain local TCP-only PostgreSQL server, you must expose it through a Neon-compatible WebSocket-to-TCP proxy (e.g. `wsproxy` / Neon local proxy) for `server/db.js` to connect without modifying the production adapter.

## External Dependencies
-   **mathjs**: For mathematical expression parsing, evaluation, and symbolic differentiation.
-   **Vite**: Frontend build tool and development server.
-   **esbuild**: Bundler for server-side code.
