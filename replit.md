# replit.md

## Overview

This project is a multi-tool web application providing scientific computing and input utilities. It offers advanced data management, scientific calculations, and specialized text input tools like a Unicode Virtual Keyboard, an advanced Relation Builder for managing relational data, an Error Propagator for uncertainty analysis, and a Logic Builder for visual expression construction. The goal is to deliver robust, high-performance web tools.

## User Preferences

Preferred communication style: Simple, everyday language.
- No TypeScript - plain JavaScript only
- No React or frontend frameworks - vanilla JS with DOM manipulation
- No Tailwind CSS - standard CSS only

## System Architecture

### Frontend
The frontend uses vanilla HTML, JavaScript, and CSS, bundled with Vite. It's a multi-page application with dedicated HTML files for each major tool. State is managed using plain JavaScript objects and render functions. The application serves pages at `/`, `/relation.html`, `/logic.html`, `/keyboard.html`, and `/agenda.html`.

### Backend
The backend is a Node.js and Express.js RESTful API server. It uses an in-memory storage solution but is designed for future migration to PostgreSQL with Drizzle ORM.

### Data Storage
Currently, data is managed with an in-memory implementation (MemStorage), with architected support for Drizzle ORM and PostgreSQL.

### Build System
Vite is used for client-side builds, generating static assets. esbuild bundles server-side code.

### UI/UX and Theming
The application supports light and dark modes (Catppuccin-inspired dark palette) with a toggle, persisting the choice in `localStorage`. CSS variables are used for design tokens. Internationalization (i18n) supports 6 languages (Portuguese, English, Spanish, French, Italian, German) with a robust translation system and fallback mechanism. A UTC timezone selector is also integrated.

### Relation Builder
This tool provides an advanced data table interface with comprehensive features including:
-   **Modular Architecture**: Code is split into ES6 modules:
    -   `relation-builder.js` — orchestrator (~32.6K lines, being progressively decomposed)
    -   `kinds/guid.js`, `kinds/ulid.js`, `kinds/credit-card.js`, `kinds/bank-account.js`, `kinds/isbn.js`, `kinds/regexp.js`, `kinds/fid.js` — kind-specific validation/format/parse
    -   `data/export.js`, `data/import.js`, `data/integrity.js` — I/O operations
    -   `entities_as_json.js` — 38 entity JSON definitions + ENTITIES_AS_JSON consolidated array
    -   `core/constants.js` — all shared constants and defaults (COLUMN_TYPES, ATT_KIND_MAP, DEFAULT_ATT, DEFAULT_REL_OPTIONS, DEFAULT_UI_STATE, EXPRESSION_OPERATOR_REGISTRY, COLOR_PALETTES, NAMED_COLORS_RELATION, etc.)
    -   `core/state.js` — state management (relationsRegistry, createRelationState, getUiState, all get/set accessors, serialization)
    -   `core/utils.js` — shared utilities (escapeHtml, isI18nObject, generateUID, logOperation, buildRowRecord, etc.)
    -   `core/kind-registry.js` — Strategy pattern registry for kind definitions
    -   `core/logger.js` — internal logging system with Relation-compatible output
    -   Extracted modules access main module functions via `window._rb` bridge
-   **Data Structure**: Relations are JSON objects with columns, options, and row data.
-   **State Management**: Centralized `relationsRegistry` with serializable UI state.
-   **Table Features**: Pagination, selection, multi-column sorting, advanced filtering, conditional formatting, binning, and per-column statistics.
-   **Grouping and Nesting**: Supports column grouping and infinite relation nesting.
-   **AI Assistant**: Integrates with multi-provider AI (OpenAI, OpenRouter) for data analysis and natural language queries.
-   **Views**: Table, Cards, Agenda, Pivot, Analysis, AI, and Saved views.
-   **Data Operations**: Import (CSV, TSV, JSON, XML, HTML, Excel XML) and export (CSV, TSV, Excel, XML, HTML, PDF, SQL, Cassandra CQL, Firebase JSON, InfluxDB Line Protocol, DBUnit XML).
-   **Extended Column Kinds**: Supports specialized input types including password, email, tel, url, search, color, radio, file, gps, html, button, qr_code, date, range, association, pointer, guid, ulid, credit_card, bank_account, isbn, regular_expression, fid, and code, each with rich rendering and advanced handling.
-   **Uniqueness Constraints**: Supports `unique_in_relation`, `unique_in_multiple`, and `unique_candidate_keys`.
-   **Derived Columns**: System for creating new columns based on various functions.
-   **Hierarchy Navigation**: Breadcrumb trail for hierarchical data.
-   **Column Dependencies**: Tracks and recalculates dependent lookup columns.
-   **Structure View**: Editable meta-table for managing relation columns and options.
-   **Advanced Search**: Relational algebra-style query builder.
-   **Cardinality Constraints**: Enforces row count limits.
-   **Attribute Object (att) System**: Configurable column properties for display, validation, and layout.
-   **Accordion Select Options**: For columns with many options, using accordion widgets for display.
-   **AI Configuration**: Centralized `server/ai-config.js` manages AI providers, models, API keys.
-   **Dialog Stacking**: Child dialogs use `closeChildDialogs()` to preserve parent edit dialogs.
-   **Relation Navigation**: Association cells have "Open in new tab" functionality.
-   **Options Source System**: Select/radio columns can reference external TextOptions or ColorOptions relation templates.
-   **Virtual Keyboard Integration**: Virtual Keyboard imported for text input.
-   **Agenda View**: Calendar view tab integrated into Relation Builder.
-   **MultiKind (Union Types)**: `att.kind` can be an array of kind names for flexible attribute types.
-   **Collection Kinds**: Set, Bag, and Tuple kinds built over the object kind system.
-   **RBAC (Role-Based Access Control)**: NIST RBAC3 implementation with hierarchical roles, static separation of duty, and enforcement hooks for menu visibility, relation CRUD actions, column visibility, and view tabs.
-   **RBAC Admin UI**: Dialog accessible from Administration > RBAC Admin with Permission Matrix, Effective Permissions, Role Hierarchy, and Separation of Duty.
-   **Menu Rendering Engine**: `renderMenuFromRelation(menuRel, options)` renders a Menus relation as interactive HTML menu bar with support for hierarchical submenus, keyboard navigation, RBAC-gated visibility, and i18n-resolved labels.

### Virtual Keyboard
Offers comprehensive Unicode character input with hierarchical browsing, character grid, transliteration, editable textarea output, draggable panel, physical keyboard mapping, autocomplete, mobile responsiveness, and full i18n support. It can also render inline on its dedicated page.

### Touch-Friendly Tooltip System
A global tooltip accessibility system (`touch-tooltip.js`) for touch devices, displaying custom tooltips on long-press for elements with a `title` attribute. It includes visual indicators, auto-positioning, theming, smooth animations, and automatic dismissal.

### Agenda Calendar
Provides a comprehensive calendar interface with five view modes: Year Grid, Year Rows, Month, Week, and Day. Key features include dual-layer day cells, drill-down navigation, temporal navigation, current date highlighting, weekend styling, dark mode support, and responsiveness.

## External Dependencies

-   **mathjs**: For mathematical expression parsing, evaluation, and symbolic differentiation.
-   **Vite**: Frontend build tool and development server.
-   **esbuild**: Bundler for server-side code.