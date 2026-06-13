---
name: rel_options merge dual path
description: The two relation load paths that merge rel_options and how to keep them consistent.
---
Two independent code paths build a relation's `rel_options` from persisted input:
- `parseRelation` in `client/src/relation-builder.js` (JSON-editor / textarea load path)
- `initRelationInstance` in `client/src/views/relation-instance.js` (instance state init)

Historically each one listed fields explicitly with `parsed.x ?? DEFAULT_REL_OPTIONS.x`,
and the two lists drifted: each silently dropped different saved options
(inheritance: show_is_a/is_a_column/can_be_column/is_a_parent/can_be_children;
hierarchy_childs_column; composite_storage_mode; order; view-state fields).

**Rule:** both paths now call `mergeRelOptions(parsedRelOptions)` (exported from
`client/src/core/constants.js`). It iterates every key in `DEFAULT_REL_OPTIONS`,
applies `?? default`, shallow-clones default arrays/objects (so the shared
DEFAULT_REL_OPTIONS is never mutated), and routes `show_templates` through
`resolveShowTemplatesFlag`. Adding a new rel_option only requires adding it to
DEFAULT_REL_OPTIONS — both paths pick it up automatically.

**Why:** keeping two hand-maintained field lists in sync is the bug source; a single
merge keyed off the defaults makes drift impossible.

**How to apply:** `uiState` is NOT a DEFAULT_REL_OPTIONS key — it is deserialized
(`deserializeUiState`) and assigned on top by the caller after `mergeRelOptions`.
Any other non-default key (drill-down overrides, parentAssociation) is also
caller post-processing, applied after the shared merge.
