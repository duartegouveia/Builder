---
name: Pot header panels
description: Shared scaffolding + i18n-scanner-safe pattern for the Datapots/Actionpots/Structurepots header modals.
---

# Pot header panels (Datapots / Actionpots / Structurepots)

The three Relation Builder header buttons that open global modal panels share
`client/src/ui/pot-panel-base.js` (button injector + overlay lifecycle + `.pot-*`
CSS + `dialogShell`). New layer panels should reuse it rather than re-deriving
the sync-panel pattern.

- **Button placement**: `ensurePotButton` inserts before `#preferences-btn` with
  class `header-control-btn`, mirroring sync/inbox buttons. Idempotent.
- **Lifecycle**: `createPotPanel({render})` calls `render(overlay, ctl)` on every
  open and on `ctl.render()` (re-render after state change). The base auto-wires
  backdrop click, Escape, and any `[data-pot-close]` element. Use `onClose` for
  teardown (e.g. structurepot graph view's `destroy()` to stop its play timer).
- **Singletons**: actionpot/structurepot registries are process-wide lazy
  singletons (`getActionpotRegistry`/`getStructurepotRegistry`), mirroring
  datapot's `getDatapotRegistry`. Nothing registers actionpots/structurepots at
  runtime yet → those panels show empty states by design.

## i18n dynamic-prefix scanner trap
`tests/translation-references-exist.test.js` scans source for literal
`t/tf/tt('relation.X.y')` strings; any literal ending in `.`/`_` is treated as a
dynamic prefix that must be classified or it fails. For per-state/per-type
labels, **do not** build the key by concatenation inline. Instead keep an object
map of FULL literal keys and pass the looked-up value as a *variable* to `tt()`:

    const STATE_LABEL_KEYS = { ready: 'relation.actionpot.state_ready', ... };
    tt(STATE_LABEL_KEYS[state], fallbackMap[state]);

The scanner sees only complete literals (each key appears verbatim in the map),
so no dynamic prefix is emitted and `translation-coverage-all` still requires all
6 langs per key.
