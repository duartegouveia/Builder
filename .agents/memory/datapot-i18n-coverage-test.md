---
name: DataPot i18n coverage test & concatenated keys
description: Why building a relation.datapot.* translation key by string concatenation can fail tests/datapot-translation-coverage.test.js.
---

The guard test `tests/datapot-translation-coverage.test.js` regex-scans the
DataPot UI modules for `relation.(datapot|sync).[A-Za-z0-9_.]+` and requires
each match to exist for all six languages.

**Gotcha:** the char class includes `_`, so a key built by concatenation like
`t('relation.datapot.timeline.span_unit_' + key)` is scanned as the bare prefix
`relation.datapot.timeline.span_unit_`, which has no dictionary entry → test
fails with "MISSING KEY".

**How to apply:** when you add a concatenated (suffix-by-value) translation key
to a DataPot UI module, register it in that test's `DYNAMIC_KEY_FAMILIES` map
(prefix → list of concrete suffixes), exactly like `validity_`/`decision_`/
`stance_`. The test then expands the family and also asserts the bare prefix
still appears in source.
