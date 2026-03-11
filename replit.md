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
The application supports light and dark modes (Catppuccin-inspired) with persistence via `localStorage`. It features internationalization (i18n) for six languages with a robust translation system and fallback. A UTC timezone selector is also integrated. All user preferences (language, timezone, theme, visual style, font scale, decimal/thousands separators, color wheel) are accessible via a modal Preferences dialog. The CSS architecture is modular, leveraging centralized design tokens for colors, typography, spacing, and other visual properties, including a 5-color palette system and semantic role mapping. Data Template mode uses a dedicated pink/violet/purple palette override. Dark mode styling covers all preferences dialog inputs/selects/buttons. Theme picker dropdown and color wheel panel use fixed centered positioning. Default `label_field_orientation` is `"horizontal"`. Virtual keyboard defaults to right-side positioning.

### CSS Architecture
The CSS is organized into focused, modular files, including tokens for design, surfaces, navigation, table styles, pagination, column menus, statistics, row operations, AI panel, card layouts, theme pickers, view-specific styles, help panels, color editing, data type displays, menu engines, dark mode overrides, mobile responsiveness, widgets, options panels, RBAC, agenda calendar, and lesson styles. Semantic surface variables are defined for consistent styling. Lesson-specific CSS (`relation-lessons.css`) covers the lesson panel, demo mode overlay, animated cursor, and lesson hint icon. **Dark mode architecture**: `tokens.css` redefines primitive tokens (`--white`, `--slate-*`, `--primary-*`) and palette tint/alpha tokens (neutralized to `--surface-*` vars) inside `[data-theme="dark"]`. Semantic tokens (`--bg-secondary`, `--bg-input`, `--text-primary`, etc.) are also redefined in the dark block, referencing the dark primitives. Relation headers use flat solid backgrounds (no gradients) in both light and dark modes. All component-level dark overrides go exclusively in `relation-dark.css`. **Rule**: Never use hardcoded `white`, `#fff`, or light hex colors for backgrounds — always use `var(--white)` or semantic tokens like `var(--bg-input, var(--white))`.

### JavaScript Module Architecture
The JavaScript architecture is highly modular, with core modules for constants, state, utilities, color harmony, logging, kind registry, validation, RBAC, math analysis, hierarchy management (view-aware navigation for Table/Cards), associations, lookups, pointers, audit, options, statistics, demo data generation, inheritance, templates, filtering, and sorting. View modules handle pivot tables, correlation, clustering, matrix views, AI integration, saved views, structure management, and card rendering (with double-click hierarchy drill-down and "Show all descendants" support). UI modules provide color wheel, charts, menu engine, theme manager, advanced search, column menu, row operations, selection dialogs, multi-operations, cell renderers/editors, accordions, schema navigation, lesson panels, demo mode, and feedback dialogs. Kind modules cover specialized data types like expressions, multi-kind selectors, GUID, ULID, credit card, bank account, ISBN, RegExp, and FID. Data modules manage export, import, integrity checks, parsers (CSV/JSON/XML/HTML/ExcelXML), and schema serialization. Schema.org modules provide comprehensive definitions for 916 entities, including hierarchy, i18n, semantic ordering, and a central registry.

### Mobile Startup Performance
Heavy modules are lazy-loaded to reduce initial JS payload:
- **Schema.org entities** (~4.8 MB): Loaded via dynamic `import()` on first Schema Nav open, not at startup. Both `relation-builder.js` and `schema-nav.js` use deferred loading with promise guards and retry-on-failure.
- **Virtual Keyboard dictionaries** (~1.3 MB): Loaded via dynamic `import()` when the keyboard is first shown, not at module load time. Autocomplete gracefully returns empty results until dictionaries are available.
- **Loading indicator**: An inline CSS spinner in `relation.html` shows immediately while JS loads, removed once `init()` completes.

### Key Features
-   **Relation Builder**: An advanced data table interface with pagination, sorting, filtering, conditional formatting, grouping, nested relations, AI assistant, various data types, uniqueness constraints, derived columns, and multiple views (Table, Cards, Agenda, Pivot, Analysis, AI, Saved). Includes Role-Based Access Control (RBAC). The toolbar has two action dropdowns: "Actions" (always-visible options like New, Import, Export, Advanced Search, Give Feedback, Lessons) and "Superadmin" (administrative options including Aulas group and Feedback entity). Hierarchy navigation is view-aware (dispatches to Table or Cards view). Cards view supports double-click drill-down. A 🌳 hierarchy indicator appears before breadcrumbs in both Table and Cards views.
-   **Guided Tutorial System ("Aulas")**: An interactive lesson system with three difficulty levels (Initiation ≤0pts, Intermediate ≤500pts, Advanced ≤1000pts), hierarchical lesson display, scoring, action completion tracking, and demo mode with an animated phantom cursor. Uses 5 entities: `interface_class` (56+ lesson tree entries), `interface_class_action` (100+ demo action steps with Setup/Demo/Teardown code), `interface_class_action_user` (per-user action progress), `interface_class_user` (per-user lesson progress), `feedback` (user feedback with 5 types). The lesson panel (right-side, 20vw width) shows hierarchical navigation, scoring/progress bar, and action steps with "Show me" demos. A 🎓 hint icon pulses near the Actions dropdown for users with score < 100. Scoring tracked via localStorage keys: `interface_score`, `lesson_completed_actions`, `lesson_completed_lessons`, `lesson_username`. The first lesson ("Primeira Aula") has 5 actions guiding users through finding the 🎓 icon, opening the panel, browsing lessons, running a demo, and closing the panel. **Interactive demo system**: DemoCode starting with `//INTERACTIVE` takes full control of the demo lifecycle via `window.__lessonDemo` helpers (`animateCursorFromTo`, `simulateClickEffect`, `showInteractivePrompt`, `createOverlayAndCursor`, `exitDemoMode`, `wait`, `completeActionFlow`, `closeLessonPanel`, `showLessonPanel`, `showToast`, `executeSetupCode`). Demos are purely visual — they never complete actions; only user interactions trigger completion via `completeActionFlow`. Event listeners are added in SetupCode (with dedup check), removed before demo starts (TeardownCode runs first in interactive mode), and re-added after "Agora tu" via `executeSetupCode`. `window.__relationState` exposes the current relation state for SetupCode handlers.
-   **Virtual Keyboard**: Comprehensive Unicode character input with hierarchical browsing, transliteration, autocomplete, and mobile responsiveness.
-   **Agenda Calendar**: A comprehensive calendar interface with five view modes (year-grid, year-rows, month, week, day), dual-layer day cells, drill-down navigation, current date highlighting, and multi-calendar support. Supports 12 calendar systems (all active) via `calendar-engine.js`: Gregorian, Gregorian (Swatch Beats), Islamic/Hijri, Rumi (Ottoman), French Republican, Chinese (approx), Japanese, Persian/Jalali, Hebrew, Hindu/Saka, Ethiopian, Coptic. Both `relation-agenda.js` (data-aware, inside Relation Builder) and `agenda.js` (standalone) are calendar-agnostic with a calendar type selector dropdown. Calendar engine uses 1-based months; agenda APIs maintain 0-based external convention via boundary conversion. Hebrew calendar handles non-leap years by skipping month 6 (Adar I, 0 days) in month iteration. 13-month calendars (Ethiopian, Coptic, Hebrew, French Republican) render 13 mini-months in year views. Calendar preference persisted via localStorage key `agenda_calendar_type`. Weekday names are structured as `{full, short, narrow}` objects per language; `getCalWeekdayName` in both agenda modules handles both object and legacy flat-array formats. Mini-month grids embed weekday headers inline (inside the day grid) with trailing empty cells for row completion. Japanese calendar uses Gregorian year internally for navigation with era display (kanji + era year) in headers; `getJapaneseEraLabel` is date-aware for era boundary accuracy. Chinese calendar year uses `+2697` offset (Gregorian 2026 → Chinese ~4723). Week view headers show weekday name and day/month as vertically stacked separate elements. Both `agenda.js` and `relation-agenda.js` use `jdnToCalSafe(cal, jdn)` helper to safely convert JDN to calendar dates with Japanese year remapping. Relation-agenda toolbar has interactive editable date selectors (click year/month/day to edit inline via input/select), with year changes clamping month/day to valid ranges. Year-rows header cells use `box-sizing: border-box` and matching borders/min-height for pixel-perfect alignment with day cells. Mini-month weekday headers and day cells both use `aspect-ratio: 1` for uniform sizing.
-   **Touch-Friendly Tooltip System**: Global accessibility for touch devices, displaying custom tooltips on long-press.

## CSS Styling Checklist (Mandatory for any color, background, font, or sizing change)

### Colors & Backgrounds
- NEVER use hardcoded colors (`white`, `#fff`, `#ffffff`, `#f5f5f5`, etc.) for backgrounds or text. Always use CSS custom property tokens: `var(--white)`, `var(--bg-input)`, `var(--bg-secondary)`, `var(--foreground)`, `var(--text-primary)`, etc.
- Background fallbacks must also use tokens: `var(--bg-input, var(--white))` — never `var(--bg-input, #fff)`.
- Dark mode in `tokens.css` redefines primitives: `--white` → `#1a1b2e`, `--slate-50` → `#11111b`, `--slate-100` → `#181825`, etc. Any hardcoded light color will break dark mode.
- No gradients on relation headers — use flat `var(--palette-N-tint-1)` backgrounds only.

### Dark Mode
- All dark-mode component overrides go EXCLUSIVELY in `relation-dark.css` — never inline in component CSS files.
- Palette tints (`--palette-N-tint-1/2/3`) and alphas (`--palette-N-alpha-5/10/25`) are neutralized to `--surface-subtle` / `--surface-raised` / `transparent` in the dark palette block of `tokens.css`. Do not set colored palette tints inside dark mode.
- When adding a new `[data-theme="dark"]` rule, check if the same property is set by any visual theme block — if so, the dark rule may need higher specificity or a compound selector.

### Visual Themes (13 themes)
- Themes: default, warm, cool, ocean, forest, rose, violet, slate, zen, spring, summer, autumn, winter, retro.
- 11 of these override `--slate-50` and `--slate-100` for light-mode background tinting. Every corresponding `[data-visual-theme="X"][data-theme="dark"]` block MUST reset `--slate-50: #11111b` and `--slate-100: #181825` to prevent colored backgrounds leaking into dark mode.
- If you add a NEW visual theme or add new `--slate-*` overrides to an existing theme, you MUST add the dark reset too.
- Visual theme blocks appear AFTER the main `[data-theme="dark"]` block in `tokens.css` — same specificity means last-in-file wins. This is why dark resets inside compound selectors `[data-visual-theme="X"][data-theme="dark"]` are necessary.

### Responsive / Mobile
- `relation-mobile.css` has breakpoints at `768px` (tablet) and `480px` (phone).
- Touch targets must respect `--touch-target-min: 36px`.
- `[data-visual-style="compact"]` reduces font sizes and row heights — always test compact style when changing sizes.
- Font sizes inside media queries should still use token vars, not hardcoded px/rem.

### Font Sizes & Typography
- Always use typography tokens: `--text-2xs`, `--text-xs`, `--text-sm`, `--text-base`, `--text-md`, `--text-lg`, `--text-xl`, `--text-2xl`, `--text-3xl`.
- Font weights: `--font-regular` (400), `--font-medium` (500), `--font-semibold` (600).
- The compact visual style redefines all `--text-*` tokens smaller — never bypass tokens with hardcoded sizes.
- Font scale is user-adjustable (80%–150%) via `document.documentElement.style.fontSize` — use `rem` units, not `px`, for text that should scale.

## External Dependencies
-   **mathjs**: For mathematical expression parsing, evaluation, and symbolic differentiation.
-   **Vite**: Frontend build tool and development server.
-   **esbuild**: Bundler for server-side code.
