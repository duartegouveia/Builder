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
The application supports light and dark modes (Catppuccin-inspired) with persistence via `localStorage`. It features internationalization (i18n) for six languages with a robust translation system and fallback. A UTC timezone selector is also integrated. The CSS architecture is modular, leveraging centralized design tokens for colors, typography, spacing, and other visual properties. It includes a 5-color palette system with `color-mix()` for variants and a 5-color functional role mapping. Semantic variables ensure consistency across themes.

### Key Features
-   **Relation Builder**: An advanced data table interface supporting pagination, selection, multi-column sorting, advanced filtering, conditional formatting, grouping, infinite relation nesting, and an AI assistant integration. It handles various data types (Extended Column Kinds), uniqueness constraints, derived columns, and provides multiple views (Table, Cards, Agenda, Pivot, Analysis, AI, Saved). Role-Based Access Control (RBAC) with an administrative UI is implemented for granular permissions.
-   **Virtual Keyboard**: Provides comprehensive Unicode character input with hierarchical browsing, transliteration, autocomplete, and mobile responsiveness.
-   **Agenda Calendar**: A comprehensive calendar interface with five view modes (Year Grid, Year Rows, Month, Week, Day), supporting dual-layer day cells, drill-down navigation, and current date highlighting.
-   **Touch-Friendly Tooltip System**: A global accessibility system for touch devices, displaying custom tooltips on long-press.

## External Dependencies
-   **mathjs**: Used for mathematical expression parsing, evaluation, and symbolic differentiation.
-   **Vite**: Frontend build tool and development server.
-   **esbuild**: Bundler for server-side code.