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
The frontend uses vanilla HTML, JavaScript, and CSS, bundled with Vite. It's a multi-page application with dedicated HTML files for each major tool. State is managed using plain JavaScript objects and render functions.

The application serves pages at:
- `/` (Logic Builder)
- `/relation.html` (Relation Builder)
- `/logic.html` (Error Propagator)
- `/keyboard.html` (Virtual Keyboard)
- `/agenda.html` (Agenda Calendar)

### Backend
The backend is a Node.js and Express.js RESTful API server. It uses an in-memory storage solution but is designed for future migration to PostgreSQL with Drizzle ORM.

### Data Storage
Currently, data is managed with an in-memory implementation (MemStorage), with architected support for Drizzle ORM and PostgreSQL.

### Build System
Vite is used for client-side builds, generating static assets. esbuild bundles server-side code.

### UI/UX and Theming
The application supports light and dark modes (Catppuccin-inspired dark palette) with a toggle, persisting the choice in `localStorage`. CSS variables are used for design tokens. Internationalization (i18n) supports 6 languages (Portuguese, English, Spanish, French, Italian, German) with a robust translation system and fallback mechanism. A UTC timezone selector is also integrated.

### Relation Builder
This tool provides an advanced data table interface with comprehensive features:
-   **Data Structure**: Relations are JSON objects with columns, relation options, and row data.
-   **State Management**: Centralized `relationsRegistry` with serializable UI state.
-   **Table Features**: Pagination, row selection, multi-column sorting, advanced filtering, conditional formatting, binning, and per-column statistics.
-   **Grouping and Nesting**: Supports column grouping and infinite relation nesting.
-   **AI Assistant**: Integrates with multi-provider AI (OpenAI, OpenRouter) for data analysis and natural language queries, with dynamic model fetching and selection persistence.
-   **Views**: Table, Cards, Agenda, Pivot (with charting/regression), Analysis, AI, and Saved views.
-   **Data Operations**: Import (CSV, TSV, JSON, XML, HTML, Excel XML) and export (CSV, TSV, Excel, XML, HTML, PDF, SQL, Cassandra CQL, Firebase JSON, InfluxDB Line Protocol, DBUnit XML).
-   **Extended Column Kinds**: Supports specialized input types including password, email, tel, url, search, color, radio, file, gps, html, button, qr_code, date, range, association, pointer, guid, ulid, credit_card, bank_account, isbn, regular_expression, fid, and code. These have rich rendering in Cards view and advanced handling in Pivot/Analysis views.
-   **FID Kind**: Friendly Identifier with NATO phonetic tooltips, configurable segments, and scoped auto-increment sequences.
-   **Code Kind**: Code editor with language selection (JavaScript/Python), function name, structured parameters (name/type/test_value array with add/remove), return type. Syntax-highlighted textarea with Tab support. `\n`/`\t` literals normalized to real whitespace on load. Test section: expected result input + Run Test button executes code via `new Function()` and compares output. Legacy string parameters auto-migrated to array format.
-   **Identifier Kinds**: GUID (UUID v4) and ULID with auto-generation on New, regeneration on Copy, read-only display with generate buttons, and ULID timestamp tooltip.
-   **Credit Card Kind**: PCI DSS-compliant card data storage (masked number, last4, network, expiry). Luhn validation, card network auto-detection (Visa, Mastercard, Amex, etc.), masking on blur.
-   **Bank Account Kind**: IBAN with mod-97 validation, country-specific length checks, BIC/SWIFT validation, bank name derivation from BIC prefix. Country flag display.
-   **ISBN Kind**: ISBN-10 and ISBN-13 validation with checksum, conversion between formats, bookstore links (Amazon, Google Books, OpenLibrary, WorldCat). Configurable `isbn_sites` att property with `$isbn$` placeholder URLs; defaults to `DEFAULT_ISBN_SITES`.
-   **Regular Expression Kind**: Pattern editor with flag checkboxes (g/i/m/s/u/v/y/d), live test area with translated placeholder and match/no-match/error indicators.
-   **Uniqueness Constraints**: `unique_in_relation` (no duplicate values per column), `unique_in_multiple` (no duplicates within multi-value fields), `unique_candidate_keys` (composite unique keys at relation level).
-   **Validation Regex**: General `validation_regex` att property for any column kind. RegExp pattern blocks save if value doesn't match.
-   **Derived Columns**: System for creating new columns based on various functions.
-   **Hierarchy Navigation**: Breadcrumb trail for hierarchical data with intelligent parent ID resolution.
-   **Column Dependencies**: Tracks and recalculates dependent lookup columns automatically when source fields change.
-   **Structure View**: Editable meta-table for managing relation columns and options, supporting kind conversion and deferred application of changes.
-   **Advanced Search**: Relational algebra-style query builder with pipeline architecture (filters, set operations, join, group by).
-   **Cardinality Constraints**: Enforces row count limits (`cardinality_min`, `cardinality_max`).
-   **Attribute Object (att) System**: Configurable column properties including kind resolution, display, validation, visibility, and layout.
-   **Accordion Select Options**: Select columns with >10 options use accordion widget (Fixed/Recently Used/Most Used/All sections). Association columns get companion ▼ dropdown (3 sections, no All). Per-user tracking via `window.currentUser`. Auto-updated on save.
-   **Color Kind Enhancements**: Color inputs offer native picker, palette selection with WCAG contrast, and named colors dialog with PCA scatter view (139 CSS colors, 7 panels). Duplicate hex entries merged (Aqua/Cyan, Fuchsia/Magenta), Lavender Blush added, grey variant names in English. PCA scatter uses -10..110 coordinate space, rendered to HTML5 Canvas with force-directed dot separation (no overlaps), smart label placement with callout lines (no right-margin overflow, language-aware measureText), and PNG/GIF download buttons. Canvas-based click detection and hover tooltips.
-   **AI Configuration**: Centralized `server/ai-config.js` manages AI providers, models, API keys, and reasoning model prefixes.
-   **Dialog Stacking**: Child dialogs (color palette, named colors) use `closeChildDialogs()` instead of `closeAllMenus()` to preserve parent edit dialogs. This prevents destruction of the edit form when opening picker dialogs from within it.
-   **Relation Navigation**: Association cells have "Open in new tab" (↗) button to open nested relations independently. `openRelationInNewTab()` serializes relation data and loads it in a new browser tab.
-   **Options Source System**: Select/radio columns can reference external TextOptions or ColorOptions relation templates instead of inline options. `options_source` att property with entity/name config; cached loading engine with `loadOptionsFromSource()`, `getResolvedOptions()`. Structure View toggle between inline and external options.
-   **TextOptions/ColorOptions Templates**: Centralized option set management via relation templates. TextOptions: grouped by name, key/value pairs with i18n. ColorOptions: same + color column. Available via Administration menu.
-   **Virtual Keyboard Integration**: Virtual Keyboard imported into Relation Builder page. Ctrl key activates keyboard for any focused text input. `handleEnd()` dispatches input events for state sync.
-   **Agenda View**: Calendar view tab integrated into Relation Builder. Displays relation data on calendar views (Year Grid, Year Rows, Month, Week, Day). Auto-detects date/datetime columns with configurable colors. Click-to-drill shows matching records below calendar. Uses `relation-agenda.js` module (`window.createAgendaView`).
-   **MultiKind (Union Types)**: `att.kind` can be an array of kind names enabling a single attribute to accept values of different types. Dark bar with ▼ dropdown next to label for kind switching. `isMultiKind()`, `switchMultiKind()`, `cleanMultiKindForSave()`, `initMultiKindConfig()` helpers. Kind switching preserves previously entered values internally.
-   **Collection Kinds**: Set, Bag, and Tuple kinds built over the object kind system. Tuple: `(val1, val2, ...)` fixed-length ordered. Set: `{val1, val2, ...}` unique elements. Bag: `⟅val ×count, ...⟆` multiset with counts. Interactive collection editor with add/remove items.
-   **RBAC (Role-Based Access Control)**: NIST RBAC3 implementation with hierarchical roles, static separation of duty. Resolution engine: `checkPermission()`, `getUserRoles()`, `getRoleHierarchy()`, `getEffectivePermissions()`, `checkSoDConflicts()`. Enforcement hooks: menu visibility (`rbacEnforceMenuVisibility`), relation CRUD actions (`rbacEnforceRelationActions`), column visibility (`rbacEnforceColumnVisibility` with `_rbac_hidden` flag honored in `isAttVisibleInOperation`), view tabs (`rbacEnforceViewTabs`). Graceful degradation when RBAC relations not loaded. Uses `rbacColIndex()` helper for correct column position lookup in relation objects.
-   **RBAC Templates**: Roles relation (i18n name, parent role hierarchy, mutually_exclusive_with SoD, max_members), Actors relation (usernames to roles mapping), Permissions relation (role, resource_type, resource_id with wildcard, action CRUD, allow/deny effect).
-   **RBAC Admin UI**: Dialog accessible from Administration > RBAC Admin. Four tabs: Permission Matrix (roles × resources × actions grid), Effective Permissions (username input → resolved roles/permissions), Role Hierarchy (visual tree with priority), Separation of Duty (constraints + active violation detector).
-   **Menu Rendering Engine**: `renderMenuFromRelation(menuRel, options)` renders a Menus relation as interactive HTML menu bar. Supports horizontal (top nav) and vertical (sidebar) modes with hierarchical submenus, keyboard navigation (Arrow keys, Enter, Escape), separators, keyboard shortcuts display, tooltips, RBAC-gated visibility, and i18n-resolved labels. `executeMenuAction()` executes associated Code entity via `new Function()` with error handling. `closeAllRelMenus()` manages submenu state.

### Virtual Keyboard
Offers comprehensive Unicode character input:
-   **Navigation**: Hierarchical browsing by language, continent, region, script.
-   **Input**: Character grid with codepoint tooltips, shift, various layouts, long-press variants.
-   **Transliteration**: Displays Latin transliterations for non-Latin scripts.
-   **Output**: Editable textarea with cursor control, copy, clear, and integration with external fields.
-   **Features**: Draggable floating panel, physical keyboard mapping, autocomplete, and mobile responsiveness.
-   **i18n**: Full internationalization (6 languages) using `window.t()` translation system with `keyboard.*` translation keys. All buttons, tooltips, labels, and placeholders are translated.
-   **Inline Mode**: On the dedicated keyboard.html page, the keyboard renders inline (not as a fixed overlay) with `keyboard-panel-inline` class, avoiding double scrollbars. Keyboard is visible by default on standalone page.
-   **Compact UI**: Keys sized at 34×36px, character font 16px, controls and selects have compact padding. Minimum font size enforced at 10px throughout. Unicode block hierarchy popup at 280px width with tight spacing.

### Touch-Friendly Tooltip System
Global tooltip accessibility system (`touch-tooltip.js`) loaded on all pages:
-   **Long-press**: On touch devices, 600ms press on any element with `title` shows a custom floating tooltip popup. The click event is suppressed when long-press is detected.
-   **Visual indicator**: On `pointer: coarse` devices, elements with `title` get a dotted underline (text) or dotted outline (buttons/inputs) to signal tooltip availability.
-   **Tooltip popup**: Styled floating div with arrow, auto-positioned above/below element, dark/light theme support, smooth fade-in animation.
-   **Dismissal**: Taps elsewhere dismiss the tooltip; auto-dismiss after 4 seconds.
-   **Desktop**: Native `title` hover behavior preserved unchanged.
-   **Event delegation**: Single set of document-level touch listeners handles all elements dynamically — no per-element setup needed.
-   **Files**: `client/src/touch-tooltip.js` (JS), `client/src/styles.css` (CSS at end).

### Agenda Calendar
Provides a comprehensive calendar interface with five view modes:
-   **Year Grid**: 4x3 month grid.
-   **Year Rows**: 12 horizontal month rows.
-   **Month**: Standard monthly grid.
-   **Week**: 7-column, 24-hour grid.
-   **Day**: Single-column, 24-hour view.
Key features include dual-layer day cells for future overlays, drill-down navigation, temporal navigation (Previous/Next/Today), current date highlighting, weekend styling, dark mode support, and responsiveness.

## External Dependencies

-   **mathjs**: For mathematical expression parsing, evaluation, and symbolic differentiation.
-   **Vite**: Frontend build tool and development server.
-   **esbuild**: Bundler for server-side code.