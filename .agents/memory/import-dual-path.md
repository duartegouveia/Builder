---
name: Import has two parallel code paths
description: Why import behavior changes must be made in two places — pure functions and the dialog flow.
---

# Import has two parallel validation/aggregation paths

`client/src/data/import.js` validates and aggregates imported rows in **two
independent places** that do not call each other:

1. **Pure, dependency-injected functions** — `importRowsIntoRelation`,
   `processJoinRow`, `importRowsIntoJoin`. These are exercised by
   `tests/import-validation.test.js` (no DOM).
2. **The interactive dialog flow** — `buildRegularFlow()` / `buildJoinFlow()`
   each define their own `prepareRow` + `commit`, driven by `runImportFlow` /
   `finalizeImport` / `showImportReview` (pre-commit review UI). This is the path
   the real UI actually uses; the pure functions above are essentially a
   parallel, test-covered implementation.

**Why it matters:** any change to import counting/reporting (corrections,
warnings, rejections) must be applied to *both* paths or the tests pass while the
real UI diverges. `validateImportedRow` is the one shared building block both
paths call, so add new severity buckets there first, then thread the new field
through both the pure aggregators and the flow `prepareRow`/`commit`/`reportSummary`.

**How to apply:** when editing import severity reporting, grep for the field name
across the whole file and confirm it appears in both `importRowsInto*` and the
`build*Flow` closures.
