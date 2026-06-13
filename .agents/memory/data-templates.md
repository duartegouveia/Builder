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
**Why this matters:** `rel_options.show_templates` is only a *default flag* — it does NOT actually
gate the menu. The real gate is the `general_always_visible_options` checklist (per relation,
configured in the Structure view). A template action only appears in the "Ações" menu if its label
is in that list. So adding a new template action requires: (1) entry in `getOperationsMap()` in
`ui/advanced-search.js`, (2) a handler branch there, (3) adding the label to `allAlwaysVisible` in
`views/structure.js` so users can enable it.

## RBAC
Template management is a modeling concern, gated behind the relation's `update` permission via
`checkPermission('relation', entityName, 'update', username)` (rbac.js is a pure leaf module, safe to
import directly). `checkPermission` defaults open when no RBAC is configured / no current user.
