---
name: i18n tf() placeholder brace gotcha
description: When a translated message's literal text contains brace tokens, use t() not tf()
---

# tf() vs t() and literal braces

`window.tf(key, vars)` (in `client/src/relation-translations.js`) substitutes
placeholders by running, for each var key `k`, a global regex replace of
`{k}` in the translated string. `window.t(key)` does NO substitution.

**Rule:** If a message's literal text legitimately contains brace tokens that
are NOT meant as placeholders — e.g. an i18n-object example like
`{pt: "...", en: "..."}` — resolve it with `t()`, never `tf()`. If you pass
such a string through `tf()` with a var named `pt`/`en`/etc., the regex will
mangle the literal braces.

**Why:** During the Integrity Check i18n pass, `relation.integrity.title_not_i18n`
holds the example text `{pt: "...", en: "..."}`. It is intentionally a no-vars
`t()` call so the example renders verbatim.

**How to apply:** Before converting an inline message to `tf()`, check whether
its text contains `{...}` that are content rather than substitution slots. If so,
keep it on `t()`.
