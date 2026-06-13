---
name: Demo reference (pointer/association) kind routing
description: How association reference cells are generated in the demo data generator, including top-level columns (structural detection) vs bundle members.
---

# Demo reference generation: pointer vs association routing

The demo generator (`client/src/core/demo.js`) has a shared reference path
(`collectReferenceCandidates` / `pickReferenceCount` / `generateReferenceCellValue`
/ `referenceHasResolvableTargets`) that handles both `pointer` and `association`
kinds. The two kinds reach it differently:

- **pointer** stays its own kind through `resolveColumnKind` (constants map
  `pointer` → `pointer`), so a top-level pointer column flows through
  `generateDemoDataForEntity` and is generated as a reference.
- **association** maps to the internal `relation` kind (`ATT_KIND_MAP['association'] = 'relation'`),
  so a top-level association column never resolves to the literal `association`.
  It is detected **structurally** instead, via `resolveReferenceKind(kind, att)`:
  kind `relation` + `isAssociationAtt(att)` → `association`. Both
  `generateDemoDataForEntity` and `getColumnGenerationInfo` route through
  `resolveReferenceKind`, so a resolvable top-level association column is generated
  / classified generate/reference just like a pointer.
- A **bundle member** reaches the association branch directly: `bundleMemberKind()`
  reads `attribute_kind[0]` raw (no `resolveKindType`), keeping it `association`,
  so no structural detection is needed there.

**Why it matters:** a literal `kind === 'association'` check is dead for a
normally-resolved top-level column (it resolves to `relation`). Detection must go
through `resolveReferenceKind` / `isAssociationAtt`, not a literal kind compare.
The runtime wires `isAssociationAtt` into `setDemoDeps` (relation-builder.js); if a
test omits it, top-level association columns will silently look "skipped".

**How to apply:** tests in `tests/demo-reference-generation.test.js` cover three
routes — pointer (top-level), association (top-level, structural detection), and
association (bundle member). `BASE_DEPS` must include `isAssociationAtt` to mirror
the runtime. Stub `getPointerConfig` / `getAssociationConfig` / `all_entities` via
`setDemoDeps`. `pickReferenceCount`: lo = max(1, cardMin), hi = (cardMax == null
? min(3, available) : min(cardMax, available)), both clamped to `available`;
returns 0 only when no candidates. Pointer rows use positive ids, association
rows use negative ids (local/unsaved convention).
