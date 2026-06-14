/*
 * Tests for the member-management actions in the guided bundle-members editor
 * (buildBundleMembersEditor in client/src/views/structure.js).
 *
 * Task #329 covered the per-member select-options sub-editor. This file covers
 * the surrounding actions on the members array itself, all of which mutate the
 * persisted array and re-render, so they are easy to break silently:
 *
 *   1. The "add member" button appends a default { name, attribute_kind } member.
 *   2. The remove (✕) button drops the right member.
 *   3. The ↑/↓ buttons swap adjacent members and disable at the ends.
 *   4. Toggling the "nested bundle" flag flips attribute_kind between 'bundle'
 *      (with an empty members array) and 'string' (with no members array).
 *
 * The editor is a DOM builder, so a jsdom window is installed as the ambient DOM.
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
window.t = (k) => k;
window.tf = (k) => k;

const { setStructureDeps, buildBundleMembersEditor } =
  await import('../client/src/views/structure.js');

// The editor only reaches into deps for translateKind (kind <option> labels).
setStructureDeps({ translateKind: (k) => k });
// Re-assert this file's module singletons before every test so another file's
// top-level setStructureDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setStructureDeps({ translateKind: (k) => k });
});

function render(members) {
  const host = document.createElement('div');
  document.body.innerHTML = '';
  document.body.appendChild(host);
  let latest = members;
  buildBundleMembersEditor(host, members, (m) => { latest = m; });
  return { host, get latest() { return latest; } };
}

// Cards (one per member) at this editor level. Nested-bundle sub-editors live
// inside their own .structure-bundle-member-sub, so scope to direct children.
function memberCards(host) {
  const listWrap = host.querySelector('.structure-bundle-member-list');
  return Array.from(listWrap.children).filter(
    el => el.classList.contains('structure-bundle-member'));
}

// The "add member" button is a direct child of the editor's .structure-field
// wrap (the per-member options "add option" button lives inside a card instead).
function addMemberButton(host) {
  const wrap = host.querySelector('.structure-field');
  return Array.from(wrap.children).find(
    el => el.classList.contains('structure-fv-add'));
}

function headButton(card, glyph) {
  const head = card.querySelector('.structure-bundle-member-head');
  return Array.from(head.querySelectorAll('.structure-fv-del'))
    .find(b => b.textContent === glyph);
}

function nestedBundleCheckbox(card) {
  // Flags row order: [omit label, nested bundle].
  const flags = card.querySelectorAll('.structure-bundle-member-flag');
  return flags[1].querySelector('input[type="checkbox"]');
}

function fireChange(el) {
  el.dispatchEvent(new dom.window.Event('change'));
}

test('the "add member" button appends a default string member and persists it', () => {
  const ctx = render([]);

  // Empty editor shows the no-members placeholder and no member cards.
  assert.equal(memberCards(ctx.host).length, 0);

  addMemberButton(ctx.host).click();

  assert.deepEqual(ctx.latest, [{ name: '', attribute_kind: 'string' }]);
  assert.equal(memberCards(ctx.host).length, 1);

  // A second click appends without disturbing the first member.
  addMemberButton(ctx.host).click();
  assert.equal(ctx.latest.length, 2);
  assert.deepEqual(ctx.latest[1], { name: '', attribute_kind: 'string' });
  assert.equal(memberCards(ctx.host).length, 2);
});

test('the remove (✕) button drops the right member', () => {
  const ctx = render([
    { name: 'first', attribute_kind: 'string' },
    { name: 'second', attribute_kind: 'int' },
    { name: 'third', attribute_kind: 'float' },
  ]);

  const cards = memberCards(ctx.host);
  assert.equal(cards.length, 3);

  // Remove the middle member.
  headButton(cards[1], '✕').click();

  assert.deepEqual(ctx.latest.map(m => m.name), ['first', 'third']);
  assert.equal(ctx.latest[1].attribute_kind, 'float');
  assert.equal(memberCards(ctx.host).length, 2);
});

test('the ↑/↓ buttons swap adjacent members and disable at the ends', () => {
  const ctx = render([
    { name: 'a', attribute_kind: 'string' },
    { name: 'b', attribute_kind: 'int' },
    { name: 'c', attribute_kind: 'float' },
  ]);

  let cards = memberCards(ctx.host);
  // Up is disabled on the first card; Down is disabled on the last card.
  assert.equal(headButton(cards[0], '↑').disabled, true);
  assert.equal(headButton(cards[0], '↓').disabled, false);
  assert.equal(headButton(cards[2], '↑').disabled, false);
  assert.equal(headButton(cards[2], '↓').disabled, true);

  // Move the first member down: a and b swap.
  headButton(cards[0], '↓').click();
  assert.deepEqual(ctx.latest.map(m => m.name), ['b', 'a', 'c']);

  // Move the last member up: a and c swap (state is now b, a, c → b, c, a).
  cards = memberCards(ctx.host);
  headButton(cards[2], '↑').click();
  assert.deepEqual(ctx.latest.map(m => m.name), ['b', 'c', 'a']);

  // Disabled-end clicks are no-ops: re-rendered first card's ↑ does nothing.
  cards = memberCards(ctx.host);
  headButton(cards[0], '↑').click();
  assert.deepEqual(ctx.latest.map(m => m.name), ['b', 'c', 'a']);
});

test('toggling the "nested bundle" flag flips attribute_kind and members array', () => {
  const ctx = render([{ name: 'address', attribute_kind: 'string' }]);

  let card = memberCards(ctx.host)[0];
  let nestCb = nestedBundleCheckbox(card);
  assert.equal(nestCb.checked, false);

  // Turn ON: becomes a bundle with an empty members array.
  nestCb.checked = true;
  fireChange(nestCb);
  assert.equal(ctx.latest[0].attribute_kind, 'bundle');
  assert.deepEqual(ctx.latest[0].members, []);
  // A nested sub-editor is revealed for the bundle's members.
  assert.ok(memberCards(ctx.host)[0].querySelector('.structure-bundle-member-sub'));

  // Turn OFF: reverts to a plain string member with no members array.
  card = memberCards(ctx.host)[0];
  nestCb = nestedBundleCheckbox(card);
  assert.equal(nestCb.checked, true);
  nestCb.checked = false;
  fireChange(nestCb);
  assert.equal(ctx.latest[0].attribute_kind, 'string');
  assert.equal('members' in ctx.latest[0], false);
  assert.equal(memberCards(ctx.host)[0].querySelector('.structure-bundle-member-sub'), null);
});
