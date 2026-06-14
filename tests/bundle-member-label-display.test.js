/**
 * Node-level tests for bundleMemberLabel in client/src/ui/row-operations.js —
 * the *read* side of a bundle member's display label.
 *
 * Its sibling save-side tests (tests/structure-member-label-editor.test.js) pin
 * down how the editor *stores* a member's label depending on how many languages
 * the author fills in:
 *   - nothing filled        -> the `label` key is absent;
 *   - exactly one language  -> stored as a plain string;
 *   - more than one language -> stored as an { lang: text } i18n object.
 *
 * bundleMemberLabel resolves any of those stored shapes back into the single
 * string actually shown to the user for the current UI language. These tests
 * cover that resolution:
 *   - a plain-string label is shown verbatim;
 *   - an i18n object resolves to the current language;
 *   - an i18n object missing the current language falls back (en/pt/first);
 *   - a missing label falls back to the member name/key.
 *
 * The function delegates language resolution to the injected `getI18nText`
 * dependency, so the test wires in the real getI18nText from
 * core/attribute-display.js (which reads window.currentLang). A jsdom window is
 * installed because both that helper and row-operations read globals.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

import { getI18nText } from '../client/src/core/attribute-display.js';
import { setRowOpsDeps, bundleMemberLabel } from '../client/src/ui/row-operations.js';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
window.t = (k) => k;
window.tf = (k) => k;

// bundleMemberLabel resolves i18n values through the injected getI18nText, so
// give it the real implementation (the one the running app uses).
setRowOpsDeps({ getI18nText });
// Re-assert this file's module singletons before every test so another file's
// top-level setRowOpsDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setRowOpsDeps({ getI18nText });
});

/* ------------------------------------------------------------------ *
 * Plain-string labels
 * ------------------------------------------------------------------ */

test('a plain-string label is shown verbatim', () => {
  window.currentLang = 'pt';
  const member = { name: 'role', attribute_kind: 'string', label: 'Cargo' };
  assert.equal(bundleMemberLabel(member), 'Cargo');
});

test('a bare string member is its own label', () => {
  assert.equal(bundleMemberLabel('role'), 'role');
});

/* ------------------------------------------------------------------ *
 * i18n-object labels
 * ------------------------------------------------------------------ */

test('an i18n object resolves to the current language', () => {
  window.currentLang = 'fr';
  const member = { name: 'role', attribute_kind: 'string', label: { pt: 'Cargo', en: 'Role', fr: 'Rôle' } };
  assert.equal(bundleMemberLabel(member), 'Rôle');
});

test('an i18n object missing the current language falls back', () => {
  window.currentLang = 'de';
  // No `de` entry: getI18nText falls back to en, then pt, then first value.
  const member = { name: 'role', attribute_kind: 'string', label: { pt: 'Cargo', en: 'Role' } };
  assert.equal(bundleMemberLabel(member), 'Role');
});

test('an i18n object with neither current nor en falls back to pt', () => {
  window.currentLang = 'de';
  const member = { name: 'role', attribute_kind: 'string', label: { pt: 'Cargo', fr: 'Rôle' } };
  assert.equal(bundleMemberLabel(member), 'Cargo');
});

/* ------------------------------------------------------------------ *
 * Missing labels -> fall back to the member name/key
 * ------------------------------------------------------------------ */

test('a member with no label falls back to its name', () => {
  window.currentLang = 'pt';
  const member = { name: 'role', attribute_kind: 'string' };
  assert.equal(bundleMemberLabel(member), 'role');
});

test('a member with no label and no name falls back to its key', () => {
  window.currentLang = 'pt';
  const member = { key: 'role', attribute_kind: 'string' };
  assert.equal(bundleMemberLabel(member), 'role');
});

test('an empty i18n-object label falls back to the member name', () => {
  window.currentLang = 'pt';
  // The label key exists but holds no resolvable text for any language.
  const member = { name: 'role', attribute_kind: 'string', label: {} };
  assert.equal(bundleMemberLabel(member), 'role');
});
