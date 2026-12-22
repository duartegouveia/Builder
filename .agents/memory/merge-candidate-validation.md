---
name: Merge candidate validation
description: Safe patterns for validating record-merge candidates without confusing source controls with field editors or shifting row indexes.
---

Record-merge dialogs can place source-choice radios before the destination editor in the same field, and both may carry a `data-col`. Use explicit, distinct markers for source choices and editable controls; never resolve a merge editor with a generic `data-col` selector.

Build the post-merge relation from original row indexes, replacing the destination at its original index before filtering removed source indexes. Compute the destination's new index from that resulting array and pass it to validation. Filtering first and then comparing shifted indexes can omit the candidate.

**Why:** The field validator applies corrections to the row it receives by default, so it must receive an isolated candidate. The removal of rows before the destination also changes its index in the validation state.

**How to apply:** For merge or other batch operations, clone destination values, resolve controls by explicit role, construct the complete remaining relation from original indexes, then validate before changing stored rows.
