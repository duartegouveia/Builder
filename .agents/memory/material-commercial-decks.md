---
name: Material commercial decks
description: How the commercial/sales presentation decks (client/src/material) are authored and registered.
---

# Material commercial presentation decks

Topics live in `client/src/material/topics/<id>.js`, each exporting one UPPER_SNAKE const = result of `defineTopic(spec)` (helper in `client/src/material/topic.js`).

- `defineTopic` takes a single topic spec (shared meta + example + handout + `variants:{2,5,10,20}`) and returns an ARRAY of 4 deck objects (ids `<id>-2min`...`-20min`, title suffixed ` · N min`, `estimatedMinutes=N`).
- `content-registry.js` imports each topic const into `TOPIC_DECKS`, then `DECKS = [..foundation samples, ...TOPIC_DECKS.flat()]`. Adding a topic = author file + add import + add to TOPIC_DECKS + ensure every feature tag has a `FEATURE_LABELS` entry (bilingual).
- One deck is reused across all 3 hub lenses (interface/level/features) by `groupByLens` — you do NOT author per-lens copies.
- Examples: inline curated relation (`example.relation`, opens /relation.html via token) OR `example.href` to a page (Relation=/relation.html, Error Propagator=/logic.html, Logic Builder=/index.html, Agenda=/agenda.html, Keyboard=/keyboard.html).

**Why:** each duration must be a coherent standalone story (not a truncation), so variants carry distinct slide ids/angles, not subsets.

**How to apply:** verify after wiring with `node --input-type=module -e "import {DECKS,FEATURE_LABELS} from './client/src/material/content-registry.js'..."` to check counts/variants/missing labels; foundation (engine/hub/launcher/handout) is reuse-only, never modify.
