---
name: Import-retry editor read-back contract
description: How buildRetryInputHtml editors feed captureEdits, and the searchable association picker's hidden-value-carrier pattern.
---

# Import-retry editors read-back contract

`showImportReview.captureEdits` reads back every editor uniformly by querying
`.import-retry-input` and taking its `.value` (keyed by `data-field-idx`). So
ANY editor variant buildRetryInputHtml emits MUST put the value to persist on an
element carrying class `import-retry-input` + `data-field-idx`.

**Searchable association picker:** the value-carrier is a *hidden* input with
`import-retry-input` + `data-field-idx` (holds the record id), paired with a
*visible* `.import-retry-assoc-search` text input (carries error class + aria so
the per-field error UI/scroll-focus still works — scrollFirstErrorIntoView skips
`[type=hidden]` and lands on the search box). Options are `<li>` with
`data-value` (id) + `data-label` (display). `wireRetryAssocPickers(container)`
(exported) filters by label, handles mouse/keyboard pick, exact-label typing
resolves the id, and any other typed text clears it. It is idempotent
(`dataset.wired`) and must be re-called after every renderReview re-render.

**Why:** the import match path keys off the counterpart record id, so the picker
must write the id, not the typed label — while still letting users search by the
human label.
