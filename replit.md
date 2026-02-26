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
-   **Views**: Table, Cards, Pivot (with charting/regression), Analysis, AI, and Saved views.
-   **Data Operations**: Import (CSV, TSV, JSON, XML, HTML, Excel XML) and export (CSV, Excel, XML, HTML, PDF).
-   **Extended Column Kinds**: Supports specialized input types including password, email, tel, url, search, color, radio, file, gps, html, button, qr_code, date, range, association, and pointer. These have rich rendering in Cards view and advanced handling in Pivot/Analysis views.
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

### Virtual Keyboard
Offers comprehensive Unicode character input:
-   **Navigation**: Hierarchical browsing by language, continent, region, script.
-   **Input**: Character grid with codepoint tooltips, shift, various layouts, long-press variants.
-   **Transliteration**: Displays Latin transliterations for non-Latin scripts.
-   **Output**: Editable textarea with cursor control, copy, clear, and integration with external fields.
-   **Features**: Draggable floating panel, physical keyboard mapping, autocomplete, and mobile responsiveness.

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