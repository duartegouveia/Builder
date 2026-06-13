---
name: escapeHtml vs fake-dom in render tests
description: Why extracted relation-builder render modules must inject escapeHtml when tested with the fake-dom helper.
---

# escapeHtml round-trips through a DOM node; fake-dom doesn't reflect it

`escapeHtml` (client/src/core/utils.js) escapes by building a node:
`document.createElement('div'); div.textContent = str; return div.innerHTML`.
The fake-dom test helper (tests/helpers/fake-dom.js `el()`) stores `textContent`
as a plain own property and does NOT reflect it into `innerHTML`, so under
fake-dom `escapeHtml(x)` returns `''` for everything — every label/option text
comes out blank.

**Rule:** when extracting a relation-builder render function into an importable
module so it can be tested with fake-dom, inject `escapeHtml` via the module's
`setDeps({...})` instead of importing it directly. Production wiring passes the
real `escapeHtml`; the test passes a pure string-replace stub
(`&`→`&amp;`, `<`→`&lt;`, `>`→`&gt;`).

**Why:** this matches the existing convention (table.js and other view modules
receive `escapeHtml` as a dep) and lets the test assert on the produced markup
string. fake-dom's `el()` does not parse assigned innerHTML into child nodes, so
these render tests read back the indicator element's stored innerHTML string and
match against it (same approach as the lesson-panel render tests).
