---
name: Import has two parallel code paths
description: Why import behavior changes must be made in two places — pure functions and the dialog flow.
---

Import preparation must stay shared between the direct API, the mapping preview and the editable review. Keep tests for both direct and dialog commits.

**Why:** validation applies corrections in place; preparing from raw data twice can change what was reviewed. Aggregation, user notices, and committing are still separate in the two paths.

**How to apply:** exercise real CSV uploads in dialog tests as well as direct helpers. Use a private candidate for validation and never run association sync or virtual write-back in preview.
