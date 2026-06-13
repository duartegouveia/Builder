/**
 * Unit tests for the inline epistemic editing ops layered on top of the
 * DataPot value timeline (slices 4–7 of `client/src/data/datapot.js`):
 *
 *   - `beliefOp`     — fuzzy (truth, falsehood) annotation on a `set` op.
 *   - `justifiedOp`  — threaded free-text justification tree over
 *                      `set`/`belief`/`justified` ops.
 *   - `acceptOp` / `rejectOp` — social decisions that move a subjective op
 *                      toward `valid`/`invalid` against its
 *                      `approval_threshold` (with the registrar implicitly
 *                      accepting).
 *   - `confirmOp` / `refuteOp` — autonomous attestations by believers/
 *                      knowers that may NOT repeat their last state and must
 *                      NOT change the parent op's validity.
 *
 * These complement `tests/datapot-timeline.test.js` (which covers the value
 * timeline model) by locking in the pure op-log behaviour behind the inline
 * editing UI. No DOM is involved here.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  OP_TYPES,
  createOpLog,
  makeDatapotRef,
  setOp,
  opById,
  opsByParent,
  beliefOp,
  justifiedOp,
  getValidBeliefsByParent,
  getJustificationSubtree,
  acceptOp,
  rejectOp,
  confirmOp,
  refuteOp,
  computeDecisions,
  computeOpValidity,
  getAttestations,
  getLatestAttestationByActor,
  getLatestValidSetOp
} from '../client/src/data/datapot.js';

const SUBJECTIVE = { datapot_subjective: true };
const FUZZY = { datapot_subjective: true, datapot_subjective_fuzzy_belief: true };
const JUSTIFIED = { datapot_subjective: true, datapot_subjective_justified: true };

const ref = (record, attribute) => makeDatapotRef('R', record, attribute);

/** Records an objective (no actors) `set` op for the given datapot. */
function objectiveSet(log, record, attribute, value) {
  return setOp(log, {
    datapot_ref: ref(record, attribute),
    attributeFlags: SUBJECTIVE,
    value
  });
}

/**
 * Records a subjective `set` op. `saying[0]` is taken as the registrar
 * (must be a member of `actors_saying`, which `setOp` enforces).
 */
function subjectiveSet(log, record, attribute, value, saying, threshold, believing) {
  return setOp(log, {
    datapot_ref: ref(record, attribute),
    attributeFlags: SUBJECTIVE,
    value,
    actor: saying[0],
    actors_saying: saying,
    actors_believing: believing || [],
    approval_threshold: threshold
  });
}

/* ===================== beliefOp — creation & linkage ===================== */

test('beliefOp: attaches a (truth, falsehood) pair to its parent set op', () => {
  const log = createOpLog();
  const set = objectiveSet(log, 1, 'status', 'open');

  const belief = beliefOp(log, {
    datapot_ref: ref(1, 'status'),
    attributeFlags: FUZZY,
    parent_id: set.id,
    truth: 80,
    falsehood: 10
  });

  assert.equal(belief.op_type, OP_TYPES.BELIEF);
  assert.equal(belief.parent_id, set.id, 'belief points at the set op');
  assert.equal(belief.truth, 80);
  assert.equal(belief.falsehood, 10);

  // Reachable as a child of the set op.
  const children = opsByParent(log, set.id);
  assert.ok(children.some(c => c.id === belief.id), 'belief is a child of the set op');
});

test('getValidBeliefsByParent: groups valid beliefs under their parent set id', () => {
  const log = createOpLog();
  const set = objectiveSet(log, 1, 'status', 'open');
  const b1 = beliefOp(log, {
    datapot_ref: ref(1, 'status'), attributeFlags: FUZZY,
    parent_id: set.id, truth: 70, falsehood: 5
  });
  const b2 = beliefOp(log, {
    datapot_ref: ref(1, 'status'), attributeFlags: FUZZY,
    parent_id: set.id, truth: 40, falsehood: 40
  });

  const grouped = getValidBeliefsByParent(log, 1, 'status');
  assert.deepEqual(Object.keys(grouped), [String(set.id)]);
  assert.deepEqual(grouped[set.id].map(b => b.id), [b1.id, b2.id],
    'both beliefs grouped under the set op in insertion order');
});

test('beliefOp: rejects a non-set parent and a mismatched datapot_ref', () => {
  const log = createOpLog();
  const set = objectiveSet(log, 1, 'status', 'open');
  const belief = beliefOp(log, {
    datapot_ref: ref(1, 'status'), attributeFlags: FUZZY,
    parent_id: set.id, truth: 50, falsehood: 50
  });

  // Belief-on-belief is out of scope.
  assert.throws(() => beliefOp(log, {
    datapot_ref: ref(1, 'status'), attributeFlags: FUZZY,
    parent_id: belief.id, truth: 50, falsehood: 50
  }), /parent op must be a `set` op/);

  // Parent ref must match the supplied ref.
  assert.throws(() => beliefOp(log, {
    datapot_ref: ref(2, 'status'), attributeFlags: FUZZY,
    parent_id: set.id, truth: 50, falsehood: 50
  }), /datapot_ref must match/);
});

test('beliefOp: enforces the fuzzy-belief flag and the [0,100] endpoint range', () => {
  const log = createOpLog();
  const set = objectiveSet(log, 1, 'status', 'open');

  assert.throws(() => beliefOp(log, {
    datapot_ref: ref(1, 'status'), attributeFlags: SUBJECTIVE,
    parent_id: set.id, truth: 50, falsehood: 50
  }), /datapot_subjective_fuzzy_belief/);

  assert.throws(() => beliefOp(log, {
    datapot_ref: ref(1, 'status'), attributeFlags: FUZZY,
    parent_id: set.id, truth: 120, falsehood: 0
  }), /\[0, 100\]/);
});

/* ================== justifiedOp — creation & linkage ==================== */

test('justifiedOp: builds a threaded tree over set / belief / justified', () => {
  const log = createOpLog();
  const set = objectiveSet(log, 1, 'status', 'open');
  const belief = beliefOp(log, {
    datapot_ref: ref(1, 'status'), attributeFlags: FUZZY,
    parent_id: set.id, truth: 60, falsehood: 0
  });

  const j1 = justifiedOp(log, {
    datapot_ref: ref(1, 'status'), attributeFlags: JUSTIFIED,
    parent_id: set.id, text: 'because the form said so'
  });
  const j2 = justifiedOp(log, {
    datapot_ref: ref(1, 'status'), attributeFlags: JUSTIFIED,
    parent_id: j1.id, text: 'a reply to the first justification'
  });
  // A justification can also hang off a belief op.
  const j3 = justifiedOp(log, {
    datapot_ref: ref(1, 'status'), attributeFlags: JUSTIFIED,
    parent_id: belief.id, text: 'why I believe this 60%'
  });

  assert.equal(j1.op_type, OP_TYPES.JUSTIFIED);
  assert.equal(j1.text, 'because the form said so');
  assert.equal(j2.parent_id, j1.id, 'reply links to its parent justification');
  assert.equal(j3.parent_id, belief.id, 'justification can target a belief op');

  // Subtree under the set op: j1 at depth 1, j2 nested at depth 2.
  const tree = getJustificationSubtree(log, set.id);
  assert.equal(tree.length, 1, 'one direct justification under the set op');
  assert.equal(tree[0].op.id, j1.id);
  assert.equal(tree[0].depth, 1);
  assert.equal(tree[0].children.length, 1, 'j2 nests under j1');
  assert.equal(tree[0].children[0].op.id, j2.id);
  assert.equal(tree[0].children[0].depth, 2);

  // The belief's own justification subtree is separate.
  const beliefTree = getJustificationSubtree(log, belief.id);
  assert.deepEqual(beliefTree.map(n => n.op.id), [j3.id]);
});

test('justifiedOp: requires the justified flag and a non-empty text', () => {
  const log = createOpLog();
  const set = objectiveSet(log, 1, 'status', 'open');

  assert.throws(() => justifiedOp(log, {
    datapot_ref: ref(1, 'status'), attributeFlags: SUBJECTIVE,
    parent_id: set.id, text: 'nope, flag missing'
  }), /datapot_subjective_justified/);

  assert.throws(() => justifiedOp(log, {
    datapot_ref: ref(1, 'status'), attributeFlags: JUSTIFIED,
    parent_id: set.id, text: '   '
  }), /non-empty string/);
});

/* ============ acceptOp / rejectOp — decisions vs. threshold ============= */

test('acceptOp: registrar is implicitly accepted; others start pending', () => {
  const log = createOpLog();
  // Three sayers, registrar alice, full-consensus threshold.
  const set = subjectiveSet(log, 1, 'status', 'open', ['alice', 'bob', 'carol'], 100);

  let d = computeDecisions(log, set.id);
  assert.equal(d.decisions.alice, 'accepted', 'registrar accepted without an op');
  assert.equal(d.decisions.bob, 'pending');
  assert.equal(d.decisions.carol, 'pending');
  assert.equal(d.accepted, 1);
  assert.equal(d.validity, 'pending', 'not yet at threshold, but still reachable');

  // The other two accept → unanimous → valid.
  acceptOp(log, { parent_id: set.id, actor: 'bob' });
  acceptOp(log, { parent_id: set.id, actor: 'carol' });

  d = computeDecisions(log, set.id);
  assert.equal(d.accepted, 3);
  assert.equal(d.validity, 'valid');
  assert.equal(computeOpValidity(log, set), 'valid');

  // A valid subjective set becomes the latest valid value.
  assert.equal(getLatestValidSetOp(log, 1, 'status').id, set.id);
});

test('rejectOp: a single rejection makes a 100%-threshold op invalid', () => {
  const log = createOpLog();
  const set = subjectiveSet(log, 1, 'status', 'open', ['alice', 'bob', 'carol'], 100);

  rejectOp(log, { parent_id: set.id, actor: 'bob' });

  const d = computeDecisions(log, set.id);
  assert.equal(d.decisions.bob, 'rejected');
  assert.equal(d.rejected, 1);
  // Even counting carol (still pending) as accepted, max ratio is 2/3 < 100%.
  assert.equal(d.validity, 'invalid');
  assert.equal(computeOpValidity(log, set), 'invalid');
});

test('acceptOp: a partial threshold flips pending → valid once it is reached', () => {
  const log = createOpLog();
  // 50% threshold, three sayers, registrar alice (1/3 = 33% < 50%).
  const set = subjectiveSet(log, 1, 'status', 'open', ['alice', 'bob', 'carol'], 50);

  assert.equal(computeDecisions(log, set.id).validity, 'pending');

  acceptOp(log, { parent_id: set.id, actor: 'bob' }); // 2/3 = 66% >= 50%
  const d = computeDecisions(log, set.id);
  assert.equal(d.accepted, 2);
  assert.equal(d.threshold, 50);
  assert.equal(d.validity, 'valid');
});

test('acceptOp/rejectOp: membership, registrar and one-decision constraints', () => {
  const log = createOpLog();
  const set = subjectiveSet(log, 1, 'status', 'open', ['alice', 'bob'], 100);

  // Registrar may not decide on their own op.
  assert.throws(() => acceptOp(log, { parent_id: set.id, actor: 'alice' }),
    /registrar cannot accept\/reject/);

  // Non-member may not decide.
  assert.throws(() => acceptOp(log, { parent_id: set.id, actor: 'zoe' }),
    /must be a member of parent.actors_saying/);

  // One decision per actor per target.
  acceptOp(log, { parent_id: set.id, actor: 'bob' });
  assert.throws(() => rejectOp(log, { parent_id: set.id, actor: 'bob' }),
    /already decided/);

  // accept/reject only target subjective (social) ops.
  const obj = objectiveSet(log, 2, 'status', 'open');
  assert.throws(() => acceptOp(log, { parent_id: obj.id, actor: 'bob' }),
    /no actors_saying/);
});

/* ========= confirmOp / refuteOp — non-repetition & validity-neutral ===== */

test('confirmOp/refuteOp: a believer may toggle but not repeat their last state', () => {
  const log = createOpLog();
  // alice says it; dave merely believes it (and is not a sayer).
  const set = subjectiveSet(log, 1, 'status', 'open', ['alice'], 100, ['dave']);

  const c1 = confirmOp(log, { parent_id: set.id, actor: 'dave' });
  assert.equal(c1.op_type, OP_TYPES.CONFIRM);
  assert.equal(c1.parent_id, set.id);

  // Repeating the same state is rejected.
  assert.throws(() => confirmOp(log, { parent_id: set.id, actor: 'dave' }),
    /cannot repeat their last confirm/);

  // Toggling to the opposite is allowed.
  const r1 = refuteOp(log, { parent_id: set.id, actor: 'dave' });
  assert.equal(r1.op_type, OP_TYPES.REFUTE);
  assert.throws(() => refuteOp(log, { parent_id: set.id, actor: 'dave' }),
    /cannot repeat their last refute/);

  // And back again.
  const c2 = confirmOp(log, { parent_id: set.id, actor: 'dave' });
  assert.equal(c2.op_type, OP_TYPES.CONFIRM);

  // History and latest-stance helpers reflect the toggles.
  assert.deepEqual(getAttestations(log, set.id).map(a => a.op_type),
    [OP_TYPES.CONFIRM, OP_TYPES.REFUTE, OP_TYPES.CONFIRM]);
  assert.equal(getLatestAttestationByActor(log, set.id, 'dave').id, c2.id);
});

test('confirmOp/refuteOp: do NOT change the parent op\'s validity', () => {
  const log = createOpLog();
  // Two sayers @ 100% → pending until bob decides. dave only believes.
  const set = subjectiveSet(log, 1, 'status', 'open', ['alice', 'bob'], 100, ['dave']);

  const before = computeDecisions(log, set.id);
  assert.equal(before.validity, 'pending');

  confirmOp(log, { parent_id: set.id, actor: 'dave' });
  refuteOp(log, { parent_id: set.id, actor: 'dave' });

  const after = computeDecisions(log, set.id);
  assert.equal(after.validity, 'pending', 'attestations leave validity untouched');
  assert.equal(after.accepted, before.accepted, 'accepted count unchanged');
  assert.equal(after.rejected, before.rejected, 'rejected count unchanged');
});

test('confirmOp/refuteOp: sayers and outsiders cannot attest', () => {
  const log = createOpLog();
  const set = subjectiveSet(log, 1, 'status', 'open', ['alice', 'bob'], 100, ['dave']);

  // A sayer must use accept/reject, not confirm/refute.
  assert.throws(() => confirmOp(log, { parent_id: set.id, actor: 'bob' }),
    /use accept\/reject/);

  // Someone neither saying nor believing/knowing cannot attest.
  assert.throws(() => confirmOp(log, { parent_id: set.id, actor: 'zoe' }),
    /must be in parent.actors_believing or parent.actors_knowing/);

  // Attestation requires a subjective parent.
  const obj = objectiveSet(log, 2, 'status', 'open');
  assert.throws(() => confirmOp(log, { parent_id: obj.id, actor: 'dave' }),
    /not subjective/);
});
