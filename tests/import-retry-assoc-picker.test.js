/**
 * Behavioral tests for the searchable association picker wiring in the import
 * review/retry step — client/src/data/import.js (`wireRetryAssocPickers`).
 *
 * `buildRetryInputHtml` renders the association branch as a combobox: a visible
 * search input, a hidden value carrier (`.import-retry-input` that captureEdits
 * reads), and a `<ul>` of record options. `wireRetryAssocPickers` makes the
 * search input filter the options by their display label and writes the chosen
 * record's id into the hidden input.
 *
 * These lock down the type-to-filter behavior, that picking an option (mouse or
 * exact-label typing) writes the record id, that the "(none)" option clears the
 * value, and that the hidden carrier keeps the class/field-idx the read-back path
 * depends on.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><body></body>');
registerGlobalsTeardown();
globalThis.window = dom.window;
globalThis.document = dom.window.document;
window.t = (k) => k;
window.tf = (k) => k;

const { buildRetryInputHtml, wireRetryAssocPickers } = await import('../client/src/data/import.js');
const { setOptionsDeps } = await import('../client/src/core/options.js');

const entityRegistry = {};
setOptionsDeps({
  isAttObject: (v) => !!(v && typeof v === 'object' && Array.isArray(v.attribute_kind)),
  all_entities: entityRegistry,
});

// Re-assert this file's module singletons before every test so another file's
// top-level setOptionsDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setOptionsDeps({
    isAttObject: (v) => !!(v && typeof v === 'object' && Array.isArray(v.attribute_kind)),
    all_entities: entityRegistry,
  });
});

function setEntities(entities) {
  Object.keys(entityRegistry).forEach((k) => delete entityRegistry[k]);
  Object.assign(entityRegistry, entities);
}

function assocAtt(counterpartEntity, displayAtts) {
  return {
    attribute_kind: ['association'],
    association: {
      counterparts: [{ counterpart_entity: counterpartEntity, counterpart_display_atts: displayAtts || [] }],
    },
  };
}

function makeState(columns) {
  const names = Object.keys(columns);
  return {
    relation: { columns, items: [] },
    columnNames: names,
    columnTypes: names.map((n) => (columns[n] && columns[n].attribute_kind && columns[n].attribute_kind[0]) || 'string'),
    columnAtts: names.map((n) => (columns[n] && typeof columns[n] === 'object' ? columns[n] : null)),
    options: {},
  };
}

/** Renders the picker into a mounted container and wires it. Returns handles. */
function mountPicker(raw) {
  setEntities({
    Person: { columns: { id: 'id', name: 'text' }, items: [[1, 'Alice'], [2, 'Bob'], [3, 'Carla']] },
  });
  const st = makeState({ owner: assocAtt('Person', ['name']) });
  const host = document.createElement('div');
  host.innerHTML = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'owner', kind: 'association' }, raw, 1);
  document.body.appendChild(host);
  wireRetryAssocPickers(host);
  const search = host.querySelector('.import-retry-assoc-search');
  const hidden = host.querySelector('.import-retry-input');
  const options = () => Array.from(host.querySelectorAll('.import-retry-assoc-option'));
  return { host, search, hidden, options };
}

function fire(el, type) { el.dispatchEvent(new dom.window.Event(type, { bubbles: true })); }

test('typing filters options by their display label (case-insensitive)', () => {
  const { search, options } = mountPicker('');
  search.value = 'car';
  fire(search, 'input');
  const visible = options().filter((o) => !o.hidden).map((o) => o.getAttribute('data-label'));
  // The "(none)" option (empty label) is always shown; Carla matches "car".
  assert.deepEqual(visible.sort(), ['', 'Carla']);
});

test('clicking an option writes its record id into the hidden value carrier', () => {
  const { search, hidden, options } = mountPicker('');
  fire(search, 'focus');
  const bob = options().find((o) => o.getAttribute('data-value') === '2');
  bob.dispatchEvent(new dom.window.MouseEvent('mousedown', { bubbles: true }));
  assert.equal(hidden.value, '2');
  // The search box reflects the chosen record's label.
  assert.equal(search.value, 'Bob');
});

test('choosing the "(none)" option clears the value', () => {
  const { search, hidden, options } = mountPicker('2');
  assert.equal(hidden.value, '2');
  fire(search, 'focus');
  const none = options().find((o) => o.getAttribute('data-value') === '');
  none.dispatchEvent(new dom.window.MouseEvent('mousedown', { bubbles: true }));
  assert.equal(hidden.value, '');
  assert.equal(search.value, '');
});

test('typing an exact label resolves the id without an explicit click', () => {
  const { search, hidden } = mountPicker('');
  search.value = 'Alice';
  fire(search, 'input');
  assert.equal(hidden.value, '1');
});

test('typing a non-matching label clears the id (forces an explicit pick)', () => {
  const { search, hidden } = mountPicker('2');
  search.value = 'Al';
  fire(search, 'input');
  // Partial text is not an exact match, so no stale id is silently kept.
  assert.equal(hidden.value, '');
});

test('the hidden carrier keeps the import-retry-input class and field-idx for read-back', () => {
  const { hidden } = mountPicker('3');
  assert.ok(hidden.classList.contains('import-retry-input'));
  assert.equal(hidden.getAttribute('data-field-idx'), '0');
  assert.equal(hidden.getAttribute('type'), 'hidden');
});

test('wiring is idempotent — a second call does not double-bind', () => {
  const { host, search, hidden, options } = mountPicker('');
  wireRetryAssocPickers(host); // already wired by mountPicker
  fire(search, 'focus');
  const carla = options().find((o) => o.getAttribute('data-value') === '3');
  carla.dispatchEvent(new dom.window.MouseEvent('mousedown', { bubbles: true }));
  assert.equal(hidden.value, '3');
});
