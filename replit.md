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
The application supports light and dark modes (Catppuccin-inspired dark palette) with a toggle, persisting the choice in `localStorage`. Internationalization (i18n) supports 6 languages (Portuguese, English, Spanish, French, Italian, German) with a robust translation system and fallback mechanism. A UTC timezone selector is also integrated.

### CSS Architecture
Modular CSS with centralized design tokens:
-   **`css/tokens.css`** — Single source of truth for all design tokens: color palettes with full scales (50-900), typography (5 font families: `--font-sans`, `--font-mono`, `--font-serif`, `--font-code`, `--font-display`; 9-step size scale: `--text-2xs` to `--text-3xl`), spacing (`--space-1` to `--space-12`), radii (`--radius-xs` 3px to `--radius-full`), shadows, transitions (`--transition-fast/normal/slow` + `--transition-colors/all/transform`), font-weights (`--font-regular/medium/semibold`), opacity (`--opacity-disabled/muted/soft`), touch targets (`--touch-target-min: 36px`), row heights (`--row-height/row-height-compact`). Dark mode defined via `[data-theme="dark"]` variable overrides. Visual themes defined via `[data-visual-theme="X"]` selectors (17 themes in 4 groups) — each overrides CSS variables for a distinct look&feel. Themes compose independently with dark/light mode. Groups: **Geral** (default, compact, soft, high-contrast), **Cores** (warm, cool, ocean, forest, rose, violet, slate — each with full primary palette + dark variant), **Estações** (spring, summer, autumn, winter), **Atmosfera** (zen, retro). `VISUAL_THEMES` constant is a grouped array `[{group, groupLabel, themes:[{id, label, strategy?, colors?}]}]` where `strategy` is the color harmony approach (analogous, triadic, split-complementary, compound, shades) and `colors` is an array of 5 hex values. The theme picker is an accordion dropdown widget (`.theme-picker-*` classes in `relation-nav.css`) with collapsible group sections showing 5 color swatches per theme; only the group containing the active theme is expanded on open.
    -   **5-Color Palette System**: `--palette-1` through `--palette-5`, each with 5 variants (base, `-light`, `-dark`, `-shadow` rgba 0.25, `-alpha` rgba 0.10) = 25 vars per theme × 28 theme blocks (13 visual themes × light/dark + defaults). Palette role mapping: **palette-1** → primary/ring/active, **palette-2** → success/positive, **palette-3** → warning/accent, **palette-4** → info/decorative, **palette-5** → error/destructive.
    -   **Semantic variable cascade**: ~40 semantic vars in `:root` (e.g. `--primary`, `--success`, `--error`, `--warning`, `--background`, `--foreground`, `--border`) reference `var(--palette-N)` or `var(--slate-N)`. Visual theme blocks only set `--palette-N` vars; semantics cascade automatically. Zero `--primary: #hex` overrides in theme blocks.
    -   **Component tokens**: `--scrollbar-track/thumb/thumb-hover/width`, `--input-bg/border/border-focus/radius`, `--btn-radius/padding/font-weight`, `--dialog-bg/border/shadow/overlay`, `--info-panel-bg/border/text`, `--toast-info/success/warning/error`, `--checkbox-accent`.
    -   **WCAG AA contrast rules**: Filled buttons/toasts use `-dark` palette variants (bg) + white text (≥4.5:1). Alpha/light backgrounds use `-dark` palette variants for text. Neutrals use `--foreground` (slate-900 light / slate-50 dark) on `--background`.
    -   **Button system (7 variants)**: `.btn-primary` (palette-1), `.btn-secondary` (slate), `.btn-success` (palette-2-dark), `.btn-warning` (palette-3-dark), `.btn-danger` (palette-5-dark), `.btn-ghost` (transparent), `.btn-outline` (bordered). All share `--btn-radius`, `--btn-padding`, `--btn-font-weight`, `transition: var(--transition-colors)`.
    -   **Scrollbar theming**: Global WebKit + Firefox scrollbar CSS in `styles.css` using `--scrollbar-*` tokens. Auto-adapts to theme/dark mode.
    -   **Typography per theme**: Playfair Display + Inter (default), Georgia + Playfair (retro), Inter-only zen (`--font-display: var(--font-sans)`).
    -   **Zero hardcoded colors**: All CSS files use CSS variables exclusively (except neutral `rgba(0,0,0,x)` shadows). Global `input[type="checkbox/radio"] { accent-color: var(--checkbox-accent) }`.
-   **`css/surfaces.css`** — Composable surface classes that always pair background + text color (`.surface-base`, `.surface-primary`, `.surface-card`, `.surface-error`, `.surface-success`, `.surface-warning`, `.surface-code`, etc.). Automatically adapt to dark mode.
-   **`css/relation.css`** — Barrel file importing 16 relation modules:
    -   `relation-table.css` — Table base, flex wrapper, detail panel
    -   `relation-nav.css` — Navigation menu, view tabs, column/row menus, pagination, filters, stats, AI panel
    -   `relation-views.css` — Pivot, Analysis, Saved, Structure view panels
    -   `relation-instance.css` — Nested relation instance styles
    -   `relation-help.css` — Help panels, keyboard badge, tooltips
    -   `relation-search.css` — Advanced search panel
    -   `relation-mobile.css` — Responsive media queries
    -   `relation-options.css` — Relation options panel
    -   `relation-dark.css` — Minimal dark mode overrides (non-variable values only)
    -   `relation-widgets.css` — Accordion select, association companion dropdown
    -   `relation-colors.css` — Color edit, named colors dialog
    -   `relation-agenda.css` — Agenda view styles
    -   `relation-kinds.css` — GUID, ULID, credit card, bank account, ISBN, regex, math expression, object, multikind, collection
    -   `relation-dark-extra.css` — Dark overrides for newer features
    -   `relation-menu-engine.css` — Menu rendering engine
    -   `relation-rbac.css` — RBAC admin UI
-   **`css/virtual-keyboard.css`** — Virtual keyboard styles
-   **`styles.css`** — Imports tokens.css + surfaces.css, then defines reset, base styles, and utility classes
-   **Design principles**: No ID selectors (classes only), no hardcoded font-family (all via `--font-*` variables), font-sizes via `--text-*` scale, colors via CSS variables (dark mode automatic), minimal `!important` (14 utility-only). All border-radius via `--radius-*` tokens, all spacing via `--space-*` scale, all transitions via `--transition-*` variables, font-weights via `--font-regular/medium/semibold`. Touch targets ≥36px (`--touch-target-min`) on mobile <480px. Zero hardcoded px for radius, gap, or transition durations.

### Relation Builder
This tool provides an advanced data table interface with comprehensive features including:
-   **Modular Architecture**: Code is split into ES6 modules:
    -   `relation-builder.js` — orchestrator (~32.6K lines, being progressively decomposed)
    -   `kinds/guid.js`, `kinds/ulid.js`, `kinds/credit-card.js`, `kinds/bank-account.js`, `kinds/isbn.js`, `kinds/regexp.js`, `kinds/fid.js` — kind-specific validation/format/parse
    -   `data/export.js`, `data/import.js`, `data/integrity.js` — I/O operations
    -   `entities_as_json.js` — 38 entity JSON definitions + ENTITIES_AS_JSON consolidated array
    -   `core/constants.js` — all shared constants and defaults (COLUMN_TYPES, ATT_KIND_MAP, DEFAULT_ATT, DEFAULT_REL_OPTIONS, DEFAULT_UI_STATE, EXPRESSION_OPERATOR_REGISTRY, COLOR_PALETTES, NAMED_COLORS_RELATION, VISUAL_THEMES, FONT_SCALE_STEPS, FONT_SCALE_DEFAULT, etc.)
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