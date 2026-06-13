---
name: Lookup attribute validation
description: How lookup references resolve and how cycle/eligibility validation hooks in (relation builder)
---

# Lookup attributes & their validation

- A `lookup` att does NOT itself store the referenced record. Its `lookup.path` (e.g. `"FatherID.Name"`) has a first segment that is an **association** att (cardinality_max=1) on the same entity — that association holds the real foreign key (`assocVal.items[0][2]`). The remaining segments traverse to a display attribute on the counterpart entity.
- Therefore any "a record can't be its own ancestor" / eligibility logic must follow the **association chain**, not the lookup value. Cycle detection follows the same-named first segment across entities, keying visited nodes as `entityName#id` (qualify by entity to avoid cross-entity id-collision false positives). Pattern mirrors inheritance.js `getIsAChain` Set protection.
- Eligibility config lives nested under `att.lookup.eligibility` = `{ prevent_cycles, exclude_self, target_filters:[{column,op,value}] }`. Defaults in `DEFAULT_LOOKUP_ELIGIBILITY` (constants.js). Nested key is NOT checked by integrity.js KNOWN_ATT_KEYS (only top-level att keys are).
- `core/lookups.js` exports `detectLookupCycle`, `getLookupEligibility`, `validateLookupConstraints` (returns i18n-agnostic `{key,params}` descriptors translated by caller). Wired into `runRowValidations` in `core/validation.js`.

**Gotcha:** `runRowValidations` (validation.js) is the central row validator but was historically imported into relation-builder.js without being called in the save flow (save in `ui/row-operations.js`). Adding a check to `runRowValidations` only takes effect wherever that function is actually invoked — verify the call site if a new validation seems to not fire on save.
