# Memory Index

- [Virtual relations](virtual-relations.md) — advanced-search joins → editable composite relations that write back to source relations; deps-injection avoids import cycle; sync skips _virtual.
- [Lookup attribute validation](lookup-validation.md) — lookup refs live on the underlying association (first path segment), not the lookup; cycle/eligibility checks follow that chain. Also: runRowValidations isn't auto-wired into save flow.
- [Field validation severity model](field-validation.md) — Relation Builder: SEVERITY-tagged evaluateRow over att.validations rule descriptors; reuses validation.js; gates save flows; note schema typo `recomended`.
- [i18n tf() brace gotcha](i18n-tf-placeholder-braces.md) — messages whose literal text contains `{...}` tokens must use t() not tf(), or the placeholder regex mangles them.
- [Hierarchy circular-reference guard](hierarchy-cycle-guard.md) — cycles blocked only at inline-edit commit; association-picker path still unguarded.
- [Demo generation kinds](demo-generation-kinds.md) — bundle→object, derived/refs→explicit null; per-column {skip,fn,distribution} overrides; bundle/derived detected defensively (not yet real ATT_KIND_MAP kinds).
- [Data templates](data-templates.md) — applyTemplate deep-clones cells + clears derived; `show_templates` is a no-op flag, real menu gate is general_always_visible_options checklist.
- [IS-A inheritance in Relations](isa-inheritance.md) — child rows mirror into each ancestor entity via a shared hidden `_instance_id`; lazily provisioned, runtime-configured.
- [Lessons milestone engine](lessons-milestone-engine.md) — declarative Guide cells; capture-phase detector must defer ~40ms to read live st.sortCriteria; demo never fires real events; server /api/progress union-merge + version-keyed migration.
- [Kind capability layer](kind-capability-layer.md) — getKindCapabilities() in kind-registry.js is canonical render/edit/validate/calculate source; ATT_KIND_MAP=known kinds, KIND_REGISTRY=specialized only.
- [Server-side integrity reuse](server-side-integrity-reuse.md) — expose checkRelationIntegrity over HTTP via a globals-shimming harness; engine keys entities by name so send the whole model; error=invalid, warning/info don't.
- [Material commercial decks](material-commercial-decks.md) — defineTopic(spec) expands one topic into 4 time-variant decks (2/5/10/20min); registry flattens; groupByLens reuses each deck across all 3 lenses.
- [Composite kinds group & bundle](composite-kinds.md) — shared buildCompositeShell; group=UI-only via in_group, bundle=structured nested-object data; storage frontier isolated in bundle-storage.js.
- [Material training content](material-training-content.md) — content-only decks; 4 method variants per topic via _method.js; one deck surfaces in all 3 lenses via interface/level/features; no image pipeline.
- [Derived field engine](derived-field-engine.md) — core/derived.js resolveDerivedCell() unifies lookup+derived read-time calc; always read-only, errors inline, RBAC-gated authoring; mathjs has no length().
- [Relation Builder decomposition](relation-builder-decomposition.md) — entry module has no exports; extract via import-back with identical names → zero call-site/deps churn; verify with vite build.
- [View-state decoupling](view-state-decoupling.md) — live view = rel_options.uiState (getters/setters); top-level rel_options.* = persisted default only; setters no longer triple-write; saveCurrentViewAsDefault bridges uiState→default.
- [DataPot epistemic UI](datapot-epistemic-ui.md) — UI surfaces read singleton op-log registry in datapot-panel.js; sync-panel header+modal pattern; actor=window.currentUser; datapot i18n intentionally fallback-only until i18n slice.
