---
name: Lookup re-point option-backed value check
description: Smart re-point in the lookup eligibility editor flags out-of-range values when the new target column is enum/select.
---
# Lookup filter re-point onto option-backed columns

The lookup eligibility editor (`buildLookupEligibilityEditor` in `client/src/views/structure.js`)
lets a user re-point a dead `target_filter` onto a still-valid target column. Re-point keeps
op/value verbatim. After re-render, a LIVE column that is option-backed (inline `options`, or an
`options_source`) and whose kept value is not among its options gets a value-range warning plus a
value picker of the column's valid options.

**Why:** Re-pointing onto an enum/select column could silently keep an invalid value that never
matches at runtime; surfacing it lets the user fix it in one click.

**How to apply:**
- Option detection: target columns come from the counterpart entity (first path hop), NOT the
  current relation. `resolveLookupTargetColumnsMap()` returns that entity's columns object;
  `getLookupTargetColumnOptionKeys()` returns option keys or null (null = free text → keep value).
- `getOutOfRangeFilterValues(op, value, optionKeys)` handles scalar (eq/ne) vs list (in/not_in);
  truthy/falsy carry no value. List value-fix keeps in-range tokens, drops bad ones, adds the pick.
- Free-text/scalar columns (optionKeys === null) keep the value with no warning — preserve this.

## Warning fires on every edit path + save gate
The value-range warning is recomputed inside `renderFilters()`, so it surfaces on ANY path that
re-renders: initial load, operator switch (already re-rendered), AND the column dropdown's own
`change` handler — which now calls `renderFilters()` after persisting (it used to only `save()`,
so switching columns directly was the one path that silently kept a dead value).
**Save gate:** `getLookupFilterValueSaveErrorsFor(st, att)` (exported, structure.js) mirrors the
inline check at save time and is wired into BOTH `applyValidatedRowChanges` and
`applyValidatedAllChanges` alongside the derived / is_a gates — an out-of-range filter refuses the
write (nothing lands). It reads `att.lookup.{path,eligibility.target_filters}` directly (no
isLookupAtt dep needed) so non-lookup atts / empty filters return [].
**Why:** a stale value can also appear via column-dropdown change or a target entity whose option
set drifted after the rule was authored; the gate stops a dead rule from being persisted.
