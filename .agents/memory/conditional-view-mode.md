---
name: Conditional visibility in read-only dialogs
description: Why view/copy/print record dialogs use applyConditionalVisibility, not initConditionalRules.
---

# Conditional visibility in read-only record dialogs

Read-only record dialogs (view, copy, print) apply showhide via
`applyConditionalVisibility(container, st, row)` — NOT `initConditionalRules`.
Edit/new dialogs keep `initConditionalRules`.

**Why:** `initConditionalRules` runs the *full* engine: it builds setvalue
dependencies and attaches input/change listeners that fire `applySetValueRulesFor`,
which mutates data (including cross-entity lookup write-back). SetValue must stay
strictly edit-only — running it during read-only viewing would silently change data.
`applyConditionalVisibility` is showhide-only, self-contained (does not need
`buildConditionalDependencies`), attaches no listeners, and its DOM resolver falls
back to the row value when a field has no input (the read-only case).

**How to apply:** When adding any new read-only record render path, call
`applyConditionalVisibility`, never `initConditionalRules`. Container atts
(group/tabsheet/accordion) are hidden the same way — their root wrapper carries
`data-field-col`, so hiding it hides the members rendered inside. Hidden fields get
inline `display:none`, which carries into the print window's innerHTML.
