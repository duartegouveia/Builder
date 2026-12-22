# Memory Index

- [PWA & offline layer](pwa-offline-layer.md) — SW network-first for HTML/src + cache-first for hashed assets; IDB offline-store fail-soft so node tests no-op; cdm-i18n is the safe first-paint split, view modules aren't (sync switchView).

- [Spreadsheet coordinates](spreadsheet-coordinates.md) — ss-row is ABSOLUTE (page offset + i), ss-col is 1-based; selection/arrow-nav must clamp to DOM rowMin..rowMax, not a 1-based count.

- [Actionpot engine](actionpot-engine.md) — in-memory engine; runInstance is async w/ sync ready→running guard; strategies emit (not return); results replay to late subscribers; criteria {count}/{errorMargin}; eager auto-start via instance.runPromise.

- [Spreadsheet view](spreadsheet-view.md) — Folha de Cálculo reuses table render + derived engine; formula cols are derived mode:'spreadsheet'; A1/L#C# address space follows live sort order.

- [Association/pointer tuple accessor](association-tuple-accessor.md) — read [id,entity,foreign_key] via getAssociation{ForeignKey,Entity} (pointers too); never items[0][2].
- [Analysis/saved test importability](analysis-saved-test-importability.md) — saved.js/pivot.js/clustering.js unit-test under node (no jsdom); saved.js needs global.window{t,tf,currentLang}; records-restore=warning toast, format=info.

- [Test globals teardown](test-globals-teardown.md) — test-isolation.js helper; root after() runs between pre/post top-level-await tests; async teardown must flush 0ms timers before deleting window.

- [Virtual relations](virtual-relations.md) — advanced-search joins → editable composite relations that write back to source relations; deps-injection avoids import cycle; sync skips _virtual.
- [Lookup attribute validation](lookup-validation.md) — lookup refs live on the underlying association (first path segment), not the lookup; cycle/eligibility checks follow that chain. Also: runRowValidations isn't auto-wired into save flow.
- [Field validation severity model](field-validation.md) — Relation Builder: SEVERITY-tagged evaluateRow over att.validations rule descriptors; reuses validation.js; gates save flows; note schema typo `recomended`.
- [i18n tf() brace gotcha](i18n-tf-placeholder-braces.md) — messages whose literal text contains `{...}` tokens must use t() not tf(), or the placeholder regex mangles them.
- [Hierarchy circular-reference guard](hierarchy-cycle-guard.md) — cycles blocked only at inline-edit commit; association-picker path still unguarded.
- [Demo generation kinds](demo-generation-kinds.md) — bundle→object, derived/refs→explicit null; per-column {skip,fn,distribution} overrides; bundle/derived detected defensively (not yet real ATT_KIND_MAP kinds).
- [Data templates](data-templates.md) — applyTemplate deep-clones cells + clears derived; `show_templates` is a no-op flag, real menu gate is general_always_visible_options checklist.
- [IS-A inheritance in Relations](isa-inheritance.md) — child rows mirror into each ancestor entity via a shared hidden `_instance_id`; lazily provisioned, runtime-configured; cycle guard at structure-panel Apply.
- [Lessons milestone engine](lessons-milestone-engine.md) — declarative Guide cells; capture-phase detector must defer ~40ms to read live st.sortCriteria; demo never fires real events; server /api/progress union-merge + version-keyed migration.
- [Kind capability layer](kind-capability-layer.md) — getKindCapabilities() in kind-registry.js is canonical render/edit/validate/calculate source; ATT_KIND_MAP=known kinds, KIND_REGISTRY=specialized only.
- [Kind resolution helpers](kind-resolution-helpers.md) — getActiveKind=raw kind (for `=== 'association'`/multikind lookups), resolveColumnKind=type token; mixing them silently breaks kind comparisons.
- [Server-side integrity reuse](server-side-integrity-reuse.md) — expose checkRelationIntegrity over HTTP via a globals-shimming harness; engine keys entities by name so send the whole model; error=invalid, warning/info don't.
- [Material commercial decks](material-commercial-decks.md) — defineTopic(spec) expands one topic into 4 time-variant decks (2/5/10/20min); registry flattens; groupByLens reuses each deck across all 3 lenses.
- [Composite kinds group & bundle](composite-kinds.md) — shared buildCompositeShell; group=UI-only via in_group, bundle=structured nested-object data; storage frontier isolated in bundle-storage.js.
- [Material training content](material-training-content.md) — content-only decks; 4 method variants per topic via _method.js; one deck surfaces in all 3 lenses via interface/level/features; no image pipeline.
- [Derived field engine](derived-field-engine.md) — core/derived.js resolveDerivedCell() unifies lookup+derived read-time calc; always read-only, errors inline, RBAC-gated authoring; mathjs has no length().
- [Relation Builder decomposition](relation-builder-decomposition.md) — entry module has no exports; extract via import-back with identical names → zero call-site/deps churn; verify with vite build.
- [View-state decoupling](view-state-decoupling.md) — live view = rel_options.uiState (getters/setters); top-level rel_options.* = persisted default only; setters no longer triple-write; saveCurrentViewAsDefault bridges uiState→default.
- [DataPot epistemic UI](datapot-epistemic-ui.md) — UI surfaces read singleton op-log registry in datapot-panel.js; sync-panel header+modal pattern; actor=window.currentUser; datapot i18n intentionally fallback-only until i18n slice.
- [View-mode field hosts](datapot-view-mode-field-hosts.md) — scalar fields carry no data-col in view dialog; generateRowFormattedContent now tags wrappers with data-field-col for per-column injection.
- [Material custom decks](material-custom-decks.md) — teacher-authored decks in localStorage; lens grouping/getDeck must read getAllDecks() live, not the built-in DECKS const.
- [DataPot timeline DOM tests](datapot-timeline-dom-tests.md) — jsdom is a devDep; testid keys sanitize `__objective__`→`-objective-`; atime is system-assigned so patch op.atime post-insert to test the time-travel slider.
- [Conditional visibility in view mode](conditional-view-mode.md) — read-only dialogs (view/copy/print) use applyConditionalVisibility (showhide-only); initConditionalRules stays edit/new only so setvalue never mutates data while viewing.
- [Demo reference kind routing](demo-reference-kind-routing.md) — pointer generates at top-level; association maps to `relation` so its reference path is reachable only via bundle members.
- [Illustration allowlist drift](illustration-allowlist-drift.md) — material-deck illustration guard's PENDING_ILLUSTRATION_TOPICS self-prunes; unrelated tasks fail npm test when topics get illustrated → prune/empty it.
- [Relation display-logic tests](relation-display-tests.md) — cell-format/table/relation-instance need jsdom (not fake-dom) + dep-injection stubs; set window.t/tf, reset body between cases, use Table+Pivot for switch tests.
- [Import dual path](import-dual-path.md) — import.js validates/aggregates in two parallel places (pure importRowsInto* + dialog build*Flow); severity changes must touch both or tests pass while UI diverges.
- [Import CSV double-wrap bug](import-csv-double-wrap.md) — processFile does `[parseCSV()]` but parseCSV already returns an array → currentTable.rows undefined, CSV dialog upload throws; drive dialog tests with JSON.
- [rel_options merge dual path](rel-options-merge-dual-path.md) — parseRelation + initRelationInstance both merge rel_options; use shared mergeRelOptions(constants.js) keyed off DEFAULT_REL_OPTIONS so no path drops a saved field.
- [Validation report localization](validate-report-i18n.md) — harness pins window.currentLang; validator must set it per-request from payload language/idioma before any t()/tf() message, default pt.
- [Deck card preview testing](deck-card-preview-testing.md) — material.js isn't node-importable (CSS imports); preview/thumbnail builders extracted to material/deck-card.js so they're unit-testable; mounted decks must be destroyed (exit button) to clear the engine's 1s timer or the test process hangs.
- [Decks store needs Postgres](decks-store-postgres.md) — material-decks-server tests 500 with "relation decks does not exist" until `npm run db:push`; deck store moved from in-memory to Drizzle/Postgres.
- [Deck owner-only runtime fields](deck-owner-only-runtime-fields.md) — owner-only signals (_favoriteRoster/_favoriteNew) must be deleted in BOTH saveDeck persist AND decorate's non-owner branch or they leak to colleagues.
- [escapeHtml vs fake-dom](escapehtml-fake-dom.md) — escapeHtml round-trips textContent→innerHTML through a DOM node; fake-dom doesn't reflect it (returns ''), so extracted render modules must inject escapeHtml as a dep.
- [Derived section inline-validation testing](derived-section-testing.md) — buildDerivedSectionImpl ctx-extraction for jsdom tests; empty formula stays silent inline (only save-time rejects).
- [Demo rows use negative local ids](demo-row-local-ids.md) — generated demo rows get NEGATIVE numeric ids so the sync diff surfaces them as CREATEs; isLocalId ignores string "-1".
- [DataPot inbox jsdom tests](datapot-inbox-dom-tests.md) — stub global.setInterval before init (poll hangs node --test); badge only refreshes on mutation; deciding removes item from your own inbox.
- [NUL keys in DOM attributes](nul-key-dom-attribute.md) — overwriteKey/allowlist keys use \u0000 separators; round-tripping them through an HTML attribute via innerHTML rewrites NUL→U+FFFD, silently breaking key matches. Rebuild keys in JS, don't read them back from data-*.
- [Validate page i18n](validate-page-i18n.md) — validate.js reads window.t at call time; page loads relation-translations.js via classic <script>; jsdom tests must re-import the engine cache-busted per fresh window (module imports bind to first window only).
- [Testing CSS-importing entry modules](testing-css-importing-entry-modules.md) — to test a page entry's real DOM wiring under node --test, module.register() a CSS-stub loader, then dynamic-import + jsdom + dispatch DOMContentLoaded (no extraction needed).
- [Server store durability](server-store-durability.md) — decks/progress/feedback are Drizzle/Postgres; sync stays in-memory (sync ingestBatch is called synchronously by a test + client localStorage is its source of truth).
- [Sync op-log durability tradeoff](sync-store-durability-tradeoff.md) — sync store stays synchronous in-memory + serialized async write-through + startup hydration; full-async would clobber parallel test files sharing one Postgres table.
- [DataPot i18n coverage test](datapot-i18n-coverage-test.md) — concatenated relation.datapot.* keys scan as the bare prefix; register them in the test's DYNAMIC_KEY_FAMILIES or it fails MISSING KEY.
- [Import-retry editor read-back](import-retry-editors.md) — captureEdits reads `.import-retry-input` `.value`; searchable assoc picker keeps id on a hidden carrier + visible search input, wired post-render by idempotent wireRetryAssocPickers.
- [Imported association resolution](imported-association-resolution.md) — import converts picked counterpart id→assoc object via buildImportedAssociation; convert AFTER validation + id assignment (sync needs row id); dual path.
- [Conditional/SetValue editor empty rows](conditional-editor-empty-rows.md) — condition/action/rule editors render no editable rows for empty arrays (only an "add" button); DOM tests must seed a row or click add first.
- [Reciprocal FK remap on create-ack](reciprocal-fk-remap-on-ack.md) — applyAcks must remap other records' back-link foreign keys (entity+foreign_key cells) from old negative localId→serverId, not just the row's own id.
- [i18n key guards](i18n-key-guards.md) — forward guards check dict keys have all langs; reverse guard scans source refs exist; dynamic prefixes (end in . or _) enumerated or allowlisted.
- [node --test neon pool hang](test-suite-neon-pool-hang.md) — suite hangs after summary because DB tests leave the singleton neon pool open; fix = `after(()=>pool.end())`. NOT fetch/keep-alive.
- [Lookup re-point option-backed value check](lookup-repoint-option-backed.md) — re-pointing a lookup filter onto an enum/select target flags out-of-range values; option keys come from the counterpart entity, null=free text.
- [jsdom FileReader timing](jsdom-filereader-timing.md) — FileReader.onload settles over ~3 macrotask turns; one setTimeout(0) flush() races it → empty read. Poll with flushUntil(predicate).
- [Cards view derived formatting](cards-derived-formatting.md) — card view uses formatCellValue (NOT derived-aware); derived select/number must format from resolveDerivedCell().options, unlike the table view.
- [Dialog lookup+validation integration](dialog-lookup-validation-integration.md) — one assoc edit → lookup display + field-validation via real showRowEditDialog; lookup needs card-1 so drive it w/ rebuildAssociations; set columnDependencies + stub setInterval; not_empty won't clear on assoc removal.
- [Headless print fragmentation test](headless-print-fragmentation-test.md) — verify paper-form page-breaks vs real Chromium: nix chromium + puppeteer-core PDF + pdfjs per-page text markers; auto-skip when no browser; extract print CSS from source to stay pinned.
- [Post-mutation grid re-render](post-mutation-rerender.md) — row-operations renderTable() is the single post-edit refresh for ALL grid views; must dispatch on getCurrentView or Spreadsheet/Cards silently won't update.
- [Pot header panels](pot-header-panels.md) — Datapots/Actionpots/Structurepots modals share pot-panel-base.js; per-state i18n keys must be full-literal maps passed as vars to tt() to dodge the dynamic-prefix scanner.
- [Template visibility gating](template-visibility-gating.md) — show_templates on by default; mergeRelOptions SEEDS the 4 template ops, getEffectiveAlwaysVisibleOptions only strips (no force-append) so per-relation uncheck works.
- [Spreadsheet custom Excel fns](spreadsheet-custom-fns.md) — fast-formula-parser lacks XLOOKUP/XMATCH/MATCH/SWITCH/TEXTJOIN; register via `functions:` config; helpers (FormulaHelpers/Types/FormulaError) are static props on FormulaParser. Also: ssFormats/ssRowHeights must be in saveCurrentViewAsDefault fields or "save as default" drops them.
- [Merge candidate validation](merge-candidate-validation.md) — separate source-choice radios from editor controls; validate a cloned candidate at its post-removal row index because evaluateRow applies corrections in place.
- [Manual row order & dual row menus](manual-row-order.md) — manual order uses Coluna_Order when present else top-level rel_options.manual_order (avoids integrity.js order warning); row menus live in both row-operations.js and table-instance.js.
