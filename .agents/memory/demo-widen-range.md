---
name: Demo widen-range quick-fix
description: How the demo dialog's "Widen column range" quick-fix + undo decides the new bounds and where it writes.
---

# Demo "Widen column range" quick-fix (+ undo)

The demo "Generate data" dialog's inline range advisory (shown when a chosen
distribution would clamp against the column's `att.number` min/max) carries a
one-click **Widen column range** button, with a one-click **Undo** toast.

## Key decisions / gotchas

- **Widen target is the advisory threshold, not full support.** `suggestWidenedBounds`
  (core/demo.js) pushes each offending bound out only until the *residual clamped
  tail* drops to `WIDEN_TARGET_TAIL` (= `CLAMP_SIDE_EPSILON/2`), i.e. just under
  what makes `getDistributionRangeWarning` fire — NOT until the bound covers the
  distribution's whole support. So for `uniform {min:10,max:200}` clamped at
  `max:100` the suggestion is ~199, not 200. Tests that assert "bound >= support
  top" are wrong; assert "bound moved outward + round-trips advisory to null".

- **Source of truth is `att.number.min/max`.** The widen is a structure edit:
  it writes the column's `att.number` bounds (deleting the key when the new bound
  is null, so undo can restore a previously-unbounded side). It is gated by the
  same `checkPermission('relation', entity, 'update', user)` as "remember default".

- **Editor bounds are mutable + decoupled.** `createDistributionRowsEditor`
  (ui/distribution-rows.js) takes `onWidenRange` and exposes `setBounds(min,max)`.
  The caller mutates the column, then calls `setBounds` so every row's advisory
  re-evaluates (hides after widen, re-shows after undo). The editor itself never
  touches the column — it only reports the clicked row's `{dist,params,colMin,colMax}`.

- **Undo uses showToast's 4-arg form** `(msg, type, duration, {actionLabel, onAction})`
  reusing key `relation.toast.undo`. advanced-search.js's local `showToast` wrapper
  must forward all 4 args (it historically dropped duration/options).

**Why:** the feature was built to make the widen safe to try by accident; the
threshold-not-support detail is the easy thing to get wrong when reasoning about
or testing it.
