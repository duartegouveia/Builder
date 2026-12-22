---
name: Lessons (Aulas) milestone engine
description: How the declarative self-learning engine detects action completion and runs the demo; the non-obvious timing/state constraints.
---

# Lessons self-learning engine (declarative milestones)

Each `interface_class_action` row carries a `Guide` object cell:
`{v, milestone:{on:[events], target?, match:'self'|'closest', requires?, outside?[], key?[], nonEmptyValue?, custom?}, demo:{steps:[{target,click}|{clickOutside,requires}], repeatable}}`.
The entity (inline Guide cell), not `.local/guides.json`, is the source of truth.

## Completion detection (lesson-panel.js)
- ONE set of document-level **capture-phase** listeners (installed once, never removed) over a union of event types inspects the single currently *armed* milestone. Arm/disarm is a variable swap — no per-action `window.__teardown_*`, no per-action listeners. Only explicit Tentar arms an action; loading progress or returning from Mostrar must not arm it.
- `mouseenter` milestones are detected via document-level **`mouseover`** (mouseenter doesn't delegate).
- The demo never dispatches real DOM events (cursor animation + scale only), so it cannot trip the detector; completion only happens when the *user* acts.

## Sort custom predicates — the timing trap
**Why:** the detector listens in capture phase, which fires BEFORE the app's own bubble-phase sort handler updates state. Reading sort state synchronously sees the *old* value.
**How to apply:** for `milestone.custom` (sort_asc/desc/remove/simple/multi/clear) defer the check ~40ms (`setTimeout`) then read **`st.sortCriteria`** (the live legacy top-level array of `{column,direction}` — NOT `getSortCriteria(st)`/`uiState.n`, which is a separate field). Capture `shiftKey` and the clicked `.relation-th-sortable` col at event time. simple=!shift & col present; multi=shift & crit.length>=2; clear=crit empty.

## Guided practice isolation
**Why:** The user requires that showing, repeating, cancelling and resetting never credit progress, and writes never reach the project, providers or sync.
**How to apply:** Keep the temporary relation outside all instance registries. Share pure operations instead of attaching the normal project handlers. Preserve the mounted panel across demonstrations so returning to practice cannot implicitly re-arm detection.

## Tests
- Suite runs on Node's built-in runner (`npm test` → `node --test test/`), no extra deps (project is plain JS, no framework). Detector predicates `milestoneEventArmed`/`milestoneSyncMatch`/`checkSortCustom` are exported from lesson-panel.js purely for testing; tiny DOM doubles in `test/helpers/fake-dom.js`.
- A structural guard validates every `interface_class_action` Guide cell. Non-obvious valid shapes the guard must keep allowing: sort `custom` milestones also carry a `target` (column header, for the demo); a keydown milestone may have only a `key` filter and no selector ("press Escape anywhere"). So custom+target is fine; `outside`+`target` is the only mutually-exclusive pair.

## Progress persistence
- Treat the historical balance as a floor, not credit to add to the union of lessons. Migrate each device separately before combining histories.
**Why:** An old shared action timestamp cannot be attributed using evidence from a different device or a later session. Keep unresolved timestamps separate even after a learner repeats the step.
**How to apply:** Exercise HTTP progress tests against a disposable database only; never use a global reset for isolation. A local socket-only PostgreSQL cluster needs the node-postgres Drizzle adapter in place of the managed WebSocket driver during tests.

## Local spreadsheet practice
Keep practice credit independent from the synced course, even when both are listed together in Aulas.
**Why:** The learner must be able to start in any order without unlocking unrelated units, changing existing levels or sending training results to services.
**How to apply:** Count points and calculate thresholds within each profile separately. Use a fresh practice context on restart but keep the current one across a demonstration. Browser checks of the training frame in development can show a blocked live-reload socket: the network ban is intentional.
