/*
 * Tests for the COLUMN-LEVEL "omit label in composite" checkbox in the detailed
 * column editor (renderColumnEditor in client/src/views/structure.js, the
 * makeField for 'relation.structure.fld_omit_label_in_composite' inside the
 * "Display" section).
 *
 * This is distinct from the per-member flag covered by
 * structure-bundle-member-labels.test.js: that one lives in the guided
 * bundle-members editor and DELETES the key when unchecked, whereas this
 * full-attribute control writes the raw boolean into
 * pendingChanges[idx].att.omit_label_in_composite (true when checked, false
 * when unchecked).
 *
 * renderColumnEditor builds the whole attribute editor, so a jsdom window is
 * installed as the ambient DOM and the structure-module deps are stubbed with
 * the minimum the render path touches.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Node = dom.window.Node;
globalThis.HTMLElement = dom.window.HTMLElement;
window.t = (k) => k;
window.tf = (k) => k;

const { setStructureDeps, renderColumnEditor } =
  await import('../client/src/views/structure.js');

// Minimal stubs: renderColumnEditor only reaches into deps for translateKind
// (kind <option> labels) and a handful of no-op accessors on the render path.
setStructureDeps({
  el: () => null,
  elMain: () => null,
  getAtt: () => ({}),
  isAttObject: () => true,
  getAttDisplayName: () => 'n',
  translateKind: (k) => k,
  resolveAttColumns: () => ({ names: [], types: [], atts: [] }),
  buildColumnDependencies: () => {},
  updateJsonOutput: () => {},
  renderTable: () => {},
  showToast: () => {},
  buildObjectEditor: () => document.createElement('div'),
  all_entities: {},
  isAssociationAtt: () => false,
  getAssociationConfig: () => null,
  getColumnOptions: () => ({}),
  isLookupAtt: () => false,
});

// With window.t as a key-passthrough, the field's <label> text equals the
// translation key, so scope the lookup to that key.
const OMIT_LABEL_KEY = 'relation.structure.fld_omit_label_in_composite';

function render(att) {
  const row = { name: 'col1', isAtt: true, kind: 'string', order: 0, att };
  const st = {
    columnNames: ['col1'],
    columnAtts: [att],
    columns: { col1: att },
    rel_options: {},
  };
  const pending = {};
  const editor = renderColumnEditor(
    row, 0, st, [row], pending, () => {}, () => {}, () => {},
  );
  return { editor, pending };
}

function omitLabelCheckbox(editor) {
  const field = Array.from(editor.querySelectorAll('.structure-field')).find(
    (f) => {
      const lbl = f.querySelector('label');
      return lbl && lbl.textContent === OMIT_LABEL_KEY;
    });
  assert.ok(field, 'omit-label-in-composite field should be rendered');
  return field.querySelector('input[type="checkbox"]');
}

function fireChange(el) {
  el.dispatchEvent(new dom.window.Event('change'));
}

test('checking the column-level flag sets att.omit_label_in_composite = true', () => {
  const { editor, pending } = render({ attribute_kind: ['string'] });

  const cb = omitLabelCheckbox(editor);
  // An attribute without the flag renders the checkbox unchecked.
  assert.equal(cb.checked, false);

  cb.checked = true;
  fireChange(cb);
  assert.equal(pending[0].att.omit_label_in_composite, true);
});

test('unchecking the column-level flag clears it to false', () => {
  // Seed an attribute that already has the flag on: it renders checked.
  const { editor, pending } = render({
    attribute_kind: ['string'],
    omit_label_in_composite: true,
  });

  const cb = omitLabelCheckbox(editor);
  assert.equal(cb.checked, true);

  cb.checked = false;
  fireChange(cb);
  // The full-attribute control persists the raw boolean (false), unlike the
  // per-member editor which deletes the key entirely.
  assert.equal(pending[0].att.omit_label_in_composite, false);
});
