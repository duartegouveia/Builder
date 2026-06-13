---
name: Data templates (Relation Builder)
description: How the per-relation data-template feature is wired — engine semantics, UI gating, and RBAC.
---

# Data templates

Templates live on each relation as `rel.template_items[name]` (array of row arrays). Multiple
named templates per relation are supported natively by that map. Entering "template mode"
reference-swaps `rel.items` to point at `template_items[name]`; exiting swaps back.

## applyTemplate semantics (core/templates.js)
When a template is applied into real `items`, each template row must be:
- **deep-cloned per cell** so `bundle`/object/array cells are NOT shared with the template row
  (a shallow `[...row]` spread leaks nested references — mutating an applied row mutated the template).
- identity columns regenerated: `id` (negative id), `guid`, `ulid`, `fid`.
- **derived columns cleared to `null`** so they recompute in the real context instead of carrying a
  stale fixed value. Derived detection is permissive: `att.derived || att.formula || att.expression`
  or resolved kind `'derived'`. There is no separate `bundle`/`derived` entry in ATT_KIND_MAP — they
  are detected by att flags, not by a concrete kind.
- `group` columns left untouched (layout containers, no own data).

## UI discoverability + gating
The "Ações" menu is built from the `general_always_visible_options` checklist (per relation,
configured in the Structure view); an action only appears if its label is in that list. Adding a new
action requires: (1) entry in `getOperationsMap()` in `ui/advanced-search.js`, (2) a handler branch
there, (3) adding the label to `allAlwaysVisible` in `views/structure.js` so users can enable it.

**show_templates is now wired (no longer a no-op):** `getEffectiveAlwaysVisibleOptions(relOptions)`
in `relation-builder.js` appends the four template ops (`Template Manage/Enter/Exit/Apply`, listed in
`TEMPLATE_ALWAYS_VISIBLE_OPS`) onto the configured list whenever `rel_options.show_templates` is true.
Both actions-menu render paths call it. It is purely additive (never removes ops the user explicitly
checked), so toggling "Ativar Templates" in Structure surfaces the full template toolset without
editing the checklist. The Structure toggle applies via `reinitRelationFromStructure`, so the menu
rebuilds immediately.

## Persistence (localStorage)
Relations themselves are NOT persisted (in-memory only, rebuilt from demo/CDM/schema JSON on
load), so templates need their own store. `template_items` is persisted to localStorage key
`relbuilder_templates_v1` as `{ [relationName]: template_items }` (mirrors in-memory shape).
- `persistTemplates()` snapshots all *loaded* entities and **merges** into the existing store
  (never overwrites) so lazily-loaded schema entities' templates survive; a loaded entity with
  zero templates drops out of the store.
- `restoreTemplatesForRelation(rel)` is called in `initRelationInstance` (relation-builder.js,
  right after `template_items` is ensured) keyed by `rel.name`.
- Persist hooks: enter/exit/delete/rename template fns + a guarded `if (isTemplateMode()) persistTemplates()`
  in `renderTable` (captures inline row edits, since `items` is reference-swapped to the template
  array in template mode) + a `beforeunload` safety net.

## RBAC
Template management is a modeling concern, gated behind the relation's `update` permission via
`checkPermission('relation', entityName, 'update', username)` (rbac.js is a pure leaf module, safe to
import directly). `checkPermission` defaults open when no RBAC is configured / no current user.
