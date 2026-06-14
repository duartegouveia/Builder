/**
 * DOM-level tests for buildMemberLabelEditorImpl in
 * client/src/views/structure.js — the per-language label editor for a single
 * bundle member.
 *
 * The editor stores a member's label differently depending on how many
 * languages the author fills in:
 *   - nothing filled        -> the `label` key is removed entirely;
 *   - exactly one language  -> stored as a plain string (backward compatible);
 *   - more than one language -> stored as an { lang: text } i18n object.
 * It must also load a pre-existing plain-string label back into the editor (for
 * the current UI language) without dropping it.
 *
 * These pin down that save/load contract so a future refactor can't silently
 * break translations or backward compatibility with old string labels. A jsdom
 * window is installed because the editor builds real inputs and reacts to
 * native `input` events; `window.t` is the runtime translation global the
 * editor reaches for the section hint.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
window.t = (k) => k;
window.tf = (k) => k;

const { buildMemberLabelEditorImpl } = await import('../client/src/views/structure.js');

/* ------------------------------------------------------------------ *
 * Harness
 * ------------------------------------------------------------------ */

// Renders the editor for `member` onto a fresh card and returns the card plus a
// map of language -> input element so tests can read/type into each language.
function renderEditor(member) {
  const card = document.createElement('div');
  let saves = 0;
  buildMemberLabelEditorImpl(card, member, () => { saves += 1; });
  const inputs = {};
  card.querySelectorAll('.structure-i18n-row').forEach((row) => {
    const lang = row.querySelector('.structure-i18n-lang').textContent;
    inputs[lang] = row.querySelector('.structure-i18n-input');
  });
  return { card, inputs, getSaves: () => saves };
}

// Simulates a user typing `value` into the given input and dispatching the
// native `input` event the editor listens for.
function type(input, value) {
  input.value = value;
  input.dispatchEvent(new window.Event('input'));
}

/* ------------------------------------------------------------------ *
 * Save outcomes
 * ------------------------------------------------------------------ */

test('clearing the last filled language removes the label key entirely', () => {
  const member = { name: 'role', attribute_kind: 'string', label: 'Cargo' };
  const { inputs } = renderEditor(member);
  // The pt input loaded the existing string; clear it.
  type(inputs.pt, '');
  assert.ok(!('label' in member), 'label key must be deleted, not left empty');
});

test('filling exactly one language saves a plain string', () => {
  const member = { name: 'role', attribute_kind: 'string' };
  const { inputs } = renderEditor(member);
  type(inputs.en, 'Role');
  assert.equal(member.label, 'Role');
  assert.equal(typeof member.label, 'string');
});

test('filling more than one language saves an i18n object', () => {
  const member = { name: 'role', attribute_kind: 'string' };
  const { inputs } = renderEditor(member);
  type(inputs.pt, 'Cargo');
  type(inputs.en, 'Role');
  assert.deepEqual(member.label, { pt: 'Cargo', en: 'Role' });
});

test('dropping back to a single language collapses the object to a string', () => {
  const member = { name: 'role', attribute_kind: 'string', label: { pt: 'Cargo', en: 'Role' } };
  const { inputs } = renderEditor(member);
  // Existing i18n object loads each language into its input; clear all but one.
  type(inputs.en, '');
  assert.equal(member.label, 'Cargo');
});

/* ------------------------------------------------------------------ *
 * Loading existing labels
 * ------------------------------------------------------------------ */

test('an existing plain-string label loads into the predictable default-language slot', () => {
  window.currentLang = 'pt';
  const member = { name: 'role', attribute_kind: 'string', label: 'Cargo' };
  const { inputs } = renderEditor(member);
  assert.equal(inputs.pt.value, 'Cargo', 'string label must populate the default (pt) input');
  ['en', 'es', 'fr', 'it', 'de'].forEach((lang) => {
    assert.equal(inputs[lang].value, '', `${lang} input stays empty for a string label`);
  });
});

test('a plain-string label loads into the same slot regardless of the current UI language', () => {
  // Author saved the label while their UI was in English; reopening in any other
  // language must still surface the text in the predictable default slot (pt),
  // never under the current UI language (which would look empty/misplaced).
  window.currentLang = 'de';
  const member = { name: 'role', attribute_kind: 'string', label: 'Role' };
  const { inputs } = renderEditor(member);
  assert.equal(inputs.pt.value, 'Role', 'string label loads into the default (pt) slot');
  assert.equal(inputs.de.value, '', 'current UI language slot stays empty');
  ['en', 'es', 'fr', 'it'].forEach((lang) => {
    assert.equal(inputs[lang].value, '', `${lang} input stays empty for a string label`);
  });
  window.currentLang = 'pt';
});

test('a string label is not lost: re-saving without edits keeps it a string', () => {
  window.currentLang = 'pt';
  const member = { name: 'role', attribute_kind: 'string', label: 'Cargo' };
  const { inputs } = renderEditor(member);
  // Re-type the same value the input already shows (a no-op edit) and confirm
  // the value survives as a plain string rather than degrading or vanishing.
  type(inputs.pt, 'Cargo');
  assert.equal(member.label, 'Cargo');
});

test('an existing i18n object loads each language into its own input', () => {
  const member = { name: 'role', attribute_kind: 'string', label: { pt: 'Cargo', fr: 'Rôle' } };
  const { inputs } = renderEditor(member);
  assert.equal(inputs.pt.value, 'Cargo');
  assert.equal(inputs.fr.value, 'Rôle');
  assert.equal(inputs.en.value, '');
});

test('every edit invokes the onChange/save callback', () => {
  const member = { name: 'role', attribute_kind: 'string' };
  const { inputs, getSaves } = renderEditor(member);
  type(inputs.pt, 'Cargo');
  type(inputs.en, 'Role');
  assert.equal(getSaves(), 2);
});
