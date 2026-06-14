/**
 * jsdom interaction tests for the inline epistemic EDITING panel surfaced in
 * the record view/multi_view dialogs by `client/src/ui/datapot-panel.js`
 * (slice 9). The pure op-log layer behind these ops is already covered by
 * `tests/datapot-epistemic-editing.test.js`; the value timeline's interactive
 * layer by `tests/datapot-timeline.test.js`. This file fills the remaining gap:
 * the panel where a user actually
 *
 *   - records a belief (truth / falsehood) on a `set` op,
 *   - posts a justification and a nested reply,
 *   - issues accept / reject on a subjective op they say, and
 *   - issues confirm / refute on a subjective op they only believe,
 *
 * asserting that the panel RE-RENDERS the resulting validity / decision /
 * stance state and the justification tree after each action.
 *
 * The panel reads/writes the singleton datapot registry, so each test uses a
 * unique relation `uid` to get an isolated op log, seeds the `set` op(s)
 * directly (the view panel never creates `set` ops), then drives the rendered
 * DOM exactly as a user would (caret click → button click → form submit).
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import {
  makeDatapotRef,
  setOp,
  computeDecisions
} from '../client/src/data/datapot.js';

import {
  getRelationDatapotLog,
  buildDatapotViewCaretHtml,
  initDatapotViewPanels
} from '../client/src/ui/datapot-panel.js';

/* --------------------------- jsdom ambient setup -------------------------- */

import { registerGlobalsTeardown } from './helpers/test-isolation.js';
registerGlobalsTeardown();

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;

/** A fresh, attached container to render a view panel into. */
function freshContainer() {
  const el = dom.window.document.createElement('div');
  dom.window.document.body.appendChild(el);
  return el;
}

/** Dispatches a bubbling, cancelable DOM event of `type` on `el`. */
function fire(el, type) {
  el.dispatchEvent(new dom.window.Event(type, { bubbles: true, cancelable: true }));
}

let _uid = 0;
/** A unique relation uid so every test gets its own isolated op log. */
function nextUid() { return 'rel-edit-' + (++_uid); }

/**
 * Mounts the view/edit panel for a single attribute and expands its caret so
 * the op history (and its inline editing forms) is rendered.
 *
 * @param {Object} att      Attribute config (must enable show_attribute_details).
 * @param {(log:Object, st:Object) => Object} seed  Seeds the set op, returns it.
 * @param {number} recordId Stable record id.
 * @returns {{ st, log, container, setO }}
 */
function mountView(att, seed, recordId = 1) {
  const uid = nextUid();
  const st = {
    uid,
    relation: { name: uid },
    columnNames: ['status'],
    columnAtts: [att]
  };
  const log = getRelationDatapotLog(st);
  const setO = seed(log, st, recordId);

  const container = freshContainer();
  container.innerHTML = '<div class="row-field">' + buildDatapotViewCaretHtml(att, 0) + '</div>';
  initDatapotViewPanels(container, st, ['open'], recordId);

  // Expand the caret → renders the op history into the body.
  container.querySelector('.datapot-view-toggle').click();
  return { st, log, container, setO };
}

const BELIEF_ATT = {
  datapot_subjective: true,
  datapot_subjective_fuzzy_belief: true,
  datapot_show_attribute_details: true
};
const JUSTIFY_ATT = {
  datapot_subjective: true,
  datapot_subjective_justified: true,
  datapot_show_attribute_details: true
};
const SOCIAL_ATT = {
  datapot_subjective: true,
  datapot_show_attribute_details: true
};

/** Seeds an objective `set` op (no actors) for record/attribute. */
function seedObjective(value) {
  return (log, st, recordId) => setOp(log, {
    datapot_ref: makeDatapotRef(st.uid, recordId, 'status'),
    attributeFlags: st.columnAtts[0],
    value
  });
}

/** Seeds a subjective `set` op with the given sayers / believers / threshold. */
function seedSubjective({ value = 'open', saying, believing, threshold = 100 }) {
  return (log, st, recordId) => setOp(log, {
    datapot_ref: makeDatapotRef(st.uid, recordId, 'status'),
    attributeFlags: st.columnAtts[0],
    value,
    actor: saying[0],
    actors_saying: saying,
    actors_believing: believing || [],
    approval_threshold: threshold
  });
}

/* ============================ caret render ============================== */

test('view panel: expanding the caret renders the seeded set op value', () => {
  const { container } = mountView(BELIEF_ATT, seedObjective('open'));
  const values = Array.from(container.querySelectorAll('.datapot-op-value'))
    .map(n => n.textContent);
  assert.deepEqual(values, ['open'], 'the seeded set op is listed in the history');
});

/* ============================ record a belief ========================== */

test('view panel: submitting the belief form records and re-renders the belief', () => {
  const { container } = mountView(BELIEF_ATT, seedObjective('open'));

  // No belief yet, but the add-belief form is present (canBelief).
  assert.equal(container.querySelector('.datapot-belief-item'), null);
  const form = container.querySelector('.datapot-belief-form');
  assert.ok(form, 'belief form rendered for a fuzzy-belief attribute');

  form.querySelector('.datapot-belief-truth').value = '80';
  form.querySelector('.datapot-belief-falsehood').value = '10';
  fire(form, 'submit');

  const items = container.querySelectorAll('.datapot-belief-item');
  assert.equal(items.length, 1, 'the new belief re-renders into the list');
  const vals = container.querySelector('.datapot-belief-vals').textContent;
  assert.match(vals, /80/, 'truth value shown');
  assert.match(vals, /10/, 'falsehood value shown');
});

/* ===================== post a justification + reply ==================== */

test('view panel: posting a justification then a nested reply builds the tree', () => {
  const { container } = mountView(JUSTIFY_ATT, seedObjective('open'));

  // Only the set op's top-level justification form exists initially.
  assert.equal(container.querySelectorAll('.datapot-justify-item').length, 0);
  const topForm = container.querySelector('.datapot-justify-form');
  assert.ok(topForm, 'top-level justify form rendered');

  topForm.querySelector('.datapot-justify-input').value = 'because the form said so';
  fire(topForm, 'submit');

  let items = container.querySelectorAll('.datapot-justify-item');
  assert.equal(items.length, 1, 'one justification after the first submit');
  const j1Id = items[0].dataset.op;
  assert.match(items[0].querySelector('.datapot-justify-text').textContent,
    /because the form said so/);

  // Reply to that justification via the reply form nested in its <li>.
  const replyForm = container.querySelector(
    '.datapot-justify-item[data-op="' + j1Id + '"] .datapot-justify-form');
  assert.ok(replyForm, 'a reply form is rendered under the justification');
  replyForm.querySelector('.datapot-justify-input').value = 'a reply to the first';
  fire(replyForm, 'submit');

  // Two justifications total; the reply nests under j1.
  assert.equal(container.querySelectorAll('.datapot-justify-item').length, 2);
  const j1Item = container.querySelector('.datapot-justify-item[data-op="' + j1Id + '"]');
  const child = j1Item.querySelector('.datapot-justify-list .datapot-justify-item');
  assert.ok(child, 'the reply is nested inside the parent justification');
  assert.match(child.querySelector('.datapot-justify-text').textContent,
    /a reply to the first/);
});

/* ===================== accept / reject (sayer) ========================= */

test('view panel: a pending sayer clicking accept flips validity pending → valid', () => {
  dom.window.currentUser = 'bob';
  const { container, setO, log } = mountView(SOCIAL_ATT,
    seedSubjective({ saying: ['alice', 'bob'], threshold: 100 }));

  // alice (registrar) implicitly accepted, bob pending → reachable but pending.
  assert.equal(computeDecisions(log, setO.id).validity, 'pending');
  assert.ok(container.querySelector('.datapot-validity-pending'),
    'validity badge starts pending');
  const acceptBtn = container.querySelector('.datapot-act-accept');
  assert.ok(acceptBtn, 'accept button shown for a pending sayer');

  acceptBtn.click();

  assert.equal(computeDecisions(log, setO.id).validity, 'valid');
  assert.ok(container.querySelector('.datapot-validity-valid'),
    'validity badge re-renders to valid');
  assert.equal(container.querySelector('.datapot-validity-pending'), null,
    'the pending badge is gone after consensus');
  assert.match(container.querySelector('.datapot-op-mystatus').textContent,
    /accepted/, 'the actor\'s own decision is shown as accepted');
  dom.window.currentUser = undefined;
});

test('view panel: a sayer clicking reject flips a 100%-threshold op to invalid', () => {
  dom.window.currentUser = 'bob';
  const { container, setO, log } = mountView(SOCIAL_ATT,
    seedSubjective({ saying: ['alice', 'bob', 'carol'], threshold: 100 }));

  assert.equal(computeDecisions(log, setO.id).validity, 'pending');
  const rejectBtn = container.querySelector('.datapot-act-reject');
  assert.ok(rejectBtn, 'reject button shown for a pending sayer');

  rejectBtn.click();

  assert.equal(computeDecisions(log, setO.id).validity, 'invalid');
  assert.ok(container.querySelector('.datapot-validity-invalid'),
    'validity badge re-renders to invalid');
  assert.match(container.querySelector('.datapot-op-mystatus').textContent,
    /rejected/, 'the actor\'s own decision is shown as rejected');
  dom.window.currentUser = undefined;
});

/* ===================== confirm / refute (believer) ==================== */

test('view panel: a believer toggling confirm ↔ refute re-renders the stance', () => {
  dom.window.currentUser = 'dave';
  const { container, setO, log } = mountView(SOCIAL_ATT,
    seedSubjective({ saying: ['alice'], believing: ['dave'], threshold: 100 }));

  // Single sayer alice (registrar) → op is already valid; attestations must
  // NOT change that.
  assert.equal(computeDecisions(log, setO.id).validity, 'valid');
  const confirmBtn = container.querySelector('.datapot-act-confirm');
  const refuteBtn = container.querySelector('.datapot-act-refute');
  assert.ok(confirmBtn && refuteBtn, 'confirm + refute buttons shown for a believer');
  assert.equal(confirmBtn.disabled, false);
  assert.equal(refuteBtn.disabled, false);

  confirmBtn.click();

  // Re-rendered: confirm now disabled (cannot repeat), refute still available,
  // stance reflected, validity untouched.
  assert.equal(container.querySelector('.datapot-act-confirm').disabled, true,
    'cannot repeat the last confirm');
  assert.equal(container.querySelector('.datapot-act-refute').disabled, false,
    'can still toggle to refute');
  assert.match(container.querySelector('.datapot-op-mystatus').textContent,
    /confirm/, 'stance shown as confirm');
  assert.equal(computeDecisions(log, setO.id).validity, 'valid',
    'a confirm does not change validity');

  // Toggle to refute.
  container.querySelector('.datapot-act-refute').click();
  assert.equal(container.querySelector('.datapot-act-refute').disabled, true,
    'cannot repeat the last refute');
  assert.equal(container.querySelector('.datapot-act-confirm').disabled, false,
    'confirm is available again after refuting');
  assert.match(container.querySelector('.datapot-op-mystatus').textContent,
    /refute/, 'stance re-renders to refute');
  assert.equal(computeDecisions(log, setO.id).validity, 'valid',
    'a refute does not change validity either');
  dom.window.currentUser = undefined;
});
