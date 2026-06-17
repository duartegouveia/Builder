---
name: Template action visibility gating
description: How the four template ops (Manage/Enter/Exit/Apply) become visible per relation and why the merge seeds them instead of getEffectiveAlwaysVisibleOptions force-appending.
---

# Template action visibility gating

`show_templates` is the single authoritative gate for the four template ops
(Template Manage/Enter/Exit/Apply). Templates are ON by default
(`DEFAULT_REL_OPTIONS.show_templates = true`).

The four ops are **seeded into `general_always_visible_options` by
`mergeRelOptions`** (additively, no dups) when `show_templates` is true — NOT
baked into the raw `DEFAULT_REL_OPTIONS.general_always_visible_options`
checklist, and NOT force-appended by `getEffectiveAlwaysVisibleOptions`.

`getEffectiveAlwaysVisibleOptions` (view-render.js) just passes the live
checklist through and only *strips* template ops when `show_templates` is off.

**Why:** if `getEffectiveAlwaysVisibleOptions` re-adds the template ops (the old
behavior), unchecking one in the Structure checklist has no effect — the actions
menu re-shows it. Seeding once at merge time + a pass-through effective resolver
makes the menu state == the checklist state, so per-relation uncheck works.

**How to apply:** all relations (menu, CDM, Schema.org, demo, brand-new) flow
their rel_options through `mergeRelOptions`, so changing template defaults is a
one-place edit. Keep seeding append-only. An explicit `show_templates: false`
(or `resolveShowTemplatesFlag` resolving false) must skip the seeding. Per-relation
uncheck is in-session only for code-defined relations (their rel_options are
re-parsed on each load, so the seed re-applies) — persistence is a separate concern.
