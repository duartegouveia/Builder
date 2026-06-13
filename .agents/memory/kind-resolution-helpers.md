---
name: Kind resolution helpers (raw kind vs type)
description: Two distinct canonical column-kind resolvers; using the wrong one silently breaks kind-string comparisons.
---

There are TWO canonical resolvers for an attribute's kind, and they are NOT interchangeable:

- `getActiveKind(colValue)` (core/column-introspection.js) → the **raw active kind** (`_active_kind || attribute_kind[0]`), e.g. `'association'`, `'group'`, `'bundle'`. No type mapping.
- `resolveColumnKind(colValue)` / `resolveKindType(kind)` → the **internal type token** via `ATT_KIND_MAP`, e.g. `'association' → 'relation'`. `resolveColumnKind` is literally `resolveKindType(getActiveKind(colValue))`.

**Why:** Several kinds map to a different type token (`association→relation`). Code that compares an active kind against kind identifiers (`=== 'association'`, container checks `=== 'group'`, `cleanMultiKindForSave` which reads cell data keyed by raw kind) MUST use `getActiveKind`. Routing those through `resolveColumnKind` silently returns the type token and breaks the comparison/lookup. Container kinds (group/tabsheet/accordion) and collections (set/bag/tuple) self-map, so they happen to survive — `association`/`pointer` do not.

**How to apply:** When consolidating inline `att._active_kind || att.attribute_kind[0]` copies: if the result is compared against a kind string or used as a key into the att/cell, use `getActiveKind`; only use `resolveColumnKind`/`resolveKindType` when the intent is a type token (the `ATT_KIND_MAP[k] || k` pattern).

The server integrity harness (server/validate/harness.js) mirrors both helpers and registers them into `window._rb`; integrity.js reaches them via `_rb('getActiveKind')` / `_rb('resolveColumnKind')`, so adding a new resolver there means registering it in the harness too.
