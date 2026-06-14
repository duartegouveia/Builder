---
name: Record-dialog dependent-update integration
description: Constraints for end-to-end testing that an association edit live-updates a dependent lookup display AND a dependent field-validation message through the real showRowEditDialog.
---

# Live dependent updates through the real record dialog

End-to-end guard (one real `showRowEditDialog` mount, real `rebuildAssociations`
producer, both real consumers react) is feasible, but three constraints shape it:

- **Lookups need a cardinality_max=1 first segment.** `core/lookups.js`
  `resolveLookupPath` rejects a multi-value (card>1) first-segment association.
  So a lookup CANNOT ride a true multi-value association. To drive BOTH a lookup
  display and a cross-field validation from ONE association edit, use a **card-1**
  association but drive it with the exported multi-value producer
  `rebuildAssociations` (the same function the producer test uses). Build the
  producer's `nestedSt` by hand and anchor its `.container` inside the dialog's
  `[data-field-col="N"]` so the bubbling `assoc-changed` reaches the dialog
  listeners.

- **`buildColumnDependencies` is NOT run by the dialog.** The dialog only installs
  listeners; the dependency map is built at bootstrap. In a test, set
  `st.columnDependencies = { <assocColName>: [lookupColIdx] }` yourself or the
  lookup never refreshes.

- **`required_if ... not_empty` on an association doesn't auto-clear on removal.**
  `core/field-validation.js` `isEmpty` returns false for any plain object, so an
  empty association cell `{items:[]}` reads as non-empty. The message APPEARS on
  add but persists after the items are emptied. Assert the validation message on
  ADD; assert the lookup display toggles BOTH ways (it has no stored value, so it
  re-resolves correctly).

## Test mechanics
- Import the real entry `client/src/relation-builder.js` under the CSS-stub loader
  (`tests/helpers/css-stub-loader.mjs` + `register()`), with jsdom globals incl.
  `localStorage` (needs a `url`) and a rejecting `fetch`. This runs the real DI
  bootstrap, including the private lookup-refresh listener the dialog uses.
- After import, re-call `setLookupDeps`/`setDerivedDeps` (exported) with your own
  `all_entities` containing the counterpart so paths resolve. Do NOT call
  `setRowOpsDeps` — that would clobber relation-builder's real row-ops deps.
- `single_item_mode: 'dialog'` makes `showRowEditDialog` mount into a popup
  appended to `document.body` (`.popup-content-body`).
- **Stub `setInterval` before mounting** — `injectDatapotUi` (called by the dialog)
  starts the datapot inbox badge poll (`datapot-inbox.js` `setInterval(...,2000)`),
  which keeps `node --test` alive (exit 124) even though all tests pass.
- True card>1 association mounts a full nested relation instance in the dialog
  which hangs node --test; avoid mounting it in a wiring test.
