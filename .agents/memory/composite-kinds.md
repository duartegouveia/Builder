---
name: Composite attribute kinds (group & bundle)
description: How group (UI-only layout) and bundle (structured data) composite kinds share one render layer in Relation Builder.
---

# Composite kinds: group vs bundle

Two composite kinds share a single render shell (`buildCompositeShell` in `row-operations.js`):
- **group**: UI-only layout aggregator. Holds NO data. Members are other columns that point at it via `in_group`. Flex horizontal/vertical + responsive.
- **bundle**: structured *data* kind. Its cell value is a uniform nested object `{member: value, ...}`. Members are defined inline on `att.bundle.members` (NOT via `in_group`). Summary cell in table, structured editor in detail. Nested bundles allowed; containers (group/tabsheet/accordion) forbidden as members.

**Why the split:** group composes existing columns by reference; bundle owns its own nested data. They look alike (shared shell) but differ in where members live and whether data is stored.

**How to apply:**
- A column is a group target only if its active kind is group/tabsheet/accordion — bundle is intentionally excluded from the `in_group` target filter (`structure.js`).
- Bundle members live on `att.bundle.members` (descriptors: `{name|key, label|short_name, attribute_kind|kind|type, omit_label_in_composite, members(nested)}`). `compositeOrientationOf` maps layout `stacked`→vertical else horizontal.
- Per-member "omit label inside composite" is `att.omit_label_in_composite` (general att flag, visual-only — label is still stored, just hidden inside the composite render). `generateSingleFieldHtml` forces showLabel=false when set and `inComposite` is true.
- Bundle editor init is wired centrally next to object editors (`initBundleEditorsInContainer` called right after `initObjectEditorsInContainer`); editors mutate the SAME row object passed in, so bundle save works identically to object.
- Persistence frontier is isolated in `client/src/data/bundle-storage.js`: object mode (default, no-op) vs relational mode (flatten to dot-path `bundle.member` columns). The frontier is symmetric and BOTH halves must stay wired: output flattens on save/export, input must nest back on load/parse — otherwise relational-mode cells stay dot-path maps in memory and break the editors/renderers that expect nested member objects. The mode is a user-selectable preference; whatever shape was written must be reversed on the way back in.
- Integrity guard: `integrity.js` flags bundle members that use container kinds (group/tabsheet/accordion), recursing into nested members. It also flags circular `in_group` references (A→B→A, multi-hop) once per loop via a chain walk — render layer + structure editor already prevent cycles, but raw/imported JSON can still encode one, so the validator must catch it (`relation.integrity.in_group_cycle`).
- Per-relation storage override: `rel_options.composite_storage_mode` ('default'|'object'|'relational') overrides the global mode for one relation. `resolveBundleStorageMode(relOptions)` in `bundle-storage.js` is the single resolver ('default'/missing → global). BOTH frontier halves consume the resolved mode (export via `schema.js` output fns, load via `relation-builder.js` parse) so round-trips stay symmetric per relation, not just globally.
