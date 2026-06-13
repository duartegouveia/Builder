---
name: Derived section inline-validation testing
description: How the calculated-column (derived) editor section is unit-tested and one non-obvious UX rule.
---

# Derived (calculated-column) section testing

The derived section of the structure editor is built by the module-scope
`buildDerivedSectionImpl(parentEditor, att, attIdx, pending, ensure, rerender, ctx)`
(extracted from the `renderColumnEditor` closure). `ctx` supplies the three
former closure refs: `{ st, makeSection, makeField }`. The in-closure
`buildDerivedSection` is now a thin wrapper. This lets a jsdom test render just
the section without the whole column editor — pass stub `makeSection`/`makeField`
since the formula textarea and dependency inputs are built directly (not via
`makeField`).

**Non-obvious rule:** the live inline validation deliberately stays SILENT on an
*empty* formula — an empty expression/fn is NOT flagged inline, mirroring the
JSON-options field. (Save-time validation still rejects empty; see
`getDerivedSaveErrorsFor`.) `validateDerivedConfig` returns an error with
`message:'empty'` for empties; the inline layer filters those out.
**Why:** typing-in-progress shouldn't scream at a half-written formula.
**How to apply:** when asserting inline behavior, expect no flag for blank;
expect a flag only for unparseable/broken content or unresolved deps.

Dependency resolution: `dep_att` checks against `st.relation.columns` keys;
`dep_rel` checks against `setDerivedDeps({ all_entities })`. Tests must inject
both. Error UI = input gets `structure-json-invalid` + adjacent
`structure-json-error` slot shown.
