/*
 * Tests for the dropdown-choices (select options) editor inside the guided
 * bundle-members editor (buildBundleMembersEditor in client/src/views/structure.js).
 *
 * These cover the behavior that normalizeBundleMember's pure round-trip tests do
 * not: the live DOM editor that lets a user author the { value: label } map for a
 * `select` member. Three things are guarded here:
 *
 *   1. The options editor persists members[mi].options as a { value: label } map
 *      shaped exactly the way buildBundleLeafInput (row-operations.js) consumes it.
 *   2. Switching a member's kind away from "select" deletes its options.
 *   3. Blank or duplicate value rows typed mid-edit never drop the *other*
 *      existing choices, and the edited row is kept in the editor.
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
const { buildBundleLeafInput } = await import('../client/src/ui/row-operations.js');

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

function fireChange(el, value) {
  el.value = value;
  el.dispatchEvent(new dom.window.Event('change'));
}

// The option label is a per-language i18n editor; filling a single language
// (pt is first) collapses to a plain string, keeping the { value: label } shape.
function fireOptionLabel(row, value) {
  const input = row.querySelector('.structure-bundle-option-label .structure-i18n-input');
  fireInput(input, value);
}

function render(members) {
  const host = document.createElement('div');
  document.body.innerHTML = '';
  document.body.appendChild(host);
  let latest = members;
  buildBundleMembersEditor(host, members, (m) => { latest = m; });
  return { host, get latest() { return latest; } };
}

test('options editor persists a { value: label } map buildBundleLeafInput consumes', () => {
  const ctx = render([{ name: 'status', attribute_kind: 'select' }]);

  // Click the "add option" button scoped to the options sub-editor.
  const optsWrap = ctx.host.querySelector('.structure-bundle-member-options');
  assert.ok(optsWrap, 'select member should expose an options editor');
  optsWrap.querySelector('.structure-fv-add').click();

  // First choice: value "open", label "Open".
  let rows = ctx.host.querySelectorAll('.structure-bundle-option-row');
  assert.equal(rows.length, 1);
  fireInput(rows[0].querySelector('.structure-bundle-option-value'), 'open');
  fireOptionLabel(rows[0], 'Open');

  // Second choice: value "closed", label "Closed".
  ctx.host.querySelector('.structure-bundle-member-options .structure-fv-add').click();
  rows = ctx.host.querySelectorAll('.structure-bundle-option-row');
  assert.equal(rows.length, 2);
  fireInput(rows[1].querySelector('.structure-bundle-option-value'), 'closed');
  fireOptionLabel(rows[1], 'Closed');

  assert.deepEqual(ctx.latest[0].options, { open: 'Open', closed: 'Closed' });

  // The persisted map must drive buildBundleLeafInput's <select> exactly.
  const sel = buildBundleLeafInput('select', 'closed', true, ctx.latest[0], () => {});
  const opts = Array.from(sel.querySelectorAll('option'));
  // Leading blank option + the two authored choices.
  assert.deepEqual(opts.map(o => o.value), ['', 'open', 'closed']);
  assert.deepEqual(opts.map(o => o.textContent), ['', 'Open', 'Closed']);
  assert.equal(sel.value, 'closed');
});

test('a plain-string option label reopens in the predictable default slot regardless of UI language', () => {
  // The author saved the label as a plain string while using a non-pt UI; the
  // string carries no language of its own. Reopening under yet another UI
  // language must place it in the fixed default slot (pt, the first row), not
  // under window.currentLang — otherwise it appears in the "wrong" row or empty.
  const prevLang = window.currentLang;
  window.currentLang = 'de';
  try {
    const ctx = render([{ name: 'status', attribute_kind: 'select', options: { open: 'Open' } }]);

    const row = ctx.host.querySelector('.structure-bundle-option-row');
    const labelInputs = row.querySelectorAll('.structure-bundle-option-label .structure-i18n-input');
    const langs = ['pt', 'en', 'es', 'fr', 'it', 'de'];
    const filled = Array.from(labelInputs)
      .map((inp, i) => ({ lang: langs[i], value: inp.value }))
      .filter(x => x.value);

    // Exactly one slot is filled, and it is pt — not the current UI lang (de).
    assert.deepEqual(filled, [{ lang: 'pt', value: 'Open' }]);
  } finally {
    window.currentLang = prevLang;
  }
});

test('switching a member kind away from "select" removes its options', () => {
  const ctx = render([{ name: 'status', attribute_kind: 'select', options: { open: 'Open' } }]);

  const kindSel = ctx.host.querySelector('.structure-bundle-member-kind');
  assert.ok(kindSel);
  fireChange(kindSel, 'string');

  assert.equal(ctx.latest[0].attribute_kind, 'string');
  assert.equal(ctx.latest[0].options, undefined);
  // The options sub-editor should be gone once the kind is no longer "select".
  assert.equal(ctx.host.querySelector('.structure-bundle-member-options'), null);
});

test('blank value mid-edit keeps the other existing choices and the edited row', () => {
  const ctx = render([{
    name: 'status',
    attribute_kind: 'select',
    options: { open: 'Open', closed: 'Closed', pending: 'Pending' },
  }]);

  let rows = ctx.host.querySelectorAll('.structure-bundle-option-row');
  assert.equal(rows.length, 3);

  // Blank the middle row's value, as happens while a user is retyping it.
  fireInput(rows[1].querySelector('.structure-bundle-option-value'), '');

  // The blanked entry is excluded, but the OTHER choices are not dropped...
  assert.deepEqual(ctx.latest[0].options, { open: 'Open', pending: 'Pending' });
  // ...and the row stays in the editor so the user can keep typing.
  rows = ctx.host.querySelectorAll('.structure-bundle-option-row');
  assert.equal(rows.length, 3);
});

test('duplicate value mid-edit keeps the other existing choices and the row', () => {
  const ctx = render([{
    name: 'status',
    attribute_kind: 'select',
    options: { open: 'Open', closed: 'Closed', pending: 'Pending' },
  }]);

  let rows = ctx.host.querySelectorAll('.structure-bundle-option-row');
  assert.equal(rows.length, 3);

  // Type a value that duplicates the first row's value ("open").
  fireInput(rows[1].querySelector('.structure-bundle-option-value'), 'open');

  const opts = ctx.latest[0].options;
  // The unrelated choice survives; the duplicate collapses to a single key.
  assert.equal(opts.pending, 'Pending');
  assert.equal(Object.keys(opts).filter(k => k === 'open').length, 1);
  // No choice was lost as a side effect: still exactly two distinct keys.
  assert.deepEqual(Object.keys(opts).sort(), ['open', 'pending']);
  // The edited row is preserved.
  rows = ctx.host.querySelectorAll('.structure-bundle-option-row');
  assert.equal(rows.length, 3);
});
