/**
 * jsdom interaction tests for the pending-decisions INBOX surfaced by
 * `client/src/ui/datapot-inbox.js` (slice 10).
 *
 * The inbox is the per-relation / whole-application list where the *current
 * user* reviews every subjective `set` / `belief` / `justified` op for which
 * they are an `actors_saying` member whose decision is still `pending`, and
 * clicks accept / reject (or attaches an inline belief / justification). The
 * pure op-log layer behind these ops is already covered by
 * `tests/datapot-epistemic-editing.test.js`; the per-attribute editing panel in
 * the record view by `tests/datapot-editing-panel.test.js`. This file fills the
 * remaining gap: the inbox's button → op → re-render wiring and its decision
 * tally / threshold counter.
 *
 * The inbox reads the singleton datapot op-log registry (owned by
 * `datapot-panel.js`) and walks the global `relationsRegistry`, so each test
 * registers a relation under a unique `uid` (isolated op log), seeds the
 * subjective `set` op directly, sets `window.currentUser` to the deciding
 * actor, opens the panel by clicking the header button, then drives the
 * rendered DOM exactly as a user would.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import {
  makeDatapotRef,
  setOp,
  computeDecisions,
  getValidBeliefsByParent,
  getJustificationSubtree
} from '../client/src/data/datapot.js';

import { getRelationDatapotLog } from '../client/src/ui/datapot-panel.js';
import { relationsRegistry, registerRelation } from '../client/src/core/state.js';

/* --------------------------- jsdom ambient setup -------------------------- */

import { registerGlobalsTeardown } from './helpers/test-isolation.js';
registerGlobalsTeardown();

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;

// The inbox installs a `setInterval(refreshBadge, 2000)` poll in
// `initDatapotInbox`. Under `node --test` a live interval keeps the process
// alive forever (the suite hangs). Neutralise it before the module's init runs
// — the panel still refreshes its badge synchronously via `afterMutation`.
global.setInterval = () => 0;

const inbox = await import('../client/src/ui/datapot-inbox.js');
const { initDatapotInbox, getInboxCount } = inbox;

// The inbox button is anchored next to the preferences gear; provide it once.
const prefBtn = dom.window.document.createElement('button');
prefBtn.id = 'preferences-btn';
dom.window.document.body.appendChild(prefBtn);

// Create the header button + badge a single time (idempotent thereafter).
initDatapotInbox();

const SUBJECTIVE = { datapot_subjective: true, datapot_show_attribute_details: true };
const FUZZY = {
  datapot_subjective: true,
  datapot_subjective_fuzzy_belief: true,
  datapot_show_attribute_details: true
};
const JUSTIFY = {
  datapot_subjective: true,
  datapot_subjective_justified: true,
  datapot_show_attribute_details: true
};

let _uid = 0;
/** A unique relation uid so every test gets its own isolated op log. */
function nextUid() { return 'rel-inbox-' + (++_uid); }

/**
 * Empties the global relation registry and closes any open inbox panel so the
 * next test starts from a clean inbox. Resets the badge counter too.
 */
function reset() {
  const closeBtn = dom.window.document.getElementById('dpi-close-btn');
  if (closeBtn) closeBtn.click();
  relationsRegistry.length = 0;
}

/**
 * Registers a relation with one subjective attribute (`status`) and seeds a
 * single subjective `set` op against record `recordId`.
 *
 * @param {Object} att     Attribute config (subjective + optional belief/justify).
 * @param {Object} opts    `{ saying, believing, threshold, value }`.
 * @returns {{ st, log, setO }}
 */
function seedRelation(att, { saying, believing = [], threshold = 100, value = 'open' }, recordId = 1) {
  const uid = nextUid();
  const st = {
    uid,
    relation: { name: uid, items: [] },
    columnNames: ['status'],
    columnTypes: ['text'],
    columnAtts: [att]
  };
  registerRelation(st);
  const log = getRelationDatapotLog(st);
  const setO = setOp(log, {
    datapot_ref: makeDatapotRef(uid, recordId, 'status'),
    attributeFlags: att,
    value,
    actor: saying[0],
    actors_saying: saying,
    actors_believing: believing,
    approval_threshold: threshold
  });
  return { st, log, setO };
}

/** Opens the inbox panel by clicking the header button; returns the overlay. */
function openInbox() {
  dom.window.document.getElementById('datapot-inbox-btn').click();
  return dom.window.document.getElementById('datapot-inbox-overlay');
}

/** The header count badge text on the inbox button. */
function badgeText() {
  return dom.window.document.querySelector('#datapot-inbox-btn .dpi-badge').textContent;
}
function badgeHidden() {
  return dom.window.document.querySelector('#datapot-inbox-btn .dpi-badge').hidden;
}

/* ===================== listing + decision tally + threshold ============== */

test('inbox: lists a pending subjective op with its decision tally and threshold', () => {
  reset();
  dom.window.currentUser = 'bob';
  // alice (registrar) implicitly accepts; bob is a pending sayer.
  seedRelation(SUBJECTIVE, { saying: ['alice', 'bob'], threshold: 100 });

  const overlay = openInbox();
  const items = overlay.querySelectorAll('.dpi-item');
  assert.equal(items.length, 1, 'the single pending op is listed');

  const tally = overlay.querySelector('.dpi-decisions').textContent;
  assert.match(tally, /✔\s*1/, 'one accepted (the registrar)');
  assert.match(tally, /⏳\s*1/, 'one pending (bob)');
  assert.match(tally, /\/\s*2/, 'two sayers total');
  assert.match(tally, /limiar.*100%|100%/, 'threshold rendered');

  const badge = overlay.querySelector('.dpi-validity');
  assert.ok(badge.classList.contains('pending'), 'validity badge starts pending');

  dom.window.currentUser = undefined;
});

test('inbox: an op the current user does not say is not listed', () => {
  reset();
  dom.window.currentUser = 'zoe'; // neither sayer nor believer.
  seedRelation(SUBJECTIVE, { saying: ['alice', 'bob'], threshold: 100 });

  const overlay = openInbox();
  assert.equal(getInboxCount(), 0, 'no pending decision for zoe');
  assert.ok(overlay.querySelector('.dpi-empty'), 'empty state rendered');
  assert.equal(overlay.querySelectorAll('.dpi-item').length, 0);

  dom.window.currentUser = undefined;
});

/* ===================== accept removes + re-renders ===================== */

test('inbox: accepting a pending op removes it, empties the list, clears the badge', () => {
  reset();
  dom.window.currentUser = 'bob';
  const { log, setO } = seedRelation(SUBJECTIVE, { saying: ['alice', 'bob'], threshold: 100 });

  const overlay = openInbox();
  assert.equal(overlay.querySelectorAll('.dpi-item').length, 1);
  assert.equal(getInboxCount(), 1, 'one op pending before deciding');

  overlay.querySelector('.dpi-accept').click();

  // Model: bob + alice accepted @ 100% → valid.
  const d = computeDecisions(log, setO.id);
  assert.equal(d.accepted, 2);
  assert.equal(d.validity, 'valid');

  // UI: the item left bob's inbox, list re-rendered to empty, badge cleared.
  assert.equal(overlay.querySelectorAll('.dpi-item').length, 0,
    'the decided op disappears from the inbox');
  assert.ok(overlay.querySelector('.dpi-empty'), 'empty state re-rendered');
  assert.equal(badgeHidden(), true, 'badge hidden once nothing is pending');

  dom.window.currentUser = undefined;
});

test('inbox: accepting one of two pending ops leaves the other and decrements the badge', () => {
  reset();
  dom.window.currentUser = 'bob';
  seedRelation(SUBJECTIVE, { saying: ['alice', 'bob'], threshold: 100, value: 'first' });
  seedRelation(SUBJECTIVE, { saying: ['carol', 'bob'], threshold: 100, value: 'second' });

  const overlay = openInbox();
  assert.equal(overlay.querySelectorAll('.dpi-item').length, 2, 'both pending ops listed');
  assert.equal(getInboxCount(), 2, 'two ops pending before deciding');

  // Accept the first item.
  overlay.querySelector('.dpi-item[data-idx="0"] .dpi-accept').click();

  const remaining = overlay.querySelectorAll('.dpi-item');
  assert.equal(remaining.length, 1, 'one op remains after deciding the other');
  assert.match(remaining[0].querySelector('.dpi-value').textContent, /second/,
    'the still-pending op is the one left');
  assert.equal(badgeText(), '1', 'badge decremented to one');

  dom.window.currentUser = undefined;
});

/* ===================== reject removes + reflects invalid =============== */

test('inbox: rejecting a pending op removes it and the model becomes invalid', () => {
  reset();
  dom.window.currentUser = 'bob';
  const { log, setO } = seedRelation(SUBJECTIVE,
    { saying: ['alice', 'bob', 'carol'], threshold: 100 });

  const overlay = openInbox();
  assert.equal(computeDecisions(log, setO.id).validity, 'pending');
  assert.equal(overlay.querySelectorAll('.dpi-item').length, 1);

  overlay.querySelector('.dpi-reject').click();

  // A single rejection at a 100% threshold makes the op invalid.
  const d = computeDecisions(log, setO.id);
  assert.equal(d.rejected, 1);
  assert.equal(d.validity, 'invalid');

  // It also leaves bob's inbox (his decision is no longer pending).
  assert.equal(overlay.querySelectorAll('.dpi-item').length, 0,
    'the rejected op disappears from the inbox');
  assert.equal(badgeHidden(), true);

  dom.window.currentUser = undefined;
});

/* ===================== partial threshold counter ====================== */

test('inbox: a partial threshold shows its limiar and flips to valid when reached', () => {
  reset();
  dom.window.currentUser = 'bob';
  // 50% threshold, three sayers, registrar alice already at 1/3 = 33% < 50%.
  const { log, setO } = seedRelation(SUBJECTIVE,
    { saying: ['alice', 'bob', 'carol'], threshold: 50 });

  const overlay = openInbox();
  const tally = overlay.querySelector('.dpi-decisions').textContent;
  assert.match(tally, /50%/, 'the 50% threshold is rendered');
  assert.ok(overlay.querySelector('.dpi-validity').classList.contains('pending'));
  assert.equal(computeDecisions(log, setO.id).validity, 'pending');

  // bob accepts → 2/3 = 66% >= 50% → valid.
  overlay.querySelector('.dpi-accept').click();

  const d = computeDecisions(log, setO.id);
  assert.equal(d.accepted, 2);
  assert.equal(d.validity, 'valid');
  assert.equal(overlay.querySelectorAll('.dpi-item').length, 0,
    'item leaves the inbox once bob has decided');

  dom.window.currentUser = undefined;
});

/* ===================== inline belief form re-render ==================== */

test('inbox: submitting the inline belief form records it and re-renders the beliefs section', () => {
  reset();
  dom.window.currentUser = 'bob';
  const { log, setO } = seedRelation(FUZZY, { saying: ['alice', 'bob'], threshold: 100 });

  const overlay = openInbox();
  const item = overlay.querySelector('.dpi-item[data-idx="0"]');
  assert.ok(item.querySelector('.dpi-toggle-belief'), 'the +crença toggle is shown');

  // Reveal the inline form, fill truth/falsehood, save.
  item.querySelector('.dpi-toggle-belief').click();
  const form = item.querySelector('.dpi-belief-form');
  assert.ok(form.classList.contains('open'), 'belief form opened');
  form.querySelector('.dpi-belief-truth').value = '80';
  form.querySelector('.dpi-belief-false').value = '10';
  form.querySelector('.dpi-save-belief').click();

  // Model: the belief is attached under the set op.
  const grouped = getValidBeliefsByParent(log, 1, 'status');
  assert.equal(grouped[setO.id].length, 1, 'one belief recorded on the set op');
  assert.equal(grouped[setO.id][0].truth, 80);
  assert.equal(grouped[setO.id][0].falsehood, 10);

  // UI: bob is still a pending sayer, so the item remains and re-renders the
  // beliefs section with the new values.
  const reItem = overlay.querySelector('.dpi-item[data-idx="0"]');
  assert.ok(reItem, 'the item is still in the inbox (the belief is not a decision)');
  const beliefsText = reItem.querySelectorAll('.dpi-blocks')[1]?.textContent
    ?? reItem.textContent;
  assert.match(beliefsText, /80/, 'truth value rendered in the beliefs section');
  assert.match(beliefsText, /10/, 'falsehood value rendered');

  dom.window.currentUser = undefined;
});

/* ===================== inline justification form re-render ============= */

test('inbox: submitting the inline justification form records it and re-renders the tree', () => {
  reset();
  dom.window.currentUser = 'bob';
  const { log, setO } = seedRelation(JUSTIFY, { saying: ['alice', 'bob'], threshold: 100 });

  const overlay = openInbox();
  const item = overlay.querySelector('.dpi-item[data-idx="0"]');
  assert.ok(item.querySelector('.dpi-toggle-justif'), 'the +justificação toggle is shown');

  item.querySelector('.dpi-toggle-justif').click();
  const form = item.querySelector('.dpi-justif-form');
  assert.ok(form.classList.contains('open'), 'justification form opened');
  form.querySelector('.dpi-justif-text').value = 'because the form said so';
  form.querySelector('.dpi-save-justif').click();

  // Model: the justification hangs off the set op.
  const tree = getJustificationSubtree(log, setO.id);
  assert.equal(tree.length, 1, 'one justification recorded');
  assert.match(tree[0].op.text, /because the form said so/);

  // UI: the item remains and its justifications section re-renders with the text.
  const reItem = overlay.querySelector('.dpi-item[data-idx="0"]');
  assert.ok(reItem, 'the item is still in the inbox');
  assert.match(reItem.textContent, /because the form said so/,
    'the justification text renders in the section');

  dom.window.currentUser = undefined;
});

/* ===================== inline belief form save error =================== */

test('inbox: a belief save that throws surfaces the error and keeps the item', () => {
  reset();
  dom.window.currentUser = 'bob';
  const { log, setO } = seedRelation(FUZZY, { saying: ['alice', 'bob'], threshold: 100 });

  const overlay = openInbox();
  const item = overlay.querySelector('.dpi-item[data-idx="0"]');

  // Open the inline form and enter an out-of-range truth so beliefOp throws.
  item.querySelector('.dpi-toggle-belief').click();
  const form = item.querySelector('.dpi-belief-form');
  form.querySelector('.dpi-belief-truth').value = '150'; // > 100 → invalid.
  form.querySelector('.dpi-belief-false').value = '0';
  form.querySelector('.dpi-save-belief').click();

  // Model: nothing was recorded (the op was rejected before persisting).
  const grouped = getValidBeliefsByParent(log, 1, 'status');
  assert.ok(!grouped[setO.id] || grouped[setO.id].length === 0,
    'no belief is recorded when validation fails');

  // UI: the error element for this item is shown with the thrown message…
  const err = overlay.querySelector('.dpi-err[data-idx="0"]');
  assert.ok(err, 'the error element exists for the item');
  assert.equal(err.hidden, false, 'the error element becomes visible');
  assert.match(err.textContent, /truth/, 'the thrown message mentions the bad field');
  assert.match(err.textContent, /\[0, 100\]|0.*100/, 'the range constraint is shown');

  // …and the item is NOT removed from the inbox.
  assert.ok(overlay.querySelector('.dpi-item[data-idx="0"]'),
    'the item stays in the inbox after a failed save');

  dom.window.currentUser = undefined;
});

/* =================== inline justification form save error ============= */

test('inbox: a justification save that throws surfaces the error and keeps the item', () => {
  reset();
  dom.window.currentUser = 'bob';
  const { log, setO } = seedRelation(JUSTIFY, { saying: ['alice', 'bob'], threshold: 100 });

  const overlay = openInbox();
  const item = overlay.querySelector('.dpi-item[data-idx="0"]');

  // Open the inline form and leave the text empty (whitespace only) so
  // justifiedOp throws ("text must be a non-empty string").
  item.querySelector('.dpi-toggle-justif').click();
  const form = item.querySelector('.dpi-justif-form');
  form.querySelector('.dpi-justif-text').value = '   ';
  form.querySelector('.dpi-save-justif').click();

  // Model: nothing was recorded.
  const tree = getJustificationSubtree(log, setO.id);
  assert.equal(tree.length, 0, 'no justification is recorded when validation fails');

  // UI: the error element for this item is shown with the thrown message…
  const err = overlay.querySelector('.dpi-err[data-idx="0"]');
  assert.ok(err, 'the error element exists for the item');
  assert.equal(err.hidden, false, 'the error element becomes visible');
  assert.match(err.textContent, /non-empty string/, 'the thrown message is rendered');

  // …and the item is NOT removed from the inbox.
  assert.ok(overlay.querySelector('.dpi-item[data-idx="0"]'),
    'the item stays in the inbox after a failed save');

  dom.window.currentUser = undefined;
});
