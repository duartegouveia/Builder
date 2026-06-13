---
name: DataPot epistemic-layer UI
description: How the DataPot epistemic-layer UI surfaces (slice-8 new/edit panel, slice-10 approvals inbox) are wired in the Relation Builder.
---

# DataPot epistemic-layer UI

The DataPot epistemic layer (master plan: `docs/datapot-epistemic-layer-master-plan.md`)
is sliced into ~13 independent tasks. Its UI surfaces share conventions:

- **Single op-log source of truth lives in `client/src/ui/datapot-panel.js`** — a
  module-singleton registry keyed by `st.uid || st.relation.name`, reached via
  `getRelationDatapotLog(st)`. Every UI surface (the slice-8 new/edit `set` panel,
  the slice-10 approvals inbox `datapot-inbox.js`) reads from this same registry;
  `items` is a projection, the log is canonical. Iterate `relationsRegistry`
  (`core/state.js`) and dedupe by log object identity to walk all open relations.

- **Header-button + modal pattern**: `sync-panel.js` is the canonical template
  (header button inserted next to `#preferences-btn`, count badge, overlay modal,
  per-relation accordion). New epistemic surfaces mirror it. The approvals inbox
  button is inserted just before `#sync-btn`.

- **Current deciding actor = `window.currentUser`** (init in `relation-builder.js`,
  default `'DuarteGouveia'`, editable via the header `#user-input`). There is no
  real auth; accept/reject/belief just pass this string as the actor.

- **i18n is intentionally fallback-only until the dedicated i18n/docs slice.**
  `relation.datapot.*` keys are deliberately absent from `relation-translations.js`;
  panels use `t(key, fallback)` and rely on the fallback. Do NOT add datapot keys
  ad hoc — that work belongs to the i18n slice.
  **Why:** keeps slices independent and avoids churning the huge translations file
  per slice.

- **Emoji glyph caveat:** some emoji (e.g. 🗳️) render as blank/tofu in the preview
  environment; prefer well-supported glyphs (📥, ⚙️, 🔄) for header buttons.
