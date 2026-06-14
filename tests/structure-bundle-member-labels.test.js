/*
 * Tests for the two remaining per-member controls in the guided bundle-members
 * editor (buildBundleMembersEditor in client/src/views/structure.js) that mutate
 * the persisted members[] descriptor on edit and are otherwise untested:
 *
 *   1. The per-language member label editor (buildMemberLabelEditorImpl): filling
 *      a single language collapses member.label to a plain string, filling several
 *      stores an i18n object, and clearing all of them removes the label key —
 *      mirroring the option-label behavior covered in
 *      structure-bundle-member-options.test.js.
 *   2. The "omit label in composite" flag: checking it sets
 *      member.omit_label_in_composite = true; unchecking deletes the key.
 *
 * Both write into the same persisted descriptor, so they are easy to break
 * silently. The editor is a DOM builder, so a jsdom window is installed as the
 * ambient DOM.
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

function fireInput(input, value) {
  input.value = value;
  input.dispatchEvent(new dom.window.Event('input'));
}

function fireChange(el) {
  el.dispatchEvent(new dom.window.Event('change'));
}

function render(members) {
  const host = document.createElement('div');
  document.body.innerHTML = '';
  document.body.appendChild(host);
  let latest = members;
  buildBundleMembersEditor(host, members, (m) => { latest = m; });
  return { host, get latest() { return latest; } };
}

function memberCards(host) {
  const listWrap = host.querySelector('.structure-bundle-member-list');
  return Array.from(listWrap.children).filter(
    el => el.classList.contains('structure-bundle-member'));
}

// The per-language label editor lives in .structure-bundle-member-labelwrap; the
// per-language *option* label editor uses the same input class but inside the
// options sub-editor, so scope to the labelwrap to avoid picking it up.
function labelInput(card, lang) {
  const wrap = card.querySelector('.structure-bundle-member-labelwrap');
  const row = Array.from(wrap.querySelectorAll('.structure-i18n-row'))
    .find(r => r.querySelector('.structure-i18n-lang').textContent === lang);
  return row.querySelector('.structure-i18n-input');
}

// Flags row order: [omit label, nested bundle].
function omitLabelCheckbox(card) {
  const flags = card.querySelectorAll('.structure-bundle-member-flag');
  return flags[0].querySelector('input[type="checkbox"]');
}

test('filling one language persists a plain string label', () => {
  const ctx = render([{ name: 'address', attribute_kind: 'string' }]);

  const card = memberCards(ctx.host)[0];
  fireInput(labelInput(card, 'pt'), 'Morada');

  // A single filled language collapses to a plain string.
  assert.equal(ctx.latest[0].label, 'Morada');
});

test('filling several languages persists an i18n object label', () => {
  const ctx = render([{ name: 'address', attribute_kind: 'string' }]);

  const card = memberCards(ctx.host)[0];
  fireInput(labelInput(card, 'pt'), 'Morada');
  fireInput(labelInput(card, 'en'), 'Address');

  // Two or more filled languages persist an i18n object keyed by language.
  assert.deepEqual(ctx.latest[0].label, { pt: 'Morada', en: 'Address' });
});

test('clearing all languages removes the label key', () => {
  const ctx = render([{ name: 'address', attribute_kind: 'string', label: 'Morada' }]);

  const card = memberCards(ctx.host)[0];
  // The existing string label seeds the current language (pt) input.
  const pt = labelInput(card, 'pt');
  assert.equal(pt.value, 'Morada');

  // Clearing the only filled language drops the label entirely.
  fireInput(pt, '');
  assert.equal('label' in ctx.latest[0], false);
});

test('the "omit label" flag sets the key when checked and removes it when unchecked', () => {
  const ctx = render([{ name: 'address', attribute_kind: 'string' }]);

  let card = memberCards(ctx.host)[0];
  let omitCb = omitLabelCheckbox(card);
  assert.equal(omitCb.checked, false);
  assert.equal('omit_label_in_composite' in ctx.latest[0], false);

  // Checking sets the flag to exactly true.
  omitCb.checked = true;
  fireChange(omitCb);
  assert.equal(ctx.latest[0].omit_label_in_composite, true);

  // Unchecking deletes the key rather than leaving it false.
  omitCb.checked = false;
  fireChange(omitCb);
  assert.equal('omit_label_in_composite' in ctx.latest[0], false);
});
