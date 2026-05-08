// ─── Datapot — Epistemic Layer (Slices 1–2) ────────────────────────────────
// Implementation of the DataPot epistemic layer master plan
// (.local/tasks/datapot-epistemic-foundation.md).
//
// Slice 1 — in-memory op log foundation: data structures used by every
// subsequent slice (op log per relation, indices by (record, attribute) and
// by parent_id, negative-id allocator, common op fields with system-assigned
// `atime`).
//
// Slice 2 — `set` op semantics for `datapot_objective` and/or
// `datapot_temporal` attributes: validated `set` constructor with `value`
// and optional `btime { since, until }` (only when temporal), plus a simple
// `getLatest` query returning the most recent `set` value. No perspectives,
// no time_blocks, no actor/threshold logic yet — those come in slices 3+.
//
// What is in scope here:
//   * Conceptual `Datapot` ref keyed by (relation, record, attribute).
//   * Op type constants (`set`, `belief`, `justified`, `accept`, `reject`,
//     `confirm`, `refute`). `get` is a query, never persisted.
//   * Per-relation in-memory op log, separate from "live" data.
//   * Indices by (record, attribute) for fast lookup.
//   * Negative-id allocator (mirrors the negative record-id convention used
//     for unsynced records).
//   * Common op fields: `id`, `datapot_ref`, `op_type`, `atime` (always set
//     by the system clock; never settable for accept/reject/confirm/refute),
//     `parent_id`, `actor`.
//
// What is intentionally NOT here yet:
//   * No payload validation per op_type (truth/falsehood ranges, btime
//     constraints, actor membership, etc.).
//   * No threshold / decisions logic.
//   * No temporal time_block algorithm.
//   * No persistence / server sync.
//   * No UI hooks.

/**
 * @constant {Object} OP_TYPES
 * Enumeration of every persisted datapot op type. `get` is intentionally
 * absent: it is a query over the log, not an op. Subsequent slices may
 * branch on `op_type` to apply type-specific validation and semantics.
 */
export const OP_TYPES = Object.freeze({
  SET: 'set',
  BELIEF: 'belief',
  JUSTIFIED: 'justified',
  ACCEPT: 'accept',
  REJECT: 'reject',
  CONFIRM: 'confirm',
  REFUTE: 'refute'
});

/**
 * @constant {Set<string>} OP_TYPE_VALUES
 * Set view of `OP_TYPES` for fast membership checks.
 */
export const OP_TYPE_VALUES = new Set(Object.values(OP_TYPES));

/**
 * @constant {Set<string>} OP_TYPES_NEVER_BTIME
 * Op types that are always recorded "now" — they cannot carry a user-supplied
 * btime nor a user-supplied atime. Enforced when constructing ops.
 */
export const OP_TYPES_NEVER_BTIME = Object.freeze(new Set([
  OP_TYPES.ACCEPT,
  OP_TYPES.REJECT,
  OP_TYPES.CONFIRM,
  OP_TYPES.REFUTE
]));

/**
 * Builds a `datapot_ref` triple identifying the conceptual datapot a given
 * op acts on. The triple (relation, record, attribute) is sufficient to
 * derive the datapot — no separate row is needed.
 *
 * @param {string|number} relation  Relation identifier (name or id).
 * @param {string|number} record    Record identifier (may be negative for
 *                                  unsynced rows).
 * @param {string}        attribute Attribute (column) name within the relation.
 * @returns {{relation:(string|number), record:(string|number), attribute:string}}
 */
export function makeDatapotRef(relation, record, attribute) {
  return { relation, record, attribute };
}

/**
 * Stable string key for a datapot ref, suitable for use as a Map key when
 * indexing the op log by (record, attribute) within a relation log.
 *
 * @param {string|number} record
 * @param {string}        attribute
 * @returns {string}
 */
export function datapotKey(record, attribute) {
  return String(record) + '\u0000' + String(attribute);
}

/**
 * Negative-id allocator factory. Mirrors the convention used for unsynced
 * record ids: ids start at -1 and decrement. A dedicated allocator per
 * relation log keeps op ids isolated; the server-sync slice (12) will swap
 * negatives for positives.
 *
 * @returns {{ next: () => number, peek: () => number, reset: (n?: number) => void }}
 */
export function createNegativeIdAllocator() {
  let next = -1;
  return {
    next() {
      const id = next;
      next -= 1;
      return id;
    },
    peek() { return next; },
    reset(n = -1) { next = n; }
  };
}

/**
 * Creates an empty per-relation op log. The log keeps:
 *   - `ops`     : ordered array of every op for this relation, in insertion
 *                 order (which is also chronological by atime, since atime is
 *                 always system-clock at insert time).
 *   - `byId`    : Map<opId, op> for O(1) lookup by id.
 *   - `byKey`   : Map<datapotKey, op[]> indexing ops by (record, attribute).
 *   - `byParent`: Map<parentOpId, op[]> for fast traversal of accept/reject/
 *                 confirm/refute/belief/justified children of a target op.
 *   - `idAlloc` : negative-id allocator scoped to this relation.
 *
 * The log is intentionally separate from the relation's "live" data so that
 * subsequent slices can replay or recompute without touching the rows.
 *
 * @returns {Object} An empty op log structure.
 */
export function createOpLog() {
  return {
    ops: [],
    byId: new Map(),
    byKey: new Map(),
    byParent: new Map(),
    idAlloc: createNegativeIdAllocator()
  };
}

/**
 * Constructs a persisted op object with the common fields filled in.
 *
 * Common fields:
 *   - `id`          allocated from the log's negative-id allocator.
 *   - `datapot_ref` (relation, record, attribute) triple.
 *   - `op_type`     one of `OP_TYPES`.
 *   - `atime`       system-clock ISO timestamp, always assigned here at
 *                   insert time; any caller-supplied `atime` is rejected
 *                   regardless of op_type (the master plan emphasises this
 *                   explicitly for accept/reject/confirm/refute, but the
 *                   invariant holds for every persisted op).
 *   - `parent_id`   id of the target op (required for belief/justified/
 *                   accept/reject/confirm/refute, null for set).
 *   - `actor`       actor performing the op (singular for accept/reject/
 *                   confirm/refute; for set/belief/justified the actors_*
 *                   arrays are stored in payload by later slices).
 *
 * Type-specific payload fields (`value`, `btime`, `truth`, `falsehood`,
 * `text`, `actors_*`, `approval_threshold`, `decisions`, ...) are NOT
 * validated here; they are merged in via `payload` and will be policed by
 * later slices.
 *
 * @param {Object} log              The relation op log returned by `createOpLog`.
 * @param {Object} spec             Op specification.
 * @param {Object} spec.datapot_ref `{ relation, record, attribute }`.
 * @param {string} spec.op_type     One of `OP_TYPES`.
 * @param {(number|null)} [spec.parent_id=null]
 * @param {*}      [spec.actor=null]
 * @param {string} [spec.atime]     Forbidden for accept/reject/confirm/refute.
 * @param {Object} [spec.payload]   Type-specific extra fields, copied verbatim.
 * @returns {Object} The freshly created op (already appended and indexed).
 */
export function createOp(log, spec) {
  if (!log || !log.byId) throw new Error('createOp: invalid op log');
  if (!spec || typeof spec !== 'object') throw new Error('createOp: spec required');
  const { datapot_ref, op_type, parent_id = null, actor = null, atime, payload } = spec;
  if (
    !datapot_ref ||
    datapot_ref.relation == null || datapot_ref.relation === '' ||
    datapot_ref.record == null || datapot_ref.record === '' ||
    datapot_ref.attribute == null || datapot_ref.attribute === ''
  ) {
    throw new Error('createOp: datapot_ref { relation, record, attribute } required');
  }
  if (!OP_TYPE_VALUES.has(op_type)) {
    throw new Error('createOp: unknown op_type "' + op_type + '"');
  }
  if (atime !== undefined) {
    throw new Error('createOp: atime is always system-assigned and cannot be supplied');
  }
  const op = {
    id: log.idAlloc.next(),
    datapot_ref: {
      relation: datapot_ref.relation,
      record: datapot_ref.record,
      attribute: datapot_ref.attribute
    },
    op_type,
    atime: new Date().toISOString(),
    parent_id,
    actor
  };
  if (payload && typeof payload === 'object') {
    for (const k of Object.keys(payload)) {
      if (k in op) continue;
      op[k] = payload[k];
    }
  }
  appendOp(log, op);
  return op;
}

/**
 * Inserts an already-formed op object into the log and updates every index.
 * Used internally by `createOp` and exposed for slice 12 (sync) which will
 * need to re-index ops whose ids were swapped from negative to positive.
 *
 * @param {Object} log
 * @param {Object} op
 */
export function appendOp(log, op) {
  log.ops.push(op);
  log.byId.set(op.id, op);
  const key = datapotKey(op.datapot_ref.record, op.datapot_ref.attribute);
  let bucket = log.byKey.get(key);
  if (!bucket) { bucket = []; log.byKey.set(key, bucket); }
  bucket.push(op);
  if (op.parent_id != null) {
    let pbucket = log.byParent.get(op.parent_id);
    if (!pbucket) { pbucket = []; log.byParent.set(op.parent_id, pbucket); }
    pbucket.push(op);
  }
}

/**
 * Returns every op recorded for a given (record, attribute) within a relation
 * log, in insertion order. Returns an empty array if there are none.
 *
 * @param {Object} log
 * @param {string|number} record
 * @param {string} attribute
 * @returns {Object[]}
 */
export function opsForDatapot(log, record, attribute) {
  const bucket = log.byKey.get(datapotKey(record, attribute));
  return bucket ? bucket.slice() : [];
}

/**
 * Returns every op whose `parent_id` equals the given op id, in insertion
 * order. Used by later slices to gather accept/reject/confirm/refute as well
 * as belief/justified children of a target op.
 *
 * @param {Object} log
 * @param {number} parentId
 * @returns {Object[]}
 */
export function opsByParent(log, parentId) {
  const bucket = log.byParent.get(parentId);
  return bucket ? bucket.slice() : [];
}

/**
 * Looks up a single op by its id within a relation log.
 *
 * @param {Object} log
 * @param {number} id
 * @returns {(Object|undefined)}
 */
export function opById(log, id) {
  return log.byId.get(id);
}

/**
 * Registry of op logs keyed by relation. Holds one `createOpLog()` instance
 * per relation. The registry is what the rest of the application interacts
 * with; each relation lazily gets its own log on first access via
 * `getOrCreateRelationLog`.
 *
 * @returns {{ logs: Map<(string|number), Object> }}
 */
export function createDatapotRegistry() {
  return { logs: new Map() };
}

/**
 * Returns the op log for the given relation, creating it on demand.
 *
 * @param {Object} registry
 * @param {string|number} relation
 * @returns {Object}
 */
export function getOrCreateRelationLog(registry, relation) {
  let log = registry.logs.get(relation);
  if (!log) { log = createOpLog(); registry.logs.set(relation, log); }
  return log;
}

/**
 * Returns the op log for the given relation, or `undefined` if none exists.
 *
 * @param {Object} registry
 * @param {string|number} relation
 * @returns {(Object|undefined)}
 */
export function getRelationLog(registry, relation) {
  return registry.logs.get(relation);
}

// ─── Slice 2 — `set` op semantics (objective + temporal) ───────────────────

/**
 * Returns true if the given timestamp is a valid btime endpoint: either
 * `null` (meaning -∞ / +∞) or a string parseable by `Date` to a finite
 * instant. Numbers are intentionally rejected here: the master plan stores
 * btime endpoints as ISO datetime strings (or `null`), mirroring `atime`.
 *
 * @param {*} t
 * @returns {boolean}
 */
function isValidBtimeEndpoint(t) {
  if (t === null) return true;
  if (typeof t !== 'string' || t === '') return false;
  const ms = Date.parse(t);
  return Number.isFinite(ms);
}

/**
 * Validates a `btime` payload for a `set` op on a temporal attribute.
 * Accepted shape: `{ since: string|null, until: string|null }`. Either side
 * may be `null` meaning unbounded (`-∞` / `+∞`). When both are non-null,
 * `until >= since` (string comparison on ISO strings is sufficient when both
 * are produced by `Date#toISOString`, but for safety we compare as parsed
 * instants).
 *
 * @param {*} btime
 * @returns {{ since: (string|null), until: (string|null) }}
 * @throws {Error} on any structural or ordering violation.
 */
function validateBtime(btime) {
  if (btime == null || typeof btime !== 'object' || Array.isArray(btime)) {
    throw new Error('setOp: btime must be an object { since, until }');
  }
  const { since = null, until = null } = btime;
  if (!isValidBtimeEndpoint(since)) {
    throw new Error('setOp: btime.since must be an ISO datetime string or null');
  }
  if (!isValidBtimeEndpoint(until)) {
    throw new Error('setOp: btime.until must be an ISO datetime string or null');
  }
  if (since !== null && until !== null) {
    const a = Date.parse(since);
    const b = Date.parse(until);
    if (b < a) {
      throw new Error('setOp: btime.until must be >= btime.since');
    }
  }
  return { since, until };
}

/**
 * Returns true if `flags` enables a `set` op under slice-2 rules. The task
 * scopes slice 2 strictly to `datapot_objective` and `datapot_temporal`;
 * `datapot_subjective` semantics (actors, accept/reject, threshold) land in
 * slice 4 and must not silently accept `set` ops here.
 *
 * @param {Object} flags Attribute flag bag (see `client/src/core/constants.js`).
 * @returns {boolean}
 */
function attributeAllowsSet(flags) {
  if (!flags || typeof flags !== 'object') return false;
  return flags.datapot_objective === true ||
         flags.datapot_temporal === true;
}

/**
 * Records a `set` op on the given (relation, record, attribute) datapot.
 *
 * Validation performed here:
 *   - `datapot_ref` triple is well-formed (delegated to `createOp`).
 *   - The attribute has at least one `datapot_*` flag enabling `set`. In
 *     slice 2 that means `datapot_objective` or `datapot_temporal`
 *     (`datapot_subjective` is also accepted so callers wiring slice 4 do
 *     not have to retro-fit; subjective semantics themselves are still
 *     deferred).
 *   - `value` is required (may be any JS value, including `null`, but the
 *     `value` key must be present in `spec` — distinguishing "set to null"
 *     from "no value supplied").
 *   - `btime` is only accepted when `datapot_temporal=true`. When supplied,
 *     it must be `{ since, until }` with each side either an ISO datetime
 *     string or `null`, and `until >= since` whenever both are non-null.
 *   - `atime` is never accepted from the caller (system-assigned by
 *     `createOp`).
 *
 * The created op stores `value` and (when temporal) `btime` directly on the
 * op object, alongside the common fields. `actor` may be supplied for
 * future slices but carries no semantics yet.
 *
 * @param {Object} log               Per-relation op log.
 * @param {Object} spec
 * @param {Object} spec.datapot_ref  `{ relation, record, attribute }`.
 * @param {Object} spec.attributeFlags Flag bag for the attribute (must
 *                                   contain at least one `datapot_*` flag
 *                                   enabling `set`).
 * @param {*}      spec.value        The value being set (required key).
 * @param {Object} [spec.btime]      `{ since, until }`, only when temporal.
 * @param {*}      [spec.actor=null] Actor (unused in slice 2; kept for
 *                                   forward compatibility).
 * @returns {Object} The persisted `set` op.
 */
export function setOp(log, spec) {
  if (!spec || typeof spec !== 'object') {
    throw new Error('setOp: spec required');
  }
  const { datapot_ref, attributeFlags, btime, actor = null } = spec;
  if (!('value' in spec)) {
    throw new Error('setOp: spec.value is required (use null to set explicitly to null)');
  }
  if (!attributeAllowsSet(attributeFlags)) {
    throw new Error(
      'setOp: attribute has no datapot_* flag enabling `set` ' +
      '(slice 2 requires datapot_objective or datapot_temporal)'
    );
  }
  const payload = { value: spec.value };
  if (btime !== undefined) {
    if (attributeFlags.datapot_temporal !== true) {
      throw new Error('setOp: btime is only allowed when datapot_temporal=true');
    }
    payload.btime = validateBtime(btime);
  }
  return createOp(log, {
    datapot_ref,
    op_type: OP_TYPES.SET,
    parent_id: null,
    actor,
    payload
  });
}

/**
 * Returns the latest `set` op for the given (record, attribute) within a
 * relation log, or `undefined` if none has been recorded. "Latest" here is
 * insertion order, which equals chronological `atime` order because every
 * op's `atime` is system-assigned at insert time and the in-memory log is
 * append-only.
 *
 * This is the slice-2 minimal `get`: it ignores perspectives (objective vs.
 * by-actor), btime intervals, time-block construction and `as_of_atime` —
 * those arrive in slice 3+.
 *
 * @param {Object} log
 * @param {string|number} record
 * @param {string} attribute
 * @returns {(Object|undefined)} The latest `set` op, or `undefined`.
 */
export function getLatestSetOp(log, record, attribute) {
  const bucket = log.byKey.get(datapotKey(record, attribute));
  if (!bucket) return undefined;
  for (let i = bucket.length - 1; i >= 0; i--) {
    if (bucket[i].op_type === OP_TYPES.SET) return bucket[i];
  }
  return undefined;
}

/**
 * Convenience query returning the latest `value` set on the given datapot,
 * or `undefined` if no `set` op exists. Equivalent to
 * `getLatestSetOp(log, record, attribute)?.value`, kept as a separate helper
 * so callers do not depend on the op shape.
 *
 * @param {Object} log
 * @param {string|number} record
 * @param {string} attribute
 * @returns {*}
 */
export function getLatestValue(log, record, attribute) {
  const op = getLatestSetOp(log, record, attribute);
  return op ? op.value : undefined;
}

/**
 * Slice-2 `get(relation, record, attribute)` matching the master-plan
 * signature: resolves the relation to its op log via the registry and
 * returns the latest `set` value (no perspectives, no time_blocks yet —
 * those land in slice 3+).
 *
 * @param {Object} registry  Datapot registry (see `createDatapotRegistry`).
 * @param {string|number} relation
 * @param {string|number} record
 * @param {string} attribute
 * @returns {*} Latest `set` value, or `undefined` if no log/op exists.
 */
export function get(registry, relation, record, attribute) {
  const log = getRelationLog(registry, relation);
  if (!log) return undefined;
  return getLatestValue(log, record, attribute);
}

// ─── Slice 3 — time_block algorithm in `get` ───────────────────────────────

/**
 * Converts a btime endpoint (ISO string or `null`) into a numeric instant
 * for ordering. `null` becomes `-Infinity` when used as a `since` endpoint
 * and `+Infinity` when used as an `until` endpoint, mirroring the
 * master-plan semantics where `null` denotes an unbounded side.
 *
 * @param {(string|null)} t
 * @param {boolean} isSince  true when interpreting `t` as a `since`,
 *                           false for `until`.
 * @returns {number}
 */
function endpointToNum(t, isSince) {
  if (t === null || t === undefined) return isSince ? -Infinity : Infinity;
  return Date.parse(t);
}

/**
 * Returns true when two consecutive blocks should be merged into one: same
 * value (by `Object.is`) and identical `source_set_ids` (same length and
 * same ids in the same order). Used to coalesce contiguous blocks that an
 * overlay split across pre-existing boundaries.
 *
 * @param {Object} a
 * @param {Object} b
 * @returns {boolean}
 */
function blocksMergeable(a, b) {
  if (!Object.is(a.value, b.value)) return false;
  if (a.source_set_ids.length !== b.source_set_ids.length) return false;
  for (let i = 0; i < a.source_set_ids.length; i++) {
    if (a.source_set_ids[i] !== b.source_set_ids[i]) return false;
  }
  return true;
}

/**
 * Coalesces adjacent mergeable blocks in-place-style (returns a new array).
 * Two blocks are adjacent when `a.until === b.since` (both as ISO strings or
 * both `null` would be impossible here since the seam is always a finite
 * endpoint introduced by an overlay).
 *
 * @param {Object[]} blocks
 * @returns {Object[]}
 */
function coalesceBlocks(blocks) {
  if (blocks.length < 2) return blocks;
  const out = [blocks[0]];
  for (let i = 1; i < blocks.length; i++) {
    const prev = out[out.length - 1];
    const cur = blocks[i];
    if (prev.until === cur.since && blocksMergeable(prev, cur)) {
      out[out.length - 1] = {
        since: prev.since,
        until: cur.until,
        value: prev.value,
        source_set_ids: prev.source_set_ids.slice()
      };
    } else {
      out.push(cur);
    }
  }
  return out;
}

/**
 * Overlays `value` on every block (or fragment of a block) intersecting
 * `[opSinceStr, opUntilStr)` and rewrites their `source_set_ids` to
 * `[opId]`. Blocks (or fragments) outside the interval are preserved with
 * their previous value and source ids. Original endpoint strings are kept
 * verbatim wherever possible so the output is stable for the UI.
 *
 * Empty intervals (where `opSince >= opUntil`) are no-ops.
 *
 * @param {Object[]} blocks      Current block list (immutable; new array returned).
 * @param {(string|null)} opSinceStr
 * @param {(string|null)} opUntilStr
 * @param {*} value
 * @param {number} opId
 * @returns {Object[]} New block list after overlay, coalesced.
 */
function overlayBlocks(blocks, opSinceStr, opUntilStr, value, opId) {
  const opSinceN = endpointToNum(opSinceStr, true);
  const opUntilN = endpointToNum(opUntilStr, false);
  if (opSinceN >= opUntilN) return blocks;
  const out = [];
  for (const b of blocks) {
    const bSinceN = endpointToNum(b.since, true);
    const bUntilN = endpointToNum(b.until, false);
    if (bUntilN <= opSinceN || bSinceN >= opUntilN) {
      out.push(b);
      continue;
    }
    if (bSinceN < opSinceN) {
      out.push({
        since: b.since,
        until: opSinceStr,
        value: b.value,
        source_set_ids: b.source_set_ids.slice()
      });
    }
    const newSince = bSinceN >= opSinceN ? b.since : opSinceStr;
    const newUntil = bUntilN <= opUntilN ? b.until : opUntilStr;
    out.push({
      since: newSince,
      until: newUntil,
      value,
      source_set_ids: [opId]
    });
    if (bUntilN > opUntilN) {
      out.push({
        since: opUntilStr,
        until: b.until,
        value: b.value,
        source_set_ids: b.source_set_ids.slice()
      });
    }
  }
  return coalesceBlocks(out);
}

/**
 * Clips every block in `blocks` to the half-open interval
 * `[rangeSince, rangeUntil)`. Blocks fully outside the range are dropped;
 * blocks straddling a boundary have that side rewritten to the range
 * endpoint. Used for the `btimeRange` post-filter on `getTimeBlocks`.
 *
 * @param {Object[]} blocks
 * @param {{ since: (string|null), until: (string|null) }} range
 * @returns {Object[]}
 */
function clipBlocksToBtimeRange(blocks, range) {
  const rSince = range.since === undefined ? null : range.since;
  const rUntil = range.until === undefined ? null : range.until;
  const rSinceN = endpointToNum(rSince, true);
  const rUntilN = endpointToNum(rUntil, false);
  if (rSinceN >= rUntilN) return [];
  const out = [];
  for (const b of blocks) {
    const bSinceN = endpointToNum(b.since, true);
    const bUntilN = endpointToNum(b.until, false);
    if (bUntilN <= rSinceN || bSinceN >= rUntilN) continue;
    const newSince = bSinceN < rSinceN ? rSince : b.since;
    const newUntil = bUntilN > rUntilN ? rUntil : b.until;
    out.push({
      since: newSince,
      until: newUntil,
      value: b.value,
      source_set_ids: b.source_set_ids.slice()
    });
  }
  return out;
}

/**
 * Returns true if `atimeStr` falls within `[range.since, range.until)`.
 * Either side of the range may be `null`/`undefined` to denote unbounded.
 *
 * @param {string} atimeStr
 * @param {{ since?: (string|null), until?: (string|null) }} range
 * @returns {boolean}
 */
function atimeInRange(atimeStr, range) {
  const t = Date.parse(atimeStr);
  if (range.since != null) {
    if (!(t >= Date.parse(range.since))) return false;
  }
  if (range.until != null) {
    if (!(t < Date.parse(range.until))) return false;
  }
  return true;
}

/**
 * Builds the temporal `time_block` list for a given (record, attribute)
 * datapot. Implements the slice-3 algorithm:
 *
 *   1. Collect every `set` op for (record, attribute) and sort by `atime`
 *      ascending (insertion order already matches, but we sort defensively).
 *   2. Drop ops with `atime > as_of_atime` when the option is set ("time
 *      travel": reconstruct the timeline as it was visible at that instant).
 *   3. Drop ops whose `atime` falls outside `options.atimeRange` when set.
 *   4. Initialise blocks with a single `(-∞, +∞) → undefined` block carrying
 *      `source_set_ids = []`.
 *   5. For each surviving op in atime order, overlay its `value` on the
 *      block list within `[btime.since, btime.until)`. Ops without a
 *      `btime` (objective-only attributes) overlay the entire `(-∞, +∞)`
 *      range.
 *   6. If `options.btimeRange` is set, clip the resulting block list to it.
 *
 * Slice 3 still ignores perspectives / actor logic — every `set` op is
 * treated as valid. Those filters arrive in slice 4+.
 *
 * @param {Object} log
 * @param {string|number} record
 * @param {string} attribute
 * @param {Object} [options]
 * @param {{ since?:(string|null), until?:(string|null) }} [options.atimeRange]
 * @param {{ since?:(string|null), until?:(string|null) }} [options.btimeRange]
 * @param {string} [options.as_of_atime]  ISO instant; ops with strictly
 *                                        greater `atime` are discarded.
 * @returns {{ since:(string|null), until:(string|null), value:*, source_set_ids:number[] }[]}
 */
export function getTimeBlocks(log, record, attribute, options) {
  const opts = options || {};
  const bucket = log && log.byKey ? log.byKey.get(datapotKey(record, attribute)) : null;
  let setOps = [];
  if (bucket) {
    for (const op of bucket) {
      if (op.op_type !== OP_TYPES.SET) continue;
      if (opts.as_of_atime != null) {
        if (Date.parse(op.atime) > Date.parse(opts.as_of_atime)) continue;
      }
      if (opts.atimeRange && !atimeInRange(op.atime, opts.atimeRange)) continue;
      setOps.push(op);
    }
    setOps.sort((a, b) => {
      const da = Date.parse(a.atime);
      const db = Date.parse(b.atime);
      if (da !== db) return da - db;
      // Tiebreaker: preserve insertion order. The negative-id allocator
      // emits decreasing ids (-1, -2, -3, ...), so the earliest insertion
      // has the largest id — sort by id descending.
      return b.id - a.id;
    });
  }
  let blocks = [{
    since: null,
    until: null,
    value: undefined,
    source_set_ids: []
  }];
  for (const op of setOps) {
    const bt = op.btime;
    const since = bt && 'since' in bt ? bt.since : null;
    const until = bt && 'until' in bt ? bt.until : null;
    blocks = overlayBlocks(blocks, since, until, op.value, op.id);
  }
  if (opts.btimeRange) {
    blocks = clipBlocksToBtimeRange(blocks, opts.btimeRange);
  }
  return blocks;
}
