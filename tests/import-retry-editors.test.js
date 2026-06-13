/**
 * Tests for the kind-aware inline editors used in the import review/retry step —
 * client/src/data/import.js (buildRetryInputHtml). When a row fails import the
 * user edits the offending cells; the editor now matches the destination
 * column's kind (dropdown for list/enum/boolean/lookup, date picker for dates,
 * number input for numbers) and falls back to a plain text input otherwise.
 *
 * The most important invariant locked down here is data preservation: a native
 * number/date input silently blanks any value it can't represent, and failed
 * rows often carry exactly such values. The editor must therefore fall back to a
 * text input (keeping the original value visible/editable) rather than offering a
 * control that would drop the value on the next re-validate/confirm pass.
 *
 * Every variant keeps the `import-retry-input` class + `data-field-idx`, so the
 * dialog's captureEdits reads them all back uniformly via `.value`.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

// buildRetryInputHtml reads window.t for option labels (boolean yes/no).
globalThis.window = globalThis.window || {};
globalThis.window.t = (k) => {
  if (k === 'relation.common.yes') return 'Yes';
  if (k === 'relation.common.no') return 'No';
  return k;
};

const { buildRetryInputHtml } = await import('../client/src/data/import.js');
const { setOptionsDeps } = await import('../client/src/core/options.js');

// getAssociationRecordOptions reads existing source records from the injected
// all_entities map. A shared registry lets each test populate counterpart data.
const entityRegistry = {};
setOptionsDeps({
  isAttObject: (v) => !!(v && typeof v === 'object' && Array.isArray(v.attribute_kind)),
  all_entities: entityRegistry,
});

/** Replaces the injected entity registry contents for an association test. */
function setEntities(entities) {
  Object.keys(entityRegistry).forEach((k) => delete entityRegistry[k]);
  Object.assign(entityRegistry, entities);
}

/** Builds an association att pointing at a single counterpart entity. */
function assocAtt(counterpartEntity, displayAtts) {
  return {
    attribute_kind: ['association'],
    association: {
      counterparts: [{ counterpart_entity: counterpartEntity, counterpart_display_atts: displayAtts || [] }],
    },
  };
}

/**
 * Builds a minimal relation state with the given column definitions. `columns`
 * maps name → kind string OR att object (for select options). columnTypes are
 * the resolved type tokens getValueOptionsForColumn keys boolean off of.
 */
function makeState(columns) {
  const names = Object.keys(columns);
  const types = names.map((n) => {
    const def = columns[n];
    if (typeof def === 'string') {
      if (def === 'checkbox') return 'boolean';
      if (def === 'number') return 'number';
      if (def === 'date') return 'date';
      if (def === 'select' || def === 'radio_button') return 'select';
      return def;
    }
    return (def.attribute_kind && def.attribute_kind[0]) || 'string';
  });
  return {
    relation: { columns, items: [] },
    columnNames: names,
    columnTypes: types,
    columnAtts: names.map((n) => (columns[n] && typeof columns[n] === 'object' ? columns[n] : null)),
    options: {},
  };
}

test('string column → plain text input', () => {
  const st = makeState({ name: 'text' });
  const html = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'name', kind: 'text' }, 'Alice', 1);
  assert.match(html, /<input type="text"/);
  assert.match(html, /class="import-retry-input"/);
  assert.match(html, /data-field-idx="0"/);
  assert.match(html, /value="Alice"/);
});

test('numeric column with a valid value → number input', () => {
  const st = makeState({ total: 'number' });
  const html = buildRetryInputHtml(st, { srcIdx: 2, destCol: 'total', kind: 'number' }, '12.5', 3);
  assert.match(html, /<input type="number"/);
  assert.match(html, /value="12.5"/);
});

test('numeric column with a non-numeric value → text fallback (value preserved)', () => {
  const st = makeState({ total: 'number' });
  const html = buildRetryInputHtml(st, { srcIdx: 2, destCol: 'total', kind: 'number' }, 'oops', 3);
  // Must NOT be a number input (would blank 'oops' and silently lose it).
  assert.doesNotMatch(html, /type="number"/);
  assert.match(html, /<input type="text"/);
  assert.match(html, /value="oops"/);
});

test('numeric column carries the resolved type token (join path) too', () => {
  const st = makeState({ total: 'number' });
  // join fields carry the resolved type token rather than the raw kind.
  const ok = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'total', kind: 'number' }, '7', 1);
  assert.match(ok, /type="number"/);
  const bad = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'total', kind: 'number' }, 'NaNish', 1);
  assert.doesNotMatch(bad, /type="number"/);
  assert.match(bad, /value="NaNish"/);
});

test('date column with an ISO value → date input', () => {
  const st = makeState({ when: 'date' });
  const html = buildRetryInputHtml(st, { srcIdx: 1, destCol: 'when', kind: 'date' }, '2020-03-04', 2);
  assert.match(html, /<input type="date"/);
  assert.match(html, /value="2020-03-04"/);
});

test('date column with a non-normalizable value → text fallback (value preserved)', () => {
  const st = makeState({ when: 'date' });
  const html = buildRetryInputHtml(st, { srcIdx: 1, destCol: 'when', kind: 'date' }, 'not-a-date', 2);
  assert.doesNotMatch(html, /type="date"/);
  assert.match(html, /<input type="text"/);
  assert.match(html, /value="not-a-date"/);
});

test('select column → dropdown of its options', () => {
  const st = makeState({ status: { attribute_kind: ['select'], options: { open: 'Open', done: 'Done' } } });
  const html = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'status', kind: 'select' }, 'open', 1);
  assert.match(html, /<select/);
  assert.match(html, /class="import-retry-input"/);
  assert.match(html, /<option value="open" selected>Open<\/option>/);
  assert.match(html, /<option value="done">Done<\/option>/);
});

test('select dropdown preserves an out-of-list current value', () => {
  const st = makeState({ status: { attribute_kind: ['select'], options: { open: 'Open', done: 'Done' } } });
  const html = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'status', kind: 'select' }, 'mystery', 1);
  assert.match(html, /<select/);
  // The unknown value stays visible and selected so it isn't silently reset.
  assert.match(html, /<option value="mystery" selected>mystery<\/option>/);
});

test('boolean column → yes/no dropdown', () => {
  const st = makeState({ flag: 'checkbox' });
  const html = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'flag', kind: 'boolean' }, 'true', 1);
  assert.match(html, /<select/);
  assert.match(html, /<option value="true" selected>Yes<\/option>/);
  assert.match(html, /<option value="false">No<\/option>/);
});

test('association column with source records → dropdown of those records (value = record id)', () => {
  setEntities({
    Person: { columns: { id: 'id', name: 'text' }, items: [[1, 'Alice'], [2, 'Bob']] },
  });
  const st = makeState({ owner: assocAtt('Person', ['name']) });
  const html = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'owner', kind: 'association' }, '', 1);
  assert.match(html, /<select/);
  assert.match(html, /class="import-retry-input"/);
  assert.match(html, /data-field-idx="0"/);
  // Option value is the counterpart record's id (the foreign key the import
  // match path expects); the label is the friendly display.
  assert.match(html, /<option value="1">Alice<\/option>/);
  assert.match(html, /<option value="2">Bob<\/option>/);
});

test('association dropdown marks the current value (record id) as selected', () => {
  setEntities({
    Person: { columns: { id: 'id', name: 'text' }, items: [[1, 'Alice'], [2, 'Bob']] },
  });
  const st = makeState({ owner: assocAtt('Person', ['name']) });
  const html = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'owner', kind: 'association' }, '2', 1);
  assert.match(html, /<option value="2" selected>Bob<\/option>/);
});

test('association dropdown preserves an out-of-list current value', () => {
  setEntities({
    Person: { columns: { id: 'id', name: 'text' }, items: [[1, 'Alice']] },
  });
  const st = makeState({ owner: assocAtt('Person', ['name']) });
  const html = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'owner', kind: 'association' }, '99', 1);
  assert.match(html, /<option value="99" selected>99<\/option>/);
});

test('association column with NO source records → text input fallback (value preserved)', () => {
  setEntities({
    Person: { columns: { id: 'id', name: 'text' }, items: [] },
  });
  const st = makeState({ owner: assocAtt('Person', ['name']) });
  const html = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'owner', kind: 'association' }, 'keep-me', 1);
  assert.doesNotMatch(html, /<select/);
  assert.match(html, /<input type="text"/);
  assert.match(html, /value="keep-me"/);
});

test('association column whose counterpart entity is missing → text input fallback', () => {
  setEntities({});
  const st = makeState({ owner: assocAtt('Person', ['name']) });
  const html = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'owner', kind: 'association' }, '', 1);
  assert.doesNotMatch(html, /<select/);
  assert.match(html, /<input type="text"/);
});

test('every variant carries the import-retry-input class and data-field-idx for captureEdits', () => {
  const st = makeState({
    name: 'text',
    total: 'number',
    when: 'date',
    status: { attribute_kind: ['select'], options: { a: 'A' } },
  });
  const variants = [
    buildRetryInputHtml(st, { srcIdx: 0, destCol: 'name', kind: 'text' }, 'x', 1),
    buildRetryInputHtml(st, { srcIdx: 1, destCol: 'total', kind: 'number' }, '1', 1),
    buildRetryInputHtml(st, { srcIdx: 2, destCol: 'when', kind: 'date' }, '2020-01-01', 1),
    buildRetryInputHtml(st, { srcIdx: 3, destCol: 'status', kind: 'select' }, 'a', 1),
  ];
  variants.forEach((html, i) => {
    assert.match(html, /class="import-retry-input"/, `variant ${i} missing class`);
    assert.match(html, new RegExp(`data-field-idx="${i}"`), `variant ${i} missing field idx`);
  });
});
