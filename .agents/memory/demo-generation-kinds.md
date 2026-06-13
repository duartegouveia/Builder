---
name: Demo data generation — kind handling
description: How the demo generator treats bundle/derived/reference kinds and per-column overrides.
---

The demo data engine (`client/src/core/demo.js`) classifies columns via
`getColumnGenerationInfo` and generates via `generateDemoDataForEntity(st, count, columnConfig)`.

- **bundle** → generate a structured object keyed by member name (recurses into nested members).
  Number-kind members must be unwrapped to a **raw scalar** (`{input,value,error}.value`), because
  bundle leaf inputs/storage (`buildBundleLeafInput`) expect a primitive for number/int/float, unlike
  top-level number columns which keep the wrapped object.
- **derived/computed** → never generated; left null so recompute machinery fills it.
- **association/pointer/lookup** (and relation/file/group) → left explicitly null (no synthesized refs).
- Per-column override config shape: `{ [colName]: { skip?, fn?, distribution? } }` — `fn` is a named
  generator (string-like cols), `distribution` drives numeric cols.

**Why:** bundle and derived are NOT yet registered in `ATT_KIND_MAP` (constants.js) — their att-kind
tasks are still draft. So detection is intentionally defensive: bundle via `att.bundle.members` /
`att.object.properties`; derived via `att.derived || att.expression || att.formula`. This keeps the
generator forward-compatible whether or not those kinds become first-class.

**How to apply:** if bundle/derived become real ATT_KIND_MAP kinds later, the existing kind===
checks already cover them; the att-shape fallbacks remain harmless. String values are length-clamped
to `length_min`/`length_max` after generation.
