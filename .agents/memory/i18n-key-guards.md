---
name: i18n key guards
description: How the Relation Builder translation guard tests are structured (forward vs reverse) and how dynamic keys are handled.
---

# Translation key guard tests

The dictionary is `window.RELATION_TRANSLATIONS` (flat `relation.*` keys → per-lang
objects) loaded as a side-effecting script (`client/src/relation-translations.js`).
Fallback chain is `entry[lang] → en → pt → key`, so a defect is silent.

Three guards, complementary:
- **Forward, all keys**: `tests/translation-coverage-all.test.js` — every key in the
  dict has a non-empty string for all six langs (pt,en,es,fr,it,de). `KNOWN_INCOMPLETE`
  allowlist only shrinks.
- **Forward, datapot subset**: `tests/datapot-translation-coverage.test.js`.
- **Reverse**: `tests/translation-references-exist.test.js` — scans source for
  references and asserts each referenced key *exists*.

## Reverse guard mechanics
- Scans `t()/tf()/tt()` first string arg + `data-i18n` / `data-i18n-placeholder` /
  `data-i18n-title` attrs, restricted to the `relation.*` namespace.
- A captured literal ending in `.` or `_` is a **dynamic prefix** being concatenated
  with a runtime value; everything else is a **complete key**.
- Dynamic prefixes must be classified: `DYNAMIC_KEY_FAMILIES` (closed suffix set,
  every concrete key required) or `DYNAMIC_PREFIX_ALLOWLIST` (open/data-driven, skipped
  with a reason). Unclassified or stale (no-longer-referenced) prefixes fail.

**Why:** `data-i18n-attr` is an attribute *name* and `data-i18n-vars` is JSON — neither
is a key, so the attr regex deliberately matches only `=`, `-placeholder`, `-title`.

**How to apply:** when you add a `t('relation.x.' + val)` pattern, add its prefix to one
of the two lists or the reverse guard fails. The scope is intentionally t/tf/tt + data-i18n
only — helpers like `buildHelpIcon(titleKey, descKey)` pass keys positionally and are NOT
scanned.
