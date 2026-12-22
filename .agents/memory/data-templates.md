---
name: Data templates (Relation Builder)
description: How the per-relation data-template feature is wired — engine semantics, UI gating, and RBAC.
---

# Data templates

Keep example edits local to the owning instance, even when two mounted views share a relation name. Treat the global template name as a compatibility signal, not proof that a given view is editing examples.

**Why:** The main state is a shallow mirror of a registered instance, and a separate nested view may share the same data. Swapping the registry's real rows can send examples to offline storage or sync.

**How to apply:** Route row editors through the instance, but keep cross-relation writes, sync and offline storage on real records. Test with a second mounted instance and the active Cards view. See [visibility gating](template-visibility-gating.md) for menu rules.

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

## Persistence (localStorage)
Relations themselves are NOT persisted (in-memory only, rebuilt from demo/CDM/schema JSON on
load), so templates need their own store. `template_items` is persisted to localStorage key
`relbuilder_templates_v1` as `{ [relationName]: template_items }` (mirrors in-memory shape).
- `persistTemplates()` snapshots all *loaded* entities and **merges** into the existing store
  (never overwrites) so lazily-loaded schema entities' templates survive; a loaded entity with
  zero templates drops out of the store.
- `restoreTemplatesForRelation(rel)` is called in `initRelationInstance` (relation-builder.js,
  right after `template_items` is ensured) keyed by `rel.name`.
## RBAC
Template management is a modeling concern, gated behind the relation's `update` permission via
`checkPermission('relation', entityName, 'update', username)` (rbac.js is a pure leaf module, safe to
import directly). `checkPermission` defaults open when no RBAC is configured / no current user.
