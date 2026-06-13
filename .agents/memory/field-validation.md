---
name: Field validation severity model
description: How configurable field validation + severity works in the Relation Builder, and which schema fields drive it
---

# Field validation (Relation Builder)

`client/src/core/field-validation.js` is the severity-aware layer on top of the
older format/kind checks in `client/src/core/validation.js`. It does NOT rewrite
the old checks — it reuses and tags them.

- Three severities: `correction` (auto-fix, never blocks), `warning` (never
  blocks), `error` (blocks save). Exposed as `SEVERITY`.
- `evaluateRow(st, row, opts)` evaluates a whole row; applies corrections
  in-place to `row`; returns `{results, corrections, warnings, errors, hasErrors}`.
- Configurable rules live in `att.validations` (array of `{type, ...}` descriptors)
  in the relation schema — data-driven, no eval. Unknown `type` → explicit error.
  Supported types: required, required_if, length, range, regex, compare_field,
  in_list, not_in_list, trim/uppercase/lowercase (corrections).
- Wired into save flows in `client/src/ui/row-operations.js`: new-row `saveRecord`
  returns `false` to abort; edit flow rolls back row + lookups on error.

**Why:** before this, `runRowValidations` was dead code, save flows never gated
on validation, and `att.mandatory`/`att.recomended`/`length_min/max`/`att.validations`
existed in the schema but were unconsumed (visual/HTML-attr only).

**Gotcha:** the schema property is misspelled **`recomended`** (one "m"), not
`recommended`. `mandatory` empty → error; `recomended` empty → warning.

**Live per-field validation:** the new/edit dialogs re-run a single field's own
rules on blur/change (debounced ~300ms on input) via `evaluateSingleColumn`
(field-validation.js) — column-only, never the whole row, to stay responsive.
Cross-field context comes from `buildLiveRow`, which re-reads simple inputs from
the DOM and falls back to the base row for complex types (relation/file/i18n/
object/bundle/credit_card/bank_account/regex/code/lookup). CORRECTION-severity
results are suppressed live (they auto-apply only on save). Save remains the
final gate; row-level candidate-key checks run only at save.
