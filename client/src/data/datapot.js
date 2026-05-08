// ─── Datapot — Epistemic Layer (Slice 1: in-memory op log foundation) ──────
// First implementation slice of the DataPot epistemic layer master plan
// (.local/tasks/datapot-epistemic-foundation.md).
//
// This module defines the foundational in-memory data structures used by
// every subsequent slice (set/temporal, time_blocks, subjective + accept/reject,
// confirm/refute, belief, justified, UI panels, timeline, sync). It does NOT
// implement any operation semantics, validation, time logic, actor logic or
// UI — those are deferred to slices 2..11.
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
