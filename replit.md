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
The application supports light and dark modes (Catppuccin-inspired) with persistence via `localStorage`. It features internationalization (i18n) for six languages with a robust translation system and fallback. A UTC timezone selector is also integrated. All user preferences (language, timezone, theme, visual style, font scale, decimal/thousands separators, color wheel) are accessible via a modal Preferences dialog (⚙️ button in the header). The CSS architecture is modular, leveraging centralized design tokens for colors, typography, spacing, and other visual properties. It includes a 5-color palette system with `color-mix()` for variants and a 5-color semantic role mapping (palette-1=Base, palette-2=Hover, palette-3=Titles, palette-4=Active, palette-5=Accent). Semantic variables (`--primary-hover`, `--bg-hover`, `--row-hover`, `--title-color`, `--heading-color`, `--ring`, `--row-selected`, `--accent-color`) ensure consistency across themes. Data Template mode uses a dedicated pink/violet/purple palette override (`[data-template-mode="active"]`) that supersedes both light and dark mode palettes. Dark mode styling covers all preferences dialog inputs/selects/buttons. Audit dates display relative time ("5 minutes ago") with full-date tooltips. Theme picker dropdown and color wheel panel use fixed centered positioning. Default `label_field_orientation` is `"horizontal"`. Virtual keyboard defaults to right-side positioning.

### CSS Architecture (Refactored)
The CSS is organized into focused, modular files imported via `client/src/css/relation.css`:
- **tokens.css** — Design tokens (colors, spacing, typography, semantic surface variables, template mode palette override)
- **surfaces.css** — Surface/elevation definitions
- **relation-nav.css** — Header controls, preferences dialog, data template top bar, main navigation, JSON editor, view tabs, quick search
- **relation-table.css** — Base table styles
- **relation-table-core.css** — Table cells, data types (bool, file, hierarchy, audit)
- **relation-pagination.css** — Pagination controls
- **relation-column-menu.css** — Column menu, filtering, accordion sections
- **relation-stats.css** — Statistics panel, charts (boxplot, histogram, frequency)
- **relation-row-ops.css** — Row operations, nested relations, paper form, drag & drop
- **relation-ai.css** — AI panel and responses
- **relation-cards.css** — Cards view layout
- **relation-theme-picker.css** — Theme color picker dropdown
- **relation-views.css** — View-specific styles (pivot, analysis, saved, structure)
- **relation-help.css** — Help panels, dialogs, tooltips (includes shared utility classes)
- **relation-colors.css** — Color editing, GUID/ULID, RBAC cells, credit card display
- **relation-kinds.css** — Data type displays, multikind selector, collections
- **relation-menu-engine.css** — Horizontal/vertical menu engine
- **relation-dark.css** — ALL dark mode `[data-theme="dark"]` overrides (consolidated)
- **relation-mobile.css** — Mobile responsive styles
- **relation-widgets.css** — Widget-specific styles
- **relation-options.css** — Options panel
- **relation-rbac.css** — RBAC admin UI
- **relation-agenda.css** — Agenda calendar styles

Semantic surface variables (defined in tokens.css):
- `--surface-base`, `--surface-subtle`, `--surface-raised`, `--surface-overlay`, `--surface-inset`
- `--border-subtle`, `--border-strong`, `--text-muted`

### JavaScript Module Architecture (Refactored)
The `relation-builder.js` (~6.5K lines) is supported by extracted modules across 5 directories (33.2K→6.5K, ~80% reduction over 4 phases):

**Core modules** (`client/src/core/`):
- **constants.js** — Shared constants, column types, palettes, expression registries
- **state.js** — Application state management
- **utils.js** — Shared utility functions (escapeHtml, resolveGroupDynamicItems, etc.)
- **color-harmony.js** — HSL color conversions, harmony strategies (8 modes), i18n labels
- **logger.js** — Logging utilities
- **kind-registry.js** — Column kind registration
- **validation.js** — Cell validation, number parsing/formatting, uniqueness checks, object validation
- **rbac.js** — RBAC admin UI, permission matrix, role hierarchy, SoD, enforcement functions
- **math-analysis.js** — Multivariate analysis: PCA, factor analysis, canonical correlation, MANOVA
- **hierarchy.js** — Hierarchy navigation (up/down), descendant/ascendant calculations, derived columns
- **associations.js** — Association predicates, validation, relation creation/configuration/sync
- **lookups.js** — Lookup predicates, path validation, runtime path resolution
- **pointers.js** — Pointer predicates, target validation
- **audit.js** — Audit predicates, column detection, timestamp stamping, display formatting
- **options.js** — Option source loading, resolution, supplementary options (recently/most used), tracking
- **statistics.js** — Column statistics calculation engine
- **demo.js** — Demo relation generation, per-entity demo data engine with 16 statistical distributions (uniform, normal, lognormal, exponential, Poisson, binomial, beta, gamma, Weibull, Pareto, Cauchy, chi-squared, Student's t, triangular, Zipf, polynomial), custom generator functions registry
- **inheritance.js** — Is_a/can_be inheritance engine: chain resolution, cascade-up/down create/delete, specialize dialog, mixin support (multi-typed entities), active type badges, sectioned forms by entity
- **templates.js** — Data Template mode infrastructure: enter/exit/apply template, template_items management, cross-entity template application, template-source tracking, persistent top bar with template switching, pink/violet/purple palette override via `[data-template-mode]` CSS attribute
- **filtering.js** — Filter engine, criteria matching, quick search
- **sorting.js** — Sorting engine, value comparators, multi-column sort dialog

**View modules** (`client/src/views/`):
- **pivot.js** — Pivot table config, computation, chart rendering, trendlines, GIF export
- **correlation.js** — Correlation analysis (Pearson, Spearman, Kendall, Phi, Cramér's V), scatter plots, normality tests
- **clustering.js** — K-means clustering, t-SNE dimensionality reduction, diagram rendering
- **matrix.js** — Correlation matrix heatmap, multivariate analysis UI
- **ai.js** — AI view, prompt history, model fetching, AI history relation
- **saved.js** — Saved view snapshots, restore, delete, listing
- **structure.js** — Structure view, column editor, kind types, diagram view, relation options panel
- **cards.js** — Cards view rendering with conditional formatting

**UI modules** (`client/src/ui/`):
- **color-wheel.js** — HSL color wheel canvas with drag-and-drop handles
- **charts.js** — SVG chart generators: histograms, boxplots, violin, KDE, frequency tables
- **menu-engine.js** — Relation-based horizontal/vertical menu rendering with keyboard navigation
- **theme-manager.js** — Theme/palette picker, visual styles, color wheel panel, font scale, custom palettes
- **advanced-search.js** — Advanced search pipeline, operators, criteria, joins, grouping, save/load
- **column-menu.js** — Column menu, filters, statistics panel, binning, color scales, grouping, visibility
- **row-operations.js** — Row CRUD dialogs, editors (i18n, object, calendar, number, color, file), nested relations, content display
- **selection-dialogs.js** — Select one/many/choose many dialogs, selection search, structural filters, New/New Fast record creation in selection dialogs
- **multi-operations.js** — Multi-record edit, merge, copy, delete, group edit
- **cell-renderers.js** — Association/Pointer/Calendar cell builders, multi-input, association add/remove
- **cell-editors.js** — Input factory for all column types (createInputForType)
- **accordion.js** — Accordion select widget with collapsible sections
- **schema-nav.js** — Schema.org hierarchy navigation menu (916 entities, accordion/sub-panel, virtual/real entity logic)

**Kind modules** (`client/src/kinds/`):
- **expression.js** — Mathematical expression rendering (superscript, subscript)
- **multi-kind.js** — Multi-kind selectors, collection editors
- **guid.js**, **ulid.js**, **credit-card.js**, **bank-account.js**, **isbn.js**, **regexp.js**, **fid.js** — Specialized data type handlers

**Data modules** (`client/src/data/`):
- **export.js**, **import.js**, **integrity.js** — Data import/export and integrity checks
- **parsers.js** — CSV/JSON/XML/HTML/ExcelXML file parsers (pure functions)
- **schema.js** — Relation serialization, output formatting, defaults filtering/expansion

**Schema.org modules** (`client/src/schema/`):
- 916 `SCHEMA_*_JSON` constants representing all schema.org entity types (Thing→Taxon hierarchy)
- Each constant is a relation definition with columns in att-type format, i18n (6 languages: en/pt/es/it/de/fr), semantic column ordering, cardinality inference, value metadata (suffixes/prefixes/formats)
- **schema-thing.js** — Thing (root, 1 entity)
- **schema-action.js** — Action + descendants (116 entities)
- **schema-biochementity.js** — BioChemEntity + descendants (5 entities)
- **schema-creativework.js** — CreativeWork + descendants (175 entities)
- **schema-event.js** — Event + descendants (36 entities)
- **schema-intangible.js** — Intangible + descendants (266 entities)
- **schema-medicalentity.js** — MedicalEntity + descendants (68 entities)
- **schema-organization.js** — Organization + descendants (167 entities)
- **schema-person.js** — Person (1 entity)
- **schema-place.js** — Place + descendants (70 entities)
- **schema-product.js** — Product + descendants (10 entities)
- **schema-taxon.js** — Taxon (1 entity)
- **schema-registry.js** — Central registry: ALL_SCHEMA_ENTITIES array, SCHEMA_HIERARCHY map, getSchemaEntity() lookup

### Key Features
-   **Relation Builder**: An advanced data table interface supporting pagination, selection, multi-column sorting, advanced filtering, conditional formatting, grouping, infinite relation nesting, and an AI assistant integration. It handles various data types (Extended Column Kinds), uniqueness constraints, derived columns, and provides multiple views (Table, Cards, Agenda, Pivot, Analysis, AI, Saved). Role-Based Access Control (RBAC) with an administrative UI is implemented for granular permissions. The toolbar has two action dropdowns: "Actions" (always-visible options like New, Import, Export, Advanced Search) and "Superadmin" (administrative options like Integrity Check, Output State, Select/Choose dialogs, Remove Duplicates, Superadmin Menu, Schema Menu). Both are configurable via `general_always_visible_options` and `general_superadmin_options` in `rel_options`.
-   **Virtual Keyboard**: Provides comprehensive Unicode character input with hierarchical browsing, transliteration, autocomplete, and mobile responsiveness.
-   **Agenda Calendar**: A comprehensive calendar interface with five view modes (Year Grid, Year Rows, Month, Week, Day), supporting dual-layer day cells, drill-down navigation, current date highlighting, and weekday-aligned Year Rows with CSS Grid columns.
-   **Touch-Friendly Tooltip System**: A global accessibility system for touch devices, displaying custom tooltips on long-press.

## External Dependencies
-   **mathjs**: Used for mathematical expression parsing, evaluation, and symbolic differentiation.
-   **Vite**: Frontend build tool and development server.
-   **esbuild**: Bundler for server-side code.
