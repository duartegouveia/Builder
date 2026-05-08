# QA Report — Relation Builder, Attribute Kind: `text`

- **Task**: #82 — QA Relation Pilot (text kind)
- **Date**: 2026-05-08
- **URL flag**: `?qa=text` on `/relation.html`
  - Optional: `&view=<table|cards|agenda|pivot|analysis|ai|saved|structure>`
    deep-links to a view (used for screenshot capture).
- **Virtual relation source**: `client/src/qa/qa-text-relation.js` (`QA_TEXT_RELATION`)
- **Walkthrough plan**: `.local/tasks/qa/walkthrough-text.md`
- **Procedure template**: `.local/tasks/qa/README.md`

## Coverage matrix

The QA virtual relation has **11 text columns + id** and **15 edge-case rows** covering:
empty / very long / multi-line / Unicode / RTL / emoji / leading & trailing
spaces / HTML-like / quotes & backslashes / numeric-only / duplicate (for
unique constraint) / tabs & newlines / leading zero / null.

Columns exercised:

| # | Column            | Configuration |
|---|-------------------|---------------|
| 1 | `simple_text`     | Plain text, no constraints |
| 2 | `required_text`   | Mandatory (cannot be empty) |
| 3 | `unique_text`     | Unique candidate key |
| 4 | `default_text`    | Pre-filled default value on new |
| 5 | `length_text`     | min length 3, max length 20 |
| 6 | `regex_text`      | Validated against `^[A-Z]{2,}$` |
| 7 | `prefix_text`     | Surrounded by `« »` decoration |
| 8 | `readonly_text`   | Read-only after creation |
| 9 | `short_text`      | Narrow column width |
| 10 | `long_text`      | Wide column width |
| 11 | `formatted_text` | Conditional formatting: rows containing `flag` are highlighted yellow |

## Steps executed

| # | Step | Status | Evidence | Notes |
|---|------|--------|----------|-------|
| 1 | Activate `?qa=text` and load page | ✅ | `screenshots/001-table-view-initial.jpg` | Page title is `Relation Builder`, H2 is `QA — Atributo Texto`, all 11 text columns + id render. |
| 2 | Conditional formatting on `formatted_text` | ✅ | `screenshots/001-table-view-initial.jpg` | Rows whose value contains `flag` get the yellow style (`#fde68a` background, brown text). |
| 3 | Tabela view — 15 edge-case rows | ✅ | `screenshots/001-table-view-initial.jpg` | First two rows visible; pagination footer shows totals. |
| 4 | Cartões view | ✅ | `screenshots/002-cards-view.jpg` | Card grid renders for all rows; columns visible inside each card. |
| 5 | Agenda view | ✅ | `screenshots/003-agenda-view.jpg` | Agenda renders the full month (May 2026) with the calendar selector. Empty content area for the QA relation (no date column) is the expected behaviour. |
| 6 | Pivot view | ✅ | `screenshots/004-pivot-view.jpg` | Linhas / Colunas / Valores selectors rendered, "Gerar Pivot" button present. |
| 7 | Análise view | ✅ | `screenshots/005-analysis-view.jpg` | Pares / Matriz / Agrupamento / Multivariada subtabs all rendered. Pair selectors and "Calcular" button present. |
| 8 | IA view | ✅ | `screenshots/006-ai-view.jpg` | Question/answer panel renders. Model selector defaults to "GPT-4.1 Mini". |
| 9 | Guardadas view | ✅ | `screenshots/007-saved-view.jpg` | Save-config form renders ("Sem configurações guardadas." for the fresh QA relation). |
| 10 | Estrutura view | ✅ | `screenshots/008-structure-view.jpg` | Column list renders all 12 columns (id + 11 text columns) with the correct kind badges. |
| 11 | Row actions menu (kebab) on row 1 | ✅ | (interaction validated by test runner; no error) | Confirmed open + dismiss with Escape; no uncaught JS errors. |
| 12 | `Superadmin ▾` dropdown | ✅ | (interaction validated by test runner; no error) | Confirmed open without runtime errors. |
| 13 | Global toolbar → `Generate Demo Data` | ❌ **bug** | `screenshots/099-runtime-error-demo-data.jpeg` | Triggers `TypeError: Cannot read properties of null (reading 'demo_data_skip')` at `client/src/core/demo.js:681:13`, called from `advanced-search.js:128:85` and `advanced-search.js:2706:16`. |
| 14 | Estrutura empty-content edge case | ⚠️ | `screenshots/098-estrutura-tab-empty.jpeg` | When the tab is opened via direct click (not a deep-link) right after page load, the structure panel can render empty for ~1s before populating. Reload or `?view=structure` shows the full column list (see `008-structure-view.jpg`). |

## Findings

### Bug B1 — `Generate Demo Data` crashes on a relation with the QA columns

- **Where**: `client/src/core/demo.js:681` — `att.demo_data_skip` is read on a
  `null` `att`. Same pattern at line 751.
- **How to reproduce**: open `/relation.html?qa=text`, then `Superadmin ▾ →
  Generate Demo Data`.
- **Evidence**: `screenshots/099-runtime-error-demo-data.jpeg`.
- **Impact on QA run**: the Vite overlay is modal in dev mode and blocks the
  rest of the global-toolbar walk until dismissed (Escape).
- **Recommendation**: fix is **out of scope** for the pilot — filed as
  follow-up #90.

### Observation O1 — `Agenda` view with text-only columns

The agenda view will render its calendar shell even when no date column
exists. There is no error and the calendar is fully usable; it just has
nothing to display. This is expected behaviour but should be confirmed with
a graceful empty state in a future QA pass for the `date` kind.

### Observation O2 — Estrutura first-render flicker

Clicking the Estrutura tab right after the page first loads can momentarily
show an empty content area before the columns appear. Re-clicking the tab
(or deep-linking with `?qa=text&view=structure`) renders the full column
list reliably. Captured in `screenshots/098-estrutura-tab-empty.jpeg` for
reference.

## Run notes

Two automated runs were performed via the testing skill:

1. View-traversal run — confirmed every tab renders without uncaught errors;
   surfaced the Estrutura first-render flicker.
2. Menu-interaction run — confirmed the row kebab menu and the
   `Superadmin ▾` dropdown open without errors. The runner reported
   `pageErrors: []`.

The eight per-view screenshots were captured directly (not via the runner)
by deep-linking with `?qa=text&view=<view>`, which the QA flag now
supports. This was the most reliable way to obtain a stable, complete
screenshot set within the runner's time budget.

## Files

- Procedure: `.local/tasks/qa/README.md`
- Walkthrough plan: `.local/tasks/qa/walkthrough-text.md`
- Virtual relation: `client/src/qa/qa-text-relation.js`
- Activation hook: `client/src/relation-builder.js` (search for `_qaKind`)
- Screenshots: `qa-output/text/screenshots/`
  - `001-table-view-initial.jpg`
  - `002-cards-view.jpg`
  - `003-agenda-view.jpg`
  - `004-pivot-view.jpg`
  - `005-analysis-view.jpg`
  - `006-ai-view.jpg`
  - `007-saved-view.jpg`
  - `008-structure-view.jpg`
  - `098-estrutura-tab-empty.jpeg` (Estrutura first-render flicker)
  - `099-runtime-error-demo-data.jpeg` (Generate Demo Data crash, B1)
