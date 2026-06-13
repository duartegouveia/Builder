---
name: Demo reference (pointer/association) kind routing
description: Why association reference cells are only generated via bundle members, not top-level columns, in the demo data generator.
---

# Demo reference generation: pointer vs association routing

The demo generator (`client/src/core/demo.js`) has a shared reference path
(`collectReferenceCandidates` / `pickReferenceCount` / `generateReferenceCellValue`
/ `referenceHasResolvableTargets`) that handles both `pointer` and `association`
kinds. But the two kinds reach it differently:

- **pointer** stays its own kind through `resolveColumnKind` (constants map
  `pointer` → `pointer`), so a top-level pointer column flows through
  `generateDemoDataForEntity` and is generated as a reference.
- **association** maps to the internal `relation` kind (`ATT_KIND_MAP['association'] = 'relation'`).
  So a *top-level* association column resolves to kind `relation` and is
  **skipped** (classified `type`/relation), never generated as a reference.
  The association branch of the reference generator is only reached via a
  **bundle member**, because `bundleMemberKind()` reads `attribute_kind[0]`
  raw (no `resolveKindType`), keeping it as `association`.

**Why it matters:** the top-level `kind === 'association'` checks in
`generateDemoDataForEntity` / `getColumnGenerationInfo` are effectively dead for
normally-resolved columns. When testing or extending reference generation, test
pointer at top-level and association through a bundle member.

**How to apply:** tests in `tests/demo-reference-generation.test.js` follow this
split. Stub `getPointerConfig` / `getAssociationConfig` / `all_entities` via
`setDemoDeps`. `pickReferenceCount`: lo = max(1, cardMin), hi = (cardMax == null
? min(3, available) : min(cardMax, available)), both clamped to `available`;
returns 0 only when no candidates. Pointer rows use positive ids, association
rows use negative ids (local/unsaved convention).
