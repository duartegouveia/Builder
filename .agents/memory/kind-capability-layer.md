---
name: Kind capability layer
description: Canonical place to ask what an attribute kind can do (render/edit/validate/calculate) in the Relation Builder type system.
---

`client/src/core/kind-registry.js` is the single canonical source for kind capabilities.
Consumers should call `getKindCapabilities(kind)` instead of re-deriving answers from
`ATT_KIND_MAP`, `KIND_REGISTRY`, or hardcoded kind lists.

- `ATT_KIND_MAP` (constants.js) = the exhaustive *known kinds* enumeration + kind→internal-type resolver. A kind absent here is "unknown".
- `KIND_REGISTRY` (kind-registry.js) = per-kind custom logic for *specialized* kinds ONLY (guid, ulid, credit_card, bank_account, isbn, regular_expression, fid). Standard kinds (string/number/date…) are intentionally NOT registered — absence does NOT mean unknown.
- `getKindCapabilities(kind)` → `{kind, type, known, render, edit, validate, calculate}`.
  - `edit` false for CONTAINER_KINDS, 'button', and audit kinds.
  - `validate` true if a registered validate method exists OR resolved type ∈ {number,email,tel,url,i18n,object}.
  - `calculate` true for expression kinds (numeric/proposition/set) or 'lookup'.

**Why:** before this layer, modules each re-derived kind behavior from raw maps/hardcoded lists and disagreed.
**How to apply:** kind-registry imports constants (one-directional, no cycle). Add new capability questions here, not in consumers.

Contract doc: `docs/att-type-system-contract.md`.
