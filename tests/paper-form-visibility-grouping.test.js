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

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

import {
  setRowOpsDeps,
  getPaperFormCandidates,
  getPaperFormFieldOrder,
  getPaperFormContainerKind,
  buildPaperFormSectionHtml,
  collectPaperFormNestedSubTableFields,
  collectPaperFormNestedFields,
  isPaperFormFieldExcluded,
  persistPaperFormFieldExcluded,
} from '../client/src/ui/row-operations.js';

/* ------------------------------------------------------------------ *
 * Minimal globals so escapeHtml (document.createElement) and t (window.t)
 * used by the HTML builders work under Node.
 * ------------------------------------------------------------------ */
registerGlobalsTeardown();
globalThis.window = { t: (k) => k };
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
// Re-assert this file's module singletons before every test so another file's
// top-level setRowOpsDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setRowOpsDeps({
    getAtt: (st, colIdx) => st._atts[colIdx] || null,
    getAttFullName: (st, colIdx) => {
      const att = st._atts[colIdx];
      if (att && att.label) return att.label;
      return st.columnNames[colIdx];
    },
  });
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
function assoc(name, extra = {}) {
  return {
    name,
    att: {
      attribute_kind: ['association'],
      association: { cardinality_min: 0, cardinality_max: null, counterparts: [] },
      ...extra,
    },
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

/* ------------------------------------------------------------------ *
 * Nested sub-table field collection (row-count / row-height config for
 * fields living inside a container section)
 * ------------------------------------------------------------------ */

test('collectPaperFormNestedSubTableFields finds multi-value association members inside a section', () => {
  const st = makeSt([
    group('addr', ['street', 'tags'], { label: 'Address' }),
    field('street', { in_group: 'addr' }),
    assoc('tags', { in_group: 'addr' }),
  ]);
  const nested = collectPaperFormNestedSubTableFields(st, 0, 'group', 1, new Set(['addr']));
  assert.deepEqual(nested.map((n) => st.columnNames[n.idx]), ['tags']);
  assert.equal(nested[0].depth, 1);
});

test('collectPaperFormNestedSubTableFields skips plain and hidden members', () => {
  const st = makeSt([
    group('g', ['plain', 'hidden_assoc', 'visible_assoc']),
    field('plain', { in_group: 'g' }),
    assoc('hidden_assoc', { in_group: 'g', visible_in_new: false }),
    assoc('visible_assoc', { in_group: 'g' }),
  ]);
  const nested = collectPaperFormNestedSubTableFields(st, 0, 'group', 1);
  assert.deepEqual(nested.map((n) => st.columnNames[n.idx]), ['visible_assoc']);
});

test('collectPaperFormNestedSubTableFields recurses into nested containers and tracks depth', () => {
  const st = makeSt([
    group('outer', ['inner'], { label: 'Outer' }),
    group('inner', ['deep_assoc'], { in_group: 'outer', label: 'Inner' }),
    assoc('deep_assoc', { in_group: 'inner' }),
  ]);
  const nested = collectPaperFormNestedSubTableFields(st, 0, 'group', 1, new Set(['outer']));
  assert.deepEqual(nested.map((n) => st.columnNames[n.idx]), ['deep_assoc']);
  // one level deeper than a direct member.
  assert.equal(nested[0].depth, 2);
});

test('collectPaperFormNestedSubTableFields guards against self-referential cycles', () => {
  const st = makeSt([
    group('g', ['g', 'tags']),
    assoc('tags', { in_group: 'g' }),
  ]);
  const nested = collectPaperFormNestedSubTableFields(st, 0, 'group', 1, new Set(['g']));
  assert.deepEqual(nested.map((n) => st.columnNames[n.idx]), ['tags']);
});

/* ------------------------------------------------------------------ *
 * Nested field collection for the config panel (scalar fields too, not
 * just sub-table fields)
 * ------------------------------------------------------------------ */

test('collectPaperFormNestedFields returns scalar and sub-table members with meta', () => {
  const st = makeSt([
    group('addr', ['street', 'tags'], { label: 'Address' }),
    field('street', { in_group: 'addr' }),
    assoc('tags', { in_group: 'addr' }),
  ]);
  const nested = collectPaperFormNestedFields(st, 0, 'group', 1, new Set(['addr']));
  assert.deepEqual(nested.map((n) => st.columnNames[n.idx]), ['street', 'tags']);
  // scalar field carries no sub-table meta; the association does.
  assert.equal(nested[0].meta, null);
  assert.ok(nested[1].meta);
  assert.equal(nested[0].depth, 1);
});

test('collectPaperFormNestedFields skips id and hidden members but keeps plain scalars', () => {
  const st = makeSt([
    group('g', ['note', 'hidden_note', 'visible_assoc']),
    field('note', { in_group: 'g' }),
    field('hidden_note', { in_group: 'g', visible_in_new: false }),
    assoc('visible_assoc', { in_group: 'g' }),
  ]);
  const nested = collectPaperFormNestedFields(st, 0, 'group', 1);
  assert.deepEqual(nested.map((n) => st.columnNames[n.idx]), ['note', 'visible_assoc']);
});

test('collectPaperFormNestedFields recurses into nested containers tracking depth', () => {
  const st = makeSt([
    group('outer', ['inner'], { label: 'Outer' }),
    group('inner', ['deep_note'], { in_group: 'outer', label: 'Inner' }),
    field('deep_note', { in_group: 'inner' }),
  ]);
  const nested = collectPaperFormNestedFields(st, 0, 'group', 1, new Set(['outer']));
  // The nested container is now emitted (pre-order) ahead of its own members.
  assert.deepEqual(nested.map((n) => st.columnNames[n.idx]), ['inner', 'deep_note']);
  assert.equal(nested[0].isContainer, true);
  assert.equal(nested[0].kind, 'group');
  assert.equal(nested[0].depth, 1);
  assert.equal(nested[1].isContainer, false);
  assert.equal(nested[1].depth, 2);
});

test('collectPaperFormNestedFields guards against self-referential cycles', () => {
  const st = makeSt([
    group('g', ['g', 'note']),
    field('note', { in_group: 'g' }),
  ]);
  const nested = collectPaperFormNestedFields(st, 0, 'group', 1, new Set(['g']));
  assert.deepEqual(nested.map((n) => st.columnNames[n.idx]), ['note']);
});

test('collectPaperFormNestedFields emits nested containers with an isContainer flag', () => {
  const st = makeSt([
    group('addr', ['contact', 'street'], { label: 'Address' }),
    group('contact', ['phone'], { in_group: 'addr', label: 'Contact' }),
    field('phone', { in_group: 'contact' }),
    field('street', { in_group: 'addr' }),
  ]);
  const nested = collectPaperFormNestedFields(st, 0, 'group', 1, new Set(['addr']));
  assert.deepEqual(nested.map((n) => st.columnNames[n.idx]), ['contact', 'phone', 'street']);
  assert.deepEqual(nested.map((n) => n.isContainer), [true, false, false]);
  // The container node carries no sub-table meta.
  assert.equal(nested[0].meta, null);
});

test('collectPaperFormNestedFields marks descendants of an excluded container', () => {
  const st = makeSt([
    group('outer', ['inner'], { label: 'Outer' }),
    group('inner', ['deep_note'], { in_group: 'outer', label: 'Inner' }),
    field('deep_note', { in_group: 'inner' }),
  ]);
  st.rel_options.paper_form = { excluded: ['inner'] };
  const nested = collectPaperFormNestedFields(st, 0, 'group', 1, new Set(['outer']));
  // The excluded container itself is not flagged (it is the toggle point), but its
  // descendants are flagged so the panel can disable their now-irrelevant toggles.
  const byName = Object.fromEntries(nested.map((n) => [st.columnNames[n.idx], n]));
  assert.equal(byName.inner.ancestorExcluded, false);
  assert.equal(byName.deep_note.ancestorExcluded, true);
});

test('buildPaperFormSectionHtml skips a whole excluded nested container section', () => {
  const st = makeSt([
    group('outer', ['inner', 'sibling'], { label: 'Outer' }),
    group('inner', ['deep_note'], { in_group: 'outer', label: 'Inner' }),
    field('deep_note', { in_group: 'inner', label: 'DeepNote' }),
    field('sibling', { in_group: 'outer', label: 'Sibling' }),
  ]);
  st.rel_options.paper_form = { excluded: ['inner'] };
  const html = buildPaperFormSectionHtml(st, 0, 'group');
  // The outer section and the sibling still print; the excluded inner section
  // (heading + all members) is gone entirely.
  assert.match(html, /paper-form-section-title">Outer</);
  assert.match(html, /Sibling/);
  assert.doesNotMatch(html, /paper-form-section-title">Inner</);
  assert.doesNotMatch(html, /DeepNote/);
});

/* ------------------------------------------------------------------ *
 * Per-field exclusion from the printed form (nested members)
 * ------------------------------------------------------------------ */

test('isPaperFormFieldExcluded reflects the excluded list', () => {
  const st = makeSt([field('a'), field('b')]);
  assert.equal(isPaperFormFieldExcluded(st, 'a'), false);
  st.rel_options.paper_form = { excluded: ['a'] };
  assert.equal(isPaperFormFieldExcluded(st, 'a'), true);
  assert.equal(isPaperFormFieldExcluded(st, 'b'), false);
});

test('persistPaperFormFieldExcluded adds, removes, and clears the excluded list', () => {
  const st = makeSt([field('a'), field('b')]);
  persistPaperFormFieldExcluded(st, 'a', true);
  assert.deepEqual(st.rel_options.paper_form.excluded, ['a']);
  persistPaperFormFieldExcluded(st, 'b', true);
  assert.deepEqual(st.rel_options.paper_form.excluded, ['a', 'b']);
  // Re-excluding an already-excluded field does not duplicate it.
  persistPaperFormFieldExcluded(st, 'a', true);
  assert.deepEqual(st.rel_options.paper_form.excluded, ['a', 'b']);
  persistPaperFormFieldExcluded(st, 'a', false);
  assert.deepEqual(st.rel_options.paper_form.excluded, ['b']);
  // Removing the last entry drops the key entirely.
  persistPaperFormFieldExcluded(st, 'b', false);
  assert.equal(st.rel_options.paper_form.excluded, undefined);
});

test('buildPaperFormSectionHtml skips a member excluded from the printed form', () => {
  const st = makeSt([
    group('addr', ['street', 'city'], { label: 'Address' }),
    field('street', { in_group: 'addr', label: 'Street' }),
    field('city', { in_group: 'addr', label: 'City' }),
  ]);
  st.rel_options.paper_form = { excluded: ['city'] };
  const html = buildPaperFormSectionHtml(st, 0, 'group');
  // The section and the still-included member render; the excluded one is gone.
  assert.match(html, /paper-form-section-title">Address</);
  assert.match(html, /Street/);
  assert.doesNotMatch(html, /City/);
});

test('an excluded nested field is still collected for the config panel', () => {
  const st = makeSt([
    group('addr', ['street', 'tags'], { label: 'Address' }),
    field('street', { in_group: 'addr' }),
    assoc('tags', { in_group: 'addr' }),
  ]);
  st.rel_options.paper_form = { excluded: ['tags'] };
  // Exclusion only affects printing; the field still appears in the config panel
  // so the author can re-include it.
  const nested = collectPaperFormNestedSubTableFields(st, 0, 'group', 1, new Set(['addr']));
  assert.deepEqual(nested.map((n) => st.columnNames[n.idx]), ['tags']);
});
