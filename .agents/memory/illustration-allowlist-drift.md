---
name: Illustration allowlist self-pruning drift
description: Why npm test can fail for unrelated work due to the material-deck illustration backlog guard.
---

The material training-deck illustration guard keeps a `PENDING_ILLUSTRATION_TOPICS`
allowlist of topics not yet illustrated, and asserts each listed topic is BOTH a
real method-variant topic AND currently has zero illustrations. The list "can only
shrink."

**Why this bites unrelated tasks:** illustrations land in `material/decks/` from
parallel work. When a topic in the allowlist becomes illustrated, the guard fails
with "topic X is now illustrated; remove it from PENDING_ILLUSTRATION_TOPICS" — so
`npm test` can go red on a task that never touched material decks.

**How to apply:** treat it as required maintenance, not a regression in your work.
Prune the now-illustrated topic(s); if every method-variant topic is illustrated,
set the allowlist to `[]` (the guard then enforces illustrations on all of them).
Verify with a small node import of `content-registry.js` checking which topics have
no slide carrying `image.svg`.
