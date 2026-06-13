/**
 * Tests for the paper-form layout logic in client/src/ui/row-operations.js that
 * makes the printed blank form respect attribute visibility flags and layout
 * containers (group / tabsheet / accordion):
 *
 *   - getPaperFormCandidates / getPaperFormFieldOrder: exclude id columns,
 *     fields hidden in the `new` operation, and members nested inside a
 *     container; honor a persisted field config but constrain it to candidates.
 *   - getPaperFormContainerKind: detect container columns.
 *   - buildPaperFormSectionHtml: render a container as a labeled section holding
 *     its visible members (and skipping hidden ones), recursing into nesting.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  setRowOpsDeps,
  getPaperFormCandidates,
  getPaperFormFieldOrder,
  getPaperFormContainerKind,
  buildPaperFormSectionHtml,
} from '../client/src/ui/row-operations.js';

/* ------------------------------------------------------------------ *
 * Minimal globals so escapeHtml (document.createElement) and t (window.t)
 * used by the HTML builders work under Node.
 * ------------------------------------------------------------------ */
globalThis.window = globalThis.window || {};
globalThis.window.t = (k) => k;
globalThis.document = globalThis.document || {
  createElement() {
    return {
      set textContent(v) { this._t = String(v); },
      get textContent() { return this._t; },
      get innerHTML() {
        return String(this._t == null ? '' : this._t)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
      },
    };
  },
};

/* ------------------------------------------------------------------ *
 * Dependency injection: the paper-form helpers only need getAtt and
 * getAttFullName from the host module.
 * ------------------------------------------------------------------ */
function makeSt(columns) {
  const names = columns.map((c) => c.name);
  const types = columns.map((c) => {
    const att = c.att;
    if (att && Array.isArray(att.attribute_kind)) {
      return att._active_kind || att.attribute_kind[0];
    }
    return c.type || 'string';
  });
  const atts = columns.map((c) => c.att || null);
  return {
    columnNames: names,
    columnTypes: types,
    _atts: atts,
    rel_options: {},
  };
}

setRowOpsDeps({
  getAtt: (st, colIdx) => st._atts[colIdx] || null,
  getAttFullName: (st, colIdx) => {
    const att = st._atts[colIdx];
    if (att && att.label) return att.label;
    return st.columnNames[colIdx];
  },
});

function field(name, extra = {}) {
  return { name, type: 'string', att: { attribute_kind: ['string'], ...extra } };
}
function group(name, members, extra = {}) {
  return {
    name,
    att: { attribute_kind: ['group'], group: { orientation: 'vertical', dynamic_items: members }, ...extra },
  };
}
function tabsheet(name, members, extra = {}) {
  return {
    name,
    att: { attribute_kind: ['tabsheet'], tabsheet: { dynamic_items: members }, ...extra },
  };
}

/* ------------------------------------------------------------------ *
 * Visibility
 * ------------------------------------------------------------------ */

test('getPaperFormCandidates excludes id columns and fields hidden in the new operation', () => {
  const st = makeSt([
    { name: 'id', type: 'id', att: null },
    field('name'),
    field('secret', { visible: false }),
    field('skip_new', { visible_in_new: false }),
    field('email'),
  ]);
  const cands = getPaperFormCandidates(st).map((i) => st.columnNames[i]);
  assert.deepEqual(cands, ['name', 'email']);
});

test('container members are not top-level candidates (they print inside their section)', () => {
  const st = makeSt([
    field('name'),
    group('addr', ['street', 'city']),
    field('street', { in_group: 'addr' }),
    field('city', { in_group: 'addr' }),
    field('phone'),
  ]);
  const cands = getPaperFormCandidates(st).map((i) => st.columnNames[i]);
  assert.deepEqual(cands, ['name', 'addr', 'phone']);
});

test('in_group pointing at a non-container does NOT hide the field', () => {
  const st = makeSt([
    field('name'),
    field('note', { in_group: 'name' }), // name is a plain field, not a container
  ]);
  const cands = getPaperFormCandidates(st).map((i) => st.columnNames[i]);
  assert.deepEqual(cands, ['name', 'note']);
});

/* ------------------------------------------------------------------ *
 * Ordering / config
 * ------------------------------------------------------------------ */

test('getPaperFormFieldOrder defaults to candidate order', () => {
  const st = makeSt([field('a'), field('b'), field('c')]);
  const order = getPaperFormFieldOrder(st).map((i) => st.columnNames[i]);
  assert.deepEqual(order, ['a', 'b', 'c']);
});

test('persisted field config reorders but cannot resurrect hidden or member fields', () => {
  const st = makeSt([
    field('name'),
    group('addr', ['street']),
    field('street', { in_group: 'addr' }),
    field('secret', { visible: false }),
    field('email'),
  ]);
  st.rel_options.paper_form = { fields: ['email', 'secret', 'street', 'name', 'addr'] };
  const order = getPaperFormFieldOrder(st).map((i) => st.columnNames[i]);
  // secret (hidden) and street (member) are dropped; the rest keep configured order.
  assert.deepEqual(order, ['email', 'name', 'addr']);
});

/* ------------------------------------------------------------------ *
 * Container detection + section rendering
 * ------------------------------------------------------------------ */

test('getPaperFormContainerKind detects containers and ignores plain fields', () => {
  const st = makeSt([field('a'), group('g', []), tabsheet('t', [])]);
  assert.equal(getPaperFormContainerKind(st, 0), null);
  assert.equal(getPaperFormContainerKind(st, 1), 'group');
  assert.equal(getPaperFormContainerKind(st, 2), 'tabsheet');
});

test('buildPaperFormSectionHtml renders a labeled section with visible members only', () => {
  const st = makeSt([
    group('addr', ['street', 'hidden_member', 'city'], { label: 'Address' }),
    field('street', { in_group: 'addr', label: 'Street' }),
    field('hidden_member', { in_group: 'addr', visible: false, label: 'Hidden' }),
    field('city', { in_group: 'addr', label: 'City' }),
  ]);
  const html = buildPaperFormSectionHtml(st, 0, 'group');
  assert.match(html, /paper-form-section/);
  assert.match(html, /paper-form-section-title">Address</);
  assert.match(html, /Street/);
  assert.match(html, /City/);
  assert.doesNotMatch(html, /Hidden/);
});

test('buildPaperFormSectionHtml recurses into nested containers', () => {
  const st = makeSt([
    group('outer', ['inner'], { label: 'Outer' }),
    group('inner', ['leaf'], { in_group: 'outer', label: 'Inner' }),
    field('leaf', { in_group: 'inner', label: 'Leaf' }),
  ]);
  const html = buildPaperFormSectionHtml(st, 0, 'group');
  assert.match(html, /paper-form-section-title">Outer</);
  assert.match(html, /paper-form-section-title">Inner</);
  assert.match(html, /Leaf/);
});

test('buildPaperFormSectionHtml guards against self-referential container cycles', () => {
  const st = makeSt([
    group('g', ['g', 'leaf'], { label: 'G' }),
    field('leaf', { in_group: 'g', label: 'Leaf' }),
  ]);
  // Should not throw / infinite loop; the self-reference is skipped by the visited guard.
  const html = buildPaperFormSectionHtml(st, 0, 'group');
  assert.match(html, /Leaf/);
});
