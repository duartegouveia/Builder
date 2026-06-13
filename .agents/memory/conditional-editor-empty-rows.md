---
name: Conditional/SetValue editor empty rows
description: Why DOM tests of the condition/action/rule editors must seed rows or click "add" first.
---

# Condition / Action / SetValue editors render no editable rows for empty lists

`buildConditionListEditorImpl`, `buildActionListEditorImpl`, and the rule cards
built by `buildSetValueRulesEditorImpl` (all in `client/src/views/structure.js`)
only render per-row controls (`.conditional-cond-col`, `.conditional-action-target`,
`.conditional-*-val`) for **existing** array entries. An empty `conditions_and`
/ `conditions_or` / `actions` array renders just the trailing "+ Add …" button —
there is no row to query.

**Why:** the editors iterate the passed array with `forEach(addRow)`; an empty
array adds nothing.

**How to apply:** in a DOM test, to exercise an existing control either seed the
rule/condition/action with at least one entry up front, or click the add button
first. Querying `.conditional-*-val` on an empty-list editor returns null and a
`fireEvent` on it throws "Cannot set properties of null". The per-row controls
themselves are covered by `tests/action-list-editor.test.js` /
`tests/condition-list-editor.test.js`; the rule-card layer is covered by
`tests/set-value-rules-editor.test.js`. The "+ Add …" buttons have no shared
class, but the rule layer exposes `.conditional-add-rule` / `.conditional-rule-del`
/ `.conditional-rule-card` hooks.
